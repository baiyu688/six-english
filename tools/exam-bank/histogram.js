#!/usr/bin/env node
/* 输出拼装字数分布（桶宽 5 字），用于核对是否稳定落在 140-180 字。 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const sandbox = { window: {}, console, Promise, Date, Math, JSON, RegExp, Array, Object, Number, String };
sandbox.window.localStorage = { getItem: () => null, setItem: () => {} };
vm.createContext(sandbox);
for (const rel of ['js/exam-questions.js', 'js/exam-templates.js', 'js/exam-gen.js']) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), sandbox, { filename: rel });
}

const G = sandbox.window.ExamGen;
const buckets = {};
let n = 0, inside = 0, min = 999, max = 0;
for (let i = 0; i < 3000; i++) {
  const item = G.next({ source: 'template' });
  const len = item.zhLen;
  n++;
  if (len >= 140 && len <= 180) inside++;
  if (len < min) min = len;
  if (len > max) max = len;
  const b = Math.floor(len / 5) * 5;
  buckets[b] = (buckets[b] || 0) + 1;
}
const keys = Object.keys(buckets).map(Number).sort((a, b) => a - b);
console.log(JSON.stringify({
  n, inside, min, max,
  buckets: keys.map(k => [k + '-' + (k + 4), buckets[k], Math.round(buckets[k] / n * 1000) / 10])
}, null, 1));
