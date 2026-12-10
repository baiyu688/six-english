/* 角色形象：颜色 / 发型 / 配饰数据与正面预览绘制
 * window.DormAppearance
 * 形象结构：{ hoodie, hair, skin, hairStyle, accessory }
 * 所有页面（开始页预览 / 横版角色 / 俯视角色 / 对话特写）共用同一套数据。
 */
(function () {
  const DEFAULTS = {
    female: { hoodie: '#8fa99a', bottom: '#8fa99a', hair: '#5b4436', skin: '#f1c7a5', hairStyle: 'long', accessory: 'none' },
    male: { hoodie: '#7d99b5', bottom: '#4f6577', hair: '#3c352d', skin: '#f0c6a4', hairStyle: 'short', accessory: 'none' }
  };

  const HAIR_STYLES = [
    { id: 'long', label: '长发' },
    { id: 'twin', label: '双马尾' },
    { id: 'ponytail', label: '单马尾' },
    { id: 'bun', label: '丸子头' },
    { id: 'buzz', label: '寸头' },
    { id: 'curly', label: '卷发' },
    { id: 'bald', label: '光头' },
    { id: 'spiky', label: '刺头' },
    { id: 'short', label: '自然短发' }
  ];

  const ACCESSORIES = [
    { id: 'none', label: '无' },
    { id: 'glasses', label: '眼镜' },
    { id: 'headphones', label: '耳机' },
    { id: 'hat', label: '帽子' }
  ];

  const COLOR_PRESETS = [
    '#8fa99a', '#7d99b5', '#c97b5a', '#c9b458', '#a17bb0', '#6fae8f',
    '#d98c9a', '#7f8ad4', '#f1c7a5', '#e8dcc8', '#5b4436', '#3c352d',
    '#b05f42', '#4f6577'
  ];

  const HAIR_IDS = HAIR_STYLES.map(function (item) { return item.id; });
  const ACCESSORY_IDS = ACCESSORIES.map(function (item) { return item.id; });
  const HEX_RE = /^#[0-9a-fA-F]{6}$/;

  function clamp(value, low, high) {
    return Math.max(low, Math.min(high, value));
  }

  function pickColor(value, fallback) {
    return HEX_RE.test(String(value || '')) ? String(value).toLowerCase() : fallback;
  }

  function defaults(gender) {
    const base = DEFAULTS[gender === 'male' ? 'male' : 'female'];
    return {
      hoodie: base.hoodie,
      bottom: base.bottom,
      hair: base.hair,
      skin: base.skin,
      hairStyle: base.hairStyle,
      accessory: base.accessory
    };
  }

  function normalize(raw, gender) {
    const base = defaults(gender);
    const item = raw && typeof raw === 'object' ? raw : {};
    // 女生旧存档没有 bottom 字段：把原来的卫衣颜色迁移为裙子颜色
    const legacyBottom = gender === 'male' ? base.bottom : pickColor(item.hoodie, base.bottom);
    return {
      hoodie: pickColor(item.hoodie, base.hoodie),
      bottom: pickColor(item.bottom, legacyBottom),
      hair: pickColor(item.hair, base.hair),
      skin: pickColor(item.skin, base.skin),
      hairStyle: HAIR_IDS.indexOf(item.hairStyle) >= 0 ? item.hairStyle : base.hairStyle,
      accessory: ACCESSORY_IDS.indexOf(item.accessory) >= 0 ? item.accessory : base.accessory
    };
  }

  /* 按百分比调整明度：shade('#8fa99a', -12) 变暗 12% */
  function shade(hex, percent) {
    const value = pickColor(hex, '#000000').slice(1);
    const amount = 1 + (Number(percent) || 0) / 100;
    const parts = [0, 2, 4].map(function (index) {
      const channel = parseInt(value.slice(index, index + 2), 16);
      return clamp(Math.round(channel * amount), 0, 255);
    });
    return '#' + parts.map(function (channel) {
      return channel.toString(16).padStart(2, '0');
    }).join('');
  }

  function rrPath(ctx, x, y, w, h, r) {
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

  function fillRR(ctx, x, y, w, h, r, color) {
    rrPath(ctx, x, y, w, h, r);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function circle(ctx, x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  /* ---------- 正面形象绘制（开始页预览） ---------- */
  const HEAD_Y = -202;
  const HEAD_R = 33;

  function drawHairBack(ctx, app) {
    const hair = app.hair;
    if (app.hairStyle === 'long') {
      fillRR(ctx, -40, -222, 80, 108, 30, hair);
    } else if (app.hairStyle === 'twin') {
      fillRR(ctx, -50, -206, 16, 74, 8, hair);
      fillRR(ctx, 34, -206, 16, 74, 8, hair);
      circle(ctx, -42, -130, 9, hair);
      circle(ctx, 42, -130, 9, hair);
    } else if (app.hairStyle === 'ponytail') {
      fillRR(ctx, 26, -214, 16, 84, 8, hair);
      circle(ctx, 34, -206, 9, hair);
    }
  }

  function drawHairFront(ctx, app) {
    const hair = app.hair;
    const style = app.hairStyle;
    if (style === 'bald') return;

    if (style === 'buzz') {
      ctx.beginPath();
      ctx.arc(0, HEAD_Y, HEAD_R + 1, Math.PI * 1.03, Math.PI * 1.97);
      ctx.closePath();
      ctx.fillStyle = hair;
      ctx.fill();
      return;
    }

    if (style === 'curly') {
      circle(ctx, -22, -222, 11, hair);
      circle(ctx, -8, -232, 12, hair);
      circle(ctx, 8, -233, 12, hair);
      circle(ctx, 22, -224, 11, hair);
      circle(ctx, 30, -208, 9, hair);
      circle(ctx, -31, -207, 9, hair);
      ctx.beginPath();
      ctx.arc(0, HEAD_Y - 1, HEAD_R + 1, Math.PI * 1.02, Math.PI * 1.98);
      ctx.closePath();
      ctx.fillStyle = hair;
      ctx.fill();
      return;
    }

    if (style === 'spiky') {
      ctx.beginPath();
      ctx.arc(0, HEAD_Y, HEAD_R + 1, Math.PI * 1.02, Math.PI * 1.98);
      ctx.closePath();
      ctx.fillStyle = hair;
      ctx.fill();
      const spikes = [
        [-26, -220, -20, -244, -12, -224],
        [-15, -226, -8, -252, 0, -230],
        [0, -228, 8, -254, 16, -228],
        [15, -224, 24, -244, 28, -216]
      ];
      ctx.fillStyle = hair;
      spikes.forEach(function (points) {
        ctx.beginPath();
        ctx.moveTo(points[0], points[1]);
        ctx.lineTo(points[2], points[3]);
        ctx.lineTo(points[4], points[5]);
        ctx.closePath();
        ctx.fill();
      });
      return;
    }

    // 所有其余发型共用的头顶发盖
    ctx.beginPath();
    ctx.arc(0, HEAD_Y, HEAD_R + 1, Math.PI * 1.0, Math.PI * 2.0);
    ctx.closePath();
    ctx.fillStyle = hair;
    ctx.fill();

    if (style === 'long') {
      fillRR(ctx, -38, -214, 11, 84, 5, hair);
      fillRR(ctx, 27, -214, 11, 84, 5, hair);
      ctx.beginPath();
      ctx.ellipse(9, -232, 15, 8, 0.25, 0, Math.PI * 2);
      ctx.fillStyle = hair;
      ctx.fill();
    } else if (style === 'short') {
      ctx.beginPath();
      ctx.ellipse(10, -230, 15, 8, 0.28, 0, Math.PI * 2);
      ctx.fillStyle = hair;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-30, -204, 4, 11, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'twin') {
      ctx.beginPath();
      ctx.ellipse(8, -232, 14, 8, 0.24, 0, Math.PI * 2);
      ctx.fillStyle = hair;
      ctx.fill();
      circle(ctx, -34, -220, 4, '#c9674f');
      circle(ctx, 34, -220, 4, '#c9674f');
    } else if (style === 'ponytail') {
      ctx.beginPath();
      ctx.ellipse(9, -232, 14, 8, 0.24, 0, Math.PI * 2);
      ctx.fillStyle = hair;
      ctx.fill();
      circle(ctx, 27, -216, 4, '#c9674f');
    } else if (style === 'bun') {
      circle(ctx, 0, -240, 14, hair);
      circle(ctx, 0, -240, 6, shade(hair, 12));
    }
  }

  function drawAccessory(ctx, app) {
    const accessory = app.accessory;
    if (accessory === 'glasses') {
      ctx.strokeStyle = '#2f2a26';
      ctx.lineWidth = 2.4;
      rrPath(ctx, -22, -209, 17, 15, 5);
      ctx.stroke();
      rrPath(ctx, 5, -209, 17, 15, 5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-5, -201);
      ctx.lineTo(5, -201);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-22, -201);
      ctx.lineTo(-30, -203);
      ctx.moveTo(22, -201);
      ctx.lineTo(30, -203);
      ctx.stroke();
    } else if (accessory === 'headphones') {
      ctx.strokeStyle = '#2f2a26';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, HEAD_Y, 39, Math.PI * 1.04, Math.PI * 1.96);
      ctx.stroke();
      fillRR(ctx, -47, -208, 13, 26, 6, '#2f2a26');
      fillRR(ctx, 34, -208, 13, 26, 6, '#2f2a26');
      fillRR(ctx, -44, -204, 7, 18, 3, '#4c8db0');
      fillRR(ctx, 37, -204, 7, 18, 3, '#4c8db0');
    } else if (accessory === 'hat') {
      fillRR(ctx, -36, -232, 72, 22, 11, '#b05f42');
      fillRR(ctx, -46, -214, 92, 8, 4, '#964a31');
      fillRR(ctx, -36, -232, 72, 7, 4, '#c97b5a');
    }
  }

  function drawAvatar(canvas, options) {
    if (!canvas || !canvas.getContext) return;
    const opts = options || {};
    const app = normalize(opts.appearance, opts.gender);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const LOG_W = 220;
    const LOG_H = 270;

    canvas.width = Math.round(LOG_W * dpr);
    canvas.height = Math.round(LOG_H * dpr);

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, LOG_W, LOG_H);

    ctx.save();
    ctx.translate(LOG_W / 2, 258);

    // 影子
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = '#2c1d10';
    ctx.beginPath();
    ctx.ellipse(0, 2, 48, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // 后层头发（长发 / 马尾）
    drawHairBack(ctx, app);

    const female = opts.gender === 'female';
    const shoe = '#39434c';
    const bottomColor = app.bottom;

    if (female) {
      // 腿 + 短袜
      fillRR(ctx, -18, -70, 14, 60, 7, app.skin);
      fillRR(ctx, 4, -70, 14, 60, 7, app.skin);
      fillRR(ctx, -19, -24, 16, 11, 5, '#f4efe6');
      fillRR(ctx, 3, -24, 16, 11, 5, '#f4efe6');
      // 鞋
      fillRR(ctx, -23, -13, 21, 13, 6, shoe);
      fillRR(ctx, 2, -13, 21, 13, 6, shoe);
      // 连衣裙上衣与短袖（与裙子同色）
      fillRR(ctx, -30, -160, 60, 64, 20, bottomColor);
      fillRR(ctx, -44, -156, 15, 40, 8, shade(bottomColor, -8));
      fillRR(ctx, 29, -156, 15, 40, 8, shade(bottomColor, -8));
      fillRR(ctx, -41, -124, 10, 34, 5, app.skin);
      fillRR(ctx, 31, -124, 10, 34, 5, app.skin);
      circle(ctx, -36, -88, 7, app.skin);
      circle(ctx, 36, -88, 7, app.skin);
      // 裙摆
      ctx.beginPath();
      ctx.moveTo(-26, -104);
      ctx.lineTo(26, -104);
      ctx.lineTo(38, -58);
      ctx.lineTo(-38, -58);
      ctx.closePath();
      ctx.fillStyle = bottomColor;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.28)';
      ctx.lineWidth = 1.6;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 10, -100);
        ctx.lineTo(i * 14, -60);
        ctx.stroke();
      }
      // 腰带分隔上衣与裙摆
      fillRR(ctx, -28, -110, 56, 9, 4, shade(bottomColor, -16));
    } else {
      // 腿
      fillRR(ctx, -19, -74, 16, 66, 8, bottomColor);
      fillRR(ctx, 3, -74, 16, 66, 8, bottomColor);
      // 鞋
      fillRR(ctx, -23, -13, 21, 13, 6, shoe);
      fillRR(ctx, 2, -13, 21, 13, 6, shoe);
      // 卫衣
      fillRR(ctx, -33, -160, 66, 94, 24, app.hoodie);
      fillRR(ctx, -16, -119, 32, 20, 10, shade(app.hoodie, -12));
      // 抽绳
      ctx.strokeStyle = 'rgba(255,255,255,.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -156);
      ctx.lineTo(-7, -136);
      ctx.moveTo(10, -156);
      ctx.lineTo(7, -136);
      ctx.stroke();
      // 手臂
      fillRR(ctx, -46, -154, 15, 70, 8, shade(app.hoodie, -12));
      fillRR(ctx, 31, -154, 15, 70, 8, shade(app.hoodie, -12));
      circle(ctx, -38.5, -80, 8, app.skin);
      circle(ctx, 38.5, -80, 8, app.skin);
    }

    // 脖子
    ctx.fillStyle = app.skin;
    ctx.fillRect(-7, -172, 14, 16);

    // 耳朵 + 头
    circle(ctx, -HEAD_R + 2, HEAD_Y + 2, 7, app.skin);
    circle(ctx, HEAD_R - 2, HEAD_Y + 2, 7, app.skin);
    circle(ctx, 0, HEAD_Y, HEAD_R, app.skin);

    // 脸
    ctx.fillStyle = '#3a322c';
    circle(ctx, -11, HEAD_Y + 6, 2.6, '#3a322c');
    circle(ctx, 11, HEAD_Y + 6, 2.6, '#3a322c');
    ctx.strokeStyle = '#b4695a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, HEAD_Y + 15, 7, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();
    ctx.fillStyle = 'rgba(235,156,134,.4)';
    ctx.beginPath();
    ctx.arc(-19, HEAD_Y + 14, 4.2, 0, Math.PI * 2);
    ctx.arc(19, HEAD_Y + 14, 4.2, 0, Math.PI * 2);
    ctx.fill();

    // 前层头发
    drawHairFront(ctx, app);

    // 配饰
    drawAccessory(ctx, app);

    ctx.restore();
  }

  window.DormAppearance = {
    DEFAULTS: DEFAULTS,
    HAIR_STYLES: HAIR_STYLES,
    ACCESSORIES: ACCESSORIES,
    COLOR_PRESETS: COLOR_PRESETS,
    defaults: defaults,
    normalize: normalize,
    shade: shade,
    drawAvatar: drawAvatar
  };
})();
