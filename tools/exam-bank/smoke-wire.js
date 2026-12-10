/* 接入冒烟测试：模拟浏览器里 action.html 的 script 顺序，走一遍「出题 -> 渲染 -> 判分 -> 记录」 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..', '..');
const win = {
  localStorage: {
    _d: {},
    getItem(k) { return Object.prototype.hasOwnProperty.call(this._d, k) ? this._d[k] : null; },
    setItem(k, v) { this._d[k] = String(v); },
    removeItem(k) { delete this._d[k]; }
  },
  console
};
win.window = win;
const ctx = vm.createContext(win);

['js/exam-questions.js', 'js/exam-templates.js', 'js/exam-gen.js'].forEach(f => {
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
});

const ExamGen = win.ExamGen;
if (!ExamGen) throw new Error('window.ExamGen 未挂载');

let pass = 0;
function ok(cond, msg) {
  if (!cond) { console.error('FAIL: ' + msg); process.exitCode = 1; } else { pass++; }
}

/* 1. 面板需要的字段必须齐全 */
for (let i = 0; i < 60; i++) {
  const item = ExamGen.next();
  ok(!!item.id, 'id 缺失');
  ok(item.source === 'bank' || item.source === 'template', 'source 异常: ' + item.source);
  ok(typeof item.zh === 'string' && item.zh.length > 0, 'zh 缺失');
  ok(typeof item.refEn === 'string' && item.refEn.length > 0, 'refEn 缺失');
  ok(Array.isArray(item.words), 'words 不是数组');
  ok(item.zhLen >= 140 && item.zhLen <= 180, 'zhLen 越界: ' + item.zhLen);
  ok(Array.isArray(item.scoringPoints) && item.scoringPoints.length >= 6, 'scoringPoints 异常');
  ok(/^[\u4e00-\u9fff]/.test(item.zh), '题干不是中文: ' + item.zh.slice(0, 10));
}

/* 2. 判分链路：满分 / 空卷 / 中文 / 半篇 */
const sample = ExamGen.next({ source: 'bank' });
const full = ExamGen.grade(sample.refEn, sample);
ok(full.score === 15, '照抄参考译文应为 15 分，实得 ' + full.score);
ok(full.hits.length === sample.scoringPoints.length, '满分应全部命中');
ok(full.misses.length === 0, '满分不应有遗漏');
ok(typeof full.bandLabel === 'string' && full.bandLabel.length > 0, 'bandLabel 缺失');
ok(typeof full.coverage === 'number', 'coverage 缺失');
ok(Array.isArray(full.notes), 'notes 缺失');

const empty = ExamGen.grade('   ', sample);
ok(empty.score === 0, '空译文应为 0 分，实得 ' + empty.score);
ok(empty.notes.length > 0, '空译文应有提示');

const chinese = ExamGen.grade(sample.zh, sample);
ok(chinese.score <= 3, '纯中文不应超过 3 分，实得 ' + chinese.score);
ok(chinese.notes.some(n => n.indexOf('中文') !== -1), '纯中文应提示还有中文');

const half = ExamGen.grade(sample.refEn.split(' ').slice(0, Math.floor(sample.refEn.split(' ').length / 2)).join(' '), sample);
ok(half.band >= 2 && half.band <= 4, '半篇应落中间档，实得 ' + half.score + ' 分');

/* 3. 记录回流：record 之后历史条数增加，且不抛错 */
const before = ExamGen.history().length;
ExamGen.record(full);
ok(ExamGen.history().length === before + 1, 'record 未写入历史');
ok(ExamGen.history().slice(-1)[0].id === sample.id, '历史 id 不匹配');

/* 4. 连续 200 道不能抛错，且题库/模板都出得到 */
let bankN = 0, tplN = 0;
for (let i = 0; i < 200; i++) {
  const it = ExamGen.next();
  if (it.source === 'bank') bankN++; else tplN++;
  ExamGen.grade(it.refEn, it);
}
ok(bankN > 0, '200 道里一次题库都没出到');
ok(tplN > 0, '200 道里一次模板都没出到');

/* 5. 渲染用到的字段与 cinema.js 拼串逻辑一致（模拟那段 innerHTML） */
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const it = ExamGen.next();
const html =
  '<div class="exam-meta">' +
    '<span class="exam-tag">' + (it.source === 'bank' ? 'L1 真题同构' : 'L2 骨架拼装') + '</span>' +
    '<span class="exam-tag">' + esc(it.topic || '综合') + '</span>' +
    '<span class="exam-len">约 ' + it.zhLen + ' 字</span>' +
  '</div>' +
  '<div class="paper"><p class="paper-zh">' + esc(it.zh) + '</p></div>';
ok(html.indexOf('undefined') === -1, '渲染串里出现 undefined: ' + html.slice(0, 120));
ok(html.indexOf('class="paper-zh"') !== -1, '缺少纸面容器');
ok(!/[\u0000]/.test(html), '出现空字符');

console.log('smoke pass=' + pass + ' bank=' + bankN + ' tpl=' + tplN);
console.log('样例分数：满分 ' + full.score + ' / 半篇 ' + half.score + ' / 中文 ' + chinese.score + ' / 空 ' + empty.score);
