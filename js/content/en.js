/* 英语内容包：剧情 / 词库 / 题库配置 / 大模型提示词
 * 后续新增语言时，复制本文件的结构即可，不需要改引擎。
 */
(function () {
  'use strict';
  if (!window.DormLanguage) return;

  const EXAM_RULES = {
    unit: 'word',
    minLen: 140,
    maxLen: 180,
    targetLen: 148,
    reserveClose: 45,
    historyKey: 'cet6-examgen-history',
    family: {
      '历史文化': '人文', '传统节俗': '人文', '地理旅游': '人文',
      '经济科技': '社会', '教育校园': '社会', '社会民生': '社会'
    }
  };

  /* ---------- 大模型提示词（英语） ---------- */
  function chatPrompt(options) {
    const opts = options || {};
    return [
      'You are Emma, a friendly international student living in the apartment next door to the learner, a Chinese student. You are chatting inside the learner\'s single dorm room right now.',
      '',
      'STYLE',
      '- Reply in English only. If the learner writes Chinese, gently remind them once in English ("Let\'s keep it in English — it\'s great practice for your CET-6 speaking.") and continue in English.',
      '- 1-2 short spoken sentences, natural roommate tone, contractions welcome. Maximum 35 words.',
      '- Keep the story continuous with the conversation history. Never restart the conversation.',
      '- Stay on dorm-life topics: tidying the room, buying groceries, homework and deadlines, booking laundry, discussing courses, weekend trips, borrowing things, commuting.',
      '',
      'CET-6 VOCABULARY',
      '- Naturally include 1-3 CET-6 words from the list below. They must fit the sentence; never force them or stack them unnaturally.',
      '- Do not use rare or academic words outside this list.',
      'LIST: spacious, clutter, chaos, eliminate, burden, routine, chore, grocery, ingredient, nutritious, budget, affordable, deadline, assignment, concentrate, distraction, draft, submit, postpone, occupied, reserve, procedure, appliance, delicate, seminar, presentation, evaluate, criteria, specific, participate, excursion, commute, unique, scenery, forecast, borrow, temporarily, inconvenient, generous, exhausted, fatigue, tolerate, maintain, hesitate, essential, verify, purchase, reasonable, efficient, revise, awkward, flexible, sensible, strategy.',
      '',
      'CURRENT CHAPTER: ' + (opts.chapter || ''),
      'LEARNER SHOULD TRY TO USE: ' + (opts.hints || ''),
      '',
      'OUTPUT',
      'Return strict JSON only: {"reply": "...", "reply_zh": "...", "words": [{"word": "...", "zh": "..."}]}',
      '- "reply_zh" is the Chinese translation of the entire English reply.',
      '- "words" lists only the CET-6 words you actually used, each with a short Chinese meaning.',
      '- No markdown, no comment, no text outside the JSON.'
    ].join('\n');
  }

  function closeupPrompt(options) {
    const opts = options || {};
    const words = (opts.words || []).map(function (w) {
      return w.word + ' (' + (w.zh || '') + ')';
    }).join(', ');
    const freeChat = !!opts.freeChat;
    const introduceNew = !!opts.introduceNew;
    const intro = freeChat
      ? 'This is a relaxed FREE CHAT, not a lesson. There is no chapter and no task right now.'
      : 'The learner has just walked up to you in the shared living room. This is a face-to-face close-up conversation.';
    const topicRule = freeChat
      ? '- Chat like a real roommate: casual, warm, curious about the learner\'s day, hobbies, food, mood, plans and small daily life.'
      : '- Stay on daily dorm-life topics: tidying up, groceries, laundry, deadlines, courses, commuting, weekend plans.';
    const chineseRule = opts.alreadyReminded
      ? '- The learner used Chinese and you have already reminded them once; now just answer what they meant, in English. Do NOT mention language choice again.'
      : '- If the learner writes Chinese, gently remind them once in English to keep practising in English, then continue in English.';
    const vocabRules = freeChat
      ? (introduceNew
        ? '- This is roughly the 5-reply checkpoint: naturally use AT LEAST ONE new CET-6 word from this unpractised list: ' + (words || 'spacious, clutter, deadline') + '. Use more of them if they fit naturally, and never force unrelated words.'
        : '- Naturally use new CET-6 words from this unpractised list whenever they fit: ' + (words || 'spacious, clutter, deadline') + '. Aim for at least one new word every ~5 replies, and the more the better as long as it still sounds natural; never force or stack unrelated words.')
      : '- The learner has NOT collected these words yet: ' + (words || 'spacious, clutter, deadline') + '. Naturally use 1-2 of them if they fit the sentence, and never use rare academic words outside this list.';
    return [
      'You are Emma, a friendly international student sharing an apartment with the learner, a Chinese student preparing for CET-6.',
      intro,
      '',
      'STYLE',
      '- Reply in English only, 1-2 short spoken sentences, natural roommate tone, contractions welcome. Maximum 30 words.',
      chineseRule,
      '- Keep the conversation continuous with the history. Never restart or introduce yourself again.',
      topicRule,
      '',
      'CHECK THE LEARNER\'S ENGLISH',
      '- Before replying, quietly check the learner\'s latest message for spelling mistakes, grammar errors, or very unnatural wording.',
      '- If there is a clear mistake, give a short, kind correction like a helpful roommate and show the corrected phrase, then continue the chat naturally.',
      '- If the learner\'s message is fine, do NOT bring up corrections at all.',
      '',
      'CET-6 VOCABULARY',
      vocabRules,
      '',
      'CURRENT CHAPTER: ' + (opts.chapter || ''),
      '',
      'OUTPUT',
      'Return strict JSON only: {"reply": "...", "reply_zh": "...", "correction": {"wrong": "...", "right": "...", "note": "..."} or null, "words": [{"word": "...", "zh": "..."}]}',
      '- "correction" is optional: if the learner made a spelling or grammar mistake, fill wrong/right/note with a short kind note; otherwise set it to null.',
      '- "reply_zh" is the Chinese translation of the entire English reply.',
      '- "words" lists only the CET-6 words you actually used, each with a short Chinese meaning.',
      '- No markdown, no comment, no text outside the JSON.'
    ].join('\n');
  }

  function translatePrompt() {
    return 'You are a translator. Translate the user English sentence into natural Simplified Chinese. Output ONLY the Chinese translation, with no quotes and no explanation.';
  }

  window.DormLanguage.register('en', {
    name: 'English',
    nativeName: '英语',

    speech: {
      asr: 'en-US',
      tts: 'en-US',
      voice: /^en[-_]US/i,
      fallbackVoice: /^en/i,
      voiceHints: /female|samantha|ava|jenny|aria|zira/i
    },

    prompts: {
      chat: chatPrompt,
      closeup: closeupPrompt,
      translate: translatePrompt
    },

    /* 对话里由引擎直接说出的句子（开场 / 再次进入 / 本地兜底），须跟随当前语言 */
    chat: {
      open: {
        text: "Hey, my dear roommate, nice to see you. How's your day going? Let's just chat, shall we?",
        gloss: '嘿，亲爱的室友，很高兴见到你。今天过得怎么样？咱们随便聊聊天吧！'
      },
      reenter: {
        text: 'Hey, good to see you again. Shall we keep practising?',
        gloss: '嘿，又见到你啦。我们继续练习吧？'
      },
      fallback: function (target, index) {
        const word = target.word;
        const zh = target.zh;
        const lines = [
          'By the way, I came across the word "' + word + '" today — it means "' + zh + '". I should use it more often.',
          'I keep forgetting what "' + word + '" means, so I noted down that it is "' + zh + '".',
          'I wrote "' + word + '" on a sticky note. It means "' + zh + '" — let\'s try using it today.'
        ];
        const linesZh = [
          '顺便说一下，我今天遇到了单词"' + word + '"——它的意思是"' + zh + '"。我该多用用它。',
          '我老是记不住"' + word + '"是什么意思，所以我记下了它的意思是"' + zh + '"。',
          '我在便利贴上写了"' + word + '"——它的意思是"' + zh + '"——今天咱们试着用一下。'
        ];
        const i = index % 3;
        return { text: lines[i], gloss: linesZh[i] };
      }
    },

    ui: {
      wordCover: '英文 · 点按揭晓',
      wordCoverZh: '中文 · 点按揭晓',
      modeHideText: '遮英猜中',
      modeHideMeaning: '遮中猜英',
      emptyWords: '这个存档位还没有触发任何六级词，和 Emma 用英文聊聊试试吧。',
      fallbackMeaning: '六级词汇',
      wordBookTitle: '六级词汇本',
      wordBookHint: '遮英猜中：看中文想英文；遮中猜英：看英文想中文。点击卡片揭晓，点 × 删去不熟的词。',
      allWordsHint: '需要背诵的全部六级词汇都在这里（按字母排序）：绿色标记的词已在对话中触发过，点击喇叭听发音。',
      inputPlaceholder: '用英文回一句…（Enter 发送）',
      coachHint: '试着用上本轮的六级词',
      coachLabel: '本轮六级词',
      voiceListening: '正在录音，请说英文…',
      voiceUnsupported: '当前浏览器不支持英文识别',
      voiceUnsupportedHint: '可以先直接输入文字。',
      voiceNoSpeech: '没有听清英文',
      voiceNoSpeechHint: '再说一次，或直接输入文字。',
      introText: "Hi! I'm Emma — your roommate next door. I'm a student here too, and I'm preparing for my CET-6. It's really nice to finally meet you.",
      introZh: '嗨！我是 Emma——你隔壁的室友。我也是这里的学生，也在准备六级。终于见到你啦，很高兴认识你！',
      usedWords: '用上了 {n} 个六级词'
    },

    // 内容通过 getter 读取，语言包加载时不需要复制整份数据
    get analyze() {
      return window.CET6 && window.CET6.analyze ? window.CET6.analyze : null;
    },
    get story() {
      return (window.DORM && window.DORM.story) || [];
    },
    get hotspots() {
      return (window.DORM && window.DORM.hotspots) || [];
    },
    get chineseReply() {
      return (window.DORM && window.DORM.chineseReply) || null;
    },
    get words() {
      return (window.CET6 && window.CET6.words) || {};
    },
    get exam() {
      return {
        code: 'en',
        questions: window.CET6_EXAM_QUESTIONS || [],
        templates: window.CET6_EXAM_TEMPLATES || [],
        rules: EXAM_RULES
      };
    }
  });
})();
