// =====================================================================
//  Mapa: Wioska Mikołaja – 5 pokoi + korytarze
//  Jednostki świata: ok. 1 jednostka = 1 piksel przy zoomie 1.
//  MAP_BASE to duża mapa (6–8 graczy). Dla 4–5 graczy cała mapa jest
//  pomniejszana (setMapSize), a postacie zostają tej samej wielkości.
// =====================================================================
const SMALL_MAP_SCALE = 0.72;   // mała mapa ≈ połowa powierzchni

const MAP_BASE = {
  W: 2700, H: 1600,

  // Obszary, po których można chodzić. Pokoje sprawdzane są przed korytarzami.
  areas: [
    { id: 'warsztat', name: 'Warsztat Zabawek', x: 100, y: 100, w: 800, h: 560, floor: '#b98b5e', floor2: '#a47549', pattern: 'planks' },
    { id: 'kuchnia', name: 'Kuchnia', x: 1800, y: 100, w: 800, h: 560, floor: '#efe9dd', floor2: '#c95454', pattern: 'checker' },
    { id: 'hol', name: 'Hol Główny', x: 1050, y: 480, w: 600, h: 600, floor: '#7a2e3a', floor2: '#d4a84a', pattern: 'carpet' },
    { id: 'stajnia', name: 'Stajnia Reniferów', x: 100, y: 940, w: 800, h: 560, floor: '#c9a96a', floor2: '#a88848', pattern: 'straw' },
    { id: 'magazyn', name: 'Magazyn Sań', x: 1800, y: 940, w: 800, h: 560, floor: '#8fa3b8', floor2: '#ffffff', pattern: 'tiles' },
    { id: 'k1', corridor: true, x: 840, y: 510, w: 270, h: 140 },
    { id: 'k2', corridor: true, x: 1590, y: 510, w: 270, h: 140 },
    { id: 'k3', corridor: true, x: 840, y: 920, w: 270, h: 140 },
    { id: 'k4', corridor: true, x: 1590, y: 920, w: 270, h: 140 },
    { id: 'k5', corridor: true, x: 380, y: 600, w: 140, h: 400 },
    { id: 'k6', corridor: true, x: 2180, y: 600, w: 140, h: 400 }
  ],

  // Meble, przez które nie da się przejść
  obstacles: [
    { kind: 'tree', x: 1290, y: 600, w: 120, h: 90 },
    { kind: 'bell', x: 1315, y: 885, w: 70, h: 40 },
    { kind: 'bench', x: 220, y: 250, w: 200, h: 80 },
    { kind: 'bench', x: 560, y: 250, w: 200, h: 80 },
    { kind: 'oven', x: 2400, y: 130, w: 160, h: 130 },
    { kind: 'counter', x: 1950, y: 300, w: 300, h: 70 },
    { kind: 'pen', x: 160, y: 1250, w: 240, h: 200 },
    { kind: 'trough', x: 560, y: 1390, w: 190, h: 50 },
    { kind: 'sleigh', x: 2100, y: 1150, w: 300, h: 180 }
  ],

  // Rzeczy na podłodze / ścianach (nie blokują)
  objects: [
    { kind: 'chimney', id: 'A', x: 180, y: 560 },
    { kind: 'chimney', id: 'B', x: 2520, y: 1420 },
    { kind: 'fuse', id: 'fuse', x: 1072, y: 1000 },
    { kind: 'zone', id: 'zone', x: 560, y: 1000, w: 230, h: 170 }   // brama zagrody – sabotaż "Ucieczka reniferów"
  ],

  // Punkty nawigacyjne dla botów i zwierzaków
  nodes: [
    { x: 500, y: 480 },   // 0 warsztat
    { x: 2200, y: 480 },  // 1 kuchnia
    { x: 1350, y: 800 },  // 2 hol
    { x: 600, y: 1180 },  // 3 stajnia
    { x: 1950, y: 1150 }, // 4 magazyn
    { x: 975, y: 580 },   // 5 k1
    { x: 1725, y: 580 },  // 6 k2
    { x: 975, y: 990 },   // 7 k3
    { x: 1725, y: 990 },  // 8 k4
    { x: 450, y: 800 },   // 9 k5
    { x: 2250, y: 800 }   // 10 k6
  ],
  edges: [[0, 5], [5, 2], [1, 6], [6, 2], [3, 7], [7, 2], [4, 8], [8, 2], [0, 9], [9, 3], [1, 10], [10, 4]],

  // Miejsca na imienne prezenty. Losujemy tak, żeby każdy pokój dostał co najmniej jeden.
  presentSpots: [
    { room: 'hol', x: 1600, y: 545 },
    { room: 'hol', x: 1100, y: 1035 },
    { room: 'warsztat', x: 855, y: 145 },
    { room: 'warsztat', x: 145, y: 400 },
    { room: 'kuchnia', x: 1845, y: 145 },
    { room: 'kuchnia', x: 2555, y: 615 },
    { room: 'stajnia', x: 145, y: 985 },
    { room: 'stajnia', x: 855, y: 1455 },
    { room: 'magazyn', x: 2555, y: 985 },
    { room: 'magazyn', x: 2300, y: 1460 }
  ],
  bell: { x: 1350, y: 905 },

  // Miejsca zadań (minigier)
  tasks: [
    { id: 'pakowanie', room: 'Warsztat', x: 320, y: 372 },
    { id: 'kolejka', room: 'Warsztat', x: 660, y: 372 },
    { id: 'pierniki', room: 'Kuchnia', x: 2100, y: 412 },
    { id: 'blacha', room: 'Kuchnia', x: 2480, y: 302 },
    { id: 'renifer', room: 'Stajnia', x: 440, y: 1350 },
    { id: 'sanie', room: 'Magazyn', x: 1965, y: 1375 }
  ]
};

// Aktualna mapa (przeskalowana). R – promień "stóp" postaci, nie skaluje się.
const MAP = { R: 20 };
function setMapSize(small) {
  const s = small ? SMALL_MAP_SCALE : 1;
  const sc = o => { const r = { ...o }; for (const k of ['x', 'y', 'w', 'h']) if (k in r) r[k] *= s; return r; };
  Object.assign(MAP, {
    small: !!small, s, base: MAP_BASE,
    W: MAP_BASE.W * s, H: MAP_BASE.H * s,
    areas: MAP_BASE.areas.map(sc), obstacles: MAP_BASE.obstacles.map(sc), objects: MAP_BASE.objects.map(sc),
    nodes: MAP_BASE.nodes.map(sc), edges: MAP_BASE.edges, presentSpots: MAP_BASE.presentSpots.map(sc), bell: sc(MAP_BASE.bell), tasks: MAP_BASE.tasks.map(sc)
  });
  MAP.chimneys = MAP.objects.filter(o => o.kind === 'chimney');
  MAP.fuse = MAP.objects.find(o => o.kind === 'fuse');
  MAP.zone = MAP.objects.find(o => o.kind === 'zone');
}
setMapSize(false);

function inRect(a, x, y) { return x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h; }

function areaAt(x, y) {
  for (const a of MAP.areas) if (inRect(a, x, y)) return a;
  return null;
}

// Pozycja to stopy postaci. Od góry zostawiamy margines (głowa "wchodzi" na ścianę),
// od dołu tylko mały – żeby nie było niewidzialnego progu przy przejściach.
function walkable(x, y) {
  const r = MAP.R, top = 22, bottom = 4;
  let ok = false;
  for (const a of MAP.areas) {
    if (x >= a.x + r && x <= a.x + a.w - r && y >= a.y + top && y <= a.y + a.h - bottom) { ok = true; break; }
  }
  if (!ok) return false;
  for (const o of MAP.obstacles) {
    if (x > o.x - r && x < o.x + o.w + r && y > o.y - r / 2 && y < o.y + o.h + r / 2) return false;
  }
  return true;
}

// ruch z kolizjami – ślizganie się wzdłuż ścian
function moveWithCollision(o, dx, dy) {
  const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 8) || 1;
  for (let i = 0; i < steps; i++) {
    const nx = o.x + dx / steps; if (walkable(nx, o.y)) o.x = nx;
    const ny = o.y + dy / steps; if (walkable(o.x, ny)) o.y = ny;
  }
}

// miejsca startowe wokół choinki w Holu
function spawnPoints(n) {
  const pts = [];
  const s = MAP.s, cx = 1350 * s, cy = 790 * s;
  for (const [rr, off] of [[110, 0.2], [170, 0.6], [220, 0.4]]) {
    for (let i = 0; i < 10 && pts.length < n; i++) {
      const a = Math.PI * 2 * i / 10 + off;
      const x = cx + Math.cos(a) * rr * 1.5 * s, y = cy + Math.sin(a) * rr * s;
      if (walkable(x, y) && pts.every(p => Math.hypot(p.x - x, p.y - y) > 50)) pts.push({ x: Math.round(x), y: Math.round(y) });
    }
  }
  while (pts.length < n) pts.push({ x: Math.round(1150 * s + pts.length * 10), y: Math.round(800 * s) });
  return pts;
}

// najbliższy punkt nawigacyjny – najpierw szukamy w tym samym pomieszczeniu
// (inaczej "najbliższy" bywa za ścianą i bot idzie w mur)
function nearestNode(x, y) {
  const a = areaAt(x, y);
  let start = -1, best = 1e9;
  if (a) MAP.nodes.forEach((n, i) => { const d = Math.hypot(n.x - x, n.y - y); if (inRect(a, n.x, n.y) && d < best) { best = d; start = i; } });
  if (start >= 0) return start;
  best = 1e9; start = 0;
  MAP.nodes.forEach((n, i) => { const d = Math.hypot(n.x - x, n.y - y); if (d < best) { best = d; start = i; } });
  return start;
}

// trasa do konkretnego punktu (np. prezentu)
function planPathTo(x, y, tx, ty) {
  const p = planPath(x, y, nearestNode(tx, ty), false);
  p.push({ x: tx, y: ty });
  return p;
}

// najkrótsza trasa po punktach nawigacyjnych (BFS)
function planPath(x, y, goal, jitter = true) {
  const start = nearestNode(x, y);
  const prev = { [start]: -1 }, q = [start];
  while (q.length) {
    const c = q.shift(); if (c === goal) break;
    for (const [a, b] of MAP.edges) {
      const nb = a === c ? b : b === c ? a : -1;
      if (nb >= 0 && !(nb in prev)) { prev[nb] = c; q.push(nb); }
    }
  }
  const path = [];
  for (let c = goal; c !== -1 && c !== undefined; c = prev[c]) path.unshift({ x: MAP.nodes[c].x, y: MAP.nodes[c].y });
  // na końcu trasy losowy punkt w pobliżu, żeby nie stali wszyscy w jednym miejscu
  const last = path[path.length - 1];
  if (last && jitter) {
    for (let k = 0; k < 10; k++) {
      const px = last.x + (Math.random() - 0.5) * 260, py = last.y + (Math.random() - 0.5) * 200;
      if (walkable(px, py)) { path.push({ x: px, y: py }); break; }
    }
  }
  return path;
}
