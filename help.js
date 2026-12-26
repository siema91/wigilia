// =====================================================================
//  Instrukcja gry + czytanie głosem Świętego Mikołaja
//  Jeśli w folderze gry leży plik "mikolaj.mp3" (np. nagrany przez
//  kogoś z rodziny), zostanie odtworzony zamiast głosu syntezatora.
// =====================================================================
const HELP = [
  {
    icon: '🎄', title: 'O co chodzi?',
    text: 'W Wiosce Świętego Mikołaja ukrywa się <b>Grinch</b> (przy 7–8 graczach nawet dwóch!). Chce ukraść <b>imienne prezenty</b> – każdy z nas ma jeden, schowany gdzieś w wiosce. Reszta graczy to <b>Elfy</b>, które muszą odkryć, kto jest Grinchem.',
    say: 'Ho, ho, ho! Witajcie w mojej Wiosce! Mam kłopot. Ukrywa się wśród was Grinch, a czasem nawet dwóch Grinchów! Grinch chce ukraść prezenty. Każdy z was ma swój prezent, ze swoim imieniem, schowany gdzieś w wiosce. Wszyscy pozostali to moje Elfy. Elfy muszą odkryć, kto jest Grinchem.'
  },
  {
    icon: '🤫', title: 'Na początku',
    text: 'Na starcie telefon pokaże Ci Twoją rolę: <b>Elf</b> albo <b>Grinch</b>. <b>Nikomu jej nie pokazuj!</b> Grinch wygląda dokładnie tak samo jak wszyscy. Swoją rolę zawsze widzisz małym napisem w rogu i po czapeczce nad głową (widzisz ją tylko Ty).',
    say: 'Na początku telefon powie wam, kim jesteście. Elfem, albo Grinchem. To wielki sekret! Nie pokazujcie nikomu swojego ekranu. Grinch wygląda tak samo jak wszyscy, więc trzeba być sprytnym.'
  },
  {
    icon: '🎮', title: 'Sterowanie',
    text: 'Trzymaj telefon <b>poziomo</b>. <b>Lewym kciukiem</b> chodzisz – połóż palec po lewej stronie ekranu i przesuwaj. <b>Prawym kciukiem</b> wciskasz złoty <b>przycisk akcji</b>. Przycisk sam zmienia napis, gdy podejdziesz do czegoś ważnego.',
    say: 'Trzymajcie telefon poziomo. Lewym kciukiem chodzicie, tak jak joystickiem. Prawym kciukiem naciskacie złoty przycisk. Przycisk sam się zmienia, kiedy podejdziecie do czegoś ważnego.'
  },
  {
    icon: '🧝', title: 'Elfy',
    text: 'Chodzą po wiosce i <b>pilnują prezentów</b>. Gdy znajdą <b>puste, rozerwane pudełko</b> – wciskają <b>ZGŁOŚ!</b>. Mogą też podbiec do Holu i zadzwonić <b>Złotym Dzwonkiem</b> (każdy tylko raz na grę), żeby zwołać naradę – np. gdy widziały, jak ktoś kradnie! Elfy <b>naprawiają też psoty Grincha</b> (patrz: Sabotaże).',
    say: 'Elfy chodzą po wiosce i pilnują prezentów. Jeśli znajdziecie puste, rozerwane pudełko, naciśnijcie przycisk Zgłoś! A jeśli zobaczycie, jak ktoś kradnie prezent, biegnijcie do Holu i zadzwońcie Złotym Dzwonkiem. Dzwonić można tylko raz w całej grze.'
  },
  {
    icon: '✨', title: 'Zadania i Magia Świąt',
    text: 'Każdy dostaje <b>3 zadania</b> (przy 6–8 graczach: <b>4</b>) – lista jest w lewym górnym rogu, a nad miejscem zadania świeci <b>żółty wykrzyknik</b>. Podejdź i wciśnij <b>ZADANIE</b>: pakowanie prezentu, naprawa kolejki, lukrowanie pierników, wyjmowanie blachy z pieca, karmienie renifera, ładowanie sań, zapalanie lampek, odmrażanie okna i toczenie bombki (przechylaj telefon albo przesuwaj palcem; iPhone raz zapyta o zgodę). Każde zadanie Elfa napełnia <b>Pasek Magii Świąt</b> na górze ekranu. Grinch też ma zadania, ale <b>tylko udaje</b> – jego się nie liczą!',
    say: 'Każdy z was dostanie kilka zadań. Nad miejscem zadania świeci żółty wykrzyknik. Podejdźcie tam i naciśnijcie przycisk Zadanie. Będziecie pakować prezenty, naprawiać kolejkę, lukrować pierniczki, wyjmować blachę z pieca, karmić renifera, ładować sanie, zapalać lampki, odmrażać okno i toczyć bombkę. Każde zrobione zadanie napełnia Pasek Magii Świąt. Grinch też ma zadania, ale on tylko udaje!'
  },
  {
    icon: '😈', title: 'Grinch',
    text: 'Podchodzi do cudzego prezentu i wciska <b>UKRADNIJ</b>. Po kradzieży musi odczekać <b>30 sekund</b>, zanim ukradnie znowu (przy dwóch Grinchach <b>35</b>, każdy ma własny licznik). Najlepiej kraść, gdy <b>nikt nie patrzy</b> – kto stoi obok, zobaczy zielony obłoczek! Grinch może też sam zgłosić pustą paczkę, żeby nikt go nie podejrzewał.',
    say: 'Grinch podchodzi do prezentu i naciska Ukradnij. Potem musi chwilę poczekać, zanim ukradnie następny. Grinch musi uważać! Jeśli ktoś stoi obok, zobaczy zielony obłoczek i będzie wiedział, kto kradł. Sprytny Grinch może nawet sam zgłosić kradzież, żeby nikt go nie podejrzewał.'
  },
  {
    icon: '🏠', title: 'Kominy Grincha',
    text: 'W Warsztacie i w Magazynie Sań stoją <b>kominy</b>. Tylko Grinch może do nich wskoczyć (przycisk <b>KOMIN</b>) i w sekundę wyskoczyć na drugim końcu mapy. Ale uwaga – przy obu kominach bucha <b>czarna sadza</b>, a kto to zobaczy, ten wie, że to był Grinch!',
    say: 'W Warsztacie i w Magazynie Sań stoją kominy. Tylko Grinch potrafi do nich wskoczyć i wyskoczyć na drugim końcu wioski. Ale kiedy Grinch skacze do komina, bucha czarna sadza. Jeśli zobaczycie, kto wyskoczył z komina, to już wiecie, kto jest Grinchem!'
  },
  {
    icon: '⚡', title: 'Sabotaże',
    text: 'Grinch ma fioletowy przycisk <b>SABOTAŻ</b> (jeden Grinch: co 25 sekund, dwóch: co 30, każdy ma własny licznik; naraz działa tylko jeden sabotaż). Każdego można użyć <b>raz</b>, w dowolnej kolejności; gdy Grinch zużyje <b>wszystkie cztery</b>, odblokują się od nowa:<br>' +
      '💡 <b>Zgaszone światło</b> – Elfy widzą tylko kawałek wokół siebie. Naprawa: podejdź do <b>⚡ bezpieczników w Holu</b> i wciśnij <b>NAPRAW</b> (samo wraca po 25 s).<br>' +
      '❄️ <b>Śnieżyca</b> – przez 15 sekund wszyscy idą <b>wolniej</b> i wyglądają jak <b>bałwany bez imion</b>. Grinch idzie szybciej od innych i tylko on wie, kto jest kim!<br>' +
      '🧊 <b>Mróz</b> – na 12 sekund wszyscy zamieniają się w <b>kostki lodu</b>. Elfy nie mogą się ruszyć ani zadzwonić, ale wszystko widzą. Grinch też jest kostką, ale <b>może chodzić i kraść</b>! Widzisz kostkę, która się rusza? To Grinch!<br>' +
      '🦌 <b>Ucieczka Reniferów</b> – <b>NAJGROŹNIEJSZY!</b> W 30 sekund kilka osób musi stanąć razem w <b>bramie zagrody w Stajni</b>: przy 4–5 graczach <b>2</b>, przy 6–7 <b>3</b>, przy 8 <b>4</b> (ile – pisze na ekranie). Jak nie zdążą – <b>Grinch wygrywa!</b> W tym czasie dzwonek nie działa.<br>' +
      'Duszek-Grinch też może psocić, ale tylko światłem i śnieżycą.<br>Przy 7–8 graczach wioska jest większa: dochodzą <b>Salon</b> i <b>Bombkarnia</b>.',
    say: 'Grinch potrafi też psocić! Może zgasić światło. Wtedy jest ciemno i widać tylko kawałek wokół siebie. Żeby to naprawić, biegnijcie do bezpieczników w Holu, tam gdzie świeci żółta błyskawica, i naciśnijcie Napraw. Grinch może też wywołać śnieżycę. Wtedy wszyscy chodzą wolniej i wyglądają jak bałwany, więc nie wiadomo, kto jest kim! A Grinch idzie trochę szybciej. Może też zesłać mróz. Wtedy wszyscy zamieniają się w kostki lodu, a chodzić może tylko Grinch! A najgorsza psota to ucieczka reniferów. Wtedy wszystko miga na czerwono. Szybko! Dwie osoby muszą razem stanąć w bramie zagrody w Stajni. Macie tylko trzydzieści sekund! Jeśli nie zdążycie, renifery uciekną i Grinch wygra.'
  },
  {
    icon: '🔔', title: 'Narada',
    text: 'Po zgłoszeniu albo dzwonku wszyscy wracają do Holu. Przez <b>45 sekund rozmawiamy przy stole</b>: kto gdzie był? kogo widzieliście? Gdy wszyscy wciśną <b>„Gotowi do głosowania”</b>, głosowanie zaczyna się od razu. Potem przez <b>20 sekund głosujemy</b> na telefonach – stuknij podejrzanego albo „Pomiń głos”. Kto dostanie <b>najwięcej głosów</b>, leci na Biegun Północny, a gra mówi, czy był Grinchem. Przy remisie nikt nie odlatuje.',
    say: 'Kiedy ktoś zgłosi kradzież albo zadzwoni dzwonkiem, zaczyna się narada. Wtedy wszyscy rozmawiają przy stole. Kto gdzie był? Kogo widzieliście? Jak już wszystko powiecie, stuknijcie: Gotowi do głosowania. Potem każdy głosuje na telefonie, kto jest Grinchem. Można też pominąć głos. Kto dostanie najwięcej głosów, poleci na Biegun Północny. A ja powiem wam, czy to był Grinch!'
  },
  {
    icon: '👻', title: 'Duszek',
    text: 'Kto poleciał na Biegun, zostaje <b>duszkiem</b>: lata przez ściany, ale <b>nie mówi</b> i <b>nie głosuje</b>. Duszek-Elf może dalej robić zadania i pomagać napełniać Magię Świąt!',
    say: 'Kto poleci na Biegun, zostaje duszkiem. Duszek lata przez ściany, ale musi być cichutko i już nie głosuje. Duszek Elf może dalej robić zadania i pomagać!'
  },
  {
    icon: '🏆', title: 'Kto wygrywa?',
    text: '<b>Elfy</b> – gdy napełnią <b>Pasek Magii Świąt do 100%</b> albo złapią wszystkich Grinchów. <b>Grinch</b> – gdy ukradnie dość prezentów (4–5 graczy: 3, 6 graczy: 4, 7–8 graczy z dwoma Grinchami: 6) albo gdy Grinchów jest tyle samo co Elfów, albo gdy <b>renifery uciekną</b>.',
    say: 'Elfy wygrywają, kiedy napełnią Pasek Magii Świąt do samego końca, albo kiedy złapią wszystkich Grinchów. Grinch wygrywa, kiedy ukradnie dużo prezentów, albo kiedy uciekną renifery. Uważajcie na swoje prezenty!'
  },
  {
    icon: '🏅', title: 'Ranking – kto najlepszy?',
    text: 'Punkty zbierają się przez wszystkie gry tego wieczoru (gospodarz może je wyzerować przyciskiem <b>🧹 Nowy ranking</b> w poczekalni). Po każdej grze widać, ile kto dostał.<br>' +
      '🧝 <b>Elf:</b> wygrana drużyny <b>+3</b> · każde zrobione zadanie <b>+1</b> · trafny głos na Grincha, który odleciał <b>+2</b> · pomoc (zgłoszenie paczki, naprawa światła, złapanie reniferów) <b>+1</b> · głos na Elfa, który przez to odleciał <b>−1</b>.<br>' +
      '😈 <b>Grinch:</b> wygrana <b>+4</b> · każdy ukradziony prezent <b>+1</b> · każdy wyrzucony Elf <b>+1</b> · niezłapany do końca <b>+1</b> · złapany <b>−1</b>.',
    say: 'Za każdą grę dostajecie punkty. Elf dostaje punkty za zadania, za pomoc i za trafny głos na Grincha. Grinch dostaje punkty za ukradzione prezenty. Kto zbierze najwięcej punktów, ten jest najlepszym pomocnikiem Mikołaja!'
  },
  {
    icon: '🔊', title: 'Lektor dla dzieci',
    text: 'Kto jeszcze nie czyta, może włączyć w menu przycisk <b>Lektor dla dzieci</b>. Wtedy telefon czyta na głos wszystko, co ważne: role, zadania, minigry, psoty Grincha i naradę. Lektor mówi <b>tak samo Elfom i Grinchowi</b>, więc nie zdradza, kto jest kim.',
    say: 'Jeśli ktoś jeszcze nie umie czytać, może włączyć w menu Lektora dla dzieci. Wtedy telefon sam powie, co trzeba robić.'
  },
  {
    icon: '🤐', title: 'Zasady przy stole',
    text: 'Gdy chodzimy po mapie – <b>cisza</b>, rozmawiamy tylko na naradzie. <b>Nie podglądamy</b> cudzych ekranów. I najważniejsze: gramy dla zabawy! 🎅',
    say: 'I jeszcze dwie ważne zasady. Kiedy chodzimy po wiosce, jesteśmy cicho. Rozmawiamy tylko na naradzie. I nie podglądamy cudzych telefonów! A najważniejsze: dobrej zabawy! Wesołych Świąt! Ho, ho, ho!'
  },
  {
    id: 'iphone', fold: true, icon: '📱', title: 'iPhone – cały ekran (dla dorosłych)',
    text: 'iPhone nie pozwala grze samej włączyć pełnego ekranu – paski Safari zabierają miejsce. Trzeba raz dodać grę jako ikonkę:<br>' +
      '1. Otwórz grę w <b>Safari</b> (ten sam adres co teraz).<br>' +
      '2. Stuknij <b>Udostępnij</b> – kwadrat ze strzałką w górę (w pionie na dole ekranu, w poziomie u góry).<br>' +
      '3. Przewiń listę w dół → <b>Do ekranu początkowego</b> → <b>Dodaj</b>.<br>' +
      '4. Na ekranie telefonu pojawi się ikonka 🎄 <b>Wigilia</b>. Zawsze uruchamiaj grę <b>z niej</b> – wtedy jest cały ekran.<br>' +
      '5. Kodu QR nie skanuj (otwiera Safari) – stuknij <b>Dołącz do gry</b> i wpisz 4 znaki kodu z ekranu gospodarza.<br>' +
      'Udało się, gdy w menu <b>zniknęła</b> ramka „iPhone – pełny ekran”. W Chrome na iPhonie jest to samo: Udostępnij → Dodaj do ekranu początkowego.'
  }
];
// sekcja o iPhonie na samej górze (zwinięta), żeby łatwo ją znaleźć
HELP.unshift(HELP.pop());

const Help = (() => {
  let reading = false, audio = null, idx = 0;

  // widoki okna: 'menu' (3 przyciski), 'read', 'film', 'iphone'
  const VIEW_TITLE = { menu: '📜 Jak grać?', read: '📖 Czytaj', film: '🎬 Obejrzyj', iphone: '📱 iPhone' };
  let view = 'menu';
  const $h = id => document.getElementById(id);

  function setView(v) {
    if (view === 'film' && v !== 'film') $h('help-video').pause();
    if (view === 'read' && v !== 'read') stop();
    view = v;
    $h('help-menu').classList.toggle('hidden', v !== 'menu');
    $h('help-body').classList.toggle('hidden', v !== 'read' && v !== 'iphone');
    $h('help-film').classList.toggle('hidden', v !== 'film');
    $h('b-help-back').classList.toggle('hidden', v === 'menu');
    $h('b-listen').classList.toggle('hidden', v !== 'read');
    $h('help-h').textContent = VIEW_TITLE[v];
    if (v === 'read' || v === 'iphone') {
      // w "Czytaj" bez sekcji o iPhonie; w "iPhone" tylko ona, od razu rozwinięta
      document.querySelectorAll('#help-body .help-sec').forEach(el => {
        const isPh = el.classList.contains('help-fold');
        el.classList.toggle('hidden', v === 'read' ? isPh : !isPh);
        if (isPh) el.open = true;
      });
      $h('help-body').scrollTop = 0;
    }
    if (v === 'film') {
      const vid = $h('help-video');
      if (!vid.getAttribute('src')) vid.src = 'instrukcja.mp4';   // film ładuje się dopiero teraz
      const p = vid.play(); if (p && p.catch) p.catch(() => {});
    }
  }

  function render() {
    document.getElementById('help-body').innerHTML = HELP.map((h, i) => h.fold ? `
      <details class="help-sec help-fold" id="help-${i}" data-id="${h.id}">
        <summary><span class="help-ico">${h.icon}</span> <span class="help-title">${h.title}</span> <span class="small">(stuknij)</span></summary>
        <div class="help-text">${h.text}</div>
      </details>` : `
      <div class="help-sec" id="help-${i}">
        <div class="help-ico">${h.icon}</div>
        <div><div class="help-title">${h.title}</div><div class="help-text">${h.text}</div></div>
      </div>`).join('');
  }

  function pickVoice() {
    const vs = speechSynthesis.getVoices().filter(v => v.lang && v.lang.toLowerCase().startsWith('pl'));
    return vs.find(v => /marek|adam|krzysztof|jacek|male|męsk/i.test(v.name)) || vs[0] || null;
  }

  function highlight(i) {
    document.querySelectorAll('.help-sec').forEach((el, k) => el.classList.toggle('reading', k === i));
    const el = document.getElementById('help-' + i);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function speakFrom(i) {
    if (!reading || i >= HELP.length) { stop(); return; }
    if (!HELP[i].say) { speakFrom(i + 1); return; }     // sekcje tylko dla dorosłych Mikołaj pomija
    idx = i; highlight(i);
    const u = new SpeechSynthesisUtterance(HELP[i].say);
    u.lang = 'pl-PL';
    const v = pickVoice(); if (v) u.voice = v;
    u.pitch = 0.55;   // niski, "mikołajowy" głos
    u.rate = 0.9;
    u.onend = () => setTimeout(() => speakFrom(i + 1), 350);
    u.onerror = () => stop();
    speechSynthesis.speak(u);
  }

  async function play() {
    stop();
    reading = true;
    setBtn();
    // własne nagranie ma pierwszeństwo (mp3 albo m4a z dyktafonu telefonu)
    for (const f of ['mikolaj.mp3', 'mikolaj.m4a']) {
      try {
        const r = await fetch(f, { method: 'HEAD' });
        if (r.ok) {
          audio = new Audio(f);
          audio.onended = stop;
          await audio.play();
          return;
        }
      } catch (e) {}
    }
    if (!('speechSynthesis' in window)) { reading = false; setBtn(); alert('Ten telefon nie umie czytać na głos.'); return; }
    speechSynthesis.cancel();
    speakFrom(0);
  }

  function stop() {
    reading = false;
    if (audio) { audio.pause(); audio = null; }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    highlight(-1);
    setBtn();
  }

  function setBtn() {
    const b = document.getElementById('b-listen');
    if (b) b.textContent = reading ? '⏹ Zatrzymaj' : '🔊 Posłuchaj Mikołaja';
  }

  // open('iphone') – od razu rozwija i pokazuje wybraną sekcję
  function open(sec) {
    render();
    document.getElementById('help').classList.remove('hidden');
    view = 'menu';
    setView(sec === 'iphone' ? 'iphone' : VIEW_TITLE[sec] ? sec : 'menu');
  }
  function close() { stop(); $h('help-video').pause(); document.getElementById('help').classList.add('hidden'); }

  document.querySelectorAll('.help-opt').forEach(b => b.onclick = () => setView(b.dataset.v));
  $h('b-help-back').onclick = () => setView('menu');

  // niektóre telefony wczytują listę głosów z opóźnieniem
  if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => {};

  return { open, close, toggle: () => (reading ? stop() : play()) };
})();
