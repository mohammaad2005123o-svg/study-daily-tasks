import { createHash, createSign } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const DRIVE_FOLDER_ID = '1uDjNKjGabRs8EPQsNePu_P46aglv7vNP';
const MANIFEST_PATH = path.join(process.cwd(), 'public/materials/materials-manifest.json');
const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const TOKEN_SCOPE = 'https://www.googleapis.com/auth/drive.readonly';

let cachedToken = null;

function base64url(value) {
  return Buffer.from(value).toString('base64url');
}

async function getAccessToken() {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.value;
  }

  const raw = process.env.GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error('GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON is not configured');

  let account;
  try {
    account = JSON.parse(raw);
  } catch {
    throw new Error('Google Drive service-account JSON is invalid');
  }
  if (!account.client_email || !account.private_key) {
    throw new Error('Google Drive service-account credentials are incomplete');
  }

  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64url(JSON.stringify({
    iss: account.client_email,
    scope: TOKEN_SCOPE,
    aud: TOKEN_URL,
    iat: now,
    exp: now + 3600
  }));
  const unsigned = header + '.' + claim;
  const signer = createSign('RSA-SHA256');
  signer.update(unsigned);
  signer.end();
  const assertion = unsigned + '.' + signer.sign(account.private_key, 'base64url');

  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion
    })
  });
  if (!response.ok) {
    const detail = await response.text();
    console.error('Google OAuth token request failed:', response.status, detail.slice(0, 500));
    throw new Error('Google Drive authentication failed');
  }
  const token = await response.json();
  cachedToken = { value: token.access_token, expiresAt: Date.now() + token.expires_in * 1000 };
  return cachedToken.value;
}

async function verifyFirebaseIdToken(req) {
  const authorization = req.headers?.authorization || req.headers?.Authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(authorization);
  if (!match) return false;

  const idToken = match[1].trim();
  if (idToken.length < 100 || idToken.length > 8192) return false;

  const apiKey = process.env.VITE_FIREBASE_API_KEY;
  if (!apiKey) throw new Error('Firebase web API key is not configured for server verification');

  const response = await fetch(
    'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + encodeURIComponent(apiKey),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken })
    }
  );
  if (!response.ok) return false;
  const payload = await response.json();
  return Array.isArray(payload.users) &&
    payload.users.length === 1 &&
    typeof payload.users[0].localId === 'string' &&
    payload.users[0].localId.length > 0;
}

async function driveFetch(url, token) {
  return fetch(url, { headers: { Authorization: 'Bearer ' + token } });
}

async function loadManifest() {
  const raw = await readFile(MANIFEST_PATH, 'utf8');
  const manifest = JSON.parse(raw);
  if (!Array.isArray(manifest.files) || !manifest.files.length) {
    throw new Error('Materials manifest is empty or invalid');
  }
  return manifest.files.filter(file =>
    file.mimeType === 'application/pdf' &&
    file.status === 'verified-in-chat-archive' &&
    typeof file.archiveName === 'string' &&
    typeof file.sha256 === 'string'
  );
}

async function listDriveFiles(token) {
  // The supplied Drive folder may contain subject folders. Traverse only
  // descendants of the configured root, rather than silently ignoring them.
  const queue = [{ id: DRIVE_FOLDER_ID, depth: 0 }];
  const visitedFolders = new Set();
  const allFiles = [];
  const MAX_FOLDERS = 500;
  const MAX_DEPTH = 5;

  while (queue.length) {
    const folder = queue.shift();
    if (!folder?.id || visitedFolders.has(folder.id)) continue;
    if (folder.depth > MAX_DEPTH) continue;
    visitedFolders.add(folder.id);
    if (visitedFolders.size > MAX_FOLDERS) {
      throw new Error('Google Drive folder tree exceeds the safe traversal limit');
    }

    let pageToken = null;
    do {
      const params = new URLSearchParams({
        q: "'" + folder.id.replace(/'/g, "\\'") + "' in parents and trashed = false",
        pageSize: "100",
        fields: "nextPageToken,files(id,name,mimeType,size,md5Checksum,parents,shortcutDetails(targetId,targetMimeType))",
        supportsAllDrives: "true",
        includeItemsFromAllDrives: "true"
      });
      if (pageToken) params.set('pageToken', pageToken);
      const response = await driveFetch(DRIVE_API + '/files?' + params.toString(), token);
      if (!response.ok) {
        const detail = await response.text();
        console.error('Google Drive list failed:', response.status, detail.slice(0, 500));
        throw new Error('Unable to list the configured Google Drive folder');
      }
      const data = await response.json();
      const entries = Array.isArray(data.files) ? data.files : [];
      for (const item of entries) {
        if (item.mimeType === 'application/vnd.google-apps.folder' && item.id) {
          queue.push({ id: item.id, depth: folder.depth + 1 });
        } else if (
          item.mimeType === 'application/vnd.google-apps.shortcut' &&
          item.shortcutDetails?.targetMimeType === 'application/vnd.google-apps.folder' &&
          item.shortcutDetails?.targetId
        ) {
          queue.push({ id: item.shortcutDetails.targetId, depth: folder.depth + 1 });
        } else {
          allFiles.push(item);
        }
      }
      pageToken = data.nextPageToken || null;
    } while (pageToken);
  }

  return allFiles;
}

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

export default function normalizeMaterialName(value) {
  return String(value || '')
    .normalize('NFKC')
    .trim()
    .replace(/\\s+/g, ' ')
    .replace(/\\s+\\(\\d+\\)(?=\\.pdf$)/i, '')
    .toLocaleLowerCase('ar');
}

function findExpectedMaterial(item, manifestFiles) {
  if (!item || item.mimeType !== 'application/pdf') return null;
  const size = Number(item.size || 0);
  if (!Number.isSafeInteger(size)) return null;
  return manifestFiles.find(file =>
    file.sizeBytes === size &&
    normalizeMaterialName(file.archiveName) === normalizeMaterialName(item.name)
  ) || null;
}

async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Accept, Authorization, Range');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, OPTIONS');
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  try {
    const authenticated = await verifyFirebaseIdToken(req);
    if (!authenticated) {
      return sendJson(res, 401, { error: 'Authentication required' });
    }
  } catch (error) {
    console.error('Materials authentication failed:', error);
    return sendJson(res, 503, { error: 'Materials authentication is temporarily unavailable' });
  }

  try {
    const [manifestFiles, token] = await Promise.all([loadManifest(), getAccessToken()]);
    const requestedId = typeof req.query?.fileId === 'string' ? req.query.fileId : '';

    if (!requestedId) {
      const driveFiles = await listDriveFiles(token);
      const matchedByArchiveName = new Map();
      const nameSeen = new Set();
      for (const item of driveFiles) {
        if (!item.id || item.mimeType !== 'application/pdf') continue;
        const expected = findExpectedMaterial(item, manifestFiles);
        if (!expected || matchedByArchiveName.has(expected.archiveName)) continue;
        matchedByArchiveName.set(expected.archiveName, item);
        nameSeen.add(expected.archiveName);
      }

      const files = manifestFiles.flatMap(expected => {
        const item = matchedByArchiveName.get(expected.archiveName);
        if (!item) return [];
        return [{
          id: item.id,
          title: expected.title,
          section: expected.section,
          name: expected.archiveName,
          size: expected.sizeBytes,
          sha256: expected.sha256,
          contentType: 'application/pdf',
          url: '/api/materials-drive?fileId=' + encodeURIComponent(item.id)
        }];
      }).sort((a, b) => a.title.localeCompare(b.title, 'ar'));

      const missingFiles = manifestFiles
        .filter(expected => !matchedByArchiveName.has(expected.archiveName))
        .map(expected => ({ title: expected.title, section: expected.section, reason: 'not-found-or-size-mismatch' }));

      return sendJson(res, 200, {
        files,
        count: files.length,
        expectedCount: manifestFiles.length,
        verifiedCount: files.length,
        scannedDriveFiles: driveFiles.length,
        missingFiles,
        complete: files.length === manifestFiles.length
      });
    }

    // Re-check membership, normalized name and exact size on every download request.
    const driveFiles = await listDriveFiles(token);
    const item = driveFiles.find(file => file.id === requestedId);
    const expected = findExpectedMaterial(item, manifestFiles);
    if (!item || !expected) {
      return sendJson(res, 404, { error: 'Material not found in the approved folder or does not match the approved manifest' });
    }

    const mediaUrl = DRIVE_API + '/files/' + encodeURIComponent(item.id) + '?alt=media&supportsAllDrives=true';
    const media = await driveFetch(mediaUrl, token);
    if (!media.ok) {
      console.error('Google Drive media request failed:', media.status);
      return sendJson(res, 502, { error: 'Unable to retrieve material from Google Drive' });
    }

    const bytes = Buffer.from(await media.arrayBuffer());
    if (bytes.length !== expected.sizeBytes) {
      return sendJson(res, 409, { error: 'Downloaded material size does not match the approved manifest' });
    }
    const actualSha256 = createHash('sha256').update(bytes).digest('hex');
    if (actualSha256 !== expected.sha256) {
      console.error('Google Drive SHA-256 mismatch for approved material:', expected.archiveName);
      return sendJson(res, 409, { error: 'Downloaded material failed integrity verification' });
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Length', String(bytes.length));
    res.setHeader('Content-Disposition', "inline; filename*=UTF-8''" + encodeURIComponent(expected.archiveName));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Material-SHA256', actualSha256);
    res.setHeader('Accept-Ranges', 'none');
    res.end(bytes);
  } catch (error) {
    console.error('Google Drive materials API failed:', error);
    if (!res.headersSent) sendJson(res, 503, { error: 'Google Drive materials are temporarily unavailable' });
    else res.destroy(error);
  }
}
