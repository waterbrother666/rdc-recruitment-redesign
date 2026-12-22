// 两版样稿共用的内容：五个方向的文字（由现有介绍精简改写，事实不变）、流程阶段、校验规则、示例人物
(function () {
  const directions = [
    {
      id: 'fe', code: 'FE', name: '前端', full: 'Web 前端开发组', groupType: 1,
      tagline: '用 HTML、CSS 和 JavaScript 把网站界面和交互做好，让用户用得舒服。',
      reqTitle: '技术要求',
      reqs: ['对 C 语言有基本理解', '前端零基础也可以，有学习热情', '有审美或 PS 基础会加分']
    },
    {
      id: 'be', code: 'BE', name: '后台', full: '后台开发组', groupType: 2,
      tagline: '专注 Java Web 开发。安卓端和网页端都要靠后台和服务器沟通，才算完整的产品。',
      reqTitle: '技术要求',
      reqs: ['有基本的 C 语言基础', '对 Java 感兴趣，想学数据库和服务器', '学习能力强，有团队协作精神']
    },
    {
      id: 'ui', code: 'UI', name: 'UI', full: 'UI 设计组', groupType: 3,
      tagline: '设计用户界面：平面、网页和移动应用，让操作舒适、简单、自由。',
      reqTitle: '技术要求',
      reqs: ['有良好的审美或丰富的想象力', '对设计充满兴趣']
    },
    {
      id: 'an', code: 'AN', name: '安卓', full: 'Android 开发组', groupType: 5,
      tagline: 'RDC 安卓 App 项目的核心研发团队，用 Java 做主流 App，也欢迎把新点子做成 App 或小游戏。',
      reqTitle: '技术要求',
      reqs: ['C 语言基础扎实，有 Java 或安卓基础更佳', '热爱技术，善于自主钻研', '有责任感']
    },
    {
      id: 'ai', code: 'AI', name: 'AI', full: 'AI 组', groupType: 4,
      tagline: '挖掘数据、分析数据，既重基础原理，也落到项目。研发中心最年轻的小组。',
      reqTitle: '学习方式',
      reqs: ['自由学习，定期交流', '鼓励向感兴趣的方向大胆探索', '组员互相督促、交流经验']
    }
  ];

  const stages = ['报名', '面试', '一轮考核', '二轮考核'];

  // 后台的进度编号（0 到 10）换算成：走到第几个阶段、处于什么状态
  function stageOf(progress) {
    const p = Number(progress) || 0;
    if (p <= 0) return { step: 0, state: 'none' };
    if (p >= 10) return { step: 4, state: 'done' };
    const step = p <= 3 ? 1 : p <= 6 ? 2 : 3;
    return { step, state: ['reserve', 'reserved', 'failed'][(p - 1) % 3] };
  }

  const rules = {
    name: (v) => /^[\p{Script=Han}·•]{2,20}$/u.test(v || ''), // 所有汉字，含生僻字
    sex: (v) => v === 0 || v === 1,
    sid: (v) => /^(312400|322400)\d{4}$/.test(v || ''),
    phone: (v) => /^1(3\d|4[5-9]|5[0-35-9]|6[2567]|7[0-8]|8\d|9[0-35-9])\d{8}$/.test(v || ''),
    academy: (v) => v !== null && v !== undefined && v !== '',
    klass: (v) => !!v,
    intro: (v) => !!(v && v.trim()) && v.length <= 300
  };

  const sample = {
    user: {
      name: '张三', sex: 0, sid: '3124000001', phone: '13800000000', academy: 0, klass: '计算机类1班',
      intro: '我对前端开发很感兴趣，自学过一些网页基础，希望加入工作室继续学习。', dir: 0
    },
    progress: 4,
    slot: '10 月 12 日 14:00',
    days: [['10 月 12 日', '周六', [3, 0, 5, 2, 6, 1, 0, 4]], ['10 月 13 日', '周日', [6, 6, 4, 5, 3, 6, 2, 6]], ['10 月 14 日', '周一', [0, 2, 6, 6, 5, 0, 6, 3]]].map(([date, week, remain]) => ({
      date, week,
      slots: ['14:00–14:30', '14:30–15:00', '15:00–15:30', '15:30–16:00', '19:00–19:30', '19:30–20:00', '20:00–20:30', '20:30–21:00'].map((time, i) => ({ time, remain: remain[i] }))
    }))
  };

  // 通知展开后的正文（示例）
  const details = [
    '',
    '我们已经收到你的报名信息。在首页点“去预约”，选一个面试场次。',
    '场次印在你的通行证上。时间有变化，可以在预约页改到别的场次。',
    '感谢你来参加面试，欢迎继续关注 RDC。',
    '在首页点“去预约”，选一个一轮考核场次。',
    '场次印在你的通行证上。时间有变化，可以在预约页改到别的场次。',
    '感谢你的参与，欢迎继续关注 RDC。',
    '二轮考核是最后一关。在首页点“去预约”，选一个场次。',
    '场次印在你的通行证上。时间有变化，可以在预约页改到别的场次。',
    '感谢你一路走到这里，欢迎继续关注 RDC。',
    '你的通行证已经换成正式成员证，欢迎加入 RDC。'
  ];

  // 各进度下首页显示的最新一条消息（示例）
  const messages = [
    '',
    '报名成功，请预约面试时间。',
    '面试已预约，请按时到场。',
    '很遗憾，你未通过面试。',
    '你已通过面试，请预约一轮考核时间。',
    '一轮考核已预约，请按时到场。',
    '很遗憾，你未通过一轮考核。',
    '你已通过一轮考核，请预约二轮考核时间。',
    '二轮考核已预约，请按时到场。',
    '很遗憾，你未通过二轮考核。',
    '恭喜，你已通过全部考核。'
  ];

  const hints = { name: '请填中文姓名', sid: '学号共 10 位，以 312400 或 322400 开头', phone: '请填 11 位手机号' };

  const emptyUser = () => ({ name: '', sex: null, sid: '', phone: '', academy: null, klass: '', intro: '', dir: 0 });

  window.RDC = {
    directions, stages, stageOf, rules, sample, emptyUser, messages, details, hints,
    intro: '广东工业大学计算机工程研发中心，2001 年成立，计算机学院最老牌的技术团队，做互联网、安卓应用、数据库和图形图像。',
    academies: window.RDC_SCHOOL.academies,
    classes: window.RDC_SCHOOL.classes
  };
})();
