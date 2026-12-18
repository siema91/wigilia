// =====================================================================
//  Minigry (zadania Elfów) – każda na 5–8 sekund.
//  Rysowane w wirtualnym obszarze 800×400, dopasowanym do ekranu.
// =====================================================================
const TASK_NAMES = {
  pakowanie: 'Pakowanie prezentu', kolejka: 'Naprawa kolejki', pierniki: 'Dekorowanie pierników',
  blacha: 'Blacha z pieca', renifer: 'Karmienie renifera', sanie: 'Załadunek sań'
};

const Sfx = (() => {
  let ac = null;
  function tone(f, d, type = 'sine', vol = 0.12, when = 0, slide) {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + when;
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
    } catch (e) {}
  }
  return {
    ok() { tone(880, 0.1); tone(1320, 0.14, 'sine', 0.1, 0.06); },
    bad() { tone(180, 0.25, 'square', 0.06, 0, 110); },
    done() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.2, 'triangle', 0.1, i * 0.09)); },
    tap() { tone(1200, 0.05, 'sine', 0.06); },
    // dźwięki gry
    bell() { [0, 0.35, 0.7].forEach(w => { tone(1320, 0.6, 'sine', 0.12, w); tone(1980, 0.4, 'sine', 0.05, w); }); },
    alarm() { for (let i = 0; i < 4; i++) { tone(660, 0.18, 'square', 0.07, i * 0.36); tone(880, 0.18, 'square', 0.07, i * 0.36 + 0.18); } },
    steal() { tone(500, 0.35, 'sawtooth', 0.05, 0, 120); },
    whoosh() { tone(300, 0.4, 'triangle', 0.1, 0, 1400); tone(1400, 0.3, 'sine', 0.05, 0.3, 300); },
    sabotage() { tone(220, 0.5, 'sawtooth', 0.07, 0, 110); tone(160, 0.6, 'square', 0.05, 0.25, 80); },
    fixed() { [659, 880, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.1, i * 0.08)); },
    tick() { tone(1500, 0.04, 'square', 0.04); },
    win() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.11, i * 0.14)); },
    lose() { [392, 349, 311, 262].forEach((f, i) => tone(f, 0.4, 'sawtooth', 0.06, i * 0.25)); }
  };
})();

const Minigames = (() => {
  const VW = 800, VH = 400;
  let el, cv, ctx, game = null, cb = null, doneT = 0, raf = 0, last = 0;
  let cw = 0, ch = 0, dpr = 1, scale = 1, ox = 0, oy = 0, pid = null;

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  function circle(x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }

  // ---------- elementy rysunków ----------
  function bow(x, y, s, col = '#ffd84d') {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(x - 16 * s, y, 16 * s, 10 * s, -0.4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 16 * s, y, 16 * s, 10 * s, 0.4, 0, 7); ctx.fill();
    circle(x, y, 7 * s, '#e6b800');
  }
  function gift(x, y, w, h, col, rib = '#ffd84d') {
    ctx.fillStyle = col; rr(x - w / 2, y - h / 2, w, h, 6); ctx.fill();
    ctx.fillStyle = rib; ctx.fillRect(x - w * 0.07, y - h / 2, w * 0.14, h); ctx.fillRect(x - w / 2, y - h * 0.08, w, h * 0.16);
  }
  function glow(x, y, r, t) {
    ctx.strokeStyle = `rgba(255,216,77,${0.5 + 0.4 * Math.sin(t * 6)})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
  }

  // ---------- 1. Pakowanie prezentu ----------
  function pakowanie() {
    const target = { x: 540, y: 225 };
    const items = shuffle([{ k: 'paper' }, { k: 'box' }, { k: 'bow' }]);
    const homes = [{ x: 140, y: 110 }, { x: 140, y: 220 }, { x: 140, y: 320 }];
    items.forEach((it, i) => { it.hx = it.x = homes[i].x; it.hy = it.y = homes[i].y; });
    const order = ['paper', 'box', 'bow'];
    let step = 0, drag = null, t = 0, msg = 0;
    const cur = () => items.find(i => i.k === order[step]);
    function drawItem(k, x, y) {
      if (k === 'paper') {
        ctx.fillStyle = '#d62828'; rr(x - 55, y - 32, 110, 64, 6); ctx.fill();
        ctx.fillStyle = '#fff'; for (let i = 0; i < 6; i++) circle(x - 40 + (i % 3) * 40, y - 15 + Math.floor(i / 3) * 30, 5, '#fff');
      } else if (k === 'box') {
        ctx.fillStyle = '#b5895a'; rr(x - 42, y - 36, 84, 72, 5); ctx.fill();
        ctx.strokeStyle = '#8a6239'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 42, y - 12); ctx.lineTo(x + 42, y - 12); ctx.stroke();
      } else bow(x, y, 1.6);
    }
    return {
      hint: () => msg > 0 ? 'Nie ten! Po kolei: papier → pudełko → kokarda' : ['Przeciągnij PAPIER na stół', 'Teraz PUDEŁKO na papier', 'Na koniec KOKARDA!'][Math.min(step, 2)],
      draw(dt) {
        t += dt; if (msg > 0) msg -= dt;
        ctx.fillStyle = '#7a4a2a'; rr(360, 120, 360, 220, 14); ctx.fill();
        ctx.fillStyle = '#8f5a34'; rr(372, 132, 336, 196, 10); ctx.fill();
        ctx.setLineDash([10, 8]); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(target.x, target.y, 82, 0, 7); ctx.stroke(); ctx.setLineDash([]);
        if (step >= 1 && step < 3) { ctx.fillStyle = '#d62828'; rr(target.x - 95, target.y - 60, 190, 120, 8); ctx.fill(); }
        if (step === 2) drawItem('box', target.x, target.y);
        if (step >= 3) { gift(target.x, target.y, 120, 100, '#d62828'); bow(target.x, target.y - 52, 1.8); }
        for (const it of items) if (!it.placed) {
          if (it === cur() && it !== drag?.it) glow(it.x, it.y, 62, t);
          drawItem(it.k, it.x, it.y);
        }
      },
      down(p) { const it = items.find(i => !i.placed && dist(i, p) < 60); if (it) drag = { it, dx: p.x - it.x, dy: p.y - it.y }; },
      move(p) { if (drag) { drag.it.x = p.x - drag.dx; drag.it.y = p.y - drag.dy; } },
      up() {
        if (!drag) return; const it = drag.it; drag = null;
        if (dist(it, target) < 100 && it === cur()) { it.placed = true; step++; Sfx.ok(); if (step === 3) this.done = true; }
        else { if (dist(it, target) < 100) { msg = 1.2; Sfx.bad(); Voice.say('mg_zla_kolejnosc', 2, { gap: 2500 }); } it.x = it.hx; it.y = it.hy; }
      }
    };
  }

  // ---------- 2. Naprawa kolejki (kabelki) ----------
  function kolejka() {
    const cols = ['#e63946', '#3a86ff', '#ffd60a', '#2a9d4a'];
    const L = shuffle(cols).map((c, i) => ({ c, x: 170, y: 90 + i * 72 }));
    const R = shuffle(cols).map((c, i) => ({ c, x: 630, y: 90 + i * 72 }));
    const conn = {}; let drag = null, n = 0;
    return {
      hint: () => 'Połącz kabelki tego samego koloru (przeciągnij z lewej na prawą)',
      draw() {
        ctx.fillStyle = '#2b2f3a'; rr(110, 55, 580, 300, 16); ctx.fill();
        // zabawkowa kolejka
        ctx.fillStyle = '#e63946'; rr(345, 60, 110, 34, 6); ctx.fill(); ctx.fillStyle = '#333'; circle(365, 96, 9, '#333'); circle(435, 96, 9, '#333');
        ctx.fillStyle = '#ffd60a'; ctx.fillRect(420, 48, 18, 16);
        for (const l of L) if (conn[l.c]) {
          const r = R.find(x => x.c === l.c);
          ctx.strokeStyle = l.c; ctx.lineWidth = 12; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(r.x, r.y); ctx.stroke();
        }
        if (drag) { ctx.strokeStyle = drag.c; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(drag.from.x, drag.from.y); ctx.lineTo(drag.x, drag.y); ctx.stroke(); }
        for (const s of [...L, ...R]) { ctx.fillStyle = s.c; rr(s.x - 22, s.y - 16, 44, 32, 6); ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.stroke(); }
      },
      down(p) { const l = L.find(x => !conn[x.c] && Math.hypot(x.x - p.x, x.y - p.y) < 45); if (l) drag = { c: l.c, from: l, x: p.x, y: p.y }; },
      move(p) { if (drag) { drag.x = p.x; drag.y = p.y; } },
      up() {
        if (!drag) return;
        const r = R.find(x => Math.hypot(x.x - drag.x, x.y - drag.y) < 50);
        if (r && r.c === drag.c) { conn[drag.c] = true; n++; Sfx.ok(); if (n === 4) this.done = true; }
        else if (r) { Sfx.bad(); Voice.say('mg_zly_kolor', 2, { gap: 2500 }); }
        drag = null;
      }
    };
  }

  // ---------- 3. Dekorowanie pierników ----------
  function pierniki() {
    const blobs = []; let taps = 0;
    const cx = 400, cy = 215;
    function inside(p) {
      return Math.hypot(p.x - cx, p.y - (cy - 95)) < 55 || (Math.abs(p.x - cx) < 85 && Math.abs(p.y - cy - 20) < 100) ||
             (Math.abs(p.y - (cy - 10)) < 30 && Math.abs(p.x - cx) < 150);
    }
    return {
      hint: () => `Stukaj w piernika, żeby go polukrować! (${taps}/8)`,
      draw() {
        const g = '#b06a2c';
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(cx, cy - 95, 55, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cx, cy + 20, 80, 100, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cx - 105, cy - 10, 60, 26, -0.3, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cx + 105, cy - 10, 60, 26, 0.3, 0, 7); ctx.fill();
        circle(cx - 20, cy - 105, 7, '#3a1d0a'); circle(cx + 20, cy - 105, 7, '#3a1d0a');
        ctx.strokeStyle = '#3a1d0a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy - 88, 16, 0.3, Math.PI - 0.3); ctx.stroke();
        for (const b of blobs) {
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(b.x, b.y, 14, b.a, b.a + 4.5); ctx.stroke();
          circle(b.x + 12, b.y - 10, 4, b.c);
        }
      },
      down(p) {
        if (!inside(p) || this.done) return;
        taps++; blobs.push({ x: p.x, y: p.y, a: Math.random() * 6, c: ['#e63946', '#2a9d4a', '#3a86ff', '#ffd60a'][taps % 4] });
        Sfx.tap(); if (taps >= 8) { this.done = true; Sfx.ok(); }
      }
    };
  }

  // ---------- 4. Blacha z pieca ----------
  function blacha() {
    let pos = 160, dir = 1, state = 'run', t = 0, fail = '';
    const zone = { x: 290 + Math.random() * 220, w: 135 };   // szerokie pole i wolny znacznik – da radę 6-latka
    return {
      hint: () => state === 'fail' ? fail : 'Stuknij, gdy znacznik będzie na ZIELONYM!',
      draw(dt) {
        t += dt;
        if (state === 'run') { pos += dir * 260 * dt; if (pos > 640) { pos = 640; dir = -1; } if (pos < 160) { pos = 160; dir = 1; } }
        if (state === 'fail') { if ((this.ft -= dt) <= 0) state = 'run'; }
        // piec
        ctx.fillStyle = '#5c6670'; rr(220, 60, 360, 220, 18); ctx.fill();
        ctx.fillStyle = '#2a2f35'; rr(250, 100, 300, 150, 12); ctx.fill();
        ctx.fillStyle = state === 'ok' ? '#ffb347' : `rgba(255,140,40,${0.6 + 0.2 * Math.sin(t * 5)})`; rr(262, 112, 276, 126, 8); ctx.fill();
        const tx = state === 'ok' ? 400 : 400, ty = state === 'ok' ? 300 : 200;
        ctx.fillStyle = '#9aa3ad'; ctx.fillRect(tx - 110, ty - 8, 220, 16);
        for (let i = 0; i < 5; i++) circle(tx - 80 + i * 40, ty - 14, 13, state === 'fail' && fail.startsWith('Spal') ? '#3a2410' : '#d4924a');
        // pasek
        ctx.fillStyle = '#333'; rr(150, 330, 500, 30, 15); ctx.fill();
        ctx.fillStyle = '#2ecc40'; rr(zone.x, 330, zone.w, 30, 8); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(pos, 326); ctx.lineTo(pos - 12, 306); ctx.lineTo(pos + 12, 306); ctx.closePath(); ctx.fill();
        ctx.fillRect(pos - 3, 326, 6, 38);
      },
      down() {
        if (state !== 'run') return;
        if (pos >= zone.x && pos <= zone.x + zone.w) { state = 'ok'; Sfx.ok(); this.done = true; }
        else { state = 'fail'; this.ft = 0.9; fail = pos < zone.x ? 'Za wcześnie – jeszcze surowe! Spróbuj znowu' : 'Spalone! Spróbuj jeszcze raz'; Sfx.bad(); Voice.say(pos < zone.x ? 'mg_za_wczesnie' : 'mg_spalone', 2, { gap: 2500 }); }
      }
    };
  }

  // ---------- 5. Karmienie renifera ----------
  function renifer() {
    const mouth = { x: 590, y: 250 };
    const carrots = [{ x: 120, y: 300 }, { x: 175, y: 290 }, { x: 230, y: 300 }].map(c => ({ ...c, hx: c.x, hy: c.y }));
    let drag = null, fed = 0, chomp = 0;
    function carrot(x, y) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(-0.6);
      ctx.fillStyle = '#f77f00'; ctx.beginPath(); ctx.moveTo(-12, -40); ctx.lineTo(12, -40); ctx.lineTo(0, 30); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2a9d4a'; ctx.beginPath(); ctx.ellipse(-6, -50, 5, 14, -0.3, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(6, -50, 5, 14, 0.3, 0, 7); ctx.fill();
      ctx.restore();
    }
    return {
      hint: () => `Nakarm renifera – przeciągnij marchewki do pyszczka (${fed}/3)`,
      draw(dt) {
        if (chomp > 0) chomp -= dt;
        // kosz
        ctx.fillStyle = '#8b5a2b'; ctx.beginPath(); ctx.ellipse(175, 330, 100, 34, 0, 0, Math.PI); ctx.fill(); ctx.fillRect(75, 300, 200, 30);
        // renifer
        ctx.strokeStyle = '#d9b38c'; ctx.lineWidth = 9; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(560, 120); ctx.lineTo(520, 50); ctx.moveTo(540, 85); ctx.lineTo(495, 80); ctx.moveTo(640, 120); ctx.lineTo(680, 50); ctx.moveTo(660, 85); ctx.lineTo(705, 80); ctx.stroke();
        circle(600, 180, 85, '#8b5a2b');
        ctx.fillStyle = '#c8956b'; ctx.beginPath(); ctx.ellipse(595, 235, 55, 40, 0, 0, 7); ctx.fill();
        circle(570, 160, 9, '#222'); circle(630, 160, 9, '#222'); circle(573, 157, 3, '#fff'); circle(633, 157, 3, '#fff');
        circle(595, 215, 16, '#e63946');
        ctx.fillStyle = '#4a2a14'; ctx.beginPath(); ctx.ellipse(mouth.x, mouth.y, 26, chomp > 0 ? 6 : 16, 0, 0, 7); ctx.fill();
        for (const c of carrots) if (!c.eaten) carrot(c.x, c.y);
      },
      down(p) { const c = carrots.find(c => !c.eaten && Math.hypot(c.x - p.x, c.y - 10 - p.y) < 50); if (c) drag = { c, dx: p.x - c.x, dy: p.y - c.y }; },
      move(p) { if (drag) { drag.c.x = p.x - drag.dx; drag.c.y = p.y - drag.dy; } },
      up() {
        if (!drag) return; const c = drag.c; drag = null;
        if (Math.hypot(c.x - mouth.x, c.y - mouth.y) < 80) { c.eaten = true; fed++; chomp = 0.4; Sfx.ok(); if (fed === 3) this.done = true; }
        else { c.x = c.hx; c.y = c.hy; }
      }
    };
  }

  // ---------- 6. Załadunek sań ----------
  function sanie() {
    const kinds = [{ s: 0, w: 190, h: 70, col: '#e63946' }, { s: 1, w: 140, h: 60, col: '#3a86ff' }, { s: 2, w: 95, h: 50, col: '#2a9d4a' }];
    const homes = shuffle([{ x: 160, y: 120 }, { x: 175, y: 225 }, { x: 160, y: 325 }]);
    const pk = kinds.map((k, i) => ({ ...k, x: homes[i].x, y: homes[i].y, hx: homes[i].x, hy: homes[i].y }));
    const zone = { x: 440, y: 60, w: 300, h: 270 };
    let next = 0, drag = null, msg = 0, stackY = 290;
    return {
      hint: () => msg > 0 ? 'Najpierw ta NAJWIĘKSZA!' : 'Ułóż paczki na saniach: od największej na dole do najmniejszej',
      draw(dt) {
        if (msg > 0) msg -= dt;
        // sanie
        ctx.fillStyle = '#c0392b'; rr(450, 290, 280, 50, 24); ctx.fill();
        ctx.strokeStyle = '#d4a017'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(450, 355); ctx.lineTo(735, 355); ctx.arc(735, 335, 20, Math.PI / 2, -Math.PI / 2, true); ctx.stroke();
        ctx.setLineDash([10, 8]); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; ctx.strokeRect(zone.x, zone.y, zone.w, zone.h - 40); ctx.setLineDash([]);
        for (const p of pk) gift(p.x, p.y, p.w, p.h, p.col);
      },
      down(p) {
        const k = pk.slice().reverse().find(q => !q.placed && Math.abs(q.x - p.x) < q.w / 2 + 10 && Math.abs(q.y - p.y) < q.h / 2 + 10);
        if (k) drag = { k, dx: p.x - k.x, dy: p.y - k.y };
      },
      move(p) { if (drag) { drag.k.x = p.x - drag.dx; drag.k.y = p.y - drag.dy; } },
      up() {
        if (!drag) return; const k = drag.k; drag = null;
        const inZone = k.x > zone.x && k.x < zone.x + zone.w && k.y > zone.y && k.y < zone.y + zone.h;
        if (inZone && k.s === next) {
          k.placed = true; k.x = 590; k.y = stackY - k.h / 2; stackY -= k.h; next++; Sfx.ok();
          if (next === 3) this.done = true;
        } else { if (inZone) { msg = 1.3; Sfx.bad(); Voice.say('mg_sanie_zle', 2, { gap: 2500 }); } k.x = k.hx; k.y = k.hy; }
      }
    };
  }

  const GAMES = { pakowanie, kolejka, pierniki, blacha, renifer, sanie };
  const BG = { pakowanie: '#5a3b24', kolejka: '#3b2a24', pierniki: '#6b3a3a', blacha: '#4a3030', renifer: '#5a4a24', sanie: '#2a3a52' };

  // ---------- obsługa okna minigry ----------
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2); cw = innerWidth; ch = innerHeight;
    cv.width = cw * dpr; cv.height = ch * dpr;
    scale = Math.min(cw / VW, ch / VH); ox = (cw - VW * scale) / 2; oy = (ch - VH * scale) / 2;
  }
  const toV = e => ({ x: (e.clientX - ox) / scale, y: (e.clientY - oy) / scale });
  function onDown(e) { if (!game || game.done || pid !== null) return; pid = e.pointerId; e.preventDefault(); game.down && game.down(toV(e)); }
  function onMove(e) { if (game && e.pointerId === pid && game.move) game.move(toV(e)); }
  function onUp(e) { if (e.pointerId !== pid) return; pid = null; if (game && game.up) game.up(toV(e)); }

  function loop(t) {
    if (!game) return;
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = BG[game.id] || '#222'; ctx.fillRect(0, 0, cw, ch);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy);
    game.draw(dt);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(TASK_NAMES[game.id], 20, 32);
    ctx.textAlign = 'center'; ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(0,0,0,.45)'; rr(80, 368, 640, 30, 15); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.fillText(game.hint(), 400, 389);
    if (game.done) {
      if (doneT === 0) { Sfx.done(); if (navigator.vibrate) navigator.vibrate(60); Voice.say('mg_brawo', 2); }
      doneT += dt;
      ctx.fillStyle = `rgba(20,80,40,${Math.min(0.7, doneT * 2)})`; ctx.fillRect(0, 0, VW, VH);
      ctx.fillStyle = '#7dff6b'; ctx.font = 'bold 60px system-ui'; ctx.fillText('✓ Zrobione!', 400, 215);
      if (doneT > 1.0) { const c = cb; finish(); c && c.done(); return; }
    }
    raf = requestAnimationFrame(loop);
  }

  function finish() {
    game = null; cancelAnimationFrame(raf); pid = null;
    el.classList.add('hidden');
    removeEventListener('resize', resize);
  }

  return {
    TASK_NAMES,
    isOpen: () => !!game,
    _game: () => game,   // do testów automatycznych
    open(id, callbacks) {
      el = document.getElementById('mg'); cv = document.getElementById('mg-cv'); ctx = cv.getContext('2d');
      if (!cv._init) {
        cv._init = true;
        cv.addEventListener('pointerdown', onDown);
        addEventListener('pointermove', onMove); addEventListener('pointerup', onUp); addEventListener('pointercancel', onUp);
        document.getElementById('mg-x').onclick = () => { const c = cb; finish(); c && c.cancel(); };
      }
      game = GAMES[id](); game.id = id; cb = callbacks; doneT = 0; last = performance.now(); pid = null;
      el.classList.remove('hidden');
      resize(); addEventListener('resize', resize);
      raf = requestAnimationFrame(loop);
      Voice.say('mg_' + id, 2);
    },
    close() { if (game) { const c = cb; finish(); c && c.cancel(); } }
  };
})();
