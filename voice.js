// =====================================================================
//  Lektor dla dzieci – czyta na głos to, co pojawia się na ekranie.
//  Włącza się osobno na każdym telefonie (przycisk "Lektor" w menu).
//
//  Własne nagrania: wrzuć plik do folderu "glos/" pod nazwą z listy
//  poniżej, np. glos/rola.m4a albo glos/rola.mp3. Jeśli nagrania nie ma,
//  telefon przeczyta tekst syntezatorem mowy.
//
//  WAŻNE: wszystkie zdania są takie same dla Elfa i Grincha –
//  telefon mówi na głos, więc nie może zdradzić roli!
// =====================================================================
const VOICE = {
  // --- przed grą ---
  lektor_wlaczony: 'Cześć! Będę Ci czytać wszystko, co dzieje się w grze.',
  wybierz_postac: 'Wybierz, kim chcesz być w grze. Stuknij swoją postać.',
  poczekalnia: 'Super! Teraz czekamy, aż wszyscy będą gotowi.',

  // --- start ---
  rola: 'Ciii! Popatrz po cichu na swój ekran. Jeśli jest zielony, jesteś Elfem. Jeśli jest fioletowy, jesteś Grinchem. Nikomu nie mów!',
  start: 'Gra się zaczyna! Lewym kciukiem chodzisz, a prawym naciskasz złoty przycisk. Żółte wykrzykniki pokazują Twoje zadania. I pamiętaj: na mapie jesteśmy cicho!',

  // --- podpowiedzi (każda raz na grę) ---
  hint_zadanie: 'Tu jest Twoje zadanie! Naciśnij złoty przycisk.',
  hint_zglos: 'Pusta paczka! Ktoś ukradł prezent! Naciśnij złoty przycisk, żeby to zgłosić.',
  hint_dzwonek: 'To jest Złoty Dzwonek. Jeśli wiesz, kto jest Grinchem, naciśnij złoty przycisk i zwołaj naradę.',
  hint_napraw: 'Tu są bezpieczniki. Naciśnij złoty przycisk, żeby zapalić światło!',
  zadania_koniec: 'Brawo! Wszystkie Twoje zadania są zrobione! Teraz pilnuj prezentów.',

  // --- minigry ---
  mg_pakowanie: 'Zapakuj prezent! Przeciągnij palcem na stół: najpierw papier, potem pudełko, a na końcu kokardę.',
  mg_kolejka: 'Napraw kolejkę! Przeciągnij palcem każdy kabelek do kabelka w tym samym kolorze.',
  mg_pierniki: 'Polukruj piernika! Stukaj palcem w piernika, aż będzie cały kolorowy.',
  mg_blacha: 'Wyjmij pierniki z pieca! Patrz na białą strzałkę i stuknij, kiedy będzie na zielonym.',
  mg_renifer: 'Renifer jest głodny! Przeciągnij palcem trzy marchewki do jego buzi.',
  mg_sanie: 'Załaduj sanie! Najpierw połóż największą paczkę, potem średnią, a na końcu najmniejszą.',
  mg_lampki: 'Popatrz, w jakiej kolejności świecą lampki. Potem stukaj je palcem tak samo!',
  mg_okno: 'Okno zamarzło! Pocieraj palcem szybę, aż zniknie cały szron.',
  mg_bombka: 'Potocz bombkę do gwiazdek! Przechylaj telefon albo przesuwaj palcem.',
  mg_lampki_zle: 'Oj, nie ta lampka! Popatrz jeszcze raz.',
  mg_zla_kolejnosc: 'Nie ten! Najpierw papier, potem pudełko, a na końcu kokarda.',
  mg_zly_kolor: 'To nie ten kolor. Spróbuj jeszcze raz!',
  mg_za_wczesnie: 'Za wcześnie! Pierniki są jeszcze surowe. Spróbuj jeszcze raz.',
  mg_spalone: 'Za późno! Spalone! Spróbuj jeszcze raz.',
  mg_sanie_zle: 'Najpierw ta największa paczka!',
  mg_brawo: 'Brawo! Zadanie zrobione!',

  // --- psoty Grincha ---
  sab_swiatlo: 'Ojej, ktoś zgasił światło! Biegnij do Holu, do żółtej błyskawicy, i naciśnij złoty przycisk.',
  sab_sniezyca: 'Śnieżyca! Teraz wszyscy chodzą wolniej.',
  sab_mroz: 'Brrr! Mróz! Wszyscy zamieniają się w kostki lodu! Zaraz odtajecie.',
  sab_renifery: 'Alarm! Renifery uciekają! Biegnij szybko do Stajni, do bramy zagrody! Muszą tam stanąć dwie osoby!',
  sab_renifery3: 'Alarm! Renifery uciekają! Biegnij szybko do Stajni, do bramy zagrody! Muszą tam stanąć trzy osoby!',
  sab_renifery4: 'Alarm! Renifery uciekają! Biegnij szybko do Stajni, do bramy zagrody! Muszą tam stanąć cztery osoby!',
  renifery_10s: 'Szybko! Zostało tylko dziesięć sekund!',
  sab_naprawione: 'Udało się! Naprawione!',

  // --- narada ---
  narada_zgloszenie: 'Ktoś znalazł pustą paczkę! Wszyscy na naradę!',
  narada_dzwonek: 'Dzwonek! Ktoś zwołał naradę!',
  narada_dyskusja: 'Teraz rozmawiamy przy stole. Kto gdzie był? Kogo widzieliście? Kiedy skończycie, naciśnijcie: Gotowi.',
  narada_glosowanie: 'Głosowanie! Stuknij postać, która według Ciebie jest Grinchem. Jeśli nie wiesz, naciśnij: Pomiń głos.',
  glos_oddany: 'Twój głos jest zapisany. Czekamy na resztę.',
  wynik_grinch: 'Brawo! To był Grinch!',
  wynik_nie_grinch: 'Ojej! To nie był Grinch…',
  wynik_nikt: 'Nikt nie poleciał na Biegun Północny. Gramy dalej!',
  wracamy: 'Wracamy do gry!',
  duszek: 'Lecisz na Biegun Północny! Teraz jesteś duszkiem. Możesz latać przez ściany i robić zadania, ale musisz być cicho i już nie głosujesz.',

  // --- koniec gry ---
  koniec_magia: 'Hurra! Magia Świąt jest pełna! Wygrały Elfy!',
  koniec_zlapani: 'Hurra! Grinch złapany! Wygrały Elfy!',
  koniec_prezenty: 'Ojej! Grinch ukradł prezenty! Wygrał Grinch!',
  koniec_renifery: 'Ojej! Renifery uciekły! Wygrał Grinch!',
  koniec_przewaga: 'Ojej! Grinchów jest tyle samo co Elfów. Wygrał Grinch!',

  // --- inne ---
  obroc: 'Obróć telefon bokiem!',
  rozlaczono: 'Ups! Telefon się rozłączył. Poproś dorosłego o pomoc.'
};

const Voice = (() => {
  let on = localStorage.getItem('wig-voice') === '1';
  const aud = new Audio();
  let playing = false, curPrio = 0, token = 0;
  const once = new Set(), last = {}, ext = {};   // ext[id]: 'm4a' | 'mp3' | 'tts'

  // sprawdzamy raz, czy jest własne nagranie
  async function resolve(id) {
    if (ext[id]) return;
    for (const e of ['m4a', 'mp3']) {
      try { const r = await fetch(`glos/${id}.${e}`, { method: 'HEAD' }); if (r.ok) { ext[id] = e; return; } } catch (err) {}
    }
    ext[id] = 'tts';
  }
  function finished(t) { if (t === token) { playing = false; curPrio = 0; } }
  function stop() {
    token++;
    try { aud.pause(); } catch (e) {}
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    playing = false; curPrio = 0;
  }
  function tts(id, t) {
    if (t !== token) return;
    if (!('speechSynthesis' in window)) return finished(t);
    const u = new SpeechSynthesisUtterance(VOICE[id]);
    u.lang = 'pl-PL'; u.rate = 0.95;
    const v = speechSynthesis.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith('pl'));
    if (v) u.voice = v;
    u.onend = u.onerror = () => finished(t);
    speechSynthesis.speak(u);
  }
  function play(id, t) {
    if (t !== token) return;
    if (ext[id] === 'tts') return tts(id, t);
    let fell = false;
    const fallback = () => { if (fell) return; fell = true; tts(id, t); };
    aud.onended = () => finished(t);
    aud.onerror = fallback;
    aud.src = `glos/${id}.${ext[id]}`;
    const p = aud.play(); if (p && p.catch) p.catch(fallback);
  }

  // prio: 1 = podpowiedź (pomijana, gdy coś już mówi), 2 = zwykłe, 3 = ważne (przerywa wszystko)
  function say(id, prio = 2, opt = {}) {
    if (!on || !VOICE[id]) return;
    if (opt.once && once.has(id)) return;
    const now = Date.now();
    if (opt.gap && last[id] && now - last[id] < opt.gap) return;
    if (playing && prio < curPrio) return;
    if (playing && prio === 1) return;          // podpowiedź poczeka do następnego razu
    if (opt.once) once.add(id);                 // "raz na grę" liczy się dopiero, gdy naprawdę zabrzmi
    last[id] = now;
    stop();
    playing = true; curPrio = prio;
    const t = token;
    if (ext[id]) play(id, t); else resolve(id).then(() => play(id, t));
  }

  // iPhone: dźwięk musi zostać "odblokowany" dotknięciem
  function unlock() {
    try {
      aud.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
      const p = aud.play(); if (p && p.catch) p.catch(() => {});
    } catch (e) {}
    try { if ('speechSynthesis' in window) speechSynthesis.speak(new SpeechSynthesisUtterance(' ')); } catch (e) {}
  }
  function preload() { Object.keys(VOICE).forEach(id => resolve(id)); }
  if (on) preload();

  return {
    say, stop,
    isOn: () => on,
    toggle() {
      on = !on; localStorage.setItem('wig-voice', on ? '1' : '0');
      if (on) { unlock(); preload(); setTimeout(() => say('lektor_wlaczony', 3), 50); } else stop();
      return on;
    },
    newGame() { once.clear(); },
    unlock
  };
})();
