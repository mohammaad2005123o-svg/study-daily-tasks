import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
const chunks = [1,2,3,4].map((n) => fs.readFileSync(`public/materials/questions/part-${n}.b64`, 'utf8').trim());
const questions = JSON.parse(gunzipSync(Buffer.from(chunks.join(''), 'base64')).toString('utf8'));
if (!Array.isArray(questions) || questions.length !== 100) throw new Error(`Expected 100 questions, got ${questions?.length}`);
for (const [index, q] of questions.entries()) {
  if (!q.question || !q.options || !['A','B','C','D'].every((key) => typeof q.options[key] === 'string' && q.options[key].trim()) || !['A','B','C','D'].includes(q.correct)) {
    throw new Error(`Invalid question record at index ${index}`);
  }
}
console.log('Validated 100 microbiology MCQs with four options and answer keys.');
