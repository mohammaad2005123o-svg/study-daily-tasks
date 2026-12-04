export const TRUSTED_MATERIALS_HOST = 'orhopdlwjosqup05.public.blob.vercel-storage.com';

export function parseTrustedMaterialUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value);
    if (
      url.protocol !== 'https:' ||
      url.hostname !== TRUSTED_MATERIALS_HOST ||
      url.username ||
      url.password ||
      (url.port && url.port !== '443')
    ) return null;
    return url;
  } catch {
    return null;
  }
}

export function isTrustedPdfMaterial(item) {
  return Boolean(item && item.contentType === 'application/pdf' && parseTrustedMaterialUrl(item.url));
}
