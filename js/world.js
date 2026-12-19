/* 合租公寓世界：多房间布局、家具绘制、墙体碰撞、门与寻路
 * 坐标单位为像素，世界 3000 x 2040。
 * 布局：卧室（左上）/ 厨房（左下）/ 客厅（中部）/ 卫生间（右下）/ Emma 的房间（右上）。
 */
(function () {
  const W = 3000;
  const H = 2040;
  const WALL_T = 36;
  const FLOOR = { x1: 80, y1: 90, x2: 2920, y2: 1950 };

  const SPAWN = { x: 700, y: 720 };            // 主人公卧室出生点
  const ENTRANCE_SPAWN = { x: 1475, y: 1870 }; // 从大门回到室内
  const EMMA = { x: 2420, y: 640 };            // 室友房间内

  const ROOMS = [
    { id: 'bedroom', name: '卧室', x1: 80, y1: 90, x2: 1150, y2: 960 },
    { id: 'kitchen', name: '厨房', x1: 80, y1: 996, x2: 1150, y2: 1950 },
    { id: 'roommate', name: 'Emma 的房间', x1: 1886, y1: 90, x2: 2920, y2: 960 },
    { id: 'bathroom', name: '卫生间', x1: 1886, y1: 996, x2: 2920, y2: 1950 },
    { id: 'living', name: '客厅', x1: 1150, y1: 90, x2: 1886, y2: 1950 }
  ];

  /* 墙体：外墙 + 内隔墙（门洞留在墙段之间） */
  const WALLS = [
    { id: 'wall-top', x: 0, y: 0, w: 3000, h: 90 },
    { id: 'wall-left', x: 0, y: 90, w: 80, h: 1860 },
    { id: 'wall-right', x: 2920, y: 90, w: 80, h: 1860 },
    { id: 'wall-bottom-l', x: 0, y: 1950, w: 1390, h: 90 },
    { id: 'wall-bottom-r', x: 1560, y: 1950, w: 1440, h: 90 },

    { id: 'wall-a1', x: 1150, y: 90, w: WALL_T, h: 330 },
    { id: 'wall-a2', x: 1150, y: 590, w: WALL_T, h: 670 },
    { id: 'wall-a3', x: 1150, y: 1430, w: WALL_T, h: 520 },
    { id: 'wall-b1', x: 1850, y: 90, w: WALL_T, h: 330 },
    { id: 'wall-b2', x: 1850, y: 590, w: WALL_T, h: 670 },
    { id: 'wall-b3', x: 1850, y: 1430, w: WALL_T, h: 520 },

    { id: 'wall-c-left', x: 80, y: 960, w: 1070, h: WALL_T },
    { id: 'wall-c-right', x: 1886, y: 960, w: 1034, h: WALL_T }
  ];

  /* 可交互的门：axis=v 表示门在竖直墙上，axis=h 表示门在水平墙上 */
  const DOORS = [
    {
      id: 'door-bedroom', kind: 'room', label: '打开卧室门', axis: 'v',
      planeX: 1168, gap: { a: 420, b: 590 }, hinge: { x: 1168, y: 420 },
      dir: '+y', openSign: 1, len: 170, center: { x: 1168, y: 505 },
      approaches: [{ x: 1090, y: 505 }, { x: 1246, y: 505 }],
      roomA: 'bedroom', roomB: 'living'
    },
    {
      id: 'door-kitchen', kind: 'room', label: '打开厨房门', axis: 'v',
      planeX: 1168, gap: { a: 1260, b: 1430 }, hinge: { x: 1168, y: 1430 },
      dir: '-y', openSign: -1, len: 170, center: { x: 1168, y: 1345 },
      approaches: [{ x: 1090, y: 1345 }, { x: 1246, y: 1345 }],
      roomA: 'kitchen', roomB: 'living'
    },
    {
      id: 'door-roommate', kind: 'roommate', label: '敲 Emma 的房门', axis: 'v',
      planeX: 1868, gap: { a: 420, b: 590 }, hinge: { x: 1868, y: 420 },
      dir: '+y', openSign: -1, len: 170, center: { x: 1868, y: 505 },
      approaches: [{ x: 1790, y: 505 }, { x: 1946, y: 505 }],
      insidePoint: { x: 1975, y: 505 },
      roomA: 'living', roomB: 'roommate'
    },
    {
      id: 'door-bathroom', kind: 'room', label: '打开卫生间门', axis: 'v',
      planeX: 1868, gap: { a: 1260, b: 1430 }, hinge: { x: 1868, y: 1260 },
      dir: '+y', openSign: -1, len: 170, center: { x: 1868, y: 1345 },
      approaches: [{ x: 1790, y: 1345 }, { x: 1946, y: 1345 }],
      roomA: 'living', roomB: 'bathroom'
    },
    {
      id: 'door-entrance', kind: 'exit', label: '推门出去', axis: 'h',
      planeY: 1968, gap: { a: 1390, b: 1560 }, hinge: { x: 1390, y: 1968 },
      dir: '+x', openSign: -1, len: 170, center: { x: 1475, y: 1968 },
      approaches: [{ x: 1475, y: 1880 }],
      roomA: 'living', roomB: 'outside'
    }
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
    groundShadow(ctx, x, y, w, h, 0.22);

    // 右侧面（厚度，营造立体）
    ctx.fillStyle = '#7d5a3a';
    ctx.beginPath();
    ctx.moveTo(x + w, y + 6);
    ctx.lineTo(x + w + 9, y + 1);
    ctx.lineTo(x + w + 9, y + h - 7);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();

    // 柜体正面（稍暗，衬托柜门）
    fillRR(ctx, x, y, w, h, 10, '#a8805a', '#8a6642', 2);

    // 顶板（上表面高光边）
    fillRR(ctx, x + 4, y - 10, w - 8, 16, 6, '#c99e73');
    ctx.fillStyle = 'rgba(255, 248, 226, .3)';
    ctx.fillRect(x + 11, y - 8, w - 22, 3);

    // 内框
    fillRR(ctx, x + 10, y + 10, w - 20, h - 24, 8, '#dcc39d', '#c2a077', 2);

    // 两扇内凹柜门（左上暗、右下亮，模拟凹陷）
    const pad = 16;
    const gap = 6;
    const doorW = (w - pad * 2 - gap) / 2;
    const doorH = h - 34;
    const dy = y + 16;
    function drawDoor(dx) {
      fillRR(ctx, dx, dy, doorW, doorH, 6, '#e8d2ac', '#c9ad82', 1.6);
      ctx.strokeStyle = 'rgba(120, 90, 55, .32)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(dx + 4, dy + doorH - 6);
      ctx.lineTo(dx + 4, dy + 4);
      ctx.lineTo(dx + doorW - 4, dy + 4);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 246, 222, .55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dx + doorW - 4, dy + 6);
      ctx.lineTo(dx + doorW - 4, dy + doorH - 4);
      ctx.lineTo(dx + 6, dy + doorH - 4);
      ctx.stroke();
    }
    drawDoor(x + pad);
    drawDoor(x + pad + doorW + gap);

    // 门把手（投影 + 金属球 + 高光）
    const handleY = y + h * 0.52;
    const handleXs = [x + w / 2 - 9, x + w / 2 + 9];
    for (let i = 0; i < handleXs.length; i++) {
      const hx = handleXs[i];
      circle(ctx, hx, handleY + 2, 5, 'rgba(60,40,20,.32)');
      circle(ctx, hx, handleY, 5, '#b9915f');
      circle(ctx, hx - 1.5, handleY - 1.5, 2, 'rgba(255,240,205,.82)');
    }

    // 底部踢脚内阴影
    ctx.fillStyle = 'rgba(70, 48, 28, .28)';
    ctx.fillRect(x + 12, y + h - 12, w - 24, 6);

    // 木纹
    ctx.strokeStyle = 'rgba(150, 110, 70, .16)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 30 + i * 14, y + 20);
      ctx.quadraticCurveTo(x + 40 + i * 14, y + h / 2, x + 30 + i * 14, y + h - 20);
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
    ctx.fillStyle = f.quilt || '#97b3a0';
    ctx.fill();
    ctx.strokeStyle = 'rgba(110, 140, 118, .55)';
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

  /* ---------- 新增家具 ---------- */
  function drawSofa(ctx, f) {
    const { x, y, w, h } = f;
    groundShadow(ctx, x, y, w, h, 0.18);
    fillRR(ctx, x, y, w, h, 18, '#b98f66', '#a17950', 2.5);
    fillRR(ctx, x + 8, y + 8, w - 16, h - 16, 14, '#cfa981');

    // 靠背
    fillRR(ctx, x + 16, y + 12, w - 32, 34, 12, '#c19a72');
    // 坐垫
    const seats = 3;
    const gap = 8;
    const seatW = (w - 32 - gap * (seats - 1)) / seats;
    for (let i = 0; i < seats; i++) {
      const sx = x + 16 + i * (seatW + gap);
      fillRR(ctx, sx, y + 48, seatW, h - 66, 12, '#dcb78f', '#c9a378', 1.5);
      ctx.strokeStyle = 'rgba(150, 112, 74, .22)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx + 10, y + 58);
      ctx.quadraticCurveTo(sx + seatW / 2, y + h - 24, sx + seatW - 10, y + 58);
      ctx.stroke();
    }
    // 扶手
    fillRR(ctx, x + 2, y + 16, 16, h - 26, 8, '#c09a72');
    fillRR(ctx, x + w - 18, y + 16, 16, h - 26, 8, '#c09a72');
    // 抱枕
    ctx.save();
    ctx.translate(x + 46, y + 66);
    ctx.rotate(-0.12);
    fillRR(ctx, 0, 0, 54, 46, 12, '#e7d8bd', '#d3c0a0', 1.5);
    ctx.restore();
    ctx.save();
    ctx.translate(x + w - 96, y + 62);
    ctx.rotate(0.1);
    fillRR(ctx, 0, 0, 50, 44, 12, '#97b3a0', '#82a08c', 1.5);
    ctx.restore();
  }

  function drawKettle(ctx, f) {
    // 已被人物拿起时，茶几上不再显示
    if (window.PropActivities && window.PropActivities.hasKettle && window.PropActivities.hasKettle()) return;
    const { x, y, w, h } = f;
    ctx.fillStyle = 'rgba(60, 40, 25, .18)';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h - 4, w * 0.4, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    const bx = x + 16;
    const by = y + 12;
    const bw = w - 42;
    const bh = h - 20;

    // 提手
    ctx.strokeStyle = '#6f9aa8';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(bx + bw / 2 + 2, by + 3, bw * 0.3, Math.PI * 1.02, Math.PI * 1.98);
    ctx.stroke();

    // 壶嘴
    ctx.fillStyle = '#8fb6c4';
    ctx.beginPath();
    ctx.moveTo(bx + 2, by + bh * 0.42);
    ctx.lineTo(bx - 13, by + bh * 0.28);
    ctx.lineTo(bx - 11, by + bh * 0.46);
    ctx.lineTo(bx + 2, by + bh * 0.64);
    ctx.closePath();
    ctx.fill();

    // 壶身
    fillRR(ctx, bx, by, bw, bh, 14, '#9fc3cf', '#7fa3b0', 2);
    // 高光
    ctx.fillStyle = 'rgba(255, 255, 255, .5)';
    ctx.fillRect(bx + 8, by + 8, 6, bh - 16);
    // 壶口
    ctx.fillStyle = '#6f9aa8';
    ctx.beginPath();
    ctx.ellipse(bx + bw / 2, by + 4, bw * 0.28, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cdeaf2';
    ctx.beginPath();
    ctx.ellipse(bx + bw / 2, by + 4, bw * 0.17, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCoffeeTable(ctx, f) {
    const { x, y, w, h } = f;
    groundShadow(ctx, x, y, w, h, 0.15);
    fillRR(ctx, x, y, w, h, 12, '#b98f66', '#a17950', 2.5);
    fillRR(ctx, x + 9, y + 9, w - 18, h - 18, 9, '#e0c6a3');
    // 杂志
    ctx.save();
    ctx.translate(x + 26, y + 30);
    ctx.rotate(-0.08);
    ctx.fillStyle = '#fffaf0';
    ctx.strokeStyle = '#dccbb2';
    ctx.lineWidth = 1.5;
    ctx.fillRect(0, 0, 60, 44);
    ctx.strokeRect(0, 0, 60, 44);
    ctx.fillStyle = '#c06a4c';
    ctx.fillRect(6, 6, 48, 8);
    ctx.restore();
    // 杯子与遥控器
    circle(ctx, x + w - 48, y + h - 42, 12, '#fffdf8', '#d4c3aa', 2);
    circle(ctx, x + w - 48, y + h - 42, 8, '#c9a67c');
    fillRR(ctx, x + w - 92, y + h - 34, 30, 12, 5, '#4a5862');
  }

  function drawTV(ctx, f) {
    const { x, y, w, h } = f;
    groundShadow(ctx, x, y, w, h, 0.16);
    fillRR(ctx, x, y, w, h, 8, '#a9865f', '#8f704c', 2);
    fillRR(ctx, x + 8, y + 8, w - 16, h - 16, 5, '#c9a67c');
    // 电视
    fillRR(ctx, x + 46, y + 18, w - 92, h - 36, 5, '#3f4a52', '#2f383e', 2);
    const screen = ctx.createLinearGradient(x + 54, y + 24, x + w - 54, y + h - 24);
    screen.addColorStop(0, '#8fb4c4');
    screen.addColorStop(0.55, '#6c8e9d');
    screen.addColorStop(1, '#4d6b78');
    fillRR(ctx, x + 54, y + 24, w - 108, h - 48, 3, screen);
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.beginPath();
    ctx.moveTo(x + 70, y + 26);
    ctx.lineTo(x + 132, y + 26);
    ctx.lineTo(x + 82, y + h - 26);
    ctx.lineTo(x + 56, y + h - 26);
    ctx.closePath();
    ctx.fill();
    // 遥控器
    fillRR(ctx, x + 16, y + h / 2 - 6, 16, 26, 4, '#4a5862');
  }

  function drawDiningTable(ctx, f) {
    const { x, y, w, h } = f;
    groundShadow(ctx, x, y, w, h, 0.16);
    fillRR(ctx, x, y, w, h, 14, '#b98f66', '#a17950', 2.5);
    fillRR(ctx, x + 10, y + 10, w - 20, h - 20, 10, '#e0c6a3');
    // 餐垫
    fillRR(ctx, x + 26, y + 24, w / 2 - 44, h - 48, 8, '#f6ead7', '#e4d3b8', 1.5);
    fillRR(ctx, x + w / 2 + 18, y + 24, w / 2 - 44, h - 48, 8, '#f6ead7', '#e4d3b8', 1.5);
    // 盘子与杯子
    [x + 60, x + w - 60].forEach(function (px) {
      circle(ctx, px, y + h / 2, 22, '#fffdf8', '#ded0bb', 2);
      circle(ctx, px, y + h / 2, 14, '#f3e7d4');
      circle(ctx, px + 44, y + 34, 9, '#fffdf8', '#ded0bb', 1.5);
    });
    // 中央花瓶
    circle(ctx, x + w / 2, y + h / 2, 15, '#c9a67c');
    circle(ctx, x + w / 2, y + h / 2, 5, '#8fb39a');
    // 外卖已送达：长桌上摆出菜品
    if (f && f.id === 'dining-table' &&
        window.DormTalk && window.DormTalk.deliveryReady && window.DormTalk.deliveryReady()) {
      drawDiningFood(ctx, f);
    }
    // 做好的菜：厨房岛台上待端走 / 餐桌上已摆好
    if (f && window.DormTalk && window.DormTalk.getDish) {
      const dish = window.DormTalk.getDish();
      if (dish && dish.id &&
          ((f.id === 'kitchen-island' && dish.stage === 'kitchen') ||
           (f.id === 'dining-table' && dish.stage === 'dining'))) {
        drawCookedDish(ctx, f, dish.id);
      }
    }
  }

  /* 做好的菜：白盘 + 对应菜品 + 热气。桌面与角色手上共用 */
  function drawDishIcon(ctx, x, y, scale, id, steam) {
    const s = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    if (steam) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, .8)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i += 1) {
        const sx = -10 + i * 10;
        ctx.beginPath();
        ctx.moveTo(sx, -22);
        ctx.quadraticCurveTo(sx + 5, -32, sx, -42);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 盘子
    circle(ctx, 0, 0, 27, '#fffdf8', '#d8c7a6', 2.5);
    circle(ctx, 0, 0, 20, '#f5eddf');

    if (id === 'cooked-egg') {
      // 番茄炒蛋：黄色蛋块 + 红色番茄
      circle(ctx, -5, -2, 12, '#f2c94c');
      circle(ctx, 5, -6, 7, '#f6d768');
      circle(ctx, 8, 5, 6, '#d0553a');
      circle(ctx, -9, 7, 5, '#c74a32');
      circle(ctx, -1, 9, 4, '#d9603f');
    } else if (id === 'cooked-sandwich') {
      // 三明治：两片面包夹生菜
      ctx.fillStyle = '#e2b76b';
      ctx.beginPath();
      ctx.moveTo(-15, 12);
      ctx.lineTo(15, 12);
      ctx.lineTo(0, -13);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#bb8d4a';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#7cab5f';
      ctx.fillRect(-10, 3, 20, 4);
      ctx.fillStyle = '#f0cf8a';
      ctx.fillRect(-8, -2, 16, 3);
    } else {
      // 芝士意面：面条卷 + 芝士
      ctx.fillStyle = '#dfae5e';
      ctx.beginPath();
      ctx.ellipse(0, 1, 16, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#bd8a3d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 1, 10, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 1, 5, 3, 0, 0, Math.PI * 2);
      ctx.stroke();
      circle(ctx, 5, -5, 4, '#f0cf6a');
      circle(ctx, -6, -4, 3, '#f4d97a');
    }
    ctx.restore();
  }

  function drawCookedDish(ctx, f, id) {
    drawDishIcon(ctx, f.x + f.w / 2, f.y + f.h / 2 + 4, 1, id, true);
  }

  function drawDiningFood(ctx, f) {
    const { x, y, w, h } = f;
    const cx = x + w / 2;
    const cy = y + h / 2 + 8;

    // 大号外卖餐盒
    fillRR(ctx, cx - 78, cy - 36, 156, 78, 16, '#f7efe0', '#d8b987', 3);
    fillRR(ctx, cx - 67, cy - 26, 134, 58, 11, '#e7d3ae');

    // 披萨（大、带配料）
    ctx.save();
    ctx.translate(cx - 34, cy - 4);
    circle(ctx, 0, 0, 27, '#f0b25a', '#c8823a', 3);
    circle(ctx, 0, 0, 21, '#e79a3e');
    [[-9, -6], [7, -5], [0, 7], [11, 8], [-11, 8]].forEach(function (p) {
      circle(ctx, p[0], p[1], 3.4, '#c0503a');
    });
    ctx.restore();

    // 一碗面
    circle(ctx, cx + 34, cy + 2, 21, '#fffdf8', '#d8c7a6', 2.5);
    ctx.fillStyle = '#d9a05a';
    ctx.beginPath();
    ctx.ellipse(cx + 34, cy + 2, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b5793a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx + 34, cy + 2, 9, 5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 饮料杯
    fillRR(ctx, cx + 62, cy - 22, 20, 36, 6, '#d0574a', '#a9453a', 2);
    fillRR(ctx, cx + 62, cy - 30, 20, 8, 4, '#f4ede0');
    ctx.fillStyle = '#f4ede0';
    ctx.fillRect(cx + 70, cy - 42, 4, 13);

    // 热气
    ctx.strokeStyle = 'rgba(255,255,255,.82)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i += 1) {
      const sx = cx - 40 + i * 26;
      ctx.beginPath();
      ctx.moveTo(sx, cy - 34);
      ctx.quadraticCurveTo(sx + 7, cy - 48, sx, cy - 62);
      ctx.stroke();
    }

    // 诱人小光点
    ctx.fillStyle = 'rgba(255,244,200,.9)';
    [[cx - 52, cy - 20], [cx + 50, cy - 8], [cx + 4, cy - 30]].forEach(function (p) {
      ctx.beginPath();
      ctx.arc(p[0], p[1], 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawCounter(ctx, f) {
    const { x, y, w, h } = f;
    groundShadow(ctx, x, y, w, h, 0.15);
    fillRR(ctx, x, y, w, h, 6, '#cba97f', '#ae8a60', 2);
    fillRR(ctx, x + 5, y + 5, w - 10, h - 10, 4, '#e6d3b3');

    // 柜门分格
    ctx.strokeStyle = 'rgba(150, 110, 70, .3)';
    ctx.lineWidth = 2;
    const count = Math.max(2, Math.round(w / 140));
    for (let i = 1; i < count; i++) {
      const cx = x + (w / count) * i;
      ctx.beginPath();
      ctx.moveTo(cx, y + 10);
      ctx.lineTo(cx, y + h - 10);
      ctx.stroke();
    }

    // 水槽
    if (f.sink) {
      fillRR(ctx, x + w * 0.18, y + 18, 96, h - 36, 8, '#d9e3e3', '#b9c8c8', 2);
      fillRR(ctx, x + w * 0.18 + 8, y + 26, 80, h - 52, 6, '#c6d4d4');
      ctx.strokeStyle = '#9fb2b2';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x + w * 0.18 + 48, y + 26, 16, Math.PI, Math.PI * 2);
      ctx.stroke();
    }

    // 灶台
    if (f.stove) {
      fillRR(ctx, x + w * 0.58, y + 16, Math.min(160, w * 0.3), h - 32, 6, '#4a5157', '#343a3f', 2);
      const bx = x + w * 0.58 + Math.min(160, w * 0.3) / 2;
      const by = y + h / 2;
      const r = Math.min(24, h * 0.24);
      [bx - 30, bx + 30].forEach(function (cx) {
        circle(ctx, cx, by - 14, r, '#6b7278', '#565c61', 2);
        circle(ctx, cx, by + 16, r, '#6b7278', '#565c61', 2);
      });
    }
  }

  function drawBathtub(ctx, f) {
    const { x, y, w, h } = f;
    groundShadow(ctx, x, y, w, h, 0.16);
    fillRR(ctx, x, y, w, h, 24, '#e8eef0', '#c4d3d6', 3);
    fillRR(ctx, x + 12, y + 12, w - 24, h - 24, 18, '#f7fbfb', '#d5e3e5', 2);
    const water = ctx.createLinearGradient(x, y, x, y + h);
    water.addColorStop(0, '#bfe0e6');
    water.addColorStop(1, '#9dc9d3');
    fillRR(ctx, x + 24, y + 26, w - 48, h - 52, 14, water);
    ctx.strokeStyle = 'rgba(255,255,255,.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 40, y + 44);
    ctx.quadraticCurveTo(x + w * 0.45, y + 34, x + w - 40, y + 46);
    ctx.stroke();
    // 龙头
    ctx.strokeStyle = '#b3c0c3';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(x + w - 46, y + 34, 18, Math.PI * 0.55, Math.PI * 1.45);
    ctx.stroke();
    circle(ctx, x + w - 46, y + 34, 6, '#8fa1a5');
  }

  function drawVanity(ctx, f) {
    const { x, y, w, h } = f;
    groundShadow(ctx, x, y, w, h, 0.15);
    fillRR(ctx, x, y, w, h, 8, '#cdb193', '#ae8a60', 2);
    fillRR(ctx, x + 6, y + 6, w - 12, h - 12, 5, '#e7d9c3');
    fillRR(ctx, x + w / 2 - 52, y + 16, 104, h - 32, 12, '#f7fbfb', '#cfdedf', 2);
    fillRR(ctx, x + w / 2 - 42, y + 24, 84, h - 48, 9, '#e4eef0');
    // 龙头
    ctx.strokeStyle = '#b3c0c3';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 20);
    ctx.lineTo(x + w / 2, y + 34);
    ctx.stroke();
    circle(ctx, x + w / 2, y + 20, 5, '#8fa1a5');
    // 镜子
    fillRR(ctx, x + 10, y + h - 16, w - 20, 8, 3, '#c8d8da');
  }

  function drawToilet(ctx, f) {
    const { x, y, w, h } = f;
    groundShadow(ctx, x, y, w, h, 0.15);
    fillRR(ctx, x + 6, y, w - 12, 34, 8, '#eef4f4', '#c8d6d8', 2);
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h * 0.62, w * 0.4, h * 0.3, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f7fbfb';
    ctx.fill();
    ctx.strokeStyle = '#c8d6d8';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h * 0.62, w * 0.26, h * 0.19, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#dbe7e8';
    ctx.fill();
    // 按钮
    circle(ctx, x + w / 2, y + 16, 4, '#aab9bb');
  }

  function drawWasher(ctx, f) {
    const { x, y, w, h } = f;
    groundShadow(ctx, x, y, w, h, 0.16);
    fillRR(ctx, x, y, w, h, 10, '#eef4f4', '#c3d2d4', 2.5);
    fillRR(ctx, x + 6, y + 6, w - 12, h - 12, 7, '#f9fdfd');
    circle(ctx, x + w / 2, y + h * 0.56, w * 0.3, '#d7e3e4', '#b9cbcd', 2.5);
    circle(ctx, x + w / 2, y + h * 0.56, w * 0.2, '#a9c8cf');
    circle(ctx, x + w / 2, y + h * 0.56, w * 0.09, '#e3f0f2');
    fillRR(ctx, x + 14, y + 12, w - 28, 12, 5, '#cddcdd');
    circle(ctx, x + w - 22, y + 18, 4, '#8fb39a');
  }

  function drawShoeCabinet(ctx, f) {
    const { x, y, w, h } = f;
    groundShadow(ctx, x, y, w, h, 0.14);
    fillRR(ctx, x, y, w, h, 7, '#b98f66', '#a17950', 2);
    fillRR(ctx, x + 6, y + 6, w - 12, h - 12, 5, '#dfc4a2');
    ctx.strokeStyle = 'rgba(150, 110, 70, .35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 10);
    ctx.lineTo(x + w / 2, y + h - 10);
    ctx.stroke();
    circle(ctx, x + w / 2 - 10, y + h / 2, 3, '#8a6a48');
    circle(ctx, x + w / 2 + 10, y + h / 2, 3, '#8a6a48');
    // 门口拖鞋
    ctx.fillStyle = '#c06a4c';
    ctx.beginPath();
    ctx.ellipse(x + 18, y + h + 16, 16, 9, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7fa287';
    ctx.beginPath();
    ctx.ellipse(x + 48, y + h + 16, 16, 9, 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  const FURNITURE = [
    // 卧室
    { id: 'bed', x: 110, y: 180, w: 260, h: 380, draw: drawBed },
    { id: 'nightstand', x: 400, y: 480, w: 90, h: 90, draw: drawNightstand },
    { id: 'wardrobe', x: 110, y: 650, w: 260, h: 115, draw: drawWardrobe },
    { id: 'bookshelf', x: 470, y: 110, w: 220, h: 110, draw: drawBookshelf },
    { id: 'desk', x: 760, y: 110, w: 340, h: 130, draw: drawDesk },
    { id: 'chair', x: 870, y: 270, w: 90, h: 90, draw: drawChair },
    { id: 'plant-bedroom', x: 1010, y: 730, w: 100, h: 100, draw: drawPlant },

    // 客厅
    { id: 'sofa', x: 1230, y: 130, w: 470, h: 140, draw: drawSofa },
    { id: 'coffee-table', x: 1320, y: 330, w: 240, h: 130, draw: drawCoffeeTable },
    { id: 'kettle', x: 1392, y: 372, w: 80, h: 90, draw: drawKettle },
    { id: 'tv', x: 1310, y: 700, w: 320, h: 90, draw: drawTV },
    { id: 'beanbag', x: 1650, y: 860, w: 170, h: 160, draw: drawBeanbag },
    { id: 'dining-table', x: 1340, y: 1320, w: 300, h: 170, draw: drawDiningTable },
    { id: 'dining-chair-a', x: 1370, y: 1210, w: 80, h: 80, draw: drawChair },
    { id: 'dining-chair-b', x: 1530, y: 1210, w: 80, h: 80, draw: drawChair },
    { id: 'dining-chair-c', x: 1370, y: 1512, w: 80, h: 80, draw: drawChair },
    { id: 'dining-chair-d', x: 1530, y: 1512, w: 80, h: 80, draw: drawChair },
    { id: 'shoe-cabinet', x: 1200, y: 1780, w: 170, h: 80, draw: drawShoeCabinet },
    { id: 'plant-living', x: 1715, y: 110, w: 100, h: 100, draw: drawPlant },

    // 厨房
    { id: 'counter-main', x: 110, y: 1015, w: 600, h: 95, sink: true, stove: true, draw: drawCounter },
    { id: 'counter-side', x: 990, y: 1015, w: 120, h: 240, draw: drawCounter },
    { id: 'fridge', x: 110, y: 1150, w: 120, h: 150, draw: drawFridge },
    { id: 'kitchen-island', x: 420, y: 1350, w: 300, h: 130, draw: drawDiningTable },

    // 卫生间
    { id: 'bathtub', x: 1910, y: 1030, w: 340, h: 180, draw: drawBathtub },
    { id: 'vanity', x: 2330, y: 1030, w: 220, h: 90, draw: drawVanity },
    { id: 'toilet', x: 2630, y: 1030, w: 110, h: 130, draw: drawToilet },
    { id: 'washer', x: 1900, y: 1700, w: 120, h: 120, draw: drawWasher },

    // Emma 的房间
    { id: 'bed-emma', x: 2240, y: 160, w: 260, h: 380, quilt: '#c9a3a0', draw: drawBed },
    { id: 'desk-emma', x: 2570, y: 110, w: 310, h: 130, draw: drawDesk },
    { id: 'chair-emma', x: 2670, y: 270, w: 90, h: 90, draw: drawChair },
    { id: 'wardrobe-emma', x: 2200, y: 800, w: 260, h: 115, draw: drawWardrobe },
    { id: 'bookshelf-emma', x: 1950, y: 700, w: 220, h: 110, draw: drawBookshelf },
    { id: 'plant-emma', x: 2800, y: 700, w: 100, h: 100, draw: drawPlant }
  ];

  const OBSTACLES = WALLS.concat(FURNITURE.map(function (f) {
    return { id: f.id, x: f.x, y: f.y, w: f.w, h: f.h };
  }));

  /* ---------- 场景静态层 ---------- */
  function buildBase() {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // 木地板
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

    // 厨房与卫生间地砖
    ctx.save();
    ctx.beginPath();
    ctx.rect(80, 996, 1070, 954);
    ctx.clip();
    ctx.fillStyle = '#efe5d3';
    ctx.fillRect(80, 996, 1070, 954);
    for (let ty = 996; ty < 1950; ty += 62) {
      for (let tx = 80; tx < 1150; tx += 62) {
        const odd = ((tx - 80) / 62 + (ty - 996) / 62) % 2 < 1;
        ctx.fillStyle = odd ? 'rgba(255, 250, 238, .55)' : 'rgba(205, 180, 145, .12)';
        ctx.fillRect(tx + 1, ty + 1, 60, 60);
      }
    }
    ctx.strokeStyle = 'rgba(160, 130, 95, .16)';
    ctx.lineWidth = 1;
    for (let tx = 80; tx <= 1150; tx += 62) {
      ctx.beginPath();
      ctx.moveTo(tx, 996);
      ctx.lineTo(tx, 1950);
      ctx.stroke();
    }
    for (let ty = 996; ty <= 1950; ty += 62) {
      ctx.beginPath();
      ctx.moveTo(80, ty);
      ctx.lineTo(1150, ty);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.rect(1886, 996, 1034, 954);
    ctx.clip();
    ctx.fillStyle = '#e2ecec';
    ctx.fillRect(1886, 996, 1034, 954);
    for (let ty = 996; ty < 1950; ty += 48) {
      for (let tx = 1886; tx < 2920; tx += 48) {
        const odd = ((tx - 1886) / 48 + (ty - 996) / 48) % 2 < 1;
        ctx.fillStyle = odd ? 'rgba(255, 255, 255, .4)' : 'rgba(150, 185, 190, .1)';
        ctx.fillRect(tx + 1, ty + 1, 46, 46);
      }
    }
    ctx.strokeStyle = 'rgba(130, 165, 170, .18)';
    ctx.lineWidth = 1;
    for (let tx = 1886; tx <= 2920; tx += 48) {
      ctx.beginPath();
      ctx.moveTo(tx, 996);
      ctx.lineTo(tx, 1950);
      ctx.stroke();
    }
    for (let ty = 996; ty <= 1950; ty += 48) {
      ctx.beginPath();
      ctx.moveTo(1886, ty);
      ctx.lineTo(2920, ty);
      ctx.stroke();
    }
    ctx.restore();

    // 地毯
    function rug(x, y, w, h, colorA, colorB) {
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = '#3a2a1c';
      rr(ctx, x + 6, y + 10, w, h, 24);
      ctx.fill();
      ctx.restore();
      fillRR(ctx, x, y, w, h, 24, colorA, colorB, 3);
      fillRR(ctx, x + 12, y + 12, w - 24, h - 24, 18, colorB, colorA, 2);
      ctx.save();
      rr(ctx, x + 24, y + 24, w - 48, h - 48, 14);
      ctx.clip();
      ctx.strokeStyle = 'rgba(255, 255, 255, .14)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 18; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * 34, y);
        ctx.lineTo(x + i * 34 - 140, y + h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + i * 34, y);
        ctx.lineTo(x + i * 34 + 140, y + h);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 卧室地毯
    rug(430, 330, 420, 300, '#d8a184', '#e2b394');
    // 客厅地毯
    rug(1240, 300, 560, 500, '#c6b3a0', '#d7c7b6');
    // Emma 房间地毯
    rug(2300, 560, 380, 260, '#d6b7b4', '#e3cac7');
    // 卫生间地垫
    fillRR(ctx, 1960, 1540, 260, 110, 14, '#cfdedf', '#afc3c5', 2);

    // 墙体
    WALLS.forEach(function (wall) {
      const grad = ctx.createLinearGradient(wall.x, wall.y, wall.x, wall.y + wall.h);
      grad.addColorStop(0, '#f7f0e4');
      grad.addColorStop(0.45, '#ece1d0');
      grad.addColorStop(1, '#e0d2bd');
      ctx.fillStyle = grad;
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.strokeStyle = '#d6c6b0';
      ctx.lineWidth = 2;
      ctx.strokeRect(wall.x + 1, wall.y + 1, wall.w - 2, wall.h - 2);
      // 内侧阴影
      if (wall.h > wall.w) {
        const sh = ctx.createLinearGradient(wall.x + wall.w, 0, wall.x + wall.w + 22, 0);
        sh.addColorStop(0, 'rgba(90, 62, 38, .16)');
        sh.addColorStop(1, 'rgba(90, 62, 38, 0)');
        ctx.fillStyle = sh;
        ctx.fillRect(wall.x + wall.w, wall.y, 22, wall.h);
      } else {
        const sh = ctx.createLinearGradient(0, wall.y + wall.h, 0, wall.y + wall.h + 22);
        sh.addColorStop(0, 'rgba(90, 62, 38, .16)');
        sh.addColorStop(1, 'rgba(90, 62, 38, 0)');
        ctx.fillStyle = sh;
        ctx.fillRect(wall.x, wall.y + wall.h, wall.w, 22);
      }
    });

    // 踢脚线
    ctx.fillStyle = 'rgba(255, 250, 240, .45)';
    WALLS.forEach(function (wall) {
      if (wall.h > wall.w) {
        ctx.fillRect(wall.x + wall.w - 5, wall.y, 3, wall.h);
      } else {
        ctx.fillRect(wall.x, wall.y + wall.h - 5, wall.w, 3);
      }
    });

    // 窗户
    function windowH(x, y, w, h) {
      fillRR(ctx, x - 10, y - 4, w + 20, h + 16, 6, '#fbf5ea', '#cdbca4', 3);
      const sky = ctx.createLinearGradient(0, y, 0, y + h);
      sky.addColorStop(0, '#cfe6f3');
      sky.addColorStop(1, '#eef8fb');
      ctx.fillStyle = sky;
      ctx.fillRect(x, y + 2, w, h - 2);
      ctx.fillStyle = 'rgba(255, 227, 161, .9)';
      ctx.beginPath();
      ctx.arc(x + w - 56, y + 22, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b9ced7';
      ctx.fillRect(x + 18, y + 34, 42, h - 36);
      ctx.fillRect(x + 68, y + 26, 30, h - 28);
      ctx.fillRect(x + 106, y + 40, 38, h - 40);
      ctx.fillRect(x + w - 110, y + 30, 34, h - 32);
      ctx.fillStyle = '#f8f2e7';
      ctx.fillRect(x + w / 2 - 4, y, 8, h);
      ctx.fillRect(x, y + h / 2 - 4, w, 8);
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.beginPath();
      ctx.ellipse(x + 90, y + 18, 18, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 110, y + 15, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e9dcc8';
      ctx.fillRect(x - 30, y + h, w + 60, 12);
      // 窗帘
      ctx.fillStyle = '#f0e3d1';
      ctx.strokeStyle = '#ddcbb0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 24, y - 4);
      ctx.lineTo(x + 26, y - 4);
      ctx.quadraticCurveTo(x - 2, y + 36, x + 22, y + h + 6);
      ctx.quadraticCurveTo(x - 10, y + h + 10, x - 24, y + h + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + w + 24, y - 4);
      ctx.lineTo(x + w - 26, y - 4);
      ctx.quadraticCurveTo(x + w + 2, y + 36, x + w - 22, y + h + 6);
      ctx.quadraticCurveTo(x + w + 10, y + h + 10, x + w + 24, y + h + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    function windowV(x, y, w, h) {
      fillRR(ctx, x - 4, y - 10, w + 16, h + 20, 6, '#fbf5ea', '#cdbca4', 3);
      const sky = ctx.createLinearGradient(x, y, x + w, y);
      sky.addColorStop(0, '#d9ecf4');
      sky.addColorStop(1, '#eef8fb');
      ctx.fillStyle = sky;
      ctx.fillRect(x + 2, y, w - 2, h);
      ctx.fillStyle = '#b9ced7';
      ctx.fillRect(x + 16, y + 26, w - 20, 34);
      ctx.fillRect(x + 12, y + 76, w - 16, 40);
      ctx.fillRect(x + 20, y + 132, w - 24, 36);
      ctx.fillStyle = '#f8f2e7';
      ctx.fillRect(x, y + h / 2 - 4, w, 8);
      ctx.fillStyle = '#e9dcc8';
      ctx.fillRect(x, y - 16, w, 10);
      ctx.fillRect(x, y + h + 6, w, 10);
    }

    windowH(650, 6, 330, 76);
    windowH(2380, 6, 330, 76);
    windowV(4, 1120, 70, 300);
    windowV(2926, 1120, 68, 290);

    // 灯光
    const light = ctx.createLinearGradient(0, 90, 0, 760);
    light.addColorStop(0, 'rgba(255, 243, 199, .42)');
    light.addColorStop(0.55, 'rgba(255, 243, 199, .14)');
    light.addColorStop(1, 'rgba(255, 243, 199, 0)');
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(660, 90);
    ctx.lineTo(970, 90);
    ctx.lineTo(1120, 700);
    ctx.lineTo(520, 700);
    ctx.closePath();
    ctx.fill();

    const bathLight = ctx.createLinearGradient(2920, 0, 2600, 0);
    bathLight.addColorStop(0, 'rgba(214, 240, 245, .22)');
    bathLight.addColorStop(1, 'rgba(214, 240, 245, 0)');
    ctx.fillStyle = bathLight;
    ctx.fillRect(2500, 1000, 420, 560);

    // 墙面装饰
    fillRR(ctx, 420, 16, 150, 58, 4, '#fffaf0', '#d8c7ae', 2);
    ctx.fillStyle = '#d98d68';
    ctx.beginPath();
    ctx.arc(455, 44, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8fb39a';
    ctx.beginPath();
    ctx.moveTo(470, 70);
    ctx.quadraticCurveTo(502, 30, 550, 60);
    ctx.lineTo(550, 70);
    ctx.closePath();
    ctx.fill();

    fillRR(ctx, 2220, 16, 120, 50, 4, '#fffaf0', '#d8c7ae', 2);
    ctx.fillStyle = '#7f9c86';
    ctx.beginPath();
    ctx.arc(2265, 42, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0b25f';
    ctx.beginPath();
    ctx.moveTo(2284, 54);
    ctx.lineTo(2312, 26);
    ctx.lineTo(2322, 54);
    ctx.closePath();
    ctx.fill();

    circle(ctx, 1420, 172, 22, '#fffaf0', '#cdbca4', 3);
    ctx.strokeStyle = '#8a7a66';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(1420, 172);
    ctx.lineTo(1420, 159);
    ctx.moveTo(1420, 172);
    ctx.lineTo(1429, 177);
    ctx.stroke();

    // 门口地面：走廊阴影与门垫
    const corridor = ctx.createLinearGradient(0, 1950, 0, 2040);
    corridor.addColorStop(0, 'rgba(255, 244, 220, .18)');
    corridor.addColorStop(1, 'rgba(40, 30, 22, .62)');
    ctx.fillStyle = corridor;
    ctx.fillRect(1390, 1950, 170, 90);

    fillRR(ctx, 1370, 1790, 220, 150, 8, '#c98f74', '#b37a60', 2);
    ctx.strokeStyle = 'rgba(255, 246, 230, .32)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.moveTo(1382 + i * 26, 1800);
      ctx.lineTo(1382 + i * 26, 1930);
      ctx.stroke();
    }

    // 门洞与门槛
    DOORS.forEach(function (door) {
      if (door.axis === 'v') {
        ctx.fillStyle = '#c9ac86';
        ctx.fillRect(door.planeX - 19, door.gap.a, 38, door.gap.b - door.gap.a);
        ctx.strokeStyle = 'rgba(120, 90, 60, .3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(door.planeX, door.gap.a);
        ctx.lineTo(door.planeX, door.gap.b);
        ctx.stroke();
        // 门框
        fillRR(ctx, door.planeX - 24, door.gap.a - 12, 48, 12, 3, '#d9c6a9', '#c7b294', 1.5);
        fillRR(ctx, door.planeX - 24, door.gap.b, 48, 12, 3, '#d9c6a9', '#c7b294', 1.5);
      } else {
        ctx.fillStyle = '#c9ac86';
        ctx.fillRect(door.gap.a, door.planeY - 19, door.gap.b - door.gap.a, 38);
        ctx.strokeStyle = 'rgba(120, 90, 60, .3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(door.gap.a, door.planeY);
        ctx.lineTo(door.gap.b, door.planeY);
        ctx.stroke();
        fillRR(ctx, door.gap.a - 12, door.planeY - 24, 12, 48, 3, '#d9c6a9', '#c7b294', 1.5);
        fillRR(ctx, door.gap.b, door.planeY - 24, 12, 48, 3, '#d9c6a9', '#c7b294', 1.5);
      }
    });

    // 房间标识（地面浅色文字）
    function roomLabel(text, x, y) {
      ctx.save();
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = '#6b5337';
      ctx.font = '700 22px "Avenir Next", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x, y);
      ctx.restore();
    }
    roomLabel('BEDROOM', 700, 860);
    roomLabel('LIVING ROOM', 1518, 1160);
    roomLabel('KITCHEN', 640, 1870);
    roomLabel('BATHROOM', 2400, 1600);
    roomLabel("EMMA'S ROOM", 2620, 900);

    // 边缘压暗
    const edge = ctx.createLinearGradient(0, H - 80, 0, H);
    edge.addColorStop(0, 'rgba(60, 40, 22, 0)');
    edge.addColorStop(1, 'rgba(60, 40, 22, .28)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, H - 80, W, 80);

    return canvas;
  }

  /* ---------- 区域判断 ---------- */
  function roomAt(x, y) {
    for (let i = 0; i < ROOMS.length; i++) {
      const room = ROOMS[i];
      if (x >= room.x1 && x <= room.x2 && y >= room.y1 && y <= room.y2) return room;
    }
    return ROOMS[ROOMS.length - 1];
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
    while (heap.length && guard++ < 30000) {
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
    { id: 'bed', label: '查看床铺', x: 240, y: 370, r: 120, inspect: '床垫 mattress 有点软。先把箱子收好，晚上才能睡个安稳觉。' },
    { id: 'wardrobe', label: '查看衣柜', x: 240, y: 707, r: 105, inspect: '衣柜 wardrobe 里还空着一半，正好能放下你的外套。' },
    { id: 'bookshelf', label: '查看书架', x: 580, y: 165, r: 105, inspect: '书架上堆着上学期的教材，期末前得好好 revise 一遍。' },
    { id: 'desk', label: '书桌 · 专注模式', x: 930, y: 175, r: 110, noAuto: true, inspect: '桌上摊着没写完的 draft，台灯还亮着，deadline 快到了。' },
    { id: 'plant', label: '查看绿植', x: 1060, y: 780, r: 90, inspect: '窗边的绿植需要一点 moisture，叶子已经有点卷了。' },
    { id: 'plant-living', label: '查看绿植', x: 1765, y: 160, r: 90, inspect: '客厅的这盆绿植也需要一点 moisture。' },
    { id: 'plant-emma', label: '查看绿植', x: 2850, y: 750, r: 90, inspect: 'Emma 房间的绿植叶子也有点发蔫了。' },
    { id: 'kettle', label: '拿起浇水壶', x: 1440, y: 440, r: 75, inspect: '浇水壶 watering can 就放在客厅茶几上。' },
    { id: 'fridge', label: '查看冰箱', x: 170, y: 1225, r: 110, inspect: '冰箱里只剩一点牛奶和鸡蛋，得买些 nutritious 的食材。' },
    { id: 'counter', label: '查看厨房台面', x: 400, y: 1062, r: 110, inspect: '台面上还留着昨晚的 pasta，水槽里泡着一只杯子。' },
    {
      id: 'kitchen-table',
      label: function () {
        var d = window.DormTalk && window.DormTalk.getDish ? window.DormTalk.getDish() : null;
        return d && d.id && d.stage === 'kitchen' ? '端起做好的菜' : '厨房 · 做饭';
      },
      x: 570, y: 1415, r: 130, reach: 84, furnitureId: 'kitchen-island',
      inspect: '厨房岛台，可以用物品栏里的食材做点吃的。'
    },
    { id: 'sofa', label: '查看沙发', x: 1465, y: 200, r: 130, inspect: '客厅的沙发 sofa 很软，周末可以窝在这里看一整天剧。' },
    { id: 'tv', label: '查看电视', x: 1470, y: 745, r: 110, inspect: '电视还停在上次的频道，遥控器就放在茶几上。' },
    {
      id: 'dining',
      label: function () {
        var d = window.DormTalk && window.DormTalk.getDish ? window.DormTalk.getDish() : null;
        if (d && d.id && d.stage === 'carried') return '把菜放到餐桌上';
        if (d && d.id && d.stage === 'dining') return '餐桌 · 开饭';
        return '查看餐桌';
      },
      x: 1490, y: 1405, r: 115, reach: 74, furnitureId: 'dining-table',
      inspect: '餐桌上摊着外卖菜单，晚上可以约 Emma 一起点餐。'
    },
    { id: 'bathtub', label: '查看浴缸', x: 2080, y: 1120, r: 125, inspect: '浴缸 bathtub 擦得很干净，热水要等一会儿才来。' },
    { id: 'washer', label: '查看洗衣机', x: 1960, y: 1760, r: 100, inspect: '洗衣机里还转着上一桶衣服，得记得一会儿来晾。' }
  ];

  window.DORM_WORLD = {
    W: W,
    H: H,
    FLOOR: FLOOR,
    SPAWN: SPAWN,
    ENTRANCE_SPAWN: ENTRANCE_SPAWN,
    EMMA: EMMA,
    ROOMS: ROOMS,
    WALLS: WALLS,
    DOORS: DOORS,
    OBSTACLES: OBSTACLES,
    FURNITURE: FURNITURE,
    PROPS: PROPS,
    roomAt: roomAt,
    buildBase: buildBase,
    findPath: findPath,
    drawDish: drawDishIcon,
    isWalkable: function (x, y) { return !pointBlocked(x, y, RADIUS); }
  };
})();
