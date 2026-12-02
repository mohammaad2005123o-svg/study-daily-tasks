// Load the 100 source-derived microbiology MCQs from the bundled gzip/base64 asset.
export async function loadMicrobiologyQuestions() {
  const response = await fetch('/materials/microbiology-questions.json.gz.b64', { cache: 'no-store' });
  if (!response.ok) throw new Error('تعذّر تحميل بنك الأسئلة');
  const encoded = (await response.text()).trim();
  const binary = atob(encoded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  if (typeof DecompressionStream === 'undefined') throw new Error('هذا الإصدار من Android لا يدعم فك ضغط بنك الأسئلة');
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const data = await new Response(stream).json();
  if (!Array.isArray(data) || data.length !== 100) throw new Error('عدد أسئلة الأحياء الدقيقة غير مكتمل');
  return data;
}
