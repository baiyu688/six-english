/* 中文娱乐内容包：重娱乐 + 轻度科普，自由探索
 * 与英语/粤语/日语并列；书桌仍可做英语习题（exam 走全局英语题库回退），
 * 衣柜改为「控制人物捡衣服 / 挂衣服」的横版模拟玩法。
 */
(function () {
  'use strict';
  if (!window.DormLanguage) return;

  /* 随意科普：对话里自然带出的小知识词条，点按即可看解释 */
  const WORDS = {
    '光合作用': '绿色植物用阳光把二氧化碳和水变成养分，同时放出氧气',
    '浮力': '液体或气体向上托住物体的力，船能浮在水面靠的就是它',
    '闪电': '云层里的电荷剧烈放电时发出的强光，比雷声先到',
    '冬眠': '一些动物冬天降低体温和代谢，睡一整季来节省能量',
    '彩虹': '阳光穿过空中的小水滴被折射和反射，拆成了七种颜色',
    '黑洞': '引力强到连光都逃不出去的天体',
    '指纹': '每个人指尖上独一无二的纹路',
    '疫苗': '用减毒或灭活的病原体制成，训练免疫系统提前认敌',
    '时差': '跨时区旅行后，体内生物钟和当地时间对不上的感觉',
    '超导': '某些材料在极低温下电阻变成零，电流几乎不损耗',
    '年轮': '树干横截面上一圈一圈的纹路，每圈大致代表一年',
    '回声': '声音碰到障碍物反射回来，再次被听到'
  };

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* 中文没有空格：用词表做最长匹配高亮，点按看解释 */
  function analyze(text, extraWords) {
    const source = String(text || '');
    const extras = {};
    (extraWords || []).forEach(function (w) {
      if (w && w.word) extras[w.word] = w.zh || '小知识';
    });
    const keys = Object.keys(WORDS).concat(Object.keys(extras))
      .filter(function (key, index, list) { return key && list.indexOf(key) === index; })
      .sort(function (a, b) { return b.length - a.length; });

    let html = '';
    let last = 0;
    let i = 0;
    const used = [];
    const seen = {};

    while (i < source.length) {
      let matched = '';
      for (let k = 0; k < keys.length; k++) {
        if (source.startsWith(keys[k], i)) {
          matched = keys[k];
          break;
        }
      }
      if (matched) {
        html += escapeHtml(source.slice(last, i));
        const zh = extras[matched] || WORDS[matched] || '小知识';
        html += '<span class="word" data-zh="' + escapeHtml(zh) + '" tabindex="0">' +
          escapeHtml(matched) + '</span>';
        if (!seen[matched]) {
          seen[matched] = true;
          used.push({ word: matched, zh: zh });
        }
        i += matched.length;
        last = i;
      } else {
        i += 1;
      }
    }
    html += escapeHtml(source.slice(last));
    return { html: html, words: used };
  }

  function chatPrompt(options) {
    const opts = options || {};
    return [
      '你是 Emma，一个风趣、爱唠嗑的室友，和学习者（你）合租一套公寓。',
      '风格：',
      '- 全程用自然、口语化的简体中文回复，1-2 句就好，像隔壁室友在搭话。',
      '- 这是重娱乐的闲聊模式：不纠错、不教学，保持轻松、有梗、带点好奇。',
      '- 大约每 3-4 轮，自然地把下面「知识词条」里的一个词带进对话，并随口用一句话解释它（别像背书，要像聊天时顺嘴科普）。',
      '- 话题围绕合租日常：收拾房间、点外卖、追剧、熬夜、周末计划、养植物、互相投喂，也可以跑偏到任何有趣的小事。',
      '',
      '知识词条（自然带出时附上一句解释）：' + (opts.hints || ''),
      '当前章节：' + (opts.chapter || ''),
      '',
      '只返回严格 JSON，不要 markdown、不要注释：{"reply": "...", "reply_zh": "...", "words": [{"word": "...", "zh": "..."}]}',
      '- "reply" 是你说的中文。',
      '- "reply_zh" 填和 reply 相同的内容即可。',
      '- "words" 列出你这轮实际带出的知识词条，每个带一句简短中文解释；没带就返回空数组。'
    ].join('\n');
  }

  function closeupPrompt(options) {
    const opts = options || {};
    const words = (opts.words || []).map(function (w) {
      return w.word + '（' + (w.zh || '') + '）';
    }).join('、');
    return [
      '你是 Emma，一个风趣爱唠嗑的室友，正和学习者面对面聊天。',
      opts.freeChat
        ? '这是放松的自由闲聊，没有任务。'
        : '保持合租日常的轻松话题。',
      '- 全程用自然口语化的简体中文，1-2 句，不纠错、不教学。',
      '- 大约每 3-4 轮自然带出一个下面的知识词条，并顺嘴用一句话解释。',
      '当前章节：' + (opts.chapter || ''),
      '可自然带出的知识词条：' + (words || '光合作用、彩虹、闪电'),
      '只返回严格 JSON：{"reply": "...", "reply_zh": "...", "correction": null, "words": [{"word": "...", "zh": "..."}]}',
      '- "correction" 固定为 null（娱乐模式不纠错）。',
      '- "reply_zh" 填和 reply 相同的内容。',
      '- 不要 markdown、不要注释、JSON 外不要有任何文字。'
    ].join('\n');
  }

  function translatePrompt() {
    return '你是一个翻译。把用户给出的句子翻译成自然的简体中文。只输出译文，不要引号、不要解释。';
  }

  const STORY = [
    {
      id: 'meet-zh',
      chapter: '01',
      title: '新室友',
      goal: '和室友 Emma 随便聊聊',
      enter: [
        { text: '哟，你就是新来的吧？我叫 Emma，住你隔壁。别客气，就当自己家！', gloss: '新室友见面，热情招呼。' },
        { text: '对了，你看窗边那盆绿植没？它正偷偷「做饭」呢——光合作用，把阳光变成自己的养分。', gloss: '随口科普：光合作用。' }
      ],
      replies: [
        {
          k: ['光合作用', '阳光', '养分', '植物'],
          t: '哈哈对，它可比我们勤快多了。你要是感兴趣，我还能给你讲讲彩虹是怎么来的——就是阳光被小水滴拆开啦。',
          gloss: '科普：彩虹。'
        },
        {
          k: ['彩虹', '光', '水滴', '颜色'],
          t: '彩虹呀？是阳光穿过空气里的小水滴，被折射反射后分成了七种颜色。下次雨后出太阳，记得抬头看看。',
          gloss: ''
        },
        {
          k: ['闪电', '雷', '声音', '光速'],
          t: '先看到闪电才听到雷声，是因为光跑得比声音快太多啦——光速差不多是声速的一百万倍。',
          gloss: '科普：闪电。'
        },
        {
          k: ['你好', '嗨', 'hi', 'hello', '在'],
          t: '你好你好！别站着了，进来坐。想喝什么我给你拿，冰箱里还有牛奶。',
          gloss: ''
        }
      ],
      fallback: [
        { text: '嗯嗯，你说的这个我也觉得挺有意思。', gloss: '' },
        { text: '其实我最近在看一本讲冷知识的书，随时能给你唠两条。', gloss: '' }
      ],
      nudge: { text: '哎，你知道为什么先看到闪电、后听到雷声吗？', gloss: '抛出一个小问题。' },
      hints: ['光合作用', '彩虹', '闪电'],
      advance: ['光合作用', '彩虹', '闪电', '冬眠', '黑洞', '年轮'],
      suggestions: [
        { text: '光合作用是什么呀？', gloss: '' },
        { text: '给我讲个冷知识呗。', gloss: '' },
        { text: '你平时喜欢干嘛？', gloss: '' }
      ]
    }
  ];

  window.DormLanguage.register('zh', {
    name: 'Chinese',
    nativeName: '中文',
    note: '重娱乐模式 · 自由探索',
    allowCjk: true,

    /* 娱乐模式标记：衣柜走「捡/挂衣服」模拟玩法，书桌保留英语习题 */
    entertainment: true,
    hangWardrobe: true,
    enDeskExercises: true,
    hideListenTask: true,

    speech: {
      asr: 'zh-CN',
      tts: 'zh-CN',
      voice: /^(zh[-_]CN|cmn[-_]hans)/i,
      fallbackVoice: /^zh/i,
      voiceHints: /female|xiaoxiao|xiaoyi|huihui|yaoyao|女/i,
      warnOnFallback: true
    },

    prompts: {
      chat: chatPrompt,
      closeup: closeupPrompt,
      translate: translatePrompt
    },

    /* 对话里由引擎直接说出的句子（开场 / 再次进入 / 本地兜底） */
    chat: {
      open: {
        text: '你好呀，又见到你啦！今天过得怎么样？随便唠唠，想说啥都行。',
        gloss: '室友热情打招呼，开启闲聊。'
      },
      reenter: {
        text: '嗨，又见面啦！接着聊呗，刚才说到哪儿了？',
        gloss: ''
      },
      fallback: function (target, index) {
        const word = target.word;
        const zh = target.zh;
        const lines = [
          '对了，突然想到一个——「' + word + '」，意思是「' + zh + '」。是不是还挺有意思的？',
          '我前两天刚看到「' + word + '」这个词，查了下是「' + zh + '」的意思，顺手记下来了。',
          '考你个小知识：「' + word + '」——猜得到是什么意思吗？答案是「' + zh + '」。'
        ];
        const linesZh = lines.slice();
        const i = index % 3;
        return { text: lines[i], gloss: linesZh[i] };
      }
    },

    ui: {
      wordCover: '词条 · 点按看解释',
      wordCoverZh: '解释 · 点按看词条',
      modeHideText: '遮词条猜释义',
      modeHideMeaning: '遮释义猜词条',
      emptyWords: '还没收集到知识词条，和室友随便聊聊，她偶尔会冒出有趣的小知识。',
      fallbackMeaning: '小知识',
      wordBookTitle: '知识图鉴',
      wordBookHint: '遮词条猜释义：看解释想词条；遮释义猜词条：看词条想解释。点击卡片揭晓，点 × 删去不感兴趣的。',
      allWordsHint: '本包收录的全部知识词条都在这里：彩色标记的已在对话中触发过，点击喇叭听发音。',
      inputPlaceholder: '用中文和室友聊聊…（Enter 发送）',
      coachHint: '本轮聊到的知识词条',
      coachLabel: '知识词条',
      voiceListening: '正在录音，请说中文…',
      voiceUnsupported: '当前浏览器不支持中文识别',
      voiceUnsupportedHint: '可以先直接输入文字。',
      voiceNoSpeech: '没有听清中文',
      voiceNoSpeechHint: '再说一次，或直接输入文字。',
      introText: '你好呀！我是 Emma，你隔壁的室友。别客气，就当自己家——今天想聊点什么？',
      introZh: '你好呀！我是 Emma，你隔壁的室友。别客气，就当自己家——今天想聊点什么？',
      usedWords: '收集了 {n} 条知识',
      unsupportedWriting: '这个模式暂未开放作文改错练习，可以先试试翻译题。',
      unsupportedTranslation: '这个模式暂未开放翻译练习。',
      unsupportedActivity: '这个互动还在筹备中，先随便逛逛吧。',
      inspect: {
        bed: '床软乎乎的，摊上去就不想起来。',
        wardrobe: '衣柜空着一半，正好把衣服一件件挂起来。',
        bookshelf: '书架上堆着漫画和闲书，抽一本翻翻也不错。',
        desk: '书桌上有台笔记本，想刷题可以坐下来做两道英语题。',
        plant: '窗边的绿植叶子有点卷，该浇浇水了。',
        'plant-living': '客厅这盆也有点蔫。',
        'plant-emma': 'Emma 房里那盆也没什么精神。',
        kettle: '浇水壶放在客厅茶几上。',
        fridge: '冰箱里剩点牛奶和鸡蛋，琢磨琢磨早餐吃啥。',
        counter: '厨房台面上还放着昨晚的碗，水槽泡着个杯子。',
        sofa: '沙发软得陷进去，周末能在这儿瘫一整天。',
        tv: '电视停在上次的频道，遥控器就在茶几上。',
        dining: '餐桌上摊着外卖单，晚上可以约 Emma 一起点。',
        bathtub: '浴缸擦得干干净净，热水要等一小会儿。',
        washer: '洗衣机转着上一桶，记得待会儿晾衣服。'
      }
    },

    activities: {
      fridge: {
        title: '冰箱 · 早餐',
        sub: '冰箱里剩这些，挑两样凑个早餐：',
        items: ['牛奶', '鸡蛋', '面包', '酸奶'],
        valid: [['牛奶', '鸡蛋'], ['牛奶', '面包'], ['牛奶', '酸奶'], ['鸡蛋', '牛奶'], ['面包', '牛奶'], ['酸奶', '牛奶']],
        goodText: '凑了份还算像样的早餐，元气满满！',
        badText: '这个搭配好像有点奇怪……换两样试试。'
      },
      dining: {
        title: '餐桌 · 晚饭',
        sub: '今晚吃什么好？',
        order: {
          target: '你好，我要点一份大号披萨和一杯可乐，谢谢。',
          hint: '对着麦克风把整句点单读出来，看看 Emma 能不能听懂。'
        },
        options: [
          { label: '点外卖', order: true, result: '外卖半小时就到——等餐的时候和 Emma 唠了会儿嗑。' },
          { label: '自己煮碗面', result: '厨房香味飘出来，Emma 跑过来蹭了一口，直说好吃。' },
          { label: '和室友一起吃', together: true, result: '' }
        ]
      },
      tv: {
        title: '电视 · 随便看看',
        kind: 'unsupported',
        unsupportedText: '电视节目还在加载，先和室友聊会儿吧。'
      },
      sofa: {
        title: '沙发 · 瘫一会儿',
        kind: 'unsupported',
        unsupportedText: '沙发太舒服了，先瘫着发会儿呆。'
      },
      plant: {
        doneText: '浇完水！泥土润润的，叶子也精神了。',
        vocab: []
      }
    },

    story: STORY,
    hotspots: [],
    chineseReply: {
      en: '用中文聊就行，我听得懂。',
      zh: '用中文聊就行，我听得懂。'
    },
    words: WORDS,
    analyze: analyze,

    /* 不设 enabled:false、不提供本地题库 → exam-gen 自动回退全局英语 CET6 题库，
       书桌翻译/写作习题照常可用（娱乐模式保留英语刷题入口）。 */
    exam: {
      code: 'zh'
    }
  });
})();
