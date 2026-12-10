# 六级翻译题库（L1 / L2）

离线题库与句式骨架库，供游戏内「书桌 · 翻译练习」调用。出题与判分全部在浏览器本地完成，不消耗大模型 token。

## 目录结构

```
tools/exam-bank/
  l1-01-history.json       L1 源数据：历史文化 3 题
  l1-02-festival.json      L1 源数据：传统节俗 3 题
  l1-03-econ-tech.json     L1 源数据：经济科技 3 题
  l1-04-education.json     L1 源数据：教育校园 3 题
  l1-05-society.json       L1 源数据：社会民生 3 题
  l1-06-travel.json        L1 源数据：地理旅游 3 题
  l2-templates.json        L2 源数据：30 个句式骨架（每主题 5–9 个）
  build_exam_bank.py       校验 + 生成 js 数据文件
  selftest.js              出题/判分自测（3 万条断言）
  sample.js                抽检：打印生成的中英段落
  histogram.js             抽检：打印拼装字数分布
js/
  exam-questions.js        【自动生成】window.CET6_EXAM_QUESTIONS
  exam-templates.js        【自动生成】window.CET6_EXAM_TEMPLATES
  exam-gen.js              【手写】window.ExamGen 出题 + 判分引擎
```

## 常用命令

```powershell
python tools\exam-bank\build_exam_bank.py   # 校验并重新生成 js 数据
node  tools\exam-bank\selftest.js           # 自测
node  tools\exam-bank\smoke-wire.js         # 接入冒烟测试（出题→渲染字段→判分→记录）
node  tools\exam-bank\sample.js 5           # 抽检 5 段模板题
node  tools\exam-bank\sample.js 2 bank      # 抽检 2 道题库题
node  tools\exam-bank\histogram.js          # 拼装字数分布
```

`build_exam_bank.py` 校验不通过会以非 0 退出并打印原因，**不会覆盖已生成的 js 文件**。

## 校验规则（机器强制）

L1 每道题：

- 段落 140–180 个汉字（标点不计）
- 采分点 6–9 个，`weight` 合计正好 100
- 每个采分点的 `zh` 必须在段落原文里**原样连续命中**
- 每个采分点的主译 `en[0]` 必须出现在 `refEn` 里（否则评分永远判错）
- `id` 唯一，段落开头 12 字不重复

L2 每个模板：

- `pattern_zh` 与 `pattern_en` 的占位符集合完全一致，且与 `slots` 一致
- 每个槽位的 `zh[]` 与 `en[]` 长度相等，同 index 一一对应
- `fixed_points[].zh` 必须在 `pattern_zh` 中原样命中，主译必须在 `pattern_en` 中命中
- `combination_count` 必须等于各槽位候选数的乘积
- `role` 必须是 `open` / `body` / `close` 之一
- `sub`（子话题）非空，`near`（可相邻子话题）是非空列表、不能含自己、不能引用库里不存在的子话题
- 每个主题都必须同时有 `open`、`body`、`close` 三种位次，缺一个就拼不出段落
- 3000 次拼装模拟必须 100% 落在 140–180 字
- **3000 次拼装里必须有 95% 以上是单主题成段**（每主题 ≥5 个模板才可能做到）
- **3000 次拼装里必须有 95% 以上以收尾句（`close`）结束**
- **相邻两句子话题相容率 ≥ 85%**（`selftest.js` 里按 200 段实测断言，当前 90.7%）

## 位次（role）

每个模板标注自己在段落里的位置，拼出来的段落才有「开场 → 展开 → 收尾」的结构，而不是同主题句子随机并列。

| 位次 | 作用 | 例子 |
| --- | --- | --- |
| `open` | 开场：立话题、给背景（「X 是中国现存最完整的…」/「随着…的发展」/「近年来，每逢…」） | 每段第 1 句，且只有一个 |
| `body` | 展开：补细节、举现象、给做法 | 中间若干句，0–3 句 |
| `close` | 收尾：落到今天、落到意义、落到措施与结果 | 每段最后 1 句 |

当前的位次分布：

| 主题 | 模板数 | open / body / close |
| --- | --- | --- |
| 历史文化 | 7 | 2 / 3 / 2 |
| 传统节俗 | 7 | 2 / 3 / 2 |
| 地理旅游 | 7 | 2 / 3 / 2 |
| 经济科技 | 7 | 2 / 3 / 2 |
| 社会民生 | 9 | 2 / 4 / 3 |
| 教育校园 | 9 | 3 / 3 / 3 |

扩容已分两批完成：社会民生与教育校园各 5 → 9；历史文化 / 传统节俗 / 经济科技 / 地理旅游各 5 → 7。

## 子话题（sub / near）

位次管「这句在段落里干什么」，子话题管「这句跟上一句搭不搭」。每主题 5–9 个模板分成 5 个子话题：

| 主题 | 子话题 |
| --- | --- |
| 历史文化 | 古迹 / 技艺 / 文物 / 思想 / 文字 |
| 传统节俗 | 节庆 / 习俗 / 饮食 / 出行 / 民俗活动 |
| 经济科技 | 技术 / 平台 / 消费 / 能源 / 创业 |
| 教育校园 | 学业 / 校园资源 / 在线 / 实践 / 公平 |
| 社会民生 | 城市治理 / 社区服务 / 养老 / 绿色生活 / 健康 |
| 地理旅游 | 景点 / 出行 / 乡村旅游 / 遗产 / 城市游 |

`near` 写的是「可以挨着我的子话题」，比如 `社区服务: [养老, 城市治理, 健康, 绿色生活]` —— 意思是「讲完社区服务站，接着讲养老 / 绿色出行 / 健康都不难受」。

拼装时按相容度排序，**不做硬过滤**（否则组合空间会被砍光）：相容的排前面先试，不相容的排后面兜底。

## 拼装策略（python 与 js 必须一致）

1. 先随机定一个主题，只在这个主题的模板里拼，最多重试 10 次；
2. 每次拼：先定开场句，再**先把收尾句的字数预留出来**（`budget = 180 - 收尾句字数`），然后在预算内挑展开句，最后接上收尾句；
3. 收尾句放不进去（超 180 或撞了段首）、或者总字数不到 140，就整段作废重来，绝不把段落结束在展开句上；
4. 单主题确实凑不出，才按「同族中性 → 同族其余 → 异族中性 → 异族其余」补句；
5. 每拼一句前检查三件事：加上去会不会超预算、这句开头两个字是否和已选句子撞头（防「随着…随着…」）、凑够 148 字就停。

## 运行时接口

```js
ExamGen.next({ topic?, difficulty?, source?: 'auto'|'bank'|'template' })
ExamGen.grade(text, item)     // -> { score(0-15), band, bandLabel, coverage, hits, misses, notes }
ExamGen.gradeAsync(text, item) // 挂了 llmGrader 时才有额外动作
ExamGen.record(result)         // 记历史，影响后续加权抽题
ExamGen.stats()                // 题库规模 + 各主题薄弱度
ExamGen.setLlmGrader(fn)       // 可选：大模型细评钩子
```

`item` 统一结构（无论来自题库还是模板）：

```js
{
  id, source: 'bank' | 'template', topic, difficulty, zhLen,
  zh, refEn,
  scoringPoints: [{ id, zh, en: [...], weight }],   // weight 合计 100
  words: [],
  meta: { templates: [...] }                        // 仅模板题
}
```

## 接入状态（已接）

`js/cinema.js` 的 `startTranslationTask()` 已改为走 ExamGen：

```js
const item = window.ExamGen.next();            // 取代原来的固定 6 句 TASK_TRANSLATIONS
const result = window.ExamGen.grade(text, item);
window.ExamGen.record(result);
```

`action.html` 已在 `cet6.js` 之后按序引入三个脚本；`styles.css` 末尾追加了段落翻译用的样式（`.exam-meta` / `.task-textarea--para` / `.score-card` / `.ref-panel` 等）。

页面里按顺序引入：`exam-questions.js` → `exam-templates.js` → `exam-gen.js`。

## 已知边界（务必知道）

1. **L1 是「真题同构题」，不是真题原文**。`source: "simulated"`。要用真真题，按同一 schema 手工录入即可混入同一个池子。
2. ~~L2 段内没有结构~~ **已解决**：模板标了 `role` 位次，拼装按「开场 → 展开 → 收尾」走，3000 次模拟 100% 以收尾句结束。
3. ~~同主题内的子话题会跳~~ **已缓解**：加了 `sub` 子话题 + `near` 相邻白名单，拼装按相容度排序。两批扩容后相邻句相容率 99.3%（余下是兜底）。
3. **槽位是正交设计，不是语义配对**。同一槽位内的值可任意互换，但跨槽位偶尔仍会撞出偏松的搭配（如「阅览室 + 参加兴趣活动」）。容易出错的槽位已经泛化过，根治需要 `pairs` 约束表。
4. **判分是采分点短语匹配，不是语义评分**。同义替换只有写进 `en` 数组才认。`coverage ≥ 85%` 即给满档，避免过度惩罚意译。
5. **段首两字去重**只拦「随着…随着…」这类连接词重复，拦不住语义重复（如两句都在讲老年人）。
