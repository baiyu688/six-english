#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""CET-6 翻译题库构建与校验

用法：
    python tools/exam-bank/build_exam_bank.py

做的事：
  1. 读取 tools/exam-bank/l1-*.json（L1 真题同构题库）
  2. 读取 tools/exam-bank/l2-templates.json（L2 句式骨架库）
  3. 机器校验（采分点必须能在原文原样命中 / 权重合计 100 / 槽位中英一一对应）
  4. 用与 js/exam-gen.js 一致的拼装算法跑压力模拟，确认能稳定产出 140-180 字段落
  5. 校验全部通过后，写出 js/exam-questions.js 与 js/exam-templates.js

任何一条校验失败都会打印问题并以非 0 退出码结束，不覆盖已有 js 文件。
"""

import glob
import json
import os
import random
import re
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
BANK_DIR = os.path.join(ROOT, "tools", "exam-bank")
JS_DIR = os.path.join(ROOT, "js")

CJK_RE = re.compile(r"[\u4e00-\u9fff]")
PH_RE = re.compile(r"\{([A-Za-z_][A-Za-z0-9_]*)\}")

MIN_LEN = 140
MAX_LEN = 180
TARGET_LEN = 148
RESERVE_CLOSE = 45          # 给收尾句留的位置

errors = []
warnings = []


def cjk_len(text):
    return len(CJK_RE.findall(text or ""))


def err(where, msg):
    errors.append("%s: %s" % (where, msg))


def warn(where, msg):
    warnings.append("%s: %s" % (where, msg))


# ---------------------------------------------------------------- L1 校验

def load_l1():
    files = sorted(glob.glob(os.path.join(BANK_DIR, "l1-*.json")))
    if not files:
        err("L1", "没有找到任何 l1-*.json 源文件")
        return []
    items = []
    for path in files:
        name = os.path.basename(path)
        with open(path, "r", encoding="utf-8") as fh:
            data = json.load(fh)
        file_topic = data.get("topic")
        for item in data.get("items", []):
            item["_file"] = name
            items.append(item)
            check_l1_item(item, file_topic, name)
    check_l1_unique(items)
    return items


def check_l1_item(item, file_topic, name):
    wid = "%s/%s" % (name, item.get("id", "?"))
    for field in ("id", "source", "topic", "difficulty", "zh", "refEn", "scoringPoints"):
        if field not in item:
            err(wid, "缺少字段 %s" % field)
            return

    if file_topic and item["topic"] != file_topic:
        err(wid, "topic「%s」与文件主题「%s」不一致" % (item["topic"], file_topic))

    if item["difficulty"] not in (1, 2, 3):
        err(wid, "difficulty 必须是 1/2/3，当前 %r" % item["difficulty"])

    length = cjk_len(item["zh"])
    item["zh_len"] = length
    if not (MIN_LEN <= length <= MAX_LEN):
        err(wid, "段落汉字数 %d 不在 %d-%d 区间" % (length, MIN_LEN, MAX_LEN))

    if len(item["refEn"]) < 120:
        err(wid, "refEn 过短（%d 字符），不像完整段落" % len(item["refEn"]))

    points = item["scoringPoints"]
    if not (6 <= len(points) <= 9):
        err(wid, "采分点数量 %d 不在 6-9 区间" % len(points))

    total = 0
    seen = set()
    ref_lower = item["refEn"].lower()
    for sp in points:
        sid = sp.get("id", "?")
        where = "%s/%s" % (wid, sid)
        zh_frag = sp.get("zh", "")
        en_list = sp.get("en") or []
        weight = sp.get("weight")

        if not zh_frag:
            err(where, "采分点 zh 为空")
            continue
        if zh_frag in seen:
            err(where, "采分点 zh 重复：%s" % zh_frag)
        seen.add(zh_frag)

        if zh_frag not in item["zh"]:
            err(where, "采分点「%s」无法在原文中原样命中（最致命的一类错误）" % zh_frag)
        n = cjk_len(zh_frag)
        if not (3 <= n <= 20):
            err(where, "采分点中文长度 %d 不在 3-20 区间：%s" % (n, zh_frag))

        if not isinstance(en_list, list) or not en_list:
            err(where, "采分点 en 必须是非空数组")
            en_list = []
        if len(en_list) > 3:
            warn(where, "采分点 en 有 %d 个备选，建议不超过 3 个" % len(en_list))
        if en_list and en_list[0].lower() not in ref_lower:
            err(where, "主译「%s」没有出现在 refEn 里（评分会永远判错）" % en_list[0])
        for alt in en_list:
            if not isinstance(alt, str) or not alt.strip():
                err(where, "en 数组里有空值或非字符串")

        if not isinstance(weight, int) or weight <= 0:
            err(where, "weight 必须是正整数")
        else:
            total += weight

    if total != 100:
        err(wid, "采分点权重合计 %d，必须正好 100" % total)

    words = item.get("words") or []
    if not (3 <= len(words) <= 6):
        err(wid, "words 数量 %d 不在 3-6 区间" % len(words))
    for w in words:
        if not isinstance(w, str) or w != w.lower():
            err(wid, "words 里的「%r」应为小写原形" % (w,))


def check_l1_unique(items):
    ids, zhs = {}, {}
    for item in items:
        i = item.get("id")
        if i in ids:
            err("L1", "id 重复：%s（%s 与 %s）" % (i, ids[i], item.get("_file")))
        ids[i] = item.get("_file")
        head = (item.get("zh") or "")[:12]
        if head in zhs:
            err("L1", "题目疑似重复（开头 12 字相同）：%s / %s" % (zhs[head], i))
        zhs[head] = i


# ---------------------------------------------------------------- L2 校验

def load_l2():
    path = os.path.join(BANK_DIR, "l2-templates.json")
    if not os.path.exists(path):
        err("L2", "缺少 l2-templates.json")
        return []
    with open(path, "r", encoding="utf-8") as fh:
        data = json.load(fh)
    templates = data.get("templates", [])
    if not templates:
        err("L2", "模板库为空")
    ids = set()
    for tpl in templates:
        check_l2_template(tpl)
        tid = tpl.get("id")
        if tid in ids:
            err("L2", "模板 id 重复：%s" % tid)
        ids.add(tid)
    for topic in sorted({t.get("topic") for t in templates}):
        for role in ("open", "body", "close"):
            n = sum(1 for t in templates if t.get("topic") == topic and t.get("role") == role)
            if n < 1:
                err("L2", "主题「%s」缺少 %s 位次的模板，段落将拼不出来" % (topic, role))
    return templates


def check_l2_template(tpl):
    tid = tpl.get("id", "?")
    for field in ("id", "topic", "pattern_zh", "pattern_en", "slots", "fixed_points"):
        if field not in tpl:
            err(tid, "缺少字段 %s" % field)
            return

    zh_ph = set(PH_RE.findall(tpl["pattern_zh"]))
    en_ph = set(PH_RE.findall(tpl["pattern_en"]))
    slots = tpl["slots"]

    if zh_ph != en_ph:
        err(tid, "中英骨架占位符不一致：zh 多出 %s，en 多出 %s"
            % (sorted(zh_ph - en_ph), sorted(en_ph - zh_ph)))
    if zh_ph != set(slots):
        err(tid, "槽位定义与占位符不一致：占位符 %s，槽位 %s"
            % (sorted(zh_ph), sorted(slots)))

    if not (3 <= len(slots) <= 5):
        err(tid, "槽位数 %d 不在 3-5 区间" % len(slots))

    product = 1
    for name, slot in slots.items():
        zh_vals = slot.get("zh") or []
        en_vals = slot.get("en") or []
        if len(zh_vals) != len(en_vals):
            err(tid, "槽位 %s 的 zh（%d）与 en（%d）长度不相等，中英无法一一对应"
                % (name, len(zh_vals), len(en_vals)))
        if len(zh_vals) < 3:
            err(tid, "槽位 %s 只有 %d 个候选值，少于 3 个" % (name, len(zh_vals)))
        for a, b in zip(zh_vals, en_vals):
            if cjk_len(a) == 0:
                err(tid, "槽位 %s 的中文值「%s」不含汉字" % (name, a))
            if not b.strip():
                err(tid, "槽位 %s 有空的英文值" % name)
        product *= len(zh_vals)

    if tpl.get("combination_count") != product:
        err(tid, "combination_count 应为 %d，实际写的是 %r"
            % (product, tpl.get("combination_count")))

    fixed = tpl["fixed_points"]
    if not (2 <= len(fixed) <= 4):
        err(tid, "fixed_points 数量 %d 不在 2-4 区间" % len(fixed))
    en_lower = tpl["pattern_en"].lower()
    for fp in fixed:
        frag = fp.get("zh", "")
        if frag not in tpl["pattern_zh"]:
            err(tid, "fixed_points「%s」无法在 pattern_zh 中原样命中" % frag)
        if "{*" in frag or PH_RE.search(frag):
            err(tid, "fixed_points「%s」不能包含占位符" % frag)
        en_list = fp.get("en") or []
        if not en_list:
            err(tid, "fixed_points「%s」缺少英文" % frag)
        elif en_list[0].lower() not in en_lower:
            err(tid, "fixed_points「%s」的主译「%s」没有出现在 pattern_en 里"
                % (frag, en_list[0]))
        if not isinstance(fp.get("weight"), int) or fp.get("weight", 0) <= 0:
            err(tid, "fixed_points「%s」的 weight 必须是正整数" % frag)

    if not isinstance(tpl.get("sub"), str) or not tpl["sub"].strip():
        err(tid, "sub（子话题）不能为空")
    if not isinstance(tpl.get("near"), list) or not tpl["near"]:
        err(tid, "near（可相邻子话题）必须是非空列表")
    elif tpl["sub"] in tpl["near"]:
        err(tid, "near 里不该再写自己的子话题")

    if tpl.get("role") not in ("open", "body", "close"):
        err(tid, "role 必须是 open/body/close，当前 %r" % tpl.get("role"))

    skeleton = cjk_len(PH_RE.sub("", tpl["pattern_zh"]))
    if not (5 <= skeleton <= 60):
        err(tid, "骨架固定汉字数 %d 不在 5-60 区间，成品句会过长或过短" % skeleton)


# ------------------------------------------------- 与运行时一致的拼装模拟

def render(text, values):
    def sub(match):
        return values.get(match.group(1), match.group(0))
    return PH_RE.sub(sub, text)


def pick_indexes(tpl, rng):
    return {name: rng.randrange(len(slot["zh"])) for name, slot in tpl["slots"].items()}


def pick_values(tpl, idx):
    return {name: tpl["slots"][name]["zh"][i] for name, i in idx.items()}


def render_tpl(tpl, rng):
    idx = pick_indexes(tpl, rng)
    vals = pick_values(tpl, idx)
    return render(tpl["pattern_zh"], vals), render(tpl["pattern_en"], vals), vals


FAMILY = {
    "历史文化": "人文", "传统节俗": "人文", "地理旅游": "人文",
    "经济科技": "社会", "教育校园": "社会", "社会民生": "社会",
}


def family_of(topic):
    return FAMILY.get(topic, "通用")


def by_role(pool, role):
    return [t for t in pool if t.get("role") == role]


def compatible(a, b):
    """两个模板的子话题能不能挨在一起。"""
    if a.get("sub") == b.get("sub"):
        return True
    if b.get("sub") in (a.get("near") or []):
        return True
    if a.get("sub") in (b.get("near") or []):
        return True
    return False


def order_by_sub(cands, last, rng):
    """相容的排前面，不相容的排后面（不删，兜底还能用）。"""
    good, bad = [], []
    for c in cands:
        if compatible(last, c):
            good.append(c)
        else:
            bad.append(c)
    rng.shuffle(good)
    rng.shuffle(bad)
    return good + bad


def paragraph(pool, rng):
    """开场句 + 若干展开句 + 收尾句；展开句优先挑跟上一句子话题相容的。"""
    opens = by_role(pool, "open")
    bodies = by_role(pool, "body")
    closes = by_role(pool, "close")
    if not opens or not closes:
        return None

    opener = rng.choice(opens)
    zh_o, en_o, v_o = render_tpl(opener, rng)

    chosen = [opener]
    zhs, ens, vs = [zh_o], [en_o], [v_o]
    heads = {zh_o[:2]}
    total = cjk_len(zh_o)
    budget = MAX_LEN - RESERVE_CLOSE

    pending = bodies[:]
    while pending and total < TARGET_LEN:
        picked = None
        for tpl in order_by_sub(pending, chosen[-1], rng):
            zh_b, en_b, v_b = render_tpl(tpl, rng)
            if zh_b[:2] in heads:
                continue
            if total + cjk_len(zh_b) > budget:
                continue
            picked = (tpl, zh_b, en_b, v_b)
            break
        if not picked:
            break
        tpl, zh_b, en_b, v_b = picked
        pending.remove(tpl)
        chosen.append(tpl)
        zhs.append(zh_b)
        ens.append(en_b)
        vs.append(v_b)
        heads.add(zh_b[:2])
        total += cjk_len(zh_b)

    for tpl in order_by_sub(closes, chosen[-1], rng):
        zh_c, en_c, v_c = render_tpl(tpl, rng)
        if zh_c[:2] in heads:
            continue
        if total + cjk_len(zh_c) > MAX_LEN:
            continue
        if total + cjk_len(zh_c) < MIN_LEN:
            continue
        chosen.append(tpl)
        zhs.append(zh_c)
        ens.append(en_c)
        vs.append(v_c)
        total += cjk_len(zh_c)
        return "".join(zhs), " ".join(ens), chosen

    return None


def build_one(templates, rng, attempts=10):
    """与 js/exam-gen.js 的 assemble 保持同一套逻辑。"""
    topics = sorted({t["topic"] for t in templates})
    topic = rng.choice(topics)
    fam = family_of(topic)
    pool = [t for t in templates if t["topic"] == topic]

    for _ in range(attempts):
        got = paragraph(pool, rng)
        if got:
            return got

    # 兜底：本主题位次不够，才允许借同族 / 其他主题的句子
    rest = [t for t in templates if t["topic"] != topic and family_of(t["topic"]) == fam and t.get("neutral")]
    rest += [t for t in templates if t["topic"] != topic and family_of(t["topic"]) == fam and not t.get("neutral")]
    rest += [t for t in templates if family_of(t["topic"]) != fam and t.get("neutral")]
    rest += [t for t in templates if family_of(t["topic"]) != fam and not t.get("neutral")]
    for _ in range(attempts):
        got = paragraph(pool + rest, rng)
        if got:
            return got
    return "", "", []


def simulate(templates, rounds=3000):
    rng = random.Random(20261210)
    lengths = []
    leftover_ph = 0
    single_topic = 0
    with_close = 0
    sentences = 0
    pairs = 0
    pairs_ok = 0
    for _ in range(rounds):
        zh, en, chosen = build_one(templates, rng)
        for i in range(len(chosen) - 1):
            pairs += 1
            if compatible(chosen[i], chosen[i + 1]):
                pairs_ok += 1
        lengths.append(cjk_len(zh))
        sentences += len(chosen)
        if chosen and len({t["topic"] for t in chosen}) == 1:
            single_topic += 1
        if chosen and chosen[-1].get("role") == "close":
            with_close += 1
        if "{" in zh or "{" in en:
            leftover_ph += 1
    lengths.sort()
    inside = sum(1 for n in lengths if MIN_LEN <= n <= MAX_LEN)
    return {
        "rounds": rounds,
        "min": lengths[0],
        "p05": lengths[int(rounds * 0.05)],
        "median": lengths[rounds // 2],
        "p95": lengths[int(rounds * 0.95)],
        "max": lengths[-1],
        "within": inside / rounds,
        "single_topic": single_topic / rounds,
        "with_close": with_close / rounds,
        "sentences": sentences / rounds,
        "adjacent_ok": (pairs_ok / pairs) if pairs else 1.0,
        "leftover_placeholder": leftover_ph,
    }


# ---------------------------------------------------------------- 输出

def write_js(name, var_name, payload, header):
    if not os.path.isdir(JS_DIR):
        os.makedirs(JS_DIR)
    body = json.dumps(payload, ensure_ascii=False, indent=2)
    content = "%s\n%s = %s;\n" % (header, var_name, body)
    path = os.path.join(JS_DIR, name)
    with open(path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(content)
    return path


def main():
    l1 = load_l1()
    l2 = load_l2()

    stats = None
    if l2 and not errors:
        stats = simulate(l2)
        if stats["within"] < 0.98:
            err("L2", "拼装模拟只有 %.1f%% 落在 %d-%d 字，模板长度需要调整"
                % (stats["within"] * 100, MIN_LEN, MAX_LEN))
        if stats["leftover_placeholder"]:
            err("L2", "拼装后仍有未替换的占位符：%d 次" % stats["leftover_placeholder"])
        if stats["single_topic"] < 0.95:
            err("L2", "只有 %.1f%% 的段落是单主题的，同一主题模板不够，会串到别的主题"
                % (stats["single_topic"] * 100))
        if stats["with_close"] < 0.95:
            err("L2", "只有 %.1f%% 的段落以收尾句结束，位次规则没生效"
                % (stats["with_close"] * 100))

    print("=" * 66)
    print("L1 题库：%d 题" % len(l1))
    for topic in sorted({i["topic"] for i in l1}):
        group = [i for i in l1 if i["topic"] == topic]
        lens = "/".join(str(i["zh_len"]) for i in group)
        print("  - %-6s %d 题，汉字数 %s" % (topic, len(group), lens))
    print("L2 模板：%d 个" % len(l2))
    if stats:
        print("  拼装模拟 %d 次：min %d / p05 %d / 中位 %d / p95 %d / max %d"
              % (stats["rounds"], stats["min"], stats["p05"], stats["median"],
                 stats["p95"], stats["max"]))
        print("  落在 %d-%d 字：%.1f%%" % (MIN_LEN, MAX_LEN, stats["within"] * 100))
        print("  子话题相容的相邻句：%.1f%%" % (stats["adjacent_ok"] * 100))
        print("  单主题成段：%.1f%% / 以收尾句结束：%.1f%%（平均 %.1f 句）"
              % (stats["single_topic"] * 100, stats["with_close"] * 100, stats["sentences"]))
    combos = sum(t.get("combination_count", 0) for t in l2)
    print("  模板组合空间合计：%d 种段落骨架" % combos)

    if warnings:
        print("-" * 66)
        print("警告 %d 条：" % len(warnings))
        for w in warnings:
            print("  ! " + w)

    if errors:
        print("=" * 66)
        print("校验失败 %d 条，已中止，未写入 js：" % len(errors))
        for e in errors:
            print("  x " + e)
        return 1

    header_l1 = ("/* 自动生成，请勿手改。源文件：tools/exam-bank/l1-*.json\n"
                 " * 生成器：tools/exam-bank/build_exam_bank.py\n"
                 " * 六级段落翻译同构题库（source=simulated，非官方真题原文）。 */")
    header_l2 = ("/* 自动生成，请勿手改。源文件：tools/exam-bank/l2-templates.json\n"
                 " * 生成器：tools/exam-bank/build_exam_bank.py\n"
                 " * L2 句式骨架库：运行时填槽即可得到段落与参考译文。 */")

    p1 = write_js("exam-questions.js", "window.CET6_EXAM_QUESTIONS", l1, header_l1)
    p2 = write_js("exam-templates.js", "window.CET6_EXAM_TEMPLATES", l2, header_l2)
    print("=" * 66)
    print("已写入：")
    print("  " + p1)
    print("  " + p2)
    return 0


if __name__ == "__main__":
    sys.exit(main())
