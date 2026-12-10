/* 自动生成，请勿手改。源文件：tools/exam-bank/l2-templates.json
 * 生成器：tools/exam-bank/build_exam_bank.py
 * L2 句式骨架库：运行时填槽即可得到段落与参考译文。 */
window.CET6_EXAM_TEMPLATES = [
  {
    "id": "tpl-his-01",
    "topic": "历史文化",
    "neutral": false,
    "difficulty": 2,
    "pattern_zh": "{subject}是中国现存最完整的{category}之一，其建造年代可以追溯到{dynasty}，如今每年吸引大量游客前来参观。",
    "pattern_en": "{subject} is one of the best-preserved {category} in China. Its construction dates back to {dynasty}, and today it attracts a large number of visitors every year.",
    "slots": {
      "subject": {
        "zh": [
          "故宫",
          "布达拉宫",
          "平遥古城",
          "丽江古城",
          "西安城墙",
          "承德避暑山庄"
        ],
        "en": [
          "The Forbidden City",
          "The Potala Palace",
          "The ancient city of Pingyao",
          "The ancient town of Lijiang",
          "The ancient city wall of Xi'an",
          "The Chengde Mountain Resort"
        ]
      },
      "category": {
        "zh": [
          "历史建筑",
          "古代建筑群",
          "文化遗产",
          "传统建筑群",
          "古建筑群"
        ],
        "en": [
          "historical buildings",
          "complexes of ancient buildings",
          "cultural heritage sites",
          "traditional architectural complexes",
          "ancient building complexes"
        ]
      },
      "dynasty": {
        "zh": [
          "唐代",
          "宋代",
          "明代",
          "元代",
          "清代"
        ],
        "en": [
          "the Tang Dynasty",
          "the Song Dynasty",
          "the Ming Dynasty",
          "the Yuan Dynasty",
          "the Qing Dynasty"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "中国现存最完整的",
        "en": [
          "the best-preserved"
        ],
        "weight": 12
      },
      {
        "zh": "之一",
        "en": [
          "one of"
        ],
        "weight": 8
      },
      {
        "zh": "其建造年代可以追溯到",
        "en": [
          "Its construction dates back to"
        ],
        "weight": 16
      },
      {
        "zh": "每年吸引大量游客前来参观",
        "en": [
          "attracts a large number of visitors every year"
        ],
        "weight": 14
      }
    ],
    "combination_count": 150,
    "role": "open",
    "sub": "古迹",
    "near": [
      "文物",
      "技艺"
    ]
  },
  {
    "id": "tpl-his-02",
    "topic": "历史文化",
    "neutral": true,
    "difficulty": 3,
    "pattern_zh": "许多传统技艺在中国已经流传了{century}，制作一件作品往往需要经过{process}等多道工序，{attitude}是学好它的前提。",
    "pattern_en": "Many traditional crafts have been passed down in China for {century}. Making a single piece usually involves {process} as well as several other steps, and {attitude} is a prerequisite for mastering it.",
    "slots": {
      "century": {
        "zh": [
          "数百年",
          "上千年",
          "几百年",
          "一百多年"
        ],
        "en": [
          "hundreds of years",
          "more than a thousand years",
          "several hundred years",
          "over a hundred years"
        ]
      },
      "process": {
        "zh": [
          "选料、打磨和上色",
          "拉坯、修坯和烧制",
          "描线、填色和晾干",
          "剪裁、缝合和熨烫"
        ],
        "en": [
          "selecting the material, polishing and colouring",
          "shaping, trimming and firing",
          "drawing the outline, filling in colours and drying",
          "cutting, sewing and pressing"
        ]
      },
      "attitude": {
        "zh": [
          "耐心",
          "长期的练习",
          "对细节的关注",
          "专注"
        ],
        "en": [
          "patience",
          "long-term practice",
          "attention to detail",
          "concentration"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "已经流传了",
        "en": [
          "been passed down"
        ],
        "weight": 14
      },
      {
        "zh": "多道工序",
        "en": [
          "as well as several other steps"
        ],
        "weight": 12
      },
      {
        "zh": "是学好它的前提",
        "en": [
          "is a prerequisite for mastering it"
        ],
        "weight": 14
      }
    ],
    "combination_count": 64,
    "role": "body",
    "sub": "技艺",
    "near": [
      "文物",
      "古迹",
      "文字"
    ]
  },
  {
    "id": "tpl-fes-01",
    "topic": "传统节俗",
    "neutral": false,
    "difficulty": 2,
    "pattern_zh": "{festival}是中国的传统节日之一，节日期间，人们{activity}，{place}常常可以看到热闹的庆祝场面。",
    "pattern_en": "{festival} is one of the traditional festivals in China. During the festival people {activity}, and lively celebrations can often be seen {place}.",
    "slots": {
      "festival": {
        "zh": [
          "春节",
          "中秋节",
          "端午节",
          "重阳节",
          "元宵节"
        ],
        "en": [
          "The Spring Festival",
          "The Mid-Autumn Festival",
          "The Dragon Boat Festival",
          "The Double Ninth Festival",
          "The Lantern Festival"
        ]
      },
      "activity": {
        "zh": [
          "与家人团聚",
          "走亲访友",
          "准备丰盛的饭菜",
          "参加各种庆祝活动",
          "向长辈表达敬意",
          "互赠节日礼物"
        ],
        "en": [
          "gather with their families",
          "visit relatives and friends",
          "prepare rich meals",
          "take part in various celebrations",
          "show respect for their elders",
          "exchange festival gifts"
        ]
      },
      "place": {
        "zh": [
          "在街头巷尾",
          "在社区广场",
          "在公园和广场",
          "在城市的公共空间",
          "在乡村的集市上"
        ],
        "en": [
          "in the streets and lanes",
          "in community squares",
          "in parks and public squares",
          "in public spaces of the city",
          "at village markets"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "是中国的传统节日之一",
        "en": [
          "is one of the traditional festivals in China"
        ],
        "weight": 14
      },
      {
        "zh": "节日期间",
        "en": [
          "During the festival"
        ],
        "weight": 8
      },
      {
        "zh": "常常可以看到",
        "en": [
          "can often be seen"
        ],
        "weight": 10
      },
      {
        "zh": "热闹的庆祝场面",
        "en": [
          "lively celebrations"
        ],
        "weight": 12
      }
    ],
    "combination_count": 150,
    "role": "open",
    "sub": "节庆",
    "near": [
      "习俗",
      "饮食",
      "民俗活动",
      "出行"
    ]
  },
  {
    "id": "tpl-fes-02",
    "topic": "传统节俗",
    "neutral": false,
    "difficulty": 2,
    "pattern_zh": "在中国，{custom}的习俗已经延续了{time}，人们相信这样做能够{effect}。",
    "pattern_en": "In China the custom of {custom} has continued for {time}, and people believe that doing so can {effect}.",
    "slots": {
      "custom": {
        "zh": [
          "走亲访友",
          "家人团聚",
          "互赠礼物",
          "登门拜年"
        ],
        "en": [
          "visiting relatives and friends",
          "family gatherings",
          "exchanging gifts",
          "paying New Year calls"
        ]
      },
      "time": {
        "zh": [
          "上千年",
          "几百年",
          "很长一段时间"
        ],
        "en": [
          "thousands of years",
          "hundreds of years",
          "a very long time"
        ]
      },
      "effect": {
        "zh": [
          "带来好运",
          "增进亲友之间的感情",
          "表达对亲人的思念"
        ],
        "en": [
          "bring good luck",
          "bring relatives and friends closer",
          "express their feelings for their loved ones"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "在中国",
        "en": [
          "In China"
        ],
        "weight": 8
      },
      {
        "zh": "已经延续了",
        "en": [
          "has continued for"
        ],
        "weight": 12
      },
      {
        "zh": "人们相信这样做能够",
        "en": [
          "people believe that doing so can"
        ],
        "weight": 14
      }
    ],
    "combination_count": 36,
    "role": "body",
    "sub": "习俗",
    "near": [
      "节庆",
      "饮食",
      "民俗活动"
    ]
  },
  {
    "id": "tpl-eco-01",
    "topic": "经济科技",
    "neutral": false,
    "difficulty": 2,
    "pattern_zh": "近年来，{technology}在中国迅速普及。它改变了人们{aspect}的方式，也带来了{impact}。",
    "pattern_en": "In recent years {technology} has become increasingly common in China. It has changed the way people {aspect}, and it has also brought about {impact}.",
    "slots": {
      "technology": {
        "zh": [
          "移动支付",
          "网上购物",
          "网约车",
          "在线教育",
          "智能家居技术",
          "无人配送"
        ],
        "en": [
          "mobile payment",
          "online shopping",
          "ride-hailing",
          "online education",
          "smart home technology",
          "unmanned delivery"
        ]
      },
      "aspect": {
        "zh": [
          "日常生活",
          "工作和学习",
          "社交"
        ],
        "en": [
          "live and work",
          "study and work",
          "socialise"
        ]
      },
      "impact": {
        "zh": [
          "许多便利",
          "更高的效率",
          "一些新的问题",
          "深刻的变化"
        ],
        "en": [
          "a lot of convenience",
          "greater efficiency",
          "some new problems",
          "profound changes"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "在中国迅速普及",
        "en": [
          "has become increasingly common in China"
        ],
        "weight": 16
      },
      {
        "zh": "改变了人们",
        "en": [
          "It has changed the way people"
        ],
        "weight": 14
      },
      {
        "zh": "也带来了",
        "en": [
          "has also brought about"
        ],
        "weight": 12
      }
    ],
    "combination_count": 72,
    "role": "open",
    "sub": "技术",
    "near": [
      "平台",
      "消费",
      "能源"
    ]
  },
  {
    "id": "tpl-eco-02",
    "topic": "经济科技",
    "neutral": true,
    "difficulty": 2,
    "pattern_zh": "如今，越来越多的年轻人愿意为{thing}付费，他们认为{value}比{other}更重要。",
    "pattern_en": "Today more and more young people are willing to pay for {thing}. In their view, {value} matters more than {other}.",
    "slots": {
      "thing": {
        "zh": [
          "健康和健身",
          "旅行和体验",
          "知识和课程",
          "手工制作的产品"
        ],
        "en": [
          "health and fitness",
          "travel and new experiences",
          "knowledge and courses",
          "handmade products"
        ]
      },
      "value": {
        "zh": [
          "实际体验",
          "使用感受",
          "生活品质"
        ],
        "en": [
          "the actual experience",
          "how a product feels to use",
          "quality of life"
        ]
      },
      "other": {
        "zh": [
          "价格",
          "品牌",
          "数量"
        ],
        "en": [
          "price",
          "brand names",
          "quantity"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "越来越多的年轻人愿意为",
        "en": [
          "More and more young people are willing to pay for"
        ],
        "weight": 16
      },
      {
        "zh": "他们认为",
        "en": [
          "In their view"
        ],
        "weight": 10
      },
      {
        "zh": "更重要",
        "en": [
          "matters more than"
        ],
        "weight": 10
      }
    ],
    "combination_count": 36,
    "role": "body",
    "sub": "消费",
    "near": [
      "技术",
      "平台"
    ]
  },
  {
    "id": "tpl-edu-01",
    "topic": "教育校园",
    "neutral": false,
    "difficulty": 3,
    "pattern_zh": "在{stage}阶段，学生需要{task}，这不仅能{benefit}，也有助于培养{quality}。",
    "pattern_en": "At the {stage} stage, students need to {task}, which not only {benefit} but also helps them develop {quality}.",
    "slots": {
      "stage": {
        "zh": [
          "中学",
          "大学本科",
          "研究生"
        ],
        "en": [
          "secondary school",
          "undergraduate",
          "postgraduate"
        ]
      },
      "task": {
        "zh": [
          "完成大量的阅读和写作任务",
          "参与小组项目和课堂讨论",
          "独立完成一项研究"
        ],
        "en": [
          "complete a large amount of reading and writing",
          "take part in group projects and class discussions",
          "carry out a piece of research on their own"
        ]
      },
      "benefit": {
        "zh": [
          "提高学习效率",
          "拓展知识面",
          "提升综合能力"
        ],
        "en": [
          "improves their learning efficiency",
          "broadens their knowledge",
          "improves their overall abilities"
        ]
      },
      "quality": {
        "zh": [
          "独立思考的能力",
          "团队合作精神",
          "时间管理能力",
          "解决问题的能力"
        ],
        "en": [
          "the ability to think independently",
          "a spirit of teamwork",
          "time-management skills",
          "problem-solving skills"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "学生需要",
        "en": [
          "students need to"
        ],
        "weight": 10
      },
      {
        "zh": "这不仅能",
        "en": [
          "which not only"
        ],
        "weight": 10
      },
      {
        "zh": "也有助于培养",
        "en": [
          "also helps them develop"
        ],
        "weight": 12
      }
    ],
    "combination_count": 108,
    "role": "open",
    "sub": "学业",
    "near": [
      "校园资源",
      "实践",
      "在线"
    ]
  },
  {
    "id": "tpl-edu-02",
    "topic": "教育校园",
    "neutral": false,
    "difficulty": 2,
    "pattern_zh": "很多高校为{group}提供了{resource}，这让他们{result}。",
    "pattern_en": "Many universities provide {group} with {resource}, which enables them to {result}.",
    "slots": {
      "group": {
        "zh": [
          "本科生",
          "研究生",
          "留学生",
          "低年级学生"
        ],
        "en": [
          "undergraduates",
          "postgraduate students",
          "international students",
          "first-year students"
        ]
      },
      "resource": {
        "zh": [
          "免费的学习辅导",
          "丰富的电子资源",
          "专业的心理咨询",
          "充足的实验设备"
        ],
        "en": [
          "free academic tutoring",
          "rich electronic resources",
          "professional psychological counselling",
          "sufficient laboratory equipment"
        ]
      },
      "result": {
        "zh": [
          "更顺利地完成学业",
          "更好地利用学校资源",
          "更有信心面对学习中的困难",
          "取得更好的学习成绩"
        ],
        "en": [
          "complete their studies more smoothly",
          "make better use of university resources",
          "face difficulties in their studies with more confidence",
          "achieve better academic results"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "很多高校为",
        "en": [
          "Many universities provide"
        ],
        "weight": 10
      },
      {
        "zh": "这让他们",
        "en": [
          "which enables them to"
        ],
        "weight": 14
      }
    ],
    "combination_count": 64,
    "role": "open",
    "sub": "校园资源",
    "near": [
      "学业",
      "在线",
      "实践"
    ]
  },
  {
    "id": "tpl-soc-01",
    "topic": "社会民生",
    "neutral": true,
    "difficulty": 3,
    "pattern_zh": "随着{trend}，越来越多的城市开始{measure}，以使{target}。",
    "pattern_en": "As {trend}, more and more cities have begun to {measure} so as to {target}.",
    "slots": {
      "trend": {
        "zh": [
          "人口不断向大城市集中",
          "居民对生活品质的要求提高",
          "城市人口持续增加"
        ],
        "en": [
          "population keeps moving into big cities",
          "residents demand a better quality of life",
          "the urban population keeps growing"
        ]
      },
      "measure": {
        "zh": [
          "建设更多的公园和绿道",
          "改善公共交通系统",
          "推广垃圾分类",
          "提供更多的社区服务"
        ],
        "en": [
          "build more parks and greenways",
          "improve public transport systems",
          "promote waste sorting",
          "provide more community services"
        ]
      },
      "target": {
        "zh": [
          "居民的生活更加便利",
          "城市的环境更加宜居",
          "公共资源得到更合理的利用"
        ],
        "en": [
          "make residents' lives more convenient",
          "make cities more liveable",
          "ensure that public resources are used more reasonably"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "随着",
        "en": [
          "As"
        ],
        "weight": 8
      },
      {
        "zh": "越来越多的城市开始",
        "en": [
          "more and more cities have begun to"
        ],
        "weight": 16
      },
      {
        "zh": "以使",
        "en": [
          "so as to"
        ],
        "weight": 10
      }
    ],
    "combination_count": 36,
    "role": "open",
    "sub": "城市治理",
    "near": [
      "社区服务",
      "绿色生活",
      "养老"
    ]
  },
  {
    "id": "tpl-soc-02",
    "topic": "社会民生",
    "neutral": true,
    "difficulty": 2,
    "pattern_zh": "{place}设立了{service}，居民可以在这里{activity}。",
    "pattern_en": "{place} {service} has been set up, where residents can {activity}.",
    "slots": {
      "place": {
        "zh": [
          "在社区里",
          "在街道服务中心",
          "在居民小区门口"
        ],
        "en": [
          "In the community,",
          "At the street service centre,",
          "At the entrance of residential areas,"
        ]
      },
      "service": {
        "zh": [
          "便民服务站",
          "社区服务点",
          "居民服务站"
        ],
        "en": [
          "a service station",
          "a community service point",
          "a residents' service station"
        ]
      },
      "activity": {
        "zh": [
          "办理各种日常事务",
          "咨询相关的政策和手续",
          "获得日常的帮助和建议"
        ],
        "en": [
          "handle all kinds of daily business",
          "ask about relevant policies and procedures",
          "get help and advice on daily matters"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "设立了",
        "en": [
          "has been set up"
        ],
        "weight": 12
      },
      {
        "zh": "居民可以在这里",
        "en": [
          "where residents can"
        ],
        "weight": 10
      }
    ],
    "combination_count": 27,
    "role": "body",
    "sub": "社区服务",
    "near": [
      "养老",
      "城市治理",
      "健康",
      "绿色生活"
    ]
  },
  {
    "id": "tpl-trv-01",
    "topic": "地理旅游",
    "neutral": false,
    "difficulty": 2,
    "pattern_zh": "在{location}，游客可以{activity}，当地的自然风光和民俗文化{comment}，交通也十分便利。",
    "pattern_en": "In {location}, visitors can {activity}; the local natural scenery and folk culture {comment}, and transport is convenient.",
    "slots": {
      "location": {
        "zh": [
          "广西的漓江两岸",
          "云南的古城",
          "山东的海滨城市",
          "甘肃的沙漠边缘",
          "浙江的江南水乡",
          "湖南的山区"
        ],
        "en": [
          "the Li River area in Guangxi",
          "ancient towns in Yunnan",
          "coastal cities in Shandong",
          "the desert edge in Gansu",
          "water towns in Zhejiang",
          "mountain areas in Hunan"
        ]
      },
      "activity": {
        "zh": [
          "游览当地的主要景点",
          "品尝当地小吃",
          "了解当地的历史",
          "参加当地的民俗活动",
          "拍摄照片留念"
        ],
        "en": [
          "visit the main local attractions",
          "taste local snacks",
          "learn about local history",
          "join local folk activities",
          "take photos to remember the trip"
        ]
      },
      "comment": {
        "zh": [
          "保存得相当完好",
          "正受到越来越多的关注",
          "得到了较好的保护"
        ],
        "en": [
          "are well preserved",
          "are attracting more and more attention",
          "have been fairly well protected"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "游客可以",
        "en": [
          "visitors can"
        ],
        "weight": 10
      },
      {
        "zh": "自然风光和民俗文化",
        "en": [
          "natural scenery and folk culture"
        ],
        "weight": 16
      },
      {
        "zh": "交通也十分便利",
        "en": [
          "transport is convenient"
        ],
        "weight": 10
      }
    ],
    "combination_count": 90,
    "role": "body",
    "sub": "景点",
    "near": [
      "乡村旅游",
      "出行",
      "遗产",
      "城市游"
    ]
  },
  {
    "id": "tpl-trv-02",
    "topic": "地理旅游",
    "neutral": true,
    "difficulty": 2,
    "pattern_zh": "如今，越来越多的{group}选择{way}出行，因为这种方式{advantage}。",
    "pattern_en": "Today more and more {group} choose to travel {way}, because this way of travelling {advantage}.",
    "slots": {
      "group": {
        "zh": [
          "年轻人",
          "退休老人",
          "家庭",
          "大学生"
        ],
        "en": [
          "young people",
          "retired people",
          "families",
          "college students"
        ]
      },
      "way": {
        "zh": [
          "乘坐高铁",
          "自驾",
          "骑行",
          "徒步"
        ],
        "en": [
          "by high-speed rail",
          "by car",
          "by bike",
          "on foot"
        ]
      },
      "advantage": {
        "zh": [
          "更加省时，也更加舒适",
          "可以自由安排行程",
          "更加经济，也更加环保",
          "能更深入地接触当地生活"
        ],
        "en": [
          "saves time and is more comfortable",
          "allows them to plan the trip freely",
          "costs less and is more environmentally friendly",
          "lets them get closer to local life"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "如今",
        "en": [
          "Today"
        ],
        "weight": 8
      },
      {
        "zh": "选择",
        "en": [
          "choose to travel"
        ],
        "weight": 10
      },
      {
        "zh": "因为这种方式",
        "en": [
          "because this way of travelling"
        ],
        "weight": 14
      }
    ],
    "combination_count": 64,
    "role": "body",
    "sub": "出行",
    "near": [
      "景点",
      "乡村旅游",
      "城市游",
      "遗产"
    ]
  },
  {
    "id": "tpl-his-03",
    "topic": "历史文化",
    "neutral": false,
    "difficulty": 2,
    "pattern_zh": "{museum}收藏了大量珍贵文物，其中不少已经有{duration}的历史。近年来，参观博物馆的观众明显增多，人们在这里能够{activity}。",
    "pattern_en": "{museum} has a large collection of precious cultural relics, many of which are already {duration} old. In recent years the number of museum visitors has risen noticeably, and people can {activity} here.",
    "slots": {
      "museum": {
        "zh": [
          "故宫博物院",
          "陕西历史博物馆",
          "南京博物院",
          "上海博物馆",
          "湖南省博物馆"
        ],
        "en": [
          "The Palace Museum",
          "The Shaanxi History Museum",
          "The Nanjing Museum",
          "The Shanghai Museum",
          "The Hunan Provincial Museum"
        ]
      },
      "duration": {
        "zh": [
          "数百年",
          "上千年",
          "两千多年",
          "三千多年"
        ],
        "en": [
          "hundreds of years",
          "over a thousand years",
          "more than two thousand years",
          "over three thousand years"
        ]
      },
      "activity": {
        "zh": [
          "了解古代的生活方式",
          "欣赏精美的艺术品",
          "感受传统文化的魅力",
          "系统地学习历史知识"
        ],
        "en": [
          "learn about the way people lived in ancient times",
          "appreciate fine works of art",
          "feel the charm of traditional culture",
          "study history in a systematic way"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "收藏了大量珍贵文物",
        "en": [
          "has a large collection of precious cultural relics"
        ],
        "weight": 14
      },
      {
        "zh": "其中不少已经有",
        "en": [
          "many of which are already"
        ],
        "weight": 12
      },
      {
        "zh": "参观博物馆的观众明显增多",
        "en": [
          "the number of museum visitors has risen noticeably"
        ],
        "weight": 14
      }
    ],
    "combination_count": 80,
    "role": "open",
    "sub": "文物",
    "near": [
      "古迹",
      "技艺",
      "文字",
      "思想"
    ]
  },
  {
    "id": "tpl-his-04",
    "topic": "历史文化",
    "neutral": false,
    "difficulty": 3,
    "pattern_zh": "{thinker}的思想在中国流传了{span}，对中国人的{aspect}产生了深远影响。今天，越来越多的人重新阅读这些经典，希望从中{goal}。",
    "pattern_en": "The ideas of {thinker} have been passed down in China for {span}, and have had a profound influence on Chinese people's {aspect}. Today more and more people are reading these classics again, hoping to {goal}.",
    "slots": {
      "thinker": {
        "zh": [
          "孔子",
          "老子",
          "孟子",
          "墨子"
        ],
        "en": [
          "Confucius",
          "Laozi",
          "Mencius",
          "Mozi"
        ]
      },
      "span": {
        "zh": [
          "两千多年",
          "上千年",
          "几百年"
        ],
        "en": [
          "more than two thousand years",
          "over a thousand years",
          "hundreds of years"
        ]
      },
      "aspect": {
        "zh": [
          "价值观念",
          "家庭生活",
          "教育方式",
          "处世方式"
        ],
        "en": [
          "values",
          "family life",
          "approach to education",
          "way of treating one another"
        ]
      },
      "goal": {
        "zh": [
          "获得生活的智慧",
          "找到解决问题的办法",
          "更好地理解传统文化"
        ],
        "en": [
          "gain wisdom for life",
          "find solutions to their problems",
          "better understand traditional culture"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "在中国流传了",
        "en": [
          "have been passed down in China for"
        ],
        "weight": 14
      },
      {
        "zh": "产生了深远影响",
        "en": [
          "had a profound influence"
        ],
        "weight": 14
      },
      {
        "zh": "越来越多的人重新阅读这些经典",
        "en": [
          "more and more people are reading these classics again"
        ],
        "weight": 14
      }
    ],
    "combination_count": 144,
    "role": "body",
    "sub": "思想",
    "near": [
      "文字"
    ]
  },
  {
    "id": "tpl-his-05",
    "topic": "历史文化",
    "neutral": false,
    "difficulty": 2,
    "pattern_zh": "汉字是世界上最古老的文字之一，经过{change}，逐渐形成了今天的形态。如今，{group}仍然坚持练习书法，因为这项传统艺术能够{benefit}。",
    "pattern_en": "Chinese characters are one of the oldest writing systems in the world. After {change}, they gradually took the form we know today. Today {group} still keep practising calligraphy, because this traditional art can {benefit}.",
    "slots": {
      "change": {
        "zh": [
          "数千年的演变",
          "多次简化",
          "不断的调整"
        ],
        "en": [
          "thousands of years of evolution",
          "repeated simplification",
          "constant adjustment"
        ]
      },
      "group": {
        "zh": [
          "许多中小学生",
          "不少大学生",
          "一些退休老人",
          "年轻的书法爱好者"
        ],
        "en": [
          "many primary and secondary school students",
          "a number of university students",
          "some retired people",
          "young calligraphy lovers"
        ]
      },
      "benefit": {
        "zh": [
          "培养耐心和专注",
          "让人心情平静",
          "提高审美能力"
        ],
        "en": [
          "develop patience and concentration",
          "calm the mind",
          "improve their sense of beauty"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "世界上最古老的文字之一",
        "en": [
          "one of the oldest writing systems in the world"
        ],
        "weight": 14
      },
      {
        "zh": "逐渐形成了今天的形态",
        "en": [
          "gradually took the form we know today"
        ],
        "weight": 12
      },
      {
        "zh": "仍然坚持练习书法",
        "en": [
          "still keep practising calligraphy"
        ],
        "weight": 12
      },
      {
        "zh": "这项传统艺术能够",
        "en": [
          "this traditional art can"
        ],
        "weight": 10
      }
    ],
    "combination_count": 36,
    "role": "close",
    "sub": "文字",
    "near": [
      "思想",
      "文物",
      "技艺",
      "古迹"
    ]
  },
  {
    "id": "tpl-fes-03",
    "topic": "传统节俗",
    "neutral": false,
    "difficulty": 2,
    "pattern_zh": "人们习惯在节日里吃{food}，这种食物象征着{symbol}。{reason}，因此它至今仍是节日餐桌上不可缺少的一部分。",
    "pattern_en": "People traditionally eat {food} during festivals, and this food symbolises {symbol}. {reason}, so it remains an indispensable part of the festival table today.",
    "slots": {
      "food": {
        "zh": [
          "家常菜",
          "糕点",
          "当地特产",
          "点心"
        ],
        "en": [
          "home-style dishes",
          "pastries",
          "local specialities",
          "snacks"
        ]
      },
      "symbol": {
        "zh": [
          "团圆和好运",
          "家庭团聚",
          "对健康平安的祝愿"
        ],
        "en": [
          "reunion and good luck",
          "family reunion",
          "wishes for health and peace"
        ]
      },
      "reason": {
        "zh": [
          "它的做法简单，味道也很受欢迎",
          "它寄托了人们对美好生活的期待",
          "它在许多地方都能见到，价格也不贵"
        ],
        "en": [
          "It is easy to make and widely enjoyed",
          "It carries people's hope for a better life",
          "It can be found in many places and does not cost much"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "在节日里吃",
        "en": [
          "traditionally eat"
        ],
        "weight": 10
      },
      {
        "zh": "这种食物象征着",
        "en": [
          "this food symbolises"
        ],
        "weight": 12
      },
      {
        "zh": "至今仍是节日餐桌上不可缺少的一部分",
        "en": [
          "remains an indispensable part of the festival table today"
        ],
        "weight": 14
      }
    ],
    "combination_count": 36,
    "role": "body",
    "sub": "饮食",
    "near": [
      "节庆",
      "习俗",
      "民俗活动"
    ]
  },
  {
    "id": "tpl-fes-04",
    "topic": "传统节俗",
    "neutral": false,
    "difficulty": 2,
    "pattern_zh": "每年春节前后，数以亿计的人会从工作地返回家乡，这段时期被称为“春运”。为了{goal}，许多人{action}，{detail}。",
    "pattern_en": "Every year around the Spring Festival, hundreds of millions of people travel from where they work back to their hometowns in what is known as chunyun. To {goal}, many of them {action}, and {detail}.",
    "slots": {
      "goal": {
        "zh": [
          "陪父母过个年",
          "看看许久未见的亲戚",
          "赶回家吃一顿年夜饭"
        ],
        "en": [
          "spend the new year with their parents",
          "see relatives they have not met for long",
          "get home for the new year's eve dinner"
        ]
      },
      "action": {
        "zh": [
          "选择自驾或者拼车回家",
          "提前一个月就开始抢票",
          "坐十几个小时的硬座"
        ],
        "en": [
          "choose to drive or share a car home",
          "start trying to get tickets a month in advance",
          "sit up for a dozen hours on a hard seat"
        ]
      },
      "detail": {
        "zh": [
          "有些人要转三四次车才能到家",
          "行李里装满了给家人的礼物",
          "路上再累也觉得值得"
        ],
        "en": [
          "some of them have to change trains three or four times to get home",
          "their luggage is full of gifts for the family",
          "they feel the journey is worth it however tiring it is"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "数以亿计的人",
        "en": [
          "hundreds of millions of people"
        ],
        "weight": 12
      },
      {
        "zh": "被称为",
        "en": [
          "known as"
        ],
        "weight": 8
      },
      {
        "zh": "从工作地返回家乡",
        "en": [
          "travel from where they work back to their hometowns"
        ],
        "weight": 10
      }
    ],
    "combination_count": 27,
    "role": "open",
    "sub": "出行",
    "near": [
      "节庆",
      "民俗活动",
      "习俗"
    ]
  },
  {
    "id": "tpl-fes-05",
    "topic": "传统节俗",
    "neutral": false,
    "difficulty": 2,
    "pattern_zh": "每到节日，许多地方会举办{event}，人们可以看到{performance}等传统表演。这些活动不仅{benefit}，也让年轻人更了解自己的文化。",
    "pattern_en": "During festivals, many places hold {event}, where people can watch traditional performances such as {performance}. These activities not only {benefit} but also help young people understand their own culture better.",
    "slots": {
      "event": {
        "zh": [
          "庙会",
          "灯会",
          "民俗文化节"
        ],
        "en": [
          "temple fairs",
          "lantern fairs",
          "folk culture festivals"
        ]
      },
      "performance": {
        "zh": [
          "舞龙舞狮",
          "地方戏曲",
          "皮影戏和杂技",
          "民间音乐和舞蹈"
        ],
        "en": [
          "dragon and lion dances",
          "local operas",
          "shadow puppetry and acrobatics",
          "folk music and dance"
        ]
      },
      "benefit": {
        "zh": [
          "增添了节日的热闹气氛",
          "为当地带来了大量游客",
          "为传统技艺提供了展示的机会"
        ],
        "en": [
          "add to the festive atmosphere",
          "bring a large number of tourists to the area",
          "give traditional skills a chance to be shown"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "许多地方会举办",
        "en": [
          "many places hold"
        ],
        "weight": 12
      },
      {
        "zh": "这些活动不仅",
        "en": [
          "These activities not only"
        ],
        "weight": 10
      },
      {
        "zh": "也让年轻人更了解自己的文化",
        "en": [
          "but also help young people understand their own culture better"
        ],
        "weight": 14
      }
    ],
    "combination_count": 36,
    "role": "close",
    "sub": "民俗活动",
    "near": [
      "节庆",
      "习俗"
    ]
  },
  {
    "id": "tpl-eco-03",
    "topic": "经济科技",
    "neutral": false,
    "difficulty": 2,
    "pattern_zh": "随着{platform}的发展，越来越多的人开始{behavior}。这种变化不仅{effect}，也让{group}获得了新的机会。",
    "pattern_en": "With the development of {platform}, more and more people have begun to {behavior}. This change not only {effect} but also gives {group} new opportunities.",
    "slots": {
      "platform": {
        "zh": [
          "直播电商",
          "短视频平台",
          "社区团购",
          "跨境电商"
        ],
        "en": [
          "live-stream shopping",
          "short-video platforms",
          "group buying in communities",
          "cross-border e-commerce"
        ]
      },
      "behavior": {
        "zh": [
          "在手机上购买日常用品",
          "通过视频了解商品再下单",
          "在网上比较价格后再决定"
        ],
        "en": [
          "buy daily goods on their phones",
          "learn about products from videos before ordering",
          "compare prices online before deciding"
        ]
      },
      "effect": {
        "zh": [
          "节省了不少时间",
          "改变了传统的购物方式",
          "让消费变得更加透明"
        ],
        "en": [
          "saves them a lot of time",
          "changes the traditional way of shopping",
          "makes consumption more transparent"
        ]
      },
      "group": {
        "zh": [
          "小城市的消费者",
          "农村地区的农户",
          "刚起步的小商家"
        ],
        "en": [
          "consumers in smaller cities",
          "farmers in rural areas",
          "small businesses that have just started"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "越来越多的人开始",
        "en": [
          "more and more people have begun to"
        ],
        "weight": 14
      },
      {
        "zh": "这种变化不仅",
        "en": [
          "This change not only"
        ],
        "weight": 10
      },
      {
        "zh": "获得了新的机会",
        "en": [
          "new opportunities"
        ],
        "weight": 12
      }
    ],
    "combination_count": 108,
    "role": "open",
    "sub": "平台",
    "near": [
      "技术",
      "消费",
      "创业"
    ]
  },
  {
    "id": "tpl-eco-04",
    "topic": "经济科技",
    "neutral": false,
    "difficulty": 2,
    "pattern_zh": "为了减少污染，中国正在大力发展{sector}。如今，{place}已经可以看到大量相关设施，{result}。",
    "pattern_en": "In order to reduce pollution, China is making great efforts to develop {sector}. Today large numbers of related facilities can already be seen {place}, and {result}.",
    "slots": {
      "sector": {
        "zh": [
          "新能源汽车",
          "太阳能发电",
          "风力发电",
          "绿色建筑"
        ],
        "en": [
          "new energy vehicles",
          "solar power generation",
          "wind power",
          "green buildings"
        ]
      },
      "place": {
        "zh": [
          "在城市的主干道旁",
          "在西北的广阔地区",
          "在新建的住宅区"
        ],
        "en": [
          "along main roads in cities",
          "in the vast areas of northwest China",
          "in newly built residential areas"
        ]
      },
      "result": {
        "zh": [
          "空气质量也有了明显改善",
          "相关产业提供了大量就业岗位",
          "绿色出行变得更加方便"
        ],
        "en": [
          "air quality has improved noticeably",
          "related industries have created many jobs",
          "green travel has become much more convenient"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "为了减少污染",
        "en": [
          "In order to reduce pollution"
        ],
        "weight": 10
      },
      {
        "zh": "正在大力发展",
        "en": [
          "is making great efforts to develop"
        ],
        "weight": 14
      },
      {
        "zh": "已经可以看到大量相关设施",
        "en": [
          "large numbers of related facilities can already be seen"
        ],
        "weight": 14
      }
    ],
    "combination_count": 36,
    "role": "close",
    "sub": "能源",
    "near": [
      "技术",
      "消费",
      "平台"
    ]
  },
  {
    "id": "tpl-eco-05",
    "topic": "经济科技",
    "neutral": false,
    "difficulty": 3,
    "pattern_zh": "{group}投身创业，他们希望用{means}解决身边的实际问题。虽然创业面临{risk}，但成功者往往能带动当地经济的发展。",
    "pattern_en": "{group} have started their own businesses, hoping to solve real problems around them with {means}. Although start-ups face {risk}, those that succeed often help drive the local economy.",
    "slots": {
      "group": {
        "zh": [
          "越来越多的大学生",
          "一些有经验的工程师",
          "不少返乡青年"
        ],
        "en": [
          "More and more university students",
          "Some experienced engineers",
          "A number of young people returning to their hometowns"
        ]
      },
      "means": {
        "zh": [
          "新的技术和想法",
          "互联网平台",
          "传统手艺的改良"
        ],
        "en": [
          "new technologies and ideas",
          "online platforms",
          "improvements to traditional crafts"
        ]
      },
      "risk": {
        "zh": [
          "资金不足和市场竞争",
          "经验不足带来的失误",
          "长时间的不确定"
        ],
        "en": [
          "funding shortages and market competition",
          "mistakes caused by a lack of experience",
          "long periods of uncertainty"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "投身创业",
        "en": [
          "have started their own businesses"
        ],
        "weight": 12
      },
      {
        "zh": "解决身边的实际问题",
        "en": [
          "solve real problems around them"
        ],
        "weight": 14
      },
      {
        "zh": "但成功者往往能带动当地经济的发展",
        "en": [
          "those that succeed often help drive the local economy"
        ],
        "weight": 14
      }
    ],
    "combination_count": 27,
    "role": "close",
    "sub": "创业",
    "near": [
      "平台",
      "消费"
    ]
  },
  {
    "id": "tpl-edu-03",
    "topic": "教育校园",
    "neutral": false,
    "difficulty": 2,
    "pattern_zh": "随着在线课程平台的出现，学生可以{action}。这种方式特别适合{group}，但{problem}仍然是需要解决的问题。",
    "pattern_en": "With the rise of online course platforms, students can {action}. This way of learning suits {group} particularly well, but {problem} is still a problem that needs to be solved.",
    "slots": {
      "action": {
        "zh": [
          "随时随地学习自己喜欢的课程",
          "反复观看没有听懂的讲解",
          "与不同地区的老师交流"
        ],
        "en": [
          "study the courses they like anytime and anywhere",
          "watch explanations they did not understand again and again",
          "communicate with teachers from different regions"
        ]
      },
      "group": {
        "zh": [
          "时间紧张的在职人员",
          "地处偏远的学生",
          "想补充专业知识的大学生"
        ],
        "en": [
          "working people with little spare time",
          "students living in remote areas",
          "university students who want to broaden their knowledge"
        ]
      },
      "problem": {
        "zh": [
          "缺少面对面的交流",
          "自控能力不足",
          "课程质量参差不齐"
        ],
        "en": [
          "the lack of face-to-face communication",
          "students' weak self-control",
          "the uneven quality of the courses"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "随着在线课程平台的出现",
        "en": [
          "With the rise of online course platforms"
        ],
        "weight": 14
      },
      {
        "zh": "学生可以",
        "en": [
          "students can"
        ],
        "weight": 8
      },
      {
        "zh": "这种方式特别适合",
        "en": [
          "This way of learning suits"
        ],
        "weight": 12
      },
      {
        "zh": "仍然是需要解决的问题",
        "en": [
          "is still a problem that needs to be solved"
        ],
        "weight": 12
      }
    ],
    "combination_count": 27,
    "role": "open",
    "sub": "在线",
    "near": [
      "学业",
      "校园资源",
      "实践"
    ]
  },
  {
    "id": "tpl-edu-04",
    "topic": "教育校园",
    "neutral": false,
    "difficulty": 2,
    "pattern_zh": "除了课堂学习，{group}还应当参加{activity}。这些经历能够{benefit}，对未来求职很有帮助。",
    "pattern_en": "Besides classroom study, {group} should also take part in {activity}. Such experiences can {benefit} and are very helpful for future job hunting.",
    "slots": {
      "group": {
        "zh": [
          "学生",
          "在校学生",
          "年轻人"
        ],
        "en": [
          "students",
          "students at school",
          "young people"
        ]
      },
      "activity": {
        "zh": [
          "社会实践和志愿服务",
          "学校社团组织的活动",
          "与专业相关的实习"
        ],
        "en": [
          "social practice and voluntary work",
          "activities organised by student clubs",
          "internships related to their major"
        ]
      },
      "benefit": {
        "zh": [
          "锻炼他们的沟通能力",
          "让他们更早了解社会",
          "帮助他们发现自己的兴趣所在"
        ],
        "en": [
          "strengthen their communication skills",
          "help them understand society earlier",
          "help them discover what they are really interested in"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "除了课堂学习",
        "en": [
          "Besides classroom study"
        ],
        "weight": 10
      },
      {
        "zh": "还应当参加",
        "en": [
          "should also take part in"
        ],
        "weight": 12
      },
      {
        "zh": "对未来求职很有帮助",
        "en": [
          "are very helpful for future job hunting"
        ],
        "weight": 12
      }
    ],
    "combination_count": 27,
    "role": "body",
    "sub": "实践",
    "near": [
      "学业",
      "校园资源",
      "在线"
    ]
  },
  {
    "id": "tpl-edu-05",
    "topic": "教育校园",
    "neutral": false,
    "difficulty": 3,
    "pattern_zh": "近年来，{measure}，以缩小城乡教育的差距。这些举措让{group}能够{result}。",
    "pattern_en": "In recent years, {measure} in order to narrow the gap between urban and rural education. These measures have enabled {group} to {result}.",
    "slots": {
      "measure": {
        "zh": [
          "许多城市学校与乡村学校结成帮扶对子",
          "大量教师到乡村支教",
          "政府投入资金改善乡村学校的条件",
          "优质课程通过网络共享到乡村"
        ],
        "en": [
          "many urban schools have paired up with rural schools",
          "a large number of teachers have gone to teach in the countryside",
          "the government has invested in improving rural schools",
          "good courses are shared with rural areas online"
        ]
      },
      "group": {
        "zh": [
          "乡村学生",
          "偏远地区的孩子",
          "乡村教师"
        ],
        "en": [
          "students in rural areas",
          "children in remote areas",
          "teachers working in the countryside"
        ]
      },
      "result": {
        "zh": [
          "享受到更好的教育资源",
          "接触到更丰富的课程",
          "获得更多的培训机会"
        ],
        "en": [
          "enjoy better educational resources",
          "access a wider range of courses",
          "get more training opportunities"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "近年来",
        "en": [
          "In recent years"
        ],
        "weight": 8
      },
      {
        "zh": "以缩小城乡教育的差距",
        "en": [
          "in order to narrow the gap between urban and rural education"
        ],
        "weight": 14
      },
      {
        "zh": "这些举措让",
        "en": [
          "These measures have enabled"
        ],
        "weight": 12
      }
    ],
    "combination_count": 36,
    "role": "close",
    "sub": "公平",
    "near": [
      "在线",
      "校园资源",
      "学业"
    ]
  },
  {
    "id": "tpl-soc-03",
    "topic": "社会民生",
    "neutral": false,
    "difficulty": 3,
    "pattern_zh": "随着人口老龄化的加深，{subject}面临着{challenge}。为此，一些城市开始{measure}。",
    "pattern_en": "As the population ages, {subject} are facing {challenge}. To deal with this, some cities have begun to {measure}.",
    "slots": {
      "subject": {
        "zh": [
          "许多家庭",
          "社区服务系统",
          "各类养老机构"
        ],
        "en": [
          "many families",
          "community service systems",
          "various care facilities"
        ]
      },
      "challenge": {
        "zh": [
          "越来越大的照护压力",
          "专业人员不足的问题",
          "服务需求不断增加的问题"
        ],
        "en": [
          "growing pressure of care",
          "a shortage of professional staff",
          "the growing demand for services"
        ]
      },
      "measure": {
        "zh": [
          "建设更多的社区养老中心",
          "培训专业的护理人员",
          "为老人提供上门服务"
        ],
        "en": [
          "build more community care centres",
          "train professional care workers",
          "provide door-to-door services for the elderly"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "随着人口老龄化的加深",
        "en": [
          "As the population ages"
        ],
        "weight": 14
      },
      {
        "zh": "面临着",
        "en": [
          "are facing"
        ],
        "weight": 8
      },
      {
        "zh": "为此，一些城市开始",
        "en": [
          "To deal with this, some cities have begun to"
        ],
        "weight": 14
      }
    ],
    "combination_count": 27,
    "role": "open",
    "sub": "养老",
    "near": [
      "社区服务",
      "健康",
      "城市治理"
    ]
  },
  {
    "id": "tpl-soc-04",
    "topic": "社会民生",
    "neutral": false,
    "difficulty": 2,
    "pattern_zh": "在{place}，越来越多的居民选择{habit}。在他们看来，这样做既能{benefit}，也能为环境保护出一份力。",
    "pattern_en": "In {place} more and more residents choose to {habit}. In their view, doing so can both {benefit} and contribute to environmental protection.",
    "slots": {
      "place": {
        "zh": [
          "大城市",
          "一些中小城市",
          "乡村地区",
          "新建的社区"
        ],
        "en": [
          "large cities",
          "some small and medium-sized cities",
          "rural areas",
          "newly built communities"
        ]
      },
      "habit": {
        "zh": [
          "乘坐公共交通出行",
          "自带购物袋和餐具",
          "把旧物重新利用",
          "购买节能家电"
        ],
        "en": [
          "use public transport",
          "bring their own shopping bags and tableware",
          "reuse old things",
          "buy energy-saving appliances"
        ]
      },
      "benefit": {
        "zh": [
          "节省日常开支",
          "减少资源的浪费",
          "降低生活的成本"
        ],
        "en": [
          "save on daily expenses",
          "reduce the waste of resources",
          "lower the cost of living"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "越来越多的居民选择",
        "en": [
          "more and more residents choose to"
        ],
        "weight": 14
      },
      {
        "zh": "在他们看来",
        "en": [
          "In their view"
        ],
        "weight": 10
      },
      {
        "zh": "也能为环境保护出一份力",
        "en": [
          "contribute to environmental protection"
        ],
        "weight": 12
      }
    ],
    "combination_count": 48,
    "role": "body",
    "sub": "绿色生活",
    "near": [
      "城市治理",
      "健康",
      "社区服务"
    ]
  },
  {
    "id": "tpl-soc-05",
    "topic": "社会民生",
    "neutral": false,
    "difficulty": 2,
    "pattern_zh": "为了保持健康，{group}开始{action}。专家提醒，除了运动，{advice}同样重要。",
    "pattern_en": "To stay healthy, {group} have begun to {action}. Experts point out that besides exercise, {advice} is equally important.",
    "slots": {
      "group": {
        "zh": [
          "很多上班族",
          "中老年人",
          "年轻人"
        ],
        "en": [
          "many office workers",
          "middle-aged and older people",
          "young people"
        ]
      },
      "action": {
        "zh": [
          "每天坚持锻炼",
          "参加健身课程",
          "利用周末参加户外运动",
          "在社区里跑步和打球"
        ],
        "en": [
          "keep exercising every day",
          "take fitness classes",
          "take part in outdoor sports at weekends",
          "run and play ball games in their community"
        ]
      },
      "advice": {
        "zh": [
          "合理的饮食",
          "充足的睡眠",
          "规律的作息"
        ],
        "en": [
          "a balanced diet",
          "enough sleep",
          "a regular daily routine"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "为了保持健康",
        "en": [
          "To stay healthy"
        ],
        "weight": 10
      },
      {
        "zh": "专家提醒",
        "en": [
          "Experts point out"
        ],
        "weight": 10
      },
      {
        "zh": "同样重要",
        "en": [
          "is equally important"
        ],
        "weight": 10
      }
    ],
    "combination_count": 36,
    "role": "close",
    "sub": "健康",
    "near": [
      "绿色生活",
      "社区服务",
      "养老"
    ]
  },
  {
    "id": "tpl-trv-03",
    "topic": "地理旅游",
    "neutral": false,
    "difficulty": 2,
    "pattern_zh": "近年来，每逢{season}，{destination}都会迎来大量游客。人们在那里可以{activity}，还可以住在由老房子改造的民宿里。",
    "pattern_en": "In recent years {destination} have received a large number of visitors during {season}. There people can {activity}, and they can also stay in guesthouses converted from old houses.",
    "slots": {
      "season": {
        "zh": [
          "周末",
          "长假",
          "暑假",
          "春天"
        ],
        "en": [
          "weekends",
          "long holidays",
          "the summer vacation",
          "spring"
        ]
      },
      "destination": {
        "zh": [
          "乡村地区",
          "山区的古村落",
          "城市周边的农家乐"
        ],
        "en": [
          "rural areas",
          "ancient villages in the mountains",
          "farm stays around cities"
        ]
      },
      "activity": {
        "zh": [
          "体验农事活动",
          "品尝当地的农家菜",
          "参与采摘和手工艺制作",
          "沿着田间小路散步"
        ],
        "en": [
          "try their hand at farming",
          "taste local home-style food",
          "join fruit picking and craft making",
          "walk along the paths between fields"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "都会迎来大量游客",
        "en": [
          "have received a large number of visitors"
        ],
        "weight": 14
      },
      {
        "zh": "人们在那里可以",
        "en": [
          "There people can"
        ],
        "weight": 10
      },
      {
        "zh": "由老房子改造的民宿",
        "en": [
          "guesthouses converted from old houses"
        ],
        "weight": 14
      }
    ],
    "combination_count": 48,
    "role": "open",
    "sub": "乡村旅游",
    "near": [
      "景点",
      "出行",
      "遗产"
    ]
  },
  {
    "id": "tpl-trv-04",
    "topic": "地理旅游",
    "neutral": false,
    "difficulty": 3,
    "pattern_zh": "{site}被列入世界遗产名录，吸引了来自世界各地的游客。为了保护这些资源，当地政府{measure}，同时限制每天的游客数量，以{goal}。",
    "pattern_en": "{site} has been listed as a World Heritage site and attracts visitors from all over the world. To protect these resources, the local government {measure} and also limits the number of visitors each day in order to {goal}.",
    "slots": {
      "site": {
        "zh": [
          "九寨沟",
          "黄山",
          "泰山",
          "武夷山",
          "神农架"
        ],
        "en": [
          "Jiuzhaigou Valley",
          "Mount Huang",
          "Mount Tai",
          "Mount Wuyi",
          "Shennongjia"
        ]
      },
      "measure": {
        "zh": [
          "修建了专门的步道和观景台",
          "关闭了部分敏感区域",
          "增加了巡查和清洁人员",
          "开展了一系列宣传教育活动"
        ],
        "en": [
          "has built special walkways and viewing platforms",
          "has closed some sensitive areas",
          "has added more patrol and cleaning staff",
          "has carried out a series of education campaigns"
        ]
      },
      "goal": {
        "zh": [
          "保护当地的生态环境",
          "让景观保持原有的样子",
          "让更多人了解保护的重要性"
        ],
        "en": [
          "protect the local environment",
          "keep the landscape as it was",
          "help more people understand why protection matters"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "被列入世界遗产名录",
        "en": [
          "has been listed as a World Heritage site"
        ],
        "weight": 14
      },
      {
        "zh": "吸引了来自世界各地的游客",
        "en": [
          "attracts visitors from all over the world"
        ],
        "weight": 14
      },
      {
        "zh": "同时限制每天的游客数量",
        "en": [
          "also limits the number of visitors each day"
        ],
        "weight": 12
      }
    ],
    "combination_count": 60,
    "role": "close",
    "sub": "遗产",
    "near": [
      "景点",
      "乡村旅游"
    ]
  },
  {
    "id": "tpl-trv-05",
    "topic": "地理旅游",
    "neutral": false,
    "difficulty": 2,
    "pattern_zh": "这几年，{city}在夜间推出了{activity}，吸引了大量年轻游客。夜市和{place}让这座城市变得更加热闹，也让当地居民{benefit}。",
    "pattern_en": "In recent years {city} has offered {activity} at night, which attracts a large number of young visitors. Night markets and {place} make the city livelier, and also enable local residents to {benefit}.",
    "slots": {
      "city": {
        "zh": [
          "西安",
          "成都",
          "长沙",
          "重庆",
          "杭州"
        ],
        "en": [
          "Xi'an",
          "Chengdu",
          "Changsha",
          "Chongqing",
          "Hangzhou"
        ]
      },
      "activity": {
        "zh": [
          "灯光秀和夜市",
          "博物馆夜场",
          "街头的音乐演出",
          "传统文化体验活动"
        ],
        "en": [
          "light shows and night markets",
          "extended museum opening hours",
          "street music performances",
          "traditional culture activities"
        ]
      },
      "place": {
        "zh": [
          "老城区的步行街",
          "河边的商业街区",
          "城墙下的广场"
        ],
        "en": [
          "the pedestrian streets of the old town",
          "the business streets along the river",
          "the squares at the foot of the city wall"
        ]
      },
      "benefit": {
        "zh": [
          "有了更多休闲的选择",
          "获得了更多的就业机会",
          "感受到城市的变化"
        ],
        "en": [
          "have more choices for leisure",
          "get more job opportunities",
          "feel how the city is changing"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "在夜间推出了",
        "en": [
          "has offered"
        ],
        "weight": 10
      },
      {
        "zh": "吸引了大量年轻游客",
        "en": [
          "attracts a large number of young visitors"
        ],
        "weight": 14
      },
      {
        "zh": "让这座城市变得更加热闹",
        "en": [
          "make the city livelier"
        ],
        "weight": 12
      },
      {
        "zh": "也让当地居民",
        "en": [
          "and also enable local residents to"
        ],
        "weight": 10
      }
    ],
    "combination_count": 180,
    "role": "open",
    "sub": "城市游",
    "near": [
      "景点",
      "出行"
    ]
  },
  {
    "id": "tpl-edu-06",
    "topic": "教育校园",
    "role": "body",
    "sub": "学业",
    "near": [
      "校园资源",
      "实践",
      "在线",
      "公平"
    ],
    "difficulty": 2,
    "neutral": true,
    "pattern_zh": "在{subject}课上，老师通常{method}，学生则需要{task}，这种安排{effect}。",
    "pattern_en": "In {subject} classes, teachers usually {method}, and students are expected to {task}, and this arrangement {effect}.",
    "slots": {
      "subject": {
        "zh": [
          "语文",
          "物理",
          "历史",
          "化学"
        ],
        "en": [
          "Chinese",
          "physics",
          "history",
          "chemistry"
        ]
      },
      "method": {
        "zh": [
          "先讲解基本概念，再让学生分组讨论",
          "用案例引出问题，再逐层分析",
          "一边演示一边向学生提问"
        ],
        "en": [
          "explain the basic concepts first and then let students discuss in groups",
          "raise questions through cases and then analyse them step by step",
          "demonstrate while asking students questions"
        ]
      },
      "task": {
        "zh": [
          "在课后整理笔记并完成练习",
          "把学到的知识用到实际问题上",
          "写一份简短的小报告"
        ],
        "en": [
          "sort out their notes and finish the exercises after class",
          "apply what they have learnt to real problems",
          "write a short report"
        ]
      },
      "effect": {
        "zh": [
          "让学生更容易理解抽象的知识",
          "帮助学生养成主动思考的习惯",
          "使课堂气氛比单纯听讲活跃得多"
        ],
        "en": [
          "makes abstract knowledge easier to understand",
          "helps students form the habit of thinking for themselves",
          "makes the class much livelier than plain listening"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "老师通常",
        "en": [
          "teachers usually"
        ],
        "weight": 10
      },
      {
        "zh": "学生则需要",
        "en": [
          "students are expected to"
        ],
        "weight": 10
      },
      {
        "zh": "这种安排",
        "en": [
          "this arrangement"
        ],
        "weight": 8
      }
    ],
    "combination_count": 108
  },
  {
    "id": "tpl-edu-07",
    "topic": "教育校园",
    "role": "body",
    "sub": "在线",
    "near": [
      "学业",
      "校园资源",
      "实践"
    ],
    "difficulty": 2,
    "neutral": true,
    "pattern_zh": "在线学习还{feature}：学生可以{action}，也可以{action2}。不过，{limit}。",
    "pattern_en": "Online learning also {feature}: students can {action}, and they can also {action2}. However, {limit}.",
    "slots": {
      "feature": {
        "zh": [
          "有一个明显的好处",
          "让学习变得更加灵活",
          "打破了教室的限制"
        ],
        "en": [
          "has one obvious advantage",
          "makes study more flexible",
          "breaks the limits of the classroom"
        ]
      },
      "action": {
        "zh": [
          "按自己的进度反复观看讲解",
          "在通勤路上听完一整节课",
          "把没听懂的难点暂停下来慢慢琢磨"
        ],
        "en": [
          "watch the explanation again at their own pace",
          "listen to a whole lesson on the way to work",
          "pause at the difficult points and think them over"
        ]
      },
      "action2": {
        "zh": [
          "在讨论区向老师提问",
          "和同学约好一起在线做题",
          "把资料下载下来留到周末再看"
        ],
        "en": [
          "ask the teacher questions in the discussion area",
          "do exercises online together with classmates",
          "download the materials and go through them at the weekend"
        ]
      },
      "limit": {
        "zh": [
          "它要求学生有较强的时间管理能力",
          "长时间盯着屏幕容易疲劳",
          "缺少面对面交流仍然是个遗憾"
        ],
        "en": [
          "it requires students to manage their time well",
          "looking at a screen for hours is tiring",
          "the lack of face-to-face communication is still a pity"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "在线学习还",
        "en": [
          "Online learning also"
        ],
        "weight": 10
      },
      {
        "zh": "也可以",
        "en": [
          "and they can also"
        ],
        "weight": 8
      },
      {
        "zh": "不过",
        "en": [
          "However"
        ],
        "weight": 8
      }
    ],
    "combination_count": 81
  },
  {
    "id": "tpl-edu-08",
    "topic": "教育校园",
    "role": "close",
    "sub": "校园资源",
    "near": [
      "学业",
      "在线",
      "实践"
    ],
    "difficulty": 3,
    "neutral": true,
    "pattern_zh": "对许多学生来说，{resource}是他们第一次{experience}的机会，这段经历为他们今后的{goal}打下了基础。",
    "pattern_en": "For many students, {resource} is their first chance to {experience}, and this experience lays the foundation for their future {goal}.",
    "slots": {
      "resource": {
        "zh": [
          "学校的实验室",
          "校园里的创新实践中心",
          "学院的实训教室"
        ],
        "en": [
          "the school laboratory",
          "the innovation centre on campus",
          "the training classroom of the college"
        ]
      },
      "experience": {
        "zh": [
          "独立完成一个完整的项目",
          "把自己的想法做成实物",
          "亲手操作平时只在书上看到的设备"
        ],
        "en": [
          "complete a whole project on their own",
          "turn their ideas into real objects",
          "operate equipment they had only read about"
        ]
      },
      "goal": {
        "zh": [
          "学习和工作",
          "职业选择",
          "专业研究"
        ],
        "en": [
          "study and work",
          "career choices",
          "academic research"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "对许多学生来说",
        "en": [
          "For many students"
        ],
        "weight": 10
      },
      {
        "zh": "是他们第一次",
        "en": [
          "is their first chance to"
        ],
        "weight": 10
      },
      {
        "zh": "打下了基础",
        "en": [
          "lays the foundation"
        ],
        "weight": 12
      }
    ],
    "combination_count": 27
  },
  {
    "id": "tpl-edu-09",
    "topic": "教育校园",
    "role": "close",
    "sub": "学业",
    "near": [
      "校园资源",
      "实践",
      "在线",
      "公平"
    ],
    "difficulty": 3,
    "neutral": true,
    "pattern_zh": "毕业时，学生带走的不仅是{thing}，还有{ability}。这些收获将{impact}。",
    "pattern_en": "When they graduate, students take away not only {thing} but also {ability}. These gains will {impact}.",
    "slots": {
      "thing": {
        "zh": [
          "一张成绩单",
          "几本厚厚的笔记",
          "一份实习证明"
        ],
        "en": [
          "a transcript",
          "several thick notebooks",
          "a certificate of internship"
        ]
      },
      "ability": {
        "zh": [
          "解决问题的能力",
          "与人合作的经验",
          "面对压力时的心态"
        ],
        "en": [
          "the ability to solve problems",
          "experience of working with others",
          "a calmer attitude towards pressure"
        ]
      },
      "impact": {
        "zh": [
          "伴随他们走过很长一段职业生涯",
          "在第一次面试时就派上用场",
          "帮助他们更快适应新的环境"
        ],
        "en": [
          "stay with them through much of their working life",
          "prove useful in their very first interview",
          "help them settle into a new environment more quickly"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "毕业时",
        "en": [
          "When they graduate"
        ],
        "weight": 10
      },
      {
        "zh": "带走的不仅是",
        "en": [
          "take away not only"
        ],
        "weight": 10
      },
      {
        "zh": "这些收获",
        "en": [
          "These gains"
        ],
        "weight": 8
      }
    ],
    "combination_count": 27
  },
  {
    "id": "tpl-soc-06",
    "topic": "社会民生",
    "role": "body",
    "sub": "养老",
    "near": [
      "社区服务",
      "健康",
      "城市治理"
    ],
    "difficulty": 2,
    "neutral": true,
    "pattern_zh": "许多老人{situation}，社区为此{measure}。这样一来，{effect}。",
    "pattern_en": "Many older people {situation}, so the community {measure}. As a result, {effect}.",
    "slots": {
      "situation": {
        "zh": [
          "子女不在身边，日常生活需要人搭把手",
          "行动不太方便，买菜做饭都有困难",
          "独自居住，最担心的是突发疾病"
        ],
        "en": [
          "live alone because their children work in other cities and need a hand with daily chores",
          "have trouble moving about and find shopping and cooking difficult",
          "live by themselves and worry most about falling ill all of a sudden"
        ]
      },
      "measure": {
        "zh": [
          "安排了志愿者定期上门探望",
          "开设了老年食堂，提供价格实惠的饭菜",
          "在楼道里安装了扶手和紧急呼叫按钮"
        ],
        "en": [
          "arranges for volunteers to visit them regularly",
          "runs a canteen offering affordable meals",
          "has handrails and emergency call buttons installed in the corridors"
        ]
      },
      "effect": {
        "zh": [
          "老人的生活方便了不少",
          "子女在外工作也放心多了",
          "老人对社区的服务也更满意了"
        ],
        "en": [
          "daily life has become much easier for them",
          "their children can work elsewhere with less worry",
          "older people are more satisfied with community services"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "许多老人",
        "en": [
          "Many older people"
        ],
        "weight": 10
      },
      {
        "zh": "社区为此",
        "en": [
          "so the community"
        ],
        "weight": 10
      },
      {
        "zh": "这样一来",
        "en": [
          "As a result"
        ],
        "weight": 8
      }
    ],
    "combination_count": 27
  },
  {
    "id": "tpl-soc-07",
    "topic": "社会民生",
    "role": "body",
    "sub": "城市治理",
    "near": [
      "社区服务",
      "绿色生活",
      "养老"
    ],
    "difficulty": 2,
    "neutral": true,
    "pattern_zh": "为了{goal}，一些城市还{measure}，居民{feedback}。",
    "pattern_en": "To {goal}, some cities have also {measure}, and residents {feedback}.",
    "slots": {
      "goal": {
        "zh": [
          "缓解交通拥堵",
          "让老城区重新有活力",
          "提高公共空间的使用效率"
        ],
        "en": [
          "ease traffic congestion",
          "bring the old town back to life",
          "make better use of public space"
        ]
      },
      "measure": {
        "zh": [
          "把闲置的厂房改造成文化空间",
          "在主要路口增设了非机动车道",
          "把部分机关大院在周末向公众开放"
        ],
        "en": [
          "turned unused factories into cultural spaces",
          "added lanes for bicycles at major junctions",
          "opened some government courtyards to the public at weekends"
        ]
      },
      "feedback": {
        "zh": [
          "普遍反映出行比以前顺畅",
          "周末多了散步和带孩子玩的地方",
          "对这样的变化评价很高"
        ],
        "en": [
          "generally report smoother journeys",
          "now have more places to walk and take their children at weekends",
          "speak highly of such changes"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "为了",
        "en": [
          "To"
        ],
        "weight": 8
      },
      {
        "zh": "一些城市还",
        "en": [
          "some cities have also"
        ],
        "weight": 10
      },
      {
        "zh": "居民",
        "en": [
          "residents"
        ],
        "weight": 8
      }
    ],
    "combination_count": 27
  },
  {
    "id": "tpl-soc-08",
    "topic": "社会民生",
    "role": "close",
    "sub": "社区服务",
    "near": [
      "养老",
      "城市治理",
      "健康",
      "绿色生活"
    ],
    "difficulty": 3,
    "neutral": true,
    "pattern_zh": "这些服务看起来{size}，却让{benefit}。时间久了，{effect}。",
    "pattern_en": "Such services may look {size}, but they have {benefit}. Over time, {effect}.",
    "slots": {
      "size": {
        "zh": [
          "并不起眼",
          "只是一些小事",
          "花费也不多"
        ],
        "en": [
          "minor",
          "like small matters",
          "inexpensive"
        ]
      },
      "benefit": {
        "zh": [
          "老人吃上了热饭",
          "居民办事少跑了很多路",
          "邻里之间多了说话的机会"
        ],
        "en": [
          "helped older people eat hot meals",
          "saved residents a lot of travelling when running errands",
          "given neighbours more chances to talk to one another"
        ]
      },
      "effect": {
        "zh": [
          "居民对社区有了更多的认同感",
          "越来越多的人愿意报名当志愿者",
          "社区里的事情变得更有人管"
        ],
        "en": [
          "residents feel a stronger sense of belonging",
          "more and more people are willing to sign up as volunteers",
          "more people are willing to take care of community affairs"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "这些服务看起来",
        "en": [
          "Such services may look"
        ],
        "weight": 10
      },
      {
        "zh": "却让",
        "en": [
          "but they have"
        ],
        "weight": 8
      },
      {
        "zh": "时间久了",
        "en": [
          "Over time"
        ],
        "weight": 8
      }
    ],
    "combination_count": 27
  },
  {
    "id": "tpl-soc-09",
    "topic": "社会民生",
    "role": "close",
    "sub": "养老",
    "near": [
      "社区服务",
      "健康",
      "城市治理"
    ],
    "difficulty": 3,
    "neutral": true,
    "pattern_zh": "对老人而言，{thing}往往比{other}更重要。{subject}正在做的，正是{goal}。",
    "pattern_en": "For older people, {thing} often matters more than {other}. What {subject} is doing is exactly {goal}.",
    "slots": {
      "thing": {
        "zh": [
          "有人陪着说说话",
          "看病时有人在身边",
          "一日三餐有人管"
        ],
        "en": [
          "having someone to talk to",
          "having someone beside them at the doctor's",
          "having three meals a day taken care of"
        ]
      },
      "other": {
        "zh": [
          "多一间宽敞的房子",
          "昂贵的保健品",
          "子女寄回来的钱"
        ],
        "en": [
          "a bigger flat",
          "expensive health products",
          "money sent home by their children"
        ]
      },
      "subject": {
        "zh": [
          "社区",
          "这个养老中心",
          "街道"
        ],
        "en": [
          "the community",
          "this care centre",
          "the sub-district office"
        ]
      },
      "goal": {
        "zh": [
          "把这一点落到实处",
          "让老人心里踏实",
          "让晚年生活更有尊严"
        ],
        "en": [
          "turning this into reality",
          "giving older people peace of mind",
          "making later life more dignified"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "对老人而言",
        "en": [
          "For older people"
        ],
        "weight": 10
      },
      {
        "zh": "更重要",
        "en": [
          "matters more"
        ],
        "weight": 8
      },
      {
        "zh": "正在做的",
        "en": [
          "is doing"
        ],
        "weight": 8
      }
    ],
    "combination_count": 81
  },
  {
    "id": "tpl-his-06",
    "topic": "历史文化",
    "role": "body",
    "sub": "古迹",
    "near": [
      "文物",
      "技艺",
      "文字"
    ],
    "difficulty": 2,
    "neutral": true,
    "pattern_zh": "经过几年的{change}，{place}的老街重新{state}，当地人{attitude}，游客也{feel}。",
    "pattern_en": "After several years of {change}, the old street in {place} {state}, the local people {attitude}, and visitors {feel}.",
    "slots": {
      "change": {
        "zh": [
          "修缮",
          "改造",
          "整治"
        ],
        "en": [
          "repair work",
          "renovation",
          "clean-up"
        ]
      },
      "place": {
        "zh": [
          "这座古城",
          "这个古镇",
          "这片老城区"
        ],
        "en": [
          "this ancient city",
          "this old town",
          "this old city area"
        ]
      },
      "state": {
        "zh": [
          "开满了小店和茶馆",
          "恢复了从前的样子",
          "成了散步的好去处"
        ],
        "en": [
          "is full of small shops and teahouses",
          "has returned to its former look",
          "has become a pleasant place to take a walk"
        ]
      },
      "attitude": {
        "zh": [
          "对这样的变化很满意",
          "觉得日子比以前热闹了",
          "愿意留下来继续做生意"
        ],
        "en": [
          "are pleased with such changes",
          "find daily life livelier than before",
          "are willing to stay and keep their businesses running"
        ]
      },
      "feel": {
        "zh": [
          "多了可以慢慢逛的地方",
          "对这座城市有了新的印象",
          "愿意在这里多住几天"
        ],
        "en": [
          "have more places to wander slowly",
          "have a new impression of the city",
          "are willing to stay a few more days"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "经过几年的",
        "en": [
          "After several years of"
        ],
        "weight": 10
      },
      {
        "zh": "当地人",
        "en": [
          "the local people"
        ],
        "weight": 8
      },
      {
        "zh": "游客也",
        "en": [
          "and visitors"
        ],
        "weight": 8
      }
    ],
    "combination_count": 243
  },
  {
    "id": "tpl-his-07",
    "topic": "历史文化",
    "role": "close",
    "sub": "文物",
    "near": [
      "古迹",
      "技艺",
      "文字",
      "思想"
    ],
    "difficulty": 3,
    "neutral": true,
    "pattern_zh": "参观结束后，许多{group}会{action}。这或许正是博物馆的{goal}。",
    "pattern_en": "After the visit, many {group} {action}. Perhaps this is exactly the {goal} of a museum.",
    "slots": {
      "group": {
        "zh": [
          "学生",
          "年轻游客",
          "带孩子来的家长"
        ],
        "en": [
          "students",
          "young visitors",
          "parents who come with their children"
        ]
      },
      "action": {
        "zh": [
          "在留言本上写下自己的感受",
          "买一本相关的书回去慢慢读",
          "把没看懂的疑问记下来继续查找"
        ],
        "en": [
          "write down their feelings in the visitors' book",
          "buy a related book to read at home",
          "note down the questions they could not answer and keep looking"
        ]
      },
      "goal": {
        "zh": [
          "存在意义",
          "真正价值",
          "教育作用"
        ],
        "en": [
          "real purpose",
          "true value",
          "educational role"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "参观结束后",
        "en": [
          "After the visit"
        ],
        "weight": 10
      },
      {
        "zh": "这或许正是",
        "en": [
          "Perhaps this is exactly"
        ],
        "weight": 10
      },
      {
        "zh": "许多",
        "en": [
          "many"
        ],
        "weight": 6
      }
    ],
    "combination_count": 27
  },
  {
    "id": "tpl-fes-06",
    "topic": "传统节俗",
    "role": "body",
    "sub": "民俗活动",
    "near": [
      "节庆",
      "习俗",
      "饮食"
    ],
    "difficulty": 2,
    "neutral": true,
    "pattern_zh": "在{place}，{activity}是节日里最热闹的部分，{detail}。不少人特意从外地赶回来观看。",
    "pattern_en": "In {place}, {activity} is the liveliest part of the festival, and {detail}. Many people even come back from other cities on purpose to watch it.",
    "slots": {
      "place": {
        "zh": [
          "南方的许多城镇",
          "北方的一些乡村",
          "沿河的村落"
        ],
        "en": [
          "many towns in the south",
          "some villages in the north",
          "villages along the river"
        ]
      },
      "activity": {
        "zh": [
          "灯会",
          "庙会",
          "民间表演"
        ],
        "en": [
          "the lantern fair",
          "the temple fair",
          "the folk performance show"
        ]
      },
      "detail": {
        "zh": [
          "参加的人从老人到小孩都有",
          "不少摊位要排很久的队才轮得上",
          "街上从早到晚都挤满了人"
        ],
        "en": [
          "people of all ages take part, from the very old to small children",
          "you have to queue for a long time at many of the stalls",
          "the streets are crowded from morning till night"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "是节日里最热闹的部分",
        "en": [
          "is the liveliest part of the festival"
        ],
        "weight": 12
      },
      {
        "zh": "特意从外地赶回来",
        "en": [
          "come back from other cities"
        ],
        "weight": 10
      }
    ],
    "combination_count": 27
  },
  {
    "id": "tpl-fes-07",
    "topic": "传统节俗",
    "role": "close",
    "sub": "习俗",
    "near": [
      "节庆",
      "饮食",
      "民俗活动"
    ],
    "difficulty": 3,
    "neutral": true,
    "pattern_zh": "这些习俗看起来{size}，却{function}。对很多家庭来说，{meaning}。",
    "pattern_en": "These customs may look {size}, but they {function}. For many families, {meaning}.",
    "slots": {
      "size": {
        "zh": [
          "很简单",
          "有些老派",
          "并不复杂"
        ],
        "en": [
          "simple",
          "a little old-fashioned",
          "not at all complicated"
        ]
      },
      "function": {
        "zh": [
          "把一家人聚在了一起",
          "让年轻人记住了自己的来处",
          "让邻里之间更亲近"
        ],
        "en": [
          "bring the whole family together",
          "remind young people where they come from",
          "bring neighbours closer"
        ]
      },
      "meaning": {
        "zh": [
          "它们是节日里最温暖的部分",
          "少了这些，节日的味道就淡了",
          "这些仪式比礼物更重要"
        ],
        "en": [
          "they are the warmest part of the festival",
          "without them the festival would feel empty",
          "these rituals matter more than gifts"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "这些习俗",
        "en": [
          "These customs"
        ],
        "weight": 8
      },
      {
        "zh": "看起来",
        "en": [
          "may look"
        ],
        "weight": 6
      },
      {
        "zh": "对很多家庭来说",
        "en": [
          "For many families"
        ],
        "weight": 10
      }
    ],
    "combination_count": 27
  },
  {
    "id": "tpl-eco-06",
    "topic": "经济科技",
    "role": "body",
    "sub": "技术",
    "near": [
      "平台",
      "消费",
      "能源"
    ],
    "difficulty": 2,
    "neutral": true,
    "pattern_zh": "在{field}中，{technology}的使用已经相当普遍，效果相当明显：{effect}。{comment}。",
    "pattern_en": "In {field}, {technology} is now in wide use, and the results are clear: {effect}. {comment}.",
    "slots": {
      "field": {
        "zh": [
          "农业生产",
          "医疗诊断",
          "物流配送"
        ],
        "en": [
          "farming",
          "medical diagnosis",
          "logistics"
        ]
      },
      "technology": {
        "zh": [
          "智能系统",
          "自动化设备",
          "人工智能"
        ],
        "en": [
          "intelligent systems",
          "automated equipment",
          "artificial intelligence"
        ]
      },
      "effect": {
        "zh": [
          "许多过去靠人力的活现在由机器完成",
          "处理速度比以前快了好几倍",
          "出错的比例明显下降"
        ],
        "en": [
          "much of the work once done by hand is now done by machines",
          "things are handled several times faster than before",
          "the error rate has dropped noticeably"
        ]
      },
      "comment": {
        "zh": [
          "省下来的人力和时间被用到了更重要的地方",
          "这些变化普通人未必察觉，却每天都在发生",
          "从业者的工作方式也因此改变"
        ],
        "en": [
          "the manpower and time saved go to more important work",
          "ordinary people may not notice it, but it happens every day",
          "the way people in these fields work has changed as a result"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "的使用已经相当普遍",
        "en": [
          "is now in wide use"
        ],
        "weight": 10
      },
      {
        "zh": "效果相当明显",
        "en": [
          "the results are clear"
        ],
        "weight": 10
      }
    ],
    "combination_count": 81
  },
  {
    "id": "tpl-eco-07",
    "topic": "经济科技",
    "role": "body",
    "sub": "消费",
    "near": [
      "技术",
      "平台",
      "能源"
    ],
    "difficulty": 2,
    "neutral": true,
    "pattern_zh": "在{group}中，{habit}正在成为新的消费习惯。这并不奇怪：{reason}。",
    "pattern_en": "Among {group}, {habit} is becoming a new spending habit. This is not surprising: {reason}.",
    "slots": {
      "group": {
        "zh": [
          "年轻人",
          "城市白领",
          "大学生"
        ],
        "en": [
          "young people",
          "urban office workers",
          "university students"
        ]
      },
      "habit": {
        "zh": [
          "买二手商品",
          "为知识付费",
          "选择国产品牌"
        ],
        "en": [
          "buying second-hand goods",
          "paying for knowledge",
          "choosing domestic brands"
        ]
      },
      "reason": {
        "zh": [
          "一方面是因为价格更实惠，另一方面也是因为观念在变",
          "他们更看重实际的使用感受，而不是牌子",
          "网络平台让比较和购买都变得更方便"
        ],
        "en": [
          "prices are more affordable and attitudes are changing",
          "they care more about how a product actually works than about brands",
          "online platforms make comparing and buying much easier"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "正在成为新的消费习惯",
        "en": [
          "is becoming a new spending habit"
        ],
        "weight": 12
      },
      {
        "zh": "这并不奇怪",
        "en": [
          "This is not surprising"
        ],
        "weight": 8
      }
    ],
    "combination_count": 27
  },
  {
    "id": "tpl-trv-06",
    "topic": "地理旅游",
    "role": "body",
    "sub": "景点",
    "near": [
      "乡村旅游",
      "出行",
      "遗产",
      "城市游"
    ],
    "difficulty": 2,
    "neutral": true,
    "pattern_zh": "在{place}，最吸引人的是{feature}，不少人为此专程赶来。{advice}，{comment}。",
    "pattern_en": "In {place}, what attracts people most is {feature}, and many visitors come specially for it. {advice}, and {comment}.",
    "slots": {
      "place": {
        "zh": [
          "这座古城",
          "这个山谷",
          "这片湿地"
        ],
        "en": [
          "this ancient city",
          "this valley",
          "this wetland"
        ]
      },
      "feature": {
        "zh": [
          "保存完好的明清建筑",
          "春天开满山坡的野花",
          "成群越冬的候鸟"
        ],
        "en": [
          "well-preserved buildings from the Ming and Qing dynasties",
          "wild flowers covering the hills in spring",
          "flocks of migratory birds that spend the winter here"
        ]
      },
      "advice": {
        "zh": [
          "游客最好清晨出发，避开人流",
          "沿着木栈道慢慢走就能看到大部分景色",
          "带上望远镜会看得更清楚"
        ],
        "en": [
          "visitors had better set out early to avoid the crowds",
          "a slow walk along the wooden paths shows most of the scenery",
          "a pair of binoculars will help you see more clearly"
        ]
      },
      "comment": {
        "zh": [
          "一年四季都有人来",
          "这里成了摄影爱好者的常去之处",
          "周末的游客比平日多出好几倍"
        ],
        "en": [
          "people come all year round",
          "it has become a regular spot for photography lovers",
          "there are several times more visitors at weekends"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "最吸引人的是",
        "en": [
          "what attracts people most is"
        ],
        "weight": 10
      },
      {
        "zh": "专程赶来",
        "en": [
          "come specially for it"
        ],
        "weight": 8
      }
    ],
    "combination_count": 81
  },
  {
    "id": "tpl-trv-07",
    "topic": "地理旅游",
    "role": "close",
    "sub": "遗产",
    "near": [
      "景点",
      "乡村旅游"
    ],
    "difficulty": 3,
    "neutral": true,
    "pattern_zh": "如今，{site}的{thing}不只属于当地，也属于所有{group}。保护好这些，就是{goal}。",
    "pattern_en": "Today, the {thing} of {site} belong not only to the local people but also to all {group}. Protecting them means {goal}.",
    "slots": {
      "site": {
        "zh": [
          "这些古城",
          "这些古村落",
          "这些老街区"
        ],
        "en": [
          "these ancient towns",
          "these old villages",
          "these old neighbourhoods"
        ]
      },
      "thing": {
        "zh": [
          "老房子和街巷",
          "老手艺和生活方式",
          "留下来的建筑和器物"
        ],
        "en": [
          "old houses and lanes",
          "old crafts and ways of life",
          "the buildings and objects left behind"
        ]
      },
      "group": {
        "zh": [
          "后来的人",
          "远道而来的游客",
          "对这段历史感兴趣的人"
        ],
        "en": [
          "those who come after us",
          "visitors from far away",
          "anyone interested in this chapter of history"
        ]
      },
      "goal": {
        "zh": [
          "保护我们共同的记忆",
          "给后代留下一份完整的遗产",
          "让传统继续活下去"
        ],
        "en": [
          "protecting the memory we share",
          "leaving a complete heritage to later generations",
          "keeping a tradition alive"
        ]
      }
    },
    "fixed_points": [
      {
        "zh": "不只属于当地",
        "en": [
          "belong not only to the local people"
        ],
        "weight": 12
      },
      {
        "zh": "保护好这些",
        "en": [
          "Protecting them"
        ],
        "weight": 8
      },
      {
        "zh": "如今",
        "en": [
          "Today"
        ],
        "weight": 6
      }
    ],
    "combination_count": 81
  }
];
