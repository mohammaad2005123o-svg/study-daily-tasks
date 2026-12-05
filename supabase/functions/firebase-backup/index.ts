import { createClient } from "npm:@supabase/supabase-js@2";
import { createRemoteJWKSet, jwtVerify } from "npm:jose@5";
import { validateFirebaseBackupPayload } from "./backup-validation.js";

const FIREBASE_PROJECT_ID = "study-by-orabi";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
function reply(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply(405, { error: "method_not_allowed" });

  const match = (req.headers.get("Authorization") ?? "").match(/^Bearer\s+(.+)$/i);
  if (!match) return reply(401, { error: "missing_firebase_token" });

  let claims;
  try {
    const jwks = createRemoteJWKSet(new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"));
    const verified = await jwtVerify(match[1], jwks, {
      issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
      audience: FIREBASE_PROJECT_ID,
    });
    claims = verified.payload;
  } catch {
    return reply(401, { error: "invalid_firebase_token" });
  }

  let body;
  try {
    const raw = await req.text();
    if (raw.length > 5_000_000) return reply(413, { error: "backup_too_large" });
    body = JSON.parse(raw);
  } catch {
    return reply(400, { error: "invalid_json" });
  }

  const uid = typeof claims.sub === "string" ? claims.sub : "";
  const validation = validateFirebaseBackupPayload(body, uid);
  if (!validation.ok) return reply(validation.status, { error: validation.error });
  const { itemCounts } = validation;

  const url = Deno.env.get("SUPABASE_URL");
  const secretKeysRaw = Deno.env.get("SUPABASE_SECRET_KEYS");
  const legacyServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  let serviceKey = legacyServiceKey;
  if (secretKeysRaw) {
    try { serviceKey = JSON.parse(secretKeysRaw).default ?? serviceKey; } catch { /* fallback */ }
  }
  if (!url || !serviceKey) return reply(503, { error: "supabase_server_key_missing" });

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const snapshot = { tasks: body.tasks, subjects: body.subjects, studyLogs: body.studyLogs };
  const today = new Date().toISOString().slice(0, 10);

  const { error } = await admin.from("firebase_backups").upsert({
    firebase_uid: uid,
    app_id: body.appId,
    backup_date: today,
    snapshot,
    item_counts: itemCounts,
    updated_at: new Date().toISOString(),
  }, { onConflict: "firebase_uid,app_id,backup_date" });

  if (error) {
    console.error("Backup write failed:", error.message);
    return reply(500, { error: "backup_write_failed" });
  }
  return reply(200, { ok: true, itemCounts, backupDate: today });
});
