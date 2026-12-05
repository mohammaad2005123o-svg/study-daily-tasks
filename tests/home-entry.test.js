import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const appSource = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

test('home screen retains the requested Arabic welcome message', () => {
  assert.ok(appSource.includes('مركزك اليومي للتعلّم'));
  assert.ok(appSource.includes('كل ما تحتاجه لدراستك، في مكان واحد.'));
  assert.ok(appSource.includes('انتقل بين تنظيم المهام وجلسات التركيز ومراجع الصيدلة من مساحة واحدة واضحة وسهلة الاستخدام.'));
});

test('the welcome CTA is the single home entry into tasks and focus', () => {
  assert.ok(appSource.includes('ابدأ بتنظيم يومك'));
  const homeStart = appSource.indexOf("section === 'home'");
  const tasksStart = appSource.indexOf("section === 'tasks'", homeStart);
  assert.ok(homeStart >= 0 && tasksStart > homeStart);
  const homeSource = appSource.slice(homeStart, tasksStart);
  assert.equal((homeSource.match(/navigate\('tasks'\)/g) || []).length, 1);
});
