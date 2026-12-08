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
        "Hey, you must be the new roommate! I'm Emma — I live right next door in 302.",
        "Sorry about the chaos in here. The boxes are everywhere and the clutter is honestly overwhelming."
      ],
      replies: [
        {
          k: ['help', 'hand', 'carry'],
          t: "That's really generous of you. If we eliminate the empty boxes first, the room will feel much more spacious."
        },
        {
          k: ['tidy', 'clean', 'mess', 'clutter'],
          t: "Exactly my thought. A quick routine will make the chore far less of a burden."
        },
        {
          k: ['room', 'nice', 'cozy', 'good'],
          t: "Right? The furniture is adequate, but a warmer lamp would make it feel more cozy and decent."
        },
        {
          k: ['hi', 'hello', 'hey'],
          t: "Hi! Good to finally meet you. I was worried the new roommate would be reluctant to share the kitchen."
        },
        {
          k: ['food', 'eat', 'dinner', 'lunch', 'hungry', 'cook'],
          t: "Food sounds good. The fridge only has a temporary supply, so we'll need a grocery list soon."
        }
      ],
      fallback: [
        "I'm glad we hit it off. Some roommates keep to themselves, but I'd rather maintain a friendly routine.",
        "Let me know if anything feels inconvenient for you — I can adjust my schedule easily."
      ],
      nudge: "Anyway, should we start with the clutter? I can't concentrate in this chaos.",
      hints: ['spacious', 'clutter'],
      advance: ['tidy', 'clean', 'box', 'help', 'start', 'room'],
      suggestions: [
        'Let me help you with those boxes.',
        'The room feels spacious without the mess.',
        'Where should we start?'
      ]
    },
    {
      id: 'tidy',
      chapter: '02',
      title: '收拾房间',
      goal: '分工收拾房间，试着用上 eliminate',
      enter: [
        "Let's start with the wardrobe — I'll eliminate the old clutter, you take the floor.",
        "If we divide the chores, this won't be such a burden. A simple routine keeps the room tidy."
      ],
      replies: [
        {
          k: ['sure', 'ok', 'yes', 'good', 'fine'],
          t: "Great. I'll utilize the vacuum first, then we can rearrange the desk area."
        },
        {
          k: ['tired', 'exhausted', 'sleep'],
          t: "Same. Cleaning can cause real fatigue, but a spacious room is worth it."
        },
        {
          k: ['desk', 'floor', 'bed'],
          t: "The desk is a priority — too much clutter there and I can't concentrate on my assignment."
        },
        {
          k: ['music', 'listen', 'song'],
          t: "Music helps me sustain the routine. We just need to keep the volume at a reasonable level."
        }
      ],
      fallback: [
        "You're much more efficient than me. I usually postpone cleaning until the room is a chaos.",
        "Let's distribute the boxes by the door. That way we can remove them all in one trip."
      ],
      nudge: "By the way, the fridge is almost empty. Should we purchase some ingredients after this?",
      hints: ['eliminate', 'burden'],
      advance: ['food', 'eat', 'fridge', 'grocery', 'hungry', 'supermarket', 'cook', 'shopping'],
      suggestions: [
        "I'll take the floor and the desk.",
        'We can eliminate the boxes first.',
        'Do you want to vacuum now?'
      ]
    },
    {
      id: 'grocery',
      chapter: '03',
      title: '采购食材',
      goal: '一起列采购清单，试着用上 nutritious',
      enter: [
        "The fridge only has a temporary supply of milk and eggs. We need a proper grocery list.",
        "Let's pick ingredients for something nutritious — instant noodles are convenient, but they lack nutrition."
      ],
      replies: [
        {
          k: ['list', 'plan', 'write'],
          t: "Good idea. Let's compile a list and set a budget — food prices here are not always reasonable."
        },
        {
          k: ['cheap', 'price', 'money', 'cost'],
          t: "The supermarket on the corner is affordable. We can also purchase vegetables in a large quantity."
        },
        {
          k: ['cook', 'dinner', 'pasta', 'rice'],
          t: "I can cook a simple pasta — not fancy, but nutritious and adequate after a long day."
        },
        {
          k: ['fridge', 'empty', 'milk', 'egg'],
          t: "Exactly. We should purchase enough for the week, but not so much that it deteriorates in the fridge."
        }
      ],
      fallback: [
        "Shopping together would be efficient. I'll verify the opening hours before we go.",
        "I'm trying to maintain a balanced diet this semester. My budget is limited, though."
      ],
      nudge: "Anyway, the deadline for my assignment is Friday. Can we shop before that?",
      hints: ['nutritious', 'budget'],
      advance: ['homework', 'study', 'deadline', 'essay', 'assignment', 'paper', 'due', '作业'],
      suggestions: [
        "Let's buy something nutritious.",
        'I only have a small budget this week.',
        'Do we need milk and eggs?'
      ]
    },
    {
      id: 'homework',
      chapter: '04',
      title: '赶截止日期',
      goal: '讨论作业进度，试着用上 concentrate',
      enter: [
        "Speaking of the deadline — my assignment for Professor Lee is due Friday midnight.",
        "I really need to concentrate. Every little distraction slows me down, and I've barely finished the draft."
      ],
      replies: [
        {
          k: ['help', 'explain', 'stuck', 'question'],
          t: "Could you illustrate that part for me? Your explanation might facilitate my draft."
        },
        {
          k: ['tired', 'hard', 'difficult', 'stress'],
          t: "I know. The workload is immense, but if we persist, we'll submit it on time."
        },
        {
          k: ['library', 'quiet', 'room'],
          t: "The library is quiet but always occupied. Maybe we reserve a study room instead."
        },
        {
          k: ['late', 'postpone', 'tomorrow'],
          t: "We could postpone dinner, but not the deadline. Let's finish the essential parts first."
        }
      ],
      fallback: [
        "I acknowledge that I've been procrastinating. Tonight I'll eliminate every distraction and just write.",
        "A short break can facilitate concentration, as long as we don't postpone for too long."
      ],
      nudge: "Once we submit this, we can reserve the washing machine and relax.",
      hints: ['concentrate', 'deadline'],
      advance: ['laundry', 'wash', 'clothes', 'machine', '洗衣机', '洗衣服'],
      suggestions: [
        'I can help you with the draft.',
        'The deadline is really stressful.',
        "Let's go shopping after you submit it."
      ]
    },
    {
      id: 'laundry',
      chapter: '05',
      title: '预约洗衣',
      goal: '研究洗衣房预约流程，试着用上 procedure',
      enter: [
        "Perfect timing — I need to reserve the washing machine downstairs.",
        "The procedure is simple: scan the code, choose a slot, and the appliance starts by itself.",
        "Just don't leave your laundry in there, or someone will remove it — which is always awkward."
      ],
      replies: [
        {
          k: ['app', 'how', 'book', 'reserve'],
          t: "The app is efficient. It shows which machines are occupied and sends a reminder when yours is done."
        },
        {
          k: ['clothes', 'sweater', 'delicate'],
          t: "Use the gentle cycle for delicate clothes; the normal one is too intense."
        },
        {
          k: ['cost', 'money', 'price', 'fee'],
          t: "It's quite affordable — three dollars per load, and the dryer is free. That's a bargain."
        },
        {
          k: ['time', 'wait', 'hour'],
          t: "The whole procedure takes about an hour. I'll wait in the lounge and revise my notes."
        }
      ],
      fallback: [
        "I maintain a weekly routine — every Sunday evening, one load of laundry.",
        "If you're reluctant to use the dryer, a drying rack by the window works fine."
      ],
      nudge: "Speaking of classes, how is your seminar this semester?",
      hints: ['reserve', 'procedure'],
      advance: ['course', 'class', 'seminar', 'professor', 'lecture', 'presentation', '课'],
      suggestions: [
        'How do I reserve a machine?',
        'Is the laundry room busy tonight?',
        "I'll bring my clothes down at seven."
      ]
    },
    {
      id: 'course',
      chapter: '06',
      title: '聊聊课程',
      goal: '聊聊这学期的课，试着用上 evaluate',
      enter: [
        "How's your seminar going? Mine requires a group presentation next week.",
        "The professor is strict, but her feedback is precise — she actually evaluates us by clear criteria."
      ],
      replies: [
        {
          k: ['group', 'team', 'partner'],
          t: "Our group is diverse, which is great. We divide the work and supervise each other's parts."
        },
        {
          k: ['nervous', 'afraid', 'presentation', 'speak'],
          t: "Don't be embarrassed if you forget a word. Take a breath and emphasize your main point."
        },
        {
          k: ['professor', 'teacher', 'strict'],
          t: "She's demanding, but she guarantees feedback within a week. That's pretty reasonable."
        },
        {
          k: ['topic', 'choose', 'idea'],
          t: "Pick a specific topic and justify your choice. A vague idea won't satisfy the criteria."
        }
      ],
      fallback: [
        "I participate more when the class is small. A seminar feels less intimidating than a lecture.",
        "Our assessment is mostly coursework, which relieves some of the pressure."
      ],
      nudge: "Anyway, do you have plans for the weekend? A few of us might take a short excursion.",
      hints: ['evaluate', 'precise'],
      advance: ['weekend', 'trip', 'travel', 'plan', 'go out', 'hike', '出去'],
      suggestions: [
        'My seminar is on Thursday.',
        'I get nervous during presentations.',
        'The professor is strict but fair.'
      ]
    },
    {
      id: 'weekend',
      chapter: '07',
      title: '周末出行',
      goal: '一起计划周末小旅行，试着用上 excursion',
      enter: [
        "A few of us are planning a short excursion this weekend — nothing extravagant, just a nearby town.",
        "The commute to the station takes an hour, so we'd need to reserve tickets tonight."
      ],
      replies: [
        {
          k: ['budget', 'cheap', 'money', 'cost'],
          t: "Total expense should be reasonable — around forty dollars, including the train and lunch."
        },
        {
          k: ['bike', 'rent', 'walk'],
          t: "We could rent bikes there. The old town is unique, and the riverside scenery is lovely."
        },
        {
          k: ['weather', 'rain', 'sun'],
          t: "The forecast says it'll be humid but sunny. Bring a light jacket just in case."
        },
        {
          k: ['sure', 'yes', 'join', 'go'],
          t: "Great! Then I'll reserve four seats. It's a small commitment, just a day trip."
        }
      ],
      fallback: [
        "I need a break from the routine. Some fresh air restores my energy.",
        "Let's keep the plan flexible. If it rains, we can switch to a museum instead."
      ],
      nudge: "Oh, before I forget — could I borrow your phone charger for a bit?",
      hints: ['excursion', 'commute'],
      advance: ['borrow', 'charger', 'lend', '借'],
      suggestions: [
        "I'd love to join the excursion.",
        'How much will the trip cost?',
        "Let's check the weather forecast."
      ]
    },
    {
      id: 'borrow',
      chapter: '08',
      title: '借点东西',
      goal: '回应借充电器的请求，试着用上 temporarily',
      enter: [
        "Could I borrow your charger for ten minutes? Mine died temporarily — the cable is loose.",
        "I'll return it right away. I know it's inconvenient to be without a phone, so thanks for being generous."
      ],
      replies: [
        {
          k: ['sure', 'ok', 'here', 'yes'],
          t: "You're a lifesaver. I'll remind myself to give it back before dinner."
        },
        {
          k: ['no', 'busy', 'need', 'sorry'],
          t: "Totally fine — I'll ask upstairs instead. It's no burden, and people here are usually generous."
        },
        {
          k: ['buy', 'new', 'cable', 'phone'],
          t: "I should purchase a new cable. This one is beyond repair, but the shop still covers the warranty."
        },
        {
          k: ['lend', 'borrow', 'keep'],
          t: "I'd rather borrow than buy. Sharing is more efficient, and it saves the extra expense."
        }
      ],
      fallback: [
        "Thanks for being so accommodating. I'll return the favour whenever you need.",
        "I try to maintain a friendly atmosphere on our floor. Small things matter."
      ],
      nudge: "Anyway, how do you commute to campus? The bus is always crowded.",
      hints: ['temporarily', 'inconvenient'],
      advance: ['commute', 'bus', 'subway', 'traffic', 'tired', 'sleep', '通勤', '晚安'],
      suggestions: [
        'Sure, you can borrow my charger.',
        'Just return it before dinner.',
        'No problem, I have a spare one.'
      ]
    },
    {
      id: 'wrap',
      chapter: '09',
      title: '通勤与晚安',
      goal: '吐槽今天的疲惫，试着用上 fatigue',
      enter: [
        "Honestly, the commute is the worst part of my day — two buses and a subway transfer.",
        "By the time I get home I'm exhausted, and the fatigue makes it hard to concentrate on anything."
      ],
      replies: [
        {
          k: ['tired', 'exhausted', 'sleep', 'night'],
          t: "Same here. An early night is a sensible strategy — no screens after eleven."
        },
        {
          k: ['bike', 'walk', 'exercise'],
          t: "Walking is a good alternative. It's demanding at first, but it sustains my energy better than the bus."
        },
        {
          k: ['traffic', 'crowded', 'bus', 'subway'],
          t: "The traffic really tests my patience. I've learned to tolerate it with a podcast."
        },
        {
          k: ['goodnight', 'bye', 'night', 'tomorrow'],
          t: "Good night! Let's maintain this little routine — English small talk every evening?"
        }
      ],
      fallback: [
        "Let's terminate the day on a positive note. Tomorrow's schedule is a bit lighter.",
        "I appreciate the company. Living alone can isolate you, so chatting really helps."
      ],
      nudge: "One last thing — don't hesitate to knock if you need anything. A good neighbour is essential in a new city.",
      hints: ['fatigue', 'maintain'],
      advance: [],
      suggestions: [
        'The commute really exhausts me.',
        'I might try cycling instead.',
        'Good night, see you tomorrow.'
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

  const CHINESE_REPLY = "Ah, let's try that in English — it's much better practice for your CET-6 speaking. It's essential to use it a little every day. So, what were you saying?";

  window.DORM = {
    story: STORY,
    hotspots: HOTSPOTS,
    chineseReply: CHINESE_REPLY
  };
})();
