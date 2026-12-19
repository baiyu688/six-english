/* 横版特写层：对话特写（Emma）与专注模式（书桌学习）
 * 由 app.js 在俯视角交互时调用 window.Cinema.openDialog() / openFocus()。
 * 特写层内自绘横版场景，对话文本仍复用 app.js 的对话引擎（通过 DormTalk）。
 */
(function () {
  const $ = function (id) { return document.getElementById(id); };
  const esc = function (s) {
    if (window.CET6 && window.CET6.escapeHtml) return window.CET6.escapeHtml(s);
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };

  /* 当前语言包的词表；没有语言包时回退英语 */
  function activeWords() {
    const pack = window.DormLanguage && window.DormLanguage.active
      ? window.DormLanguage.active()
      : null;
    return (pack && pack.words) || (window.CET6 && window.CET6.words) || {};
  }

  const root = $('cinema');
  if (!root) return;

  const canvas = $('cinemaCanvas');
  const ctx = canvas.getContext('2d');
  const fade = $('cinemaFade');
  const kicker = $('cinemaKicker');
  const title = $('cinemaTitle');
  const exitBtn = $('cinemaExit');
  const dialogSec = $('cineDialog');
  const focusSec = $('cineFocus');
  const messagesEl = $('cineMessages');
  const chipsEl = $('cineChips');
  const coachEl = $('cineCoachHint');
  const suggestionsEl = $('cineSuggestions');
  const stylesEl = $('cineStyles');
  const composer = $('cineComposer');
  const inputEl = $('cineInput');
  const micBtn = $('cineMicBtn');
  const engineBadge = $('cineEngineBadge');
  const focusHint = $('focusHint');
  const focusControls = $('focusControls');
  const focusJumpBtn = $('focusJumpBtn');
  const focusSitBtn = $('focusSitBtn');
  const fpChooser = $('fpChooser');
  const focusTask = $('focusTask');
  const taskKind = $('taskKind');
  const taskBody = $('taskBody');
  const taskClose = $('taskClose');
  const sleepDreamEl = $('sleepDream');
  const sleepDreamProgress = $('sleepDreamProgress');
  const sleepDreamWord = $('sleepDreamWord');
  const sleepDreamForm = $('sleepDreamForm');
  const sleepDreamInput = $('sleepDreamInput');
  const sleepDreamFeedback = $('sleepDreamFeedback');
  const sleepDreamNext = $('sleepDreamNext');
  const bathQuizEl = $('bathQuiz');
  const bathQuizProgress = $('bathQuizProgress');
  const bathQuizSentence = $('bathQuizSentence');
  const bathQuizOptions = $('bathQuizOptions');
  const bathQuizFeedback = $('bathQuizFeedback');
  const bathQuizNext = $('bathQuizNext');

  const PLAYER_PALETTES = {
    female: {
      hoodie: '#8fa99a', hoodieDark: '#7b9585', jeans: '#5e7280',
      shoe: '#39434c', skin: '#f1c7a5', hair: '#5b4436', style: 'long'
    },
    male: {
      hoodie: '#7d99b5', hoodieDark: '#6a869f', jeans: '#4f6577',
      shoe: '#39434c', skin: '#f0c6a4', hair: '#3c352d', style: 'short'
    }
  };

  const EMMA_PALETTE = {
    hoodie: '#c97b5a', hoodieDark: '#b86a4b', jeans: '#6d8090',
    shoe: '#3f4b56', skin: '#f2c9a8', hair: '#4a3a30', style: 'bun'
  };

  /* 书桌特写使用固定的虚拟坐标系，再按视口 cover + 2.3 倍镜头缩放绘制 */
  const VW = 1440;
  const VH = 900;
  const FLOOR_Y = 740;
  const CHAIR_X = 720;
  const CHAIR_W = 150;
  const SEAT_Y = 620;
  const WALK_MIN = 442;
  const WALK_MAX = 998;
  const ZOOM_MAX = 2.3;
  const ZOOM_FOCUS = { x: 720, y: 620 };
  const PLAYER_H = 118;

  let mode = null;            // 'dialog' | 'focus'
  let W = 0;
  let H = 0;
  let dpr = 1;
  let raf = 0;
  let lastT = 0;
  let time = 0;
  let opening = false;
  let styleCursor = 0;

  /* 泡澡冥想 · 同义替换小游戏状态 */
  const bath = { questions: [], index: 0, answered: false, t: 0 };

  const focus = {
    phase: 'closeup',          // 'closeup' | 'fp'
    x: 720,
    feetY: 730,
    vy: 0,
    onGround: true,
    onChair: false,
    walk: 0,
    facing: 1,
    zoom: 1,
    camX: 720,
    sitT: 0,
    task: null,
    keys: { left: false, right: false },
    jump: false,
    fpT: 0
  };

  /* 衣柜拼词小游戏：衣服上带字母，按顺序点击拼出衣柜顶显示的单词 */
  const W_COLORS = ['#8fa99a', '#c97b5a', '#7d99b5', '#c9b458', '#a17bb0', '#6fae8f', '#d98c9a', '#7f8ad4'];
  const wardrobe = {
    x: 720, feetY: FLOOR_Y, vy: 0, onGround: true, walk: 0, facing: 1,
    keys: { left: false, right: false }, jump: false,
    words: [],
    index: 0,
    target: '',
    letters: [],
    placed: [],
    selected: -1,
    solved: false,
    wrong: false,
    feedback: '',
    finished: false,
    t: 0
  };

  /* 睡觉特写：人物躺床上，横版视角播放时间流逝动画 */
  const SLEEP_NAP_TOTAL = 4.6;     // 小睡 20 分钟：闹钟分针转 120°
  const SLEEP_NIGHT_TOTAL = 7.8;   // 睡到第二天：日落 → 星夜 → 日出
  const SLEEP_STARS = [
    { x: 950, y: 250 }, { x: 1030, y: 205 }, { x: 1120, y: 300 }, { x: 1190, y: 235 },
    { x: 990, y: 375 }, { x: 1180, y: 430 }, { x: 1085, y: 350 }, { x: 1245, y: 318 },
    { x: 930, y: 320 }, { x: 1150, y: 470 }
  ];
  const sleep = {
    option: 'nap',       // 'nap' 小睡 20 分钟 | 'night' 睡到第二天
    t: 0,
    done: false,
    doneT: 0,
    dream: { active: false, done: false, words: [], index: 0, answered: false }
  };

  /* ---------- 基础绘制工具 ---------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function rr(x, y, w, h, r) {
    const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function fillRR(x, y, w, h, r, color) {
    rr(x, y, w, h, r);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function circle(x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (color) {
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  /* ---------- 人物 ---------- */
  function drawPerson(o) {
    const p = o.palette || PLAYER_PALETTES.male;
    const s = o.scale || 1;
    const walking = !o.sitting && o.walk;
    const swing = walking ? Math.sin(o.walk) * 0.42 : 0;
    const bob = o.sitting ? 0 : (walking ? Math.abs(Math.sin(o.walk)) * 3 : Math.sin(time * 2.1 + (o.phase || 0)) * 1.5);

    ctx.save();
    ctx.translate(o.x, o.feetY);
    ctx.scale(s * (o.facing === -1 ? -1 : 1), s);

    ctx.save();
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = '#1d1208';
    ctx.beginPath();
    ctx.ellipse(0, 3, 42, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.translate(0, -bob);

    const legColor = p.skirt ? p.skin : p.jeans;
    if (o.sitting) {
      ctx.fillStyle = legColor;
      fillRR(-26, -76, 56, 24, 11, legColor);
      fillRR(22, -60, 21, 56, 10, legColor);
      fillRR(16, -10, 32, 13, 6, p.shoe);
    } else {
      ctx.save();
      ctx.translate(-17, -64);
      ctx.rotate(swing * 0.16);
      fillRR(-9, 0, 18, 60, 9, legColor);
      ctx.restore();
      ctx.save();
      ctx.translate(17, -64);
      ctx.rotate(-swing * 0.16);
      fillRR(-9, 0, 18, 60, 9, legColor);
      ctx.restore();
      fillRR(-29, -9, 27, 13, 6, p.shoe);
      fillRR(3, -9, 27, 13, 6, p.shoe);
    }

    const torsoTop = o.sitting ? -160 : -154;
    const torsoH = 92;

    if (p.skirt) {
      fillRR(-31, torsoTop, 62, torsoH - 22, 20, p.hoodie);
      ctx.fillStyle = p.bottom;
      ctx.beginPath();
      ctx.moveTo(-27, torsoTop + torsoH - 30);
      ctx.lineTo(27, torsoTop + torsoH - 30);
      ctx.lineTo(37, torsoTop + torsoH + 10);
      ctx.lineTo(-37, torsoTop + torsoH + 10);
      ctx.closePath();
      ctx.fill();
      fillRR(-29, torsoTop + torsoH - 32, 58, 6, 3, p.hoodieDark);
    } else {
      ctx.fillStyle = p.hoodie;
      fillRR(-31, torsoTop, 62, torsoH, 20, p.hoodie);
      fillRR(-17, torsoTop + torsoH - 32, 34, 18, 9, p.hoodieDark);
    }

    const armSwing = walking ? swing * 0.5 : 0;
    ctx.save();
    ctx.translate(-31, torsoTop + 12);
    ctx.rotate(-armSwing);
    fillRR(-9, 0, 17, 62, 8, p.hoodieDark);
    ctx.restore();
    ctx.save();
    ctx.translate(31, torsoTop + 12);
    ctx.rotate(armSwing);
    fillRR(-8, 0, 17, 62, 8, p.hoodieDark);
    ctx.restore();
    circle(-32, torsoTop + 77, 6, p.skin);
    circle(32, torsoTop + 77, 6, p.skin);

    ctx.fillStyle = p.skin;
    ctx.fillRect(-6, torsoTop - 10, 12, 15);

    const headY = torsoTop - 27;
    circle(0, headY, 24, p.skin);
    circle(-23, headY + 2, 5, p.skin);
    circle(23, headY + 2, 5, p.skin);

    ctx.fillStyle = p.hair;
    if (p.style === 'long') {
      ctx.beginPath();
      ctx.arc(0, headY - 2, 24.5, Math.PI * 0.98, Math.PI * 2.02);
      ctx.closePath();
      ctx.fill();
      fillRR(-25, headY - 4, 9, 52, 4, p.hair);
      fillRR(16, headY - 4, 9, 52, 4, p.hair);
      ctx.beginPath();
      ctx.ellipse(4, headY - 16, 20, 10, 0.18, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.style === 'bun') {
      ctx.beginPath();
      ctx.arc(0, headY - 2, 24.5, Math.PI * 0.96, Math.PI * 2.04);
      ctx.closePath();
      ctx.fill();
      circle(0, headY - 28, 11, p.hair);
      ctx.beginPath();
      ctx.ellipse(-5, headY - 14, 18, 9, -0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.style === 'bald') {
      // 光头：不绘制头发
    } else if (p.style === 'buzz') {
      ctx.beginPath();
      ctx.arc(0, headY - 1, 24.5, Math.PI * 1.02, Math.PI * 1.98);
      ctx.closePath();
      ctx.fill();
    } else if (p.style === 'curly') {
      ctx.beginPath();
      ctx.arc(0, headY - 2, 24.5, Math.PI * 0.96, Math.PI * 2.04);
      ctx.closePath();
      ctx.fill();
      const curls = [[-18, -20, 7], [-6, -27, 8], [7, -27, 8], [19, -19, 7], [-23, -7, 6], [23, -7, 6]];
      curls.forEach(function (b) {
        circle(b[0], headY + b[1], b[2], p.hair);
      });
    } else if (p.style === 'spiky') {
      ctx.beginPath();
      ctx.arc(0, headY - 2, 24.5, Math.PI * 0.98, Math.PI * 2.02);
      ctx.closePath();
      ctx.fill();
      const spikes = [
        [-18, -18, -14, -38, -6, -22],
        [-6, -22, 0, -44, 7, -22],
        [7, -21, 14, -38, 18, -16]
      ];
      spikes.forEach(function (t) {
        ctx.beginPath();
        ctx.moveTo(t[0], headY + t[1]);
        ctx.lineTo(t[2], headY + t[3]);
        ctx.lineTo(t[4], headY + t[5]);
        ctx.closePath();
        ctx.fill();
      });
    } else if (p.style === 'twin') {
      fillRR(-35, headY - 8, 11, 56, 5, p.hair);
      fillRR(24, headY - 8, 11, 56, 5, p.hair);
      ctx.beginPath();
      ctx.arc(0, headY - 2, 24.5, Math.PI * 0.98, Math.PI * 2.02);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, headY - 15, 17, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      circle(-30, headY - 6, 4, '#c9674f');
      circle(30, headY - 6, 4, '#c9674f');
    } else if (p.style === 'ponytail') {
      fillRR(26, headY - 14, 12, 60, 6, p.hair);
      ctx.beginPath();
      ctx.arc(0, headY - 2, 24.5, Math.PI * 0.98, Math.PI * 2.02);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, headY - 15, 17, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      circle(27, headY - 10, 4, '#c9674f');
    } else {
      ctx.beginPath();
      ctx.arc(0, headY - 2, 24.5, Math.PI * 0.98, Math.PI * 2.02);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-6, headY - 15, 16, 8, -0.25, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#3a2b22';
    ctx.beginPath();
    ctx.arc(-8, headY + 3, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(8, headY + 3, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(214,130,110,.32)';
    ctx.beginPath();
    ctx.ellipse(-14, headY + 11, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(14, headY + 11, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#9c5f4c';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, headY + 10, 6, Math.PI * 0.2, Math.PI * 0.8);
    ctx.stroke();

    if (p.accessory === 'glasses') {
      ctx.strokeStyle = '#2f2a26';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-8, headY + 3, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(8, headY + 3, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-1, headY + 3);
      ctx.lineTo(1, headY + 3);
      ctx.moveTo(-15, headY + 1);
      ctx.lineTo(-22, headY - 2);
      ctx.moveTo(15, headY + 1);
      ctx.lineTo(22, headY - 2);
      ctx.stroke();
    } else if (p.accessory === 'hat') {
      ctx.fillStyle = '#b05f42';
      ctx.beginPath();
      ctx.arc(0, headY - 2, 25, Math.PI * 0.98, Math.PI * 2.02);
      ctx.closePath();
      ctx.fill();
      fillRR(-27, headY - 26, 54, 8, 4, '#c97b5a');
      fillRR(-8, headY - 22, 34, 5, 2.5, '#964a31');
    }

    if (o.headphones || p.accessory === 'headphones') {
      ctx.strokeStyle = '#2f2a26';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, headY - 2, 27, Math.PI * 1.02, Math.PI * 1.98);
      ctx.stroke();
      fillRR(-33, headY - 4, 10, 20, 5, '#2f2a26');
      fillRR(23, headY - 4, 10, 20, 5, '#2f2a26');
    }

    ctx.restore();
  }

  function drawSittingBack(x, seatY, scale, p, headphones) {
    ctx.save();
    ctx.translate(x, seatY);
    ctx.scale(scale, scale);

    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#120c07';
    ctx.beginPath();
    ctx.ellipse(0, 30, 46, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (p.skirt) {
      fillRR(-34, -124, 68, 74, 22, p.hoodie);
      fillRR(-38, -62, 76, 42, 14, p.bottom);
    } else {
      fillRR(-34, -124, 68, 112, 22, p.hoodie);
    }
    fillRR(-40, -110, 12, 74, 6, p.hoodieDark);
    fillRR(28, -110, 12, 74, 6, p.hoodieDark);

    circle(0, -152, 27, p.skin);

    ctx.fillStyle = p.hair;
    if (p.style === 'long') {
      ctx.beginPath();
      ctx.arc(0, -154, 27.5, Math.PI * 0.92, Math.PI * 2.08);
      ctx.closePath();
      ctx.fill();
      fillRR(-28, -158, 56, 62, 20, p.hair);
    } else if (p.style === 'bun') {
      ctx.beginPath();
      ctx.arc(0, -154, 27.5, Math.PI * 0.92, Math.PI * 2.08);
      ctx.closePath();
      ctx.fill();
      circle(0, -182, 11, p.hair);
    } else if (p.style === 'twin') {
      fillRR(-40, -164, 12, 52, 6, p.hair);
      fillRR(28, -164, 12, 52, 6, p.hair);
      ctx.beginPath();
      ctx.arc(0, -154, 27.5, Math.PI * 0.92, Math.PI * 2.08);
      ctx.closePath();
      ctx.fill();
    } else if (p.style === 'ponytail') {
      fillRR(-7, -150, 14, 58, 7, p.hair);
      ctx.beginPath();
      ctx.arc(0, -154, 27.5, Math.PI * 0.92, Math.PI * 2.08);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, -154, 27.5, Math.PI * 0.92, Math.PI * 2.08);
      ctx.closePath();
      ctx.fill();
    }

    if (headphones || p.accessory === 'headphones') {
      ctx.strokeStyle = '#2f2a26';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, -154, 30, Math.PI * 1.02, Math.PI * 1.98);
      ctx.stroke();
      fillRR(-37, -156, 12, 22, 6, '#2f2a26');
      fillRR(25, -156, 12, 22, 6, '#2f2a26');
    }

    ctx.restore();
  }

  /* ---------- 对话特写场景 ---------- */
  function drawDialogScene() {
    const w = W;
    const h = H;
    const portrait = h > w * 1.05;
    const horizon = h * (portrait ? 0.45 : 0.62);

    const wall = ctx.createLinearGradient(0, 0, 0, horizon);
    wall.addColorStop(0, '#e6d2b7');
    wall.addColorStop(0.55, '#f1e1cb');
    wall.addColorStop(1, '#e4cfb2');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, horizon);

    const glow = ctx.createRadialGradient(w * 0.7, h * 0.18, 10, w * 0.7, h * 0.18, Math.max(w, h) * 0.62);
    glow.addColorStop(0, 'rgba(255,236,196,.5)');
    glow.addColorStop(1, 'rgba(255,236,196,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, horizon);

    const floor = ctx.createLinearGradient(0, horizon, 0, h);
    floor.addColorStop(0, '#bb8d60');
    floor.addColorStop(1, '#8b603d');
    ctx.fillStyle = floor;
    ctx.fillRect(0, horizon, w, h - horizon);

    ctx.strokeStyle = 'rgba(80,48,26,.16)';
    ctx.lineWidth = 1.4;
    for (let i = 1; i <= 9; i++) {
      const y = horizon + (h - horizon) * (i * i) / 81;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    ctx.fillStyle = '#cbb08e';
    ctx.fillRect(0, horizon - 14, w, 14);

    drawDayWindow(
      portrait ? w * 0.06 : w * 0.11,
      portrait ? h * 0.045 : h * 0.11,
      portrait ? w * 0.38 : Math.min(w * 0.23, 300),
      portrait ? h * 0.17 : h * 0.33
    );

    if (portrait) {
      drawFrame(w * 0.8, h * 0.05, w * 0.14, h * 0.07, '#cf9d74');
      drawFrame(w * 0.9, h * 0.08, w * 0.08, h * 0.05, '#9fb29a');
    } else {
      drawFrame(w * 0.78, h * 0.13, Math.min(w * 0.1, 110), h * 0.15, '#cf9d74');
      drawFrame(w * 0.885, h * 0.17, Math.min(w * 0.07, 78), h * 0.1, '#9fb29a');
    }

    drawPlant(portrait ? w * 0.9 : w * 0.17, horizon - 4, Math.min(w, h) * (portrait ? 0.1 : 0.15));

    drawStringLights(w, horizon);

    ctx.save();
    ctx.globalAlpha = 0.92;
    const rugW = Math.min(w * 0.66, 780);
    const rugH = rugW * 0.18;
    ctx.fillStyle = '#c8a27e';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, horizon + h * 0.1, rugW / 2, rugH / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,78,44,.32)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    const scale = portrait
      ? clamp(w / 320, 0.85, 1.5)
      : clamp(h / 700, 0.62, 1.1) * 1.28;
    const feetY = horizon + h * (portrait ? 0.06 : 0.045);

    drawPerson({
      x: w * (portrait ? 0.37 : 0.415),
      feetY: feetY,
      scale: scale,
      palette: playerPalette(),
      facing: 1,
      phase: 0.4
    });

    drawPerson({
      x: w * (portrait ? 0.63 : 0.585),
      feetY: feetY,
      scale: scale,
      palette: EMMA_PALETTE,
      facing: -1,
      phase: 2.2
    });

    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#fff6e4';
    ctx.font = '600 12px "Avenir Next", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Emma', w * (portrait ? 0.63 : 0.585), feetY - 226 * scale);
    ctx.restore();
  }

  function drawDayWindow(x, y, w, h) {
    fillRR(x - 10, y - 10, w + 20, h + 20, 8, '#d8bd9b');

    const sky = ctx.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, '#bcdfef');
    sky.addColorStop(1, '#eef2d8');
    ctx.fillStyle = sky;
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.28, y + h * 0.3, w * 0.14, h * 0.05, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + w * 0.68, y + h * 0.2, w * 0.18, h * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(150,176,178,.4)';
    ctx.fillRect(x, y + h * 0.74, w, h * 0.26);

    ctx.strokeStyle = '#c8ad8b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w / 2, y + h);
    ctx.moveTo(x, y + h / 2);
    ctx.lineTo(x + w, y + h / 2);
    ctx.stroke();

    fillRR(x - 40, y - 14, 30, h + 28, 14, '#d9a98e');
    fillRR(x + w + 10, y - 14, 30, h + 28, 14, '#d9a98e');
  }

  function drawFrame(x, y, w, h, color) {
    fillRR(x, y, w, h, 5, '#8a6a48');
    fillRR(x + 5, y + 5, w - 10, h - 10, 3, color);
    ctx.strokeStyle = 'rgba(255,255,255,.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.24, y + h * 0.72);
    ctx.lineTo(x + w * 0.48, y + h * 0.34);
    ctx.lineTo(x + w * 0.74, y + h * 0.72);
    ctx.stroke();
  }

  function drawPlant(x, y, size) {
    fillRR(x - size * 0.2, y - size * 0.42, size * 0.4, size * 0.42, 5, '#b5714f');
    ctx.strokeStyle = '#5f7d58';
    ctx.lineWidth = 3;
    const leaves = [
      [-0.32, -0.78, -0.5, -1.26],
      [0.05, -0.9, -0.02, -1.5],
      [0.32, -0.76, 0.56, -1.2],
      [-0.16, -0.86, -0.36, -1.38]
    ];
    leaves.forEach(function (l) {
      ctx.beginPath();
      ctx.moveTo(x + size * l[0], y + size * l[1]);
      ctx.quadraticCurveTo(x + size * l[2], y + size * l[3], x + size * l[2] * 0.9, y + size * l[3]);
      ctx.stroke();
    });
    ctx.fillStyle = '#6f9068';
    leaves.forEach(function (l) {
      ctx.beginPath();
      ctx.ellipse(x + size * l[2], y + size * l[3], size * 0.11, size * 0.055, -0.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawStringLights(w, horizon) {
    ctx.strokeStyle = 'rgba(120,94,64,.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, horizon * 0.12);
    ctx.quadraticCurveTo(w * 0.5, horizon * 0.34, w, horizon * 0.1);
    ctx.stroke();

    for (let i = 1; i < 11; i++) {
      const t = i / 11;
      const x = w * t;
      const y = (1 - t) * (1 - t) * horizon * 0.12 + 2 * (1 - t) * t * horizon * 0.34 + t * t * horizon * 0.1;
      const r = 3.4 + Math.sin(time * 2 + i) * 0.5;
      const g = ctx.createRadialGradient(x, y + 6, 1, x, y + 6, 16);
      g.addColorStop(0, 'rgba(255,214,140,.8)');
      g.addColorStop(1, 'rgba(255,214,140,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y + 6, 16, 0, Math.PI * 2);
      ctx.fill();
      circle(x, y + 6, r, '#ffd98e');
    }
  }

  /* ---------- 专注模式：2.3 倍书桌特写 ---------- */
  function sceneBase() {
    const bs = Math.max(W / VW, H / VH);
    return { bs: bs, ox: (W - VW * bs) / 2, oy: (H - VH * bs) / 2 };
  }

  /* 衣柜 / 睡觉等整间房场景：完整缩放进视口，避免上下被裁掉 */
  function applyRoomTransform() {
    const s = Math.min(W / VW, H / VH);
    ctx.translate((W - VW * s) / 2, (H - VH * s) / 2);
    ctx.scale(s, s);
  }

  function applySceneTransform() {
    const b = sceneBase();
    const z = focus.zoom;
    ctx.translate(b.ox, b.oy);
    ctx.scale(b.bs, b.bs);
    ctx.translate(focus.camX, ZOOM_FOCUS.y);
    ctx.scale(z, z);
    ctx.translate(-focus.camX, -ZOOM_FOCUS.y);
  }

  function virtualToScreen(vx, vy) {
    const b = sceneBase();
    const z = focus.zoom;
    return {
      x: b.ox + (focus.camX + (vx - focus.camX) * z) * b.bs,
      y: b.oy + (ZOOM_FOCUS.y + (vy - ZOOM_FOCUS.y) * z) * b.bs
    };
  }

  function drawFocusScene() {
    if (focus.phase === 'fp') drawFirstPersonScene();
    else drawCloseupScene();
  }

  function drawCloseupScene() {
    ctx.save();
    applySceneTransform();

    const wall = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
    wall.addColorStop(0, '#2a231d');
    wall.addColorStop(0.55, '#3a3027');
    wall.addColorStop(1, '#4b3c2e');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, VW, FLOOR_Y);

    const glow = ctx.createRadialGradient(1010, 360, 30, 1010, 360, 520);
    glow.addColorStop(0, 'rgba(255,198,122,.36)');
    glow.addColorStop(1, 'rgba(255,198,122,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, VW, FLOOR_Y);

    drawFrame(560, 150, 150, 110, '#b08a62');
    drawFrame(760, 190, 100, 76, '#8a9a83');

    const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, VH);
    floor.addColorStop(0, '#2b2016');
    floor.addColorStop(1, '#17110c');
    ctx.fillStyle = floor;
    ctx.fillRect(0, FLOOR_Y, VW, VH - FLOOR_Y);

    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#4a3826';
    ctx.beginPath();
    ctx.ellipse(720, 812, 430, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(140,106,70,.32)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // 书桌（镜头聚焦在桌面前的地面）
    const deskTop = 545;
    fillRR(300, deskTop, 26, FLOOR_Y - deskTop, 4, '#4a3423');
    fillRR(1114, deskTop, 26, FLOOR_Y - deskTop, 4, '#4a3423');
    drawDeskLamp(1000, deskTop - 6, 82);
    fillRR(230, deskTop - 15, 980, 28, 9, '#7a5334');
    fillRR(230, deskTop + 13, 980, 14, 6, '#5e3f28');

    drawDeskLaptop(520, deskTop - 15, 0.85);
    drawPapers(700, deskTop - 15);
    drawBooks(850, deskTop - 15);
    drawCoffeeCup(930, deskTop - 15);

    drawChairCloseup();

    if (focus.sitT > 0 || focus.onChair) {
      drawSittingBack(CHAIR_X, SEAT_Y + 2, 0.56, playerPalette(), false);
    } else {
      drawPerson({
        x: focus.x,
        feetY: focus.feetY,
        scale: 0.6,
        palette: playerPalette(),
        facing: focus.facing,
        walk: focus.walk
      });
    }

    ctx.restore();
  }

  function drawChairCloseup() {
    const left = CHAIR_X - CHAIR_W / 2;
    ctx.save();
    ctx.strokeStyle = '#5c402b';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(left + 14, SEAT_Y + 10);
    ctx.lineTo(left + 18, FLOOR_Y);
    ctx.moveTo(left + CHAIR_W - 14, SEAT_Y + 10);
    ctx.lineTo(left + CHAIR_W - 18, FLOOR_Y);
    ctx.stroke();

    fillRR(left, SEAT_Y - 12, CHAIR_W, 22, 9, '#7a5536');
    fillRR(left + 8, SEAT_Y - 96, CHAIR_W - 16, 92, 14, '#6a4a30');
    fillRR(left + 18, SEAT_Y - 84, CHAIR_W - 36, 64, 10, '#7d5a3b');

    if (focus.phase === 'closeup' && focus.sitT <= 0) {
      ctx.globalAlpha = 0.45 + Math.sin(time * 3.4) * 0.18;
      ctx.strokeStyle = '#ffd98e';
      ctx.lineWidth = 3;
      rr(left - 14, SEAT_Y - 108, CHAIR_W + 28, 150, 16);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawDeskLaptop(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    fillRR(-86, -8, 172, 20, 6, '#3a3029');
    fillRR(-72, -10, 144, 9, 3, '#5a4d41');
    ctx.fillStyle = '#4d6b7a';
    ctx.beginPath();
    ctx.moveTo(-70, -10);
    ctx.lineTo(-58, -96);
    ctx.lineTo(60, -96);
    ctx.lineTo(70, -10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2b333a';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.globalAlpha = 0.55;
    fillRR(-50, -82, 96, 4, 2, '#cfe7ef');
    fillRR(-50, -70, 72, 3, 1.5, '#cfe7ef');
    fillRR(-50, -60, 84, 3, 1.5, '#cfe7ef');
    ctx.restore();
  }

  function drawCoffeeCup(x, y) {
    ctx.save();
    ctx.translate(x, y);
    fillRR(-20, -44, 40, 44, 8, '#f2e6d2');
    fillRR(-20, -44, 40, 9, 4, '#d9c3a4');
    ctx.strokeStyle = '#d9c3a4';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(22, -22, 13, -1.2, 1.2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,244,222,.5)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-6, -54);
    ctx.quadraticCurveTo(-16, -74, -4, -94);
    ctx.moveTo(10, -52);
    ctx.quadraticCurveTo(2, -70, 12, -86);
    ctx.stroke();
    ctx.restore();
  }

  function drawPapers(x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.05);
    fillRR(-46, -40, 92, 40, 3, '#fbf4e4');
    ctx.strokeStyle = '#cdbfa6';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(-36, -31 + i * 7);
      ctx.lineTo(28 - i * 5, -31 + i * 7);
      ctx.stroke();
    }
    ctx.rotate(0.12);
    ctx.strokeStyle = '#c9a04e';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(20, 6);
    ctx.lineTo(58, -22);
    ctx.stroke();
    ctx.restore();
  }

  function drawBooks(x, y) {
    ctx.save();
    ctx.translate(x, y);
    fillRR(-46, -20, 92, 20, 4, '#8a5d43');
    fillRR(-40, -38, 80, 18, 4, '#6f8d78');
    fillRR(-48, -54, 68, 16, 4, '#b08152');
    ctx.fillStyle = 'rgba(255,246,220,.5)';
    ctx.fillRect(-36, -34, 30, 3);
    ctx.restore();
  }

  function drawDeskLamp(x, y, size) {
    const g = ctx.createRadialGradient(x, y - size * 0.5, 8, x, y - size * 0.5, size * 2.4);
    g.addColorStop(0, 'rgba(255,204,132,.6)');
    g.addColorStop(1, 'rgba(255,204,132,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y - size * 0.5, size * 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#c9a06a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + size * 0.3, y - size * 0.9);
    ctx.lineTo(x + size * 0.02, y - size * 1.12);
    ctx.stroke();

    ctx.fillStyle = '#e2b977';
    ctx.beginPath();
    ctx.moveTo(x - size * 0.34, y - size * 0.9);
    ctx.lineTo(x + size * 0.4, y - size * 0.9);
    ctx.lineTo(x + size * 0.16, y - size * 1.34);
    ctx.lineTo(x - size * 0.1, y - size * 1.34);
    ctx.closePath();
    ctx.fill();
  }

  /* ---------- 第一人称：桌面前方 + 打字双手 ---------- */
  function drawFirstPersonScene() {
    const w = W;
    const h = H;
    const p = playerPalette();

    const wall = ctx.createLinearGradient(0, 0, 0, h * 0.58);
    wall.addColorStop(0, '#241e19');
    wall.addColorStop(0.55, '#3a3027');
    wall.addColorStop(1, '#544331');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h);

    const lampGlow = ctx.createRadialGradient(w * 0.16, h * 0.26, 20, w * 0.16, h * 0.26, w * 0.55);
    lampGlow.addColorStop(0, 'rgba(255,206,138,.4)');
    lampGlow.addColorStop(1, 'rgba(255,206,138,0)');
    ctx.fillStyle = lampGlow;
    ctx.fillRect(0, 0, w, h);

    const deskTop = h * 0.56;
    const desk = ctx.createLinearGradient(0, deskTop, 0, h);
    desk.addColorStop(0, '#7d5839');
    desk.addColorStop(0.55, '#5e4029');
    desk.addColorStop(1, '#422c1c');
    ctx.fillStyle = desk;
    ctx.beginPath();
    ctx.moveTo(w * 0.02, h);
    ctx.lineTo(w * 0.98, h);
    ctx.lineTo(w * 0.91, deskTop);
    ctx.lineTo(w * 0.09, deskTop);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,229,186,.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.09, deskTop + 2);
    ctx.lineTo(w * 0.91, deskTop + 2);
    ctx.stroke();

    for (let i = 1; i < 7; i++) {
      const y = deskTop + (h - deskTop) * (i / 7);
      ctx.strokeStyle = 'rgba(30,18,9,.16)';
      ctx.beginPath();
      ctx.moveTo(w * (0.09 - 0.012 * i), y);
      ctx.lineTo(w * (0.91 + 0.012 * i), y);
      ctx.stroke();
    }

    drawFPLamp(w * 0.13, h * 0.6, Math.min(w, h) * 0.16);
    drawFPLaptop(w * 0.49, h * 0.63, Math.min(w * 0.42, h * 0.62));
    drawFPPaper(w * 0.73, h * 0.66, Math.min(w, h) * 0.16);
    drawFPCup(w * 0.86, h * 0.62, Math.min(w, h) * 0.1);
    drawFPHeadphones(w * 0.25, h * 0.7, Math.min(w, h) * 0.09);

    drawTypingHands(w, h, p);

    const vig = ctx.createRadialGradient(w * 0.5, h * 0.58, Math.min(w, h) * 0.3, w * 0.5, h * 0.58, Math.max(w, h) * 0.8);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(8,4,2,.55)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  function drawFPLamp(x, y, size) {
    const g = ctx.createRadialGradient(x, y - size * 0.7, 10, x, y - size * 0.7, size * 2.2);
    g.addColorStop(0, 'rgba(255,204,132,.55)');
    g.addColorStop(1, 'rgba(255,204,132,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y - size * 0.7, size * 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#b98f5e';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + size * 0.18, y - size * 1.2);
    ctx.lineTo(x - size * 0.08, y - size * 1.6);
    ctx.stroke();

    ctx.fillStyle = '#e8c185';
    ctx.beginPath();
    ctx.moveTo(x - size * 0.42, y - size * 1.24);
    ctx.lineTo(x + size * 0.36, y - size * 1.24);
    ctx.lineTo(x + size * 0.1, y - size * 1.78);
    ctx.lineTo(x - size * 0.2, y - size * 1.78);
    ctx.closePath();
    ctx.fill();
  }

  function drawFPLaptop(cx, baseY, size) {
    const w = size;
    const h = w * 0.62;
    ctx.save();
    ctx.translate(cx, baseY);
    fillRR(-w / 2, -h * 0.34, w, h * 0.34, 8, '#2f2a25');
    fillRR(-w / 2 + 8, -h * 0.3, w - 16, h * 0.18, 4, '#3d3731');

    ctx.fillStyle = '#57707d';
    ctx.beginPath();
    ctx.moveTo(-w * 0.44, -h * 0.34);
    ctx.lineTo(-w * 0.37, -h * 1.22);
    ctx.lineTo(w * 0.37, -h * 1.22);
    ctx.lineTo(w * 0.44, -h * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#221d19';
    ctx.lineWidth = 6;
    ctx.stroke();

    const screen = ctx.createLinearGradient(0, -h * 1.2, 0, -h * 0.4);
    screen.addColorStop(0, 'rgba(205,231,239,.34)');
    screen.addColorStop(1, 'rgba(205,231,239,.08)');
    ctx.fillStyle = screen;
    ctx.beginPath();
    ctx.moveTo(-w * 0.4, -h * 0.38);
    ctx.lineTo(-w * 0.34, -h * 1.16);
    ctx.lineTo(w * 0.34, -h * 1.16);
    ctx.lineTo(w * 0.4, -h * 0.38);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawFPPaper(x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.06);
    fillRR(-size * 0.6, -size * 0.42, size * 1.2, size * 0.8, 4, '#f7eedd');
    ctx.strokeStyle = '#c8b899';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(-size * 0.48, -size * 0.3 + i * size * 0.1);
      ctx.lineTo(size * 0.4 - i * size * 0.04, -size * 0.3 + i * size * 0.1);
      ctx.stroke();
    }
    ctx.strokeStyle = '#d8a94e';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(size * 0.3, size * 0.14);
    ctx.lineTo(size * 0.62, -size * 0.12);
    ctx.stroke();
    ctx.restore();
  }

  function drawFPHeadphones(x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = '#2f2a26';
    ctx.lineWidth = Math.max(4, size * 0.14);
    ctx.beginPath();
    ctx.arc(0, -size * 0.35, size * 0.8, Math.PI * 1.03, Math.PI * 1.97);
    ctx.stroke();
    fillRR(-size * 0.98, -size * 0.42, size * 0.42, size * 0.72, size * 0.18, '#2f2a26');
    fillRR(size * 0.56, -size * 0.42, size * 0.42, size * 0.72, size * 0.18, '#2f2a26');
    ctx.restore();
  }

  function drawFPCup(x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    fillRR(-size * 0.5, -size * 0.9, size, size * 0.9, 8, '#f0e2cc');
    fillRR(-size * 0.5, -size * 0.9, size, size * 0.18, 6, '#d9c3a4');
    ctx.strokeStyle = '#d9c3a4';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(size * 0.55, -size * 0.45, size * 0.3, -1.2, 1.2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,244,222,.45)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-size * 0.12, -size * 1.05);
    ctx.quadraticCurveTo(-size * 0.32, -size * 1.4, -size * 0.1, -size * 1.7);
    ctx.moveTo(size * 0.2, -size * 1.02);
    ctx.quadraticCurveTo(size * 0.04, -size * 1.34, size * 0.24, -size * 1.58);
    ctx.stroke();
    ctx.restore();
  }

  function drawTypingHands(w, h, p) {
    const typing = Math.sin(time * 1.4) > -0.5;
    const t = time * 8.5;
    const handY = h * 0.80;

    // 键盘前沿
    const kbW = Math.min(w * 0.48, h * 0.9);
    const kbX = w / 2 - kbW / 2;
    fillRR(kbX, h * 0.865, kbW, h * 0.09, 10, '#2b2622');
    fillRR(kbX + 10, h * 0.878, kbW - 20, h * 0.05, 6, '#3a332c');
    ctx.strokeStyle = 'rgba(255,235,200,.08)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const y = h * 0.878 + (h * 0.05) * (i / 4) + 6;
      ctx.beginPath();
      ctx.moveTo(kbX + 18, y);
      ctx.lineTo(kbX + kbW - 18, y);
      ctx.stroke();
    }

    function arm(side) {
      const dir = side === 'left' ? -1 : 1;
      const bob = typing ? (Math.sin(t + (side === 'left' ? 0 : 1.7)) * 0.5 + 0.5) * 7 : 0;
      const wristX = w * (0.5 + dir * 0.125);
      const wristY = handY + bob;

      ctx.fillStyle = p.hoodie;
      ctx.beginPath();
      ctx.moveTo(w * (0.5 + dir * 0.35) - dir * w * 0.11, h);
      ctx.quadraticCurveTo(w * (0.5 + dir * 0.27), h * 0.9, wristX - dir * w * 0.06, wristY + 20);
      ctx.lineTo(wristX + dir * w * 0.05, wristY + 24);
      ctx.quadraticCurveTo(w * (0.5 + dir * 0.4), h * 0.93, w * (0.5 + dir * 0.44), h);
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.translate(wristX, wristY + 14);
      ctx.rotate(dir * 0.34);

      fillRR(-w * 0.055, -12, w * 0.11, 32, 11, p.hoodieDark);

      const palmW = w * 0.1;
      const palmH = h * 0.072;
      fillRR(-palmW / 2, -palmH - 8, palmW, palmH, palmH * 0.42, p.skin);
      ctx.fillStyle = 'rgba(255,255,255,.12)';
      ctx.beginPath();
      ctx.ellipse(0, -palmH * 0.55, palmW * 0.3, palmH * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();

      const fingerW = palmW * 0.19;
      for (let i = 0; i < 4; i++) {
        const fx = -palmW * 0.36 + i * palmW * 0.24;
        const lift = typing ? (Math.sin(t + i * 0.9 + (side === 'left' ? 0 : 1.3)) * 0.5 + 0.5) * 9 : 0;
        fillRR(fx, -palmH - 6 - 30 - lift, fingerW, 32, fingerW / 2, p.skin);
        ctx.strokeStyle = 'rgba(150,100,75,.28)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fx + fingerW, -palmH - 2);
        ctx.lineTo(fx + fingerW, -palmH - 28 - lift);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(150,100,75,.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(dir * palmW * 0.42, -palmH * 0.45);
      ctx.lineTo(dir * palmW * 0.62, -palmH * 0.05);
      ctx.stroke();
      fillRR(dir * palmW * 0.4, -palmH * 0.55, palmW * 0.22, 28, 11, p.skin);

      ctx.restore();
    }

    arm('left');
    arm('right');
  }

  /* ---------- 画布与小循环 ---------- */
  function resize() {
    const rect = root.getBoundingClientRect();
    W = Math.max(320, rect.width);
    H = Math.max(320, rect.height);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function playScene() {
    resize();
    lastT = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function step(t) {
      if (!mode) return;
      const dt = Math.min(0.05, (t - lastT) / 1000 || 0);
      lastT = t;
      time += dt;
      if (mode === 'focus') updateFocus(dt);
      if (mode === 'wardrobe') { if (hangEnabled()) updateHang(dt); else updateWardrobe(dt); }
      if (mode === 'sleep') updateSleep(dt);
      if (mode === 'plant') updatePlant(dt);
      if (mode === 'dining') updateDining(dt);
      if (mode === 'dishes') updateDishes(dt);
      if (mode === 'bath') updateBath(dt);
      if (mode === 'dialog') drawDialogScene();
      else if (mode === 'wardrobe') { if (hangEnabled()) drawHangScene(); else drawWardrobeScene(); }
      else if (mode === 'sleep') drawSleepScene();
      else if (mode === 'plant') drawPlantScene();
      else if (mode === 'dining') drawDiningScene();
      else if (mode === 'dishes') drawDishesScene();
      else if (mode === 'bath') drawBathScene();
      else drawFocusScene();
      raf = requestAnimationFrame(step);
    });
  }

  /* ---------- 打开 / 关闭与淡入淡出 ---------- */
  function showRoot() {
    root.hidden = false;
    root.setAttribute('aria-hidden', 'false');
    fade.classList.add('dark');
    requestAnimationFrame(resize);
  }

  function revealAfterBlack() {
    setTimeout(function () {
      fade.classList.remove('dark');
    }, 480);
  }

  function fadeOutThenHide() {
    fade.classList.add('dark');
    setTimeout(function () {
      root.hidden = true;
      root.setAttribute('aria-hidden', 'true');
      fade.classList.remove('dark');
    }, 420);
  }

  function openDialog() {
    if (mode || opening) return;
    opening = true;
    mode = 'dialog';

    showRoot();
    dialogSec.hidden = false;
    focusSec.hidden = true;
    root.classList.remove('focus-mode', 'task-open');
    kicker.textContent = 'CLOSE-UP · 对话特写';
    title.textContent = '与 Emma 面对面';
    exitBtn.innerHTML = '结束交谈 <kbd>Esc</kbd>';

    const ready = !!(window.LLM && window.LLM.isReady());
    engineBadge.textContent = ready ? '大模型已连接' : '本地引擎';
    engineBadge.classList.toggle('live', ready);

    inputEl.value = '';

    if (window.DormTalk) {
      window.DormTalk.attachChat({
        messages: messagesEl,
        wordChips: chipsEl,
        suggestions: suggestionsEl,
        coachHint: coachEl,
        input: inputEl,
        micBtn: micBtn,
        form: composer
      });
    }


    playScene();
    revealAfterBlack();

    setTimeout(function () {
      opening = false;
      if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
        try { inputEl.focus({ preventScroll: true }); } catch (err) { inputEl.focus(); }
      }
    }, 760);
  }

  function openFocus() {
    if (mode || opening) return;
    opening = true;
    mode = 'focus';

    showRoot();
    dialogSec.hidden = true;
    focusSec.hidden = false;
    root.classList.add('focus-mode');
    root.classList.remove('task-open');

    if (window.DormTalk && window.DormTalk.setPaused) window.DormTalk.setPaused(true);
    resetFocusState();
    enterCloseupChrome();
    playScene();
    revealAfterBlack();

    setTimeout(function () { opening = false; }, 520);
  }

  function closeCinema() {
    if (!mode) return;
    const was = mode;
    mode = null;
    opening = false;
    cancelAnimationFrame(raf);

    try {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    } catch (err) { /* noop */ }

    if (was === 'dialog' && window.DormTalk) window.DormTalk.detachChat();
    if ((was === 'focus' || was === 'wardrobe' || was === 'sleep' || was === 'plant' || was === 'dining' || was === 'dishes' || was === 'bath') && window.DormTalk && window.DormTalk.setPaused) {
      window.DormTalk.setPaused(false);
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();

    closeTask(true);
    fpChooser.hidden = true;
    hideDream();
    if (bathQuizEl) bathQuizEl.hidden = true;
    fadeOutThenHide();
  }

  /* ---------- 对话交互 ---------- */
  function renderStyleExamples() {
    // 风格示例已移除；「快捷回答」由 app.js 渲染到 #cineSuggestions 并在其上方提供「中文」开关
  }

  function nextTargetWord() {
    if (window.DormTalk) {
      const list = window.DormTalk.getUntriggered(12);
      if (list && list.length) return list[Math.floor(Math.random() * list.length)];
    }
    const all = activeWords();
    const keys = Object.keys(all);
    if (!keys.length) return null;
    const key = keys[Math.floor(Math.random() * keys.length)];
    return { word: key, zh: all[key] };
  }

  function npcFallback(text) {
    const target = nextTargetWord();
    if (!target) return '';
    styleCursor = (styleCursor + 1) % 3;

    const pack = window.DormLanguage && window.DormLanguage.active
      ? window.DormLanguage.active()
      : null;
    if (pack && pack.chat && typeof pack.chat.fallback === 'function') {
      const line = pack.chat.fallback(target, styleCursor);
      if (line) return line;
    }

    const lines = [
      'By the way, I came across the word "' + target.word + '" today — it means "' + target.zh + '". I should use it more often.',
      'I keep forgetting what "' + target.word + '" means, so I noted down that it is "' + target.zh + '".',
      'I wrote "' + target.word + '" on a sticky note. It means "' + target.zh + '" — let\'s try using it today.'
    ];
    const linesZh = [
      '顺便说一下，我今天遇到了单词"' + target.word + '"——它的意思是"' + target.zh + '"。我该多用用它。',
      '我老是记不住"' + target.word + '"是什么意思，所以我记下了它的意思是"' + target.zh + '"。',
      '我在便利贴上写了"' + target.word + '"——它的意思是"' + target.zh + '"——今天咱们试着用一下。'
    ];
    return { en: lines[styleCursor], zh: linesZh[styleCursor] };
  }

  /* ---------- 专注模式状态 ---------- */
  function playerPalette() {
    let gender = 'male';
    if (window.DormTalk && window.DormTalk.getGender) gender = window.DormTalk.getGender() || 'male';
    const base = PLAYER_PALETTES[gender] || PLAYER_PALETTES.male;
    const app = window.DormTalk && window.DormTalk.getAppearance ? window.DormTalk.getAppearance() : null;
    const App = window.DormAppearance;
    if (!app || !App) return base;
    const info = App.normalize(app, gender);
    const female = gender === 'female';
    return {
      hoodie: female ? info.bottom : info.hoodie,
      hoodieDark: female ? App.shade(info.bottom, -10) : App.shade(info.hoodie, -12),
      jeans: info.bottom,
      shoe: base.shoe,
      skin: info.skin,
      hair: info.hair,
      style: info.hairStyle,
      accessory: info.accessory,
      skirt: female,
      bottom: info.bottom
    };
  }

  function resetFocusState() {
    focus.phase = 'closeup';
    focus.x = 860;
    focus.feetY = FLOOR_Y;
    focus.vy = 0;
    focus.onGround = true;
    focus.onChair = false;
    focus.walk = 0;
    focus.facing = -1;
    focus.zoom = 1;
    focus.camX = ZOOM_FOCUS.x;
    focus.sitT = 0;
    focus.keys.left = false;
    focus.keys.right = false;
    focus.jump = false;
    focus.fpT = 0;
    focusHint.hidden = false;
    focusControls.hidden = false;
    focusJumpBtn.hidden = false;
    focusSitBtn.hidden = false;
    focusSitBtn.textContent = '坐下';
    fpChooser.hidden = true;
    focusTask.hidden = true;
    focus.task = null;
    root.classList.remove('task-open');
    refreshFocusHint();
  }

  function enterCloseupChrome() {
    kicker.textContent = 'FOCUS · 专注模式';
    title.textContent = '书桌特写';
    exitBtn.innerHTML = '离开书桌 <kbd>Esc</kbd>';
    focusHint.hidden = false;
    focusControls.hidden = false;
    refreshFocusHint();
  }

  function refreshFocusHint() {
    focusHint.textContent = 'A / D 移动 · 空格跳跃 · 点击椅子坐下 · Esc 离开书桌';
  }

  function updateFocus(dt) {
    if (focus.phase === 'fp') {
      focus.fpT += dt;
      return;
    }

    if (focus.zoom < ZOOM_MAX) {
      focus.zoom += (ZOOM_MAX - focus.zoom) * Math.min(1, dt * 2.6);
      if (ZOOM_MAX - focus.zoom < 0.01) focus.zoom = ZOOM_MAX;
    }

    const base = sceneBase();
    const half = W / (base.bs * focus.zoom * 2);
    const targetCam = half >= 300 ? ZOOM_FOCUS.x : clamp(focus.x - 70, half, VW - half);
    focus.camX += (targetCam - focus.camX) * Math.min(1, dt * 5);

    if (focus.sitT > 0) {
      focus.sitT -= dt;
      if (focus.sitT <= 0) enterFirstPerson();
      return;
    }

    const dir = (focus.keys.right ? 1 : 0) - (focus.keys.left ? 1 : 0);
    const prevX = focus.x;
    if (dir) {
      focus.facing = dir;
      focus.walk += dt * 10;
      focus.x = clamp(focus.x + dir * 260 * dt, WALK_MIN, WALK_MAX);
    } else {
      focus.walk = 0;
    }

    const left = CHAIR_X - CHAIR_W / 2;
    const right = CHAIR_X + CHAIR_W / 2;
    if (!focus.onChair && focus.feetY > SEAT_Y + 10) {
      if (prevX <= left && focus.x > left - 14 && focus.x < right + 14) {
        focus.x = left - 14;
      } else if (prevX >= right && focus.x < right + 14 && focus.x > left - 14) {
        focus.x = right + 14;
      }
    }

    if (focus.jump) {
      focus.jump = false;
      if (focus.onGround) {
        focus.vy = -940;
        focus.onGround = false;
        focus.onChair = false;
      }
    }

    if (!focus.onGround) {
      const prevFeet = focus.feetY;
      focus.vy += 2300 * dt;
      focus.feetY += focus.vy * dt;
      const overSeat = focus.x > left + 10 && focus.x < right - 10;
      if (focus.vy >= 0 && overSeat && prevFeet <= SEAT_Y + 2 && focus.feetY >= SEAT_Y) {
        focus.feetY = SEAT_Y;
        focus.vy = 0;
        focus.onGround = true;
        focus.onChair = true;
      } else if (focus.feetY >= FLOOR_Y) {
        focus.feetY = FLOOR_Y;
        focus.vy = 0;
        focus.onGround = true;
        focus.onChair = false;
      }
    }

    if (focus.onGround && focus.onChair) {
      const overSeat = focus.x > left + 10 && focus.x < right - 10;
      if (!overSeat) {
        focus.onChair = false;
        focus.onGround = false;
        focus.vy = 0;
      } else {
        focus.feetY = SEAT_Y;
      }
    } else if (focus.onGround) {
      focus.feetY = FLOOR_Y;
    }
  }

  function sitOnChair() {
    if (focus.phase !== 'closeup' || focus.sitT > 0) return;
    focus.keys.left = false;
    focus.keys.right = false;
    focus.jump = false;
    focus.x = CHAIR_X;
    focus.feetY = SEAT_Y;
    focus.vy = 0;
    focus.onGround = true;
    focus.onChair = true;
    focus.sitT = 0.45;
    focusHint.textContent = '坐下中…';
    focusControls.hidden = true;
  }

  function syncTaskChooser() {
    const pack = window.DormLanguage && window.DormLanguage.active
      ? window.DormLanguage.active()
      : null;
    const hideListen = !!(pack && pack.hideListenTask);
    const listenBtn = fpChooser.querySelector('[data-task="listen"]');
    if (listenBtn) listenBtn.hidden = hideListen;
  }

  function enterFirstPerson() {
    focus.phase = 'fp';
    focus.fpT = 0;
    focus.sitT = 0;
    focusHint.hidden = true;
    focusControls.hidden = true;
    syncTaskChooser();
    fpChooser.hidden = false;
    kicker.textContent = 'FOCUS · 专注中';
    title.textContent = '书桌 · 第一人称';
    exitBtn.innerHTML = '起身 <kbd>Esc</kbd>';
  }

  function exitFirstPerson() {
    focus.phase = 'closeup';
    focus.fpT = 0;
    focus.sitT = 0;
    closeTask(true);
    focus.x = CHAIR_X + 120;
    focus.feetY = FLOOR_Y;
    focus.vy = 0;
    focus.onGround = true;
    focus.onChair = false;
    focus.facing = -1;
    enterCloseupChrome();
  }

  /* ---------- 衣柜拼词小游戏：点亮衣服→点衣架挂上拼词 ---------- */
  const W_CLOTH_W = 52;
  const W_CLOTH_H = 96;
  const W_HOOK_Y = 330;
  const W_FLOOR_Y = FLOOR_Y + 80;

  function resetWardrobe() {
    wardrobe.words = pickWardrobeWords(3);
    wardrobe.index = 0;
    wardrobe.finished = false;
    wardrobe.solved = false;
    wardrobe.wrong = false;
    wardrobe.feedback = '';
    wardrobe.t = 0;
    wardrobe.selected = -1;
    if (!wardrobe.words.length) {
      wardrobe.target = '';
      wardrobe.letters = [];
      wardrobe.placed = [];
    } else {
      loadWardrobeWord();
    }
    focusHint.hidden = false;
    focusControls.hidden = true;
    refreshWardrobeHint();
  }

  function refreshWardrobeHint() {
    if (wardrobe.finished) {
      focusHint.textContent = '三个单词都拼完啦！按 Esc /「收好衣服」离开';
      return;
    }
    focusHint.textContent = '先点一件带字母的衣服让它亮起，再点上方对应衣架挂上 · 点已挂的衣架可取下重挂 · Esc 离开';
  }

  function pickWardrobeWords(count) {
    const all = activeWords();
    const pool = Object.keys(all).filter(function (k) {
      return /^[a-z]{4,10}$/.test(k) && all[k];
    });
    const picked = [];
    while (pool.length && picked.length < count) {
      const k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
      picked.push({ word: k, zh: all[k] });
    }
    return picked;
  }

  function loadWardrobeWord() {
    const item = wardrobe.words[wardrobe.index];
    if (!item) { finishWardrobe(); return; }
    wardrobe.target = String(item.word).toLowerCase();
    wardrobe.placed = wardrobe.target.split('').map(function () { return -1; });
    wardrobe.selected = -1;
    wardrobe.solved = false;
    wardrobe.wrong = false;
    wardrobe.feedback = '';
    wardrobe.t = 0;
    const chars = wardrobe.target.split('');
    for (let i = chars.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = chars[i]; chars[i] = chars[j]; chars[j] = tmp;
    }
    wardrobe.letters = chars.map(function (ch) {
      return {
        letter: ch,
        color: W_COLORS[Math.floor(Math.random() * W_COLORS.length)],
        used: false,
        x: 720,
        y: W_FLOOR_Y
      };
    });
    layoutWardrobeLetters();
    refreshWardrobeHint();
  }

  function layoutWardrobeLetters() {
    const n = wardrobe.letters.length;
    if (!n) return;
    const spacing = Math.min(150, 1300 / n);
    wardrobe.letters.forEach(function (item, i) {
      item.x = 720 + (i - (n - 1) / 2) * spacing;
      item.y = W_FLOOR_Y;
    });
  }

  function updateWardrobe(dt) {
    if (!wardrobe.words.length || wardrobe.finished) return;
    if (wardrobe.solved) {
      wardrobe.t += dt;
      if (wardrobe.t >= 1.0) {
        wardrobe.index += 1;
        if (wardrobe.index >= wardrobe.words.length) finishWardrobe();
        else loadWardrobeWord();
      }
    }
    // 拼错不自动清空：保留答案提示，由玩家点衣架取下重挂
  }

  function screenToVirtual(px, py) {
    const s = Math.min(W / VW, H / VH);
    const ox = (W - VW * s) / 2;
    const oy = (H - VH * s) / 2;
    return { x: (px - ox) / s, y: (py - oy) / s };
  }

  function wardrobeHookX(i) {
    const n = wardrobe.target.length || 1;
    const spacing = Math.min(110, 640 / n);
    return 720 + (i - (n - 1) / 2) * spacing;
  }

  function handleWardrobeClick(event) {
    if (wardrobe.finished || wardrobe.solved) return;
    if (!wardrobe.target) return;
    const rect = canvas.getBoundingClientRect();
    const v = screenToVirtual(event.clientX - rect.left, event.clientY - rect.top);
    const n = wardrobe.target.length;

    // 上方衣架区
    if (v.y > 300 && v.y < 480) {
      let hit = -1;
      let bestD = 1e9;
      const half = Math.min(110, 640 / n) / 2;
      for (let i = 0; i < n; i++) {
        const d = Math.abs(v.x - wardrobeHookX(i));
        if (d < half && d < bestD) { bestD = d; hit = i; }
      }
      if (hit === -1) return;
      const ci = wardrobe.placed[hit];
      if (ci != null && ci >= 0) {
        // 取下：衣服恢复原来位置
        wardrobe.letters[ci].used = false;
        wardrobe.placed[hit] = -1;
        wardrobe.wrong = false;
        wardrobe.feedback = '取下了一件，重新挂吧';
        return;
      }
      // 空衣架：挂上选中的衣服
      if (wardrobe.selected < 0) {
        wardrobe.feedback = '先点下方一件衣服，再点衣架挂上';
        return;
      }
      const idx = wardrobe.selected;
      wardrobe.letters[idx].used = true;
      wardrobe.placed[hit] = idx;
      wardrobe.selected = -1;
      wardrobe.feedback = '';
      judgeWardrobeIfFull();
      return;
    }

    // 下方空地衣服区：点亮 / 取消点亮
    wardrobe.letters.forEach(function (item, i) {
      if (item.used) return;
      if (Math.abs(v.x - item.x) <= W_CLOTH_W / 2 + 8 && Math.abs(v.y - item.y) <= W_CLOTH_H / 2 + 10) {
        wardrobe.selected = (wardrobe.selected === i) ? -1 : i;
      }
    });
  }

  function judgeWardrobeIfFull() {
    const n = wardrobe.target.length;
    for (let i = 0; i < n; i++) {
      if (wardrobe.placed[i] == null || wardrobe.placed[i] < 0) return;
    }
    judgeWardrobe();
  }

  function judgeWardrobe() {
    const joined = wardrobe.placed.map(function (i) { return wardrobe.letters[i].letter; }).join('');
    wardrobe.t = 0;
    if (joined === wardrobe.target) {
      wardrobe.solved = true;
      wardrobe.feedback = '✓ 拼对了！';
    } else {
      wardrobe.wrong = true;
      wardrobe.feedback = '✗ 拼写不对 · 答案：' + wardrobe.target + ' · 点衣架取下重挂';
    }
  }

  function finishWardrobe() {
    wardrobe.finished = true;
    wardrobe.solved = false;
    wardrobe.wrong = false;
    wardrobe.feedback = '全部拼完！';
    collectTasks(wardrobe.words.map(function (w) { return { word: w.word, zh: w.zh }; }));
    if (window.DormTalk && window.DormTalk.toast) {
      window.DormTalk.toast('三个单词都拼好啦，已记进词汇本。');
    }
    refreshWardrobeHint();
  }

  function wardrobeAction() {
    if (!wardrobe.words.length || wardrobe.finished || wardrobe.solved) return;
    wardrobe.placed = wardrobe.target.split('').map(function () { return -1; });
    wardrobe.letters.forEach(function (it) { it.used = false; });
    wardrobe.selected = -1;
    wardrobe.wrong = false;
    wardrobe.feedback = '已全部取回，重新挂吧';
  }

  /* （旧挂衣钩绘制已随挂衣玩法移除） */

  function drawClothItem(x, y, color, tilt, letter, selected) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt || 0);
    if (selected) {
      ctx.save();
      ctx.shadowColor = 'rgba(255, 226, 140, .95)';
      ctx.shadowBlur = 22;
      ctx.fillStyle = 'rgba(255, 238, 172, .85)';
      rr(-W_CLOTH_W / 2 - 5, -W_CLOTH_H / 2 - 5, W_CLOTH_W + 10, W_CLOTH_H + 10, 13);
      ctx.fill();
      ctx.restore();
    }
    // 衣领
    fillRR(-8, -W_CLOTH_H / 2, 16, 10, 3, '#d8c9a8');
    // 长衣身
    fillRR(-W_CLOTH_W / 2, -W_CLOTH_H / 2 + 8, W_CLOTH_W, W_CLOTH_H - 8, 10, color);
    // 下摆阴影
    fillRR(-W_CLOTH_W / 2 + 7, W_CLOTH_H / 2 - 20, W_CLOTH_W - 14, 14, 6, 'rgba(0,0,0,.16)');
    ctx.restore();

    if (letter) {
      ctx.save();
      ctx.fillStyle = '#241d13';
      ctx.font = '700 24px "Noto Sans SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(letter).toUpperCase(), x, y + 6);
      ctx.restore();
    }
  }

  function drawWardrobeCenteredLines(text, y, maxChars, fontSize, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.font = '700 ' + fontSize + 'px "Noto Sans SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const chars = String(text).split('');
    const lines = [];
    for (let i = 0; i < chars.length; i += maxChars) {
      lines.push(chars.slice(i, i + maxChars).join(''));
    }
    if (!lines.length) lines.push('');
    const step = fontSize + 6;
    const startY = y - (lines.length - 1) * step / 2;
    lines.forEach(function (line, i) { ctx.fillText(line, 720, startY + i * step); });
    ctx.restore();
  }

  function drawWardrobeHooks() {
    const n = wardrobe.target.length;
    if (!n) return;
    // 挂衣横杆
    const first = wardrobeHookX(0);
    const last = wardrobeHookX(n - 1);
    ctx.strokeStyle = '#8a6a48';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(first - 42, W_HOOK_Y);
    ctx.lineTo(last + 42, W_HOOK_Y);
    ctx.stroke();

    for (let i = 0; i < n; i++) {
      const hx = wardrobeHookX(i);
      fillRR(hx - 3, W_HOOK_Y, 6, 14, 3, '#c9a672');
      circle(hx, W_HOOK_Y + 2, 5, '#e0c6a3');
      const ci = wardrobe.placed[i];
      if (ci != null && ci >= 0) {
        const it = wardrobe.letters[ci];
        drawClothItem(hx, W_HOOK_Y + 18 + W_CLOTH_H / 2, it.color, 0, it.letter, false);
      } else {
        // 空位虚线框
        ctx.strokeStyle = 'rgba(247,236,221,.3)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        rr(hx - W_CLOTH_W / 2, W_HOOK_Y + 18, W_CLOTH_W, W_CLOTH_H, 10);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  function drawWardrobeScene() {
    ctx.fillStyle = '#17110c';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    applyRoomTransform();

    const wall = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
    wall.addColorStop(0, '#2a231d');
    wall.addColorStop(0.55, '#3a3027');
    wall.addColorStop(1, '#4b3c2e');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, VW, FLOOR_Y);

    const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, VH);
    floor.addColorStop(0, '#2b2016');
    floor.addColorStop(1, '#17110c');
    ctx.fillStyle = floor;
    ctx.fillRect(0, FLOOR_Y, VW, VH - FLOOR_Y);

    // 衣柜柜体（放大，减少四周留白）
    fillRR(300, 230, 840, 440, 18, '#5a4128');
    fillRR(318, 248, 804, 404, 12, '#6b4f31');

    // 顶部：进度 + 中文释义
    if (!wardrobe.words.length) {
      drawWardrobeCenteredLines('本轮没有可拼的单词', 450, 24, 34, 'rgba(247,236,221,.9)');
    } else {
      const item = wardrobe.words[Math.min(wardrobe.index, wardrobe.words.length - 1)];
      drawWardrobeCenteredLines('第 ' + (wardrobe.index + 1) + ' / ' + wardrobe.words.length + ' 个单词', 128, 34, 24, 'rgba(247,236,221,.72)');
      drawWardrobeCenteredLines('释义：' + item.zh, 186, 22, 34, '#fbe9c9');
    }

    // 衣架 + 已挂的衣服
    drawWardrobeHooks();

    // 反馈（拼对 / 拼错答案）
    if (wardrobe.feedback) {
      const fc = wardrobe.solved ? '#8ff0c0' : (wardrobe.wrong ? '#ffb3a8' : 'rgba(247,236,221,.8)');
      drawWardrobeCenteredLines(wardrobe.feedback, 712, 28, 24, fc);
    }

    // 空地上并排的衣服（未挂起，选中的亮起）
    wardrobe.letters.forEach(function (item, i) {
      if (item.used) return;
      drawClothItem(item.x, item.y, item.color, 0, item.letter, wardrobe.selected === i);
    });

    ctx.restore();
  }

  function hangEnabled() {
    const pack = window.DormLanguage && window.DormLanguage.active
      ? window.DormLanguage.active()
      : null;
    return !!(pack && pack.hangWardrobe);
  }

  function openWardrobe() {
    if (mode || opening) return;
    opening = true;
    mode = 'wardrobe';

    showRoot();
    dialogSec.hidden = true;
    focusSec.hidden = false;
    root.classList.add('focus-mode');
    root.classList.remove('task-open');

    if (window.DormTalk && window.DormTalk.setPaused) window.DormTalk.setPaused(true);
    kicker.textContent = 'FOCUS · 衣柜';
    exitBtn.innerHTML = '收好衣服 <kbd>Esc</kbd>';

    if (hangEnabled()) {
      /* B 初版：控制人物走动，捡起地上的衣服，走到衣架旁挂上；高衣架需跳起来够到 */
      resetHang();
      title.textContent = '收拾衣柜';
      focusHint.hidden = false;
      focusControls.hidden = false;
      focusJumpBtn.hidden = false;
      focusJumpBtn.textContent = '跳跃';
      focusSitBtn.hidden = false;
      focusSitBtn.textContent = '捡 / 挂';
      focusHint.textContent = 'A / D 走动 · 按 E 捡起/挂上 · 空格跳跃够到高衣架 · Esc 离开';
    } else {
      title.textContent = '衣柜拼单词';
      resetWardrobe();
      focusControls.hidden = true;
    }

    playScene();
    revealAfterBlack();

    setTimeout(function () { opening = false; }, 520);
  }

  /* ---------- 衣柜 B：捡衣服 / 挂衣服（横版模拟） ---------- */
  const HANG_MIN_X = 300;
  const HANG_MAX_X = 1150;
  const HANG_BASE_Y = 800;
  const HANG_RAIL_Y = 400;
  const HANG_JUMP_V = 820;
  const HANG_GRAV = 2300;
  /* 衣架高低错落：低衣架站着就能挂，高衣架必须跳起来够到（与角色可达高度对齐） */
  const HANG_HOOKS = [
    { x: 1010, y: 640, high: false },
    { x: 1082, y: 530, high: true },
    { x: 1160, y: 640, high: false },
    { x: 1240, y: 530, high: true }
  ];
  const hang = {
    x: 360, facing: 1, walk: 0, moving: false,
    yOffset: 0, vy: 0, onGround: true, jump: false,
    items: [], carrying: -1,
    done: false, finished: false, t: 0, feedback: ''
  };

  function resetHang() {
    hang.x = 360;
    hang.facing = 1;
    hang.walk = 0;
    hang.moving = false;
    hang.yOffset = 0;
    hang.vy = 0;
    hang.onGround = true;
    hang.jump = false;
    hang.carrying = -1;
    hang.done = false;
    hang.finished = false;
    hang.t = 0;
    hang.feedback = '';
    wardrobe.keys.left = false;
    wardrobe.keys.right = false;
    const colors = W_COLORS.slice(0, 4);
    const spots = [420, 540, 660, 780];
    hang.items = spots.map(function (sx, i) {
      return { x: sx, color: colors[i % colors.length], picked: false, hung: false, hook: -1 };
    });
    if (focusHint) {
      focusHint.hidden = false;
      focusHint.textContent = 'A / D 走动 · 按 E 捡起/挂上 · 空格跳跃够到高衣架 · Esc 离开';
    }
  }

  function hangHookFilled(idx) {
    return hang.items.some(function (it) { return it.hung && it.hook === idx; });
  }

  function hangRemaining() {
    return hang.items.filter(function (it) { return !it.hung; }).length;
  }

  function hangAction() {
    if (hang.done) return;
    if (hang.carrying === -1) {
      let best = -1;
      let bestD = 1e9;
      hang.items.forEach(function (it, i) {
        if (it.picked || it.hung) return;
        const d = Math.abs(hang.x - it.x);
        if (d < bestD) { bestD = d; best = i; }
      });
      if (best >= 0 && bestD <= 95) {
        hang.items[best].picked = true;
        hang.carrying = best;
        hang.feedback = '拿起了这件衣服 —— 走到右边衣架旁按 E 挂上';
      } else {
        hang.feedback = '再靠近地上的衣服一点，按 E 捡起';
      }
      return;
    }
    // 手上拿着衣服：走到衣架旁才能挂
    if (hang.x < 880) {
      hang.feedback = '拿着衣服走到右边衣架旁，再按 E 挂上';
      return;
    }
    // 就近挑一个空衣架
    let hookIdx = -1;
    let hd = 1e9;
    HANG_HOOKS.forEach(function (hk, i) {
      if (hangHookFilled(i)) return;
      const d = Math.abs(hang.x - hk.x);
      if (d < hd) { hd = d; hookIdx = i; }
    });
    if (hookIdx < 0) {
      hang.feedback = '衣架挂满了';
      return;
    }
    if (hd > 170) {
      hang.feedback = '再走近那个衣架一点，按 E 挂上';
      return;
    }
    // 高衣架必须跳起来才够得到
    if (HANG_HOOKS[hookIdx].high && hang.yOffset < 90) {
      hang.feedback = '这个衣架太高啦 —— 按空格跳起来，在最高处再按 E 挂上';
      return;
    }
    const item = hang.items[hang.carrying];
    item.picked = false;
    item.hung = true;
    item.hook = hookIdx;
    hang.carrying = -1;
    hang.feedback = '挂好啦！还剩 ' + hangRemaining() + ' 件';
    if (hangRemaining() === 0) finishHang();
  }

  function finishHang() {
    if (hang.finished) return;
    hang.finished = true;
    hang.done = true;
    hang.t = 0;
    hang.feedback = '全部挂好啦，衣柜清清爽爽！';
    const all = activeWords();
    const keys = Object.keys(all).filter(function (k) { return all[k]; });
    const picked = [];
    while (keys.length && picked.length < 2) {
      picked.push(keys.splice(Math.floor(Math.random() * keys.length), 1)[0]);
    }
    collectTasks(picked.map(function (w) { return { word: w, zh: all[w] }; }));
    if (window.DormTalk && window.DormTalk.toast) {
      window.DormTalk.toast('衣服都挂好了，顺手记下两条小知识。');
    }
  }

  function updateHang(dt) {
    if (hang.done) {
      hang.t += dt;
      if (hang.t > 1.8) closeCinema();
      return;
    }
    const dir = (wardrobe.keys.right ? 1 : 0) - (wardrobe.keys.left ? 1 : 0);
    if (dir) {
      hang.facing = dir;
      hang.walk += dt * 10;
      hang.moving = true;
      hang.x = clamp(hang.x + dir * 240 * dt, HANG_MIN_X, HANG_MAX_X);
    } else {
      hang.moving = false;
      hang.walk = 0;
    }
    // 跳跃物理：空格起跳，靠重力回落
    if (hang.jump) {
      if (hang.onGround) { hang.vy = HANG_JUMP_V; hang.onGround = false; }
      hang.jump = false;
    }
    if (!hang.onGround) {
      hang.vy -= HANG_GRAV * dt;
      hang.yOffset += hang.vy * dt;
      if (hang.yOffset <= 0) {
        hang.yOffset = 0;
        hang.vy = 0;
        hang.onGround = true;
      }
    }
  }


  function drawHangScene() {
    ctx.fillStyle = '#17110c';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    applyRoomTransform();

    const wall = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
    wall.addColorStop(0, '#2a231d');
    wall.addColorStop(0.55, '#3a3027');
    wall.addColorStop(1, '#4b3c2e');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, VW, FLOOR_Y);

    const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, VH);
    floor.addColorStop(0, '#2b2016');
    floor.addColorStop(1, '#17110c');
    ctx.fillStyle = floor;
    ctx.fillRect(0, FLOOR_Y, VW, VH - FLOOR_Y);

    // 衣架：顶部横杆 + 高低错落的挂钩
    ctx.strokeStyle = '#8a6a48';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(HANG_HOOKS[0].x - 40, HANG_RAIL_Y);
    ctx.lineTo(HANG_HOOKS[HANG_HOOKS.length - 1].x + 40, HANG_RAIL_Y);
    ctx.stroke();
    HANG_HOOKS.forEach(function (hk) {
      // 竖杆从横杆垂到挂钩高度
      ctx.strokeStyle = hk.high ? '#a07c50' : '#c9a672';
      ctx.lineWidth = hk.high ? 7 : 6;
      ctx.beginPath();
      ctx.moveTo(hk.x, HANG_RAIL_Y);
      ctx.lineTo(hk.x, hk.y);
      ctx.stroke();
      fillRR(hk.x - 3, hk.y, 6, 14, 3, '#c9a672');
      circle(hk.x, hk.y + 2, 5, '#e0c6a3');
    });

    // 已挂上的衣服
    hang.items.forEach(function (it) {
      if (!it.hung || it.hook < 0) return;
      const hk = HANG_HOOKS[it.hook];
      drawClothItem(hk.x, hk.y + 18 + W_CLOTH_H / 2, it.color, 0, null, false);
    });

    // 地上的衣服
    hang.items.forEach(function (it) {
      if (it.hung || it.picked) return;
      drawClothItem(it.x, HANG_BASE_Y - 20, it.color, 0.04, null, false);
    });

    // 人物（跳跃时整体上移）
    const feetY = HANG_BASE_Y - hang.yOffset;
    drawPerson({
      x: hang.x, feetY: feetY, scale: 0.8,
      palette: playerPalette(), facing: hang.facing, walk: hang.walk
    });
    // 手上拿着的衣服
    if (hang.carrying >= 0) {
      const it = hang.items[hang.carrying];
      ctx.save();
      ctx.translate(hang.x + hang.facing * 44, feetY - 130);
      ctx.scale(0.62, 0.62);
      drawClothItem(0, 0, it.color, -0.08, null, false);
      ctx.restore();
    }

    const tip = hang.done ? '全部挂好啦！'
      : (hang.carrying >= 0
        ? '走到衣架旁：低衣架直接按 E，高衣架跳起来（空格）再按 E'
        : '走近地上的衣服，按 E 捡起');
    drawWardrobeCenteredLines(tip, 96, 30, 26, hang.done ? '#9fe6b8' : '#f6e4c6');
    if (hang.feedback) {
      drawWardrobeCenteredLines(hang.feedback, 690, 34, 22, 'rgba(247,236,221,.82)');
    }

    ctx.restore();
  }

  /* ---------- 绿植浇水特写：横版走近、拿壶浇水、叶子舒展变绿 ---------- */
  const plantSys = {
    x: 360, facing: 1, walk: 0, moving: false,
    water: 0, watering: false, done: false, finished: false, t: 0,
    keys: { left: false, right: false }
  };
  const PLANT_CX = 1000;
  const PLANT_BASE_Y = 800;
  const PLANT_NEAR = 820;
  const PLANT_MIN_X = 320;
  const PLANT_MAX_X = 900;

  function resetPlant() {
    plantSys.x = 360;
    plantSys.facing = 1;
    plantSys.walk = 0;
    plantSys.moving = false;
    plantSys.water = 0;
    plantSys.watering = false;
    plantSys.done = false;
    plantSys.finished = false;
    plantSys.t = 0;
    plantSys.keys.left = false;
    plantSys.keys.right = false;
  }

  function openPlant() {
    if (mode || opening) return;
    opening = true;
    mode = 'plant';

    showRoot();
    dialogSec.hidden = true;
    focusSec.hidden = false;
    root.classList.add('focus-mode');
    root.classList.remove('task-open');

    if (window.DormTalk && window.DormTalk.setPaused) window.DormTalk.setPaused(true);
    resetPlant();
    kicker.textContent = 'FOCUS · 绿植';
    title.textContent = '给绿植浇水';
    exitBtn.innerHTML = '结束 <kbd>Esc</kbd>';
    focusHint.hidden = false;
    focusControls.hidden = false;
    focusJumpBtn.hidden = true;
    focusSitBtn.hidden = false;
    focusSitBtn.textContent = '浇水';
    focusHint.textContent = 'A / D 走近绿植，按 E（或点「浇水」）浇水 · Esc 离开';
    playScene();
    revealAfterBlack();

    setTimeout(function () { opening = false; }, 520);
  }

  function updatePlant(dt) {
    const dir = (plantSys.keys.right ? 1 : 0) - (plantSys.keys.left ? 1 : 0);
    if (dir) {
      plantSys.facing = dir;
      plantSys.walk += dt * 10;
      plantSys.moving = true;
      plantSys.x = clamp(plantSys.x + dir * 220 * dt, PLANT_MIN_X, PLANT_MAX_X);
    } else {
      plantSys.moving = false;
    }

    if (plantSys.watering && plantSys.water < 1) {
      plantSys.water = Math.min(1, plantSys.water + dt * 0.4);
      plantSys.facing = 1;
      if (plantSys.water >= 1) {
        plantSys.watering = false;
        plantSys.done = true;
        plantSys.t = 0;
        finishPlantCollect();
      }
    }

    if (plantSys.done) {
      plantSys.t += dt;
      if (plantSys.t > 1.9) closeCinema();
    }
  }

  function startWatering() {
    if (plantSys.done || plantSys.watering) return;
    if (plantSys.x < PLANT_NEAR) {
      if (focusHint) focusHint.textContent = '再走近绿植一点，按 E 浇水';
      return;
    }
    plantSys.watering = true;
    plantSys.facing = 1;
    plantSys.moving = false;
  }

  function finishPlantCollect() {
    if (plantSys.finished) return;
    plantSys.finished = true;
    const all = activeWords();
    const vocab = ['moisture', 'flourish', 'sprinkle'];
    collectTasks(vocab.map(function (w) { return { word: w, zh: all[w] || '' }; }));
    if (window.PropActivities && window.PropActivities.finishPlant) window.PropActivities.finishPlant();
    if (window.DormTalk && window.DormTalk.toast) window.DormTalk.toast('绿植喝饱了水，叶子慢慢舒展开啦。');
    if (focusHint) focusHint.textContent = '浇好了！叶子舒展开来 · 一会儿自动结束';
  }

  function handlePlantClick(event) {
    if (plantSys.done) return;
    const rect = canvas.getBoundingClientRect();
    const v = screenToVirtual(event.clientX - rect.left, event.clientY - rect.top);
    if (v.x > 840) startWatering();
  }

  function drawPottedPlant(cx, baseY) {
    // 影子
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 4, 104, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // 花盆
    ctx.fillStyle = '#c0795a';
    ctx.beginPath();
    ctx.moveTo(cx - 96, baseY);
    ctx.lineTo(cx - 70, baseY - 112);
    ctx.lineTo(cx + 70, baseY - 112);
    ctx.lineTo(cx + 96, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#a3603f';
    ctx.lineWidth = 3;
    ctx.stroke();
    // 盆口
    ctx.fillStyle = '#d08a68';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 112, 76, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    // 土
    ctx.fillStyle = '#5b4632';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 112, 62, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // 叶子：未浇水发黄发蔫，浇水后舒展变绿
    const soilX = cx;
    const soilY = baseY - 114;
    const droop = 1 - plantSys.water;
    const front = lerpColor('#cbaa52', '#74ab7f', plantSys.water);
    const back = lerpColor('#b8933f', '#5f9a6d', plantSys.water);
    const leaves = [
      { a: -64, l: 190 }, { a: -32, l: 220 }, { a: 0, l: 235 },
      { a: 32, l: 220 }, { a: 64, l: 190 }, { a: -46, l: 155 }, { a: 46, l: 155 }
    ];
    leaves.forEach(function (leaf, i) {
      drawPlantLeaf(soilX, soilY, leaf.a, leaf.l, droop, i % 2 ? front : back);
    });
  }

  function drawPlantLeaf(soilX, soilY, angleDeg, len, droop, color) {
    const a = angleDeg * Math.PI / 180;
    const sway = Math.sin(time * 1.6 + angleDeg * 0.12) * 3 * (1 - droop);
    const ang = a + sway * 0.01;
    const l = len * (1 - 0.3 * droop);
    const ex = soilX + Math.sin(ang) * l;
    const ey = soilY - Math.cos(ang) * l + droop * l * 1.1;
    const nx = Math.cos(ang);
    const ny = Math.sin(ang);
    const w = 24 * (1 - 0.1 * droop);
    const mx = (soilX + ex) / 2;
    const my = (soilY + ey) / 2;
    ctx.beginPath();
    ctx.moveTo(soilX, soilY);
    ctx.quadraticCurveTo(mx + nx * w, my + ny * w, ex, ey);
    ctx.quadraticCurveTo(mx - nx * w, my - ny * w, soilX, soilY);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(40, 70, 50, .22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(soilX, soilY);
    ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.stroke();
  }

  function drawHeldCan(cx, cy, watering) {
    ctx.save();
    ctx.translate(cx, cy);
    if (watering) ctx.rotate(-0.55);
    ctx.strokeStyle = '#6f9aa8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-2, -18, 12, Math.PI * 1.02, Math.PI * 1.98);
    ctx.stroke();
    ctx.fillStyle = '#8fb6c4';
    ctx.beginPath();
    ctx.moveTo(14, -12);
    ctx.lineTo(28, -18);
    ctx.lineTo(27, -10);
    ctx.lineTo(14, -2);
    ctx.closePath();
    ctx.fill();
    fillRR(-16, -20, 32, 38, 9, '#9fc3cf', '#7fa3b0', 2);
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.fillRect(-11, -14, 5, 24);
    ctx.fillStyle = '#6f9aa8';
    ctx.beginPath();
    ctx.ellipse(0, -20, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawWaterStream(fx, fy, tx, ty) {
    ctx.fillStyle = 'rgba(150, 210, 235, .85)';
    for (let i = 0; i < 7; i++) {
      const p = (time * 1.5 + i * 0.14) % 1;
      const x = fx + (tx - fx) * p;
      const y = fy + (ty - fy) * p - Math.sin(p * Math.PI) * 46;
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlantScene() {
    ctx.fillStyle = '#17110c';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    applyRoomTransform();

    const wall = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
    wall.addColorStop(0, '#2a231d');
    wall.addColorStop(0.55, '#3a3027');
    wall.addColorStop(1, '#4b3c2e');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, VW, FLOOR_Y);

    const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, VH);
    floor.addColorStop(0, '#2b2016');
    floor.addColorStop(1, '#17110c');
    ctx.fillStyle = floor;
    ctx.fillRect(0, FLOOR_Y, VW, VH - FLOOR_Y);

    // 窗户
    fillRR(918, 120, 344, 306, 14, '#6b4f31');
    const sky = ctx.createLinearGradient(0, 130, 0, 418);
    sky.addColorStop(0, '#a9cfe4');
    sky.addColorStop(1, '#cfe6ef');
    fillRR(932, 134, 316, 278, 8, sky);
    ctx.strokeStyle = '#5c412a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(1090, 134);
    ctx.lineTo(1090, 412);
    ctx.moveTo(932, 273);
    ctx.lineTo(1248, 273);
    ctx.stroke();

    drawPottedPlant(PLANT_CX, PLANT_BASE_Y);

    drawPerson({
      x: plantSys.x, feetY: 790, scale: 0.8,
      palette: playerPalette(), facing: plantSys.facing, walk: plantSys.walk
    });
    const handX = plantSys.x + (plantSys.facing >= 0 ? 36 : -36);
    const handY = 790 - 58;
    drawHeldCan(handX, handY, plantSys.watering);
    if (plantSys.watering && plantSys.water < 1) {
      drawWaterStream(handX + 16, handY - 8, PLANT_CX, PLANT_BASE_Y - 112);
    }

    let tip;
    if (plantSys.done) tip = '浇好了！叶子慢慢舒展开、变绿了。';
    else if (plantSys.watering) tip = '正在浇水…叶子在慢慢舒展。';
    else tip = '叶子发黄发蔫了——走近它，按 E（或点「浇水」）给它浇水。';
    drawWardrobeCenteredLines(tip, 96, 30, 26, plantSys.done ? '#9fe6b8' : '#f6e4c6');

    ctx.restore();
  }

  /* ---------- 厨房洗碗横版特写：长按打圈刷盘 + 自言自语复习已学单词 ---------- */
  const DISHES = { cx: 720, cy: 560, r: 150 };

  const dishes = {
    wash: 0,
    scrubbing: false,
    lastAngle: null,
    angleAcc: 0,
    lineStage: 1,
    words: [],
    finished: false,
    finishT: 0,
    hand: { x: DISHES.cx, y: DISHES.cy, visible: false },
    spots: []
  };

  /* 洗碗自言自语取词：已学词优先，中文释义统一从六级词库取（避免词汇本旧数据/语言包释义不一致） */
  function pickDishWords() {
    const cet = (window.CET6 && window.CET6.words) || {};
    const out = [];
    const seen = {};
    const tryTake = function (w) {
      if (!w || !w.word) return;
      const key = String(w.word).toLowerCase();
      if (seen[key]) return;
      const zh = cet[key] || '';
      if (!zh) return;
      seen[key] = 1;
      out.push({ word: w.word, zh: zh });
    };
    let own = [];
    if (window.DormTalk && window.DormTalk.getCollected) {
      own = (window.DormTalk.getCollected() || []).slice();
    }
    while (own.length && out.length < 2) {
      tryTake(own.splice(Math.floor(Math.random() * own.length), 1)[0]);
    }
    if (out.length < 2) {
      const keys = Object.keys(cet);
      while (keys.length && out.length < 2) {
        const k = keys.splice(Math.floor(Math.random() * keys.length), 1)[0];
        tryTake({ word: k });
      }
    }
    return out.slice(0, 2);
  }

  function openDishes() {
    if (mode || opening) return;
    opening = true;
    mode = 'dishes';

    showRoot();
    dialogSec.hidden = true;
    focusSec.hidden = false;
    root.classList.add('focus-mode');
    root.classList.remove('task-open');
    if (window.DormTalk && window.DormTalk.setPaused) window.DormTalk.setPaused(true);

    dishes.wash = 0;
    dishes.scrubbing = false;
    dishes.lastAngle = null;
    dishes.angleAcc = 0;
    dishes.lineStage = 1;
    dishes.words = pickDishWords();
    dishes.finished = false;
    dishes.finishT = 0;
    dishes.hand = { x: DISHES.cx, y: DISHES.cy, visible: false };
    dishes.spots = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + Math.random() * 0.6;
      const rr2 = Math.sqrt(Math.random()) * DISHES.r * 0.68;
      dishes.spots.push({
        x: Math.cos(a) * rr2,
        y: Math.sin(a) * rr2 * 0.62,
        r: 9 + Math.random() * 15,
        cleanAt: (i + 1) / 14
      });
    }

    kicker.textContent = 'FOCUS · 厨房';
    title.textContent = '清洗台面';
    exitBtn.innerHTML = '结束 <kbd>Esc</kbd>';
    focusHint.hidden = false;
    focusHint.textContent = '按住盘子在盘面上打圈刷洗 · Esc 结束';
    focusControls.hidden = true;
    playScene();
    revealAfterBlack();
    setTimeout(function () { opening = false; }, 520);
  }

  function updateDishes(dt) {
    /* 自言自语进度跟随洗碗进度：wash 0→1 对应 6 个阶段，洗净时两个词全部过完 */
    dishes.lineStage = Math.min(6, 1 + Math.floor(dishes.wash * 6));
    if (dishes.finished) {
      dishes.finishT += dt;
      if (dishes.lineStage >= 6 && dishes.finishT > 1.6) closeCinema();
    }
  }

  function beginDishScrub(event) {
    const rect = canvas.getBoundingClientRect();
    const v = screenToVirtual(event.clientX - rect.left, event.clientY - rect.top);
    const dx = v.x - DISHES.cx;
    const dy = (v.y - DISHES.cy) / 0.62;
    if (dx * dx + dy * dy > (DISHES.r * 1.5) * (DISHES.r * 1.5)) return false;
    event.preventDefault();
    dishes.scrubbing = true;
    dishes.lastAngle = null;
    dishes.hand = { x: v.x, y: v.y, visible: true };
    return true;
  }

  function moveDishScrub(event) {
    if (!dishes.scrubbing) return;
    const rect = canvas.getBoundingClientRect();
    const v = screenToVirtual(event.clientX - rect.left, event.clientY - rect.top);
    dishes.hand = { x: v.x, y: v.y, visible: true };
    const dx = v.x - DISHES.cx;
    const dy = (v.y - DISHES.cy) / 0.62;
    if (dx * dx + dy * dy > (DISHES.r * 1.45) * (DISHES.r * 1.45)) {
      dishes.lastAngle = null;
      return;
    }
    addDishScrubAngle(Math.atan2(dy, dx));
  }

  function addDishScrubAngle(angle) {
    if (dishes.lastAngle !== null) {
      let diff = angle - dishes.lastAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      dishes.angleAcc += Math.abs(diff);
      const needed = Math.PI * 2 * 3;
      if (dishes.angleAcc >= needed) {
        dishes.angleAcc = needed;
        dishes.wash = 1;
        finishDishes();
      } else {
        dishes.wash = Math.min(0.999, dishes.angleAcc / needed);
      }
    }
    dishes.lastAngle = angle;
  }

  function endDishScrub() {
    dishes.scrubbing = false;
    dishes.lastAngle = null;
  }

  function finishDishes() {
    if (dishes.finished) return;
    dishes.finished = true;
    dishes.finishT = 0;
    collectTasks(['chore', 'utensil', 'rinse'].map(function (w) {
      return { word: w, zh: wordZh(w) };
    }));
    if (window.DormTalk && window.DormTalk.toast) window.DormTalk.toast('盘子洗得锃亮，顺便复习了两个学过的词。');
  }

  function drawDishSpot(px, py, r, alpha, color) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(px, py, r, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawDirtyPlate(cx, cy, r, scale, dirty) {
    const wash = dirty ? dishes.wash : 0;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.16, r * 1.02, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = lerpColor('#c8bfae', '#f2ece2', wash);
    ctx.beginPath();
    ctx.ellipse(cx, cy, r, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = lerpColor('#8f8575', '#d9d2c5', wash);
    ctx.lineWidth = Math.max(2, r * 0.035);
    ctx.stroke();

    ctx.fillStyle = lerpColor('#b3a893', '#faf6ee', wash);
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.04, r * 0.74, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (dirty && wash < 1) {
      dishes.spots.forEach(function (sp) {
        if (wash >= sp.cleanAt) return;
        drawDishSpot(cx + sp.x * scale, cy + sp.y * scale, sp.r * scale, (1 - wash) * 0.9, '#8a754f');
      });
    }
  }

  function drawSoapBubbles(cx, cy, r) {
    if (dishes.wash <= 0) return;
    ctx.save();
    const n = Math.round(dishes.wash * 9);
    for (let i = 0; i < n; i++) {
      const a = (i / 9) * Math.PI * 2;
      const bx = cx + Math.cos(a) * r * 0.86;
      const by = cy + Math.sin(a) * r * 0.5;
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      ctx.beginPath();
      ctx.arc(bx, by, 10 + (i % 3) * 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.75)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawScrubHands() {
    const hx = dishes.hand.visible ? dishes.hand.x : DISHES.cx + 40;
    const hy = dishes.hand.visible ? dishes.hand.y : DISHES.cy - 20;
    const pal = playerPalette();

    ctx.save();
    ctx.strokeStyle = pal.hoodie;
    ctx.lineWidth = 30;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx - 200, DISHES.cy + 200);
    ctx.lineTo(hx - 40, hy + 26);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hx + 200, DISHES.cy + 200);
    ctx.lineTo(hx + 40, hy + 26);
    ctx.stroke();

    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.ellipse(hx - 30, hy + 34, 26, 34, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(hx + 34, hy + 30, 24, 32, 0.25, 0, Math.PI * 2);
    ctx.fill();

    fillRR(hx - 24, hy - 20, 64, 44, 12, '#e8d46a');
    fillRR(hx - 24, hy - 20, 64, 16, 8, '#9fd08a');
    ctx.restore();
  }

  function drawDishesLine(text, y, size, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.font = '700 ' + size + 'px "Noto Sans SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,.9)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 2;
    ctx.fillText(String(text), 720, y, 800);
    ctx.restore();
  }

  function drawDishesScene() {
    ctx.fillStyle = '#14100c';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    applyRoomTransform();

    const wall = ctx.createLinearGradient(0, 0, 0, VH);
    wall.addColorStop(0, '#3b2f25');
    wall.addColorStop(0.6, '#4d3d2e');
    wall.addColorStop(1, '#2a2119');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, VW, VH);

    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.06)';
    ctx.lineWidth = 3;
    for (let x = 0; x <= VW; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, 230);
      ctx.lineTo(x, 430);
      ctx.stroke();
    }
    for (let y = 230; y <= 430; y += 66) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VW, y);
      ctx.stroke();
    }
    ctx.restore();

    fillRR(340, 400, 760, 270, 30, '#9aa3aa');
    fillRR(366, 426, 708, 218, 22, '#6f787f');
    const wet = ctx.createLinearGradient(0, 430, 0, 640);
    wet.addColorStop(0, '#aab9c0');
    wet.addColorStop(1, '#7d8b93');
    fillRR(366, 426, 708, 218, 22, wet);

    fillRR(40, 660, 1360, 46, 12, '#7a5334');
    fillRR(40, 706, 1360, 60, 10, '#5e3f28');

    ctx.strokeStyle = '#cdd7dc';
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(1020, 420);
    ctx.bezierCurveTo(1076, 320, 940, 300, 872, 356);
    ctx.stroke();
    circle(1020, 414, 13, '#e8eff2');
    ctx.strokeStyle = 'rgba(220,240,250,.7)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(872, 356);
    ctx.lineTo(872, 470);
    ctx.stroke();

    drawDirtyPlate(520, 520, 92, 0.9, true);
    drawDirtyPlate(930, 512, 82, 0.85, true);

    drawDirtyPlate(DISHES.cx, DISHES.cy, DISHES.r, 1, true);
    drawSoapBubbles(DISHES.cx, DISHES.cy, DISHES.r);
    drawScrubHands();

    const words = dishes.words;
    if (words.length && dishes.lineStage >= 1) {
      const idx = dishes.lineStage <= 3 ? 0 : 1;
      const w = words[idx];
      const phase = dishes.lineStage <= 3 ? dishes.lineStage : dishes.lineStage - 3;
      if (w) {
        fillRR(300, 250, 840, 168, 18, 'rgba(18,14,10,.7)');
        drawDishesLine(w.word, 292, 44, '#ffe9c6');
        if (phase >= 2) drawDishesLine('这是什么意思来着？', 344, 26, '#f6e4c6');
        if (phase >= 3) drawDishesLine(w.zh || '', 396, 30, '#9fe6b8');
      }
    }

    let tip;
    if (dishes.finished) tip = '洗好了！两个词也复习完啦。';
    else if (dishes.wash > 0) tip = '继续打圈，盘子越来越干净…';
    else tip = '按住盘子，沿盘面画圈刷洗。';
    drawWardrobeCenteredLines(tip, 812, 30, 24, dishes.finished ? '#9fe6b8' : '#f6e4c6');

    ctx.restore();
  }

  /* ---------- 和室友一起吃饭特写：横版两人吃饭 → 渐黑 ---------- */
  const diningSys = { t: 0, phase: 'eat', fade: 0, finished: false };
  let diningOnDone = null;
  let diningSolo = false;
  const EMMA_EAT_PALETTE = {
    hoodie: '#c97b5a', hoodieDark: '#b86a4b', skin: '#f2c9a8',
    hair: '#4a3a30', bun: true, style: 'bun'
  };

  function openDining(onDone, solo) {
    if (mode || opening) return;
    opening = true;
    mode = 'dining';
    diningSolo = !!solo;
    diningOnDone = typeof onDone === 'function' ? onDone : null;
    showRoot();
    dialogSec.hidden = true;
    focusSec.hidden = false;
    root.classList.add('focus-mode');
    root.classList.remove('task-open');
    if (window.DormTalk && window.DormTalk.setPaused) window.DormTalk.setPaused(true);
    diningSys.t = 0;
    diningSys.phase = 'eat';
    diningSys.fade = 0;
    diningSys.finished = false;
    kicker.textContent = 'FOCUS · 餐桌';
    title.textContent = diningSolo ? '一个人吃饭' : '和 Emma 一起吃饭';
    exitBtn.innerHTML = '结束 <kbd>Esc</kbd>';
    focusHint.hidden = true;
    focusControls.hidden = true;
    playScene();
    revealAfterBlack();
    setTimeout(function () { opening = false; }, 520);
  }

  function updateDining(dt) {
    diningSys.t += dt;
    if (diningSys.phase === 'eat') {
      if (diningSys.t >= 2.6) {
        diningSys.phase = 'fade';
        diningSys.t = 0;
      }
    } else if (diningSys.phase === 'fade') {
      diningSys.fade = Math.min(1, diningSys.t / 1.1);
      if (diningSys.fade >= 1 && !diningSys.finished) {
        diningSys.finished = true;
        const cb = diningOnDone;
        diningOnDone = null;
        if (cb) cb();
        closeCinema();
      }
    }
  }

  function drawDiningPlate(px, py) {
    ctx.fillStyle = '#fffdf8';
    ctx.beginPath();
    ctx.ellipse(px, py, 46, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e2d6c4';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#d9a05a';
    ctx.beginPath();
    ctx.ellipse(px, py - 2, 30, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8fae7a';
    ctx.beginPath();
    ctx.ellipse(px - 8, py - 6, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSeatedEater(cx, pal, phase) {
    // 身体（下半被餐桌挡住）
    fillRR(cx - 74, 470, 148, 200, 44, pal.hoodie);
    fillRR(cx - 28, 476, 56, 16, 8, pal.hoodieDark);
    // 脖子
    ctx.fillStyle = pal.skin;
    ctx.fillRect(cx - 13, 452, 26, 24);
    // 头
    circle(cx, 420, 42, pal.skin);
    // 头发
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.arc(cx, 420, 43, Math.PI * 1.02, Math.PI * 1.98);
    ctx.fill();
    if (pal.bun) circle(cx, 372, 16, pal.hair);
    if (pal.style === 'long') {
      fillRR(cx - 46, 402, 14, 58, 6, pal.hair);
      fillRR(cx + 32, 402, 14, 58, 6, pal.hair);
    } else if (pal.style === 'twin') {
      fillRR(cx - 50, 408, 12, 42, 5, pal.hair);
      fillRR(cx + 38, 408, 12, 42, 5, pal.hair);
    }
    // 脸
    circle(cx - 14, 424, 4, '#3a322c');
    circle(cx + 14, 424, 4, '#3a322c');
    ctx.strokeStyle = '#b4695a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, 438, 8, 0.15, Math.PI - 0.15);
    ctx.stroke();
    // 拿叉子的手臂 + 进食动作
    const lift = Math.sin(time * 4.2 + phase) * 0.5 + 0.5;
    const sx = cx + 44;
    const sy = 528;
    const hx = cx + 40;
    const hy = 512 - lift * 74;
    ctx.strokeStyle = pal.hoodieDark;
    ctx.lineWidth = 24;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    circle(hx, hy, 11, pal.skin);
    ctx.strokeStyle = '#cfd6da';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hx + 2, hy - 4);
    ctx.lineTo(hx + 4, hy - 22);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hx - 2, hy - 22);
    ctx.lineTo(hx + 10, hy - 22);
    ctx.stroke();
  }

  function drawDiningScene() {
    ctx.fillStyle = '#17110c';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    applyRoomTransform();

    const wall = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
    wall.addColorStop(0, '#2a231d');
    wall.addColorStop(0.55, '#3a3027');
    wall.addColorStop(1, '#4b3c2e');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, VW, FLOOR_Y);

    // 先画人（下半会被桌子挡住）
    if (diningSolo) {
      drawSeatedEater(720, playerPalette(), 0);
    } else {
      drawSeatedEater(430, playerPalette(), 0);
      drawSeatedEater(1010, EMMA_EAT_PALETTE, 1.4);
    }

    // 餐桌
    fillRR(230, 600, 980, 170, 20, '#a8805a', '#8a6642', 3);
    fillRR(250, 614, 940, 60, 12, '#c69a6e', '#a8814f', 2);
    fillRR(330, 760, 36, 70, 8, '#7f5c3b');
    fillRR(1074, 760, 36, 70, 8, '#7f5c3b');

    // 餐盘
    if (diningSolo) {
      drawDiningPlate(720, 664);
    } else {
      drawDiningPlate(430, 664);
      drawDiningPlate(1010, 664);
    }

    // 顶部提示
    drawWardrobeCenteredLines(
      diningSolo ? '一个人吃外卖 · 慢慢享用' : '和 Emma 一起吃饭 · 边吃边聊',
      120, 30, 26, '#f6e4c6'
    );

    // 渐黑
    if (diningSys.fade > 0) {
      ctx.fillStyle = 'rgba(0,0,0,' + diningSys.fade + ')';
      ctx.fillRect(0, 0, VW, VH);
    }

    ctx.restore();
  }

  /* ---------- 睡觉特写：横版床上入睡 + 时间流逝 ---------- */
  function lerpColor(a, b, p) {
    const pa = parseInt(a.slice(1), 16);
    const pb = parseInt(b.slice(1), 16);
    const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * p);
    const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * p);
    const bch = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * p);
    return 'rgb(' + r + ',' + g + ',' + bch + ')';
  }

  function resetSleep(option) {
    sleep.option = option === 'night' ? 'night' : 'nap';
    sleep.t = 0;
    sleep.done = false;
    sleep.doneT = 0;
    sleep.dream = { active: false, done: false, words: [], index: 0, answered: false };
    hideDream();
  }

  function hideDream() {
    if (sleepDreamEl) sleepDreamEl.hidden = true;
  }

  function updateSleep(dt) {
    // 做梦答题期间冻结睡眠时间线
    if (sleep.dream && sleep.dream.active) return;
    sleep.t += dt;
    const dreamAt = sleep.option === 'night' ? 3.9 : 3.1;
    // 月亮升起（night）或闹钟分针转完（nap）后进入梦境学单词
    if (!sleep.dream.done && sleep.t >= dreamAt) {
      sleep.t = dreamAt;
      startDream();
      return;
    }
    const total = sleep.option === 'nap' ? SLEEP_NAP_TOTAL : SLEEP_NIGHT_TOTAL;
    if (sleep.t >= total && !sleep.done) sleep.done = true;
    if (sleep.done) {
      sleep.doneT += dt;
      if (sleep.doneT > 1.3) {
        if (window.DormTalk && window.DormTalk.toast) {
          window.DormTalk.toast(sleep.option === 'nap' ? '睡了个午觉，精神清爽。' : '新的一天开始了！');
        }
        closeCinema();
      }
    }
  }

  /* ---------- 梦境学单词：从单词本随机抽词，填入中文判断对错 ---------- */
  function dreamPickWords(count) {
    const picked = [];
    const seen = {};
    function take(w) {
      if (!w || !w.word || !w.zh) return;
      const key = String(w.word).toLowerCase();
      if (seen[key]) return;
      seen[key] = 1;
      picked.push({ word: w.word, zh: w.zh });
    }
    let own = [];
    if (window.DormTalk && window.DormTalk.getCollected) own = window.DormTalk.getCollected() || [];
    const copy = own.slice();
    while (copy.length && picked.length < count) {
      take(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
    }
    if (picked.length < count && window.DormTalk && window.DormTalk.getUntriggered) {
      (window.DormTalk.getUntriggered(count * 3) || []).forEach(take);
    }
    if (picked.length < count) {
      const all = activeWords();
      const pool = Object.keys(all);
      while (pool.length && picked.length < count) {
        const k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
        take({ word: k, zh: all[k] });
      }
    }
    return picked.slice(0, count);
  }

  function startDream() {
    const count = sleep.option === 'night' ? 6 : 3;
    sleep.dream.active = true;
    sleep.dream.done = false;
    sleep.dream.index = 0;
    sleep.dream.answered = false;
    sleep.dream.words = dreamPickWords(count);
    if (!sleep.dream.words.length) { finishDream(); return; }
    if (sleepDreamEl) sleepDreamEl.hidden = false;
    renderDreamQuestion();
  }

  function renderDreamQuestion() {
    if (!sleepDreamEl) return;
    const w = sleep.dream.words[sleep.dream.index];
    if (!w) { finishDream(); return; }
    sleep.dream.answered = false;
    if (sleepDreamProgress) sleepDreamProgress.textContent = (sleep.dream.index + 1) + ' / ' + sleep.dream.words.length;
    if (sleepDreamWord) sleepDreamWord.textContent = w.word;
    if (sleepDreamFeedback) {
      sleepDreamFeedback.hidden = true;
      sleepDreamFeedback.className = 'sleep-dream-feedback';
      sleepDreamFeedback.innerHTML = '';
    }
    if (sleepDreamForm) sleepDreamForm.hidden = false;
    if (sleepDreamNext) sleepDreamNext.hidden = true;
    if (sleepDreamInput) {
      sleepDreamInput.value = '';
      sleepDreamInput.disabled = false;
      try { sleepDreamInput.focus({ preventScroll: true }); } catch (err) { sleepDreamInput.focus(); }
    }
  }

  function isDreamCorrect(input, zh) {
    const norm = function (s) {
      return String(s || '').toLowerCase().replace(/[\s]+/g, '').replace(/[，。；、,.;:：!！?？（）()【】\[\]"'“”‘’\/]/g, '');
    };
    const a = norm(input);
    const z = norm(zh);
    if (!a || !z) return false;
    if (z.indexOf(a) !== -1 || a.indexOf(z) !== -1) return true;
    const parts = String(zh).split(/[；;，,、\/]/);
    for (let i = 0; i < parts.length; i++) {
      const p = norm(parts[i]);
      if (p && (p.indexOf(a) !== -1 || a.indexOf(p) !== -1)) return true;
    }
    return false;
  }

  function submitDreamAnswer() {
    if (!sleep.dream.active || sleep.dream.answered) return;
    const w = sleep.dream.words[sleep.dream.index];
    if (!w || !sleepDreamInput) return;
    const value = (sleepDreamInput.value || '').trim();
    if (!value) {
      if (sleepDreamFeedback) {
        sleepDreamFeedback.hidden = false;
        sleepDreamFeedback.className = 'sleep-dream-feedback no';
        sleepDreamFeedback.innerHTML = '<strong>先写点什么吧</strong><span>输入这个词的中文意思再确定。</span>';
      }
      return;
    }
    sleep.dream.answered = true;
    const ok = isDreamCorrect(value, w.zh);
    if (sleepDreamFeedback) {
      sleepDreamFeedback.hidden = false;
      sleepDreamFeedback.className = 'sleep-dream-feedback ' + (ok ? 'ok' : 'no');
      sleepDreamFeedback.innerHTML = '<strong>' + (ok ? '✓ 答对了！' : '✗ 再记一下') + '</strong>' +
        '<span>答案：' + esc(w.zh) + '</span>';
    }
    if (sleepDreamForm) sleepDreamForm.hidden = true;
    if (sleepDreamInput) sleepDreamInput.disabled = true;
    if (sleepDreamNext) {
      sleepDreamNext.hidden = false;
      sleepDreamNext.textContent = (sleep.dream.index + 1 >= sleep.dream.words.length) ? '梦醒' : '下一个';
      try { sleepDreamNext.focus({ preventScroll: true }); } catch (err) { sleepDreamNext.focus(); }
    }
  }

  function nextDreamQuestion() {
    if (!sleep.dream.active || !sleep.dream.answered) return;
    sleep.dream.index += 1;
    if (sleep.dream.index >= sleep.dream.words.length) { finishDream(); return; }
    renderDreamQuestion();
  }

  function finishDream() {
    sleep.dream.active = false;
    sleep.dream.done = true;
    hideDream();
    try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (err) { /* noop */ }
  }

  function sleepSky(p, palette) {
    // p: 0 白天 → 0.5 深夜 → 1 白天；palette='day' 时固定白天
    if (palette === 'day') return '#87b7d9';
    if (p < 0.5) return lerpColor('#87b7d9', '#16203a', p / 0.5);
    return lerpColor('#16203a', '#87b7d9', (p - 0.5) / 0.5);
  }

  function drawSleepScene() {
    ctx.fillStyle = '#17110c';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    applyRoomTransform();

    const nightP = sleep.option === 'night'
      ? (sleep.t < 2.6 ? sleep.t / 2.6 * 0.5
        : sleep.t < 5.2 ? 0.5 + (sleep.t - 2.6) / 2.6 * 0.0
        : Math.min(1, 0.5 + (sleep.t - 5.2) / 2.4 * 0.5))
      : 0;
    const isNight = nightP > 0.42 && nightP < 0.62;
    const skyDark = nightP >= 0.42 && nightP <= 0.68;

    // 室内墙
    const wallDark = sleep.option === 'night' ? Math.abs(nightP - 0.5) * 2 < 0.5 : false;
    const wallTop = wallDark ? '#1d1a26' : '#2a231d';
    const wallBottom = wallDark ? '#2c2638' : '#4b3c2e';
    const wall = ctx.createLinearGradient(0, 0, 0, 900);
    wall.addColorStop(0, wallTop);
    wall.addColorStop(1, wallBottom);
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, VW, VH);

    // 窗户（右侧大窗）
    const wx = 880, wy = 160, ww = 360, wh = 400;
    const sky = sleepSky(sleep.option === 'night' ? nightP : 0, sleep.option === 'night' ? 'night' : 'day');
    fillRR(wx - 10, wy - 10, ww + 20, wh + 20, 12, '#6b4f31');
    ctx.fillStyle = sky;
    ctx.fillRect(wx, wy, ww, wh);

    if (sleep.option === 'night') {
      // 弧线轨迹参数：圆心在窗底中央，半径 170
      const skyPos = function (thetaDeg) {
        const rad = thetaDeg * Math.PI / 180;
        return { x: 1060 + 170 * Math.cos(rad), y: 560 - 170 * Math.sin(rad) };
      };

      // 日落：太阳沿半圆弧从弧顶划向右下方（t 0→2.6）
      if (sleep.t < 2.6) {
        const sp = sleep.t / 2.6;
        const pos = skyPos(90 - 90 * sp);
        circle(pos.x, pos.y, 34, '#f2b25a');
        // 天空向暮色过渡
        ctx.fillStyle = 'rgba(232, 120, 80, ' + (sp * 0.45).toFixed(2) + ')';
        ctx.fillRect(wx, wy, ww, wh);
      }

      // 深夜：月亮沿半圆弧从左下划过弧顶到右下（t 2.6→5.2）+ 星星
      if (sleep.t >= 2.6 && sleep.t < 5.2) {
        const mp = (sleep.t - 2.6) / 2.6;
        const pos = skyPos(180 - 180 * mp);
        const moonAlpha = Math.min(1, Math.min(mp, 1 - mp) * 8);
        if (moonAlpha > 0) {
          ctx.globalAlpha = moonAlpha;
          circle(pos.x, pos.y, 30, '#f4e9c8');
          circle(pos.x + 12, pos.y - 8, 24, sky);
          ctx.globalAlpha = 1;
        }

        SLEEP_STARS.forEach(function (s, i) {
          const tw = 0.55 + 0.45 * Math.sin(time * 2.4 + i * 1.7);
          ctx.fillStyle = 'rgba(255, 246, 214, ' + tw.toFixed(2) + ')';
          ctx.fillRect(s.x, s.y, 3, 3);
        });
      }

      // 日出：太阳从左下方沿弧线升到弧顶（t 5.2→7.6）
      if (sleep.t >= 5.2) {
        const rp = clamp((sleep.t - 5.2) / 2.4, 0, 1);
        const pos = skyPos(180 - 90 * rp);
        circle(pos.x, pos.y, 34, rp < 0.5 ? '#f2b25a' : '#f7d98c');
        ctx.fillStyle = 'rgba(247, 190, 110, ' + ((1 - rp) * 0.4).toFixed(2) + ')';
        ctx.fillRect(wx, wy, ww, wh);
      }
    } else {
      // 白天：云
      circle(960, 250, 26, 'rgba(255,255,255,.85)');
      circle(995, 240, 32, 'rgba(255,255,255,.85)');
      circle(1035, 255, 24, 'rgba(255,255,255,.8)');
      circle(1150, 380, 22, 'rgba(255,255,255,.7)');
      circle(1185, 372, 28, 'rgba(255,255,255,.75)');
    }

    // 窗棂
    ctx.strokeStyle = '#5c412a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(wx + ww / 2, wy);
    ctx.lineTo(wx + ww / 2, wy + wh);
    ctx.moveTo(wx, wy + wh / 2);
    ctx.lineTo(wx + ww, wy + wh / 2);
    ctx.stroke();

    // 床（横置，靠左）
    fillRR(120, 600, 740, 46, 12, '#8a6a48');                     // 床头板侧沿
    fillRR(140, 560, 700, 60, 10, '#a9855c');                     // 床架
    fillRR(150, 566, 680, 26, 8, '#e9dcc4');                      // 床垫
    fillRR(210, 548, 120, 34, 12, '#fffdf6', '#e0d3b8', 2);       // 枕头
    // 睡着的人物：侧脸仰卧，鼻尖朝上，头发在后脑枕侧
    const p = playerPalette();
    const breathe = Math.sin(time * 1.6) * 3;
    const headX = 288;
    const headY = 540 + breathe * 0.4;

    // 床腿
    fillRR(160, 660, 20, 80, 4, '#8a6a48');
    fillRR(800, 660, 20, 80, 4, '#8a6a48');

   
    // 脖子（从头部下方伸入被子，压在被子之上，头再盖住它的顶端）
    fillRR(headX + 21, headY-8 , 32, 34, 12, p.skin);

    // 头（侧脸朝上仰卧：圆头 + 鼻尖朝上凸起）
    circle(headX, headY, 30, p.skin);
    ctx.fillStyle = p.skin;
    ctx.beginPath();
    ctx.moveTo(headX + 4, headY - 27);
    ctx.quadraticCurveTo(headX + 12, headY - 39, headX + 20, headY - 25);
    ctx.closePath();
    ctx.fill();
    // 后脑头发（枕侧下半圆）
    ctx.fillStyle = p.hair;
    ctx.beginPath();
    ctx.arc(headX, headY, 30, Math.PI * 0.06, Math.PI * 0.94);
    ctx.closePath();
    ctx.fill();
// 头顶（靠被子远端）上半圆也补上头发
ctx.fillStyle = p.hair;
ctx.beginPath();
ctx.arc(headX-3, headY-2, 30, Math.PI * 0.94-1.5, Math.PI * 2.06-1.8);  
ctx.closePath();
ctx.fill();
    if (p.style === 'long') {
      // 女生：长发披散在枕头上，两侧垂长发束
      ctx.beginPath();
      ctx.arc(headX , headY + 8, 34, Math.PI * 0.0, Math.PI * 1.02);
      ctx.closePath();
      ctx.fill();
      rr(headX - 38, headY + 2, 14, 56, 7, p.hair);
      rr(headX + 16, headY + 10, 14, 46, 7, p.hair);

    } else {
      // 男生：短发，仅后脑短束
      rr(headX - 30, headY + 6, 10, 30, 5, p.hair);
    }
    // 侧脸闭眼（朝上侧面的弧线）
    ctx.strokeStyle = '#7a5c48';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(headX -3, headY - 15, 8, Math.PI * 0.2-1.5, Math.PI * 0.85-2);
    ctx.stroke();
    // 朝天的小嘴（呼吸起伏）
    ctx.beginPath();
    ctx.arc(headX + 12 + breathe * 0.4, headY - 2, 3.5, 0, Math.PI);
    ctx.stroke();

 // 被子：紧贴着头部鼓起（盖住身体，鼓包隆起贴头）
    const quilt = ctx.createLinearGradient(0, 510, 0, 630);
    quilt.addColorStop(0, p.hoodie);
    quilt.addColorStop(1, p.hoodieDark);
    ctx.fillStyle = quilt;
    ctx.beginPath();
    ctx.moveTo(headX-15 , 605);                                  // 紧贴头右侧的被子底缘起点
    ctx.quadraticCurveTo(headX + 10, 522, headX + 82, 524);       // 头部旁的鼓起（隆起）
    ctx.quadraticCurveTo(headX + 150, 514, headX + 220, 534);     // 鼓包延伸
    ctx.quadraticCurveTo(headX + 420, 570, 830, 556);             // 被子脊背线延伸到床尾
    ctx.lineTo(830, 612);                                         // 尾侧
    ctx.quadraticCurveTo(headX + 220, 624, headX + 28, 612);      // 底边收回
    ctx.closePath();
    ctx.fill();
    // 被子褶皱线（沿鼓包）
    ctx.strokeStyle = 'rgba(0,0,0,.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(headX + 74, 532);
    ctx.quadraticCurveTo(headX + 170, 558, headX + 320, 566);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(headX + 92, 548);
    ctx.quadraticCurveTo(headX + 210, 576, headX + 370, 580);
    ctx.stroke();

ctx.fillStyle = p.hair;
 if (p.style === 'long') {
      // 女生：长发披散在枕头上，两侧垂长发束
   ctx.save();
ctx.translate(headX, headY);        // 把原点移到头部中心
ctx.rotate(-Math.PI / 2);           // 旋转 15°（改成你要的角度）
ctx.translate(-headX-10, -headY);      // 再把原点还原，路径仍用原坐标

// 下面路径坐标完全不动
ctx.beginPath();
ctx.moveTo(headX + 10, headY - 20);
ctx.quadraticCurveTo(headX - 26, headY - 30, headX - 40, headY + 6);
ctx.quadraticCurveTo(headX - 46, headY + 40, headX - 40, headY + 78);
ctx.quadraticCurveTo(headX - 28, headY + 66, headX - 22, headY + 74);
ctx.quadraticCurveTo(headX - 14, headY + 60, headX - 6, headY + 70);
ctx.quadraticCurveTo(headX + 2, headY + 56, headX + 10, headY + 62);
ctx.quadraticCurveTo(headX + 16, headY + 44, headX + 20, headY + 40);
ctx.quadraticCurveTo(headX + 18, headY - 4, headX + 10, headY - 22);
ctx.closePath();
ctx.fill();

ctx.restore();
    } 

    // 床头柜 + 闹钟
    fillRR(860, 600, 110, 90, 8, '#7c5c3e');
    fillRR(872, 612, 86, 14, 4, '#94714e');
    const cx = 915;
    const cy = 560;
    circle(cx - 20, cy - 34, 9, '#c9a672');
    circle(cx + 20, cy - 34, 9, '#c9a672');
    circle(cx, cy, 40, '#fffdf6', '#5a4632', 5);
    ctx.fillStyle = '#4f4335';
    ctx.fillRect(cx - 2, cy - 26, 4, 10);
    ctx.fillRect(cx - 26, cy - 2, 10, 4);
    ctx.fillRect(cx + 16, cy - 2, 10, 4);

    // 指针动画
    let minuteAngle;
    if (sleep.option === 'nap') {
      // 小睡：分针从 12 点方向顺时针转 120°（20 分钟）
      const mp = clamp((sleep.t - 0.7) / 2.4, 0, 1);
      minuteAngle = -Math.PI / 2 + mp * (120 * Math.PI / 180);
    } else {
      // 睡到第二天：分针快转两圈表现一夜
      minuteAngle = -Math.PI / 2 + (sleep.t / SLEEP_NIGHT_TOTAL) * 720 * Math.PI / 180;
    }
    const hourAngle = -Math.PI / 2 + (sleep.option === 'night'
      ? (sleep.t / SLEEP_NIGHT_TOTAL) * 360 * Math.PI / 180
      : 0.35);
    ctx.strokeStyle = '#3a2f26';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(hourAngle) * 20, cy + Math.sin(hourAngle) * 20);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#b05f42';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(minuteAngle) * 30, cy + Math.sin(minuteAngle) * 30);
    ctx.stroke();
    circle(cx, cy, 4, '#3a2f26');

    // 夜里室内压暗
    if (sleep.option === 'night') {
      const dark = Math.abs(nightP - 0.5) * 2 < 0.9 ? 0.34 : 0;
      if (dark > 0) {
        ctx.fillStyle = 'rgba(10, 14, 36, ' + dark.toFixed(2) + ')';
        ctx.fillRect(0, 0, VW, VH);
      }
    }

    // 状态文字
    ctx.fillStyle = 'rgba(255, 248, 236, .92)';
    ctx.font = '600 30px "Noto Sans SC", sans-serif';
    ctx.textAlign = 'center';
    if (sleep.done) {
      ctx.fillText(sleep.option === 'nap' ? '睡醒了！精神满满。' : '睡醒了！新的一天开始了。', VW / 2, 130);
    } else if (sleep.t < 1.2) {
      ctx.fillText('呼呼大睡…', VW / 2, 130);
    }
    ctx.textAlign = 'left';

    ctx.restore();
  }

  /* ---------- 泡澡冥想 · 同义替换 ---------- */
  const BATH_BANK_EN = [
    { target: 'reluctant', sentence: 'She was reluctant to speak in front of the whole class.', options: ['unwilling', 'eager', 'confident', 'noisy'], answer: 'unwilling', explain: 'reluctant = 不愿意的，与 unwilling（不情愿的）意思最接近。' },
    { target: 'spacious', sentence: 'The room felt spacious after we removed all the boxes.', options: ['roomy', 'narrow', 'dusty', 'bright'], answer: 'roomy', explain: 'spacious = 宽敞的，与 roomy（宽敞的）同义。' },
    { target: 'nutritious', sentence: 'We cooked a nutritious meal with fresh vegetables.', options: ['wholesome', 'tasteless', 'expensive', 'spicy'], answer: 'wholesome', explain: 'nutritious = 有营养的，与 wholesome（有益健康的）最接近。' },
    { target: 'fatigue', sentence: 'The long commute left him with deep fatigue.', options: ['tiredness', 'energy', 'hunger', 'anger'], answer: 'tiredness', explain: 'fatigue = 疲劳，与 tiredness（疲倦）同义。' },
    { target: 'evaluate', sentence: 'Teachers evaluate students by clear criteria.', options: ['assess', 'ignore', 'punish', 'praise'], answer: 'assess', explain: 'evaluate = 评估，与 assess（评估）同义。' },
    { target: 'maintain', sentence: 'It is important to maintain a good daily routine.', options: ['keep', 'break', 'forget', 'change'], answer: 'keep', explain: 'maintain = 保持，与 keep（保持）最接近。' },
    { target: 'eliminate', sentence: 'We should eliminate the empty boxes first.', options: ['remove', 'keep', 'add', 'hide'], answer: 'remove', explain: 'eliminate = 消除/清除，与 remove（移除）同义。' },
    { target: 'burden', sentence: 'Cleaning became a heavy burden for us.', options: ['load', 'joy', 'gift', 'reward'], answer: 'load', explain: 'burden = 负担，与 load（负荷）同义。' },
    { target: 'precise', sentence: 'Her feedback was precise and clear.', options: ['exact', 'vague', 'loud', 'late'], answer: 'exact', explain: 'precise = 精确的，与 exact（准确的）同义。' },
    { target: 'reserve', sentence: 'I need to reserve the washing machine tonight.', options: ['book', 'cancel', 'break', 'sell'], answer: 'book', explain: 'reserve = 预订，与 book（预订）同义。' },
    { target: 'commute', sentence: 'The daily commute takes about an hour.', options: ['journey', 'meal', 'meeting', 'holiday'], answer: 'journey', explain: 'commute = 通勤路程，与 journey（行程）最接近。' },
    { target: 'temporarily', sentence: 'My phone died temporarily this morning.', options: ['briefly', 'forever', 'loudly', 'safely'], answer: 'briefly', explain: 'temporarily = 暂时地，与 briefly（短暂地）最接近。' }
  ];

  const BATH_BANK_JA = [
    { target: '掃除', sentence: '週末に部屋を掃除する。', options: ['清掃', '料理', '洗濯', '買い物'], answer: '清掃', explain: '掃除 = 清掃（せいそう），都指“打扫”。' },
    { target: '部屋', sentence: '部屋が広くなった。', options: ['室内', '台所', '庭', '玄関'], answer: '室内', explain: '部屋 = 室内（しつない），都指“房间”。' },
    { target: '手伝う', sentence: '引っ越しを手伝う。', options: ['助ける', '壊す', '急ぐ', '休む'], answer: '助ける', explain: '手伝う = 助ける（たすける），都指“帮忙”。' },
    { target: '買い物', sentence: '一緒に買い物に行く。', options: ['ショッピング', '散歩', '旅行', '仕事'], answer: 'ショッピング', explain: '買い物 = ショッピング，都指“购物”。' },
    { target: '宿題', sentence: '宿題がまだ終わらない。', options: ['課題', '遊び', '予定', '雑談'], answer: '課題', explain: '宿題 = 課題（かだい），都指“作业”。' },
    { target: '箱', sentence: '箱がたくさんある。', options: ['ケース', '机', '椅子', '窓'], answer: 'ケース', explain: '箱 = ケース，都指“箱子/盒子”。' },
    { target: '一緒に', sentence: '一緒に帰ろう。', options: ['共に', '別々に', 'すぐに', 'ゆっくり'], answer: '共に', explain: '一緒に = 共に（ともに），都指“一起”。' }
  ];

  const BATH_BANK_ZH = [
    { target: '宽敞', sentence: '把箱子搬走后，房间变得很宽敞。', options: ['宽阔', '狭窄', '昏暗', '嘈杂'], answer: '宽阔', explain: '宽敞 = 宽阔，都指空间大。' },
    { target: '清理', sentence: '我们先把杂物清理掉。', options: ['清除', '堆积', '购买', '搬走'], answer: '清除', explain: '清理 = 清除，都指把不要的东西弄走。' },
    { target: '疲惫', sentence: '漫长的通勤让我很疲惫。', options: ['疲倦', '兴奋', '饥饿', '生气'], answer: '疲倦', explain: '疲惫 = 疲倦，都指很累。' },
    { target: '评估', sentence: '老师按明确的标准评估我们。', options: ['评定', '忽视', '表扬', '批评'], answer: '评定', explain: '评估 = 评定，都指评价判断。' },
    { target: '保持', sentence: '保持好的作息很重要。', options: ['维持', '打乱', '放弃', '改变'], answer: '维持', explain: '保持 = 维持，都指让状态继续。' },
    { target: '预订', sentence: '我需要预订楼下的洗衣机。', options: ['预约', '取消', '破坏', '出售'], answer: '预约', explain: '预订 = 预约，都指提前订好。' },
    { target: '暂时', sentence: '手机暂时没电了。', options: ['短暂', '永远', '大声', '安全'], answer: '短暂', explain: '暂时 = 短暂，都指时间很短。' },
    { target: '营养', sentence: '我们要吃有营养的饭菜。', options: ['滋补', '油腻', '昂贵', '辛辣'], answer: '滋补', explain: '营养 = 滋补，都指对身体有益。' }
  ];

  const BATH_BANK_YUE = [
    { target: '幫手', sentence: '你可唔可以幫手搬箱呀？', options: ['幫拖', '走開', '休息', '食飯'], answer: '幫拖', explain: '幫手 = 幫拖，都係“帮忙”嘅意思。' },
    { target: '清潔', sentence: '週末要大掃除清潔下間房。', options: ['打掃', '破壞', '煮飯', '購物'], answer: '打掃', explain: '清潔 = 打掃，都係“清洁/打扫”嘅意思。' },
    { target: '買嘢', sentence: '一齊去超級市場買嘢。', options: ['購物', '散步', '旅行', '返工'], answer: '購物', explain: '買嘢 = 購物，都係“购物”嘅意思。' },
    { target: '功課', sentence: '今日嘅功課好多。', options: ['作業', '遊戲', '約會', '傾偈'], answer: '作業', explain: '功課 = 作業，都係“作业”嘅意思。' },
    { target: '一齊', sentence: '我哋一齊返屋企啦。', options: ['共同', '分開', '即刻', '慢慢'], answer: '共同', explain: '一齊 = 共同，都係“一起”嘅意思。' },
    { target: '攰', sentence: '通勤返到屋企真係好攰。', options: ['疲累', '精神', '肚餓', '嬲'], answer: '疲累', explain: '攰 = 疲累，都係“累”嘅意思。' },
    { target: '幾好', sentence: '搬完箱之後間房幾好喎。', options: ['唔錯', '好差', '好細', '好嘈'], answer: '唔錯', explain: '幾好 = 唔錯，都係“还不错”嘅意思。' },
    { target: '訂', sentence: '我要訂樓下嘅洗衣機。', options: ['預約', '取消', '破壞', '出售'], answer: '預約', explain: '訂 = 預約，都係“预约/预订”嘅意思。' }
  ];

  function bathActiveCode() {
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
    return 'en';
  }

  function bathBank() {
    const code = bathActiveCode();
    if (code === 'ja') return BATH_BANK_JA;
    if (code === 'yue') return BATH_BANK_YUE;
    if (code === 'zh') return BATH_BANK_ZH;
    return BATH_BANK_EN;
  }

  function bathShuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = list[i]; list[i] = list[j]; list[j] = t;
    }
    return list;
  }

  function openBath() {
    if (mode || opening) return;
    opening = true;
    mode = 'bath';

    showRoot();
    dialogSec.hidden = true;
    focusSec.hidden = true;
    root.classList.remove('focus-mode');
    root.classList.remove('task-open');
    if (window.DormTalk && window.DormTalk.setPaused) window.DormTalk.setPaused(true);

    const bathCode = bathActiveCode();
    bath.questions = bathShuffle(bathBank().slice()).slice(0, 5).map(function (q) {
      return {
        target: q.target,
        sentence: q.sentence,
        options: bathShuffle(q.options.slice()),
        answer: q.answer,
        explain: q.explain
      };
    });
    bath.index = 0;
    bath.answered = false;
    bath.t = 0;

    kicker.textContent = bathCode === 'ja' ? 'MEDITATION · 入浴瞑想 · 類義語' : 'MEDITATION · 浴室';
    title.textContent = bathCode === 'ja' ? '入浴 · 瞑想類義語' : (bathCode === 'yue' ? '沖涼 · 冥想同義詞' : '泡澡 · 冥想同义替换');
    exitBtn.innerHTML = '起身 <kbd>Esc</kbd>';
    focusHint.hidden = true;
    focusControls.hidden = true;
    fpChooser.hidden = true;
    focusTask.hidden = true;
    if (bathQuizEl) bathQuizEl.hidden = false;
    if (bathQuizNext) bathQuizNext.onclick = bathNext;
    renderBathQuestion();
    playScene();
    revealAfterBlack();
    setTimeout(function () { opening = false; }, 520);
  }

  function updateBath(dt) { bath.t += dt; }

  function renderBathQuestion() {
    const q = bath.questions[bath.index];
    if (!q) { closeCinema(); return; }
    bath.answered = false;
    if (bathQuizProgress) bathQuizProgress.textContent = (bath.index + 1) + ' / ' + bath.questions.length;
    if (bathQuizSentence) {
      const idx = q.sentence.indexOf(q.target);
      bathQuizSentence.innerHTML = idx >= 0
        ? q.sentence.slice(0, idx) + '<b>' + q.target + '</b>' + q.sentence.slice(idx + q.target.length)
        : q.sentence;
    }
    if (bathQuizOptions) {
      bathQuizOptions.innerHTML = '';
      q.options.forEach(function (opt, i) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'bath-opt';
        b.textContent = opt;
        b.addEventListener('click', function () { answerBath(i, b); });
        bathQuizOptions.appendChild(b);
      });
    }
    if (bathQuizFeedback) {
      bathQuizFeedback.hidden = true;
      bathQuizFeedback.className = 'bath-quiz-feedback';
      bathQuizFeedback.innerHTML = '';
    }
    if (bathQuizNext) bathQuizNext.hidden = true;
  }

  function answerBath(i, btn) {
    if (bath.answered) return;
    const q = bath.questions[bath.index];
    if (!q) return;
    bath.answered = true;
    const ok = q.options[i] === q.answer;
    if (bathQuizOptions) {
      Array.prototype.forEach.call(bathQuizOptions.children, function (child) {
        child.disabled = true;
        if (child.textContent === q.answer) child.classList.add('ok');
      });
    }
    if (btn && !ok) btn.classList.add('err');
    if (bathQuizFeedback) {
      bathQuizFeedback.hidden = false;
      bathQuizFeedback.className = 'bath-quiz-feedback ' + (ok ? 'ok' : 'no');
      bathQuizFeedback.innerHTML = '<strong>' + (ok ? '✓ 答对了！' : '✗ 再想想') + '</strong><span>' + q.explain + '</span>';
    }
    if (bathQuizNext) {
      bathQuizNext.hidden = false;
      bathQuizNext.textContent = (bath.index + 1 >= bath.questions.length) ? '起身' : '下一题';
    }
  }

  function bathNext() {
    if (bath.index + 1 >= bath.questions.length) { closeCinema(); return; }
    bath.index += 1;
    renderBathQuestion();
  }

  function drawBathScene() {
    ctx.fillStyle = '#0c1214';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    applyRoomTransform();

    const wall = ctx.createLinearGradient(0, 0, 0, VH);
    wall.addColorStop(0, '#20343a');
    wall.addColorStop(0.55, '#2b454c');
    wall.addColorStop(1, '#16242a');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, VW, VH);

    ctx.strokeStyle = 'rgba(150,200,210,.10)';
    ctx.lineWidth = 3;
    for (let x = 0; x <= VW; x += 120) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 600); ctx.stroke(); }
    for (let y = 0; y <= 600; y += 90) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VW, y); ctx.stroke(); }

    ctx.fillStyle = '#20262a';
    ctx.fillRect(0, 700, VW, VH - 700);

    const cx = 720;
    const tubTop = 470;
    const tubW = 760;
    const tubH = 300;
    fillRR(cx - tubW / 2, tubTop, tubW, tubH, 80, '#c9d2d6');
    fillRR(cx - tubW / 2 + 18, tubTop + 22, tubW - 36, tubH - 70, 60, '#dfe7ea');

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, tubTop + 90, tubW / 2 - 40, 120, 0, 0, Math.PI * 2);
    ctx.clip();
    const wg = ctx.createLinearGradient(0, tubTop, 0, tubTop + 240);
    wg.addColorStop(0, '#7fd0e0');
    wg.addColorStop(1, '#3f8fa6');
    ctx.fillStyle = wg;
    ctx.fillRect(cx - tubW / 2, tubTop, tubW, 260);
    ctx.strokeStyle = 'rgba(255,255,255,.35)';
    ctx.lineWidth = 3;
    for (let k = 0; k < 3; k++) {
      const ry = tubTop + 120 + k * 40;
      ctx.beginPath();
      for (let x = cx - 300; x <= cx + 300; x += 12) {
        const yy = ry + Math.sin(x * 0.05 + time * 1.5 + k) * 4;
        if (x === cx - 300) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    ctx.restore();

    const pal = playerPalette();
    const female = (window.DormTalk && window.DormTalk.getGender && window.DormTalk.getGender() === 'female') || !!pal.skirt;
    const headX = cx - 120;
    const headY = tubTop + 26;

    ctx.fillStyle = pal.skin;
    /* 肩膀/身子 */
    ctx.beginPath();
    ctx.ellipse(headX + 30, tubTop + 144, 100, 54, 0, 0, Math.PI * 2);
    ctx.fill();
    /* 脖子 */
    ctx.beginPath();
    ctx.ellipse(headX + 10, headY + 58, 15, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    /* 头（缩小） */
    ctx.beginPath();
    ctx.arc(headX, headY, 52, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.hair;
    if (female) {
      /* 女生：头发扎起来，头顶一个圆（发髻） */
      ctx.beginPath();
      ctx.arc(headX, headY - 4, 54, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(headX - 54, headY - 8, 108, 12);
    } else {
      /* 男生：厚刘海 + 短发鬓角 */
      ctx.beginPath();
      ctx.arc(headX, headY - 4, 56, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(headX - 56, headY - 8, 112, 12);
      ctx.fillRect(headX - 56, headY - 4, 10, 24);
      ctx.fillRect(headX + 46, headY - 4, 10, 24);
    }

    /* 毛巾包在头顶 */
    fillRR(headX - 60, headY - 78, 120, 26, 12, '#e9f2f4');

    if (female) {
      /* 头顶一个圆 = 扎起来的发髻 */
      ctx.fillStyle = pal.hair;
      ctx.beginPath();
      ctx.arc(headX, headY - 88, 22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#5a4030';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(headX - 20, headY + 4, 10, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(headX + 20, headY + 4, 10, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(headX, headY + 20, 10, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();

    for (let s = 0; s < 6; s++) {
      const ph = (time * 0.5 + s * 0.37) % 1;
      const sy = tubTop + 60 - ph * 300;
      const sx = cx + Math.sin(s * 1.7 + time) * 120;
      ctx.globalAlpha = (1 - ph) * 0.35;
      ctx.fillStyle = '#eaf7fb';
      ctx.beginPath();
      ctx.arc(sx, sy, 30 + ph * 40, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = 'rgba(230,245,250,.92)';
    ctx.font = '700 34px "Noto Sans SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('冥想中…', cx + 120, VH - 90);

    ctx.restore();
  }

  function openSleep(option) {
    if (mode || opening) return;
    opening = true;
    mode = 'sleep';

    showRoot();
    dialogSec.hidden = true;
    focusSec.hidden = false;
    root.classList.add('focus-mode');
    root.classList.remove('task-open');

    if (window.DormTalk && window.DormTalk.setPaused) window.DormTalk.setPaused(true);
    resetSleep(option);
    focusHint.hidden = true;
    focusControls.hidden = true;
    fpChooser.hidden = true;
    focusTask.hidden = true;
    kicker.textContent = 'SLEEP · 睡觉';
    title.textContent = option === 'night' ? '睡到第二天' : '小睡 20 分钟';
    exitBtn.innerHTML = '跳过 <kbd>Esc</kbd>';
    playScene();
    revealAfterBlack();

    setTimeout(function () { opening = false; }, 520);
  }

  /* ---------- 第一人称习题 ---------- */
  const TASK_ESSAYS = [
    {
      title: 'The Importance of Lifelong Learning',
      words: ['necessity', 'outdated', 'competitive', 'acquire', 'embrace', 'rewarding', 'noticeable', 'admittedly'],
      sentences: [
        { text: 'In a world that is changing at an incredible pace, learning can no longer be limited to the classroom.' },
        { text: 'Lifelong learning has become a necessity rather than a choice for modern people.' },
        { text: 'First of all, knowledge become outdated much faster than it did twenty years ago.', wrong: true, type: '主谓一致（knowledge 为不可数名词）', explain: 'knowledge（知识）是不可数名词，作主语时谓语要用第三人称单数，所以 become 应改为 becomes。', fix: 'First of all, knowledge becomes outdated much faster than it did twenty years ago.' },
        { text: 'Skills that once guaranteed a stable career may lose their value within a few years.' },
        { text: 'Therefore, we must keep updating what we know in order to staying competitive.', wrong: true, type: '非谓语动词（in order to + 动词原形）', explain: 'in order to 表示目的，后面只能接动词原形，不能接 -ing 形式，所以 staying 应改为 stay。', fix: 'Therefore, we must keep updating what we know in order to stay competitive.' },
        { text: 'Secondly, learning is not only a means to an end but also a source of happiness.' },
        { text: 'Studies show that people who continue to learn after graduation tends to be more confident and optimistic.', wrong: true, type: '定语从句主谓一致（先行词是 people）', explain: '定语从句 who continue to learn 修饰的先行词 people 是复数，从句谓语要和先行词一致，所以 tends 应改为 tend。', fix: 'Studies show that people who continue to learn after graduation tend to be more confident and optimistic.' },
        { text: 'Every new skill we acquire opens another door to a richer life.' },
        { text: 'Admittedly, balancing work, family and study are not easy for most adults.', wrong: true, type: '动名词短语作主语（视为单数）', explain: 'balancing work, family and study 是动名词短语作主语，动名词短语视为单数，谓语要用 is 而不是 are。', fix: 'Admittedly, balancing work, family and study is not easy for most adults.' },
        { text: 'However, even thirty minutes of reading a day can make a noticeable difference over a year.' },
        { text: 'In conclusion, lifelong learning is the key that help us adapt to a changing world.', wrong: true, type: '定语从句主谓一致（先行词是 the key）', explain: '定语从句中 that 指代先行词 the key（单数）并在从句中作主语，谓语要用第三人称单数 helps。', fix: 'In conclusion, lifelong learning is the key that helps us adapt to a changing world.' },
        { text: 'The sooner we embrace this habit, the more rewarding our future will be.' }
      ]
    },
    {
      title: 'The Impact of Social Media on College Students',
      words: ['inseparable', 'instantly', 'platform', 'discipline', 'anxiety', 'temptation', 'significantly', 'endless'],
      sentences: [
        { text: 'Social media has become an inseparable part of campus life.' },
        { text: 'Almost every student I know spends at least two hours a day on their phone.' },
        { text: 'Like most things, this trend have both bright and dark sides.', wrong: true, type: '主谓一致（this trend 为单数）', explain: 'this trend 是第三人称单数主语，一般现在时的谓语要用 has，不能用 have。', fix: 'Like most things, this trend has both bright and dark sides.' },
        { text: 'On the positive side, social media allow students to exchange ideas instantly.', wrong: true, type: '主谓一致（social media 视为单数）', explain: 'social media 作为一个整体概念常视为单数名词，作主语时谓语用 allows。', fix: 'On the positive side, social media allows students to exchange ideas instantly.' },
        { text: 'It also helps them keep in touch with friends who study far away.' },
        { text: 'Moreover, platforms such as blogs and forums offers a stage for young talents.', wrong: true, type: '主谓一致（先行词 platforms 为复数）', explain: '句子主语是复数名词 platforms（such as blogs and forums 只是修饰语），谓语要与主语一致，用 offer。', fix: 'Moreover, platforms such as blogs and forums offer a stage for young talents.' },
        { text: 'On the negative side, endless notifications make it hard for students concentrate on their studies.', wrong: true, type: '不定式（make it hard for sb. to do）', explain: '固定句型 make it hard for sb. to do sth.，作真正宾语的不定式不能省略 to，所以 concentrate 前要加 to。', fix: 'On the negative side, endless notifications make it hard for students to concentrate on their studies.' },
        { text: 'Many of them check their phones during class, which greatly reduces the quality of learning.' },
        { text: 'Worse still, comparing oneself with others online can lead to anxiety and self-doubt.' },
        { text: 'In my opinion, the key lies in self-discipline rather than in the technology itself.' },
        { text: 'If we use social media as a tool instead of letting it use us, we will benefit a lot from it.' },
        { text: 'Only in this way can we enjoy its advantages while avoiding its traps.' }
      ]
    },
    {
      title: 'How to Balance Study and Leisure',
      words: ['coursework', 'luxury', 'necessity', 'temptation', 'refresh', 'significantly', 'entertainment', 'satisfying'],
      sentences: [
        { text: 'Many college students find themselves caught between heavy coursework and colorful campus activities.' },
        { text: 'Some study around the clock and burn out, while others play too much and fail their exams.' },
        { text: 'In my view, balance is not a luxury but a necessity for a healthy life.' },
        { text: 'Firstly, we should make a weekly plan and stick to it.' },
        { text: 'Setting clear goals help us resist the temptation of endless entertainment.', wrong: true, type: '动名词短语作主语（视为单数）', explain: 'Setting clear goals 是动名词短语作主语，动名词短语视为单数，谓语要用第三人称单数 helps。', fix: 'Setting clear goals helps us resist the temptation of endless entertainment.' },
        { text: 'Secondly, it is important to take regular breaks during long study sessions.' },
        { text: 'Research suggest that a short rest every hour can improve memory significantly.', wrong: true, type: '主谓一致（Research 为不可数名词）', explain: 'research 表示"研究"时是不可数名词，作主语视为单数，谓语要用 suggests。', fix: 'Research suggests that a short rest every hour can improve memory significantly.' },
        { text: 'Thirdly, leisure activities should be chosen careful.', wrong: true, type: '副词修饰动词（应用 carefully）', explain: '修饰动词 should be chosen 要用副词，careful 是形容词，应改为 carefully。', fix: 'Thirdly, leisure activities should be chosen carefully.' },
        { text: 'A walk in the park refreshes the mind far better than scrolling through short videos.' },
        { text: 'Studying without rest is like driving a car without fuel: sooner or later, it stops moving.' },
        { text: 'Neither too much pressure nor too much freedom are good for young people.', wrong: true, type: '就近原则（nor 后接单数 freedom）', explain: 'neither...nor... 连接主语时谓语遵循就近原则，要与最近的 too much freedom（单数）一致，用 is。', fix: 'Neither too much pressure nor too much freedom is good for young people.' },
        { text: 'Only when we master both work and rest can we truly enjoy our college years.' }
      ]
    },
    {
      title: 'My First Week at College',
      words: ['campus', 'roommate', 'canteen', 'challenge', 'valuable', 'semester', 'friendly', 'freshman'],
      sentences: [
        { text: 'Last week, I arrived at the campus with a heavy suitcase and a beating heart.' },
        { text: 'The first day was exciting, and everything around me feels new and strange.', wrong: true, type: '时态混乱（过去叙述中突然用现在时）', explain: '这一段在叙述过去（was），and 后的分句却突然变成现在时 feels，前后时态不一致；应统一用过去时 felt。', fix: 'The first day was exciting, and everything around me felt new and strange.' },
        { text: 'There are many informations on the notice board for freshmen.', wrong: true, type: '名词单复数（information 为不可数名词）', explain: 'information 是不可数名词，没有复数形式，也不能用 many 修饰；应改为 much information，谓语随之用单数 is。', fix: 'There is much information on the notice board for freshmen.' },
        { text: 'When I got to my dorm, I meet my roommate for the first time.', wrong: true, type: '时态混乱（时间从句与主句时态不一致）', explain: 'When 从句用过去时 got，主句却用现在时 meet，前后时态不一致，主句也应用过去时 met。', fix: 'When I got to my dorm, I met my roommate for the first time.' },
        { text: 'My roommate is a friendly girl, she always helps me with my problems.', wrong: true, type: '句子粘连（逗号拼接两个完整句）', explain: 'My roommate is a friendly girl 和 she always helps me 都是完整句，英文不能用逗号直接连接，应加上 and（或改用句号、分号）。', fix: 'My roommate is a friendly girl, and she always helps me with my problems.' },
        { text: 'On the first week, I joined two clubs and made several friends.', wrong: true, type: '介词误用（in the first week）', explain: '表示「在……期间」要用 in the first week；on 用于具体某一天，如 on Monday。', fix: 'In the first week, I joined two clubs and made several friends.' },
        { text: 'The number of clubs in our college are larger than I expected.', wrong: true, type: '主谓不一致（the number of 视为单数）', explain: 'the number of + 复数名词作主语时表示「……的数量」，视为单数，谓语要用 is 而不是 are。', fix: 'The number of clubs in our college is larger than I expected.' },
        { text: 'I wanted to join the English club because I wanted to improve my spoken English, so I signed up immediately.', wrong: true, type: '连词冲突（because 与 so 同用）', explain: 'because 和 so 都表达因果，英语中不能在同一句里同时使用；这里可去掉 so，把句子拆成两句。', fix: 'I wanted to join the English club because I wanted to improve my spoken English. I signed up immediately.' },
        { text: 'The teachers were friendly, and the canteen food was better than I had expected.' },
        { text: 'Every challenge I met taught me something valuable.' },
        { text: 'Looking back, I think college is a place where I can grow quickly.' },
        { text: 'I am looking forward to the rest of the semester.' }
      ]
    },
    {
      title: 'Why Reading Matters',
      words: ['rewarding', 'horizon', 'patient', 'progress', 'spare', 'inner', 'wisely', 'essential'],
      sentences: [
        { text: 'Reading is one of the most rewarding habits a college student can develop during these four years.' },
        { text: 'A news on the radio reminded me of the power of books.', wrong: true, type: '冠词（news 不可数，不能用 a）', explain: 'news 是不可数名词，不能直接用 a 修饰，应说 a piece of news。', fix: 'A piece of news on the radio reminded me of the power of books.' },
        { text: 'Many students do a decision to read more but soon give up.', wrong: true, type: '固定搭配（make a decision）', explain: '和 decision 搭配的动词是 make（make a decision），不能说 do a decision。', fix: 'Many students make a decision to read more but soon give up.' },
        { text: 'A success person usually reads widely and thinks deeply.', wrong: true, type: '词性混用（success 是名词，需用形容词）', explain: '修饰名词 person 要用形容词 successful，success 是名词，不能直接修饰名词。', fix: 'A successful person usually reads widely and thinks deeply.' },
        { text: 'If you want to be good at write, you must read every day.', wrong: true, type: '介词误用（be good at + 动名词）', explain: 'be good at 中的 at 是介词，后面要接名词或动名词，所以 write 应改为 writing。', fix: 'If you want to be good at writing, you must read every day.' },
        { text: 'Reading has a deep affect on the way we think and the choices we make.', wrong: true, type: '词义混淆（affect 动词 / effect 名词）', explain: 'affect 是动词，意思是「影响」；effect 是名词，意思是「影响、效果」。这里作宾语要用名词 effect。', fix: 'Reading has a deep effect on the way we think and the choices we make.' },
        { text: 'She looks happily every time she reads a good book.', wrong: true, type: '词性混用（系动词 look 接形容词）', explain: 'look 作系动词表示「看起来」时，后面接形容词 happy，不能接副词 happily。', fix: 'She looks happy every time she reads a good book.' },
        { text: 'With daily reading, we can make progresses step by step.', wrong: true, type: '固定搭配（make progress，progress 不可数）', explain: 'progress 是不可数名词，不能加 -es；make progress 是固定搭配。', fix: 'With daily reading, we can make progress step by step.' },
        { text: 'Reading more books can let our eyes open and see a bigger world.', wrong: true, type: '中式直译（逐字翻译不地道）', explain: '「让我们的眼界打开」逐字译成 let our eyes open 不地道，英文习惯说 broaden our horizons（开阔视野）。', fix: 'Reading more books can broaden our horizons and see a bigger world.' },
        { text: 'The books we choose shape the person we become, so we should choose them carefully.' },
        { text: 'Therefore, we should spare some time for reading every day rather than wasting it on short videos.' },
        { text: 'The more we read, the richer and more colorful our inner world becomes.' }
      ]
    },
    {
      title: 'Online Shopping: Convenience and Cost',
      words: ['convenience', 'responsible', 'package', 'wisely', 'sharply', 'economical', 'waste', 'essential'],
      sentences: [
        { text: 'In recent years, online shopping has changed the way we live in many ways.' },
        { text: 'The prices of many goods have raised sharply since last year.', wrong: true, type: '词义混淆（rise 不及物 / raise 及物）', explain: 'rise 是不及物动词（价格上涨），raise 是及物动词（举起、提高某物）；这里 prices 作主语，应用 risen。', fix: 'The prices of many goods have risen sharply since last year.' },
        { text: 'Online shopping is more economic than going to the shops in town.', wrong: true, type: '词义混淆（economic / economical）', explain: 'economic 表示「经济的、经济上的」，economical 表示「经济实惠的、节约的」；这里想说更省钱，要用 economical。', fix: 'Online shopping is more economical than going to the shops in town.' },
        { text: 'Although it saves time, but it also brings new problems.', wrong: true, type: '连词冲突（although 与 but 同用）', explain: 'although 和 but 都表示转折，英语中不能同时出现于一个句子，去掉 but 即可。', fix: 'Although it saves time, it also brings new problems.' },
        { text: 'Some people buy things they do not need, they just enjoy the pleasure of clicking.', wrong: true, type: '句子粘连（逗号拼接两个完整句）', explain: '逗号不能连接两个完整句，应改用分号或句号连接。', fix: 'Some people buy things they do not need; they just enjoy the pleasure of clicking.' },
        { text: 'The packages pile up at our doors every day, and few people stop to think about the waste.' },
        { text: 'The shops who sell goods online should be responsible for their quality.', wrong: true, type: '从句错误（关系代词 who 不能指物）', explain: '定语从句先行词 shops 指物，关系代词要用 that 或 which；who 只能指人。', fix: 'The shops that sell goods online should be responsible for their quality.' },
        { text: 'Some buyers repeat again the same order by mistake.', wrong: true, type: '重复冗余（repeat again 语义重复）', explain: 'repeat 本身已含「再一次」的意思，repeat again 语义重复，去掉 again。', fix: 'Some buyers repeat the same order by mistake.' },
        { text: 'The fact online shopping saves time is true.', wrong: true, type: '从句错误（同位语从句缺引导词 that）', explain: '同位语从句要用 that 引导，不能省略；fact 后缺引导词 that。', fix: 'The fact that online shopping saves time is true.' },
        { text: 'Parents want their children learn to spend money wisely.', wrong: true, type: '非谓语动词（want sb. to do sth.）', explain: 'want sb. to do sth. 中不定式不能省略 to，children 后要加 to。', fix: 'Parents want their children to learn to spend money wisely.' },
        { text: 'Last month I bought a coat online, and it arrived three days later in good condition.' },
        { text: 'Only when we shop with a clear mind can we truly enjoy the convenience it brings.' }
      ]
    }
  ];

  const ESSAY_DONE_KEY = 'cet6-essay-done';

  function loadEssayDone() {
    try {
      const raw = localStorage.getItem(ESSAY_DONE_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr.filter(function (i) {
        return typeof i === 'number' && i >= 0 && i < TASK_ESSAYS.length;
      });
    } catch (e) {
      return [];
    }
  }

  let essayDone = loadEssayDone();

  function saveEssayDone() {
    try { localStorage.setItem(ESSAY_DONE_KEY, JSON.stringify(essayDone)); } catch (e) {}
  }

  function markEssayDone(index) {
    if (essayDone.indexOf(index) === -1) {
      essayDone.push(index);
      saveEssayDone();
    }
  }

  function nextEssay() {
    const idx = Math.floor(Math.random() * TASK_ESSAYS.length);
    return { essay: TASK_ESSAYS[idx], index: idx };
  }

  function taskWord() {
    if (window.DormTalk && window.DormTalk.getUntriggered) {
      const list = window.DormTalk.getUntriggered(10);
      if (list && list.length) return list[Math.floor(Math.random() * list.length)];
    }
    const all = activeWords();
    const keys = Object.keys(all);
    if (!keys.length) return { word: 'spacious', zh: '宽敞的' };
    const key = keys[Math.floor(Math.random() * keys.length)];
    return { word: key, zh: all[key] };
  }

  function wordZh(word) {
    const all = activeWords();
    return all[word] || '六级词汇';
  }

  function collectTasks(words) {
    if (window.DormTalk && window.DormTalk.collect) window.DormTalk.collect(words);
  }

  function openTaskPanel(label) {
    focus.task = label;
    taskKind.textContent = label;
    focusTask.hidden = false;
    fpChooser.hidden = true;
    root.classList.add('task-open');
  }

  function closeTask(silent) {
    focus.task = null;
    focusTask.hidden = true;
    taskBody.innerHTML = '';
    root.classList.remove('task-open');
    if (!silent && mode === 'focus' && focus.phase === 'fp') fpChooser.hidden = false;
  }

  function startListeningTask() {
    const target = taskWord();
    openTaskPanel('听力练习 · 耳机');
    const all = activeWords();
    const options = [target.zh];
    const keys = Object.keys(all);
    let guard = 0;
    while (options.length < 4 && keys.length && guard++ < 200) {
      const key = keys[Math.floor(Math.random() * keys.length)];
      if (key === target.word) continue;
      if (options.indexOf(all[key]) === -1) options.push(all[key]);
    }
    const order = options.slice().sort(function () { return Math.random() - 0.5; });
    const bars = [];
    for (let i = 0; i < 14; i++) {
      bars.push('<i style="height:' + (8 + Math.round(Math.random() * 16)) + 'px;animation-delay:' + (i * 0.07).toFixed(2) + 's"></i>');
    }

    taskBody.innerHTML =
      '<p class="task-line">戴上耳机，只听声音，选出正确的中文释义。</p>' +
      '<div class="task-audio"><button type="button" class="audio-play" data-play>▶ 播放音频</button>' +
      '<span class="audio-wave" aria-hidden="true">' + bars.join('') + '</span></div>' +
      '<div class="listen-options">' + order.map(function (zh) {
        return '<button type="button" class="listen-opt" data-zh="' + esc(zh) + '">' + esc(zh) + '</button>';
      }).join('') + '</div>' +
      '<div class="task-feedback" data-feedback hidden></div>' +
      '<div class="task-actions" data-actions hidden>' +
      '<button type="button" class="task-next" data-next>再来一题</button>' +
      '<button type="button" class="task-back" data-back>返回习题</button></div>';

    const feedback = taskBody.querySelector('[data-feedback]');
    const actions = taskBody.querySelector('[data-actions]');
    const optionBtns = Array.prototype.slice.call(taskBody.querySelectorAll('.listen-opt'));
    let answered = false;

    taskBody.querySelector('[data-play]').addEventListener('click', function () {
      if ('speechSynthesis' in window && window.DormTalk) {
        window.DormTalk.speak(target.word, true);
      } else {
        feedback.hidden = false;
        feedback.innerHTML = '当前浏览器不支持语音，单词是 <b>' + esc(target.word) + '</b>。';
      }
    });

    optionBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (answered) return;
        answered = true;
        const ok = btn.getAttribute('data-zh') === target.zh;
        optionBtns.forEach(function (b) {
          b.disabled = true;
          if (b.getAttribute('data-zh') === target.zh) b.classList.add('correct');
        });
        if (!ok) btn.classList.add('wrong');
        collectTasks([{ word: target.word, zh: target.zh }]);
        feedback.hidden = false;
        feedback.innerHTML = (ok ? '<strong>答对了</strong>' : '<strong>再记一下</strong>') +
          '：<b>' + esc(target.word) + '</b> · ' + esc(target.zh);
        actions.hidden = false;
      });
    });

    taskBody.querySelector('[data-next]').addEventListener('click', startListeningTask);
    taskBody.querySelector('[data-back]').addEventListener('click', function () { closeTask(); });
  }

  /* 段落翻译：题目由 ExamGen 现场出（L1 题库 / L2 骨架拼装），判分走采分点覆盖 */
  function startTranslationTask() {
    openTaskPanel('翻译练习 · 段落翻译');

    if (!window.ExamGen) {
      taskBody.innerHTML = '<p class="task-line">题库未加载，请确认 js/exam-gen.js 已引入。</p>' +
        '<div class="task-actions"><button type="button" class="task-back" data-back>返回习题</button></div>';
      taskBody.querySelector('[data-back]').addEventListener('click', function () { closeTask(); });
      return;
    }

    const item = window.ExamGen.next();
    if (!item) {
      const pack = window.DormLanguage && window.DormLanguage.active
        ? window.DormLanguage.active()
        : null;
      const msg = (pack && pack.ui && pack.ui.unsupportedTranslation)
        || '当前语言暂未提供翻译题库，先和室友练习日常对话吧。';
      taskBody.innerHTML = '<p class="task-line">' + esc(msg) + '</p>' +
        '<div class="task-actions"><button type="button" class="task-back" data-back>返回习题</button></div>';
      taskBody.querySelector('[data-back]').addEventListener('click', function () { closeTask(); });
      return;
    }
    const words = item.words || [];
    const len = item.zhLen || window.ExamGen.cjkLen(item.zh);

    taskBody.innerHTML =
      '<div class="exam-meta">' +
        '<span class="exam-tag">' + (item.source === 'bank' ? 'L1 真题同构' : 'L2 骨架拼装') + '</span>' +
        '<span class="exam-tag">' + esc(item.topic || '综合') + '</span>' +
        '<span class="exam-len">约 ' + len + ' 字</span>' +
      '</div>' +
      '<p class="task-line">把下面这段中文译成英文，约 120-150 词，尽量用上给出的六级词。</p>' +
      '<div class="paper"><p class="paper-zh">' + esc(item.zh) + '</p>' +
      (words.length ? '<div class="paper-words">' + words.map(function (w) {
        return '<span class="paper-word"><b>' + esc(w) + '</b>' + esc(wordZh(w)) + '</span>';
      }).join('') + '</div>' : '') + '</div>' +
      '<textarea class="task-textarea task-textarea--para" rows="6" placeholder="Type your English translation here..."></textarea>' +
      '<div class="task-counter" data-counter>0 词 · 0 个汉字</div>' +
      '<div class="task-feedback" data-feedback hidden></div>' +
      '<div class="task-actions"><button type="button" class="task-check" data-check>提交译文</button>' +
      '<button type="button" class="task-back" data-back>返回习题</button></div>';

    const area = taskBody.querySelector('.task-textarea');
    const counter = taskBody.querySelector('[data-counter]');
    const feedback = taskBody.querySelector('[data-feedback]');
    const actions = taskBody.querySelector('.task-actions');

    area.addEventListener('input', function () {
      const text = area.value;
      const n = text.split(/\s+/).filter(Boolean).length;
      counter.textContent = n + ' 词 · ' + window.ExamGen.cjkLen(text) + ' 个汉字';
    });

    taskBody.querySelector('[data-check]').addEventListener('click', function () {
      const text = area.value.trim();
      if (!text) {
        feedback.hidden = false;
        feedback.innerHTML = '先写下译文再提交吧。';
        return;
      }
      const result = window.ExamGen.grade(text, item);
      window.ExamGen.record(result);
      if (words.length) collectTasks(words.map(function (w) { return { word: w, zh: wordZh(w) }; }));

      feedback.hidden = false;
      feedback.innerHTML =
        '<div class="score-card">' +
          '<b class="score-num">' + result.score + '<span>/15</span></b>' +
          '<span class="score-band">' + esc(result.bandLabel) + '</span>' +
          '<span class="score-cov">采分点覆盖 ' + Math.round(result.coverage * 100) + '%</span>' +
        '</div>' +
        '<div class="hit-list">' +
          result.hits.map(function (p) { return '<span class="hit">✓ ' + esc(p.zh) + '</span>'; }).join('') +
          result.misses.map(function (p) { return '<span class="miss">' + esc(p.zh) + '</span>'; }).join('') +
        '</div>' +
        (result.notes.length ? '<ul class="note-list">' + result.notes.map(function (n) {
          return '<li>' + esc(n) + '</li>';
        }).join('') + '</ul>' : '') +
        '<details class="ref-panel"><summary>看参考译文</summary><p>' + esc(item.refEn) + '</p></details>';

      actions.innerHTML = '<button type="button" class="task-next" data-next>再来一题</button>' +
        '<button type="button" class="task-back" data-back>返回习题</button>';
      actions.querySelector('[data-next]').addEventListener('click', startTranslationTask);
      actions.querySelector('[data-back]').addEventListener('click', function () { closeTask(); });
      area.disabled = true;
    });

    taskBody.querySelector('[data-back]').addEventListener('click', function () { closeTask(); });
  }

  function startWritingTask() {
    const pack = window.DormLanguage && window.DormLanguage.active
      ? window.DormLanguage.active()
      : null;
    if (pack && pack.code !== 'en') {
      openTaskPanel('作文改错 · 纸笔');
      taskBody.innerHTML = '<p class="task-line">' +
        esc((pack.ui && pack.ui.unsupportedWriting) || '当前语言暂未开放作文改错练习。') + '</p>' +
        '<div class="task-actions"><button type="button" class="task-back" data-back>返回习题</button></div>';
      taskBody.querySelector('[data-back]').addEventListener('click', function () { closeTask(); });
      return;
    }

    const picked = nextEssay();
    const essay = picked.essay;
    const wrongs = [];
    essay.sentences.forEach(function (s, i) { if (s.wrong) wrongs.push(i); });
    const state = { fixes: {}, step: 0 };

    openTaskPanel('作文改错 · 纸笔');
    renderFindStage();

    function renderFindStage() {
      const doneHint = essayDone.indexOf(picked.index) !== -1
        ? '<br><span class="essay-done-hint">这篇你之前已经做过，可以点下方「换一篇」随机换掉，或继续重做。</span>'
        : '';
      taskBody.innerHTML =
        '<p class="task-line">第一步 · 找错：下面这篇六级作文里藏着 <b>' + wrongs.length + '</b> 处语法错误。点击句子选中（变红），再点一下取消；选完点「提交」判分。' + doneHint + '</p>' +
        '<div class="paper"><p class="essay-title">' + esc(essay.title) + '</p><p class="essay-text">' +
        essay.sentences.map(function (s, i) {
          return '<span class="essay-sent" data-i="' + i + '">' + esc(s.text) + '</span>';
        }).join(' ') + '</p></div>' +
        '<div class="task-feedback" data-progress>已选中 <b>0</b> 句。</div>' +
        '<div class="task-actions"><button type="button" class="task-check" data-submit>提交</button>' +
        '<button type="button" class="task-back" data-shuffle>换一篇</button>' +
        '<button type="button" class="task-back" data-back>返回习题</button></div>';

      const progress = taskBody.querySelector('[data-progress]');
      const actions = taskBody.querySelector('.task-actions');
      const sents = Array.prototype.slice.call(taskBody.querySelectorAll('.essay-sent'));
      const chosen = {};
      let evaluated = false;

      sents.forEach(function (el, i) {
        el.addEventListener('click', function () {
          if (evaluated) return;
          if (chosen[i]) {
            delete chosen[i];
            el.classList.remove('picked');
          } else {
            chosen[i] = true;
            el.classList.add('picked');
          }
          progress.innerHTML = '已选中 <b>' + Object.keys(chosen).length + '</b> 句。';
        });
      });

      taskBody.querySelector('[data-submit]').addEventListener('click', function () {
        if (evaluated) return;
        evaluated = true;
        const textWrap = taskBody.querySelector('.essay-text');
        if (textWrap) textWrap.classList.add('revealed');
        let correct = 0, wrongPick = 0, missed = 0;
        sents.forEach(function (el, i) {
          const isWrong = wrongs.indexOf(i) !== -1;
          const isPicked = !!chosen[i];
          el.classList.remove('picked');
          if (isWrong && isPicked) { el.classList.add('confirmed'); correct++; }
          else if (isWrong && !isPicked) { el.classList.add('missed'); missed++; }
          else if (!isWrong && isPicked) { el.classList.add('false-pick'); wrongPick++; }
        });
        let msg = '你选中了 <b>' + Object.keys(chosen).length + '</b> 句：其中 <b>' + correct + '</b> 句确实是病句';
        if (wrongPick) msg += '，<b>' + wrongPick + '</b> 句判断有误（已划掉）';
        if (missed) msg += '，漏掉 <b>' + missed + '</b> 处病句（虚线标出）';
        msg += '。点击「下一步」开始逐句修改。';
        progress.innerHTML = msg;
        actions.innerHTML = '<button type="button" class="task-next" data-next>下一步 · 修改病句</button>' +
          '<button type="button" class="task-back" data-back>返回习题</button>';
        actions.querySelector('[data-next]').addEventListener('click', renderFixStage);
        actions.querySelector('[data-back]').addEventListener('click', function () { closeTask(); });
      });

      taskBody.querySelector('[data-shuffle]').addEventListener('click', function () { startWritingTask(); });
      taskBody.querySelector('[data-back]').addEventListener('click', function () { closeTask(); });
    }

    function renderFixStage() {
      const idx = wrongs[state.step];
      const s = essay.sentences[idx];
      const total = wrongs.length;
      taskBody.innerHTML =
        '<p class="task-line">第二步 · 改错（第 <b>' + (state.step + 1) + '</b> / ' + total + ' 句）：把下面的病句改正确。</p>' +
        '<div class="paper"><p class="essay-orig">✗ ' + esc(s.text) + '</p></div>' +
        '<textarea class="task-textarea" rows="3" placeholder="Type the corrected sentence here..."></textarea>' +
        '<div class="task-feedback" data-feedback hidden></div>' +
        '<div class="task-actions"><button type="button" class="task-check" data-check>提交修正</button>' +
        '<button type="button" class="task-back" data-back>返回习题</button></div>';

      const area = taskBody.querySelector('.task-textarea');
      const feedback = taskBody.querySelector('[data-feedback]');
      const actions = taskBody.querySelector('.task-actions');
      area.focus();
      taskBody.querySelector('[data-check]').addEventListener('click', function () {
        const text = area.value.trim();
        if (!text) {
          feedback.hidden = false;
          feedback.innerHTML = '先写下你修正后的句子，再提交。';
          return;
        }
        state.fixes[idx] = text;
        const ok = normalize(text) === normalize(s.fix);
        feedback.hidden = false;
        feedback.innerHTML =
          '<div class="fix-user">' + (ok ? '✓ 你的修正：' : '△ 你的修正：') + esc(text) + '</div>' +
          '<div class="fix-correct">✓ 正确答案：' + esc(s.fix) + '</div>' +
          '<div class="fix-why"><b>为什么错：</b>' + esc(s.explain) + '</div>';
        area.disabled = true;
        const isLast = state.step + 1 >= total;
        actions.innerHTML = '<button type="button" class="task-next" data-next>' +
          (isLast ? '查看全部对比' : '下一题') + '</button>' +
          '<button type="button" class="task-back" data-back>返回习题</button>';
        actions.querySelector('[data-next]').addEventListener('click', function () {
          state.step += 1;
          if (state.step < total) renderFixStage();
          else renderAnswerStage();
        });
        actions.querySelector('[data-back]').addEventListener('click', function () { closeTask(); });
      });
      taskBody.querySelector('[data-back]').addEventListener('click', function () { closeTask(); });
    }

    function normalize(text) {
      return String(text).toLowerCase().replace(/[.,!?;:"'()]/g, '').replace(/\s+/g, ' ').trim();
    }

    function renderAnswerStage() {
      markEssayDone(picked.index);
      collectTasks(essay.words.map(function (w) { return { word: w, zh: wordZh(w) }; }));
      let allOk = true;
      const rows = wrongs.map(function (idx) {
        const s = essay.sentences[idx];
        const user = state.fixes[idx] || '';
        const ok = normalize(user) === normalize(s.fix);
        if (!ok) allOk = false;
        return '<div class="fix-row">' +
          '<div class="fix-type">' + esc(s.type) + '</div>' +
          '<div class="fix-orig">✗ 原句：' + esc(s.text) + '</div>' +
          '<div class="fix-user">' + (ok ? '✓ 你的修正：' : '△ 你的修正：') + esc(user || '（未作答）') + '</div>' +
          '<div class="fix-correct">✓ 正确答案：' + esc(s.fix) + '</div>' +
          '</div>';
      }).join('');
      taskBody.innerHTML =
        '<p class="task-line">改错完成！' + (allOk ? '全部修正正确，漂亮！' : '对照下面的原文与修改，巩固一下。') + '</p>' +
        '<div class="fix-list">' + rows + '</div>' +
        '<div class="task-actions"><button type="button" class="task-next" data-next>再来一篇</button>' +
        '<button type="button" class="task-back" data-back>返回习题</button></div>';
      taskBody.querySelector('[data-next]').addEventListener('click', startWritingTask);
      taskBody.querySelector('[data-back]').addEventListener('click', function () { closeTask(); });
    }
  }

  /* ---------- 事件绑定 ---------- */
  function pointOnChair(px, py) {
    const a = virtualToScreen(CHAIR_X - CHAIR_W / 2 - 18, SEAT_Y - 116);
    const b = virtualToScreen(CHAIR_X + CHAIR_W / 2 + 18, FLOOR_Y + 8);
    return px >= a.x && px <= b.x && py >= a.y && py <= b.y;
  }

  function bind() {
    exitBtn.addEventListener('click', function () {
      if (mode === 'focus' && focus.phase === 'fp') {
        exitFirstPerson();
        return;
      }
      closeCinema();
    });

    if (sleepDreamForm) {
      sleepDreamForm.addEventListener('submit', function (event) {
        event.preventDefault();
        submitDreamAnswer();
      });
    }
    if (sleepDreamNext) {
      sleepDreamNext.addEventListener('click', function () {
        nextDreamQuestion();
      });
    }

    micBtn.addEventListener('click', function () {
      if (window.DormTalk) window.DormTalk.toggleMic();
    });

    composer.addEventListener('submit', function (event) {
      event.preventDefault();
      if (mode !== 'dialog' || !window.DormTalk) return;
      const text = inputEl.value.trim();
      if (!text) return;
      if (window.DormTalk.isBusy && window.DormTalk.isBusy()) return;
      inputEl.value = '';
      const result = window.DormTalk.send(text);
      if (result && result.then) {
        result.then(function () {
          if (mode === 'dialog') renderStyleExamples();
        });
      }
    });

    chipsEl.addEventListener('click', function (event) {
      const chip = event.target.closest('.word-chip');
      if (chip && window.DormTalk) window.DormTalk.speak(chip.getAttribute('data-word'), true);
    });

    suggestionsEl.addEventListener('click', function (event) {
      const chip = event.target.closest('.sug-chip');
      if (!chip) return;
      const enEl = chip.querySelector('.sug-en');
      inputEl.value = enEl ? enEl.textContent : chip.textContent;
      try { inputEl.focus({ preventScroll: true }); } catch (err) { inputEl.focus(); }
    });

    stylesEl.addEventListener('click', function (event) {
      const toggle = event.target.closest('.styles-zh-toggle');
      if (toggle) {
        stylesEl.classList.toggle('zh-on');
        return;
      }
      const chip = event.target.closest('.style-chip');
      if (!chip) return;
      inputEl.value = chip.getAttribute('data-text') || '';
      try { inputEl.focus({ preventScroll: true }); } catch (err) { inputEl.focus(); }
    });

    canvas.addEventListener('pointerdown', function (event) {
      if (mode === 'wardrobe') {
        event.preventDefault();
        if (!hangEnabled()) handleWardrobeClick(event);
        return;
      }
      if (mode === 'plant') {
        event.preventDefault();
        handlePlantClick(event);
        return;
      }
      if (mode === 'dishes') {
        beginDishScrub(event);
        return;
      }
      if (mode !== 'focus' || focus.phase !== 'closeup' || focus.sitT > 0) return;
      if (event.button !== undefined && event.button !== 0) return;
      const rect = canvas.getBoundingClientRect();
      const px = event.clientX - rect.left;
      const py = event.clientY - rect.top;
      if (pointOnChair(px, py)) {
        event.preventDefault();
        sitOnChair();
      }
    });

    canvas.addEventListener('pointermove', function (event) {
      if (mode === 'dishes') moveDishScrub(event);
    });

    window.addEventListener('pointerup', function () {
      if (mode === 'dishes') endDishScrub();
    });

    window.addEventListener('pointercancel', function () {
      if (mode === 'dishes') endDishScrub();
    });

    focusJumpBtn.addEventListener('click', function () {
      if (mode === 'dishes') return;
      if (mode === 'wardrobe') {
        hang.jump = true;
        return;
      }
      if (mode === 'plant') return;
      if (mode === 'focus' && focus.phase === 'closeup' && focus.sitT <= 0) focus.jump = true;
    });

    focusSitBtn.addEventListener('click', function () {
      if (mode === 'dishes') return;
      if (mode === 'wardrobe') {
        if (hangEnabled()) hangAction(); else wardrobeAction();
        return;
      }
      if (mode === 'plant') {
        startWatering();
        return;
      }
      if (mode === 'focus' && focus.phase === 'closeup') sitOnChair();
    });

    fpChooser.addEventListener('click', function (event) {
      const btn = event.target.closest('[data-task]');
      if (!btn || mode !== 'focus' || focus.phase !== 'fp') return;
      const kind = btn.getAttribute('data-task');
      if (kind === 'listen') startListeningTask();
      else if (kind === 'translate') startTranslationTask();
      else if (kind === 'write') startWritingTask();
    });

    taskClose.addEventListener('click', function () {
      closeTask();
    });

    Array.prototype.forEach.call(document.querySelectorAll('[data-focus]'), function (btn) {
      const dir = btn.getAttribute('data-focus');
      const press = function (event) {
        event.preventDefault();
        if (mode === 'wardrobe') {
          if (dir === 'left') wardrobe.keys.left = true;
          else wardrobe.keys.right = true;
          return;
        }
        if (mode === 'plant') {
          if (dir === 'left') plantSys.keys.left = true;
          else plantSys.keys.right = true;
          return;
        }
        if (mode !== 'focus' || focus.phase !== 'closeup' || focus.sitT > 0) return;
        if (dir === 'left') focus.keys.left = true;
        else focus.keys.right = true;
      };
      const release = function () {
        focus.keys.left = false;
        focus.keys.right = false;
        wardrobe.keys.left = false;
        wardrobe.keys.right = false;
        plantSys.keys.left = false;
        plantSys.keys.right = false;
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointerleave', release);
      btn.addEventListener('pointercancel', release);
    });

    window.addEventListener('resize', function () {
      if (mode) resize();
    });

    window.addEventListener('keydown', function (event) {
      if (!mode) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (mode === 'dialog') {
          closeCinema();
        } else if (mode === 'wardrobe' || mode === 'sleep' || mode === 'plant' || mode === 'dining' || mode === 'dishes') {
          closeCinema();
        } else if (focus.phase === 'fp') {
          if (focus.task) closeTask();
          else exitFirstPerson();
        } else {
          closeCinema();
        }
        return;
      }

      if (mode !== 'focus' || focus.phase !== 'closeup' || focus.sitT > 0) return;

      const tag = event.target && event.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (event.target && event.target.isContentEditable)) return;

      const key = event.key.toLowerCase();
      if (key === 'a' || key === 'arrowleft') {
        focus.keys.left = true;
        event.preventDefault();
        event.stopPropagation();
      } else if (key === 'd' || key === 'arrowright') {
        focus.keys.right = true;
        event.preventDefault();
        event.stopPropagation();
      } else if (key === ' ' || key === 'w' || key === 'arrowup') {
        event.preventDefault();
        event.stopPropagation();
        focus.jump = true;
      }
    }, true);

    window.addEventListener('keydown', function (event) {
      if (mode !== 'wardrobe') return;

      if (event.target && (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA')) return;

      const key = event.key.toLowerCase();
      if (key === 'a' || key === 'arrowleft') {
        wardrobe.keys.left = true;
        event.preventDefault();
        event.stopPropagation();
      } else if (key === 'd' || key === 'arrowright') {
        wardrobe.keys.right = true;
        event.preventDefault();
        event.stopPropagation();
      } else if (key === ' ' || key === 'w' || key === 'arrowup') {
        event.preventDefault();
        event.stopPropagation();
        if (hangEnabled()) hang.jump = true;
      } else if (key === 'e') {
        event.preventDefault();
        event.stopPropagation();
        if (hangEnabled()) hangAction(); else wardrobeAction();
      }
    }, true);

    window.addEventListener('keydown', function (event) {
      if (mode !== 'plant') return;
      if (event.target && (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA')) return;
      const key = event.key.toLowerCase();
      if (key === 'a' || key === 'arrowleft') {
        plantSys.keys.left = true;
        event.preventDefault();
        event.stopPropagation();
      } else if (key === 'd' || key === 'arrowright') {
        plantSys.keys.right = true;
        event.preventDefault();
        event.stopPropagation();
      } else if (key === 'e' || key === ' ' || key === 'w' || key === 'arrowup') {
        event.preventDefault();
        event.stopPropagation();
        startWatering();
      }
    }, true);

    window.addEventListener('keyup', function (event) {
      if (mode !== 'focus' && mode !== 'wardrobe' && mode !== 'plant') return;
      const key = event.key.toLowerCase();
      if (key === 'a' || key === 'arrowleft') { focus.keys.left = false; wardrobe.keys.left = false; plantSys.keys.left = false; }
      if (key === 'd' || key === 'arrowright') { focus.keys.right = false; wardrobe.keys.right = false; plantSys.keys.right = false; }
    }, true);
  }

  bind();

  window.__wardrobeState = wardrobe;
  window.__plantState = plantSys;
  window.__diningState = diningSys;
  window.__dishesState = dishes;

  window.Cinema = {
    openDialog: openDialog,
    openFocus: openFocus,
    openWardrobe: openWardrobe,
    openSleep: openSleep,
    openPlant: openPlant,
    openDining: openDining,
    openDishes: openDishes,
    openBath: openBath,
    close: closeCinema,
    forceClose: closeCinema,
    isOpen: function () { return !!mode; },
    npcFallback: npcFallback,
    refreshStyles: renderStyleExamples
  };
})();
