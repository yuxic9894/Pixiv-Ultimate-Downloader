(() => {
  'use strict';

  /*
   * Standalone interaction prototype for the Pixiv Ultimate Downloader UI redesign.
   * The product surface below is rendered inside a Shadow Root. Nothing in this
   * prototype is imported by, or writes to, the production userscript.
   *
   * Selected Lucide icon geometry is inlined locally below under the ISC License.
   * https://lucide.dev/license
   */

  const DEFAULT_TEMPLATE = '{artist}_{id}_p{page}';
  const MAX_RESULTS = 80;
  const MANAGER_SORT_DEFAULT = 'added-desc';

  const ICONS = {
    download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4M5 19h14"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    crosshair: '<circle cx="12" cy="12" r="7"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
    play: '<path d="m8 5 11 7-11 7V5Z"/>',
    sliders: '<path d="M21 4h-7M10 4H3m18 8h-9M8 12H3m18 8h-5m-4 0H3"/><path d="M14 2v4m-6 6v4m8 6v4"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    images: '<path d="M18 22H4a2 2 0 0 1-2-2V6"/><path d="m22 13-1.3-1.3a2.4 2.4 0 0 0-3.4 0L8 21"/><rect x="6" y="2" width="16" height="16" rx="2"/><circle cx="13" cy="8" r="1.5"/>',
    check: '<path d="m5 12 4.5 4.5L19 7"/>',
    circle: '<circle cx="12" cy="12" r="9"/>',
    circleCheck: '<circle cx="12" cy="12" r="9"/><path d="m8.2 12 2.4 2.4 5.2-5.3"/>',
    circleAlert: '<circle cx="12" cy="12" r="9"/><path d="M12 8v4.5M12 16h.01"/>',
    loader: '<path d="M21 12a9 9 0 1 1-6.22-8.56"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4.2-4.2"/>',
    arrowUpDown: '<path d="m21 16-4 4-4-4M17 20V4M3 8l4-4 4 4M7 4v16"/>',
    funnel: '<path d="M4 5h16l-6 7v6l-4 2v-8L4 5Z"/>',
    eye: '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
    externalLink: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    rotateCcw: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/>',
    minus: '<path d="M5 12h14"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  };

  function icon(name, extraClass = '') {
    const cls = `icon${extraClass ? ` ${extraClass}` : ''}`;
    return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#pud-i-${name}"></use></svg>`;
  }

  function sprite() {
    return Object.entries(ICONS).map(([name, content]) => (
      `<symbol id="pud-i-${name}" viewBox="0 0 24 24">${content}</symbol>`
    )).join('');
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[char]));
  }

  // ---------------------------------------------------------------------------
  // Locally generated demo artwork. No network images or remote dependencies.
  // ---------------------------------------------------------------------------

  const SVG_DEFS = {
    stars: `
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0.35" y2="1"><stop stop-color="#0b1027"/><stop offset=".52" stop-color="#1a2950"/><stop offset="1" stop-color="#344d7d"/></linearGradient>
        <radialGradient id="moon"><stop stop-color="#fffceb"/><stop offset=".7" stop-color="#f3e7bf"/><stop offset="1" stop-color="#d5c699"/></radialGradient>
        <linearGradient id="desk" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#d69655"/><stop offset="1" stop-color="#b86c35"/></linearGradient>
      </defs>
      <rect width="1200" height="1800" fill="url(#bg)"/>
      <g fill="#d9e4ff"><circle cx="180" cy="270" r="3"/><circle cx="330" cy="170" r="5"/><circle cx="495" cy="350" r="3"/><circle cx="620" cy="230" r="4"/><circle cx="965" cy="580" r="3"/><circle cx="1070" cy="260" r="4"/><circle cx="760" cy="150" r="2.5"/><circle cx="270" cy="590" r="2.5"/><circle cx="120" cy="800" r="4"/><circle cx="1060" cy="860" r="3"/></g>
      <circle cx="850" cy="420" r="180" fill="url(#moon)"/>
      <g fill="#d6c69c" opacity=".55"><circle cx="785" cy="355" r="24"/><circle cx="920" cy="468" r="31"/><circle cx="866" cy="530" r="15"/><circle cx="940" cy="350" r="12"/></g>
      <path d="M0 1080C210 970 390 1010 570 1090S910 1220 1200 1040V1800H0Z" fill="#121c3b"/>
      <path d="M0 1280c240-150 450-110 635-20s370 120 565 5v535H0Z" fill="#0d152d"/>
      <rect x="225" y="925" width="600" height="470" rx="12" fill="#172442" stroke="#465c91" stroke-width="8"/>
      <path d="m185 947 342-204 344 204Z" fill="#22345e"/>
      <rect x="335" y="1070" width="288" height="255" rx="8" fill="url(#desk)" stroke="#5d79ae" stroke-width="8"/>
      <g stroke="#5d79ae" stroke-width="6"><path d="M335 1155h288M479 1070v255"/></g>
      <rect x="724" y="1120" width="62" height="136" rx="5" fill="#101a33"/>
      <circle cx="458" cy="990" r="60" fill="#f7c56e" opacity=".17"/>
      <circle cx="458" cy="990" r="22" fill="#ffd88f"/>
      <path d="M250 1320h550v70H250Z" fill="#091025"/>
      <g fill="#ffcf7e"><circle cx="280" cy="605" r="4"/><circle cx="1040" cy="200" r="3"/><circle cx="700" cy="500" r="3"/></g>
      <path d="M1000 1120c70-105 140-140 200-145v480c-78-36-137-115-200-174Z" fill="#263963" opacity=".46"/>
    `,
    windNoon: `
      <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#c9e8e4"/><stop offset=".62" stop-color="#8cc9cf"/><stop offset="1" stop-color="#f6e7c7"/></linearGradient><linearGradient id="field" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#87ad7e"/><stop offset="1" stop-color="#3e675d"/></linearGradient></defs>
      <rect width="1920" height="1080" fill="url(#sky)"/>
      <circle cx="1490" cy="230" r="118" fill="#fff4cf" opacity=".92"/>
      <g fill="#fff" opacity=".65"><ellipse cx="430" cy="230" rx="205" ry="48"/><ellipse cx="600" cy="270" rx="170" ry="35"/><ellipse cx="1180" cy="380" rx="170" ry="35"/></g>
      <path d="M0 690C290 510 510 570 800 680s540 100 1120-40v440H0Z" fill="#97c2a9"/>
      <path d="M0 790c360-130 600-20 900 30s520 20 1020-90v350H0Z" fill="url(#field)"/>
      <g fill="#315b55"><circle cx="370" cy="640" r="120"/><circle cx="500" cy="675" r="90"/><circle cx="285" cy="700" r="78"/><rect x="352" y="700" width="40" height="240" rx="10"/></g>
      <g stroke="#f5f5e7" stroke-width="10" stroke-linecap="round" opacity=".88"><path d="M1030 158c130-85 270-70 410 24"/><path d="M1075 215c115-65 225-55 330 14"/><path d="M1120 268c80-38 165-36 235-2"/></g>
      <g fill="#f7e8c7"><path d="M0 820c220-28 380 4 550 100H0Z" opacity=".55"/><path d="M1330 880c210-90 390-100 590-30v120h-590Z" opacity=".32"/></g>
      <g fill="#2e5652" opacity=".8"><path d="M1550 770c30-70 80-110 132-105-8 55-35 104-93 143Z"/><path d="M1640 780c56-34 104-35 145-9-34 35-82 51-137 51Z"/></g>
    `,
    deepSea: `
      <defs><linearGradient id="sea" x1="0" y1="0" x2=".68" y2="1"><stop stop-color="#082936"/><stop offset=".55" stop-color="#0c5164"/><stop offset="1" stop-color="#1d8b91"/></linearGradient><linearGradient id="paper" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f5efd9"/><stop offset="1" stop-color="#d9cba8"/></linearGradient></defs>
      <rect width="1500" height="1500" fill="url(#sea)"/>
      <g fill="#85e3d7" opacity=".1"><path d="M150 0 720 1500h-210L80 0Z"/><path d="M560 0l480 1500h-110L380 0Z"/><path d="M1030 0 650 1500h300L1270 0Z"/></g>
      <g fill="none" stroke="#82ddd1" opacity=".32"><circle cx="260" cy="340" r="45"/><circle cx="310" cy="550" r="16"/><circle cx="1160" cy="330" r="34"/><circle cx="1250" cy="750" r="24"/><circle cx="420" cy="940" r="20"/><circle cx="1045" cy="1050" r="44"/></g>
      <g transform="translate(395 400) rotate(-7)"><rect width="710" height="470" rx="24" fill="url(#paper)"/><path d="m10 30 335 260a22 22 0 0 0 28 0L695 30" fill="none" stroke="#9c8b67" stroke-width="14"/><path d="m20 430 236-180M680 430 442 250" fill="none" stroke="#c1b28f" stroke-width="10"/><circle cx="555" cy="170" r="34" fill="#d17b65" opacity=".85"/><path d="M555 118v26" stroke="#a55848" stroke-width="9" stroke-linecap="round"/></g>
      <g fill="#a7eee1" opacity=".55"><circle cx="180" cy="1080" r="14"/><circle cx="255" cy="980" r="7"/><circle cx="1260" cy="1120" r="11"/><circle cx="1170" cy="980" r="5"/></g>
      <g fill="none" stroke-linecap="round"><path d="M125 1310c120-120 150-220 130-380M135 1310c10-100 60-190 160-240M1390 1400c-90-140-80-290-20-410M1390 1400c40-130 10-250-70-320" stroke="#3b9c91" stroke-width="18"/><path d="M520 1440c95-100 210-125 300-40M1070 1470c-60-90-95-200-60-300" stroke="#257a78" stroke-width="22"/></g>
      <g fill="#f0e7cd"><path d="M850 1365c35-70 68-122 98-152 37 44 68 112 88 181-57 18-122 12-186-29Z"/><path d="M720 1200c55-85 110-133 160-159 25 58 34 117 27 177-48 26-107 20-187-18Z" opacity=".84"/></g>
    `,
    cityPop: `
      <defs><linearGradient id="sunset" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#31245b"/><stop offset=".38" stop-color="#c25278"/><stop offset=".71" stop-color="#f89969"/><stop offset="1" stop-color="#f8d47d"/></linearGradient><linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#57295c"/><stop offset="1" stop-color="#19172f"/></linearGradient><clipPath id="sunclip"><circle cx="1230" cy="435" r="260"/></clipPath></defs>
      <rect width="2048" height="1152" fill="url(#sunset)"/>
      <g fill="#ffd47e"><circle cx="1230" cy="435" r="260"/></g>
      <g clip-path="url(#sunclip)" fill="#d96879"><rect x="950" y="370" width="570" height="28"/><rect x="950" y="440" width="570" height="32"/><rect x="950" y="520" width="570" height="38"/><rect x="950" y="612" width="570" height="45"/></g>
      <g fill="#1c1c3b" opacity=".88"><path d="M0 780h170v-180h130v230h150V695h170v-270h148v420h128V570h160v180h185V505h170v400h140V645h165v235h168V720h180v432H0Z"/></g>
      <g fill="#fab57e" opacity=".75"><rect x="864" y="478" width="23" height="19"/><rect x="920" y="530" width="22" height="18"/><rect x="1514" y="550" width="21" height="19"/><rect x="361" y="530" width="20" height="16"/><rect x="230" y="654" width="24" height="19"/><rect x="1780" y="660" width="24" height="18"/></g>
      <rect y="900" width="2048" height="252" fill="url(#water)" opacity=".86"/>
      <g fill="#ffb476" opacity=".36"><rect x="1040" y="930" width="410" height="14" rx="7"/><rect x="1120" y="982" width="250" height="12" rx="6"/><rect x="1170" y="1040" width="150" height="10" rx="5"/></g>
      <g fill="none" stroke="#ff9a77" stroke-width="9" opacity=".86"><path d="M220 180h480M1280 210h490"/><path d="M580 252h260M1430 274h230"/></g>
      <g fill="#242044"><path d="M1650 760c25-65 45-110 68-150 30 66 20 132 0 185Z"/><path d="M190 760c25-72 55-120 82-152 20 71 11 137-24 182Z"/></g>
    `,
    afterglow: `
      <defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#3f2a68"/><stop offset=".4" stop-color="#ae467d"/><stop offset=".74" stop-color="#f58b75"/><stop offset="1" stop-color="#f8c583"/></linearGradient><linearGradient id="haze" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffb16f" stop-opacity=".6"/><stop offset="1" stop-color="#b15080" stop-opacity="0"/></linearGradient></defs>
      <rect width="1360" height="2040" fill="url(#dusk)"/>
      <circle cx="980" cy="680" r="195" fill="#fff0b2" opacity=".88"/>
      <path d="M0 1230c250-180 400-280 600-240s360 230 760 115v120H0Z" fill="url(#haze)"/>
      <path d="M0 1480c290-190 525-205 750-58s390 161 610 36v582H0Z" fill="#723d72"/>
      <path d="M0 1620c340-178 615-160 820-20s280 170 540 75v365H0Z" fill="#482b63"/>
      <path d="M0 1850c265-90 520-70 700 10s420 75 660-25v205H0Z" fill="#241c46"/>
      <g fill="none" stroke="#2b214b" stroke-width="14" stroke-linecap="round"><path d="M255 1570v-500M170 1070h170M140 1485h230M175 1120l160 0"/></g>
      <g fill="#f7c978"><path d="M260 990c125-95 225-103 330-35-95 58-207 63-330 35Z"/><path d="M90 1480c100-78 205-84 290-23-94 49-191 52-290 23Z"/></g>
      <g fill="none" stroke="#2b214b" stroke-width="12"><path d="M630 740c35-38 78-52 123-34M806 642c45-48 94-67 150-45M610 855c36-27 75-33 117-13"/></g>
      <g fill="#ffd486" opacity=".52"><circle cx="245" cy="600" r="4"/><circle cx="480" cy="420" r="3"/><circle cx="1140" cy="520" r="4"/><circle cx="720" cy="290" r="3"/></g>
    `,
    moonLog: `
      <defs><radialGradient id="moon"><stop stop-color="#f5f0dc"/><stop offset=".72" stop-color="#d8d0b6"/><stop offset="1" stop-color="#a9a48f"/></radialGradient><linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#07111d"/><stop offset="1" stop-color="#1c3144"/></linearGradient></defs>
      <rect width="1440" height="2160" fill="url(#night)"/>
      <g fill="#d1e0e8" opacity=".8"><circle cx="160" cy="270" r="3"/><circle cx="370" cy="180" r="4"/><circle cx="1070" cy="230" r="3"/><circle cx="1245" cy="555" r="4"/><circle cx="265" cy="680" r="3"/><circle cx="1180" cy="1000" r="2.5"/></g>
      <circle cx="860" cy="720" r="405" fill="url(#moon)"/>
      <g fill="#b5ae96" opacity=".59"><circle cx="655" cy="570" r="55"/><circle cx="930" cy="490" r="28"/><circle cx="1080" cy="770" r="78"/><circle cx="780" cy="910" r="34"/><circle cx="960" cy="1010" r="20"/><circle cx="540" cy="780" r="24"/></g>
      <path d="M0 1530c300-175 580-205 815-80s380 145 625 55v655H0Z" fill="#0b1825"/>
      <g fill="#09131e"><rect x="220" y="1390" width="260" height="360" rx="12"/><path d="M180 1400 350 1230l178 170Z"/></g>
      <g fill="#243c50"><rect x="560" y="1480" width="520" height="250" rx="14"/><rect x="740" y="1350" width="160" height="155" rx="10"/><path d="M1050 1480V1120"/><circle cx="1050" cy="1100" r="42"/></g>
      <g fill="#f9c86f"><rect x="280" y="1450" width="48" height="66" rx="4"/><rect x="370" y="1450" width="48" height="66" rx="4"/><rect x="610" y="1530" width="76" height="40" rx="4"/><rect x="715" y="1530" width="76" height="40" rx="4"/><rect x="820" y="1530" width="76" height="40" rx="4"/></g>
      <path d="M0 1800c240-60 470-45 705 25s470 105 735 17v318H0Z" fill="#060d16"/>
      <g fill="#b8c6cc" opacity=".33"><path d="M590 1970c150-28 250-28 390 0s270 30 460-7v198H590Z"/></g>
    `,
    paperUniverse: `
      <defs><linearGradient id="paper" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#efe4c9"/><stop offset="1" stop-color="#d7c299"/></linearGradient></defs>
      <rect width="1500" height="1500" fill="url(#paper)"/>
      <g fill="none" stroke="#3e3a4c" stroke-width="8"><ellipse cx="760" cy="735" rx="610" ry="230" transform="rotate(-18 760 735)"/><ellipse cx="760" cy="735" rx="470" ry="450" transform="rotate(22 760 735)" opacity=".42"/></g>
      <circle cx="760" cy="735" r="250" fill="#2c5d83"/>
      <path d="M525 790c125-70 250-60 475 50v74c-185-72-330-86-475-29Z" fill="#d79c61" opacity=".93"/>
      <circle cx="1140" cy="525" r="118" fill="#cf6e54"/>
      <ellipse cx="1140" cy="525" rx="208" ry="58" fill="none" stroke="#f5e8ce" stroke-width="20" transform="rotate(-19 1140 525)"/>
      <circle cx="370" cy="985" r="86" fill="#e7b65d"/>
      <circle cx="420" cy="1010" r="48" fill="#f4dfae" opacity=".46"/>
      <g fill="#3e3a4c"><circle cx="240" cy="300" r="7"/><circle cx="520" cy="220" r="5"/><circle cx="1180" cy="250" r="8"/><circle cx="1310" cy="1040" r="6"/><circle cx="970" cy="1210" r="5"/><circle cx="250" cy="1210" r="4"/></g>
      <g fill="none" stroke="#3e3a4c" stroke-width="10" stroke-linecap="round"><path d="M240 430v-100M200 390h80"/><path d="M1220 1260v-90M1180 1215h80"/><path d="M680 320v-70M645 290h70"/></g>
      <path d="M60 1370c390-120 780-100 1370 20v110H60Z" fill="#bda57d" opacity=".52"/>
      <g fill="#f4e8cc" opacity=".74"><path d="M1130 1045c95-38 175-35 245 10-74 40-155 38-245-10Z"/><path d="M160 690c105-40 190-34 255 17-82 33-169 26-255-17Z"/></g>
    `,
    rainStudy: `
      <defs><linearGradient id="rain" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0a1524"/><stop offset=".5" stop-color="#172f42"/><stop offset="1" stop-color="#243d48"/></linearGradient><linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#162b37"/><stop offset="1" stop-color="#08131d"/></linearGradient></defs>
      <rect width="1080" height="1620" fill="url(#rain)"/>
      <g fill="#132536"><rect x="80" y="320" width="250" height="820"/><rect x="360" y="470" width="230" height="700"/><rect x="650" y="230" width="350" height="930"/></g>
      <g fill="#f4b25c" opacity=".78"><rect x="130" y="400" width="32" height="48"/><rect x="200" y="470" width="32" height="48"/><rect x="435" y="560" width="38" height="54"/><rect x="535" y="650" width="38" height="54"/><rect x="740" y="330" width="42" height="60"/><rect x="850" y="430" width="42" height="60"/><rect x="920" y="590" width="42" height="60"/></g>
      <g stroke="#91c2d0" stroke-width="7" stroke-linecap="round" opacity=".52"><path d="m130 100 150 330M330 40l170 360M600 80l160 350M850 30l140 310M70 550l140 290M980 600l50 120M500 750l140 300"/></g>
      <rect y="1110" width="1080" height="510" fill="url(#floor)"/>
      <g fill="#f1ad58" opacity=".16"><ellipse cx="480" cy="1380" rx="170" ry="80"/><ellipse cx="880" cy="1320" rx="110" ry="55"/></g>
      <g fill="#07111b"><circle cx="540" cy="980" r="84"/><path d="M432 960c60-185 210-185 275 0Z"/><circle cx="502" cy="1080" r="40"/><path d="M402 1010h310c-28 225-92 370-167 470-92-130-139-285-143-470Z"/></g>
      <path d="M532 1010v440" stroke="#284252" stroke-width="12"/>
      <path d="M542 1090c80 65 110 120 123 200" fill="none" stroke="#284252" stroke-width="10" stroke-linecap="round"/>
      <g stroke="#83b9ca" opacity=".5" stroke-width="6" stroke-linecap="round"><path d="M90 1300h120M240 1460h90M790 1260h150M880 1480h90"/></g>
    `,
    midsummer: `
      <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#a9ddec"/><stop offset=".68" stop-color="#e7f1d8"/><stop offset="1" stop-color="#f8efd1"/></linearGradient><linearGradient id="meadow" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#c0d99d"/><stop offset="1" stop-color="#6d9d70"/></linearGradient></defs>
      <rect width="1920" height="1280" fill="url(#sky)"/>
      <g fill="#fff" opacity=".68"><ellipse cx="370" cy="230" rx="230" ry="58"/><ellipse cx="540" cy="280" rx="160" ry="38"/><ellipse cx="1210" cy="180" rx="190" ry="48"/><ellipse cx="1390" cy="230" rx="150" ry="34"/></g>
      <path d="M0 760c330-190 620-180 960-40s590 120 960-75v635H0Z" fill="#a9cc94"/>
      <path d="M0 870c350-110 670-30 980 35s595 60 940-50v425H0Z" fill="url(#meadow)"/>
      <g fill="none" stroke="#f5f2da" stroke-width="6" opacity=".8"><path d="M200 1035c170-45 290-42 480 4M910 1080c210-55 400-48 640 8M420 1170c120-24 230-21 370 8"/></g>
      <path d="M1410 270 1490 350 1400 500 1325 360Z" fill="#db6556"/>
      <path d="m1410 270 80 80-90 150-75-140Z" fill="none" stroke="#9e4138" stroke-width="8"/>
      <path d="M1410 270v-95M1325 360l-170 380c-90 180-70 300-50 400" fill="none" stroke="#4d5149" stroke-width="6" stroke-linecap="round"/>
      <g fill="#587c63" opacity=".88"><path d="M90 860c35-160 50-270 45-360-120 40-180 160-170 270Z"/><path d="M130 900c100-130 135-230 140-320 90 80 90 230 0 330Z"/><path d="M1760 960c-70-150-105-260-105-380 120 30 195 135 205 260Z"/></g>
      <g fill="#f8d36f"><circle cx="755" cy="995" r="8"/><circle cx="790" cy="975" r="5"/><circle cx="1110" cy="1010" r="7"/><circle cx="325" cy="1000" r="6"/><circle cx="1660" cy="1040" r="6"/></g>
    `,
    tidal: `
      <defs><linearGradient id="tide" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#192e3e"/><stop offset=".46" stop-color="#4d7982"/><stop offset="1" stop-color="#a8c1b8"/></linearGradient><radialGradient id="lamp"><stop stop-color="#fff3c5"/><stop offset="1" stop-color="#e9c779"/></radialGradient></defs>
      <rect width="1400" height="2000" fill="url(#tide)"/>
      <circle cx="700" cy="540" r="175" fill="url(#lamp)" opacity=".94"/>
      <path d="M0 1090c230-80 430-60 690 15s470 80 710-15v910H0Z" fill="#395e6c" opacity=".72"/>
      <g fill="none" stroke="#d4e2d6" stroke-width="13" stroke-linecap="round" opacity=".62"><path d="M80 1220c160-80 285-84 440-5s285 82 445 0 285-80 405-24"/><path d="M40 1340c160-82 290-82 455-2s285 80 455 0 295-88 450-20"/><path d="M100 1480c130-68 260-70 410-6s275 75 420 8 245-80 390-18"/><path d="M40 1630c170-80 300-80 460-2s260 85 430 10 300-82 450-14"/><path d="M70 1790c165-72 290-68 440-10s255 76 415 16 280-78 420-20"/></g>
      <g fill="#f8e6ab" opacity=".22"><rect x="510" y="880" width="380" height="36" rx="18"/><rect x="590" y="1030" width="220" height="25" rx="12"/><rect x="640" y="1330" width="120" height="19" rx="9"/></g>
      <g fill="#162e3b"><path d="M0 1240c125-110 250-120 365-20l60 780H0Z"/><path d="M1400 1340c-125-90-255-80-345 45l-55 615h400Z"/></g>
      <g fill="none" stroke="#e0c388" stroke-width="7" stroke-linecap="round" opacity=".68"><path d="M190 740c25-24 55-22 78 0M830 690c35-30 72-28 102 0M1000 850c26-23 56-22 81 0"/></g>
    `,
    blueHour: `
      <defs><linearGradient id="hour" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0f2245"/><stop offset=".52" stop-color="#355b8f"/><stop offset=".82" stop-color="#b7667a"/><stop offset="1" stop-color="#e0a079"/></linearGradient><linearGradient id="road" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#172946"/><stop offset="1" stop-color="#0a1428"/></linearGradient></defs>
      <rect width="1920" height="1080" fill="url(#hour)"/>
      <circle cx="1420" cy="735" r="62" fill="#ffd7a2" opacity=".92"/>
      <g fill="#223a5d"><path d="M0 780h240V590h140v190h150V515h170v265h142V630h200v150h170V560h150v220h168V650h200v130h210v300H0Z"/></g>
      <g fill="#ffd185"><rect x="80" y="666" width="35" height="42"/><rect x="410" y="590" width="32" height="38"/><rect x="520" y="650" width="32" height="38"/><rect x="790" y="692" width="32" height="38"/><rect x="1240" y="635" width="32" height="38"/><rect x="1540" y="730" width="30" height="36"/></g>
      <rect y="860" width="1920" height="220" fill="url(#road)"/>
      <g fill="none" stroke="#9cbed5" stroke-width="10" opacity=".5"><path d="M0 870h1920"/><path d="M1100 920h510M1240 970h270M520 930h430M600 980h220"/></g>
      <g stroke="#101b31" stroke-width="13" stroke-linecap="round"><path d="M460 350v540M520 350v540M400 350h180"/></g>
      <g fill="#ffd284"><rect x="370" y="372" width="54" height="19" rx="8"/><rect x="500" y="372" width="54" height="19" rx="8"/></g>
      <g fill="none" stroke="#b7d2e6" stroke-width="8" opacity=".6"><path d="M120 310c90-35 175-30 260 0M1350 300c90-28 180-25 260 0"/></g>
    `,
    tidalMemory: `
      <defs><linearGradient id="memory" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#7da6aa"/><stop offset=".5" stop-color="#527d85"/><stop offset="1" stop-color="#1e3c4a"/></linearGradient><radialGradient id="sun"><stop stop-color="#fff6dc"/><stop offset="1" stop-color="#d8dcc7"/></radialGradient></defs>
      <rect width="1200" height="1800" fill="url(#memory)"/>
      <circle cx="800" cy="430" r="138" fill="url(#sun)" opacity=".9"/>
      <g fill="#d2ded7" opacity=".42"><path d="M0 610c240-80 420-70 660 10s375 75 540-15v95c-210 75-410 55-600-5s-400-85-600-15Z"/><path d="M0 760c190-65 390-52 570 14s400 64 630-12v88c-250 78-445 62-655-4s-360-68-545-4Z"/></g>
      <g fill="none" stroke="#d9e8df" stroke-width="12" stroke-linecap="round" opacity=".45"><path d="M30 960c180-70 320-64 495 0s320 68 510 1 215-65 335-20"/><path d="M0 1100c175-72 330-66 480-4s310 60 480 5 235-66 390-12"/><path d="M80 1260c140-55 285-52 435 2s275 55 425 4 245-56 370-8"/><path d="M0 1430c180-70 325-64 470-10s295 61 455 12 270-60 420-8"/></g>
      <g fill="#173644"><path d="M0 1120c155-180 255-200 350-80-80 45-140 125-170 255Z"/><path d="M1200 1190c-140-170-250-180-328-66 82 55 130 135 160 258Z"/></g>
      <g fill="#b9d5cf" opacity=".45"><rect x="535" y="650" width="230" height="25" rx="12"/><rect x="585" y="760" width="130" height="18" rx="9"/><rect x="620" y="915" width="65" height="13" rx="7"/></g>
      <g fill="none" stroke="#daebdf" stroke-width="7" stroke-linecap="round" opacity=".72"><path d="M260 560c40-35 82-30 118 0M925 560c40-35 82-30 118 0M615 510c26-22 54-22 80 0"/></g>
    `,
    neon: `
      <defs><linearGradient id="neonbg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#101428"/><stop offset=".55" stop-color="#24153e"/><stop offset="1" stop-color="#0f3444"/></linearGradient></defs>
      <rect width="1600" height="1600" fill="url(#neonbg)"/>
      <g fill="none" stroke-linecap="round">
        <path d="M280 1140V650c0-288 233-520 520-520s520 232 520 520v490" stroke="#fa77b4" stroke-width="25" opacity=".88"/>
        <path d="M365 1140V650c0-240 194-435 435-435s435 195 435 435v490" stroke="#6dd9f2" stroke-width="18" opacity=".9"/>
        <path d="M450 1140V650c0-193 157-350 350-350s350 157 350 350v490" stroke="#f8d66f" stroke-width="10" opacity=".8"/>
        <path d="M550 700c0-138 112-250 250-250s250 112 250 250" stroke="#fa77b4" stroke-width="8" opacity=".6"/>
      </g>
      <g fill="#f9d77a"><circle cx="800" cy="1125" r="66"/></g>
      <g fill="none" stroke="#6cd9ef" stroke-width="3" opacity=".36"><path d="M0 1225h1600M0 1325h1600M0 1445h1600M0 1575h1600"/><path d="M800 1140 0 1600M800 1140l1600 460M800 1140 350 1600M800 1140l450 460"/></g>
      <g fill="#ff9ac9"><circle cx="245" cy="340" r="7"/><circle cx="1285" cy="280" r="5"/><circle cx="1400" cy="780" r="8"/><circle cx="205" cy="910" r="5"/></g>
      <g fill="#7ee7f5"><circle cx="520" cy="220" r="5"/><circle cx="1150" cy="520" r="6"/><circle cx="330" cy="730" r="4"/><circle cx="1260" cy="1080" r="4"/></g>
      <g fill="none" stroke="#fa77b4" stroke-width="8" opacity=".72"><path d="M160 1300h240M1200 1300h240M190 1400h130M1280 1400h130"/></g>
    `,
    springTrain: `
      <defs><linearGradient id="morning" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f3d6c4"/><stop offset=".54" stop-color="#e4bca8"/><stop offset="1" stop-color="#bdd0c1"/></linearGradient><linearGradient id="track" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#718980"/><stop offset="1" stop-color="#3f5e58"/></linearGradient></defs>
      <rect width="1920" height="1200" fill="url(#morning)"/>
      <circle cx="480" cy="350" r="160" fill="#fff0d4" opacity=".84"/>
      <path d="M0 750c330-140 600-120 920 20s620 120 1000-15v445H0Z" fill="#9fbda8"/>
      <path d="M0 860c350-100 650-70 940 20s580 90 980-10v330H0Z" fill="url(#track)"/>
      <g fill="#2e4e4a"><rect x="760" y="640" width="830" height="215" rx="34"/><path d="M860 640V530h260v110M1230 640V560h130v80"/><rect x="310" y="710" width="240" height="160" rx="16"/></g>
      <g fill="#f7d591"><rect x="805" y="705" width="112" height="90" rx="8"/><rect x="948" y="705" width="112" height="90" rx="8"/><rect x="1091" y="705" width="112" height="90" rx="8"/><rect x="1234" y="705" width="112" height="90" rx="8"/><rect x="1377" y="705" width="112" height="90" rx="8"/></g>
      <g fill="#1f3335"><circle cx="865" cy="870" r="44"/><circle cx="1015" cy="870" r="44"/><circle cx="1280" cy="870" r="44"/><circle cx="1470" cy="870" r="44"/></g>
      <g fill="none" stroke="#2e4947" stroke-width="10"><path d="M0 940h1920M0 1010h1920"/><path d="M180 940 310 1200M480 940 580 1200M760 940 840 1200M1080 940 1130 1200M1420 940 1450 1200M1780 940 1760 1200" opacity=".45"/></g>
      <g fill="#d58e99"><circle cx="1700" cy="230" r="34"/><circle cx="1785" cy="280" r="28"/><circle cx="1640" cy="298" r="24"/><circle cx="1840" cy="190" r="22"/><circle cx="1705" cy="380" r="20"/><circle cx="1570" cy="220" r="16"/></g>
      <g fill="none" stroke="#6d5650" stroke-width="10" stroke-linecap="round"><path d="M1880 80c-160 90-240 190-310 340M1760 180c-80 0-140 30-190 80M1810 290c80 5 125 37 160 90"/></g>
      <g fill="#f7e1d2"><circle cx="1080" cy="360" r="10"/><circle cx="1180" cy="430" r="7"/><circle cx="955" cy="460" r="8"/></g>
    `,
  };

  const SVG_SIZE = {
    stars: [1200, 1800],
    windNoon: [1920, 1080],
    deepSea: [1500, 1500],
    cityPop: [2048, 1152],
    afterglow: [1360, 2040],
    moonLog: [1440, 2160],
    paperUniverse: [1500, 1500],
    rainStudy: [1080, 1620],
    midsummer: [1920, 1280],
    tidal: [1400, 2000],
    blueHour: [1920, 1080],
    tidalMemory: [1200, 1800],
    neon: [1600, 1600],
    springTrain: [1920, 1200],
  };

  function makeSvg(key) {
    const [width, height] = SVG_SIZE[key] || [1600, 1600];
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${SVG_DEFS[key] || SVG_DEFS.stars}</svg>`;
  }

  const ART_SOURCES = {};
  function initArtSources() {
    for (const key of Object.keys(SVG_DEFS)) {
      ART_SOURCES[key] = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(makeSvg(key))}`;
    }
  }
  initArtSources();

  function artSrc(item) {
    return ART_SOURCES[item.art] || ART_SOURCES.stars;
  }

  // ---------------------------------------------------------------------------
  // Demo state mirrors the real usability states without calling any API.
  // ---------------------------------------------------------------------------

  const WORKS = [
    {
      id: '128940731', title: '星屑のアトリエ', artist: 'Lumen', page: 1, pageCount: 4,
      width: 1200, height: 1800, type: 'illustration', rating: 0,
      tags: ['星', '夜景', 'original'], extension: 'png', originalSize: 2840000,
      status: 'saved', selected: false, cached: true, progress: 100, art: 'stars', addedAt: 1130,
      bookmarked: true, lastError: null, bookmarkError: null,
    },
    {
      id: '128775204', title: '午后三点，风从窗边经过，而我没有醒来', artist: 'Aoi Kurosaki', page: 4, pageCount: 4,
      width: 1920, height: 1080, type: 'manga', rating: 0,
      tags: ['午后', '窗', '风', 'short story'], extension: 'jpg', originalSize: 3680000,
      status: 'saved', selected: false, cached: true, progress: 100, art: 'windNoon', addedAt: 1070,
      bookmarked: true, lastError: null, bookmarkError: null,
    },
    {
      id: '129018663', title: '深海郵便局', artist: 'Mina', page: 2, pageCount: 2,
      width: 1500, height: 1500, type: 'illustration', rating: 1,
      tags: ['海', '手紙', '幻想'], extension: 'jpg', originalSize: 3120000,
      status: 'saved', selected: false, cached: true, progress: 100, art: 'deepSea', addedAt: 1190,
      bookmarked: true, lastError: null, bookmarkError: null,
    },
    {
      id: '129204418', title: "CITY POP MEMORIES '86", artist: 'Nagi', page: 1, pageCount: 3,
      width: 2048, height: 1152, type: 'illustration', rating: 0,
      tags: ['citypop', '夕焼け', 'レトロ'], extension: 'png', originalSize: 4290000,
      status: 'saved', selected: false, cached: true, progress: 100, art: 'cityPop', addedAt: 1030,
      bookmarked: false, lastError: null, bookmarkError: '收藏请求 HTTP 403',
    },
    {
      id: '129136902', title: 'Afterglow / 残照', artist: 'Irene', page: 3, pageCount: 3,
      width: 1360, height: 2040, type: 'illustration', rating: 2,
      tags: ['夕暮れ', '山', 'original'], extension: 'jpg', originalSize: 4010000,
      status: 'saved', selected: false, cached: true, progress: 100, art: 'afterglow', addedAt: 1110,
      bookmarked: true, lastError: null, bookmarkError: null,
    },
    {
      id: '128846317', title: '月面観測日誌', artist: 'Sora', page: 1, pageCount: 2,
      width: 1440, height: 2160, type: 'manga', rating: 0,
      tags: ['月', 'SF', '観測'], extension: 'jpg', originalSize: 0,
      status: 'pending', selected: true, cached: false, progress: 0, art: 'moonLog', addedAt: 1170,
      bookmarked: false, lastError: '原图请求连续 90 秒没有收到新数据', bookmarkError: null,
    },
    {
      id: '129011872', title: '纸上的宇宙', artist: '林檎', page: 1, pageCount: 1,
      width: 0, height: 0, type: 'illustration', rating: 0,
      tags: ['紙', '宇宙', 'コラージュ'], extension: 'png', originalSize: 0,
      status: 'pending', selected: true, cached: false, progress: 0, art: 'paperUniverse', addedAt: 1180,
      bookmarked: false, lastError: null, bookmarkError: null,
    },
    {
      id: '129076215', title: '雨の観測所', artist: 'Haru', page: 1, pageCount: 1,
      width: 1080, height: 1620, type: 'manga', rating: 2,
      tags: ['雨', '夜景', 'blue'], extension: 'jpg', originalSize: 0,
      status: 'pending', selected: true, cached: false, progress: 0, art: 'rainStudy', addedAt: 1120,
      bookmarked: false, lastError: null, bookmarkError: null,
    },
    {
      id: '128867205', title: 'Midsummer Drift', artist: 'Kite', page: 1, pageCount: 2,
      width: 1920, height: 1280, type: 'illustration', rating: 0,
      tags: ['夏', '風', '原創'], extension: 'png', originalSize: 0,
      status: 'pending', selected: false, cached: false, progress: 0, art: 'midsummer', addedAt: 1050,
      bookmarked: false, lastError: null, bookmarkError: null,
    },
    {
      id: '129155084', title: '潮汐の記憶', artist: 'Mio', page: 2, pageCount: 3,
      width: 1400, height: 2000, type: 'manga', rating: 1,
      tags: ['海', '記憶', '月'], extension: 'jpg', originalSize: 0,
      status: 'queued', selected: false, cached: false, progress: 0, art: 'tidal', addedAt: 1150,
      bookmarked: false, lastError: null, bookmarkError: null,
    },
    {
      id: '129107401', title: 'Blue Hour / 青の時間', artist: 'Nagi', page: 1, pageCount: 1,
      width: 1920, height: 1080, type: 'ugoira', rating: 0,
      tags: ['黄昏', '街', 'blue hour'], extension: 'jpg', originalSize: 0,
      status: 'queued', selected: false, cached: false, progress: 0, art: 'blueHour', addedAt: 1090,
      bookmarked: false, lastError: null, bookmarkError: null,
    },
    {
      id: '129233640', title: 'Tidal Memory', artist: 'Mio', page: 1, pageCount: 1,
      width: 1200, height: 1800, type: 'illustration', rating: 0,
      tags: ['海', '夢', 'original'], extension: 'jpg', originalSize: 0,
      status: 'downloading', selected: false, cached: false, progress: 64, art: 'tidalMemory', addedAt: 1200,
      bookmarked: false, lastError: null, bookmarkError: null,
    },
    {
      id: '129218097', title: 'Neon Reverie', artist: 'Lumen', page: 2, pageCount: 2,
      width: 1600, height: 1600, type: 'illustration', rating: 1,
      tags: ['neon', '夜', 'abstract'], extension: 'jpg', originalSize: 0,
      status: 'downloading', selected: false, cached: false, progress: 28, art: 'neon', addedAt: 1160,
      bookmarked: false, lastError: null, bookmarkError: null,
    },
  ];

  const EXTRA_WORKS = [
    {
      id: '129284118', title: '春の終電', artist: 'Kaze', page: 1, pageCount: 2,
      width: 1920, height: 1200, type: 'illustration', rating: 0,
      tags: ['春', '電車', '朝'], extension: 'png', originalSize: 0,
      status: 'pending', selected: true, cached: false, progress: 0, art: 'springTrain', addedAt: 1300,
      bookmarked: false, lastError: null, bookmarkError: null,
    },
  ];

  function safeName(value) {
    return String(value || 'pixiv')
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 140) || 'pixiv';
  }

  function formatFilename(item, template = DEFAULT_TEMPLATE, ext = item.extension) {
    const values = {
      artist: item.artist,
      title: item.title,
      id: item.id,
      page: String(item.page),
      pageCount: String(item.pageCount),
      pageSuffix: item.pageCount > 1 ? `_p${String(item.page).padStart(2, '0')}` : '',
    };
    let base = String(template || DEFAULT_TEMPLATE);
    base = base.replace(/\{(artist|title|id|page|pageCount|pageSuffix)\}/g, (_, key) => values[key] ?? '');
    base = base.replace(/\{[^}]+\}/g, '').replace(/\s+/g, ' ').trim();
    const extension = safeName(ext || item.extension || 'jpg').replace(/^\.+/, '');
    return `${safeName(base || item.id)}.${extension}`;
  }

  function formatFileSize(bytes) {
    const size = Number(bytes);
    if (!Number.isFinite(size) || size <= 0) return '尚未获取';
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
    if (size < 1024 * 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(2)} MB`;
    return `${(size / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }

  function defaultFilters() {
    return {
      keywordMode: 'all',
      keywords: '',
      scopes: ['title', 'artist', 'id', 'tags', 'filename'],
      types: ['illustration', 'manga', 'ugoira'],
      contentRatings: [0, 1, 2],
      minWidth: '',
      maxWidth: '',
      minHeight: '',
      maxHeight: '',
      orientations: ['landscape', 'portrait', 'square'],
    };
  }

  function initialLogs(scenario) {
    if (scenario === 'idle') {
      return [
        { level: 'warning', message: 'Safari 下载行为需要在当前安装的 Tampermonkey 版本中实测。' },
        { level: 'info', message: '脚本已启动。' },
      ];
    }
    const entries = [
      { level: 'info', message: '[下载] 开始请求原图：Neon Reverie；当前并发 2/2。' },
      { level: 'info', message: '[下载] 开始请求原图：Tidal Memory；当前并发 1/2。' },
      { level: 'success', message: '已触发浏览器保存：Afterglow / 残照.jpg' },
      { level: 'warning', message: '[收藏失败] 作品 129204418：收藏请求 HTTP 403' },
      { level: 'error', message: '下载失败：月面観測日誌.jpg（原图请求连续 90 秒没有收到新数据）' },
      { level: 'info', message: '已将 13 张图片加入审核清单；仅读取缩略图，尚未请求原图。' },
    ];
    if (scenario === 'paused') entries.unshift({ level: 'info', message: '下载队列已暂停。' });
    return entries;
  }

  function prepareWork(work, template) {
    const item = structuredClone(work);
    item.filename = formatFilename(item, template);
    return item;
  }

  function createState(scenario = 'running') {
    const template = DEFAULT_TEMPLATE;
    const items = WORKS.map((work) => prepareWork(work, template));
    const base = {
      items,
      queueIds: items.filter((item) => item.status === 'queued').map((item) => item.id),
      activeIds: items.filter((item) => item.status === 'downloading').map((item) => item.id),
      paused: scenario === 'paused',
      done: 5,
      failed: 1,
      skipped: 0,
      maxConcurrent: 2,
      template,
      autoBookmark: true,
      bookmarkPrivate: true,
      pickerActive: false,
      reading: false,
      panelHidden: false,
      settingsOpen: false,
      logOpen: false,
      filterOpen: false,
      statusFilter: 'all',
      sort: MANAGER_SORT_DEFAULT,
      filters: defaultFilters(),
      logs: initialLogs(scenario),
      bookmarked: new Set(items.filter((item) => item.bookmarked).map((item) => item.id)),
      lastDeleted: null,
    };
    if (scenario === 'idle') {
      for (const item of items) {
        if (item.status === 'queued' || item.status === 'downloading') {
          item.status = 'pending';
          item.selected = false;
          item.progress = 0;
        }
        if (item.id === '128846317') item.lastError = null;
      }
      base.queueIds = [];
      base.activeIds = [];
      base.done = 0;
      base.failed = 0;
      base.skipped = 0;
      base.paused = false;
    }
    return base;
  }

  let state = createState('running');

  function selectedTotal() {
    return state.items.filter((item) => item.selected && (item.status === 'pending' || item.status === 'saved')).length;
  }

  function isLocked(item) {
    return item.status === 'queued' || item.status === 'downloading';
  }

  function addLog(message, level = 'info') {
    state.logs.unshift({ level, message });
    if (state.logs.length > MAX_RESULTS) state.logs.length = MAX_RESULTS;
    renderLogs();
  }

  function progressSnapshot() {
    const queue = state.queueIds.length;
    const active = state.activeIds.length;
    const finished = state.done + state.failed + state.skipped;
    const total = queue + active + state.done + state.failed + state.skipped;
    return {
      queue,
      active,
      finished,
      total,
      percent: total ? Math.round((finished / total) * 100) : 0,
    };
  }

  function taskPhase() {
    if (state.paused) return 'paused';
    if (state.activeIds.length) return 'active';
    if (state.queueIds.length) return 'waiting';
    return 'idle';
  }

  // ---------------------------------------------------------------------------
  // Prototype shell: mock Pixiv content outside the Shadow Root.
  // ---------------------------------------------------------------------------

  const mockPage = document.getElementById('mock-page');
  const recGrid = document.getElementById('mock-rec-grid');
  const recIds = ['129018663', '129011872', '128846317', '129218097', '129155084', '128867205'];

  document.querySelector('[data-mock-art="stars"]').src = ART_SOURCES.stars;
  recGrid.innerHTML = recIds.map((id) => {
    const item = WORKS.find((work) => work.id === id);
    return `<div class="mock-art" data-artwork-id="${item.id}" role="img" aria-label="${escapeHtml(item.title)}"><img data-mock-art="${item.art}" alt=""></div>`;
  }).join('');
  recGrid.querySelectorAll('img[data-mock-art]').forEach((img) => {
    img.src = ART_SOURCES[img.dataset.mockArt];
  });

  // ---------------------------------------------------------------------------
  // Shadow Root product surface.
  // ---------------------------------------------------------------------------

  const host = document.getElementById('pud-host');
  const shadow = host.attachShadow({ mode: 'open' });
  const productStylesheet = document.createElement('link');
  productStylesheet.rel = 'stylesheet';
  productStylesheet.href = new URL('./product.css?v=prototype-4', document.baseURI).href;
  shadow.appendChild(productStylesheet);

  const options = (pairs, selectedValue) => pairs.map(([value, label]) => (
    `<option value="${escapeHtml(value)}"${String(value) === String(selectedValue) ? ' selected' : ''}>${escapeHtml(label)}</option>`
  )).join('');

  const checkboxOptions = (group, pairs, checkedValues = pairs.map(([value]) => value)) => pairs.map(([value, label]) => (
    `<label class="check-option"><input class="input-check" type="checkbox" data-filter-group="${group}" data-value="${escapeHtml(value)}"${checkedValues.includes(value) ? ' checked' : ''}><span class="option-label">${escapeHtml(label)}</span></label>`
  )).join('');

  const concurrencyOptions = Array.from({ length: 12 }, (_, index) => String(index + 1))
    .map((value) => `<option value="${value}"${value === '2' ? ' selected' : ''}>${value} 路</option>`).join('');
  const sortOptions = options([
    ['added-desc', '加入时间（新→旧）'],
    ['added-asc', '加入时间（旧→新）'],
    ['artist', '作者名称'],
    ['id', '作品 ID'],
    ['page', '页码（按作品）'],
    ['filename', '文件名'],
  ], state.sort);

  const scopesMarkup = checkboxOptions('scopes', [
    ['title', '作品标题'], ['artist', '作者名称'], ['id', '作品 ID'], ['tags', '作品标签'], ['filename', '文件名'],
  ]);
  const typesMarkup = checkboxOptions('types', [
    ['illustration', '插画'], ['manga', '漫画'], ['ugoira', '动图（Ugoira）'],
  ]);
  const ratingsMarkup = checkboxOptions('contentRatings', [
    [0, '全年龄'], [1, 'R-18'], [2, 'R-18G'],
  ]);
  const orientationsMarkup = checkboxOptions('orientations', [
    ['landscape', '横版'], ['portrait', '竖版'], ['square', '正方形'],
  ]);

  shadow.innerHTML = `
    <svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" style="position:absolute">${sprite()}</svg>

    <section class="floating-panel" id="pud-panel" aria-label="Pixiv Ultimate Downloader">
      <header class="panel-header">
        <span class="brand-mark">${icon('download')}</span>
        <div class="panel-brand">
          <div class="panel-title"><strong>Pixiv Ultimate Downloader</strong><span class="panel-version">0.9.1</span></div>
        </div>
        <button class="icon-button" type="button" data-action="hide-panel" aria-label="隐藏下载器" title="隐藏下载器">${icon('minus')}</button>
      </header>

      <div class="panel-scroll">
        <section class="primary-actions" aria-label="主要操作">
          <div class="collect-row">
            <button class="btn btn--subtle btn--md collect-btn" id="collect-btn" type="button" data-action="collect">
              <span id="collect-icon">${icon('plus')}</span><span class="collect-label">加入下载清单</span>
            </button>
            <button class="btn btn--subtle picker-btn" id="picker-btn" type="button" data-action="toggle-picker" aria-label="鼠标拾取作品" aria-pressed="false" title="鼠标拾取作品：左键切换加入/移除，右键退出">${icon('crosshair')}</button>
          </div>
          <div class="mode-bar" id="mode-bar" hidden>
            ${icon('crosshair')}
            <span>拾取模式已开启 · 左键切换作品，右键退出</span>
          </div>
          <button class="btn btn--primary btn--md save-all" id="save-btn" type="button" data-action="save">${icon('download')}<span>保存所选图片（0）</span></button>
          <div class="reading-note" id="reading-note" hidden>${icon('loader', 'is-spinning')}<span>正在读取当前页面已加载的作品…</span></div>
        </section>

        <section class="task-well" id="task-zone" aria-label="任务队列"></section>

        <section class="review-block" id="review-section" aria-label="审核清单"></section>

        <div class="disclosures">
          <section class="disclosure">
            <button class="disclosure-trigger" id="settings-trigger" type="button" data-action="toggle-settings" aria-expanded="false" aria-controls="settings-content">
              ${icon('sliders')}<span class="disclosure-label">设置</span><span class="disclosure-summary" id="settings-summary">并发 2 · 私密收藏</span>${icon('chevronDown', 'disclosure-chevron')}
            </button>
            <div class="disclosure-body settings-body" id="settings-content" hidden>
              <div class="setting-checks">
                <label class="check-row"><input class="input-check" type="checkbox" id="setting-auto" data-setting="autoBookmark" checked><span>保存成功后自动收藏作品</span></label>
                <label class="check-row check-row--nested"><input class="input-check" type="checkbox" id="setting-private" data-setting="privateBookmark" checked><span>使用私密收藏（推荐）</span></label>
                <p class="helper setting-helper">私密设置仅在自动收藏开启时生效；自动收藏偏好为本次页面会话状态。</p>
              </div>
              <div class="setting-field">
                <div class="setting-field-top">
                  <label for="setting-concurrency">下载并发数</label>
                  <select class="select-control" id="setting-concurrency" data-setting="maxConcurrent">${concurrencyOptions}</select>
                </div>
                <p class="helper">Safari 实际最多同时获取 2 张图片。并发数保存在本机。</p>
              </div>
              <div class="setting-field">
                <label for="setting-template">文件命名模板</label>
                <input class="text-input" id="setting-template" type="text" data-setting="template" value="${escapeHtml(state.template)}" placeholder="${DEFAULT_TEMPLATE}" spellcheck="false" autocomplete="off">
                <div class="token-list" aria-label="可用模板变量">
                  <span><code class="token">{artist}</code> 作者</span>
                  <span><code class="token">{title}</code> 标题</span>
                  <span><code class="token">{id}</code> 作品 ID</span>
                  <span><code class="token">{page}</code> 页码</span>
                  <span><code class="token">{pageCount}</code> 总页数</span>
                  <span><code class="token">{pageSuffix}</code> 多页后缀</span>
                </div>
                <p class="helper">模板在触发保存时计算；待保存项的预览名称随输入即时更新。</p>
              </div>
            </div>
          </section>

          <section class="disclosure">
            <button class="disclosure-trigger" id="log-trigger" type="button" data-action="toggle-log" aria-expanded="false" aria-controls="log-content">
              ${icon('list')}<span class="disclosure-label">运行日志</span><span class="disclosure-summary" id="log-summary"></span>${icon('chevronDown', 'disclosure-chevron')}
            </button>
            <div class="disclosure-body" id="log-content" hidden>
              <div class="log-actions"><button class="btn btn--ghost btn--sm" type="button" data-action="clear-log">${icon('trash')}清空日志</button></div>
              <div class="log-body" id="log-entries" role="log" aria-label="运行日志"></div>
            </div>
          </section>
        </div>
      </div>
    </section>

    <button class="launcher" id="launcher" type="button" data-action="show-panel" aria-label="打开下载器" hidden>
      <span class="brand-mark">${icon('download')}</span>
      <span class="launcher-label">打开下载器</span>
      <span class="launcher-meta" id="launcher-meta"></span>
    </button>

    <div class="overlay manager-overlay" id="manager-overlay" hidden>
      <section class="manager-dialog" id="manager-dialog" role="dialog" aria-modal="true" aria-labelledby="manager-title" tabindex="-1">
        <header class="manager-header">
          <div class="manager-heading">
            <h2 id="manager-title">图片管理器</h2>
            <span class="manager-total" id="manager-total">共 0 项</span>
          </div>
          <div class="status-tabs" role="tablist" aria-label="按保存状态筛选">
            <div class="tab-list">
              <button class="tab" type="button" role="tab" data-action="set-status-filter" data-value="all" aria-selected="true"><span>全部</span><span class="tab-count" data-tab-count="all">0</span></button>
              <button class="tab" type="button" role="tab" data-action="set-status-filter" data-value="pending" aria-selected="false"><span>未保存</span><span class="tab-count" data-tab-count="pending">0</span></button>
              <button class="tab" type="button" role="tab" data-action="set-status-filter" data-value="saved" aria-selected="false"><span>已保存</span><span class="tab-count" data-tab-count="saved">0</span></button>
            </div>
          </div>
          <button class="icon-button close-manager" type="button" data-action="close-manager" aria-label="关闭图片管理器" title="关闭图片管理器">${icon('x')}</button>
        </header>

        <div class="manager-toolbar" role="toolbar" aria-label="图片管理操作">
          <div class="tool-group">
            <button class="btn btn--ghost btn--sm" id="select-all-btn" type="button" data-action="select-all">${icon('circle')}全选</button>
            <button class="btn btn--ghost btn--sm" id="invert-btn" type="button" data-action="invert">反选</button>
            <button class="btn btn--ghost btn--sm" id="clear-selection-btn" type="button" data-action="clear-selection">清空选择</button>
            <span class="tool-separator" aria-hidden="true"></span>
            <button class="btn btn--ghost btn--sm btn--danger-ghost" id="batch-delete-btn" type="button" data-action="delete-selected">${icon('trash')}批量删除</button>
          </div>
          <div class="toolbar-right">
            <label class="sort-control" for="sort-select"><span>排序</span><select class="select-control" id="sort-select" data-setting="sort">${sortOptions}</select></label>
            <button class="btn btn--secondary btn--sm filter-toggle" id="filter-toggle" type="button" data-action="toggle-advanced" aria-expanded="false" aria-controls="filter-inspector">
              ${icon('funnel')}<span>高级筛选</span><span class="count-badge" id="filter-count" hidden>0</span>
            </button>
          </div>
        </div>

        <div class="filter-summary" id="filter-summary" hidden>${icon('funnel')}<span id="filter-summary-text"></span></div>

        <div class="manager-content" id="manager-content">
          <div class="grid-viewport" id="grid-viewport" role="region" aria-label="审核图片列表" tabindex="0">
            <div class="thumb-grid" id="thumb-grid"></div>
          </div>

          <aside class="filter-inspector" id="filter-inspector" aria-label="高级筛选" hidden>
            <header class="inspector-header">
              <div class="inspector-title"><h3>高级筛选</h3><span class="inspector-kicker">仅筛选当前清单</span></div>
              <button class="icon-button" type="button" data-action="close-advanced" aria-label="关闭高级筛选" title="关闭高级筛选">${icon('x')}</button>
            </header>
            <div class="inspector-scroll">
              <section class="filter-section" aria-labelledby="filter-keyword-heading">
                <h4 id="filter-keyword-heading">关键词</h4>
                <label class="field-label" for="filter-keyword-mode">匹配方式</label>
                <select class="select-control" id="filter-keyword-mode" data-filter="keywordMode">
                  <option value="all">包含全部关键词（AND）</option>
                  <option value="any">包含任意关键词（OR）</option>
                  <option value="not">排除包含关键词的图片（NOT）</option>
                </select>
                <label class="sr-only" for="filter-keyword">关键词</label>
                <div class="search-field">${icon('search')}<input class="text-input" id="filter-keyword" type="search" data-filter="keywords" placeholder="输入关键词，多个关键词用空格分隔" autocomplete="off"></div>
                <p class="helper">空格分词，在下列已选检索范围中匹配。</p>
              </section>
              <section class="filter-section" aria-labelledby="filter-scope-heading">
                <h4 id="filter-scope-heading">检索范围</h4>
                <div class="check-grid">${scopesMarkup}</div>
              </section>
              <section class="filter-section" aria-labelledby="filter-type-heading">
                <h4 id="filter-type-heading">作品类型</h4>
                <div class="check-grid">${typesMarkup}</div>
              </section>
              <section class="filter-section" aria-labelledby="filter-rating-heading">
                <h4 id="filter-rating-heading">内容分级</h4>
                <div class="check-grid">${ratingsMarkup}</div>
              </section>
              <section class="filter-section" aria-labelledby="filter-orientation-heading">
                <h4 id="filter-orientation-heading">图片方向</h4>
                <div class="check-grid">${orientationsMarkup}</div>
              </section>
              <section class="filter-section" aria-labelledby="filter-size-heading">
                <h4 id="filter-size-heading">图片尺寸（px）</h4>
                <div class="dimension-grid">
                  <label class="dimension-field">最小宽度<input class="number-input" type="number" min="1" inputmode="numeric" placeholder="不限" data-filter="minWidth"></label>
                  <label class="dimension-field">最大宽度<input class="number-input" type="number" min="1" inputmode="numeric" placeholder="不限" data-filter="maxWidth"></label>
                  <label class="dimension-field">最小高度<input class="number-input" type="number" min="1" inputmode="numeric" placeholder="不限" data-filter="minHeight"></label>
                  <label class="dimension-field">最大高度<input class="number-input" type="number" min="1" inputmode="numeric" placeholder="不限" data-filter="maxHeight"></label>
                </div>
                <div class="dimension-warning" id="dimension-warning" hidden>${icon('circleAlert')}<span id="dimension-warning-text"></span></div>
                <p class="helper">无法取得宽高的作品在尺寸或方向受限时不会命中。</p>
              </section>
              <div class="invite-note">${icon('info')}<span>筛选只作用于已加入审核清单的图片，不会访问 Pixiv 新搜索，也不会提前获取原图。</span></div>
            </div>
            <footer class="inspector-footer">
              <span class="helper">条件即时生效</span>
              <button class="btn btn--secondary btn--sm" type="button" data-action="reset-advanced">重置筛选</button>
            </footer>
          </aside>
        </div>

        <footer class="manager-footer">
          <div class="selection-summary">
            <div class="selection-counts">
              <span>显示 <strong id="visible-count">0</strong> 项</span><span class="sep">·</span>
              <span>当前筛选已选 <strong id="visible-selected-count">0</strong> 项</span><span class="sep">·</span>
              <span>全部已选 <strong id="total-selected-count">0</strong> 项</span>
              <span class="hidden-selection" id="hidden-selection-note" hidden></span>
            </div>
            <p class="footer-note">${icon('info')}<span>保存仅触发浏览器下载，最终写入由浏览器决定。已获取的图片再次保存时会复用缓存。</span></p>
          </div>
          <button class="btn btn--primary save-manager" id="save-manager-btn" type="button" data-action="save">${icon('download')}<span>保存所选图片（0）</span></button>
        </footer>
      </section>
    </div>

    <div class="overlay preview-overlay" id="preview-overlay" hidden>
      <section class="preview-dialog" id="preview-dialog" role="dialog" aria-modal="true" aria-labelledby="preview-dialog-title" tabindex="-1">
        <header class="preview-header">
          <span class="preview-kicker" id="preview-mode"></span>
          <span class="preview-title" id="preview-title"></span>
          <button class="icon-button" type="button" data-action="close-preview" aria-label="关闭图片预览" title="关闭图片预览">${icon('x')}</button>
        </header>
        <div class="preview-canvas"><img id="preview-image" alt=""></div>
        <footer class="preview-footer">
          <div class="preview-copy"><strong id="preview-title-main"></strong><span id="preview-meta"></span></div>
          <div class="preview-actions">
            <span class="preview-status" id="preview-status"></span>
            <a class="btn btn--secondary btn--sm" id="preview-external" target="_blank" rel="noopener noreferrer">${icon('externalLink')}在新标签页打开预览图</a>
          </div>
        </footer>
      </section>
    </div>

    <div class="overlay confirm-overlay" id="confirm-overlay" hidden>
      <section class="confirm-dialog" id="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-description" tabindex="-1">
        <div class="confirm-body">
          <span class="confirm-icon">${icon('trash')}</span>
          <div class="confirm-copy">
            <h3 id="confirm-title"></h3>
            <p id="confirm-description"></p>
          </div>
        </div>
        <div class="confirm-assurance">${icon('info')}<span id="confirm-assurance"></span></div>
        <div class="confirm-actions">
          <button class="btn btn--secondary btn--md" type="button" data-action="cancel-confirm" id="confirm-cancel-btn">取消</button>
          <button class="btn btn--danger btn--md" type="button" data-action="confirm-delete" id="confirm-delete-btn">移除记录</button>
        </div>
      </section>
    </div>

    <div class="sr-only" id="pud-announcer" role="status" aria-live="polite"></div>
  `;

  // Setting innerHTML replaces earlier children of the Shadow Root, so attach the
  // stylesheet after the template has been parsed.
  shadow.appendChild(productStylesheet);

  const $ = (selector) => shadow.querySelector(selector);
  const $$ = (selector) => Array.from(shadow.querySelectorAll(selector));
  const panel = $('#pud-panel');
  const launcher = $('#launcher');
  const managerOverlay = $('#manager-overlay');
  const managerDialog = $('#manager-dialog');
  const previewOverlay = $('#preview-overlay');
  const previewDialog = $('#preview-dialog');
  const confirmOverlay = $('#confirm-overlay');
  const confirmDialog = $('#confirm-dialog');
  const mockManagerPage = mockPage;

  let managerReturnFocus = null;
  let previewReturnFocus = null;
  let previewItemId = null;
  let confirmReturnFocus = null;
  let confirmContext = null;
  let collectTimer = null;
  let resetGridViewportOnOpen = false;

  function announce(message) {
    const region = $('#pud-announcer');
    if (!region) return;
    region.textContent = '';
    window.setTimeout(() => { region.textContent = message; }, 20);
  }

  // ---------------------------------------------------------------------------
  // Filtering and sorting: same semantics as the production staging review.
  // ---------------------------------------------------------------------------

  function matchesAdvancedFilters(item) {
    const filters = state.filters;
    const terms = String(filters.keywords || '').trim().split(/\s+/).filter(Boolean).map((value) => value.toLocaleLowerCase());
    const scopeValues = {
      title: item.title || '',
      artist: item.artist || '',
      id: item.id || '',
      tags: Array.isArray(item.tags) ? item.tags.join(' ') : '',
      filename: item.filename || '',
    };
    const searchable = filters.scopes.map((key) => scopeValues[key] || '').join(' ').toLocaleLowerCase();
    if (terms.length) {
      const matches = terms.map((term) => searchable.includes(term));
      if (filters.keywordMode === 'all' && !matches.every(Boolean)) return false;
      if (filters.keywordMode === 'any' && !matches.some(Boolean)) return false;
      if (filters.keywordMode === 'not' && matches.some(Boolean)) return false;
    }
    if (filters.types.length < 3 && !filters.types.includes(item.type || 'unknown')) return false;
    if (filters.contentRatings.length < 3 && !filters.contentRatings.includes(item.rating)) return false;
    for (const [filterKey, dimensionKey, minimum] of [
      ['minWidth', 'width', true], ['maxWidth', 'width', false],
      ['minHeight', 'height', true], ['maxHeight', 'height', false],
    ]) {
      const raw = filters[filterKey];
      if (raw === '' || raw == null) continue;
      const limit = Number(raw);
      const actual = Number(item[dimensionKey]) || 0;
      if (!(actual > 0) || (minimum ? actual < limit : actual > limit)) return false;
    }
    if (filters.orientations.length < 3) {
      const width = Number(item.width) || 0;
      const height = Number(item.height) || 0;
      if (!(width > 0 && height > 0)) return false;
      const orientation = width > height ? 'landscape' : height > width ? 'portrait' : 'square';
      if (!filters.orientations.includes(orientation)) return false;
    }
    return true;
  }

  function compareText(a, b) {
    return String(a || '').localeCompare(String(b || ''), 'zh-CN', { numeric: true, sensitivity: 'base' });
  }

  function getFilteredItems() {
    const filtered = state.items.filter((item) => {
      const statusMatch = state.statusFilter === 'all'
        || (state.statusFilter === 'pending' ? item.status !== 'saved' : item.status === 'saved');
      return statusMatch && matchesAdvancedFilters(item);
    });
    const indexed = filtered.map((item, index) => ({ item, index }));
    indexed.sort((a, b) => {
      const x = a.item;
      const y = b.item;
      let result = 0;
      switch (state.sort) {
        case 'added-asc': result = (x.addedAt || 0) - (y.addedAt || 0); break;
        case 'artist': result = compareText(x.artist, y.artist); break;
        case 'id': result = compareText(x.id, y.id); break;
        case 'page': result = compareText(x.id, y.id) || (Number(x.page) || 0) - (Number(y.page) || 0); break;
        case 'filename': result = compareText(x.filename, y.filename); break;
        case 'added-desc':
        default: result = (y.addedAt || 0) - (x.addedAt || 0); break;
      }
      return result || a.index - b.index;
    });
    return indexed.map((entry) => entry.item);
  }

  const sameList = (a, b) => a.length === b.length && a.every((value, index) => value === b[index]);

  function activeFilterInfo() {
    const f = state.filters;
    const names = [];
    if (String(f.keywords || '').trim()) names.push('关键词');
    if (!sameList(f.scopes, ['title', 'artist', 'id', 'tags', 'filename'])) names.push('检索范围');
    if (!sameList(f.types, ['illustration', 'manga', 'ugoira'])) names.push('作品类型');
    if (!sameList(f.contentRatings, [0, 1, 2])) names.push('内容分级');
    if (!sameList(f.orientations, ['landscape', 'portrait', 'square'])) names.push('图片方向');
    if (['minWidth', 'maxWidth', 'minHeight', 'maxHeight'].some((key) => f[key] !== '' && f[key] != null)) names.push('图片尺寸');
    return { count: names.length, names };
  }

  function dimensionRangeWarning() {
    const f = state.filters;
    const widthBad = f.minWidth !== '' && f.maxWidth !== '' && Number(f.minWidth) > Number(f.maxWidth);
    const heightBad = f.minHeight !== '' && f.maxHeight !== '' && Number(f.minHeight) > Number(f.maxHeight);
    if (widthBad) return '最小宽度大于最大宽度，当前不会匹配任何图片。';
    if (heightBad) return '最小高度大于最大高度，当前不会匹配任何图片。';
    return '';
  }

  // ---------------------------------------------------------------------------
  // Rendering: floating panel
  // ---------------------------------------------------------------------------

  function hydrateArt(root) {
    root.querySelectorAll('img[data-art]').forEach((img) => {
      img.src = ART_SOURCES[img.dataset.art] || ART_SOURCES.stars;
    });
  }

  function renderActions() {
    const total = selectedTotal();
    const saveButton = $('#save-btn');
    saveButton.innerHTML = `${icon('download')}<span>保存所选图片（${total}）</span>`;
    saveButton.disabled = total === 0;
    saveButton.title = total ? '保存所有已勾选的记录，包括其他筛选中的已选项' : '先勾选要保存的图片';

    const collectButton = $('#collect-btn');
    collectButton.setAttribute('aria-busy', String(state.reading));
    $('#collect-icon').innerHTML = state.reading ? icon('loader', 'is-spinning') : icon('plus');
    $('#reading-note').hidden = !state.reading;

    const picker = $('#picker-btn');
    picker.setAttribute('aria-pressed', String(state.pickerActive));
    picker.title = state.pickerActive
      ? '拾取模式已开启：左键切换作品，右键退出'
      : '鼠标拾取作品：左键切换加入/移除，右键退出';
    picker.classList.toggle('is-pressed', state.pickerActive);
    $('#mode-bar').hidden = !state.pickerActive;

    panel.hidden = state.panelHidden;
    launcher.hidden = !state.panelHidden;
    mockPage.classList.toggle('picker-on', state.pickerActive);
    renderLauncher();
  }

  function launcherMeta() {
    const parts = [];
    if (state.pickerActive) parts.push('拾取中');
    if (state.paused) parts.push('已暂停');
    else if (state.activeIds.length) parts.push(`${state.activeIds.length} 获取中`);
    else if (state.queueIds.length) parts.push(`${state.queueIds.length} 待处理`);
    if (state.failed > 0) parts.push(`失败 ${state.failed}`);
    return parts;
  }

  function renderLauncher() {
    const meta = launcherMeta();
    const node = $('#launcher-meta');
    node.textContent = meta.join(' · ');
    node.dataset.tone = state.failed > 0 ? 'danger' : (state.pickerActive || state.activeIds.length || state.queueIds.length) ? 'accent' : '';
    const label = `打开下载器${meta.length ? `，${meta.join('，')}` : ''}`;
    launcher.setAttribute('aria-label', label);
  }

  function taskStatusInfo(phase) {
    if (phase === 'paused') return { label: '已暂停', cls: 'state-pill--paused' };
    if (phase === 'active') return { label: '获取中', cls: 'state-pill--active' };
    if (phase === 'waiting') return { label: '待处理', cls: '' };
    return { label: '空闲', cls: '' };
  }

  function renderTask() {
    const zone = $('#task-zone');
    const snapshot = progressSnapshot();
    const phase = taskPhase();
    const info = taskStatusInfo(phase);
    const paused = state.paused;
    const pauseLabel = paused ? '继续' : '暂停';
    const pauseIcon = paused ? 'play' : 'pause';
    const note = paused
      ? '<p class="task-note">暂停只阻止新任务启动；已经开始的请求会继续，直到发送完成或失败。</p>'
      : '';
    const phaseText = phase === 'paused'
      ? '队列已暂停，进行中的请求可继续'
      : phase === 'active'
        ? '正在获取原图'
        : phase === 'waiting'
          ? '等待启动原图请求'
          : '当前没有排队或进行中的任务';
    zone.innerHTML = `
      <div class="task-head">
        <div class="task-title"><span class="section-label">任务队列</span><span class="state-pill ${info.cls}" title="${phaseText}">${info.label}</span></div>
        <button class="btn btn--ghost btn--sm pause-button" type="button" data-action="toggle-pause" aria-label="${pauseLabel}下载队列">${icon(pauseIcon)}<span>${pauseLabel}</span></button>
      </div>
      <div class="progress-head"><span>本次任务进度</span><strong>${snapshot.percent}%</strong></div>
      <div class="progress-track" role="progressbar" aria-label="本次任务进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${snapshot.percent}" aria-valuetext="已完成 ${snapshot.finished} 次处理，共 ${snapshot.total} 次">
        <div class="progress-fill" style="width:${snapshot.percent}%"></div>
      </div>
      ${note}
      <div class="task-metrics">
        <div class="metric-group">
          <span class="metric-key">当前队列</span>
          <div class="metric-values">
            <span class="metric"><strong>${snapshot.queue}</strong>待处理</span>
            <span class="metric"><strong>${snapshot.active}</strong>获取中</span>
          </div>
        </div>
        <div class="metric-group">
          <span class="metric-key">本次结果</span>
          <div class="metric-values">
            <span class="metric metric--success"><strong>${state.done}</strong>已触发保存</span>
            <span class="metric${state.failed ? ' metric--danger' : ''}"><strong>${state.failed}</strong>失败</span>
            <span class="metric"><strong>${state.skipped}</strong>跳过</span>
          </div>
        </div>
      </div>
      <p class="task-disclaimer">${icon('info')}<span>保存仅触发浏览器下载，最终写入由浏览器决定。</span></p>
    `;
  }

  function itemStatusInfo(item) {
    if (item.status === 'saved') {
      return { text: '已触发保存', cls: 'is-saved', icon: 'circleCheck' };
    }
    if (item.status === 'downloading') {
      return {
        text: `正在获取原图 · ${Math.min(100, Math.round(item.progress || 0))}%`,
        cls: 'is-active',
        icon: 'loader',
        spin: true,
      };
    }
    if (item.status === 'queued') {
      return { text: '等待获取原图', cls: '', icon: 'clock' };
    }
    if (item.lastError) {
      return { text: '获取失败 · 可重新保存', cls: 'is-error', icon: 'circleAlert' };
    }
    return { text: '等待选择保存', cls: '', icon: 'circle' };
  }

  function renderRail() {
    const section = $('#review-section');
    const previousRail = section.querySelector('.thumb-rail');
    const previousRailScrollLeft = previousRail ? previousRail.scrollLeft : 0;
    const recent = state.items.slice(-14);
    let content = '';
    if (recent.length) {
      content = `<div class="thumb-rail" aria-label="最近加入的图片预览">${recent.map((item) => {
        let stateClass = '';
        if (item.status === 'saved') stateClass = 'is-saved';
        else if (item.status === 'queued' || item.status === 'downloading') stateClass = 'is-active';
        else if (item.lastError) stateClass = 'is-error';
        const statusLabel = itemStatusInfo(item).text;
        return `<button class="rail-item" type="button" data-action="open-manager" data-target-id="${escapeHtml(item.id)}" aria-label="${escapeHtml(`${item.title}，${statusLabel}。打开图片管理器`)}" title="${escapeHtml(item.filename)}"><img data-art="${escapeHtml(item.art)}" alt=""><span class="rail-state ${stateClass}" aria-hidden="true"></span></button>`;
      }).join('')}</div>`;
    } else {
      content = `<div class="rail-empty">${icon('image')}<span>审核清单为空。在 Pixiv 作品页使用“加入下载清单”或鼠标拾取器开始收集。</span></div>`;
    }
    section.innerHTML = `
      <div class="section-heading">
        <span class="section-label">审核清单</span><span class="count">${state.items.length}</span>
        <span class="heading-spacer"></span>
        <button class="btn btn--text" type="button" data-action="open-manager">打开管理器${icon('chevronRight')}</button>
      </div>
      ${content}
    `;
    hydrateArt(section);
    const nextRail = section.querySelector('.thumb-rail');
    if (nextRail) nextRail.scrollLeft = previousRailScrollLeft;
  }

  function renderSettingsSummary() {
    const privacy = state.autoBookmark ? (state.bookmarkPrivate ? '私密收藏' : '公开收藏') : '自动收藏关';
    $('#settings-summary').textContent = `并发 ${state.maxConcurrent} · ${privacy}`;
  }

  function renderLogs() {
    const body = $('#log-entries');
    const summary = $('#log-summary');
    if (!state.logs.length) {
      body.innerHTML = '<div class="log-empty">暂无运行日志</div>';
      summary.textContent = '暂无日志';
      summary.title = '';
      return;
    }
    body.innerHTML = state.logs.map((entry) => (
      `<div class="log-entry" data-level="${escapeHtml(entry.level)}"><span class="log-dot" aria-hidden="true"></span><span>${escapeHtml(entry.message)}</span></div>`
    )).join('');
    summary.textContent = state.logs[0].message;
    summary.title = state.logs[0].message;
  }

  // ---------------------------------------------------------------------------
  // Rendering: image manager, filters, footer
  // ---------------------------------------------------------------------------

  function renderManagerTabs() {
    const counts = {
      all: state.items.length,
      pending: state.items.filter((item) => item.status !== 'saved').length,
      saved: state.items.filter((item) => item.status === 'saved').length,
    };
    counts.saved = counts.all - counts.pending;
    $('#manager-total').textContent = `共 ${counts.all} 项`;
    $$('[data-tab-count]').forEach((node) => {
      node.textContent = counts[node.dataset.tabCount];
    });
    $$('[data-action="set-status-filter"]').forEach((button) => {
      button.setAttribute('aria-selected', String(button.dataset.value === state.statusFilter));
    });
  }

  function renderFilterMeta() {
    const active = activeFilterInfo();
    const badge = $('#filter-count');
    badge.hidden = active.count === 0;
    badge.textContent = active.count;
    const summary = $('#filter-summary');
    summary.hidden = active.count === 0;
    $('#filter-summary-text').textContent = active.count
      ? `高级筛选已启用 ${active.count} 组：${active.names.join('、')}`
      : '';
    const toggle = $('#filter-toggle');
    toggle.setAttribute('aria-expanded', String(state.filterOpen));
    $('#filter-inspector').hidden = !state.filterOpen;
    $('#manager-content').classList.toggle('filters-open', state.filterOpen);
  }

  function renderManagerToolbar(visible = getFilteredItems()) {
    const selectable = visible.filter((item) => !isLocked(item));
    const selectedVisible = selectable.filter((item) => item.selected).length;
    const allSelected = selectable.length > 0 && selectedVisible === selectable.length;
    $('#select-all-btn').disabled = selectable.length === 0 || allSelected;
    $('#invert-btn').disabled = selectable.length === 0;
    $('#clear-selection-btn').disabled = selectedVisible === 0;
    const deleteButton = $('#batch-delete-btn');
    deleteButton.disabled = selectedVisible === 0;
    deleteButton.innerHTML = `${icon('trash')}批量删除${selectedVisible ? ` ${selectedVisible}` : ''}`;
    deleteButton.setAttribute('aria-label', selectedVisible
      ? `批量删除当前筛选中的 ${selectedVisible} 条已选记录`
      : '批量删除当前筛选中的已选记录');
    $('#sort-select').value = state.sort;
  }

  function collectibleEmptyActions() {
    const actions = [];
    if (activeFilterInfo().count) {
      actions.push(`<button class="btn btn--secondary btn--sm" type="button" data-action="reset-advanced">${icon('rotateCcw')}重置筛选</button>`);
    }
    if (state.statusFilter !== 'all') {
      actions.push(`<button class="btn btn--secondary btn--sm" type="button" data-action="set-status-filter" data-value="all">${icon('images')}查看全部状态</button>`);
    }
    if (!state.items.length) {
      actions.push(`<button class="btn btn--secondary btn--sm" type="button" data-action="close-manager">${icon('x')}关闭图片管理器</button>`);
    }
    return actions.join('');
  }

  function renderManagerGrid(visible = getFilteredItems()) {
    const grid = $('#thumb-grid');
    const viewport = $('#grid-viewport');
    // Replacing the card markup briefly empties the scrollable grid. WebKit
    // clamps scrollTop to 0 during that moment, so remember and restore it.
    const previousScrollTop = viewport.scrollTop;
    const previousScrollLeft = viewport.scrollLeft;

    const restoreViewportScroll = () => {
      const maxScrollTop = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
      viewport.scrollTop = Math.min(previousScrollTop, maxScrollTop);
      viewport.scrollLeft = previousScrollLeft;
    };

    if (!visible.length) {
      const hasItems = state.items.length > 0;
      grid.innerHTML = `
        <div class="empty-state">
          <span class="empty-state-icon">${icon(hasItems ? 'funnel' : 'images')}</span>
          <h3>${hasItems ? '没有符合当前条件的图片' : '审核清单还是空的'}</h3>
          <p>${hasItems ? '可以直接调整筛选或重置高级条件。筛选只影响显示，不会删除记录，也不会改变全量已选数量。' : '关闭图片管理器后，在 Pixiv 页面点击“加入下载清单”，或开启准星拾取器选择已加载的作品。'}</p>
          <div class="empty-actions">${collectibleEmptyActions()}</div>
        </div>
      `;
      restoreViewportScroll();
      return;
    }
    grid.innerHTML = visible.map((item) => {
      const locked = isLocked(item);
      const status = itemStatusInfo(item);
      const compactStatus = item.status === 'saved' || (item.status === 'pending' && !item.lastError);
      const selected = Boolean(item.selected);
      const dims = item.width > 0 && item.height > 0
        ? `${item.width} × ${item.height} px`
        : '尺寸待获取';
      const facts = `${dims} · ${formatFileSize(item.originalSize)}`;
      let rating = '';
      if (item.rating === 1) rating = '<span class="rating-badge">R-18</span>';
      if (item.rating === 2) rating = '<span class="rating-badge is-r18g">R-18G</span>';

      let chip = '';
      if (item.status === 'downloading') {
        chip = `<span class="media-chip">${icon('loader', 'is-spinning')}获取中 ${Math.min(100, Math.round(item.progress || 0))}%</span>`;
      } else if (item.status === 'queued') {
        chip = `<span class="media-chip">${icon('clock')}等待获取</span>`;
      } else if (item.status === 'pending' && item.lastError) {
        chip = `<span class="media-chip is-error">${icon('circleAlert')}获取失败</span>`;
      }

      const progress = (item.status === 'queued' || item.status === 'downloading')
        ? `<div class="media-progress" role="progressbar" aria-label="原图获取进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${item.status === 'downloading' ? Math.min(100, Math.round(item.progress || 0)) : 0}" aria-valuetext="${item.status === 'downloading' ? `${Math.round(item.progress || 0)}%` : '等待获取'}"><span data-progress-fill="${escapeHtml(item.id)}" style="width:${item.status === 'downloading' ? Math.min(100, item.progress || 0) : 0}%"></span></div>`
        : '';

      const bookmarkWarning = item.bookmarkError
        ? `<span class="bookmark-warning" title="${escapeHtml(item.bookmarkError)}">${icon('bookmark')}收藏失败</span>`
        : '';
      const statusAttributes = compactStatus
        ? ` title="${escapeHtml(status.text)}" aria-label="${escapeHtml(status.text)}"`
        : item.lastError ? ` title="${escapeHtml(item.lastError)}"` : '';

      return `
        <article class="art-card${selected ? ' is-selected' : ''}" data-card-id="${escapeHtml(item.id)}">
          <div class="media-stage">
            <button class="media-button" type="button" data-action="open-preview" data-id="${escapeHtml(item.id)}" aria-label="${escapeHtml(`预览 ${item.title}，第 ${item.page} 页，共 ${item.pageCount} 页`)}">
              <img data-art="${escapeHtml(item.art)}" alt="" loading="lazy" decoding="async">
            </button>
            <label class="card-select${locked ? ' is-disabled' : ''}" title="${locked ? '正在获取原图，暂时不能选择' : '保留这张图片'}">
              <input class="input-check" type="checkbox" data-card-select="${escapeHtml(item.id)}" aria-label="${escapeHtml(`保留：${item.title}`)}"${selected ? ' checked' : ''}${locked ? ' disabled' : ''}>
            </label>
            ${rating}
            ${chip}
            ${progress}
          </div>
          <div class="card-caption">
            <h3 class="card-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</h3>
            <div class="card-meta"><span class="card-author" title="${escapeHtml(item.artist)}">${escapeHtml(item.artist)}</span><span class="card-id">#${escapeHtml(item.id)} · ${item.page}/${item.pageCount}</span></div>
            <div class="card-statusline${compactStatus ? ' is-compact' : ''}">
              <span class="card-status ${status.cls}"${statusAttributes}>${icon(status.icon, status.spin ? 'is-spinning' : '')}${compactStatus ? '' : `<span>${escapeHtml(status.text)}</span>`}</span>
              <span class="card-facts" title="${escapeHtml(facts)}">${escapeHtml(facts)}</span>
            </div>
            ${bookmarkWarning}
            <div class="card-file-row">
              <span class="card-filename" title="${escapeHtml(item.filename)}">${escapeHtml(item.filename)}</span>
              <button class="icon-button icon-button--card" type="button" data-action="delete-one" data-id="${escapeHtml(item.id)}" aria-label="${escapeHtml(`移除记录：${item.title}`)}" title="${locked ? '正在获取原图，暂时不能删除记录' : '仅移除管理器记录，不删除磁盘文件'}"${locked ? ' disabled' : ''}>${icon('trash')}</button>
            </div>
          </div>
        </article>
      `;
    }).join('');
    hydrateArt(grid);
    restoreViewportScroll();
  }

  function renderManagerFooter(visible = getFilteredItems()) {
    const selectable = visible.filter((item) => !isLocked(item));
    const selectedVisible = selectable.filter((item) => item.selected).length;
    const total = selectedTotal();
    const hidden = Math.max(0, total - selectedVisible);
    $('#visible-count').textContent = visible.length;
    $('#visible-selected-count').textContent = selectedVisible;
    $('#total-selected-count').textContent = total;
    const hiddenNode = $('#hidden-selection-note');
    hiddenNode.hidden = hidden === 0;
    hiddenNode.textContent = hidden ? `· 含其他筛选中的 ${hidden} 项` : '';
    const save = $('#save-manager-btn');
    save.disabled = total === 0;
    save.innerHTML = `${icon('download')}<span>保存所选图片（${total}）</span>`;
    save.title = total ? '保存全量已选，包括其他筛选中的已选项' : '先勾选要保存的图片';
  }

  function syncFilterControls() {
    $('#filter-keyword-mode').value = state.filters.keywordMode;
    $('#filter-keyword').value = state.filters.keywords;
    for (const group of ['scopes', 'types', 'contentRatings', 'orientations']) {
      const selected = state.filters[group];
      $$(`[data-filter-group="${group}"]`).forEach((input) => {
        const value = group === 'contentRatings' ? Number(input.dataset.value) : input.dataset.value;
        input.checked = selected.includes(value);
      });
    }
    for (const key of ['minWidth', 'maxWidth', 'minHeight', 'maxHeight']) {
      $(`[data-filter="${key}"]`).value = state.filters[key];
    }
    const warning = dimensionRangeWarning();
    $('#dimension-warning').hidden = !warning;
    $('#dimension-warning-text').textContent = warning;
  }

  function renderManagerControls() {
    const warning = dimensionRangeWarning();
    $('#dimension-warning').hidden = !warning;
    $('#dimension-warning-text').textContent = warning;
    renderFilterMeta();
  }

  function renderManager() {
    const visible = getFilteredItems();
    renderManagerTabs();
    renderManagerToolbar(visible);
    renderManagerFooter(visible);
    renderManagerGrid(visible);
    renderManagerControls();
  }

  function renderSettingsControls() {
    $('#setting-auto').checked = state.autoBookmark;
    $('#setting-private').checked = state.bookmarkPrivate;
    $('#setting-concurrency').value = String(state.maxConcurrent);
    $('#setting-template').value = state.template;
    $('#settings-trigger').setAttribute('aria-expanded', String(state.settingsOpen));
    $('#settings-content').hidden = !state.settingsOpen;
    $('#log-trigger').setAttribute('aria-expanded', String(state.logOpen));
    $('#log-content').hidden = !state.logOpen;
    $('#sort-select').value = state.sort;
    syncFilterControls();
  }

  function renderAll() {
    renderActions();
    renderTask();
    renderRail();
    renderSettingsSummary();
    renderManager();
    renderLauncher();
    syncReviewControls();
  }

  // ---------------------------------------------------------------------------
  // Modal contexts, image preview, delete confirmation
  // ---------------------------------------------------------------------------

  function focusLater(element) {
    if (!element || typeof element.focus !== 'function') return;
    const applyFocus = () => {
      if (!element.isConnected) return;
      try {
        element.focus({ preventScroll: true });
      } catch {
        element.focus();
      }
    };
    // Focus immediately so keyboard users do not depend on an animation frame in
    // a background tab; a timeout repeats it after any pending layout work.
    applyFocus();
    window.setTimeout(applyFocus, 0);
  }

  function setBackgroundInert(active) {
    panel.inert = active;
    launcher.inert = active;
    mockManagerPage.inert = active;
  }

  function getFocusable(container) {
    return Array.from(container.querySelectorAll(
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )).filter((element) => (
      !element.closest('[hidden]')
      && !element.closest('[inert]')
      && element.getClientRects().length > 0
    ));
  }

  function openManager(targetId = null, opener = null) {
    if (!managerOverlay.hidden) {
      if (targetId) focusCard(targetId);
      return;
    }
    managerReturnFocus = opener || shadow.activeElement || document.activeElement;
    managerOverlay.hidden = false;
    managerOverlay.inert = false;
    setBackgroundInert(true);
    if (resetGridViewportOnOpen) {
      $('#grid-viewport').scrollTop = 0;
      $('#grid-viewport').scrollLeft = 0;
      $('.inspector-scroll').scrollTop = 0;
      resetGridViewportOnOpen = false;
    }
    renderManager();
    if (targetId) {
      focusCard(targetId, true);
    } else {
      focusLater(managerDialog);
    }
    announce('已打开图片管理器');
  }

  function focusCard(id, scroll = false) {
    const card = shadow.querySelector(`[data-card-id="${id}"]`);
    if (!card) {
      focusLater(managerDialog);
      return;
    }
    if (scroll) card.scrollIntoView({ block: 'nearest' });
    focusLater(card.querySelector('.media-button'));
  }

  function closeManager(restoreFocus = true) {
    if (!managerOverlay.hidden) {
      managerOverlay.hidden = true;
      managerOverlay.inert = true;
      setBackgroundInert(false);
    }
    const target = managerReturnFocus;
    managerReturnFocus = null;
    if (restoreFocus) {
      focusLater(target && target.isConnected ? target : (!state.panelHidden ? $('#collect-btn') : launcher));
    }
    announce('已关闭图片管理器');
  }

  function populatePreview(id) {
    const item = state.items.find((entry) => entry.id === String(id));
    if (!item) return false;
    previewItemId = item.id;
    const mode = $('#preview-mode');
    mode.innerHTML = item.cached
      ? `${icon('image')}已缓存原图 · 本地预览`
      : `${icon('eye')}预览图 · 尚未获取原图`;
    $('#preview-title').textContent = item.filename;
    const image = $('#preview-image');
    image.src = artSrc(item);
    image.alt = `${item.title} 的${item.cached ? '原图' : '预览图'}`;
    $('#preview-title-main').textContent = item.title;
    $('#preview-title-main').title = item.title;
    $('#preview-meta').textContent = `${item.artist} · #${item.id} · 第 ${item.page} 页，共 ${item.pageCount} 页`;
    const status = itemStatusInfo(item);
    const statusNode = $('#preview-status');
    statusNode.className = `preview-status${item.status === 'saved' ? ' is-saved' : item.lastError ? ' is-error' : ''}`;
    statusNode.innerHTML = `${icon(status.icon, status.spin ? 'is-spinning' : '')}<span>${escapeHtml(status.text)}</span>`;
    const external = $('#preview-external');
    external.href = artSrc(item);
    external.download = item.filename;
    return true;
  }

  function openPreview(id, opener = null) {
    if (!populatePreview(id)) return;
    previewReturnFocus = opener || shadow.activeElement;
    previewOverlay.hidden = false;
    managerOverlay.inert = true;
    focusLater(previewDialog);
    announce('已打开图片预览，按 Escape 关闭');
  }

  function closePreview(restoreFocus = true) {
    if (previewOverlay.hidden) return;
    previewOverlay.hidden = true;
    previewItemId = null;
    managerOverlay.inert = false;
    const target = previewReturnFocus;
    previewReturnFocus = null;
    if (restoreFocus) {
      if (target && target.isConnected) focusLater(target);
      else focusLater(managerDialog);
    }
    announce('已关闭图片预览');
  }

  function openConfirm(ids, kind, opener = null) {
    if (!ids.length) return;
    confirmContext = { ids: ids.slice(), kind };
    confirmReturnFocus = opener || shadow.activeElement;
    const title = $('#confirm-title');
    const description = $('#confirm-description');
    const action = $('#confirm-delete-btn');
    if (kind === 'batch') {
      title.textContent = `移除 ${ids.length} 张图片记录？`;
      description.textContent = '这些记录会从当前审核清单中移除。此操作只影响当前筛选内已选中的可操作记录。';
      action.innerHTML = `${icon('trash')}移除 ${ids.length} 条记录`;
    } else {
      const item = state.items.find((entry) => entry.id === ids[0]);
      title.textContent = '移除这张图片记录？';
      description.textContent = item
        ? `“${item.title}”的记录将从审核清单中移除。`
        : '这条记录将从审核清单中移除。';
      action.innerHTML = `${icon('trash')}移除记录`;
    }
    $('#confirm-assurance').textContent = '只会移除管理器记录，不会删除已经写入磁盘的文件。尚未保存的临时原图缓存会一并释放。';
    confirmOverlay.hidden = false;
    managerOverlay.inert = true;
    focusLater($('#confirm-cancel-btn'));
    announce(title.textContent);
  }

  function closeConfirm(restoreFocus = true) {
    if (confirmOverlay.hidden) return;
    confirmOverlay.hidden = true;
    confirmContext = null;
    managerOverlay.inert = false;
    const target = confirmReturnFocus;
    confirmReturnFocus = null;
    if (restoreFocus) {
      if (target && target.isConnected) focusLater(target);
      else focusLater(managerDialog);
    }
  }

  function performRemove(ids) {
    const allowed = state.items.filter((item) => ids.includes(item.id) && !isLocked(item));
    if (!allowed.length) return;
    const allowedIds = new Set(allowed.map((item) => item.id));
    state.items = state.items.filter((item) => !allowedIds.has(item.id));
    if (allowed.length === 1) {
      const item = allowed[0];
      const wasSaved = item.status === 'saved';
      addLog(`[审核] 已${wasSaved ? '从管理器移除已保存记录（磁盘文件不受影响）' : '移除待保存记录'}：${item.filename}`, 'info');
    } else {
      addLog(`[审核] 已批量移除 ${allowed.length} 张图片记录。`, 'info');
    }
    renderAll();
    announce(`已移除 ${allowed.length} 条记录，磁盘文件不受影响`);
  }

  function confirmDelete() {
    if (!confirmContext) return;
    const ids = confirmContext.ids.slice();
    closeConfirm(false);
    performRemove(ids);
    focusLater(managerDialog);
    announce('记录已移除');
  }

  // ---------------------------------------------------------------------------
  // Task simulation: state transitions mirror the production workflow.
  // ---------------------------------------------------------------------------

  function pumpQueue() {
    if (state.paused) return false;
    const limit = Math.min(2, state.maxConcurrent);
    let started = false;
    while (state.activeIds.length < limit && state.queueIds.length) {
      const id = state.queueIds.shift();
      const item = state.items.find((entry) => entry.id === id);
      if (!item) continue;
      item.status = 'downloading';
      item.selected = false;
      item.progress = 0;
      item.cached = false;
      item.lastError = null;
      item.filename = formatFilename(item, state.template);
      state.activeIds.push(item.id);
      addLog(`[下载] 开始请求原图：${item.filename}；当前并发 ${state.activeIds.length}/${limit}。`, 'info');
      started = true;
    }
    return started;
  }

  function simulateBookmark(item) {
    if (!state.autoBookmark || state.bookmarked.has(item.id)) return;
    if (item.bookmarkError) {
      addLog(`[收藏失败] 作品 ${item.id}：${item.bookmarkError}`, 'warning');
      return;
    }
    state.bookmarked.add(item.id);
    item.bookmarked = true;
    addLog(`[收藏] 已自动收藏作品：${item.id}（${state.bookmarkPrivate ? '私密' : '公开'}）`, 'success');
  }

  function completeItem(item) {
    state.activeIds = state.activeIds.filter((id) => id !== item.id);
    item.status = 'saved';
    item.selected = false;
    item.cached = true;
    item.progress = 100;
    item.lastError = null;
    if (!item.originalSize) {
      const pixels = (item.width > 0 ? item.width : 1200) * (item.height > 0 ? item.height : 1600);
      item.originalSize = Math.round(pixels * 0.72);
    }
    state.done += 1;
    addLog(`已触发浏览器保存：${item.filename}`, 'success');
    simulateBookmark(item);
  }

  function updateCardProgress(item) {
    const pct = Math.min(100, Math.round(item.progress || 0));
    const card = shadow.querySelector(`[data-card-id="${item.id}"]`);
    if (!card) return;
    const fill = card.querySelector(`[data-progress-fill="${item.id}"]`);
    if (fill) fill.style.width = `${pct}%`;
    const bar = card.querySelector('.media-progress');
    if (bar) {
      bar.setAttribute('aria-valuenow', String(pct));
      bar.setAttribute('aria-valuetext', `${pct}%`);
    }
    const status = card.querySelector('.card-status');
    if (status) {
      const label = status.querySelector('span');
      if (label) label.textContent = `正在获取原图 · ${pct}%`;
    }
    const chip = card.querySelector('.media-chip');
    if (chip) {
      const textNode = Array.from(chip.childNodes).find((node) => node.nodeType === Node.TEXT_NODE);
      if (textNode) textNode.nodeValue = `获取中 ${pct}%`;
    }
  }

  let lastTickAt = 0;
  function tick(now) {
    if (now - lastTickAt < 850) return;
    lastTickAt = now;
    let completed = false;
    for (const id of [...state.activeIds]) {
      const item = state.items.find((entry) => entry.id === id);
      if (!item || item.status !== 'downloading') {
        state.activeIds = state.activeIds.filter((value) => value !== id);
        continue;
      }
      const bump = 8 + (Number(item.id.slice(-2)) % 5);
      item.progress = Math.min(100, (Number(item.progress) || 0) + bump);
      if (item.progress >= 100) {
        completeItem(item);
        completed = true;
      } else {
        updateCardProgress(item);
      }
    }
    if (completed) {
      pumpQueue();
      renderAll();
    } else {
      renderLauncher();
    }
  }

  window.setInterval(tick, 250);

  function saveSelected() {
    const selected = state.items.filter((item) => (
      item.selected && (item.status === 'pending' || item.status === 'saved')
    ));
    if (!selected.length) {
      addLog('[保存] 请先勾选至少一张要保存的图片。', 'warning');
      return;
    }
    let started = 0;
    let cached = 0;
    for (const item of selected) {
      item.filename = formatFilename(item, state.template);
      if (item.cached) {
        const wasSaved = item.status === 'saved';
        item.status = 'saved';
        item.selected = false;
        item.cached = true;
        cached += 1;
        addLog(wasSaved
          ? `[保存] 该图片之前已触发过保存，本次再次触发：${item.filename}`
          : `[保存] 已触发浏览器保存：${item.filename}`, 'success');
        simulateBookmark(item);
      } else {
        item.status = 'queued';
        item.progress = 0;
        item.selected = false;
        item.cached = false;
        item.lastError = null;
        state.queueIds.push(item.id);
        started += 1;
      }
    }
    if (started) {
      addLog(`[保存] 已启动 ${started} 张图片的原图获取；获取完成后将自动触发浏览器保存。`, 'info');
    }
    if (started && state.paused) {
      addLog('[下载] 队列处于暂停状态；点击“继续”后开始获取。', 'warning');
    }
    pumpQueue();
    renderAll();
    announce(`已提交 ${started + cached} 条保存记录${cached ? '，缓存项已直接再次触发保存' : ''}`);
  }

  function togglePause() {
    state.paused = !state.paused;
    addLog(state.paused ? '下载队列已暂停。' : '下载队列已继续。', 'info');
    if (!state.paused) pumpQueue();
    renderAll();
    focusLater($('#task-zone [data-action="toggle-pause"]'));
    announce(state.paused ? '下载队列已暂停，已开始的请求仍会继续' : '下载队列已继续');
  }

  function togglePicker() {
    state.pickerActive = !state.pickerActive;
    addLog(state.pickerActive
      ? '鼠标拾取模式已开启：左键添加/取消作品，右键退出。'
      : '鼠标拾取模式已关闭。', 'info');
    renderActions();
    renderTask();
    announce(state.pickerActive ? '拾取模式已开启。左键切换作品，右键退出' : '拾取模式已关闭');
  }

  function collectFromPage() {
    if (state.reading) return;
    state.reading = true;
    renderActions();
    renderTask();
    addLog('正在读取当前页面已加载的作品……', 'info');
    collectTimer = window.setTimeout(() => {
      collectTimer = null;
      state.reading = false;
      const next = EXTRA_WORKS.find((work) => !state.items.some((item) => item.id === work.id));
      if (next) {
        const item = prepareWork(next, state.template);
        item.addedAt = Date.now();
        state.items.push(item);
        addLog(`发现 1 个作品，正在读取作品信息……`, 'info');
        addLog(`已将 1 张图片加入审核清单；仅读取缩略图，尚未请求原图。`, 'success');
      } else {
        addLog('没有更多可加入的模拟作品。', 'info');
      }
      renderAll();
      announce(next ? '已将 1 张图片加入审核清单' : '没有发现新的作品');
    }, 820);
  }

  function applyAdvancedReset() {
    state.filters = defaultFilters();
    syncFilterControls();
    addLog('[筛选] 已恢复默认筛选条件。', 'info');
    renderManager();
    focusLater($('#filter-toggle'));
    announce('已重置高级筛选');
  }

  function changeVisibleSelection(mode) {
    const selectable = getFilteredItems().filter((item) => !isLocked(item));
    if (mode === 'all') selectable.forEach((item) => { item.selected = true; });
    else if (mode === 'invert') selectable.forEach((item) => { item.selected = !item.selected; });
    else selectable.forEach((item) => { item.selected = false; });
    renderAll();
  }

  function togglePickedArtwork(id) {
    if (!id) return;
    const existing = state.items.filter((item) => String(item.id) === String(id));
    if (existing.length) {
      if (existing.some(isLocked)) {
        addLog(`作品 ${id} 正在获取原图，当前无法从清单取消。`, 'warning');
        announce('该作品正在获取原图，暂时不能取消');
        return;
      }
      state.items = state.items.filter((item) => String(item.id) !== String(id));
      addLog(`已从下载清单取消作品 ${id}（${existing.length} 张图片）。`, 'info');
      renderAll();
      announce(`已从审核清单移除作品 ${id}`);
      return;
    }
    const source = [...WORKS, ...EXTRA_WORKS].find((work) => work.id === String(id));
    if (!source) return;
    const item = prepareWork({
      ...source,
      status: 'pending',
      selected: true,
      cached: false,
      progress: 0,
      originalSize: 0,
      lastError: null,
      bookmarkError: null,
      addedAt: Date.now(),
    }, state.template);
    item.bookmarked = state.bookmarked.has(item.id);
    state.items.push(item);
    addLog(`[审核] 已将 ${item.filename} 加入审核清单；仅读取缩略图，尚未请求原图。`, 'success');
    addLog(`已通过鼠标拾取加入作品 ${id}。`, 'success');
    renderAll();
    announce(`已通过拾取器加入作品 ${id}`);
  }

  function currentScenario() {
    if (state.paused) return 'paused';
    if (state.activeIds.length || state.queueIds.length) return 'running';
    return 'idle';
  }

  function syncReviewControls() {
    const active = currentScenario();
    document.querySelectorAll('[data-review-scenario]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.reviewScenario === active));
    });
  }

  function resetDemo(scenario = 'running') {
    if (collectTimer) {
      window.clearTimeout(collectTimer);
      collectTimer = null;
    }
    managerOverlay.hidden = true;
    previewOverlay.hidden = true;
    confirmOverlay.hidden = true;
    managerOverlay.inert = false;
    previewOverlay.inert = false;
    confirmOverlay.inert = false;
    managerReturnFocus = null;
    previewReturnFocus = null;
    confirmReturnFocus = null;
    previewItemId = null;
    confirmContext = null;
    resetGridViewportOnOpen = true;
    state = createState(scenario);
    setBackgroundInert(false);
    renderSettingsControls();
    renderLogs();
    renderAll();
    const scrollBody = $('.panel-scroll');
    if (scrollBody) scrollBody.scrollTop = 0;
    // Ordinary selection/filter rerenders preserve their positions. A new demo
    // session marks the grid/inspector for a top reset on its next open.
    const rail = $('#review-section .thumb-rail');
    if (rail) rail.scrollLeft = 0;
    announce('演示数据已重置');
  }

  // ---------------------------------------------------------------------------
  // Event delegation and focus/escape handling.
  // ---------------------------------------------------------------------------

  function onShadowClick(event) {
    const actionNode = event.target.closest('[data-action]');
    if (!actionNode) return;
    const action = actionNode.dataset.action;
    switch (action) {
      case 'hide-panel':
        state.panelHidden = true;
        renderActions();
        focusLater(launcher);
        break;
      case 'show-panel':
        state.panelHidden = false;
        renderActions();
        focusLater($('#collect-btn'));
        break;
      case 'toggle-picker':
        togglePicker();
        break;
      case 'collect':
        collectFromPage();
        break;
      case 'save':
        saveSelected();
        break;
      case 'toggle-pause':
        togglePause();
        break;
      case 'open-manager':
        openManager(actionNode.dataset.targetId || null, actionNode);
        break;
      case 'close-manager':
        closeManager(true);
        break;
      case 'toggle-settings':
        state.settingsOpen = !state.settingsOpen;
        $('#settings-trigger').setAttribute('aria-expanded', String(state.settingsOpen));
        $('#settings-content').hidden = !state.settingsOpen;
        break;
      case 'toggle-log':
        state.logOpen = !state.logOpen;
        $('#log-trigger').setAttribute('aria-expanded', String(state.logOpen));
        $('#log-content').hidden = !state.logOpen;
        if (state.logOpen) $('#log-entries').scrollTop = 0;
        break;
      case 'clear-log':
        state.logs = [];
        renderLogs();
        announce('已清空可见日志，任务状态不受影响');
        break;
      case 'set-status-filter':
        state.statusFilter = actionNode.dataset.value;
        renderManager();
        focusLater($(`[data-action="set-status-filter"][data-value="${state.statusFilter}"]`));
        break;
      case 'select-all':
        changeVisibleSelection('all');
        break;
      case 'invert':
        changeVisibleSelection('invert');
        break;
      case 'clear-selection':
        changeVisibleSelection('clear');
        break;
      case 'delete-selected': {
        const ids = getFilteredItems().filter((item) => item.selected && !isLocked(item)).map((item) => item.id);
        if (ids.length) openConfirm(ids, 'batch', actionNode);
        break;
      }
      case 'toggle-advanced':
        state.filterOpen = !state.filterOpen;
        renderFilterMeta();
        break;
      case 'close-advanced':
        state.filterOpen = false;
        renderFilterMeta();
        focusLater($('#filter-toggle'));
        break;
      case 'reset-advanced':
        applyAdvancedReset();
        break;
      case 'open-preview': {
        const id = actionNode.dataset.id;
        openPreview(id, actionNode);
        break;
      }
      case 'delete-one': {
        const item = state.items.find((entry) => entry.id === actionNode.dataset.id);
        if (item && !isLocked(item)) openConfirm([item.id], 'single', actionNode);
        break;
      }
      case 'close-preview':
        closePreview(true);
        break;
      case 'cancel-confirm':
        closeConfirm(true);
        break;
      case 'confirm-delete':
        confirmDelete();
        break;
      default:
        break;
    }
  }

  function handleSettingChange(target) {
    const setting = target.dataset.setting;
    if (setting === 'autoBookmark') {
      state.autoBookmark = target.checked;
      addLog(`[设置] 自动收藏已${state.autoBookmark ? '开启' : '关闭'}。`, 'info');
      renderSettingsSummary();
    } else if (setting === 'privateBookmark') {
      state.bookmarkPrivate = target.checked;
      addLog(`[设置] 收藏可见性：${state.bookmarkPrivate ? '私密' : '公开'}。`, 'info');
      renderSettingsSummary();
    } else if (setting === 'maxConcurrent') {
      state.maxConcurrent = Math.max(1, Math.min(12, Number(target.value) || 2));
      addLog(`[设置] 下载并发数已设为 ${state.maxConcurrent} 路；Safari 实际最多同时获取 2 张。`, 'info');
      renderSettingsSummary();
      pumpQueue();
      renderAll();
    } else if (setting === 'sort') {
      state.sort = target.value;
      renderManager();
    }
  }

  function onShadowChange(event) {
    const target = event.target;
    if (target.matches('[data-card-select]')) {
      const item = state.items.find((entry) => entry.id === target.dataset.cardSelect);
      if (!item || isLocked(item)) return;
      item.selected = target.checked;
      renderAll();
      focusLater(shadow.querySelector(`[data-card-select="${item.id}"]`));
      announce(`${item.selected ? '已保留' : '已取消选择'}：${item.title}`);
      return;
    }
    if (target.matches('[data-filter-group]')) {
      const group = target.dataset.filterGroup;
      const numeric = group === 'contentRatings';
      const value = numeric ? Number(target.dataset.value) : target.dataset.value;
      const next = new Set(state.filters[group]);
      if (target.checked) next.add(value);
      else next.delete(value);
      state.filters[group] = Array.from(next);
      if (numeric) state.filters[group].sort((a, b) => a - b);
      renderManager();
      return;
    }
    if (target.matches('[data-filter="keywordMode"]')) {
      state.filters.keywordMode = target.value;
      renderManager();
      return;
    }
    if (target.dataset.setting) {
      handleSettingChange(target);
    }
  }

  function onShadowInput(event) {
    const target = event.target;
    if (target.matches('[data-filter]') && target.tagName !== 'SELECT') {
      const key = target.dataset.filter;
      if (key === 'keywords') state.filters.keywords = target.value;
      else if (['minWidth', 'maxWidth', 'minHeight', 'maxHeight'].includes(key)) state.filters[key] = target.value;
      else return;
      renderManager();
      return;
    }
    if (target.dataset.setting === 'template') {
      state.template = target.value.trim() || DEFAULT_TEMPLATE;
      for (const item of state.items) {
        if (item.status === 'pending') item.filename = formatFilename(item, state.template);
      }
      renderManager();
    }
  }

  function topOpenLayer() {
    if (!confirmOverlay.hidden) return confirmOverlay;
    if (!previewOverlay.hidden) return previewOverlay;
    if (!managerOverlay.hidden) return managerOverlay;
    return null;
  }

  function onShadowKeydown(event) {
    const top = topOpenLayer();
    if (!top) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      if (top === confirmOverlay) closeConfirm(true);
      else if (top === previewOverlay) closePreview(true);
      else if (top === managerOverlay) closeManager(true);
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = getFocusable(top);
    if (!focusable.length) {
      event.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = shadow.activeElement;
    if (!top.contains(active) || !focusable.includes(active)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    } else if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    }
  }

  shadow.addEventListener('click', onShadowClick);
  shadow.addEventListener('change', onShadowChange);
  shadow.addEventListener('input', onShadowInput);
  shadow.addEventListener('keydown', onShadowKeydown);

  managerOverlay.addEventListener('click', (event) => {
    if (event.target === managerOverlay) closeManager(true);
  });
  previewOverlay.addEventListener('click', (event) => {
    if (event.target === previewOverlay) closePreview(true);
  });
  confirmOverlay.addEventListener('click', (event) => {
    if (event.target === confirmOverlay) closeConfirm(true);
  });

  mockPage.addEventListener('click', (event) => {
    if (!state.pickerActive) return;
    const artwork = event.target.closest('[data-artwork-id]');
    if (!artwork) return;
    event.preventDefault();
    togglePickedArtwork(artwork.dataset.artworkId);
  });

  // Mirrors the production document-level context-menu exit while the picker is active.
  document.addEventListener('contextmenu', (event) => {
    if (!state.pickerActive) return;
    if (event.target instanceof Element && event.target.closest('.prototype-bar, .prototype-caption, .prototype-footnote')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    state.pickerActive = false;
    addLog('鼠标拾取模式已关闭。', 'info');
    renderActions();
    announce('拾取模式已关闭');
  }, true);

  // ---------------------------------------------------------------------------
  // Review-only outer controls. None of these are part of the proposed product UI.
  // ---------------------------------------------------------------------------

  function setReviewTheme(mode) {
    const root = document.documentElement;
    if (mode === 'auto') {
      root.removeAttribute('data-theme');
      host.removeAttribute('data-theme');
    } else {
      root.dataset.theme = mode;
      host.dataset.theme = mode;
    }
    document.querySelectorAll('[data-review-theme]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.reviewTheme === mode));
    });
  }

  document.getElementById('theme-switch').addEventListener('click', (event) => {
    const button = event.target.closest('[data-review-theme]');
    if (button) setReviewTheme(button.dataset.reviewTheme);
  });

  document.getElementById('scenario-switch').addEventListener('click', (event) => {
    const button = event.target.closest('[data-review-scenario]');
    if (button) resetDemo(button.dataset.reviewScenario);
  });

  document.getElementById('review-open-manager').addEventListener('click', (event) => {
    openManager(null, event.currentTarget);
  });

  document.getElementById('review-reset').addEventListener('click', () => {
    resetDemo('running');
  });

  // Add preview refresh when the manager stays open behind a preview layer.
  const originalRenderAll = renderAll;
  renderAll = function renderAllWithPreview() {
    originalRenderAll();
    if (!previewOverlay.hidden && previewItemId) populatePreview(previewItemId);
  };

  // ---------------------------------------------------------------------------
  // Boot.
  // ---------------------------------------------------------------------------

  setReviewTheme('auto');
  renderSettingsControls();
  renderLogs();
  renderAll();

  // Small debug surface used only by the prototype review scripts.
  window.__PUD_PROTOTYPE__ = {
    getState: () => state,
    openManager: () => openManager(null, document.getElementById('review-open-manager')),
    resetDemo,
  };
})();
