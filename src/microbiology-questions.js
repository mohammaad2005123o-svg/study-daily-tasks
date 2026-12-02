// Question-bank loader. The quiz UI expects 100 source-verified records.
export async function loadMicrobiologyQuestions() {
  const response = await fetch('/materials/microbiology-questions.json', { cache: 'no-store' });
  if (!response.ok) throw new Error('لم يتم نشر بنك الأسئلة بعد');
  const data = await response.json();
  if (!Array.isArray(data) || data.length < 100) throw new Error('بنك الأسئلة لا يحتوي على 100 سؤال مكتمل');
  return data.slice(0, 100);
}
