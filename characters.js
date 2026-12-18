// =====================================================================
//  Postacie do gry wigilijnej – kreskówkowe rysunki SVG generowane z kodu.
//  Każda postać to funkcja zwracająca tekst <svg>. Te same rysunki
//  wykorzystamy później w minigrach.
// =====================================================================

// Brzuszek ciążowy Oli: false = ukryty (jeszcze tajemnica), true = widoczny
const OLA_BRZUSZEK = false;

const SKIN = '#f7d5bd', SKIN_SH = '#e3b08f';

// ---------- Człowiek (szablon dla wszystkich osób) ----------
// o.style: 'long' | 'bob' | 'ponytail' | 'short' | 'manLong'
// o.len: długość włosów przy 'long' (y dolnej krawędzi), o.beard, o.belly, o.bow,
// o.glasses (kolor oprawek), o.runner (spodenki i buty do biegania: { shorts, shoes })
function personSVG(o) {
  const st = o.style || 'long';
  const H = `fill="${o.hair}" stroke="${o.hairDark}"`;

  // zygzak na sweterku
  let zig = 'M54,172';
  for (let i = 1, x = 54; x < 146; i++) { x += 6; zig += ` L${x},${i % 2 ? 180 : 172}`; }

  // włosy z tyłu głowy
  let hairBack = '';
  if (st === 'long') {
    const b = o.len || 212;
    hairBack = `<path d="M46,92 C38,30 162,30 154,92 C158,140 166,${b - 27} 158,${b} C146,${b + 10} 128,${b + 6} 122,${b - 6}
             L78,${b - 6} C72,${b + 6} 54,${b + 10} 42,${b} C34,${b - 27} 42,140 46,92 Z" ${H} stroke-width="3"/>`;
  } else if (st === 'bob') {
    hairBack = `<path d="M46,92 C38,30 162,30 154,92 C158,120 160,145 152,156 C140,162 128,156 124,150
             L76,150 C72,156 60,162 48,156 C40,145 42,120 46,92 Z" ${H} stroke-width="3"/>`;
  } else if (st === 'manLong') {
    hairBack = `<path d="M46,92 C38,30 162,30 154,92 C158,115 158,134 150,142 L50,142 C42,134 42,115 46,92 Z" ${H} stroke-width="3"/>`;
  } else if (st === 'ponytail') {
    hairBack = `<path d="M138,50 C184,50 194,112 174,156 C166,130 160,106 144,86 Z" ${H} stroke-width="3" stroke-linejoin="round"/>`;
  }

  // pasma po bokach twarzy (zasłaniają uszy)
  const locks = {
    long: ['M47,88 C38,120 42,152 52,170 L64,164 C56,138 56,112 60,90 Z',
           'M153,88 C162,120 158,152 148,170 L136,164 C144,138 144,112 140,90 Z'],
    bob: ['M47,88 C40,115 42,138 50,152 L62,148 C56,128 56,108 60,90 Z',
          'M153,88 C160,115 158,138 150,152 L138,148 C144,128 144,108 140,90 Z'],
    manLong: ['M47,88 C42,108 44,124 50,136 L61,131 C56,116 56,102 60,90 Z',
              'M153,88 C158,108 156,124 150,136 L139,131 C144,116 144,102 140,90 Z']
  }[st];
  const sideLocks = locks ? locks.map(d => `<path d="${d}" ${H} stroke-width="2.5"/>`).join('') : '';
  const ears = locks ? '' : `
    <circle cx="47" cy="104" r="10" fill="${SKIN}" stroke="${SKIN_SH}" stroke-width="2.5"/>
    <circle cx="153" cy="104" r="10" fill="${SKIN}" stroke="${SKIN_SH}" stroke-width="2.5"/>`;

  // grzywka / czubek głowy
  const front = st === 'bald'
    ? `<ellipse cx="80" cy="58" rx="15" ry="7" fill="#fff" opacity=".4" transform="rotate(-25 80 58)"/>
       <path d="M49,78 C42,92 44,108 51,118 L60,112 C55,101 55,90 58,80 Z" ${H} stroke-width="2.5"/>
       <path d="M151,78 C158,92 156,108 149,118 L140,112 C145,101 145,90 142,80 Z" ${H} stroke-width="2.5"/>`
    : st === 'short'
    ? `<path d="M46,94 C40,14 160,14 154,94 C150,76 140,62 122,57 C112,64 92,65 80,60 C64,66 52,78 46,94 Z" ${H} stroke-width="3" stroke-linejoin="round"/>`
    : `<path d="M44,96 C38,16 162,16 156,96 C150,80 138,64 114,58 C118,68 114,78 104,82
             C96,70 80,64 66,70 C57,77 50,86 44,96 Z" ${H} stroke-width="3" stroke-linejoin="round"/>`;
  const hairTie = st === 'ponytail' ? `<circle cx="149" cy="58" r="6" fill="#d64045" stroke="#9e2a2f" stroke-width="2"/>` : '';

  // broda z wąsami
  const beard = o.beard ? `
    <path d="M52,100 C54,138 78,154 100,154 C122,154 146,138 148,100 C140,122 126,132 112,128
             Q100,124 88,128 C74,132 60,122 52,100 Z" ${H} stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M84,121 Q100,111 116,121 Q100,126 84,121 Z" ${H} stroke-width="2"/>` : '';
  const mouth = o.beard
    ? `<path d="M93,128 Q100,135 107,128" stroke="#8a3b3b" stroke-width="3" fill="#b04a4a" stroke-linecap="round"/>`
    : `<path d="M89,122 Q100,133 111,122" stroke="#8a3b3b" stroke-width="3" fill="none" stroke-linecap="round"/>`;

  // ciążowy brzuszek z serduszkiem
  const belly = o.belly ? `
    <ellipse cx="100" cy="208" rx="45" ry="31" fill="${o.sweater}" stroke="${o.sweaterDark}" stroke-width="3"/>
    <path d="M100,220 C86,210 88,198 96,199 Q100,200 100,205 Q100,200 104,199 C112,198 114,210 100,220 Z" fill="#fff"/>` : '';
  const snowflake = o.belly ? '' :
    `<path d="M100,194 V214 M91,199 L109,209 M109,199 L91,209" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;

  const bow = o.bow ? `
    <g transform="translate(140,52) rotate(20)">
      <path d="M0,0 L-18,-11 L-18,11 Z" fill="${o.bow}" stroke="#00000033" stroke-width="2" stroke-linejoin="round"/>
      <path d="M0,0 L18,-11 L18,11 Z"  fill="${o.bow}" stroke="#00000033" stroke-width="2" stroke-linejoin="round"/>
      <circle r="5" fill="${o.bow}" stroke="#00000033" stroke-width="2"/>
    </g>` : '';

  // okulary
  const glasses = o.glasses ? `
    <g fill="#ffffff2a" stroke="${o.glasses}" stroke-width="3.5">
      <circle cx="80" cy="102" r="14"/><circle cx="120" cy="102" r="14"/>
    </g>
    <path d="M94,100 Q100,95 106,100 M66,99 L48,95 M134,99 L152,95" stroke="${o.glasses}" stroke-width="3.5" fill="none" stroke-linecap="round"/>` : '';

  // nogi: zwykłe spodnie albo spodenki do biegania z gołymi łydkami i sportowymi butami
  const R = o.runner;
  const legs = R ? `
    <rect x="78" y="240" width="16" height="26" rx="7" fill="${SKIN}" stroke="${SKIN_SH}" stroke-width="2"/>
    <rect x="78" y="256" width="16" height="7" fill="#fff"/>
    <rect x="106" y="240" width="16" height="26" rx="7" fill="${SKIN}" stroke="${SKIN_SH}" stroke-width="2"/>
    <rect x="106" y="256" width="16" height="7" fill="#fff"/>
    <path d="M71,222 H129 L131,247 Q117,250 103,246 L100,238 L97,246 Q83,250 69,247 Z" fill="${R.shorts}" stroke="#00000044" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M73,234 L71,246 M127,234 L129,246" stroke="#fff" stroke-width="2.5" fill="none" opacity=".8"/>
    <ellipse cx="84" cy="269" rx="18" ry="8" fill="${R.shoes}" stroke="#00000044" stroke-width="2"/>
    <ellipse cx="116" cy="269" rx="18" ry="8" fill="${R.shoes}" stroke="#00000044" stroke-width="2"/>
    <path d="M67,273 Q84,279 101,273 M99,273 Q116,279 133,273" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <path d="M78,266 L88,266 M110,266 L120,266" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>` : `
    <rect x="76" y="222" width="20" height="44" rx="8" fill="#3b3f5c"/>
    <rect x="104" y="222" width="20" height="44" rx="8" fill="#3b3f5c"/>
    <ellipse cx="84" cy="268" rx="17" ry="9" fill="#6b4430"/>
    <ellipse cx="116" cy="268" rx="17" ry="9" fill="#6b4430"/>`;

  return `
<svg viewBox="0 0 200 282" xmlns="http://www.w3.org/2000/svg">
  <g class="body">
    ${hairBack}
    <!-- nogi i buty -->
    ${legs}
    <!-- ręce -->
    <g class="arm-l">
      <path d="M62,156 Q40,176 44,212" stroke="${o.sweaterDark}" stroke-width="27" fill="none" stroke-linecap="round"/>
      <path d="M62,156 Q40,176 44,212" stroke="${o.sweater}" stroke-width="21" fill="none" stroke-linecap="round"/>
      <circle cx="44" cy="220" r="10" fill="${SKIN}" stroke="${SKIN_SH}" stroke-width="2"/>
    </g>
    <g class="arm-r">
      <path d="M138,156 Q160,176 156,212" stroke="${o.sweaterDark}" stroke-width="27" fill="none" stroke-linecap="round"/>
      <path d="M138,156 Q160,176 156,212" stroke="${o.sweater}" stroke-width="21" fill="none" stroke-linecap="round"/>
      <circle cx="156" cy="220" r="10" fill="${SKIN}" stroke="${SKIN_SH}" stroke-width="2"/>
    </g>
    <!-- świąteczny sweterek -->
    <path d="M58,150 Q100,136 142,150 Q152,190 148,232 Q100,242 52,232 Q48,190 58,150 Z"
          fill="${o.sweater}" stroke="${o.sweaterDark}" stroke-width="3"/>
    <path d="${zig}" stroke="#fff" stroke-width="4" fill="none" stroke-linejoin="round"/>
    <path d="M53,227 Q100,237 147,227" stroke="${o.sweaterDark}" stroke-width="5" fill="none"/>
    ${snowflake}
    ${belly}
    <!-- szyja i głowa -->
    <rect x="90" y="134" width="20" height="16" fill="${SKIN_SH}"/>
    ${ears}
    <ellipse cx="100" cy="92" rx="54" ry="52" fill="${SKIN}" stroke="${SKIN_SH}" stroke-width="3"/>
    <!-- twarz -->
    <g class="eyes">
      <ellipse cx="80" cy="102" rx="6.5" ry="8.5" fill="#2b2b3a"/>
      <ellipse cx="120" cy="102" rx="6.5" ry="8.5" fill="#2b2b3a"/>
      <circle cx="82.5" cy="98.5" r="2.5" fill="#fff"/>
      <circle cx="122.5" cy="98.5" r="2.5" fill="#fff"/>
    </g>
    <path d="M72,87 q8,-5 16,0 M112,87 q8,-5 16,0" stroke="${o.hairDark}" stroke-width="${o.beard || st === 'short' ? 4.5 : 3}" fill="none" stroke-linecap="round"/>
    <circle cx="67" cy="118" r="8" fill="#f58f8f" opacity=".45"/>
    <circle cx="133" cy="118" r="8" fill="#f58f8f" opacity=".45"/>
    <path d="M100,107 q-3,6 2,7" stroke="${SKIN_SH}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    ${beard}
    ${mouth}
    ${glasses}
    <!-- włosy z przodu -->
    ${sideLocks}
    ${front}
    ${hairTie}
    ${bow}
  </g>
</svg>`;
}

// ---------- Chilli – pies w typie wilczaka ----------
function chilliSVG() {
  const coat = '#9a9086', dark = '#5b534b', cream = '#ede5d7';
  return `
<svg viewBox="0 0 260 230" xmlns="http://www.w3.org/2000/svg">
  <g class="body">
    <g class="tail">
      <path d="M182,200 C222,196 236,160 214,130" stroke="${dark}" stroke-width="24" fill="none" stroke-linecap="round"/>
      <path d="M182,200 C222,196 236,160 214,130" stroke="${coat}" stroke-width="17" fill="none" stroke-linecap="round"/>
      <circle cx="214" cy="130" r="9" fill="#3d3833"/>
    </g>
    <!-- tylne łapy -->
    <ellipse cx="82" cy="206" rx="24" ry="13" fill="${coat}" stroke="${dark}" stroke-width="3"/>
    <ellipse cx="178" cy="206" rx="24" ry="13" fill="${coat}" stroke="${dark}" stroke-width="3"/>
    <!-- tułów -->
    <path d="M88,118 C66,165 66,208 92,216 L168,216 C194,208 194,165 172,118 Z" fill="${coat}" stroke="${dark}" stroke-width="3"/>
    <path d="M108,125 C100,160 106,195 130,205 C154,195 160,160 152,125 Z" fill="${cream}"/>
    <!-- przednie łapy -->
    <rect x="100" y="160" width="22" height="56" rx="10" fill="${coat}" stroke="${dark}" stroke-width="2.5"/>
    <rect x="138" y="160" width="22" height="56" rx="10" fill="${coat}" stroke="${dark}" stroke-width="2.5"/>
    <ellipse cx="111" cy="215" rx="15" ry="8" fill="${cream}" stroke="${dark}" stroke-width="2.5"/>
    <ellipse cx="149" cy="215" rx="15" ry="8" fill="${cream}" stroke="${dark}" stroke-width="2.5"/>
    <!-- świąteczna chustka -->
    <path d="M92,122 Q130,142 168,122 L170,135 Q130,156 90,135 Z" fill="#d64045" stroke="#9e2a2f" stroke-width="2.5"/>
    <path d="M148,140 L156,166 L167,162 L160,136 Z" fill="#d64045" stroke="#9e2a2f" stroke-width="2.5"/>
    <g class="head">
      <!-- uszy -->
      <path d="M86,64 L78,8 L122,44 Z" fill="${coat}" stroke="${dark}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M91,55 L86,24 L111,45 Z" fill="#e2c3aa"/>
      <path d="M174,64 L182,8 L138,44 Z" fill="${coat}" stroke="${dark}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M169,55 L174,24 L149,45 Z" fill="#e2c3aa"/>
      <!-- głowa -->
      <path d="M80,80 C80,38 180,38 180,80 C182,106 160,127 130,129 C100,127 78,106 80,80 Z" fill="${coat}" stroke="${dark}" stroke-width="3"/>
      <path d="M98,52 C114,40 146,40 162,52 C150,58 140,66 130,76 C120,66 110,58 98,52 Z" fill="${dark}" opacity=".5"/>
      <!-- jasna maska -->
      <path d="M95,92 C104,84 118,86 130,97 C142,86 156,84 165,92 C163,114 149,127 130,128 C111,127 97,114 95,92 Z" fill="${cream}"/>
      <ellipse cx="108" cy="68" rx="6" ry="3.5" fill="${cream}"/>
      <ellipse cx="152" cy="68" rx="6" ry="3.5" fill="${cream}"/>
      <!-- bursztynowe oczy -->
      <g class="eyes">
        <ellipse cx="109" cy="80" rx="8" ry="7" fill="#d99a2b" stroke="#2a2420" stroke-width="2.5"/>
        <ellipse cx="151" cy="80" rx="8" ry="7" fill="#d99a2b" stroke="#2a2420" stroke-width="2.5"/>
        <circle cx="109" cy="80" r="3.5" fill="#1d1a17"/>
        <circle cx="151" cy="80" r="3.5" fill="#1d1a17"/>
        <circle cx="111" cy="78" r="1.5" fill="#fff"/>
        <circle cx="153" cy="78" r="1.5" fill="#fff"/>
      </g>
      <!-- nos i pyszczek -->
      <path d="M120,100 Q130,94 140,100 Q137,111 130,112 Q123,111 120,100 Z" fill="#1d1a17"/>
      <path d="M124,119 Q130,134 136,119 Z" fill="#e86b7a"/>
      <path d="M130,112 L130,117 M130,117 Q122,123 114,117 M130,117 Q138,123 146,117" stroke="#1d1a17" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    </g>
  </g>
</svg>`;
}

// ---------- Niko – czarny kot z białym krawatem ----------
function nikoSVG() {
  const fur = '#22222a', edge = '#44445a';
  return `
<svg viewBox="0 0 220 230" xmlns="http://www.w3.org/2000/svg">
  <g class="body">
    <g class="tail">
      <path d="M150,208 C198,208 206,150 178,126" stroke="${edge}" stroke-width="24" fill="none" stroke-linecap="round"/>
      <path d="M150,208 C198,208 206,150 178,126" stroke="${fur}" stroke-width="18" fill="none" stroke-linecap="round"/>
    </g>
    <!-- tułów -->
    <path d="M70,120 C48,170 52,212 78,218 L142,218 C168,212 172,170 150,120 Z" fill="${fur}" stroke="${edge}" stroke-width="3"/>
    <!-- biały krawat -->
    <path d="M99,127 L121,127 L115,141 L105,141 Z" fill="#fff"/>
    <path d="M105,141 L115,141 L124,180 L110,196 L96,180 Z" fill="#fff"/>
    <!-- przednie łapy -->
    <rect x="82" y="168" width="20" height="50" rx="10" fill="${fur}" stroke="${edge}" stroke-width="2.5"/>
    <rect x="118" y="168" width="20" height="50" rx="10" fill="${fur}" stroke="${edge}" stroke-width="2.5"/>
    <g class="head">
      <!-- uszy -->
      <path d="M64,68 L60,14 L102,44 Z" fill="${fur}" stroke="${edge}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M69,58 L67,28 L92,46 Z" fill="#6b4556"/>
      <path d="M156,68 L160,14 L118,44 Z" fill="${fur}" stroke="${edge}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M151,58 L153,28 L128,46 Z" fill="#6b4556"/>
      <!-- głowa -->
      <path d="M58,82 C58,38 162,38 162,82 C164,112 140,129 110,129 C80,129 56,112 58,82 Z" fill="${fur}" stroke="${edge}" stroke-width="3"/>
      <!-- zielone oczy -->
      <g class="eyes">
        <ellipse cx="87" cy="84" rx="12" ry="13" fill="#c8e04a" stroke="#111" stroke-width="2"/>
        <ellipse cx="133" cy="84" rx="12" ry="13" fill="#c8e04a" stroke="#111" stroke-width="2"/>
        <ellipse cx="87" cy="84" rx="3.5" ry="10" fill="#111"/>
        <ellipse cx="133" cy="84" rx="3.5" ry="10" fill="#111"/>
        <circle cx="91" cy="79" r="2.5" fill="#fff"/>
        <circle cx="137" cy="79" r="2.5" fill="#fff"/>
      </g>
      <!-- nos, pyszczek, wąsy -->
      <path d="M103,102 L117,102 L110,110 Z" fill="#f08aa0"/>
      <path d="M110,110 Q104,117 97,112 M110,110 Q116,117 123,112" stroke="#9a9aae" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M92,108 L54,100 M92,112 L54,114 M128,108 L166,100 M128,112 L166,114" stroke="#e6e6f0" stroke-width="1.6" stroke-linecap="round" opacity=".85"/>
    </g>
  </g>
</svg>`;
}

// ---------- Lista postaci ----------
const CHARACTERS = [
  {
    id: 'daniel', name: 'Daniel', kind: 'person', height: 1.0,
    desc: 'najwyższy, krótkie ciemne włosy',
    hello: 'No to gramy!',
    svg: () => personSVG({ style: 'short', hair: '#3b2a20', hairDark: '#22170f',
                           sweater: '#1b8a99', sweaterDark: '#11606b' })
  },
  {
    id: 'ola', name: 'Ola', kind: 'person', height: 0.92,
    desc: 'brunetka, włosy do łopatek',
    hello: 'Gramy!',
    // OLA_BRZUSZEK (na górze pliku) – na razie wyłączony, to jeszcze tajemnica
    svg: () => personSVG({ style: 'long', len: 196, hair: '#5a3a28', hairDark: '#3a2418', belly: OLA_BRZUSZEK,
                           sweater: '#e39b2f', sweaterDark: '#b0731a' })
  },
  {
    id: 'danio', name: 'Danio', kind: 'person', height: 0.95,
    desc: 'tata, broda i dłuższe włosy',
    hello: 'Ho ho ho!',
    svg: () => personSVG({ style: 'manLong', beard: true, hair: '#3f2c22', hairDark: '#24180f',
                           sweater: '#2f5fae', sweaterDark: '#1d3f7a' })
  },
  {
    id: 'gosia', name: 'Gosia', kind: 'person', height: 0.92,
    desc: 'mama, ciemny blond z kucykiem',
    hello: 'Wesołych Świąt!',
    svg: () => personSVG({ style: 'ponytail', hair: '#a8804f', hairDark: '#76552f',
                           sweater: '#8b5cc7', sweaterDark: '#62399a' })
  },
  {
    id: 'danusia', name: 'Danusia', kind: 'person', height: 0.9,
    desc: 'babcia, blond włosy do ramion',
    hello: 'Kto chce pierniczka?',
    svg: () => personSVG({ style: 'bob', hair: '#e8cf8a', hairDark: '#bfa257',
                           sweater: '#d96a9a', sweaterDark: '#a8456f' })
  },
  {
    id: 'piotr', name: 'Piotr', kind: 'person', height: 0.93,
    desc: 'dziadek, łysy, siwa broda',
    hello: 'Za moich czasów to dopiero były gry!',
    svg: () => personSVG({ style: 'bald', beard: true, hair: '#dcdcdc', hairDark: '#9b9b9b',
                           sweater: '#8e2b44', sweaterDark: '#5f1a2c' })
  },
  {
    id: 'adam', name: 'Adam', kind: 'person', height: 0.97,
    desc: 'blondyn w okularach, biegacz',
    hello: 'Kto pierwszy do mety?',
    svg: () => personSVG({ style: 'short', hair: '#e6c15c', hairDark: '#b8912f', glasses: '#2b2b3a',
                           runner: { shorts: '#26324f', shoes: '#ff5a36' },
                           sweater: '#5f8f2a', sweaterDark: '#3f651a' })
  },
  {
    id: 'emma', name: 'Emma', kind: 'person', height: 0.82,
    desc: '10 lat, długie blond włosy',
    hello: 'Cześć, jestem Emma!',
    svg: () => personSVG({ hair: '#eec65e', hairDark: '#c99a32', long: true,
                           sweater: '#d64045', sweaterDark: '#9e2a2f' })
  },
  {
    id: 'malou', name: 'Malou', kind: 'person', height: 0.7,
    desc: '6 lat, długie blond włosy',
    hello: 'Hej! Jestem Malou!',
    svg: () => personSVG({ hair: '#f6da86', hairDark: '#d2ad4a', long: true, bow: '#e0457b',
                           sweater: '#3aa169', sweaterDark: '#23744a' })
  },
  {
    id: 'chilli', name: 'Chilli', kind: 'pet', height: 0.72,
    desc: 'pies jak wilczak, 17 kg szczęścia',
    hello: 'Hau hau! 🐾',
    svg: chilliSVG
  },
  {
    id: 'niko', name: 'Niko', kind: 'pet', height: 0.6,
    desc: 'czarny kot z białym krawatem',
    hello: 'Miau… 😼',
    svg: nikoSVG
  }
];

const CHAR_BY_ID = Object.fromEntries(CHARACTERS.map(c => [c.id, c]));

// kolor (sweterek/futro) i odmiana imienia: "prezent dla …"
Object.assign(CHAR_BY_ID.daniel, { color: '#1b8a99', gen: 'Daniela' });
Object.assign(CHAR_BY_ID.ola, { color: '#e39b2f', gen: 'Oli' });
Object.assign(CHAR_BY_ID.danio, { color: '#2f5fae', gen: 'Danio' });
Object.assign(CHAR_BY_ID.gosia, { color: '#8b5cc7', gen: 'Gosi' });
Object.assign(CHAR_BY_ID.danusia, { color: '#d96a9a', gen: 'Danusi' });
Object.assign(CHAR_BY_ID.piotr, { color: '#8e2b44', gen: 'Piotra' });
Object.assign(CHAR_BY_ID.adam, { color: '#5f8f2a', gen: 'Adama' });
Object.assign(CHAR_BY_ID.emma, { color: '#d64045', gen: 'Emmy' });
Object.assign(CHAR_BY_ID.malou, { color: '#3aa169', gen: 'Malou' });
Object.assign(CHAR_BY_ID.chilli, { color: '#9a9086', gen: 'Chilli' });
Object.assign(CHAR_BY_ID.niko, { color: '#33333d', gen: 'Niko' });

// własne imię gracza (gdy postacią gra ktoś spoza rodziny); Emma, Malou, Chilli i Niko zostają sobą
const NICK_FIXED = ['emma', 'malou', 'chilli', 'niko'];
const CHAR_NICK = {};                       // id postaci → imię wpisane przez gracza
function cleanNick(s) { return String(s || '').replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12); }
function setNicks(players) {
  for (const k in CHAR_NICK) delete CHAR_NICK[k];
  for (const p of players || []) if (p.char && p.nm && !NICK_FIXED.includes(p.char)) CHAR_NICK[p.char] = p.nm;
}
function charName(id) { return CHAR_NICK[id] || CHAR_BY_ID[id].name; }
// "prezent dla …" – prosta polska odmiana wpisanego imienia (Kasia→Kasi, Tomek→Tomka, Jan→Jana)
function genOf(n) {
  const l = n.toLowerCase();
  if (/ia$/.test(l)) return n.slice(0, -1);
  if (/[kgl]a$/.test(l)) return n.slice(0, -1) + 'i';
  if (/ja$/.test(l)) return n.slice(0, -2) + 'i';
  if (/a$/.test(l)) return n.slice(0, -1) + 'y';
  if (/ek$/.test(l) && n.length > 3) return n.slice(0, -2) + 'ka';
  if (/[bcdfhjklłmnprstwz]$/.test(l)) return n + 'a';
  return n;
}
function charGen(id) { return CHAR_NICK[id] ? genOf(CHAR_NICK[id]) : CHAR_BY_ID[id].gen; }

// Obrazek postaci do rysowania na canvasie (w grze)
const _charCache = {};
function charSprite(id) {
  if (_charCache[id]) return _charCache[id];
  let svg = CHAR_BY_ID[id].svg().trim();
  const m = svg.match(/viewBox="0 0 (\d+) (\d+)"/), w = +m[1], h = +m[2];
  svg = svg.replace('<svg ', `<svg width="${w * 2}" height="${h * 2}" `);
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  return (_charCache[id] = { img, aspect: w / h });
}
