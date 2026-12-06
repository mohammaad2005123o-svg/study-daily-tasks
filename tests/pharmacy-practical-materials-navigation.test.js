import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const pharmacySource = await readFile(new URL('../src/PharmacyHub.jsx', import.meta.url), 'utf8');

test('practical materials card opens the practical files catalogue', () => {
  assert.match(pharmacySource, /item\.name==='ملفّات وملخصات'\?'القسم العملي \/ الملفات والملخصات'/);
  assert.match(pharmacySource, /setFileSection\(section\);setPage\('files'\)/);
});

test('practical workflow guide opens its own separate catalogue section', () => {
  assert.match(pharmacySource, /'القسم العملي \/ دليل طريقة العمل والمخططات'/);
  assert.match(pharmacySource, /item\.name==='مذاكرات'\)\{setPage\('studies'\);return;\}/);
  assert.match(pharmacySource, /item\.name==='امتحانات'\)\{setPage\('empty'\);return;\}/);
});
