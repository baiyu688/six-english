/* 俯视宿舍探索引擎：移动、碰撞、镜头、交互、门动画、绘制 */
(function () {
  const W = window.DORM_WORLD;

  function furnitureFor(id) {
    const list = W.FURNITURE || [];
    for (let i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  /* 与横版动作页 js/action.js 的 PALETTES 保持一致 */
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

  class DormGame {
    constructor(canvas, handlers) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.handlers = handlers || {};
      this.base = W.buildBase();

      this.player = {
        x: W.SPAWN.x,
        y: W.SPAWN.y,
        facing: 'up',
        walk: 0,
        moving: false,
        gender: 'male',
        appearance: null,
        palette: PALETTES.male
      };
      this.emma = {
        x: W.EMMA.x,
        y: W.EMMA.y,
        facing: 'down',
        walk: 0,
        moving: false,
        phase: 1.7,
        palette: {
          hoodie: '#c97b5a',
          hoodieDark: '#b86a4b',
          jeans: '#6d8090',
          shoe: '#3f4b56',
          skin: '#f2c9a8',
          hair: '#4a3a30',
          bun: true
        }
      };

      this.emmaPath = null;
      this.emmaArrive = null;
      this.emmaWalkMode = null;
      this.emmaWait = 1.6 + Math.random() * 2;
      this.cam = { x: 0, y: 0 };
      this.washer = { state: 'idle', t: 0, duration: 8 };
      this.keys = new Set();
      this.joystick = { x: 0, y: 0, active: false };
      this.path = [];
      this.pendingTarget = null;
      this.marker = null;
      this.nearTarget = null;
      this.mode = 'explore';
      this.paused = false;
      this.doors = {};
      W.DOORS.forEach((door) => {
        this.doors[door.id] = { angle: 0, open: false, busy: false, anim: null };
      });
      this.room = null;
      this.npcHint = true;
      this.lastTime = 0;
      this.time = 0;
      this.viewW = 0;
      this.viewH = 0;
      this.dpr = 1;
      this.zoom = 0.8;

      this.bindEvents();
      this.resize();
      this.snapCamera();
      this.loop = this.loop.bind(this);
    }

    start() {
      requestAnimationFrame(this.loop);
    }

    /* ---------- 基础 ---------- */
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.viewW = Math.max(1, rect.width);
      this.viewH = Math.max(1, rect.height);
      this.dpr = Math.min(2, window.devicePixelRatio || 1);
      this.zoom = Math.max(0.7, Math.min(0.95, this.viewW / W.W));
      this.canvas.width = Math.round(this.viewW * this.dpr);
      this.canvas.height = Math.round(this.viewH * this.dpr);
      this.clampCamera();
    }

    bindEvents() {
      window.addEventListener('resize', () => this.resize());

      window.addEventListener('keydown', (event) => {
        const tag = event.target && event.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || (event.target && event.target.isContentEditable)) return;
        const key = event.key.toLowerCase();
        if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].indexOf(key) !== -1) {
          if (this.mode === 'explore' && !this.paused) {
            this.keys.add(key);
            event.preventDefault();
          }
        }
        if (key === 'e' && this.mode === 'explore' && !this.paused) {
          this.triggerInteract();
        }
      });

      window.addEventListener('keyup', (event) => {
        this.keys.delete(event.key.toLowerCase());
      });

      window.addEventListener('blur', () => {
        this.keys.clear();
        this.joystick.x = 0;
        this.joystick.y = 0;
        this.joystick.active = false;
        const stick = document.getElementById('stick');
        if (stick) stick.style.transform = '';
      });

      this.canvas.addEventListener('pointerdown', (event) => {
        if (this.mode !== 'explore' || this.paused) return;
        if (event.button !== undefined && event.button !== 0) return;
        const rect = this.canvas.getBoundingClientRect();
        const sx = event.clientX - rect.left;
        const sy = event.clientY - rect.top;
        this.handleClick(sx / this.zoom + this.cam.x, sy / this.zoom + this.cam.y);
      });

      this.bindJoystick();
    }

    bindJoystick() {
      const base = document.getElementById('joystick');
      const stick = document.getElementById('stick');
      if (!base || !stick) return;

      let activeId = null;
      const radius = 40;

      const move = (event) => {
        if (event.pointerId !== activeId) return;
        const rect = base.getBoundingClientRect();
        let dx = event.clientX - (rect.left + rect.width / 2);
        let dy = event.clientY - (rect.top + rect.height / 2);
        const len = Math.hypot(dx, dy);
        const max = radius;
        if (len > max) {
          dx = (dx / len) * max;
          dy = (dy / len) * max;
        }
        isFinite(dx) || (dx = 0);
        this.joystick.x = dx / max;
        this.joystick.y = dy / max;
        this.joystick.active = true;
        stick.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      };

      const end = (event) => {
        if (activeId !== null && event.pointerId !== activeId) return;
        activeId = null;
        this.joystick.x = 0;
        this.joystick.y = 0;
        this.joystick.active = false;
        stick.style.transform = '';
      };

      base.addEventListener('pointerdown', (event) => {
        if (this.mode !== 'explore' || this.paused) return;
        activeId = event.pointerId;
        base.setPointerCapture(event.pointerId);
        move(event);
        event.preventDefault();
      });
      base.addEventListener('pointermove', move);
      base.addEventListener('pointerup', end);
      base.addEventListener('pointercancel', end);
    }

    /* ---------- 模式 ---------- */
    setMode(mode) {
      this.mode = mode;
      this.keys.clear();
      this.joystick.x = 0;
      this.joystick.y = 0;
      this.path = [];
      this.pendingTarget = null;
      this.marker = null;
      const stick = document.getElementById('stick');
      if (stick) stick.style.transform = '';
      if (mode !== 'explore') {
        this.nearTarget = null;
        this.emitPrompt(null);
      } else {
        this.updateNearTarget();
      }
    }

    setPaused(paused) {
      this.paused = paused;
      if (paused) {
        this.emitPrompt(null);
      } else if (this.mode === 'explore') {
        this.updateNearTarget();
      }
    }

    setNpcHint(show) {
      this.npcHint = !!show;
    }

    /* 读取横版开始页选择的性别，保证两个页面人物一致 */
    setGender(gender) {
      if (gender !== 'female' && gender !== 'male') return;
      this.player.gender = gender;
      this.applyAppearance(window.DormAppearance ? window.DormAppearance.defaults(gender) : null);
    }

    /* 应用开始页定制的颜色 / 发型 / 配饰 */
    applyAppearance(raw) {
      const base = PALETTES[this.player.gender];
      const App = window.DormAppearance;
      if (!App) {
        this.player.appearance = null;
        this.player.palette = base;
        return;
      }
      const app = App.normalize(raw, this.player.gender);
      const female = this.player.gender === 'female';
      this.player.appearance = app;
      this.player.palette = {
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

    setAppearance(appearance) {
      this.applyAppearance(appearance);
    }

    emitPrompt(target) {
      if (this.handlers.onPrompt) this.handlers.onPrompt(target);
    }

    /* ---------- 位置与镜头 ---------- */
    snapCamera() {
      const target = this.cameraTarget();
      this.cam.x = target.x - this.viewW / (2 * this.zoom);
      this.cam.y = target.y - this.viewH / (2 * this.zoom);
      this.clampCamera();
    }

    cameraTarget() {
      const visH = this.viewH / this.zoom;
      if (this.mode === 'dialog') {
        return {
          x: (this.player.x + this.emma.x) / 2,
          y: (this.player.y + this.emma.y) / 2 + visH * 0.16
        };
      }
      return { x: this.player.x, y: this.player.y - visH * 0.05 };
    }

    clampCamera() {
      const visW = this.viewW / this.zoom;
      const visH = this.viewH / this.zoom;
      const maxX = W.W - visW;
      const maxY = W.H - visH;
      if (maxX <= 0) this.cam.x = (W.W - visW) / 2;
      else this.cam.x = Math.max(0, Math.min(maxX, this.cam.x));
      if (maxY <= 0) this.cam.y = (W.H - visH) / 2;
      else this.cam.y = Math.max(0, Math.min(maxY, this.cam.y));
    }

    teleport(x, y) {
      this.player.x = x;
      this.player.y = y;
      this.path = [];
      this.pendingTarget = null;
      this.marker = null;
      this.snapCamera();
      this.updateNearTarget();
      this.updateRoom();
    }

    teleportTo(x, y) {
      this.teleport(x, y);
    }

    teleportSpawn() {
      this.teleport(W.SPAWN.x, W.SPAWN.y);
    }

    teleportDoor() {
      this.teleport(W.ENTRANCE_SPAWN.x, W.ENTRANCE_SPAWN.y);
    }

    setJoystick(x, y) {
      this.joystick.x = x;
      this.joystick.y = y;
    }

    /* ---------- 碰撞 ---------- */
    canStand(x, y) {
      if (x < W.FLOOR.x1 + 20 || x > W.FLOOR.x2 - 20) return false;
      if (y < W.FLOOR.y1 + 20 || y > W.FLOOR.y2 - 10) return false;
      for (let i = 0; i < W.OBSTACLES.length; i++) {
        const o = W.OBSTACLES[i];
        if (x + 20 > o.x && x - 20 < o.x + o.w && y + 16 > o.y && y - 16 < o.y + o.h) return false;
      }
      for (let i = 0; i < W.DOORS.length; i++) {
        if (this.doorBlocks(W.DOORS[i], x, y)) return false;
      }
      if (Math.hypot(x - this.emma.x, y - this.emma.y) < 68) return false;
      return true;
    }

    doorBlocks(door, x, y) {
      const st = this.doors[door.id];
      if (!st || st.open || st.angle > 15) return false;
      if (door.axis === 'v') {
        return x + 20 > door.planeX - 9 && x - 20 < door.planeX + 9 &&
          y + 16 > door.gap.a && y - 16 < door.gap.b;
      }
      return y + 16 > door.planeY - 9 && y - 16 < door.planeY + 9 &&
        x + 20 > door.gap.a && x - 20 < door.gap.b;
    }

    updateRoom() {
      const room = W.roomAt(this.player.x, this.player.y);
      if (!room || room.id === this.room) return;
      this.room = room.id;
      if (this.handlers.onRoom) this.handlers.onRoom(room);
    }

    moveWithCollision(dx, dy) {
      if (dx) {
        const nx = this.player.x + dx;
        if (this.canStand(nx, this.player.y)) this.player.x = nx;
      }
      if (dy) {
        const ny = this.player.y + dy;
        if (this.canStand(this.player.x, ny)) this.player.y = ny;
      }
    }

    /* ---------- 更新 ---------- */
    update(dt) {
      if (this.washer && this.washer.state === 'running') {
        this.washer.t += dt;
        if (this.washer.t >= this.washer.duration) {
          this.washer.t = this.washer.duration;
          this.washer.state = 'done';
        }
      }
      if (this.mode === 'explore' && !this.paused) {
        this.updatePlayer(dt);
      } else {
        this.player.moving = false;
      }

      this.updateDoors(dt);
      this.updateEmma(dt);

      if (this.mode === 'dialog') {
        const dx = this.emma.x - this.player.x;
        const dy = this.emma.y - this.player.y;
        this.player.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        this.emma.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'left' : 'right') : (dy > 0 ? 'up' : 'down');
      } else {
        const ddx = this.player.x - this.emma.x;
        const ddy = this.player.y - this.emma.y;
        if (Math.hypot(ddx, ddy) < 230) {
          this.emma.facing = Math.abs(ddx) > Math.abs(ddy) ? (ddx > 0 ? 'right' : 'left') : (ddy > 0 ? 'down' : 'up');
        }
      }

      this.updateCamera(dt);
      if (this.mode === 'explore' && !this.paused) this.updateNearTarget();
      if (this.mode === 'explore' && !this.paused) this.autoOpenDoors(dt);
      this.updateRoom();
    }

    /* ---------- 自动门：仅自动寻路经过时自动开门；手动走路仍需按 E ---------- */
    autoOpenDoors(dt) {
      const autoPath = !!(this.path && this.path.length);
      for (let i = 0; i < W.DOORS.length; i++) {
        const door = W.DOORS[i];
        const st = this.doors[door.id];
        if (!st || door.kind === 'roommate') continue;   // 室友的门必须敲门，不自动开

        if (st.manualCloseT > 0) st.manualCloseT -= dt;
        const d = Math.hypot(this.player.x - door.center.x, this.player.y - door.center.y);

        // 已经自动打开的门：继续转开门角度，走远后自动关上
        if (st.open && st.autoOpen) {
          st.autoAngle = Math.min(95, (st.autoAngle || 0) + dt * 320);
          st.angle = st.autoAngle;
          if (d > 210) {
            st.autoCloseT = (st.autoCloseT || 0) + dt;
            if (st.autoCloseT > 0.5) {
              st.open = false;
              st.angle = 0;
              st.autoOpen = false;
              st.autoCloseT = 0;
            }
          } else {
            st.autoCloseT = 0;
          }
          continue;
        }

        // 只有自动寻路才自动开门；手动 WASD/摇杆走到门前需要按 E
        if (!autoPath) continue;
        // 点击门时由到达后的交互开门，避免开完又被交互关掉
        if (this.pendingTarget && this.pendingTarget.type === 'door') continue;
        if (st.busy || st.anim) continue;

        if (!st.open && d <= 100) {
          st.open = true;            // 立即放行，不打断当前寻路
          st.autoOpen = true;
          st.autoAngle = st.angle || 0;
          st.autoCloseT = 0;
        }
      }
    }

    /* ---------- 门：多扇门独立开关 / 敲门 ---------- */
    findDoor(id) {
      for (let i = 0; i < W.DOORS.length; i++) {
        if (W.DOORS[i].id === id) return W.DOORS[i];
      }
      return null;
    }

    updateDoors(dt) {
      for (let i = 0; i < W.DOORS.length; i++) {
        const door = W.DOORS[i];
        const st = this.doors[door.id];
        if (!st) continue;

        if (st.anim) {
          const anim = st.anim;
          anim.t += dt;
          const p = Math.min(1, anim.t / anim.dur);

          if (anim.type === 'knock') {
            st.angle = p < 0.8 ? Math.sin(anim.t * 36) * 4 : 0;
            if (p >= 1) {
              st.anim = null;
              st.angle = 0;
              if (anim.next) anim.next();
            }
            continue;
          }

          st.angle = anim.from + (anim.to - anim.from) * easeInOut(p);
          if (p >= 1) {
            st.anim = null;
            if (anim.type === 'open') {
              st.open = true;
              st.busy = false;
              this.setMode('explore');
              if (anim.cb) anim.cb();
            } else {
              st.angle = 0;
              st.open = false;
              if (this.mode === 'explore') this.updateNearTarget();
            }
          }
          continue;
        }

        if (st.angle > 0 && !st.busy) {
          const d = Math.hypot(this.player.x - door.center.x, this.player.y - door.center.y);
          if (d > 240) {
            st.anim = { type: 'close', t: 0, dur: 0.35, from: st.angle, to: 0 };
          }
        }
      }
    }

    openDoor(id, cb) {
      const door = this.findDoor(id);
      const st = door ? this.doors[id] : null;
      if (!door || !st || st.busy || st.anim) return;
      if (st.open) {
        if (cb) cb();
        return;
      }
      st.busy = true;
      this.setMode('transition');
      st.anim = { type: 'open', t: 0, dur: 0.5, from: st.angle, to: 95, cb: cb };
    }

    knockDoor(id, cb) {
      const door = this.findDoor(id);
      const st = door ? this.doors[id] : null;
      if (!door || !st || st.busy || st.anim) return;
      st.busy = true;
      this.setMode('transition');
      st.anim = {
        type: 'knock', t: 0, dur: 0.9, next: () => {
          st.anim = {
            type: 'open', t: 0, dur: 0.5, from: 0, to: 95, cb: () => {
              st.open = true;
              st.busy = false;
              if (door.insidePoint) this.teleport(door.insidePoint.x, door.insidePoint.y);
              if (cb) cb();
            }
          };
        }
      };
    }

    closeDoorById(id) {
      const st = this.doors[id];
      if (!st) return;
      st.angle = 0;
      st.open = false;
      st.busy = false;
      st.anim = null;
      st.autoOpen = false;
      st.autoCloseT = 0;
      st.manualCloseT = 2.5;   // 手动关门后短暂冷却，避免自动门立即重开
    }

    closeAllDoors() {
      Object.keys(this.doors).forEach((id) => this.closeDoorById(id));
    }

    updatePlayer(dt) {
      let dx = 0;
      let dy = 0;

      if (this.keys.has('w') || this.keys.has('arrowup')) dy -= 1;
      if (this.keys.has('s') || this.keys.has('arrowdown')) dy += 1;
      if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= 1;
      if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;

      if (this.joystick.active) {
        dx += this.joystick.x;
        dy += this.joystick.y;
      }

      const len = Math.hypot(dx, dy);
      if (len > 0.05) {
        this.path = [];
        this.pendingTarget = null;
        this.marker = null;
        if (len > 1) {
          dx /= len;
          dy /= len;
        }
        const speed = 240;
        this.moveWithCollision(dx * speed * dt, dy * speed * dt);
        this.player.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        this.player.moving = true;
        this.player.walk += dt * 9.5;
        return;
      }

      if (this.path.length) {
        const p = this.path[0];
        const pdx = p.x - this.player.x;
        const pdy = p.y - this.player.y;
        const dist = Math.hypot(pdx, pdy);
        if (dist < 7) {
          this.path.shift();
          if (!this.path.length) {
            this.marker = null;
            this.player.moving = false;
            if (this.pendingTarget) {
              const target = this.pendingTarget;
              this.pendingTarget = null;
              this.delayInteract(target);
            }
          }
        } else {
          const step = Math.min(dist, 260 * dt);
          this.moveWithCollision((pdx / dist) * step, (pdy / dist) * step);
          this.player.facing = Math.abs(pdx) > Math.abs(pdy) ? (pdx > 0 ? 'right' : 'left') : (pdy > 0 ? 'down' : 'up');
          this.player.moving = true;
          this.player.walk += dt * 9.5;
        }
        return;
      }

      this.player.moving = false;
    }

    /* ---------- 室友走动：命令式（被叫去某处）+ 卧室自由闲逛 ---------- */
    walkEmmaTo(tx, ty, onArrive) {
      this.emmaArrive = typeof onArrive === 'function' ? onArrive : null;
      this.emmaWalkMode = 'command';
      this.emmaWait = 0;
      const path = W.findPath(this.emma.x, this.emma.y, tx, ty);
      if (path && path.length) {
        this.emmaPath = path;
      } else {
        // 找不到路径就落到目标附近，保证流程还能继续
        this.emma.x = tx;
        this.emma.y = ty;
        this.emmaPath = null;
        this.emmaWalkMode = null;
        const cb = this.emmaArrive;
        this.emmaArrive = null;
        if (cb) cb();
      }
    }

    onEmmaArrive() {
      const mode = this.emmaWalkMode;
      this.emmaWalkMode = null;
      this.emma.moving = false;
      if (mode === 'command') {
        const cb = this.emmaArrive;
        this.emmaArrive = null;
        if (cb) cb();
      } else {
        // 到达后停久一点，再继续下一小段
        this.emmaWait = 2.2 + Math.random() * 2.8;
      }
    }

    startEmmaWander() {
      // 在自己卧室里随机找一个可走点（避开家具/墙），寻路绕过去
      const b = { x1: 1980, y1: 200, x2: 2860, y2: 920 };
      let target = null;
      for (let i = 0; i < 24; i++) {
        const x = b.x1 + Math.random() * (b.x2 - b.x1);
        const y = b.y1 + Math.random() * (b.y2 - b.y1);
        if (!W.isWalkable(x, y)) continue;
        if (W.roomAt(x, y).id !== 'roommate') continue;
        if (Math.hypot(x - this.emma.x, y - this.emma.y) < 90) continue;
        target = { x: x, y: y };
        break;
      }
      if (!target) {
        this.emmaWait = 1.2;
        return;
      }
      const path = W.findPath(this.emma.x, this.emma.y, target.x, target.y);
      if (path && path.length) {
        this.emmaPath = path;
        this.emmaWalkMode = 'wander';
      } else {
        this.emmaWait = 1.0;
      }
    }

    updateEmma(dt) {
      if (this.mode !== 'explore' || this.paused) {
        this.emma.moving = false;
        return;
      }
      if (this.emmaPath && this.emmaPath.length) {
        const p = this.emmaPath[0];
        const dx = p.x - this.emma.x;
        const dy = p.y - this.emma.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 6) {
          this.emmaPath.shift();
          if (!this.emmaPath.length) this.onEmmaArrive();
          return;
        }
        const step = Math.min(dist, 210 * dt);
        this.emma.x += (dx / dist) * step;
        this.emma.y += (dy / dist) * step;
        this.emma.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        this.emma.moving = true;
        this.emma.walk += dt * 9.5;
        return;
      }
      this.emma.moving = false;
      if (this.emmaWalkMode === 'command') return;
      if (this.emmaWait > 0) {
        this.emmaWait -= dt;
        return;
      }
      this.startEmmaWander();
    }

    resetEmmaHome() {
      this.emmaPath = null;
      this.emmaArrive = null;
      this.emmaWalkMode = null;
      this.emma.x = W.EMMA.x;
      this.emma.y = W.EMMA.y;
      this.emma.facing = 'down';
      this.emma.moving = false;
      this.emmaWait = 1.4 + Math.random() * 2;
    }

    delayInteract(target) {
      setTimeout(() => {
        if (this.mode !== 'explore' || this.paused) return;
        // 必须仍在物件跟前才触发，避免走开后误弹
        const d = this.targetDistance(target);
        if (d > this.targetReach(target) + 12) return;
        if (this.handlers.onInteract) this.handlers.onInteract(target);
      }, 110);
    }

    updateCamera(dt) {
      const target = this.cameraTarget();
      const k = 1 - Math.exp(-9 * dt);
      this.cam.x += (target.x - this.viewW / (2 * this.zoom) - this.cam.x) * k;
      this.cam.y += (target.y - this.viewH / (2 * this.zoom) - this.cam.y) * k;
      this.clampCamera();
    }

    /* ---------- 交互检测 ---------- */
    gatherTargets() {
      const list = [
        {
          type: 'npc',
          id: 'emma',
          label: '与 Emma 对话',
          x: this.emma.x,
          y: this.emma.y,
          radius: 140
        }
      ];
      W.DOORS.forEach((door) => {
        const st = this.doors[door.id];
        list.push({
          type: 'door',
          id: door.id,
          label: st && st.open ? '关上房门' : door.label,
          x: door.center.x,
          y: door.center.y,
          radius: 118,
          door: door
        });
      });
      W.PROPS.forEach(function (p) {
        list.push({
          type: 'prop',
          id: p.id,
          label: typeof p.label === 'function' ? p.label() : p.label,
          x: p.x,
          y: p.y,
          radius: p.r,
          reach: p.reach,
          rect: furnitureFor(p.furnitureId || p.id),
          prop: p
        });
      });
      return list;
    }

    targetDistance(t) {
      if (t && t.type === 'prop' && t.rect) {
        const f = t.rect;
        const dx = Math.max(f.x - this.player.x, 0, this.player.x - (f.x + f.w));
        const dy = Math.max(f.y - this.player.y, 0, this.player.y - (f.y + f.h));
        return Math.hypot(dx, dy);
      }
      return Math.hypot(this.player.x - t.x, this.player.y - t.y);
    }

    targetReach(t) {
      if (t && t.type === 'prop') return (t.reach || (t.rect ? 54 : t.radius));
      return t.radius;
    }

    updateNearTarget() {
      const list = this.gatherTargets();
      let best = null;
      let bestScore = Infinity;
      for (let i = 0; i < list.length; i++) {
        const t = list[i];
        const d = this.targetDistance(t);
        const reach = this.targetReach(t);
        if (d <= reach && d / reach < bestScore) {
          bestScore = d / reach;
          best = t;
        }
      }

      const changed = (best && best.id) !== (this.nearTarget && this.nearTarget.id) ||
        (best && best.label) !== (this.nearTarget && this.nearTarget.label);
      this.nearTarget = best;
      if (changed) this.emitPrompt(best);
    }

    isDoorOpen(id) {
      const st = this.doors[id];
      return !!(st && st.open);
    }

    triggerInteract() {
      if (this.mode !== 'explore' || this.paused) return;
      if (this.nearTarget && this.handlers.onInteract) {
        this.handlers.onInteract(this.nearTarget);
      }
    }

    /* 洗衣机两步交互：idle→running（开始洗）→done（洗完待取出）→idle（取出结束）
     * 返回 'start' | 'running' | 'finish'，由 app 层决定提示语 */
    interactWasher() {
      const w = this.washer;
      if (!w) return 'idle';
      if (w.state === 'idle') {
        w.state = 'running';
        w.t = 0;
        return 'start';
      }
      if (w.state === 'running') return 'running';
      w.state = 'idle';
      w.t = 0;
      return 'finish';
    }

    getTargetById(id) {
      const list = this.gatherTargets();
      for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
      return null;
    }

    hitTest(wx, wy) {
      if (Math.hypot(wx - this.emma.x, wy - this.emma.y) < 52) {
        return this.getTargetById('emma');
      }
      for (let i = 0; i < W.DOORS.length; i++) {
        const door = W.DOORS[i];
        if (Math.hypot(wx - door.center.x, wy - door.center.y) < 92) {
          return this.getTargetById(door.id);
        }
      }
      for (let i = 0; i < W.PROPS.length; i++) {
        const p = W.PROPS[i];
        const f = furnitureFor(p.furnitureId || p.id);
        if (f) {
          if (wx >= f.x - 8 && wx <= f.x + f.w + 8 && wy >= f.y - 8 && wy <= f.y + f.h + 8) {
            return this.getTargetById(p.id);
          }
        } else if (Math.hypot(wx - p.x, wy - p.y) < Math.max(52, p.r * 0.75)) {
          return this.getTargetById(p.id);
        }
      }
      return null;
    }

    approachPoint(target) {
      let ax = target.x;
      let ay = target.y;
      if (target.type === 'npc') {
        const candidates = [
          { x: target.x - 118, y: target.y + 14 },
          { x: target.x + 118, y: target.y + 14 },
          { x: target.x, y: target.y + 118 },
          { x: target.x, y: target.y - 118 }
        ];
        for (let i = 0; i < candidates.length; i++) {
          if (W.isWalkable(candidates[i].x, candidates[i].y)) {
            return candidates[i];
          }
        }
        return { x: this.player.x, y: this.player.y };
      } else if (target.type === 'door' && target.door) {
        const approaches = target.door.approaches || [];
        let best = null;
        let bestD = Infinity;
        for (let i = 0; i < approaches.length; i++) {
          const p = approaches[i];
          if (!W.isWalkable(p.x, p.y)) continue;
          const d = Math.hypot(this.player.x - p.x, this.player.y - p.y);
          if (d < bestD) {
            bestD = d;
            best = p;
          }
        }
        if (best) return { x: best.x, y: best.y };
        ax = target.x;
        ay = target.y + 70;
      } else if (target.prop && target.rect) {
        const f = target.rect;
        const margin = 34;
        const cx = Math.max(f.x + 36, Math.min(this.player.x, f.x + f.w - 36));
        const cy = Math.max(f.y + 36, Math.min(this.player.y, f.y + f.h - 36));
        const candidates = [
          { x: cx, y: f.y + f.h + margin },
          { x: cx, y: f.y - margin },
          { x: f.x - margin, y: cy },
          { x: f.x + f.w + margin, y: cy }
        ];
        let best = null;
        let bestD = Infinity;
        for (let i = 0; i < candidates.length; i++) {
          const c = candidates[i];
          if (!this.canStand(c.x, c.y)) continue;
          const d = Math.hypot(this.player.x - c.x, this.player.y - c.y);
          if (d < bestD) {
            bestD = d;
            best = c;
          }
        }
        if (best) return best;
      } else {
        const prop = target.prop;
        const dx = this.player.x - target.x;
        const dy = this.player.y - target.y;
        const d = Math.hypot(dx, dy) || 1;
        ax = target.x + (dx / d) * 60;
        ay = target.y + (dy / d) * 60;
        if (!W.isWalkable(ax, ay) && prop) {
          ax = prop.x;
          ay = prop.y + 80;
        }
      }
      if (W.isWalkable(ax, ay)) return { x: ax, y: ay };

      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const x = target.x + Math.cos(a) * 75;
        const y = target.y + Math.sin(a) * 75;
        if (W.isWalkable(x, y)) return { x: x, y: y };
      }
      return { x: this.player.x, y: this.player.y };
    }

    handleClick(wx, wy) {
      const target = this.hitTest(wx, wy);
      if (target) {
        const dist = this.targetDistance(target);
        if (dist <= this.targetReach(target)) {
          if (this.handlers.onInteract) this.handlers.onInteract(target);
          return;
        }
        const point = this.approachPoint(target);
        const path = W.findPath(this.player.x, this.player.y, point.x, point.y);
        if (path.length) {
          this.path = path;
          // noAuto 物件（如书桌）：只寻路，不挂自动交互目标——到达后由玩家按 E/点提示再交互
          this.pendingTarget = (target.prop && target.prop.noAuto) ? null : target;
          this.marker = point;
        } else {
          this.marker = { x: point.x, y: point.y };
        }
        return;
      }

      const path = W.findPath(this.player.x, this.player.y, wx, wy);
      this.pendingTarget = null;
      if (path.length) {
        this.path = path;
        this.marker = { x: path[path.length - 1].x, y: path[path.length - 1].y };
      }
    }

    /* ---------- 绘制 ---------- */
    loop(now) {
      if (!this.lastTime) this.lastTime = now;
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.time += dt;

      if (!this.paused) this.update(dt);
      this.draw();

      requestAnimationFrame(this.loop);
    }

    draw() {
      const ctx = this.ctx;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.viewW, this.viewH);
      ctx.fillStyle = '#1c1915';
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      ctx.save();
      ctx.scale(this.zoom, this.zoom);
      ctx.translate(-Math.round(this.cam.x), -Math.round(this.cam.y));
      ctx.drawImage(this.base, 0, 0);

      if (this.marker) this.drawMarker(ctx);

      const items = [];
      for (let i = 0; i < W.FURNITURE.length; i++) {
        const f = W.FURNITURE[i];
        items.push({ y: f.y + f.h, draw: () => f.draw(ctx, f) });
      }
      items.push({ y: this.emma.y, draw: () => this.drawCharacter(ctx, this.emma, false) });
      items.push({ y: this.player.y, draw: () => this.drawCharacter(ctx, this.player, true) });
      W.DOORS.forEach((door) => {
        items.push({ y: door.hinge.y, draw: () => this.drawDoorPanel(ctx, door) });
      });
      items.sort(function (a, b) { return a.y - b.y; });
      items.forEach(function (item) { item.draw(); });

      this.drawEmmaTag(ctx);
      if (this.washer && this.washer.state !== 'idle') this.drawWasherProgress(ctx);

      ctx.restore();

      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.drawVignette(ctx);
    }

    /* 洗衣机上方的进度条（世界坐标内绘制，随相机移动） */
    drawWasherProgress(ctx) {
      const w = this.washer;
      if (!w) return;
      let f = null;
      for (let i = 0; i < W.FURNITURE.length; i++) {
        if (W.FURNITURE[i].id === 'washer') { f = W.FURNITURE[i]; break; }
      }
      if (!f) return;
      const pct = w.state === 'done' ? 1 : Math.max(0, Math.min(1, w.t / w.duration));
      const cx = f.x + f.w / 2;
      const barW = 150;
      const barH = 16;
      const y = f.y - 34;
      ctx.save();
      ctx.fillStyle = 'rgba(24,18,12,0.78)';
      rr(ctx, cx - barW / 2 - 6, y - 6, barW + 12, barH + 12, 10);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.20)';
      rr(ctx, cx - barW / 2, y, barW, barH, 8);
      ctx.fill();
      ctx.fillStyle = w.state === 'done' ? '#67c98a' : '#e7b45c';
      rr(ctx, cx - barW / 2, y, Math.max(8, barW * pct), barH, 8);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 16px "Microsoft YaHei", system-ui, sans-serif';
      const label = w.state === 'done' ? '洗好了 · 点一下取出' : ('洗衣中 ' + Math.round(pct * 100) + '%');
      ctx.fillText(label, cx, y - 16);
      ctx.restore();
    }

    drawCharacter(ctx, c, isPlayer) {
      const p = c.palette;
      const moving = c.moving;
      const phase = c.walk;
      const step = moving ? Math.sin(phase * 2) : 0;
      const bob = moving
        ? Math.abs(Math.sin(phase * 2)) * 1.8
        : Math.sin(this.time * 2 + (c.phase || 0)) * 0.8;

      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(1.55, 1.55);

      // 影子
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = '#2c1d10';
      ctx.beginPath();
      ctx.ellipse(0, -2, 19, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.translate(0, -bob);
      if (c.facing === 'right') ctx.scale(-1, 1);

      const side = c.facing === 'left';
      const back = c.facing === 'up';

      // 腿
      const liftL = moving ? Math.max(0, step) * 3 : 0;
      const liftR = moving ? Math.max(0, -step) * 3 : 0;
      ctx.fillStyle = p.skirt ? p.skin : p.jeans;
      rr(ctx, -9, -30 - liftL, 8, 27, 4);
      ctx.fill();
      rr(ctx, 2, -30 - liftR, 8, 27, 4);
      ctx.fill();
      ctx.fillStyle = p.shoe;
      rr(ctx, -11, -5 - liftL, 11, 5, 3);
      ctx.fill();
      rr(ctx, 1, -5 - liftR, 11, 5, 3);
      ctx.fill();

      // 发型后层
      this.drawHairBack(ctx, p);

      // 身体
      if (p.skirt) {
        ctx.fillStyle = p.hoodie;
        rr(ctx, -17, -64, 34, 28, 13);
        ctx.fill();
        ctx.fillStyle = p.bottom;
        ctx.beginPath();
        ctx.moveTo(-18, -40);
        ctx.lineTo(18, -40);
        ctx.lineTo(25, -18);
        ctx.lineTo(-25, -18);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = p.hoodieDark;
        rr(ctx, -18, -42, 36, 4, 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.hoodie;
        rr(ctx, -17, -64, 34, 36, 13);
        ctx.fill();
        ctx.fillStyle = p.hoodieDark;
        rr(ctx, -10, -44, 20, 12, 5);
        ctx.fill();
      }

      // 手臂
      ctx.fillStyle = p.hoodieDark;
      const armSwing = moving ? step * 2.5 : 0;
      rr(ctx, -23, -61 + armSwing, 8, 26, 4);
      ctx.fill();
      rr(ctx, 15, -61 - armSwing, 8, 26, 4);
      ctx.fill();

      // 手
      ctx.fillStyle = p.skin;
      circle(ctx, -19, -34 + armSwing, 3.6);
      ctx.fillStyle = p.skin;
      ctx.beginPath();
      ctx.arc(-19, -34 + armSwing, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(19, -34 - armSwing, 3.6, 0, Math.PI * 2);
      ctx.fill();

      // 脖子与头
      ctx.fillStyle = p.skin;
      ctx.fillRect(-5, -68, 10, 7);
      ctx.beginPath();
      ctx.arc(0, -80, 14.5, 0, Math.PI * 2);
      ctx.fill();

      // 头发
      this.drawHairFront(ctx, p, back, side);

      // 脸部
      if (!back) {
        ctx.fillStyle = '#3a322c';
        if (side) {
          ctx.beginPath();
          ctx.arc(-6, -80, 1.7, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#b4695a';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(-5, -73, 3.2, 0.1, Math.PI * 0.9);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(-5, -80, 1.7, 0, Math.PI * 2);
          ctx.arc(5, -80, 1.7, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#b4695a';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, -73, 3.6, 0.15, Math.PI - 0.15);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(235, 156, 134, .45)';
        ctx.beginPath();
        ctx.arc(-10, -75, 2.6, 0, Math.PI * 2);
        ctx.arc(10, -75, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // 配饰
      this.drawAccessory(ctx, p, back, side);

      if (isPlayer && !p.skirt) {
        ctx.strokeStyle = 'rgba(255, 255, 255, .5)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-14, -60);
        ctx.lineTo(-9, -48);
        ctx.stroke();
      }

      if (isPlayer && window.PropActivities && window.PropActivities.hasKettle && window.PropActivities.hasKettle()) {
        this.drawHeldKettle(ctx);
      }

      if (isPlayer) this.drawHeldDish(ctx);

      ctx.restore();
    }

    /* 手上端着做好的菜 */
    drawHeldDish(ctx) {
      if (!window.DormTalk || !window.DormTalk.getDish) return;
      const dish = window.DormTalk.getDish();
      if (!dish || !dish.id || dish.stage !== 'carried') return;
      const art = window.DORM_WORLD;
      if (!art || !art.drawDish) return;
      art.drawDish(ctx, 0, -46, 0.6, dish.id, false);
    }

    drawHeldKettle(ctx) {
      ctx.save();
      ctx.translate(19, -40);
      ctx.fillStyle = '#9fc3cf';
      rr(ctx, -6, -8, 13, 16, 4);
      ctx.fill();
      ctx.strokeStyle = '#7fa3b0';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#8fb6c4';
      ctx.beginPath();
      ctx.moveTo(7, -2);
      ctx.lineTo(13, -6);
      ctx.lineTo(13, -1);
      ctx.lineTo(7, 5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#6f9aa8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, -9, 5, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      ctx.restore();
    }

    drawHairBack(ctx, p) {
      if (p.style === 'long') {
        fillRR(ctx, -20, -96, 40, 62, 18, p.hair);
      } else if (p.style === 'twin') {
        fillRR(ctx, -23, -95, 8, 40, 4, p.hair);
        fillRR(ctx, 15, -95, 8, 40, 4, p.hair);
      } else if (p.style === 'ponytail') {
        fillRR(ctx, -24, -95, 8, 42, 4, p.hair);
      }
    }

    drawHairFront(ctx, p, back, side) {
      const style = p.style;
      if (style === 'bald') return;
      ctx.fillStyle = p.hair;

      if (style === 'buzz') {
        ctx.beginPath();
        ctx.arc(0, -80, 15.2, Math.PI * 1.02, Math.PI * 1.98);
        ctx.closePath();
        ctx.fill();
        return;
      }

      if (style === 'curly') {
        const bumps = [[-13, -91, 5], [-5, -98, 6], [5, -98, 6], [13, -91, 5], [-14, -82, 4], [14, -82, 4]];
        bumps.forEach(function (b) {
          circle(ctx, b[0], b[1], b[2]);
          ctx.fill();
        });
        ctx.beginPath();
        ctx.arc(0, -80, 15, Math.PI * 0.98, Math.PI * 2.02);
        ctx.closePath();
        ctx.fill();
        return;
      }

      if (style === 'spiky') {
        ctx.beginPath();
        ctx.arc(0, -80, 15, Math.PI * 0.98, Math.PI * 2.02);
        ctx.closePath();
        ctx.fill();
        const spikes = [
          [-12, -92, -10, -104, -4, -94],
          [-3, -95, 0, -107, 5, -95],
          [5, -94, 11, -104, 13, -90]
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

      if (back) {
        circle(ctx, 0, -80, 15);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, -81, 15, Math.PI * 0.98, Math.PI * 2.02);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(side ? 10 : 0, -88, 11, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      if (style === 'long') {
        fillRR(ctx, -22, -92, 7, 40, 3.5, p.hair);
        fillRR(ctx, 15, -92, 7, 40, 3.5, p.hair);
      } else if (style === 'twin') {
        ctx.fillStyle = '#c9674f';
        circle(ctx, -19, -92, 3.2);
        ctx.fill();
        circle(ctx, 19, -92, 3.2);
        ctx.fill();
      } else if (style === 'ponytail') {
        ctx.fillStyle = '#c9674f';
        circle(ctx, -19, -94, 3.2);
        ctx.fill();
      } else if (style === 'bun') {
        circle(ctx, 0, -98, 7);
        ctx.fill();
      } else if (style === 'short' && !back) {
        ctx.beginPath();
        ctx.ellipse(-13, -80, 3.6, 8, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawAccessory(ctx, p, back, side) {
      if (p.accessory === 'glasses') {
        if (back) return;
        ctx.strokeStyle = '#2f2a26';
        ctx.lineWidth = 1.6;
        if (side) {
          ctx.beginPath();
          ctx.arc(-6, -80, 5.4, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-10.4, -80);
          ctx.lineTo(-15, -80);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(-5, -80, 5.4, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(5, -80, 5.4, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-0.4, -80);
          ctx.lineTo(0.4, -80);
          ctx.stroke();
        }
      } else if (p.accessory === 'headphones') {
        ctx.strokeStyle = '#2f2a26';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, -81, 17, Math.PI * 1.02, Math.PI * 1.98);
        ctx.stroke();
        fillRR(ctx, -19, -83, 6, 12, 3, '#2f2a26');
        fillRR(ctx, 13, -83, 6, 12, 3, '#2f2a26');
        fillRR(ctx, -18, -81, 3, 8, 1.5, '#4c8db0');
        fillRR(ctx, 14, -81, 3, 8, 1.5, '#4c8db0');
      } else if (p.accessory === 'hat') {
        ctx.fillStyle = '#b05f42';
        ctx.beginPath();
        ctx.arc(0, -81, 15.4, Math.PI * 0.98, Math.PI * 2.0);
        ctx.closePath();
        ctx.fill();
        fillRR(ctx, -14, -96, 28, 5, 2.5, '#c97b5a');
        fillRR(ctx, -4, -94, 20, 4, 2, '#964a31');
      }
    }

    drawEmmaTag(ctx) {
      const e = this.emma;
      const near = this.nearTarget && this.nearTarget.id === 'emma';

      ctx.save();
      ctx.translate(e.x, e.y);

      if (near) {
        const pulse = 0.55 + Math.sin(this.time * 3) * 0.12;
        ctx.strokeStyle = 'rgba(224, 178, 95, ' + pulse + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, -2, 36, 13, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.translate(0, -168);
      ctx.fillStyle = 'rgba(255, 252, 244, .94)';
      ctx.strokeStyle = 'rgba(190, 165, 130, .55)';
      ctx.lineWidth = 1;
      rr(ctx, -28, -13, 56, 24, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#43362a';
      ctx.font = '600 11px "Avenir Next", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Emma', 0, 0);

      if (this.npcHint) {
        const t = this.time * 2.2;
        const bob = Math.sin(t) * 2;
        ctx.fillStyle = '#fffaf0';
        ctx.strokeStyle = 'rgba(190, 165, 130, .6)';
        rr(ctx, 26, -30 + bob, 34, 22, 10);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(26, -16 + bob);
        ctx.lineTo(20, -10 + bob);
        ctx.lineTo(30, -13 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#c06a4c';
        ctx.font = '700 12px "Avenir Next", sans-serif';
        ctx.fillText('···', 43, -19 + bob);
      }

      ctx.restore();
    }

    drawDoorPanel(ctx, door) {
      const st = this.doors[door.id];
      if (!st) return;
      const rad = (st.angle * Math.PI) / 180 * (door.openSign || 1);
      const thick = 14;

      ctx.save();
      ctx.translate(door.hinge.x, door.hinge.y);
      ctx.rotate(rad);

      ctx.globalAlpha = 0.16;
      ctx.fillStyle = '#2c1d10';
      if (door.axis === 'v') {
        ctx.fillRect(-9, door.dir === '-y' ? -door.len : 0, 18, door.len);
      } else {
        ctx.fillRect(door.dir === '-x' ? -door.len : 0, -9, door.len, 18);
      }
      ctx.globalAlpha = 1;

      if (door.axis === 'v') {
        const up = door.dir === '-y';
        const py = up ? -door.len : 0;
        fillRR(ctx, -thick / 2, py, thick, door.len, 4, '#c9a67c', '#a9865f', 2);
        ctx.strokeStyle = 'rgba(140, 105, 68, .45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, py + 22);
        ctx.lineTo(0, py + door.len - 22);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-4, py + 30);
        ctx.lineTo(-4, py + door.len * 0.44);
        ctx.moveTo(-4, py + door.len * 0.56);
        ctx.lineTo(-4, py + door.len - 30);
        ctx.stroke();
        circle(ctx, 0, up ? -door.len + 30 : door.len - 30, 4, '#8a6a48');
      } else {
        const left = door.dir === '-x';
        const px = left ? -door.len : 0;
        fillRR(ctx, px, -thick / 2, door.len, thick, 4, '#c9a67c', '#a9865f', 2);
        ctx.strokeStyle = 'rgba(140, 105, 68, .45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px + 22, 0);
        ctx.lineTo(px + door.len - 22, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px + 30, -4);
        ctx.lineTo(px + door.len * 0.44, -4);
        ctx.moveTo(px + door.len * 0.56, -4);
        ctx.lineTo(px + door.len - 30, -4);
        ctx.stroke();
        circle(ctx, left ? -door.len + 30 : door.len - 30, 0, 4, '#8a6a48');
      }

      ctx.restore();
    }

    drawMarker(ctx) {
      const m = this.marker;
      const t = (this.time * 1.6) % 1;
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.strokeStyle = 'rgba(224, 178, 95, ' + (0.8 - t * 0.6) + ')';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 13 + t * 16, 6 + t * 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 246, 220, .8)';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawVignette(ctx) {
      ctx.save();
      const g = ctx.createRadialGradient(
        this.viewW / 2, this.viewH * 0.45, Math.min(this.viewW, this.viewH) * 0.35,
        this.viewW / 2, this.viewH * 0.5, Math.max(this.viewW, this.viewH) * 0.75
      );
      g.addColorStop(0, 'rgba(30, 20, 10, 0)');
      g.addColorStop(1, 'rgba(30, 20, 10, .38)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      const warm = ctx.createLinearGradient(0, 0, 0, this.viewH * 0.5);
      warm.addColorStop(0, 'rgba(255, 214, 150, .07)');
      warm.addColorStop(1, 'rgba(255, 214, 150, 0)');
      ctx.fillStyle = warm;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
      ctx.restore();
    }
  }

  function rr(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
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

  function circle(ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }

  function fillRR(ctx, x, y, w, h, r, fill, stroke, lw) {
    rr(ctx, x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
  }

  window.DormGame = DormGame;
})();
