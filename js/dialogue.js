/* 九章宿舍主线：本地对话引擎脚本
 * 每章包含：入场台词、关键词回复、兜底回复、目标词、推进关键词、快捷短语。
 */
(function () {
  const STORY = [
    {
      id: 'meet',
      chapter: '01',
      title: '初次见面',
      goal: '回一句英文，和 Emma 打个招呼',
      enter: [
        { en: "Hey, you must be the new roommate! I'm Emma — I live right next door in 302.", zh: "嘿，你一定是新来的室友吧！我是 Emma——我就住在隔壁 302。" },
        { en: "Sorry about the chaos in here. The boxes are everywhere and the clutter is honestly overwhelming.", zh: "抱歉这里这么乱。箱子到处都是，杂物说实话有点让人招架不住。" }
      ],
      replies: [
        {
          k: ['help', 'hand', 'carry'],
          t: "That's really generous of you. If we eliminate the empty boxes first, the room will feel much more spacious.",
          zh: "你真是太慷慨了。如果我们先把空箱子清理掉，房间会宽敞很多。"
        },
        {
          k: ['tidy', 'clean', 'mess', 'clutter'],
          t: "Exactly my thought. A quick routine will make the chore far less of a burden.",
          zh: "正是我的想法。养成一个简单的惯例，家务活就不会那么像负担了。"
        },
        {
          k: ['room', 'nice', 'cozy', 'good'],
          t: "The furniture is adequate, but a warmer lamp would make it feel more cozy and decent.",
          zh: "家具是够用了，但一盏暖一点的灯会让它更温馨体面。"
        },
        {
          k: ['hi', 'hello', 'hey'],
          t: "Hi! Good to finally meet you. I was worried the new roommate would be reluctant to share the kitchen.",
          zh: "嗨！终于见到你了。我之前还担心新室友会不愿意共用厨房呢。"
        },
        {
          k: ['food', 'eat', 'dinner', 'lunch', 'hungry', 'cook'],
          t: "Food sounds good. The fridge only has a temporary supply, so we'll need a grocery run soon.",
          zh: "吃的听起来不错。冰箱里只有临时的一点存货，所以我们很快得去采购一趟。"
        }
      ],
      fallback: [
        { en: "I'm glad we hit it off. Some roommates keep to themselves, but I'd rather maintain a friendly routine.", zh: "很高兴我们一见如故。有些室友各过各的，但我更愿意保持一种友好的相处惯例。" },
        { en: "Let me know if anything feels inconvenient for you — I can adjust my schedule easily.", zh: "如果有什么让你不方便的，尽管告诉我——我可以轻松调整我的时间安排。" }
      ],
      nudge: { en: "Anyway, let's start with the clutter. I can't concentrate in this chaos.", zh: "话说回来，我们从这堆杂物开始吧。这种混乱里我没法专心。" },
      hints: ['spacious', 'clutter'],
      advance: ['tidy', 'clean', 'box', 'help', 'start', 'room'],
      suggestions: [
        { en: 'Let me help you with those boxes.', zh: '让我帮你搬这些箱子吧。' },
        { en: 'The room feels spacious without the mess.', zh: '没有这些杂物，房间显得很宽敞。' },
        { en: 'Where should we start?', zh: '我们从哪儿开始呢？' }
      ]
    },
    {
      id: 'tidy',
      chapter: '02',
      title: '收拾房间',
      goal: '分工收拾房间，试着用上 eliminate',
      enter: [
        { en: "Let's start with the wardrobe — I'll eliminate the old clutter, you take the floor.", zh: "我们从衣柜开始吧——我来清理旧的杂物，你负责地板。" },
        { en: "If we divide the chores, this won't be such a burden. A simple routine keeps the room tidy.", zh: "如果我们把家务分工，这就不算什么负担了。一个简单的惯例就能让房间保持整洁。" }
      ],
      replies: [
        {
          k: ['sure', 'ok', 'yes', 'good', 'fine'],
          t: "Great. I'll utilize the vacuum first, then we can rearrange the desk area.",
          zh: "太好了。我先用吸尘器，然后我们可以重新整理书桌区域。"
        },
        {
          k: ['tired', 'exhausted', 'sleep'],
          t: "Same. Cleaning can cause real fatigue, but a spacious room is worth it.",
          zh: "一样。打扫确实会让人疲惫，但一个宽敞的房间值得。"
        },
        {
          k: ['desk', 'floor', 'bed'],
          t: "The desk is a priority — too much clutter there and I can't concentrate on my assignment.",
          zh: "书桌得优先处理——那里杂物太多，我没法专心做作业。"
        },
        {
          k: ['music', 'listen', 'song'],
          t: "Music helps me sustain the routine. We just need to keep the volume at a reasonable level.",
          zh: "音乐能帮我坚持这个惯例。我们只要把音量保持在合理的水平就行。"
        }
      ],
      fallback: [
        { en: "You're much more efficient than me. I usually postpone cleaning until the room is a chaos.", zh: "你比我高效多了。我通常会把打扫一直拖到房间一团乱。" },
        { en: "Let's distribute the boxes by the door. That way we can remove them all in one trip.", zh: "我们把箱子分到门边吧。这样一趟就能把它们全搬走。" }
      ],
      nudge: { en: "By the way, the fridge is almost empty. We should purchase some ingredients after this.", zh: "对了，冰箱几乎空了。这之后我们该买点食材。" },
      hints: ['eliminate', 'burden'],
      advance: ['food', 'eat', 'fridge', 'grocery', 'hungry', 'supermarket', 'cook', 'shopping'],
      suggestions: [
        { en: "I'll take the floor and the desk.", zh: '我来负责地板和书桌。' },
        { en: 'We can eliminate the boxes first.', zh: '我们可以先把箱子清掉。' },
        { en: 'Do you want to vacuum now?', zh: '你想现在就吸尘吗？' }
      ]
    },
    {
      id: 'grocery',
      chapter: '03',
      title: '采购食材',
      goal: '一起列采购清单，试着用上 nutritious',
      enter: [
        { en: "The fridge only has a temporary supply of milk and eggs. We need a proper grocery list.", zh: "冰箱里只有临时的一点牛奶和鸡蛋。我们需要一份像样的采购清单。" },
        { en: "Let's pick ingredients for something nutritious — instant noodles are convenient, but they lack nutrition.", zh: "我们挑点有营养的食材吧——方便面是方便，但没什么营养。" }
      ],
      replies: [
        {
          k: ['list', 'plan', 'write'],
          t: "Good idea. Let's compile a list and set a budget — food prices here are not always reasonable.",
          zh: "好主意。我们列个清单、定个预算吧——这里的食品价格并不总是合理。"
        },
        {
          k: ['cheap', 'price', 'money', 'cost'],
          t: "The supermarket on the corner is affordable. We can also purchase vegetables in a large quantity.",
          zh: "街角的超市很实惠。我们也可以大量购买蔬菜。"
        },
        {
          k: ['cook', 'dinner', 'pasta', 'rice'],
          t: "I can cook a simple pasta — not fancy, but nutritious and adequate after a long day.",
          zh: "我会做一份简单的意面——不花哨，但很有营养，忙完漫长的一天吃正合适。"
        },
        {
          k: ['fridge', 'empty', 'milk', 'egg'],
          t: "Exactly. We should purchase enough for the week, but not so much that it deteriorates in the fridge.",
          zh: "正是。我们应该买够一周的量，但别多到在冰箱里坏掉。"
        }
      ],
      fallback: [
        { en: "Shopping together would be efficient. I'll verify the opening hours before we go.", zh: "一起去买东西会很高效。出发前我会确认一下营业时间。" },
        { en: "I'm trying to maintain a balanced diet this semester. My budget is limited, though.", zh: "这学期我在努力保持均衡饮食。不过我的预算有限。" }
      ],
      nudge: { en: "Anyway, the deadline for my assignment is Friday. We need to shop before that.", zh: "总之，我的作业截止日期是周五。我们得在那之前采购。" },
      hints: ['nutritious', 'budget'],
      advance: ['homework', 'study', 'deadline', 'essay', 'assignment', 'paper', 'due', '作业'],
      suggestions: [
        { en: "Let's buy something nutritious.", zh: '我们买点有营养的东西吧。' },
        { en: 'I only have a small budget this week.', zh: '我这周预算不多。' },
        { en: 'Do we need milk and eggs?', zh: '我们需要牛奶和鸡蛋吗？' }
      ]
    },
    {
      id: 'homework',
      chapter: '04',
      title: '赶截止日期',
      goal: '讨论作业进度，试着用上 concentrate',
      enter: [
        { en: "Speaking of the deadline — my assignment for Professor Lee is due Friday midnight.", zh: "说到截止日期——我给 Lee 教授做的作业周五午夜就要交了。" },
        { en: "I really need to concentrate. Every little distraction slows me down, and I've barely finished the draft.", zh: "我真的需要集中注意力。每一点小干扰都会拖慢我，而我的草稿才勉强写完。" }
      ],
      replies: [
        {
          k: ['help', 'explain', 'stuck', 'question'],
          t: "It would help if you illustrated that part for me. Your explanation might facilitate my draft.",
          zh: "要是你能给我讲解那部分就帮大忙了。你的解释也许能帮我推进草稿。"
        },
        {
          k: ['tired', 'hard', 'difficult', 'stress'],
          t: "I know. The workload is immense, but if we persist, we'll submit it on time.",
          zh: "我知道。工作量很大，但只要我们坚持，就能按时交。"
        },
        {
          k: ['library', 'quiet', 'room'],
          t: "The library is quiet but always occupied. Maybe we should reserve a study room instead.",
          zh: "图书馆很安静，但总是被占满。也许我们该预约一间自习室。"
        },
        {
          k: ['late', 'postpone', 'tomorrow'],
          t: "We could postpone dinner, but not the deadline. Let's finish the essential parts first.",
          zh: "晚饭可以推迟，但截止日期不行。我们先把关键部分完成吧。"
        }
      ],
      fallback: [
        { en: "I acknowledge that I've been procrastinating. Tonight I'll eliminate every distraction and just write.", zh: "我承认我一直在拖延。今晚我会排除一切干扰，专心写。" },
        { en: "A short break can facilitate concentration, as long as we don't postpone for too long.", zh: "短暂的休息能促进专注，只要别推迟太久。" }
      ],
      nudge: { en: "Once we submit this, we can reserve the washing machine and relax.", zh: "等我们交了这个，就可以预约洗衣机放松一下了。" },
      hints: ['concentrate', 'deadline'],
      advance: ['laundry', 'wash', 'clothes', 'machine', '洗衣机', '洗衣服'],
      suggestions: [
        { en: 'I can help you with the draft.', zh: '我可以帮你写草稿。' },
        { en: 'The deadline is really stressful.', zh: '截止日期真让人压力大。' },
        { en: "Let's go shopping after you submit it.", zh: '你交了之后我们去购物吧。' }
      ]
    },
    {
      id: 'laundry',
      chapter: '05',
      title: '预约洗衣',
      goal: '研究洗衣房预约流程，试着用上 procedure',
      enter: [
        { en: "Perfect timing — I need to reserve the washing machine downstairs.", zh: "时机正好——我得预约楼下的洗衣机。" },
        { en: "The procedure is simple: scan the code, choose a slot, and the appliance starts by itself.", zh: "流程很简单：扫码、选个时段，机器就会自己启动。" },
        { en: "Just don't leave your laundry in there, or someone will remove it — which is always awkward.", zh: "就是别把你的衣服晾在那里不管，不然会被别人拿走——那总是很尴尬。" }
      ],
      replies: [
        {
          k: ['app', 'how', 'book', 'reserve'],
          t: "The app is efficient. It shows which machines are occupied and sends a reminder when yours is done.",
          zh: "这个应用很高效。它会显示哪些机器被占用，你的衣服洗好后还会发提醒。"
        },
        {
          k: ['clothes', 'sweater', 'delicate'],
          t: "Use the gentle cycle for delicate clothes; the normal one is too intense.",
          zh: "娇贵的衣服用轻柔档；标准档太强了。"
        },
        {
          k: ['cost', 'money', 'price', 'fee'],
          t: "It's quite affordable — three dollars per load, and the dryer is free. That's a bargain.",
          zh: "挺实惠的——每洗一次三美元，烘干还免费。真划算。"
        },
        {
          k: ['time', 'wait', 'hour'],
          t: "The whole procedure takes about an hour. I'll wait in the lounge and revise my notes.",
          zh: "整个流程大约要一个小时。我会在休息室等着，顺便复习笔记。"
        }
      ],
      fallback: [
        { en: "I maintain a weekly routine — every Sunday evening, one load of laundry.", zh: "我保持着每周的惯例——每周日晚上洗一桶衣服。" },
        { en: "If you're reluctant to use the dryer, a drying rack by the window works fine.", zh: "如果你不想用烘干机，窗边的晾衣架也完全行得通。" }
      ],
      nudge: { en: "Speaking of classes, I'm curious about your seminar this semester.", zh: "说到课程，我挺好奇你这学期的研讨课。" },
      hints: ['reserve', 'procedure'],
      advance: ['course', 'class', 'seminar', 'professor', 'lecture', 'presentation', '课'],
      suggestions: [
        { en: 'How do I reserve a machine?', zh: '我该怎么预约洗衣机？' },
        { en: 'Is the laundry room busy tonight?', zh: '今晚洗衣房忙吗？' },
        { en: "I'll bring my clothes down at seven.", zh: '我七点把衣服拿下去。' }
      ]
    },
    {
      id: 'course',
      chapter: '06',
      title: '聊聊课程',
      goal: '聊聊这学期的课，试着用上 evaluate',
      enter: [
        { en: "My seminar this semester requires a group presentation next week.", zh: "我这学期的研讨课下周要做小组展示。" },
        { en: "The professor is strict, but her feedback is precise — she actually evaluates us by clear criteria.", zh: "教授很严格，但她的反馈很精准——她确实按照明确的标准来评估我们。" }
      ],
      replies: [
        {
          k: ['group', 'team', 'partner'],
          t: "Our group is diverse, which is great. We divide the work and supervise each other's parts.",
          zh: "我们小组很多元，这很好。我们分工合作，并互相监督各自的部分。"
        },
        {
          k: ['nervous', 'afraid', 'presentation', 'speak'],
          t: "Don't be embarrassed if you forget a word. Take a breath and emphasize your main point.",
          zh: "如果忘词了也别尴尬。深呼吸，强调你的要点。"
        },
        {
          k: ['professor', 'teacher', 'strict'],
          t: "She's demanding, but she guarantees feedback within a week. That's pretty reasonable.",
          zh: "她要求很高，但保证一周内给反馈。这挺合理的。"
        },
        {
          k: ['topic', 'choose', 'idea'],
          t: "Pick a specific topic and justify your choice. A vague idea won't satisfy the criteria.",
          zh: "选一个具体的题目并说明你的理由。模糊的想法满足不了标准。"
        }
      ],
      fallback: [
        { en: "I participate more when the class is small. A seminar feels less intimidating than a lecture.", zh: "小班课上我参与得更多。研讨课不像讲座那样让人紧张。" },
        { en: "Our assessment is mostly coursework, which relieves some of the pressure.", zh: "我们的评估主要是平时课程作业，这缓解了一些压力。" }
      ],
      nudge: { en: "Anyway, a few of us might take a short excursion this weekend.", zh: "总之，我们几个人可能在这周末去短途出游。" },
      hints: ['evaluate', 'precise'],
      advance: ['weekend', 'trip', 'travel', 'plan', 'go out', 'hike', '出去'],
      suggestions: [
        { en: 'My seminar is on Thursday.', zh: '我的研讨课在周四。' },
        { en: 'I get nervous during presentations.', zh: '做展示时我会紧张。' },
        { en: 'The professor is strict but fair.', zh: '教授很严格但很公正。' }
      ]
    },
    {
      id: 'weekend',
      chapter: '07',
      title: '周末出行',
      goal: '一起计划周末小旅行，试着用上 excursion',
      enter: [
        { en: "A few of us are planning a short excursion this weekend — nothing extravagant, just a nearby town.", zh: "我们几个人打算这周末去短途出游——不铺张，就去附近的小镇。" },
        { en: "The commute to the station takes an hour, so we'd need to reserve tickets tonight.", zh: "到车站的通勤要一个小时，所以我们今晚得订票。" }
      ],
      replies: [
        {
          k: ['budget', 'cheap', 'money', 'cost'],
          t: "Total expense should be reasonable — around forty dollars, including the train and lunch.",
          zh: "总花费应该合理——大约四十美元，包括火车和午餐。"
        },
        {
          k: ['bike', 'rent', 'walk'],
          t: "We could rent bikes there. The old town is unique, and the riverside scenery is lovely.",
          zh: "我们可以在那儿租自行车。老城区很独特，河边的风景很美。"
        },
        {
          k: ['weather', 'rain', 'sun'],
          t: "The forecast says it'll be humid but sunny. Bring a light jacket just in case.",
          zh: "天气预报说会潮湿但晴朗。带件薄外套以防万一。"
        },
        {
          k: ['sure', 'yes', 'join', 'go'],
          t: "Great! Then I'll reserve four seats. It's a small commitment, just a day trip.",
          zh: "太好了！那我订四个座位。这不算什么，就是一日游。"
        }
      ],
      fallback: [
        { en: "I need a break from the routine. Some fresh air restores my energy.", zh: "我需要从日常中休息一下。新鲜空气能恢复我的精力。" },
        { en: "Let's keep the plan flexible. If it rains, we can switch to a museum instead.", zh: "我们把计划保持灵活吧。如果下雨，我们可以改去博物馆。" }
      ],
      nudge: { en: "Oh, before I forget — I'd like to borrow your phone charger for a bit.", zh: "哦，差点忘了——我想借你的手机充电器用一下。" },
      hints: ['excursion', 'commute'],
      advance: ['borrow', 'charger', 'lend', '借'],
      suggestions: [
        { en: "I'd love to join the excursion.", zh: '我很想参加这次出游。' },
        { en: 'How much will the trip cost?', zh: '这趟旅行要花多少钱？' },
        { en: "Let's check the weather forecast.", zh: '我们查一下天气预报吧。' }
      ]
    },
    {
      id: 'borrow',
      chapter: '08',
      title: '借点东西',
      goal: '回应借充电器的请求，试着用上 temporarily',
      enter: [
        { en: "I need to borrow your charger for ten minutes. Mine died temporarily — the cable is loose.", zh: "我得借你的充电器用十分钟。我的暂时坏了——线松了。" },
        { en: "I'll return it right away. I know it's inconvenient to be without a phone, so thanks for being generous.", zh: "我马上还你。我知道没手机很不方便，谢谢你这么慷慨。" }
      ],
      replies: [
        {
          k: ['sure', 'ok', 'here', 'yes'],
          t: "You're a lifesaver. I'll remind myself to give it back before dinner.",
          zh: "你真是救星。我会提醒自己晚饭前还给你。"
        },
        {
          k: ['no', 'busy', 'need', 'sorry'],
          t: "Totally fine — I'll ask upstairs instead. It's no burden, and people here are usually generous.",
          zh: "完全没问题——我去楼上问问。这不麻烦，这里的人通常都很热心。"
        },
        {
          k: ['buy', 'new', 'cable', 'phone'],
          t: "I should purchase a new cable. This one is beyond repair, but the shop still covers the warranty.",
          zh: "我该买根新线了。这根已经修不好了，但店还在保修期内。"
        },
        {
          k: ['lend', 'borrow', 'keep'],
          t: "I'd rather borrow than buy. Sharing is more efficient, and it saves the extra expense.",
          zh: "我宁愿借也不愿买。共享更高效，还能省下额外开销。"
        }
      ],
      fallback: [
        { en: "Thanks for being so accommodating. I'll return the favour whenever you need.", zh: "谢谢你这么通融。你需要的时候，我一定会还这个人情。" },
        { en: "I try to maintain a friendly atmosphere on our floor. Small things matter.", zh: "我尽量在我们这层保持友好的氛围。小事也很重要。" }
      ],
      nudge: { en: "Anyway, commuting to campus by bus is always crowded.", zh: "总之，坐公交去学校总是很挤。" },
      hints: ['temporarily', 'inconvenient'],
      advance: ['commute', 'bus', 'subway', 'traffic', 'tired', 'sleep', '通勤', '晚安'],
      suggestions: [
        { en: 'Sure, you can borrow my charger.', zh: '当然，你可以借我的充电器。' },
        { en: 'Just return it before dinner.', zh: '晚饭前还我就行。' },
        { en: 'No problem, I have a spare one.', zh: '没问题，我有个备用的。' }
      ]
    },
    {
      id: 'wrap',
      chapter: '09',
      title: '通勤与晚安',
      goal: '吐槽今天的疲惫，试着用上 fatigue',
      enter: [
        { en: "Honestly, the commute is the worst part of my day — two buses and a subway transfer.", zh: "老实说，通勤是我一天中最糟糕的部分——两趟公交外加一次地铁换乘。" },
        { en: "By the time I get home I'm exhausted, and the fatigue makes it hard to concentrate on anything.", zh: "等我到家已经筋疲力尽了，这种疲劳让人很难专注于任何事。" }
      ],
      replies: [
        {
          k: ['tired', 'exhausted', 'sleep', 'night'],
          t: "Same here. An early night is a sensible strategy — no screens after eleven.",
          zh: "我也一样。早点睡是明智的做法——十一点后不碰屏幕。"
        },
        {
          k: ['bike', 'walk', 'exercise'],
          t: "Walking is a good alternative. It's demanding at first, but it sustains my energy better than the bus.",
          zh: "走路是个不错的替代方式。一开始挺累的，但它比坐公交更能保持我的精力。"
        },
        {
          k: ['traffic', 'crowded', 'bus', 'subway'],
          t: "The traffic really tests my patience. I've learned to tolerate it with a podcast.",
          zh: "交通真的很考验我的耐心。我学会了用播客来忍受它。"
        },
        {
          k: ['goodnight', 'bye', 'night', 'tomorrow'],
          t: "Good night! Let's maintain this little routine — English small talk every evening.",
          zh: "晚安！我们保持这个小惯例吧——每晚用英语闲聊几句。"
        }
      ],
      fallback: [
        { en: "Let's terminate the day on a positive note. Tomorrow's schedule is a bit lighter.", zh: "让我们以积极的心情结束这一天。明天的日程会轻松一些。" },
        { en: "I appreciate the company. Living alone can isolate you, so chatting really helps.", zh: "我很感激有你作伴。一个人住会让人孤立，所以聊聊天真的很有帮助。" }
      ],
      nudge: { en: "One last thing — don't hesitate to knock if you need anything. A good neighbour is essential in a new city.", zh: "最后一件事——有需要尽管敲门。在一个新城市里，好邻居很重要。" },
      hints: ['fatigue', 'maintain'],
      advance: [],
      suggestions: [
        { en: 'The commute really exhausts me.', zh: '通勤真的让我很累。' },
        { en: 'I might try cycling instead.', zh: '我可能会改骑自行车试试。' },
        { en: 'Good night, see you tomorrow.', zh: '晚安，明天见。' }
      ]
    }
  ];

  const HOTSPOTS = {
    bed: 'tidy',
    window: 'weekend',
    fridge: 'grocery',
    desk: 'homework',
    shelf: 'course',
    wardrobe: 'laundry'
  };

  const CHINESE_REPLY = {
    en: "Let's try that in English — it's much better practice for your English learning. Using it a little every day is essential, so what were you going to say? Go ahead.",
    zh: "我们用英语来说吧，这对你的英语学习是更好的练习。每天用一点点很关键，所以你刚才想说什么？尽管说吧。"
  };

  window.DORM = {
    story: STORY,
    hotspots: HOTSPOTS,
    chineseReply: CHINESE_REPLY
  };
})();