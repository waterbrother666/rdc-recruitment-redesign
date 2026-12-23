(function () {
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const app = $('#app'), marks = $('#marks'), nav = $('#nav');
  const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const wait = (ms) => new Promise((r) => setTimeout(r, STILL || document.hidden ? 0 : ms));
  // 让人看完字的停留：减少动态时照样停，页面切到后台时等回来再算
  const hold = async (ms) => {
    for (;;) {
      if (document.hidden) await new Promise((r) => document.addEventListener('visibilitychange', r, { once: true }));
      else { await new Promise((r) => setTimeout(r, ms)); if (!document.hidden) return; }
    }
  };
  // 念给用屏幕朗读的人听
  let sayTimer = 0;
  function say(t) { clearTimeout(sayTimer); $('#live').textContent = ''; sayTimer = setTimeout(() => { $('#live').textContent = t; }, 60); }
  function toast(t, good) { RDCUI.toast(t); $('.toast').classList.toggle('good', !!good); say(t); }

  /* ================= 内容 ================= */
  const KEYS = ['fe', 'be', 'ui', 'an', 'ai'];
  const DIR = {
    fe: ['前端', 'Web 前端开发组', '把网站界面和交互做好，让用户用得舒服。', '对 C 语言有基本理解，前端零基础也可以；有审美或 PS 基础会加分。'],
    be: ['后台', '后台开发组', '做 Java Web。安卓端和网页端都要靠后台，才算完整的产品。', '有基本的 C 语言基础，想学数据库和服务器，有团队协作精神。'],
    ui: ['UI', 'UI 设计组', '设计平面、网页和移动应用的界面，让操作舒适、简单、自由。', '有良好的审美或丰富的想象力，对设计充满兴趣。'],
    an: ['安卓', 'Android 开发组', '用 Java 做主流 App，也欢迎把新点子做成 App 或小游戏。', 'C 语言基础扎实，有 Java 或安卓基础更好；善于自主钻研，有责任感。'],
    ai: ['AI', 'AI 组', '挖掘数据、分析数据，既重基础原理，也落到项目。', '自由学习，定期交流，鼓励向感兴趣的方向大胆探索。']
  };
  const FLOOR = ['面试', '一轮考核', '二轮考核', '录取'];
  const LABEL = { dir: '方向', name: '姓名', sex: '性别', sid: '学号', phone: '手机号', klass: '学院和班级', intro: '自我介绍' };
  // 没填的和填错的分开说
  const NONE = { name: '还没填姓名', sex: '请选性别', sid: '还没填学号', phone: '还没填手机号', klass: '还没选学院和班级', intro: '还没填自我介绍' };
  const TIP = { name: '姓名要填中文', sid: '学号不对', phone: '手机号不对' };
  const empty = (k) => k === 'sex' ? S.form.sex === null : !String(S.form[k] || '').trim();
  const bare = (t) => t.replace(/\s/g, ''); // 名字中间的空格不算错
  const OK = {
    dir: (f) => !!f.dir, name: (f) => RDC.rules.name(bare(f.name)), sex: (f) => RDC.rules.sex(f.sex), sid: (f) => /^3[12]\d{8}$/.test(f.sid),
    phone: (f) => RDC.rules.phone(f.phone), klass: (f) => !!f.klass, intro: (f) => RDC.rules.intro(f.intro)
  };
  const ORDER = Object.keys(LABEL);
  const blank = () => ({ dir: null, name: '', sex: null, sid: '', phone: '', academy: null, klass: '', intro: '' });
  const SAMPLE = Object.assign(blank(), RDC.sample.user, { dir: 'ui', intro: '平时爱琢磨界面怎么摆才顺手，自学过一些设计软件，想和大家一起做出真的产品。' });
  const DAYS = RDC.sample.days.map((d) => ({ date: d.date.replace(/ /g, ''), week: d.week, slots: d.slots.map((s) => ({ time: s.time.slice(0, 5), remain: s.remain })) }));

  // seen：已经看过的结果，通过的一幕只放一次
  const S = { view: '', sel: null, form: blank(), user: null, progress: 0, slot: null, pick: null, edit: false, change: false, cal: false, closed: false, busy: false, note: '', seen: new Set(), run: 0, turn: 0 };

  /* ================= 小楼 ================= */
  const A = HOUSE_META.anchors, stage = HouseStage.create($('#stage'), HOUSE_META);
  const one = (k, v = 1) => ({ fe: 0, be: 0, ui: 0, an: 0, ai: 0, [k]: v });
  const ALL = { fe: 1, be: 1, ui: 1, an: 1, ai: 1 };
  // 每个进度的天色：0 白天，1 傍晚，2 蓝调，3 夜里
  const SKY = [0, 0, 1, 1, 2, 2.35, 2.35, 2.5, 2.8, 2.8, 3];
  const scene = { time: 0, room: one('ui', 0), floor: [0, 0, 0], roof: 0, open: 0, friend: null, party: 0 };
  // 天色从傍晚往蓝调走，画面上的字换成米白；a、b 是暗的程度，和画面用同一条曲线
  const sky = { a: 0, b: 0, t0: 0, ms: 0, timer: 0 };
  function look(to, ms) {
    Object.assign(scene, to);
    if (STILL || document.hidden) ms = 0;
    const go = stage.set({ ...scene, room: { ...scene.room }, floor: scene.floor.slice() }, ms || 0);
    if (!ms) dusk(scene.time, 0);
    go.then((time) => { if (time !== null) dusk(time, ms || 0); }); // 图要现取时，字色跟着画面真正开始变的那一刻走
  }
  function dusk(time, ms) {
    $$('#sky i').forEach((e, i) => { e.style.opacity = i <= Math.round(time) ? 1 : 0; });
    const end = Math.min(1, Math.max(0, time - 1)); if (end === sky.b) return;
    const t = performance.now(), p = sky.ms ? Math.min(1, (t - sky.t0) / sky.ms) : 1, at = sky.a + (sky.b - sky.a) * p * p * (3 - 2 * p);
    Object.assign(sky, { a: at, b: end, t0: t, ms }); clearTimeout(sky.timer);
    const go = () => { app.classList.toggle('night', end > .5); tone(); }, need = (.22 - at) / (end - at); // 天空一过傍晚就先暗下来，字跟着早一点换
    if (!ms || need <= 0 || need >= 1) go(); else { let q = need; for (let i = 0; i < 4; i++) q -= (q * q * (3 - 2 * q) - need) / Math.max(.2, 6 * q * (1 - q)); sky.timer = setTimeout(go, ms * Math.min(1, Math.max(0, q)) - 120); }
  }
  // 画面要用的图到齐了才走下一步：换字色、弹对勾、开始计时都从那时算起，等的时候保持原来的画面、点不动
  const full = (to) => ({ ...scene, ...to });
  function gate(ms, states, go) {
    const id = ++S.turn, less = ms ? stage.need(states.map(full)) : null;
    if (!less) { free(); go(); return; }
    S.busy = true; app.classList.add('locked');
    late(less).then(() => { if (id === S.turn) { free(); go(); } });
  }
  const late = (job) => Promise.race([job, new Promise((r) => setTimeout(r, 10000))]); // 网太慢也不能一直等
  function free() { S.busy = false; app.classList.remove('locked'); $$('.busy').forEach((b) => b.classList.remove('busy')); }
  // 各进度平时亮的灯：走过的楼层留一点，正在办的这层亮，没通过全灭
  function lamps(p, k) {
    const { step, state } = RDC.stageOf(p), floor = [0, 0, 0];
    if (state === 'done') return { floor: [1, 1, 1], roof: 1, room: { ...ALL }, party: 1 };
    if (state !== 'failed') { for (let i = 0; i < step - 1; i++) floor[i] = .34; floor[step - 1] = state === 'reserved' && step === 1 ? .5 : 1; }
    return { floor, roof: 0, room: one(k, state === 'failed' || step === 1 ? 0 : .35), party: 0 };
  }
  const at = (p, k, open = 0) => ({ time: SKY[p], ...lamps(p, k), open, friend: null });

  /* 门牌和楼层名：跟着镜头走，字不跟着缩放 */
  const CK = '<svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>', GT = '<svg viewBox="0 0 24 24"><path d="M9.500 6.500L15 12l-5.500 5.500"/></svg>';
  const pin = {}, lab = [];
  KEYS.forEach((k) => {
    const b = pin[k] = document.createElement('button');
    b.type = 'button'; b.className = 'pin door'; b.innerHTML = `<span>${DIR[k][0]}</span>`; b.pos = A[k];
    b.onclick = () => choose(k);
    marks.appendChild(b);
  });
  const mine = document.createElement('button');
  mine.type = 'button'; mine.className = 'pin'; mine.pos = A.ui;
  mine.onclick = () => openForm(true);
  marks.appendChild(mine);
  FLOOR.forEach((n, i) => {
    const e = document.createElement('div');
    e.className = 'lab'; e.pos = A['f' + (i + 1)];
    marks.appendChild(e); lab.push(e);
  });
  function signs({ doors = false, form = false, floors = false, cur = 0, off = false, passed = 0 }) {
    KEYS.forEach((k) => { pin[k].classList.toggle('show', doors); pin[k].classList.toggle('on', S.sel === k); pin[k].setAttribute('aria-pressed', S.sel === k); });
    mine.classList.toggle('show', form);
    if (form) { mine.pos = A[S.user.dir]; mine.innerHTML = `<span>${DIR[S.user.dir][0]} 报名表${GT}</span>`; }
    if (!floors) lab.forEach((e) => e.classList.remove('show')); // 收起来时原样淡掉，不先变回没走过的样子
    else lab.forEach((e, i) => {
      const c = cur === i + 1, html = `<span>${i < passed ? CK : ''}${FLOOR[i]}</span>`, cls = 'lab' + (i < passed ? ' pass' : '') + (c ? ' cur' : '') + (c && off ? ' off' : '');
      if (e.last !== cls) { e.innerHTML = html; e.last = cls; }
      e.className = cls + ' show' + (e.classList.contains('cut') ? ' cut' : '');
    });
    measure(); paintCam();
  }
  function measure() {
    [mine, ...KEYS.map((k) => pin[k])].forEach((e) => { e.half = e.firstChild ? e.firstChild.offsetWidth / 2 : 0; });
    lab.forEach((e) => { e.wide = e.firstChild ? e.firstChild.offsetLeft + e.firstChild.offsetWidth : 0; });
  }

  /* 镜头 */
  const now = { x: 0, y: 0, s: 1 };
  let raf = 0, goal = null, shot = null;
  function paintCam() {
    stage.camera(now);
    const W = app.clientWidth;
    for (const e of marks.children) {
      const x = now.x + e.pos[0] * now.s;
      e.style.transform = `translate(${x}px,${now.y + e.pos[1] * now.s}px)`;
      if (e.half) e.style.setProperty('--dx', Math.max(0, e.half + 9 - x) - Math.max(0, x + e.half + 9 - W) + 'px');
      if (e.wide) e.classList.toggle('cut', x + e.wide > W); // 镜头还没拉开、写不下时先不露，免得被屏幕边切掉半个字
    }
    if (paper.held) paper.put(1);
  }
  function moveCam(to, ms) {
    goal = to;
    app.classList.toggle('tight', to.s < .96);
    cancelAnimationFrame(raf);
    if (!ms || STILL || document.hidden) { Object.assign(now, to); paintCam(); return; }
    const a = { ...now }, t0 = performance.now(), W = app.clientWidth / 2, H = app.clientHeight / 2;
    // 按屏幕中心对着的那一点来推，放大和平移是一个动作
    const c0 = [(W - a.x) / a.s, (H - a.y) / a.s], c1 = [(W - to.x) / to.s, (H - to.y) / to.s], k = to.s / a.s;
    (function step(t) {
      const p = Math.min(1, Math.max(0, (t - t0) / ms)), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      const s = a.s * Math.pow(k, e), q = Math.abs(k - 1) < .02 ? e : (1 - Math.pow(k, -e)) / (1 - 1 / k);
      now.s = s; now.x = W - (c0[0] + (c1[0] - c0[0]) * q) * s; now.y = H - (c0[1] + (c1[1] - c0[1]) * q) * s;
      if (p === 1) Object.assign(now, to);
      paintCam();
      if (p < 1) raf = requestAnimationFrame(step);
    })(t0);
  }
  // 按面板实际高度算镜头：home 整栋楼加门牌，full 整栋楼不带门牌，small 缩小让位，open 推近到掀开的那一层，room 推到一间房
  const T = A.bounds[1] - 15, B = A.bounds[3], BASE = A.ai[0] - A.fe[0]; // 屋檐尖比 bounds 再高一点
  function frame(kind, panel, arg) {
    const W = app.clientWidth, H = app.clientHeight, bottom = H - panel.offsetHeight, low = H <= 700, wide = (W - 30) / (BASE * 1.151);
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mid = W / 2, by = low && W < 340 ? 14 : 0; // 又矮又窄的手机：楼往右让，不压住左上角的标题
    if (kind === 'open') {
      const b = A.openBox[arg], t = low ? 44 : 88, h = bottom - t, s = clamp(Math.min((W - 20) / (b[2] - b[0]), (h - 6) / (b[3] - b[1])), .6, 1.9);
      return { s, x: mid + by - (b[0] + b[2]) / 2 * s, y: t + h * .43 - (b[1] + b[3]) / 2 * s + Math.max(0, (b[3] - b[1]) / 2 * s - h * .43) };
    }
    if (kind === 'room') { // 底座最前面的角停在对勾上方，房间放到正中
      const q = A.rooms[arg].flat(), c = (Math.min(...q.map((p) => p[0])) + Math.max(...q.map((p) => p[0]))) / 2;
      const s = (arg === 'ui' ? 1.786 : 1.62) * Math.min(W / 375, (bottom - 40) / 530);
      return { s, x: mid - c * s, y: bottom - (low ? 34 : 44) - B * s };
    }
    const top = low ? 56 : S.view === 'pre' ? 108 : kind === 'full' ? 104 : 72;
    if (kind === 'small') {
      const t = low ? 46 : 92, s = clamp(Math.min(wide, (bottom - 12 - t) / (B - T)), .42, .8);
      return { s, x: mid + by - A.ui[0] * s, y: Math.max(t - T * s, bottom - 12 - B * s) };
    }
    const tail = kind === 'full' ? (low ? 30 : 42) : low ? 53 : 63, foot = kind === 'full' ? B : A.ui[1];
    const s = clamp(Math.min(wide, (bottom - tail - top) / (foot - T)), .4, 1.3), rest = bottom - tail - top - (foot - T) * s;
    // 楼层名写不下时，楼往左让一点；眼下这一层的牌子一定要写得下
    const over = (l) => Math.max(0, ...l.map((e) => mid + (e.pos[0] - A.ui[0]) * s + (e.classList.contains('cur') ? 9 : 6) + e.firstChild.offsetWidth + 7 - W)), up = lab.filter((e) => e.classList.contains('show'));
    return { s, x: mid - A.ui[0] * s - Math.max(Math.min(over(up), 8), over(up.filter((e) => e.classList.contains('cur')))), y: bottom - tail - rest * .5 - foot * s };
  }

  /* 报名表飞进房间：从收起的表格里抽出一张，沿弧线落到小人手里，拖一道光 */
  const paper = {
    el: $('#paper'), box: $('#paper div'), cv: $('#trail'), held: false, trail: [], hit: 0, raf: 0,
    // 在小人手里的样子：图里四个角的位置，换成纸的中心和两条边
    pose() {
      const [a, b, , d] = A.paper[S.user.dir], q = A.paper[S.user.dir], m = [(b[0] - a[0]) / 72, (b[1] - a[1]) / 72, (d[0] - a[0]) / 94, (d[1] - a[1]) / 94], k = Math.sqrt(m[0] * m[3] - m[1] * m[2]);
      return { at: [0, 1].map((i) => q.reduce((s, p) => s + p[i], 0) / 4), k, m: m.map((v) => v / k) };
    },
    put(k) {
      const h = this.pose(), s = h.k * now.s * k;
      this.el.style.transform = `translate(${now.x + h.at[0] * now.s}px,${now.y + h.at[1] * now.s}px)`;
      this.box.style.transform = `matrix(${h.m.map((v) => v * s).join()},0,0)`;
    },
    fly(id, ms) {
      if (STILL || document.hidden) { this.el.className = 'fly'; this.held = true; this.put(1); return Promise.resolve(); }
      const W = app.clientWidth, H = app.clientHeight, t0 = performance.now(), from = [W / 2, H * .64], h = this.pose(), tilt = [Math.cos(-.18), Math.sin(-.18), -Math.sin(-.18), Math.cos(-.18)];
      this.held = false; this.trail = []; this.hit = 0; this.el.className = 'fly';
      const clamp01 = (x) => Math.max(0, Math.min(1, x)), d = Math.min(3, devicePixelRatio || 1), g = this.cv.getContext('2d');
      this.cv.width = W * d; this.cv.height = H * d;
      return new Promise((done) => {
        const step = (t) => {
          if (id !== S.run) { this.stop(); done(); return; }
          const p = clamp01((t - t0) / ms);
          const u = p < .5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p), v = 1 - u, end = [now.x + h.at[0] * now.s, now.y + h.at[1] * now.s];
          if (p < 1) {
            const b = [W * .1, H * .42], c = [end[0] - W * .16, end[1] - H * .3];
            const at = [0, 1].map((i) => v * v * v * from[i] + 3 * v * v * u * b[i] + 3 * v * u * u * c[i] + u * u * u * end[i]);
            const s = 2.1 * Math.pow(h.k * now.s / 2.1, Math.pow(u, .8)) * (.86 + .14 * clamp01(p * 7)), m = h.m.map((q, i) => (tilt[i] * v + q * u) * s);
            this.el.style.opacity = clamp01(p * 9);
            this.el.style.transform = `translate(${at[0]}px,${at[1]}px)`;
            this.box.style.transform = `perspective(420px) matrix(${m.join()},0,0) rotateY(${360 * u * u * (3 - 2 * u)}deg) rotateX(${38 * Math.sin(Math.PI * u)}deg)`;
            if (p > .16) this.trail.push([at[0], at[1], t]);
          } else {
            if (!this.held) { this.held = true; this.hit = t; this.el.style.opacity = ''; done(); }
            const q = (t - this.hit) / 420;
            this.put(q < 1 ? 1 + .34 * Math.sin(Math.PI * q) * (1 - q) : 1);
          }
          this.glow(g, d, W, H, t, end);
          if (p < 1 || t - this.hit < 700) this.raf = requestAnimationFrame(step); else g.clearRect(0, 0, W * d, H * d);
        };
        step(t0);
      });
    },
    glow(g, d, W, H, t, end) {
      const LIFE = 780, end0 = this.hit || t, q0 = this.hit ? Math.min(1, (t - this.hit) / 640) : 0, fade = 1 - q0 * q0, L = this.trail = this.trail.filter((p) => end0 - p[2] < LIFE); // 到手以后弧线停在那里，慢慢淡掉
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round';
      [[15, 'rgba(255,190,70,', .2], [7, 'rgba(255,205,105,', .42], [3, 'rgba(255,253,244,', 1]].forEach(([w, c, a]) => {
        for (let i = 1; i < L.length; i++) {
          const k = (1 - (end0 - L[i][2]) / LIFE) * fade;
          g.strokeStyle = c + a * k * Math.sqrt(k) + ')'; g.lineWidth = w * (.3 + .7 * k);
          g.beginPath(); g.moveTo(L[i - 1][0], L[i - 1][1]); g.lineTo(L[i][0], L[i][1]); g.stroke();
        }
      });
      const q = this.hit ? (t - this.hit) / 640 : 1;
      if (q >= 0 && q < 1) { // 接住的那一下，纸后面亮一圈
        const r = 26 + 74 * (1 - Math.pow(1 - q, 3)), a = (1 - q) * (1 - q), f = g.createRadialGradient(end[0], end[1], 0, end[0], end[1], r);
        f.addColorStop(0, `rgba(255,232,170,${a})`); f.addColorStop(.5, `rgba(255,214,130,${a * .5})`); f.addColorStop(1, 'rgba(255,206,110,0)');
        g.fillStyle = f; g.beginPath(); g.arc(end[0], end[1], r, 0, 7); g.fill();
      }
    },
    stop() { cancelAnimationFrame(this.raf); this.held = false; this.el.style.opacity = ''; if (this.el.classList.contains('fly')) this.el.className = 'gone'; this.cv.width = 1; }
  };

  /* ================= 面板 ================= */
  const PN = { pre: $('#pre'), form: $('#form'), time: $('#time'), card: $('#card'), ticket: $('#ticket'), done: $('#done'), moment: $('#moment') };
  function title(t, sub) { $('span', nav).textContent = t; nav.classList.toggle('hide', !t); nav.classList.toggle('sub', !!sub); $('#who').classList.toggle('hide', S.view !== 'pre'); }
  // 旧面板先收，镜头开始走，新面板再升起来。返回这一次的编号，编号变了说明已经去了别处
  function panel(name, cam, ms) {
    Object.keys(PN).forEach((k) => { if (k !== name) PN[k].classList.remove('on'); PN[k].classList.remove('ready'); });
    shut(); $('#skip').hidden = true;
    paper.stop(); if (name !== 'done') stage.fx.clear();
    const p = PN[name], id = ++S.run; S.turn += 1;
    shot = [name, ...cam];
    moveCam(frame(cam[0], p, cam[1]), ms);
    // 从掀开的楼层拉回整栋楼时镜头走得远，票根晚一点起，不压住还在路上的牌子
    wait(ms ? Math.min(ms > 1000 && cam[0] === 'home' ? 480 : 300, ms * .44) : 0).then(() => { if (id === S.run) rise(p, id, ms); });
    tone();
    return id;
  }
  // 同一块面板要换内容时，先留一份旧的收下去
  function leave(p) {
    if (!p.classList.contains('on')) return;
    const old = p.cloneNode(true);
    old.classList.add('old'); old.classList.remove('ready'); old.removeAttribute('id'); old.dataset.id = p.id;
    p.after(old);
    p.style.transition = 'none'; p.classList.remove('on', 'ready'); void p.offsetWidth; p.style.transition = '';
    old.classList.remove('on');
    setTimeout(() => old.remove(), 420);
  }
  function rise(p, id, ms) {
    p.classList.add('on');
    wait(ms ? 560 : 0).then(() => { if (id !== S.run) return; p.classList.add('ready'); if (ms) land(p); });
  }
  // 换页后把焦点放到新一页的标题上，键盘和朗读从这里接着走；外框里没在操作这一版时不抢
  function land(p) {
    const a = document.activeElement; if (!document.hasFocus() || a && a !== document.body && a.offsetParent && getComputedStyle(a).visibility !== 'hidden' && !a.closest('.old')) return;
    const h = p.id === 'form' ? $('span', nav) : $('h1, h2', p); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }

  /* 弹层：打开时焦点进去，后面的点不到；关上后还给原来的按钮 */
  let sheet = null, opener = null;
  function lift(m, from) { sheet = m; opener = from; m.classList.add('on'); for (const e of app.children) if (e !== m && e.id !== 'live') e.inert = true; const h = $('h2', m); h.tabIndex = -1; h.focus({ preventScroll: true }); }
  function shut() { if (!sheet) return; const o = opener; sheet.classList.remove('on'); sheet = opener = null; for (const e of app.children) e.inert = false; if (o && document.hasFocus()) o.focus({ preventScroll: true }); }
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheet) shut(); });
  const instant = (fn) => { app.classList.add('now'); fn(); void app.offsetWidth; requestAnimationFrame(() => app.classList.remove('now')); setTimeout(() => app.classList.remove('now'), 60); };

  /* 对勾 */
  let uid = 0;
  function check(cls) {
    uid += 1;
    let rays = '';
    for (const m of [-140, -40]) for (const [d, r] of [[-20, 90], [0, 100], [20, 90]]) { const a = (m + d) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); rays += `M${(c * 79).toFixed(1)} ${(s * 79).toFixed(1)}L${(c * r).toFixed(1)} ${(s * r).toFixed(1)}`; }
    return `<i class="ck ${cls || ''}" aria-hidden="true"><svg viewBox="-130 -130 260 260"><defs><radialGradient id="h${uid}"><stop offset=".3" stop-color="#fff"/><stop offset=".62" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="m${uid}"><circle r="124" fill="url(#h${uid})"/></mask><linearGradient id="g${uid}" x2="0" y2="1"><stop stop-color="#FFDB85"/><stop offset="1" stop-color="#FFC043"/></linearGradient></defs>
      <g mask="url(#m${uid})"><circle class="h" r="124"/></g><circle class="p" r="60" stroke-width="5"/><circle class="r" r="59" fill="none" stroke="#FFC94F" stroke-opacity=".42" stroke-width="18"/><path class="y" d="${rays}" stroke-width="7.500" stroke-linecap="round"/><g class="d"><circle r="50" fill="url(#g${uid})"/><circle r="48.800" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.400"/><path class="t" pathLength="1" d="M-25 1L-6 21.500L38 -31" fill="none" stroke="#1F4D42" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/></g></svg></i>`;
  }
  const pop = (e) => { e.classList.remove('wait', 'hit'); void e.offsetWidth; e.classList.add('hit'); };

  /* 看方向 */
  const phrase = (t) => t.replace(/[^，。；]+[，。；]?/g, '<span>$&</span>'); // 只在标点后面换行
  function paintPre(anim) {
    const t = $('.txt', PN.pre), d = S.sel && DIR[S.sel];
    PN.pre.classList.toggle('none', !d);
    t.innerHTML = d ? `<h1>${d[1]}</h1><p class="lead">${phrase(d[2])}</p><p class="want">${phrase(d[3])}</p>` : `<h1>${S.closed ? '现在不能报名' : '选一个方向'}</h1><p class="lead">点一间房，看看里面的人做什么。</p>`;
    $('#toForm').classList.toggle('wait', S.closed); $('#toForm').disabled = S.closed;
    $('#toForm span').textContent = S.closed ? '现在不能报名' : d ? '报名' + (/^[A-Z]/.test(d[0]) ? ' ' : '') + d[0] : '';
    if (anim) { t.classList.remove('txt'); void t.offsetWidth; t.classList.add('txt'); }
  }
  // 选中一间，镜头朝那边让一点
  const lean = () => { const g = frame('home', PN.pre); if (S.sel) g.x -= (A[S.sel][0] - A.ui[0]) * .035; return g; };
  function choose(k) {
    if (S.view !== 'pre' || S.busy) return;
    S.sel = k; S.form.dir = k;
    const was = PN.pre.offsetHeight;
    paintPre(true);
    const grow = PN.pre.offsetHeight - was;
    if (grow && !STILL) PN.pre.animate([{ transform: `translateY(${grow}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.6, 0, .3, 1)' });
    look({ room: one(k) }, 420); say(`${DIR[k][1]}。${DIR[k][2]}`);
    signs({ doors: true, floors: true });
    const p = pin[k]; p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop');
    moveCam(lean(), 520);
  }
  const DAY = (k = S.sel) => ({ time: 0, floor: [0, 0, 0], roof: 0, open: 0, friend: null, party: 0, room: k ? one(k) : one('ui', 0) });
  function showPre(ms) {
    S.view = 'pre'; S.note = ''; S.edit = S.change = false; S.form.dir = S.sel;
    gate(ms, [DAY()], () => {
      if (ms) leave(PN.pre);
      paintPre(false); title('RDC 招新');
      look(DAY(), ms && 900); signs({ doors: true, floors: true });
      panel('pre', ['home'], ms); if (S.sel) moveCam(lean(), ms); tell(S.closed ? 'closed' : 'pre');
      stage.soon(KEYS.map((k) => full(DAY(k))));
    });
  }

  /* 报名表 */
  const F = (k) => $(`[data-k="${k}"]`, PN.form);
  const small = (k) => k === 'intro' ? $('small span', F(k)) : $('small', F(k));
  function paintForm() {
    const f = S.form;
    F('dir').innerHTML = KEYS.map((k) => `<button type="button" role="radio" aria-checked="${f.dir === k}" class="${f.dir === k ? 'on' : ''}" data-v="${k}">${DIR[k][0]}</button>`).join('');
    ORDER.slice(1).forEach((k) => { F(k).classList.remove('err'); small(k).textContent = LABEL[k]; });
    F('dir').classList.remove('err');
    [['name', f.name], ['sid', f.sid], ['phone', f.phone], ['intro', f.intro]].forEach(([k, v]) => { const e = $('#f-' + k); if (e.value !== v) e.value = v; });
    paintSex(); paintClass(); count();
    const ro = S.edit && [3, 6, 9, 10].includes(S.progress);
    PN.form.classList.toggle('ro', ro);
    $$('input, textarea', PN.form).forEach((e) => { e.readOnly = ro; });
    fit();
  }
  function paintSex() { $$('button', F('sex')).forEach((b) => { const on = Number(b.dataset.v) === S.form.sex && S.form.sex !== null; b.classList.toggle('on', on); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', on); }); }
  function paintClass() { const f = S.form; F('klass').classList.toggle('empty', !f.klass); $('b', F('klass')).textContent = f.klass || '选择班级'; if (f.klass) small('klass').textContent = RDC.academies[f.academy]; }
  const same = () => S.user && ORDER.concat('academy').every((k) => S.form[k] === S.user[k]);
  // 不能改时自我介绍全文展开
  function fit() { const t = $('#f-intro'); t.style.height = ''; if (PN.form.classList.contains('ro')) t.style.height = t.scrollHeight + 'px'; }
  function count() {
    const bad = ORDER.filter((k) => !OK[k](S.form)), left = bad.length, none = bad.filter(empty).length, b = $('#send');
    fit(); $('.ta i', PN.form).textContent = S.form.intro.length + '/300';
    $('span', b).textContent = left ? none ? `还差 ${none} 项` : `有 ${left} 项要改` : S.edit ? (same() ? '没有改动' : '保存') : '交表，去选面试时间';
    b.classList.toggle('wait', !!left || (S.edit && same()));
  }
  function clear(k) { if (F(k).classList.contains('err')) { F(k).classList.remove('err'); if (k === 'klass') paintClass(); else if (k !== 'dir') small(k).textContent = LABEL[k]; } count(); }
  function wrong(k) { const e = F(k); e.classList.remove('err'); void e.offsetWidth; e.classList.add('err'); if (k !== 'dir') small(k).textContent = empty(k) ? NONE[k] : TIP[k] || NONE[k]; }
  function openForm(edit, ms) {
    if (S.busy) return;
    S.view = 'form'; S.edit = !!edit;
    if (edit) S.form = Object.assign({}, S.user);
    paintForm(); title(edit ? '我的报名表' : '报名', true);
    $('.body', PN.form).scrollTop = 0;
    look({ room: one(S.form.dir), open: 0, party: 0 }, ms === undefined ? 640 : ms); signs({});
    panel('form', ['small'], ms === undefined ? 640 : ms); tell('apply'); ahead();
  }
  // 填表时先备好下一幕：交表是这个方向的房间，看完返回是原来那一页
  const FLY = (k) => ({ ...DAY(k), friend: k });
  function ahead() {
    const k = S.form.dir, p = S.progress;
    if (!S.edit) stage.soon([...KEYS.map((q) => full(DAY(q))), ...(k ? [full(FLY(k)), full(at(1, k, 1))] : [])]);
    else stage.soon([full(at(p, S.user.dir, S.note ? 0 : RDC.stageOf(p).state === 'reserve' ? RDC.stageOf(p).step : 0))]);
  }
  F('dir').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    S.form.dir = b.dataset.v; if (!S.edit) S.sel = b.dataset.v;
    $$('button', F('dir')).forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
    look({ room: one(S.form.dir) }, 420); clear('dir'); ahead();
  });
  F('sex').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; S.form.sex = Number(b.dataset.v); paintSex(); clear('sex'); });
  PN.form.addEventListener('input', (e) => {
    const k = e.target.id.slice(2), f = S.form; let v = e.target.value;
    if (k === 'sid' || k === 'phone') {
      const max = k === 'phone' ? 11 : 10, num = (t) => t.normalize('NFKC').replace(/\D/g, ''), at = num(v.slice(0, e.target.selectionStart)).length;
      let d = num(v);
      const over = f[k].length === max && d.length === max + 1;
      if (k === 'phone') d = d.replace(/^(00)?86(?=1\d{10}$)/, '');
      d = over ? f[k] : d.slice(0, max);
      if (d !== v) { e.target.value = v = d; const c = Math.min(over ? at - 1 : at, d.length); e.target.setSelectionRange(c, c); }
      if (over) return;
    }
    if (k === 'name' && !e.isComposing && /[.．・‧•]/.test(v)) e.target.value = v = v.replace(/[.．・‧•]/g, '·');
    f[k] = v; clear(k);
    // 填满自动去下一项
    if (k === 'sid' && v.length === 10 && !f.phone) $('#f-phone').focus({ preventScroll: true });
    if (k === 'phone' && v.length === 11) { if (!OK.phone(f)) wrong('phone'); else if (!f.klass) { e.target.blur(); openClass(); } }
  });
  PN.form.addEventListener('focusout', (e) => { const k = e.target.id && e.target.id.slice(2); if (k === 'name' && !PN.form.classList.contains('ro')) e.target.value = S.form.name = bare(S.form.name); if (k && S.form[k] && !OK[k](S.form)) wrong(k); });
  $('#toForm').onclick = () => { if (S.view === 'pre') openForm(false); };
  $('#send').onclick = async () => {
    if (S.busy || S.view !== 'form') return;
    const bad = ORDER.filter((k) => !OK[k](S.form));
    if (bad.length) {
      bad.forEach(wrong);
      const e = F(bad[0]), l = $('.body', PN.form); l.scrollTo({ top: e.offsetTop - l.offsetTop - 12, behavior: 'smooth' });
      if (['name', 'sid', 'phone', 'intro'].includes(bad[0])) $('#f-' + bad[0]).focus({ preventScroll: true });
      return;
    }
    if (S.edit && same()) return;
    const edit = S.edit, u = Object.assign({}, S.form, { name: bare(S.form.name), intro: S.form.intro.trim() });
    await busy($('#send'), async () => {
      S.user = u;
      if (edit) { S.edit = false; home(700); toast('已保存', true); return; }
      S.progress = 1; S.slot = null; S.cal = false; S.seen.clear();
      sent();
    }, edit ? [] : [FLY(u.dir)]);
  };
  // 转圈时把下一幕的图也等到
  async function busy(b, done, states = []) {
    S.busy = true; b.classList.add('busy'); app.classList.add('locked');
    if (document.activeElement) document.activeElement.blur();
    const id = ++S.turn;
    await Promise.all([wait(650), late(stage.need(states.map(full)))]);
    if (id !== S.turn) return;
    free(); done();
  }

  /* 学院班级：左边学院，右边按专业分组的班号，点班级就选好 */
  let aca = 0;
  function openClass() {
    if (S.busy || S.view !== 'form') return;
    aca = S.form.academy === null ? 0 : S.form.academy;
    paintAca(); lift($('#mask'), $('#pickClass'));
    const l = $('.aca'), on = $('.aca .on'); l.scrollTop = on.offsetTop - l.offsetTop - l.clientHeight / 2 + 24;
  }
  const closeClass = () => { if (sheet === $('#mask')) shut(); };
  function paintAca() {
    $('.aca').innerHTML = RDC.academies.map((n, i) => `<button type="button" data-i="${i}" aria-pressed="${i === aca}" class="${i === aca ? 'on' : ''}">${n}</button>`).join('');
    const g = new Map();
    RDC.classes[aca].forEach((n) => { const m = n.match(/^(.*?)(\d+)班$/), k = m ? m[1] : ''; if (!g.has(k)) g.set(k, []); g.get(k).push([n, m ? m[2] + '班' : n]); });
    $('.maj').innerHTML = [...g].map(([k, l]) => `${k ? `<h4>${k}</h4>` : '<h4>单独成班</h4>'}<div>${l.map(([n, t]) => `<button type="button" data-n="${n}" aria-pressed="${aca === S.form.academy && n === S.form.klass}" class="${aca === S.form.academy && n === S.form.klass ? 'on' : ''}">${t}</button>`).join('')}</div>`).join('');
    $('.maj').scrollTop = 0;
  }
  $('.aca').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; aca = Number(b.dataset.i); const y = $('.aca').scrollTop; paintAca(); $('.aca').scrollTop = y; $('.aca .on').focus({ preventScroll: true }); };
  $('.maj').onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    S.form.academy = aca; S.form.klass = b.dataset.n;
    $$('.maj button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
    paintClass(); clear('klass');
    setTimeout(closeClass, 140);
  };
  $('#pickClass').onclick = () => openClass();
  $('#clsX').onclick = () => closeClass();
  $('#mask').onclick = (e) => { if (e.target.id === 'mask') closeClass(); };

  /* 选时间 */
  const text = (s) => `${s.date} ${s.week}`;
  const eq = (a, b) => !!a && !!b && a.date === b.date && a.time === b.time;
  const myForm = () => `${DIR[S.user.dir][0]} 报名表${GT}`;
  const HD = (t) => `<div class="hd"><h2>${t}</h2><button type="button" class="my" data-a="form">${myForm()}</button></div>`;
  function paintTime() {
    const st = RDC.stageOf(S.progress), name = FLOOR[st.step - 1];
    $('.my', PN.time).innerHTML = myForm(); $('.my', PN.time).hidden = S.change;
    $('h2', PN.time).textContent = S.change ? `${name}改到什么时候` : `选个${name}时间`;
    $('.dy').innerHTML = DAYS.map((d, i) => `<div><h3><b>${d.week}</b>${d.date}</h3><div class="wn">${d.slots.map((s, j) => {
      const me = S.change && eq(S.slot, { date: d.date, time: s.time });
      const on = !me && s.remain && eq(S.pick, { date: d.date, time: s.time });
      return `<button type="button" data-d="${i}" data-s="${j}" aria-pressed="${!!on}" ${s.remain && !me ? '' : 'disabled'} class="${me ? 'mine' : !s.remain ? 'no' : (s.remain < 3 ? 'few' : '') + (on ? ' on' : '')}"><b>${s.time}</b>${me ? '我的' : s.remain ? `剩 ${s.remain} 位` : '约满'}</button>`;
    }).join('')}</div></div>`).join('');
    paintBook();
  }
  function paintBook() {
    const b = $('#book');
    b.classList.toggle('wait', !S.pick);
    b.innerHTML = S.pick ? `<span>${S.change ? '改到' : '约'} ${text(S.pick)}<em>${S.pick.time}</em></span>` : '<span>点一个时间</span>';
  }
  $('.dy').onclick = (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled || S.busy) return;
    const d = DAYS[b.dataset.d], s = d.slots[b.dataset.s];
    S.pick = { date: d.date, week: d.week, time: s.time };
    $$('.wn button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
    paintBook();
  };
  $('.my', PN.time).onclick = () => { if (!S.busy) openForm(true); };
  $('#book').onclick = () => {
    if (!S.pick || S.busy || S.view !== 'time') return;
    busy($('#book'), () => {
      const s = DAYS.find((d) => d.date === S.pick.date).slots.find((x) => x.time === S.pick.time);
      if (s.remain === 1) { // 样稿里，只剩 1 位的时间总会被别人抢先，用来看这种情况
        s.remain = 0; S.pick = null; paintTime(); toast('这个时间刚被约满，换一个'); return;
      }
      const was = S.change && S.slot;
      S.slot = S.pick; S.pick = null; S.change = false; S.cal = false;
      if (!was) S.progress += 1;
      showPost(was ? 800 : 1100, { was, pop: true });
    }, [at(S.progress + (S.change ? 0 : 1), S.user.dir)]);
  };

  /* 约好了、没通过、录取 */
  const LONG = (t) => (/^[A-Z]/.test(t) ? ' ' : '') + t;
  const NUM = (s) => `<b>${s.time}</b><p>${s.date}<span>${s.week}</span></p>`;
  function paintCard() {
    const st = RDC.stageOf(S.progress), name = FLOOR[st.step - 1];
    if (S.note === 'full') {
      PN.card.innerHTML = `${HD(name + '时间都约满了')}<p class="end">有新的时间会显示在这里。</p><div class="two wait2"><button type="button" class="go" data-a="again"><span>再看一次</span></button><button type="button" class="alt" data-a="contact">联系我们</button></div>`;
    } else if (S.note === 'fail') {
      PN.card.innerHTML = `${HD('时间没加载出来')}<p class="end">检查一下网络。</p><button type="button" class="go" data-a="again"><span>再试一次</span></button>`;
    } else if (S.note === 'wait') {
      PN.card.innerHTML = `<h2>${name}结束了</h2><p class="end">结果出来会显示在这里。</p>`;
    } else {
      PN.card.innerHTML = `<h2>${name}没有通过</h2><p class="end">${RDC.details[S.progress]}</p><button type="button" class="alt" data-a="contact">联系我们</button>`;
    }
    say($$('h2, .end', PN.card).map((e) => e.textContent).join('。'));
  }
  const DID = `<svg class="dot" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12"/><path pathLength="1" d="M7 12.300l3.500 3.500 6.700-7.600"/></svg><span>已加到手机日历</span>`;
  function paintTicket(slot, pending) {
    const name = FLOOR[RDC.stageOf(S.progress).step - 1];
    PN.ticket.innerHTML = `<div class="tb"><div class="th">${check(pending ? 'wait' : '')}<h2>${name}约好了</h2></div><div class="tm">${NUM(slot)}</div><div class="pf"></div>
      <div class="two"><button type="button" class="${S.cal ? 'alt did' : 'go'}" data-a="cal"${S.cal ? ' disabled' : ''}>${S.cal ? DID : '加到手机日历'}</button><button type="button" class="alt" data-a="change">改时间</button></div></div>`;
  }
  function paintDone() {
    PN.done.innerHTML = `<div><h1>欢迎加入 RDC</h1><p><span>${esc(S.user.name)}，你已通过全部考核，</span><span>加入${LONG(DIR[S.user.dir][1])}。</span></p><button type="button" class="go" data-a="contact"><span>联系我们</span></button></div>`;
  }
  PN.card.onclick = PN.ticket.onclick = PN.done.onclick = (e) => {
    const a = e.target.closest('[data-a]'); if (!a || S.busy) return;
    if (a.dataset.a === 'cal') { S.cal = true; a.className = 'alt did pop'; a.disabled = true; a.innerHTML = DID; say('已加到手机日历'); }
    else if (a.dataset.a === 'form') openForm(true);
    else if (a.dataset.a === 'again') busy(a, () => showTime(500), [at(S.progress, S.user.dir, RDC.stageOf(S.progress).step)]);
    else if (a.dataset.a === 'contact') toast('这里会打开微信客服');
    else { S.change = true; S.pick = null; showTime(900); }
  };
  // 看完或改完报名表，回到原来那一页
  const home = (ms) => S.note ? showNote(S.note, ms) : showPost(ms, { keep: S.view === 'form' });
  // 面板里没有时间可选的几种情况：约满、没加载出来、等结果
  function showNote(kind, ms) {
    if (!S.user) S.user = Object.assign({}, SAMPLE);
    const p = S.progress = (Math.min(3, Math.max(1, RDC.stageOf(S.progress).step)) - 1) * 3 + (kind === 'wait' ? 2 : 1), st = RDC.stageOf(p), open = kind === 'wait' ? 0 : st.step, to = at(p, S.user.dir, open);
    S.sel = S.user.dir; S.edit = S.change = S.closed = false; S.view = 'card'; S.note = kind; S.pick = null; S.seen.add(p);
    gate(ms, [to], () => {
      if (ms) leave(PN.card);
      paintCard(); title('RDC 招新');
      look(to, ms && 1000);
      signs(open ? {} : { form: true, floors: true, cur: st.step, passed: st.step - 1 });
      panel('card', open ? ['open', open] : ['home'], ms); tell(kind);
      stage.soon([]);
    });
  }
  function showTime(ms, keep) {
    const p = S.progress, st = RDC.stageOf(p), to = at(p, S.user.dir, st.step);
    S.view = 'time'; S.note = ''; if (!keep) S.pick = null; S.seen.add(p);
    gate(ms, [to], () => {
      if (ms) leave(PN.time);
      paintTime(); title(S.change ? '改时间' : 'RDC 招新', S.change);
      $('.body', PN.time).scrollTop = 0;
      look(to, ms && 1000); signs({});
      panel('time', ['open', st.step], ms); tell('post'); if (ms) say($('h2', PN.time).textContent);
      stage.soon([full(at(S.change ? p : p + 1, S.user.dir))]);
    });
  }
  function showPost(ms, { keep, was, pop: big } = {}) {
    if (!S.user) S.user = Object.assign({}, SAMPLE);
    const p = S.progress, st = RDC.stageOf(p), kind = st.state, first = !S.seen.has(p), to = at(p, S.user.dir);
    S.sel = S.user.dir; S.edit = S.change = S.closed = false; S.note = '';
    if (kind === 'reserve') { if (first && p > 1) passed(); else showTime(ms, keep); return; }
    if (kind === 'done') { admitted(ms, first); return; }
    if (kind === 'reserved' && !S.slot) { const d = DAYS[0]; S.slot = { date: d.date, week: d.week, time: d.slots[2].time }; }
    const ok = kind === 'reserved', name = ok ? 'ticket' : 'card';
    S.view = 'card'; S.seen.add(p);
    gate(ms, [to], () => {
      if (ms) leave(PN[name]);
      if (ok) paintTicket(was || S.slot, big && ms); else paintCard();
      title('RDC 招新');
      look(to, ms && 1500);
      signs({ form: true, floors: true, cur: st.step, off: !ok, passed: st.step - 1 });
      const id = panel(name, ['home'], ms); tell('post');
      if (ok && big) booked(id, st.step, was);
      stage.soon(ok ? [full(at(p, S.user.dir, st.step))] : []);
    });
  }
  // 票弹上来，对勾弹出；改时间的话先换掉票上的时间
  async function booked(id, step, was) {
    const ck = $('.ck', PN.ticket), tm = $('.tm', PN.ticket);
    await wait(was ? 1050 : 820); if (id !== S.run) return;
    if (was) { tm.classList.add('out'); await wait(200); if (id !== S.run) return; tm.innerHTML = NUM(S.slot); tm.className = 'tm in'; await wait(320); if (id !== S.run) return; }
    pop(ck); say(`${FLOOR[step - 1]}约好了，${text(S.slot)} ${S.slot.time}`);
  }

  /* 整屏的一刻 */
  const warm = () => sky.b < .5 ? ' warm' : ''; // 从傍晚进来：底下的暗色先经过深紫，不直接用深色盖在粉色的地上
  function moment(head, line, fs, cam, ms, dark) {
    S.view = 'moment'; title('');
    PN.moment.innerHTML = `<div>${check('wait')}<h1 style="--n:${head.length + .4}">${head}</h1><p>${line}</p></div>`;
    PN.moment.className = 'mo hold' + (dark ? ' dark' + warm() : ''); PN.moment.style.setProperty('--big', fs + 'px');
    const id = panel('moment', cam, ms); tell('post');
    setTimeout(() => { if (id === S.run) $('#skip').hidden = false; }, 350); // 提交时连点的那几下不算跳过
    return id;
  }
  async function cheer(id) {
    PN.moment.classList.add('on'); PN.moment.classList.replace('hold', 'hit'); pop($('.ck', PN.moment));
    say($('h1', PN.moment).textContent + '，' + $('p', PN.moment).textContent);
    const at = S.turn; await hold(2000);
    if (id === S.run && at === S.turn) showTime(1000);
  }
  $('#skip').onclick = () => { if (S.view === 'moment') showTime(700); };
  // 报名成功
  function sent() {
    const k = S.user.dir;
    S.sel = k; S.edit = S.change = S.closed = false; S.note = '';
    gate(1, [FLY(k)], async () => {
      look({ ...FLY(k), room: one(k, STILL ? 1 : .2) }, 700); signs({});
      const id = moment('报名成功', `${DIR[k][1]}收到你的报名表了`, 54, ['room', k], 1200);
      stage.soon([full(at(1, k, 1))]);
      await paper.fly(id, 1350); if (id !== S.run) return;
      look({ room: one(k) }, 320); cheer(id);
    });
  }
  // 面试、一轮考核通过：天暗下来，灯亮到新的一层
  function passed() {
    const p = S.progress, { step } = RDC.stageOf(p), k = S.user.dir, floor = lamps(p, k).floor;
    if (!STILL) floor[step - 1] = 1.3;
    const from = { ...at(p, k), ...lamps(p - (STILL ? 0 : 2), k), room: one(k, .35) }; // 减少动态时直接就是亮好的样子
    S.view = 'moment';
    gate(1, [from, { ...from, floor }], async () => {
      S.seen.add(p); look(from, 1300);
      signs({ floors: true, cur: step - 1, passed: step - 2 });
      const id = moment(FLOOR[step - 2] + '通过了', `接下来选${FLOOR[step - 1]}时间`, 58, ['full'], 1100, true);
      stage.soon([full(at(p, k, step))]);
      await wait(1150); if (id !== S.run) return;
      look({ floor }, 420); if (!STILL) stage.fx.motes(step - 1);
      signs({ floors: true, cur: step, passed: step - 1 });
      await wait(120); if (id !== S.run) return;
      cheer(id);
    });
  }
  // 录取：入夜，灯从下往上一层层亮到楼顶，第一朵烟花炸开时大字出来
  function admitted(ms, first) {
    const show = first && !STILL, k = S.user.dir, all = at(10, k), from = { ...all, floor: [0, 0, 0], roof: 0, party: 0, room: one(k, .35) }, floor = [0, 0, 0];
    S.view = 'card';
    gate(ms, show ? [from, all] : [all], async () => {
      S.seen.add(10); if (ms) leave(PN.done);
      paintDone(); title('RDC 招新');
      PN.done.className = 'mo dark' + (show ? ' hold' : '') + warm();
      const text = $('h1', PN.done).textContent + '，' + $('p', PN.done).textContent, step = (cur) => signs({ form: true, floors: true, cur, passed: Math.max(0, cur - 1) });
      step(show ? 0 : 4);
      look(show ? from : all, ms && 1400);
      const id = panel('done', ['home'], ms); tell('post'); stage.soon([full(all)]);
      if (!show) { if (!STILL) stage.fx.fireworks(true); if (first) say(text); return; }
      await wait(750); if (id !== S.run) return;
      look({ room: ALL }, 500); await wait(280);
      let boom = 0;
      for (let i = 0; i < 3; i++) {
        if (id !== S.run) return;
        floor[i] = 1; look({ floor: floor.slice() }, 380); step(i + 1);
        if (i === 2) boom = performance.now() + stage.fx.fireworks(true);
        await wait(330);
      }
      if (id !== S.run) return;
      look(all, 420); step(4);
      await wait(boom - performance.now()); if (id !== S.run) return;
      PN.done.classList.replace('hold', 'hit'); say(text);
    });
  }

  $('#back').onclick = () => {
    if (S.busy) return;
    if (S.view === 'form' && !S.edit) showPre(640);
    else if (S.view === 'form' && !PN.form.classList.contains('ro') && !same()) { if (document.activeElement) document.activeElement.blur(); lift($('#ask'), $('#back')); }
    else home(800);
  };
  $('#ask').onclick = (e) => {
    if (e.target.id !== 'ask' && !e.target.closest('button')) return;
    shut();
    if (e.target.closest('.go')) $('#send').click(); else if (e.target.closest('.alt')) { S.form = Object.assign({}, S.user); home(700); }
  };
  // 点房间：点在哪间的轮廓里就是哪间，前面的房间优先
  const inside = (p, q) => { let r = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > p[1]) !== (q[j][1] > p[1]) && p[0] < (q[j][0] - q[i][0]) * (p[1] - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) r = !r; return r; };
  const roomAt = (e) => { const b = app.getBoundingClientRect(), p = [(e.clientX - b.left - now.x) / now.s, (e.clientY - b.top - now.y) / now.s]; return ['ui', 'be', 'an', 'fe', 'ai'].find((k) => A.rooms[k].some((q) => inside(p, q))); };
  $('#stage').addEventListener('click', (e) => { if (S.view !== 'pre') return; const k = roomAt(e); if (k) choose(k); });
  $('#stage').addEventListener('mousemove', (e) => { $('#stage').style.cursor = S.view === 'pre' && roomAt(e) ? 'pointer' : ''; });

  /* ================= 外框 ================= */
  const NOTES = ['full', 'fail', 'wait'];
  const notify = RDCUI.connect((v) => {
    shut(); free();
    if (v === 'pre' || v === 'closed') { S.closed = v === 'closed'; showPre(640); }
    else if (NOTES.includes(v)) showNote(v, 800);
    else if (v === 'apply') { S.view = 'pre'; S.closed = false; look(DAY(), 700); openForm(false, 640); }
    else if (v === 'post') { if (!S.progress) S.progress = 1; showPost(900); }
  }, (p) => {
    p = Number(p) || 1;
    if (p !== S.progress) { S.seen.delete(p); S.cal = false; S.slot = null; } // 切到另一个进度，等于第一次看到这个结果，约的时间也另算
    S.progress = p; S.pick = null;
    if (['time', 'card', 'moment'].includes(S.view) || S.edit) showPost(900);
  });
  function tell(v) { notify(v); if (parent !== window && S.progress) parent.postMessage({ rdcProgress: S.progress }, '*'); }
  // 告诉外框：时间、信号、胶囊和底部横条现在该用深字还是浅字
  let told = '';
  function tone() {
    if (parent === window) return;
    const top = app.classList.contains('night'), bottom = top && !!shot && ['done', 'moment'].includes(shot[0]), k = `${top}${bottom}`;
    if (k !== told) { told = k; parent.postMessage({ rdcTone: { top: top ? 'light' : 'dark', bottom: bottom ? 'light' : 'dark' } }, '*'); }
  }
  let size = [app.clientWidth, app.clientHeight];
  new ResizeObserver(() => {
    const n = [app.clientWidth, app.clientHeight], back = !size[0];
    if (n[0] === size[0] && n[1] === size[1]) return;
    if (n[0] === size[0] && n[1] < size[1] && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) return; // 键盘弹起来不算
    size = n; if (!n[0] || !n[1]) return; // 外框里收起来了
    if (back) { measure(); fit(); } // 收起来时量不到大小，放出来重新量
    if (shot) moveCam(S.view === 'pre' ? lean() : frame(shot[1], PN[shot[0]], shot[2]), 0);
  }).observe(app);

  /* ================= 开场 ================= */
  const q = Number(new URLSearchParams(location.search).get('progress')), h = location.hash.slice(1);
  if (q) S.progress = q;
  const ready = Promise.race([stage.ready, new Promise((r) => setTimeout(r, 8000))]);
  app.classList.add('empty');
  ready.then(() => app.classList.remove('empty'));
  const big = [4, 7, 10].includes(S.progress) && !NOTES.includes(h) && h !== 'apply' && h !== 'closed' && (q || h === 'post');
  instant(() => {
    S.closed = h === 'closed';
    if (NOTES.includes(h)) showNote(h, 0);
    else if (h === 'apply') { S.view = 'pre'; openForm(false, 0); }
    else if (big) { // 打开就是一个新结果：先摆好上一步的天色和灯，图到了再放
      S.user = Object.assign({}, SAMPLE); S.sel = S.user.dir; S.view = 'card';
      look(at(S.progress - 2, S.user.dir), 0); signs({});
      shot = ['moment', 'full']; moveCam(frame('full', PN.moment), 0); title('');
    } else if (q || h === 'post') { if (!S.progress) S.progress = 1; showPost(0); }
    else showPre(0);
  });
  if (big) { const id = S.turn; tell('post'); ready.then(async () => { await wait(350); if (id === S.turn) showPost(900); }); }
  else if (S.view === 'pre' && !STILL && !document.hidden) { // 楼从下面升上来站稳，面板跟着起来
    PN.pre.classList.remove('on', 'ready'); signs({});
    const id = ++S.run, g = lean();
    moveCam({ s: g.s * .9, x: g.x + A.ui[0] * g.s * .1, y: g.y + (A.ui[1] * .1) * g.s + 26 }, 0);
    wait(200).then(() => { if (S.run === id) rise(PN.pre, id, 560); });
    ready.then(async () => {
      if (S.run !== id) return;
      moveCam(lean(), 1100); await wait(760);
      if (S.run === id) signs({ doors: true, floors: true });
    });
  }
})();
