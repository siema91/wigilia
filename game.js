// =====================================================================
//  Operacja: Wigilia – silnik gry: mapa, ruch, mgła, role, prezenty, narada
// =====================================================================
const Game = (() => {
  const SPEED = 230;      // prędkość chodzenia (jednostek/s)
  const VIEW_H = 560;     // ile jednostek świata widać w pionie
  const VIS_R = 175;      // promień widzenia wokół postaci

  // ---------------- Rysowanie mapy (raz, do bufora) ----------------
  let mapCanvas = null, mapCanvasS = '';

  function seeded(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

  // rysujemy dużą mapę bazową, pomniejszoną do aktualnego rozmiaru (MAP.s)
  function buildMap() {
    const B = MAP.base;
    const c = document.createElement('canvas');
    c.width = Math.ceil(MAP.W); c.height = Math.ceil(MAP.H);
    const g = c.getContext('2d');
    g.scale(MAP.s, MAP.s);

    // tło: noc ze śniegiem
    g.fillStyle = '#121a33'; g.fillRect(0, 0, B.W, B.H);
    const rnd = seeded(7);
    g.fillStyle = 'rgba(255,255,255,.35)';
    for (let i = 0; i < 500; i++) { g.beginPath(); g.arc(rnd() * B.W, rnd() * B.H, 1 + rnd() * 2, 0, 7); g.fill(); }

    // ściany: obrys każdego obszaru
    g.fillStyle = '#3a2a2e';
    for (const a of B.areas) g.fillRect(a.x - 18, a.y - 22, a.w + 36, a.h + 40);
    // girlandy na górnych ścianach pokoi
    for (const a of B.areas) if (!a.corridor) garland(g, a.x, a.x + a.w, a.y - 11);
    // podłogi: najpierw korytarze, potem pokoje
    for (const a of B.areas) if (a.corridor) floor(g, { ...a, floor: '#6b5440', floor2: '#5d4836', pattern: 'planks' });
    for (const a of B.areas) if (!a.corridor) floor(g, a);
    // nazwy pokoi
    g.font = 'bold 30px system-ui, sans-serif'; g.fillStyle = 'rgba(255,255,255,.28)'; g.textAlign = 'left';
    for (const a of B.areas) if (!a.corridor) g.fillText(a.name, a.x + 18, a.y + 40);
    // obiekty na podłodze i meble
    for (const o of B.objects) drawObject(g, o);
    for (const o of B.obstacles) drawObstacle(g, o);
    mapCanvas = c; mapCanvasS = MAP.size;
  }

  function garland(g, x1, x2, y) {
    g.strokeStyle = '#2f7d3c'; g.lineWidth = 6; g.beginPath();
    for (let x = x1; x <= x2; x += 40) { g.quadraticCurveTo(x - 20, y + 8, x, y); }
    g.stroke();
    const cols = ['#ff4d4d', '#ffd84d', '#4dd2ff', '#7dff6b'];
    let i = 0;
    for (let x = x1 + 20; x < x2; x += 40) { g.fillStyle = cols[i++ % 4]; g.beginPath(); g.arc(x, y + 6, 5, 0, 7); g.fill(); }
  }

  function floor(g, a) {
    g.save(); g.beginPath(); g.rect(a.x, a.y, a.w, a.h); g.clip();
    g.fillStyle = a.floor; g.fillRect(a.x, a.y, a.w, a.h);
    const rnd = seeded(a.x * 7 + a.y + 3);
    if (a.pattern === 'planks') {
      g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2;
      for (let y = a.y, r = 0; y < a.y + a.h; y += 36, r++) {
        g.beginPath(); g.moveTo(a.x, y); g.lineTo(a.x + a.w, y); g.stroke();
        for (let x = a.x + (r % 2) * 90; x < a.x + a.w; x += 180) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 36); g.stroke(); }
      }
    } else if (a.pattern === 'checker') {
      g.fillStyle = a.floor2;
      for (let i = 0; i * 50 < a.w; i++) for (let j = 0; j * 50 < a.h; j++) if ((i + j) % 2) g.fillRect(a.x + i * 50, a.y + j * 50, 50, 50);
    } else if (a.pattern === 'carpet') {
      g.strokeStyle = a.floor2; g.lineWidth = 8; g.strokeRect(a.x + 30, a.y + 30, a.w - 60, a.h - 60);
      g.lineWidth = 3; g.strokeRect(a.x + 48, a.y + 48, a.w - 96, a.h - 96);
    } else if (a.pattern === 'straw') {
      g.lineWidth = 3;
      for (let i = 0; i < 500; i++) {
        const x = a.x + rnd() * a.w, y = a.y + rnd() * a.h, an = rnd() * 3.14, l = 10 + rnd() * 14;
        g.strokeStyle = rnd() < 0.5 ? '#e2c27c' : a.floor2;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke();
      }
    } else if (a.pattern === 'tiles') {
      g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2;
      for (let x = a.x; x < a.x + a.w; x += 80) { g.beginPath(); g.moveTo(x, a.y); g.lineTo(x, a.y + a.h); g.stroke(); }
      for (let y = a.y; y < a.y + a.h; y += 80) { g.beginPath(); g.moveTo(a.x, y); g.lineTo(a.x + a.w, y); g.stroke(); }
    }
    g.restore();
  }

  function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }

  function drawObject(g, o) {
    if (o.kind === 'chimney') {
      g.fillStyle = '#8c3b2e'; rr(g, o.x - 45, o.y - 45, 90, 90, 8); g.fill();
      g.strokeStyle = '#5e2219'; g.lineWidth = 3;
      for (let y = -45; y < 45; y += 18) { g.beginPath(); g.moveTo(o.x - 45, o.y + y); g.lineTo(o.x + 45, o.y + y); g.stroke(); }
      g.fillStyle = '#111'; rr(g, o.x - 28, o.y - 28, 56, 56, 6); g.fill();
      g.fillStyle = 'rgba(255,255,255,.5)'; g.font = 'bold 16px system-ui'; g.textAlign = 'center';
      g.fillText('Komin ' + o.id, o.x, o.y + 66);
    } else if (o.kind === 'fuse') {
      g.fillStyle = '#9aa3ad'; rr(g, o.x - 20, o.y - 30, 40, 60, 5); g.fill();
      g.fillStyle = '#ffd84d'; g.beginPath();
      g.moveTo(o.x + 4, o.y - 20); g.lineTo(o.x - 8, o.y + 2); g.lineTo(o.x, o.y + 2); g.lineTo(o.x - 4, o.y + 20); g.lineTo(o.x + 8, o.y - 4); g.lineTo(o.x, o.y - 4); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,.45)'; g.font = 'bold 14px system-ui'; g.textAlign = 'left';
      g.fillText('Bezpieczniki', o.x + 26, o.y + 6);
    } else if (o.kind === 'lights') {       // choineczka z lampkami
      g.fillStyle = '#6b4226'; g.fillRect(o.x - 5, o.y - 6, 10, 16);
      g.fillStyle = '#1f7a3a'; for (const [y, w] of [[0, 34], [-22, 26], [-42, 18]]) { g.beginPath(); g.moveTo(o.x - w, o.y + y); g.lineTo(o.x + w, o.y + y); g.lineTo(o.x, o.y + y - 34); g.closePath(); g.fill(); }
      ['#ff4d4d', '#ffd84d', '#4dd2ff', '#ff7ad9', '#ffd84d'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(o.x + [-18, 14, -6, 10, -2][i], o.y + [-6, -10, -28, -44, -62][i], 5, 0, 7); g.fill(); });
    } else if (o.kind === 'window') {       // zamarznięte okno
      g.fillStyle = '#7a4a2a'; rr(g, o.x - 34, o.y - 40, 68, 74, 5); g.fill();
      g.fillStyle = '#bfe3f7'; for (const [x, y] of [[-28, -34], [3, -34], [-28, 0], [3, 0]]) g.fillRect(o.x + x, o.y + y, 25, 28);
      g.fillStyle = 'rgba(255,255,255,.8)'; for (const [x, y, r] of [[-20, 22, 9], [18, 22, 11], [-22, -26, 7], [20, -28, 6]]) { g.beginPath(); g.arc(o.x + x, o.y + y, r, 0, 7); g.fill(); }
    } else if (o.kind === 'baubles') {      // pudło bombek
      g.fillStyle = '#9b6b3f'; rr(g, o.x - 38, o.y - 16, 76, 34, 5); g.fill();
      ['#e63946', '#3a86ff', '#ffd84d', '#2a9d4a'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(o.x - 26 + i * 17, o.y - 18 - (i % 2) * 6, 11, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(o.x - 29 + i * 17, o.y - 22 - (i % 2) * 6, 3, 0, 7); g.fill(); });
    } else if (o.kind === 'zone') {
      g.save(); g.beginPath(); g.rect(o.x, o.y, o.w, o.h); g.clip();
      g.strokeStyle = 'rgba(255,216,77,.6)'; g.lineWidth = 14;
      for (let d = -o.h; d < o.w + o.h; d += 40) { g.beginPath(); g.moveTo(o.x + d, o.y); g.lineTo(o.x + d + o.h, o.y + o.h); g.stroke(); }
      g.restore();
      g.strokeStyle = '#ffd84d'; g.lineWidth = 4; g.strokeRect(o.x, o.y, o.w, o.h);
      g.fillStyle = 'rgba(0,0,0,.55)'; g.font = 'bold 16px system-ui'; g.textAlign = 'center';
      g.fillText('BRAMA ZAGRODY', o.x + o.w / 2, o.y + o.h + 20);
    }
  }

  function drawObstacle(g, o) {
    const cx = o.x + o.w / 2, by = o.y + o.h;
    switch (o.kind) {
      case 'tree': {
        g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(cx, by - 10, 90, 28, 0, 0, 7); g.fill();
        g.fillStyle = '#6b4226'; g.fillRect(cx - 14, by - 50, 28, 45);
        const lv = [[by - 40, 95, 110], [by - 110, 78, 100], [by - 175, 58, 90]];
        for (const [y, w, h] of lv) {
          g.fillStyle = '#1f7a3a'; g.beginPath(); g.moveTo(cx - w, y); g.lineTo(cx + w, y); g.lineTo(cx, y - h); g.closePath(); g.fill();
          g.fillStyle = '#2a9a4a'; g.beginPath(); g.moveTo(cx - w * 0.2, y); g.lineTo(cx + w, y); g.lineTo(cx, y - h); g.closePath(); g.fill();
        }
        const cols = ['#ff4d4d', '#ffd84d', '#4dd2ff', '#ff7ad9'], rnd = seeded(3);
        for (let i = 0; i < 18; i++) {
          const t = rnd(), y = by - 50 - t * 200, w = 85 * (1 - t * 0.75);
          g.fillStyle = cols[i % 4]; g.beginPath(); g.arc(cx + (rnd() - 0.5) * 1.6 * w, y, 7, 0, 7); g.fill();
        }
        star(g, cx, by - 268, 22, '#ffd84d');
        break;
      }
      case 'bell':
        g.fillStyle = '#7a4a2a'; rr(g, o.x, o.y, o.w, o.h, 6); g.fill();
        g.fillStyle = '#f2c230'; g.beginPath(); g.moveTo(cx - 22, o.y + 8); g.quadraticCurveTo(cx - 20, o.y - 34, cx, o.y - 36);
        g.quadraticCurveTo(cx + 20, o.y - 34, cx + 22, o.y + 8); g.closePath(); g.fill();
        g.fillStyle = '#c99a1a'; g.beginPath(); g.arc(cx, o.y + 10, 6, 0, 7); g.fill();
        break;
      case 'bench':
        g.fillStyle = '#6e4526'; rr(g, o.x, o.y, o.w, o.h, 6); g.fill();
        g.fillStyle = '#8a5a34'; rr(g, o.x + 6, o.y + 6, o.w - 12, o.h - 22, 4); g.fill();
        g.fillStyle = '#e63946'; g.fillRect(o.x + 30, o.y + 14, 26, 26);
        g.fillStyle = '#3a86ff'; g.fillRect(o.x + 62, o.y + 20, 22, 22);
        g.fillStyle = '#ffd84d'; g.fillRect(o.x + 90, o.y + 12, 20, 20);
        g.fillStyle = '#999'; g.fillRect(o.x + 130, o.y + 20, 40, 10); g.fillStyle = '#6b4226'; g.fillRect(o.x + 150, o.y + 30, 8, 22);
        break;
      case 'oven':
        g.fillStyle = '#5c6670'; rr(g, o.x, o.y, o.w, o.h, 10); g.fill();
        g.fillStyle = '#2a2f35'; rr(g, o.x + 25, o.y + 40, o.w - 50, o.h - 60, 8); g.fill();
        g.fillStyle = '#ff9a3c'; rr(g, o.x + 35, o.y + 50, o.w - 70, o.h - 80, 6); g.fill();
        g.fillStyle = '#c0c6cc'; g.fillRect(o.x + 20, o.y + 14, o.w - 40, 10);
        break;
      case 'counter': {
        g.fillStyle = '#d9d2c5'; rr(g, o.x, o.y, o.w, o.h, 8); g.fill();
        g.fillStyle = '#b07a46';
        for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(o.x + 40 + i * 45, o.y + o.h / 2, 14, 0, 7); g.fill(); }
        g.fillStyle = '#fff';
        for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(o.x + 40 + i * 45, o.y + o.h / 2 - 3, 5, 0, 7); g.fill(); }
        break;
      }
      case 'pen': {
        g.fillStyle = '#e8c860'; g.fillRect(o.x, o.y, o.w, o.h);
        g.strokeStyle = '#7a4a2a'; g.lineWidth = 8; g.strokeRect(o.x, o.y, o.w, o.h);
        g.lineWidth = 4; for (let x = o.x; x < o.x + o.w; x += 30) { g.beginPath(); g.moveTo(x, o.y - 8); g.lineTo(x, o.y + 8); g.stroke(); }
        reindeer(g, o.x + 80, o.y + 110); reindeer(g, o.x + 170, o.y + 150);
        break;
      }
      case 'sofa':
        g.fillStyle = '#7d2a3c'; rr(g, o.x, o.y - 14, o.w, o.h + 14, 14); g.fill();
        g.fillStyle = '#a83a50'; rr(g, o.x + 14, o.y + 14, (o.w - 32) / 2, o.h - 22, 8); g.fill(); rr(g, cx + 2, o.y + 14, (o.w - 32) / 2, o.h - 22, 8); g.fill();
        break;
      case 'btable':
        g.fillStyle = '#7a4a2a'; rr(g, o.x, o.y, o.w, o.h, 8); g.fill();
        ['#e63946', '#ffd84d', '#3a86ff', '#ff7ad9', '#2a9d4a'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(o.x + 26 + i * 32, o.y + 22, 13, 0, 7); g.fill(); g.fillStyle = '#d4a017'; g.fillRect(o.x + 23 + i * 32, o.y + 5, 6, 6); });
        break;
      case 'trough':
        g.fillStyle = '#7a4a2a'; rr(g, o.x, o.y, o.w, o.h, 8); g.fill();
        g.fillStyle = '#5bb8ff'; rr(g, o.x + 8, o.y + 8, o.w - 16, o.h - 16, 6); g.fill();
        break;
      case 'sleigh': {
        g.fillStyle = '#d4a017'; g.fillRect(o.x + 10, by - 18, o.w - 20, 8);
        g.beginPath(); g.arc(o.x + o.w - 10, by - 34, 20, -1.6, 1.6); g.lineWidth = 8; g.strokeStyle = '#d4a017'; g.stroke();
        g.fillStyle = '#c0392b'; rr(g, o.x, o.y + 30, o.w - 30, o.h - 60, 30); g.fill();
        g.fillStyle = '#e74c3c'; rr(g, o.x + 10, o.y + 40, o.w - 50, 30, 15); g.fill();
        g.fillStyle = '#8b5a2b'; g.beginPath(); g.ellipse(o.x + 120, o.y + 30, 70, 50, 0, 0, 7); g.fill();
        g.fillStyle = '#3a86ff'; g.fillRect(o.x + 90, o.y - 10, 30, 30); g.fillStyle = '#2a9d8f'; g.fillRect(o.x + 125, o.y, 26, 26);
        break;
      }
    }
  }

  function reindeer(g, x, y) {
    g.fillStyle = '#8b5a2b'; g.beginPath(); g.ellipse(x, y, 34, 20, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(x + 30, y - 24, 14, 16, 0, 0, 7); g.fill();
    g.strokeStyle = '#d9b38c'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(x + 24, y - 38); g.lineTo(x + 16, y - 58); g.moveTo(x + 19, y - 49); g.lineTo(x + 8, y - 52);
    g.moveTo(x + 36, y - 38); g.lineTo(x + 44, y - 58); g.moveTo(x + 41, y - 49); g.lineTo(x + 52, y - 52); g.stroke();
    g.fillStyle = '#e63946'; g.beginPath(); g.arc(x + 38, y - 18, 5, 0, 7); g.fill();
  }

  function star(g, x, y, r, col) {
    g.fillStyle = col; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    g.closePath(); g.fill();
  }

  // =====================================================================
  //  LOGIKA GRY – liczona tylko na telefonie gospodarza
  // =====================================================================
  const ACT_R = 80;                       // zasięg przycisku akcji
  // odnowienie kradzieży i sabotażu: [jeden Grinch, dwóch Grinchów]; każdy Grinch ma własne liczniki
  const STEAL_CD = [30, 35], START_CD = 20;
  const TASKS_PER = 5;                    // ile zadań dostaje każdy gracz (z 9)
  const BOT_TASK_T = 8;                   // ile sekund bot "robi" minigrę (jak człowiek)
  const T_ALARM = 3, T_DISCUSS = 45, T_VOTE = 20, T_RESULT = 7;
  // sabotaże Grincha: czas trwania (s); światło można naprawić wcześniej przy bezpiecznikach,
  // renifery trzeba zatrzymać (2–4 osoby w bramie zagrody, zależnie od liczby graczy), inaczej wygrywa Grinch
  const SAB_T = { light: 25, snow: 15, freeze: 12, deer: 30 };
  const GHOST_SAB = ['light', 'snow'];    // duch-Grinch może tylko drobne sabotaże
  const SAB_CD = [25, 30], SAB_GAP = 5;   // SAB_GAP: tyle s spokoju dla wszystkich po każdym sabotażu
  const SAB_START = 20, SAB_AFTER_MEET = 15;
  const SNOW_SLOW = 0.6, SNOW_GRINCH = 0.85;   // śnieżyca: Elfy mocno zwalniają, Grinch tylko trochę (wszyscy wyglądają jak bałwany)
  const ICE_GRINCH = 0.85;                // zamarzanie: wszyscy to kostki lodu, rusza się tylko Grinch
  const OFF_GRACE = 20;                   // po tylu sekundach bez telefonu zadania gracza przestają blokować Magię Świąt

  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const plural = n => n === 1 ? 'prezent' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? 'prezenty' : 'prezentów';

  function clearLine(x1, y1, x2, y2) {
    const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 10);
    for (let i = 1; i <= n; i++) if (!walkable(x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n)) return false;
    return true;
  }
  function newBrain() { return { path: [], wait: Math.random() * 2, stuck: 0, rep: 0 }; }

  // targets – punkty, do których bot lubi chodzić (prezenty, jego zadania)
  function botStep(o, dt, speed, targets) {
    const b = o.brain; o.moving = false;
    if (b.wait > 0) { b.wait -= dt; return; }
    if (!b.path.length) {
      if (targets && targets.length && Math.random() < 0.6) {
        const pr = targets[Math.floor(Math.random() * targets.length)];
        b.path = planPathTo(o.x, o.y, pr.x, pr.y);
      } else b.path = planPath(o.x, o.y, Math.floor(Math.random() * MAP.nodes.length));
      return;
    }
    const t = b.path[0], dx = t.x - o.x, dy = t.y - o.y, d = Math.hypot(dx, dy);
    if (d < 12) { b.path.shift(); if (!b.path.length) b.wait = 1 + Math.random() * 4; return; }
    const st = Math.min(d, speed * dt), ox = o.x, oy = o.y;
    moveWithCollision(o, dx / d * st, dy / d * st);
    o.moving = true;
    if (Math.hypot(o.x - ox, o.y - oy) < st * 0.3) {
      b.stuck += dt;
      if (b.stuck > 0.6) {
        b.stuck = 0; b.detours = (b.detours || 0) + 1;
        // utknął na meblu: krok w bok w wolne miejsce, potem dalej tą samą trasą
        let ok = false;
        if (b.detours <= 6) for (let k = 0; k < 16 && !ok; k++) {
          const a = Math.random() * Math.PI * 2, r = 70 + Math.random() * 110;
          const px = o.x + Math.cos(a) * r, py = o.y + Math.sin(a) * r;
          if (walkable(px, py) && clearLine(o.x, o.y, px, py)) { b.path.unshift({ x: px, y: py }); ok = true; }
        }
        if (!ok) { b.path = []; b.detours = 0; }
      }
    } else { b.stuck = 0; if (d < 30) b.detours = 0; }
  }

  // io.toAll(msg) – do wszystkich (łącznie z gospodarzem), io.toOne(id, msg) – do jednego gracza
  function createSim(players, io, weights = {}) {
    const n = players.length;
    const ps = {};
    players.forEach(p => ps[p.id] = {
      id: p.id, char: p.char, x: p.x, y: p.y, moving: false, bot: !!p.bot,
      brain: p.bot ? newBrain() : null, role: 'elf', ghost: false, bell: false, cd: START_CD, sabCd: SAB_START, sabUsed: [], sabLast: null
    });
    const all = () => Object.values(ps);
    const alive = () => all().filter(p => !p.ghost);

    // role: 4–6 graczy = 1 Grinch, 7–8 = 2 Grinche
    const gCount = n >= 7 ? 2 : 1;
    const stealCd = STEAL_CD[gCount - 1], sabCdT = SAB_CD[gCount - 1];
    const forced = players.filter(p => p.forceGrinch).map(p => p.id);   // tylko tryb testowy
    // losowanie z wagami: kto niedawno był Grinchem, ma mniejszą szansę (ale nigdy zerową)
    const draw = players.filter(p => !p.forceGrinch).map(p => ({ id: p.id, k: -Math.log(1 - Math.random()) / (weights[p.id] || 1) }))
      .sort((a, b) => a.k - b.k).map(o => o.id);
    forced.concat(draw).slice(0, gCount).forEach(id => ps[id].role = 'grinch');

    // imienne prezenty – tyle, ilu graczy; najpierw po jednym w każdym pokoju, potem reszta losowo
    const byRoom = {};
    MAP.presentSpots.forEach(s => (byRoom[s.room] = byRoom[s.room] || []).push(s));
    let spots = [], rest = [];
    for (const r of shuffle(Object.keys(byRoom))) { const l = shuffle(byRoom[r]); spots.push(l[0]); rest.push(...l.slice(1)); }
    spots = spots.concat(shuffle(rest)).slice(0, n);
    const owners = shuffle(players.map(p => p.char));
    const presents = owners.map((ch, i) => ({ i, x: spots[i].x, y: spots[i].y, owner: ch, st: 'o' }));
    const target = Math.min(presents.length, n <= 3 ? 2 : n <= 5 ? 3 : n <= 6 ? 4 : 6);

    // zadania: każdy dostaje 4–5 losowych z 9 (Grinch też – ale jego się nie liczą)
    const TASK_IDS = MAP.tasks.map(t => t.id);
    const tasksPer = n <= 5 ? TASKS_PER - 1 : TASKS_PER;   // 4–5 graczy: 4 zadania, 6–8 graczy: 5
    for (const p of all()) { p.tasks = shuffle(TASK_IDS).slice(0, tasksPer); p.done = []; }
    let tasksDone = 0;                    // tylko zadania Elfów (Grincha się nie liczą)
    // ile zadań trzeba do 100%: wszystkie zadania Elfów, także duszków-Elfów.
    // Zadania Grincha się nie liczą. Od rozłączonych liczy się tylko to, co już zrobili.
    const away = p => p.off > OFF_GRACE;
    const needTasks = () => all().filter(p => p.role === 'elf')
      .reduce((s, p) => s + (away(p) ? p.done.length : tasksPer), 0);
    const myOpenTasks = p => MAP.tasks.filter(t => p.tasks.includes(t.id) && !p.done.includes(t.id));

    // Chilli i Miko chodzą jako ozdoba, jeśli nikt nimi nie gra
    const used = new Set(players.map(p => p.char));
    const npcs = [];
    if (!used.has('chilli')) npcs.push({ id: 'chilli', char: 'chilli', x: 1250 * MAP.s, y: 1000 * MAP.s, moving: false, brain: newBrain(), speed: 170 });
    if (!used.has('niko')) npcs.push({ id: 'niko', char: 'niko', x: 500 * MAP.s, y: 480 * MAP.s, moving: false, brain: newBrain(), speed: 110 });

    let stolen = 0, phase = 'play', meeting = null, overMsg = null;
    let sab = null, zoneHold = 0;
    const iced = p => sab && sab.k === 'freeze' && p.role !== 'grinch' && !p.ghost;   // zamarznięty Elf
    const sendSabCd = () => { for (const p of all()) if (p.role === 'grinch') io.toOne(p.id, { t: 'scd', v: Math.max(0, p.sabCd), open: sabOpen(p) }); };
    // każdy Grinch musi zużyć wszystkie swoje sabotaże, zanim odblokują się od nowa; nigdy dwa razy to samo pod rząd
    function sabOpen(p) {
      const pool = p.ghost ? GHOST_SAB : Object.keys(SAB_T);
      if (pool.every(k => p.sabUsed.includes(k))) p.sabUsed = [];
      return pool.filter(k => !p.sabUsed.includes(k) && k !== p.sabLast);
    }
    // statystyki (do testów balansu)
    const stats = { steals: 0, witnessed: 0, meetings: { report: 0, bell: 0 }, ejectGrinch: 0, ejectElf: 0, noEject: 0,
      sab: { light: 0, snow: 0, freeze: 0, deer: 0 }, fixed: { light: 0, deer: 0 }, chimneys: 0, tasks: 0 };
    for (const p of all()) p.sus = {};
    // punkty do rankingu (sumowane przez gospodarza przez kolejne gry)
    const pts = {};
    const addPt = (id, k, v) => { if (!ps[id]) return; const o = pts[id] || (pts[id] = {}); o[k] = (o[k] || 0) + v; };
    // czy gracz q widzi punkt (x,y): ten sam pokój albo blisko (po zgaszeniu światła tylko blisko)
    function sees(q, x, y) {
      const dark = sab && sab.k === 'light' && q.role !== 'grinch';
      if (Math.hypot(q.x - x, q.y - y) < (dark ? VIS_R * 0.5 : VIS_R)) return true;
      if (dark) return false;
      const a = areaAt(q.x, q.y);
      return !!(a && inRect(a, x, y));
    }
    const busyBot = q => q.brain && q.brain.task > 0;   // bot "w minigrze" nie patrzy na mapę
    function witnessed(p, x, y, w) {     // elfy, które widziały Grincha p w miejscu (x,y)
      if (sab && sab.k === 'snow') return 0;   // w śnieżycy każdy wygląda jak bałwan – nie wiadomo, kto to
      let n = 0;
      for (const q of alive()) if (q.role === 'elf' && !busyBot(q) && sees(q, x, y)) {
        q.sus[p.id] = (q.sus[p.id] || 0) + w; n++;
        if (q.brain && !q.bell && Math.random() < 0.5) q.brain.witness = true;   // pobiegnie do dzwonka
      }
      return n;
    }
    // ilu graczy musi stanąć w bramie zagrody: 4–5 graczy → 2, 6–7 → 3, 8 → 4 (ale nie więcej niż żywych Elfów)
    const DEER_BASE = n <= 5 ? 2 : n <= 7 ? 3 : 4;
    const deerNeed = () => Math.max(2, Math.min(DEER_BASE, alive().filter(p => p.role === 'elf' && !p.off).length));
    const zoneC = () => ({ x: MAP.zone.x + MAP.zone.w / 2, y: MAP.zone.y + MAP.zone.h / 2 });

    // ----- sabotaże -----
    function startSab(k, by) {
      sab = { k, by, left: SAB_T[k], z: 0, need: k === 'deer' ? deerNeed() : 0 }; zoneHold = 0; stats.sab[k]++;
      for (const p of all()) if (p.brain) p.brain.react = 2 + Math.random() * 4;   // ludzie reagują po chwili
      io.toAll({ t: 'fx', k: 'sab', s: k, need: sab.need });
    }
    function endSab(fixed, quiet) {
      if (!sab) return;
      if (fixed) stats.fixed[sab.k] = (stats.fixed[sab.k] || 0) + 1;
      io.toAll({ t: 'fx', k: 'sabend', s: sab.k, fixed: !!fixed, quiet: !!quiet });
      if (ps[sab.by]) ps[sab.by].sabCd = sabCdT;          // odnawia się tylko temu, kto psocił
      for (const p of all()) p.sabCd = Math.max(p.sabCd, SAB_GAP);
      sab = null; zoneHold = 0; sendSabCd();
      for (const p of all()) if (p.brain) { p.brain.goal = null; p.brain.path = []; }
    }
    function sabTick(dt) {
      for (const p of all()) if (p.sabCd > 0 && !(sab && sab.by === p.id)) p.sabCd -= dt;
      if (!sab) return;
      sab.left -= dt;
      if (sab.k === 'deer') {
        const inZ = alive().filter(p => inRect(MAP.zone, p.x, p.y));
        sab.z = inZ.length; sab.need = Math.min(sab.need, deerNeed());
        if (sab.z >= sab.need) {
          zoneHold += dt;
          if (zoneHold >= 1) { for (const p of inZ) if (p.role === 'elf') addPt(p.id, 'pomoc', 1); endSab(true); return; }
        } else zoneHold = 0;
      }
      if (sab.left <= 0) {
        if (sab.k === 'deer') { sab = null; end('grinch', 'Renifery uciekły z zagrody – Święta bez sań!', 'renifery'); return; }
        endSab(false);
      }
    }

    // ----- wiadomości prywatne (rola, odnowienie) -----
    function roleMsg(id) {
      const p = ps[id];
      return { t: 'role', role: p.role, target, mates: p.role === 'grinch' ? all().filter(q => q.role === 'grinch' && q.id !== id).map(q => q.id) : [] };
    }
    function sendPrivate(id) {
      const p = ps[id];
      io.toOne(id, roleMsg(id));
      io.toOne(id, { t: 'tasks', list: p.tasks, done: p.done });
      if (p.role === 'grinch') io.toOne(id, { t: 'cd', v: Math.max(0, Math.ceil(p.cd)) });
      if (p.role === 'grinch') io.toOne(id, { t: 'scd', v: Math.max(0, p.sabCd), open: sabOpen(p) });
      if (p.bell) io.toOne(id, { t: 'bellused' });
    }

    // ----- narada -----
    function meetMsg() {
      return {
        t: 'meet', reason: meeting.reason, who: meeting.who, by: meeting.by, ph: meeting.phase,
        left: Math.ceil(meeting.left), voted: Object.keys(meeting.votes), alive: alive().map(p => p.id), result: meeting.result,
        ready: Object.keys(meeting.ready)
      };
    }
    function startMeeting(reason, who, by) {
      endSab(false, true);   // narada kończy każdy sabotaż
      stats.meetings[reason]++;
      phase = 'meet';
      meeting = { reason, who, by, phase: 'alarm', left: T_ALARM, votes: {}, ready: {}, result: null };
      for (const p of all()) { p.moving = false; if (p.brain) { p.brain.path = []; p.brain.wait = 0; } }
      io.toAll(meetMsg());
    }
    function meetingTick(dt) {
      const m = meeting;
      m.left -= dt;
      if (m.phase === 'vote') {
        for (const p of alive()) {
          if (!p.bot || p.id in m.votes || Math.random() > dt * 0.4) continue;
          castVote(p.id, botVote(p));
          if (meeting !== m || m.phase !== 'vote') return;
        }
      }
      if (m.left > 0) return;
      if (m.phase === 'alarm') {
        m.phase = 'discuss'; m.left = T_DISCUSS;
        for (const p of alive()) if (p.bot) m.ready[p.id] = true;   // boty od razu gotowe
        m.claims = botClaims();
        io.toAll(meetMsg());
      }
      else if (m.phase === 'discuss') { m.phase = 'vote'; m.left = T_VOTE; io.toAll(meetMsg()); }
      else if (m.phase === 'vote') finishVote();
      else if (m.phase === 'result') resume();
    }
    // Boty na naradzie: Elf, który coś widział, mówi o tym przy stole ("oskarża").
    // Grinch czasem kłamie i oskarża losowego Elfa. Elfy ważą własne obserwacje i cudze słowa.
    function botClaims() {
      const claims = [];
      for (const p of alive()) {
        if (!p.bot) continue;
        if (p.role === 'elf') {
          const best = Object.entries(p.sus).filter(([id]) => ps[id] && !ps[id].ghost).sort((a, b) => b[1] - a[1])[0];
          if (best && best[1] >= 2) claims.push({ from: p.id, to: best[0] });
        } else if (Math.random() < 0.35) {
          const el = alive().filter(q => q.role === 'elf');
          if (el.length) claims.push({ from: p.id, to: el[Math.floor(Math.random() * el.length)].id });
        }
      }
      return claims;
    }
    function botVote(p) {
      const m = meeting, claims = m.claims || [];
      const others = alive().filter(q => q.id !== p.id);
      if (!others.length) return 'skip';
      if (p.role === 'grinch') {
        // Grinch: dołącza do oskarżeń przeciw Elfom, inaczej czasem głosuje losowo
        const acc = claims.filter(c => ps[c.to] && ps[c.to].role === 'elf' && c.to !== p.id);
        if (acc.length && Math.random() < 0.7) return acc[0].to;
        const el = others.filter(q => q.role === 'elf');
        return Math.random() < 0.4 || !el.length ? 'skip' : el[Math.floor(Math.random() * el.length)].id;
      }
      const sc = {};
      for (const q of others) sc[q.id] = (p.sus[q.id] || 0);
      for (const c of claims) {
        if (c.from === p.id || !(c.to in sc) && c.to !== p.id) continue;
        if (c.to === p.id) { if (c.from in sc) sc[c.from] += 2; continue; }   // ktoś kłamie o mnie – to podejrzane
        sc[c.to] += 1.6;                     // ludzie zwykle wierzą oskarżeniom
      }
      const best = Object.entries(sc).sort((a, b) => b[1] - a[1])[0];
      if (best && best[1] >= 1.5) return best[0];
      // bez dowodów: część ludzi głosuje "na czuja"
      return Math.random() < 0.35 ? others[Math.floor(Math.random() * others.length)].id : 'skip';
    }
    // "Gotowi do głosowania" – gdy wszyscy żywi gotowi, dyskusja kończy się wcześniej
    function setReady(id) {
      const m = meeting, p = ps[id];
      if (!m || m.phase !== 'discuss' || !p || p.ghost || m.ready[id]) return;
      m.ready[id] = true;
      if (alive().every(q => q.off || m.ready[q.id])) { m.phase = 'vote'; m.left = T_VOTE; }
      io.toAll(meetMsg());
    }
    function castVote(id, target) {
      const m = meeting, p = ps[id];
      if (!m || m.phase !== 'vote' || !p || p.ghost || id in m.votes) return;
      if (target !== 'skip' && !(ps[target] && !ps[target].ghost)) return;
      m.votes[id] = target;
      if (alive().every(q => q.off || q.id in m.votes)) finishVote(); else io.toAll(meetMsg());
    }
    function finishVote() {
      const m = meeting, cnt = {};
      for (const v of Object.values(m.votes)) cnt[v] = (cnt[v] || 0) + 1;
      let best = null, bc = 0, tie = false;
      for (const [k, c] of Object.entries(cnt)) {
        if (c > bc) { bc = c; best = k; tie = false; } else if (c === bc) tie = true;
      }
      const ej = !tie && best && best !== 'skip' ? best : null;
      if (ej) ps[ej].ghost = true;
      if (!ej) stats.noEject++; else if (ps[ej].role === 'grinch') stats.ejectGrinch++; else stats.ejectElf++;
      if (ej) {
        const gr = ps[ej].role === 'grinch';
        for (const [v, tg] of Object.entries(m.votes)) if (tg === ej && ps[v].role === 'elf') addPt(v, gr ? 'trafny' : 'zly', gr ? 2 : -1);
        if (!gr) for (const q of all()) if (q.role === 'grinch') addPt(q.id, 'oszukani', 1);
      }
      for (const p of all()) { for (const k in p.sus) p.sus[k] *= 0.6; if (p.brain) p.brain.witness = false; }   // wspomnienia słabną
      m.result = {
        votes: { ...m.votes }, ejected: ej, wasGrinch: ej ? ps[ej].role === 'grinch' : false,
        grinchLeft: alive().filter(p => p.role === 'grinch').length
      };
      m.phase = 'result'; m.left = T_RESULT;
      io.toAll(meetMsg());
    }
    function resume() {
      phase = 'play'; meeting = null;
      for (const p of all()) p.sabCd = Math.max(p.sabCd, SAB_AFTER_MEET);
      sendSabCd();
      const sp = spawnPoints(n), pos = {};
      all().forEach((p, i) => {
        p.x = sp[i].x; p.y = sp[i].y; pos[p.id] = [p.x, p.y];
        if (p.role === 'grinch') p.cd = START_CD;
      });
      io.toAll({ t: 'resume', pos });
      for (const p of all()) if (p.role === 'grinch') io.toOne(p.id, { t: 'cd', v: START_CD });
      checkWin();
    }

    // ----- koniec gry -----
    function checkWin() {
      if (overMsg) return;
      const g = alive().filter(p => p.role === 'grinch').length, e = alive().filter(p => p.role === 'elf').length;
      if (g === 0) end('elves', 'Wszyscy Grinche zostali złapani!', 'zlapani');
      else if (tasksDone > 0 && tasksDone >= needTasks()) end('elves', 'Magia Świąt naładowana do 100%!', 'magia');
      else if (stolen >= target) end('grinch', `Ukradziono ${stolen} ${plural(stolen)}!`, 'prezenty');
      else if (g >= e) end('grinch', 'Grinchów jest tyle samo co Elfów – nie da się ich już przegłosować!', 'przewaga');
    }
    function end(winner, why, code) {
      phase = 'over';
      for (const p of all()) {
        if (p.role === 'elf') {
          if (winner === 'elves') addPt(p.id, 'wygrana', 3);
          if (p.done.length) addPt(p.id, 'zadania', p.done.length);
        } else {
          if (winner === 'grinch') addPt(p.id, 'wygrana', 4);
          if (p.steals) addPt(p.id, 'kradzieze', p.steals);
          addPt(p.id, p.ghost ? 'zlapany' : 'ukryty', p.ghost ? -1 : 1);
        }
      }
      overMsg = { t: 'over', winner, why, code, roles: Object.fromEntries(all().map(p => [p.id, p.role])),
                  pts: Object.fromEntries(all().map(p => [p.id, pts[p.id] || {}])) };
      io.toAll(overMsg);
    }

    // ----- akcje graczy -----
    function act(id, kind, target) {
      const p = ps[id];
      if (!p || overMsg) return;
      if (kind === 'vote') return castVote(id, target);
      if (kind === 'ready') return setReady(id);
      if (kind === 'task') {          // zadania mogą robić też duszki
        if (phase !== 'play') return;
        const st = MAP.tasks.find(t => t.id === target);
        if (!st || !p.tasks.includes(target) || p.done.includes(target) || dist(p, st) > ACT_R + 60) return;
        p.done.push(target);
        io.toOne(id, { t: 'tasks', list: p.tasks, done: p.done });
        stats.tasks++;
        if (p.role === 'elf') { tasksDone++; checkWin(); }
        return;
      }
      if (kind === 'sab') {           // duch-Grinch może tylko drobne sabotaże
        if (phase !== 'play' || p.role !== 'grinch' || sab || p.sabCd > 0 || !SAB_T[target]) return;
        if (!sabOpen(p).includes(target)) return;      // zużyty albo niedostępny dla ducha
        p.sabUsed.push(target); p.sabLast = target;
        startSab(target, id);
        return;
      }
      if (phase !== 'play' || p.ghost) return;
      if (sab && sab.k === 'freeze' && !(p.role === 'grinch' && (kind === 'steal' || kind === 'chimney'))) return;   // lód: bez dzwonka i zgłoszeń
      if (kind === 'fix') {
        if (!sab || sab.k !== 'light' || dist(p, MAP.fuse) > ACT_R + 60) return;
        if (p.role === 'elf') addPt(id, 'pomoc', 1);
        endSab(true);
        return;
      }
      if (kind === 'chimney') {
        const a = MAP.chimneys[target], b = MAP.chimneys[1 - target];
        if (p.role !== 'grinch' || !a || !b || dist(p, a) > ACT_R + 60) return;
        io.toAll({ t: 'fx', k: 'soot', x: a.x, y: a.y });
        io.toAll({ t: 'fx', k: 'soot', x: b.x, y: b.y });
        witnessed(p, a.x, a.y, 2.5);
        p.x = b.x; p.y = b.y; stats.chimneys++;
        witnessed(p, b.x, b.y, 2.5);
        if (p.brain) { p.brain.path = []; p.brain.wait = 0.5; }
        return;
      }
      if (kind === 'steal') {
        const pr = presents[target];
        if (p.role !== 'grinch' || p.cd > 0 || !pr || pr.st !== 'o' || dist(p, pr) > ACT_R + 20) return;
        pr.st = 's'; stolen++; stats.steals++; p.steals = (p.steals || 0) + 1;
        p.cd = stealCd;                    // każdy Grinch ma własną przerwę
        if (witnessed(p, p.x, p.y, 3)) stats.witnessed++;
        io.toOne(id, { t: 'cd', v: stealCd });
        io.toAll({ t: 'fx', k: 'steal', x: pr.x, y: pr.y });
        checkWin();
      } else if (kind === 'report') {
        const pr = presents[target];
        if (!pr || pr.st !== 's' || dist(p, pr) > ACT_R + 40) return;
        pr.st = 'r';
        if (p.role === 'elf') addPt(id, 'pomoc', 1);
        startMeeting('report', pr.owner, p.char);
      } else if (kind === 'bell') {
        if (p.bell || dist(p, MAP.bell) > ACT_R + 50 || (sab && sab.k === 'deer')) return;
        p.bell = true;
        startMeeting('bell', null, p.char);
      }
    }

    // prowadzi bota do celu; jeśli zgubił trasę (utknął, wylosował inną) – planuje ją od nowa
    function goTo(p, tx, ty, goal) {
      const b = p.brain, last = b.path[b.path.length - 1];
      if (b.goal === goal && last && Math.hypot(last.x - tx, last.y - ty) < 2) return;
      b.goal = goal; b.wait = 0; b.path = planPathTo(p.x, p.y, tx, ty);
    }
    function botActs(p, dt) {
      // bot stoi przy swoim zadaniu ok. 5 s i je "wykonuje"
      const st = myOpenTasks(p).find(t => dist(p, t) < ACT_R);
      if (st) {
        p.brain.task = (p.brain.task || 0) + dt;
        p.brain.wait = Math.max(p.brain.wait, 0.3);
        if (p.brain.task > BOT_TASK_T) { p.brain.task = 0; act(p.id, 'task', st.id); }
      } else p.brain.task = 0;
      // sabotaże botów
      const b = p.brain;
      if (p.role === 'grinch') {
        if (!sab && p.sabCd <= 0 && Math.random() < dt * 0.03) {
          const opts = sabOpen(p);
          act(p.id, 'sab', opts[Math.floor(Math.random() * opts.length)]);
        }
      } else if (!p.ghost && sab && b.react > 0) {
        b.react -= dt;                       // jeszcze nie zauważył alarmu
      } else if (!p.ghost && sab) {
        if (sab.k === 'deer') {
          if (inRect(MAP.zone, p.x, p.y)) { b.path = []; b.wait = 0.5; }
          else { const z = zoneC(); goTo(p, z.x, z.y, 'zone'); }
        } else if (sab.k === 'light') {
          if (b.goal === 'fuse' && dist(p, MAP.fuse) < ACT_R) { act(p.id, 'fix'); return; }
          if (b.goal === 'fuse' || Math.random() < dt * 0.15) goTo(p, MAP.fuse.x + 30, MAP.fuse.y, 'fuse');
        }
      }
      if (p.ghost) return;
      if (p.role === 'grinch') {
        // gdy kradzież prawie gotowa – Grinch idzie celowo do jakiegoś prezentu
        if (p.cd <= 3) {
          if (!b.hunt || presents[b.hunt.i].st !== 'o') {
            const open = presents.filter(q => q.st === 'o');
            b.hunt = open.length ? open[Math.floor(Math.random() * open.length)] : null;
          }
          if (b.hunt && dist(p, b.hunt) > ACT_R * 0.6) goTo(p, b.hunt.x, b.hunt.y, 'hunt');
        }
        if (p.cd <= 0) {
          // sprytny Grinch kradnie głównie wtedy, gdy nikt nie patrzy
          const pr = presents.find(q => q.st === 'o' && dist(p, q) < ACT_R);
          const watched = !(sab && sab.k === 'snow') && alive().some(q => q.role === 'elf' && !busyBot(q) && sees(q, p.x, p.y));
          if (pr && Math.random() < dt * (watched ? 0.12 : 0.8)) { b.hunt = null; act(p.id, 'steal', pr.i); return; }
          // ktoś patrzy za długo – poszukaj innego prezentu
          if (pr && watched && Math.random() < dt * 0.15) b.hunt = null;
        }
        b.chim = (b.chim || 0) - dt;
        const ci = MAP.chimneys.findIndex(c => dist(p, c) < ACT_R);
        if (ci >= 0 && b.chim <= 0 && Math.random() < dt * 0.5) { b.chim = 15; act(p.id, 'chimney', ci); return; }
      } else if (b.witness && !p.bell && !(sab && sab.k === 'deer')) {
        // Elf widział kradzież – biegnie do dzwonka
        if (dist(p, MAP.bell) < ACT_R + 40) { b.witness = false; act(p.id, 'bell'); return; }
        goTo(p, MAP.bell.x, MAP.bell.y + 50, 'bell');
      }
      const s = presents.find(q => q.st === 's' && dist(p, q) < 140);
      if (s && p.role === 'elf') {
        p.brain.rep += dt;
        if (p.brain.rep > 1.5) { p.brain.rep = 0; act(p.id, 'report', s.i); }
      }
    }

    return {
      target,
      grinches: () => all().filter(p => p.role === 'grinch').map(p => p.id),
      presentsInfo: () => presents.map(q => ({ x: q.x, y: q.y, owner: q.owner })),
      update(dt) {
        if (phase === 'over') return;
        if (phase === 'meet') { meetingTick(dt); return; }
        for (const p of all()) {
          if (p.off) {                         // rozłączony: po chwili jego zadania przestają się liczyć
            const was = away(p); p.off += dt;
            if (!was && away(p)) { checkWin(); if (phase !== 'play') return; }
          }
          if (p.cd > 0) p.cd -= dt;
          if (p.brain) {
            if (iced(p)) { p.moving = false; continue; }
            const slow = !sab || p.ghost ? 1 : sab.k === 'snow' ? (p.role === 'grinch' ? SNOW_GRINCH : SNOW_SLOW) : sab.k === 'freeze' ? ICE_GRINCH : 1;
            const open = presents.filter(q => q.st === 'o');
            const tg = p.role === 'grinch' && !p.ghost
              ? open.concat(open, myOpenTasks(p), MAP.chimneys)                 // Grinch krąży głównie przy prezentach
              : presents.concat(myOpenTasks(p), myOpenTasks(p));
            botStep(p, dt, SPEED * 0.8 * slow, tg);
            botActs(p, dt);
            if (phase !== 'play') return;
          }
        }
        sabTick(dt);
        if (phase !== 'play') return;
        for (const nn of npcs) if (sab && sab.k === 'freeze') nn.moving = false; else botStep(nn, dt, nn.speed);
      },
      act,
      forceSab(k) { if (SAB_T[k]) startSab(k, null); },   // do testów
      stats: () => ({ ...stats, tasksDone, totalTasks: needTasks(), stolen, target }),
      debug: () => ({ ps, presents, pts, sab: () => sab, phase: () => phase }),   // do testów
      sendRoles() { for (const p of all()) sendPrivate(p.id); },
      // telefon gracza zniknął / wrócił
      setOnline(id, on) {
        const p = ps[id]; if (!p) return;
        p.off = on ? 0 : (p.off || 0.001); p.moving = false;
        const m = meeting; if (on || !m) return;
        if (m.phase === 'discuss' && alive().some(q => !q.off && !q.bot) && alive().every(q => q.off || m.ready[q.id])) { m.phase = 'vote'; m.left = T_VOTE; io.toAll(meetMsg()); }
        else if (m.phase === 'vote' && Object.keys(m.votes).length && alive().every(q => q.off || q.id in m.votes)) finishVote();
      },
      rejoin(id) {
        if (!ps[id]) return;
        sendPrivate(id);
        if (meeting) io.toOne(id, meetMsg());
        if (overMsg) io.toOne(id, overMsg);
      },
      setPos(id, x, y, m) { const p = ps[id]; if (p && !p.brain && phase === 'play') { p.x = x; p.y = y; p.moving = !!m; } },
      pos(id) { const p = ps[id]; return p ? { x: p.x, y: p.y } : null; },
      snapshot() {
        return {
          t: 'gs',
          p: all().map(p => [p.id, Math.round(p.x), Math.round(p.y), p.moving ? 1 : 0, p.ghost ? 1 : 0]),
          n: npcs.map(q => [q.id, Math.round(q.x), Math.round(q.y), q.moving ? 1 : 0]),
          pr: presents.map(q => q.st).join(''),
          mg: Math.min(100, Math.floor(100 * tasksDone / Math.max(1, needTasks()))),
          sb: sab ? [sab.k, Math.max(0, Math.ceil(sab.left)), sab.z || 0, sab.need || 0] : 0
        };
      }
    };
  }

  // =====================================================================
  //  WIDOK GRACZA – każdy telefon
  // =====================================================================
  function createView(canvas, myId, start, hooks) {
    if (!mapCanvas || mapCanvasS !== MAP.size) buildMap();
    const ctx = canvas.getContext('2d');
    const players = start.players;
    const info = {}; players.forEach(p => info[p.id] = p);
    const mine = info[myId];
    const me = { x: mine ? mine.x : MAP.W / 2, y: mine ? mine.y : MAP.H / 2, moving: false, ghost: false, has: !!mine, char: mine && mine.char };
    const others = {}, npcs = {};
    players.forEach((p, i) => { if (p.id !== myId) others[p.id] = { x: p.x, y: p.y, tx: p.x, ty: p.y, moving: false, ghost: false, char: p.char, seed: i }; });
    const presents = start.presents.map(p => ({ ...p, st: 'o' }));
    let role = null, mates = [], target = start.target, cd = 0, bellUsed = false, frozen = false, busy = false;
    let myTasks = [], myDone = [], magic = 0;
    let sab = null, sabCd = 0, sabFree = null, sabMenu = false, chimCd = 0, lastTick = 0, lastAct = null;
    const HINTS = { task: 'hint_zadanie', report: 'hint_zglos', bell: 'hint_dzwonek', fix: 'hint_napraw' };
    const puffs = [];
    const flakes = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random(), d: Math.random() * 6 }));
    const isGrinch = () => role === 'grinch';
    const icedMe = () => sab && sab[0] === 'freeze' && !isGrinch() && !me.ghost;   // jestem kostką lodu
    const darkForMe = () => sab && sab[0] === 'light' && !isGrinch() && !me.ghost;

    let sl = 0, sr = 0;
    let cw = 0, ch = 0, zoom = 1, camX = 0, camY = 0, time = 0;
    const fog = document.createElement('canvas'), fctx = fog.getContext('2d');

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = innerWidth; ch = innerHeight;
      // iPhone w poziomie: wycięcie aparatu z boku – odsuwamy od niego napisy i przyciski
      const cs = getComputedStyle(document.documentElement);
      sl = parseFloat(cs.getPropertyValue('--sal')) || 0; sr = parseFloat(cs.getPropertyValue('--sar')) || 0;
      canvas.width = cw * dpr; canvas.height = ch * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fog.width = canvas.width; fog.height = canvas.height; fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // na telefonie (niski ekran w poziomie) kamera bliżej – większe postacie
      zoom = ch / (ch < 500 ? 420 : VIEW_H);
    }
    resize(); addEventListener('resize', resize);

    // ----- sterowanie -----
    const joy = { id: null, bx: 0, by: 0, dx: 0, dy: 0 };
    const keys = {};
    const btn = () => ({ x: cw - 95 - sr, y: ch - 95, r: 56 });

    const openTasks = () => MAP.tasks.filter(t => myTasks.includes(t.id) && !myDone.includes(t.id));
    function currentAction() {
      if (!me.has || frozen || busy || !role || icedMe()) return null;
      const ice = sab && sab[0] === 'freeze' && !me.ghost;   // Grinch w lodzie: tylko kradzież i komin
      const task = openTasks().find(t => dist(me, t) < ACT_R + 10);
      const taskAct = task ? { kind: 'task', target: task.id, label: 'ZADANIE' } : null;
      if (me.ghost) return taskAct;
      let best = null, bd = 1e9;
      presents.forEach((pr, i) => {
        const d = dist(me, pr);
        if (!ice && pr.st === 's' && d < ACT_R && d < bd) { bd = d; best = { kind: 'report', target: i, label: 'ZGŁOŚ!' }; }
      });
      if (best) return best;
      if (role === 'grinch') {
        presents.forEach((pr, i) => {
          const d = dist(me, pr);
          if (pr.st === 'o' && d < ACT_R && d < bd) { bd = d; best = { kind: 'steal', target: i, label: cd > 0 ? 'UKRADNIJ ' + Math.ceil(cd) : 'UKRADNIJ', off: cd > 0 }; }
        });
        if (best) return best;
      }
      if (sab && sab[0] === 'light' && dist(me, MAP.fuse) < ACT_R + 30) return { kind: 'fix', label: 'NAPRAW' };
      if (role === 'grinch') {
        const ci = MAP.chimneys.findIndex(c => dist(me, c) < ACT_R);
        if (ci >= 0) return { kind: 'chimney', target: ci, label: chimCd > 0 ? 'KOMIN ' + Math.ceil(chimCd) : 'KOMIN', off: chimCd > 0 };
      }
      if (ice) return null;
      if (taskAct) return taskAct;
      if (!bellUsed && dist(me, MAP.bell) < ACT_R + 40)
        return sab && sab[0] === 'deer' ? { kind: 'bell', label: 'NIE TERAZ', off: true } : { kind: 'bell', label: 'DZWONEK' };
      return null;
    }
    // przycisk sabotażu (tylko Grinch) i jego menu
    const SAB_OPTS = [
      { k: 'light', ico: '💡', name: 'Światło' },
      { k: 'snow', ico: '❄️', name: 'Śnieżyca' },
      { k: 'freeze', ico: '🧊', name: 'Mróz' },
      { k: 'deer', ico: '🦌', name: 'Renifery' }
    ];
    const sabBtn = () => { const b = btn(); return { x: b.x, y: b.y - 108, r: 32 }; };
    const sabItems = () => {
      const s = sabBtn(), list = SAB_OPTS.filter(o => !me.ghost || GHOST_SAB.includes(o.k));
      return list.map((o, i) => ({ ...o, x: s.x - 78 * (i + 1), y: s.y, r: 30 }));
    };
    const sabReady = () => !sab && sabCd <= 0;
    const sabFreeK = k => !sabFree || sabFree.includes(k);   // jeszcze nieużyty w tej kolejce
    function doAction() {
      const a = currentAction();
      if (!a || a.off) return;
      if (a.kind === 'task') { joy.id = null; joy.dx = joy.dy = 0; hooks.onTask(a.target); return; }
      if (a.kind === 'chimney') {
        hooks.onAction('chimney', a.target);
        const dst = MAP.chimneys[1 - a.target];
        me.x = dst.x; me.y = dst.y; chimCd = 4;
        puffs.push({ x: dst.x, y: dst.y, t: 1, soot: true });
        Sfx.whoosh(); if (navigator.vibrate) navigator.vibrate(40);
        return;
      }
      if (a.kind === 'bell') bellUsed = true;
      if (a.kind === 'steal') Sfx.steal();
      if (navigator.vibrate) navigator.vibrate(30);
      hooks.onAction(a.kind, a.target);
    }

    function onDown(e) {
      e.preventDefault();
      if (isGrinch() && !frozen && !busy) {
        const hit = o => Math.hypot(e.clientX - o.x, e.clientY - o.y) < o.r * 1.25;
        if (sabMenu) {
          const it = sabItems().find(hit);
          if (it && !sabFreeK(it.k)) { if (navigator.vibrate) navigator.vibrate(15); return; }   // zużyty: menu zostaje otwarte
          sabMenu = false;
          if (it) { if (sabReady()) { hooks.onAction('sab', it.k); if (navigator.vibrate) navigator.vibrate(40); } return; }
        }
        if (hit(sabBtn())) { if (sabReady()) sabMenu = true; return; }
      }
      if (e.clientX < cw * 0.55) {
        if (joy.id === null) { joy.id = e.pointerId; joy.bx = e.clientX; joy.by = e.clientY; joy.dx = joy.dy = 0; }
      } else {
        const b = btn();
        if (Math.hypot(e.clientX - b.x, e.clientY - b.y) < b.r * 1.5) doAction();
      }
    }
    function onMove(e) {
      if (e.pointerId !== joy.id) return;
      let dx = e.clientX - joy.bx, dy = e.clientY - joy.by;
      const d = Math.hypot(dx, dy), R = 55;
      if (d > R) { joy.bx = e.clientX - dx / d * R; joy.by = e.clientY - dy / d * R; dx = dx / d * R; dy = dy / d * R; }
      joy.dx = dx / R; joy.dy = dy / R;
    }
    function onUp(e) { if (e.pointerId === joy.id) { joy.id = null; joy.dx = joy.dy = 0; } }
    const kd = e => {
      const k = e.key.toLowerCase(); keys[k] = true;
      if ((k === 'e' || k === ' ') && !e.repeat) doAction();
      // na komputerze: Grinch – sabotaże klawiszami 1/2/3/4
      if (isGrinch() && ['1', '2', '3', '4'].includes(k) && sabReady() && (!me.ghost || GHOST_SAB.includes(SAB_OPTS[+k - 1].k)) && sabFreeK(SAB_OPTS[+k - 1].k)) hooks.onAction('sab', SAB_OPTS[+k - 1].k);
    };
    const ku = e => { keys[e.key.toLowerCase()] = false; };
    canvas.addEventListener('pointerdown', onDown);
    addEventListener('pointermove', onMove); addEventListener('pointerup', onUp); addEventListener('pointercancel', onUp);
    addEventListener('keydown', kd); addEventListener('keyup', ku);

    // ----- dane od gospodarza -----
    function apply(gs) {
      for (const [id, x, y, m, g] of gs.p) {
        if (id === myId) { me.ghost = !!g; continue; }
        let o = others[id];
        if (!o) { if (!info[id]) continue; o = others[id] = { x, y, tx: x, ty: y, char: info[id].char, seed: Math.random() * 9 }; }
        if (Math.hypot(x - o.x, y - o.y) > 300) { o.x = x; o.y = y; }
        o.tx = x; o.ty = y; o.moving = !!m; o.ghost = !!g;
      }
      for (const [id, x, y, m] of gs.n) {
        let o = npcs[id];
        if (!o) o = npcs[id] = { x, y, tx: x, ty: y, char: id, seed: Math.random() * 9 };
        o.tx = x; o.ty = y; o.moving = !!m;
      }
      if (gs.pr) for (let i = 0; i < presents.length; i++) presents[i].st = gs.pr[i] || 'o';
      if (gs.mg !== undefined) magic = gs.mg;
      sab = gs.sb || null;
      if (sab && sab[0] === 'deer' && sab[1] <= 10 && sab[1] !== lastTick) {
        lastTick = sab[1]; Sfx.tick();
        if (sab[1] === 10 && !me.ghost) Voice.say('renifery_10s', 3);
      }
    }

    function frame(dt) {
      time += dt;
      if (cd > 0) cd -= dt;
      if (chimCd > 0) chimCd -= dt;
      if (sabCd > 0 && !frozen) sabCd -= dt;
      if (frozen || busy) sabMenu = false;
      const snowing = sab && sab[0] === 'snow';
      if (snowing) for (const f of flakes) { f.y += dt * (0.12 + f.s * 0.12); f.x += dt * (0.18 + Math.sin(time * 2 + f.d) * 0.05); if (f.y > 1) f.y -= 1; if (f.x > 1) f.x -= 1; }
      const slow = snowing && !me.ghost ? (isGrinch() ? SNOW_GRINCH : SNOW_SLOW) : sab && sab[0] === 'freeze' && !me.ghost ? ICE_GRINCH : 1;
      let vx = joy.dx, vy = joy.dy;
      if (keys['arrowleft'] || keys['a']) vx -= 1;
      if (keys['arrowright'] || keys['d']) vx += 1;
      if (keys['arrowup'] || keys['w']) vy -= 1;
      if (keys['arrowdown'] || keys['s']) vy += 1;
      const l = Math.hypot(vx, vy);
      if (l > 1) { vx /= l; vy /= l; }
      if (me.has && !frozen && !busy && !icedMe() && l > 0.15) {
        if (me.ghost) {   // duch lata przez ściany
          me.x = Math.max(30, Math.min(MAP.W - 30, me.x + vx * SPEED * 1.15 * dt));
          me.y = Math.max(60, Math.min(MAP.H - 20, me.y + vy * SPEED * 1.15 * dt));
        } else moveWithCollision(me, vx * SPEED * slow * dt, vy * SPEED * slow * dt);
        me.moving = true;
      } else me.moving = false;
      const k = Math.min(1, dt * 10);
      for (const o of [...Object.values(others), ...Object.values(npcs)]) { o.x += (o.tx - o.x) * k; o.y += (o.ty - o.y) * k; }
      for (let i = puffs.length - 1; i >= 0; i--) { puffs[i].t -= dt; if (puffs[i].t <= 0) puffs.splice(i, 1); }
      render();
    }

    // ----- rysowanie -----
    function render() {
      const vw = cw / zoom, vh = ch / zoom;
      camX = Math.max(0, Math.min(MAP.W - vw, me.x - vw / 2));
      camY = Math.max(0, Math.min(MAP.H - vh, me.y - 40 - vh / 2));
      if (vw > MAP.W) camX = (MAP.W - vw) / 2;
      ctx.fillStyle = '#0b1020'; ctx.fillRect(0, 0, cw, ch);
      const sx = Math.max(0, camX), sy = Math.max(0, camY);
      const sw = Math.min(MAP.W - sx, vw), sh = Math.min(MAP.H - sy, vh);
      ctx.drawImage(mapCanvas, sx, sy, sw, sh, (sx - camX) * zoom, (sy - camY) * zoom, sw * zoom, sh * zoom);

      const dark = darkForMe();
      const area = me.ghost ? null : areaAt(me.x, me.y);
      const lit = dark ? null : area;                     // po zgaszeniu światła widać tylko małe kółko
      const visR = me.ghost ? VIS_R * 1.6 : dark ? VIS_R * 0.5 : VIS_R;
      const canSee = (x, y) => (lit && inRect(lit, x, y)) || Math.hypot(x - me.x, y - me.y) < visR;

      // renifery uciekają – brama zagrody miga na czerwono
      if (sab && sab[0] === 'deer') {
        const z = MAP.zone;
        ctx.fillStyle = `rgba(255,60,60,${0.25 + 0.2 * Math.sin(time * 8)})`;
        ctx.fillRect((z.x - camX) * zoom, (z.y - camY) * zoom, z.w * zoom, z.h * zoom);
      }

      // świecące miejsca moich zadań
      for (const t of openTasks()) if (canSee(t.x, t.y)) {
        const x = (t.x - camX) * zoom, y = (t.y - camY) * zoom;
        ctx.fillStyle = `rgba(255,216,77,${0.25 + 0.15 * Math.sin(time * 4)})`;
        ctx.beginPath(); ctx.ellipse(x, y, 46 * zoom, 18 * zoom, 0, 0, 7); ctx.fill();
      }
      // prezenty
      for (const pr of presents) if (canSee(pr.x, pr.y)) drawPresent(pr);
      // efekt kradzieży
      for (const p of puffs) if (canSee(p.x, p.y)) drawPuff(p);

      // postacie
      const list = [];
      for (const [id, o] of Object.entries(others)) {
        if (o.ghost && !me.ghost) continue;          // duchy widzą tylko duchy
        if (canSee(o.x, o.y)) list.push({ ...o, name: charName(o.char), mate: mates.includes(id) });
      }
      for (const o of Object.values(npcs)) if (canSee(o.x, o.y)) list.push({ ...o, name: '' });
      if (me.has) list.push({ ...me, name: charName(me.char), isMe: true, seed: 0 });
      // śnieżyca: wszyscy wyglądają jak bałwany; imiona nad nimi widzi tylko Grinch
      if (sab && sab[0] === 'snow') for (const o of list) if (!o.isMe && !o.ghost && o.name) { o.snowman = true; if (!isGrinch()) o.name = ''; }
      // zamarzanie: wszyscy (Grinch też) to jednakowe kostki lodu
      if (sab && sab[0] === 'freeze') for (const o of list) if (!o.ghost) { o.ice = true; if (!o.isMe && !isGrinch()) o.name = ''; }
      list.sort((a, b) => a.y - b.y);
      for (const o of list) drawChar(o);

      // podpisy prezentów z bliska
      for (const pr of presents) if (canSee(pr.x, pr.y) && dist(me, pr) < 170) presentTag(pr);

      // mgła
      fctx.globalCompositeOperation = 'source-over';
      fctx.clearRect(0, 0, cw, ch);
      fctx.fillStyle = me.ghost ? 'rgba(20,30,60,0.55)' : dark ? 'rgba(2,3,8,0.96)' : 'rgba(4,6,16,0.84)'; fctx.fillRect(0, 0, cw, ch);
      fctx.globalCompositeOperation = 'destination-out';
      if (lit) { fctx.fillStyle = '#000'; fctx.fillRect((lit.x - camX) * zoom, (lit.y - camY) * zoom, lit.w * zoom, lit.h * zoom); }
      const R = visR * zoom, mx = (me.x - camX) * zoom, my = (me.y - 30 - camY) * zoom;
      const gr = fctx.createRadialGradient(mx, my, R * 0.6, mx, my, R);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      fctx.fillStyle = gr; fctx.beginPath(); fctx.arc(mx, my, R, 0, 7); fctx.fill();
      fctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(fog, 0, 0, cw, ch);

      // wykrzykniki nad moimi zadaniami – widoczne zawsze, także przez mgłę
      for (const t of openTasks()) {
        const x = (t.x - camX) * zoom, y = (t.y - camY) * zoom - 70 * zoom + Math.sin(time * 4) * 4;
        if (x < -30 || x > cw + 30 || y < -30 || y > ch + 30) continue;
        ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.arc(x, y, 13 * zoom + 4, 0, 7); ctx.fill();
        ctx.fillStyle = '#3a2a00'; ctx.font = `bold ${16 * zoom + 6}px system-ui`; ctx.textAlign = 'center'; ctx.fillText('!', x, y + 7 * zoom + 1);
      }
      // znaczniki sabotażu – też przez mgłę
      if (sab && !me.ghost) {
        const pt = sab[0] === 'light' ? { x: MAP.fuse.x, y: MAP.fuse.y, ico: '⚡', c: '#ffd84d' }
          : sab[0] === 'deer' ? { x: MAP.zone.x + MAP.zone.w / 2, y: MAP.zone.y + MAP.zone.h / 2, ico: '🦌', c: '#ff5a5a' } : null;
        if (pt) {
          const x = (pt.x - camX) * zoom, y = (pt.y - camY) * zoom - 60 * zoom + Math.sin(time * 6) * 4;
          ctx.fillStyle = pt.c; ctx.beginPath(); ctx.arc(x, y, 15 * zoom + 5, 0, 7); ctx.fill();
          ctx.font = `${16 * zoom + 6}px system-ui`; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; ctx.fillText(pt.ico, x, y + 7 * zoom + 1);
          // strzałka przy krawędzi ekranu, gdy cel jest poza widokiem
          if (x < 0 || x > cw || y < 0 || y > ch) {
            const cx = cw / 2, cy = ch / 2, a = Math.atan2(y - cy, x - cx);
            const ex = cx + Math.cos(a) * (cw / 2 - 50), ey = cy + Math.sin(a) * (ch / 2 - 50);
            ctx.save(); ctx.translate(ex, ey); ctx.rotate(a);
            ctx.fillStyle = pt.c; ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-10, -14); ctx.lineTo(-10, 14); ctx.closePath(); ctx.fill();
            ctx.restore();
            ctx.font = '18px system-ui'; ctx.fillText(pt.ico, ex - Math.cos(a) * 26, ey - Math.sin(a) * 26 + 6);
          }
        }
      }
      // mróz: lekki szron tylko przy krawędziach ekranu – środek zostaje czysty
      if (sab && sab[0] === 'freeze' && !me.ghost) {
        const fg = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.55, cw / 2, ch / 2, Math.hypot(cw, ch) / 2);
        fg.addColorStop(0, 'rgba(200,232,255,0)'); fg.addColorStop(1, 'rgba(200,232,255,.45)');
        ctx.fillStyle = fg; ctx.fillRect(0, 0, cw, ch);
      }
      // śnieżyca
      if (sab && sab[0] === 'snow') {
        ctx.fillStyle = 'rgba(220,235,255,.18)'; ctx.fillRect(0, 0, cw, ch);
        ctx.fillStyle = 'rgba(255,255,255,.85)';
        for (const f of flakes) { ctx.beginPath(); ctx.arc(f.x * cw, f.y * ch, 1.5 + f.s * 2, 0, 7); ctx.fill(); }
      }

      drawHUD(area);
    }

    function drawPresent(pr) {
      const c = CHAR_BY_ID[pr.owner], z = zoom;
      const x = (pr.x - camX) * z, y = (pr.y - camY) * z, w = 40 * z, h = 32 * z;
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, y, w * 0.6, h * 0.18, 0, 0, 7); ctx.fill();
      if (pr.st === 'o') {
        ctx.fillStyle = c.color; rr(ctx, x - w / 2, y - h, w, h, 4 * z); ctx.fill();
        ctx.fillStyle = '#ffd84d';
        ctx.fillRect(x - w * 0.08, y - h, w * 0.16, h);
        ctx.fillRect(x - w / 2, y - h * 0.62, w, h * 0.16);
        ctx.beginPath(); ctx.ellipse(x - w * 0.18, y - h - 5 * z, 9 * z, 6 * z, -0.5, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x + w * 0.18, y - h - 5 * z, 9 * z, 6 * z, 0.5, 0, 7); ctx.fill();
      } else {
        // rozerwane, puste pudełko
        ctx.fillStyle = '#b5895a'; ctx.fillRect(x - w / 2, y - h * 0.75, w, h * 0.75);
        ctx.fillStyle = '#4a3320'; ctx.beginPath(); ctx.ellipse(x, y - h * 0.75, w / 2, h * 0.16, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#c99c6a';
        ctx.beginPath(); ctx.moveTo(x - w / 2, y - h * 0.75); ctx.lineTo(x - w * 0.85, y - h * 1.1); ctx.lineTo(x - w * 0.55, y - h * 1.15); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x + w / 2, y - h * 0.75); ctx.lineTo(x + w * 0.9, y - h * 1.0); ctx.lineTo(x + w * 0.6, y - h * 1.2); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = c.color; ctx.lineWidth = 4 * z; ctx.beginPath();
        ctx.moveTo(x - w * 0.3, y - h * 0.4); ctx.bezierCurveTo(x, y - h * 1.3, x + w * 0.4, y + h * 0.1, x + w * 0.75, y - h * 0.2); ctx.stroke();
        if (pr.st === 'r') {
          ctx.fillStyle = 'rgba(40,40,50,.55)'; ctx.fillRect(x - w / 2, y - h * 0.75, w, h * 0.75);
          ctx.fillStyle = '#fff'; ctx.font = `bold ${16 * z}px system-ui`; ctx.textAlign = 'center'; ctx.fillText('✓', x, y - h * 0.2);
        }
      }
    }
    function presentTag(pr) {
      const z = zoom;
      const x = (pr.x - camX) * z, y = (pr.y - camY) * z - 52 * z;
      const g = charGen(pr.owner), txt = pr.st === 'o' ? 'Dla ' + g : pr.st === 's' ? 'PUSTO! Prezent dla ' + g : 'Zgłoszone: ' + g;
      ctx.font = `bold ${Math.max(11, 13 * z)}px system-ui, sans-serif`; ctx.textAlign = 'center';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.strokeText(txt, x, y);
      ctx.fillStyle = pr.st === 's' ? '#ff8080' : '#fff'; ctx.fillText(txt, x, y);
    }
    function drawPuff(p) {
      const z = zoom, x = (p.x - camX) * z, y = (p.y - 15 - camY) * z, k = 1 - p.t;
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI * 2, r = (10 + k * 60) * z;
        ctx.fillStyle = p.soot ? `rgba(50,50,55,${p.t})` : `rgba(120,220,90,${p.t})`;
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.6, (6 - k * 3) * z, 0, 7); ctx.fill();
      }
    }

    function drawChar(o) {
      const c = CHAR_BY_ID[o.char], cube = o.ice && !o.isMe, S = o.snowman || cube ? { aspect: 0.7 } : charSprite(o.char);
      if (!o.snowman && !cube && (!S.img.complete || !S.img.naturalWidth)) return;
      const hh = o.snowman || cube ? 84 : (c.kind === 'pet' ? 70 : 92) * c.height;   // bałwany są równe – wzrost nie zdradza
      const sx = (o.x - camX) * zoom, sy = (o.y - camY) * zoom, h = hh * zoom, w = h * S.aspect;
      const ph = time * 12 + (o.seed || 0);
      ctx.save();
      if (o.ghost) ctx.globalAlpha = 0.45;
      if (!o.ghost) {
        ctx.fillStyle = 'rgba(0,0,0,.28)';
        ctx.beginPath(); ctx.ellipse(sx, sy, w * 0.32, h * 0.07, 0, 0, 7); ctx.fill();
        if (o.isMe) { ctx.strokeStyle = 'rgba(255,216,77,.8)'; ctx.lineWidth = 2; ctx.stroke(); }
      }
      const float = o.ghost ? Math.sin(time * 3 + (o.seed || 0)) * 6 * zoom + 10 * zoom : 0;
      ctx.translate(sx, sy - float - (o.moving && !o.ghost ? Math.abs(Math.sin(ph)) * 5 * zoom : 0));
      ctx.rotate(o.moving && !o.ghost ? Math.sin(ph) * 0.07 : 0);
      if (o.snowman) snowman(h / 84); else if (!cube) ctx.drawImage(S.img, -w / 2, -h, w, h);
      if (o.ice) iceCube(zoom, cube);
      if (o.isMe && role) hat(-h * (c.kind === 'pet' ? 0.82 : 0.97), h);
      ctx.restore();
      if (o.name) {
        ctx.font = `bold ${Math.max(11, 15 * zoom)}px system-ui, sans-serif`; ctx.textAlign = 'center';
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.strokeText(o.name, sx, sy - h - 6 - float);
        ctx.fillStyle = o.isMe ? '#ffd84d' : o.mate ? '#ff7070' : '#fff'; ctx.fillText(o.name, sx, sy - h - 6 - float);
      }
    }
    // kostka lodu; solid = nie widać, kto jest w środku (na własnym ekranie siebie widzę)
    function iceCube(s, solid) {
      const p = pts => { ctx.beginPath(); pts.forEach(([x, y]) => ctx.lineTo(x * s, y * s)); ctx.closePath(); ctx.fill(); ctx.stroke(); };
      const a = solid ? 0.97 : 0.42;
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2 * s; ctx.lineJoin = 'round';
      ctx.fillStyle = `rgba(150,208,242,${a})`; p([[-34, -62], [22, -62], [22, 4], [-34, 4]]);
      ctx.fillStyle = `rgba(205,236,252,${a})`; p([[-34, -62], [-20, -78], [36, -78], [22, -62]]);
      ctx.fillStyle = `rgba(112,178,222,${a})`; p([[22, -62], [36, -78], [36, -12], [22, 4]]);
      if (solid) { ctx.fillStyle = 'rgba(70,120,165,.45)'; ctx.beginPath(); ctx.arc(-6 * s, -42 * s, 11 * s, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(-6 * s, -12 * s, 15 * s, 18 * s, 0, 0, 7); ctx.fill(); }
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(-27 * s, -40 * s); ctx.lineTo(-27 * s, -54 * s); ctx.lineTo(-14 * s, -54 * s); ctx.stroke();
    }
    function snowman(s) {
      const ball = (y, r) => { ctx.beginPath(); ctx.arc(0, y * s, r * s, 0, 7); ctx.fill(); ctx.stroke(); };
      const dot = (x, y, r) => { ctx.beginPath(); ctx.arc(x * s, y * s, r * s, 0, 7); ctx.fill(); };
      ctx.fillStyle = '#f6fbff'; ctx.strokeStyle = '#9db7d6'; ctx.lineWidth = 2 * s;
      ball(-20, 20); ball(-44, 15); ball(-64, 12);
      ctx.fillStyle = '#d9483b'; ctx.fillRect(-13 * s, -56 * s, 26 * s, 6 * s); ctx.fillRect(4 * s, -54 * s, 6 * s, 16 * s);
      ctx.fillStyle = '#26303d'; dot(-4, -67, 1.8); dot(4, -67, 1.8); dot(0, -44, 2); dot(0, -36, 2);
      ctx.fillRect(-13 * s, -76 * s, 26 * s, 3 * s); ctx.fillRect(-8 * s, -88 * s, 16 * s, 13 * s);
      ctx.fillStyle = '#f28c28'; ctx.beginPath(); ctx.moveTo(0, -65 * s); ctx.lineTo(11 * s, -62 * s); ctx.lineTo(0, -60 * s); ctx.closePath(); ctx.fill();
    }
    // czapka z rolą – widoczna tylko na moim ekranie
    function hat(y, h) {
      const s = h / 90;
      ctx.fillStyle = role === 'grinch' ? '#6b2d8f' : '#2a9d4a';
      ctx.beginPath(); ctx.moveTo(-16 * s, y + 4 * s); ctx.lineTo(16 * s, y + 4 * s); ctx.lineTo(10 * s, y - 20 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(-18 * s, y + 1 * s, 36 * s, 6 * s);
      ctx.beginPath(); ctx.arc(10 * s, y - 21 * s, 4 * s, 0, 7); ctx.fill();
    }

    function drawHUD(area) {
      ctx.textAlign = 'center';
      const label = me.ghost ? '👻 Jesteś duchem – cicho!' : area ? (area.name || 'Korytarz') : '';
      ctx.font = 'bold 15px system-ui, sans-serif';
      if (label) {
        ctx.fillStyle = 'rgba(0,0,0,.4)'; const tw = ctx.measureText(label).width + 24;
        rr(ctx, cw / 2 - tw / 2, 8, tw, 26, 13); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(label, cw / 2, 26);
      }
      // rola i prezenty – drobnym tekstem w rogu
      if (role) {
        const rep = presents.filter(p => p.st === 'r').length, real = presents.filter(p => p.st !== 'o').length;
        const nT = myTasks.length;
        ctx.fillStyle = 'rgba(0,0,0,.45)';
        rr(ctx, 4 + sl, 4, 215, 48 + nT * 16, 8); ctx.fill();
        ctx.textAlign = 'left'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.6)';
        ctx.fillText('rola: ' + (role === 'grinch' ? 'Grinch' : 'Elf'), 12 + sl, 20);
        ctx.fillText(`🎁 skradzione: ${role === 'grinch' ? real : rep}/${target}`, 12 + sl, 38);
        // moje zadania
        ctx.font = '12px system-ui, sans-serif';
        MAP.tasks.filter(t => myTasks.includes(t.id)).forEach((t, i) => {
          const d = myDone.includes(t.id);
          ctx.fillStyle = d ? 'rgba(125,255,107,.75)' : 'rgba(255,255,255,.8)';
          ctx.fillText(`${d ? '✓' : '•'} ${TASK_NAMES[t.id]} · ${t.room}`, 12 + sl, 60 + i * 16);
        });
        // Pasek Magii Świąt
        const bw = Math.min(220, cw * 0.3), bx = cw / 2 - bw / 2, by = 40;
        ctx.fillStyle = 'rgba(0,0,0,.45)'; rr(ctx, bx - 2, by - 2, bw + 4, 16, 8); ctx.fill();
        ctx.fillStyle = '#7dd8ff'; rr(ctx, bx, by, bw * magic / 100, 12, 6); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
        ctx.fillText(`✨ Magia Świąt ${magic}%`, cw / 2, by + 26);
      }
      // komunikat o sabotażu
      if (sab && role) {
        const [k, left, z, need] = sab, nd = need || 2;
        const txt = k === 'light' ? (isGrinch() ? `💡 Ciemno – ale Ty widzisz wszystko 😈 ${left} s` : `💡 Ciemno! Napraw ⚡ bezpieczniki w Holu! ${left} s`)
          : k === 'snow' ? (isGrinch() ? `❄️ Śnieżyca – nikt Cię nie pozna! 😈 ${left} s` : `❄️ Śnieżyca – same bałwany! Kto to? ${left} s`)
          : k === 'freeze' ? (isGrinch() ? `🧊 Mróz – tylko Ty możesz chodzić! 😈 ${left} s` : me.ghost ? `🧊 Mróz! ${left} s` : `🧊 Mróz! Która kostka się rusza? To Grinch! ${left} s`)
          : `🦌 RENIFERY UCIEKAJĄ! ${nd} ${nd >= 5 ? 'osób' : 'osoby'} do bramy w Stajni! ${left} s · ${z}/${nd}`;
        ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'center';
        const tw = Math.min(cw - 330, ctx.measureText(txt).width + 26), y = ch - 38;
        ctx.fillStyle = k === 'deer' ? `rgba(200,20,30,${0.75 + 0.2 * Math.sin(time * 8)})` : k === 'light' ? 'rgba(40,30,0,.8)' : 'rgba(30,60,110,.8)';
        rr(ctx, cw / 2 - tw / 2, y, tw, 26, 13); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillText(txt, cw / 2, y + 18, tw - 16);
      }
      // przycisk sabotażu – tylko Grinch
      if (isGrinch()) {
        const s = sabBtn(), ready = sabReady();
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7);
        ctx.fillStyle = ready ? 'rgba(130,50,170,.85)' : 'rgba(90,90,100,.55)'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = 'bold 11px system-ui';
        ctx.fillText('SABOTAŻ', s.x, s.y + (ready ? 4 : -2));
        if (!ready) ctx.fillText(sab ? 'trwa' : Math.ceil(sabCd) + ' s', s.x, s.y + 12);
        if (sabMenu) for (const it of sabItems()) {
          const free = sabFreeK(it.k);
          ctx.save(); if (!free) ctx.globalAlpha = 0.5;
          ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, 7); ctx.fillStyle = free ? 'rgba(60,20,80,.92)' : 'rgba(70,70,78,.95)'; ctx.fill();
          ctx.strokeStyle = free ? '#c58af0' : '#999'; ctx.lineWidth = 2; ctx.stroke();
          ctx.font = '22px system-ui'; ctx.fillStyle = '#fff'; ctx.fillText(it.ico, it.x, it.y + 4);
          ctx.font = 'bold 10px system-ui'; ctx.fillText(free ? it.name : '✓ użyty', it.x, it.y + 20);
          ctx.restore();
        }
      }
      // joystick
      ctx.textAlign = 'center';
      if (joy.id !== null) {
        ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(joy.bx, joy.by, 55, 0, 7); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.6)';
        ctx.beginPath(); ctx.arc(joy.bx + joy.dx * 55, joy.by + joy.dy * 55, 24, 0, 7); ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(100 + sl, ch - 100, 55, 0, 7); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.arc(100 + sl, ch - 100, 24, 0, 7); ctx.fill();
      }
      // przycisk akcji – ten sam wygląd dla wszystkich ról
      const b = btn(), a = currentAction();
      // lektor: podpowiedź przy pierwszym podejściu do czegoś ważnego (te same dla Elfa i Grincha)
      const ak = a ? a.kind : null;
      if (ak !== lastAct && HINTS[ak]) Voice.say(HINTS[ak], 1, { once: true });
      lastAct = ak;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7);
      if (a) {
        ctx.fillStyle = a.off ? 'rgba(130,130,130,.6)' : '#f2c230'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = a.off ? '#eee' : '#3a2a00'; ctx.font = 'bold 14px system-ui';
        const parts = a.label.split(' ');
        if (parts.length > 1) { ctx.fillText(parts[0], b.x, b.y - 2); ctx.fillText(parts[1], b.x, b.y + 15); }
        else ctx.fillText(a.label, b.x, b.y + 5);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.font = 'bold 14px system-ui'; ctx.fillText('AKCJA', b.x, b.y + 5);
      }
    }

    return {
      apply, frame,
      setRole(m) { role = m.role; mates = m.mates || []; target = m.target; },
      setCd(v) { cd = v; },
      setSabCd(v, open) { sabCd = v; if (open) sabFree = open; },
      setTasks(m) {
        if (m.list.length && m.done.length === m.list.length && myDone.length < m.done.length) setTimeout(() => Voice.say('zadania_koniec', 2), 1500);
        myTasks = m.list; myDone = m.done;
      },
      setBusy(b) { busy = b; },
      setBellUsed() { bellUsed = true; },
      setFrozen(f) { frozen = f; if (f) { joy.id = null; joy.dx = joy.dy = 0; } },
      teleport(pos) {
        if (pos[myId]) { me.x = pos[myId][0]; me.y = pos[myId][1]; }
        for (const [id, o] of Object.entries(others)) if (pos[id]) { o.x = o.tx = pos[id][0]; o.y = o.ty = pos[id][1]; }
      },
      fx(m) {
        if (m.k === 'steal') puffs.push({ x: m.x, y: m.y, t: 1 });
        else if (m.k === 'soot') { if (!(isGrinch() && dist(me, m) < 30)) puffs.push({ x: m.x, y: m.y, t: 1, soot: true }); }
        else if (m.k === 'sab') {
          if (m.s === 'deer') { Sfx.alarm(); if (navigator.vibrate) navigator.vibrate([300, 100, 300]); }
          else { Sfx.sabotage(); if (navigator.vibrate) navigator.vibrate(150); }
          lastTick = 0;
          if (!me.ghost) Voice.say({ light: 'sab_swiatlo', snow: 'sab_sniezyca', freeze: 'sab_mroz', deer: m.need >= 3 ? 'sab_renifery' + m.need : 'sab_renifery' }[m.s], m.s === 'deer' ? 3 : 2);
        } else if (m.k === 'sabend' && m.fixed && !m.quiet) { Sfx.fixed(); if (!me.ghost) Voice.say('sab_naprawione', 2); }
      },
      getPos() { return me.has ? { x: Math.round(me.x), y: Math.round(me.y), m: me.moving ? 1 : 0 } : null; },
      destroy() {
        removeEventListener('resize', resize);
        canvas.removeEventListener('pointerdown', onDown);
        removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp); removeEventListener('pointercancel', onUp);
        removeEventListener('keydown', kd); removeEventListener('keyup', ku);
      }
    };
  }

  return { createSim, createView, plural };
})();

