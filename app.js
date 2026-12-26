// =====================================================================
//  Operacja: Wigilia – menu, poczekalnia, łączenie telefonów, narada
// =====================================================================
const $ = id => document.getElementById(id);
const MAX_PLAYERS = 8;
const params = new URLSearchParams(location.search);

// identyfikator tego telefonu – w pamięci telefonu, więc przetrwa też zamknięcie aplikacji (powrót do gry)
let cid;
function setCid(v) {
  cid = v;
  try { sessionStorage.setItem('wig-cid', v); localStorage.setItem('wig-cid', v); } catch (e) {}
}
const newCid = () => Math.random().toString(36).slice(2, 10);
setCid(sessionStorage.getItem('wig-cid') || localStorage.getItem('wig-cid') || newCid());

const App = { role: null, myId: cid, code: null, players: [], phase: 'menu', hostPhase: 'lobby', view: null,
              start: null, gameRole: null, meet: null, myVote: null };
const Host = { players: [], peerToId: {}, phase: 'lobby', sim: null, startMsg: null, sendAcc: 0, botN: 0, rank: null };

// ---------------- Pomocnicze ----------------
let shown = null;
function show(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('hidden', s.id !== id));
  if (id !== shown) {
    if (id === 's-pick') Voice.say('wybierz_postac', 2);
    if (id === 's-lobby') Voice.say('poczekalnia', 2, { gap: 60000 });
  }
  shown = id;
}
function vibrate(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }
function nameOf(ch) { return ch ? charName(ch) : '…'; }
function me() { return App.players.find(p => p.id === App.myId); }
function charOfId(id) { const p = App.start && App.start.players.find(x => x.id === id); return p ? p.char : null; }
function makeCode() {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = '';
  for (let i = 0; i < 4; i++) s += a[Math.floor(Math.random() * a.length)];
  return s;
}
async function goFullscreen() {
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen)
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape');
  } catch (e) {}
}
// iPhone nie pozwala stronie włączyć pełnego ekranu – podpowiadamy "Do ekranu początkowego"
const IS_IOS = /iPhone|iPod/.test(navigator.userAgent) || (/iPad/.test(navigator.userAgent)) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const IS_STANDALONE = navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
if (IS_IOS && !IS_STANDALONE) document.getElementById('ios-tip').classList.remove('hidden');
document.getElementById('ios-more').onclick = () => Help.open('iphone');
async function wakeLock() { try { await navigator.wakeLock.request('screen'); } catch (e) {} }

// wiadomości z gry: gospodarz wysyła je do wszystkich, a sam obsługuje je jak zwykły gracz
const io = {
  toAll(m) { if (m.t === 'over' && m.pts && !m.rank) hostAddRank(m); Net.broadcast(m); gameMsg(m); },
  toOne(id, m) {
    if (id === cid) { gameMsg(m); return; }
    const peer = Object.keys(Host.peerToId).find(k => Host.peerToId[k] === id);
    if (peer) Net.sendTo(peer, m);
  }
};

// ---------------- GOSPODARZ ----------------
function startHost() {
  App.role = 'host';
  if (!Host.rank) Host.rank = rankLoad();
  App.code = Net.offline ? 'TEST' : makeCode();
  $('menu-msg').textContent = 'Tworzę grę…';
  Host.players = [{ id: cid, char: null, online: true }];
  Net.createHost(App.code, {
    onReady: () => { App.phase = 'pick'; renderQR(); hostBroadcastLobby(); show('s-pick'); },
    onMsg: hostOnMsg,
    onLeave: hostOnLeave,
    onError: (e, ready) => {
      if (e.type === 'unavailable-id') { startHost(); return; }
      if (!ready) $('menu-msg').textContent = 'Błąd połączenia (' + e.type + '). Czy jest internet?';
    }
  });
}

function hostBroadcastLobby() {
  const m = {
    t: 'lobby', phase: Host.phase,
    players: Host.players.map(p => ({ id: p.id, char: p.char, nm: p.nm || '', bot: !!p.bot, online: p.online })),
    rank: rankList()
  };
  Net.broadcast(m); onLobby(m);
}

function freeChars() { return CHARACTERS.filter(c => !Host.players.some(p => p.char === c.id)); }

// Kto żyje: goście co 3 s wysyłają "ping". Cisza przez 10 s = telefon wypadł (uśpiony, zamknięta aplikacja).
const PING_MS = 3000, STALE_MS = 4500, DEAD_MS = 10000;
const seen = {};                                    // peer -> kiedy ostatnio się odezwał (tylko telefony, które pingują)
let hostTick = performance.now();
setInterval(() => {
  const now = performance.now(), gap = now - hostTick; hostTick = now;
  if (App.role !== 'host') return;
  if (gap > 5000) { for (const k in seen) seen[k] = now; return; }   // to telefon gospodarza spał – dajmy gościom czas
  for (const k in seen) if (now - seen[k] > DEAD_MS) { Net.drop(k); hostOnLeave(k); }
}, 2000);

const offlineList = () => Host.players.filter(p => !p.online && !p.bot && p.char && p.id !== cid &&
  (Host.phase !== 'game' || Host.startMsg.players.some(x => x.id === p.id))).map(p => ({ id: p.id, char: p.char, nm: p.nm || '' }));

function hostOnMsg(peer, m) {
  if (m.t === 'ping') { seen[peer] = performance.now(); Net.sendTo(peer, { t: 'pong' }); return; }
  if (peer in seen) seen[peer] = performance.now();
  if (m.t === 'hello') { hostHello(peer, m, 0); return; }
  if (m.t === 'take') {                             // "to ja!" – przejęcie postaci rozłączonego gracza
    const p = offlineList().find(x => x.id === m.id);
    if (p) { Net.sendTo(peer, { t: 'youare', cid: p.id }); hostHello(peer, { cid: p.id }, 0); }
    else hostHello(peer, { cid: m.cid, fresh: !m.id }, 0);
    return;
  }
  const id = Host.peerToId[peer];
  if (!id) return;
  if (m.t === 'pick') hostSetChar(id, m.char, m.nm);
  else if (m.t === 'pos' && Host.sim) Host.sim.setPos(id, m.x, m.y, m.m);
  else if (m.t === 'act' && Host.sim) Host.sim.act(id, m.kind, m.target);
}

function hostHello(peer, m, tries) {
  if (!Net.conns[peer]) return;                     // rozłączył się, zanim odpowiedzieliśmy
  if (m.cid === cid) {                              // druga karta na telefonie gospodarza
    m = { ...m, cid: newCid() }; Net.sendTo(peer, { t: 'youare', cid: m.cid });
  }
  let p = Host.players.find(x => x.id === m.cid);
  if (!p) {
    const inGame = Host.phase === 'game', full = Host.players.length >= MAX_PLAYERS;
    if (!m.fresh && (inGame || full)) {
      // może to ktoś, kto wypadł, ale ma inny telefon / wyczyszczoną pamięć – niech wskaże swoją postać
      const off = offlineList();
      if (off.length) { Net.sendTo(peer, { t: 'who', list: off, full: full && !Host.players.some(x => x.bot) }); return; }
      const now = performance.now();
      if (tries < 4 || tries < 10 && Object.keys(seen).some(k => Host.peerToId[k] && now - seen[k] > STALE_MS)) {
        setTimeout(() => hostHello(peer, m, tries + 1), 1200); return;   // może ktoś właśnie wypadł i zaraz to zauważymy
      }
    }
    if (full) {
      const bot = Host.players.filter(x => x.bot).pop();
      const gone = Host.phase === 'lobby' && Host.players.find(x => !x.online && x.id !== cid);
      const out = bot || gone;
      if (out) Host.players.splice(Host.players.indexOf(out), 1);
      else { Net.sendTo(peer, { t: 'full' }); return; }
    }
    p = { id: m.cid, char: null };
    Host.players.push(p);
  }
  // stare połączenie tego samego gracza przestaje się liczyć
  for (const k of Object.keys(Host.peerToId)) if (k !== peer && Host.peerToId[k] === m.cid) { delete Host.peerToId[k]; delete seen[k]; Net.drop(k); }
  p.online = true;
  Host.peerToId[peer] = m.cid;
  if (Host.sim) Host.sim.setOnline(m.cid, true);
  hostBroadcastLobby();
  // powrót do trwającej gry (np. po wygaszeniu ekranu)
  if (Host.phase === 'game' && Host.startMsg && Host.startMsg.players.some(x => x.id === m.cid)) {
    Net.sendTo(peer, { ...Host.startMsg, players: Host.startMsg.players.map(x => ({ ...x, ...(Host.sim.pos(x.id) || {}) })) });
    Host.sim.rejoin(m.cid);
  }
}

function hostOnLeave(peer) {
  const id = Host.peerToId[peer]; delete Host.peerToId[peer]; delete seen[peer];
  const p = id && Host.players.find(x => x.id === id);
  if (!p) return;
  p.online = false;
  if (Host.sim) Host.sim.setOnline(id, false);
  hostBroadcastLobby();
}

function hostSetChar(id, ch, nm) {
  const p = Host.players.find(x => x.id === id);
  if (p && CHAR_BY_ID[ch] && !Host.players.some(x => x.char === ch && x.id !== id)) {
    p.char = ch; p.nm = NICK_FIXED.includes(ch) ? '' : cleanNick(nm);
  }
  hostBroadcastLobby();
}

// ---------------- RANKING (punkty z kolejnych gier, liczy gospodarz) ----------------
const PT_LABEL = { wygrana: 'Wygrana', zadania: 'Zadania', trafny: 'Trafny głos', pomoc: 'Pomoc', kradzieze: 'Kradzieże',
  ukryty: 'Niezłapany', oszukani: 'Oszukani', zly: 'Zły głos', zlapany: 'Złapany' };
const ptSum = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
function rankLoad() {
  try {
    const r = JSON.parse(localStorage.getItem('wig-rank'));
    if (r && Date.now() - r.at < 6 * 3600e3) return r;      // ranking z tego samego wieczoru
  } catch (e) {}
  return { games: 0, list: {}, at: Date.now() };
}
function rankSave() { Host.rank.at = Date.now(); try { localStorage.setItem('wig-rank', JSON.stringify(Host.rank)); } catch (e) {} }
function rankList() {
  if (!Host.rank) return null;
  return { games: Host.rank.games, list: Object.entries(Host.rank.list).map(([id, e]) => ({ id, ...e }))
    .sort((a, b) => b.pts - a.pts || b.wins - a.wins || a.games - b.games) };
}
function hostAddRank(m) {
  const R = Host.rank; R.games++;
  for (const p of Host.startMsg.players) {
    const e = R.list[p.id] || (R.list[p.id] = { pts: 0, games: 0, wins: 0 });
    const role = m.roles[p.id];
    e.char = p.char; e.nm = p.nm || ''; e.bot = !!p.bot;
    e.pts += ptSum(m.pts[p.id]); e.games++;
    if ((m.winner === 'elves') === (role === 'elf')) e.wins++;
  }
  rankSave();
  m.rank = rankList();
}
function hostResetRank() { Host.rank = { games: 0, list: {}, at: Date.now() }; rankSave(); hostBroadcastLobby(); }

function hostAddBot() {
  if (Host.players.length >= MAX_PLAYERS) return;
  const free = freeChars().filter(c => c.kind === 'person');
  if (!free.length) return;
  const c = free[Math.floor(Math.random() * free.length)];
  Host.players.push({ id: 'bot' + (++Host.botN), char: c.id, bot: true, online: true });
  hostBroadcastLobby();
}

function hostRemove(id) {
  const i = Host.players.findIndex(p => p.id === id);
  if (i > 0) { Host.players.splice(i, 1); hostBroadcastLobby(); }
}

// kto był Grinchem w dwóch ostatnich grach (z tego samego wieczoru) – żeby role się zmieniały
const GRINCH_W = [0.25, 0.6];                       // waga w losowaniu: ostatnia gra, przedostatnia gra (normalnie 1)
function grinchHist() {
  try { const r = JSON.parse(localStorage.getItem('wig-grinch')); if (r && Date.now() - r.at < 6 * 3600e3) return r.list; } catch (e) {}
  return [];
}
function grinchWeights() {
  const w = {};
  grinchHist().forEach((ids, i) => ids.forEach(id => { w[id] = (w[id] || 1) * GRINCH_W[i]; }));
  return w;
}
function grinchSave(ids) {
  try { localStorage.setItem('wig-grinch', JSON.stringify({ at: Date.now(), list: [ids, ...grinchHist()].slice(0, 2) })); } catch (e) {}
}

function hostStartGame() {
  const gp = [];
  for (const p of Host.players) {
    if (!p.online) continue;
    if (!p.char) { const f = freeChars()[0]; if (!f) continue; p.char = f.id; }
    gp.push({ id: p.id, char: p.char, nm: p.nm || '', bot: !!p.bot, forceGrinch: Net.offline && p.id === cid && params.get('grinch') === '1' });
  }
  if (!gp.length) return;
  const map = mapFor(gp.length);         // 4–5 graczy: mniejsza mapa, 7–8: dwa dodatkowe pokoje
  setMapSize(map);
  spawnPoints(gp.length).forEach((s, i) => { gp[i].x = s.x; gp[i].y = s.y; });
  Host.sim = Game.createSim(gp, io, grinchWeights());
  grinchSave(Host.sim.grinches());
  Host.startMsg = { t: 'start', map, players: gp, presents: Host.sim.presentsInfo(), target: Host.sim.target };
  Host.phase = 'game';
  hostBroadcastLobby();
  io.toAll(Host.startMsg);
  Host.sim.sendRoles();
}

function hostStopGame() {
  Host.sim = null; Host.startMsg = null; Host.phase = 'lobby';
  hostBroadcastLobby();
}

// ---------------- GOŚĆ ----------------
let joinTimer = null, joinTries = 0, retryUntil = 0, lastRx = 0, guestTick = performance.now();
const lastGame = () => { try { const r = JSON.parse(localStorage.getItem('wig-last')); return r && Date.now() - r.at < 3 * 3600e3 ? r.code : null; } catch (e) { return null; } };

function startJoin(code, again) {
  code = (code || '').trim().toUpperCase();
  if (code.length !== 4) { $('menu-msg').textContent = 'Kod ma 4 znaki'; return; }
  if (!again) { retryUntil = 0; joinTries = 0; }
  App.role = 'client'; App.code = code; App.phase = 'joining';
  $('menu-msg').textContent = 'Łączę z grą ' + code + '…';
  clearTimeout(joinTimer);
  // łączenie czasem zawisa bez błędu – wtedy sami próbujemy od nowa (do 3 razy)
  const onTime = extended => {
    if (App.phase !== 'joining') return;
    if (!extended && Net.host && Net.host.open) { joinTimer = setTimeout(() => onTime(true), 9000); return; }   // połączony, gospodarz się namyśla
    if (!retryUntil && ++joinTries < 3) startJoin(code, true);
    else joinFailed('Nie udało się połączyć. Sprawdź kod i Wi-Fi.');
  };
  joinTimer = setTimeout(() => onTime(false), 7000);
  Net.join(code, {
    onOpen: () => { lastRx = performance.now(); Net.send({ t: 'ping' }); Net.send({ t: 'hello', cid }); },
    onMsg: m => {
      lastRx = performance.now();
      if (m.t === 'pong') return;
      clearTimeout(joinTimer);
      if (m.t === 'lobby') {
        retryUntil = 0;
        try { localStorage.setItem('wig-last', JSON.stringify({ code, at: Date.now() })); } catch (e) {}
        onLobby(m);
      }
      else if (m.t === 'youare') { setCid(m.cid); App.myId = m.cid; }
      else if (m.t === 'who') showWho(m);
      else if (m.t === 'full') { retryUntil = 0; lost('Gra jest pełna (8 graczy).'); }
      else gameMsg(m);
    },
    onClose: () => rejoin(),
    onError: e => {
      if (App.phase !== 'joining') return;
      joinFailed(e.type === 'peer-unavailable' ? 'Nie ma gry o kodzie ' + code : 'Błąd: ' + e.type);
    }
  });
}
function joinFailed(msg) {
  clearTimeout(joinTimer);
  if (performance.now() < retryUntil) { joinTimer = setTimeout(() => startJoin(App.code, true), 2000); return; }
  if (retryUntil) { retryUntil = 0; lost('Połączenie z gospodarzem zostało przerwane.'); return; }
  $('menu-msg').textContent = msg;
}
// połączenie padło – przez minutę sami próbujemy wrócić
function rejoin() {
  if (App.role !== 'client' || retryUntil) { if (retryUntil) joinFailed(''); return; }
  retryUntil = performance.now() + 60000;
  if (App.view) stopView();
  hideOverlays();
  $('lost-msg').textContent = 'Wracam do gry ' + App.code + '…';
  show('s-lost');
  startJoin(App.code, true);
}
// "Kim byłeś?" – gdy telefon nie jest rozpoznany, a w grze brakuje kogoś, kto wypadł
function showWho(m) {
  $('who-list').innerHTML = m.list.map(p => `
    <div class="pl" data-id="${p.id}" style="cursor:pointer"><div class="pl-img">${CHAR_BY_ID[p.char].svg()}</div>
      <div class="pl-name">${!NICK_FIXED.includes(p.char) && cleanNick(p.nm) || CHAR_BY_ID[p.char].name}</div></div>`).join('');
  $('b-who-new').classList.toggle('hidden', !!m.full);
  show('s-who');
}
$('who-list').onclick = e => { const el = e.target.closest('.pl'); if (el) Net.send({ t: 'take', id: el.dataset.id, cid }); };
$('b-who-new').onclick = () => Net.send({ t: 'take', id: null, cid });

setInterval(() => {
  const now = performance.now(), gap = now - guestTick; guestTick = now;
  if (App.role !== 'client' || !Net.host || !Net.host.open) return;
  Net.send({ t: 'ping' });
  if (gap > PING_MS + 2500) lastRx = Math.max(lastRx, now - DEAD_MS + 4000);   // telefon spał – sprawdźmy, czy łącze żyje
  else if (now - lastRx > DEAD_MS) rejoin();
}, PING_MS);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (App.view) wakeLock();
  if (App.role === 'client' && Net.host && Net.host.open) Net.send({ t: 'ping' });
});

function doAct(kind, target) {
  if (App.role === 'host') { if (Host.sim) Host.sim.act(cid, kind, target); }
  else Net.send({ t: 'act', kind, target });
}

function lost(msg) {
  if (App.view) stopView();
  hideOverlays();
  $('lost-msg').textContent = msg;
  show('s-lost');
  Voice.say('rozlaczono', 3);
}

// ---------------- Wiadomości z gry (dla każdego telefonu) ----------------
function gameMsg(m) {
  const v = App.view;
  switch (m.t) {
    case 'start': setMapSize(m.map || 'M'); setNicks(m.players); App.start = m; App.gameRole = null; hideOverlays(); startView(m); break;
    case 'gs': if (v) v.apply(m); break;
    case 'role': App.gameRole = m; if (v) v.setRole(m); showRoleCard(m); break;
    case 'cd': if (v) v.setCd(m.v); break;
    case 'scd': if (App.view) App.view.setSabCd(m.v, m.open); break;
    case 'tasks': App.tasks = m; if (v) v.setTasks(m); break;
    case 'bellused': if (v) v.setBellUsed(); break;
    case 'fx': if (v) v.fx(m); break;
    case 'meet': onMeet(m); break;
    case 'resume':
      App.meet = null; $('meet').classList.add('hidden');
      if (v) { v.teleport(m.pos); v.setFrozen(false); }
      Voice.say(App.ejectedMe ? 'duszek' : 'wracamy', App.ejectedMe ? 3 : 2);
      App.ejectedMe = false;
      break;
    case 'over': onOver(m); break;
  }
}

// ---------------- Poczekalnia ----------------
function onLobby(m) {
  App.players = m.players; App.hostPhase = m.phase; App.rank = m.rank;
  if (m.phase === 'lobby' || !App.start) setNicks(m.players);
  const my = me();
  if (App.phase === 'joining' || (m.phase === 'lobby' && App.phase === 'game')) {
    if (App.view) stopView();
    hideOverlays();
    App.phase = my && my.char ? 'lobby' : 'pick';
  } else if (App.phase === 'lobby' && !(my && my.char)) App.phase = 'pick';
  renderPick(); renderLobby(); renderRank($('lobby-rank'), App.rank);
  if (App.phase === 'pick' || App.phase === 'lobby') show('s-' + App.phase);
  // instrukcja otwiera się sama przy pierwszej wizycie w poczekalni
  if (App.phase === 'lobby' && !localStorage.getItem('wig-help') && !Net.offline) {
    localStorage.setItem('wig-help', '1'); Help.open();
  }
}

function renderPick() {
  const my = me();
  const taken = {};
  App.players.forEach(p => { if (p.char && p.id !== App.myId) taken[p.char] = true; });
  $('pick-grid').innerHTML = CHARACTERS.map(c => `
    <div class="pick ${taken[c.id] ? 'taken' : ''} ${my && my.char === c.id ? 'mine' : ''}" data-c="${c.id}">
      <div class="pick-stage"><div class="pick-img" style="height:${c.height * 100}%">${c.svg()}</div></div>
      <div class="pick-name">${c.name}${NICK_FIXED.includes(c.id) ? '' : ' <span class="pick-edit">✏️</span>'}</div>
    </div>`).join('');
}

function renderLobby() {
  const isHost = App.role === 'host';
  $('host-box').classList.toggle('hidden', !isHost);
  $('host-ctrl').classList.toggle('hidden', !isHost);
  $('client-wait').classList.toggle('hidden', isHost);
  $('client-wait').textContent = App.hostPhase === 'game'
    ? 'Trwa gra – dołączysz w następnej rundzie.' : 'Czekamy, aż gospodarz rozpocznie grę…';
  $('lobby-code').textContent = App.code;
  const n = App.players.length;
  $('lobby-count').textContent = `Gracze (${n}/${MAX_PLAYERS}) · ${n >= 7 ? '2 Grinche' : '1 Grinch'} · ${n <= 5 ? 'mała mapa' : 'duża mapa'}`;
  $('lobby-players').innerHTML = App.players.map(p => `
    <div class="pl ${p.online ? '' : 'off'} ${p.id === App.myId ? 'me' : ''}" data-id="${p.id}">
      <div class="pl-img">${p.char ? CHAR_BY_ID[p.char].svg() : '<div class="q">?</div>'}</div>
      <div class="pl-name">${p.char ? nameOf(p.char) : 'wybiera…'}${p.bot ? ' 🤖' : ''}</div>
    </div>`).join('');
  $('b-start').disabled = Host.phase !== 'lobby';
  $('b-rank-reset').classList.toggle('hidden', !isHost || !(App.rank && App.rank.games));
}

function renderQR(el = $('qr')) {
  const url = location.origin + location.pathname + '?g=' + App.code;
  try {
    const q = qrcode(0, 'M'); q.addData(url); q.make();
    el.innerHTML = q.createSvgTag(5, 2);
  } catch (e) { el.classList.add('hidden'); }
}

// ---------------- Karta roli ----------------
let roleCardTimer = null;
let startVoiceTimer = null;
function showRoleCard(m) {
  const my = charOfId(App.myId);
  if (!my) return;
  const g = m.role === 'grinch';
  $('rc-title').textContent = g ? 'Jesteś GRINCHEM 😈' : 'Jesteś ELFEM 🧝';
  $('rc-img').innerHTML = CHAR_BY_ID[my].svg();
  $('rc-text').textContent = g
    ? `Ukradnij ${m.target} ${Game.plural(m.target)}, zanim Cię złapią! Udawaj, że robisz zadania. Fioletowy przycisk SABOTAŻ psuje Święta, a kominy przenoszą Cię na drugi koniec mapy.`
    : 'Wykonuj zadania, pilnuj prezentów i znajdź Grincha!';
  $('rc-mates').textContent = g && m.mates.length ? 'Drugi Grinch: ' + m.mates.map(id => nameOf(charOfId(id))).join(', ') : '';
  $('rolecard').className = g ? 'grinch' : 'elf';
  clearTimeout(roleCardTimer);
  roleCardTimer = setTimeout(() => $('rolecard').classList.add('hidden'), 6000);
  // lektor: to samo zdanie dla Elfa i Grincha (nie zdradza roli)
  Voice.newGame(); Voice.say('rola', 3);
  clearTimeout(startVoiceTimer);
  startVoiceTimer = setTimeout(() => { if (!App.meet) Voice.say('start', 2); }, 8500);
}

// ---------------- Narada i głosowanie ----------------
let meetTimer = null, meetEnd = 0;
function onMeet(m) {
  const prev = App.meet ? App.meet.ph : null, changed = prev !== m.ph;
  if (m.ph === 'alarm' && changed) {
    App.myVote = null; vibrate([200, 100, 200]); m.reason === 'bell' ? Sfx.bell() : Sfx.alarm();
    Voice.say(m.reason === 'bell' ? 'narada_dzwonek' : 'narada_zgloszenie', 3);
  } else if (m.ph === 'discuss' && changed) Voice.say('narada_dyskusja', 3);
  else if (m.ph === 'vote' && changed) { Sfx.tap(); if (m.alive.includes(App.myId)) Voice.say('narada_glosowanie', 3); }
  else if (m.ph === 'result' && changed) {
    const r = m.result;
    r && r.ejected ? Sfx.whoosh() : Sfx.tap();
    Voice.say(!r || !r.ejected ? 'wynik_nikt' : r.wasGrinch ? 'wynik_grinch' : 'wynik_nie_grinch', 3);
    App.ejectedMe = !!(r && r.ejected === App.myId);
  }
  Minigames.close();
  $('codebox').classList.add('hidden');
  App.meet = m;
  if (App.view) App.view.setFrozen(true);
  $('rolecard').classList.add('hidden');
  meetEnd = performance.now() + m.left * 1000;
  clearInterval(meetTimer);
  meetTimer = setInterval(updateMeetTimer, 250);
  renderMeet();
  $('meet').classList.remove('hidden');
}

function updateMeetTimer() {
  const s = Math.max(0, Math.ceil((meetEnd - performance.now()) / 1000));
  const el = $('meet-timer'); if (el) el.textContent = '⏱ ' + s + ' s';
}

function renderMeet() {
  const m = App.meet, P = App.start.players;
  const title = m.reason === 'report'
    ? `🚨 ALARM! Skradziono prezent dla ${charGen(m.who)}!`
    : `🔔 NARADA! Zwołuje: ${nameOf(m.by)}`;
  const sub = m.reason === 'report' ? `Zgłasza: ${nameOf(m.by)}` : '';
  const iAmAlive = m.alive.includes(App.myId);
  let phaseTxt = '';
  if (m.ph === 'alarm') phaseTxt = 'Wszyscy do Holu!';
  else if (m.ph === 'discuss') {
    const rd = (m.ready || []).filter(id => m.alive.includes(id)).length;
    phaseTxt = `🗣️ Dyskusja – rozmawiajcie przy stole! <span class="small">(gotowi: ${rd}/${m.alive.length})</span>`;
  }
  else if (m.ph === 'vote') phaseTxt = iAmAlive ? (App.myVote ? '✅ Zagłosowano – czekamy na resztę' : '🗳️ Głosowanie – stuknij podejrzanego') : '👻 Duchy nie głosują';
  const r = m.result;

  const voters = target => r ? Object.entries(r.votes).filter(([, t]) => t === target).map(([v]) => charOfId(v)) : [];
  const miniList = chars => chars.map(c => `<span class="mini-v">${CHAR_BY_ID[c].svg()}</span>`).join('');

  const cards = P.map(p => {
    const alive = m.alive.includes(p.id) || (r && r.ejected === p.id);
    const sel = App.myVote === p.id;
    return `<div class="mc ${alive ? '' : 'dead'} ${sel ? 'sel' : ''} ${r && r.ejected === p.id ? 'ej' : ''}" data-id="${p.id}">
      <div class="mc-img">${CHAR_BY_ID[p.char].svg()}</div>
      <div class="mc-name">${nameOf(p.char)}${p.id === App.myId ? ' (Ty)' : ''}</div>
      ${(m.ph === 'vote' && m.voted.includes(p.id)) || (m.ph === 'discuss' && (m.ready || []).includes(p.id)) ? '<div class="mc-ok">✓</div>' : ''}
      ${r ? `<div class="mc-votes">${miniList(voters(p.id))}</div>` : ''}
    </div>`;
  }).join('');

  let resultTxt = '';
  if (r) {
    if (r.ejected) {
      const nm = nameOf(charOfId(r.ejected));
      resultTxt = r.wasGrinch ? `😈 ${nm} BYŁ(A) Grinchem!` : `😇 ${nm} nie był(a) Grinchem…`;
      resultTxt += ` <span class="small">Zostało Grinchów: ${r.grinchLeft}</span>`;
    } else resultTxt = 'Nikt nie został wyrzucony (remis lub pominięcie).';
  }

  $('meet').innerHTML = `
    <div class="meet-head">
      <div><div class="meet-title">${title}</div><div class="small">${sub}</div></div>
      <div id="meet-timer" class="meet-timer"></div>
    </div>
    <div class="meet-phase">${phaseTxt}</div>
    ${m.ph !== 'alarm' ? `<div class="mc-grid">${cards}</div>` : `<div class="alarm-big">${m.reason === 'report' ? '🚨' : '🔔'}</div>`}
    ${m.ph === 'vote' && iAmAlive && !App.myVote ? '<button id="b-skip" class="sec">Pomiń głos</button>' : ''}
    ${m.ph === 'discuss' && iAmAlive ? ((m.ready || []).includes(App.myId)
      ? '<div class="small">✅ Jesteś gotowy/a – czekamy na resztę</div>'
      : '<button id="b-ready">✋ Gotowi do głosowania</button>') : ''}
    ${r ? `<div class="meet-skip">Pominięte: ${miniList(voters('skip')) || '—'}</div><div class="meet-result">${resultTxt}</div>` : ''}
    <div class="small">🔑 Kod gry: <b>${App.code}</b></div>`;
  updateMeetTimer();
  const sk = $('b-skip'); if (sk) sk.onclick = () => vote('skip');
  const rb = $('b-ready'); if (rb) rb.onclick = e => {
    e.stopPropagation(); vibrate(30); doAct('ready');
    rb.disabled = true; rb.textContent = '✅ Gotowe – czekamy…';
  };
}

function vote(target) {
  const m = App.meet;
  if (!m || m.ph !== 'vote' || App.myVote || !m.alive.includes(App.myId)) return;
  if (target !== 'skip' && !m.alive.includes(target)) return;
  App.myVote = target;
  vibrate(30);
  Voice.say('glos_oddany', 2);
  doAct('vote', target);
  renderMeet();
}
$('meet').addEventListener('click', e => {
  const el = e.target.closest('.mc');
  if (el) vote(el.dataset.id);
});

// ---------------- Koniec gry ----------------
function onOver(m) {
  clearInterval(meetTimer);
  Minigames.close();
  $('meet').classList.add('hidden');
  $('rolecard').classList.add('hidden');
  if (App.view) App.view.setFrozen(true);
  const elves = m.winner === 'elves';
  const myRole = m.roles[App.myId];
  const iWon = myRole && ((elves && myRole === 'elf') || (!elves && myRole === 'grinch'));
  $('over-title').textContent = elves ? '🎄 Wygrały ELFY! 🎄' : '😈 Wygrał GRINCH! 😈';
  $('over-why').textContent = m.why + (myRole ? (iWon ? ' Wygrywasz! 🎉' : ' Tym razem przegrywasz.') : '');
  $('over-list').innerHTML = App.start.players.map(p => `
    <div class="pl ${m.roles[p.id] === 'grinch' ? 'gr' : ''}">
      <div class="pl-img">${CHAR_BY_ID[p.char].svg()}</div>
      <div class="pl-name">${nameOf(p.char)}</div>
      <div class="pl-role">${m.roles[p.id] === 'grinch' ? '😈 Grinch' : '🧝 Elf'}</div>
    </div>`).join('');
  const mine = m.pts && m.pts[App.myId];
  $('over-mine').innerHTML = mine ? 'Twoje punkty: ' + (Object.entries(mine).map(([k, v]) =>
    `<span class="${v < 0 ? 'neg' : 'pos'}">${PT_LABEL[k] || k} ${fmtPts(v)}</span>`).join(' · ') || '0') +
    ` = <b>${fmtPts(ptSum(mine))}</b>` : '';
  renderRank($('over-rank'), m.rank, m.pts);
  $('over-host').classList.toggle('hidden', App.role !== 'host');
  $('over-wait').classList.toggle('hidden', App.role === 'host');
  $('over').classList.remove('hidden');
  vibrate(300);
  (myRole ? iWon : elves) ? Sfx.win() : Sfx.lose();
  clearTimeout(startVoiceTimer);
  if (m.code) Voice.say('koniec_' + m.code, 3);
}

const fmtPts = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
// tabela rankingu: miejsce, postać, imię, wygrane, ile doszło w tej grze, suma
function renderRank(el, r, last) {
  if (!el) return;
  if (!r || !r.games) { el.innerHTML = ''; return; }
  const medal = i => ['🥇', '🥈', '🥉'][i] || (i + 1) + '.';
  const g = r.games, gw = g === 1 ? 'gra' : g % 10 >= 2 && g % 10 <= 4 && (g % 100 < 10 || g % 100 >= 20) ? 'gry' : 'gier';
  el.innerHTML = `<div class="rk-title">🏆 Ranking · ${g} ${gw}</div>` +
    r.list.map((e, i) => {
      const d = last && last[e.id] ? ptSum(last[e.id]) : null;
      return `<div class="rk ${e.id === App.myId ? 'me' : ''}">
        <span class="rk-pl">${medal(i)}</span>
        <span class="rk-img">${CHAR_BY_ID[e.char].svg()}</span>
        <span class="rk-nm">${!NICK_FIXED.includes(e.char) && e.nm ? e.nm : CHAR_BY_ID[e.char].name}${e.bot ? ' 🤖' : ''}</span>
        <span class="rk-w">${e.wins}/${e.games} wygr.</span>
        ${d !== null ? `<span class="rk-d ${d < 0 ? 'neg' : 'pos'}">${fmtPts(d)}</span>` : ''}
        <span class="rk-pts">${e.pts} pkt</span>
      </div>`;
    }).join('');
}

function hideOverlays() {
  clearInterval(meetTimer);
  ['meet', 'over', 'rolecard', 'codebox'].forEach(id => $(id).classList.add('hidden'));
}

// ---------------- Gra ----------------
function startView(m) {
  if (App.view) stopView();
  App.phase = 'game';
  show(null);
  document.body.classList.add('ingame');
  $('b-end').classList.toggle('hidden', App.role !== 'host');
  $('b-code').textContent = '🔑 ' + App.code;
  App.view = Game.createView($('cv'), App.myId, m, { onAction: doAct, onTask: openTask });
  if (App.gameRole) App.view.setRole(App.gameRole);
  App.tasks = null;
  wakeLock();
}

// minigra: na czas zadania postać stoi w miejscu
function openTask(id) {
  if (Minigames.isOpen() || !App.view) return;
  App.view.setBusy(true);
  Minigames.open(id, {
    done: () => { if (App.view) App.view.setBusy(false); doAct('task', id); },
    cancel: () => { if (App.view) App.view.setBusy(false); }
  });
}

function stopView() {
  Minigames.close();
  App.view.destroy(); App.view = null;
  document.body.classList.remove('ingame');
}

let lastT = performance.now(), posAcc = 0;
// pętla gry: błąd w jednej klatce nie może zatrzymać całej gry
let tickErrs = 0;
function tick(t) {
  requestAnimationFrame(tick);
  try { tickBody(t); } catch (e) {
    if (tickErrs++ < 5) console.error('Błąd w klatce gry:', e);
  }
}
function tickBody(t) {
  const dt = Math.min(0.05, Math.max(0.001, (t - lastT) / 1000)); lastT = t;
  if (App.role === 'host' && Host.sim) {
    const mp = App.view && App.view.getPos();
    if (mp) Host.sim.setPos(cid, mp.x, mp.y, mp.m);
    Host.sim.update(dt);
    Host.sendAcc += dt;
    if (Host.sendAcc >= 1 / 15 && Host.sim) { Host.sendAcc = 0; io.toAll(Host.sim.snapshot()); }
  } else if (App.role === 'client' && App.view) {
    posAcc += dt;
    if (posAcc >= 1 / 15) { posAcc = 0; const p = App.view.getPos(); if (p) Net.send({ t: 'pos', ...p }); }
  }
  if (App.view) App.view.frame(dt);
}
requestAnimationFrame(tick);

// ---------------- Przyciski ----------------
$('parade').innerHTML = CHARACTERS.map(c => `<div class="mini" style="height:${c.height * 70}px">${c.svg()}</div>`).join('');

$('b-host').onclick = () => {
  if (typeof Peer === 'undefined' && !Net.offline) { $('menu-msg').textContent = 'Brak internetu – nie załadowała się biblioteka do łączenia.'; return; }
  goFullscreen(); startHost();
};
$('b-join').onclick = () => { $('menu-main').classList.add('hidden'); $('menu-join').classList.remove('hidden'); $('code-in').focus(); };
$('b-back').onclick = () => { $('menu-join').classList.add('hidden'); $('menu-main').classList.remove('hidden'); $('menu-msg').textContent = ''; };
$('b-go').onclick = () => { goFullscreen(); startJoin($('code-in').value); };
$('code-in').addEventListener('keydown', e => { if (e.key === 'Enter') $('b-go').click(); });

// własne imię – pamiętane na tym telefonie; nie dotyczy Emmy, Malou, Chilli i Miko
$('nick-in').value = localStorage.getItem('wig-nick') || '';
$('nick-in').addEventListener('input', () => localStorage.setItem('wig-nick', cleanNick($('nick-in').value)));
$('pick-grid').onclick = e => {
  const el = e.target.closest('.pick');
  if (!el || el.classList.contains('taken')) return;
  vibrate(20);
  App.phase = 'lobby';
  const nm = cleanNick($('nick-in').value);
  if (App.role === 'host') hostSetChar(cid, el.dataset.c, nm);
  else { Net.send({ t: 'pick', char: el.dataset.c, nm }); show('s-lobby'); }
};
$('b-rank-reset').onclick = () => { if (confirm('Wyzerować ranking i zacząć liczyć od nowa?')) hostResetRank(); };
$('b-change').onclick = () => { App.phase = 'pick'; show('s-pick'); };
// powrót do menu z wyboru postaci i z poczekalni: rozłączamy się i zaczynamy od nowa
function goMenu() {
  const others = App.role === 'host' && Host.players.some(p => p.id !== cid && !p.bot && p.online);
  if (others && !confirm('Wyjść do menu? Gra zostanie zamknięta, a pozostali gracze rozłączeni.')) return;
  try { if (Net.peer) Net.peer.destroy(); } catch (e) {}
  location.href = location.pathname;
}
document.querySelectorAll('.b-menu').forEach(b => b.onclick = goMenu);
$('b-bot').onclick = hostAddBot;
$('b-start').onclick = () => { goFullscreen(); hostStartGame(); };
// kod w trakcie gry – żeby ktoś, kto się rozłączył, mógł wrócić
$('b-code').onclick = () => { $('codebox-code').textContent = App.code; renderQR($('codebox-qr')); $('codebox').classList.remove('hidden'); };
$('codebox').onclick = () => $('codebox').classList.add('hidden');
$('b-end').onclick = () => { if (confirm('Zakończyć grę dla wszystkich?')) hostStopGame(); };
$('b-again').onclick = () => hostStartGame();
$('b-tolobby').onclick = () => hostStopGame();
$('rolecard').onclick = () => $('rolecard').classList.add('hidden');
document.querySelectorAll('.b-help').forEach(b => b.onclick = () => Help.open());
// lektor dla dzieci – włączany osobno na każdym telefonie
function voiceLabels() {
  document.querySelectorAll('.b-voice').forEach(b => {
    const long = b.closest('#menu-main');
    b.textContent = (Voice.isOn() ? '🔊 ' : '🔈 ') + (long ? 'Lektor dla dzieci: ' : 'Lektor: ') + (Voice.isOn() ? 'WŁ.' : 'WYŁ.');
  });
}
document.querySelectorAll('.b-voice').forEach(b => b.onclick = () => { Voice.toggle(); voiceLabels(); });
voiceLabels();
// obrócony telefon w trakcie gry
matchMedia('(orientation: portrait)').addEventListener('change', e => { if (e.matches && App.view) Voice.say('obroc', 3, { gap: 8000 }); });
$('b-listen').onclick = () => Help.toggle();
$('b-help-close').onclick = () => Help.close();
$('lobby-players').onclick = e => {
  if (App.role !== 'host') return;
  const el = e.target.closest('.pl'); if (!el) return;
  const p = Host.players.find(x => x.id === el.dataset.id);
  if (p && (p.bot || !p.online)) hostRemove(p.id);
};
$('b-rejoin').onclick = () => { goFullscreen(); retryUntil = performance.now() + 30000; $('lost-msg').textContent = 'Wracam do gry ' + App.code + '…'; startJoin(App.code, true); };
// skrót w menu: ostatnia gra z tego telefonu
if (lastGame()) { $('b-last').textContent = '↩ Wróć do gry ' + lastGame(); $('b-last').classList.remove('hidden'); }
$('b-last').onclick = () => { goFullscreen(); startJoin(lastGame()); };

if (params.get('help')) Help.open();

// zaproszenie z kodu QR: ?g=KOD
if (params.get('g')) {
  $('menu-main').classList.add('hidden'); $('menu-join').classList.remove('hidden');
  $('code-in').value = params.get('g').toUpperCase();
  $('menu-msg').textContent = 'Zaproszenie do gry – stuknij „Dołącz”.';
}

// tryb testowy bez sieci: ?test=5 → gospodarz + 5 botów, od razu w grze
if (params.get('test')) {
  Net.offline = true;
  startHost();
  setTimeout(() => {
    hostSetChar(cid, 'daniel', params.get('nick'));
    for (let i = 0; i < +params.get('test'); i++) hostAddBot();
    hostStartGame();
    // podgląd ekranów do testów: &ui=vote | result | over
    const P = Host.startMsg.players.map(p => p.id), ui = params.get('ui');
    if (ui === 'vote' || ui === 'result' || ui === 'discuss') {
      $('rolecard').classList.add('hidden');
      onMeet({ t: 'meet', reason: 'report', who: 'emma', by: 'danio', ph: ui, left: 20, voted: P.slice(1, 3), alive: P, ready: P.slice(1, 4),
        result: ui === 'result' ? { votes: { [P[0]]: P[2], [P[1]]: P[2], [P[3]]: 'skip' }, ejected: P[2], wasGrinch: true, grinchLeft: 0 } : null });
    }
    if (ui && ui.startsWith('mg-')) { $('rolecard').classList.add('hidden'); Minigames.open(ui.slice(3), { done() {}, cancel() {} }); }
    if (params.get('sab')) Host.sim.forceSab(params.get('sab'));
    if (ui === 'over') io.toAll({ t: 'over', winner: 'elves', why: 'Wszyscy Grinche zostali złapani!', code: 'zlapani', roles: Object.fromEntries(P.map((id, i) => [id, i === 2 ? 'grinch' : 'elf'])),
      pts: Object.fromEntries(P.map((id, i) => [id, i === 2 ? { kradzieze: 2, zlapany: -1 } : { wygrana: 3, zadania: i + 1, ...(i === 1 ? { zly: -1 } : { trafny: 2 }) }])) });
  }, 50);
}
