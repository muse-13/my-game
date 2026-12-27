/* ============================================================
 *  星际快递 · STELLAR EXPRESS
 *  原生 JavaScript 实现，无任何外部依赖
 *  玩法：收集能量包 → 送回中央空间站得分，躲避陨石
 * ============================================================ */
(() => {
  'use strict';

  /* ---------------- 常量 ---------------- */
  const TAU = Math.PI * 2;
  const STORAGE_BEST = 'stellar-express-best';
  const STORAGE_MUTE = 'stellar-express-mute';

  const MAX_LIVES = 3;      // 生命数
  const MAX_CARGO = 3;      // 单次最多携带能量包数
  const PACK_SCORE = 100;   // 每包得分
  const LEVEL_STEP = 250;   // 每多少分提升一级危险度
  const SHIP_SPEED = 300;   // 飞船最大速度（像素/秒）
  const PACK_IN_FIELD = 2;  // 场上同时存在的能量包数量

  /* ---------------- DOM ---------------- */
  const $ = (id) => document.getElementById(id);
  const canvas = $('game');
  const ctx = canvas.getContext('2d');

  const hud = $('hud');
  const elScore = $('score');
  const elBest = $('best');
  const elLives = $('lives');
  const elCargo = $('cargo');
  const elLevel = $('levelLabel');
  const elToast = $('toast');
  const btnMute = $('btnMute');
  const btnPause = $('btnPause');

  const screens = {
    start: $('screenStart'),
    pause: $('screenPause'),
    over: $('screenOver'),
  };

  /* ---------------- 全局状态 ---------------- */
  const G = {
    mode: 'menu',        // menu | play | pause | over
    score: 0,
    best: 0,
    lives: MAX_LIVES,
    cargo: 0,
    level: 1,
    time: 0,
    shake: 0,
    hitFlash: 0,
    deliverFlash: 0,
    muted: false,
    newRecord: false,
    shipDead: false,
  };

  try { G.best = Math.max(0, parseInt(localStorage.getItem(STORAGE_BEST) || '0', 10) || 0); } catch (e) { /* 忽略 */ }
  try { G.muted = localStorage.getItem(STORAGE_MUTE) === '1'; } catch (e) { /* 忽略 */ }

  let W = 0, H = 0, DPR = 1;

  /* ---------------- 实体 ---------------- */
  const player = { x: 0, y: 0, vx: 0, vy: 0, r: 15, angle: -Math.PI / 2, invuln: 0, thrust: 0 };
  const station = { x: 0, y: 0, r: 54 };

  let asteroids = [];
  let packs = [];
  let particles = [];
  let floaters = [];
  let stars = [];

  let asteroidTimer = 0;
  let packTimer = 0;

  /* ---------------- 小工具 ---------------- */
  const rand = (a, b) => a + Math.random() * (b - a);
  const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };
  const clamp = (v, a, b) => (v < a ? a : (v > b ? b : v));

  /* ---------------- 像素精灵（离屏预渲染） ---------------- */
  const SHIP_MAP = [
    '.....#.....',
    '.....#.....',
    '....###....',
    '....###....',
    '...#+#+#...',
    '...#+#+#...',
    '..#######..',
    '..#.###.#..',
    '.##.###.##.',
    '###########',
    '#.##...##.#',
  ];

  const PACK_MAP = [
    '...#...',
    '..#+#..',
    '.#+++#.',
    '#++#++#',
    '.#+++#.',
    '..#+#..',
    '...#...',
  ];

  function makeSprite(rows, palette, px) {
    const h = rows.length;
    const w = rows[0].length;
    const c = document.createElement('canvas');
    c.width = w * px;
    c.height = h * px;
    const g = c.getContext('2d');
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = rows[y][x];
        if (ch === '.') continue;
        g.fillStyle = palette[ch] || '#ffffff';
        g.fillRect(x * px, y * px, px, px);
      }
    }
    return c;
  }

  const SPRITE_SHIP = makeSprite(SHIP_MAP, { '#': '#58e8ff', '+': '#f2feff' }, 3);
  const SPRITE_PACK = makeSprite(PACK_MAP, { '#': '#7dff5c', '+': '#f2ffe9' }, 4);

  /* ---------------- 画布尺寸 ---------------- */
  function resize() {
    W = Math.max(320, window.innerWidth);
    H = Math.max(320, window.innerHeight);
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(W * DPR));
    canvas.height = Math.max(1, Math.round(H * DPR));
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';

    station.x = W / 2;
    station.y = H / 2;
    station.r = clamp(Math.min(W, H) * 0.085, 34, 64);

    makeStars();
    clampInside(player);
    for (const p of packs) clampInside(p);
  }

  function clampInside(o) {
    const pad = (o.r || 14) + 6;
    o.x = clamp(o.x, pad, W - pad);
    o.y = clamp(o.y, pad, H - pad);
  }

  function makeStars() {
    stars = [];
    const n = Math.round(clamp((W * H) / 9000, 60, 170));
    for (let i = 0; i < n; i++) {
      const r = Math.random();
      stars.push({
        x: Math.random(),
        y: Math.random(),
        s: r < 0.78 ? 1 : 2,
        ph: Math.random() * TAU,
        sp: 0.6 + Math.random() * 1.8,
        drift: 3 + Math.random() * 10,
        c: r < 0.2 ? '#9ecbff' : (r < 0.6 ? '#ffffff' : '#ffd9a0'),
      });
    }
    for (let i = 0; i < 8; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random(),
        s: 3,
        ph: Math.random() * TAU,
        sp: 0.4 + Math.random() * 0.7,
        drift: 2 + Math.random() * 5,
        c: '#aef3ff',
        cross: true,
      });
    }
  }

  /* ---------------- 难度曲线 ---------------- */
  function speedMul() {
    return Math.min(1 + (G.level - 1) * 0.14, 2.6);
  }

  function targetAsteroids() {
    return Math.min(3 + Math.floor((G.level - 1) * 1.6), 16);
  }

  function refreshLevel() {
    const lv = 1 + Math.floor(G.score / LEVEL_STEP);
    if (lv > G.level) {
      G.level = lv;
      asteroidTimer = 0; // 立即开始补充新陨石
      G.shake = Math.max(G.shake, 6);
      sfxLevel();
      showToast('危险等级 LV.' + lv + ' · 陨石更多更快');
      updateHud(true);
    }
  }

  /* ---------------- 生成物 ---------------- */
  function spawnAsteroid(initial) {
    const r = rand(15, 29);
    let x, y, ang;

    if (initial) {
      let tries = 0;
      do {
        x = rand(r + 10, W - r - 10);
        y = rand(r + 10, H - r - 10);
        tries++;
      } while (tries < 40 && (
        dist2(x, y, station.x, station.y) < (station.r + r + 36) * (station.r + r + 36) ||
        dist2(x, y, player.x, player.y) < 120 * 120
      ));
      ang = rand(0, TAU);
    } else {
      const side = Math.floor(rand(0, 4));
      const m = r + 34;
      if (side === 0) { x = rand(0, W); y = -m; ang = Math.PI / 2 + rand(-0.5, 0.5); }
      else if (side === 1) { x = W + m; y = rand(0, H); ang = Math.PI + rand(-0.5, 0.5); }
      else if (side === 2) { x = rand(0, W); y = H + m; ang = -Math.PI / 2 + rand(-0.5, 0.5); }
      else { x = -m; y = rand(0, H); ang = rand(-0.5, 0.5); }
    }

    const verts = [];
    const n = 8 + Math.floor(rand(0, 4));
    for (let i = 0; i < n; i++) {
      verts.push({ a: (i / n) * TAU, k: 0.68 + Math.random() * 0.42 });
    }

    asteroids.push({
      x, y, r,
      dirX: Math.cos(ang),
      dirY: Math.sin(ang),
      base: rand(48, 96),
      rot: rand(0, TAU),
      spin: rand(-1.1, 1.1),
      verts,
      dead: false,
    });
  }

  function moveAsteroid(a, sm, dt) {
    a.x += a.dirX * a.base * sm * dt;
    a.y += a.dirY * a.base * sm * dt;
    a.rot += a.spin * dt;
    const m = a.r + 26;
    if (a.x < -m) a.x = W + m;
    else if (a.x > W + m) a.x = -m;
    if (a.y < -m) a.y = H + m;
    else if (a.y > H + m) a.y = -m;
  }

  function spawnPack() {
    const r = 15;
    const pad = 52;
    let x, y, tries = 0;
    do {
      x = rand(pad, W - pad);
      y = rand(pad, H - pad);
      tries++;
    } while (tries < 40 && (
      dist2(x, y, station.x, station.y) < (station.r + 96) * (station.r + 96) ||
      dist2(x, y, player.x, player.y) < 140 * 140 ||
      packs.some((p) => dist2(x, y, p.x, p.y) < 100 * 100)
    ));
    packs.push({ x, y, r, ph: rand(0, TAU), got: false });
  }

  function burst(x, y, color, n, speed) {
    if (particles.length > 360) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const sp = speed * (0.25 + Math.random() * 0.9);
      const life = 0.3 + Math.random() * 0.45;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life,
        max: life,
        size: Math.random() < 0.3 ? 3 : 2,
        color,
      });
    }
  }

  /* ---------------- 音频（Web Audio 合成） ---------------- */
  let audioCtx = null;

  function ensureAudio() {
    if (audioCtx) {
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { audioCtx = new AC(); } catch (e) { audioCtx = null; }
  }

  function tone(freq, dur, opt) {
    if (!audioCtx || G.muted) return;
    opt = opt || {};
    const t0 = audioCtx.currentTime + (opt.delay || 0);
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = opt.type || 'square';
    o.frequency.setValueAtTime(freq, t0);
    if (opt.slideTo) {
      o.frequency.exponentialRampToValueAtTime(Math.max(30, opt.slideTo), t0 + dur);
    }
    const vol = opt.vol || 0.055;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.03);
  }

  function sfxPickup() {
    tone(660, 0.07, { type: 'square', vol: 0.05 });
    tone(990, 0.09, { type: 'square', vol: 0.05, delay: 0.06 });
  }
  function sfxDeliver() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.12, { type: 'triangle', vol: 0.07, delay: i * 0.07 }));
  }
  function sfxHit() {
    tone(220, 0.28, { type: 'sawtooth', vol: 0.09, slideTo: 50 });
    tone(90, 0.3, { type: 'square', vol: 0.07, slideTo: 40 });
  }
  function sfxGameOver() {
    [392, 330, 262, 196].forEach((f, i) => tone(f, 0.22, { type: 'sawtooth', vol: 0.07, delay: i * 0.14, slideTo: f * 0.8 }));
  }
  function sfxStart() {
    [392, 523, 659].forEach((f, i) => tone(f, 0.1, { type: 'square', vol: 0.055, delay: i * 0.08 }));
  }
  function sfxLevel() {
    tone(440, 0.1, { type: 'square', vol: 0.05 });
    tone(660, 0.12, { type: 'square', vol: 0.05, delay: 0.09 });
    tone(880, 0.14, { type: 'square', vol: 0.05, delay: 0.18 });
  }

  function toggleMute() {
    G.muted = !G.muted;
    try { localStorage.setItem(STORAGE_MUTE, G.muted ? '1' : '0'); } catch (e) { /* 忽略 */ }
    refreshMuteUi();
  }

  function refreshMuteUi() {
    btnMute.textContent = G.muted ? '🔇' : '🔊';
    btnMute.classList.toggle('off', G.muted);
    btnMute.setAttribute('aria-pressed', G.muted ? 'true' : 'false');
  }

  /* ---------------- HUD ---------------- */
  const hudCache = { score: -1, best: -1, lives: -1, cargo: -1, level: -1 };

  function renderLives() {
    let html = '';
    for (let i = 0; i < MAX_LIVES; i++) {
      html += '<i class="life' + (i < G.lives ? '' : ' empty') + '"></i>';
    }
    elLives.innerHTML = html;
  }

  function updateHud(force) {
    if (force || hudCache.score !== G.score) {
      elScore.textContent = String(G.score);
      hudCache.score = G.score;
    }
    const bestShown = Math.max(G.best, G.score);
    if (force || hudCache.best !== bestShown) {
      elBest.textContent = String(bestShown);
      hudCache.best = bestShown;
    }
    if (force || hudCache.lives !== G.lives) {
      renderLives();
      hudCache.lives = G.lives;
    }
    if (force || hudCache.cargo !== G.cargo) {
      elCargo.textContent = G.cargo + '/' + MAX_CARGO;
      hudCache.cargo = G.cargo;
    }
    if (force || hudCache.level !== G.level) {
      elLevel.textContent = '危险 LV.' + G.level;
      hudCache.level = G.level;
    }
  }

  // toast
  let toastTimer = 0;
  function showToast(text, ms) {
    elToast.textContent = text;
    elToast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => elToast.classList.remove('show'), ms || 1500);
  }

  /* ---------------- 界面切换 ---------------- */
  function showScreen(name) {
    for (const key in screens) {
      screens[key].classList.toggle('hidden', key !== name);
    }
    hud.classList.toggle('hidden', name === 'start');
    if (name === 'start') {
      $('startBest').textContent = String(G.best);
    }
  }

  /* ---------------- 输入 ---------------- */
  const keys = Object.create(null);
  const joy = { active: false, id: null, bx: 0, by: 0, x: 0, y: 0, radius: 54 };

  function readInput() {
    let x = 0, y = 0;
    if (keys['ArrowLeft'] || keys['KeyA']) x -= 1;
    if (keys['ArrowRight'] || keys['KeyD']) x += 1;
    if (keys['ArrowUp'] || keys['KeyW']) y -= 1;
    if (keys['ArrowDown'] || keys['KeyS']) y += 1;
    if (joy.active) { x += joy.x; y += joy.y; }
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y };
  }

  function resetJoy() {
    joy.active = false;
    joy.id = null;
    joy.x = 0;
    joy.y = 0;
  }

  function clearKeys() {
    for (const k in keys) keys[k] = false;
  }

  // 触屏：浮动虚拟摇杆
  canvas.addEventListener('touchstart', (e) => {
    if (G.mode !== 'play') return;
    e.preventDefault();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (!joy.active) {
        joy.active = true;
        joy.id = t.identifier;
        joy.bx = t.clientX;
        joy.by = t.clientY;
        joy.x = 0;
        joy.y = 0;
      }
    }
  }, { passive: false });

  canvas.addEventListener('touchmove', (e) => {
    if (!joy.active) return;
    e.preventDefault();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joy.id) {
        const dx = t.clientX - joy.bx;
        const dy = t.clientY - joy.by;
        const len = Math.hypot(dx, dy);
        if (len < 8) {
          joy.x = 0;
          joy.y = 0;
        } else {
          const k = Math.min(1, len / joy.radius) / len;
          joy.x = dx * k;
          joy.y = dy * k;
        }
      }
    }
  }, { passive: false });

  function onTouchEnd(e) {
    if (!joy.active) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joy.id) {
        resetJoy();
      }
    }
  }
  canvas.addEventListener('touchend', onTouchEnd, { passive: true });
  canvas.addEventListener('touchcancel', onTouchEnd, { passive: true });

  // 键盘
  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight' || code === 'Space') {
      e.preventDefault();
    }
    keys[code] = true;

    if (code === 'KeyP' || code === 'Escape') {
      if (G.mode === 'play') pauseGame();
      else if (G.mode === 'pause') resumeGame();
      return;
    }
    if (code === 'KeyM') {
      toggleMute();
      return;
    }
    if (code === 'Enter' || code === 'Space') {
      if (G.mode === 'menu') startGame();
      else if (G.mode === 'over' && !screens.over.classList.contains('hidden')) startGame();
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  window.addEventListener('blur', clearKeys);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && G.mode === 'play') pauseGame();
  });

  /* ---------------- 流程控制 ---------------- */
  function resetGame() {
    G.score = 0;
    G.lives = MAX_LIVES;
    G.cargo = 0;
    G.level = 1;
    G.time = 0;
    G.shake = 0;
    G.hitFlash = 0;
    G.deliverFlash = 0;
    G.newRecord = false;
    G.shipDead = false;

    asteroids = [];
    packs = [];
    particles = [];
    floaters = [];
    asteroidTimer = 0;
    packTimer = 0;

    player.x = station.x;
    player.y = Math.min(H - 70, station.y + Math.max(150, H * 0.26));
    player.vx = 0;
    player.vy = 0;
    player.angle = -Math.PI / 2;
    player.invuln = 1.5;
    player.thrust = 0;

    resetJoy();
    clearKeys();

    const target = targetAsteroids();
    for (let i = 0; i < target; i++) spawnAsteroid(true);
    for (let i = 0; i < PACK_IN_FIELD; i++) spawnPack();
  }

  function startGame() {
    ensureAudio();
    resetGame();
    G.mode = 'play';
    showScreen(null);
    updateHud(true);
    sfxStart();
    showToast('收集能量包 → 送回中央空间站');
  }

  function pauseGame() {
    if (G.mode !== 'play') return;
    G.mode = 'pause';
    resetJoy();
    clearKeys();
    showScreen('pause');
  }

  function resumeGame() {
    if (G.mode !== 'pause') return;
    G.mode = 'play';
    showScreen(null);
  }

  function gameOver() {
    G.mode = 'over';
    G.shipDead = true;
    G.newRecord = G.score > G.best;
    if (G.newRecord) {
      G.best = G.score;
      try { localStorage.setItem(STORAGE_BEST, String(G.best)); } catch (e) { /* 忽略 */ }
    }
    sfxGameOver();
    G.shake = Math.max(G.shake, 22);
    burst(player.x, player.y, '#58e8ff', 26, 300);
    burst(player.x, player.y, '#ff5c8a', 18, 220);
    burst(player.x, player.y, '#ffffff', 10, 160);

    $('overScore').textContent = String(G.score);
    $('overBest').textContent = String(G.best);
    $('newRecord').classList.toggle('hidden', !G.newRecord);
    updateHud(true);

    setTimeout(() => {
      if (G.mode === 'over') showScreen('over');
    }, 650);
  }

  /* ---------------- 碰撞 / 得分 ---------------- */
  function shipHit(a) {
    G.lives -= 1;
    G.shake = Math.max(G.shake, 16);
    G.hitFlash = 1;
    player.invuln = 1.8;

    a.dead = true;
    burst(a.x, a.y, '#ff6b6b', 20, 240);
    burst(player.x, player.y, '#ff5c8a', 12, 160);
    sfxHit();

    // 飞船被弹开
    const ang = Math.atan2(player.y - a.y, player.x - a.x);
    player.vx += Math.cos(ang) * 260;
    player.vy += Math.sin(ang) * 260;

    updateHud(true);

    if (G.lives <= 0) {
      gameOver();
    } else {
      showToast('损失一条命！剩余 ' + G.lives);
    }
  }

  /* ---------------- 更新：游戏逻辑 ---------------- */
  function update(dt) {
    G.time += dt;

    // ---- 玩家移动 ----
    const inp = readInput();
    const tx = inp.x * SHIP_SPEED;
    const ty = inp.y * SHIP_SPEED;
    const k = Math.min(1, 14 * dt);
    player.vx += (tx - player.vx) * k;
    player.vy += (ty - player.vy) * k;
    player.x += player.vx * dt;
    player.y += player.vy * dt;

    const pad = player.r + 8;
    if (player.x < pad) { player.x = pad; player.vx = Math.max(0, player.vx); }
    if (player.x > W - pad) { player.x = W - pad; player.vx = Math.min(0, player.vx); }
    if (player.y < pad) { player.y = pad; player.vy = Math.max(0, player.vy); }
    if (player.y > H - pad) { player.y = H - pad; player.vy = Math.min(0, player.vy); }

    const sp = Math.hypot(player.vx, player.vy);
    if (sp > 24) player.angle = Math.atan2(player.vy, player.vx) + Math.PI / 2;
    player.thrust += (Math.min(1, sp / SHIP_SPEED) - player.thrust) * Math.min(1, 10 * dt);
    if (player.invuln > 0) player.invuln -= dt;

    // ---- 陨石移动 ----
    const sm = speedMul();
    for (const a of asteroids) moveAsteroid(a, sm, dt);

    // ---- 陨石碰撞 ----
    if (player.invuln <= 0) {
      for (const a of asteroids) {
        if (a.dead) continue;
        const rr = player.r + a.r * 0.8;
        if (dist2(player.x, player.y, a.x, a.y) < rr * rr) {
          shipHit(a);
          break;
        }
      }
    }
    if (asteroids.some((a) => a.dead)) asteroids = asteroids.filter((a) => !a.dead);

    if (G.mode !== 'play') return; // 撞毁后立即停止后续得分逻辑

    // ---- 拾取能量包 ----
    for (const p of packs) {
      const rr = player.r + p.r + 4;
      if (G.cargo < MAX_CARGO && dist2(player.x, player.y, p.x, p.y) < rr * rr) {
        p.got = true;
        G.cargo++;
        burst(p.x, p.y, '#9dff5c', 12, 140);
        floaters.push({ x: p.x, y: p.y - 12, text: '能量包 +1', color: '#c9ffa8', life: 0.9, max: 0.9, big: false });
        sfxPickup();
        updateHud(true);
      }
    }
    if (packs.some((p) => p.got)) packs = packs.filter((p) => !p.got);

    // ---- 空间站交付 ----
    if (G.cargo > 0) {
      const rr = station.r + 6;
      if (dist2(player.x, player.y, station.x, station.y) < rr * rr) {
        const gained = G.cargo * PACK_SCORE;
        G.score += gained;
        G.cargo = 0;
        G.deliverFlash = 1;
        G.shake = Math.max(G.shake, 4);
        floaters.push({ x: station.x, y: station.y - station.r - 10, text: '+' + gained, color: '#9dff5c', life: 1.1, max: 1.1, big: true });
        burst(station.x, station.y, '#9dff5c', 18, 190);
        burst(station.x, station.y, '#5ff6ff', 8, 120);
        sfxDeliver();
        refreshLevel();
        updateHud(true);
      }
    }

    // ---- 补充能量包 ----
    if (packs.length < PACK_IN_FIELD) {
      packTimer -= dt;
      if (packTimer <= 0) {
        spawnPack();
        packTimer = 0.9;
      }
    } else {
      packTimer = 0.3;
    }

    // ---- 补充陨石（随危险等级变多） ----
    asteroidTimer -= dt;
    if (asteroids.length < targetAsteroids() && asteroidTimer <= 0) {
      spawnAsteroid(false);
      asteroidTimer = 1.05;
    }

    updateFx(dt);
    updateHud(false);
  }

  // 菜单 / 结算背景的动态效果
  function ambient(dt) {
    G.time += dt;
    const sm = speedMul();
    for (const a of asteroids) moveAsteroid(a, sm, dt);
    updateFx(dt);
  }

  function updateFx(dt) {
    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
    }
    if (particles.length) particles = particles.filter((p) => p.life > 0);

    for (const f of floaters) {
      f.y -= 34 * dt;
      f.life -= dt;
    }
    if (floaters.length) floaters = floaters.filter((f) => f.life > 0);

    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 46);
    if (G.hitFlash > 0) G.hitFlash = Math.max(0, G.hitFlash - dt * 2.4);
    if (G.deliverFlash > 0) G.deliverFlash = Math.max(0, G.deliverFlash - dt * 2.6);
  }

  /* ============================================================
   *  绘制
   * ============================================================ */
  function draw() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    // 背景
    ctx.fillStyle = '#05060f';
    ctx.fillRect(0, 0, W, H);
    drawStars();

    // 世界（带屏幕震动）
    const sx = G.shake > 0 ? (Math.random() * 2 - 1) * G.shake : 0;
    const sy = G.shake > 0 ? (Math.random() * 2 - 1) * G.shake : 0;
    ctx.save();
    ctx.translate(sx, sy);

    drawStation();
    drawPacks();
    drawAsteroids();
    if (!G.shipDead) drawPlayer();
    drawParticles();
    drawFloaters();
    drawGuide();

    ctx.restore();

    drawJoystick();
    drawEdgeFx();
  }

  function drawStars() {
    for (const s of stars) {
      const x = s.x * W;
      const y = ((s.y * H + G.time * s.drift) % (H + 12)) - 6;
      const a = 0.3 + 0.7 * Math.abs(Math.sin(G.time * s.sp + s.ph));
      ctx.globalAlpha = a;
      ctx.fillStyle = s.c;
      if (s.cross) {
        ctx.fillRect(x - 4, y - 0.5, 8, 1);
        ctx.fillRect(x - 0.5, y - 4, 1, 8);
      } else {
        ctx.fillRect(Math.round(x), Math.round(y), s.s, s.s);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawStation() {
    const t = G.time;
    const r = station.r;
    const carrying = G.cargo > 0;

    ctx.save();
    ctx.translate(station.x, station.y);

    // 外圈氛围光
    const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.9);
    glow.addColorStop(0, carrying ? 'rgba(157,255,92,.18)' : 'rgba(54,201,255,.12)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.9, 0, TAU);
    ctx.fill();

    // 外六边形（缓慢旋转）
    ctx.save();
    ctx.rotate(t * 0.25);
    ctx.strokeStyle = carrying ? '#9dff5c' : '#36c9ff';
    ctx.shadowColor = carrying ? '#9dff5c' : '#36c9ff';
    ctx.shadowBlur = 16;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'miter';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    // 六个节点方块
    ctx.fillStyle = '#ffffff';
    ctx.shadowBlur = 8;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      ctx.fillRect(Math.cos(a) * r - 2, Math.sin(a) * r - 2, 4, 4);
    }
    ctx.restore();

    // 内圈虚线（反向旋转）
    ctx.save();
    ctx.rotate(-t * 0.5);
    ctx.strokeStyle = 'rgba(120,220,255,.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // 核心
    const cr = r * 0.22 * (1 + Math.sin(t * 3) * 0.08);
    ctx.fillStyle = carrying ? '#9dff5c' : '#36c9ff';
    ctx.shadowColor = carrying ? '#9dff5c' : '#36c9ff';
    ctx.shadowBlur = 14 + Math.sin(t * 4) * 6;
    ctx.beginPath();
    ctx.arc(0, 0, cr, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;

    // 文字标签
    ctx.font = 'bold 11px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = carrying ? '#c8ffb0' : 'rgba(150,220,255,.75)';
    ctx.fillText(carrying ? '交付点' : '空间站', 0, r + 22);

    ctx.restore();
  }

  function drawPacks() {
    for (const p of packs) {
      const bob = Math.sin(G.time * 3 + p.ph) * 3;
      const x = p.x;
      const y = p.y + bob;

      ctx.save();
      ctx.translate(x, y);

      // 脉冲光圈
      const pulseR = p.r + 8 + Math.sin(G.time * 4 + p.ph) * 2.5;
      ctx.strokeStyle = 'rgba(157,255,92,' + (0.35 + Math.sin(G.time * 4 + p.ph) * 0.2) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, pulseR, 0, TAU);
      ctx.stroke();

      // 像素能量包
      ctx.shadowColor = '#9dff5c';
      ctx.shadowBlur = 16;
      ctx.drawImage(SPRITE_PACK, -SPRITE_PACK.width / 2, -SPRITE_PACK.height / 2);

      ctx.restore();
    }
  }

  function drawAsteroids() {
    for (const a of asteroids) {
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.rot);

      ctx.beginPath();
      for (let i = 0; i < a.verts.length; i++) {
        const v = a.verts[i];
        const px = Math.cos(v.a) * a.r * v.k;
        const py = Math.sin(v.a) * a.r * v.k;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();

      ctx.fillStyle = 'rgba(40, 12, 22, 0.88)';
      ctx.fill();

      ctx.strokeStyle = '#ff6b6b';
      ctx.lineWidth = 2.5;
      ctx.lineJoin = 'miter';
      ctx.shadowColor = '#ff6b6b';
      ctx.shadowBlur = 12;
      ctx.stroke();

      // 内部裂纹
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,140,140,.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-a.r * 0.3, -a.r * 0.1);
      ctx.lineTo(a.r * 0.05, a.r * 0.25);
      ctx.lineTo(a.r * 0.36, a.r * 0.1);
      ctx.stroke();

      ctx.restore();
    }
  }

  function drawPlayer() {
    const blink = player.invuln > 0 && Math.floor(G.time * 14) % 2 === 0;

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);

    // 引擎火焰
    if (player.thrust > 0.15) {
      const f = 5 + Math.sin(G.time * 40) * 2 + player.thrust * 4;
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#ffb347';
      ctx.shadowColor = '#ffb347';
      ctx.shadowBlur = 14;
      ctx.fillRect(-4, 15, 8, f);
      ctx.fillStyle = '#fff3c4';
      ctx.fillRect(-2, 15, 4, f * 0.6);
      ctx.globalAlpha = 1;
    }

    // 机身（像素精灵）
    ctx.globalAlpha = blink ? 0.32 : 1;
    ctx.shadowColor = '#58e8ff';
    ctx.shadowBlur = 16;
    ctx.drawImage(SPRITE_SHIP, -SPRITE_SHIP.width / 2, -SPRITE_SHIP.height / 2);

    ctx.restore();

    // 无敌护盾圈
    if (player.invuln > 0) {
      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.strokeStyle = 'rgba(170,255,255,' + (0.35 + Math.sin(G.time * 16) * 0.25) + ')';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.shadowColor = '#9df';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(0, 0, player.r + 10, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // 货舱小方块（船上方 3 格）
    const pipY = player.y - player.r - 18;
    const pipX0 = player.x - 8;
    for (let i = 0; i < MAX_CARGO; i++) {
      const on = i < G.cargo;
      if (on) {
        ctx.fillStyle = '#9dff5c';
        ctx.shadowColor = '#9dff5c';
        ctx.shadowBlur = 8;
      } else {
        ctx.fillStyle = 'rgba(120,160,140,.28)';
        ctx.shadowBlur = 0;
      }
      ctx.fillRect(pipX0 + i * 8 - 2.5, pipY - 2.5, 5, 5);
    }
    ctx.shadowBlur = 0;
  }

  function drawParticles() {
    for (const p of particles) {
      const k = Math.max(0, p.life / p.max);
      ctx.globalAlpha = k;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawFloaters() {
    ctx.textAlign = 'center';
    for (const f of floaters) {
      const k = Math.max(0, Math.min(1, f.life / f.max));
      ctx.globalAlpha = k;
      ctx.font = (f.big ? 'bold 20px ' : 'bold 13px ') + 'ui-monospace, Consolas, monospace';
      ctx.fillStyle = f.color;
      ctx.shadowColor = f.color;
      ctx.shadowBlur = 12;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  function drawGuide() {
    if (G.mode !== 'play') return;

    let tx, ty;
    if (G.cargo > 0) {
      tx = station.x;
      ty = station.y;
      if (dist2(player.x, player.y, tx, ty) < (station.r + 26) * (station.r + 26)) return;
    } else {
      if (!packs.length) return;
      let best = null;
      let bd = Infinity;
      for (const p of packs) {
        const d = dist2(player.x, player.y, p.x, p.y);
        if (d < bd) { bd = d; best = p; }
      }
      tx = best.x;
      ty = best.y;
      if (bd < 70 * 70) return;
    }

    const ang = Math.atan2(ty - player.y, tx - player.x);
    const pulse = 1 + Math.sin(G.time * 7) * 0.15;

    ctx.save();
    ctx.translate(player.x + Math.cos(ang) * 36, player.y + Math.sin(ang) * 36);
    ctx.rotate(ang);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#9dff5c';
    ctx.shadowColor = '#9dff5c';
    ctx.shadowBlur = 10;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-5, -6);
    ctx.lineTo(-1, 0);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawJoystick() {
    if (!joy.active) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(110,240,255,.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(joy.bx, joy.by, joy.radius, 0, TAU);
    ctx.stroke();

    ctx.fillStyle = 'rgba(110,240,255,.3)';
    ctx.strokeStyle = '#8ef6ff';
    ctx.shadowColor = '#5ff6ff';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(joy.bx + joy.x * joy.radius, joy.by + joy.y * joy.radius, 22, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawEdgeFx() {
    // 受击红晕
    if (G.hitFlash > 0) {
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.24, W / 2, H / 2, Math.max(W, H) * 0.72);
      g.addColorStop(0, 'rgba(255,60,90,0)');
      g.addColorStop(1, 'rgba(255,60,90,' + (G.hitFlash * 0.55) + ')');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    // 交付绿闪
    if (G.deliverFlash > 0) {
      ctx.fillStyle = 'rgba(157,255,92,' + (G.deliverFlash * 0.12) + ')';
      ctx.fillRect(0, 0, W, H);
    }
    // 暗角
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.4, W / 2, H / 2, Math.max(W, H) * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  /* ---------------- 主循环 ---------------- */
  let lastT = performance.now();

  function frame(now) {
    const dt = Math.min(0.033, (now - lastT) / 1000);
    lastT = now;

    if (G.mode === 'play') {
      update(dt);
    } else if (G.mode === 'menu' || G.mode === 'over') {
      ambient(dt);
    }
    // pause 时画面静止

    draw();
    requestAnimationFrame(frame);
  }

  /* ---------------- 按钮绑定 ---------------- */
  $('btnStart').addEventListener('click', (e) => {
    e.currentTarget.blur();
    startGame();
  });
  $('btnResume').addEventListener('click', (e) => {
    e.currentTarget.blur();
    resumeGame();
  });
  $('btnRestartPause').addEventListener('click', (e) => {
    e.currentTarget.blur();
    startGame();
  });
  $('btnRestart').addEventListener('click', (e) => {
    e.currentTarget.blur();
    startGame();
  });
  btnPause.addEventListener('click', (e) => {
    e.currentTarget.blur();
    pauseGame();
  });
  btnMute.addEventListener('click', (e) => {
    e.currentTarget.blur();
    toggleMute();
  });

  /* ---------------- 初始化 ---------------- */
  resize();
  resetGame();          // 让菜单背后也有星舰与陨石场景
  refreshMuteUi();
  updateHud(true);
  showScreen('start');
  window.addEventListener('resize', resize);

  requestAnimationFrame(frame);
})();
