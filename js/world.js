/* 宿舍世界：布局、家具绘制、碰撞与寻路
 * 坐标单位为像素，世界约 2200 x 1400（约 30m x 19m 的俯视空间）。
 */
(function () {
  const W = 2200;
  const H = 1400;
  const FLOOR = { x1: 90, y1: 100, x2: 2110, y2: 1400 };
  const SPAWN = { x: 1120, y: 600 };
  const DOOR_SPAWN = { x: 1975, y: 870 };
  const EMMA = { x: 1150, y: 430 };

  const OBSTACLES = [
    { id: 'wardrobe', x: 130, y: 125, w: 260, h: 115 },
    { id: 'bed', x: 140, y: 390, w: 250, h: 360 },
    { id: 'nightstand', x: 480, y: 770, w: 90, h: 90 },
    { id: 'bookshelf', x: 560, y: 130, w: 240, h: 110 },
    { id: 'desk', x: 1120, y: 130, w: 340, h: 130 },
    { id: 'chair', x: 1250, y: 290, w: 90, h: 90 },
    { id: 'beanbag', x: 1585, y: 700, w: 190, h: 175 },
    { id: 'fridge', x: 1860, y: 1070, w: 120, h: 150 },
    { id: 'plant', x: 1980, y: 185, w: 105, h: 105 },
    { id: 'box1', x: 250, y: 1120, w: 180, h: 140 },
    { id: 'box2', x: 175, y: 1000, w: 110, h: 95 },
    { id: 'laundry', x: 455, y: 245, w: 90, h: 90 }
  ];

  /* ---------- 绘图小工具 ---------- */
  function rr(ctx, x, y, w, h, r) {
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

  function fillRR(ctx, x, y, w, h, r, fill, stroke, lw) {
    rr(ctx, x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
  }

  function groundShadow(ctx, x, y, w, h, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha == null ? 0.16 : alpha;
    ctx.fillStyle = '#3a2a1c';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h - 3, w * 0.5, Math.max(10, h * 0.13), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function circle(ctx, x, y, r, fill, stroke, lw) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
  }

  /* ---------- 家具绘制 ---------- */
  function drawWardrobe(ctx, f) {
    const { x, y, w, h } = f;
    groundShadow(ctx, x, y, w, h, 0.18);
    fillRR(ctx, x, y, w, h, 10, '#b98f66', '#a17950', 2);
    fillRR(ctx, x + 8, y + 8, w - 16, h - 16, 8, '#d9bd99');
    ctx.strokeStyle = '#c4a57e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 12);
    ctx.lineTo(x + w / 2, y + h - 12);
    ctx.stroke();
    fillRR(ctx, x + 18, y + 18, w / 2 - 28, h - 36, 6, '#e4cdaa', '#cfb48c', 1.5);
    fillRR(ctx, x + w / 2 + 10, y + 18, w / 2 - 28, h - 36, 6, '#e4cdaa', '#cfb48c', 1.5);
    circle(ctx, x + w / 2 - 10, y + h / 2, 4, '#8a6a48');
    circle(ctx, x + w / 2 + 10, y + h / 2, 4, '#8a6a48');
    ctx.strokeStyle = 'rgba(150, 110, 70, .18)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 26 + i * 12, y + 16);
      ctx.quadraticCurveTo(x + 36 + i * 12, y + h / 2, x + 26 + i * 12, y + h - 16);
      ctx.stroke();
    }
  }

  function drawBed(ctx, f) {
    const { x, y, w, h } = f;
    groundShadow(ctx, x, y, w, h, 0.16);
    fillRR(ctx, x, y, w, h, 14, '#c8a57c', '#ad8a60', 2.5);
    fillRR(ctx, x + 8, y + 4, w - 16, 18, 8, '#b08c62');
    fillRR(ctx, x + 12, y + 20, w - 24, h - 32, 12, '#fdf8ee', '#e8dcc8', 2);

    // 枕头
    ctx.save();
    ctx.translate(x + 38, y + 48);
    ctx.rotate(-0.045);
    fillRR(ctx, 0, 0, w / 2 - 50, 74, 16, '#fffdf8', '#e7dbc6', 2);
    ctx.restore();
    ctx.save();
    ctx.translate(x + w / 2 + 10, y + 44);
    ctx.rotate(0.035);
    fillRR(ctx, 0, 0, w / 2 - 50, 74, 16, '#fffdf8', '#e7dbc6', 2);
    ctx.restore();

    // 被子
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + 16, y + 190);
    ctx.quadraticCurveTo(x + w * 0.32, y + 178, x + w * 0.55, y + 190);
    ctx.quadraticCurveTo(x + w * 0.78, y + 202, x + w - 16, y + 190);
    ctx.lineTo(x + w - 16, y + h - 18);
    ctx.quadraticCurveTo(x + w * 0.6, y + h + 4, x + 16, y + h - 18);
    ctx.closePath();
    ctx.fillStyle = '#97b3a0';
    ctx.fill();
    ctx.strokeStyle = '#82a08c';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.12)';
    ctx.fillRect(x + 16, y + 190, w - 32, 40);
    ctx.strokeStyle = 'rgba(90, 120, 100, .28)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 28 + i * 42, y + 206);
      ctx.lineTo(x + 28 + i * 42, y + h - 14);
      ctx.stroke();
    }
    ctx.restore();

    // 被子折边
    ctx.strokeStyle = 'rgba(255,255,255,.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 20, y + 196);
    ctx.quadraticCurveTo(x + w * 0.5, y + 212, x + w - 20, y + 196);
    ctx.stroke();
  }

  function drawNightstand(ctx, f) {
    const { x, y, w, h } = f;
    groundShadow(ctx, x, y, w, h, 0.15);
    fillRR(ctx, x, y, w, h, 8, '#c9a67c', '#ad8a60', 2);
    fillRR(ctx, x + 8, y + 8, w - 16, h - 16, 6, '#e2c8a6');

    const cx = x + w / 2;
    const cy = y + h / 2;
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 110);
    glow.addColorStop(0, 'rgba(255, 212, 137, .4)');
    glow.addColorStop(1, 'rgba(255, 212, 137, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 110, 0, Math.PI * 2);
    ctx.fill();

    circle(ctx, cx, cy, 16, '#d7a96b', '#bb8e52', 2);
    circle(ctx, cx, cy, 11, '#f7dfa8');
    circle(ctx, cx, cy, 4, '#7c8b86');
  }

  function drawBookshelf(ctx, f) {
    const { x, y, w, h } = f;
    groundShadow(ctx, x, y, w, h, 0.16);
    fillRR(ctx, x, y, w, h, 8, '#b98f66', '#a17950', 2);
    fillRR(ctx, x + 8, y + 8, w - 16, h - 16, 6, '#f2e4cd');
    ctx.strokeStyle = '#c9ad8a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + h / 2);
    ctx.lineTo(x + w - 8, y + h / 2);
    ctx.stroke();

    const colors = ['#c06a4c', '#7f9c86', '#e0b25f', '#7d99b5', '#c8a67c', '#a86b58'];
    for (let row = 0; row < 2; row++) {
      let bx = x + 18;
      const baseY = y + (row === 0 ? 22 : h / 2 + 14);
      const maxH = h / 2 - 30;
      let i = 0;
      while (bx < x + w - 24) {
        const bw = 7 + ((i * 5 + row * 3) % 9);
        const bh = maxH - ((i * 7 + row * 4) % 12);
        ctx.fillStyle = colors[(i + row * 2) % colors.length];
        ctx.fillRect(bx, baseY + (maxH - bh), bw, bh);
        bx += bw + 4;
        i++;
        if (i > 24) break;
      }
    }

    // 小盆栽
    circle(ctx, x + w - 24, y + 22, 12, '#d98d68');
    circle(ctx, x + w - 24, y + 20, 8, '#7fa287');
  }

  function drawDesk(ctx, f) {
    const { x, y, w, h } = f;
    groundShadow(ctx, x, y, w, h, 0.16);
    fillRR(ctx, x, y, w, h, 8, '#c9a67c', '#ad8a60', 2.5);
    fillRR(ctx, x + 8, y + 8, w - 16, h - 16, 5, '#e0c6a3');

    ctx.strokeStyle = 'rgba(150, 110, 70, .16)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 16, y + 18 + i * 14);
      ctx.quadraticCurveTo(x + w * 0.5, y + 10 + i * 14, x + w - 16, y + 20 + i * 14);
      ctx.stroke();
    }

    // 笔记本电脑
    fillRR(ctx, x + 52, y + 34, 104, 30, 4, '#4a5862', '#3a464e', 2);
    fillRR(ctx, x + 58, y + 39, 92, 20, 2, '#7f98a5');
    ctx.strokeStyle = 'rgba(230, 242, 246, .6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 64, y + 45);
    ctx.lineTo(x + 86, y + 45);
    ctx.moveTo(x + 64, y + 51);
    ctx.lineTo(x + 102, y + 51);
    ctx.stroke();
    fillRR(ctx, x + 44, y + 64, 120, 38, 4, '#d7dde0', '#b7c1c6', 2);
    ctx.strokeStyle = 'rgba(90, 104, 112, .35)';
    ctx.lineWidth = 1.2;
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      ctx.moveTo(x + 54, y + 74 + r * 8);
      ctx.lineTo(x + 154, y + 74 + r * 8);
      ctx.stroke();
    }

    // 纸张与杯子
    ctx.save();
    ctx.translate(x + 192, y + 44);
    ctx.rotate(-0.08);
    ctx.fillStyle = '#fffdf6';
    ctx.strokeStyle = '#e6dcc9';
    ctx.lineWidth = 1.5;
    ctx.fillRect(0, 0, 58, 72);
    ctx.strokeRect(0, 0, 58, 72);
    ctx.strokeStyle = 'rgba(150, 130, 100, .35)';
    for (let r = 0; r < 4; r++) {
      ctx.beginPath();
      ctx.moveTo(8, 16 + r * 12);
      ctx.lineTo(48, 16 + r * 12);
      ctx.stroke();
    }
    ctx.restore();

    circle(ctx, x + 282, y + 52, 13, '#fffdf8', '#d4c3aa', 2);
    circle(ctx, x + 282, y + 52, 8, '#c9a67c');

    // 台灯
    const lx = x + 304;
    const ly = y + 92;
    const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 95);
    glow.addColorStop(0, 'rgba(255, 212, 137, .5)');
    glow.addColorStop(1, 'rgba(255, 212, 137, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, 95, 0, Math.PI * 2);
    ctx.fill();
    circle(ctx, lx, ly, 20, '#e0b25f', '#c1944d', 2);
    circle(ctx, lx, ly, 14, '#f7dfa8');
    circle(ctx, lx, ly, 4, '#7c8b86');

    // 笔
    ctx.strokeStyle = '#5c6b72';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 26, y + 112);
    ctx.lineTo(x + 96, y + 104);
    ctx.stroke();
  }

  function drawChair(ctx, f) {
    const { x, y, w, h } = f;
    groundShadow(ctx, x, y, w, h, 0.13);
    fillRR(ctx, x, y, w, h, 16, '#b58f66', '#9d7a54', 2);
    fillRR(ctx, x + 10, y + 18, w - 20, h - 26, 12, '#c8a57c');
    fillRR(ctx, x + 8, y - 12, w - 16, 16, 8, '#a9865f');
    ctx.strokeStyle = 'rgba(120, 90, 60, .25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 18, y + 40);
    ctx.lineTo(x + w - 18, y + 40);
    ctx.stroke();
  }

  function drawBeanbag(ctx, f) {
    const { x, y, w, h } = f;
    groundShadow(ctx, x, y, w, h, 0.16);
    ctx.beginPath();
    ctx.moveTo(x + 24, y + h * 0.55);
    ctx.bezierCurveTo(x - 6, y + h * 0.16, x + w * 0.22, y - 8, x + w * 0.5, y + 8);
    ctx.bezierCurveTo(x + w * 0.8, y - 10, x + w + 8, y + h * 0.2, x + w - 18, y + h * 0.58);
    ctx.bezierCurveTo(x + w + 4, y + h * 0.92, x + w * 0.72, y + h + 6, x + w * 0.5, y + h - 2);
    ctx.bezierCurveTo(x + w * 0.24, y + h + 8, x - 4, y + h * 0.9, x + 24, y + h * 0.55);
    ctx.closePath();
    ctx.fillStyle = '#c98f74';
    ctx.fill();
    ctx.strokeStyle = '#b37a60';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(120, 70, 50, .22)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const t = (i + 1) / 5;
      ctx.beginPath();
      ctx.moveTo(x + 26 + i * 38, y + 18 + t * 20);
      ctx.quadraticCurveTo(x + w * 0.5, y + h * 0.5 + i * 8, x + w - 26 - i * 30, y + h - 20);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 248, 235, .18)';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.42, y + h * 0.32, w * 0.2, h * 0.11, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawFridge(ctx, f) {
    const { x, y, w, h } = f;
    groundShadow(ctx, x, y, w, h, 0.16);
    fillRR(ctx, x, y, w, h, 10, '#eef3f1', '#c2cdc8', 2.5);
    fillRR(ctx, x + 6, y + 6, w - 12, h - 12, 7, '#f9fbfa');
    ctx.strokeStyle = '#d3dcd8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 52);
    ctx.lineTo(x + w - 8, y + 52);
    ctx.stroke();
    fillRR(ctx, x + 16, y + 16, 10, 26, 5, '#aab8b2');
    fillRR(ctx, x + 16, y + 64, 10, 34, 5, '#aab8b2');
    circle(ctx, x + w - 20, y + 22, 4, '#8fb39a');
    ctx.strokeStyle = 'rgba(255, 255, 255, .8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 20, y + 10);
    ctx.lineTo(x + w - 20, y + 10);
    ctx.stroke();
  }

  function drawPlant(ctx, f) {
    const { x, y, w, h } = f;
    const cx = x + w / 2;
    const cy = y + h / 2;
    groundShadow(ctx, x, y, w, h, 0.15);
    const leaves = [
      [-0.6, -46, 34, -18],
      [0.2, -54, 26, -20],
      [0.9, -40, 30, -14],
      [-1.0, -24, 28, -12],
      [1.2, -18, 24, -10],
      [0.0, -30, 32, -16]
    ];
    leaves.forEach(function (leaf, i) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(leaf[0]);
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.quadraticCurveTo(leaf[2] * 0.4, leaf[1] * 0.7, leaf[2], leaf[1]);
      ctx.quadraticCurveTo(leaf[2] * 0.2, leaf[1] * 0.9, 0, 6);
      ctx.fillStyle = i % 2 ? '#7fa287' : '#8fb39a';
      ctx.fill();
      ctx.restore();
    });
    circle(ctx, cx, cy + 6, 26, '#d98d68', '#c17957', 2);
    circle(ctx, cx, cy + 6, 19, '#7a4f3c');
  }

  function drawBoxes(ctx, f) {
    const { x, y, w, h } = f;
    groundShadow(ctx, x, y, w, h, 0.14);
    fillRR(ctx, x, y, w, h, 4, '#c8a273', '#ad875c', 2);
    fillRR(ctx, x + 6, y + 6, w - 12, h - 12, 3, '#d9b88c');
    ctx.strokeStyle = 'rgba(150, 110, 70, .4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 8);
    ctx.lineTo(x + w / 2, y + h - 8);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 250, 235, .6)';
    ctx.fillRect(x + w / 2 - 8, y + 8, 16, h - 16);
    // 打开的纸箱盖
    ctx.fillStyle = '#b9935f';
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 4);
    ctx.lineTo(x + w * 0.34, y - 16);
    ctx.lineTo(x + w * 0.42, y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + w - 4, y + 4);
    ctx.lineTo(x + w * 0.66, y - 18);
    ctx.lineTo(x + w * 0.58, y + 2);
    ctx.closePath();
    ctx.fill();
  }

  function drawLaundry(ctx, f) {
    const { x, y, w, h } = f;
    groundShadow(ctx, x, y, w, h, 0.14);
    circle(ctx, x + w / 2, y + h / 2, w / 2, '#d8c3a5', '#bda27e', 2.5);
    circle(ctx, x + w / 2, y + h / 2, w / 2 - 8, '#efe0c9');
    ctx.strokeStyle = 'rgba(150, 120, 80, .3)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + h / 2);
      ctx.lineTo(x + w / 2 + Math.cos(a) * (w / 2 - 6), y + h / 2 + Math.sin(a) * (w / 2 - 6));
      ctx.stroke();
    }
    ctx.fillStyle = '#97b3a0';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.44, y + h * 0.42, 18, 12, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d98d68';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.6, y + h * 0.56, 14, 10, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const FURNITURE = [
    { id: 'wardrobe', x: 130, y: 125, w: 260, h: 115, draw: drawWardrobe },
    { id: 'bed', x: 140, y: 390, w: 250, h: 360, draw: drawBed },
    { id: 'nightstand', x: 480, y: 770, w: 90, h: 90, draw: drawNightstand },
    { id: 'bookshelf', x: 560, y: 130, w: 240, h: 110, draw: drawBookshelf },
    { id: 'desk', x: 1120, y: 130, w: 340, h: 130, draw: drawDesk },
    { id: 'chair', x: 1250, y: 290, w: 90, h: 90, draw: drawChair },
    { id: 'beanbag', x: 1585, y: 700, w: 190, h: 175, draw: drawBeanbag },
    { id: 'fridge', x: 1860, y: 1070, w: 120, h: 150, draw: drawFridge },
    { id: 'plant', x: 1980, y: 185, w: 105, h: 105, draw: drawPlant },
    { id: 'box1', x: 250, y: 1120, w: 180, h: 140, draw: drawBoxes },
    { id: 'box2', x: 175, y: 1000, w: 110, h: 95, draw: drawBoxes },
    { id: 'laundry', x: 455, y: 245, w: 90, h: 90, draw: drawLaundry }
  ];

  /* ---------- 场景静态层 ---------- */
  function buildBase() {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // 地板
    ctx.fillStyle = '#d9b98c';
    ctx.fillRect(0, 0, W, H);
    let seed = 11;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    for (let y = FLOOR.y1; y < H; y += 30) {
      ctx.fillStyle = Math.floor((y - FLOOR.y1) / 30) % 2 ? 'rgba(255, 246, 226, .05)' : 'rgba(120, 82, 46, .03)';
      ctx.fillRect(FLOOR.x1, y, FLOOR.x2 - FLOOR.x1, 30);
      ctx.strokeStyle = 'rgba(128, 90, 52, .16)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(FLOOR.x1, y);
      ctx.lineTo(FLOOR.x2, y);
      ctx.stroke();

      for (let i = 0; i < 5; i++) {
        const gx = FLOOR.x1 + rand() * (FLOOR.x2 - FLOOR.x1);
        const gw = 60 + rand() * 160;
        ctx.strokeStyle = 'rgba(150, 108, 66, .08)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(gx, y + 8 + rand() * 26);
        ctx.quadraticCurveTo(gx + gw / 2, y + 4 + rand() * 30, gx + gw, y + 8 + rand() * 26);
        ctx.stroke();
      }
    }

    // 地毯
    const rug = { x: 760, y: 660, w: 620, h: 450 };
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#3a2a1c';
    rr(ctx, rug.x + 6, rug.y + 12, rug.w, rug.h, 28);
    ctx.fill();
    ctx.restore();
    fillRR(ctx, rug.x, rug.y, rug.w, rug.h, 26, '#d8a184', '#c48f72', 3);
    fillRR(ctx, rug.x + 14, rug.y + 14, rug.w - 28, rug.h - 28, 20, '#e2b394', '#cf9a7c', 2);
    ctx.save();
    rr(ctx, rug.x + 30, rug.y + 30, rug.w - 60, rug.h - 60, 16);
    ctx.clip();
    ctx.strokeStyle = 'rgba(160, 102, 78, .12)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 22; i++) {
      ctx.beginPath();
      ctx.moveTo(rug.x + i * 36, rug.y);
      ctx.lineTo(rug.x + i * 36 - 160, rug.y + rug.h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rug.x + i * 36, rug.y);
      ctx.lineTo(rug.x + i * 36 + 160, rug.y + rug.h);
      ctx.stroke();
    }
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = 'rgba(255, 247, 232, .18)';
      ctx.fillRect(rug.x + 40 + rand() * (rug.w - 80), rug.y + 40 + rand() * (rug.h - 80), 3, 3);
    }
    ctx.restore();

    // 墙体
    const wallGrad = ctx.createLinearGradient(0, 0, 0, 100);
    wallGrad.addColorStop(0, '#f7f0e4');
    wallGrad.addColorStop(1, '#eadfcd');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, W, 100);
    ctx.strokeStyle = '#d9c9b2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 96);
    ctx.lineTo(W, 96);
    ctx.stroke();

    // 左右墙
    const sideGrad = ctx.createLinearGradient(0, 100, 0, H);
    sideGrad.addColorStop(0, '#f1e7d7');
    sideGrad.addColorStop(1, '#e6d8c2');
    ctx.fillStyle = sideGrad;
    ctx.fillRect(0, 100, 90, H - 100);
    ctx.fillRect(2110, 100, 90, H - 100);

    // 踢脚线
    ctx.fillStyle = '#dbc9ae';
    ctx.fillRect(76, 100, 14, H - 100);
    ctx.fillRect(2110, 100, 14, 680);
    ctx.fillRect(2110, 960, 14, H - 960);
    ctx.fillRect(0, 84, W, 12);

    // 墙脚阴影
    const shadowTop = ctx.createLinearGradient(0, 100, 0, 140);
    shadowTop.addColorStop(0, 'rgba(90, 62, 38, .18)');
    shadowTop.addColorStop(1, 'rgba(90, 62, 38, 0)');
    ctx.fillStyle = shadowTop;
    ctx.fillRect(90, 100, 2020, 40);

    const shadowLeft = ctx.createLinearGradient(90, 0, 140, 0);
    shadowLeft.addColorStop(0, 'rgba(90, 62, 38, .16)');
    shadowLeft.addColorStop(1, 'rgba(90, 62, 38, 0)');
    ctx.fillStyle = shadowLeft;
    ctx.fillRect(90, 100, 50, H - 100);

    // 窗户
    const win = { x: 860, y: 8, w: 360, h: 80 };
    fillRR(ctx, win.x - 10, win.y - 6, win.w + 20, win.h + 18, 6, '#fbf5ea', '#cdbca4', 3);
    const sky = ctx.createLinearGradient(0, win.y, 0, win.y + win.h);
    sky.addColorStop(0, '#cfe6f3');
    sky.addColorStop(1, '#eef8fb');
    ctx.fillStyle = sky;
    ctx.fillRect(win.x, win.y + 2, win.w, win.h - 2);
    ctx.fillStyle = 'rgba(255, 227, 161, .9)';
    ctx.beginPath();
    ctx.arc(win.x + 290, win.y + 24, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b9ced7';
    ctx.fillRect(win.x + 20, win.y + 40, 50, 40);
    ctx.fillRect(win.x + 80, win.y + 30, 34, 50);
    ctx.fillRect(win.x + 124, win.y + 46, 44, 34);
    ctx.fillRect(win.x + 200, win.y + 34, 38, 46);
    ctx.fillRect(win.x + 248, win.y + 48, 40, 32);
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath();
    ctx.ellipse(win.x + 110, win.y + 20, 20, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(win.x + 132, win.y + 17, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8f2e7';
    ctx.fillRect(win.x + win.w / 2 - 4, win.y, 8, win.h);
    ctx.fillRect(win.x, win.y + win.h / 2 - 4, win.w, 8);
    ctx.fillStyle = '#e9dcc8';
    ctx.fillRect(win.x - 30, win.y + win.h, win.w + 60, 14);

    // 窗帘
    ctx.fillStyle = '#f0e3d1';
    ctx.strokeStyle = '#ddcbb0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(win.x - 24, win.y - 4);
    ctx.lineTo(win.x + 26, win.y - 4);
    ctx.quadraticCurveTo(win.x - 2, win.y + 38, win.x + 22, win.y + win.h + 8);
    ctx.quadraticCurveTo(win.x - 10, win.y + win.h + 12, win.x - 24, win.y + win.h + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(win.x + win.w + 24, win.y - 4);
    ctx.lineTo(win.x + win.w - 26, win.y - 4);
    ctx.quadraticCurveTo(win.x + win.w + 2, win.y + 38, win.x + win.w - 22, win.y + win.h + 8);
    ctx.quadraticCurveTo(win.x + win.w + 10, win.y + win.h + 12, win.x + win.w + 24, win.y + win.h + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 墙面装饰
    fillRR(ctx, 470, 16, 150, 58, 4, '#fffaf0', '#d8c7ae', 2);
    ctx.fillStyle = '#d98d68';
    ctx.beginPath();
    ctx.arc(505, 44, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8fb39a';
    ctx.beginPath();
    ctx.moveTo(520, 70);
    ctx.quadraticCurveTo(552, 30, 600, 60);
    ctx.lineTo(600, 70);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c9a67c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(480, 64);
    ctx.lineTo(520, 64);
    ctx.stroke();

    fillRR(ctx, 1580, 20, 120, 50, 4, '#fffaf0', '#d8c7ae', 2);
    ctx.fillStyle = '#7f9c86';
    ctx.beginPath();
    ctx.arc(1625, 46, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0b25f';
    ctx.beginPath();
    ctx.moveTo(1644, 58);
    ctx.lineTo(1672, 30);
    ctx.lineTo(1682, 58);
    ctx.closePath();
    ctx.fill();

    circle(ctx, 1900, 46, 22, '#fffaf0', '#cdbca4', 3);
    ctx.strokeStyle = '#8a7a66';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(1900, 46);
    ctx.lineTo(1900, 33);
    ctx.moveTo(1900, 46);
    ctx.lineTo(1909, 51);
    ctx.stroke();

    // 门口
    const dy1 = 780;
    const dy2 = 960;
    ctx.fillStyle = '#6f5b46';
    ctx.fillRect(2110, dy1, 90, dy2 - dy1);
    const corridor = ctx.createLinearGradient(2110, 0, 2200, 0);
    corridor.addColorStop(0, 'rgba(255, 244, 220, .25)');
    corridor.addColorStop(1, 'rgba(40, 30, 22, .6)');
    ctx.fillStyle = corridor;
    ctx.fillRect(2110, dy1, 90, dy2 - dy1);

    ctx.fillStyle = '#c9a67c';
    ctx.fillRect(2096, dy1 - 14, 34, 14);
    ctx.fillRect(2096, dy2, 34, 14);
    ctx.fillStyle = '#b18f66';
    ctx.fillRect(2100, dy1 - 18, 10, dy2 - dy1 + 36);

    // 门垫
    fillRR(ctx, 2000, 796, 96, 148, 6, '#c98f74', '#b37a60', 2);
    ctx.strokeStyle = 'rgba(255, 246, 230, .35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(2012 + i * 14, 804);
      ctx.lineTo(2012 + i * 14, 936);
      ctx.stroke();
    }

    // 窗外灯光
    const light = ctx.createLinearGradient(0, 100, 0, 820);
    light.addColorStop(0, 'rgba(255, 243, 199, .5)');
    light.addColorStop(0.55, 'rgba(255, 243, 199, .18)');
    light.addColorStop(1, 'rgba(255, 243, 199, 0)');
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(880, 100);
    ctx.lineTo(1200, 100);
    ctx.lineTo(1430, 820);
    ctx.lineTo(660, 820);
    ctx.closePath();
    ctx.fill();

    // 边缘压暗
    const edge = ctx.createLinearGradient(0, H - 80, 0, H);
    edge.addColorStop(0, 'rgba(60, 40, 22, 0)');
    edge.addColorStop(1, 'rgba(60, 40, 22, .28)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, H - 80, W, 80);

    return canvas;
  }

  /* ---------- 寻路 ---------- */
  const CELL = 24;
  const RADIUS = 20;
  const GRID_PAD = 24;
  const gx0 = FLOOR.x1 + GRID_PAD;
  const gy0 = FLOOR.y1 + GRID_PAD;
  const gx1 = FLOOR.x2 - GRID_PAD;
  const gy1 = FLOOR.y2 - GRID_PAD;
  const cols = Math.floor((gx1 - gx0) / CELL) + 1;
  const rows = Math.floor((gy1 - gy0) / CELL) + 1;
  const blockedGrid = new Uint8Array(cols * rows);

  function pointInObstacle(x, y, pad) {
    for (let i = 0; i < OBSTACLES.length; i++) {
      const o = OBSTACLES[i];
      if (x > o.x - pad && x < o.x + o.w + pad && y > o.y - pad && y < o.y + o.h + pad) return true;
    }
    return false;
  }

  function pointBlocked(x, y, pad) {
    const p = pad == null ? RADIUS : pad;
    if (x < FLOOR.x1 + p || x > FLOOR.x2 - p || y < FLOOR.y1 + p || y > FLOOR.y2 - p) return true;
    return pointInObstacle(x, y, p);
  }

  (function buildGrid() {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = gx0 + c * CELL;
        const y = gy0 + r * CELL;
        blockedGrid[r * cols + c] = pointBlocked(x, y, RADIUS + 6) ? 1 : 0;
      }
    }
  })();

  function cellOf(x, y) {
    return {
      c: Math.max(0, Math.min(cols - 1, Math.round((x - gx0) / CELL))),
      r: Math.max(0, Math.min(rows - 1, Math.round((y - gy0) / CELL)))
    };
  }

  function nearestFree(c, r) {
    if (c >= 0 && c < cols && r >= 0 && r < rows && !blockedGrid[r * cols + c]) return { c: c, r: r };
    for (let radius = 1; radius < 30; radius++) {
      for (let dr = -radius; dr <= radius; dr++) {
        for (let dc = -radius; dc <= radius; dc++) {
          if (Math.abs(dr) !== radius && Math.abs(dc) !== radius) continue;
          const nc = c + dc;
          const nr = r + dr;
          if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
          if (!blockedGrid[nr * cols + nc]) return { c: nc, r: nr };
        }
      }
    }
    return null;
  }

  function heapPush(heap, node) {
    heap.push(node);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p].f <= heap[i].f) break;
      const tmp = heap[p];
      heap[p] = heap[i];
      heap[i] = tmp;
      i = p;
    }
  }

  function heapPop(heap) {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && heap[l].f < heap[m].f) m = l;
        if (r < heap.length && heap[r].f < heap[m].f) m = r;
        if (m === i) break;
        const tmp = heap[m];
        heap[m] = heap[i];
        heap[i] = tmp;
        i = m;
      }
    }
    return top;
  }

  function lineOfSight(a, b) {
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.ceil(dist / 12);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (pointBlocked(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, RADIUS)) return false;
    }
    return true;
  }

  function smoothPath(points) {
    if (points.length <= 2) return points;
    const out = [points[0]];
    let anchor = 0;
    for (let i = 2; i < points.length; i++) {
      if (!lineOfSight(points[anchor], points[i])) {
        out.push(points[i - 1]);
        anchor = i - 1;
      }
    }
    out.push(points[points.length - 1]);
    return out;
  }

  function findPath(sx, sy, tx, ty) {
    const startCell = nearestFree(cellOf(sx, sy).c, cellOf(sx, sy).r);
    let goal = cellOf(tx, ty);
    if (blockedGrid[goal.r * cols + goal.c]) {
      goal = nearestFree(goal.c, goal.r);
    }
    if (!startCell || !goal) return [];
    if (startCell.c === goal.c && startCell.r === goal.r) {
      return pointBlocked(tx, ty, RADIUS) ? [] : [{ x: tx, y: ty }];
    }

    const total = cols * rows;
    const gScore = new Float32Array(total);
    const came = new Int32Array(total);
    const closed = new Uint8Array(total);
    gScore.fill(Infinity);
    came.fill(-1);

    const startIdx = startCell.r * cols + startCell.c;
    const goalIdx = goal.r * cols + goal.c;
    gScore[startIdx] = 0;
    const heap = [{ i: startIdx, f: 0 }];
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

    function h(c, r) {
      const dx = Math.abs(c - goal.c);
      const dy = Math.abs(r - goal.r);
      return (dx + dy) + (Math.SQRT2 - 2) * Math.min(dx, dy);
    }

    let guard = 0;
    while (heap.length && guard++ < 20000) {
      const node = heapPop(heap);
      const idx = node.i;
      if (closed[idx]) continue;
      closed[idx] = 1;
      if (idx === goalIdx) break;

      const c = idx % cols;
      const r = (idx - c) / cols;
      for (let d = 0; d < 8; d++) {
        const nc = c + dirs[d][0];
        const nr = r + dirs[d][1];
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
        const nIdx = nr * cols + nc;
        if (blockedGrid[nIdx] || closed[nIdx]) continue;
        if (d >= 4) {
          if (blockedGrid[r * cols + nc] || blockedGrid[nr * cols + c]) continue;
        }
        const step = d >= 4 ? Math.SQRT2 : 1;
        const ng = gScore[idx] + step;
        if (ng < gScore[nIdx]) {
          gScore[nIdx] = ng;
          came[nIdx] = idx;
          heapPush(heap, { i: nIdx, f: ng + h(nc, nr) });
        }
      }
    }

    if (came[goalIdx] === -1 && goalIdx !== startIdx) return [];

    const cells = [];
    let cur = goalIdx;
    let guard2 = 0;
    while (cur !== -1 && guard2++ < 6000) {
      const c = cur % cols;
      const r = (cur - c) / cols;
      cells.push({ x: gx0 + c * CELL, y: gy0 + r * CELL });
      if (cur === startIdx) break;
      cur = came[cur];
    }
    cells.reverse();

    if (!pointBlocked(tx, ty, RADIUS)) {
      const last = cells[cells.length - 1];
      if (!last || Math.hypot(tx - last.x, ty - last.y) > 8) cells.push({ x: tx, y: ty });
    }

    return smoothPath(cells);
  }

  const PROPS = [
    {
      id: 'bed',
      label: '查看床铺',
      x: 265,
      y: 570,
      r: 100,
      inspect: '床垫 mattress 有点软。先把箱子收好，晚上才能睡个安稳觉。'
    },
    {
      id: 'wardrobe',
      label: '查看衣柜',
      x: 270,
      y: 185,
      r: 100,
      inspect: '衣柜 wardrobe 里还空着一半，正好能放下你的外套。'
    },
    {
      id: 'bookshelf',
      label: '查看书架',
      x: 680,
      y: 185,
      r: 100,
      inspect: '书架上堆着上学期的教材，期末前得好好 revise 一遍。'
    },
    {
      id: 'desk',
      label: '查看书桌',
      x: 1290,
      y: 195,
      r: 105,
      inspect: '桌上摊着没写完的 draft，台灯还亮着，deadline 快到了。'
    },
    {
      id: 'fridge',
      label: '查看冰箱',
      x: 1920,
      y: 1145,
      r: 105,
      inspect: '冰箱里只剩一点牛奶和鸡蛋，得买些 nutritious 的食材。'
    },
    {
      id: 'plant',
      label: '查看绿植',
      x: 2032,
      y: 238,
      r: 85,
      inspect: '窗边的绿植需要一点 moisture，叶子已经有点卷了。'
    }
  ];

  window.DORM_WORLD = {
    W: W,
    H: H,
    FLOOR: FLOOR,
    SPAWN: SPAWN,
    DOOR_SPAWN: DOOR_SPAWN,
    EMMA: EMMA,
    OBSTACLES: OBSTACLES,
    FURNITURE: FURNITURE,
    PROPS: PROPS,
    buildBase: buildBase,
    findPath: findPath,
    isWalkable: function (x, y) { return !pointBlocked(x, y, RADIUS); }
  };
})();
