#!/usr/bin/env node
/* ExamGen 自测：用假的 window 加载三个 js 文件，对出题与判分做断言。
 * 运行：node tools/exam-bank/selftest.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..', '..');
const FILES = ['js/exam-questions.js', 'js/exam-templates.js', 'js/exam-gen.js'];

function makeStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k),
    clear: () => map.clear()
  };
}

const sandbox = { window: {}, console, Promise, Date, Math, JSON, RegExp, Array, Object, Number, String };
sandbox.window.localStorage = makeStorage();
vm.createContext(sandbox);

for (const rel of FILES) {
  const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  vm.runInContext(code, sandbox, { filename: rel });
}

const Win = sandbox.window;
const ExamGen = Win.ExamGen;
assert.ok(ExamGen, 'window.ExamGen 没有挂载成功');

let checks = 0;
function ok(cond, msg) { assert.ok(cond, msg); checks++; }
function eq(a, b, msg) { assert.strictEqual(a, b, msg); checks++; }

function checkItem(item, label) {
  ok(!!item, label + '：没有返回题目');
  ok(item.zhLen >= 140 && item.zhLen <= 180, label + '：字数 ' + item.zhLen + ' 不在 140-180');
  ok(item.zh.indexOf('{') === -1, label + '：中文还有未替换占位符');
  ok(item.refEn.indexOf('{') === -1, label + '：英文还有未替换占位符');
  ok(item.refEn.length > 150, label + '：参考译文过短');
  ok(item.topic, label + '：缺少 topic');
  ok(item.scoringPoints.length >= 4, label + '：采分点太少 ' + item.scoringPoints.length);
  const sum = item.scoringPoints.reduce((a, p) => a + p.weight, 0);
  eq(sum, 100, label + '：采分点权重合计 ' + sum + ' 不等于 100');
  const refLower = item.refEn.toLowerCase().replace(/\s+/g, ' ');
  for (const p of item.scoringPoints) {
    ok(Array.isArray(p.en) && p.en.length > 0, label + '：采分点 ' + p.zh + ' 缺英文');
    ok(p.weight > 0, label + '：采分点 ' + p.zh + ' 权重非正');
    const hitSome = p.en.some(v => refLower.indexOf(v.toLowerCase().replace(/-/g, ' ').replace(/\s+/g, ' ').replace(/-/g, ' ')) !== -1
      || refLower.replace(/-/g, ' ').indexOf(v.toLowerCase().replace(/-/g, ' ')) !== -1);
    ok(hitSome, label + '：参考译文里找不到采分点「' + p.zh + '」的主译 ' + p.en[0]);
  }
}

/* ---------- 1. 数据规模 ---------- */
const st = ExamGen.stats();
eq(st.bankCount, 18, 'L1 题库应为 18 题');
eq(st.templateCount, 46, 'L2 模板应为 46 个');
console.log('题库：%d 题 / 模板：%d 个 / 模板组合空间合计：%d',
  st.bankCount, st.templateCount, st.templateCombinations);

/* ---------- 2. 模板拼装 ---------- */
const seenTpl = new Set();
for (let i = 0; i < 200; i++) {
  const item = ExamGen.next({ source: 'template' });
  checkItem(item, '模板#' + i);
  ok(item.source === 'template', '模板#：source 应为 template，实际 ' + item.source);
  ok(!seenTpl.has(item.zh), '模板#：出现重复段落');
  seenTpl.add(item.zh);
}
console.log('模板拼装 200 次：%d 段全部唯一、字数与权重合规', seenTpl.size);

/* ---------- 2b. 单主题成段（模板扩容后必须 100%） ---------- */
const TPLS = Win.CET6_EXAM_TEMPLATES;
const topicOf = {};
const byTopic = {};
TPLS.forEach((t) => { topicOf[t.id] = t.topic; byTopic[t.topic] = (byTopic[t.topic] || 0) + 1; });
Object.keys(byTopic).forEach((k) => {
  ok(byTopic[k] >= 5, '主题「' + k + '」只有 ' + byTopic[k] + ' 个模板，少于 5 个');
});
ok(byTopic['社会民生'] >= 9, '社会民生应已扩到 9 个模板，实际 ' + byTopic['社会民生']);
ok(byTopic['教育校园'] >= 9, '教育校园应已扩到 9 个模板，实际 ' + byTopic['教育校园']);
ok(byTopic['历史文化'] >= 7, '历史文化应已扩到 7 个模板，实际 ' + byTopic['历史文化']);
ok(byTopic['传统节俗'] >= 7, '传统节俗应已扩到 7 个模板，实际 ' + byTopic['传统节俗']);
ok(byTopic['经济科技'] >= 7, '经济科技应已扩到 7 个模板，实际 ' + byTopic['经济科技']);
ok(byTopic['地理旅游'] >= 7, '地理旅游应已扩到 7 个模板，实际 ' + byTopic['地理旅游']);

let singleTopic = 0;
const mixedSamples = [];
for (let i = 0; i < 300; i++) {
  const item = ExamGen.assemble();
  const set = new Set(item.meta.templates.map((id) => topicOf[id]));
  if (set.size === 1) singleTopic++;
  else if (mixedSamples.length < 3) mixedSamples.push([...set].join('+'));
}
ok(singleTopic >= 297, '单主题成段应 >=297/300，实际 ' + singleTopic
  + (mixedSamples.length ? '（例：' + mixedSamples.join('、') + '）' : ''));
console.log('单主题成段 300 次：%d/300', singleTopic);

/* ---------- 2d. 子话题（sub / near）相容 ---------- */
const subById = {};
const allSubs = new Set();
TPLS.forEach(function (t) { allSubs.add(t.sub); });
TPLS.forEach(function (t) {
  ok(typeof t.sub === 'string' && t.sub.length > 0, '模板 ' + t.id + ' 缺 sub（子话题）');
  ok(Array.isArray(t.near) && t.near.length > 0, '模板 ' + t.id + ' 缺 near（可相邻子话题）');
  ok(t.near.indexOf(t.sub) === -1, '模板 ' + t.id + ' 的 near 里写了子自己');
  t.near.forEach(function (n) {
    ok(allSubs.has(n), '模板 ' + t.id + ' 的 near 引用了不存在的子话题：' + n);
  });
  subById[t.id] = t.sub;
});

function pairOk(a, b) {
  if (a.sub === b.sub) return true;
  if (a.near.indexOf(b.sub) !== -1) return true;
  if (b.near.indexOf(a.sub) !== -1) return true;
  return false;
}

let pairs = 0, pairsOk = 0;
const jumpSamples = [];
for (let i = 0; i < 200; i++) {
  const ids = ExamGen.assemble({}).meta.templates;
  for (let k = 0; k + 1 < ids.length; k++) {
    pairs++;
    const a = TPLS.filter(function (t) { return t.id === ids[k]; })[0];
    const b = TPLS.filter(function (t) { return t.id === ids[k + 1]; })[0];
    if (pairOk(a, b)) pairsOk++;
    else if (jumpSamples.length < 3) jumpSamples.push(a.sub + ' -> ' + b.sub);
  }
}
const pairRate = pairsOk / pairs;
ok(pairRate >= 0.85, '相邻句子的子话题相容率应 >=85%，实际 ' + (pairRate * 100).toFixed(1) + '%'
  + (jumpSamples.length ? '（例：' + jumpSamples.join('、') + '）' : ''));
console.log('子话题相容的相邻句：%d/%d（%s%%）', pairsOk, pairs, (pairRate * 100).toFixed(1));

/* ---------- 3. 混合出题（题库 + 模板） ---------- */
let bankHits = 0, tplHits = 0;
for (let i = 0; i < 200; i++) {
  const item = ExamGen.next();
  checkItem(item, '混合#' + i);
  if (item.source === 'bank') bankHits++; else tplHits++;
}
console.log('混合出题 200 次：题库 %d 次 / 模板 %d 次', bankHits, tplHits);
ok(bankHits > 0 && tplHits > 0, '混合出题应同时覆盖题库与模板');

/* ---------- 4. 指定主题 ---------- */
for (const topic of ['历史文化', '传统节俗', '经济科技', '教育校园', '社会民生', '地理旅游']) {
  const item = ExamGen.next({ source: 'template', topic });
  ok(item.topic === topic, '指定主题「' + topic + '」返回了 ' + item.topic);
}
console.log('六大主题定向出题：通过');

/* ---------- 5. 判分 ---------- */
const sample = ExamGen.next({ source: 'bank' });
const perfect = ExamGen.grade(sample.refEn, sample);
eq(perfect.score, 15, '照抄参考译文应得满分，实际 ' + perfect.score);
eq(perfect.coverage, 1, '照抄参考译文覆盖率应为 1');

const empty = ExamGen.grade('', sample);
eq(empty.score, 0, '空译文应得 0 分');

const chinese = ExamGen.grade('我不会翻译这道题', sample);
ok(chinese.score <= 3, '纯中文译文应落在低档，实际 ' + chinese.score);
ok(chinese.notes.length > 0, '低分应给出提示语');

const template = ExamGen.next({ source: 'template' });
const tplPerfect = ExamGen.grade(template.refEn, template);
eq(tplPerfect.score, 15, '模板题照抄参考译文应得满分，实际 ' + tplPerfect.score);

const half = template.scoringPoints.slice(0, Math.ceil(template.scoringPoints.length / 2));
const halfText = half.map(p => p.en[0]).join(' and ');
const halfResult = ExamGen.grade(halfText, template);
ok(halfResult.score > 0 && halfResult.score < 15, '半篇译文应落在中间档，实际 ' + halfResult.score);
ok(halfResult.misses.length > 0, '半篇译文应有漏点');
console.log('判分：满分 %d / 空 %d / 纯中文 %d / 半篇 %d（%s）',
  perfect.score, empty.score, chinese.score, halfResult.score, halfResult.bandLabel);

/* ---------- 6. 历史与加权 ---------- */
ExamGen.record(perfect);
ExamGen.record(halfResult);
eq(ExamGen.history().length, 2, '历史应记录 2 条');
const weakness = ExamGen.stats().weakness;
ok(Object.keys(weakness).length > 0, '薄弱度应至少有一个主题');
ok(weakness[sample.topic] !== undefined, '练过的主题应出现在薄弱度里');
ExamGen.reset();
eq(ExamGen.history().length, 0, 'reset 后历史应为空');
console.log('历史记录与加权：通过');

console.log('\n全部通过：%d 项断言', checks);
