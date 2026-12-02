// Load and validate the bundled source-derived microbiology question bank.
export async function loadMicrobiologyQuestions() {
  const parts = await Promise.all([1, 2, 3, 4].map(async (part) => {
    const response = await fetch(`/materials/questions/part-${part}.b64`, { cache: 'no-store' });
    if (!response.ok) throw new Error('تعذّر تحميل جزء من بنك الأسئلة');
    return (await response.text()).trim();
  }));
  const binary = atob(parts.join(''));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  if (typeof DecompressionStream === 'undefined') throw new Error('إصدار WebView لا يدعم ضغط بنك الأسئلة');
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const data = await new Response(stream).json();
  if (!Array.isArray(data) || data.length !== 100) throw new Error('بنك الأسئلة لا يحتوي على 100 سؤال مكتمل');
  return data;
}
