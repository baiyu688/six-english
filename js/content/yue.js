/* 粤语最小内容包（验证用）：1 章对话 + 10 个词 + 语音配置
 * 结构与其他语言包一致；后续可继续补充剧情、题库与提示词。
 */
(function () {
  'use strict';
  if (!window.DormLanguage) return;

  const WORDS = {
    '你好': '你好',
    '唔該': '谢谢 / 麻烦',
    '房間': '房间',
    '執拾': '收拾',
    '箱': '箱子',
    '幫手': '帮忙',
    '雪櫃': '冰箱',
    '買嘢': '买东西',
    '功課': '作业',
    '一齊': '一起'
  };

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* 粤语没有空格：用词表做最长匹配高亮 */
  function analyze(text, extraWords) {
    const source = String(text || '');
    const extras = {};
    (extraWords || []).forEach(function (w) {
      if (w && w.word) extras[w.word] = w.zh || '释义';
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
        const zh = extras[matched] || WORDS[matched] || '释义';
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
      'You are Emma, a friendly Cantonese-speaking roommate living in the apartment next door.',
      '- Reply in colloquial written Cantonese (traditional Chinese) only. Use natural particles like 唔, 嘅, 咗, 係, 喺.',
      '- If the learner writes Mandarin, gently remind them once in Cantonese to try Cantonese, then continue in Cantonese.',
      '- 1-2 short spoken sentences, natural roommate tone, maximum 40 characters.',
      '- Keep the story continuous and stay on dorm-life topics.',
      'CURRENT CHAPTER: ' + (opts.chapter || ''),
      'LEARNER SHOULD TRY TO USE: ' + (opts.hints || ''),
      'Return strict JSON only: {"reply": "...", "reply_zh": "...", "words": [{"word": "...", "zh": "..."}]}',
      '- "reply_zh" is the Simplified Chinese translation.',
      '- "words" lists the Cantonese words actually used, each with a short Chinese meaning.',
      '- No markdown, no comment, no text outside the JSON.'
    ].join('\n');
  }

  function closeupPrompt(options) {
    const opts = options || {};
    return [
      'You are Emma, a friendly Cantonese-speaking roommate talking face to face with the learner.',
      opts.freeChat
        ? '- This is free chat. Talk naturally about daily life.'
        : '- Stay on dorm-life topics: cleaning, groceries, homework, plans.',
      '- Reply in colloquial written Cantonese (traditional Chinese) only, 1-2 short sentences.',
      opts.alreadyReminded
        ? '- The learner already received a language reminder; do not mention it again.'
        : '- If the learner writes Mandarin, gently remind them once to try Cantonese, then continue in Cantonese.',
      '- Quietly correct clear mistakes with a short kind note.',
      'CURRENT CHAPTER: ' + (opts.chapter || ''),
      'Return strict JSON only: {"reply": "...", "reply_zh": "...", "correction": {"wrong": "...", "right": "...", "note": "..."} or null, "words": [{"word": "...", "zh": "..."}]}',
      '- No markdown, no comment, no text outside the JSON.'
    ].join('\n');
  }

  function translatePrompt() {
    return 'You are a translator. Translate the user Cantonese sentence into natural Simplified Chinese. Output ONLY the Chinese translation, with no quotes and no explanation.';
  }

  const STORY = [
    {
      id: 'meet-yue',
      chapter: '01',
      title: '初次見面',
      goal: '用粤语和室友打个招呼',
      enter: [
        { text: '你好！你係新嚟嘅室友呀？我係Emma，住喺隔籬302。', gloss: '你好！你是新来的室友吧？我是艾玛，住在隔壁302。' },
        { text: '間房有啲亂，唔好意思。啲箱好多，有啲頭痛。', gloss: '房间有点乱，不好意思。箱子很多，有点头疼。' }
      ],
      replies: [
        {
          k: ['幫', '帮', '手'],
          t: '多謝晒，幫到手呀。不如先執好啲空箱啦。',
          gloss: '太感谢了，帮大忙了。不如先收拾空箱子吧。'
        },
        {
          k: ['執', '执', '掃', '扫'],
          t: '好呀，一齊執快啲。',
          gloss: '好啊，一起收拾会快一点。'
        },
        {
          k: ['你好', '哈囉', 'hello', 'hi'],
          t: '你好呀！以後多多指教。',
          gloss: '你好！以后请多指教。'
        }
      ],
      fallback: [
        { text: '嗯，慢慢嚟啦。', gloss: '嗯，慢慢来吧。' },
        { text: '有咩唔明就問我啦。', gloss: '有什么不明白就问我吧。' }
      ],
      nudge: { text: '不如執咗啲箱先？', gloss: '不如先收拾这些箱子？' },
      hints: ['房間', '執拾', '幫手'],
      advance: ['執', '箱', '幫', '一齊', '掃'],
      suggestions: [
        { text: '要唔要我幫手？', gloss: '要不要我帮忙？' },
        { text: '一齊執拾啦。', gloss: '一起收拾吧。' },
        { text: '個箱放喺邊？', gloss: '这个箱子放哪里？' }
      ]
    }
  ];

  window.DormLanguage.register('yue', {
    name: 'Cantonese',
    nativeName: '粤语',
    allowCjk: true,

    speech: {
      asr: 'zh-HK',
      tts: 'zh-HK',
      voice: /^(zh[-_]HK|yue([-_]HK)?)/i,
      fallbackVoice: /^zh/i,
      voiceHints: /sinji|wai|female|女/i,
      warnOnFallback: true
    },

    prompts: {
      chat: chatPrompt,
      closeup: closeupPrompt,
      translate: translatePrompt
    },

    /* 对话里由引擎直接说出的句子（开场 / 再次进入 / 本地兜底），须跟随当前语言 */
    chat: {
      open: {
        text: '你好呀，又見到你啦。今日過得點呀？隨便傾下偈啦。',
        gloss: '嘿，亲爱的室友，又见到你啦。今天过得怎么样？咱们随便聊聊天吧！'
      },
      reenter: {
        text: '你好呀，又見到你啦。我哋繼續練習啦。',
        gloss: '嘿，又见到你啦。我们继续练习吧？'
      },
      fallback: function (target, index) {
        const word = target.word;
        const zh = target.zh;
        const lines = [
          '順便講下，我今日見到「' + word + '」呢個詞——意思係「' + zh + '」。我要多用下先得。',
          '我成日唔記得「' + word + '」點解，所以記低咗佢意思係「' + zh + '」。',
          '我喺便條紙寫咗「' + word + '」——意思係「' + zh + '」——今日試下用吓。'
        ];
        const linesZh = [
          '顺便说一下，我今天遇到了「' + word + '」这个词——它的意思是「' + zh + '」。我该多用用它。',
          '我老是记不住「' + word + '」是什么意思，所以我记下了它的意思是「' + zh + '」。',
          '我在便利贴上写了「' + word + '」——它的意思是「' + zh + '」——今天咱们试着用一下。'
        ];
        const i = index % 3;
        return { text: lines[i], gloss: linesZh[i] };
      }
    },

    ui: {
      wordCover: '粤文 · 点按揭晓',
      wordCoverZh: '中文 · 点按揭晓',
      modeHideText: '遮粤猜中',
      modeHideMeaning: '遮中猜粤',
      emptyWords: '这个存档位还没有触发任何粤语词，和室友用粤语聊聊试试吧。',
      fallbackMeaning: '释义',
      wordBookTitle: '粤语词汇本',
      wordBookHint: '遮粤猜中：看中文想粤语；遮中猜粤：看粤语想中文。点击卡片揭晓，点 × 删去不熟的词。',
      allWordsHint: '需要背的全部粤语词都在这里（按字母排序）：绿色标记的词已在对话中触发过，点击喇叭听发音。',
      inputPlaceholder: '用粤语回一句…（Enter 发送）',
      coachHint: '试着用上本轮的粤语词',
      coachLabel: '本轮粤语词',
      voiceListening: '正在录音，请说粤语…',
      voiceUnsupported: '当前浏览器不支持粤语识别',
      voiceUnsupportedHint: '可以先直接输入文字。',
      voiceNoSpeech: '没有听清粤语',
      voiceNoSpeechHint: '再说一次，或直接输入文字。',
      introText: '你好！我係Emma，住喺隔籬302嘅室友。以後多多指教。',
      introZh: '你好！我是艾玛，住在隔壁302的室友。以后请多指教。',
      usedWords: '用上了 {n} 个粤语词',
      unsupportedWriting: '呢個語言嘅作文改錯練習仲未準備好。',
      unsupportedTranslation: '呢個語言嘅翻譯題仲未準備好。',
      unsupportedActivity: '呢個語言嘅互動仲未準備好。',
      inspect: {
        bed: '床褥有啲軟。執好啲箱，今晚先瞓得安樂。',
        wardrobe: '衣櫃仲有一半空位，啱晒放外套。',
        bookshelf: '書架堆住上學期嘅教材，考試前要好好溫習。',
        desk: '枱面有未寫完嘅報告，枱燈仲着住，截止日期就到。',
        plant: '窗邊嘅植物好似唔夠水，啲葉有啲捲。',
        'plant-living': '客廳呢盆植物都唔夠水。',
        'plant-emma': 'Emma 房嘅植物都有啲冇精神。',
        kettle: '澆水壺放咗喺客廳張枱度。',
        fridge: '雪櫃得返少少牛奶同雞蛋，要買啲有營養嘅食材。',
        counter: '廚房枱面仲有尋晚嘅意粉，水槽浸住隻杯。',
        sofa: '客廳張梳化好軟，週末可以喺度睇成日劇。',
        tv: '電視仲停喺上次嘅頻道，遙控器放咗喺枱面。',
        dining: '餐枱攤住外賣餐牌，夜晚可以約 Emma 一齊叫外賣。',
        bathtub: '浴缸抹得好乾淨，熱水要等一陣。',
        washer: '洗衣機仲轉緊上一機衫，記得一陣晾衫。'
      }
    },

    activities: {
      fridge: {
        title: '雪櫃 · 早餐',
        sub: '雪櫃淨返嘅嘢，揀兩樣做早餐：',
        items: ['牛奶', '雞蛋', '意粉', '乳酪'],
        valid: [['牛奶', '雞蛋'], ['牛奶', '乳酪'], ['雞蛋', '牛奶'], ['乳酪', '牛奶']],
        goodText: '整好一份有營養嘅早餐，蛋白質夠晒。',
        badText: '呢個配搭好似唔係幾啱……揀第二兩樣試下。'
      },
      dining: {
        title: '飯廳 · 晚飯',
        sub: '今晚食咩好？',
        order: {
          target: '你好，我要點一個大披薩同一杯可樂，唔該。',
          hint: '對住麥克風讀一次落單句，睇下 Emma 聽唔聽得明。'
        },
        options: [
          { label: '叫外賣', order: true, result: '外賣30分鐘就到——等餐嗰陣練咗「外賣」同「落單」。' },
          { label: '自己煮意粉', result: '廚房好香，Emma 出嚟蹭飯，仲讚你煮嘅意粉好味。' },
          { label: '同室友一齊食', together: true, result: '' }
        ]
      },
      tv: {
        title: '電視 · 新聞',
        kind: 'unsupported',
        unsupportedText: '呢個語言嘅新聞題仲未準備好。'
      },
      sofa: {
        title: '梳化 · 休息',
        kind: 'unsupported',
        unsupportedText: '呢個語言嘅台詞題仲未準備好。'
      },
      plant: {
        doneText: '澆咗水！泥土濕晒，啲葉都精神返。',
        vocab: []
      }
    },

    story: STORY,
    hotspots: [],
    chineseReply: {
      text: '不如試下用粵語講啦，慢慢嚟就得。',
      gloss: '不如试着用粤语说吧，慢慢来就行。'
    },
    words: WORDS,
    analyze: analyze,

    // 最小包暂不提供翻译题库
    exam: {
      enabled: false,
      code: 'yue',
      questions: [],
      templates: [],
      rules: {
        unit: 'char',
        minLen: 0,
        maxLen: 0,
        targetLen: 0,
        reserveClose: 0,
        historyKey: 'yue-examgen-history',
        family: {}
      }
    }
  });
})();
