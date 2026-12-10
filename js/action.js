/* 2D 横版动作：原生 Canvas + 固定步长物理
 * 移动、跳跃、重力、落地检测、平台碰撞、镜头跟随与场景绘制。
 */
(function () {
  const canvas = document.getElementById('actionCanvas');
  const ctx = canvas.getContext('2d');

  const WORLD = { w: 2800, h: 820, floorY: 690 };
  const PLAYER_W = 44;
  const PLAYER_H = 96;
  const SPAWN = { x: 620, y: WORLD.floorY - PLAYER_H };

  const GRAVITY = 2300;
  const MOVE_SPEED = 330;
  const JUMP_SPEED = 860;
  const MAX_FALL = 1500;
  const STEP = 1 / 120;

  const SOLIDS = [
    { id: 'floor', x: 0, y: 690, w: 2800, h: 130 },
    { id: 'leftWall', x: 0, y: 0, w: 24, h: 690 },
    { id: 'rightWall', x: 2776, y: 0, w: 24, h: 690 },
    { id: 'bed', x: 160, y: 576, w: 400, h: 114 },
    { id: 'chair', x: 1460, y: 622, w: 96, h: 68 },
    { id: 'desk', x: 1600, y: 540, w: 380, h: 150 },
    { id: 'box1', x: 980, y: 642, w: 78, h: 48 },
    { id: 'box2', x: 1072, y: 612, w: 82, h: 78 },
    { id: 'fridge', x: 2180, y: 560, w: 124, h: 130 }
  ];

  const PALETTES = {
    female: {
      hoodie: '#8fa99a',
      hoodieDark: '#7b9585',
      jeans: '#5e7280',
      shoe: '#39434c',
      skin: '#f1c7a5',
      hair: '#5b4436',
      style: 'long'
    },
    male: {
      hoodie: '#7d99b5',
      hoodieDark: '#6a869f',
      jeans: '#4f6577',
      shoe: '#39434c',
      skin: '#f0c6a4',
      hair: '#3c352d',
      style: 'short'
    }
  };

  const player = {
    x: SPAWN.x,
    y: SPAWN.y,
    w: PLAYER_W,
    h: PLAYER_H,
    vx: 0,
    vy: 0,
    grounded: true,
    facing: 1,
    walk: 0,
    coyote: 0.1,
    jumpBuffer: 0,
    jumpCut: false,
    squash: 0,
    runDust: 0,
    animTime: 0,
    gender: 'male',
    appearance: null,
    palette: PALETTES.male
  };

  const input = { left: false, right: false, jump: false };
  const particles = [];

  let camX = 0;
  let camY = 0;
  let camYTarget = 0;
  let zoom = 1;
  let zoomTarget = 1;
  let viewW = 0;
  let viewH = 0;
  let scale = 1;
  let dpr = 1;
  let time = 0;
  let lastTime = 0;
  let accumulator = 0;
  let paused = false;

  /* 书桌交互模式：free 自由 / goto 走向书桌 / closeup 书桌特写 / sitting 桌面视角 */
  const DESK_SIT_X = 1426;
  const CLOSEUP_FOCUS_X = 1700;
  const CLOSEUP_MIN_X = 1250;
  const CLOSEUP_MAX_X = 1560;
  let playerMode = 'free';
  let gotoTargetX = 0;

  /* 屋内小彩蛋：窗帘开关 / 床上打盹 */
  let curtains = true;
  let napTimer = 0;
  let napped = false;
  let hudOverride = '';
  let hudOverrideUntil = 0;

  /* ---------- 工具 ---------- */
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

  function fillRR(x, y, w, h, r, fill, stroke, lw) {
    rr(x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
  }

  function circle(x, y, r, fill, stroke, lw) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function aabb(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  const solidById = {};
  SOLIDS.forEach(function (s) { solidById[s.id] = s; });

  /* ---------- 画面尺寸 ---------- */
  function resize() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    canvas.style.width = viewW + 'px';
    canvas.style.height = viewH + 'px';
    scale = viewH / WORLD.h;
    if (viewW / scale > WORLD.w) scale = viewW / WORLD.w;
    clampCamera();
    snapCamera();
  }

  function viewScale() {
    return scale * zoom;
  }

  function WorldVisWidth() {
    return viewW / viewScale();
  }

  function WorldVisHeight() {
    return viewH / viewScale();
  }

  function cameraTarget() {
    const vis = WorldVisWidth();
    let cx;
    if (playerMode === 'closeup' || playerMode === 'sitting') {
      cx = CLOSEUP_FOCUS_X - vis / 2;
    } else {
      cx = player.x + player.w / 2 - vis / 2;
    }
    return clamp(cx, 0, Math.max(0, WORLD.w - vis));
  }

  function clampCamera() {
    const vis = WorldVisWidth();
    const max = Math.max(0, WORLD.w - vis);
    camX = clamp(camX, 0, max);
  }

  function snapCamera() {
    camX = cameraTarget();
    const visH = WorldVisHeight();
    camY = Math.max(0, WORLD.h - visH);
  }

  /* ---------- 输入 ---------- */
  const LEFT_KEYS = ['ArrowLeft', 'KeyA'];
  const RIGHT_KEYS = ['ArrowRight', 'KeyD'];
  const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];

  function pressKey(code) {
    if (paused) return;

    if (LEFT_KEYS.indexOf(code) !== -1) input.left = true;
    else if (RIGHT_KEYS.indexOf(code) !== -1) input.right = true;
    else if (JUMP_KEYS.indexOf(code) !== -1) {
      input.jump = true;
      player.jumpBuffer = 0.13;
    } else if (code === 'KeyR') {
      reset();
    } else if (code === 'Escape') {
      if (playerMode === 'sitting') standUp();
      else if (playerMode === 'closeup') leaveDesk();
    }
  }

  function releaseKey(code) {
    if (LEFT_KEYS.indexOf(code) !== -1) input.left = false;
    else if (RIGHT_KEYS.indexOf(code) !== -1) input.right = false;
    else if (JUMP_KEYS.indexOf(code) !== -1) input.jump = false;
  }

  function setupKeyboard() {
    window.addEventListener('keydown', function (event) {
      if (LEFT_KEYS.indexOf(event.code) !== -1 ||
          RIGHT_KEYS.indexOf(event.code) !== -1 ||
          JUMP_KEYS.indexOf(event.code) !== -1 ||
          event.code === 'KeyR') {
        event.preventDefault();
      }
      if (event.repeat) return;
      pressKey(event.code);
    });

    window.addEventListener('keyup', function (event) {
      releaseKey(event.code);
    });

    window.addEventListener('blur', function () {
      input.left = false;
      input.right = false;
      input.jump = false;
      document.querySelectorAll('.touch-controls button').forEach(function (b) {
        b.classList.remove('active');
      });
    });
  }

  function setupTouch() {
    const buttons = document.querySelectorAll('.touch-controls button');
    Array.prototype.forEach.call(buttons, function (button) {
      const key = button.getAttribute('data-key');

      function down(event) {
        event.preventDefault();
        if (paused) return;
        button.classList.add('active');

        if (key === 'left') input.left = true;
        else if (key === 'right') input.right = true;
        else if (key === 'jump') {
          input.jump = true;
          player.jumpBuffer = 0.13;
        }
      }

      function up(event) {
        if (event) event.preventDefault();
        button.classList.remove('active');
        if (key === 'left') input.left = false;
        else if (key === 'right') input.right = false;
        else if (key === 'jump') input.jump = false;
      }

      button.addEventListener('pointerdown', down);
      button.addEventListener('pointerup', up);
      button.addEventListener('pointercancel', up);
      button.addEventListener('pointerleave', function (event) {
        if (event.buttons === 0) up(event);
      });
    });
  }

  function reset() {
    player.x = SPAWN.x;
    player.y = SPAWN.y;
    player.vx = 0;
    player.vy = 0;
    player.grounded = true;
    player.facing = 1;
    player.walk = 0;
    player.coyote = 0.1;
    player.jumpBuffer = 0;
    player.jumpCut = false;
    player.squash = 0;
    particles.length = 0;
    playerMode = 'free';
    gotoTargetX = 0;
    zoomTarget = 1;
    updateDeskHud();
    snapCamera();
  }

  /* ---------- 书桌交互 ---------- */
  const deskHudEl = document.getElementById('deskHud');
  const deskHudTextEl = document.getElementById('deskHudText');
  const deskHudBtnEl = document.getElementById('deskHudBtn');

  function updateDeskHud() {
    if (!deskHudEl) return;
    if (hudOverride && performance.now() < hudOverrideUntil) return;
    if (playerMode === 'free') {
      deskHudEl.hidden = true;
      return;
    }
    deskHudEl.hidden = false;
    if (playerMode === 'goto') {
      deskHudTextEl.textContent = '走向书桌…（被箱子挡住会自动跳过去）';
      deskHudBtnEl.hidden = true;
    } else if (playerMode === 'closeup') {
      deskHudTextEl.textContent = '书桌特写 · ←→ 移动 · 空格跳跃 · 点击椅子坐下';
      deskHudBtnEl.textContent = '离开书桌';
      deskHudBtnEl.hidden = false;
    } else if (playerMode === 'sitting') {
      deskHudTextEl.textContent = '桌面视角 · 点「起身」回到特写，或按 Esc';
      deskHudBtnEl.textContent = '起身';
      deskHudBtnEl.hidden = false;
    }
  }

  function flashHud(text, seconds) {
    if (!deskHudEl || !deskHudTextEl) return;
    hudOverride = text;
    hudOverrideUntil = performance.now() + seconds * 1000;
    deskHudEl.hidden = false;
    deskHudTextEl.textContent = text;
    if (deskHudBtnEl) deskHudBtnEl.hidden = true;
  }

  function startGoToDesk() {
    if (playerMode !== 'free') return;
    playerMode = 'goto';
    gotoTargetX = DESK_SIT_X - player.w / 2;
    player.facing = 1;
    input.left = false;
    input.right = false;
    updateDeskHud();
  }


  function enterCloseup() {
    playerMode = 'closeup';
    // 可视宽度约 680 世界像素；窄屏时降低放大倍数
    zoomTarget = clamp(viewW / (scale * 680), 1.3, 2.4);
    player.vx = 0;
    input.left = false;
    input.right = false;
    input.jump = false;
    updateDeskHud();
  }

  function leaveDesk() {
    if (playerMode !== 'closeup') return;
    playerMode = 'free';
    zoomTarget = 1;
    updateDeskHud();
  }

  function sitDown() {
    if (playerMode !== 'closeup') return;
    const chair = solidById.chair;
    player.x = chair.x + 14;
    player.y = chair.y - player.h;
    player.vx = 0;
    player.vy = 0;
    player.grounded = true;
    player.facing = 1;
    playerMode = 'sitting';
    input.left = false;
    input.right = false;
    input.jump = false;
    updateDeskHud();
  }

  function standUp() {
    if (playerMode !== 'sitting') return;
    playerMode = 'closeup';
    updateDeskHud();
  }

  function setupDeskInteract() {
    // 悬停可交互物时光标变手型，提示可点击
    canvas.addEventListener('mousemove', function (event) {
      if (paused) return;
      const rect = canvas.getBoundingClientRect();
      const wx = (event.clientX - rect.left) / viewScale() + camX;
      const wy = (event.clientY - rect.top) / viewScale() + camY;
      const desk = solidById.desk;
      const chair = solidById.chair;
      let hover = false;

      if (playerMode === 'free') {
        hover = wx >= desk.x - 40 && wx <= desk.x + desk.w + 60 && wy >= 420 && wy <= 700;
      } else if (playerMode === 'closeup') {
        hover = wx >= chair.x - 30 && wx <= chair.x + chair.w + 30 && wy >= 520 && wy <= 700;
      }
      canvas.style.cursor = hover ? 'pointer' : '';
    });

    canvas.addEventListener('click', function (event) {
      if (paused) return;
      const rect = canvas.getBoundingClientRect();
      const wx = (event.clientX - rect.left) / viewScale() + camX;
      const wy = (event.clientY - rect.top) / viewScale() + camY;
      const desk = solidById.desk;
      const chair = solidById.chair;


      if (playerMode === 'free') {
        // 点击书桌（含台灯/电脑上方区域，留出容差）
        if (wx >= desk.x - 40 && wx <= desk.x + desk.w + 60 && wy >= 420 && wy <= 700) {
          startGoToDesk();
          return;
        }
        // 点击窗户 → 开关窗帘
        if (wx >= 1120 && wx <= 1500 && wy >= 60 && wy <= 430) {
          curtains = !curtains;
          flashHud(curtains ? '拉开窗帘，阳光洒进屋里。' : '拉上窗帘，光线暗了些。', 3);
          return;
        }
        // 点击地毯 → 拉伸小彩蛋
        if (wx >= 740 && wx <= 1780 && wy >= 650 && wy <= 770) {
          flashHud('在地毯上压压腿、拉伸一下——深呼吸，今天也要开口说英语。', 3);
          return;
        }
      } else if (playerMode === 'closeup') {
        // 点击椅子坐下（含靠背与座位容差）
        if (wx >= chair.x - 30 && wx <= chair.x + chair.w + 30 && wy >= 520 && wy <= 700) {
          sitDown();
        }
      }
    });

    if (deskHudBtnEl) {
      deskHudBtnEl.addEventListener('click', function () {
        if (playerMode === 'closeup') leaveDesk();
        else if (playerMode === 'sitting') standUp();
      });
    }
    updateDeskHud();
  }

  /* ---------- 外部状态接口 ---------- */
  function applyAppearance(raw) {
    const base = PALETTES[player.gender];
    const App = window.DormAppearance;
    if (!App) {
      player.appearance = null;
      player.palette = base;
      return;
    }
    const app = App.normalize(raw, player.gender);
    const female = player.gender === 'female';
    player.appearance = app;
    player.palette = {
      hoodie: female ? app.bottom : app.hoodie,
      hoodieDark: female ? App.shade(app.bottom, -10) : App.shade(app.hoodie, -12),
      jeans: app.bottom,
      shoe: base.shoe,
      skin: app.skin,
      hair: app.hair,
      style: app.hairStyle,
      accessory: app.accessory,
      skirt: female,
      bottom: app.bottom
    };
  }

  function setGender(gender) {
    if (gender !== 'female' && gender !== 'male') return;
    player.gender = gender;
    applyAppearance(window.DormAppearance ? window.DormAppearance.defaults(gender) : null);
  }

  function setAppearance(appearance) {
    applyAppearance(appearance);
  }

  function setPaused(value) {
    paused = !!value;
    if (paused) {
      input.left = false;
      input.right = false;
      input.jump = false;
      player.jumpBuffer = 0;
      document.querySelectorAll('.touch-controls button').forEach(function (b) {
        b.classList.remove('active');
      });
    }
  }

  function isPaused() {
    return paused;
  }

  function getState() {
    return {
      gender: player.gender,
      appearance: player.appearance,
      x: Math.round(player.x),
      y: Math.round(player.y),
      scene: 'dorm'
    };
  }

  function applyState(state) {
    if (!state) return;
    setGender(state.gender);
    if (state.appearance) setAppearance(state.appearance);

    let x = Number(state.x);
    let y = Number(state.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      x = SPAWN.x;
      y = SPAWN.y;
    }

    player.x = clamp(x, 24, 2776 - player.w);
    player.y = clamp(y, 0, WORLD.floorY - player.h);
    player.vx = 0;
    player.vy = 0;
    player.grounded = false;
    player.jumpBuffer = 0;
    player.coyote = 0;
    player.jumpCut = false;
    player.squash = 0;
    player.facing = 1;

    for (let i = 0; i < SOLIDS.length; i++) {
      const s = SOLIDS[i];
      if (s.id !== 'floor' && aabb(player, s)) {
        player.x = SPAWN.x;
        player.y = SPAWN.y;
        break;
      }
    }

    snapCamera();
  }

  /* ---------- 物理 ---------- */
  function spawnDust(x, y, count, power) {
    for (let i = 0; i < count; i++) {
      const life = 0.32 + Math.random() * 0.34;
      particles.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y - 2,
        vx: (Math.random() - 0.5) * 90 * power,
        vy: -20 - Math.random() * 60 * power,
        r: 2 + Math.random() * 3,
        life: life,
        maxLife: life
      });
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += 340 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.98;
    }
  }

  function moveX(dt) {
    player.x += player.vx * dt;
    for (let i = 0; i < SOLIDS.length; i++) {
      const s = SOLIDS[i];
      if (!aabb(player, s)) continue;
      if (player.vx > 0) player.x = s.x - player.w;
      else if (player.vx < 0) player.x = s.x + s.w;
      player.vx = 0;
    }
    if (player.x < 24) { player.x = 24; player.vx = 0; }
    if (player.x + player.w > 2776) { player.x = 2776 - player.w; player.vx = 0; }
  }

  function moveY(dt) {
    const impact = player.vy;
    const wasGrounded = player.grounded;
    player.y += player.vy * dt;
    player.grounded = false;

    for (let i = 0; i < SOLIDS.length; i++) {
      const s = SOLIDS[i];
      if (!aabb(player, s)) continue;
      if (player.vy > 0) {
        player.y = s.y - player.h;
        player.vy = 0;
        player.grounded = true;
        if (!wasGrounded && impact > 320) {
          player.squash = 1;
          spawnDust(player.x + player.w / 2, player.y + player.h, 7, 1);
        }
      } else if (player.vy < 0) {
        player.y = s.y + s.h;
        player.vy = 0;
      }
    }
  }

  function update(dt) {
    player.animTime += dt;
    player.squash = Math.max(0, player.squash - dt * 5.5);

    if (playerMode === 'sitting') {
      player.vx = 0;
      player.vy = 0;
      return;
    }

    if (player.grounded) player.coyote = 0.1;
    else player.coyote = Math.max(0, player.coyote - dt);
    player.jumpBuffer = Math.max(0, player.jumpBuffer - dt);

    let dir = 0;
    if (playerMode === 'goto') {
      const dx = gotoTargetX - player.x;
      if (Math.abs(dx) <= 8) {
        enterCloseup();
        return;
      }
      dir = dx > 0 ? 1 : -1;
      player.facing = dir;
    } else {
      if (input.left) dir -= 1;
      if (input.right) dir += 1;
      if (dir) player.facing = dir;
    }

    const targetVx = dir * MOVE_SPEED;
    const accel = player.grounded ? 24 : 11;
    player.vx += (targetVx - player.vx) * Math.min(1, dt * accel);
    if (!dir && Math.abs(player.vx) < 5) player.vx = 0;

    if (player.jumpBuffer > 0 && player.coyote > 0) {
      player.vy = -JUMP_SPEED;
      player.grounded = false;
      player.coyote = 0;
      player.jumpBuffer = 0;
      player.jumpCut = false;
      if (playerMode === 'goto') player.jumpCut = true;
      spawnDust(player.x + player.w / 2, player.y + player.h, 5, 0.7);
    }

    if (!input.jump && player.vy < 0 && !player.jumpCut) {
      player.vy *= 0.54;
      player.jumpCut = true;
    }

    player.vy = Math.min(MAX_FALL, player.vy + GRAVITY * dt);

    moveX(dt);
    moveY(dt);

    // 自动走向书桌时被箱子挡住 → 自动起跳
    if (playerMode === 'goto' && player.grounded && Math.abs(player.vx) < 40) {
      player.jumpBuffer = 0.13;
      player.jumpCut = true;
    }

    // 特写模式下限制在书桌区域附近活动
    if (playerMode === 'closeup') {
      player.x = clamp(player.x, CLOSEUP_MIN_X, CLOSEUP_MAX_X);
    }

    // 屋内彩蛋：床上静立 2 秒 → 打盹
    const bed = solidById.bed;
    const onBedTop = playerMode === 'free' && player.grounded &&
      Math.abs((player.y + player.h) - bed.y) < 2 &&
      player.x + player.w > bed.x + 6 && player.x < bed.x + bed.w - 6;
    if (onBedTop && Math.abs(player.vx) < 5) {
      napTimer += dt;
      if (napTimer > 2 && !napped) {
        napped = true;
        flashHud('Zzz… 在床上打了个盹，梦里全是英文单词。', 3);
      }
    } else {
      napTimer = 0;
      napped = false;
    }

    // 提示条临时文案到期恢复
    if (hudOverride && performance.now() > hudOverrideUntil) {
      hudOverride = '';
      updateDeskHud();
    }

    if (player.grounded && Math.abs(player.vx) > 40) {
      player.walk += dt * Math.abs(player.vx) * 0.032;
      player.runDust -= dt;
      if (player.runDust <= 0) {
        spawnDust(player.x + player.w / 2, player.y + player.h, 1, 0.35);
        player.runDust = 0.16;
      }
    }
  }

  function updateCamera(dt) {
    zoom += (zoomTarget - zoom) * (1 - Math.exp(-6 * dt));
    const target = cameraTarget();
    camX += (target - camX) * (1 - Math.exp(-10 * dt));
    clampCamera();
    camYTarget = Math.max(0, WORLD.h - WorldVisHeight());
    camY += (camYTarget - camY) * (1 - Math.exp(-8 * dt));
    camY = clamp(camY, 0, Math.max(0, WORLD.h - WorldVisHeight()));
  }

  function surfaceBelow() {
    let surface = WORLD.floorY;
    for (let i = 0; i < SOLIDS.length; i++) {
      const s = SOLIDS[i];
      if (s.id === 'floor' || s.id === 'leftWall' || s.id === 'rightWall') continue;
      const overlapX = player.x + player.w - 10 > s.x && player.x + 10 < s.x + s.w;
      if (overlapX && s.y >= player.y + player.h - 2 && s.y < surface) surface = s.y;
    }
    return surface;
  }

  /* ---------- 绘制 ---------- */
  function drawWall() {
    const g = ctx.createLinearGradient(0, 0, 0, 690);
    g.addColorStop(0, '#fbf6ec');
    g.addColorStop(0.72, '#f1e6d6');
    g.addColorStop(1, '#e8dac4');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, WORLD.w, 690);

    ctx.strokeStyle = 'rgba(180, 150, 110, .12)';
    ctx.lineWidth = 2;
    for (let x = 0; x < WORLD.w; x += 240) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 690);
      ctx.stroke();
    }

    // 踢脚线
    ctx.fillStyle = '#e2d2b9';
    ctx.fillRect(0, 668, WORLD.w, 22);
    ctx.fillStyle = '#d5c2a6';
    ctx.fillRect(0, 668, WORLD.w, 5);
  }

  function drawWindow() {
    const x = 1150;
    const y = 100;
    const w = 320;
    const h = 240;

    ctx.save();
    ctx.shadowColor = 'rgba(90, 60, 30, .18)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    fillRR(x - 14, y - 14, w + 28, h + 28, 6, '#fbf5ea', '#cdbca4', 3);
    ctx.restore();

    const sky = ctx.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, '#cfe6f3');
    sky.addColorStop(1, '#eef8fb');
    ctx.fillStyle = sky;
    ctx.fillRect(x, y, w, h);

    // 窗外建筑，轻微视差
    const shift = (camX * 0.03) % 80;
    ctx.fillStyle = '#b9ced7';
    ctx.fillRect(x + 18 - shift, y + 120, 52, 120);
    ctx.fillRect(x + 78 - shift, y + 92, 38, 148);
    ctx.fillRect(x + 124 - shift, y + 136, 48, 104);
    ctx.fillRect(x + 208 - shift, y + 104, 44, 136);
    ctx.fillRect(x + 258 - shift, y + 130, 46, 110);
    ctx.fillStyle = 'rgba(234, 244, 247, .8)';
    for (let bx = 0; bx < 5; bx++) {
      for (let by = 0; by < 4; by++) {
        ctx.fillRect(x + 26 + bx * 46 - shift, y + 132 + by * 22, 7, 8);
      }
    }

    ctx.fillStyle = 'rgba(255, 227, 161, .95)';
    ctx.beginPath();
    ctx.arc(x + 262, y + 44, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, .9)';
    ctx.beginPath();
    ctx.ellipse(x + 96, y + 46, 24, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 118, y + 41, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8f2e7';
    ctx.fillRect(x + w / 2 - 4, y, 8, h);
    ctx.fillRect(x, y + h / 2 - 4, w, 8);

    // 窗台
    ctx.fillStyle = '#e9dcc8';
    ctx.fillRect(x - 26, y + h, w + 52, 14);
    ctx.strokeStyle = '#d4c3aa';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 26, y + h, w + 52, 14);

    // 窗帘
    ctx.fillStyle = '#f0e3d1';
    ctx.strokeStyle = '#ddcbb0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 34, y - 10);
    ctx.lineTo(x + 22, y - 10);
    ctx.quadraticCurveTo(x - 10, y + 120, x + 26, y + h + 14);
    ctx.quadraticCurveTo(x - 14, y + h + 20, x - 34, y + h + 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + w + 34, y - 10);
    ctx.lineTo(x + w - 22, y - 10);
    ctx.quadraticCurveTo(x + w + 10, y + 120, x + w - 26, y + h + 14);
    ctx.quadraticCurveTo(x + w + 14, y + h + 20, x + w + 34, y + h + 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function drawWallDecor() {
    // 挂画
    fillRR(880, 170, 124, 80, 4, '#fffaf0', '#d8c7ae', 2);
    ctx.fillStyle = '#d98d68';
    ctx.beginPath();
    ctx.arc(916, 204, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8fb39a';
    ctx.beginPath();
    ctx.moveTo(934, 236);
    ctx.quadraticCurveTo(972, 190, 1000, 226);
    ctx.lineTo(1000, 236);
    ctx.closePath();
    ctx.fill();

    fillRR(1760, 160, 110, 70, 4, '#fffaf0', '#d8c7ae', 2);
    ctx.fillStyle = '#7f9c86';
    ctx.beginPath();
    ctx.arc(1800, 192, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0b25f';
    ctx.beginPath();
    ctx.moveTo(1820, 212);
    ctx.lineTo(1846, 184);
    ctx.lineTo(1858, 212);
    ctx.closePath();
    ctx.fill();

    // 挂钟
    circle(2260, 192, 28, '#fffaf0', '#cdbca4', 3);
    ctx.strokeStyle = '#8a7a66';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(2260, 192);
    ctx.lineTo(2260, 176);
    ctx.moveTo(2260, 192);
    ctx.lineTo(2272, 199);
    ctx.stroke();

    // 串灯
    ctx.strokeStyle = 'rgba(160, 140, 110, .5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(60, 58);
    ctx.quadraticCurveTo(700, 108, 1400, 54);
    ctx.quadraticCurveTo(2100, 100, 2740, 52);
    ctx.stroke();
    for (let i = 0; i < 14; i++) {
      const lx = 120 + i * 190;
      const ly = 62 + Math.sin(i * 0.9) * 12 + 14;
      circle(lx, ly, 5, i % 3 === 0 ? '#e0b25f' : '#f7dfa8');
      ctx.fillStyle = 'rgba(255, 220, 150, .14)';
      ctx.beginPath();
      ctx.arc(lx, ly, 13, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBackFurniture() {
    // 衣柜
    const wx = 50;
    const wy = 300;
    const ww = 180;
    const wh = 390;
    ctx.fillStyle = 'rgba(58, 38, 20, .16)';
    ctx.beginPath();
    ctx.ellipse(wx + ww / 2, 690, ww * 0.5, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    fillRR(wx, wy, ww, wh, 6, '#dcc5a6', '#bda17f', 2);
    fillRR(wx + 12, wy + 14, ww - 24, wh - 26, 4, '#e8d3b6', '#c9b08f', 1.5);
    ctx.strokeStyle = '#c4a57e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wx + ww / 2, wy + 16);
    ctx.lineTo(wx + ww / 2, wy + wh - 14);
    ctx.stroke();
    circle(wx + ww / 2 - 10, wy + wh / 2, 4, '#8a6a48');
    circle(wx + ww / 2 + 10, wy + wh / 2, 4, '#8a6a48');

    // 书架
    const bx = 770;
    const by = 390;
    const bw = 120;
    const bh = 300;
    ctx.fillStyle = 'rgba(58, 38, 20, .14)';
    ctx.beginPath();
    ctx.ellipse(bx + bw / 2, 690, bw * 0.48, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9a67c';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#f3e6d2';
    ctx.fillRect(bx + 8, by + 8, bw - 16, bh - 16);
    ctx.strokeStyle = '#c9ad8a';
    ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(bx + 8, by + i * 74);
      ctx.lineTo(bx + bw - 8, by + i * 74);
      ctx.stroke();
    }
    const colors = ['#c06a4c', '#7f9c86', '#e0b25f', '#7d99b5', '#c8a67c'];
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = colors[(row + i) % colors.length];
        const bxx = bx + 14 + i * 16;
        const bhh = 44 - ((row * 3 + i * 5) % 12);
        ctx.fillRect(bxx, by + 18 + row * 74 + (58 - bhh), 10, bhh);
      }
    }
  }

  function drawFloor() {
    const g = ctx.createLinearGradient(0, 690, 0, 820);
    g.addColorStop(0, '#d9b98c');
    g.addColorStop(1, '#c49d70');
    ctx.fillStyle = g;
    ctx.fillRect(0, 690, WORLD.w, 130);

    ctx.strokeStyle = 'rgba(128, 90, 52, .22)';
    ctx.lineWidth = 2;
    for (let y = 720; y < 820; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WORLD.w, y);
      ctx.stroke();
    }
    for (let x = 0; x < WORLD.w; x += 220) {
      ctx.strokeStyle = 'rgba(128, 90, 52, .12)';
      ctx.beginPath();
      ctx.moveTo(x, 690);
      ctx.lineTo(x + 30, 820);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 245, 225, .18)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 28; i++) {
      const gx = (i * 97) % WORLD.w;
      const gy = 700 + (i * 53) % 110;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + 60, gy + 3, gx + 130, gy - 2);
      ctx.stroke();
    }
  }

  function drawRug() {
    const x = 760;
    const y = 700;
    const w = 1000;
    const h = 40;
    ctx.fillStyle = 'rgba(58, 38, 20, .12)';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h + 2, w * 0.5, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    fillRR(x, y, w, h, 18, '#d8a184', '#c48f72', 2);
    fillRR(x + 10, y + 8, w - 20, h - 16, 12, '#e2b394');
    ctx.strokeStyle = 'rgba(160, 102, 78, .18)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 22; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 26 + i * 44, y + 8);
      ctx.lineTo(x + 58 + i * 44, y + h - 8);
      ctx.stroke();
    }
  }

  function drawDoor() {
    const x = 2588;
    const y = 400;
    const w = 146;
    const h = 290;

    fillRR(x - 8, y - 8, w + 16, h + 10, 4, '#b18f66', '#96764f', 3);
    fillRR(x + 4, y + 4, w - 8, h - 4, 3, '#c9a67c', '#a9865f', 2);
    ctx.strokeStyle = 'rgba(140, 105, 68, .7)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 22, y + 28, w - 44, 100);
    ctx.strokeRect(x + 22, y + 156, w - 44, 100);
    circle(x + w - 26, y + h / 2, 5, '#8a6a48');

    // 门牌
    fillRR(x + 10, y - 58, w - 20, 34, 8, 'rgba(51, 45, 38, .88)');
    ctx.fillStyle = '#fff8ec';
    ctx.font = '600 10px "Avenir Next", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CAMPUS · 待开发', x + w / 2, y - 41);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    // 门口光影
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, 'rgba(255, 240, 200, .14)');
    g.addColorStop(1, 'rgba(255, 240, 200, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
  }

  function drawLightBeam() {
    if (!curtains) return;
    const g = ctx.createLinearGradient(0, 340, 0, 690);
    g.addColorStop(0, 'rgba(255, 243, 199, .38)');
    g.addColorStop(0.65, 'rgba(255, 243, 199, .16)');
    g.addColorStop(1, 'rgba(255, 243, 199, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(1200, 340);
    ctx.lineTo(1420, 340);
    ctx.lineTo(1600, 690);
    ctx.lineTo(1080, 690);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 16; i++) {
      const t = (time * 0.18 + i * 0.61) % 1;
      const x = 1180 + ((i * 137) % 360);
      const y = 360 + t * 310;
      ctx.fillStyle = 'rgba(255, 248, 220, ' + (0.28 * (1 - t) + 0.05) + ')';
      ctx.beginPath();
      ctx.arc(x + Math.sin(time + i) * 8, y, 1.6 + (i % 3) * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBed() {
    const b = solidById.bed;
    ctx.fillStyle = 'rgba(58, 38, 20, .18)';
    ctx.beginPath();
    ctx.ellipse(b.x + b.w / 2, 690, b.w * 0.48, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // 床头板
    fillRR(b.x - 10, 450, 34, 240, 8, '#b18f66', '#96764f', 2);
    circle(b.x + 7, 468, 7, '#c8a67c');
    circle(b.x + 7, 676, 7, '#c8a67c');

    // 床架
    fillRR(b.x + 16, 620, b.w - 16, 70, 6, '#c9a67c', '#ad8a60', 2);
    fillRR(b.x + 28, 682, 14, 8, 2, '#a9865f');
    fillRR(b.x + b.w - 42, 682, 14, 8, 2, '#a9865f');

    // 床垫
    fillRR(b.x + 16, 576, b.w - 16, 56, 12, '#fdf8ee', '#e7dbc6', 2);

    // 枕头
    ctx.save();
    ctx.translate(b.x + 34, 560);
    ctx.rotate(-0.04);
    fillRR(0, 0, 70, 30, 12, '#fffdf8', '#e7dbc6', 2);
    ctx.restore();
    ctx.save();
    ctx.translate(b.x + 112, 562);
    ctx.rotate(0.03);
    fillRR(0, 0, 66, 28, 12, '#fffdf8', '#e7dbc6', 2);
    ctx.restore();

    // 被子
    ctx.beginPath();
    ctx.moveTo(b.x + 196, 576);
    ctx.lineTo(b.x + b.w - 16, 576);
    ctx.lineTo(b.x + b.w - 16, 660);
    ctx.quadraticCurveTo(b.x + 320, 676, b.x + 196, 656);
    ctx.closePath();
    ctx.fillStyle = '#97b3a0';
    ctx.fill();
    ctx.strokeStyle = '#82a08c';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(255, 255, 255, .12)';
    ctx.fillRect(b.x + 196, 576, b.w - 212, 26);
    ctx.strokeStyle = 'rgba(90, 120, 100, .3)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(b.x + 220 + i * 34, 584);
      ctx.lineTo(b.x + 220 + i * 34, 664);
      ctx.stroke();
    }
    ctx.restore();

    // 被子折边
    ctx.strokeStyle = 'rgba(255, 255, 255, .55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x + 204, 580);
    ctx.lineTo(b.x + b.w - 24, 580);
    ctx.stroke();
  }

  function drawDesk() {
    const d = solidById.desk;
    ctx.fillStyle = 'rgba(58, 38, 20, .16)';
    ctx.beginPath();
    ctx.ellipse(d.x + d.w / 2, 690, d.w * 0.46, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // 桌腿
    fillRR(d.x + 20, 560, 14, 130, 3, '#b18f66');
    fillRR(d.x + d.w - 34, 560, 14, 130, 3, '#b18f66');
    fillRR(d.x + 26, 626, d.w - 52, 8, 3, '#b18f66');

    // 桌面
    fillRR(d.x, 540, d.w, 22, 4, '#c9a67c', '#ad8a60', 2);
    fillRR(d.x + 6, 544, d.w - 12, 8, 3, '#e0c6a3');

    // 笔记本电脑
    fillRR(d.x + 62, 514, 108, 28, 4, '#4a5862', '#3a464e', 2);
    fillRR(d.x + 68, 480, 96, 36, 3, '#dfe6ea', '#b9c3ca', 2);
    fillRR(d.x + 74, 486, 84, 24, 2, '#7f98a5');
    ctx.strokeStyle = 'rgba(230, 242, 246, .6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(d.x + 80, 492);
    ctx.lineTo(d.x + 104, 492);
    ctx.moveTo(d.x + 80, 499);
    ctx.lineTo(d.x + 130, 499);
    ctx.stroke();
    fillRR(d.x + 54, 520, 124, 22, 3, '#d7dde0', '#b7c1c6', 2);

    // 纸张
    ctx.save();
    ctx.translate(d.x + 196, 488);
    ctx.rotate(0.05);
    ctx.fillStyle = '#fffdf6';
    ctx.fillRect(0, 0, 54, 52);
    ctx.strokeStyle = '#e6dcc9';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0, 0, 54, 52);
    ctx.strokeStyle = 'rgba(150, 130, 100, .35)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(8, 14 + i * 11);
      ctx.lineTo(44, 14 + i * 11);
      ctx.stroke();
    }
    ctx.restore();

    // 咖啡杯
    circle(d.x + 272, 528, 12, '#fffdf8', '#d4c3aa', 2);
    circle(d.x + 272, 528, 7, '#b58f66');

    // 台灯
    const lx = d.x + 336;
    const ly = 500;
    const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 110);
    glow.addColorStop(0, 'rgba(255, 212, 137, .55)');
    glow.addColorStop(1, 'rgba(255, 212, 137, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, 110, 0, Math.PI * 2);
    ctx.fill();
    fillRR(lx - 16, 530, 32, 10, 4, '#7c8b86');
    ctx.strokeStyle = '#7c8b86';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(lx, 528);
    ctx.lineTo(lx, 486);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lx - 24, 486);
    ctx.lineTo(lx + 24, 486);
    ctx.lineTo(lx + 16, 466);
    ctx.lineTo(lx - 16, 466);
    ctx.closePath();
    ctx.fillStyle = '#e0b25f';
    ctx.fill();
    ctx.fillStyle = '#f7dfa8';
    ctx.beginPath();
    ctx.ellipse(lx, 486, 24, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawChair() {
    const c = solidById.chair;
    ctx.fillStyle = 'rgba(58, 38, 20, .14)';
    ctx.beginPath();
    ctx.ellipse(c.x + c.w / 2, 690, c.w * 0.5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    fillRR(c.x + 10, 622, c.w - 20, 18, 6, '#b58f66', '#9d7a54', 2);
    fillRR(c.x + c.w - 26, 540, 18, 84, 7, '#b58f66', '#9d7a54', 2);
    fillRR(c.x + 18, 640, 8, 50, 3, '#a9865f');
    fillRR(c.x + c.w - 30, 640, 8, 50, 3, '#a9865f');
  }

  function drawBoxes() {
    const b1 = solidById.box1;
    fillRR(b1.x, b1.y, b1.w, b1.h, 4, '#c8a273', '#ad875c', 2);
    fillRR(b1.x + 5, b1.y + 5, b1.w - 10, b1.h - 10, 3, '#d9b88c');
    ctx.fillStyle = 'rgba(255, 250, 235, .55)';
    ctx.fillRect(b1.x + b1.w / 2 - 6, b1.y + 4, 12, b1.h - 8);
    ctx.fillStyle = '#b9935f';
    ctx.beginPath();
    ctx.moveTo(b1.x + 2, b1.y + 2);
    ctx.lineTo(b1.x + 28, b1.y - 16);
    ctx.lineTo(b1.x + 38, b1.y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(b1.x + b1.w - 2, b1.y + 2);
    ctx.lineTo(b1.x + b1.w - 28, b1.y - 18);
    ctx.lineTo(b1.x + b1.w - 38, b1.y + 2);
    ctx.closePath();
    ctx.fill();

    const b2 = solidById.box2;
    fillRR(b2.x, b2.y, b2.w, b2.h, 4, '#d0aa7c', '#b18a5f', 2);
    fillRR(b2.x + 5, b2.y + 5, b2.w - 10, b2.h - 10, 3, '#dfc094');
    ctx.fillStyle = 'rgba(255, 250, 235, .55)';
    ctx.fillRect(b2.x + b2.w / 2 - 6, b2.y + 4, 12, b2.h - 8);
    ctx.strokeStyle = 'rgba(150, 110, 70, .45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(b2.x + 8, b2.y + 30);
    ctx.lineTo(b2.x + b2.w - 8, b2.y + 30);
    ctx.stroke();
  }

  function drawFridge() {
    const f = solidById.fridge;
    ctx.fillStyle = 'rgba(58, 38, 20, .14)';
    ctx.beginPath();
    ctx.ellipse(f.x + f.w / 2, 690, f.w * 0.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    fillRR(f.x, f.y, f.w, f.h, 9, '#eef3f1', '#c2cdc8', 2.5);
    fillRR(f.x + 6, f.y + 6, f.w - 12, f.h - 12, 6, '#f9fbfa');
    ctx.strokeStyle = '#d3dcd8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(f.x + 8, f.y + 52);
    ctx.lineTo(f.x + f.w - 8, f.y + 52);
    ctx.stroke();
    fillRR(f.x + 14, f.y + 14, 9, 24, 4, '#aab8b2');
    fillRR(f.x + 14, f.y + 66, 9, 32, 4, '#aab8b2');
    circle(f.x + f.w - 18, f.y + 20, 4, '#8fb39a');
  }

  function drawPlant() {
    const x = 2390;
    const base = 690;
    ctx.fillStyle = 'rgba(58, 38, 20, .16)';
    ctx.beginPath();
    ctx.ellipse(x, base, 42, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    const leaves = [
      [-0.5, -96, 34, -30],
      [0.1, -110, 22, -28],
      [0.8, -92, 32, -22],
      [-1.0, -70, 30, -20],
      [1.1, -62, 26, -18]
    ];
    leaves.forEach(function (leaf, i) {
      ctx.save();
      ctx.translate(x, base - 92);
      ctx.rotate(leaf[0]);
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.quadraticCurveTo(leaf[2] * 0.4, leaf[1] * 0.7, leaf[2], leaf[1]);
      ctx.quadraticCurveTo(leaf[2] * 0.2, leaf[1] * 0.9, 0, 10);
      ctx.fillStyle = i % 2 ? '#7fa287' : '#8fb39a';
      ctx.fill();
      ctx.restore();
    });
    ctx.beginPath();
    ctx.moveTo(x - 30, base - 92);
    ctx.lineTo(x + 30, base - 92);
    ctx.lineTo(x + 22, base - 40);
    ctx.lineTo(x - 22, base - 40);
    ctx.closePath();
    ctx.fillStyle = '#d98d68';
    ctx.fill();
    ctx.fillStyle = '#c17957';
    ctx.fillRect(x - 26, base - 92, 52, 10);
  }

  function drawPlatforms() {
    drawBed();
    drawDesk();
    drawChair();
    drawBoxes();
    drawFridge();
  }

  function drawPlayer() {
    const p = player.palette;
    const feetX = player.x + player.w / 2;
    const feetY = player.y + player.h;
    const surface = surfaceBelow();
    const dist = Math.max(0, feetY - surface);
    const shadowScale = clamp(1 - dist / 520, 0.35, 1);

    ctx.save();
    ctx.globalAlpha = 0.22 * shadowScale;
    ctx.fillStyle = '#2c1d10';
    ctx.beginPath();
    ctx.ellipse(feetX, surface - 2, 25 * shadowScale, 7 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const airborne = !player.grounded;
    const moving = Math.abs(player.vx) > 25;
    const swing = moving && !airborne ? Math.sin(player.walk) : 0;
    const bob = moving && player.grounded ? Math.abs(Math.sin(player.walk)) * 1.6 : Math.sin(player.animTime * 2) * 0.8;

    ctx.save();
    ctx.translate(feetX, feetY - bob);
    ctx.scale(player.facing, 1);

    const squash = player.squash;
    ctx.scale(1 + squash * 0.06, 1 - squash * 0.1);

    // 腿
    const legLift = airborne ? 8 : 0;
    ctx.fillStyle = p.skirt ? p.skin : p.jeans;
    ctx.save();
    ctx.translate(-8, -34);
    ctx.rotate(swing * 0.22);
    rr(0, 0, 12, 32 - legLift, 6);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(6, -34);
    ctx.rotate(-swing * 0.22);
    rr(0, 0, 12, 32 - legLift, 6);
    ctx.fill();
    ctx.restore();

    // 鞋
    ctx.save();
    ctx.translate(-10 + swing * 4, -5);
    fillRR(0, 0, 18, 8, 4, p.shoe);
    ctx.restore();
    ctx.save();
    ctx.translate(3 - swing * 4, -5);
    fillRR(0, 0, 18, 8, 4, p.shoe);
    ctx.restore();

    // 发型后层
    drawHairBack(p);

    // 身体
    if (p.skirt) {
      // 连衣裙上衣
      ctx.fillStyle = p.hoodie;
      rr(-19, -68, 38, 32, 14);
      ctx.fill();
      // 裙摆
      ctx.fillStyle = p.bottom;
      ctx.beginPath();
      ctx.moveTo(-20, -42);
      ctx.lineTo(20, -42);
      ctx.lineTo(26, -19);
      ctx.lineTo(-26, -19);
      ctx.closePath();
      ctx.fill();
      // 腰带
      ctx.fillStyle = p.hoodieDark;
      rr(-20, -44, 40, 5, 2.5);
      ctx.fill();
    } else {
      ctx.fillStyle = p.hoodie;
      rr(-19, -68, 38, 40, 14);
      ctx.fill();
      ctx.fillStyle = p.hoodieDark;
      rr(-11, -46, 22, 13, 6);
      ctx.fill();
    }

    // 手臂
    const armSwing = airborne ? -0.6 : swing * 0.25;
    ctx.save();
    ctx.translate(-21, -62);
    ctx.rotate(-armSwing);
    fillRR(-5, 0, 9, 30, 4, p.hoodieDark);
    ctx.restore();
    ctx.save();
    ctx.translate(18, -62);
    ctx.rotate(armSwing);
    fillRR(-4, 0, 9, 30, 4, p.hoodieDark);
    ctx.restore();

    // 手
    circle(-19, -32 + (airborne ? -8 : swing * 5), 4, p.skin);

    // 头
    ctx.fillStyle = p.skin;
    ctx.fillRect(-5, -74, 10, 8);
    circle(0, -88, 16, p.skin);

    // 头发
    drawHairFront(p);

    // 脸
    ctx.fillStyle = '#3a322c';
    ctx.beginPath();
    ctx.arc(7, -88, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b4695a';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(8, -81, 4, 0.1, Math.PI * 0.9);
    ctx.stroke();
    ctx.fillStyle = 'rgba(235, 156, 134, .45)';
    ctx.beginPath();
    ctx.arc(12, -83, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // 卫衣抽绳
    if (!p.skirt) {
      ctx.strokeStyle = 'rgba(255, 255, 255, .6)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-10, -64);
      ctx.lineTo(-7, -52);
      ctx.stroke();
    }

    // 配饰
    drawAccessory(p);

    ctx.restore();
  }

  /* 侧视发型：后层（长发 / 马尾） */
  function drawHairBack(p) {
    const style = p.style;
    if (style !== 'long' && style !== 'twin' && style !== 'ponytail') return;
    ctx.fillStyle = p.hair;
    if (style === 'long') {
      rr(-23, -94, 46, 66, 20);
      ctx.fill();
    } else if (style === 'twin') {
      rr(-24, -96, 9, 44, 4.5);
      ctx.fill();
      rr(15, -96, 9, 44, 4.5);
      ctx.fill();
    } else {
      rr(-25, -94, 9, 46, 4.5);
      ctx.fill();
    }
  }

  /* 侧视发型：发盖与装饰 */
  function drawHairFront(p) {
    const style = p.style;
    if (style === 'bald') return;
    ctx.fillStyle = p.hair;

    if (style === 'buzz') {
      ctx.beginPath();
      ctx.arc(0, -89, 16.5, Math.PI * 1.05, Math.PI * 1.95);
      ctx.closePath();
      ctx.fill();
      return;
    }

    if (style === 'curly') {
      circle(-14, -99, 6, p.hair);
      circle(-3, -105, 7, p.hair);
      circle(8, -103, 6, p.hair);
      circle(14, -93, 5, p.hair);
      circle(-15, -88, 5, p.hair);
      ctx.beginPath();
      ctx.arc(0, -89, 16.5, Math.PI * 1.02, Math.PI * 2.02);
      ctx.closePath();
      ctx.fill();
      return;
    }

    if (style === 'spiky') {
      ctx.beginPath();
      ctx.arc(0, -89, 16.5, Math.PI * 1.02, Math.PI * 2.02);
      ctx.closePath();
      ctx.fill();
      const spikes = [
        [-14, -101, -12, -113, -5, -103],
        [-4, -104, 0, -117, 6, -104],
        [6, -103, 12, -114, 15, -99]
      ];
      spikes.forEach(function (s) {
        ctx.beginPath();
        ctx.moveTo(s[0], s[1]);
        ctx.lineTo(s[2], s[3]);
        ctx.lineTo(s[4], s[5]);
        ctx.closePath();
        ctx.fill();
      });
      return;
    }

    // 通用发盖
    ctx.beginPath();
    ctx.arc(0, -89, 16.5, Math.PI * 1.02, Math.PI * 2.02);
    ctx.closePath();
    ctx.fill();

    if (style === 'long') {
      ctx.beginPath();
      ctx.ellipse(5, -97, 13, 7, 0.18, 0, Math.PI * 2);
      ctx.fill();
      rr(-20, -90, 7, 38, 3.5);
      ctx.fill();
      rr(13, -90, 7, 38, 3.5);
      ctx.fill();
    } else if (style === 'short') {
      ctx.beginPath();
      ctx.ellipse(6, -97, 12, 7, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-12, -86, 4, 10, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'twin') {
      ctx.beginPath();
      ctx.ellipse(5, -97, 12, 7, 0.2, 0, Math.PI * 2);
      ctx.fill();
      circle(-19, -92, 3.5, '#c9674f');
      circle(14, -92, 3.5, '#c9674f');
    } else if (style === 'ponytail') {
      ctx.beginPath();
      ctx.ellipse(6, -97, 12, 7, 0.18, 0, Math.PI * 2);
      ctx.fill();
      circle(-19, -94, 3.5, '#c9674f');
    } else if (style === 'bun') {
      circle(-2, -108, 8, p.hair);
      ctx.beginPath();
      ctx.ellipse(5, -98, 12, 7, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* 侧视配饰 */
  function drawAccessory(p) {
    if (p.accessory === 'glasses') {
      ctx.strokeStyle = '#2f2a26';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(7, -88, 5.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(12.2, -88);
      ctx.lineTo(16, -88);
      ctx.stroke();
    } else if (p.accessory === 'headphones') {
      ctx.strokeStyle = '#2f2a26';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, -89, 18.5, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      fillRR(-2, -92, 6, 12, 3, '#2f2a26');
      fillRR(-1, -90, 3, 8, 1.5, '#4c8db0');
    } else if (p.accessory === 'hat') {
      ctx.fillStyle = '#b05f42';
      ctx.beginPath();
      ctx.arc(0, -89, 16.8, Math.PI * 1.02, Math.PI * 2.0);
      ctx.closePath();
      ctx.fill();
      fillRR(5, -99, 15, 4, 2, '#964a31');
      fillRR(-14, -104, 20, 4, 2, '#c97b5a');
    }
  }

  function drawParticles() {
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = 'rgba(225, 205, 170, ' + (alpha * 0.7) + ')';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.6 + alpha * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawVignette() {
    ctx.save();
    const g = ctx.createRadialGradient(
      viewW / 2, viewH * 0.46, Math.min(viewW, viewH) * 0.38,
      viewW / 2, viewH * 0.5, Math.max(viewW, viewH) * 0.78
    );
    g.addColorStop(0, 'rgba(25, 16, 8, 0)');
    g.addColorStop(1, 'rgba(25, 16, 8, .34)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, viewW, viewH);

    const top = ctx.createLinearGradient(0, 0, 0, 160);
    top.addColorStop(0, 'rgba(25, 16, 8, .22)');
    top.addColorStop(1, 'rgba(25, 16, 8, 0)');
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, viewW, 160);
    ctx.restore();
  }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, viewW, viewH);

    if (playerMode === 'sitting') {
      drawSittingView();
      drawVignette();
      return;
    }

    ctx.fillStyle = '#e9ddca';
    ctx.fillRect(0, 0, viewW, viewH);

    ctx.save();
    ctx.scale(viewScale(), viewScale());
    ctx.translate(-camX, -camY);

    drawWall();
    drawWindow();
    drawWallDecor();
    drawBackFurniture();
    drawFloor();
    drawRug();
    drawDoor();
    drawLightBeam();
    drawPlatforms();
    drawParticles();
    drawPlayer();
    drawPlant();

    ctx.restore();

    drawVignette();
  }

  /* ---------- 桌面视角（坐在椅子上后）：双手 + 桌上物品 ---------- */
  function drawSittingView() {
    const W = viewW;
    const H = viewH;
    const top = H * 0.42;

    // 背景墙
    let g = ctx.createLinearGradient(0, 0, 0, top);
    g.addColorStop(0, '#fbf6ec');
    g.addColorStop(1, '#f1e6d6');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, top);

    // 墙上窗户一角
    const winX = W * 0.06;
    const winY = H * 0.05;
    fillRR(winX, winY, W * 0.16, top - winY - 10, 8, '#dcebf0', '#c4b79b', 3);
    ctx.strokeStyle = 'rgba(255, 250, 235, .8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(winX + W * 0.08, winY);
    ctx.lineTo(winX + W * 0.08, winY + top - winY - 10);
    ctx.moveTo(winX, winY + (top - winY - 10) / 2);
    ctx.lineTo(winX + W * 0.16, winY + (top - winY - 10) / 2);
    ctx.stroke();

    // 台灯光晕
    const lx = W * 0.85;
    const ly = H * 0.18;
    const glow = ctx.createRadialGradient(lx, ly, 8, lx, ly, W * 0.28);
    glow.addColorStop(0, 'rgba(255, 212, 137, .5)');
    glow.addColorStop(1, 'rgba(255, 212, 137, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, top);

    // 桌面顶面
    g = ctx.createLinearGradient(0, top, 0, H);
    g.addColorStop(0, '#e0c6a3');
    g.addColorStop(1, '#c9a67c');
    ctx.fillStyle = g;
    ctx.fillRect(0, top, W, H - top);
    // 桌沿
    ctx.fillStyle = '#ad8a60';
    ctx.fillRect(0, top - 6, W, 8);
    ctx.fillStyle = 'rgba(255, 250, 235, .35)';
    ctx.fillRect(0, top + 4, W, 2);

    // 笔记本电脑（左）
    const lw = Math.min(340, W * 0.3);
    const lx2 = W * 0.14;
    fillRR(lx2 - 12, top - 24, lw + 24, 22, 6, '#d7dde0', '#b7c1c6', 2);
    fillRR(lx2, top - lw * 0.58, lw, lw * 0.58, 6, '#3a464e', '#2e383f', 3);
    fillRR(lx2 + 10, top - lw * 0.58 + 10, lw - 20, lw * 0.58 - 22, 4, '#7f98a5');
    ctx.strokeStyle = 'rgba(240, 250, 252, .65)';
    ctx.lineWidth = 2;
    const rows = 4;
    for (let i = 0; i < rows; i++) {
      const ry = top - lw * 0.58 + 26 + i * (lw * 0.58 - 40) / rows;
      ctx.beginPath();
      ctx.moveTo(lx2 + 24, ry);
      ctx.lineTo(lx2 + 24 + (lw - 58) * (0.45 + 0.5 * Math.abs(Math.sin(time * 0.6 + i))), ry);
      ctx.stroke();
    }

    // 纸张 + 铅笔（中）
    ctx.save();
    ctx.translate(W * 0.46, top - 6);
    ctx.rotate(-0.04);
    ctx.fillStyle = '#fffdf6';
    ctx.fillRect(0, -110, 130, 108);
    ctx.strokeStyle = '#e6dcc9';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, -110, 130, 108);
    ctx.strokeStyle = 'rgba(150, 130, 100, .4)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(14, -88 + i * 22);
      ctx.lineTo(114, -88 + i * 22);
      ctx.stroke();
    }
    ctx.rotate(0.5);
    fillRR(46, -104, 10, 84, 3, '#e0b25f', '#c79a45', 1.5);
    ctx.restore();

    // 咖啡杯（右）
    const cxp = W * 0.7;
    const cyp = top - 34;
    circle(cxp, cyp, 26, '#fffdf8', '#d4c3aa', 3);
    ctx.fillStyle = '#b58f66';
    ctx.beginPath();
    ctx.ellipse(cxp, cyp - 6, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8dcc8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cxp + 30, cyp - 4, 12, -Math.PI * 0.55, Math.PI * 0.55);
    ctx.stroke();

    // 双手（打字动画）
    drawHand(-1, W, H, top);
    drawHand(1, W, H, top);
  }

  function drawHand(side, W, H, top) {
    const lift = Math.sin(time * 3 + (side > 0 ? 0 : Math.PI)) * 4;
    const armW = Math.min(130, W * 0.1);
    const cx = W / 2 + side * W * 0.17;
    const cy = H * 0.82 + lift;
    const palmR = armW * 0.4;
    const p = player.palette;
    const wristY = cy + palmR * 0.5;

    // 前臂（卫衣袖子）+ 袖口边，从屏幕底部伸到手腕
    fillRR(cx - armW / 2, wristY, armW, H - wristY + 8, armW * 0.24, p.hoodie);
    fillRR(cx - armW / 2, wristY, armW, armW * 0.24, armW * 0.24, p.hoodieDark);

    // 手掌
    circle(cx, cy, palmR, p.skin);
    // 四指（朝向桌面/键盘）
    for (let i = 0; i < 4; i++) {
      circle(cx - palmR * 0.62 + i * palmR * 0.42, cy - palmR * 0.8, palmR * 0.2, p.skin);
    }
    // 拇指
    circle(cx + side * palmR * 0.85, cy - palmR * 0.15, palmR * 0.22, p.skin);
  }

  /* ---------- 主循环 ---------- */
  function frame(now) {
    if (!lastTime) lastTime = now;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    time += dt;

    if (!paused) {
      accumulator += dt;
      let guard = 0;
      while (accumulator >= STEP && guard < 8) {
        update(STEP);
        accumulator -= STEP;
        guard++;
      }
      updateParticles(dt);
    } else {
      accumulator = 0;
    }

    updateCamera(dt);
    render();
    requestAnimationFrame(frame);
  }

  function init() {
    resize();
    setupKeyboard();
    setupTouch();
    setupDeskInteract();
    reset();

    window.addEventListener('resize', resize);

    setTimeout(function () {
      const link = document.querySelector('.mode-link');
      if (link) link.setAttribute('title', '回到六级口语对话模式');
    }, 500);

    requestAnimationFrame(frame);
  }

  // 调试与集成钩子
  window.__actionDemo = {
    player: player,
    input: input,
    solids: SOLIDS,
    reset: reset,
    world: WORLD,
    spawn: SPAWN,
    setPaused: setPaused,
    isPaused: isPaused,
    setGender: setGender,
    setAppearance: setAppearance,
    getState: getState,
    applyState: applyState,
    get mode() { return playerMode; },
    get camX() { return camX; },
    get camY() { return camY; },
    viewScale: viewScale
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
