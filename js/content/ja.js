/* 日语最小内容包（验证用）：1 章对话 + 10 个词 + 语音配置
 * 结构与其他语言包一致；后续可继续补充剧情、题库与提示词。
 */
(function () {
  'use strict';
  if (!window.DormLanguage) return;

  const WORDS = {
    'こんにちは': '你好',
    'はじめまして': '初次见面',
    '部屋': '房间',
    '掃除': '打扫',
    '箱': '箱子',
    '手伝う': '帮忙',
    '冷蔵庫': '冰箱',
    '買い物': '购物',
    '宿題': '作业',
    '一緒に': '一起'
  };

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* 日语没有空格：用词表做最长匹配高亮，够最小包使用 */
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
      'You are Emma, a friendly Japanese roommate living in the apartment next door.',
      '- Reply in Japanese only. If the learner writes Chinese, gently remind them once in Japanese and continue in Japanese.',
      '- Use simple, natural spoken Japanese (JLPT N5-N4 level). 1-2 short sentences, maximum 35 characters.',
      '- Keep the story continuous and stay on dorm-life topics.',
      'CURRENT CHAPTER: ' + (opts.chapter || ''),
      'LEARNER SHOULD TRY TO USE: ' + (opts.hints || ''),
      'Return strict JSON only: {"reply": "...", "reply_zh": "...", "words": [{"word": "...", "zh": "..."}]}',
      '- "reply_zh" is the Simplified Chinese translation.',
      '- "words" lists the Japanese words actually used, each with a short Chinese meaning.',
      '- No markdown, no comment, no text outside the JSON.'
    ].join('\n');
  }

  function closeupPrompt(options) {
    const opts = options || {};
    return [
      'You are Emma, a friendly Japanese roommate talking face to face with the learner.',
      opts.freeChat
        ? '- This is free chat. Talk naturally about daily life.'
        : '- Stay on dorm-life topics: cleaning, groceries, homework, plans.',
      '- Reply in Japanese only, 1-2 short sentences, simple natural Japanese.',
      opts.alreadyReminded
        ? '- The learner already received a language reminder; do not mention it again.'
        : '- If the learner writes Chinese, gently remind them once to practise Japanese, then continue in Japanese.',
      '- Quietly correct clear grammar mistakes with a short kind note.',
      'CURRENT CHAPTER: ' + (opts.chapter || ''),
      'Return strict JSON only: {"reply": "...", "reply_zh": "...", "correction": {"wrong": "...", "right": "...", "note": "..."} or null, "words": [{"word": "...", "zh": "..."}]}',
      '- No markdown, no comment, no text outside the JSON.'
    ].join('\n');
  }

  function translatePrompt() {
    return 'You are a translator. Translate the user Japanese sentence into natural Simplified Chinese. Output ONLY the Chinese translation, with no quotes and no explanation.';
  }

  const STORY = [
    {
      id: 'meet-ja',
      chapter: '01',
      title: 'はじめまして',
      goal: '用日语和室友打个招呼',
      enter: [
        { text: 'こんにちは！新しいルームメイトだね。私はエマ、隣の302に住んでいるよ。', gloss: '你好！你就是新室友吧。我是艾玛，住在隔壁302。' },
        { text: '部屋が散らかっていてごめんね。箱がいっぱいで、ちょっと大変なんだ。', gloss: '抱歉房间这么乱。箱子很多，有点头疼。' }
      ],
      replies: [
        {
          k: ['手伝', 'てつだ', 'help'],
          t: 'ありがとう、助かるよ。まず空の箱を片付けよう。',
          gloss: '谢谢，帮大忙了。我们先收拾空箱子吧。'
        },
        {
          k: ['掃除', 'そうじ', 'clean'],
          t: 'いいね。一緒に掃除すれば、もっと早く終わるよ。',
          gloss: '好啊。一起打扫的话会更快。'
        },
        {
          k: ['こんにちは', 'はじめまして', 'hi', 'hello'],
          t: 'はじめまして！これからよろしくね。',
          gloss: '初次见面！今后请多关照。'
        }
      ],
      fallback: [
        { text: 'うん、少しずつ慣れていこう。', gloss: '嗯，我们慢慢适应吧。' },
        { text: '何か困ったことがあったら、いつでも言ってね。', gloss: '有什么困难随时告诉我。' }
      ],
      nudge: { text: 'ところで、この箱を先に片付けようか。', gloss: '对了，先收拾这些箱子吧。' },
      hints: ['部屋', '掃除', '手伝う'],
      advance: ['掃除', '箱', '手伝', '一緒'],
      suggestions: [
        { text: '手伝おうか？', gloss: '要我帮忙吗？' },
        { text: '一緒に掃除しよう。', gloss: '一起打扫吧。' },
        { text: 'この箱はどこに置く？', gloss: '这个箱子放哪里？' }
      ]
    }
  ];

  window.DormLanguage.register('ja', {
    name: 'Japanese',
    nativeName: '日语',

    speech: {
      asr: 'ja-JP',
      tts: 'ja-JP',
      voice: /^ja/i,
      fallbackVoice: /^ja/i,
      voiceHints: /kyoko|nanami|haruka|female|女/i
    },

    prompts: {
      chat: chatPrompt,
      closeup: closeupPrompt,
      translate: translatePrompt
    },

    /* 对话里由引擎直接说出的句子（开场 / 再次进入 / 本地兜底），须跟随当前语言 */
    chat: {
      open: {
        text: 'こんにちは、また会えてうれしいよ。今日はどうだった？ちょっとおしゃべりしようか。',
        gloss: '嘿，亲爱的室友，又见到你啦。今天过得怎么样？咱们随便聊聊天吧！'
      },
      reenter: {
        text: 'こんにちは、また会えたね。続けて練習しようか。',
        gloss: '嘿，又见到你啦。我们继续练习吧？'
      },
      fallback: function (target, index) {
        const word = target.word;
        const zh = target.zh;
        const lines = [
          'そういえば、今日「' + word + '」っていう言葉を見かけたよ。意味は「' + zh + '」なんだ。もっと使わないとね。',
          '「' + word + '」の意味をよく忘れるから、「' + zh + '」ってメモしておいたよ。',
          '「' + word + '」を付箋に書いておいたよ。意味は「' + zh + '」だって。今日はこれを使ってみよう。'
        ];
        const linesZh = [
          '顺便说一下，我今天看到了「' + word + '」这个词，意思是「' + zh + '」。我得常用用。',
          '我老是忘记「' + word + '」的意思，所以记下了它的意思是「' + zh + '」。',
          '我把「' + word + '」写在便利贴上了，意思是「' + zh + '」。今天试着用一下吧。'
        ];
        const i = index % 3;
        return { text: lines[i], gloss: linesZh[i] };
      }
    },

    ui: {
      wordCover: '日文 · 点按揭晓',
      wordCoverZh: '中文 · 点按揭晓',
      modeHideText: '遮日猜中',
      modeHideMeaning: '遮中猜日',
      emptyWords: '这个存档位还没有触发任何日语词，和室友用日语聊聊试试吧。',
      fallbackMeaning: '释义',
      wordBookTitle: '日语词汇本',
      wordBookHint: '遮日猜中：看中文想日语；遮中猜日：看日语想中文。点击卡片揭晓，点 × 删去不熟的词。',
      allWordsHint: '需要背的全部日语词都在这里（按字母排序）：绿色标记的词已在对话中触发过，点击喇叭听发音。',
      inputPlaceholder: '用日语回一句…（Enter 发送）',
      coachHint: '试着用上本轮的日语词',
      coachLabel: '本轮日语词',
      voiceListening: '正在录音，请说日语…',
      voiceUnsupported: '当前浏览器不支持日语识别',
      voiceUnsupportedHint: '可以先直接输入文字。',
      voiceNoSpeech: '没有听清日语',
      voiceNoSpeechHint: '再说一次，或直接输入文字。',
      introText: 'こんにちは！私はエマ、隣の302に住んでいるルームメイトだよ。これからよろしくね。',
      introZh: '你好！我是艾玛，住在隔壁302的室友。今后请多关照。',
      usedWords: '用上了 {n} 个日语词',
      unsupportedWriting: 'この言語の作文添削練習はまだ準備中です。',
      unsupportedTranslation: 'この言語の翻訳問題はまだ準備中です。',
      unsupportedActivity: 'この言語のこのインタラクションはまだ準備中です。',
      inspect: {
        bed: 'ベッドのマットレスは少し柔らかい。箱を片付けたら、ゆっくり眠れそうだ。',
        wardrobe: 'クローゼットはまだ半分空いている。上着をかけられるね。',
        bookshelf: '本棚には前期の教材が積んである。期末までに復習しないと。',
        desk: '机の上に書きかけのレポートがある。締め切りが近い。',
        plant: '窓辺の植物は水が少し足りないみたい。葉が丸まっている。',
        'plant-living': 'リビングの植物も水が少し足りないね。',
        'plant-emma': 'エマの部屋の植物も少し元気がないみたい。',
        kettle: 'じょうろはリビングのテーブルに置いてある。',
        fridge: '冷蔵庫には牛乳と卵が少しだけ。栄養のある食材を買いに行かないと。',
        counter: 'キッチンの台には昨日のパスタが残っている。シンクにコップが一つ。',
        sofa: 'リビングのソファはとても柔らかい。週末は一日中ここでドラマを見られそう。',
        tv: 'テレビは前のチャンネルのまま。リモコンはテーブルの上。',
        dining: 'ダイニングテーブルに出前のメニューが広がっている。夜はエマと一緒に注文しよう。',
        bathtub: '浴槽はきれいに拭いてある。お湯が出るまで少し待とう。',
        washer: '洗濯機はまだ回っている。あとで干すのを忘れないように。'
      }
    },

    activities: {
      fridge: {
        title: '冷蔵庫 · 朝ごはん',
        sub: '冷蔵庫に残っているものから二つ選んで、朝ごはんにしよう：',
        items: ['牛乳 ミルク', '卵 たまご', 'パスタ', 'ヨーグルト'],
        valid: [['牛乳', '卵'], ['牛乳', 'ヨーグルト'], ['卵', '牛乳'], ['ヨーグルト', '牛乳']],
        goodText: '栄養たっぷりの朝ごはんができたよ。',
        badText: 'この組み合わせはちょっと……別の二つを選んでみよう。'
      },
      dining: {
        title: 'ダイニング · 夕ごはん',
        sub: '今夜は何を食べようか？',
        order: {
          target: 'もしもし、ラージピザを一つとコーラをお願いします。',
          hint: 'マイクに向かって注文を読み上げて、通じるか試してみよう。'
        },
        options: [
          { label: '出前を頼む', order: true, result: '出前は30分で届くよ。待っている間に「出前」と「注文」を練習できた。' },
          { label: '自分でパスタを作る', result: 'キッチンからいい匂い。エマも来て、パスタをおいしいと褒めてくれた。' },
          { label: 'ルームメイトと一緒に食べる', together: true, result: '' }
        ]
      },
      tv: {
        title: 'テレビ · ニュース',
        sub: 'ニュース問題は準備中。',
        kind: 'unsupported',
        unsupportedText: 'この言語のニュース問題はまだ準備中です。'
      },
      sofa: {
        title: 'ソファ · リラックス',
        sub: '台詞問題は準備中。',
        kind: 'unsupported',
        unsupportedText: 'この言語の台詞問題はまだ準備中です。'
      },
      plant: {
        doneText: '水をあげた！土にしみ込んで、葉っぱが元気になったよ。',
        vocab: []
      }
    },

    story: STORY,
    hotspots: [],
    chineseReply: {
      text: '日本語で話してみよう！毎日少しずつ練習するのが大切だよ。',
      gloss: '我们用日语来说吧！每天练一点点很重要。'
    },
    words: WORDS,
    analyze: analyze,

    // 最小包暂不提供翻译题库
    exam: {
      enabled: false,
      code: 'ja',
      questions: [],
      templates: [],
      rules: {
        unit: 'char',
        minLen: 0,
        maxLen: 0,
        targetLen: 0,
        reserveClose: 0,
        historyKey: 'ja-examgen-history',
        family: {}
      }
    }
  });
})();
