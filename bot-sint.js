/* 🎅 Sint, een tijdelijke bot (db/244, 29/11/2026): zijn karakter. Gast naast de ladder (Pip, Robo, Prof) in de week van Sinterklaas; het
   venster staat op de server (public.bots.starts/ends), dus dit bestand laadt alleen als duel_list of get_daily_bots hem teruggeeft
   (game.js loadBotPack): op een gewone dag 0 bytes. Daarna verdwijnt hij vanzelf; het bestand blijft liggen voor volgend jaar.
   Mockup https://claude.ai/artifact/RwM77jY79Rzn33jNrMMjt1 (zijn keuzes: naam "Sint", de zinnen, prijs = de reactie Pepernoten voor 5
   gewonnen partijen). Wie hij is: de goedheiligman met het Grote Boek; zijn trekje in het brein (era): sterk bij gebeurtenissen tot zijn
   historische geboortejaar.
   - face: zijn gezichtje (eigen tekening in de Noto-stijl, lichte huid; bron jaardle-tools/mockups/legendary-flairs/sint-bot, CLS sn), met knik
     en knipoog (alleen bij zijn begroeting; elders stil). bots.flair = "b:sint".
   - txt: zijn zinnen per taal, zelfde momenten als BOT_TXT in ko.js (hi, think, you, exact, far, hit, win, lose). Nooit een jaartal, nooit
     het tijdvak vóór de uitslag.
   - say: zijn zin in de bot-pop-up.
   - cry: zijn kreetje (luisterpagina, zijn keuze "Hoefjes op het dak"): zes hoefklikken in galop, per klik een ruisklik door een bandpass
     (vast zaadje) en een sinus-tok; volume gelijkgetrokken met de 3-2-1-piep (g, gf; luidste 100 ms door een laptopfilter, +3 dB), verslagen =
     "Zakt weg" (duel.js cry). Nagemeten in Chromium met een offline render van duel.js: +3,0 dB t.o.v. de piep (48 en 44,1 kHz), verslagen
     +3,2 / +2,8 dB; duur 0,55 s, verslagen 1,0 s (fl: dan pas de noten van het K.O.-scherm). Niet zelf gehoord; Matthijs koos op het oor. */
(function () {
  "use strict";
  var P = {
    name: "Sint",
    face: "<svg class=\"emoji-anim sn\" viewBox=\"0 0 128 128\" aria-hidden=\"true\"><path fill=\"#b92121\" d=\"M9 124.5C9 113.5 20 105 37 101H91C108 105 119 113.5 119 124.5Z\"/><path fill=\"#d32f2f\" d=\"M9 124.5C9 113.5 20 105 37 101H64V124.5Z\"/><g class=\"sn-n\"><path fill=\"#bfc8cf\" d=\"M64 48C52 48 40 49 33 54C28.5 57.5 25.5 64 29.5 69.5C30.5 72 21.5 78 21.5 89C21.5 98.5 27.5 106 36 110.5C44.5 115.5 58.5 118 64 119.5C69.5 118 83.5 115.5 92 110.5C100.5 106 106.5 98.5 106.5 89C106.5 78 97.5 72 98.5 69.5C102.5 64 99.5 57.5 95 54C88 49 76 48 64 48Z\"/><path fill=\"#edc391\" d=\"M36 54H92V92C92 100 80 106 64 106S36 100 36 92Z\"/><g class=\"sn-n\"><path fill=\"#f9ddbd\" d=\"M64 66.4C55 66.4 46.5 66.6 43.2 69.5C41.5 71.5 40.4 82 46.4 90C50 97 56.5 100.3 64 100.3C71.5 100.3 78 97 81.6 90C87.6 82 86.5 71.5 84.8 69.5C81.5 66.6 73 66.4 64 66.4Z\"/><g fill=\"#f3a79c\"><circle cx=\"46.5\" cy=\"84.3\" r=\"5.6\"/><circle cx=\"81.5\" cy=\"84.3\" r=\"5.6\"/></g></g><path fill=\"#f1f3f4\" fill-rule=\"evenodd\" d=\"M64 48.1C52.8 48.1 41.7 49.1 35.2 53.8C31 57 28.2 63.2 31.9 68.3C32.8 70.7 24.5 76.3 24.5 86.7C24.5 95.6 30.1 102.6 38 106.9C45.9 111.6 58.9 113.9 64 115.3C69.1 113.9 82.1 111.6 90 106.9C97.9 102.6 103.5 95.6 103.5 86.7C103.5 76.3 95.2 70.7 96.1 68.3C99.8 63.2 97 57 92.8 53.8C86.3 49.1 75.2 48.1 64 48.1ZM64 52C50 52 38 55 38 62C38 71 36.5 82 43 91C47 98.5 56 102.5 64 102.5C72 102.5 81 98.5 85 91C91.5 82 90 71 90 62C90 55 78 52 64 52Z\"/><path fill=\"#d5dbe0\" fill-rule=\"evenodd\" d=\"M64 50C48 50 32 53 32 62C32 71 30.5 83 37.5 92.5C42 100 54 104.5 64 104.5C74 104.5 86 100 90.5 92.5C97.5 83 96 71 96 62C96 53 80 50 64 50ZM64 52C50 52 38 55 38 62C38 71 36.5 82 43 91C47 98.5 56 102.5 64 102.5C72 102.5 81 98.5 85 91C91.5 82 90 71 90 62C90 55 78 52 64 52Z\"/><path fill=\"none\" stroke-linecap=\"round\" stroke=\"#d5dbe0\" stroke-width=\"3\" d=\"M27.2 89Q27.5 97.5 34.5 102.5M100.8 89Q100.5 97.5 93.5 102.5\"/><g class=\"sn-n\"><path fill=\"#f1f3f4\" d=\"M64 89.5C50 89.5 38.5 92 38.5 98C38.5 103.5 50 106.5 64 106.5C78 106.5 89.5 103.5 89.5 98C89.5 92 78 89.5 64 89.5Z\"/><path fill=\"#444\" d=\"M56.8 97Q64 100.1 71.2 97Q70.5 104.5 64 104.5Q57.5 104.5 56.8 97Z\"/><path fill=\"#d5dbe0\" transform=\"translate(0 2.6)\" d=\"M64 88.1C60 85.1 51.5 84.9 46 88.5C42.5 90.8 39.5 91.8 35.8 90C38 96 46 99.5 53.5 98.3C58.5 97.5 62 95.8 64 93.8C66 95.8 69.5 97.5 74.5 98.3C82 99.5 90 96 92.2 90C88.5 91.8 85.5 90.8 82 88.5C76.5 84.9 68 85.1 64 88.1Z\"/><path fill=\"#fff\" d=\"M64 88.1C60 85.1 51.5 84.9 46 88.5C42.5 90.8 39.5 91.8 35.8 90C38 96 46 99.5 53.5 98.3C58.5 97.5 62 95.8 64 93.8C66 95.8 69.5 97.5 74.5 98.3C82 99.5 90 96 92.2 90C88.5 91.8 85.5 90.8 82 88.5C76.5 84.9 68 85.1 64 88.1Z\"/><ellipse fill=\"#dba689\" cx=\"64\" cy=\"83.7\" rx=\"6.6\" ry=\"4.8\"/><ellipse fill=\"#312d2d\" cx=\"50.5\" cy=\"73\" rx=\"5.2\" ry=\"6\"/><ellipse class=\"sn-o\" fill=\"#312d2d\" cx=\"77.5\" cy=\"73\" rx=\"5.2\" ry=\"6\"/><path class=\"sn-w\" opacity=\"0\" fill=\"none\" stroke-linecap=\"round\" stroke=\"#312d2d\" stroke-width=\"4\" d=\"M71.8 75Q77.5 67.6 83.2 75\"/><path fill=\"none\" stroke-linecap=\"round\" stroke=\"#fff\" stroke-width=\"4\" d=\"M43.5 67Q49.5 62 56.5 64.2M84.5 67Q78.5 62 71.5 64.2\"/><g stroke-width=\"4.2\" stroke-linejoin=\"round\"><path fill=\"#9f1a1a\" stroke=\"#9f1a1a\" d=\"M71.5 13.5L77.5 9.3C84 14.5 89.5 23 91.5 28.5C92.5 31 93 32.5 93.6 34L90 42H80Z\"/><path fill=\"#d32f2f\" stroke=\"#d32f2f\" d=\"M64 6.8C57 12.5 42 26 36.5 31.5C33 35 31.2 38 31.6 42C32.2 47 34 53 35.5 58.8C44 57.6 55 57.2 64 57.2C73 57.2 84 57.6 92.5 58.8C94 53 95.8 47 96.4 42C96.8 38 95 35 91.5 31.5C86 26 71 12.5 64 6.8Z\"/><path fill=\"#b92121\" stroke=\"#b92121\" d=\"M64 57.2C73 57.2 84 57.6 92.5 58.8C94 53 95.8 47 96.4 42C96.8 38 95 35 91.5 31.5C86 26 71 12.5 64 6.8\"/></g><path fill=\"none\" stroke-linecap=\"round\" stroke=\"#f0635a\" stroke-width=\"3.4\" d=\"M36.6 47.5Q35 41 38.6 37\"/><path fill=\"none\" stroke-linecap=\"round\" stroke=\"#ffc107\" stroke-width=\"7.6\" d=\"M50 32.5H78M64 12V49\"/><path fill=\"none\" stroke-linecap=\"round\" stroke=\"#ffe57f\" stroke-width=\"2\" d=\"M50 30.4H78M61.8 13V27.5M61.8 37.5V46.5\"/><path fill=\"none\" stroke-linecap=\"round\" stroke=\"#ffc107\" stroke-width=\"8.4\" d=\"M37.5 53.4Q64 50.4 90.5 53.4\"/><path fill=\"none\" stroke-linecap=\"round\" stroke=\"#ef9a00\" stroke-width=\"2.2\" d=\"M37.5 56.5Q64 53.5 90.5 56.5\"/><path fill=\"none\" stroke-linecap=\"round\" stroke=\"#ffe57f\" stroke-width=\"2\" d=\"M38 50.8Q64 47.8 90 50.8\"/></g></g></svg>",
    css: ".sn .sn-n { animation: sn-n 5s ease-in-out infinite; }\n.sn .sn-o { transform-origin: 77.5px 74.5px; animation: sn-o 5s ease-in-out infinite; }\n.sn .sn-w { opacity: 0; animation: sn-w 5s ease-in-out infinite; }\n@keyframes sn-n { 0%, 8%, 62%, 100% { transform: translateY(0); } 25%, 37% { transform: translateY(4px); } 54% { transform: translateY(-.6px); } }\n@keyframes sn-o { 0%, 21%, 49%, 100% { transform: scaleY(1); opacity: 1; } 25%, 45% { transform: scaleY(.1); opacity: 0; } }\n@keyframes sn-w { 0%, 22%, 48%, 100% { opacity: 0; } 25%, 45% { opacity: 1; } }\n.sn.sn-still .sn-n, .sn.sn-still .sn-o, .sn.sn-still .sn-w { animation: none; }\n@media (prefers-reduced-motion: reduce) { .sn .sn-n, .sn .sn-o, .sn .sn-w { animation: none; } }",
    txt: {
    nl: { hi: ["Zo, zo! In het Grote Boek staat dat jij goed bent."], think: "Sint bladert in het Grote Boek", you: ["🤯 Dat schrijf ik in het Grote Boek!"], exact: ["Stond gewoon in het Grote Boek."], far: ["😬 Hm, die bladzijde was gescheurd."], hit: ["😭 Mijn mijter staat scheef!"], win: ["Knap hoor! Een handje pepernoten voor jou."], lose: ["Volgend jaar beter. Ik schrijf het op."] },
    en: { hi: ["Well, well! The Big Book says you're good."], think: "Sint is leafing through the Big Book", you: ["🤯 That's going in the Big Book!"], exact: ["It was right there in the Big Book."], far: ["😬 Hm, that page was torn."], hit: ["😭 My mitre's all crooked!"], win: ["Well done! A handful of pepernoten for you."], lose: ["Better luck next year. I'll write it down."] },
    de: { hi: ["So, so! Im Großen Buch steht, dass du gut bist."], think: "Sint blättert im Großen Buch", you: ["🤯 Das schreibe ich ins Große Buch!"], exact: ["Stand einfach im Großen Buch."], far: ["😬 Hm, die Seite war zerrissen."], hit: ["😭 Meine Mitra sitzt schief!"], win: ["Gut gemacht! Eine Handvoll Pfeffernüsse für dich."], lose: ["Nächstes Jahr wird's besser. Ich schreib's auf."] },
    es: { hi: ["¡Vaya, vaya! El Gran Libro dice que juegas bien."], think: "Sint hojea el Gran Libro", you: ["🤯 ¡Esto lo apunto en el Gran Libro!"], exact: ["Estaba en el Gran Libro, sin más."], far: ["😬 Hm, esa página estaba rota."], hit: ["😭 ¡Se me ha torcido la mitra!"], win: ["¡Muy bien! Un puñado de pepernoten para ti."], lose: ["El año que viene, mejor. Lo apunto."] },
    pt: { hi: ["Ora, ora! O Grande Livro diz que você joga bem."], think: "Sint está folheando o Grande Livro", you: ["🤯 Isso vai para o Grande Livro!"], exact: ["Estava no Grande Livro, ora."], far: ["😬 Hm, essa página estava rasgada."], hit: ["😭 Minha mitra ficou torta!"], win: ["Muito bem! Um punhado de pepernoten para você."], lose: ["Ano que vem será melhor. Vou anotar."] },
    },
    say: {
    nl: "Alles staat in het Grote Boek. Ook de jaartallen.",
    en: "It's all in the Big Book. Even the years.",
    de: "Alles steht im Großen Buch. Auch die Jahreszahlen.",
    es: "Todo está en el Gran Libro. También los años.",
    pt: "Está tudo no Grande Livro. Até os anos.",
    },
    cry: { len: 0.6, fl: 1, g: 0.485, gf: 0.462, parts: [
      {at: 0, ty: "noise", dur: 0.05, f: 1700, q: 3, g: 0.9, off: 0},
      {at: 0, ty: "sine", f: [[0, 820], [0.04, 520]], g: [[0, 0], [0.002, 0.5], [0.05, 0, "x"]]},
      {at: 0.075, ty: "noise", dur: 0.05, f: 1530, q: 3, g: 0.9, off: 0.07},
      {at: 0.075, ty: "sine", f: [[0, 738], [0.04, 468]], g: [[0, 0], [0.002, 0.5], [0.05, 0, "x"]]},
      {at: 0.19, ty: "noise", dur: 0.05, f: 1955, q: 3, g: 0.9, off: 0.14},
      {at: 0.19, ty: "sine", f: [[0, 943], [0.04, 598]], g: [[0, 0], [0.002, 0.5], [0.05, 0, "x"]]},
      {at: 0.33, ty: "noise", dur: 0.05, f: 1700, q: 3, g: 0.9, off: 0.21},
      {at: 0.33, ty: "sine", f: [[0, 820], [0.04, 520]], g: [[0, 0], [0.002, 0.5], [0.05, 0, "x"]]},
      {at: 0.405, ty: "noise", dur: 0.05, f: 1530, q: 3, g: 0.9, off: 0.28},
      {at: 0.405, ty: "sine", f: [[0, 738], [0.04, 468]], g: [[0, 0], [0.002, 0.5], [0.05, 0, "x"]]},
      {at: 0.52, ty: "noise", dur: 0.05, f: 1955, q: 3, g: 0.9, off: 0.35},
      {at: 0.52, ty: "sine", f: [[0, 943], [0.04, 598]], g: [[0, 0], [0.002, 0.5], [0.05, 0, "x"]]},
    ] },
  };
  try {
    if (!document.getElementById("bot-sint-css")) {
      var st = document.createElement("style");
      st.id = "bot-sint-css"; st.textContent = P.css;
      document.head.appendChild(st);
    }
  } catch (e) {}
  (window.BotPacks = window.BotPacks || {}).sint = P;
})();
