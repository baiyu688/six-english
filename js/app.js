/* 应用层：把探索世界与六级对话、词汇、语音、大模型连接起来 */
(function () {
  const $ = function (id) { return document.getElementById(id); };
  const INTRO_KEY = 'dorm302-intro';

  const FOOD_CATALOG = {
    milk: { name: '牛奶', emoji: '🥛' },
    egg: { name: '鸡蛋', emoji: '🥚' },
    bread: { name: '面包', emoji: '🍞' },
    yogurt: { name: '酸奶', emoji: '🥣' },
    tomato: { name: '番茄', emoji: '🍅' },
    cheese: { name: '芝士', emoji: '🧀' },
    lettuce: { name: '生菜', emoji: '🥬' },
    ham: { name: '火腿', emoji: '🥓' },
    pasta: { name: '意大利面', emoji: '🍝' },
    'cooked-egg': { name: '西红柿炒蛋', emoji: '🍳' },
    'cooked-sandwich': { name: '三明治', emoji: '🥪' },
    'cooked-pasta': { name: '芝士意面', emoji: '🍝' }
  };
  function foodMeta(id) {
    return FOOD_CATALOG[id] || { name: id, emoji: '🍽️' };
  }

  const els = {
    canvas: $('worldCanvas'),
    locKicker: document.querySelector('.loc-kicker'),
    chapterLabel: $('chapterLabel'),
    goalLabel: $('goalLabel'),
    interactPrompt: $('interactPrompt'),
    interactLabel: $('interactLabel'),
    speakBtn: $('speakBtn'),
    settingsBtn: $('settingsBtn'),
    restartBtn: $('restartBtn'),
    settingsModal: $('settingsModal'),
    closeSettings: $('closeSettings'),
    llmEnabled: $('llmEnabled'),
    llmBase: $('llmBase'),
    llmKey: $('llmKey'),
    llmModel: $('llmModel'),
    saveLlm: $('saveLlm'),
    resetLlm: $('resetLlm'),
    campusOverlay: $('campusOverlay'),
    campusReturn: $('campusReturn'),
    wordBookBtn: $('wordBookBtn'),
    wordBookModal: $('wordBookModal'),
    closeWordBook: $('closeWordBook'),
    wordBookCount: $('wordBookCount'),
    wordBookCountLabel: $('wordBookCountLabel'),
    wordBookSub: $('wordBookSub'),
    wordBookSaveName: $('wordBookSaveName'),
    wordBookModes: $('wordBookModes'),
    wordBookViews: $('wordBookViews'),
    wordBookStats: $('wordBookStats'),
    wordBookProgress: $('wordBookProgress'),
    wordBookProgressBar: $('wordBookProgressBar'),
    wordBookProgressText: $('wordBookProgressText'),
    allWordList: $('allWordList'),
    wordBookList: $('wordBookList'),
    wordBookHint: $('wordBookHint'),
    clearWordBook: $('clearWordBook'),
    wordBookDone: $('wordBookDone'),
    saveTag: $('saveTag'),
    profileBtn: $('profileBtn'),
    hudAvatar: $('hudAvatar'),
    profileModal: $('profileModal'),
    closeProfile: $('closeProfile'),
    profileName: $('profileName'),
    profileMeta: $('profileMeta'),
    profileAvatar: $('profileAvatar'),
    avatarUploadBtn: $('avatarUploadBtn'),
    avatarFile: $('avatarFile'),
    profileSaves: $('profileSaves'),
    profileAffinityRow: $('profileAffinityRow'),
    affinityValue: $('affinityValue'),
    affinityBar: $('affinityBar'),
    affinityLevel: $('affinityLevel'),
    affinityDetail: $('affinityDetail'),
    affinityText: $('affinityText'),
    deliveryBadge: $('deliveryBadge'),
    deliveryIcon: $('deliveryIcon'),
    deliveryTime: $('deliveryTime'),
    inventoryList: $('inventoryList'),
    roommateModal: $('roommateModal'),
    closeRoommate: $('closeRoommate'),
    roommateDone: $('roommateDone'),
    introModal: $('introModal'),
    closeIntro: $('closeIntro'),
    introLine: $('introLine'),
    introZh: $('introZh'),
    introZhBtn: $('introZhBtn'),
    introEnter: $('introEnter'),
    cineVoiceWarning: $('cineVoiceWarning'),
    cineVoiceWarningText: $('cineVoiceWarningText'),
    voiceMonitor: $('voiceMonitor'),
    voiceStatus: $('voiceStatus'),
    voiceBars: $('voiceBars'),
    voiceTime: $('voiceTime'),
    voiceResult: $('voiceResult'),
    voiceResultIcon: $('voiceResultIcon'),
    voiceResultTitle: $('voiceResultTitle'),
    voiceResultHint: $('voiceResultHint'),
    voiceRetryBtn: $('voiceRetryBtn'),
    toast: $('toast')
  };

  /* ---------- 语言包 ---------- */
  const Language = window.DormLanguage;

  function languagePack() {
    return Language && Language.active ? Language.active() : null;
  }

  /* 引擎直接说出的固定句（开场 / 再次进入）由语言包提供 */
  function chatLine(key) {
    const pack = languagePack();
    const line = pack && pack.chat ? pack.chat[key] : null;
    return line && typeof line === 'object' ? line : null;
  }

  function currentStory() {
    const pack = languagePack();
    if (pack && pack.story && pack.story.length) return pack.story;
    return (window.DORM && window.DORM.story) || [];
  }

  function currentChineseReply() {
    const pack = languagePack();
    return (pack && pack.chineseReply) || (window.DORM && window.DORM.chineseReply) || { en: '', zh: '' };
  }

  function speechConfig() {
    const pack = languagePack();
    return (pack && pack.speech) || {
      asr: 'en-US',
      tts: 'en-US',
      voice: /^en[-_]US/i,
      fallbackVoice: /^en/i,
      voiceHints: /female|samantha|ava|jenny|aria|zira/i
    };
  }

  function activeDict() {
    const pack = languagePack();
    if (pack && pack.words) return pack.words;
    return (window.CET6 && window.CET6.words) || {};
  }

  function activeAnalyze(text, extraWords) {
    const pack = languagePack();
    if (pack && typeof pack.analyze === 'function') return pack.analyze(text, extraWords);
    if (window.CET6 && window.CET6.analyze) return window.CET6.analyze(text, extraWords);
    return { html: String(text || ''), words: [] };
  }

  function packUi() {
    const pack = languagePack();
    return (pack && pack.ui) || {};
  }

  function uiText(key, fallback) {
    const ui = packUi();
    return (ui && ui[key]) || fallback;
  }

  function inspectText(prop) {
    const map = packUi().inspect || {};
    return (prop && map[prop.id]) || (prop && prop.inspect) || '';
  }

  /* 记忆方式三个按钮按 data-mode 分别取词，避免下标错位导致文案重复 */
  function applyModeLabels() {
    Array.prototype.forEach.call(document.querySelectorAll('.wb-mode'), function (btn) {
      const mode = btn.getAttribute('data-mode');
      if (mode === 'hide-en') btn.textContent = uiText('modeHideText', '遮英猜中');
      else if (mode === 'hide-zh') btn.textContent = uiText('modeHideMeaning', '遮中猜英');
      else btn.textContent = uiText('modeShowAll', '查看单词');
    });
  }

  /* 把静态界面文案同步到当前语言包（词汇本、输入框、语音提示等） */
  function applyLanguageUi() {
    const ui = UI();
    const input = ui && ui.input;
    if (input) input.placeholder = uiText('inputPlaceholder', '用目标语言回一句…');
    const title = document.getElementById('wordBookTitle');
    if (title) title.textContent = uiText('wordBookTitle', '词汇本');
    const hint = document.getElementById('wordBookHint');
    if (hint) hint.textContent = uiText('wordBookHint', '点击卡片揭晓。');
    const coach = document.getElementById('cineCoachHint');
    if (coach) coach.textContent = uiText('coachHint', '试着用上本轮的目标词');
    const label = document.querySelector('.word-label');
    if (label) label.textContent = uiText('coachLabel', '本轮目标词');
    applyModeLabels();
    syncVoiceWarning();
  }

  /* 语言包统一用 text / gloss；兼容旧英语数据的 en / zh */
  function lineText(item) {
    if (item == null) return '';
    if (typeof item === 'string') return item;
    return item.text != null ? item.text : (item.en || '');
  }

  function lineGloss(item) {
    if (!item || typeof item === 'string') return '';
    return item.gloss != null ? item.gloss : (item.zh || '');
  }

  /* ===== 前 4 章：多轮「一来一回」剧情（2026-12-12 重写，替换原前三章 + 第四章改为一起做饭） =====
   * 每章 intro（或按上一章选择 introByTag 取开场）→ turns[] 每轮 Emma 一句 + 四个选项；
   * 选完 → 玩家句 + Emma 对应回复 + 好感 → 进入下一轮；本章最后一轮后可带 outro 过渡，再进下一章。 */
  const STORY_TURNS = {
    meet: {
      id: "meet", chapter: "01", title: "初次见面",
      goal: "和 Emma 打招呼、认识一下", hints: ["spacious", "clutter"],
      intro: {
        en: "Hey! You must be the new roommate. I'm Emma — I live next door in 302. Sorry about the mess; moving day always turns this apartment upside down.",
        zh: "嘿！你一定是新室友吧。我是 Emma，住隔壁 302。抱歉这么乱，搬家日总会把这个公寓弄得天翻地覆。"
      },
      turns: [
        {
          emma: null,
          options: [
            { en: "Let me help you with those boxes.", zh: "让我帮你搬这些箱子吧。", affinity: 5,
              reply: { en: "Oh, that's really kind of you. Thanks! The empty ones are the lightest.", zh: "哦，你真好心。谢谢！空箱子最轻。" } },
            { en: "Nice to meet you, Emma. I'm still moving in too.", zh: "很高兴认识你 Emma，我也还在搬。", affinity: 3,
              reply: { en: "Then we're in the same boat! Take your time — I'll clear a path here.", zh: "那我们同病相怜！慢慢来，我先把这边清出一条路。" } },
            { en: "It looks pretty good now.", zh: "现在看着已经很不错了。", affinity: 3,
              reply: { en: "Thanks! It'll be even better once the clutter is gone.", zh: "谢谢！等杂物清掉会更好。" } },
            { en: "Honestly, the mess is a bit much.", zh: "说实话，是有点乱。", affinity: 3,
              reply: { en: "Fair enough — I've been meaning to sort it all out all week.", zh: "说得对，我这一周都想着要收拾。" } }
          ]
        },
        {
          emma: {
            en: "So, how should we handle the cleaning — finish our own rooms today and then clean the whole apartment, or just wait until tomorrow?",
            zh: "那我们打扫怎么安排——今天各自收拾完房间再一起打扫整个公寓，还是干脆等明天？"
          },
          options: [
            { en: "Let's finish our own rooms today, then clean the whole apartment together.", zh: "今天各自收拾完房间，然后一起打扫整个公寓。", affinity: 5, tag: "today",
              reply: { en: "Sounds like a plan! I'll finish my room and meet you in the living room.", zh: "就这么定！我收拾完房间，客厅等你。" } },
            { en: "I'm worn out — let's just clean the whole apartment tomorrow.", zh: "我累坏了，整个公寓明天再打扫吧。", affinity: 3, tag: "tomorrow",
              reply: { en: "Of course. Sort your room tonight, and we'll do the apartment tomorrow.", zh: "当然。今晚整理你的房间，明天再弄公寓。" } },
            { en: "How about tonight we settle our own rooms first, then split the shared areas?", zh: "不如今晚先各自收拾自己房间，公共区域再分工？", affinity: 3, tag: "split",
              reply: { en: "Good idea. Let's start with our own things first.", zh: "好主意，那我们先各自收拾自己的东西吧" } },
            { en: "I'd rather get it done now, while I'm motivated.", zh: "我想趁现在有劲把它搞定。", affinity: 5, tag: "today",
              reply: { en: "Eager one! Okay, let's finish our rooms and then clean the apartment together.", zh: "真有干劲！好，我们收拾完各自房间，再一起打扫公寓。" } }
          ]
        }
      ]
    },
    tidy: {
      id: "tidy", chapter: "02", title: "收拾房间",
      goal: "一起分工收拾公寓", hints: ["eliminate", "burden"],
      intro: { en: "Ready to clean the apartment together?", zh: "准备好一起打扫公寓了吗？" },
      introByTag: {
        today: { en: "Okay, rooms are done! Ready to clean the apartment together?", zh: "好，房间都弄完了！准备好一起打扫公寓了吗？" },
        tomorrow: { en: "Morning! Let's clean the apartment together today.", zh: "早上好！今天我们一起打扫公寓吧。" },
        split: { en: "Alright, time for the shared areas.", zh: "好了，该弄公共区域了。" }
      },
      turns: [
        {
          emma: { en: "Let's split it up. Which part do you want to take?", zh: "我们分工吧，你想负责哪块？" },
          options: [
            { en: "I'll take the desk and the floor.", zh: "我来负责书桌和地板。", affinity: 5,
              reply: { en: "Perfect. I'll handle the wardrobe. Once your area is clear, I can focus too.", zh: "太好了。我来弄衣柜。你那块清出来后我也能专心。" } },
            { en: "I can start with the boxes.", zh: "我可以先搬箱子。", affinity: 3,
              reply: { en: "Thanks! Stack them by the door and I'll carry them down later.", zh: "谢谢！堆到门边，我待会儿搬下去。" } },
            { en: "You pick first — I'll follow.", zh: "你先选，我跟着来。", affinity: 3,
              reply: { en: "Okay, I'll take the clutter. You can vacuum after me.", zh: "好，我来清杂物，你在我之后吸尘。" } },
            { en: "Honestly, I'm not great at cleaning.", zh: "说实话我不太会打扫。", affinity: 3,
              reply: { en: "No worries — I'll show you. A simple routine makes it easy.", zh: "没事，我教你。定个简单惯例就轻松了。" } }
          ]
        },
        {
          emma: { en: "By the way, do you keep your things in the shared kitchen too?", zh: "对了，你在共用厨房也放东西吗？" },
          options: [
            { en: "Sure, we can share the shelves.", zh: "当然，我们可以共用架子。", affinity: 5,
              reply: { en: "Great, I'll clear a shelf for you. Sharing makes this apartment feel less lonely.", zh: "好，我给你腾一层。共享让这个公寓没那么孤单。" } },
            { en: "I'd rather keep my stuff in my room.", zh: "我宁愿把东西放自己房间。", affinity: 3,
              reply: { en: "That's fair. Just label your things so we don't mix them up.", zh: "也行。贴上标签，免得弄混。" } },
            { en: "I haven't unpacked my kitchen stuff yet.", zh: "我厨房的东西还没拆。", affinity: 3,
              reply: { en: "No rush — we can sort it after the cleaning.", zh: "不急，收拾完再整理。" } },
            { en: "Sure, I'll put my things there. I saw your pot — can I borrow it sometimes?", zh: "会放，我看到你的锅了，我有时能借你的锅吗？", affinity: 5,
              reply: { en: "Of course! Just wash them after. We're roommates, after all.", zh: "当然！用完洗了就行。毕竟我们是室友。" } }
          ]
        }
      ],
      outro: { en: "The apartment is finally clean!", zh: "公寓终于收拾干净了！" }
    },
    grocery: {
      id: "grocery", chapter: "03", title: "采购食材",
      goal: "一起列采购清单，试着用上 nutritious 与 budget", hints: ["nutritious", "budget"],
      intro: { en: "I just saw the fridge is almost empty — let's go to the supermarket and fill it up.", zh: "我刚刚看到冰箱快空了，我们一起去趟超市把冰箱填满吧。" },
      turns: [
        {
          emma: { en: "What should we get for the week?", zh: "这周我们该买点什么？" },
          options: [
            { en: "Let's make a list first.", zh: "我们先列个清单吧。", affinity: 5,
              reply: { en: "Good idea. A list keeps us from buying junk.", zh: "好主意。列清单能防止乱买。" } },
            { en: "We need veggies and some meat.", zh: "得买点蔬菜和肉。", affinity: 3,
              reply: { en: "Agreed. I'll grab the fresh ones — you get the basics.", zh: "同意。我拿新鲜的，你拿基础食材。" } },
            { en: "Let's buy whatever's on sale.", zh: "哪种打折就买哪种吧。", affinity: 3,
              reply: { en: "Cheap works, but let's keep it nutritious too.", zh: "便宜可以，但也得有营养。" } },
            { en: "I'm not sure what you like.", zh: "我不太清楚你喜欢什么。", affinity: 3,
              reply: { en: "Then let's pick a bit of everything. I'm not picky.", zh: "那我们每样都来点，我不挑。" } }
          ]
        },
        {
          emma: { en: "Do you cook much? Later I can teach you a simple pasta.", zh: "话说你常做饭吗？待会我可以教你做简单的意面。" },
          options: [
            { en: "That'd be great, thanks!", zh: "那太好了，谢谢！", affinity: 5,
              reply: { en: "Then let's learn pasta — you'll do the sauce.", zh: "那就学意面，到时候你来调酱" } },
            { en: "I usually just order takeout.", zh: "我一般点外卖。", affinity: 3,
              reply: { en: "Takeout's easy, but cooking together is cheaper and fun.", zh: "外卖方便，但一起做饭更省钱也更有趣。" } },
            { en: "I can cook a little.", zh: "我会做一点。", affinity: 3,
              reply: { en: "Perfect — then you're on the stove and I'll prep.", zh: "太好了，那你掌勺，我来备菜。" } },
            { en: "Only if you don't laugh at my cooking.", zh: "只要你别笑我做饭就行。", affinity: 5,
              reply: { en: "Promise! I'll only laugh if the smoke alarm goes off.", zh: "保证！除非烟雾报警器响了。" } }
          ]
        }
      ],
      outro: { en: "Let's head back and try cooking together once we're home.", zh: "待会我们回去就试试一起做饭吧" }
    },
    cooking: {
      id: "cooking", chapter: "04", title: "一起做饭",
      goal: "边做饭边聊天，试着用上 recipe 与 nutritious", hints: ["recipe", "nutritious"],
      intro: { en: "Welcome to our tiny kitchen. I can show you how to make pasta first.", zh: "欢迎来到我们的小厨房。我可以先教你如何做意面" },
      turns: [
        {
          emma: { en: "First, chop the veggies. Do you want the knife or the pot?", zh: "先切菜。你想要刀还是锅？" },
          options: [
            { en: "I'll take the knife.", zh: "我来用刀。", affinity: 3,
              reply: { en: "Careful with it — slow and steady.", zh: "小心点——慢慢来。" } },
            { en: "I'll handle the pot.", zh: "我来弄锅。", affinity: 3,
              reply: { en: "Then keep the water boiling. Don't let it spill over.", zh: "那你看着水，别让它溢出来。" } },
            { en: "Actually, can you show me first?", zh: "其实你能先示范一下吗？", affinity: 5,
              reply: { en: "Sure! Watch my hands and copy me.", zh: "当然！看我的手，照做。" } },
            { en: "Let's do it together.", zh: "我们一起做吧。", affinity: 5,
              reply: { en: "I like that. You chop, I'll stir.", zh: "我喜欢这样。你切，我来搅。" } }
          ]
        },
        {
          emma: { en: "Since we're cooking together, let's chat — is there any food you miss most?", zh: "刚好趁着一起做饭的时候闲聊一下，你有最想念的吃的吗？" },
          options: [
            { en: "I miss my mom's noodles.", zh: "我想念我妈做的面。", affinity: 3,
              reply: { en: "Aww, that sounds comforting. Maybe we can try making them.", zh: "听起来好暖。也许我们可以试着做。" } },
            { en: "Honestly, I miss cheap street food.", zh: "说实话，我想念便宜的街头小吃。", affinity: 3,
              reply: { en: "Same! This city is expensive. We'll hunt for the good spots.", zh: "一样！这城市太贵。我们去找好店。" } },
            { en: "I'm still getting used to the food here.", zh: "我还在适应这里的饮食。", affinity: 3,
              reply: { en: "Oh! It takes time, but I'm sure you'll get used to it soon.", zh: "哦！这需要时间，不过我相信你很快就会适应的。" } },
            { en: "Speaking of food I miss — I'd love to cook my hometown dish for you.", zh: "说到想念的吃的，我想给你做道家乡菜", affinity: 5,
              reply: { en: "Really? Then it's your turn next time. Deal!", zh: "真的？那下次轮到你。成交！" } }
          ]
        }
      ],
      outro: { en: "After we eat, I think I still have some homework — I plan to start once we're done.", zh: "待会一起吃完饭我好像还有作业，我打算等吃完就开工。" }
    },
    homework: {
      id: "homework", chapter: "05", title: "作业夜",
      goal: "一起写论文，试着用上 concentrate 与 deadline", hints: ["concentrate", "deadline"],
      intro: { en: "Hey, sorry to bother you — my essay's due Friday and I'm stuck. Do you mind studying together?", zh: "嘿，抱歉打扰你——我的论文周五就交，我卡住了。介意一起学习吗？" },
      turns: [
        {
          emma: { en: "Can I ask — where do you usually study? The library always feels so crowded to me.", zh: "还想向你请教一下：你一般在哪学？我感觉图书馆总是很挤。" },
          options: [
            { en: "Not at all. I study at my desk — pull up a chair.", zh: "不介意，我在书桌学，搬把椅子来", affinity: 3,
              reply: { en: "Thanks! Two heads are better than one.", zh: "谢谢！两个人总比一个人强。" } },
            { en: "Not at all — but maybe we could go to the library early together tomorrow.", zh: "不介意，不过我觉得我们可以明天早点一起去图书馆", affinity: 5,
              reply: { en: "Good plan — an early start keeps the mind clearer.", zh: "好计划，早起的头脑也更清晰。" } },
            { en: "The cafe downstairs is quiet, but I'd rather study on my own.", zh: "楼下的咖啡厅很安静，不过我想自己学", affinity: -3,
              reply: { en: "No worries — I'll leave you to it; studying solo works too.", zh: "没关系，那我就不打扰你，自己学也挺好。" } },
            { en: "I can study anywhere, but the library really is too crowded.", zh: "我哪都能学，不过图书馆确实太挤了", affinity: 3,
              reply: { en: "Ha, tell me about it — better to avoid the rush.", zh: "哈哈同感，高峰期最好错开。" } }
          ]
        },
        {
          emma: { en: "Anyway, my essay's still a mess. If you're not too busy, could you glance at this paragraph?", zh: "总之，我的论文还是一团糟。你要是不太忙，能帮我看一眼这段吗？" },
          options: [
            { en: "Sure, let me take a look.", zh: "当然，我看看。", affinity: 5,
              reply: { en: "You're a lifesaver — I owe you one.", zh: "你真是救星，我欠你个人情。" } },
            { en: "Maybe take a short break first.", zh: "先休息一下再弄吧。", affinity: 3,
              reply: { en: "Good idea — my brain's fried.", zh: "好主意，我脑子烧糊了。" } },
            { en: "Sorry, I want to finish my own first.", zh: "抱歉，我想先忙完自己的。", affinity: -3,
              reply: { en: "Of course — take your time. I'll figure it out myself.", zh: "当然，你先忙，我自己琢磨一下。" } },
            { en: "Let's finish it together.", zh: "我们一起把它弄完吧。", affinity: 5,
              reply: { en: "Deal! Now I'm motivated.", zh: "成交！现在有动力了。" } }
          ]
        }
      ],
      outro: { en: "It's getting late — get some sleep; we'll pick it up tomorrow.", zh: "不早了，先睡吧，明天再弄。" }
    }
  };

  /* ===== 前 5 章日语版 ===== */
  const STORY_TURNS_JA = {
    meet: {
      id: "meet", chapter: "01", title: "はじめまして",
      goal: "エマと挨拶して仲良くなろう", hints: ["部屋", "掃除"],
      intro: { en: "こんにちは！新しいルームメイトだよね。私はエマ、隣の302に住んでるの。散らかっててごめんね、引っ越しの日はいつもこんな感じなんだ。", zh: "嘿！你一定是新室友吧。我是 Emma，住隔壁 302。抱歉这么乱，搬家日总会把这个公寓弄得天翻地覆。" },
      turns: [
        {
          emma: null,
          options: [
            { en: "箱を運ぶのを手伝うよ。", zh: "让我帮你搬这些箱子吧。", affinity: 5, reply: { en: "まあ、本当に優しいね。ありがとう！空の箱が一番軽いよ。", zh: "哦，你真好心。谢谢！空箱子最轻。" } },
            { en: "はじめまして、エマ。私もまだ引っ越し中なんだ。", zh: "很高兴认识你 Emma，我也还在搬。", affinity: 3, reply: { en: "じゃあ同じだね！ゆっくりでいいよ、こっちの道を空けておくね。", zh: "那我们同病相怜！慢慢来，我先把这边清出一条路。" } },
            { en: "今でも十分いい感じだよ。", zh: "现在看着已经很不错了。", affinity: 3, reply: { en: "ありがとう！散らかりがなくなったらもっと良くなるよ。", zh: "谢谢！等杂物清掉会更好。" } },
            { en: "正直、ちょっと散らかりすぎだよね。", zh: "说实话，是有点乱。", affinity: 3, reply: { en: "だよね。今週ずっと片付けようと思ってたんだ。", zh: "说得对，我这一周都想着要收拾。" } }
          ]
        },
        {
          emma: { en: "それで、掃除はどうする？今日それぞれ自分の部屋を片付けてから、アパート全体を一緒に掃除する？それとも明日にする？", zh: "那我们打扫怎么安排——今天各自收拾完房间再一起打扫整个公寓，还是干脆等明天？" },
          options: [
            { en: "今日それぞれの部屋を片付けて、それから一緒にアパート全体を掃除しよう。", zh: "今天各自收拾完房间，然后一起打扫整个公寓。", affinity: 5, tag: "today", reply: { en: "いいね！自分の部屋を終わらせて、リビングで待ち合わせよう。", zh: "就这么定！我收拾完房间，客厅等你。" } },
            { en: "今日は疲れたから、アパート全体は明日掃除しよう。", zh: "我累坏了，整个公寓明天再打扫吧。", affinity: 3, tag: "tomorrow", reply: { en: "もちろん。今夜は自分の部屋を片付けて、明日アパートをやろう。", zh: "当然。今晚整理你的房间，明天再弄公寓。" } },
            { en: "今晩まず各自の部屋を片付けて、共有スペースは分担しない？", zh: "不如今晚先各自收拾自己房间，公共区域再分工？", affinity: 3, tag: "split", reply: { en: "いいね。じゃあまず自分の物から片付けよう。", zh: "好主意，那我们先各自收拾自己的东西吧" } },
            { en: "やる気があるうちに今やっちゃおう。", zh: "我想趁现在有劲把它搞定。", affinity: 5, tag: "today", reply: { en: "やる気満々だね！じゃあ部屋を片付けてから、一緒にアパートを掃除しよう。", zh: "真有干劲！好，我们收拾完各自房间，再一起打扫公寓。" } }
          ]
        }
      ]
    },
    tidy: {
      id: "tidy", chapter: "02", title: "部屋の片付け",
      goal: "一緒に分担してアパートを掃除しよう", hints: ["掃除", "箱"],
      intro: { en: "一緒にアパートを掃除する準備はできた？", zh: "准备好一起打扫公寓了吗？" },
      introByTag: {
        today: { en: "よし、部屋は終わったね！一緒にアパートを掃除する準備はできた？", zh: "好，房间都弄完了！准备好一起打扫公寓了吗？" },
        tomorrow: { en: "おはよう！今日は一緒にアパートを掃除しよう。", zh: "早上好！今天我们一起打扫公寓吧。" },
        split: { en: "よし、共有スペースをやる時間だね。", zh: "好了，该弄公共区域了。" }
      },
      turns: [
        {
          emma: { en: "分担しよう。どこを担当する？", zh: "我们分工吧，你想负责哪块？" },
          options: [
            { en: "机と床をやるよ。", zh: "我来负责书桌和地板。", affinity: 5, reply: { en: "完璧。私はクローゼットをやるね。君の場所が片付いたら、私も集中できる。", zh: "太好了。我来弄衣柜。你那块清出来后我也能专心。" } },
            { en: "まず箱からやるよ。", zh: "我可以先搬箱子。", affinity: 3, reply: { en: "ありがとう！ドアのそばに積んでおいて、あとで私が下ろすね。", zh: "谢谢！堆到门边，我待会儿搬下去。" } },
            { en: "先に選んで、私は合わせるよ。", zh: "你先选，我跟着来。", affinity: 3, reply: { en: "じゃあ散らかりをやるね。私の後に掃除機をかけてもらえる？", zh: "好，我来清杂物，你在我之后吸尘。" } },
            { en: "正直、掃除は得意じゃないんだ。", zh: "说实话我不太会打扫。", affinity: 3, reply: { en: "大丈夫、教えるよ。簡単な習慣にすれば楽になるよ。", zh: "没事，我教你。定个简单惯例就轻松了。" } }
          ]
        },
        {
          emma: { en: "ところで、共有キッチンにも物を置いてる？", zh: "对了，你在共用厨房也放东西吗？" },
          options: [
            { en: "うん、棚を共有しよう。", zh: "当然，我们可以共用架子。", affinity: 5, reply: { en: "いいね、君の棚を空けておくよ。共有するとこのアパートが寂しくなくなるね。", zh: "好，我给你腾一层。共享让这个公寓没那么孤单。" } },
            { en: "自分の部屋に置いておきたいな。", zh: "我宁愿把东西放自己房间。", affinity: 3, reply: { en: "それもいいね。混ざらないように名前を書いておいて。", zh: "也行。贴上标签，免得弄混。" } },
            { en: "キッチンの物はまだ片付けてないんだ。", zh: "我厨房的东西还没拆。", affinity: 3, reply: { en: "急がなくていいよ、掃除の後に整理しよう。", zh: "不急，收拾完再整理。" } },
            { en: "うん、置くよ。君の鍋を見たんだけど、たまに借りてもいい？", zh: "会放，我看到你的锅了，我有时能借你的锅吗？", affinity: 5, reply: { en: "もちろん！使ったら洗ってね。だってルームメイトだもん。", zh: "当然！用完洗了就行。毕竟我们是室友。" } }
          ]
        }
      ],
      outro: { en: "アパートがやっときれいになったね！", zh: "公寓终于收拾干净了！" }
    },
    grocery: {
      id: "grocery", chapter: "03", title: "スーパーへ",
      goal: "一緒に買い物リストを作ろう", hints: ["冷蔵庫", "買い物"],
      intro: { en: "さっき冷蔵庫がほぼ空なのに気づいたの。一緒にスーパーに行って食材を入れよう。", zh: "我刚刚看到冰箱快空了，我们一起去趟超市把冰箱填满吧。" },
      turns: [
        {
          emma: { en: "今週は何を買おうか？", zh: "这周我们该买点什么？" },
          options: [
            { en: "まず買い物リストを作ろう。", zh: "我们先列个清单吧。", affinity: 5, reply: { en: "いい考え。リストがあれば余計なものを買わないね。", zh: "好主意。列清单能防止乱买。" } },
            { en: "野菜とお肉が必要だね。", zh: "得买点蔬菜和肉。", affinity: 3, reply: { en: "賛成。新鮮なものは私が取るよ、基本のものは君が頼むね。", zh: "同意。我拿新鲜的，你拿基础食材。" } },
            { en: "セールのものを買おう。", zh: "哪种打折就买哪种吧。", affinity: 3, reply: { en: "安くていいけど、栄養も大事だよ。", zh: "便宜可以，但也得有营养。" } },
            { en: "君が何が好きか知らないんだ。", zh: "我不太清楚你喜欢什么。", affinity: 3, reply: { en: "じゃあ全部少しずつ買おう。私は好き嫌いないよ。", zh: "那我们每样都来点，我不挑。" } }
          ]
        },
        {
          emma: { en: "普段よく料理する？あとで簡単なパスタを教えられるよ。", zh: "话说你常做饭吗？待会我可以教你做简单的意面。" },
          options: [
            { en: "ぜひお願いしたい！ありがとう。", zh: "那太好了，谢谢！", affinity: 5, reply: { en: "じゃああとでパスタね。ソースは君にお願い。", zh: "那就学意面，到时候你来调酱" } },
            { en: "普段は出前ばかりなんだ。", zh: "我一般点外卖。", affinity: 3, reply: { en: "出前は楽だけど、一緒に料理すると安くて楽しいよ。", zh: "外卖方便，但一起做饭更省钱也更有趣。" } },
            { en: "少しは料理できるよ。", zh: "我会做一点。", affinity: 3, reply: { en: "完璧。じゃあ君がコンロ担当、私が下ごしらえするね。", zh: "太好了，那你掌勺，我来备菜。" } },
            { en: "私の料理を笑わないならね。", zh: "只要你别笑我做饭就行。", affinity: 5, reply: { en: "約束する！煙報知器が鳴ったら笑うかもだけど。", zh: "保证！除非烟雾报警器响了。" } }
          ]
        }
      ],
      outro: { en: "帰ったら一緒に料理してみよう。", zh: "待会我们回去就试试一起做饭吧" }
    },
    cooking: {
      id: "cooking", chapter: "04", title: "一緒に料理",
      goal: "料理しながら話そう", hints: ["手伝う", "一緒に"],
      intro: { en: "私たちの小さなキッチンへようこそ。まずパスタの作り方を教えるね。", zh: "欢迎来到我们的小厨房。我可以先教你如何做意面" },
      turns: [
        {
          emma: { en: "まず野菜を切ろう。包丁と鍋、どっちを担当する？", zh: "先切菜。你想要刀还是锅？" },
          options: [
            { en: "包丁をやるよ。", zh: "我来用刀。", affinity: 3, reply: { en: "気をつけてね、ゆっくりでいいよ。", zh: "小心点——慢慢来。" } },
            { en: "鍋をやるよ。", zh: "我来弄锅。", affinity: 3, reply: { en: "じゃあお湯が沸いたら見てて、吹きこぼれないようにね。", zh: "那你看着水，别让它溢出来。" } },
            { en: "その前に、まずやって見せてくれる？", zh: "其实你能先示范一下吗？", affinity: 5, reply: { en: "もちろん！私の手を見て真似してね。", zh: "当然！看我的手，照做。" } },
            { en: "一緒にやろう。", zh: "我们一起做吧。", affinity: 5, reply: { en: "いいね。君が切り役で、私が混ぜるね。", zh: "我喜欢这样。你切，我来搅。" } }
          ]
        },
        {
          emma: { en: "せっかく一緒に料理してるから、話そう。一番恋しい食べ物ってある？", zh: "刚好趁着一起做饭的时候闲聊一下，你有最想念的吃的吗？" },
          options: [
            { en: "お母さんの麺が恋しいよ。", zh: "我想念我妈做的面。", affinity: 3, reply: { en: "わあ、温かいね。いつか一緒に作ってみようか。", zh: "听起来好暖。也许我们可以试着做。" } },
            { en: "正直、安い屋台の食べ物が恋しい。", zh: "说实话，我想念便宜的街头小吃。", affinity: 3, reply: { en: "同じ！この街は物価が高いからね。いい店を探そう。", zh: "一样！这城市太贵。我们去找好店。" } },
            { en: "ここの食べ物にはまだ慣れてないんだ。", zh: "我还在适应这里的饮食。", affinity: 3, reply: { en: "そうだよね、時間がかかるよ。私のお気に入りを教えるね。", zh: "哦！这需要时间，不过我相信你很快就会适应的。" } },
            { en: "恋しい食べ物といえば、故郷の料理を君に作ってあげたいな。", zh: "说到想念的吃的，我想给你做道家乡菜", affinity: 5, reply: { en: "本当？じゃあ次は君の番だね。約束だよ！", zh: "真的？那下次轮到你。成交！" } }
          ]
        }
      ],
      outro: { en: "食べ終わったらまだ宿題があるんだ。食べたら始めよう。", zh: "待会一起吃完饭我好像还有作业，我打算等吃完就开工。" }
    },
    homework: {
      id: "homework", chapter: "05", title: "宿題の夜",
      goal: "一緒にエッセーを書こう", hints: ["宿題", "一緒に"],
      intro: { en: "ごめん、邪魔して。金曜締切のエッセーが行き詰まってて。一緒に勉強してもいい？", zh: "嘿，抱歉打扰你——我的论文周五就交，我卡住了。介意一起学习吗？" },
      turns: [
        {
          emma: { en: "聞いてもいい？普段どこで勉強してる？図書館はいつもすごく混んでる気がするの。", zh: "还想向你请教一下：你一般在哪学？我感觉图书馆总是很挤。" },
          options: [
            { en: "全然いいよ。机で勉強してるから、椅子を持ってきて。", zh: "不介意，我在书桌学，搬把椅子来", affinity: 3, reply: { en: "ありがとう！二人の頭の方が一人よりいいからね。", zh: "谢谢！两个人总比一个人强。" } },
            { en: "全然いいよ。でも明日早めに一緒に図書館に行くのはどう？", zh: "不介意，不过我觉得我们可以明天早点一起去图书馆", affinity: 5, reply: { en: "いい計画。早起きの方が頭もすっきりするよ。", zh: "好计划，早起的头脑也更清晰。" } },
            { en: "下のカフェは静かだけど、私は自分の部屋で勉強したいな。", zh: "楼下的咖啡厅很安静，不过我想自己学", affinity: -3, reply: { en: "わかった、じゃあ邪魔しないね。一人で勉強するのもいいよ。", zh: "没关系，那我就不打扰你，自己学也挺好。" } },
            { en: "どこでも勉強できるけど、図書館はやっぱり混んでるね。", zh: "我哪都能学，不过图书馆确实太挤了", affinity: 3, reply: { en: "本当だよね。混む時間を避けるのがいいね。", zh: "哈哈同感，高峰期最好错开。" } }
          ]
        },
        {
          emma: { en: "とにかく、私のエッセーはまだぐちゃぐちゃ。忙しくなければ、この段落をちょっと見てくれる？", zh: "总之，我的论文还是一团糟。你要是不太忙，能帮我看一眼这段吗？" },
          options: [
            { en: "もちろん、見てみるよ。", zh: "当然，我看看。", affinity: 5, reply: { en: "助かるよ、恩に着るね。", zh: "你真是救星，我欠你个人情。" } },
            { en: "まず少し休んだら？", zh: "先休息一下再弄吧。", affinity: 3, reply: { en: "いいね、頭がもうパンクしそう。", zh: "好主意，我脑子烧糊了。" } },
            { en: "ごめん、先に自分のを終わらせたいんだ。", zh: "抱歉，我想先忙完自己的。", affinity: -3, reply: { en: "もちろん、自分のを優先して。私は自分で何とかするね。", zh: "当然，你先忙，我自己琢磨一下。" } },
            { en: "一緒に終わらせよう。", zh: "我们一起把它弄完吧。", affinity: 5, reply: { en: "了解！やる気が出てきた。", zh: "成交！现在有动力了。" } }
          ]
        }
      ],
      outro: { en: "もう遅いね。少し寝て、明日続きをやろう。", zh: "不早了，先睡吧，明天再弄。" }
    }
  };

  /* ===== 前 5 章粤语版 ===== */
  const STORY_TURNS_YUE = {
    meet: {
      id: "meet", chapter: "01", title: "初次見面",
      goal: "同 Emma 打個招呼、認識下", hints: ["房間", "清潔"],
      intro: { en: "喂，你應該係新室友啦？我係 Emma，住隔籬 302。搞到咁亂唔好意思，搬屋嗰日成個單位都係咁。", zh: "嘿！你一定是新室友吧。我是 Emma，住隔壁 302。抱歉这么乱，搬家日总会把这个公寓弄得天翻地覆。" },
      turns: [
        {
          emma: null,
          options: [
            { en: "我幫你搬啲箱啦。", zh: "让我帮你搬这些箱子吧。", affinity: 5, reply: { en: "你真係好人，多謝！空箱最輕。", zh: "哦，你真好心。谢谢！空箱子最轻。" } },
            { en: "你好呀 Emma，我都仲搬緊嘢。", zh: "很高兴认识你 Emma，我也还在搬。", affinity: 3, reply: { en: "咁我哋一樣啦！慢慢嚟，我幫你開條路。", zh: "那我们同病相怜！慢慢来，我先把这边清出一条路。" } },
            { en: "而家睇落已經好好啦。", zh: "现在看着已经很不错了。", affinity: 3, reply: { en: "多謝！啲雜物清走會更好。", zh: "谢谢！等杂物清掉会更好。" } },
            { en: "老實講，真係有啲亂。", zh: "说实话，是有点乱。", affinity: 3, reply: { en: "都係，我成個禮拜都想搵時間執。", zh: "说得对，我这一周都想着要收拾。" } }
          ]
        },
        {
          emma: { en: "咁我哋點搞清潔好？今日各自執完自己間房，再一齊清潔成個單位？定係等聽日？", zh: "那我们打扫怎么安排——今天各自收拾完房间再一起打扫整个公寓，还是干脆等明天？" },
          options: [
            { en: "今日各自執完房，再一齊清潔成個單位。", zh: "今天各自收拾完房间，然后一起打扫整个公寓。", affinity: 5, tag: "today", reply: { en: "就咁決定！我執完房，客廳等你。", zh: "就这么定！我收拾完房间，客厅等你。" } },
            { en: "我好攰，成個單位聽日先清潔啦。", zh: "我累坏了，整个公寓明天再打扫吧。", affinity: 3, tag: "tomorrow", reply: { en: "當然啦。今晚執自己間房，聽日再搞單位。", zh: "当然。今晚整理你的房间，明天再弄公寓。" } },
            { en: "不如今晚先各自執自己房，公共地方再分工？", zh: "不如今晚先各自收拾自己房间，公共区域再分工？", affinity: 3, tag: "split", reply: { en: "好主意，咁我哋先執自己啲嘢啦。", zh: "好主意，那我们先各自收拾自己的东西吧" } },
            { en: "趁我仲有衝勁，而家搞掂佢。", zh: "我想趁现在有劲把它搞定。", affinity: 5, tag: "today", reply: { en: "好有幹勁！咁我哋執完房，再一齊清潔單位。", zh: "真有干劲！好，我们收拾完各自房间，再一起打扫公寓。" } }
          ]
        }
      ]
    },
    tidy: {
      id: "tidy", chapter: "02", title: "一齊執屋",
      goal: "一齊分工清潔單位", hints: ["清潔", "箱"],
      intro: { en: "準備好一齊清潔單位未？", zh: "准备好一起打扫公寓了吗？" },
      introByTag: {
        today: { en: "好，啲房搞掂啦！準備好一齊清潔單位未？", zh: "好，房间都弄完了！准备好一起打扫公寓了吗？" },
        tomorrow: { en: "早晨！今日我哋一齊清潔單位啦。", zh: "早上好！今天我们一起打扫公寓吧。" },
        split: { en: "好，係時候搞公共地方啦。", zh: "好了，该弄公共区域了。" }
      },
      turns: [
        {
          emma: { en: "我哋分工啦，你想負責邊度？", zh: "我们分工吧，你想负责哪块？" },
          options: [
            { en: "我負責書枱同地板。", zh: "我来负责书桌和地板。", affinity: 5, reply: { en: "完美。我搞衣櫃。你嗰邊清好之後我都專心啲。", zh: "太好了。我来弄衣柜。你那块清出来后我也能专心。" } },
            { en: "我可以由搬箱開始。", zh: "我可以先搬箱子。", affinity: 3, reply: { en: "多謝！堆喺門邊，我陣間搬落去。", zh: "谢谢！堆到门边，我待会儿搬下去。" } },
            { en: "你揀先，我跟住。", zh: "你先选，我跟着来。", affinity: 3, reply: { en: "好，我清雜物，你之後吸塵。", zh: "好，我来清杂物，你在我之后吸尘。" } },
            { en: "老實講，我唔係好識清潔。", zh: "说实话我不太会打扫。", affinity: 3, reply: { en: "唔緊要，我教你。定個簡單習慣就易搞。", zh: "没事，我教你。定个简单惯例就轻松了。" } }
          ]
        },
        {
          emma: { en: "係呢，你都會喺共用廚房放嘢？", zh: "对了，你在共用厨房也放东西吗？" },
          options: [
            { en: "會，我哋可以共用層架。", zh: "当然，我们可以共用架子。", affinity: 5, reply: { en: "好，我騰層俾你。共用令呢個單位冇咁孤獨。", zh: "好，我给你腾一层。共享让这个公寓没那么孤单。" } },
            { en: "我寧願擺自己房。", zh: "我宁愿把东西放自己房间。", affinity: 3, reply: { en: "都合理。貼個名，免得撈亂。", zh: "也行。贴上标签，免得弄混。" } },
            { en: "我廚房啲嘢仲未拆。", zh: "我厨房的东西还没拆。", affinity: 3, reply: { en: "唔急，清潔完再整理。", zh: "不急，收拾完再整理。" } },
            { en: "會放，我見到你個煲，我有時可以借你個煲嗎？", zh: "会放，我看到你的锅了，我有时能借你的锅吗？", affinity: 5, reply: { en: "當然可以！用完洗返就得。始終我哋係室友。", zh: "当然！用完洗了就行。毕竟我们是室友。" } }
          ]
        }
      ],
      outro: { en: "個單位終於清潔乾淨啦！", zh: "公寓终于收拾干净了！" }
    },
    grocery: {
      id: "grocery", chapter: "03", title: "去超市",
      goal: "一齊列購物清單", hints: ["雪櫃", "購物"],
      intro: { en: "我啱啱見到雪櫃就快空啦，我哋一齊去超市填滿佢啦。", zh: "我刚刚看到冰箱快空了，我们一起去趟超市把冰箱填满吧。" },
      turns: [
        {
          emma: { en: "呢個禮拜我哋買咩好？", zh: "这周我们该买点什么？" },
          options: [
            { en: "我哋先寫個購物清單。", zh: "我们先列个清单吧。", affinity: 5, reply: { en: "好主意，有清單就唔會亂買。", zh: "好主意。列清单能防止乱买。" } },
            { en: "要買啲菜同肉。", zh: "得买点蔬菜和肉。", affinity: 3, reply: { en: "贊成。新鮮嘅我攞，基本嘅你負責。", zh: "同意。我拿新鲜的，你拿基础食材。" } },
            { en: "邊樣特價就買邊樣。", zh: "哪种打折就买哪种吧。", affinity: 3, reply: { en: "平係好，但都要有營養。", zh: "便宜可以，但也得有营养。" } },
            { en: "我唔清楚你鍾意食咩。", zh: "我不太清楚你喜欢什么。", affinity: 3, reply: { en: "咁我哋每樣都買少少，我唔揀食。", zh: "那我们每样都来点，我不挑。" } }
          ]
        },
        {
          emma: { en: "你平時多唔多煮飯？陣間我可以教你整簡單意粉。", zh: "话说你常做饭吗？待会我可以教你做简单的意面。" },
          options: [
            { en: "好呀，多謝你！", zh: "那太好了，谢谢！", affinity: 5, reply: { en: "咁陣間學意粉，你負責調醬。", zh: "那就学意面，到时候你来调酱" } },
            { en: "我平時多數叫外賣。", zh: "我一般点外卖。", affinity: 3, reply: { en: "外賣方便，但一齊煮平啲又好玩。", zh: "外卖方便，但一起做饭更省钱也更有趣。" } },
            { en: "我識煮少少。", zh: "我会做一点。", affinity: 3, reply: { en: "咁就好，你負責爐，我負責備料。", zh: "太好了，那你掌勺，我来备菜。" } },
            { en: "只要唔好笑我煮嘢就得。", zh: "只要你别笑我做饭就行。", affinity: 5, reply: { en: "應承你！除非煙霧報警器響。", zh: "保证！除非烟雾报警器响了。" } }
          ]
        }
      ],
      outro: { en: "陣間我哋返去就試吓一齊煮飯啦。", zh: "待会我们回去就试试一起做饭吧" }
    },
    cooking: {
      id: "cooking", chapter: "04", title: "一齊煮飯",
      goal: "邊煮飯邊傾偈", hints: ["幫手", "一齊"],
      intro: { en: "歡迎嚟到我哋個細廚房。我可以先教你點整意粉。", zh: "欢迎来到我们的小厨房。我可以先教你如何做意面" },
      turns: [
        {
          emma: { en: "首先切菜。你想要刀定係煲？", zh: "先切菜。你想要刀还是锅？" },
          options: [
            { en: "我用刀。", zh: "我来用刀。", affinity: 3, reply: { en: "小心啲，慢慢嚟。", zh: "小心点——慢慢来。" } },
            { en: "我搞個煲。", zh: "我来弄锅。", affinity: 3, reply: { en: "咁你睇住啲水，唔好滾瀉。", zh: "那你看着水，别让它溢出来。" } },
            { en: "不如你先示範俾我睇？", zh: "其实你能先示范一下吗？", affinity: 5, reply: { en: "當然！睇住我對手，跟住做。", zh: "当然！看我的手，照做。" } },
            { en: "我哋一齊做。", zh: "我们一起做吧。", affinity: 5, reply: { en: "我鍾意咁。你切，我攪。", zh: "我喜欢这样。你切，我来搅。" } }
          ]
        },
        {
          emma: { en: "趁一齊煮飯傾下偈，你有冇最掛住嘅嘢食？", zh: "刚好趁着一起做饭的时候闲聊一下，你有最想念的吃的吗？" },
          options: [
            { en: "我掛住阿媽煮嘅麵。", zh: "我想念我妈做的面。", affinity: 3, reply: { en: "聽落好溫暖。或者我哋試吓整。", zh: "听起来好暖。也许我们可以试着做。" } },
            { en: "老實講，我掛住啲平價街頭小食。", zh: "说实话，我想念便宜的街头小吃。", affinity: 3, reply: { en: "一樣！呢個城市好貴。我哋去搵好嘢食。", zh: "一样！这城市太贵。我们去找好店。" } },
            { en: "我仲適應緊呢度啲嘢食。", zh: "我还在适应这里的饮食。", affinity: 3, reply: { en: "哦！要時間嘅，不過我信你好快會習慣。", zh: "哦！这需要时间，不过我相信你很快就会适应的。" } },
            { en: "講起掛住嘅嘢食，我想整道家鄉菜俾你食。", zh: "说到想念的吃的，我想给你做道家乡菜", affinity: 5, reply: { en: "真嘅？咁下次輪到你。成交！", zh: "真的？那下次轮到你。成交！" } }
          ]
        }
      ],
      outro: { en: "陣間一齊食完飯我好似仲有作業，我打算食完就開工。", zh: "待会一起吃完饭我好像还有作业，我打算等吃完就开工。" }
    },
    homework: {
      id: "homework", chapter: "05", title: "作業夜",
      goal: "一齊寫文", hints: ["作業", "一齊"],
      intro: { en: "喂，唔好意思阻你，我篇文星期五就要交，卡住咗。介意一齊溫書嗎？", zh: "嘿，抱歉打扰你——我的论文周五就交，我卡住了。介意一起学习吗？" },
      turns: [
        {
          emma: { en: "想請教你，你平時喺邊度溫書？我覺得圖書館成日都好逼。", zh: "还想向你请教一下：你一般在哪学？我感觉图书馆总是很挤。" },
          options: [
            { en: "唔介意，我喺書枱溫，搬張凳過嚟。", zh: "不介意，我在书桌学，搬把椅子来", affinity: 3, reply: { en: "多謝！兩個頭腦好過一個。", zh: "谢谢！两个人总比一个人强。" } },
            { en: "唔介意，不過我覺得我哋可以聽日早啲一齊去圖書館。", zh: "不介意，不过我觉得我们可以明天早点一起去图书馆", affinity: 5, reply: { en: "好計劃，早起身頭腦都清醒啲。", zh: "好计划，早起的头脑也更清晰。" } },
            { en: "樓下咖啡廳好靜，不過我想自己溫。", zh: "楼下的咖啡厅很安静，不过我想自己学", affinity: -3, reply: { en: "冇問題，咁我唔阻你，自己溫都幾好。", zh: "没关系，那我就不打扰你，自己学也挺好。" } },
            { en: "我邊度都溫到，不過圖書館真係太逼。", zh: "我哪都能学，不过图书馆确实太挤了", affinity: 3, reply: { en: "哈哈同感，避開繁忙時間最好。", zh: "哈哈同感，高峰期最好错开。" } }
          ]
        },
        {
          emma: { en: "總之，我篇文仲係一團糟。你如果唔係太忙，可以幫我睇下呢段嗎？", zh: "总之，我的论文还是一团糟。你要是不太忙，能帮我看一眼这段吗？" },
          options: [
            { en: "當然，我睇吓。", zh: "当然，我看看。", affinity: 5, reply: { en: "你救咗我，我欠你一個人情。", zh: "你真是救星，我欠你个人情。" } },
            { en: "不如先休息一陣？", zh: "先休息一下再弄吧。", affinity: 3, reply: { en: "好主意，我個腦都燒緊。", zh: "好主意，我脑子烧糊了。" } },
            { en: "唔好意思，我想先搞掂自己嗰啲。", zh: "抱歉，我想先忙完自己的。", affinity: -3, reply: { en: "當然，你忙先，我自己諗下。", zh: "当然，你先忙，我自己琢磨一下。" } },
            { en: "我哋一齊搞掂佢。", zh: "我们一起把它弄完吧。", affinity: 5, reply: { en: "成交！而家有動力啦。", zh: "成交！现在有动力了。" } }
          ]
        }
      ],
      outro: { en: "夜啦，早啲瞓，聽日再搞。", zh: "不早了，先睡吧，明天再弄。" }
    }
  };

  const DIALOGUE_CHAPTER_ORDER = ["meet", "tidy", "grocery", "cooking", "homework"];

  function storyLangCode() {
    try {
      if (window.DormLanguage) {
        if (window.DormLanguage.activeCode) {
          const c = window.DormLanguage.activeCode();
          if (c) return c;
        }
        const p = window.DormLanguage.active && window.DormLanguage.active();
        if (p && p.code) return p.code;
      }
    } catch (e) { /* noop */ }
    return "en";
  }

  function localizedStory(data) {
    return DIALOGUE_CHAPTER_ORDER.map(function (id) { return Object.assign({}, data[id]); });
  }

  /* 把多轮剧情套到故事数组上：英语套到英语九章；日/粤直接用各自整段多轮剧情 */
  function applyDialogueTurns(list) {
    const code = storyLangCode();
    if (code === "ja") return localizedStory(STORY_TURNS_JA);
    if (code === "yue") return localizedStory(STORY_TURNS_YUE);
    if (!list || !list.length) return list;
    if (!list.some(function (b) { return b.id === "meet"; })) return list;
    return list.map(function (b) {
      if (b.id === "meet" || b.id === "tidy" || b.id === "grocery") {
        return Object.assign({}, b, STORY_TURNS[b.id]);
      }
      if (b.id === "homework") {
        return Object.assign(
          { id: "cooking", chapter: "04", title: "一起做饭", goal: "边做饭边聊天，试着用上 recipe 与 nutritious", hints: ["recipe", "nutritious"] },
          STORY_TURNS.cooking
        );
      }
      if (b.id === "laundry") {
        return Object.assign(
          { id: "homework", chapter: "05", title: "作业夜", goal: "一起写论文，试着用上 concentrate 与 deadline", hints: ["concentrate", "deadline"] },
          STORY_TURNS.homework
        );
      }
      return b;
    });
  }

  function buildStory() { return applyDialogueTurns(currentStory().slice()); }

  let STORY = buildStory();
  if (Language && Language.onChange) {
    Language.onChange(function () {
      STORY = buildStory();
      syncVoiceWarning();
    });
  }

  /* 未接大模型时，主线每章给四个固定选项：每项直接对应 Emma 的一句预设回复（复用该章 replies）。
   * replyIndex 指向 beat.replies 的下标；affinity 为选择后增加的好感度（正向互动 5，普通 3）。
   * 仅覆盖英语九章主线（id: meet/tidy/grocery/homework/laundry/course/weekend/borrow/wrap）。 */
  const DIALOGUE_OPTIONS = {
    meet: [
      { en: 'Let me help you carry those boxes.', zh: '让我帮你搬这些箱子吧。', replyIndex: 0, affinity: 5 },
      { en: "Let's tidy up the clutter first.", zh: '我们先把杂物收拾干净吧。', replyIndex: 1, affinity: 3 },
      { en: 'Hi Emma, nice to finally meet you!', zh: '嗨 Emma，终于见到你啦！', replyIndex: 3, affinity: 5 },
      { en: 'Are you hungry? Let us grab dinner later.', zh: '你饿了吗？待会儿一起去吃晚饭吧。', replyIndex: 4, affinity: 3 }
    ],
    tidy: [
      { en: "Sure, let's get started.", zh: '好啊，我们开始吧。', replyIndex: 0, affinity: 3 },
      { en: "I'm a little tired, but I'm okay.", zh: '我有点累，但没关系。', replyIndex: 1, affinity: 3 },
      { en: "I'll take the desk and the floor.", zh: '我来负责书桌和地板。', replyIndex: 2, affinity: 5 },
      { en: 'Some music would help us work.', zh: '放点音乐能让我们更有干劲。', replyIndex: 3, affinity: 3 }
    ],
    grocery: [
      { en: "Let's write a shopping list.", zh: '我们列个采购清单吧。', replyIndex: 0, affinity: 5 },
      { en: 'We should watch the price.', zh: '我们得留意一下价格。', replyIndex: 1, affinity: 3 },
      { en: 'I can cook pasta tonight.', zh: '今晚我可以做意面。', replyIndex: 2, affinity: 5 },
      { en: 'The fridge is almost empty.', zh: '冰箱都快空了。', replyIndex: 3, affinity: 3 }
    ],
    homework: [
      { en: 'Could you help explain this part?', zh: '你能帮我讲讲这部分吗？', replyIndex: 0, affinity: 5 },
      { en: 'This is really hard and stressful.', zh: '这真的很难，压力好大。', replyIndex: 1, affinity: 3 },
      { en: "Let's find a quiet study room.", zh: '我们找间安静的自习室吧。', replyIndex: 2, affinity: 3 },
      { en: 'Can we postpone dinner tonight?', zh: '今晚能推迟一下晚饭吗？', replyIndex: 3, affinity: 3 }
    ],
    laundry: [
      { en: 'How do I book a machine?', zh: '我该怎么预约洗衣机器？', replyIndex: 0, affinity: 5 },
      { en: 'I have some delicate clothes.', zh: '我有几件娇贵的衣服。', replyIndex: 1, affinity: 3 },
      { en: 'How much does it cost?', zh: '这个要多少钱？', replyIndex: 2, affinity: 3 },
      { en: 'How long do we have to wait?', zh: '我们要等多久？', replyIndex: 3, affinity: 3 }
    ],
    course: [
      { en: "Who's in our group?", zh: '我们小组都有谁？', replyIndex: 0, affinity: 5 },
      { en: 'I get nervous when I speak.', zh: '我一发言就紧张。', replyIndex: 1, affinity: 3 },
      { en: 'The professor seems strict.', zh: '这教授看起来挺严格的。', replyIndex: 2, affinity: 3 },
      { en: "Let's choose a good topic.", zh: '我们选个好题目吧。', replyIndex: 3, affinity: 5 }
    ],
    weekend: [
      { en: "What's our budget for the trip?", zh: '我们这趟旅行的预算多少？', replyIndex: 0, affinity: 3 },
      { en: 'Can we rent bikes there?', zh: '我们在那儿能租自行车吗？', replyIndex: 1, affinity: 5 },
      { en: "What's the weather like?", zh: '天气怎么样？', replyIndex: 2, affinity: 3 },
      { en: "Sure, I'd love to join!", zh: '当然，我很想参加！', replyIndex: 3, affinity: 5 }
    ],
    borrow: [
      { en: "Sure, here's my charger.", zh: '当然，给你我的充电器。', replyIndex: 0, affinity: 5 },
      { en: 'Sorry, I need it right now.', zh: '抱歉，我现在正要用。', replyIndex: 1, affinity: 3 },
      { en: 'You should buy a new cable.', zh: '你该买根新数据线了。', replyIndex: 2, affinity: 3 },
      { en: "I'd rather borrow than buy.", zh: '我宁愿借也不想买。', replyIndex: 3, affinity: 3 }
    ],
    wrap: [
      { en: "I'm exhausted too, let us sleep early.", zh: '我也累坏了，我们早点睡吧。', replyIndex: 0, affinity: 3 },
      { en: 'Maybe I will try walking instead.', zh: '也许我改步行试试。', replyIndex: 1, affinity: 3 },
      { en: 'The traffic is so crowded.', zh: '交通真是太挤了。', replyIndex: 2, affinity: 3 },
      { en: 'Good night, see you tomorrow.', zh: '晚安，明天见。', replyIndex: 3, affinity: 5 }
    ]
  };

  /* 当前章节是否有固定四选项（仅英语九章主线配置了） */
  function dialogueOptionsFor(beat) {
    return (beat && DIALOGUE_OPTIONS[beat.id]) || null;
  }

  const CJK_RE = /[\u4e00-\u9fff]/;

  function isNativeChinese(text) {
    const value = String(text || '');
    if (!CJK_RE.test(value)) return false;
    // 日语假名、韩文谚文不算中文
    if (/[\u3040-\u30ff]/.test(value)) return false;
    if (/[\uac00-\ud7af]/.test(value)) return false;
    return true;
  }
  const Store = window.DormStore;

  const state = {
    beatIndex: 0,
    turns: 0,
    turnIndex: 0,
    pendingIntroTag: null,
    fallbackCursor: 0,
    busy: false,
    speakOn: true,
    history: [],
    started: false,
    freeTurns: 0,
    metEmma: false,
    lastUserRow: null,
    chatOpen: false,
    pausedByModal: false,
    collected: {},
    slot: 1,
    record: null,
    wordMode: 'none',
    wordView: 'collected'
  };

  let game = null;
  let recognition = null;
  let dictating = false;
  let sendAfterVoice = false;
  let toastTimer = 0;

  /* 语音录音可视化与结果反馈 */
  let voiceStream = null;
  let voiceCtx = null;
  let voiceAnalyser = null;
  let voiceBuf = null;
  let voiceRaf = 0;
  let voiceStartedAt = 0;
  let voiceMaxLevel = 0;
  let voiceStatusText = '';
  let voiceResultTimer = 0;
  let voiceStarting = false;
  let voiceFinished = false;
  let voiceHadError = null;
  let voiceEndFallback = 0;
  let voiceWatchdog = 0;
  let voiceStopFallback = 0;
  let voiceSession = false;
  let voiceTimedOut = false;
  const VOICE_MAX_MS = 30000;
  const VOICE_HINT_AFTER = 10;
  const VOICE_BAR_SHAPE = [0.35, 0.6, 0.9, 0.5, 1, 0.7, 0.45, 0.8, 0.55, 0.95, 0.65, 0.4, 0.85, 0.6, 0.45, 0.7];
  const VOICE_SILENT = 0.02;
  const VOICE_SOUND = 0.05;

  /* 对话界面宿主：只有横版特写这一套界面 */
  const chatUI = { active: null };

  function UI() {
    return chatUI.active || {};
  }

  function uiButton(name) {
    return UI()[name] || null;
  }

  /* ---------- 工具 ---------- */
  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function toast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.classList.remove('show'); }, 2500);
  }

  function scrollBottom() {
    const box = UI().messages;
    if (!box) return;
    box.scrollTop = box.scrollHeight;
  }

  function setBusy(busy) {
    state.busy = busy;
    const ui = UI();
    if (ui.input) ui.input.disabled = busy;
    if (ui.micBtn) ui.micBtn.disabled = busy;
    const form = ui.form;
    const send = form ? form.querySelector('.send-btn') : null;
    if (send) send.disabled = busy;
  }

  function setInitialHUD() {
    const beat = STORY[0];
    els.chapterLabel.textContent = 'CH ' + beat.chapter + ' · ' + beat.title;
    els.goalLabel.textContent = '先熟悉合租公寓，去敲 Emma 的房门';
  }

  function updateHUD() {
    const beat = STORY[state.beatIndex];
    els.chapterLabel.textContent = 'CH ' + beat.chapter + ' · ' + beat.title;
    els.goalLabel.textContent = beat.goal;
  }

  function refreshCoach() {
    const beat = STORY[state.beatIndex];
    const hints = beat.hints.map(function (hint) {
      const zh = activeDict()[hint] || '';
      return '<b>' + hint + '</b><em>' + zh + '</em>';
    }).join('<span class="hint-sep">·</span>');
    const ui = UI();
    if (ui.coachHint) ui.coachHint.innerHTML = '试着用上 ' + hints;
    if (ui.suggestions) {
      const freeMode = !!(window.LLM && window.LLM.isReady && window.LLM.isReady());
      const turns = !freeMode ? beatTurns(beat) : null;
      if (turns) {
        renderTurnOptions(beat);
      } else {
        const opts = !freeMode ? dialogueOptionsFor(beat) : null;
        if (opts) {
          renderDialogueOptions(beat, opts);
        } else if (beat.suggestions) {
          ui.suggestions.innerHTML = beat.suggestions.map(function (item) {
            var en = lineText(item);
            var zh = lineGloss(item);
            return '<button type="button" class="sug-chip">' +
              '<span class="sug-en">' + window.CET6.escapeHtml(en) + '</span>' +
              (zh ? '<span class="sug-zh">' + window.CET6.escapeHtml(zh) + '</span>' : '') +
              '</button>';
          }).join('');
        } else {
          ui.suggestions.innerHTML = '';
        }
      }
    }
  }

  /* 未接大模型：把四个固定选项渲染成按钮，点选即直接对话（不许自由输入） */
  function renderDialogueOptions(beat, opts) {
    const ui = UI();
    if (!ui.suggestions) return;
    ui.suggestions.innerHTML = '';
    opts.forEach(function (opt) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn';
      const en = document.createElement('span');
      en.className = 'opt-en';
      en.textContent = lineText(opt);
      const zh = document.createElement('span');
      zh.className = 'opt-zh';
      zh.textContent = lineGloss(opt);
      btn.appendChild(en);
      btn.appendChild(zh);
      btn.addEventListener('click', function () { chooseDialogueOption(beat, opt); });
      ui.suggestions.appendChild(btn);
    });
  }

  /* ---------- 多轮剧情（turns）辅助 ---------- */
  function beatTurns(beat) {
    return (beat && Array.isArray(beat.turns) && beat.turns.length) ? beat.turns : null;
  }

  function currentTurn(beat) {
    const turns = beatTurns(beat);
    if (!turns) return null;
    return turns[Math.min(state.turnIndex || 0, turns.length - 1)];
  }

  function renderTurnOptions(beat) {
    const ui = UI();
    const turn = currentTurn(beat);
    if (!ui.suggestions || !turn) return;
    ui.suggestions.innerHTML = '';
    turn.options.forEach(function (opt) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn';
      const en = document.createElement('span');
      en.className = 'opt-en';
      en.textContent = lineText(opt);
      const zh = document.createElement('span');
      zh.className = 'opt-zh';
      zh.textContent = lineGloss(opt);
      btn.appendChild(en);
      btn.appendChild(zh);
      btn.addEventListener('click', function () { chooseTurnOption(beat, opt); });
      ui.suggestions.appendChild(btn);
    });
  }

  /* 多轮：选一个选项 → 玩家句 + Emma 回复 + 好感 → 下一轮；本章最后一轮后过渡并进入下一章 */
  async function chooseTurnOption(beat, opt) {
    if (state.busy || !state.chatOpen) return;
    const ui = UI();
    if (ui.suggestions) {
      ui.suggestions.querySelectorAll('.opt-btn').forEach(function (b) { b.disabled = true; });
    }
    const content = lineText(opt);
    state.lastUserRow = addMessage('user', content, null, lineGloss(opt));
    state.history.push({ role: 'user', content: content });
    if (opt.affinity) addAffinity(opt.affinity);
    const reply = opt.reply || {};
    await sayLines([{ en: reply.en || '', zh: reply.zh || '' }]);

    const turns = beatTurns(beat);
    const nextIndex = (state.turnIndex || 0) + 1;
    if (turns && nextIndex < turns.length) {
      state.turnIndex = nextIndex;
      const nt = turns[nextIndex];
      if (nt && nt.emma) await sayLines([{ en: nt.emma.en, zh: nt.emma.zh }]);
      renderTurnOptions(beat);
    } else {
      if (opt.tag) state.pendingIntroTag = opt.tag;
      if (beat.outro) await sayLines([{ en: beat.outro.en, zh: beat.outro.zh }]);
      if (state.beatIndex < STORY.length - 1) {
        await advanceBeat();
      } else {
        toast('这段对话就到这里啦，谢谢你陪 Emma 聊天。');
      }
    }
  }

  /* 选择一个固定选项：显示玩家这句 + Emma 对应回复 + 好感度，随后开启下一章 */
  async function chooseDialogueOption(beat, opt) {
    if (state.busy || !state.chatOpen) return;
    const ui = UI();
    if (ui.suggestions) {
      ui.suggestions.querySelectorAll('.opt-btn').forEach(function (b) { b.disabled = true; });
    }
    const content = lineText(opt);
    state.lastUserRow = addMessage('user', content, null, lineGloss(opt));
    state.history.push({ role: 'user', content: content });
    if (opt.affinity) addAffinity(opt.affinity);
    const reply = (beat.replies && beat.replies[opt.replyIndex]) ||
      (beat.fallback && beat.fallback[0]) || null;
    const replyEn = reply ? (reply.t != null ? reply.t : lineText(reply)) : '';
    const replyZh = reply ? (reply.zh || reply.gloss || '') : '';
    await sayLines([{ en: replyEn, zh: replyZh }]);
    if (state.beatIndex < STORY.length - 1) {
      await advanceBeat();
    } else {
      toast('主线对话已完成，谢谢你陪 Emma 聊了这么多。');
    }
  }

  function updateWordStrip(words) {
    const box = UI().wordChips;
    if (!box) return;
    if (!words || !words.length) {
      box.innerHTML = '<span class="word-empty">先和 Emma 聊两句…</span>';
      return;
    }
    box.innerHTML = words.map(function (w) {
      return '<button type="button" class="word-chip" data-word="' + window.CET6.escapeHtml(w.word) + '" title="点击听发音">' +
        '<b>' + window.CET6.escapeHtml(w.word) + '</b>' + window.CET6.escapeHtml(w.zh) + '</button>';
    }).join('');
  }

  function appendChapterSeparator(beat) {
    const box = UI().messages;
    if (!box) return;
    const div = document.createElement('div');
    div.className = 'chapter-sep';
    const span = document.createElement('span');
    span.textContent = 'CH ' + beat.chapter + ' · ' + beat.title;
    div.appendChild(span);
    box.appendChild(div);
    scrollBottom();
  }

  /* ---------- 词汇本：属于当前存档位，与 2D / 对话进度一起保存 ---------- */
  let saveTimer = 0;

  function scheduleSave() {
    if (!Store || !state.record) return;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(flushRecord, 600);
  }

  function flushRecord() {
    if (!Store || !state.record) return;
    state.record.words = state.collected;
    state.record.dialogue = {
      beatIndex: state.beatIndex,
      started: state.started,
      turns: state.turns,
      met: state.metEmma
    };
    Store.save(state.slot, state.record);
  }

  function persistCollectedWords() {
    if (!state.record) return;
    state.record.words = state.collected;
    scheduleSave();
  }

  function collectWords(words) {
    if (!words || !words.length) return;
    let changed = false;
    words.forEach(function (w) {
      if (!w || !w.word) return;
      const key = String(w.word).toLowerCase();
      const existing = state.collected[key];
      if (existing) {
        existing.count += 1;
        if (w.zh && !existing.zh) existing.zh = w.zh;
      } else {
        state.collected[key] = { word: w.word, zh: w.zh || '', count: 1 };
      }
      changed = true;
    });
    if (changed) {
      persistCollectedWords();
      if (els.wordBookModal && !els.wordBookModal.hidden) renderWordBook();
    }
  }

  function sortedCollected() {
    return Object.keys(state.collected)
      .map(function (key) { return state.collected[key]; })
      .sort(function (a, b) {
        return (b.count - a.count) || a.word.localeCompare(b.word);
      });
  }

  function removeCollectedWord(word) {
    const key = String(word).toLowerCase();
    const entry = state.collected[key];
    if (!entry) return;
    delete state.collected[key];
    persistCollectedWords();
    renderWordBook();
    toast('已从存档位 ' + state.slot + ' 的单词本删去 ' + entry.word);
  }

  /* 还没触发过的六级词，供横版特写的对话与练习使用 */
  function untriggeredWords(limit) {
    const all = activeDict();
    const pool = Object.keys(all).filter(function (key) { return !state.collected[key]; });
    const picked = [];
    const copy = pool.slice();
    const max = limit || 6;
    while (copy.length && picked.length < max) {
      const i = Math.floor(Math.random() * copy.length);
      const word = copy.splice(i, 1)[0];
      picked.push({ word: word, zh: all[word] });
    }
    return picked;
  }

  const AUDIO_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">' +
    '<path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/>' +
    '<path d="M16.5 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
  '</svg>';

  function renderWordBook() {
    const isAll = state.wordView === 'all';
    els.wordBookSub.textContent = '单词本跟随当前存档位：与对话进度、横版位置一起写入同一个存档。';
    if (els.wordBookSaveName) els.wordBookSaveName.textContent = '存档位 ' + state.slot;

    const modeButtons = document.querySelectorAll('.wb-mode');
    if (modeButtons.length) applyModeLabels();

    Array.prototype.forEach.call(document.querySelectorAll('.wb-view'), function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-view') === state.wordView);
    });

    els.wordBookModes.hidden = isAll;
    if (els.wordBookStats) els.wordBookStats.hidden = isAll;
    els.wordBookProgress.hidden = !isAll;
    els.wordBookList.hidden = isAll;
    els.allWordList.hidden = !isAll;
    if (els.clearWordBook) els.clearWordBook.hidden = isAll;

    els.wordBookHint.textContent = isAll
      ? uiText('allWordsHint', '需要背诵的全部目标词都在这里（按字母排序）：绿色标记的词已在对话中触发过，点击喇叭听发音。')
      : uiText('wordBookHint', '遮原文猜中文；遮中猜原文。点击卡片揭晓，点 × 删去不熟的词。');

    if (isAll) renderAllWords(); else renderCollectedList();
  }

  function renderCollectedList() {
    const list = sortedCollected();
    els.wordBookCount.textContent = String(list.length);
    els.wordBookCountLabel.textContent = '已触发单词';

    Array.prototype.forEach.call(document.querySelectorAll('.wb-mode'), function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-mode') === state.wordMode);
    });

    if (!list.length) {
      els.wordBookList.innerHTML = '<p class="wordbook-empty">' +
        (packUi().emptyWords || '这个存档位还没有触发任何目标词，和室友聊聊试试吧。') + '</p>';
      return;
    }

    const modeClass = state.wordMode === 'none' ? '' : ' ' + state.wordMode;
    els.wordBookList.innerHTML = list.map(function (item) {
      const word = window.CET6.escapeHtml(item.word);
      const zh = window.CET6.escapeHtml(item.zh || packUi().fallbackMeaning || '释义待补充');
      return '<div class="wordbook-item' + modeClass + '" data-word="' + word + '" role="button" tabindex="0" aria-label="' + word + '，点击揭晓">' +
        '<span class="wb-pair">' +
          '<b class="wb-word">' + word + '</b>' +
          '<em class="wb-zh">' + zh + '</em>' +
          '<span class="wb-cover wb-cover-word">' + (packUi().wordCover || '原文 · 点按揭晓') + '</span>' +
          '<span class="wb-cover wb-cover-zh">' + (packUi().wordCoverZh || '中文 · 点按揭晓') + '</span>' +
        '</span>' +
        '<i class="wb-count">×' + item.count + '</i>' +
        '<button class="wb-audio" type="button" aria-label="朗读 ' + word + '">' + AUDIO_SVG + '</button>' +
        '<button class="wb-del" type="button" aria-label="删去 ' + word + '">×</button>' +
      '</div>';
    }).join('');
  }

  /* 全部六级词汇汇总：词库按字母排序，已触发的词绿色高亮并显示次数 */
  function renderAllWords() {
    const words = activeDict();
    const keys = Object.keys(words).sort(function (a, b) { return a.localeCompare(b); });
    const hit = keys.filter(function (key) { return state.collected[key]; }).length;

    els.wordBookProgressText.textContent = '已触发 ' + hit + ' / 共 ' + keys.length + ' 词';
    els.wordBookProgressBar.style.width = keys.length ? ((hit / keys.length) * 100).toFixed(1) + '%' : '0%';

    if (!keys.length) {
      els.allWordList.innerHTML = '<p class="wordbook-empty">词库为空。</p>';
      return;
    }

    els.allWordList.innerHTML = keys.map(function (key) {
      const entry = state.collected[key];
      const word = window.CET6.escapeHtml(key);
      const zh = window.CET6.escapeHtml(words[key] || (entry && entry.zh) || packUi().fallbackMeaning || '释义');
      return '<div class="wordbook-item all' + (entry ? ' hit' : '') + '" data-word="' + word + '">' +
        '<span class="wb-pair">' +
          '<b class="wb-word">' + word + '</b>' +
          '<em class="wb-zh">' + zh + '</em>' +
        '</span>' +
        (entry ? '<i class="wb-count">×' + entry.count + '</i>' : '') +
        '<button class="wb-audio" type="button" aria-label="朗读 ' + word + '">' + AUDIO_SVG + '</button>' +
      '</div>';
    }).join('');
  }

  function openWordBook() {
    renderWordBook();
    els.wordBookModal.hidden = false;
    game.setPaused(true);
  }

  function closeWordBook() {
    els.wordBookModal.hidden = true;
    game.setPaused(false);
  }

  /* ---------- 我的主页：头像 + 昵称 + 该账号全部存档 ---------- */
  function defaultAvatar(record) {
    try {
      if (window.DormAppearance && window.DormAppearance.drawAvatar) {
        const c = document.createElement('canvas');
        c.width = 88;
        c.height = 108;
        window.DormAppearance.drawAvatar(c, {
          gender: (record && record.gender) || 'female',
          appearance: (record && record.appearance) ||
            (window.DormAppearance.defaults ? window.DormAppearance.defaults('female') : {})
        });
        return c.toDataURL('image/png');
      }
    } catch (err) { /* noop */ }
    return '';
  }

  function profileLangName(code) {
    const p = window.DormLanguage && window.DormLanguage.get ? window.DormLanguage.get(code) : null;
    return p ? (p.nativeName || p.name || code) : (code || 'en');
  }

  function profileTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' +
      String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  async function renderProfileSaves() {
    if (!els.profileSaves) return;
    els.profileSaves.innerHTML = '<p class="profile-empty">读取中…</p>';
    const all = await Store.loadAll();
    let html = '';
    [1, 2].forEach(function (slot) {
      const r = all[slot];
      const active = slot === state.slot;
      if (!r) {
        html += '<div class="profile-save empty"><strong>存档位 ' + slot + '</strong><span>空存档</span></div>';
        return;
      }
      const beat = r.dialogue && r.dialogue.beatIndex ? r.dialogue.beatIndex + 1 : 1;
      const words = r.words ? Object.keys(r.words).length : 0;
      html += '<div class="profile-save' + (active ? ' active' : '') + '">'
        + '<div class="ps-top"><strong>存档位 ' + slot + (active ? ' · 当前' : '') + '</strong><span>' + (r.name || '室友') + '</span></div>'
        + '<div class="ps-meta">' + profileLangName(r.language) + ' · ' + (r.gender === 'male' ? '男生' : '女生')
        + ' · CH ' + beat + ' · ' + words + ' 词</div>'
        + '<div class="ps-time">创建 ' + profileTime(r.createdAt) + ' · 存档 ' + profileTime(r.savedAt) + '</div>'
        + '</div>';
    });
    els.profileSaves.innerHTML = html;
  }

  function affinityLevel(v) {
    if (v >= 80) return '挚友';
    if (v >= 60) return '要好';
    if (v >= 40) return '朋友';
    if (v >= 20) return '熟悉';
    return '陌生';
  }

  function currentAffinity() {
    const raw = state.record && state.record.affinity;
    const v = Number(raw);
    return Math.max(0, Math.min(100, Number.isFinite(v) ? v : 0));
  }

  function renderProfileAffinity() {
    const v = currentAffinity();
    if (els.affinityValue) els.affinityValue.textContent = v + ' / 100';
    if (els.affinityBar) els.affinityBar.style.width = v + '%';
    if (els.affinityLevel) els.affinityLevel.textContent = affinityLevel(v);
    if (els.affinityText) {
      els.affinityText.textContent = '你和 Emma 现在是「' + affinityLevel(v) +
        '」，好感度 ' + v + ' / 100。多陪她聊聊天、一起吃饭，会更亲近。';
    }
  }

  function toggleAffinityDetail(force) {
    if (!els.affinityDetail || !els.profileAffinityRow) return;
    const open = typeof force === 'boolean' ? force : els.affinityDetail.hidden;
    els.affinityDetail.hidden = !open;
    els.profileAffinityRow.setAttribute('aria-expanded', String(open));
    els.profileAffinityRow.classList.toggle('open', open);
  }

  function updateHudAvatar() {
    const record = state.record || {};
    const src = record.avatar || defaultAvatar(record);
    if (els.hudAvatar && src) els.hudAvatar.src = src;
  }

  /* 供餐桌「和室友一起吃」等互动调用：增加 Emma 好感度并持久化 */
  function addAffinity(amount) {
    const delta = Number(amount);
    if (!state.record || !Number.isFinite(delta) || delta === 0) return;
    state.record.affinity = Math.max(0, Math.min(100, currentAffinity() + delta));
    scheduleSave();
    renderProfileAffinity();
    if (delta > 0) toast('和 Emma 更亲近了，好感度 +' + delta);
  }

  /* ---------- 外卖倒计时：头像旁的时钟，到点提示去餐桌取餐 ---------- */
  let deliveryTimer = null;

  function fmtClock(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return m + ':' + s;
  }

  function deliveryAt() {
    const at = Number(state.record && state.record.deliveryAt);
    return Number.isFinite(at) ? at : 0;
  }

  function renderDeliveryBadge() {
    if (!els.deliveryBadge) return;
    const at = deliveryAt();
    if (!at) { els.deliveryBadge.hidden = true; return; }
    els.deliveryBadge.hidden = false;
    const remain = Math.ceil((at - Date.now()) / 1000);
    if (remain > 0) {
      els.deliveryBadge.classList.remove('ready');
      if (els.deliveryIcon) els.deliveryIcon.textContent = '⏰';
      if (els.deliveryTime) els.deliveryTime.textContent = fmtClock(remain);
    } else {
      els.deliveryBadge.classList.add('ready');
      if (els.deliveryIcon) els.deliveryIcon.textContent = '🔔';
      if (els.deliveryTime) els.deliveryTime.textContent = '外卖到了';
    }
  }

  function tickDelivery() {
    if (deliveryTimer) { clearInterval(deliveryTimer); deliveryTimer = null; }
    deliveryTimer = setInterval(function () {
      renderDeliveryBadge();
      if (!deliveryAt()) {
        clearInterval(deliveryTimer);
        deliveryTimer = null;
        return;
      }
      if (deliveryAt() <= Date.now() && !state.deliveryAnnounced) {
        state.deliveryAnnounced = true;
        toast('外卖到了！餐品放在餐桌上，去餐桌前点互动开吃');
      }
    }, 1000);
  }

  function startDelivery(seconds) {
    if (!state.record) return;
    const secs = Math.max(1, Number(seconds) || 20);
    state.record.deliveryAt = Date.now() + secs * 1000;
    state.deliveryAnnounced = false;
    scheduleSave();
    renderDeliveryBadge();
    tickDelivery();
  }

  function deliveryReady() {
    const at = deliveryAt();
    return at > 0 && at <= Date.now();
  }

  function consumeDelivery() {
    if (!state.record) return;
    state.record.deliveryAt = 0;
    state.deliveryAnnounced = false;
    scheduleSave();
    if (deliveryTimer) { clearInterval(deliveryTimer); deliveryTimer = null; }
    renderDeliveryBadge();
  }

  /* ---------- 物品栏（冰箱食材 / 厨房做饭） ---------- */
  function inventoryItems() {
    const raw = state.record && state.record.inventory;
    return Array.isArray(raw) ? raw.slice() : [];
  }

  function inventoryCounts() {
    const map = {};
    inventoryItems().forEach(function (id) {
      map[id] = (map[id] || 0) + 1;
    });
    return map;
  }

  function renderInventory() {
    const counts = inventoryCounts();
    const ids = Object.keys(counts);
    if (!els.inventoryList) return;
    if (!ids.length) {
      els.inventoryList.innerHTML = '<p class="inventory-empty">物品栏是空的。去冰箱拿点食材吧。</p>';
      return;
    }
    els.inventoryList.innerHTML = ids.map(function (id) {
      const m = foodMeta(id);
      const n = counts[id];
      return '<span class="inventory-item"><span class="inv-emoji">' + m.emoji + '</span>' +
        m.name + '<span class="inv-count">×' + n + '</span></span>';
    }).join('');
  }

  function addInventoryItem(id) {
    if (!state.record) return false;
    const items = inventoryItems();
    const s = String(id == null ? '' : id).trim().slice(0, 24);
    if (!s || items.length >= 40) return false;
    items.push(s);
    state.record.inventory = items;
    scheduleSave();
    renderInventory();
    return true;
  }

  function removeInventoryItems(ids) {
    if (!state.record) return;
    const items = inventoryItems();
    (ids || []).forEach(function (id) {
      const at = items.indexOf(String(id));
      if (at !== -1) items.splice(at, 1);
    });
    state.record.inventory = items;
    scheduleSave();
    renderInventory();
  }

  /* ---------- 做好的菜：厨房岛台 → 端到餐桌 ---------- */
  const dishState = { stage: 'none', id: '' };

  function getDish() {
    return {
      stage: dishState.stage,
      id: dishState.id,
      meta: dishState.id ? foodMeta(dishState.id) : null
    };
  }

  /* stage：none 没有菜 / kitchen 在厨房台上 / carried 端在手里 / dining 在餐桌上 */
  function setDish(stage, id) {
    const st = stage === 'kitchen' || stage === 'carried' || stage === 'dining' ? stage : 'none';
    dishState.stage = st;
    dishState.id = st === 'none' ? '' : String(id || '').slice(0, 24);
    return dishState.stage;
  }

  /* ---------- 冰箱库存（逐个取用 / 补货 / 直饮） ---------- */
  const FRIDGE_DEFAULT = {
    milk: 3, yogurt: 3, egg: 6, tomato: 4,
    bread: 4, lettuce: 3, cheese: 4, pasta: 3, ham: 4
  };

  function fridgeStock() {
    const raw = state.record && state.record.fridge;
    const out = {};
    Object.keys(FRIDGE_DEFAULT).forEach(function (id) {
      const n = (raw && typeof raw === 'object' && raw[id] != null)
        ? parseInt(raw[id], 10) : FRIDGE_DEFAULT[id];
      out[id] = Math.max(0, Math.min(20, isNaN(n) ? 0 : n));
    });
    return out;
  }

  function saveFridge(map) {
    if (!state.record) return;
    state.record.fridge = map;
    scheduleSave();
    renderProfile();
  }

  function takeFridgeItem(id) {
    const stock = fridgeStock();
    if (!stock[id] || stock[id] <= 0) return false;
    if (!addInventoryItem(id)) return false;
    stock[id] -= 1;
    saveFridge(stock);
    return true;
  }

  function drinkFridgeItem(id) {
    const stock = fridgeStock();
    if (!stock[id] || stock[id] <= 0) return false;
    stock[id] -= 1;
    saveFridge(stock);
    return true;
  }

  function restockFridge() {
    saveFridge(Object.assign({}, FRIDGE_DEFAULT));
  }

  function renderProfile() {
    const record = state.record || {};
    if (els.profileName) els.profileName.textContent = record.name || '室友';
    if (els.profileMeta) els.profileMeta.textContent = '存档位 ' + state.slot;
    if (els.profileAvatar) {
      const src = record.avatar || defaultAvatar(record);
      if (src) els.profileAvatar.src = src;
    }
    renderProfileAffinity();
    renderInventory();
    updateHudAvatar();
    renderProfileSaves();
  }

  function openProfile() {
    renderProfile();
    state.pausedByModal = true;
    if (game) game.setPaused(true);
    els.profileModal.hidden = false;
  }

  function closeProfile() {
    els.profileModal.hidden = true;
    state.pausedByModal = false;
    if (game) game.setPaused(false);
  }

  function handleAvatarFile(file) {
    if (!file || !/^image\//.test(file.type)) { toast('请选择图片文件'); return; }
    const reader = new FileReader();
    reader.onload = function () {
      const img = new Image();
      img.onload = function () {
        const size = 128;
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const cx = c.getContext('2d');
        const s = Math.min(img.width, img.height);
        cx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
        let dataUrl = c.toDataURL('image/png');
        if (dataUrl.length > 400000) dataUrl = c.toDataURL('image/jpeg', 0.8);
        state.record = state.record || Store.emptyRecord('female');
        state.record.avatar = dataUrl;
        if (els.profileAvatar) els.profileAvatar.src = dataUrl;
        updateHudAvatar();
        Store.save(state.slot, state.record);
        toast('头像已更新');
      };
      img.onerror = function () { toast('图片读取失败'); };
      img.src = reader.result;
    };
    reader.onerror = function () { toast('图片读取失败'); };
    reader.readAsDataURL(file);
  }

  function showTyping(show) {
    const box = UI().messages;
    if (!box) return;
    let node = box.querySelector('#typingRow');
    if (show) {
      if (node) return;
      node = document.createElement('div');
      node.className = 'msg npc typing';
      node.id = 'typingRow';
      node.innerHTML = '<div class="msg-avatar">E</div><div class="msg-body"><div class="bubble"><span></span><span></span><span></span></div></div>';
      box.appendChild(node);
      scrollBottom();
    } else if (node) {
      node.remove();
    }
  }

  function addMessage(role, text, extraWords, extraZh) {
    const box = UI().messages;
    if (!box) return;
    const result = activeAnalyze(text, extraWords || []);
    collectWords(result.words);
    const row = document.createElement('div');
    row.className = 'msg ' + role;

    if (role === 'npc') {
      const avatar = document.createElement('div');
      avatar.className = 'msg-avatar';
      avatar.textContent = 'E';
      row.appendChild(avatar);
    }

    const body = document.createElement('div');
    body.className = 'msg-body';

    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.innerHTML = result.html;
    body.appendChild(bubble);

    if (role === 'npc') {
      if (extraZh) {
        const zhDiv = document.createElement('div');
        zhDiv.className = 'msg-zh';
        zhDiv.textContent = extraZh;
        zhDiv.hidden = true;
        body.appendChild(zhDiv);
      }

      const foot = document.createElement('div');
      foot.className = 'msg-foot';

      const replay = document.createElement('button');
      replay.type = 'button';
      replay.className = 'speak-mini';
      replay.textContent = '重听';
      replay.addEventListener('click', function () { speak(text, true); });
      foot.appendChild(replay);

      const zhBtn = document.createElement('button');
      zhBtn.type = 'button';
      zhBtn.className = 'speak-mini zh-btn';
      zhBtn.textContent = '中文';
      zhBtn.addEventListener('click', async function () {
        let zhDiv = body.querySelector('.msg-zh');
        if (zhDiv) { zhDiv.hidden = !zhDiv.hidden; return; }
        if (!(window.LLM && window.LLM.isReady && window.LLM.isReady() && window.LLM.translate)) {
          toast('需先在「接口设置」启用大模型，才能翻译这句话');
          return;
        }
        zhBtn.disabled = true;
        zhBtn.textContent = '翻译中…';
        try {
          const zh = await window.LLM.translate(text);
          zhDiv = document.createElement('div');
          zhDiv.className = 'msg-zh';
          zhDiv.textContent = zh || '（暂无翻译）';
          body.appendChild(zhDiv);
        } catch (err) {
          toast('翻译失败：' + (err && err.message ? err.message : '请检查接口设置'));
        } finally {
          zhBtn.disabled = false;
          zhBtn.textContent = '中文';
        }
      });
      foot.appendChild(zhBtn);

      body.appendChild(foot);
      if (result.words.length) updateWordStrip(result.words);
    } else {
      if (result.words.length) {
        const meta = document.createElement('div');
        meta.className = 'msg-meta';
        meta.textContent = uiText('usedWords', '用上了 {n} 个目标词').replace('{n}', result.words.length);
        body.appendChild(meta);
      }

      if (extraZh) {
        const zhDiv = document.createElement('div');
        zhDiv.className = 'msg-zh';
        zhDiv.textContent = extraZh;
        zhDiv.hidden = true;
        body.appendChild(zhDiv);
      }

      const foot = document.createElement('div');
      foot.className = 'msg-foot';

      const zhBtn = document.createElement('button');
      zhBtn.type = 'button';
      zhBtn.className = 'speak-mini zh-btn';
      zhBtn.textContent = '中文';
      zhBtn.addEventListener('click', async function () {
        let zhDiv = body.querySelector('.msg-zh');
        if (zhDiv) { zhDiv.hidden = !zhDiv.hidden; return; }
        if (!(window.LLM && window.LLM.isReady && window.LLM.isReady() && window.LLM.translate)) {
          toast('需先在「接口设置」启用大模型，才能翻译这句话');
          return;
        }
        zhBtn.disabled = true;
        zhBtn.textContent = '翻译中…';
        try {
          const zh = await window.LLM.translate(text);
          zhDiv = document.createElement('div');
          zhDiv.className = 'msg-zh';
          zhDiv.textContent = zh || '（暂无翻译）';
          body.appendChild(zhDiv);
        } catch (err) {
          toast('翻译失败：' + (err && err.message ? err.message : '请检查接口设置'));
        } finally {
          zhBtn.disabled = false;
          zhBtn.textContent = '中文';
        }
      });
      foot.appendChild(zhBtn);
      body.appendChild(foot);
    }

    row.appendChild(body);
    box.appendChild(row);
    scrollBottom();
    return row;
  }

  function showCorrection(row, corr) {
    if (!row || !corr) return;
    const body = row.querySelector('.msg-body');
    if (!body || body.querySelector('.fix-note')) return;
    const esc = window.CET6.escapeHtml;
    const parts = ['<span class="fix-label">小纠正</span>'];
    if (corr.wrong && corr.right) parts.push('<s>' + esc(corr.wrong) + '</s> → <b>' + esc(corr.right) + '</b>');
    else if (corr.right) parts.push('<b>' + esc(corr.right) + '</b>');
    if (corr.note) parts.push('<em>' + esc(corr.note) + '</em>');
    const note = document.createElement('div');
    note.className = 'fix-note';
    note.innerHTML = parts.join(' ');
    body.appendChild(note);
    scrollBottom();
  }

  async function npcSay(text, extraWords, extraZh) {
    showTyping(true);
    await wait(400 + Math.min(1000, text.length * 8));
    showTyping(false);
    addMessage('npc', text, extraWords, extraZh);
    state.history.push({ role: 'npc', content: text });
    speak(text);
    await wait(230);
  }

  async function sayLines(lines) {
    setBusy(true);
    for (let i = 0; i < lines.length; i++) {
      const item = lines[i];
      if (typeof item === 'string') {
        await npcSay(item);
      } else {
        await npcSay(lineText(item), item.words, lineGloss(item));
      }
    }
    setBusy(false);
  }

  /* ---------- 朗读 ---------- */
  const voiceWarned = {};
  let voiceProbeAt = 0;

  /* 检测当前语言是否有可用的系统语音；voices 尚未加载时返回 pending，避免误报 */
  function detectVoiceSupport() {
    if (!('speechSynthesis' in window)) {
      return { available: false, exact: false, fallback: false, pending: false };
    }
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) {
      if (!voiceProbeAt) voiceProbeAt = Date.now();
      if (Date.now() - voiceProbeAt > 1000) {
        return { available: false, exact: false, fallback: false, pending: false };
      }
      return { available: true, exact: false, fallback: false, pending: true };
    }
    const speech = speechConfig();
    const exactRe = speech.voice || /^en[-_]US/i;
    const fallbackRe = speech.fallbackVoice || /^en/i;
    const exact = voices.some(function (v) { return exactRe.test(v.lang); });
    const fallback = exact || voices.some(function (v) { return fallbackRe.test(v.lang); });
    return { available: true, exact: exact, fallback: fallback, pending: false };
  }

  /* 语音包缺失 / 只能用备用发音时，在对话面板持续提示：朗读不标准，不要跟读 */
  function syncVoiceWarning() {
    const box = els.cineVoiceWarning;
    const text = els.cineVoiceWarningText;
    if (!box || !text) return;

    const status = detectVoiceSupport();
    if (status.pending) {
      box.hidden = true;
      return;
    }

    const pack = languagePack();
    const name = (pack && pack.nativeName) || '该语言';
    let message = '';
    if (!status.available) {
      message = '当前设备没有可用的语音朗读，' + name + '的发音无法播放，请不要跟读学习。';
    } else if (!status.exact) {
      message = status.fallback
        ? '当前系统没有' + name + '专用语音包，朗读会使用备用发音，可能不标准，请不要跟读学习。建议安装' + name + '语音包后刷新页面。'
        : '当前系统没有' + name + '语音包，朗读发音可能不标准，请不要跟读学习。建议安装' + name + '语音包后刷新页面。';
    }

    if (message) {
      text.textContent = message;
      box.hidden = false;
    } else {
      text.textContent = '';
      box.hidden = true;
    }
  }

  function speak(text, force) {
    if (!force && !state.chatOpen && !chatUI.active) return;
    if ((!state.speakOn && !force) || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(String(text).replace(/\s+/g, ' ').trim());
      const speech = speechConfig();
      const lang = speech.tts || 'en-US';
      utter.lang = lang;
      utter.rate = 0.96;
      utter.pitch = 1.04;
      const voices = window.speechSynthesis.getVoices();
      const voiceRe = speech.voice || /^en[-_]US/i;
      const fallbackRe = speech.fallbackVoice || /^en/i;
      const hints = speech.voiceHints || /female|samantha|ava|jenny|aria|zira/i;
      const preferred = voices.find(function (v) {
        return voiceRe.test(v.lang) && hints.test(v.name);
      }) || voices.find(function (v) { return voiceRe.test(v.lang); })
        || voices.find(function (v) { return fallbackRe.test(v.lang); });
      if (preferred) utter.voice = preferred;

      /* 没有对应语言的标准语音时明确提示，避免误把备用发音当成该语言来跟读 */
      const status = detectVoiceSupport();
      if (status.available && !status.pending && !status.exact && !voiceWarned[lang]) {
        voiceWarned[lang] = true;
        syncVoiceWarning();
        const name = (languagePack() && languagePack().nativeName) || '该语言';
        toast('当前没有' + name + '标准语音，朗读可能不标准，请不要刻意跟读模仿。');
      }

      window.speechSynthesis.speak(utter);
    } catch (err) { /* 忽略合成异常 */ }
  }

  /* ---------- 对话流程 ---------- */
  /* 横版特写宿主：把对话消息、词条与输入区接到 cinema.js 的面板 */
  function attachCinemaChat(host) {
    if (!host || !host.messages) return;
    chatUI.active = host;
    state.chatOpen = true;
    syncVoiceWarning();
    els.interactPrompt.hidden = true;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    game.setPaused(true);
    if (host.micBtn && !recognition) {
      host.micBtn.title = '点击查看麦克风使用提示';
    }
    const freeMode = !!(window.LLM && window.LLM.isReady && window.LLM.isReady());
    const curBeat = STORY[Math.min(state.beatIndex || 0, STORY.length - 1)];
    const optionsMode = !freeMode && !!dialogueOptionsFor(curBeat);
    if (host.form) host.form.style.display = optionsMode ? 'none' : '';
    const stylesLabel = document.querySelector('.cine-styles .styles-label');
    if (stylesLabel && stylesLabel.firstChild && stylesLabel.firstChild.nodeType === 3) {
      stylesLabel.firstChild.nodeValue = optionsMode ? '选一句回应 ' : '快捷回答 ';
    }
    if (!state.started) {
      state.started = true;
      game.setNpcHint(false);
      if (freeMode) {
        startFreeChat();
      } else {
        enterBeat(Math.min(state.beatIndex || 0, STORY.length - 1));
      }
    } else if (freeMode) {
      scrollBottom();
      if (!host.messages.children.length) startFreeChat();
    } else {
      refreshCoach();
      scrollBottom();
      if (!host.messages.children.length) {
        sayLines([chatLine('reenter') || { en: 'Hey, good to see you again. Shall we keep practising?', zh: '嘿，又见到你啦。我们继续练习吧？' }]);
      }
    }
  }

  function detachCinemaChat() {
    if (!chatUI.active) return;
    chatUI.active = null;
    state.chatOpen = false;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (dictating && recognition) {
      try { recognition.stop(); } catch (err) { /* noop */ }
    }
    clearTimeout(voiceEndFallback);
    clearTimeout(voiceStopFallback);
    voiceStopFallback = 0;
    voiceSession = false;
    dictating = false;
    const mic = uiButton('micBtn');
    if (mic) {
      mic.classList.remove('recording');
      mic.setAttribute('aria-label', '语音输入');
    }
    stopVoiceCapture();
    hideVoiceResult();
    game.setPaused(false);
    if (game.nearTarget) onPrompt(game.nearTarget);
  }

  function closeChat() {
    if (!chatUI.active) return;
    detachCinemaChat();
    if (window.Cinema && window.Cinema.forceClose) window.Cinema.forceClose();
  }

  function startFreeChat() {
    state.freeTurns = 0;
    els.chapterLabel.textContent = 'FREE TALK · 自由闲聊';
    els.goalLabel.textContent = '随便聊，Emma 每几句会自然带进一个新词';
    const ui = UI();
    if (ui.coachHint) ui.coachHint.innerHTML = '随便聊，Emma 每约 5 句会带进一个新词';
    if (ui.suggestions) ui.suggestions.innerHTML = '';
    sayLines([chatLine('open') || {
      en: "Hey, my dear roommate, nice to see you. How's your day going? Let's just chat, shall we?",
      zh: '嘿，亲爱的室友，很高兴见到你。今天过得怎么样？咱们随便聊聊天吧！'
    }]);
  }

  /* 章节开场台词：多轮章优先用 intro / 按上一章选择 introByTag，再叠加第一轮 Emma 的引导句 */
  function openingLines(beat, tag) {
    const intro = (beat.introByTag && tag && beat.introByTag[tag]) || beat.intro || null;
    if (intro) {
      const lines = [intro];
      const turns = beatTurns(beat);
      const t0 = turns ? turns[0] : null;
      if (t0 && t0.emma) lines.push(t0.emma);
      return lines;
    }
    return beat.enter || [];
  }

  function enterBeat(index) {
    state.beatIndex = index;
    state.turns = 0;
    state.turnIndex = 0;
    state.fallbackCursor = 0;
    const beat = STORY[index];
    const tag = state.pendingIntroTag;
    state.pendingIntroTag = null;
    updateHUD();
    refreshCoach();
    appendChapterSeparator(beat);
    scheduleSave();
    sayLines(openingLines(beat, tag));
  }

  function keywordHit(text, key) {
    if (/^[a-zA-Z][a-zA-Z ]*$/.test(key)) {
      const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp('\\b' + escaped + '\\b', 'i').test(text);
    }
    return text.indexOf(key) !== -1;
  }

  function shouldAdvance(text) {
    if (state.beatIndex >= STORY.length - 1) return false;
    if (state.turns >= 2) return true;
    const beat = STORY[state.beatIndex];
    return (beat.advance || []).some(function (key) { return keywordHit(text, key); });
  }

  async function advanceBeat() {
    state.beatIndex += 1;
    state.turns = 0;
    state.turnIndex = 0;
    state.fallbackCursor = 0;
    const beat = STORY[state.beatIndex];
    const tag = state.pendingIntroTag;
    state.pendingIntroTag = null;
    updateHUD();
    refreshCoach();
    appendChapterSeparator(beat);
    scheduleSave();
    await sayLines(openingLines(beat, tag));
    refreshCoach();
  }

  async function localReply(text) {
    if (chatUI.active && window.Cinema && window.Cinema.npcFallback) {
      const closeupLine = window.Cinema.npcFallback(text);
      if (closeupLine) {
        await sayLines([closeupLine]);
        return;
      }
    }

    const beat = STORY[state.beatIndex];
    let line = '';

    const matched = beat.replies.find(function (r) {
      return r.k.some(function (key) { return keywordHit(text, key); });
    });

    let zh = '';
    if (matched) {
      line = matched.t;
      zh = matched.gloss || matched.zh || '';
    } else {
      const fb = beat.fallback[state.fallbackCursor % beat.fallback.length];
      state.fallbackCursor += 1;
      line = lineText(fb);
      zh = lineGloss(fb);
      if (state.turns >= 1 && beat.nudge) {
        line = line + ' ' + lineText(beat.nudge);
      }
    }

    await sayLines([{ en: line, zh: zh }]);
  }

  async function llmReply(options) {
    const beat = STORY[state.beatIndex];
    const freeMode = !!(window.LLM && window.LLM.isReady && window.LLM.isReady());
    const introduceNew = freeMode && ((state.freeTurns + 1) % 5 === 0);
    const alreadyReminded = !!(options && options.alreadyReminded);
    setBusy(true);
    showTyping(true);

    try {
      const system = window.LLM.buildCloseupPrompt
        ? window.LLM.buildCloseupPrompt({
            words: untriggeredWords(freeMode ? 9 : 6),
            chapter: 'CH ' + beat.chapter + ' — ' + beat.title,
            freeChat: freeMode,
            introduceNew: introduceNew,
            alreadyReminded: alreadyReminded
          })
        : undefined;
      const res = await window.LLM.chat({
        history: state.history,
        chapter: 'CH ' + beat.chapter + ' — ' + beat.title,
        hints: beat.hints.map(function (w) {
          return w + ' (' + (activeDict()[w] || '') + ')';
        }).join(', '),
        system: system
      });
      showTyping(false);
      addMessage('npc', res.reply, res.words, res.replyZh);
      if (res.correction) showCorrection(state.lastUserRow, res.correction);
      state.history.push({ role: 'npc', content: res.reply });
      speak(res.reply);
      await wait(220);
    } catch (err) {
      showTyping(false);
      toast('大模型调用失败：' + (err && err.message ? err.message : '未知错误') + '，已回退本地对话');
      const fallbackBeat = STORY[state.beatIndex];
      const last = state.history.length ? String(state.history[state.history.length - 1].content) : '';
      const fb = fallbackBeat.fallback[state.fallbackCursor % fallbackBeat.fallback.length];
      state.fallbackCursor += 1;
      let line = lineText(fb);
      let zh = lineGloss(fb);
      const matched = fallbackBeat.replies.find(function (r) {
        return r.k.some(function (key) { return keywordHit(last, key); });
      });
      if (matched) {
        line = matched.t;
        zh = matched.gloss || matched.zh || '';
      }
      await npcSay(line, [], zh);
    } finally {
      setBusy(false);
    }
  }

  async function handleUser(text) {
    const content = String(text || '').trim();
    if (!content || state.busy || !state.chatOpen) return;

    const ui = UI();
    if (ui.input) ui.input.value = '';
    state.lastUserRow = addMessage('user', content);
    state.history.push({ role: 'user', content: content });

    const activePack = languagePack();
    const isChinese = !(activePack && activePack.allowCjk) && isNativeChinese(content);
    if (isChinese) {
      await sayLines([currentChineseReply()]);
    }

    if (window.LLM && window.LLM.isReady && window.LLM.isReady()) {
      await llmReply({ alreadyReminded: isChinese });
      state.freeTurns = (state.freeTurns || 0) + 1;
      return;
    }

    if (isChinese) {
      await localReply(content);
      return;
    }

    const beat = STORY[state.beatIndex];
    const hintWord = beat.hints[0];
    const usedWords = activeAnalyze(content).words;
    const usedHint = usedWords.some(function (w) { return w.word === hintWord; });

    if (shouldAdvance(content)) {
      await advanceBeat();
      if (usedHint) toast('用上了目标词 ' + hintWord + '，很自然！');
      return;
    }

    await localReply(content);

    state.turns += 1;
    refreshCoach();
    if (usedHint) toast('用上了目标词 ' + hintWord + '，很自然！');
  }

  /* ---------- 场景交互 ---------- */
  function onPrompt(target) {
    if (!target || state.chatOpen) {
      els.interactPrompt.hidden = true;
      return;
    }
    els.interactLabel.textContent = target.label;
    els.interactPrompt.hidden = false;
  }

  function onInteract(target) {
    if (!target) return;
    if (target.type === 'npc') {
      els.interactPrompt.hidden = true;
      const freeMode = !!(window.LLM && window.LLM.isReady && window.LLM.isReady());
      if (freeMode && !state.metEmma) {
        showIntroModal();
        return;
      }
      if (window.Cinema && window.Cinema.openDialog) {
        window.Cinema.openDialog();
      } else {
        toast('对话界面未加载');
      }
      return;
    }
    if (target.type === 'door') {
      els.interactPrompt.hidden = true;
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      const door = target.door;
      if (!door) return;

      if (door.kind !== 'exit' && game.isDoorOpen(door.id)) {
        game.closeDoorById(door.id);
        toast('已关上房门');
        return;
      }

      if (door.kind === 'roommate') {
        const pos = game.player;
        const insidePt = door.insidePoint;
        const outsidePt = door.approaches ? door.approaches[0] : null;
        const inRoom = insidePt && outsidePt &&
          Math.hypot(pos.x - insidePt.x, pos.y - insidePt.y) <
          Math.hypot(pos.x - outsidePt.x, pos.y - outsidePt.y);

        if (inRoom) {
          // 主人公已在房间内：直接开门走出去，不再敲门
          const stepOut = function () {
            game.teleport(outsidePt.x, outsidePt.y);
            game.closeDoorById(door.id);
            toast('走出房间');
          };
          if (game.isDoorOpen(door.id)) {
            stepOut();
          } else {
            game.openDoor(door.id, stepOut);
          }
          return;
        }

        toast('咚咚咚…');
        game.knockDoor(door.id, showRoommateModal);
      } else if (door.kind === 'exit') {
        game.openDoor(door.id, showCampus);
      } else {
        game.openDoor(door.id);
      }
      return;
    }
    if (target.type === 'prop' && target.prop) {
      if (target.prop.id === 'desk' && window.Cinema && window.Cinema.openFocus) {
        els.interactLabel.textContent = '书桌 · 专注模式';
        els.interactPrompt.hidden = true;
        window.Cinema.openFocus();
        return;
      }
      if (target.prop.id === 'bathtub') {
        els.interactPrompt.hidden = true;
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        if (window.Cinema && window.Cinema.openBath) { window.Cinema.openBath(); return; }
        toast(inspectText(target.prop));
        return;
      }
      if (target.prop.id === 'washer') {
        els.interactPrompt.hidden = true;
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        if (!game || !game.interactWasher) { toast(inspectText(target.prop)); return; }
        const res = game.interactWasher();
        if (res === 'start') {
          toast('开始洗衣服…洗好后记得回来取出。');
        } else if (res === 'running') {
          const left = Math.max(0, Math.ceil((game.washer.duration || 0) - (game.washer.t || 0)));
          toast(left > 0 ? ('还在洗呢，再等 ' + left + ' 秒…') : '快好了…');
        } else if (res === 'finish') {
          collectWords([
            { word: 'laundry', zh: activeDict()['laundry'] || '' },
            { word: 'spin', zh: activeDict()['spin'] || '' },
            { word: 'detergent', zh: activeDict()['detergent'] || '' }
          ]);
          toast('衣服洗好了！记得挂起来。');
        }
        return;
      }
      if (window.PropActivities && window.PropActivities.handle(target.prop.id)) {
        els.interactPrompt.hidden = true;
        return;
      }
      toast(inspectText(target.prop));
    }
  }

  function showRoommateModal() {
    if (!els.roommateModal) {
      toast('Emma 在房间里，走近按 E 开始对话');
      return;
    }
    els.roommateModal.hidden = false;
    game.setPaused(true);
  }

  function closeRoommateModal() {
    if (!els.roommateModal || els.roommateModal.hidden) return;
    els.roommateModal.hidden = true;
    game.setPaused(false);
    game.setMode('explore');
    toast('Emma 在房间里，走近按 E 开始对话');
  }

  function showIntroModal() {
    if (!els.introModal) {
      if (window.Cinema && window.Cinema.openDialog) window.Cinema.openDialog();
      return;
    }
    if (els.introLine) {
      els.introLine.textContent = uiText('introText', "Hi! I'm Emma — your roommate next door.");
    }
    if (els.introZh) {
      els.introZh.textContent = uiText('introZh', '嗨！我是 Emma，你隔壁的室友。');
      els.introZh.hidden = true;
    }
    els.introModal.hidden = false;
    game.setPaused(true);
  }

  function closeIntroModal(enter) {
    if (!els.introModal || els.introModal.hidden) return;
    els.introModal.hidden = true;
    game.setPaused(false);
    if (!enter) return;
    state.metEmma = true;
    if (state.record) flushRecord();
    els.interactPrompt.hidden = true;
    if (window.Cinema && window.Cinema.openDialog) window.Cinema.openDialog();
  }

  function showCampus() {
    game.setPaused(true);
    els.campusOverlay.hidden = false;
    requestAnimationFrame(function () {
      els.campusOverlay.classList.add('show');
    });
  }

  function returnToDorm() {
    els.campusOverlay.classList.remove('show');
    setTimeout(function () { els.campusOverlay.hidden = true; }, 320);
    game.closeAllDoors();
    game.teleportDoor();
    game.setPaused(false);
    game.setMode('explore');
    toast('回到合租公寓，继续和 Emma 聊聊吧');
  }

  /* ---------- 语音识别 ---------- */
  function setupRecognition() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;

    recognition = new SR();
    recognition.lang = speechConfig().asr || 'en-US';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = function () {
      dictating = true;
      sendAfterVoice = false;
      const btn = uiButton('micBtn');
      if (btn) {
        btn.classList.add('recording');
        btn.setAttribute('aria-label', '停止录音');
      }
      setVoiceStatus('listening', uiText('voiceListening', '正在录音…'));
    };

    recognition.onresult = function (event) {
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += transcript;
      }
      if (finalText.trim()) {
        const input = UI().input;
        if (input) input.value = finalText.trim();
        sendAfterVoice = true;
        try { recognition.stop(); } catch (err) { /* noop */ }
      }
    };

    recognition.onerror = function (event) {
      voiceHadError = event.error || 'error';
      setVoiceStatus('quiet', '遇到一点问题，正在结束录音…');
      clearTimeout(voiceEndFallback);
      voiceEndFallback = setTimeout(function () {
        if (voiceHadError) completeVoice();
      }, 900);
    };

    recognition.onend = function () {
      dictating = false;
      const btn = uiButton('micBtn');
      if (btn) {
        btn.classList.remove('recording');
        btn.setAttribute('aria-label', '语音输入');
      }

      clearTimeout(voiceEndFallback);
      if (!state.chatOpen) {
        voiceSession = false;
        stopVoiceCapture();
        return;
      }
      completeVoice();
    };
  }

  /* ---------- 语音录音可视化与结果反馈 ---------- */
  function formatVoiceTime(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    return Math.floor(total / 60) + ':' + ('0' + (total % 60)).slice(-2);
  }

  function ensureVoiceBars() {
    if (!els.voiceBars || els.voiceBars.children.length) return;
    for (let i = 0; i < VOICE_BAR_SHAPE.length; i++) {
      els.voiceBars.appendChild(document.createElement('i'));
    }
  }

  function setVoiceStatus(stateName, text) {
    if (els.voiceMonitor) els.voiceMonitor.dataset.state = stateName;
    if (els.voiceStatus && text && text !== voiceStatusText) {
      els.voiceStatus.textContent = text;
      voiceStatusText = text;
    }
  }

  function paintVoiceBars(level) {
    if (!els.voiceBars) return;
    const bars = els.voiceBars.children;
    const now = performance.now();
    for (let i = 0; i < bars.length; i++) {
      const shape = VOICE_BAR_SHAPE[i] || 0.6;
      const wobble = 0.55 + 0.45 * Math.abs(Math.sin(now / 160 + i * 0.8));
      const value = Math.max(0.08, Math.min(1, level * shape * wobble));
      bars[i].style.transform = 'scaleY(' + value.toFixed(2) + ')';
    }
  }

  function showVoiceMonitor() {
    ensureVoiceBars();
    voiceStatusText = '';
    if (els.voiceMonitor) {
      els.voiceMonitor.hidden = false;
      els.voiceMonitor.dataset.state = 'listening';
    }
    if (els.voiceTime) els.voiceTime.textContent = '0:00';
    setVoiceStatus('listening', '正在准备麦克风…');
  }

  function hideVoiceMonitor() {
    if (els.voiceMonitor) els.voiceMonitor.hidden = true;
  }

  function hideVoiceResult() {
    clearTimeout(voiceResultTimer);
    if (els.voiceResult) els.voiceResult.hidden = true;
  }

  function showVoiceResult(kind, title, hint) {
    if (!els.voiceResult) return;
    clearTimeout(voiceResultTimer);
    els.voiceResult.dataset.kind = kind;
    if (els.voiceResultIcon) els.voiceResultIcon.textContent = kind === 'ok' ? '✓' : '!';
    if (els.voiceResultTitle) els.voiceResultTitle.textContent = title;
    if (els.voiceResultHint) {
      els.voiceResultHint.textContent = hint || '';
      els.voiceResultHint.hidden = !hint;
    }
    if (els.voiceRetryBtn) els.voiceRetryBtn.hidden = !(kind === 'warn' && recognition);
    els.voiceResult.hidden = false;
    voiceResultTimer = setTimeout(hideVoiceResult, kind === 'ok' ? 4200 : 7000);
  }

  function stopVoiceCapture() {
    clearTimeout(voiceWatchdog);
    voiceWatchdog = 0;
    clearTimeout(voiceStopFallback);
    voiceStopFallback = 0;
    if (voiceRaf) {
      cancelAnimationFrame(voiceRaf);
      voiceRaf = 0;
    }
    if (voiceStream) {
      voiceStream.getTracks().forEach(function (track) { track.stop(); });
      voiceStream = null;
    }
    if (voiceCtx) {
      try { voiceCtx.close(); } catch (err) { /* noop */ }
      voiceCtx = null;
    }
    voiceAnalyser = null;
    voiceBuf = null;
    if (els.voiceBars) {
      const bars = els.voiceBars.children;
      for (let i = 0; i < bars.length; i++) bars[i].style.transform = 'scaleY(0.08)';
    }
    hideVoiceMonitor();
  }

  function voiceLoop() {
    if (!voiceAnalyser || !voiceBuf) return;
    voiceAnalyser.getByteTimeDomainData(voiceBuf);
    let sum = 0;
    for (let i = 0; i < voiceBuf.length; i++) {
      const d = (voiceBuf[i] - 128) / 128;
      sum += d * d;
    }
    const rms = Math.sqrt(sum / voiceBuf.length);
    if (rms > voiceMaxLevel) voiceMaxLevel = rms;
    paintVoiceBars(Math.min(1, rms * 8));

    const elapsed = (performance.now() - voiceStartedAt) / 1000;
    const clock = formatVoiceTime(elapsed);
    if (els.voiceTime && els.voiceTime.textContent !== clock) els.voiceTime.textContent = clock;

    if (elapsed > VOICE_HINT_AFTER && voiceMaxLevel >= VOICE_SILENT) {
      setVoiceStatus('sound', '说完了？再点一次麦克风结束');
    } else if (rms >= VOICE_SOUND) {
      setVoiceStatus('sound', '听到声音了，继续说吧…');
    } else if (elapsed > 2.2 && voiceMaxLevel < VOICE_SILENT) {
      setVoiceStatus('quiet', '还没听到声音，靠近麦克风再说一次');
    } else {
      setVoiceStatus('listening', uiText('voiceListening', '正在录音…'));
    }
    voiceRaf = requestAnimationFrame(voiceLoop);
  }

  function micFailure(type) {
    if (type === 'NotAllowedError' || type === 'PermissionDeniedError' || type === 'SecurityError') {
      return ['麦克风没有打开', '点浏览器地址栏的锁图标，把麦克风改成“允许”，再点麦克风重试。'];
    }
    if (type === 'NotFoundError' || type === 'DevicesNotFoundError') {
      return ['没有找到麦克风', '检查麦克风是否连接好，或在系统声音设置里确认设备已启用。'];
    }
    if (type === 'NotReadableError' || type === 'TrackStartError') {
      return ['麦克风正被其他程序占用', '关掉其他正在录音或开会的软件，再点麦克风重试。'];
    }
    return ['麦克风没能启动', '再点一次麦克风试试，也可以先直接输入文字。'];
  }

  function recognitionFailure(type) {
    if (type === 'not-allowed' || type === 'service-not-allowed') {
      return ['麦克风没有打开', '点浏览器地址栏的锁图标，把麦克风改成“允许”，再点麦克风重试。'];
    }
    if (type === 'audio-capture') {
      return ['没有找到麦克风', '检查麦克风是否连接好，或在系统声音设置里确认设备已启用。'];
    }
    if (type === 'network') {
      return ['当前环境无法完成语音输入', '可以换用电脑的 Edge 浏览器或苹果的 salari 浏览器，或先直接输入文字。'];
    }
    if (type === 'no-speech') {
      return ['没有听到声音', '确认麦克风没有被静音，靠近一点再说一次。'];
    }
    if (type === 'aborted') {
      return ['录音被中断了', '再点一次麦克风重试。'];
    }
    if (type === 'language-not-supported') {
      return [uiText('voiceUnsupported', '当前浏览器不支持该语言识别'), uiText('voiceUnsupportedHint', '可以先直接输入文字。')];
    }
    return ['这次没有录成功', '再点一次麦克风试试，也可以先直接输入文字。'];
  }

  function finishVoice(sent, errorType) {
    if (voiceFinished) return;
    voiceFinished = true;
    voiceSession = false;
    dictating = false;
    const hadSound = voiceMaxLevel >= VOICE_SILENT;
    const btn = uiButton('micBtn');
    if (btn) {
      btn.classList.remove('recording');
      btn.setAttribute('aria-label', '语音输入');
    }
    clearTimeout(voiceStopFallback);
    voiceStopFallback = 0;
    stopVoiceCapture();
    if (sent) {
      showVoiceResult('ok', '语音已发送到对话', 'Emma 正在回复你。');
      return;
    }
    if (errorType) {
      const info = recognitionFailure(errorType);
      showVoiceResult('warn', info[0], info[1]);
      return;
    }
    if (voiceTimedOut) {
      if (hadSound) {
        showVoiceResult('warn', '听到了声音，但没转成文字', '点“再试一次”，或换用电脑的 Edge 浏览器或苹果的 salari 浏览器试试。');
      } else {
        showVoiceResult('warn', '没有听到声音', '确认麦克风没有静音，靠近一点再点麦克风说一次。');
      }
      return;
    }
    if (!hadSound) {
      showVoiceResult('warn', '没有听到声音', '确认麦克风没有静音，靠近一点再点麦克风说一次。');
    } else {
      showVoiceResult('warn', uiText('voiceNoSpeech', '没有听清'), uiText('voiceNoSpeechHint', '再说一次，或直接输入文字。'));
    }
  }

  /* 结束本次录音：优先把已识别出的文字发出去，再统一收尾 */
  function completeVoice() {
    if (voiceFinished) return;
    if (!state.chatOpen) {
      voiceSession = false;
      dictating = false;
      stopVoiceCapture();
      return;
    }
    let sent = false;
    const input = UI().input;
    if (sendAfterVoice && input && input.value.trim() && !state.busy) {
      sendAfterVoice = false;
      const text = input.value;
      input.value = '';
      handleUser(text);
      sent = true;
    }
    finishVoice(sent, voiceHadError || null);
  }

  /* 停止录音但不等浏览器事件：onend 不来时也能正常收尾 */
  function stopVoiceNow() {
    if (!voiceSession || voiceFinished) return;
    clearTimeout(voiceWatchdog);
    voiceWatchdog = 0;
    try { if (recognition) recognition.stop(); } catch (err) { /* noop */ }
    clearTimeout(voiceStopFallback);
    voiceStopFallback = setTimeout(function () {
      voiceStopFallback = 0;
      try { if (recognition) recognition.abort(); } catch (err) { /* noop */ }
      completeVoice();
    }, 800);
  }

  async function startVoice() {
    if (voiceStarting || voiceSession) return;
    voiceStarting = true;
    voiceSession = true;
    voiceFinished = false;
    voiceHadError = null;
    voiceTimedOut = false;
    voiceMaxLevel = 0;
    clearTimeout(voiceEndFallback);
    clearTimeout(voiceStopFallback);
    clearTimeout(voiceWatchdog);
    voiceEndFallback = 0;
    voiceStopFallback = 0;
    voiceWatchdog = 0;
    hideVoiceResult();
    showVoiceMonitor();

    voiceWatchdog = setTimeout(function () {
      voiceWatchdog = 0;
      if (!voiceSession) return;
      voiceTimedOut = true;
      stopVoiceNow();
    }, VOICE_MAX_MS);

    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
          voiceStream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true }
          });
        } catch (err) {
          const info = micFailure(err && err.name);
          voiceSession = false;
          voiceFinished = true;
          stopVoiceCapture();
          showVoiceResult('warn', info[0], info[1]);
          return;
        }
        if (!voiceSession || !state.chatOpen) {
          stopVoiceCapture();
          return;
        }
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          try {
            voiceCtx = new AC();
            if (voiceCtx.state === 'suspended') await voiceCtx.resume();
            if (!voiceSession) {
              stopVoiceCapture();
              return;
            }
            const source = voiceCtx.createMediaStreamSource(voiceStream);
            voiceAnalyser = voiceCtx.createAnalyser();
            voiceAnalyser.fftSize = 512;
            voiceAnalyser.smoothingTimeConstant = 0.55;
            voiceBuf = new Uint8Array(voiceAnalyser.fftSize);
            source.connect(voiceAnalyser);
            voiceStartedAt = performance.now();
            voiceRaf = requestAnimationFrame(voiceLoop);
          } catch (err) { /* 无法显示音量时仍继续录音 */ }
        }
      }
      if (!voiceAnalyser) {
        voiceStartedAt = performance.now();
        setVoiceStatus('listening', uiText('voiceListening', '正在录音…'));
      }
      if (!voiceSession) {
        stopVoiceCapture();
        return;
      }
      try {
        recognition.start();
      } catch (err) {
        voiceSession = false;
        voiceFinished = true;
        stopVoiceCapture();
        showVoiceResult('warn', '录音没能启动', '再点一次麦克风试试，也可以先直接输入文字。');
      }
    } finally {
      voiceStarting = false;
    }
  }

  function toggleMic() {
    if (!recognition) {
      showVoiceResult('warn', '当前环境不支持麦克风录音', '请换成电脑的 Edge 浏览器或苹果的 salari 浏览器打开页面，也可以直接输入文字。');
      return;
    }
    if (!state.chatOpen) return;
    if (voiceSession) {
      stopVoiceNow();
      return;
    }
    if (state.busy || voiceStarting) return;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    startVoice().catch(function () {
      stopVoiceCapture();
      showVoiceResult('warn', '录音没能启动', '再点一次麦克风试试，也可以先直接输入文字。');
    });
  }

  function retryVoice() {
    if (state.busy || voiceStarting || voiceSession) return;
    hideVoiceResult();
    toggleMic();
  }

  /* ---------- 设置 ---------- */
  function updateEngineBadge() {
    const badge = UI().engineBadge;
    if (!badge) return;
    const ready = window.LLM.isReady();
    badge.textContent = ready ? '大模型已连接' : '本地引擎';
    badge.classList.toggle('live', ready);
  }

  function fillSettings() {
    const cfg = window.LLM.getConfig();
    els.llmEnabled.checked = !!cfg.enabled;
    els.llmBase.value = cfg.baseUrl || '';
    els.llmKey.value = cfg.apiKey || '';
    els.llmModel.value = cfg.model || '';
  }

  function openSettings() {
    fillSettings();
    state.pausedByModal = true;
    game.setPaused(true);
    els.settingsModal.hidden = false;
  }

  function closeSettings() {
    els.settingsModal.hidden = true;
    state.pausedByModal = false;
    game.setPaused(false);
  }

  function saveSettings() {
    window.LLM.save({
      enabled: els.llmEnabled.checked,
      baseUrl: els.llmBase.value.trim() || window.LLM.defaults.baseUrl,
      apiKey: els.llmKey.value.trim(),
      model: els.llmModel.value.trim() || window.LLM.defaults.model
    });
    updateEngineBadge();
    closeSettings();
    toast(window.LLM.isReady() ? '大模型已启用，Emma 的回复将由 AI 生成' : '已切换回本地对话引擎');
  }

  /* 同步恢复存档语言：避免后端存档较慢时先用英语开口 */
  function restoreLocalLanguage() {
    if (!Store || !Language || !Language.setActive) return;
    const local = Store.readLocal(Store.activeSlot());
    if (local && local.language) {
      Language.setActive(local.language);
      STORY = buildStory();
      applyLanguageUi();
    }
  }

  /* ---------- 读取当前存档位：角色 / 单词本 / 对话进度同属一个存档 ---------- */
  async function loadActiveSave() {
    if (!Store) return;

    state.slot = Store.activeSlot();
    state.record = (await Store.loadSlot(state.slot)) || Store.emptyRecord('female');

    if (state.record.language && window.DormLanguage && window.DormLanguage.setActive) {
      window.DormLanguage.setActive(state.record.language);
      STORY = buildStory();
    }
    applyLanguageUi();

    if (game && typeof game.setGender === 'function' && state.record.gender) {
      game.setGender(state.record.gender);
    }
    if (game && typeof game.setAppearance === 'function' && state.record.appearance) {
      game.setAppearance(state.record.appearance);
    }

    state.collected = state.record.words || {};
    state.metEmma = !!(state.record.dialogue && (state.record.dialogue.met || state.record.dialogue.started));

    updateHudAvatar();
    renderProfileAffinity();
    renderInventory();
    renderDeliveryBadge();
    if (deliveryAt() > 0) tickDelivery();

    if (els.saveTag) {
      els.saveTag.textContent = '存档位 ' + state.slot;
      els.saveTag.title = '切换存档请回到首页';
    }
    if (els.wordBookSaveName) els.wordBookSaveName.textContent = '存档位 ' + state.slot;
    if (els.wordBookCountLabel) els.wordBookCountLabel.textContent = '已触发单词';

    const savedBeat = state.record.dialogue ? Number(state.record.dialogue.beatIndex) : 0;
    state.beatIndex = Math.min(Number.isFinite(savedBeat) ? savedBeat : 0, STORY.length - 1);
    updateHUD();
    refreshCoach();

    if (els.wordBookModal && !els.wordBookModal.hidden) renderWordBook();
  }

  /* ---------- 初始化 ---------- */
  function loadSpeakPreference() {
    try {
      const saved = localStorage.getItem('cet6-dorm-speak');
      state.speakOn = saved !== 'off';
    } catch (err) {
      state.speakOn = true;
    }
    els.speakBtn.textContent = '朗读：' + (state.speakOn ? '开' : '关');
    els.speakBtn.setAttribute('aria-pressed', String(state.speakOn));
    els.speakBtn.classList.toggle('active', state.speakOn);
  }

  function bindEvents() {
    els.interactPrompt.addEventListener('click', function () {
      game.triggerInteract();
    });

    els.speakBtn.addEventListener('click', function () {
      state.speakOn = !state.speakOn;
      els.speakBtn.textContent = '朗读：' + (state.speakOn ? '开' : '关');
      els.speakBtn.setAttribute('aria-pressed', String(state.speakOn));
      els.speakBtn.classList.toggle('active', state.speakOn);
      try { localStorage.setItem('cet6-dorm-speak', state.speakOn ? 'on' : 'off'); } catch (err) { /* noop */ }
      if (!state.speakOn && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    });

    if (els.voiceRetryBtn) {
      els.voiceRetryBtn.addEventListener('click', retryVoice);
    }

    els.settingsBtn.addEventListener('click', openSettings);
    els.closeSettings.addEventListener('click', closeSettings);
    els.saveLlm.addEventListener('click', saveSettings);
    els.resetLlm.addEventListener('click', function () {
      const d = window.LLM.defaults;
      els.llmEnabled.checked = d.enabled;
      els.llmBase.value = d.baseUrl;
      els.llmKey.value = '';
      els.llmModel.value = d.model;
    });

    els.settingsModal.addEventListener('click', function (event) {
      if (event.target === els.settingsModal) closeSettings();
    });

    if (els.profileBtn) els.profileBtn.addEventListener('click', openProfile);
    if (els.closeProfile) els.closeProfile.addEventListener('click', closeProfile);
    if (els.profileModal) {
      els.profileModal.addEventListener('click', function (event) {
        if (event.target === els.profileModal) closeProfile();
      });
    }
    if (els.avatarUploadBtn) {
      els.avatarUploadBtn.addEventListener('click', function () { els.avatarFile.click(); });
    }
    if (els.avatarFile) {
      els.avatarFile.addEventListener('change', function (event) {
        const f = event.target.files && event.target.files[0];
        if (f) handleAvatarFile(f);
        event.target.value = '';
      });
    }
    if (els.profileAffinityRow) {
      els.profileAffinityRow.addEventListener('click', function () { toggleAffinityDetail(); });
      els.profileAffinityRow.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          toggleAffinityDetail();
        }
      });
    }

    els.wordBookBtn.addEventListener('click', openWordBook);
    els.closeWordBook.addEventListener('click', closeWordBook);
    els.wordBookDone.addEventListener('click', closeWordBook);
    els.wordBookModal.addEventListener('click', function (event) {
      if (event.target === els.wordBookModal) closeWordBook();
    });

    els.wordBookModes.addEventListener('click', function (event) {
      const btn = event.target.closest('.wb-mode');
      if (!btn) return;
      const mode = btn.getAttribute('data-mode');
      if (mode === state.wordMode) return;
      state.wordMode = mode;
      renderWordBook();
    });
    els.wordBookViews.addEventListener('click', function (event) {
      const btn = event.target.closest('.wb-view');
      if (!btn) return;
      const view = btn.getAttribute('data-view');
      if (view === state.wordView) return;
      state.wordView = view;
      renderWordBook();
    });
    els.allWordList.addEventListener('click', function (event) {
      const item = event.target.closest('.wordbook-item');
      if (!item) return;
      speak(item.getAttribute('data-word'), true);
    });
    els.wordBookList.addEventListener('click', function (event) {
      const item = event.target.closest('.wordbook-item');
      if (!item) return;
      const word = item.getAttribute('data-word');
      if (event.target.closest('.wb-del')) {
        removeCollectedWord(word);
        return;
      }
      if (event.target.closest('.wb-audio')) {
        speak(word, true);
        return;
      }
      if (state.wordMode === 'none') {
        speak(word, true);
      } else {
        item.classList.toggle('revealed');
      }
    });
    els.wordBookList.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const item = event.target.closest('.wordbook-item');
      if (!item || event.target !== item) return;
      event.preventDefault();
      if (state.wordMode === 'none') {
        speak(item.getAttribute('data-word'), true);
      } else {
        item.classList.toggle('revealed');
      }
    });
    els.clearWordBook.addEventListener('click', function () {
      if (!window.confirm('清空存档位 ' + state.slot + ' 的单词本？对话进度和横版位置不受影响。')) return;
      state.collected = {};
      persistCollectedWords();
      renderWordBook();
      toast('存档位 ' + state.slot + ' 的单词本已清空');
    });

    els.campusReturn.addEventListener('click', returnToDorm);

    els.closeRoommate.addEventListener('click', closeRoommateModal);
    els.roommateDone.addEventListener('click', closeRoommateModal);
    els.roommateModal.addEventListener('click', function (event) {
      if (event.target === els.roommateModal) closeRoommateModal();
    });

    if (els.closeIntro) els.closeIntro.addEventListener('click', function () { closeIntroModal(false); });
    if (els.introEnter) els.introEnter.addEventListener('click', function () { closeIntroModal(true); });
    if (els.introZhBtn) els.introZhBtn.addEventListener('click', function () {
      if (els.introZh) els.introZh.hidden = !els.introZh.hidden;
    });
    if (els.introModal) els.introModal.addEventListener('click', function (event) {
      if (event.target === els.introModal) closeIntroModal(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') return;
      if (!els.settingsModal.hidden) {
        closeSettings();
        return;
      }
      if (!els.wordBookModal.hidden) {
        closeWordBook();
        return;
      }
      if (!els.roommateModal.hidden) {
        closeRoommateModal();
        return;
      }
    });

    els.restartBtn.addEventListener('click', function () {
      if (state.busy) return;
      const ok = window.confirm('重新开始？当前对话记录会清空，角色回到卧室。');
      if (!ok) return;

      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      if (dictating && recognition) {
        try { recognition.stop(); } catch (err) { /* noop */ }
      }

      state.beatIndex = 0;
      state.turns = 0;
      state.fallbackCursor = 0;
      state.history = [];
      state.started = false;
      state.metEmma = false;
      state.busy = false;

      closeChat();
      game.closeAllDoors();
      game.teleportSpawn();
      game.setMode('explore');
      game.setNpcHint(true);
      game.setPaused(false);
      els.campusOverlay.classList.remove('show');
      els.campusOverlay.hidden = true;

      updateWordStrip([]);
      setInitialHUD();
      refreshCoach();
      setBusy(false);
      if (state.record) {
        state.record.dialogue = { beatIndex: 0, started: false, turns: 0, met: false };
        flushRecord();
      }
      toast('已回到卧室，先去客厅或敲 Emma 的房门吧');
    });
  }

  /* ---------- 供横版特写层调用的最小接口 ---------- */
  window.DormTalk = {
    attachChat: attachCinemaChat,
    detachChat: detachCinemaChat,
    send: handleUser,
    toggleMic: toggleMic,
    speak: speak,
    collect: collectWords,
    getUntriggered: untriggeredWords,
    getCollected: function () {
      return sortedCollected().map(function (entry) { return { word: entry.word, zh: entry.zh }; });
    },
    getGender: function () {
      return game && game.player && game.player.gender ? game.player.gender : 'male';
    },
    getAppearance: function () {
      if (game && game.player && game.player.appearance) return game.player.appearance;
      if (state.record && state.record.appearance) return state.record.appearance;
      return null;
    },
    setPaused: function (on) {
      if (game) game.setPaused(!!on);
    },
    isBusy: function () { return state.busy; },
    getSlot: function () { return state.slot; },
    toast: toast,
    addAffinity: addAffinity,
    startDelivery: startDelivery,
    deliveryReady: deliveryReady,
    consumeDelivery: consumeDelivery,
    foodCatalog: FOOD_CATALOG,
    foodMeta: foodMeta,
    getInventory: inventoryItems,
    getInventoryCounts: inventoryCounts,
    addInventory: addInventoryItem,
    removeInventory: removeInventoryItems,
    refreshInventory: renderInventory,
    getFridge: fridgeStock,
    takeFridge: takeFridgeItem,
    drinkFridge: drinkFridgeItem,
    restockFridge: restockFridge,
    getDish: getDish,
    setDish: setDish,
    refresh: refreshCoach
  };

  /* 新游戏开场：首帧即黑屏（head 内脚本加 intro-boot 类）→ 中文旁白 → 渐亮 */
  function playIntroVeil() {
    const veil = $('introVeil');
    if (!veil) return;
    let intro = false;
    try { intro = localStorage.getItem(INTRO_KEY) === '1'; } catch (err) { /* noop */ }
    if (!intro) return;
    try { localStorage.removeItem(INTRO_KEY); } catch (err) { /* noop */ }

    const text = $('introText');
    if (game && game.setPaused) game.setPaused(true);
    veil.hidden = false;
    setTimeout(function () {
      if (text) text.classList.add('visible');
    }, 950);
    setTimeout(function () {
      document.documentElement.classList.remove('intro-boot');
      if (text) text.classList.remove('visible');
      setTimeout(function () {
        veil.hidden = true;
        if (game && game.setPaused) game.setPaused(false);
      }, 1000);
    }, 3600);
  }

  function init() {
    window.LLM.load();
    loadSpeakPreference();
    if (Store) Store.ensurePlayer();
    restoreLocalLanguage();

    game = new window.DormGame(els.canvas, {
      onPrompt: onPrompt,
      onInteract: onInteract,
      onRoom: function (room) {
        if (els.locKicker) els.locKicker.textContent = 'SHARED APARTMENT · ' + room.name;
      }
    });
    game.start();
    game.setNpcHint(true);
    if (els.locKicker) els.locKicker.textContent = 'SHARED APARTMENT · 卧室';
    loadActiveSave();

    if (window.PropActivities) {
      window.PropActivities.init({
        game: game,
        toast: toast,
        collectWords: collectWords
      });
    }

    buildChapterInitial();
    refreshCoach();
    setBusy(false);
    updateEngineBadge();
    setInitialHUD();

    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = function () {
        window.speechSynthesis.getVoices();
        syncVoiceWarning();
      };
    }

    setTimeout(function () {
      toast('用 WASD 逛逛合租公寓，去敲 Emma 的房门');
    }, 900);

    /* 部分浏览器不会触发 voiceschanged，延时再检测一次语音包 */
    setTimeout(syncVoiceWarning, 800);
    setTimeout(syncVoiceWarning, 2200);

    playIntroVeil();
  }

  function buildChapterInitial() {
    updateWordStrip([]);
    setInitialHUD();
    refreshCoach();
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindEvents();
    setupRecognition();

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') flushRecord();
    });
    window.addEventListener('pagehide', flushRecord);

    init();
  });
})();
