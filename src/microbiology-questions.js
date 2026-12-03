import { gunzipSync } from 'fflate';

// Load and validate the bundled source-derived microbiology question bank.
export async function loadMicrobiologyQuestions() {
  const parts = await Promise.all([1, 2, 3, 4].map(async (part) => {
    const response = await fetch(`/materials/questions/part-${part}.b64`, { cache: 'no-store' });
    if (!response.ok) throw new Error('تعذّر تحميل جزء من بنك الأسئلة');
    return (await response.text()).trim();
  }));
  const binary = atob(parts.join(''));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  // fflate works in Android System WebView versions that do not expose DecompressionStream.
  const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(gunzipSync(bytes)));
  if (!Array.isArray(data) || data.length !== 100) throw new Error('بنك الأسئلة لا يحتوي على 100 سؤال مكتمل');
  return data;
}
