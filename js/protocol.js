// 左手中指术后 1 个月康复冲刺 —— 核心医疗方案与动作配置

export const PLAN_META = {
  title: '左手中指 28 天康复冲刺',
  totalDays: 28,
  roundsPerDay: 2,
  totalRoundsGoal: 56,
  surgeryDate: '2026-09-28',
  targetMilestoneDay: 14,
  targetDay14GainMm: 5,
};

/**
 * 11 个标准动作子步骤（精确到秒）
 * phase.type: 'prep' | 'work' | 'hold' | 'eccentric' | 'rest' | 'caution'
 */
export const WORKOUT_STEPS = [
  {
    id: '1A',
    group: '步骤 1 · 预热消肿软化',
    shortName: '1A 温水泡手',
    name: '温水泡手预热',
    optional: false,
    skipWhenSwollen: true,
    durationLabel: '3 分钟',
    setsLabel: '1 组 × 10 次慢握伸',
    image: './public/images/step-1a-warm-soak.svg',
    imageCaption: '38–42°C 温水中慢速轻握轻伸 10 次（红肿发烫时跳过）',
    badge: '预热',
    summary: '38–42°C 温水浸泡 3 分钟，水中做 10 次缓慢轻柔的握拳与伸直。',
    tips: [
      '水温控制在 38–42°C（体感温热舒适，切忌过烫）',
      '水中顺势轻慢握伸约 10 次，软化关节囊与瘢痕',
      '若当天手指明显红、肿、发烫，请直接点「跳过本步」'
    ],
    safetyNote: '当天若红肿发烫，严禁热敷，直接跳过 1A。',
    sets: 1,
    phases: [
      {
        label: '温水浸泡 + 慢握伸',
        voice: '第一步，温水泡手预热三分钟，水中缓慢轻握轻伸十次',
        duration: 180,
        type: 'prep',
        hint: '约每 18 秒完成 1 次慢握慢伸，保持放松'
      }
    ]
  },
  {
    id: '1B',
    group: '步骤 1 · 预热消肿软化',
    shortName: '1B 向心推抚',
    name: '向心消肿推抚',
    optional: false,
    durationLabel: '1 分钟',
    setsLabel: '1 组 × 约 20 次',
    image: './public/images/step-1-massage.svg',
    imageCaption: '涂润肤霜，从指尖单向推向手背（不来回搓）',
    badge: '消肿',
    summary: '薄涂润肤霜/护手霜，从左手中指指尖单向轻柔推抚至手背与手腕方向，约 20 次。',
    tips: [
      '先涂抹少量润肤霜减少皮肤摩擦',
      '严格「单向」从指尖推向手背/手腕（向心回流），不要来回搓',
      '力度轻柔均匀，帮组织液向近端消散'
    ],
    sets: 1,
    phases: [
      {
        label: '单向向心推抚',
        voice: '向心消肿推抚一分钟，从指尖单向推向手背，不要来回搓',
        duration: 60,
        type: 'prep',
        hint: '约每 3 秒推抚 1 次，共约 20 次'
      }
    ]
  },
  {
    id: '1C',
    group: '步骤 1 · 预热消肿软化',
    shortName: '1C 微弯揉疤',
    name: '微弯动态揉疤',
    optional: false,
    durationLabel: '2 分钟',
    setsLabel: '横向 1 分 + 纵向 1 分',
    image: './public/images/step-1-massage.svg',
    imageCaption: '左手中指微弯约 30° 使切口微绷，右拇指带皮下组织深推',
    badge: '松解瘢痕',
    summary: '左手中指微弯约 30° 让切口皮肤微绷，右拇指指腹压住瘢痕带动皮下组织横向推 1 分钟、纵向推 1 分钟。',
    tips: [
      '左手中指保持微弯约 30°，不要完全伸直揉',
      '右手拇指贴牢皮肤，带动「皮下组织」一起深推，不要只在表皮打滑',
      '前 1 分钟垂直切口横向揉，后 1 分钟顺切口纵向推'
    ],
    sets: 1,
    phases: [
      {
        label: '横向深推揉疤',
        voice: '微弯动态揉疤，中指微弯三十度，先横向深推一分钟',
        duration: 60,
        type: 'work',
        hint: '拇指带皮下组织横向深推，酸胀感控在 3–4 分'
      },
      {
        label: '纵向深推揉疤',
        voice: '切换方向，纵向深推揉疤一分钟',
        duration: 60,
        type: 'work',
        hint: '保持微弯 30°，顺着手指纵轴方向深推松解'
      }
    ]
  },
  {
    id: '2A',
    group: '步骤 2 · 指尖关节囊牵伸',
    shortName: '2A 指尖轻牵压',
    name: '指尖(DIP)轻牵引+慢下压',
    optional: false,
    durationLabel: '5.5 分钟',
    setsLabel: '5 组 × 50 秒静止 / 歇 15 秒',
    image: './public/images/step-2a-dip-stretch.svg',
    imageCaption: '中节弯 60°–90°，先顺指尖轻外拽 1mm 再慢下压稳住 50 秒',
    badge: '核心攻坚',
    summary: '中节自然弯 60°–90°，右手捏住指尖先顺轴轻外拽 1mm，再缓慢下压至 3–4 分紧绷感，静止稳住 50 秒。',
    tips: [
      '左手中节（PIP）自然弯 60°–90°，放松整条前臂',
      '关键细节：先顺指尖方向轻轻外拽约 1mm（打开关节间隙），再缓慢下压',
      '痛感严格控在 3–4 分/10 分（紧绷酸胀），全程静止稳住，严禁暴力猛掰与弹震！'
    ],
    safetyNote: '严禁弹震与暴力猛掰，痛感超过 4 分立刻微松。',
    sets: 5,
    phases: [
      {
        label: '轻牵引 + 静止慢压',
        voice: '轻外拽一毫米，缓慢下压稳住五十秒',
        duration: 50,
        type: 'hold',
        hint: '保持平稳呼吸，感受背侧皮筋般的持续柔和牵拉'
      },
      {
        label: '组间放松缓冲',
        voice: '慢慢松开，轻轻活动休息十五秒',
        duration: 15,
        compactDuration: 10,
        type: 'rest',
        hint: '给关节囊充分缓冲与血流恢复，不着急进入下一组'
      }
    ]
  },
  {
    id: '2B',
    group: '步骤 2 · 指尖关节囊牵伸',
    shortName: '2B 软绷带兜弯',
    name: '软绷带安全兜弯（选做）',
    optional: true,
    defaultEnabled: false,
    durationLabel: '9 分钟',
    setsLabel: '1 组 × 9 分钟（每 3 分微调）',
    image: './public/images/step-2b-wrap.svg',
    imageCaption: '宽 1–1.5cm 软自粘绷带，全程露出指甲，发白发麻立刻解开',
    badge: '选做·低负荷长时',
    summary: '使用 1–1.5cm 宽软自粘绷带温和兜弯左手中指，持续 8–10 分钟，每 3 分钟检查血色并视情况微调 1–2mm。',
    tips: [
      '选用 1–1.5cm 宽柔软自粘弹性绷带，柔和缠绕成平滑弧度',
      '铁律：全程必须完整露出整个指甲，随时观察甲床颜色',
      '体检前 3 天（第 4 周末）需停用绑带，避免压痕与浮肿'
    ],
    safetyNote: '⚠️ 一旦指甲发白、发紫、发凉或指腹发麻，必须立刻解开！',
    sets: 1,
    phases: [
      {
        label: '兜弯保持 · 第 1 段',
        voice: '软绷带安全兜弯开始，确认指甲完全露出且红润，保持三分钟',
        duration: 180,
        type: 'caution',
        hint: '随时留意甲床红润无麻木，痛感不超过 3–4 分'
      },
      {
        label: '检查血色 · 第 2 段',
        voice: '已满三分钟，请检查指甲颜色，若舒适可微调收紧一到两毫米',
        duration: 180,
        type: 'caution',
        hint: '检查甲床红润无发凉，可视松紧微调 1–2mm'
      },
      {
        label: '检查血色 · 第 3 段',
        voice: '已满六分钟，再次确认指甲血色，保持最后三分钟',
        duration: 180,
        type: 'caution',
        hint: '最后 3 分钟，保持柔和张力，不可硬勒'
      }
    ]
  },
  {
    id: '3A',
    group: '步骤 3 · 黄金 2 分钟阻挡激活',
    shortName: '3A PIP 阻挡',
    name: 'PIP 中节单关节阻挡',
    optional: false,
    durationLabel: '2.7 分钟',
    setsLabel: '12 次 × 绷紧 6 秒 / 充分放松 8 秒',
    image: './public/images/step-3a-pip-block.svg',
    imageCaption: '掌心朝上平贴桌面，右食指压死第一节横纹下 2–3mm，中节全力勾弯',
    badge: '黄金 2 分钟',
    summary: '紧接步骤 2 趁软组织刚拉开的黄金窗口！掌心朝上贴桌，压死第一节横纹下 2–3mm，中节主动勾弯绷紧 6 秒。',
    tips: [
      '紧接步骤 2 立即开始，趁关节囊刚牵开把被动角度转化为主动角度',
      '左手掌心朝上平贴桌面，指根不动，右手食指压死第一节横纹下方 2–3mm',
      '发力控在 70%–80% 平稳有力不猛抖，末端定住 6 秒'
    ],
    sets: 12,
    phases: [
      {
        label: '中节全力勾弯',
        voice: '勾弯绷紧',
        duration: 6,
        type: 'work',
        hint: '70%–80% 稳劲勾弯，末端定住不猛抖'
      },
      {
        label: '充分伸直放松',
        voice: '慢慢伸直放松',
        duration: 8,
        compactDuration: 4,
        type: 'rest',
        hint: '不赶节奏，把手指彻底轻松伸平并松掉前臂酸劲，保住后半程质量'
      }
    ]
  },
  {
    id: '3B',
    group: '步骤 3 · 黄金 2 分钟阻挡激活',
    shortName: '3B DIP 阻挡抗阻',
    name: 'DIP 指尖阻挡+微抗阻',
    optional: false,
    durationLabel: '2.7 分钟',
    setsLabel: '12 次 × 对抗 6 秒 / 充分放松 8 秒',
    image: './public/images/step-3b-dip-block.svg',
    imageCaption: '右食指压死第二节露指尖横纹，同手拇指轻顶指肚微抗阻',
    badge: '激活指深屈肌',
    summary: '右手食指压死左手中指第二节（完整露出指尖横纹），右手拇指轻顶左手中指指肚，主动勾指尖温和对抗 6 秒。',
    tips: [
      '右手食指稳稳锁住第二节，指尖关节（DIP）横纹完全露出来',
      '右手拇指轻顶指腹提供「微抗阻」，让指深屈肌腱精准发力滑动',
      '良性发力酸痛属正常，若开始明显抖动或幅度骤降可略降力道保质量'
    ],
    sets: 12,
    phases: [
      {
        label: '指尖勾弯微抗阻',
        voice: '指尖勾紧对抗',
        duration: 6,
        type: 'work',
        hint: '拇指轻顶指肚对抗，感受指尖肌腱扎实发力'
      },
      {
        label: '充分伸直放松',
        voice: '慢慢伸直放松',
        duration: 8,
        compactDuration: 4,
        type: 'rest',
        hint: '指深屈肌腱最易疲劳，用 8 秒彻底松开回直，确保第 12 次依然有力'
      }
    ]
  },
  {
    id: '4A',
    group: '步骤 4 · 满拳整合与抓握',
    shortName: '4A 放置保持慢放',
    name: '四指放置—保持+慢放离心',
    optional: false,
    durationLabel: '6.5 分钟',
    setsLabel: '10 组 × 补压15s→自扛7s→慢放5s / 歇12s',
    image: './public/images/step-4a-place-hold.svg',
    imageCaption: '四指同握防联动锁死；补压稳 15s → 松手自扛 7s → 匀速慢放 5s',
    badge: '四段精控',
    summary: '四指同时握拳防邻指联动锁死；右手补压稳住 15 秒 → 松手左手自扛 7 秒 → 匀速慢放离心 5 秒 → 歇 10 秒。',
    weekTips: {
      1: '第 1 周手腕保持微抬约 15°，帮指深屈肌腱更轻松稳住指尖。',
      2: '第 2 周手腕逐步放平至 0° 中立位，增加主动握拳难度。',
      3: '第 3 周确认骨愈合后，可逐步减少右手补压，过渡到纯自主满拳 + 慢放离心。',
      4: '第 4 周流畅完成满拳与慢放，注意平稳无抖动。'
    },
    tips: [
      '必须「四指同握」，不要单弯中指而伸直邻指（避免联动锁死弹回）',
      '松手自扛时稳住角度不弹回；慢放阶段用 4–5 秒匀速展开，专门治发抖',
      '提前修短左手中指指甲，避免满拳时硌痛掌心'
    ],
    sets: 10,
    phases: [
      {
        label: '右手补压稳住',
        voice: '四指同握，补压稳住十五秒',
        duration: 15,
        type: 'hold',
        hint: '四指并拢卷紧，右手温和补压至舒适极限位'
      },
      {
        label: '松手自主扛住',
        voice: '松开右手，自己扛住',
        duration: 7,
        type: 'work',
        hint: '右手撤离！左手发力把指尖稳稳定在掌心位'
      },
      {
        label: '匀速慢放离心',
        voice: '匀速慢放',
        duration: 5,
        type: 'eccentric',
        hint: '控制速度用 5 秒缓缓松开，对抗发抖'
      },
      {
        label: '组间休息',
        voice: '抖松手腕，休息十二秒',
        duration: 12,
        compactDuration: 10,
        type: 'rest',
        hint: '抖松手腕与手指，等前臂轻松后再进下一组'
      }
    ]
  },
  {
    id: '4B',
    group: '步骤 4 · 满拳整合与抓握',
    shortName: '4B 阶梯抓握细杆',
    name: '阶梯抓握细杆',
    optional: false,
    durationLabel: '3.4 分钟',
    setsLabel: '15 次 × 抠紧 6 秒 / 充分放松 8 秒',
    image: './public/images/step-4b-pen-grip.svg',
    imageCaption: '中指指肚紧抠细杆不漏缝：1.5cm 粗笔 → 1cm 中性笔 → 0.6cm 筷子',
    badge: '阶梯进阶',
    summary: '握住对应周次的圆柱杆，重点让左手中指指肚紧贴杆身抠紧 6–8 秒不漏缝，次间歇 5 秒。',
    weekTips: {
      1: '第 1 周器材：直径约 1.5cm 粗笔 / 马克笔，重点找满指腹贴合感。',
      2: '第 2 周器材：过渡到直径约 1.0cm 中性笔，进一步向掌心收拢。',
      3: '第 3 周器材：确认骨愈合后升级 0.6cm 筷子，并可搭配软质康复握力泥。',
      4: '第 4 周提示：巩固握感；体检前 3 天停用大负荷抓握，保持手指纤细不肿。'
    },
    tips: [
      '确认左手中指指肚实打实贴紧笔杆/筷子，不留空隙',
      '发力控在 70%–80% 平稳收紧，避免暴力猛攥引发肌腱炎',
      '次间充分伸展放松，确保第 15 次动作质量依然标准'
    ],
    sets: 15,
    phases: [
      {
        label: '中指指肚抠紧',
        voice: '指肚抠紧',
        duration: 6,
        compactDuration: 7,
        type: 'work',
        hint: '贴紧杆身不漏缝，70%–80% 平稳持续发力'
      },
      {
        label: '松手伸展休息',
        voice: '松开伸展',
        duration: 8,
        compactDuration: 5,
        type: 'rest',
        hint: '彻底松开并轻轻伸展手指，防止后半程乏力漏缝'
      }
    ]
  },
  {
    id: '5A',
    group: '步骤 5 · 伸直定型与收尾',
    shortName: '5A 全力伸直',
    name: '五指并拢全力伸直',
    optional: false,
    durationLabel: '50 秒',
    setsLabel: '5 次 × 绷直 5 秒 / 歇 5 秒',
    image: './public/images/step-5a-extension.svg',
    imageCaption: '五指并拢用力伸平绷直 5 秒，守住直度外观不弯屈',
    badge: '守住直度',
    summary: '练完屈曲后必须做五指并拢全力伸直 5 次，每次末端绷直定住 5 秒，防止出现伸直受限影响体检外观。',
    tips: [
      '五指紧密并拢，从指根到指尖全力伸平绷直',
      '每次在最直位置定住 5 秒，守住矫形后的完美直度',
      '练完 30 分钟内检验：酸痛是否基本消退？'
    ],
    sets: 5,
    phases: [
      {
        label: '五指并拢绷直',
        voice: '五指并拢，全力绷直',
        duration: 5,
        type: 'work',
        hint: '把中指彻底伸直放平，末端定住 5 秒'
      },
      {
        label: '自然放松',
        voice: '自然放松',
        duration: 5,
        compactDuration: 3,
        type: 'rest',
        hint: '从容回落放松，准备下一次全力伸直'
      }
    ]
  },
  {
    id: '5B',
    group: '步骤 5 · 伸直定型与收尾',
    shortName: '5B 抬高冰敷',
    name: '抬高手腕冰敷（按需）',
    optional: true,
    defaultEnabled: false,
    durationLabel: '10 分钟',
    setsLabel: '1 组 × 10 分钟（隔毛巾）',
    image: './public/images/step-5b-ice-elevate.svg',
    imageCaption: '发胀/发红/发烫时手腕垫高超过心脏高度，隔薄毛巾冰敷 10 分钟',
    badge: '按需消炎',
    summary: '练完若感觉手指发胀、发红或发烫，将左手抬高超过心脏水平，隔一层薄毛巾冰敷 10 分钟。',
    tips: [
      '手腕垫高高于心脏，利用重力辅助静脉与淋巴回流',
      '冰袋外务必垫一层薄干毛巾，严禁冰块直接贴皮肤防冻伤',
      '若平时练完无明显肿热，可关闭此项直接结束'
    ],
    sets: 1,
    phases: [
      {
        label: '抬高手腕冰敷',
        voice: '抬高手腕超过心脏，隔毛巾冰敷十分钟',
        duration: 600,
        type: 'prep',
        hint: '保持手高过心脏，静心休息 10 分钟'
      }
    ]
  }
];

export const FOUR_WEEK_ROADMAP = [
  {
    week: 1,
    days: '第 1–7 天',
    title: '确权打底期',
    badge: '拍片复查 + 建基线',
    focus: '就近拍最新左手中指正侧位 X 光片确认骨性愈合；早晚 2 轮把动作做标准；建立每 3 天一次的毫米数基线。',
    bullets: [
      '核心安全前提：全面上量前拍左手中指正侧位 X 光片确认骨愈合',
      '4A 放置—保持：手腕微抬 15°，降低指深屈肌腱代偿难度',
      '4B 阶梯抓握：使用直径约 1.5cm 粗笔',
      '每 3 天晚间消肿后测量并拍照记录「全力满拳时中指指尖距远端掌横纹毫米数」'
    ]
  },
  {
    week: 2,
    days: '第 8–14 天',
    title: '角度攻坚期',
    badge: '14 天关键检验点',
    focus: '手腕逐步放平至 0°，细化抓握杆径；第 14 天做硬核复盘，检验指尖距掌横纹是否明显缩小。',
    bullets: [
      '4A 放置—保持：手腕由微抬 15° 逐步放平至 0° 中立位',
      '4B 阶梯抓握：过渡到 1.0cm 中性笔',
      '耐力稳健、次日无更肿更僵时，可视情况酌情加至每日 3 轮',
      '★ 第 14 天硬检验：目标缩小 5–8mm 以上；若规范练满 14 天进展不足 2mm，及时挂三甲/积水潭康复科做超声波 + 定制静态渐进支具'
    ]
  },
  {
    week: 3,
    days: '第 15–21 天',
    title: '力量整合期',
    badge: '纯自主满拳 + 细杆进阶',
    focus: '确认骨性愈合后去掉辅助，练纯自主满拳与慢放离心控制，升级筷子抓握与软质康复握力泥。',
    bullets: [
      '确认 X 光片骨性愈合后，4A 逐步减少右手补压，练纯自主满拳 + 慢放离心',
      '4B 阶梯抓握：升级至 0.6cm 筷子，并可配合软质康复握力泥提升末节肌力',
      '持续关注次日晨起僵硬感，切忌盲目猛攥导致屈肌腱鞘炎'
    ]
  },
  {
    week: 4,
    days: '第 22–28 天',
    title: '冲刺保态期',
    badge: '流畅切换 + 体检前减量',
    focus: '打磨满拳与五指并拢伸直的流畅切换；体检前 3 天主动减量保状态，确保手指消肿美观。',
    bullets: [
      '练稳「连续平稳握拳 ↔ 五指并拢全力伸直」无缝切换，无发抖与卡顿',
      '★ 体检前 3 天主动减量：停用 2B 软绷带与大负荷抓握，保留轻柔活动维持灵活',
      '保住外观不浮肿、不发红、伸直利落、握拳紧实'
    ]
  }
];

export const RED_FLAGS = [
  {
    level: 'danger',
    title: '绷带下循环/神经报警',
    detail: '2B 软绷带兜弯时，指甲发白、发紫、发凉或指腹发麻 → 立刻解开！'
  },
  {
    level: 'warning',
    title: '炎症超负荷信号',
    detail: '出现夜间静息痛，或红肿发烫经抬高冰敷 24 小时仍不退 → 停训 1–2 天并降低训练强度。'
  },
  {
    level: 'warning',
    title: '神经异常排查',
    detail: '悬空发力微抖属正常肌力磨合；但若出现「静息平放也抖」或「指腹持续麻木」→ 及时复查神经。'
  },
  {
    level: 'info',
    title: '两条黄金客观检验',
    detail: '① 练完 30 分钟内酸痛基本消退；② 次日晨起无更肿、更红、更僵。同时满足说明强度刚刚好。'
  }
];

export const REFERENCE_VIDEOS = [
  {
    title: 'DIP & PIP 单关节阻挡演示',
    channel: 'Midlands Orthopaedics',
    timestamps: '00:03–00:20 DIP阻挡 · 00:21–00:47 PIP阻挡',
    url: 'https://www.youtube.com/watch?v=mK-0ksxPEeU'
  },
  {
    title: '手指僵硬三大核心训练',
    channel: 'Virtual Hand Care',
    timestamps: '01:35–03:40 DIP阻挡 · 03:42–05:15 PIP阻挡 · 05:19–07:10 勾拳',
    url: 'https://www.youtube.com/watch?v=yN024C1AjSk'
  },
  {
    title: '改善手指僵硬 5 种方法（含软绑带）',
    channel: 'Virtual Hand Care',
    timestamps: '02:23–03:52 C字卷压 · 05:12–07:47 软绑带长时牵伸',
    url: 'https://www.youtube.com/watch?v=wcPD6BB5TKE'
  },
  {
    title: '3 分钟肌腱滑动全套跟练',
    channel: 'Virtual Hand Care',
    timestamps: '01:35–02:40 直手-勾拳-满拳 · 02:48–04:18 全套滑动',
    url: 'https://www.youtube.com/watch?v=Tsxd2u57Rrg'
  }
];

export function computeStepSeconds(step) {
  const perSet = step.phases.reduce((sum, p) => sum + p.duration, 0);
  // Last set skips trailing rest phase if rest is at the end and sets > 1
  if (step.sets > 1 && step.phases[step.phases.length - 1].type === 'rest') {
    return perSet * step.sets - step.phases[step.phases.length - 1].duration;
  }
  return perSet * step.sets;
}

export function formatSeconds(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}
