#!/usr/bin/env node
/* 抽检：打印若干道模板现场生成的题目，人工读一遍中英是否通顺。
 * 运行：node tools/exam-bank/sample.js [条数]
 */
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

const n = Number(process.argv[2] || 5);
const wantBank = process.argv[3] === 'bank';
const G = sandbox.window.ExamGen;

for (let i = 0; i < n; i++) {
  const item = wantBank ? G.next({ source: 'bank' }) : G.next({ source: 'template' });
  console.log('\n────────────────────────────────────────────');
  const from = wantBank ? '题库 ' + item.id : '模板 ' + item.meta.templates.join(' + ');
  console.log('[%d] %s · %d 字 · %s', i + 1, item.topic, item.zhLen, from);
  console.log('中：' + item.zh);
  console.log('英：' + item.refEn);
  console.log('采分点：' + item.scoringPoints.map(p => p.zh + '(' + p.weight + ')').join(' / '));
}
