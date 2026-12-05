// 🗓️ Timeline (alpha, 22/11/2026): jaardle.com/timeline. Eerst een losse pagina ("maak maar, maar laten we het nog niet promoten …
// gewoon achter jaardle.com/timeline als alpha mode"); dezelfde dag een pagina van de app zelf, zoals /duels/ (zijn "zelfde bovenscherm
// als duels dat je ook profiel enzo hebt want is 1 account"): game.js laadt dit bestand lui (op /timeline/ of bij een tik op de deur op
// de Duels-pagina) en roept open(host) aan. Dit zet het scherm (#modal-tl, een .modal in <main>) en het logo + 🔈 in de kop (#mode-tabs);
// profiel, 🌐 en de deur zijn van game.js. Geen alpha meer sinds 26/11 (zijn "laten we alpha ook maar weghalen", met de nieuwsbalk).
// Mockups: https://claude.ai/artifact/8deX6CCXoyNo5RLdM6ymz1 (het spel, v5), https://claude.ai/artifact/4f3dCFfBmN2X4iQ9cRguoo (de kop).
// Server: db/226 get_timeline_deck(lang); sinds db/233 (23/11) get_timeline_deck2 (met id), record_timeline_run (de server telt je run
// na uit de volgorde waarin je legde en geeft meteen het bord: je team deze week, of jij en de bots) en get_timeline_board (ander team).
// Mockup van 23/11 (treden, momenten, teambord): https://claude.ai/artifact/Y9tR8rKK9Umx3RDQq8z9vw
// Hoe het werkt: leg elke nieuwe kaart in het goede gat van je tijdlijn, door te slepen of op een + te tikken. De kaart draait dan om
// en laat het jaar zien. Fout kost een ❤️, na drie fouten is het klaar.
// Bewaard: het record en de geluidsstand per toestel (localStorage), en sinds db/233 elke run op de server (timeline_runs: je beste van
// de week voor het bord, je beste ooit voor het record, ook op een ander toestel). Geen plays, geen rating, geen trofeeën.
// Meetpunten (GoatCounter, site jaardle-events, zoals gcCount in game.js): timeline-start, timeline-end-<band>, timeline-share,
// timeline-deck-op, timeline-board-team / timeline-board-bots (het bord op het eindscherm), timeline-chase-tap / timeline-chase-top.
// Wie haal je in? (db/238, 24/11; mockup https://claude.ai/artifact/NpQmmWBiJ4qNhZ2kut55r1): tijdens een run staat naast je score een
// chipje met wie je hierna inhaalt. Het bord komt mee met de stapel (get_timeline_deck2), dus geen extra aanroep; tik = de stand als pop-up.
// 📅 Timeline van de dag (db/241, 26/11; mockup https://claude.ai/artifact/43V5YmSTLSKMFu29VZXheg; zijn "bouw maar"): elke dag dezelfde 8
// kaarten voor iedereen, één op tafel en 7 in je hand. Geen levens: je legt ze alle 7, een fout wordt een rood vakje. Eén poging; halverwege
// weg = later verder waar je was. In de kop het schuifje van Jaardle (📅 daily | 🎲 nieuw spel); 🔈 staat sinds 26/11 in ⚙️ (Timeline-geluid).
// De daily komt mee met de stapel; aan het eind één aanroep (record_timeline_daily: de server telt na en geeft het bord van vandaag).
// Eén streak voor beide dailies: een gespeelde Timeline-daily telt als een gehaalde dag (game.js computeStats ≡ streak_state). Je dagen
// staan ook lokaal (jaardle:tl:days), voor de streak zonder account en om te weten dat je vandaag al speelde.
(() => {
  "use strict";
  const SB = { url: "https://xyvvkxbhkijjwcvpojru.supabase.co", key: "sb_publishable_eWAfRlKW7HCpZgyaYaxbbg__0DWxFsa" };
  const REC_KEY = "jaardle:timeline:rec", SND_KEY = "jaardle:timeline:snd";
  const SUIT = { 1: "⚔️", 2: "⚖️", 3: "🙏", 4: "🔬", 5: "🎨", 6: "⛵", 7: "🌋", 8: "🤝" };

  const T = {
    nl: {
      sound: "Geluid", cue: "Sleep de kaart naar zijn plek, of tik op een +", earlier: "eerder", later: "later",
      left: "nog", good: "goed", lives: (n) => `${n} van 3 levens`, newCard: "Nieuwe kaart", first: "Leg vooraan", last: "Leg achteraan",
      between: (a, b) => `Leg tussen ${a} en ${b}`, streak: (n) => `🔥 ${n} op rij!`, tight: "Op het randje!", goesEarlier: "← Hoort eerder",
      goesLater: "Hoort later →", placed: (n) => (n === 1 ? "kaart goed gelegd" : "kaarten goed gelegd"), record: "🏆 Nieuw record!",
      yourRec: (r) => `Je record: ${r}`, share: "Deel", copied: "✓ Gekopieerd", again: "Nog een keer", deckDone: "Je hebt de hele stapel gelegd!",
      loading: "Kaarten schudden…", error: "De kaarten konden niet geladen worden.", retry: "Opnieuw", bc: "v.Chr.", wrong: "fout",
      cats: ["Oorlog", "Politiek", "Religie", "Wetenschap", "Kunst", "Ontdekking", "Ramp", "Samenleving"],
      shareHead: (n, rec) => `Jaardle Timeline: 🗓️ ${n} ${n === 1 ? "kaart" : "kaarten"}${rec ? " (record!)" : ""}`,
    },
    en: {
      sound: "Sound", cue: "Drag the card to its place, or tap a +", earlier: "earlier", later: "later",
      left: "deck", good: "correct", lives: (n) => `${n} of 3 lives`, newCard: "New card", first: "Place at the start", last: "Place at the end",
      between: (a, b) => `Place between ${a} and ${b}`, streak: (n) => `🔥 ${n} in a row!`, tight: "Close call!", goesEarlier: "← Goes earlier",
      goesLater: "Goes later →", placed: (n) => (n === 1 ? "card placed correctly" : "cards placed correctly"), record: "🏆 New record!",
      yourRec: (r) => `Your record: ${r}`, share: "Share", copied: "✓ Copied", again: "Play again", deckDone: "You placed the whole deck!",
      loading: "Shuffling cards…", error: "The cards couldn't be loaded.", retry: "Try again", bc: "BC", wrong: "wrong",
      cats: ["War", "Politics", "Religion", "Science", "Art", "Discovery", "Disaster", "Society"],
      shareHead: (n, rec) => `Jaardle Timeline: 🗓️ ${n} ${n === 1 ? "card" : "cards"}${rec ? " (record!)" : ""}`,
    },
    de: {
      sound: "Ton", cue: "Zieh die Karte an ihren Platz oder tippe auf ein +", earlier: "früher", later: "später",
      left: "noch", good: "richtig", lives: (n) => `${n} von 3 Leben`, newCard: "Neue Karte", first: "Ganz vorne ablegen", last: "Ganz hinten ablegen",
      between: (a, b) => `Zwischen ${a} und ${b} ablegen`, streak: (n) => `🔥 ${n} in Folge!`, tight: "Knapp!", goesEarlier: "← Gehört früher",
      goesLater: "Gehört später →", placed: (n) => (n === 1 ? "Karte richtig gelegt" : "Karten richtig gelegt"), record: "🏆 Neuer Rekord!",
      yourRec: (r) => `Dein Rekord: ${r}`, share: "Teilen", copied: "✓ Kopiert", again: "Nochmal", deckDone: "Du hast den ganzen Stapel gelegt!",
      loading: "Karten werden gemischt…", error: "Die Karten konnten nicht geladen werden.", retry: "Nochmal versuchen", bc: "v. Chr.", wrong: "falsch",
      cats: ["Krieg", "Politik", "Religion", "Wissenschaft", "Kunst", "Entdeckung", "Katastrophe", "Gesellschaft"],
      shareHead: (n, rec) => `Jaardle Timeline: 🗓️ ${n} ${n === 1 ? "Karte" : "Karten"}${rec ? " (Rekord!)" : ""}`,
    },
    es: {
      sound: "Sonido", cue: "Arrastra la carta a su lugar o toca un +", earlier: "antes", later: "después",
      left: "quedan", good: "aciertos", lives: (n) => `${n} de 3 vidas`, newCard: "Carta nueva", first: "Colocar al principio", last: "Colocar al final",
      between: (a, b) => `Colocar entre ${a} y ${b}`, streak: (n) => `🔥 ¡${n} seguidas!`, tight: "¡Por los pelos!", goesEarlier: "← Va antes",
      goesLater: "Va después →", placed: (n) => (n === 1 ? "carta bien colocada" : "cartas bien colocadas"), record: "🏆 ¡Nuevo récord!",
      yourRec: (r) => `Tu récord: ${r}`, share: "Compartir", copied: "✓ Copiado", again: "Otra vez", deckDone: "¡Has colocado todo el mazo!",
      loading: "Barajando cartas…", error: "No se pudieron cargar las cartas.", retry: "Reintentar", bc: "a. C.", wrong: "mal",
      cats: ["Guerra", "Política", "Religión", "Ciencia", "Arte", "Descubrimiento", "Catástrofe", "Sociedad"],
      shareHead: (n, rec) => `Jaardle Timeline: 🗓️ ${n} ${n === 1 ? "carta" : "cartas"}${rec ? " (¡récord!)" : ""}`,
    },
    pt: {
      sound: "Som", cue: "Arraste a carta até o lugar certo ou toque em um +", earlier: "antes", later: "depois",
      left: "restam", good: "acertos", lives: (n) => `${n} de 3 vidas`, newCard: "Carta nova", first: "Colocar no início", last: "Colocar no fim",
      between: (a, b) => `Colocar entre ${a} e ${b}`, streak: (n) => `🔥 ${n} seguidas!`, tight: "Por um triz!", goesEarlier: "← Vem antes",
      goesLater: "Vem depois →", placed: (n) => (n === 1 ? "carta no lugar certo" : "cartas no lugar certo"), record: "🏆 Novo recorde!",
      yourRec: (r) => `Seu recorde: ${r}`, share: "Compartilhar", copied: "✓ Copiado", again: "Jogar de novo", deckDone: "Você colocou o baralho inteiro!",
      loading: "Embaralhando as cartas…", error: "Não foi possível carregar as cartas.", retry: "Tentar de novo", bc: "a.C.", wrong: "errado",
      cats: ["Guerra", "Política", "Religião", "Ciência", "Arte", "Descoberta", "Desastre", "Sociedade"],
      shareHead: (n, rec) => `Jaardle Timeline: 🗓️ ${n} ${n === 1 ? "carta" : "cartas"}${rec ? " (recorde!)" : ""}`,
    },
  };

  // Past kaart c in gat i van de lijn? Hetzelfde jaar telt aan beide kanten als goed.
  // Het bord op het eindscherm (db/233). Zo min mogelijk tekst (zijn "liever geen tekst, meer emoji's, scheelt vertalingen").
  const T2 = {
    nl: { you: "jij", bot: "bot", vsBots: "Jij en de bots", botsCap: "In een team speel je tegen vrienden in plaats van bots.",
      wk: (d, h) => `deze week · nog ${d >= 1 ? d + " d" : h + " u"}` },
    en: { you: "you", bot: "bot", vsBots: "You and the bots", botsCap: "In a team you play against friends instead of bots.",
      wk: (d, h) => `this week · ${d >= 1 ? d + "d" : h + "h"} left` },
    de: { you: "du", bot: "Bot", vsBots: "Du und die Bots", botsCap: "In einem Team spielst du gegen Freunde statt gegen Bots.",
      wk: (d, h) => `diese Woche · noch ${d >= 1 ? d + " T" : h + " Std."}` },
    es: { you: "tú", bot: "bot", vsBots: "Tú y los bots", botsCap: "En un equipo juegas contra amigos en lugar de bots.",
      wk: (d, h) => `esta semana · quedan ${d >= 1 ? d + " d" : h + " h"}` },
    pt: { you: "você", bot: "bot", vsBots: "Você e os bots", botsCap: "Em uma equipe você joga contra amigos em vez de bots.",
      wk: (d, h) => `esta semana · faltam ${d >= 1 ? d + " d" : h + " h"}` },
  };
  for (const c in T2) Object.assign(T[c], T2[c]);
  // Het chipje (db/238): op het scherm alleen gezicht, naam en getal (en "jij"); deze zinnen zijn voor schermlezers en de pop-up.
  const T3 = {
    nl: { chNext: (who, v) => `Hierna haal je ${who} in (${v}). Tik voor de stand.`, chTop: "Je staat bovenaan. Tik voor de stand.",
      chSelf: "je beste van deze week", chRec: "je record", close: "Sluiten" },
    en: { chNext: (who, v) => `Next to pass: ${who} (${v}). Tap for the standings.`, chTop: "You're on top. Tap for the standings.",
      chSelf: "your best this week", chRec: "your record", close: "Close" },
    de: { chNext: (who, v) => `Als Nächstes überholst du ${who} (${v}). Tippen für den Stand.`, chTop: "Du bist ganz oben. Tippen für den Stand.",
      chSelf: "deine Bestleistung dieser Woche", chRec: "dein Rekord", close: "Schließen" },
    es: { chNext: (who, v) => `Próximo a superar: ${who} (${v}). Toca para ver la clasificación.`, chTop: "Vas en cabeza. Toca para ver la clasificación.",
      chSelf: "tu mejor marca de esta semana", chRec: "tu récord", close: "Cerrar" },
    pt: { chNext: (who, v) => `Próximo a passar: ${who} (${v}). Toque para ver a classificação.`, chTop: "Você está no topo. Toque para ver a classificação.",
      chSelf: "seu melhor desta semana", chRec: "seu recorde", close: "Fechar" },
  };
  for (const c in T3) Object.assign(T[c], T3[c]);
  // ↻ naast de hartjes (24/11, zijn "restart knop … cirkel pijltje naar zichzelf met wel pop-up voor confirmation, onze stijl"): halverwege een
  // run eerst de vraag. De run eindigt dan op wat je goed had en telt als score, zoals wanneer je daar je laatste hartje verloor. Niet
  // "je 12 tellen mee": dat las als "die kaarten blijven liggen" (zijn "dubbelzinnig").
  const T4 = {
    nl: { restart: "Opnieuw beginnen", rstQ: "Opnieuw beginnen?", rstSub: (n) => `Deze run eindigt op ${n}.`, rstYes: "Opnieuw", rstNo: "Verder" },
    en: { restart: "Start over", rstQ: "Start over?", rstSub: (n) => `This run ends at ${n}.`, rstYes: "Restart", rstNo: "Continue" },
    de: { restart: "Neu anfangen", rstQ: "Neu anfangen?", rstSub: (n) => `Dieser Lauf endet bei ${n}.`, rstYes: "Neu starten", rstNo: "Weiter" },
    es: { restart: "Empezar de nuevo", rstQ: "¿Empezar de nuevo?", rstSub: (n) => `Esta partida termina con ${n}.`, rstYes: "Reiniciar", rstNo: "Seguir" },
    pt: { restart: "Começar de novo", rstQ: "Começar de novo?", rstSub: (n) => `Esta partida termina com ${n}.`, rstYes: "Reiniciar", rstNo: "Continuar" },
  };
  for (const c in T4) Object.assign(T[c], T4[c]);
  // 📅 de daily (db/241): de twee vakken van het schuifje heten zoals bij Jaardle (tab_daily / tab_free); verder zo min mogelijk tekst
  const T5 = {
    nl: { daily: "Daily", free: "Nieuw spel", dayAria: (n, k) => `${n} van ${k} goed`, dayLeft: (h) => `vandaag · nog ${h} u`,
      shareDay: (num, n) => `Jaardle Timeline #${num}: 🗓️ ${n}/7${n === 7 ? " 🏆" : ""}`, dayAll: (n, avg) => `🌍 ${n} spelers vandaag · gem. ${avg}` },
    en: { daily: "Daily", free: "New game", dayAria: (n, k) => `${n} of ${k} correct`, dayLeft: (h) => `today · ${h}h left`,
      shareDay: (num, n) => `Jaardle Timeline #${num}: 🗓️ ${n}/7${n === 7 ? " 🏆" : ""}`, dayAll: (n, avg) => `🌍 ${n} players today · avg. ${avg}` },
    de: { daily: "Täglich", free: "Neues Spiel", dayAria: (n, k) => `${n} von ${k} richtig`, dayLeft: (h) => `heute · noch ${h} Std.`,
      shareDay: (num, n) => `Jaardle Timeline #${num}: 🗓️ ${n}/7${n === 7 ? " 🏆" : ""}`, dayAll: (n, avg) => `🌍 ${n} Spieler heute · Ø ${avg}` },
    es: { daily: "Diario", free: "Partida nueva", dayAria: (n, k) => `${n} de ${k} aciertos`, dayLeft: (h) => `hoy · quedan ${h} h`,
      shareDay: (num, n) => `Jaardle Timeline #${num}: 🗓️ ${n}/7${n === 7 ? " 🏆" : ""}`, dayAll: (n, avg) => `🌍 ${n} jugadores hoy · media ${avg}` },
    pt: { daily: "Diário", free: "Jogo novo", dayAria: (n, k) => `${n} de ${k} acertos`, dayLeft: (h) => `hoje · faltam ${h} h`,
      shareDay: (num, n) => `Jaardle Timeline #${num}: 🗓️ ${n}/7${n === 7 ? " 🏆" : ""}`, dayAll: (n, avg) => `🌍 ${n} jogadores hoje · média ${avg}` },
  };
  for (const c in T5) Object.assign(T[c], T5[c]);

  // De reeks in treden (23/11): dezelfde zes als de streak-vlam van de daily (brons · zilver · goud · platina · diamant · obsidiaan), op
  // 3 · 5 · 10 · 15 · 20 · 30 op rij. Het getal goed kleurt naar zijn eigen trede. Na 30 blijft het obsidiaan; elke 5 stijgen er emoji op
  // als belletjes, 3 meer per keer (9, 12 … tot 24), de sets om de beurt (zijn "elke 5 na 30"). Alleen tekens uit ons emoji-font.
  const TIERS = [3, 5, 10, 15, 20, 30];
  const tierOf = (n) => TIERS.filter((m) => n >= m).length;   // 0 … 6
  const BUB_SETS = [["🤯", "🔥", "✨"], ["🚀", "☄️", "🔥", "✨"], ["🌟", "💎", "⚡", "✨"], ["🐐", "🏆", "🎉", "🔥", "✨"]];
  const bubOf = (n) => (n > 30 && n % 5 === 0 ? BUB_SETS[((n - 35) / 5) % BUB_SETS.length] : null);
  const bubN = (n) => Math.min(24, 9 + (3 * (n - 35)) / 5);
  const isStep = (n) => TIERS.includes(n) || !!bubOf(n);
  // Wie haal je in? (db/238): de doelen van een run, uit het bord van deze week en je record. De anderen met hun beste run van de week;
  // jouw eigen rij = je beste van deze week ("jij"); je record (🏆) alleen als het hoger is (anders is het hetzelfde moment). Wie op 0
  // staat, is geen doel. chaseNext: het eerstvolgende doel bij n goed = het laagste getal ≥ n (gelijk is nog niet ingehaald), met
  // iedereen die op dat getal staat; null = je staat boven iedereen (👑).
  function chaseMarks(board, best) {
    const rows = board && Array.isArray(board.rows) ? board.rows : [], me = rows.find((r) => r && r.me), wb = me ? +me.v || 0 : 0;
    const out = rows.filter((r) => r && !r.me && +r.v > 0).map((r) => ({ kind: r.bot ? "bot" : "p", name: String(r.name || ""), flair: r.flair || null, v: +r.v }));
    if (wb > 0) out.push({ kind: "self", name: String(me.name || ""), flair: me.flair || null, v: wb });
    if (+best > wb) out.push({ kind: "rec", name: "", flair: null, v: +best });
    return out;
  }
  function chaseNext(marks, n) {
    const ahead = (marks || []).filter((m) => m.v >= n);
    if (!ahead.length) return null;
    const v = Math.min(...ahead.map((m) => m.v));
    return { v, items: ahead.filter((m) => m.v === v) };
  }
  const chaseKey = (g) => (g ? g.v + ":" + g.items.map((m) => m.kind + m.name).join(",") : "top");
  // 🎖️ De ereronde (5/12/2026, zijn "is dit fun of heb je gewoon meer data op een rij gezet?" → "liever plaatjes dan tekst sowieso het moet echt
  // good feeling zijn" → "als je dat maakt [swipen over de kaartjes] is dit wel goed ja"; mockup https://claude.ai/artifact/SxkG7UCe4dbxXsnmCeGomp).
  // Na een run wordt je lijn als waaier uitgedeeld. lapPlan = waar alles komt: elke kaart op zijn plek (f 0…1 van links naar rechts, r = hoe
  // schuin), de goede kaarten geteld (de beginkaart lag er al: ok is dan undefined en telt niet); boven de goede kaart waarmee je iemand
  // inhaalt zijn gezicht (marks uit chaseMarks: p en bot), 🏆 waar je je record breekt (rec ≥ 1), ✨ op de kaart in het krapste gat dat je
  // goed vulde (best = zijn k), 😬 op een fout die er bijna was (near); onder de kaart op 3 · 5 · 10 · 15 · 20 · 30 een stip in die trede.
  // Tekens die te dicht bij elkaar komen gaan een laag hoger (w = breedte van de waaier in px, 17 px per teken). Meer dan 22 kaarten = dicht.
  function lapPlan(line, opt = {}) {
    const n = line.length, w = opt.w || Math.min(294, 30 + (n - 1) * 23.2), step = n > 1 ? (w - 30) / (n - 1) : 0, spread = Math.min(26, n * 1.8);   // weinig kaarten = een kleine waaier (CSS: 1,45rem per kaart)
    const good = line.filter((c) => c.ok === true).length, over = {};
    const put = (cnt, x) => { if (cnt >= 1 && cnt <= good) (over[cnt] = over[cnt] || []).push(x); };
    for (const m of opt.marks || []) if ((m.kind === "p" || m.kind === "bot") && m.v >= 1) put(m.v + 1, { kind: m.kind, m });
    if (opt.rec >= 1 && good > opt.rec) put(opt.rec + 1, { kind: "rec" });
    const placed = [];
    let top = 0, cnt = 0;
    const lvAt = (i) => {
      const x = i * step;
      let lv = 0;
      while (placed.some((q) => q.lv === lv && Math.abs(q.x - x) < 17)) lv++;
      placed.push({ x, lv });
      top = Math.max(top, lv);
      return lv;
    };
    const cards = line.map((c, i) => {
      const f = n > 1 ? i / (n - 1) : 0.5, ok = c.ok === true;
      if (ok) cnt++;
      const marks = (ok && over[cnt] ? over[cnt] : []).map((x) => ({ ...x }));
      const best = opt.best != null && c.k === opt.best && ok;
      if (best) marks.push({ kind: "star" });
      if (c.ok === false && c.near) marks.push({ kind: "near" });
      for (const x of marks) x.lv = lvAt(i);
      return { c, f, r: (f - 0.5) * spread, ok, bad: c.ok === false, cnt: ok ? cnt : 0, best, tier: ok && TIERS.includes(cnt) ? tierOf(cnt) : 0, marks };
    });
    return { cards, top, dense: n > 22, good };
  }
  const fits =(line, i, c) => (i === 0 || line[i - 1].y <= c.y) && (i === line.length || c.y <= line[i].y);
  const rightIdx = (line, c) => line.filter((x) => x.y <= c.y).length;
  const shareText = (L, n, marks, isRec) => `${L.shareHead(n, isRec)}\n📊 ${marks.map((m) => (m ? "🟩" : "🟥")).join("")}\njaardle.com/timeline`;
  const endBand = (n) => (n < 5 ? "0-4" : n < 10 ? "5-9" : n < 20 ? "10-19" : "20+");
  // 📅 de daily (db/241): je rijtje uit je zetten, precies zoals de server (_timeline_daily_replay): 8 kaarten (de eerste ligt op tafel),
  // 7 zetten (het gat, 0 = vooraan); geen levens, een fout schuift naar waar hij hoort. Geeft "1101011" of null.
  function dayReplay(ys, moves) {
    if (!Array.isArray(ys) || ys.length !== 8 || !Array.isArray(moves) || moves.length !== 7) return null;
    const line = [{ y: ys[0] }];
    let m = "";
    for (let k = 0; k < 7; k++) {
      const c = { y: ys[k + 1] }, i = moves[k];
      if (Number.isInteger(i) && i >= 0 && i <= line.length && fits(line, i, c)) { m += "1"; line.splice(i, 0, c); }
      else { m += "0"; line.splice(rightIdx(line, c), 0, c); }
    }
    return m;
  }
  const isDayMarks = (m) => typeof m === "string" && /^[01]{7}$/.test(m);
  const dayShareText = (L, num, m) => `${L.shareDay(num, [...m].filter((x) => x === "1").length)}\n📊 ${[...m].map((x) => (x === "1" ? "🟩" : "🟥")).join("")}\njaardle.com/timeline`;

  const CSS = String.raw`/* ═══ 🗓️ Timeline (/timeline.js) ═══ */
:root { --tl: #1976d2; --tl-ch: clamp(10rem, 100dvh - 30rem, 13.5rem);
  /* de kaart in je hand is altijd even hoog, hoe lang de tekst ook is (26/11: de tafel sprong mee met elke tekst); is het scherm hoog
     genoeg (de tafel staat al op zijn grootst), dan krijgt hij de ruimte die over is, tot 16rem */
  --tl-hh: clamp(12.2rem, 100dvh - 31.5rem, 16rem);
  --tl-era: linear-gradient(90deg, var(--purple), var(--blue) 30%, var(--green) 52%, var(--yellow) 74%, var(--orange)); }
/* de Timeline-pagina (/timeline/): het scherm op de plek van het spel, zoals de Duels-pagina. game.js zet body[data-tlhome] en het adres;
   het spel en de voet-knoppen gaan zolang weg, de kop (#mode-tabs) blijft: profiel, 🌐, de deur (hier naar Jaardle), dan ons logo en 🔈. */
[data-tlhome] main > :not(#modal-tl):not(#mode-tabs), [data-tlhome] #help-btn, [data-tlhome] #day-label { display: none !important; }
#modal-tl.tl-page { position: static; inset: auto; z-index: auto; display: flex; flex-direction: column; align-items: stretch; padding: 0; }
.kop-tl { display: none; }
body[data-tlhome] #mode-tabs { display: flex; }
[data-tlhome] #mode-tabs > :is(.jl-mid, .mode-seg) { display: none; }
[data-tlhome] .kop-tl { flex: 1; min-width: 0; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 0.3rem; }
/* het logo: het woord met een tijdlijn in de kleuren van de tijd eronder (de alpha-pil ging eraf op 26/11); echt in het midden van de kop als er ruimte is (center()) */
.tl-logo { justify-self: center; min-width: 0; display: flex; align-items: center; gap: 0.45rem; margin: 0; font-size: 1rem; transform: translateX(var(--kd-dx, 0px)); }
.tl-logo-in { display: inline-flex; flex-direction: column; align-items: stretch; gap: 4px; line-height: 1; color: var(--fg); }
.tl-logo-txt { font-size: 0.98rem; font-weight: 900; letter-spacing: 0.13em; text-transform: uppercase; padding-left: 0.13em; }
.tl-logo-line { position: relative; height: 8px; }
.tl-logo-line::before { content: ""; position: absolute; left: 0; right: 0; top: 50%; height: 3px; margin-top: -1.5px; border-radius: 2px; background: var(--tl-era); }
.tl-logo-line i { position: absolute; top: 50%; width: 8px; height: 8px; margin: -4px 0 0 -4px; border-radius: 50%; box-shadow: 0 0 0 2px var(--bg); }
.tl-logo-line i:nth-child(1) { left: 6%; background: var(--purple); }
.tl-logo-line i:nth-child(2) { left: 50%; background: var(--green); }
.tl-logo-line i:nth-child(3) { left: 94%; background: var(--orange); }
/* 🔈 zoals op Duels: een rondje van 1.95rem (31 px), even groot als het poppetje links (23/11, één maat voor de hele bovenregel);
   ↻ naast de hartjes is hetzelfde rondje */
.tl-rst, .tl-snd { flex: none; display: grid; place-items: center; width: 1.95rem; height: 1.95rem; padding: 0; color: var(--muted); background: transparent; border: 1px solid var(--border); border-radius: 50%; }
.tl-rst:hover, .tl-snd:hover { filter: none; color: var(--fg); background: var(--card-soft); }
.tl-rst:focus-visible, .tl-snd:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
.tl-rst svg, .tl-snd svg { width: 1.05rem; height: 1.05rem; }
.tl-snd .on, .tl-snd[aria-pressed="true"] .off { display: none; }
.tl-snd[aria-pressed="true"] .on { display: inline; }
.tl-snd[aria-pressed="false"] { opacity: 0.6; }

/* boven lees je (je hartjes en de nieuwe kaart), direct daaronder de tafel waar je schuift en tikt */
.tl-game { position: relative; display: flex; flex-direction: column; }
.tl-hud { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; margin-bottom: 0.45rem; padding: 0.4rem 0.75rem 0.4rem 0.55rem;
  background: var(--card); border: 1px solid var(--border); border-radius: 14px; }
.tl-hl { flex: none; display: flex; align-items: center; gap: 0.4rem; }
.tl-hearts { display: flex; gap: 0.25rem; }
.tl-heart { position: relative; display: grid; place-items: center; width: 2.15rem; height: 2.15rem; font-size: 1.75rem; line-height: 1; }
.tl-heart.lost > span { filter: grayscale(1); opacity: 0.28; }
.tl-heart img { position: absolute; inset: -0.15rem; width: 2.45rem; height: 2.45rem; }
.tl-heart.breaking > span { opacity: 0; }
.tl-stand { display: flex; align-items: center; gap: 0.6rem; }
.tl-streak { --st: var(--flame); display: inline-flex; align-items: center; gap: 0.15rem; height: 1.9rem; padding: 0 0.55rem 0 0.35rem; border-radius: 999px;
  font-weight: 800; font-size: 0.95rem; color: var(--st); background: color-mix(in srgb, var(--st) 15%, transparent); font-variant-numeric: tabular-nums; }
.tl-streak > img, .tl-streak .tl-fl { width: 1.35rem; height: 1.35rem; font-size: 1.1rem; line-height: 1.35rem; text-align: center; }
.tl-streak .flm { font-size: 0.95rem; }
.tl-streak .flm > img { width: 1.35rem; height: 1.35rem; }
.tl-score { display: flex; align-items: baseline; gap: 0.3rem; font-variant-numeric: tabular-nums; }
.tl-score b { font-size: 1.75rem; font-weight: 800; line-height: 1; }
.tl-score span { font-size: 0.8rem; font-weight: 600; color: var(--muted); }
.tl-bump { animation: tl-bump 0.45s cubic-bezier(0.2, 0.9, 0.3, 1.5) both; }
@keyframes tl-bump { from { transform: scale(1.6); } to { transform: none; } }

/* je hand: de nieuwe kaart met de stapel erachter */
.tl-hand { position: relative; z-index: 2; display: grid; place-items: center; padding: 0.35rem 0 1.9rem; }
.tl-handin { position: relative; width: min(16.5rem, 80%); height: var(--tl-hh); isolation: isolate; }
/* 🃏 het karton (27/11, de kleuren staan in style.css bij "Timeline-karton"): de rug is ruitjes in een rand van hetzelfde karton als de voorkant */
.tl-back { position: absolute; inset: 0; z-index: -1; border-radius: 16px; border: 6px solid var(--tl-brim); background-color: var(--tl-back);
  background-image: var(--tl-lattice); box-shadow: inset 0 0 0 3px var(--tl-back), inset 0 0 0 4px var(--tl-bline), 0 0 0 1px var(--tl-edge), var(--shadow-pop); }
.tl-back.b1 { transform: translate(9px, 5px) rotate(4deg); }
.tl-back.b2 { transform: translate(17px, 10px) rotate(8deg); }
.tl-left { position: absolute; right: calc(100% + 0.8rem); top: 50%; transform: translateY(-50%); font-size: 0.72rem; font-weight: 700; line-height: 1.2;
  text-align: center; color: var(--muted); font-variant-numeric: tabular-nums; }
.tl-left b { display: block; font-size: 1rem; color: var(--fg); }
.tl-card { position: relative; display: flex; flex-direction: column; gap: 0.55rem; height: 100%; padding: 0.8rem 1rem 0.95rem; color: var(--fg);
  background: var(--tl-sheen), var(--tl-paper); border: 1px solid var(--tl-edge); border-radius: 16px; box-shadow: var(--shadow-pop); transform: rotate(-1.5deg);
  touch-action: none; user-select: none; -webkit-user-select: none; cursor: grab; }
.tl-card:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
/* de fijne binnenlijn van het karton (niet op de getekende kaarten: die hebben hun eigen rand) */
.tl-card:not(.tl-ill)::after, .tl-c:not(.tl-ill)::after { content: ""; position: absolute; inset: 4px; border: 1px solid var(--tl-line); border-radius: 11px; pointer-events: none; }
.tl-c:not(.tl-ill)::after { inset: 3px; border-radius: 8px; }
.tl-suit { display: flex; align-items: center; gap: 0.4rem; font-size: 0.68rem; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; color: var(--muted); }
.tl-suit i { font-style: normal; font-size: 1.3rem; letter-spacing: 0; }
.tl-txt { flex: 1 1 0; min-height: 0; overflow: hidden; margin: 0; font-size: 1.05rem; font-weight: 600; line-height: 1.32; overflow-wrap: anywhere; hyphens: auto; }
/* past de tekst niet (fitHand): eerst kleiner, dan zonder ????, en de allerlangste scrolt in de kaart (wiel of vinger; leggen kan ook met een tik op een +) */
.tl-card.tl-long .tl-q { display: none; }
.tl-card.tl-scroll .tl-txt { overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; touch-action: pan-y; padding-right: 0.2rem; }
.tl-q { align-self: center; padding: 0.2rem 0.85rem 0.2rem 1.1rem; border-radius: 999px; border: 1.5px dashed color-mix(in srgb, var(--muted) 70%, transparent);
  color: var(--muted); font-weight: 800; letter-spacing: 0.3em; }
.tl-card.tl-drag { z-index: 30; cursor: grabbing; box-shadow: 0 22px 40px -12px rgba(0, 0, 0, 0.6); transition: none; }
/* 🃏 de volgende kaart wordt van de stapel gepakt (26/11, zijn "leuk als die van de stapel gepakt wordt"): de bovenste rug (b1) komt naar
   voren en draait om; ::before is de rugzijde tot de kaart op zijn kant staat. De ruggen eronder schuiven één plek op (tl-shift). */
.tl-card.tl-deal { animation: tl-deal 0.44s cubic-bezier(0.3, 0.7, 0.3, 1) both; }
.tl-card.tl-deal::before { content: ""; position: absolute; inset: -1px; z-index: 5; border-radius: inherit; pointer-events: none; border: 6px solid var(--tl-brim);
  background-color: var(--tl-back); background-image: var(--tl-lattice); box-shadow: inset 0 0 0 3px var(--tl-back), inset 0 0 0 4px var(--tl-bline);
  animation: tl-deal-back 0.44s linear both; }
@keyframes tl-deal { 0% { transform: perspective(800px) translate(9px, 5px) rotate(4deg) rotateY(180deg); }
  50% { transform: perspective(800px) translate(3px, -12px) rotate(1deg) rotateY(90deg); } 100% { transform: perspective(800px) rotate(-1.5deg) rotateY(0deg); } }
@keyframes tl-deal-back { 0%, 49.9% { opacity: 1; } 50%, 100% { opacity: 0; } }
.tl-back.b1.tl-shift { animation: tl-b1 0.44s ease both; }
.tl-back.b2.tl-shift { animation: tl-b2 0.44s ease both; }
@keyframes tl-b1 { from { transform: translate(17px, 10px) rotate(8deg); } to { transform: translate(9px, 5px) rotate(4deg); } }
@keyframes tl-b2 { from { transform: translate(26px, 16px) rotate(12deg); opacity: 0; } to { transform: translate(17px, 10px) rotate(8deg); opacity: 1; } }
/* 🃏 schudden bij een nieuwe start (shufRun): het nieuwe spel staat er al, maar hand en tafel wachten (tl-pre) tot de kaarten uit de
   vaste laag (.tl-shuf) op hun plek liggen; dan vagen de gaten, de lijn en "nog" in en komen je hartjes terug (tl-in) */
.tl-shuf { position: fixed; inset: 0; z-index: 50; overflow: hidden; pointer-events: none; }
.tl-sc { position: absolute; transform-style: preserve-3d; will-change: transform; }
.tl-sc > div { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
.tl-sf > * { width: 100% !important; height: 100% !important; margin: 0 !important; transform: none !important; animation: none !important; box-shadow: var(--shadow-pop); }
.tl-sb { transform: rotateY(180deg); border-radius: 15px; border: 5px solid var(--tl-brim); background-color: var(--tl-back); background-image: var(--tl-lattice);
  box-shadow: inset 0 0 0 3px var(--tl-back), inset 0 0 0 4px var(--tl-bline), 0 0 0 1px var(--tl-edge), 0 1px 0 rgba(0, 0, 0, 0.35), 0 6px 14px -8px rgba(0, 0, 0, 0.5); }
.tl-sg { position: absolute; margin: 0 !important; }
.tl-sf .tl-deal::before { display: none; }
.tl-pre .tl-handin > *, .tl-pre .tl-cue, .tl-pre .tl-strip { visibility: hidden; }
.tl-in .tl-slot, .tl-in .tl-strip::before, .tl-in .tl-left, .tl-in .tl-cue { animation: tl-fin 0.3s ease-out both; }
@keyframes tl-fin { from { opacity: 0; } }
.tl-in .tl-heart > span { animation: tl-hpop 0.4s cubic-bezier(0.2, 0.9, 0.3, 1.5) both; }
.tl-in .tl-heart:nth-child(2) > span { animation-delay: 0.07s; }
.tl-in .tl-heart:nth-child(3) > span { animation-delay: 0.14s; }
@keyframes tl-hpop { from { transform: scale(0.3); opacity: 0.3; } }
.tl-cue { margin: 0; text-align: center; font-size: 0.8rem; color: var(--muted); }
.tl-cue.gone { visibility: hidden; }
.tl-msg { display: grid; place-items: center; gap: 0.75rem; min-height: 12.2rem; text-align: center; color: var(--muted); }

/* de tafel: je tijdlijn, horizontaal, met een + tussen elke twee kaarten; de lijn loopt door de kleuren van de tijd */
.tl-tablewrap { position: relative; margin: 0.35rem -1rem 0; }
.tl-ends { display: flex; justify-content: space-between; padding: 0 1rem; font-size: 0.68rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); }
.tl-row { overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: thin; padding: 2.1rem 0 0.7rem; }   /* boven de kaarten: ruimte voor de zwevende melding */
/* met een muis sleep je de tafel zelf heen en weer (een vinger scrolt hem al vanzelf) */
@media (hover: hover) and (pointer: fine) { .tl-row { cursor: grab; } }
.tl-row.tl-pan { cursor: grabbing; user-select: none; -webkit-user-select: none; }
.tl-row.tl-pan .tl-slot { pointer-events: none; }
.tl-strip { position: relative; display: flex; align-items: center; width: max-content; padding: 0 1rem; }
.tl-strip::before { content: ""; position: absolute; left: 1rem; right: 1rem; top: 50%; height: 3px; margin-top: -1.5px; border-radius: 2px; background: var(--tl-era); opacity: 0.55; }
.tl-c { position: relative; z-index: 1; flex: none; display: flex; flex-direction: column; gap: 0.35rem; width: 7.6rem; height: var(--tl-ch); padding: 0.6rem 0.65rem 0.65rem;
  background: var(--tl-sheen), var(--tl-paper); border: 1px solid var(--tl-edge); border-radius: 12px; box-shadow: 0 6px 14px -9px rgba(0, 0, 0, 0.55); }
.tl-c .tl-y { font-size: 1.45rem; font-weight: 800; line-height: 1.05; font-variant-numeric: tabular-nums; padding-right: 1.3rem; }
.tl-c .tl-y small { display: block; margin-top: 0.1rem; font-size: 0.66rem; font-weight: 700; color: var(--muted); }
.tl-c .tl-s { position: absolute; top: 0.45rem; right: 0.45rem; font-size: 1.05rem; line-height: 1; }
/* lange woorden (gezondheidsredenen) breken af in plaats van van de kaart te vallen */
.tl-c .tl-t { font-size: 0.78rem; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 8; -webkit-box-orient: vertical; overflow: hidden;
  overflow-wrap: anywhere; hyphens: auto; }
.tl-c.tl-bad .tl-y { color: var(--red-text); }
.tl-c.tl-bad:not(.tl-ill) { background: var(--tl-bad); }
.tl-c.tl-bad:not(.tl-ill) .tl-y { color: var(--tl-badtxt); }
.tl-c.tl-bad .tl-s { visibility: hidden; }
.tl-c .tl-x, .tl-c .tl-v { position: absolute; top: 0.32rem; right: 0.32rem; z-index: 2; display: grid; place-items: center; width: 1.4rem; height: 1.4rem;
  border-radius: 50%; font-size: 0.78rem; font-weight: 900; color: #fff; }
.tl-c .tl-x { background: var(--red); }
.tl-c .tl-v { background: var(--green); animation: tl-v 1.2s ease-out both; }
@keyframes tl-v { 0% { transform: scale(0); } 20% { transform: scale(1.25); } 35%, 75% { transform: none; opacity: 1; } 100% { transform: scale(0.6); opacity: 0; } }
.tl-slot { position: relative; z-index: 1; flex: none; display: grid; place-items: center; width: 2.6rem; height: var(--tl-ch); margin: 0; padding: 0; color: var(--muted);
  background: transparent; border: 0; border-radius: 12px; cursor: pointer; transition: width 0.18s ease, background-color 0.18s ease; }
.tl-slot::before { content: "+"; display: grid; place-items: center; width: 1.8rem; height: 1.8rem; border-radius: 50%; background: var(--bg);
  border: 1.5px dashed color-mix(in srgb, var(--muted) 75%, transparent); font-size: 1.15rem; font-weight: 700; line-height: 1; color: var(--muted); }
.tl-slot:hover, .tl-slot:focus-visible { filter: none; outline: none; background: color-mix(in srgb, var(--accent) 10%, transparent); }
.tl-slot:hover::before, .tl-slot:focus-visible::before, .tl-slot.tl-open::before { background: var(--accent); color: var(--on-accent); border: 1.5px solid var(--accent); }
.tl-slot.tl-open { width: 7.9rem; background: color-mix(in srgb, var(--accent) 12%, transparent); }
.tl-busy .tl-slot { pointer-events: none; }
/* omdraaien, goed en fout */
.tl-c.tl-reveal { animation: tl-flip 0.5s cubic-bezier(0.3, 0.7, 0.3, 1) both; }
@keyframes tl-flip { 0% { transform: perspective(700px) rotateY(88deg); } 65% { transform: perspective(700px) rotateY(-10deg); } 100% { transform: none; } }
.tl-c.tl-reveal.tl-good { animation: tl-flip 0.5s cubic-bezier(0.3, 0.7, 0.3, 1) both, tl-glow 1.4s ease-out 0.2s both; }
@keyframes tl-glow { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--green) 60%, transparent); } 35% { box-shadow: 0 0 0 7px color-mix(in srgb, var(--green) 28%, transparent); }
  100% { box-shadow: 0 6px 14px -9px rgba(0, 0, 0, 0.55); } }
.tl-c.tl-reveal.tl-good .tl-y { animation: tl-goody 1.4s ease-out both; }
@keyframes tl-goody { 0%, 40% { color: var(--green-text); } 100% { color: var(--fg); } }
.tl-c.tl-reveal.tl-bad { animation: tl-flip 0.5s cubic-bezier(0.3, 0.7, 0.3, 1) both, tl-shake 0.5s ease-in-out 0.5s both; }
@keyframes tl-shake { 15%, 85% { transform: translateX(-3px); } 30%, 70% { transform: translateX(6px); } 50% { transform: translateX(-7px); } }
.tl-fly { position: fixed; z-index: 50; margin: 0; pointer-events: none; transform-origin: 0 0; }
/* de melding zweeft boven de kaart die je net legde en gaat mee als hij verschuift */
.tl-float { position: absolute; left: 50%; bottom: calc(100% + 0.2rem); z-index: 6; white-space: nowrap; font-size: 1rem; font-weight: 900; line-height: 1;
  pointer-events: none; text-shadow: 0 0 6px var(--bg), 0 0 3px var(--bg), 0 0 2px var(--bg); transform: translateX(-50%); animation: tl-float 1.25s ease-out both; }
.tl-float.good { color: var(--green-text); font-size: 1.2rem; }
.tl-float.bad { color: var(--red-text); }
.tl-float.hot { color: var(--flame); }
@keyframes tl-float { 0% { opacity: 0; transform: translate(-50%, 0.6rem) scale(0.85); } 18% { opacity: 1; transform: translate(-50%, 0) scale(1.08); }
  70% { opacity: 1; transform: translate(-50%, -0.35rem) scale(1); } 100% { opacity: 0; transform: translate(-50%, -0.9rem); } }
/* klaar: de uitslag op de plek van je hand */
.tl-end { display: flex; flex-direction: column; align-items: stretch; margin: 0.1rem 0 0.4rem; padding: 0.8rem 0.8rem 0.9rem; text-align: center;
  background: var(--card); border: 1px solid var(--border); border-radius: 16px; box-shadow: var(--shadow-pop); }
.tl-end-top { display: flex; align-items: center; justify-content: center; gap: 0.75rem; }
.tl-end-top > span:last-child { display: flex; flex-direction: column; align-items: flex-start; gap: 0.05rem; text-align: left; }
.tl-end-n { font-size: 3rem; font-weight: 800; line-height: 1; font-variant-numeric: tabular-nums; }
.tl-end-l { font-size: 0.95rem; color: var(--muted); }
.tl-end-all { margin-bottom: 0.3rem; }
.tl-end .tl-achv:not(:empty) { margin: 0.65rem 0 0.15rem; text-align: left; }   /* 🃏 db/240: het prestatie-kaartje (Kroniekschrijver) onder je getal */
.tl-end-rec { font-weight: 800; color: var(--gold-text); }
.tl-end-rec.old { color: var(--muted); font-weight: 600; }
.tl-end-rec.wait { visibility: hidden; }
.tl-end-acts { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.5rem; margin-top: 0.7rem; }
.tl-end-acts button { display: inline-flex; align-items: center; justify-content: center; gap: 0.45rem; }
.tl-end-acts svg { width: 1rem; height: 1rem; }

/* ═══ 23/11: de reeks in treden, momenten die meegroeien, en je team deze week (mockup https://claude.ai/artifact/Y9tR8rKK9Umx3RDQq8z9vw) ═══
   De treden = die van de streak-vlam van de daily (.flm s1–s6 in style.css): 3 brons · 5 zilver · 10 goud · 15 platina · 20 diamant ·
   30 obsidiaan. --st = de kleur van de trede: pil, melding, gloed om de kaart, vonken, en ook het getal goed (dat kleurt naar zijn eigen
   trede, zijn "dan is dat de benchmark van: oh die kleur is super goed"). */
:is(.tl-streak, .tl-float, .tl-c, .tl-fxl, .tl-pulse, .tl-score b, .tl-end-n)[data-t="1"] { --st: var(--achv-bronze); }
:is(.tl-streak, .tl-float, .tl-c, .tl-fxl, .tl-pulse, .tl-score b, .tl-end-n)[data-t="2"] { --st: var(--achv-silver); }
:is(.tl-streak, .tl-float, .tl-c, .tl-fxl, .tl-pulse, .tl-score b, .tl-end-n)[data-t="3"] { --st: var(--achv-gold); }
:is(.tl-streak, .tl-float, .tl-c, .tl-fxl, .tl-pulse, .tl-score b, .tl-end-n)[data-t="4"] { --st: var(--achv-plat); }
:is(.tl-streak, .tl-float, .tl-c, .tl-fxl, .tl-pulse, .tl-score b, .tl-end-n)[data-t="5"] { --st: var(--achv-diamond); }
:is(.tl-streak, .tl-float, .tl-c, .tl-fxl, .tl-pulse, .tl-score b, .tl-end-n)[data-t="6"] { --st: var(--achv-obsidian); }
.tl-score b[data-t], .tl-end-n[data-t] { color: var(--st); }
.tl-float.good:not([data-t="0"]) { color: var(--st); }   /* in een reeks (vanaf 3) ook de gewone +1 */
.tl-float.hot { display: inline-flex; align-items: center; gap: 0.2rem; color: var(--st, var(--flame)); text-shadow: none;
  filter: drop-shadow(0 0 2px var(--bg)) drop-shadow(0 0 4px var(--bg)); animation: tl-hot 1.7s cubic-bezier(0.2, 0.9, 0.3, 1) both; }
.tl-float.hot .flm { font-size: 0.8em; }   /* de vlam uit de balk naast de tekst, in de kleur van de trede */
.tl-float.hot[data-t="1"] { font-size: 1.1rem; }
.tl-float.hot[data-t="2"] { font-size: 1.15rem; }
.tl-float.hot[data-t="3"] { font-size: 1.22rem; }
.tl-float.hot[data-t="4"] { font-size: 1.28rem; }
.tl-float.hot[data-t="5"] { font-size: 1.34rem; }
.tl-float.hot[data-t="6"] { font-size: 1.4rem; filter: drop-shadow(0 0 2px var(--bg)) drop-shadow(0 0 7px color-mix(in srgb, var(--st) 70%, transparent)); }
@keyframes tl-hot { 0% { opacity: 0; transform: translate(-50%, 0.8rem) scale(0.55); } 14% { opacity: 1; transform: translate(-50%, 0) scale(1.25); }
  28%, 78% { opacity: 1; transform: translate(-50%, 0) scale(1); } 100% { opacity: 0; transform: translate(-50%, -0.4rem) scale(1); } }
/* vanaf zilver een lichtstreep over de letters (het vlammetje erbuiten, anders wordt hij doorzichtig); bij obsidiaan golven de letters */
.tl-float.hot:is([data-t="2"], [data-t="3"], [data-t="4"], [data-t="5"]) b {
  background: linear-gradient(100deg, var(--st) 0 36%, #fff 50%, var(--st) 64% 100%); background-size: 280% 100%; background-position: 100% 0;
  -webkit-background-clip: text; background-clip: text; color: transparent; animation: tl-shine 0.9s ease-in-out 0.3s both; }
@keyframes tl-shine { to { background-position: 0 0; } }
.tl-float.hot[data-t="6"] b span { display: inline-block; white-space: pre; animation: tl-wave 0.7s ease-in-out calc(0.25s + var(--i) * 45ms) both; }
@keyframes tl-wave { 0%, 100% { transform: none; } 40% { transform: translateY(-0.4em) scale(1.15); } 70% { transform: translateY(0.08em); } }
.tl-c.tl-reveal.tl-good:not([data-t="0"])[data-t] { animation: tl-flip 0.5s cubic-bezier(0.3, 0.7, 0.3, 1) both, tl-glowt 1.4s ease-out 0.2s both; }
@keyframes tl-glowt { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--st) 70%, transparent); }
  35% { box-shadow: 0 0 0 7px color-mix(in srgb, var(--st) 32%, transparent), 0 0 26px 4px color-mix(in srgb, var(--st) 40%, transparent); }
  100% { box-shadow: 0 6px 14px -9px rgba(0, 0, 0, 0.55); } }
/* de pil: een nieuwe trede schiet één keer op met een ring (vanaf diamant schokt hij), elke kaart ertussen flakkert de vlam; vanaf 30
   een vaste violette gloed (geen puls) */
.tl-streak.tl-lvl { animation: tl-lvl-ring 0.9s ease-out both; }
.tl-streak.tl-lvl:is([data-t="5"], [data-t="6"]) { animation: tl-lvl-ring 0.9s ease-out both, tl-jolt 0.5s ease-in-out both; }
.tl-streak.tl-lvl .flm > :first-child { animation: tl-lvl 0.9s cubic-bezier(0.2, 0.9, 0.3, 1.4) both; }
.tl-streak.tl-tick .flm > :first-child { animation: tl-tick 0.4s ease-out both; }
.tl-streak.tl-aura { box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--st) 55%, transparent), 0 0 14px 1px color-mix(in srgb, var(--st) 40%, transparent); }
@keyframes tl-lvl { 0% { transform: scale(1); } 28% { transform: scale(1.55); } 100% { transform: scale(1); } }
@keyframes tl-lvl-ring { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--st) 60%, transparent); } 100% { box-shadow: 0 0 0 0.7rem transparent; } }
@keyframes tl-jolt { 15%, 55% { transform: translateX(-3px) rotate(-3deg); } 35%, 75% { transform: translateX(3px) rotate(3deg); } }
@keyframes tl-tick { 40% { transform: scale(1.25); } }
/* na een goede kaart tekent het spel na 650 ms opnieuw (de volgende kaart): --el = hoe lang het moment al loopt, zodat de animaties
   doorlopen in plaats van opnieuw te beginnen of weg te vallen */
.tl-c.tl-reveal, .tl-c.tl-reveal .tl-y, .tl-c .tl-v, .tl-float, .tl-streak.tl-lvl, .tl-streak.tl-lvl .flm > :first-child { animation-delay: calc(0s - var(--el, 0ms)); }
.tl-c.tl-reveal.tl-good { animation-delay: calc(0s - var(--el, 0ms)), calc(0.2s - var(--el, 0ms)); }
.tl-c.tl-reveal.tl-good:not([data-t="0"])[data-t] { animation-delay: calc(0s - var(--el, 0ms)), calc(0.2s - var(--el, 0ms)); }
.tl-streak.tl-lvl:is([data-t="5"], [data-t="6"]) { animation-delay: calc(0s - var(--el, 0ms)), calc(0s - var(--el, 0ms)); }
.tl-float.hot:is([data-t="2"], [data-t="3"], [data-t="4"], [data-t="5"]) b { animation-delay: calc(0.3s - var(--el, 0ms)); }
.tl-float.hot[data-t="6"] b span { animation-delay: calc(0.25s + var(--i) * 45ms - var(--el, 0ms)); }
.tl-float.hot, .tl-c.tl-reveal.tl-good .tl-y { animation-delay: calc(0s - var(--el, 0ms)); }
.tl-pulse { animation-delay: calc(0.2s - var(--el, 0ms)); }
/* de effectlaag: over het hele scherm (fixed), zodat de tafel (overflow-x) de vonken niet afknipt; weg na 1,8 s (met belletjes 3,6 s) */
.tl-fxl { position: fixed; inset: 0; z-index: 60; overflow: hidden; pointer-events: none; }
.tl-spk { position: absolute; width: var(--s); height: var(--s); margin: calc(var(--s) / -2) 0 0 calc(var(--s) / -2); border-radius: 50%;
  background: radial-gradient(circle, #fff 0 14%, var(--st) 38%, color-mix(in srgb, var(--st) 0%, transparent) 72%);
  box-shadow: 0 0 9px 2px color-mix(in srgb, var(--st) 55%, transparent); animation: tl-spk var(--du) cubic-bezier(0.15, 0.7, 0.3, 1) var(--dl) both; }
.tl-spk.st { border-radius: 0; box-shadow: none; background: linear-gradient(#fff, var(--st));
  clip-path: polygon(50% 0, 60% 40%, 100% 50%, 60% 60%, 50% 100%, 40% 60%, 0 50%, 40% 40%); }
@keyframes tl-spk { 0% { opacity: 1; transform: translateY(0) rotate(var(--a)) translateX(0) scale(0.4); }
  12% { transform: translateY(0) rotate(var(--a)) translateX(calc(var(--d) * 0.25)) scale(1.15); } 65% { opacity: 1; }
  100% { opacity: 0; transform: translateY(var(--g)) rotate(var(--a)) translateX(var(--d)) scale(0.3); } }
.tl-ring { position: absolute; width: 9rem; height: 9rem; margin: -4.5rem 0 0 -4.5rem; border-radius: 50%;
  box-shadow: 0 0 0 3px var(--st), 0 0 18px 2px color-mix(in srgb, var(--st) 60%, transparent); animation: tl-ring 0.8s ease-out var(--dl, 0s) both; }
@keyframes tl-ring { from { opacity: 0.95; transform: scale(0.25); } to { opacity: 0; transform: scale(1.35); } }
/* obsidiaan (30): het scherm licht één tel op in de kleur van de trede, vanuit de kaart */
.tl-vig { position: absolute; inset: 0; animation: tl-vig 1.5s ease-out both;
  background: radial-gradient(circle at var(--x) var(--y), color-mix(in srgb, var(--st) 45%, transparent) 0, color-mix(in srgb, var(--st) 16%, transparent) 40%,
    color-mix(in srgb, var(--st) 6%, transparent) 100%); }
@keyframes tl-vig { 0% { opacity: 0; } 16% { opacity: 1; } 100% { opacity: 0; } }
/* na 30, elke 5: emoji stijgen op als belletjes (buiten = omhoog, binnen = wiegen); geen tekst, dus niets te vertalen */
.tl-bub { position: absolute; z-index: 2; margin-left: calc(var(--fs) / -2); font-size: var(--fs); line-height: 1;
  filter: drop-shadow(0 0 6px color-mix(in srgb, var(--st) 55%, transparent)); animation: tl-bub-up var(--du) cubic-bezier(0.3, 0.6, 0.5, 1) var(--dl) both; }
.tl-bub > i { display: block; font-style: normal; animation: tl-bub-sway var(--sw) ease-in-out var(--dl) infinite alternate; }
@keyframes tl-bub-up { 0% { opacity: 0; transform: translateY(0) scale(0.3); } 12% { opacity: 1; transform: translateY(-1rem) scale(1.1); }
  22% { transform: translateY(calc(var(--h) * 0.2)) scale(1); } 72% { opacity: 1; } 100% { opacity: 0; transform: translateY(var(--h)) scale(0.85); } }
@keyframes tl-bub-sway { from { transform: translateX(calc(var(--x) * -1)) rotate(-9deg); } to { transform: translateX(var(--x)) rotate(9deg); } }
/* vanaf goud een lichtpuls vanaf de kaart over de tijdlijn (in de strip, achter de kaarten) */
.tl-pulse { position: absolute; top: 50%; z-index: 0; width: var(--w); height: 6px; margin: -3px 0 0 calc(var(--w) / -2); border-radius: 3px; pointer-events: none;
  background: linear-gradient(90deg, transparent, var(--st) 25%, #fff 50%, var(--st) 75%, transparent);
  box-shadow: 0 0 12px 2px color-mix(in srgb, var(--st) 50%, transparent); animation: tl-pulse 1s ease-out 0.2s both; }
@keyframes tl-pulse { 0% { opacity: 1; transform: scaleX(0.05); } 60% { opacity: 1; } 100% { opacity: 0; transform: scaleX(1); } }

/* je team deze week (db/233): de rijen van het 🏆-bord (.lb-row uit style.css), iets compacter; zonder team jij en de bots */
.tl-tb { margin-top: 0.7rem; padding-top: 0.65rem; border-top: 1px solid var(--border); text-align: left; }
.tl-tb-wait { min-height: 7rem; }
.tl-tb-head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.4rem; }
.tl-tb-head .lb-poolpick-wrap, .tl-tb-head .lb-poolpick-nm, .tl-tb-team { min-width: 0; font-size: 0.92rem; font-weight: 700; }
.tl-tb-wk { flex: none; font-size: 0.75rem; font-weight: 600; color: var(--muted); }
.tl-tb .lb-table { gap: 3px; }
.tl-tb .lb-row { grid-template-columns: 1.7rem minmax(0, 1fr) auto; gap: 0.5rem; padding: 0.32rem 0.55rem; font-size: 0.92rem; }
.tl-tb .lb-row .lb-val { min-width: 2.2rem; justify-content: flex-end; }
.tl-tb .lb-tag.lb-bot { color: var(--muted); }
.tl-tb-gap { text-align: center; font-size: 0.8rem; line-height: 0.9; letter-spacing: 0.25em; color: var(--muted); }
.tl-tb-cap { margin: 0.45rem 0 0; font-size: 0.78rem; color: var(--muted); text-align: center; }
.tl-tb .lb-row.tl-up { position: relative; z-index: 1; animation: tl-up 1.5s ease-out 0.55s both; }
@keyframes tl-up { 0% { box-shadow: inset 0 0 0 2px var(--accent); } 100% { box-shadow: inset 0 0 0 2px transparent; } }

/* Wie haal je in? (db/238, 24/11): het chipje naast je score met wie je hierna inhaalt. Haal je hem in, dan schiet hij omhoog weg en
   schuift de volgende eronder vandaan; bovenaan 👑. Staat het chipje er, dan valt het woordje "goed" weg (het getal blijft). */
/* De balk is een container: op een smalle telefoon (390 heeft 335 px binnenin, 375 maar 320) past de naam er niet bij, dan blijven
   het gezicht en het getal over. Wie geen flair heeft, krijgt dan de eerste letter in een rondje; met naam is dat rondje niet nodig. */
.tl-hud { container: tl-hud / inline-size; }
.tl-nextw { display: inline-grid; min-width: 0; }
.tl-nextw > * { grid-area: 1 / 1; }
.tl-next { --nx: var(--border); display: inline-flex; align-items: center; gap: 0.28rem; min-width: 0; max-width: 7.4rem; height: 1.9rem;
  padding: 0 0.6rem 0 0.3rem; border: 1px solid var(--nx); border-radius: 999px; background: var(--card-soft); color: var(--fg);
  font: inherit; font-size: 0.8rem; font-weight: 700; line-height: 1; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.tl-next:hover { border-color: var(--muted); }
.tl-next:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.tl-next-f { flex: none; display: grid; place-items: center; width: 1.3rem; height: 1.3rem; font-size: 1.05rem; line-height: 1; }
/* zonder flair: de eerste letter in een rondje */
.tl-next-f.ini { border-radius: 50%; background: color-mix(in srgb, var(--fg) 14%, transparent); font-size: 0.68rem; font-weight: 800; color: var(--muted); }
.tl-next-f.ini.named { display: none; }
@container tl-hud (max-width: 20.5rem) { .tl-next-n { display: none; } .tl-next-f.ini.named { display: grid; }
  /* "jij" is kort genoeg: die blijft staan, zonder letter (anders stond er "J" voor jezelf) */
  .tl-next.self .tl-next-n { display: block; } .tl-next.self .tl-next-f.ini.named { display: none; } }
/* sinds ↻ naast de hartjes staat: met de 🔥-pil erbij past de naam pas vanaf ±23rem (anders bleef er van "Jake" alleen "." over) */
@container tl-hud (max-width: 23rem) { .tl-stand:has(.tl-streak) .tl-next:not(.self) .tl-next-n { display: none; }
  .tl-stand:has(.tl-streak) .tl-next-f.ini.named { display: grid; } .tl-stand:has(.tl-streak) .tl-next.self .tl-next-f.ini.named { display: none; } }
/* en op een smalle telefoon (360) iets kleinere hartjes en kortere tussenruimtes, anders valt het getal uit het chipje */
@container tl-hud (max-width: 20.5rem) { .tl-heart { width: 1.9rem; height: 1.9rem; font-size: 1.55rem; } .tl-heart img { width: 2.2rem; height: 2.2rem; }
  .tl-hl { gap: 0.3rem; } .tl-stand { gap: 0.45rem; } }
.tl-next-n { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; color: var(--muted);
  line-height: 1.3; }   /* met de 1 van .tl-next knipte overflow de staartjes af: "jij" las als "ııı" (26/11) */
.tl-next b { flex: none; font-weight: 800; font-variant-numeric: tabular-nums; }
/* twee (of meer) op hetzelfde getal: de flairs schuiven over elkaar */
.tl-next-f + .tl-next-f { margin-left: -0.55rem; }
/* jij zelf (je beste van deze week) en je record: in jouw kleur */
.tl-next.self { --nx: color-mix(in srgb, var(--accent) 55%, transparent); }
.tl-next.self .tl-next-n { color: var(--accent); }
/* gelijk: nog één kaart en je staat erboven */
.tl-next.eq { --nx: var(--accent); animation: tl-next-eq 1.1s ease-in-out infinite; }
@keyframes tl-next-eq { 50% { box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 30%, transparent); } }
/* bovenaan */
.tl-next.top { --nx: color-mix(in srgb, #f4c430 60%, transparent); background: color-mix(in srgb, #f4c430 16%, var(--card-soft)); padding: 0 0.45rem; }
/* het inhalen */
.tl-next.in { animation: tl-next-in 0.5s cubic-bezier(0.2, 0.9, 0.3, 1.35) both; }
.tl-next.out { z-index: 1; pointer-events: none; animation: tl-next-out 0.5s cubic-bezier(0.5, 0, 0.75, 0) forwards; }
@keyframes tl-next-in { from { opacity: 0; transform: translateY(85%) scale(0.85); } to { opacity: 1; transform: none; } }
@keyframes tl-next-out { 0% { opacity: 1; transform: none; } 30% { opacity: 1; transform: translateY(-10%) scale(1.06); }
  100% { opacity: 0; transform: translateY(-140%) scale(0.8); } }
@media (prefers-reduced-motion: reduce) { .tl-next.in, .tl-next.out, .tl-next.eq { animation: none; } .tl-next.out { display: none; } }

/* het weekbord als pop-up: de rijen van het eindscherm; jouw rij telt live mee met een stipje */
.tl-wkpop .modal-header h2 { flex: 1; min-width: 0; display: flex; align-items: center; }   /* niet krimpen tot de inhoud: dan kapt de teamkiezer zijn naam af */
.tl-wkpop-sub { margin: 0 0 0.45rem; font-size: 0.75rem; font-weight: 600; color: var(--muted); }
.tl-wkpop .modal-body { gap: 0; }
/* ↻ halverwege een run: de vraag, in de vorm van de pop-ups van Duels (rondje met het teken, kop, één regel, twee knoppen) */
.modal-card.tl-ask { max-width: 20rem; display: flex; flex-direction: column; align-items: center; gap: 0.55rem; padding: 1.3rem 1.1rem 1.1rem; text-align: center; outline: none; }
.tl-ask-ico { display: grid; place-items: center; width: 3.2rem; height: 3.2rem; border-radius: 50%; color: var(--tl);
  background: color-mix(in srgb, var(--tl) 15%, transparent); }
.tl-ask-ico svg { width: 1.75rem; height: 1.75rem; }
.tl-ask h2 { margin: 0.1rem 0 0; font-size: 1.2rem; line-height: 1.2; text-wrap: balance; }
.tl-ask p { margin: 0; font-size: 0.9rem; color: var(--muted); }
.tl-ask-acts { align-self: stretch; display: flex; gap: 0.5rem; margin-top: 0.45rem; }
.tl-ask-acts button { flex: 1; min-width: 0; padding: 0.65rem 0.6rem; }
.tl-ask-acts .tl-ask-no { color: var(--fg); background: var(--card-soft); box-shadow: inset 0 0 0 1px var(--border); }
.lb-live { display: inline-block; width: 0.42rem; height: 0.42rem; margin-left: 0.35rem; border-radius: 50%; background: #2f9e6f; vertical-align: 0.12em;
  animation: lb-live 1.4s ease-in-out infinite; }
@keyframes lb-live { 50% { opacity: 0.35; } }
@media (prefers-reduced-motion: reduce) { .lb-live { animation: none; } }

@media (prefers-reduced-motion: reduce) {
  .tl-c.tl-reveal, .tl-c.tl-reveal .tl-y, .tl-card.tl-deal, .tl-bump, .tl-float, .tl-c .tl-v, .tl-back.tl-shift { animation: none !important; }
  .tl-card.tl-deal::before { display: none; }
  .tl-slot { transition: none; }
  .tl-streak.tl-lvl, .tl-streak.tl-lvl .flm > :first-child, .tl-streak.tl-tick .flm > :first-child, .tl-float.hot b, .tl-float.hot b span,
  .tl-tb .lb-row.tl-up { animation: none !important; }
  .tl-float.hot b { color: var(--st); background: none; }
  .tl-fxl, .tl-pulse { display: none; }
}

/* 📱 Dwars (26/11, zijn "laten we de app ook goed maken voor landscape modus, vooral bij timelines vinden mensen dat fijn"; mockup
   https://claude.ai/artifact/E2vXQtRXkj2D6WPAEZqtjw, zijn keuze "balk naast de kop"). Rechtop begon de tafel op een telefoon dwars pas op
   394 px (scherm 350): je zag je kaart, maar niet waar hij heen moest. Nu: de balk (hartjes, ↻, stand) naast de kop, je hand links, de
   tafel rechts, alles in één scherm; je sleept naar rechts (pick() opent pas een gat als je vinger boven de tafel is).
   #modal-tl en .tl-game doen niet mee (display: contents), zodat kop, balk, hand en tafel één raster van <main> zijn. Algemene regels
   (breder <main>, geen "Inloggen" naast het poppetje) staan in style.css. */
@media (orientation: landscape) and (max-height: 540px) {
  :root { --tl-ch: clamp(8.5rem, 100dvh - 8.2rem, 13.5rem); --tl-hh: clamp(9rem, 100dvh - 5.4rem, 16rem); }
  [data-tlhome] main { display: grid; grid-template-columns: 17.2rem minmax(0, 1fr) 20rem; grid-template-rows: auto 1fr;
    grid-template-areas: "kop kop hud" "hand table table"; column-gap: 0.9rem; align-items: start; min-height: 100dvh; box-sizing: border-box; }
  [data-tlhome] main > #mode-tabs { grid-area: kop; align-self: center; margin-bottom: 0.35rem; }
  #modal-tl.tl-page, .tl-game { display: contents; }
  .tl-hud { grid-area: hud; align-self: center; margin-bottom: 0.35rem; }
  .tl-hand { grid-area: hand; padding: 0.25rem 1.45rem 0.45rem 0; justify-items: end; }
  .tl-handin { width: 13.4rem; }
  .tl-end { grid-area: hand; margin-top: 0.1rem; }
  .tl-tablewrap { grid-area: table; margin: 0 -1rem 0 0; }
  .tl-msg { grid-column: 1 / -1; }
  /* het zinnetje bij je eerste kaart: rechtsonder in de (dan nog lege) tafel, niet onder je hand */
  .tl-cue { grid-area: table; z-index: 3; align-self: end; justify-self: end; max-width: 15rem; margin: 0 0 1.6rem; text-align: right; line-height: 1.3;
    text-wrap: balance; }
  .tl-cue.gone { display: none; }
  /* de tafel begint midden in het scherm: kaarten die er links half af vallen, vervagen in plaats van af te breken */
  .tl-row { -webkit-mask-image: linear-gradient(90deg, transparent, #000 1.4rem); mask-image: linear-gradient(90deg, transparent, #000 1.4rem); }
  .tl-ends { padding-left: 0.6rem; }
  /* klaar, in de smalle kolom: eerst het getal en de knoppen, dan het bord (dat mag onder de vouw) */
  .tl-end-acts { order: 1; margin-top: 0.55rem; flex-wrap: nowrap; }
  .tl-end .tl-tb { order: 2; }
  /* 🃏 bot | Jaardle (28/11): in de smalle kolom onder elkaar, onder het bord */
  .tl-end > .ew { order: 3; grid-template-columns: minmax(0, 1fr); gap: 0.85rem; margin-top: 0.75rem; }
  .tl-end > .ew .ew-bot:not(:hover) { transform: rotate(-1deg); }   /* een brede kaart draait verder uit: minder scheef */
  .tl-end > .ew .ew-jl:not(:hover) { transform: rotate(1deg); }
  .tl-end-acts .tl-share { flex: none; }
  .tl-end-acts .tl-again { flex: 1 1 auto; min-width: 0; white-space: nowrap; }
}
/* een lage tafel: minder regels, zodat er geen halve regel onderaan blijft hangen (8 regels + "v.Chr." vragen ±193 px kaart = 324 px scherm) */
@media (orientation: landscape) and (max-height: 330px) { .tl-c .tl-t { -webkit-line-clamp: 7; } }
@media (orientation: landscape) and (max-height: 305px) { .tl-c .tl-t { -webkit-line-clamp: 6; } }

/* ═══ 📅 Timeline van de dag (db/241, 26/11; mockup https://claude.ai/artifact/43V5YmSTLSKMFu29VZXheg) ═══
   De kop wordt die van Jaardle: het schuifje (📅 | 🎲, .mode-seg + .tab uit style.css) rechts in #kop-tl, op de plek van 🔈 (die staat nu in
   ⚙️). Eigen data-tlmode, zodat game.js (els.tabs, de klik naar switchMode) er niets mee doet. In de daily staan in de balk 7 vakjes in
   plaats van hartjes: dezelfde 🟩🟥 als in je deelbericht. */
.tl-seg:has(.tab[data-tlmode="free"][aria-selected="true"])::before { transform: translateX(36px); }
.tl-pips { display: flex; gap: 0.22rem; }
.tl-pip { display: block; width: 1.05rem; height: 1.05rem; box-sizing: border-box; border-radius: 4px; border: 2px solid var(--border); }
.tl-pip.cur { border-color: var(--tl); box-shadow: 0 0 0 2px color-mix(in srgb, var(--tl) 28%, transparent); }
.tl-pip.ok { background: var(--green); border-color: var(--green); }
.tl-pip.bad { background: var(--red); border-color: var(--red); }
.tl-pip.pop { animation: tl-pip 0.45s cubic-bezier(0.2, 0.9, 0.3, 1.5) both; }
@keyframes tl-pip { from { transform: scale(0.4); } to { transform: none; } }
/* klaar: 5/7 met je rijtje ernaast (7/7 in goud), je streak, het bord van vandaag (ieders rijtje), Deel en 🎲 Nieuw spel */
.tl-end-n small { font-size: 0.42em; font-weight: 700; color: var(--muted); letter-spacing: 0.02em; }
.tl-end-n.tl-perfect { color: var(--achv-gold); }
.tl-end .tl-pips { margin-top: 0.35rem; }
.tl-end .tl-pip { width: 1.2rem; height: 1.2rem; border-radius: 5px; }
.tl-end-streak { margin-top: 0.5rem; }
.tl-end-streak .streak-line { margin: 0; }
.tl-mini { display: inline-flex; gap: 2px; margin-right: 0.5rem; }
.tl-mini i { display: block; width: 7px; height: 7px; border-radius: 2px; background: var(--red); }
.tl-mini i.ok { background: var(--green); }
.tl-tofree > span { margin-right: 0.1rem; }
/* 7/7 (rapport 1 #6, zijn "6 ok"): goud in plaats van groen, in je vakjes en in ieders rijtje op het bord; het getal is al goud (.tl-perfect) */
.tl-pips.tl-gold .tl-pip.ok { background: var(--achv-gold); border-color: var(--achv-gold); }
.tl-mini.tl-gold i.ok { background: var(--achv-gold); }
/* 🌍 iedereen vandaag (26/11, zijn "hier moet ook een line op met hoeveel spelers gespeeld hebben met average scores"), zoals in de recap van Jaardle */
.tl-end-all { margin: 0.45rem 0 0; font-size: 0.85rem; font-weight: 600; color: var(--muted); }
@media (prefers-reduced-motion: reduce) { .tl-pip.pop { animation: none; } }

/* ═══ 5/12: de ereronde. Na een run wordt je lijn als waaier uitgedeeld en telt je score mee op; bij elke trede springt de kleur (de vonken van
   de reeks, .tl-fxl), over je record heen komt de 🏆. Geen nieuwe woorden. Swipen over de waaier tilt de kaart onder je vinger op. ═══ */
.tl-end-nw { position: relative; display: inline-flex; align-items: flex-start; }
.tl-lapend .tl-end-n { display: inline-block; text-align: right; }   /* min-width = het eindgetal: tijdens het optellen verspringt er niets */
.tl-end-n.tl-tick { animation: tl-ntick 0.16s ease-out; }
@keyframes tl-ntick { 50% { transform: scale(1.07); } }
.tl-end-n.tl-up { animation: tl-nup 0.6s cubic-bezier(0.2, 0.9, 0.3, 1.4); }
@keyframes tl-nup { 30% { transform: scale(1.28); } }
/* je langste reeks: het pilletje uit de balk, als badge aan het getal */
.tl-end-fl { height: 1.6rem; margin: 0.1rem 0 0 0.25rem; font-size: 0.85rem; }
.tl-end-fl.tl-in { animation: tl-pin 0.55s cubic-bezier(0.2, 0.9, 0.3, 1.5) both; }
/* de recordregel komt pas als je eroverheen telt (of aan het eind) */
.tl-end-rec.tl-hide, .tl-end-fl.tl-hide, .tl-lap-mark.tl-hide, .tl-lap-tier.tl-hide { visibility: hidden; }
.tl-end-rec.tl-in { animation: tl-pin 0.7s cubic-bezier(0.2, 0.9, 0.3, 1.4) both; transform-origin: 0 50%; }
.tl-end-rec.wk { color: var(--green-text); }
.tl-end-rec.wk.tl-in { animation: tl-pin 0.7s cubic-bezier(0.2, 0.9, 0.3, 1.4) both, tl-wkglow 1.6s ease-out both; }
.tl-end-rec.old.tl-in { animation: tl-fade 0.5s ease-out both; }
@keyframes tl-pin { 0% { opacity: 0; transform: scale(0.35); } 60% { opacity: 1; transform: scale(1.12); } 100% { transform: none; } }
@keyframes tl-wkglow { 0%, 30% { text-shadow: 0 0 12px color-mix(in srgb, var(--green) 80%, transparent); } 100% { text-shadow: none; } }
@keyframes tl-fade { from { opacity: 0; } }
/* de waaier: je lijn als uitgespreide hand, op jaartal van links naar rechts; het plaatje van de soort in de hoek, of in je kaartstijl een echte
   kaart van de tafel verkleind (getekend op ware grootte, dan × 0,25). Meer dan 22 kaarten = dicht: een lint, alleen de randen */
.tl-lap { position: relative; width: min(calc(100% - 2.7rem), calc(1.9rem + (var(--n, 20) - 1) * 1.45rem)); height: calc(3.65rem + var(--mk, 1) * 1.2rem); margin: 0.6rem auto 0.1rem; touch-action: pan-y; user-select: none; -webkit-user-select: none; }
.tl-lap-c { --cw: 1.9rem; position: absolute; bottom: 0.75rem; left: calc((100% - var(--cw)) * var(--f)); z-index: 1; display: block; width: var(--cw); aspect-ratio: 5 / 7;
  margin: 0; padding: 0; font: inherit; line-height: 1; color: inherit; background: var(--tl-sheen), var(--tl-paper); border: 1px solid var(--tl-edge); border-radius: 5px;
  box-shadow: -2px 1px 5px -2px rgba(0, 0, 0, 0.55); transform: rotate(var(--r)); transform-origin: 50% 330%; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.tl-lap-c:hover, .tl-lap-c:focus-visible { filter: none; outline: none; }
.tl-lap-c:focus-visible { box-shadow: 0 0 0 2px var(--accent); }
.tl-lap-s { position: absolute; top: 0.2rem; left: 0.16rem; font-size: 0.72rem; }
.tl-lap.dense .tl-lap-c:not(.bad, .best) .tl-lap-s { display: none; }
.tl-lap-c.bad { background: var(--tl-sheen), var(--tl-bad); }
.tl-lap-c.bad .tl-lap-s { opacity: 0.45; filter: grayscale(1); }
.tl-lap.styled .tl-lap-c { background: none; border-color: transparent; }
.tl-lap-face { position: absolute; inset: 0; overflow: hidden; border-radius: 5px; pointer-events: none; }
.tl-lap-face > .tl-c { position: absolute; left: 0; top: 0; width: 7.6rem; height: 10.64rem; margin: 0; transform: scale(0.25); transform-origin: 0 0; box-shadow: none; }
.tl-lap.styled .tl-lap-c.bad::after { content: ""; position: absolute; inset: 0; border-radius: 5px; background: color-mix(in srgb, var(--red) 52%, transparent);
  box-shadow: inset 0 0 0 1.5px var(--red); }
/* uitdelen: elke kaart vliegt in de waaier; een goede landt met een groene gloed, een fout schudt even */
.tl-lap-c.tl-wait { visibility: hidden; }
.tl-lap-c.tl-deal { animation: tl-deal 0.32s cubic-bezier(0.2, 0.9, 0.3, 1.2) both; }
.tl-lap-c.tl-deal:not(.bad) { animation: tl-deal 0.32s cubic-bezier(0.2, 0.9, 0.3, 1.2) both, tl-lapok 0.8s ease-out 0.15s both; }
.tl-lap-c.tl-deal.bad { animation: tl-deal 0.32s cubic-bezier(0.2, 0.9, 0.3, 1.2) both, tl-lapbad 0.35s ease-in-out 0.28s both; }
@keyframes tl-deal { 0% { opacity: 0; transform: translate(-1.4rem, -1.6rem) rotate(calc(var(--r) - 28deg)) scale(0.7); } 100% { opacity: 1; transform: rotate(var(--r)); } }
@keyframes tl-lapbad { 25%, 75% { transform: rotate(var(--r)) translateX(-2px); } 50% { transform: rotate(var(--r)) translateX(3px); } }
@keyframes tl-lapok { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--green) 80%, transparent); } 40% { box-shadow: 0 0 0 3px color-mix(in srgb, var(--green) 45%, transparent); }
  100% { box-shadow: -2px 1px 5px -2px rgba(0, 0, 0, 0.55); } }
/* je mooiste kaart komt boven op de waaier, goud, met een ✨; de bijna-goede fout een 😬 */
.tl-lap-c.best, .tl-lap-c.near { z-index: 3; }
.tl-lap-c.best { border-color: var(--achv-gold); box-shadow: 0 0 0 1.5px var(--achv-gold), 0 0 10px 1px color-mix(in srgb, var(--achv-gold) 55%, transparent); }
.tl-lap-c.best.tl-shine { animation: tl-bestin 1.1s ease-out both; }
@keyframes tl-bestin { 0% { box-shadow: 0 0 0 0 var(--achv-gold); transform: rotate(var(--r)); }
  25% { box-shadow: 0 0 0 5px color-mix(in srgb, var(--achv-gold) 45%, transparent), 0 0 18px 4px color-mix(in srgb, var(--achv-gold) 60%, transparent); transform: rotate(var(--r)) translateY(-0.45rem) scale(1.18); }
  100% { box-shadow: 0 0 0 1.5px var(--achv-gold), 0 0 10px 1px color-mix(in srgb, var(--achv-gold) 55%, transparent); transform: rotate(var(--r)); } }
.tl-lap-mark { position: absolute; left: 50%; bottom: calc(100% + 0.1rem + var(--lv, 0) * 1.2rem); z-index: 2; font-size: 1rem; font-style: normal; line-height: 1;
  transform: translateX(-50%); pointer-events: none; }
.tl-lap-mark.tl-in { animation: tl-markin 0.6s cubic-bezier(0.2, 0.9, 0.3, 1.6) both; }
.tl-lap-mark.star.tl-in { animation: tl-markin 0.6s cubic-bezier(0.2, 0.9, 0.3, 1.6) both, tl-twinkle 2.4s ease-in-out 0.8s infinite; }
@keyframes tl-markin { 0% { opacity: 0; transform: translate(-50%, 0.6rem) scale(0.2); } 100% { opacity: 1; transform: translateX(-50%); } }
@keyframes tl-twinkle { 0%, 100% { transform: translateX(-50%) scale(1) rotate(0); } 50% { transform: translateX(-50%) scale(1.18) rotate(12deg); } }
/* wie je inhaalt: zijn flair (of letter) springt boven de kaart waarmee je hem voorbij gaat; 🏆 waar je je record breekt */
.tl-lap-mark.pass { filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.45)); }
.tl-lap-mark.pass img { width: 1rem; height: 1rem; vertical-align: top; }
.tl-lap-mark.ini { display: grid; place-items: center; width: 1.1rem; height: 1.1rem; border-radius: 50%; font-size: 0.62rem; font-weight: 800;
  color: var(--fg); background: var(--card-soft); box-shadow: inset 0 0 0 1px var(--border); filter: none; }
.tl-lap-mark.pass.tl-in { animation: tl-passin 0.7s cubic-bezier(0.2, 0.9, 0.3, 1.6) both; }
@keyframes tl-passin { 0% { opacity: 0; transform: translate(-50%, 0.8rem) scale(0.2) rotate(-25deg); }
  60% { opacity: 1; transform: translate(-50%, -0.2rem) scale(1.25) rotate(8deg); } 100% { transform: translateX(-50%); } }
/* de treden die je voorbij ging: een stip in hun kleur onder de kaart op 3, 5, 10, 15, 20 en 30 */
.tl-lap-tier { --st: var(--flame); position: absolute; left: 50%; top: calc(100% + 0.28rem); width: 0.42rem; height: 0.42rem; margin-left: -0.21rem; border-radius: 50%;
  background: var(--st); box-shadow: 0 0 6px 1px color-mix(in srgb, var(--st) 60%, transparent); }
.tl-lap-tier[data-t="1"] { --st: var(--achv-bronze); }
.tl-lap-tier[data-t="2"] { --st: var(--achv-silver); }
.tl-lap-tier[data-t="3"] { --st: var(--achv-gold); }
.tl-lap-tier[data-t="4"] { --st: var(--achv-plat); }
.tl-lap-tier[data-t="5"] { --st: var(--achv-diamond); }
.tl-lap-tier[data-t="6"] { --st: var(--achv-obsidian); }
.tl-lap-tier.tl-in { animation: tl-pin 0.5s cubic-bezier(0.2, 0.9, 0.3, 1.6) both; }
/* swipen: de kaart onder je vinger komt omhoog (vanaf zijn onderkant, zodat hij niet wegschiet) met zijn jaartal erop */
.tl-lap-c.tl-lift { z-index: 8; transform: rotate(var(--r)) translateY(-0.35rem) scale(1.6); transform-origin: 50% 100%; box-shadow: 0 8px 16px -6px rgba(0, 0, 0, 0.6);
  transition: transform 0.12s ease-out; animation: none; }
.tl-lap-c.tl-lift.best { box-shadow: 0 0 0 1.5px var(--achv-gold), 0 8px 16px -6px rgba(0, 0, 0, 0.6); }
.tl-lap-yr { position: absolute; left: var(--x, 50%); bottom: 1.35rem; z-index: 9;   /* op het onderste deel van de opgetilde kaart: niets erboven verdwijnt */
  padding: 0.15rem 0.5rem; border-radius: 999px; font-size: 0.95rem;
  font-weight: 800; line-height: 1.2; white-space: nowrap; font-variant-numeric: tabular-nums; color: var(--fg); background: var(--card); box-shadow: var(--shadow-pop), inset 0 0 0 1px var(--border);
  transform: translateX(-50%); opacity: 0; pointer-events: none; transition: opacity 0.15s ease-out; }
.tl-lap-yr.on { opacity: 1; }
.tl-lap-yr.bad { color: var(--red-text); }
.tl-lap-yr small { margin-left: 0.2rem; font-size: 0.66rem; font-weight: 700; color: var(--muted); }
/* op tafel: de kaart die je in de waaier optilt (swipen) krijgt een randje; de tafel schuift ernaartoe */
.tl-c.tl-peek { outline: 2px solid var(--accent); outline-offset: 2px; }
/* op tafel: de kaart die je in de waaier aantikte licht even op */
.tl-c.tl-hit { animation: tl-hit 1.8s ease-out both; }
@keyframes tl-hit { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--accent) 75%, transparent); } 25%, 55% { box-shadow: 0 0 0 6px color-mix(in srgb, var(--accent) 35%, transparent); }
  100% { box-shadow: 0 6px 14px -9px rgba(0, 0, 0, 0.55); } }
@media (prefers-reduced-motion: reduce) {
  .tl-end-n, .tl-end-fl, .tl-end-rec, .tl-lap-c, .tl-lap-mark, .tl-lap-tier { animation: none !important; }
  .tl-lap-c.tl-lift { transition: none; }
  .tl-c.tl-hit { animation: none; outline: 2px solid var(--accent); outline-offset: 2px; }
}
`;

  window.JaardleTimeline = { T, fits, rightIdx, shareText, endBand, SUIT, CSS, open, setLang, tierOf, isStep, bubOf, bubN, chaseMarks, chaseNext, lapPlan,
    dayReplay, dayShareText, isDayMarks, swapTexts,
    ready: () => !!G,   // er ligt al een potje: de deur schuift er meteen heen, zonder laadscherm (game.js worldGo)
    restyle: () => { if (root && G) draw({}); },   // 🃏 db/240: een andere kaartstijl gekozen (game.js setCardStyle)
    setSound: (on) => { snd = !!on; } };   // 🔈 in ⚙️ (26/11): game.js zet jaardle:timeline:snd en zegt het hier

  // ── de staat: H = wat game.js meegeeft (taal, openModal/closeModal, meetpunten); root = het scherm (#modal-tl) ──
  let H = null, root = null, LANG = "en", L = T.en;
  const PAGE_ID = "modal-tl";
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, String(v)); } catch (e) {} return null; };
  let snd = ls(SND_KEY) !== "0";
  let REC = Number(ls(REC_KEY)) || 0;
  // 📅 de daily op dit toestel: je gespeelde dagen (jaardle:tl:days, [{date, m, uid, mv}], ook voor de streak in game.js) en een lopende daily
  // (jaardle:tl:daily, {day, moves}): halverwege weg = later verder waar je was
  const TLD_DAYS = "jaardle:tl:days", TLD_PROG = "jaardle:tl:daily";
  const myUid = () => (H && H.user && H.user() && H.user().uid) || null;
  function tlDays() { try { const a = JSON.parse(ls(TLD_DAYS) || "[]"); return Array.isArray(a) ? a.filter((x) => x && x.date) : []; } catch (e) { return []; } }
  const mineDay = (x, uid) => x.uid == null || x.uid === uid;   // zoals localHistoryForMe in game.js: van jou, of van niemand (anoniem gespeeld)
  function localDay(day) { const uid = myUid(); return tlDays().find((x) => x.date === day && mineDay(x, uid) && isDayMarks(x.m)) || null; }
  function saveDay(day, m, mv) {
    const uid = myUid(), a = tlDays().filter((x) => !(x.date === day && mineDay(x, uid)));
    a.push({ date: day, m, uid, mv: Array.isArray(mv) && mv.length === 7 ? mv : undefined });
    a.sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : 0));
    ls(TLD_DAYS, JSON.stringify(a.slice(-800)));
  }
  function loadProg(day) {
    try { const p = JSON.parse(ls(TLD_PROG) || "null"); return p && p.day === day && Array.isArray(p.moves) ? p.moves.filter(Number.isInteger).slice(0, 7) : null; } catch (e) { return null; }
  }
  const saveProg = (g) => ls(TLD_PROG, JSON.stringify({ day: g.day, moves: g.moves }));
  const dropProg = () => { try { localStorage.removeItem(TLD_PROG); } catch (e) {} };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const yTxt = (y) => (y < 0 ? `${-y} ${L.bc}` : String(y));
  const yHtml = (y) => (y < 0 ? `${-y}<small>${L.bc}</small>` : String(y));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const reduced = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const isMobile = () => (H && H.isMobile ? H.isMobile() : /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent));

  // Meetpunten naar de aparte events-site: gcCount van game.js (count.js bouwt de URL, die wisselt het adres); zonder host zelf
  function gc(path, title) {
    if (H && H.gc) { H.gc(path, title); return; }
    try {
      const g = window.goatcounter, tag = document.querySelector("script[data-goatcounter-events]");
      const main = tag && tag.dataset.goatcounter, events = tag && tag.dataset.goatcounterEvents;
      if (!g || !g.url || !main || !events || (g.filter && g.filter())) return;
      const url = g.url({ path, title, event: true });
      if (!url || !url.startsWith(main)) return;
      const to = events + url.slice(main.length);
      if (!(navigator.sendBeacon && navigator.sendBeacon(to))) new Image().src = to;
    } catch (e) {}
  }

  // ── geluid: de tik en de bam van de knock-out, en korte toontjes voor goed, een reeks en een record ──
  // "streak" met de trede erbij: elke trede een hele toon hoger. "obsidian": de eigen klank vanaf 30 (size 3 = 30 zelf, 2 = de
  // belletjes elke 5, 1 = elke kaart na 30).
  const SFX = {};
  let AC = null;
  function play(name, arg) {
    if (!snd) return;
    try {
      if (name === "tick" || name === "bam") {
        SFX[name] = SFX[name] || new Audio(name === "tick" ? "/sfx/ko-tick.mp3" : "/sfx/ko-bam.mp3");
        const a = SFX[name].cloneNode();
        a.volume = name === "bam" ? 0.5 : 0.65;
        a.play().catch(() => {});
        return;
      }
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      if (name === "obsidian") { obsidianSound(AC, AC.destination, arg || 3); return; }
      const k = name === "streak" ? Math.pow(2, (2 * Math.max(0, (arg || 1) - 1)) / 12) : 1;
      const notes = ({ good: [660, 990], streak: [784, 1175, 1568], record: [523, 659, 784, 1047], pass: [1319, 1760], top: [1047, 1319, 1568, 2093] }[name] || [])
        .map((f) => f * k);
      notes.forEach((f, i) => {
        const o = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime + i * 0.09;
        o.type = "triangle"; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.14, t0 + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
        o.connect(g).connect(AC.destination); o.start(t0); o.stop(t0 + 0.32);
      });
    } catch (e) {}
  }

  // 💜 obsidiaan = de lat (zijn "beter geluidje van obsidiaan, wat langer"): een lage dreun, een loopje omhoog (C-E-G-C-E-G) en een
  // akkoord (C add9) dat naklinkt met glinstertjes en galm (zijn "laatste synth iets te hard": het akkoord zachter dan het loopje).
  // size 3 = 30 (±2,8 s) · 2 = elke 5 na 30 (±1,9 s, zonder dreun) · 1 = elke kaart na 30 (twee noten, ±0,8 s).
  function obsidianSound(ctx, dest, size) {
    const t0 = ctx.currentTime + 0.02;
    const comp = ctx.createDynamicsCompressor(), out = ctx.createGain();
    out.gain.value = 0.8; out.connect(comp).connect(dest);
    const rev = ctx.createConvolver(), len = Math.round(ctx.sampleRate * 2.2), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    rev.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = 0.3; rev.connect(wet).connect(out);
    const note = (f, s, dur, vol, type = "triangle", det = 0, hold = 0) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = f; o.detune.value = det;
      g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + 0.02);
      if (hold) g.gain.linearRampToValueAtTime(vol * 0.75, s + hold);
      g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
      o.connect(g); g.connect(out); g.connect(rev); o.start(s); o.stop(s + dur + 0.05);
    };
    if (size === 1) {
      [1567.98, 2093].forEach((f, i) => note(f, t0 + i * 0.08, 0.45, 0.15));
      [3136, 4186].forEach((f, i) => note(f, t0 + 0.2 + i * 0.12, 0.25, 0.015, "sine"));
      return;
    }
    if (size === 3) {
      const b = ctx.createOscillator(), bg = ctx.createGain();
      b.type = "sine"; b.frequency.setValueAtTime(110, t0); b.frequency.exponentialRampToValueAtTime(55, t0 + 0.6);
      bg.gain.setValueAtTime(0.0001, t0); bg.gain.exponentialRampToValueAtTime(0.4, t0 + 0.02); bg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.9);
      b.connect(bg).connect(out); b.start(t0); b.stop(t0 + 1);
    }
    const arp = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    arp.forEach((f, i) => note(f, t0 + i * 0.075, 0.5, 0.12));
    const ch = t0 + arp.length * 0.075, hold = size === 3 ? 1 : 0.35, clen = size === 3 ? 2.6 : 1.5;
    [523.25, 783.99, 1046.5, 1174.66, 1567.98].forEach((f) => { note(f, ch, clen, 0.04, "triangle", -7, hold); note(f, ch, clen, 0.03, "sine", 7, hold); });
    [2093, 2637, 3136, 4186, 3136, 2637, 3136, 4186, 3136, 4186].slice(0, size === 3 ? 10 : 5).forEach((f, i) => note(f, ch + 0.12 + i * 0.14, 0.3, 0.017, "sine"));
  }

  // ── het moment bij een goede kaart: per trede één laag meer, in de kleur van de trede (--st), in een vaste laag over het scherm ──
  //   brons 3 vonken · zilver 5 + glans op de letters · goud 10 + lichtpuls over de tijdlijn · platina 15 + schokring · diamant 20 +
  //   sterretjes · obsidiaan 30 + twee ringen en het scherm kort violet. Ertussen 3 vonkjes; na 30 sterretjes en 2 belletjes 🔥✨, elke 5
  //   een hele zwerm. Hooguit ±35 elementen tegelijk, alleen CSS (win-effecten: nooit canvas en CSS mengen).
  const FX = { 1: { n: 8, d: 46 }, 2: { n: 12, d: 56 }, 3: { n: 16, d: 66, line: 360 }, 4: { n: 20, d: 74, ring: 1, line: 520 },
    5: { n: 24, d: 84, ring: 1, line: 760, star: true }, 6: { n: 32, d: 96, ring: 2, line: 1400, star: true, vig: true } };
  function burst(card, t, n) {
    if (!card || !t || reduced()) return 0;
    const bub = bubOf(n);
    const spec = bub ? { n: 24, d: 88, ring: 1, line: 760, star: true, bub, bn: bubN(n) } : isStep(n) ? FX[t]
      : n > 30 ? { n: 6, d: 34, star: true, bub: ["🔥", "✨"], bn: 2, small: true } : { n: 3, d: 26 };
    // de kaart draait nog om (rotateY): het midden uit getBoundingClientRect, de maat uit offsetWidth/-Height
    const b = card.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight;
    const cx = b.left + b.width / 2, cy = b.top + b.height / 2, top = cy - h / 2 + 6, R = Math.random;
    let html = "";
    for (let i = 0; i < spec.n; i++) {   // vonken uit de zijkanten van de kaart, schuin weg: de melding erboven blijft leesbaar
      const side = i % 2 ? 1 : -1, a = (i % 2 ? -62 : -178) + (60 * (Math.floor(i / 2) + R() * 0.8)) / Math.ceil(spec.n / 2);
      const ox = cx + side * (0.44 + R() * 0.08) * w, oy = top + R() * h * 0.35, sz = (spec.d > 40 ? 8 : 6) + R() * (spec.d > 40 ? 6 : 3), st = spec.star && i % 3 === 0;
      html += `<i class="tl-spk${st ? " st" : ""}" style="left:${ox.toFixed(1)}px;top:${oy.toFixed(1)}px;--a:${a.toFixed(0)}deg;--d:${(spec.d * (0.7 + R() * 0.6)).toFixed(0)}px;` +
        `--g:${(18 + R() * 22).toFixed(0)}px;--s:${(st ? sz * 1.5 : sz).toFixed(1)}px;--du:${(0.75 + R() * 0.5).toFixed(2)}s;--dl:${(0.15 + R() * 0.1).toFixed(2)}s"></i>`;
    }
    for (let r = 0; r < (spec.ring || 0); r++) html += `<i class="tl-ring" style="left:${cx.toFixed(0)}px;top:${cy.toFixed(0)}px;--dl:${0.2 + r * 0.18}s"></i>`;
    if (spec.vig) html = `<i class="tl-vig" style="--x:${cx.toFixed(0)}px;--y:${cy.toFixed(0)}px"></i>` + html;
    for (let i = 0; i < (spec.bn || 0); i++) {   // belletjes: boven de melding beginnen, wiegend omhoog
      const fs = spec.small ? 1 + R() * 0.3 : 1.1 + R() * 1.1, rise = -(spec.small ? 90 + R() * 50 : 170 + R() * 140);
      html += `<span class="tl-bub" style="left:${(cx + (R() - 0.5) * w * 1.3).toFixed(0)}px;top:${(top - (spec.small ? 34 : 46)).toFixed(0)}px;` +
        `--fs:${fs.toFixed(2)}rem;--h:${rise.toFixed(0)}px;--du:${(1.5 + R() * 0.9).toFixed(2)}s;--dl:${(0.2 + (spec.small ? 0.1 * i : R() * 0.9)).toFixed(2)}s;` +
        `--sw:${(0.45 + R() * 0.35).toFixed(2)}s;--x:${(5 + R() * 9).toFixed(0)}px"><i>${spec.bub[i % spec.bub.length]}</i></span>`;
    }
    const lay = document.createElement("div");
    lay.className = "tl-fxl"; lay.dataset.t = t; lay.setAttribute("aria-hidden", "true");
    lay.innerHTML = html;
    document.body.appendChild(lay);
    setTimeout(() => lay.remove(), spec.bn ? 3600 : 1800);
    if (spec.line) pulse(card, t, spec.line);
    return spec.line || 0;
  }
  // de lichtpuls in de strip zelf (achter de kaarten, over de lijn); na een hertekening zet draw() hem terug met --el
  function pulse(card, t, w) {
    const strip = card && card.parentElement;
    if (!strip || !w) return;
    const p = document.createElement("i");
    p.className = "tl-pulse"; p.dataset.t = t; p.setAttribute("aria-hidden", "true");
    p.style.cssText = `left:${card.offsetLeft + card.offsetWidth / 2}px;--w:${w}px`;
    strip.appendChild(p);
    setTimeout(() => p.remove(), 1400);
  }

  // ── de stapel van de server (db/226): ±54 kaarten, de volgende alvast in de achtergrond ──
  // db/233: get_timeline_deck2 geeft er een id bij (de server telt je run daarmee na); bestaat hij nog niet (404), dan de oude, zonder bord
  let DECK2 = true;
  const post = (fn, body) => fetch(SB.url + "/rest/v1/rpc/" + fn, {
    method: "POST",
    headers: { apikey: SB.key, Authorization: "Bearer " + SB.key, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  // db/238: get_timeline_deck2 geeft ook het bord van deze week en je beste run ooit mee (voor het chipje), in dezelfde aanroep. Met een
  // account via H.rpc, met je sessie: dan kent de server je team (je gekozen team, anders je oudste, zoals pickActivePool in game.js).
  // Zonder account met je speler-id. Kent de server de nieuwe parameters nog niet (vóór db/238), dan de aanroep met alleen p_lang.
  let DECK238 = true;
  const hasSession = () => { try { return !!localStorage.getItem("sb-" + new URL(SB.url).hostname.split(".")[0] + "-auth-token"); } catch (e) { return false; } };
  const activePool = () => ls("jaardle:activePool") || null;   // ACTIVE_POOL_KEY in game.js
  async function deck238() {
    const args = { p_lang: LANG, p_client: (H && H.clientId && H.clientId()) || null, p_pool: activePool() };
    if (H && H.rpc && hasSession()) {
      try { return await H.rpc("get_timeline_deck2", args); }
      catch (e) { if (e && e.code === "PGRST202") DECK238 = false; return null; }
    }
    const r = await post("get_timeline_deck2", args);
    if (r.status === 404) { DECK238 = false; return null; }
    return r.ok ? r.json() : null;
  }
  async function fetchDeck() {
    let id = null, d = null, board = null, best = 0, daily = null;
    const at = performance.now(), lang = LANG;
    if (DECK2 && DECK238) {
      let j = null;
      try { j = await deck238(); } catch (e) { j = null; }   // mislukt: deze keer de gewone stapel, zonder chipje
      if (j && Array.isArray(j.cards)) {
        id = j.id || null; d = j.cards; best = +j.best || 0;
        board = j.board && Array.isArray(j.board.rows) ? j.board : null;
        // 📅 db/241: de daily van vandaag (8 kaarten, de eerste ligt op tafel), met je uitslag en het bord als je hem al speelde
        const dy = j.daily;
        if (dy && typeof dy.day === "string" && Array.isArray(dy.cards) && dy.cards.length === 8 && dy.cards.every((c) => c && Number.isFinite(c.y) && c.t)) daily = dy;
      }
    }
    if (DECK2 && !d) {
      const r = await post("get_timeline_deck2", { p_lang: LANG });
      if (r.status === 404) DECK2 = false;
      else if (!r.ok) throw new Error("get_timeline_deck2 " + r.status);
      else { const j = await r.json(); id = (j && j.id) || null; d = j && j.cards; }
    }
    if (!DECK2) {
      const r = await post("get_timeline_deck", { p_lang: LANG });
      if (!r.ok) throw new Error("get_timeline_deck " + r.status);
      d = await r.json();
    }
    if (!Array.isArray(d) || d.length < 10) throw new Error("lege stapel");
    const cards = d.filter((c) => c && Number.isFinite(c.y) && c.t).map((c, k) => ({ y: c.y, t: String(c.t), c: c.c, k }));
    return { id: cards.length === d.length ? id : null, cards, board, best, at, daily, wall: Date.now(), lang };   // viel er een kaart af, dan klopt de volgorde niet meer met de server
  }
  // Het bord voor het chipje: het nieuwste dat we hebben. Een stapel die al onderweg was toen je vorige run werd opgeslagen, kan die run nog
  // missen; daarom telt bij een stapel het moment van vragen, en bij record_timeline_run (of een ander team) het moment van antwoord.
  let CB = { board: null, at: -1 }, BEST = 0;
  function keepBoard(board, at) { if (board && Array.isArray(board.rows) && at >= CB.at) CB = { board, at }; }
  const chaseFor = () => (CB.board ? chaseMarks(CB.board, Math.max(REC, BEST)) : null);
  let nextDeck = null;
  const prefetch = () => { if (!nextDeck) { nextDeck = fetchDeck(); nextDeck.catch(() => { nextDeck = null; }); } };

  // ── tekenen ──
  const SND_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3.5 9.3h3.4l4.6-3.9v13.2l-4.6-3.9H3.5z" fill="currentColor"/>` +
    `<g class="on" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M15 9.3a3.9 3.9 0 0 1 0 5.4"/><path d="M17.7 6.7a7.6 7.6 0 0 1 0 10.6"/></g>` +
    `<g class="off" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M15.4 9.6l4.8 4.8M20.2 9.6l-4.8 4.8"/></g></svg>`;
  const SHARE_SVG = `<svg viewBox="0 0 448 512" aria-hidden="true"><path fill="currentColor" d="M352 224c53 0 96-43 96-96s-43-96-96-96-96 43-96 96c0 4 .2 8 .7 11.9l-94.1 47C145 174.6 124.8 160 96 160c-53 0-96 43-96 96s43 96 96 96c28.8 0 49-14.6 62.6-30.9l94.1 47c-.5 3.9-.7 7.8-.7 11.9 0 53 43 96 96 96s96-43 96-96-43-96-96-96c-28.8 0-49 14.6-62.6 30.9l-94.1-47c.5-3.9 .7-7.8 .7-11.9s-.2-8-.7-11.9l94.1-47C303 209.4 323.2 224 352 224z"/></svg>`;
  // ↻: een pijl die rond gaat naar zichzelf, in de lijnen van 🔈
  const RST_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">` +
    `<path d="M20.2 12.6A8.2 8.2 0 1 1 18.2 6.6"/><path d="M18.1 2.5l.1 4.1-4.1-.7"/></g></svg>`;
  // in de kop van game.js (#mode-tabs), achter profiel, 🌐 en de deur: het logo en het schuifje 📅 | 🎲, net als bij Jaardle (26/11; 🔈 staat
  // sindsdien in ⚙️). Het schuifje komt pas als de stapel een daily meebracht (een server van vóór db/241: alleen het logo, zoals vroeger).
  // Het kalendertje toont de dag van de daily (tab-cal uit style.css, zoals #tab-cal in game.js init).
  function calAttrs() {
    const [y, m, d] = String(DY ? DY.day : "").split("-").map(Number);
    if (!y || !m || !d) return "";
    let mon = "";
    try { mon = new Intl.DateTimeFormat(document.documentElement.lang || "en", { month: "short" }).format(new Date(y, m - 1, d)).replace(".", "").slice(0, 3); } catch (e) {}
    return ` data-mon="${esc(mon)}" data-day="${d}"`;
  }
  const segHtml = () => (DY ? `<div class="mode-seg tl-seg" role="tablist" aria-label="Timeline">` +
    `<button type="button" class="tab" data-tlmode="daily" role="tab" aria-selected="${MODE === "daily"}" aria-label="${esc(L.daily)}" title="${esc(L.daily)}">` +
    `<span class="tab-icon tab-cal"${calAttrs()} aria-hidden="true"></span></button>` +
    `<button type="button" class="tab" data-tlmode="free" role="tab" aria-selected="${MODE !== "daily"}" aria-label="${esc(L.free)}" title="${esc(L.free)}">` +
    `<span class="tab-icon ms-dice" aria-hidden="true">🎲</span></button></div>` : "");
  const kopHtml = () => `<h2 class="tl-logo"><span class="tl-logo-in"><span class="tl-logo-txt">Timeline</span><span class="tl-logo-line" aria-hidden="true"><i></i><i></i><i></i></span></span>` +
    `</h2>${segHtml()}`;
  // 📅 de 7 vakjes van de daily: leeg, aan de beurt (blauw), goed, fout; pop = het vakje dat net kleurde
  function pipsHtml(s, pop) {
    const k = s.marks.length, cur = s.done ? -1 : k;
    return `<span class="tl-pips${s.done && s.n === 7 ? " tl-gold" : ""}" role="img" aria-label="${esc(L.dayAria(s.n, k))}">` + Array.from({ length: 7 }, (_, i) =>
      `<i class="tl-pip${i < k ? (s.marks[i] ? " ok" : " bad") : i === cur ? " cur" : ""}${pop === i ? " pop" : ""}"></i>`).join("") + `</span>`;
  }
  function hudHtml(s, o) {
    if (s.daily) {   // 📅 links de vakjes (geen hartjes, geen ↻: één poging), rechts je reeks en het getal goed
      const t = tierOf(s.streak), st = tierOf(s.n);
      const fire = o.fire ? `<img src="/emoji/fire.webp" alt="">` : t ? `<span class="flm-g">🔥</span>` : `<span class="tl-fl">🔥</span>`;
      const streak = s.streak >= 2 ? `<span class="tl-streak${o.lvl ? " tl-lvl" : o.tick ? " tl-tick" : ""}" data-t="${t}">` +
        `${t ? `<span class="flm s${t}">${fire}</span>` : fire}${s.streak}</span>` : "";
      return `<div class="tl-hud"><span class="tl-hl">${pipsHtml(s, o.pip)}</span>` +
        `<span class="tl-stand">${streak}<span class="tl-score"><b class="${o.bump ? "tl-bump" : ""}"${st ? ` data-t="${st}"` : ""}>${s.n}</b>` +
        `<span>${esc(L.good)}</span></span></span></div>`;
    }
    const hearts = [0, 1, 2].map((i) => {
      const br = o.breakIdx === i;
      return `<span class="tl-heart${i >= s.lives ? " lost" : ""}${br ? " breaking" : ""}"><span>❤️</span>${br ? `<img src="/emoji/heartbreak.webp" alt="">` : ""}</span>`;
    }).join("");
    // de pil in de kleur van de trede (de vlam = .flm sN uit style.css); het getal goed in de kleur van zijn eigen trede
    const t = tierOf(s.streak), st = tierOf(s.n);
    const fire = o.fire ? `<img src="/emoji/fire.webp" alt="">` : t ? `<span class="flm-g">🔥</span>` : `<span class="tl-fl">🔥</span>`;
    const streak = s.streak >= 2 ? `<span class="tl-streak${o.lvl ? " tl-lvl" : o.tick ? " tl-tick" : ""}${s.streak >= 30 ? " tl-aura" : ""}" data-t="${t}">` +
      `${t ? `<span class="flm s${t}">${fire}</span>` : fire}${s.streak}</span>` : "";
    // db/238: wie je hierna inhaalt; staat het chipje er, dan valt "goed" weg (het getal blijft)
    const chip = !s.done && s.chase ? chipsHtml(s) : "";
    // ↻ direct naast de hartjes (zijn "naast de 3 hartjes")
    const rst = `<button type="button" class="tl-rst" aria-label="${esc(L.restart)}" title="${esc(L.restart)}">${RST_SVG}</button>`;
    return `<div class="tl-hud"><span class="tl-hl"><span class="tl-hearts" role="img" aria-label="${esc(L.lives(s.lives))}">${hearts}</span>${rst}</span>` +
      `<span class="tl-stand">${streak}<span class="tl-score"><b class="${o.bump ? "tl-bump" : ""}"${st ? ` data-t="${st}"` : ""}>${s.n}</b>` +
      `${chip ? "" : `<span>${esc(L.good)}</span>`}</span>${chip ? `<span class="tl-nextw">${chip}</span>` : ""}</span></div>`;
  }
  // ── het chipje (db/238): gezicht (flair, 🏆, of de eerste letter), naam en getal. Op een smalle telefoon zet de CSS de naam uit ──
  const flairGlyph = (raw) => (H && H.flairGlyph ? H.flairGlyph(raw) : /^v:/.test(raw) ? "" : esc(String(raw).split("~")[0]));
  function faceHtml(m, named) {
    if (m.kind === "rec") return `<span class="tl-next-f">🏆</span>`;
    const f = m.flair ? flairGlyph(m.flair) : "";
    if (f) return `<span class="tl-next-f">${f}</span>`;
    const ch = [...(m.name || (m.kind === "self" ? L.you : "?"))][0] || "?";
    return `<span class="tl-next-f ini${named ? " named" : ""}">${esc(ch.toUpperCase())}</span>`;
  }
  // cls " out" = het chipje dat je net inhaalde (schiet omhoog weg), " in" = het nieuwe; el = hoe lang het inhalen al bezig is
  function chipHtml(g, n, cls, el) {
    const st = el != null ? ` style="animation-delay:${-Math.round(el)}ms"` : "", gone = cls === " out" ? ` aria-hidden="true" tabindex="-1"` : "";
    if (!g) return `<button type="button" class="tl-next top${cls}"${st}${gone} aria-label="${esc(L.chTop)}"><span class="tl-next-f">👑</span></button>`;
    const one = g.items.length === 1 ? g.items[0] : null, mine = g.items.every((m) => m.kind === "self" || m.kind === "rec");
    const name = one ? (one.kind === "self" ? L.you : one.kind === "rec" ? "" : one.name) : "";
    const who = g.items.map((m) => (m.kind === "self" ? L.chSelf : m.kind === "rec" ? L.chRec : m.name)).join(" + ");
    return `<button type="button" class="tl-next${mine ? " self" : ""}${g.v === n ? " eq" : ""}${cls}"${st}${gone} aria-label="${esc(L.chNext(who, g.v))}">` +
      g.items.map((m) => faceHtml(m, !!name)).join("") + (name ? `<span class="tl-next-n">${esc(name)}</span>` : "") + `<b>${g.v}</b></button>`;
  }
  function chipsHtml(s) {
    const g = chaseNext(s.chase, s.n), p = s.pass, el = p ? performance.now() - p.t0 : Infinity;
    return el < 560 ? chipHtml(p.from, s.n - 1, " out", el) + chipHtml(g, s.n, " in", el) : chipHtml(g, s.n, "");
  }
  const suit = (c) => SUIT[c] || "🗓️";
  const frontHtml = (c, deal) => `<div class="tl-card tl-front${deal ? " tl-deal" : ""}${LVC ? " tl-ill" : ""}" tabindex="0" aria-label="${esc(L.newCard + ": " + c.t)}"${LVC ? CX.attrs(cardSeed(c), c.c, LVC) : ""}>` +
    `<div class="tl-suit"><i aria-hidden="true">${suit(c.c)}</i>${esc(L.cats[(c.c || 0) - 1] || "")}</div><p class="tl-txt">${LVC ? CX.text(c.t, LVC) : esc(c.t)}</p><span class="tl-q" aria-hidden="true">????</span></div>`;
  const handHtml = (s, o) => `<div class="tl-hand"><div class="tl-handin"><div class="tl-back b2${o.deal ? " tl-shift" : ""}"></div><div class="tl-back b1${o.deal ? " tl-shift" : ""}"></div>${s.cur ? frontHtml(s.cur, o.deal) : ""}` +
    `<span class="tl-left">${esc(L.left)}<b>${s.pile.length}</b></span></div></div><p class="tl-cue${s.marks.length ? " gone" : ""}">${esc(L.cue)}</p>`;
  // de kaart in je hand heeft een vaste hoogte (--tl-hh), dus de tekst past zich aan de kaart aan i.p.v. andersom: eerst een paar stapjes
  // kleiner, dan zonder ???? en nog wat kleiner, en past hij dan nog niet (de allerlangste teksten van vóór 1500, tot ±500 tekens) dan scrolt
  // hij in de kaart. Na elke draw() en als het venster van maat verandert.
  const FIT = [1, 0.95, 0.9], FIT_LONG = [0.95, 0.9, 0.85, 0.8, 0.76, 0.72];   // rem; 1.05 = de gewone maat (.tl-txt). Liever zonder ???? dan piepklein
  function fitHand() {
    const card = root && root.querySelector(".tl-card.tl-front"), t = card && card.querySelector(".tl-txt");
    if (!t) return;
    const over = () => t.scrollHeight > t.clientHeight + 1;
    card.classList.remove("tl-long", "tl-scroll"); t.style.fontSize = "";
    if (!over()) return;
    for (const f of FIT) { t.style.fontSize = f + "rem"; if (!over()) return; }
    card.classList.add("tl-long");
    for (const f of FIT_LONG) { t.style.fontSize = f + "rem"; if (!over()) return; }
    card.classList.add("tl-scroll");
  }
  // de melding boven de kaart: bij een mijlpaal de vlam van de trede naast de tekst (zijn "naast 30 op rij die juist gekleurde vlammetjes");
  // bij obsidiaan elke letter apart (ze golven)
  function floatHtml(f) {
    if (f.cls !== "hot") return `<span class="tl-float ${f.cls}" data-t="${f.t || 0}" role="status">${esc(f.text)}</span>`;
    const txt = f.text.replace(/^🔥\s*/, ""), letters = f.t >= 6 ? [...txt].map((ch, i) => `<span style="--i:${i}">${esc(ch)}</span>`).join("") : esc(txt);
    return `<span class="tl-float hot" data-t="${f.t}" role="status" aria-label="${esc(f.text)}"><span class="flm s${f.t}" aria-hidden="true">` +
      `<img src="/emoji/fire.webp" alt=""></span><b aria-hidden="true">${letters}</b></span>`;
  }
  function cardHtml(c, o) {
    const rev = o.reveal === c.k, bad = c.ok === false;
    return `<div class="tl-c${bad ? " tl-bad" : ""}${rev ? " tl-reveal" + (bad ? "" : " tl-good") : ""}${LVC ? " tl-ill" : ""}" data-k="${c.k}"${rev && !bad && o.ct ? ` data-t="${o.ct}"` : ""}${LVC ? CX.attrs(cardSeed(c), c.c, LVC) : ""}>` +
      `<span class="tl-y">${yHtml(c.y)}</span>` +
      `<span class="tl-s" aria-hidden="true">${suit(c.c)}</span><span class="tl-t">${LVC ? CX.text(c.t, LVC) : esc(c.t)}</span>` +
      (bad ? `<span class="tl-x" aria-label="${esc(L.wrong)}">✕</span>` : rev ? `<span class="tl-v" aria-hidden="true">✓</span>` : "") +
      (o.float && o.float.k === c.k ? floatHtml(o.float) : "") + `</div>`;
  }
  function tableHtml(s, o) {
    const line = s.line;
    const slot = (i) => (s.done ? "" : `<button type="button" class="tl-slot" data-i="${i}" aria-label="${esc(i === 0 ? L.first : i === line.length ? L.last : L.between(yTxt(line[i - 1].y), yTxt(line[i].y)))}"></button>`);
    return `<div class="tl-tablewrap"><div class="tl-ends"><span>← ${esc(L.earlier)}</span><span>${esc(L.later)} →</span></div>` +
      `<div class="tl-row${s.phase !== "idle" ? " tl-busy" : ""}"><div class="tl-strip">` + line.map((c, i) => slot(i) + cardHtml(c, o)).join("") + slot(line.length) + `</div></div></div>`;
  }
  // het eindscherm: getal (in de kleur van zijn trede) | wat het was, daaronder de ereronde (de waaier, G.lap.el: één element dat draw() terugzet),
  // het bord, dan Deel en Nog een keer. Zolang de server je run natelt (recWait) staan de recordregel en de plek van het bord al klaar, zodat er
  // niets verspringt. Tijdens de ereronde telt het getal op (lap.n) en wachten de recordregel en het vlammetje op hun moment.
  const endHtml = (s) => {
    if (s.daily) return dayEndHtml(s);
    const lap = s.lap, on = !!(lap && lap.on), n = on ? lap.n : s.n, st = tierOf(n), tb = tierOf(s.best || 0);
    const fire = `<img src="/emoji/fire.webp" alt="">`;   // je langste reeks: het pilletje uit de balk (de vlam = .flm sN uit style.css)
    const fl = lap && (s.best || 0) >= 2 ? `<span class="tl-streak tl-end-fl${on && !lap.flShown ? " tl-hide" : ""}" data-t="${tb}" aria-label="${esc(L.streak(s.best))}">` +
      `${tb ? `<span class="flm s${tb}">${fire}</span>` : fire}${s.best}</span>` : "";
    return `<div class="tl-end${lap ? " tl-lapend" : ""}" aria-live="${on ? "off" : "polite"}">${s.deckDone ? `<span class="tl-end-l tl-end-all">${esc(L.deckDone)}</span>` : ""}` +
      `<div class="tl-end-top"><span class="tl-end-nw"><span class="tl-end-n"${st ? ` data-t="${st}"` : ""}${lap ? ` style="min-width:${String(s.n).length}ch"` : ""}>${n}</span>${fl}</span>` +
      `<span><span class="tl-end-l">${esc(L.placed(s.n))}</span>${recHtml(s, false)}</span></div>` +
      boardHtml(s) +
      `<div class="tl-end-acts"><button type="button" class="tl-share">${SHARE_SVG}<span>${esc(L.share)}</span></button><button type="button" class="tl-again">${esc(L.again)}</button></div></div>`;
  };
  // de regel onder "kaarten goed gelegd": 🏆 Nieuw record!, of je beste van deze week (geen record, wel hoger dan je beste van vóór deze run),
  // of je record. Ging de ereronde al over je record heen terwijl de server nog natelt, dan geldt je record op dit toestel tot hij antwoordt.
  const wkBest = () => L.chSelf.charAt(0).toUpperCase() + L.chSelf.slice(1);
  function recHtml(s, anim) {
    const lap = s.lap, hide = !!(lap && lap.on && !lap.recShown), guess = s.recWait && lap && lap.recShown;
    const cls = (x) => `tl-end-rec${x}${hide ? " tl-hide" : anim ? " tl-in" : ""}`;
    if (s.recWait && !guess) return `<span class="tl-end-rec wait" aria-hidden="true">·</span>`;
    if (s.rec || (guess && s.n > s.prevRec)) return `<span class="${cls("")}">${esc(L.record)}</span>`;
    if (!s.recWait && s.prevWk >= 1 && s.n > s.prevWk) return `<span class="${cls(" wk")}">${esc(wkBest())}</span>`;
    return `<span class="${cls(" old")}">${esc(L.yourRec(s.prevRec))}</span>`;
  }

  // ── 🎖️ de ereronde (lapPlan): de waaier als één element, het uitdelen met optellen, en swipen ──
  function lapCardHtml(x, on) {
    const c = x.c, mk = (m) => {
      const st = ` style="--lv:${m.lv}"`, hid = on ? " tl-hide" : "";
      if (m.kind === "star") return `<i class="tl-lap-mark star${hid}" aria-hidden="true"${st}>✨</i>`;
      if (m.kind === "near") return `<i class="tl-lap-mark near${hid}" aria-hidden="true"${st}>😬</i>`;
      if (m.kind === "rec") return `<i class="tl-lap-mark pass rec${hid}" aria-hidden="true"${st}>🏆</i>`;
      const f = m.m.flair ? flairGlyph(m.m.flair) : "", ch = [...(m.m.name || "?")][0] || "?";
      return f ? `<i class="tl-lap-mark pass${hid}" aria-hidden="true"${st}>${f}</i>` : `<i class="tl-lap-mark pass ini${hid}" aria-hidden="true"${st}>${esc(ch.toUpperCase())}</i>`;
    };
    const face = LVC ? `<span class="tl-lap-face" aria-hidden="true"><span class="tl-c tl-ill${x.bad ? " tl-bad" : ""}"${CX.attrs(cardSeed(c), c.c, LVC)}>` +
      `<span class="tl-y">${yHtml(c.y)}</span><span class="tl-t">${CX.text(c.t, LVC)}</span></span></span>` : `<span class="tl-lap-s" aria-hidden="true">${suit(c.c)}</span>`;
    const best = x.best ? (on ? " data-best" : "") : "";
    return `<button type="button" class="tl-lap-c${x.bad ? " bad" : ""}${x.best && !on ? " best" : ""}${x.marks.some((m) => m.kind === "near") ? " near" : ""}${on ? " tl-wait" : ""}"` +
      `${best}${x.ok ? " data-ok" : ""} data-k="${c.k}" data-y="${c.y}" style="--f:${x.f.toFixed(4)};--r:${x.r.toFixed(2)}deg" aria-label="${esc(yTxt(c.y))}">` +
      face + x.marks.map(mk).join("") + (x.tier ? `<i class="tl-lap-tier${on ? " tl-hide" : ""}" data-t="${x.tier}" aria-hidden="true"></i>` : "") + `</button>`;
  }
  // final = meteen de eindstand (minder beweging, een andere kaartstijl na afloop)
  function lapBuild(g, final) {
    const on = !final && !reduced();
    const p = lapPlan(g.line, { marks: g.chase || [], rec: g.prevRec, best: g.tight ? g.tight.k : null });
    const el = document.createElement("div");
    el.className = `tl-lap${p.dense ? " dense" : ""}${LVC ? " styled" : ""}`;
    el.style.setProperty("--mk", String(p.top + 1));
    el.style.setProperty("--n", String(p.cards.length));
    el.innerHTML = p.cards.map((x) => lapCardHtml(x, on)).join("") + `<span class="tl-lap-yr" aria-hidden="true"></span>`;
    return { el, lv: LVC, n: on ? 0 : g.n, on, recShown: !on, flShown: !on, recPlayed: false, climb: false, t: [] };
  }
  const lapShow = (el, anim) => { if (!el) return; el.classList.remove("tl-hide"); if (anim) el.classList.add("tl-in"); };
  const lapBump = (el, cls) => { el.classList.remove("tl-tick", "tl-up"); void el.offsetWidth; el.classList.add(cls); };
  // de vonken en de ring van de reeks (.tl-fxl, in het scherm), vanuit het getal; big = je record (gouden sterren, twee ringen)
  function lapBurst(el, t, big) {
    if (!el || !t || reduced()) return;
    const b = el.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2, R = Math.random, N = big ? 18 : 10;
    let html = `<i class="tl-ring" style="left:${cx.toFixed(0)}px;top:${cy.toFixed(0)}px;--dl:0s"></i>` +
      (big ? `<i class="tl-ring" style="left:${cx.toFixed(0)}px;top:${cy.toFixed(0)}px;--dl:0.14s"></i>` : "");
    for (let i = 0; i < N; i++) {
      const a = (i * 360) / N + R() * 20 - 10, d = (big ? 56 : 38) + R() * (big ? 34 : 18), sz = (big ? 7 : 6) + R() * 5, star = big && i % 2;
      html += `<i class="tl-spk${star ? " st" : ""}" style="left:${cx.toFixed(1)}px;top:${cy.toFixed(1)}px;--a:${a.toFixed(0)}deg;--d:${d.toFixed(0)}px;` +
        `--g:${(8 + R() * 16).toFixed(0)}px;--s:${(star ? sz * 1.4 : sz).toFixed(1)}px;--du:${(0.8 + R() * 0.5).toFixed(2)}s;--dl:${(R() * 0.08).toFixed(2)}s"></i>`;
    }
    const lay = document.createElement("div");
    lay.className = "tl-fxl"; lay.dataset.t = t; lay.setAttribute("aria-hidden", "true");
    lay.innerHTML = html;
    document.body.appendChild(lay);
    setTimeout(() => lay.remove(), 1800);
  }
  // uitdelen: kaart voor kaart (altijd ±1,8 s; bij 50 kaarten een snelle zwaai). Elke goede telt mee; bij een trede springt de kleur, over je
  // record heen komt de 🏆 (en je beste van de week, als de server die al gaf); wie je inhaalt springt boven zijn kaart. Daarna ✨, 😬, het
  // vlammetje, en je rij in het bord schuift omhoog.
  function lapRun(g) {
    const lap = g.lap;
    if (!lap || !lap.on) return;
    const at = (ms, f) => { lap.t.push(setTimeout(() => { if (G === g && lap.on) f(); }, ms)); };
    const tiles = [...lap.el.querySelectorAll(".tl-lap-c")], dt = Math.max(26, Math.min(115, 1750 / Math.max(1, tiles.length))), t0 = 420;
    let cnt = 0;
    tiles.forEach((el, i) => at(t0 + i * dt, () => {
      el.classList.remove("tl-wait"); el.classList.add("tl-deal");
      lapShow(el.querySelector(".tl-lap-tier"), true);
      const pass = [...el.querySelectorAll(".tl-lap-mark.pass")];
      if (pass.length) at(110, () => { pass.forEach((m) => lapShow(m, true)); play("pass"); });
      if (!el.hasAttribute("data-ok")) return;
      cnt++; lap.n = cnt;
      const nEl = root.querySelector(".tl-end-n"), t = tierOf(cnt);
      if (nEl) {
        nEl.textContent = cnt;
        if (t !== tierOf(cnt - 1)) { nEl.dataset.t = t; lapBump(nEl, "tl-up"); lapBurst(nEl, t, false); play("streak", t); }
        else lapBump(nEl, "tl-tick");
      }
      if (lap.recShown) return;
      if (g.prevRec >= 1 && g.n > g.prevRec && cnt === g.prevRec + 1) {
        lap.recShown = true; lap.recPlayed = true;
        lapRec(g, true);
        lapBurst(nEl, 3, true);
        setTimeout(() => play("record"), 120);
      } else if (!g.rec && !g.recWait && g.prevWk >= 1 && g.n > g.prevWk && cnt === g.prevWk + 1) {
        lap.recShown = true;
        lapRec(g, true);
        setTimeout(() => play("pass"), 90);
      }
    }));
    at(t0 + tiles.length * dt + 220, () => lapEnd(g, false));
  }
  const lapRec = (g, anim) => { const r = root && root.querySelector(".tl-end-rec"); if (r) r.outerHTML = recHtml(g, anim); };
  // klaar (skip = een tik tijdens het uitdelen: meteen de eindstand, zonder animaties)
  function lapEnd(g, skip) {
    const lap = g.lap;
    if (!lap) return;
    lap.t.forEach(clearTimeout); lap.t = [];
    if (!lap.on) return;
    lap.on = false; lap.n = g.n;
    const fresh = !lap.recShown;
    lap.recShown = true; lap.flShown = true;
    lap.el.querySelectorAll(".tl-lap-c").forEach((c) => c.classList.remove("tl-wait", "tl-deal"));
    lap.el.querySelectorAll(".tl-lap-mark.pass, .tl-lap-tier").forEach((m) => lapShow(m, false));
    const best = lap.el.querySelector("[data-best]");
    if (skip) {
      if (best) best.classList.add("best");
      lap.el.querySelectorAll(".tl-lap-mark").forEach((m) => lapShow(m, false));
      draw({});
    } else {
      if (best) best.classList.add("best", "tl-shine");
      lap.el.querySelectorAll(".tl-lap-mark.star").forEach((m) => lapShow(m, true));
      setTimeout(() => { if (G === g) lap.el.querySelectorAll(".tl-lap-mark.near").forEach((m) => lapShow(m, true)); }, 450);
      const nEl = root.querySelector(".tl-end-n"), t = tierOf(g.n);
      if (nEl) { nEl.textContent = g.n; if (t) nEl.dataset.t = t; }
      if (fresh) lapRec(g, true);
      lapShow(root.querySelector(".tl-end-fl"), true);
      root.querySelector(".tl-end")?.setAttribute("aria-live", "polite");
      setTimeout(() => { if (G === g && best) best.classList.remove("tl-shine"); }, 1200);
    }
    if (g.rec && !lap.recPlayed) { lap.recPlayed = true; play("record"); }
    if (lap.climb) { lap.climb = false; climb(); }
  }
  // swipen over de waaier: de kaart onder je vinger (of de muis) komt omhoog met zijn jaartal erop; een tik = die kaart op tafel
  function lapIdx(lap, x) {
    const cs = lap.querySelectorAll(".tl-lap-c"), r = lap.getBoundingClientRect(), cw = cs[0] ? cs[0].offsetWidth : 30;
    const f = (x - r.left - cw / 2) / Math.max(1, r.width - cw);
    return Math.max(0, Math.min(cs.length - 1, Math.round(f * (cs.length - 1))));
  }
  function lapLift(lap, i, buzz) {
    const cs = lap.querySelectorAll(".tl-lap-c"), c = cs[i], yr = lap.querySelector(".tl-lap-yr");
    if (!c || c.classList.contains("tl-lift")) return;
    clearTimeout(lap._drop);
    lap.querySelectorAll(".tl-lap-c.tl-lift").forEach((x) => x.classList.remove("tl-lift"));
    c.classList.remove("tl-deal", "tl-shine");
    c.classList.add("tl-lift");
    if (yr) {
      yr.innerHTML = yHtml(+c.dataset.y);
      yr.classList.toggle("bad", c.classList.contains("bad"));
      yr.style.setProperty("--x", c.offsetLeft + c.offsetWidth / 2 + "px");
      yr.classList.add("on");
    }
    if (buzz && navigator.vibrate) try { navigator.vibrate(6); } catch (e) {}
    // de tafel eronder schuift mee: daar staat dezelfde kaart groot, met zijn tekst (5/12, zijn "bij het swipen die onderste rij mee laten gaan")
    const row = root.querySelector(".tl-row"), big = row && row.querySelector(`.tl-c[data-k="${c.dataset.k}"]`);
    if (big) {
      row.querySelectorAll(".tl-c.tl-peek").forEach((x) => x.classList.remove("tl-peek"));
      big.classList.add("tl-peek");
      row.scrollTo({ left: Math.max(0, big.offsetLeft - (row.clientWidth - big.offsetWidth) / 2), behavior: reduced() ? "auto" : "smooth" });
    }
  }
  function lapDrop(lap, ms) {
    clearTimeout(lap._drop);
    lap._drop = setTimeout(() => {
      lap.querySelectorAll(".tl-lap-c.tl-lift").forEach((x) => x.classList.remove("tl-lift"));
      lap.querySelector(".tl-lap-yr")?.classList.remove("on");
      root.querySelectorAll(".tl-row .tl-c.tl-peek").forEach((x) => x.classList.remove("tl-peek"));   // de tafel blijft staan waar hij is
    }, ms);
  }
  function lapJump(k) {
    const el = root.querySelector(`.tl-row .tl-c[data-k="${k}"]`);
    if (!el) return;
    ensureVisible(k);
    el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduced() ? "auto" : "smooth" });
    el.classList.remove("tl-hit"); void el.offsetWidth; el.classList.add("tl-hit");
  }
  // 📅 klaar met de daily: 5/7 met je rijtje ernaast, je streak (één voor beide dailies, game.js telt hem), het bord van vandaag (ieders
  // rijtje), dan Deel en 🎲 Nieuw spel (naar een vrije run, zoals het schuifje)
  const dayEndHtml = (s) => `<div class="tl-end" aria-live="polite"><div class="tl-end-top"><span class="tl-end-n${s.n === 7 ? " tl-perfect" : ""}">${s.n}<small>/7</small></span>` +
    `<span><span class="tl-end-l">${esc(L.placed(s.n))}</span>${pipsHtml(s)}</span></div>` +
    (s.streakHtml ? `<div class="tl-end-streak">${s.streakHtml}</div>` : "") + dayAllHtml(s) + boardHtml(s) +
    `<div class="tl-end-acts"><button type="button" class="tl-share">${SHARE_SVG}<span>${esc(L.share)}</span></button>` +
    `<button type="button" class="tl-again tl-tofree"><span aria-hidden="true">🎲</span>${esc(L.free)}</button></div></div>`;
  // 🌍 iedereen die vandaag de Timeline-daily speelde en hun gemiddelde (db/242: 'all' bij het bord, zonder bots); pas vanaf 2 spelers
  function dayAllHtml(s) {
    const a = s.board && s.board.all, n = a ? +a.n || 0 : 0;
    if (n < 2 || !Number.isFinite(+a.avg)) return "";
    const avg = (+a.avg).toLocaleString(document.documentElement.lang || "en", { maximumFractionDigits: 1 });
    return `<p class="tl-end-all">${esc(L.dayAll(n, avg))}</p>`;
  }
  // ── je team deze week (db/233): de rijen van het 🏆-bord (naamcel en medailles van game.js); groot team = de top 3, dan jij met je buren ──
  const MEDAL = ["🥇", "🥈", "🥉"];
  function boardRowHtml(r, rank, delta) {
    const nm = H && H.nameCell ? H.nameCell({ display_name: r.name || "", flair: r.flair || null, title: r.title || null, is_me: !!r.me }, rank)
      : esc(r.name || "") + (r.flair ? ` ${esc(r.flair)}` : "") + (r.me ? ` <span class="lb-tag">${esc(L.you)}</span>` : "");
    // 📅 op het bord van de daily ieders rijtje (m = "1101011") naast zijn getal
    const mini = isDayMarks(r.m) ? `<span class="tl-mini${r.m === "1111111" ? " tl-gold" : ""}" aria-hidden="true">${[...r.m].map((x) => `<i${x === "1" ? ' class="ok"' : ""}></i>`).join("")}</span>` : "";
    return `<div class="lb-row${r.me ? " lb-me" : ""}${rank <= 3 ? " lb-top" + rank : ""}${delta > 0 ? " tl-up" : ""}"${delta > 0 ? ` data-d="${delta}"` : ""}>` +
      `<span class="lb-rank">${MEDAL[rank - 1] || rank}</span><span class="lb-name">${nm}${r.bot ? ` <span class="lb-tag lb-bot">${esc(L.bot)}</span>` : ""}</span>` +
      `<span class="lb-val">${mini}${+r.v || 0}${delta > 0 ? `<span class="wk-delta up">▲${delta}</span>` : ""}${r.live ? `<i class="lb-live" aria-hidden="true"></i>` : ""}</span></div>`;
  }
  function wkLeft(ends) {
    const ms = Date.parse(ends) - Date.now();
    return L.wk(Math.floor(ms / 864e5), Math.max(1, Math.ceil(ms / 36e5)));
  }
  const dayLeft = (ends) => L.dayLeft(Math.max(1, Math.ceil((Date.parse(ends) - Date.now()) / 36e5)));
  function boardHtml(s) {
    if (s.recWait) return `<div class="tl-tb tl-tb-wait" aria-hidden="true"></div>`;
    const b = s.board, rows = b && b.rows;
    if (!rows || !rows.length) return "";
    const rankOf = (v) => 1 + rows.filter((r) => r.v > v).length, me = rows.findIndex((r) => r.me);
    // omhoog: je plek met je weekbeste van vóór deze run (prev_wk) tegen die van nu
    let delta = 0;
    if (me >= 0 && s.prevWk != null && rows[me].v > s.prevWk) delta = 1 + rows.filter((r) => !r.me && r.v > s.prevWk).length - rankOf(rows[me].v);
    const show = rows.length <= 6 ? rows.map((r, i) => i) : [...new Set([0, 1, 2, me - 1, me, me + 1])].filter((i) => i >= 0 && i < rows.length).sort((a, c) => a - c);
    let html = "", prev = -1;
    for (const i of show) {
      if (i > prev + 1) html += `<div class="tl-tb-gap" aria-hidden="true">· · ·</div>`;
      html += boardRowHtml(rows[i], rankOf(rows[i].v), rows[i].me ? delta : 0);
      prev = i;
    }
    const head = b.team ? ((H && H.poolPickerHtml && H.poolPickerHtml()) || `<span class="tl-tb-team">${esc(b.team)}</span>`) : `<span class="tl-tb-team">${esc(L.vsBots)}</span>`;
    return `<div class="tl-tb"><div class="tl-tb-head">${head}<span class="tl-tb-wk">${esc(s.daily ? dayLeft(b.ends) : wkLeft(b.ends))}</span></div><div class="lb-table">${html}</div>` +
      (b.team ? "" : `<p class="tl-tb-cap">${esc(L.botsCap)}</p>`) + `</div>`;
  }
  // jij stijgt: je rij begint op je oude plek en schuift omhoog; wie je inhaalt zakt één rij
  function climb() {
    root.querySelectorAll(".tl-tb .lb-row").forEach((r) => { r.style.transform = ""; });   // 🎖️ climbHold zette ze op hun oude plek; nu neemt de animatie het over
    const me = root.querySelector(".tl-tb .lb-row.tl-up");
    if (!me || reduced()) return;
    const rows = [...root.querySelectorAll(".tl-tb .lb-row")], i = rows.indexOf(me), h = me.offsetHeight + 3;
    const passed = rows.slice(i + 1, i + 1 + (+me.dataset.d || 0));
    const opt = { duration: 650, delay: 450, easing: "cubic-bezier(0.3, 0.7, 0.2, 1)", fill: "backwards" };
    try {
      me.animate([{ transform: `translateY(${h * passed.length}px)` }, { transform: "none" }], opt);
      passed.forEach((r) => r.animate([{ transform: `translateY(${-h}px)` }, { transform: "none" }], opt));
    } catch (e) {}
  }
  // 🎖️ het bord kwam binnen tijdens de ereronde: je rij (en wie je inhaalde) alvast op de plek van vóór deze run, tot climb() ze laat schuiven
  function climbHold() {
    const me = root.querySelector(".tl-tb .lb-row.tl-up");
    if (!me || reduced()) return;
    const rows = [...root.querySelectorAll(".tl-tb .lb-row")], i = rows.indexOf(me), h = me.offsetHeight + 3;
    const passed = rows.slice(i + 1, i + 1 + (+me.dataset.d || 0));
    me.style.transform = `translateY(${h * passed.length}px)`;
    passed.forEach((r) => { r.style.transform = `translateY(${-h}px)`; });
  }

  const gameHtml = (s, o = {}) => `<div class="tl-game${LVC ? " tl-ill-on" : ""}${SH ? " tl-pre" : ""}"${o.el ? ` style="--el:${Math.round(o.el)}ms"` : ""}>${hudHtml(s, o)}${s.done ? endHtml(s) : handHtml(s, o)}${tableHtml(s, o)}</div>`;
  // 🃏 db/240: de kaartstijl die je in de kluis koos (H.cards: off/book/dragons/black, alleen ingelogd en verdiend). Het tekenen zit in /timeline-ill.js
  // (CX, lui via H.cardsFx): zolang dat laadt gewone kaarten, daarna één nieuwe draw. LVC = de tekenstand van deze draw (0 = gewoon).
  let CX = null, LVC = 0, cxLoading = false;
  function cardsLevel() {
    const st = H && H.cards ? H.cards() : "off";
    if (!st || st === "off") return 0;
    if (window.JaardleCards) { CX = window.JaardleCards; return CX.lvOf(st); }
    if (!cxLoading && H.cardsFx) {
      cxLoading = true;
      H.cardsFx().then(() => { cxLoading = false; if (root && G) draw({}); }).catch(() => { cxLoading = false; });
    }
    return 0;
  }
  // elke kaart zijn eigen ranken, en steeds dezelfde (jaar en plek in de stapel)
  const cardSeed = (c) => Math.abs((c.y | 0) * 31 + (c.k | 0) * 7) + 1;
  const msgHtml = (text, retry) => `<div class="tl-game"><div class="tl-msg"><p>${esc(text)}</p>${retry ? `<button type="button" class="tl-retry">${esc(L.retry)}</button>` : ""}</div></div>`;

  // ── het spel ──
  // G = het potje op het scherm. GF = je vrije run (🎲), GD = de daily van vandaag (📅, DY = zoals de server hem gaf), MODE = het vak van het
  // schuifje. Allebei blijven liggen als je wisselt; wisselen kan alleen als er geen kaart onderweg is (place() rekent op G).
  let G = null, GF = null, GD = null, DY = null, MODE = "free";
  function newGame(deck) {
    const pile = deck.cards.slice(), fi = pile.findIndex((c) => c.y > 1000 && c.y < 1950);   // een begin uit het midden: aan beide kanten ruimte
    const first = pile.splice(fi >= 0 ? fi : 0, 1)[0];
    return { pile, line: [first], cur: pile.shift(), lives: 3, n: 0, streak: 0, marks: [], done: false, deckDone: false, phase: "idle", rec: false, prevRec: REC,
      deckId: deck.id, moves: [], fx: null, recWait: false, board: null, prevWk: null, chase: null, pass: null, wall: deck.wall || Date.now(), seen: false,
      best: 0, tight: null, lap: null };   // 🎖️ voor de ereronde: je langste reeks en het krapste gat dat je goed vulde
  }
  // 📅 een kaart van de daily leggen zonder animatie (een gespeelde of half gespeelde daily opnieuw opbouwen): goed in gat i, fout waar hij hoort
  function dayPlace(g, i, ok) {
    const c = g.cur;
    g.line.splice(ok ? i : rightIdx(g.line, c), 0, { ...c, ok });
    g.marks.push(ok); g.moves.push(i);
    if (ok) { g.n++; g.streak++; } else g.streak = 0;
    g.cur = g.pile.shift() || null;
  }
  // 📅 de daily als potje: de eerste kaart ligt op tafel, de andere 7 in deze volgorde in je hand. Al gespeeld (de server weet het, of dit
  // toestel): meteen het eindscherm met alles op tafel. Halverwege weggegaan: je zetten opnieuw, en verder waar je was.
  function dailyGame(dy) {
    const cards = dy.cards.map((c, k) => ({ y: c.y, t: String(c.t), c: c.c, k }));
    const pile = cards.slice(1);
    const g = { daily: true, day: dy.day, num: +dy.n || 1, pile, line: [cards[0]], cur: pile.shift(), lives: 3, n: 0, streak: 0, marks: [], done: false,
      phase: "idle", moves: [], fx: null, recWait: false, board: dy.board && Array.isArray(dy.board.rows) ? dy.board : null, prevWk: null, chase: null,
      pass: null, seen: false, streakHtml: "", resend: null };
    const loc = localDay(dy.day), srv = dy.done && isDayMarks(dy.done.m) ? dy.done.m : null, m = srv || (loc && loc.m);
    if (m) {
      for (const x of m) dayPlace(g, rightIdx(g.line, g.cur), x === "1");
      g.done = true;
      if (!srv && loc && Array.isArray(loc.mv) && loc.mv.length === 7) g.resend = loc.mv;   // de server weet het nog niet (offline, of mislukt)
      return g;
    }
    for (const i of loadProg(dy.day) || []) {
      if (!g.cur) break;
      dayPlace(g, i, Number.isInteger(i) && i >= 0 && i <= g.line.length && fits(g.line, i, g.cur));
    }
    if (!g.cur) { g.done = true; g.resend = g.moves.slice(); }   // alle 7 gelegd, maar het venster ging dicht voor de server het wist
    return g;
  }
  // de daily uit een stapel. Een andere dag (of de eerste keer) = een nieuw potje; dezelfde dag = die van jou blijft liggen. Was je gisteren
  // nog bezig, dan maak je die eerst af (de server neemt hem tot vanavond aan).
  function takeDaily(deck) {
    const dy = deck && deck.daily;
    if (!dy) return;
    if (GD && GD.day === dy.day) { DY = dy; if (!GD.board && dy.board && Array.isArray(dy.board.rows)) GD.board = dy.board; return; }
    if (GD && !GD.done && (GD.moves.length || GD.phase !== "idle")) return;
    const old = GD;
    DY = dy; GD = dailyGame(dy);
    if (GD.resend) finishDaily(GD, true);
    else if (GD.done) { if (!GD.board) dayBoard(GD); dayStreak(GD); dayPlay(GD); }
    if (old && G === old) { G = GD; if (root) draw({}); }   // gisteren stond op het scherm: nu die van vandaag
    if (root) ensureKop();   // het kalendertje in het schuifje
  }
  function draw(o = {}) {
    const row0 = root.querySelector(".tl-row"), left = row0 ? row0.scrollLeft : 0, game = root.querySelector(".tl-game");
    // het moment van de laatste goede kaart loopt door na een hertekening (de volgende kaart, het eindscherm): --el = hoe lang al
    const m = G && G.fx, el = m ? performance.now() - m.t0 : 0;
    if (m && o.reveal == null && el < 1800) o = { ...o, reveal: m.k, ct: m.ct, float: m.float, lvl: m.lvl && el < 900, el };
    LVC = G ? cardsLevel() : 0;
    const keep = LVC && game ? CX.harvest(game) : null;   // 🃏 de getekende randen verhuizen naar de nieuwe kaarten i.p.v. opnieuw te worden ontleed
    const html = G ? gameHtml(G, o) : SH && !o.error ? gameHtml(SHELL(), {}) : msgHtml(o.error ? L.error : L.loading, !!o.error);
    if (game) game.outerHTML = html; else root.insertAdjacentHTML("beforeend", html);
    fitHand();
    if (G && G.done && G.lap) {   // 🎖️ de waaier terug onder je getal (één element: het uitdelen loopt door); een andere kaartstijl = opnieuw, in de eindstand
      if (G.lap.lv !== LVC && !G.lap.on) G.lap = { ...lapBuild(G, true), recPlayed: G.lap.recPlayed };
      root.querySelector(".tl-end-top")?.after(G.lap.el);
    }
    if (LVC) CX.paint(root, keep);
    if (G && G.done && G.achvBox && !G.achvBox.isConnected) (root.querySelector(".tl-lap") || root.querySelector(".tl-end-top"))?.after(G.achvBox);
    if (G && G.done && G.play) placePlay(G);
    const row = root.querySelector(".tl-row");
    if (row) row.scrollLeft = left;
    if (o.show != null) ensureVisible(o.show);
    if (o.el && m.line && el < 1200) pulse(root.querySelector(`.tl-c[data-k="${m.k}"]`), m.ct, m.line);
    if (G && G.done && G.board && G.board.team && H && H.wirePoolPicker) {   // het team wisselen = dezelfde kiezer als bij het teambord van de daily
      const g = G, tb = root.querySelector(".tl-tb");
      if (tb) H.wirePoolPicker(tb, () => (g.daily ? dayBoard(g) : switchTeam(g)));
    }
    if (o.climb) climb();
  }
  function ensureVisible(k) {
    const row = root.querySelector(".tl-row"), el = root.querySelector(`.tl-c[data-k="${k}"]`);
    if (!row || !el) return;
    const a = el.offsetLeft, b = a + el.offsetWidth;
    if (a < row.scrollLeft + 16 || b > row.scrollLeft + row.clientWidth - 16) row.scrollLeft = Math.max(0, a - (row.clientWidth - el.offsetWidth) / 2);
  }
  let loading = false;
  const loadWait = [];   // open() wacht hierop zolang er een stapel onderweg is (het laadscherm van game.js)
  // een nieuwe stapel (die brengt ook de daily van vandaag mee). first = Timeline gaat open: dan begin je bij de daily als je die vandaag nog
  // niet speelde, anders bij een vrije run. Anders = een nieuwe vrije run (🎲, Nog een keer, ↻, Opnieuw na een fout).
  async function start(first) {
    if (!first) { MODE = "free"; syncSeg(); }
    const sh = shufGrab();   // 🃏 wat er lag gaat de stapel in, en er wordt al geschud terwijl de nieuwe stapel laadt
    G = null; GF = null;
    loading = true;
    draw();
    if (sh) shufRun(sh);
    try {
      const deck = await (nextDeck || fetchDeck());
      nextDeck = null;
      takeDaily(deck);
      GF = newGame(deck);
      keepBoard(deck.board, deck.at);
      BEST = Math.max(BEST, deck.best || 0);
      GF.chase = chaseFor();
      if (first) MODE = GD && !GD.done ? "daily" : "free";
      if (MODE === "daily" && GD) G = GD; else { MODE = "free"; G = GF; }
      ensureKop(); center();
      if (!shufDeal(sh, G)) draw({ deal: !G.done });
      seen(G);
      if (deck.lang !== LANG) retext();   // 🌐 gewisseld terwijl de stapel onderweg was
    } catch (e) {
      nextDeck = null;
      shufStop(sh);
      if (!G) draw({ error: true });
    }
    loading = false;
    loadWait.splice(0).forEach((f) => f());
  }
  // meetpunten: een potje telt als gestart zodra hij voor het eerst op het scherm staat
  function seen(g) {
    if (!g || g.seen) return;
    g.seen = true;
    if (!g.daily) gc("timeline-start", "Timeline: run started");
    else if (!g.done) gc("timeline-daily-start", "Timeline: daily started");
  }
  const syncSeg = () => document.querySelectorAll("#kop-tl .tab[data-tlmode]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tlmode === MODE)));
  // 📅 | 🎲 in de kop (en 🎲 Nieuw spel op het eindscherm van de daily). Niet terwijl je sleept of een kaart onderweg is.
  function setMode(mode) {
    if (SH) { shufSkip(); return; }
    if (drag || (G && G.phase !== "idle")) return;
    if (mode === "daily") {
      if (!GD || MODE === "daily") return;
      const sh = !GD.done && !GD.moves.length ? shufGrab() : null;
      MODE = "daily"; syncSeg(); G = GD;
      if (shufDeal(sh, GD)) shufRun(sh); else draw({ deal: !GD.done && !GD.moves.length });
      if (GD.done) { const row = root.querySelector(".tl-row"); if (row) row.scrollLeft = 0; }
      seen(GD);
      gc("timeline-tab-daily", "Timeline: daily tab");
      return;
    }
    if (MODE === "free" && G && G === GF && !GF.done) return;
    MODE = "free"; syncSeg();
    gc("timeline-tab-free", "Timeline: new game tab");
    // je vrije run ligt er nog: daar verder. Een stapel zonder zetten van meer dan 6 uur oud wordt vers (de server telt een run na 12 uur niet meer).
    if (GF && !GF.done && !(GF.moves.length === 0 && Date.now() - (GF.wall || 0) > 6 * 36e5)) {
      const sh = !GF.moves.length ? shufGrab() : null;
      G = GF;
      if (shufDeal(sh, GF)) shufRun(sh); else draw({ deal: !GF.moves.length });
      seen(GF);
      return;
    }
    if (loading) { G = null; draw(); return; }   // de stapel is onderweg: het laadscherm tot hij er is (start() zet hem neer)
    start();
  }
  // 📅 het bord van vandaag zonder record (al gespeeld op dit toestel, of een ander team gekozen)
  async function dayBoard(g) {
    if (!H || !H.rpc) return;
    try {
      const pool = H.pool ? await H.pool() : null;
      const b = await H.rpc("get_timeline_daily_board", { p_day: g.day, p_pool: (pool && pool.id) || null, p_client: (H.clientId && H.clientId()) || null });
      if (b && Array.isArray(b.rows)) { g.board = b; if (G === g && root) draw({}); }
    } catch (e) {}
  }
  // 📅 je streak onder je uitslag (één voor beide dailies; game.js telt hem, fresh = de server weet net van deze dag)
  function dayStreak(g, fresh) {
    if (!H || !H.tlStreak) return Promise.resolve();
    return H.tlStreak(!!fresh).then((h) => { g.streakHtml = h || ""; if (G === g && root) draw({}); }).catch(() => {});
  }
  // 📅 🃏 bot | Jaardle onder Deel en 🎲 (28/11, zijn "kan je bij timeline na daily ook die 2 icons toevoegen van robot daagt je uit en nog
  // een voor de jaardle zelf"): de rij van het Jaardle-eindscherm (game.js playCardsHtml), rechts nu Jaardle; de klikken zitten in game.js.
  // Eén element per daily (g.play) dat bij elke draw terug onder de knoppen gaat, zoals het prestatie-kaartje: zo wordt hij niet bij elke
  // hertekening opnieuw gedeeld. Opnieuw opgehaald bij elk openen van Timeline (de bot die klaarstaat kan intussen een ander zijn).
  function dayPlay(g) {
    if (!H || !H.playCards) return;
    H.playCards().then((html) => {
      const tpl = document.createElement("template");
      tpl.innerHTML = html || "";
      if (g.play) g.play.remove();
      g.play = tpl.content.firstElementChild || null;
      if (G === g && root) placePlay(g);
    }).catch(() => {});
  }
  function placePlay(g) {
    const el = g.play, acts = root.querySelector(".tl-end-acts");
    if (!el || !acts || !g.daily) return;
    if (acts.nextElementSibling !== el) acts.after(el);
    if (el.dataset.armed) return;
    el.dataset.armed = "1";
    if (H && H.armPlay) H.armPlay(el, true);
  }
  // 📅 klaar: je rijtje op dit toestel (voor de streak zonder account), dan één aanroep naar de server (natellen + het bord van vandaag), dan je
  // streak. quiet = een daily die al klaar was maar die de server nog niet kende (opnieuw sturen bij het openen).
  async function finishDaily(g, quiet) {
    const m = g.marks.map((x) => (x ? "1" : "0")).join(""), mv = (g.resend || g.moves).slice(0, 7);
    g.resend = null;
    saveDay(g.day, m, mv); dropProg();
    const live = !!(H && H.rpc && (myUid() || (H.clientId && H.clientId())));
    g.recWait = live && !g.board;
    dayPlay(g);   // tegelijk met het natellen
    if (!quiet && G === g && root) draw({});
    let res = null;
    if (live) {
      try {
        const pool = H.pool ? await H.pool() : null;
        res = await Promise.race([
          H.rpc("record_timeline_daily", { p_day: g.day, p_moves: mv, p_client: (H.clientId && H.clientId()) || null, p_pool: (pool && pool.id) || null }),
          wait(8000).then(() => null),
        ]);
      } catch (e) { res = null; }
    }
    g.recWait = false;
    if (res && isDayMarks(res.m) && res.m !== m) saveDay(g.day, res.m, mv);   // de server had al een rijtje van je (een ander toestel): dat telt
    if (res && res.board && Array.isArray(res.board.rows)) g.board = res.board;
    if (G === g && root) draw({});
    await dayStreak(g, true);
    // 🃏 db/242: Kroniekschrijver telt nu ook je goede kaarten uit de daily; een nieuwe trede = het kaartje onder je uitslag, zoals na een run
    if (res && !quiet && H.tlAchv && H.user && H.user()) {
      const box = document.createElement("div");
      box.className = "tl-achv";
      g.achvBox = box;
      (root.querySelector(".tl-lap") || root.querySelector(".tl-end-top"))?.after(box);
      H.tlAchv(box).catch(() => {});
    }
    if (g.board && !quiet) gc("timeline-daily-board-" + (g.board.team ? "team" : "bots"), "Timeline: daily board (" + (g.board.team ? "team" : "bots") + ")");
  }
  // de kaart vliegt van je hand naar het gat (een kloon; de echte kaart is dan al weg)
  async function fly(fromEl, from, slot) {
    const to = slot.getBoundingClientRect(), ref = root.querySelector(".tl-c"), r = ref.getBoundingClientRect();
    const fl = fromEl.cloneNode(true);
    fl.classList.remove("tl-drag", "tl-deal", "tl-front");
    fl.classList.add("tl-fly");
    fl.removeAttribute("tabindex");
    Object.assign(fl.style, { left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px", transform: "none" });
    document.body.appendChild(fl);
    fromEl.style.visibility = "hidden";
    const tx = to.left + to.width / 2 - r.width / 2 - from.left, ty = to.top + to.height / 2 - r.height / 2 - from.top;
    try {
      await fl.animate([{ transform: "none" }, { transform: `translate(${tx}px, ${ty}px) scale(${r.width / from.width}, ${r.height / from.height})` }],
        { duration: reduced() ? 1 : 340, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "forwards" }).finished;
    } catch (e) {}
    fl.remove();
  }
  // ── 🃏 schudden bij elke nieuwe start (26/11, zijn "waarom niet alle 3 maken en gewoon random switcht ja altijd schudden bij starten";
  // mockup https://claude.ai/artifact/6DfCspfSrsq2aqaYCm8T5j). Wat er lag gaat de stapel in: de kaarten op tafel vliegen terug (of worden
  // opzij geveegd), je hand en het eindscherm ook. De stapel wordt geschud, elke keer anders: riffel, waaier of afnemen. Zolang de nieuwe
  // stapel nog laadt, blijft hij schudden; "Kaarten schudden…" zie je niet meer. Dan delen: de beginkaart open op tafel, de bovenste draait
  // om in je hand. ±1–1,25 s; een tik = meteen klaar; minder beweging = zoals vroeger.
  // Het nieuwe spel staat er al onder: met hand en tafel onzichtbaar (tl-pre), of zolang de stapel laadt een lege tafel (SHELL). De kaarten
  // vliegen in een vaste laag in het scherm (.tl-shuf, die gaat mee dicht met de pagina).
  let SH = null, shufLast = "";
  const SHELL = () => ({ pile: [], line: [], cur: null, lives: 3, n: 0, streak: 0, marks: [], moves: [], done: false, phase: "busy", chase: null, pass: null });
  const ST = (x = 0, y = 0, r = 0, ry = 180, s = 1) => `perspective(900px) translate(${x}px, ${y}px) rotate(${r}deg) rotateY(${ry}deg) scale(${s})`;
  const sy = (i) => -i * 0.9;   // de dikte van de stapel
  const box = (r) => ({ left: r.x + "px", top: r.y + "px", width: r.w + "px", height: r.h + "px" });
  const SC = 0.82;   // afnemen: de stapel iets kleiner, dan blijft hij binnen het scherm
  // pak wat er nu ligt, vóórdat het nieuwe spel eronder komt. null = niet schudden (minder beweging, scherm dicht, er wordt al geschud)
  function shufGrab() {
    if (!root || root.hidden || SH || reduced() || !Element.prototype.animate) return null;
    let lay = root.querySelector(":scope > .tl-shuf");
    if (!lay) {
      lay = document.createElement("div");
      lay.className = "tl-shuf"; lay.setAttribute("aria-hidden", "true"); lay.inert = true;
      root.appendChild(lay);
    }
    const P = lay.getBoundingClientRect(), rel = (el) => { const r = el.getBoundingClientRect(); return { x: r.left - P.left, y: r.top - P.top, w: r.width, h: r.height }; };
    const src = [], row = root.querySelector(".tl-row"), rr = row && row.getBoundingClientRect();
    if (rr) root.querySelectorAll(".tl-row .tl-c").forEach((e) => {
      const r = e.getBoundingClientRect();
      if (r.width && r.right > rr.left + 8 && r.left < rr.right - 8 && src.length < 8) src.push({ r: rel(e), html: e.outerHTML });
    });
    const hf = root.querySelector(".tl-card.tl-front"), end = root.querySelector(".tl-end");
    if (hf && hf.offsetWidth) src.push({ r: rel(hf.parentNode), html: hf.outerHTML, hand: true });
    const vs = Object.keys(SHUF).filter((v) => v !== shufLast), v = vs[Math.floor(Math.random() * vs.length)];
    shufLast = v;
    const me = { v, lay, src, end: end && end.offsetWidth ? { r: rel(end), html: end.outerHTML } : null, skip: false, dead: false, pend: [], g: null, ok: null, z: 20 };
    me.ready = new Promise((res) => { me.go = (ok) => { if (me.ok === null) { me.ok = !!ok; res(me.ok); } }; });
    SH = me;
    return me;
  }
  // het nieuwe potje ligt er: vers (nog niets gelegd) = delen; anders stoppen. false = niet geschud, de aanroeper tekent zelf.
  function shufDeal(me, g) {
    if (!me || me.dead) return false;
    if (g.done || g.moves.length) { shufStop(me); return false; }
    g.phase = "busy"; me.g = g;
    draw({});
    me.go(true);
    return true;
  }
  const shWait = (me, t) => new Promise((res) => {
    if (me.skip) { res(); return; }
    const f = () => { clearTimeout(id); res(); };
    const id = setTimeout(() => { me.pend = me.pend.filter((p) => p !== f); res(); }, t);
    me.pend.push(f);
  });
  function shAn(me, el, kf, o = {}) {
    let a;
    try { a = el.animate(kf, { easing: o.easing || "ease", duration: o.duration || 300, delay: o.delay || 0, fill: "both" }); } catch (e) { return Promise.resolve(); }
    if (me.skip) a.finish();
    return a.finished.catch(() => {});
  }
  const shMv = (me, e, to, o) => { const p = shAn(me, e, [{ transform: e._t }, { transform: to }], o); e._t = to; return p; };
  function shCard(me, r, face, t) {
    const d = document.createElement("div");
    d.className = "tl-sc"; Object.assign(d.style, box(r)); d.style.transform = t; d._t = t;
    d.innerHTML = `<div class="tl-sf">${face || ""}</div><div class="tl-sb"></div>`;
    me.lay.appendChild(d);
    return d;
  }
  // een tik: alles wat beweegt meteen op zijn eind, en geen pauzes meer (laadt de stapel nog, dan wacht de stapel stil)
  function shufSkip() {
    const me = SH;
    if (!me || me.skip) return;
    me.skip = true;
    try { me.lay.getAnimations({ subtree: true }).forEach((a) => { try { a.finish(); } catch (e) {} }); } catch (e) {}
    me.pend.splice(0).forEach((f) => f());
  }
  function shufStop(me) {
    if (!me || me.dead) return;
    me.dead = true; me.skip = true;
    me.pend.splice(0).forEach((f) => f());
    me.lay.textContent = "";
    if (SH === me) SH = null;
    if (me.g && me.g.phase === "busy") me.g.phase = "idle";
    me.go(false);
  }
  function shufDone(me) {
    const g = me.g;
    shufStop(me);
    if (g && G === g && root) { draw({}); const el = root.querySelector(".tl-game"); if (el) el.classList.add("tl-in"); }
  }
  // de drie manieren; deck = de stapel van onder naar boven, D = waar hij ligt. Geven de nieuwe volgorde.
  async function shRiffle(me, deck, D) {   // twee helften naast elkaar; om en om valt de bovenste kaart van een helft op de nieuwe stapel
    const h = deck.length >> 1, L = deck.slice(0, h), R = deck.slice(h), dx = D.w * 0.36, s = 0.72, ez = "cubic-bezier(.3,.7,.3,1)";
    await Promise.all([...L.map((e, i) => shMv(me, e, ST(-dx, -6 + sy(i), -6, 180, s), { duration: 130, easing: ez })),
      ...R.map((e, i) => shMv(me, e, ST(dx, -6 + sy(i), 6, 180, s), { duration: 130, easing: ez }))]);
    const order = [];
    for (let i = Math.max(L.length, R.length) - 1; i >= 0; i--) { if (L[i]) order.push(L[i]); if (R[i]) order.push(R[i]); }
    await Promise.all(order.map((e, j) => shWait(me, j * 21).then(() => {
      e.style.zIndex = String(++me.z);
      const to = ST(0, sy(j), 0, 180, s), p = shAn(me, e, [{ transform: e._t }, { transform: ST(0, sy(j) - 7, 0, 180, s * 1.02), offset: 0.7 }, { transform: to }],
        { duration: 110, easing: "cubic-bezier(.4,0,.4,1)" });
      e._t = to;
      return p;
    })));
    await Promise.all(order.map((e, j) => shAn(me, e, [{ transform: e._t }, { transform: ST(0, sy(j) - 3, 0, 180, s * 1.03), offset: 0.4 }, { transform: e._t }], { duration: 80 })));
    return order;
  }
  async function shFan(me, deck) {   // één keer open als een waaier (zoals de tegels onder de deur) en in een andere volgorde dicht
    const n = deck.length, span = 34, order = deck.slice();
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    deck.forEach((e) => { e.style.transformOrigin = "50% 120%"; });
    await Promise.all(deck.map((e, i) => shMv(me, e, ST(0, sy(i), -span / 2 + (span * i) / (n - 1)), { duration: 180, delay: i * 6, easing: "cubic-bezier(.2,.8,.3,1)" })));
    await shWait(me, 30);
    order.forEach((e, j) => { e.style.zIndex = String(j + 1); });
    await Promise.all(deck.map((e, i) => shMv(me, e, ST(0, sy(order.indexOf(e))), { duration: 170, delay: Math.abs(i - (n - 1) / 2) * 8, easing: "cubic-bezier(.6,0,.35,1)" })));
    deck.forEach((e) => { e.style.transformOrigin = ""; });
    return order;
  }
  async function shCut(me, deck, D, k, dir) {   // afnemen: de bovenste k opzij en eronder (zijwaarts: omhoog bedekte het de balk)
    const n = deck.length, top = deck.slice(n - k), bot = deck.slice(0, n - k), ez = "cubic-bezier(.3,.7,.3,1)";
    await Promise.all([...top.map((e, i) => shMv(me, e, ST(dir * D.w * 0.27, -D.h * 0.15 + sy(n - k + i), dir * 5, 180, SC), { duration: 110, easing: ez })),
      ...bot.map((e, i) => shMv(me, e, ST(-dir * D.w * 0.05, sy(i), -dir * 2, 180, SC), { duration: 110, easing: ez }))]);
    top.forEach((e, i) => { e.style.zIndex = String(i + 1); });
    bot.forEach((e, i) => { e.style.zIndex = String(k + i + 1); });
    await Promise.all([...top.map((e, i) => shMv(me, e, ST(0, sy(i), 0, 180, SC), { duration: 110, easing: "cubic-bezier(.5,0,.6,1)" })),
      ...bot.map((e, i) => shMv(me, e, ST(0, sy(k + i), 0, 180, SC), { duration: 110 }))]);
    return [...top, ...bot];
  }
  const SHUF = { riffle: shRiffle, fan: shFan, cut: async (me, d, D) => shCut(me, await shCut(me, d, D, 4, 1), D, 6, -1) };
  async function shufRun(me) {
    const P = me.lay.getBoundingClientRect(), rel = (el) => { const r = el.getBoundingClientRect(); return { x: r.left - P.left, y: r.top - P.top, w: r.width, h: r.height }; };
    const hand = root.querySelector(".tl-handin");
    if (!hand) { shufStop(me); return; }
    const D = rel(hand), N = 10, deck = [], flying = [];
    // het eindscherm vervaagt; wat er lag gaat de stapel in
    if (me.end) {
      const w = document.createElement("div");
      w.innerHTML = me.end.html;
      const e = w.firstElementChild;
      if (e) { e.classList.add("tl-sg"); Object.assign(e.style, box(me.end.r)); me.lay.appendChild(e); shAn(me, e, [{ opacity: 1 }, { opacity: 0, transform: "scale(0.94)" }], { duration: 170 }).then(() => e.remove()); }
    }
    for (let i = 0; i < N; i++) { const e = shCard(me, D, "", ST(0, sy(i))); e.style.zIndex = String(i + 1); deck.push(e); }
    const sweep = me.v === "cut";
    me.src.forEach((s, j) => {
      const e = shCard(me, s.r, s.html, ST(0, 0, s.hand ? -1.5 : 0, 0));
      e.style.zIndex = String(40 + j);
      const p = sweep && !s.hand   // afnemen: de tafel wordt opzij geveegd; anders vliegt alles terug op de stapel en draait om
        ? shAn(me, e, [{ transform: e._t, opacity: 1 }, { transform: ST(-(s.r.x + s.r.w + 30), 0, -6, 0), opacity: 0.2 }], { duration: 220, delay: j * 30, easing: "cubic-bezier(.5,0,.75,0)" })
        : shAn(me, e, [{ ...box(s.r), transform: e._t }, { ...box(D), transform: ST(0, sy(N)) }], { duration: 220, delay: j * 30, easing: "cubic-bezier(.45,0,.25,1)" });
      flying.push(p.then(() => e.remove()));
    });
    const gather = !sweep && flying.length;
    deck.forEach((e, i) => shAn(me, e, gather ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: ST(0, 26 + sy(i)), opacity: 0 }, { transform: e._t, opacity: 1 }],
      gather ? { duration: 90, delay: 140 } : { duration: 200, delay: 20, easing: "cubic-bezier(.2,.8,.3,1)" }));
    await (gather ? Promise.all(flying) : shWait(me, 220));
    // het invagen weg: een opacity-animatie (ook een afgelopen, met fill) maakt de 3D plat, en dan zie je de rug van de kaarten niet meer
    deck.forEach((e) => { e.getAnimations().forEach((a) => { try { a.commitStyles(); } catch (x) {} a.cancel(); }); e.style.opacity = ""; e.style.transform = e._t; });
    // schudden, en blijven schudden zolang de stapel er nog niet is
    let d = deck;
    do {
      if (me.dead) return;
      d = await SHUF[me.v](me, d, D);
      if (me.ok === null) { if (me.skip) await me.ready; else await shWait(me, 60); }
    } while (me.ok === null);
    if (me.dead || !me.ok) return;
    // delen: de bovenste open op de beginkaart, de volgende draait om in je hand (het nieuwe spel staat er al, onzichtbaar)
    const h2 = root.querySelector(".tl-handin"), s2 = root.querySelector(".tl-row .tl-c"), f2 = root.querySelector(".tl-card.tl-front");
    if (!h2 || !s2 || !f2 || d.length < 4) { shufDone(me); return; }
    const D2 = rel(h2), S = rel(s2), n = d.length, up = d[n - 1], nx = d[n - 2];
    const mid = (a, b, dx = 0, dy = 0) => ({ x: (a.x + b.x) / 2 + dx, y: (a.y + b.y) / 2 + dy, w: (a.w + b.w) / 2, h: (a.h + b.h) / 2 });
    up.firstElementChild.innerHTML = s2.outerHTML;
    nx.firstElementChild.innerHTML = f2.outerHTML;
    up.style.zIndex = String(me.z + 20); nx.style.zIndex = String(me.z + 19);
    const ps = [shAn(me, up, [{ ...box(D), transform: up._t }, { ...box(mid(D, S, 20, -30)), transform: ST(0, 0, 6, 90), offset: 0.5 }, { ...box(S), transform: ST(0, 0, 0, 0) }],
      { duration: 300, easing: "cubic-bezier(.35,.6,.3,1)" })];
    await shWait(me, 60);
    const rest = d.slice(0, n - 2), bk = [ST(17, 10, 8), ST(9, 5, 4)];
    rest.forEach((e, i) => {
      const k = i - (rest.length - 2);
      ps.push(shAn(me, e, [{ ...box(D), transform: e._t }, { ...box(D2), transform: bk[Math.max(0, k)] }], { duration: k >= 0 ? 280 : 240, easing: "cubic-bezier(.3,.7,.3,1)" }));
    });
    ps.push(shAn(me, nx, [{ ...box(D), transform: nx._t }, { ...box(mid(D, D2)), transform: "perspective(900px) translate(4px, -16px) rotate(1deg) rotateY(90deg)", offset: 0.5 },
      { ...box(D2), transform: "perspective(900px) rotate(-1.5deg) rotateY(0deg)" }], { duration: 290, easing: "cubic-bezier(.3,.6,.3,1)" }));
    await Promise.all(ps);
    if (!me.dead) shufDone(me);
  }

  async function place(i, fromRect) {
    if (!G || G.phase !== "idle" || G.done || !G.cur) return;
    const hand = root.querySelector(".tl-card.tl-front"), slot = root.querySelector(`.tl-slot[data-i="${i}"]`);
    if (!hand || !slot) return;
    G.phase = "busy";
    const c = G.cur, ok = fits(G.line, i, c), j = rightIdx(G.line, c);
    await fly(hand, fromRect || hand.getBoundingClientRect(), slot);
    play("tick");
    G.line.splice(i, 0, { ...c, ok });
    G.cur = null;
    G.marks.push(ok);
    G.moves.push(i);   // db/233: de server telt je run na uit deze zetten
    if (ok) {
      G.n++; G.streak++; G.best = Math.max(G.best || 0, G.streak);
      { const a = G.line[i - 1], b = G.line[i + 1]; if (a && b && (!G.tight || b.y - a.y < G.tight.g)) G.tight = { g: b.y - a.y, k: c.k }; }   // 🎖️ ✨ in de ereronde
      if (G.chase) {   // db/238: ingehaald? Het oude chipje schiet weg, het nieuwe komt eronder vandaan; het toontje na dat van de kaart
        const was = chaseNext(G.chase, G.n - 1), now = chaseNext(G.chase, G.n);
        if (chaseKey(was) !== chaseKey(now)) {
          G.pass = { from: was, t0: performance.now() };
          setTimeout(() => play(now ? "pass" : "top"), 280);
          if (!now) gc("timeline-chase-top", "Timeline: passed everyone on the board this week");
        }
      }
      const s = G.streak, t = tierOf(s), step = isStep(s);
      const a = G.line[i - 1], b = G.line[i + 1], tight = a && b && b.y - a.y <= 10;
      const f = step ? ["hot", L.streak(s)] : tight ? ["good", L.tight] : ["good", "+1"];
      const float = { k: c.k, cls: f[0], text: f[1], t };
      G.fx = { k: c.k, ct: t, float, lvl: step && t > 0, t0: performance.now(), line: 0 };
      draw({ reveal: c.k, ct: t, bump: true, fire: s >= 2, lvl: step && t > 0, tick: !step && t > 0, float, show: c.k, pip: G.daily ? G.marks.length - 1 : -1 });
      G.fx.line = burst(root.querySelector(`.tl-c[data-k="${c.k}"]`), t, s);
      if (s >= 30) play("obsidian", s === 30 ? 3 : bubOf(s) ? 2 : 1);
      else play(step ? "streak" : "good", t);
      await wait(650);
    } else {
      G.fx = null;
      if (!G.daily) G.lives--;   // 📅 de daily heeft geen levens: een fout is een rood vakje, je speelt door
      G.streak = 0;
      const bi = G.daily ? -1 : G.lives;
      draw({ reveal: c.k, breakIdx: bi, float: { k: c.k, cls: "bad", text: j < i ? L.goesEarlier : L.goesLater }, show: c.k, pip: G.daily ? G.marks.length - 1 : -1 });
      play("bam");
      await wait(1050);
      // de kaart schuift naar waar hij hoort. 🎖️ Hoe ver ernaast: van het jaar tot de buur aan die kant van het gat (≤ 5 jaar = 😬 in de ereronde)
      const before = root.querySelector(`.tl-c[data-k="${c.k}"]`).getBoundingClientRect();
      const miss = j < i ? G.line[i - 1].y - c.y : c.y - G.line[i + 1].y;
      G.line.splice(i, 1);
      G.line.splice(j, 0, { ...c, ok: false, near: miss <= 5 });
      draw({ breakIdx: bi, show: c.k });
      const el = root.querySelector(`.tl-c[data-k="${c.k}"]`), after = el.getBoundingClientRect();
      if (!reduced()) {
        try {
          await el.animate([{ transform: `translate(${before.left - after.left}px, ${before.top - after.top}px)` }, { transform: "none" }],
            { duration: 480, easing: "cubic-bezier(0.3, 0.7, 0.2, 1)" }).finished;
        } catch (e) {}
      }
      await wait(250);
    }
    if (G.daily) {   // 📅 je zetten op dit toestel: halverwege weg = later verder; na de 7e klaar (geen levens, dus altijd alle 7)
      if (G.pile.length) saveProg(G);
      else {
        G.done = true; G.phase = "idle";
        draw({});
        const row = root.querySelector(".tl-row");
        if (row) row.scrollLeft = 0;
        if (G.n === 7) {   // foutloos: je gekozen viering, zoals bij een gewonnen Jaardle-daily (rapport 2 #7, zijn "7prima")
          play("record");
          const y = G.line[G.line.length - 1].y;
          setTimeout(() => { if (H && H.celebrate) H.celebrate(y); }, 700);
        }
        gc("timeline-daily-end-" + G.n, `Timeline: daily ended with ${G.n}/7`);
        finishDaily(G);
        return;
      }
    }
    else if (G.lives <= 0 || !G.pile.length) {
      G.done = true; G.deckDone = G.lives > 0; G.phase = "idle"; G.prevRec = REC;
      // met een stapel-id telt de server na en zegt hij of het een record is (ook van een ander toestel); anders alleen dit toestel
      const live = isLive(G);
      G.recWait = live;
      if (!live) { G.rec = G.n > REC; if (G.rec) { REC = G.n; ls(REC_KEY, REC); } }
      G.lap = lapBuild(G);   // 🎖️ de ereronde: de waaier staat klaar (met minder beweging meteen in de eindstand)
      draw({});
      const row = root.querySelector(".tl-row");
      if (row) row.scrollLeft = 0;
      if (G.lap.on) lapRun(G);
      else if (!live && G.rec) play("record");
      if (live) finishRun(G);
      gc("timeline-end-" + endBand(G.n), `Timeline: ended with ${endBand(G.n)} correct`);
      if (G.deckDone) gc("timeline-deck-op", "Timeline: placed the whole deck");
      prefetch();
      return;
    }
    G.cur = G.pile.shift();
    G.phase = "idle";
    draw({ deal: true });
    if (!G.daily && G.pile.length < 3) prefetch();
  }

  // ── de run naar de server (db/233): één verzoek aan het eind; geeft je record (prev_best) en het bord terug ──
  const isLive = (g) => !!(g.deckId && H && H.rpc && ((H.user && H.user()) || (H.clientId && H.clientId())));
  async function finishRun(g) {
    let res = null;
    try {
      const pool = H.pool ? await H.pool() : null;
      res = await Promise.race([
        H.rpc("record_timeline_run", { p_deck: g.deckId, p_moves: g.moves, p_client: (H.clientId && H.clientId()) || null, p_pool: (pool && pool.id) || null }),
        wait(8000).then(() => null),
      ]);
    } catch (e) { res = null; }
    const best = Math.max(g.prevRec, (res && res.prev_best) || 0);
    g.prevRec = best; g.rec = g.n > best; g.recWait = false;
    REC = Math.max(REC, g.n, best); ls(REC_KEY, REC);
    g.board = res && res.board && Array.isArray(res.board.rows) ? res.board : null;
    g.prevWk = res ? res.prev_wk : null;
    keepBoard(g.board, performance.now());
    if (GF && GF !== g && !GF.done && g.board) GF.chase = chaseFor();   // al een nieuwe run: die jaagt voortaan op het verse bord (nooit de daily)
    if (G !== g) return;   // al een nieuw potje
    // 🎖️ tijdens de ereronde: je rij in het bord blijft op zijn oude plek tot de waaier klaar is (lapEnd → climb); het record-geluid komt op
    // het moment dat het getal eroverheen telt. Wist de server van een hoger record (ander toestel), dan geen 🏆 in de waaier.
    const lap = g.lap;
    if (lap && !g.rec) lap.el.querySelectorAll(".tl-lap-mark.rec").forEach((x) => x.remove());
    if (lap && lap.on) { draw({}); lap.climb = true; climbHold(); }
    else draw({ climb: true });
    if (g.rec && !(lap && (lap.on || lap.recPlayed))) { if (lap) lap.recPlayed = true; play("record"); }
    // 🃏 db/240: Kroniekschrijver telt je goede kaarten; een nieuwe trede = het kaartje onder je getal (en op platina de pop-up met de kaartstijlen)
    if (res && H.tlAchv && H.user && H.user()) {
      const box = document.createElement("div");   // eerst op het scherm (leeg), dan vult game.js hem; een volgende draw zet hem terug (draw)
      box.className = "tl-achv";
      g.achvBox = box;
      (root.querySelector(".tl-lap") || root.querySelector(".tl-end-top"))?.after(box);
      H.tlAchv(box).catch(() => {});
    }
    if (g.board) gc("timeline-board-" + (g.board.team ? "team" : "bots"), "Timeline: board on the end screen (" + (g.board.team ? "team" : "bots") + ")");
  }
  async function switchTeam(g) {
    try {
      const pool = H.pool ? await H.pool() : null;
      const b = await H.rpc("get_timeline_board", { p_pool: (pool && pool.id) || null, p_client: (H.clientId && H.clientId()) || null });
      keepBoard(b, performance.now());
      if (G === g && b && Array.isArray(b.rows)) { g.board = b; g.prevWk = null; draw({}); }
    } catch (e) {}
  }

  // ── de stand van deze week als pop-up (tik op het chipje, db/238): de rijen van het eindscherm; jouw rij telt live mee (groen stipje) ──
  const WK_ID = "modal-tlwk";
  function weekRows(board, n) {
    const rows = board.rows.map((r) => ({ ...r })), me = rows.find((r) => r.me);
    if (me) { if (n > me.v) { me.v = n; me.live = true; } }
    else if (n > 0) rows.push({ name: (H && H.myName && H.myName()) || "", flair: (H && H.myFlair && H.myFlair()) || null, me: true, v: n, live: true });
    return rows.sort((a, b) => b.v - a.v || (a.live ? 1 : 0) - (b.live ? 1 : 0));   // gelijk: wie er al stond blijft boven
  }
  function weekHtml() {
    const b = CB.board, rows = weekRows(b, G && !G.done ? G.n : 0);
    const head = b.team ? ((H && H.poolPickerHtml && H.poolPickerHtml()) || esc(b.team)) : esc(L.vsBots);
    const list = rows.map((r) => boardRowHtml(r, 1 + rows.filter((x) => x.v > r.v).length, 0)).join("");
    return `<div class="modal-backdrop" data-close></div><div class="modal-card tl-wkpop">` +
      `<header class="modal-header"><h2 id="tlwk-title">${head}</h2><button type="button" class="modal-close" data-close aria-label="${esc(L.close)}">✕</button></header>` +
      `<div class="modal-body"><p class="tl-wkpop-sub">${esc(wkLeft(b.ends))}</p><div class="lb-table">${list}</div>` +
      (b.team ? "" : `<p class="tl-tb-cap">${esc(L.botsCap)}</p>`) + `</div></div>`;
  }
  function fillWeek(el) {
    el.innerHTML = weekHtml();
    if (CB.board.team && H && H.wirePoolPicker) H.wirePoolPicker(el, () => weekSwitch(el));
  }
  function openWeek() {
    if (!CB.board || !H) return;
    gc("timeline-chase-tap", "Timeline: standings opened from the chip");
    let el = document.getElementById(WK_ID);
    if (!el) {
      el = document.createElement("div");
      el.id = WK_ID; el.className = "modal"; el.hidden = true;
      el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "tlwk-title");
      el.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) H.closeModal(WK_ID); });
      document.body.appendChild(el);   // als laatste: boven het Timeline-scherm
    }
    fillWeek(el);
    H.openModal(WK_ID, { over: true });   // over: Timeline eronder blijft open; ✕, Esc en de achtergrond = terug naar je run
  }
  // een ander team gekozen in de pop-up: dat bord, en de rest van je run jaag je op dat team
  async function weekSwitch(el) {
    try {
      const pool = H.pool ? await H.pool() : null;
      const b = await H.rpc("get_timeline_board", { p_pool: (pool && pool.id) || null, p_client: (H.clientId && H.clientId()) || null });
      if (!b || !Array.isArray(b.rows)) return;
      keepBoard(b, performance.now());
      if (GF && !GF.done) GF.chase = chaseFor();
      if (!el.hidden) fillWeek(el);
      if (G && !G.done && G.phase === "idle") draw();
    } catch (e) {}
  }

  // ── ↻ naast de hartjes: een nieuwe stapel. Halverwege een run (er ligt al iets) eerst de vraag; zonder zetten, op het eindscherm of na een
  // laadfout meteen. Nooit terwijl een kaart onderweg is: place() rekent na zijn pauzes nog op G. ──
  const ASK_ID = "modal-tlrst";
  function askRestart() {
    if (loading || drag) return;
    if (!G || G.done || !G.moves.length) { start(); return; }
    if (G.phase !== "idle") return;
    let el = document.getElementById(ASK_ID);
    if (!el) {
      el = document.createElement("div");
      el.id = ASK_ID; el.className = "modal"; el.hidden = true;
      el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "tlrst-title");
      el.addEventListener("click", (e) => {
        if (e.target.closest(".tl-ask-yes")) { H.closeModal(ASK_ID); restartRun(); return; }
        if (e.target.closest("[data-close]")) { H.closeModal(ASK_ID); const b = root.querySelector(".tl-hud .tl-rst"); if (b) b.focus(); }
      });
      document.body.appendChild(el);   // als laatste: boven het Timeline-scherm
    }
    el.innerHTML = `<div class="modal-backdrop" data-close></div><div class="modal-card tl-ask" tabindex="-1"><span class="tl-ask-ico">${RST_SVG}</span>` +
      `<h2 id="tlrst-title">${esc(L.rstQ)}</h2>${G.n ? `<p>${esc(L.rstSub(G.n))}</p>` : ""}` +
      `<div class="tl-ask-acts"><button type="button" class="tl-ask-yes">${esc(L.rstYes)}</button><button type="button" class="tl-ask-no" data-close>${esc(L.rstNo)}</button></div></div>`;
    H.openModal(ASK_ID, { over: true });   // over: Timeline eronder blijft open; Verder, Esc en de achtergrond = terug naar je run
    const card = el.querySelector(".tl-ask");   // de focus in de pop-up (Tab = Opnieuw), zonder ring om een knop na een tik
    if (card) card.focus({ preventScroll: true });
  }
  // de run stopt hier en telt mee zoals een gewoon einde (de server telt de zetten tot nu na); dan meteen een nieuwe stapel
  function restartRun() {
    const g = G;
    if (!g || g.done || g.phase !== "idle") return;
    g.done = true;
    if (g.n > 0) {
      if (isLive(g)) finishRun(g);   // G is dan al de nieuwe run: finishRun tekent niets, werkt alleen je record en het chipje bij
      else if (g.n > REC) { REC = g.n; ls(REC_KEY, REC); }
    }
    gc("timeline-restart", "Timeline: restarted mid-run");
    start();
  }

  // slepen: de kaart volgt je vinger; boven de tafel gaat het dichtstbijzijnde gat open; loslaten = leggen
  let drag = null;
  function pick() {
    const row = root.querySelector(".tl-row");
    if (!row) return;
    // dwars (26/11) staat je hand links náást de tafel: pas een gat openen als je vinger boven de tafel is (anders legde een klein
    // schuifje de kaart helemaal links), en pas naar links scrollen als je al op de tafel was (anders schoof hij weg terwijl je
    // er vanaf links op kwam). Rechtop begint je vinger midden boven de tafel, dus daar verandert niets.
    const rr = row.getBoundingClientRect(), near = drag.py > rr.top - 90 && drag.py < rr.bottom + 40 && drag.px > rr.left - 24;
    if (drag.onRow == null) drag.onRow = drag.x0 > rr.left - 24;   // rechtop begin je altijd boven de tafel
    if (!drag.onRow && drag.px > rr.left + 60) drag.onRow = true;
    let best = -1, bd = 1e9;
    if (near) root.querySelectorAll(".tl-slot").forEach((s) => { const r = s.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - drag.px); if (d < bd) { bd = d; best = +s.dataset.i; } });
    if (near && drag.slot >= 0 && best !== drag.slot) {   // niet heen en weer springen terwijl het gat opengaat
      const cur = root.querySelector(`.tl-slot[data-i="${drag.slot}"]`);
      if (cur) { const r = cur.getBoundingClientRect(); if (Math.abs(r.left + r.width / 2 - drag.px) - bd < 34) best = drag.slot; }
    }
    if (best !== drag.slot) {
      root.querySelectorAll(".tl-slot.tl-open").forEach((s) => s.classList.remove("tl-open"));
      const s = best >= 0 && root.querySelector(`.tl-slot[data-i="${best}"]`);
      if (s) s.classList.add("tl-open");
      drag.slot = best;
    }
    if (near) { if (drag.px < rr.left + 44) { if (drag.onRow) row.scrollLeft -= 9; } else if (drag.px > rr.right - 44) row.scrollLeft += 9; }
  }
  const loop = () => { if (!drag) return; pick(); drag.raf = requestAnimationFrame(loop); };
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null; cancelAnimationFrame(d.raf);
    if (d.moved && d.slot >= 0) { place(d.slot, d.card.getBoundingClientRect()); return; }
    d.card.classList.remove("tl-drag"); d.card.style.transform = "";
    root.querySelectorAll(".tl-slot.tl-open").forEach((s) => s.classList.remove("tl-open"));
  };
  // slepen en tikken: één keer, op het scherm zelf (ensurePage)
  function listen(root) {
    let fitRaf = 0;   // een ander venster (of de adresbalk van een telefoon) = een andere --tl-hh: de tekst opnieuw passen
    addEventListener("resize", () => { cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(fitHand); });
    root.addEventListener("pointerdown", (e) => {
      const card = e.target.closest(".tl-card.tl-front");
      if (!card || !G || G.phase !== "idle" || G.done) return;
      const sb = e.target.closest(".tl-scroll .tl-txt");   // het scrollbalkje van een lange tekst pakken = scrollen, niet de kaart slepen
      if (sb && e.offsetX > sb.clientWidth) return;
      drag = { card, id: e.pointerId, x0: e.clientX, y0: e.clientY, px: e.clientX, py: e.clientY, moved: false, slot: -1, raf: 0 };
      try { card.setPointerCapture(e.pointerId); } catch (err) {}
    });
    root.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (!drag.moved) { if (Math.hypot(dx, dy) < 6) return; drag.moved = true; drag.card.classList.remove("tl-deal"); drag.card.classList.add("tl-drag"); loop(); }
      drag.px = e.clientX; drag.py = e.clientY;
      drag.card.style.transform = `translate(${dx}px, ${dy}px) rotate(${Math.max(-7, Math.min(7, dx / 30))}deg) scale(1.03)`;
    });
    root.addEventListener("pointerup", endDrag);
    root.addEventListener("pointercancel", endDrag);
    // muis: de tafel slepen om je kaarten terug te zien, ook na afloop. Een vinger scrolt hem al; een sleep is nooit een tik op een gat.
    let pan = null, panClick = false;
    root.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0 || drag) return;
      const row = e.target.closest(".tl-row");
      if (row && row.scrollWidth > row.clientWidth) pan = { row, id: e.pointerId, x0: e.clientX, l0: row.scrollLeft, on: false };
    });
    root.addEventListener("pointermove", (e) => {
      if (!pan || e.pointerId !== pan.id) return;
      const dx = e.clientX - pan.x0;
      if (!pan.on) {
        if (Math.abs(dx) < 5) return;
        pan.on = true;
        pan.row.classList.add("tl-pan");
        try { pan.row.setPointerCapture(e.pointerId); } catch (err) {}
        try { getSelection().removeAllRanges(); } catch (err) {}
      }
      pan.row.scrollLeft = pan.l0 - dx;
    });
    const endPan = (e) => {
      if (!pan || e.pointerId !== pan.id) return;
      if (pan.on) { pan.row.classList.remove("tl-pan"); panClick = true; setTimeout(() => { panClick = false; }, 0); }
      pan = null;
    };
    root.addEventListener("pointerup", endPan);
    root.addEventListener("pointercancel", endPan);
    root.addEventListener("click", (e) => { if (panClick) { panClick = false; e.stopPropagation(); e.preventDefault(); } }, true);
    // 🎖️ swipen over de waaier van de ereronde: de kaart onder je vinger komt omhoog met zijn jaartal (een vinger: pas na 6 px opzij, zodat
    // omhoog/omlaag de pagina blijft scrollen; touch-action: pan-y). Een muis tilt al op door erover te zweven. Loslaten = even blijven staan.
    let scrub = null;
    root.addEventListener("pointerdown", (e) => {
      const lap = e.target.closest(".tl-lap");
      if (!lap || !G || !G.lap || drag) return;
      if (G.lap.on) lapEnd(G, true);
      const cur = root.querySelector(".tl-lap") || lap;   // lapEnd tekende opnieuw: het element blijft hetzelfde
      scrub = { lap: cur, id: e.pointerId, x0: e.clientX, y0: e.clientY, on: false };
    });
    root.addEventListener("pointermove", (e) => {
      if (scrub && e.pointerId === scrub.id) {
        if (!scrub.on) {
          const dx = Math.abs(e.clientX - scrub.x0), dy = Math.abs(e.clientY - scrub.y0);
          if (dy > 10 && dy > dx) { scrub = null; return; }
          if (dx < 6) return;
          scrub.on = true;
          try { scrub.lap.setPointerCapture(e.pointerId); } catch (err) {}
        }
        lapLift(scrub.lap, lapIdx(scrub.lap, e.clientX), e.pointerType !== "mouse");
        return;
      }
      if (e.pointerType !== "mouse" || e.buttons || !G || !G.lap || G.lap.on) return;
      const lap = e.target.closest && e.target.closest(".tl-lap");
      if (lap) lapLift(lap, lapIdx(lap, e.clientX), false);
    });
    const endScrub = (e) => {
      if (!scrub || e.pointerId !== scrub.id) return;
      if (scrub.on) lapDrop(scrub.lap, 650);
      scrub = null;
    };
    root.addEventListener("pointerup", endScrub);
    root.addEventListener("pointercancel", endScrub);
    root.addEventListener("pointerout", (e) => {
      if (e.pointerType !== "mouse" || scrub) return;
      const lap = e.target.closest && e.target.closest(".tl-lap");
      if (lap && !(e.relatedTarget && lap.contains(e.relatedTarget))) lapDrop(lap, 120);
    });
    root.addEventListener("click", async (e) => {
      if (SH) { shufSkip(); return; }   // 🃏 een tik tijdens het schudden: meteen gedeeld
      // 🎖️ een kaart in de waaier = die kaart op tafel; een tik op het eindscherm tijdens het uitdelen = meteen de eindstand
      const lc = e.target.closest(".tl-lap-c");
      if (lc && G && G.lap) { if (G.lap.on) lapEnd(G, true); lapJump(lc.dataset.k); return; }
      if (G && G.lap && G.lap.on && e.target.closest(".tl-end") && !e.target.closest("button, a")) { lapEnd(G, true); return; }
      const s = e.target.closest(".tl-slot");
      if (s) { place(+s.dataset.i); return; }
      if (e.target.closest(".tl-tofree")) { setMode("free"); return; }   // 📅 klaar met de daily: 🎲 Nieuw spel
      if (e.target.closest(".tl-retry")) { start(!GF && !GD); return; }   // mislukte eerste stapel: opnieuw zoals bij het openen
      if (e.target.closest(".tl-again")) { start(); return; }
      if (e.target.closest(".tl-rst")) { askRestart(); return; }
      if (e.target.closest(".tl-next")) { openWeek(); return; }
      const sh = e.target.closest(".tl-share");
      if (sh && G) {
        const txt = G.daily ? dayShareText(L, G.num, G.marks.map((x) => (x ? "1" : "0")).join("")) : shareText(L, G.n, G.marks, G.rec);
        const lab = sh.querySelector("span"), was = lab.textContent;
        gc(G.daily ? "timeline-daily-share" : "timeline-share", G.daily ? "Timeline: daily shared" : "Timeline: shared");
        if (isMobile() && navigator.share) { try { await navigator.share({ text: txt }); } catch (err) {} return; }
        const done = () => { lab.textContent = L.copied; setTimeout(() => { lab.textContent = was; }, 1600); };
        try { await navigator.clipboard.writeText(txt); } catch (err) {}
        done();
      }
    });
  }

  // ── het scherm en de kop ──
  function ensureCss() {
    if (document.getElementById("tl-css")) return;
    const st = document.createElement("style");
    st.id = "tl-css"; st.textContent = CSS;
    document.head.appendChild(st);
  }
  function ensurePage() {
    root = document.getElementById(PAGE_ID);
    if (root) return root;
    root = document.createElement("section");
    root.id = PAGE_ID; root.className = "modal tl-page tl"; root.hidden = true;
    root.setAttribute("aria-label", "Timeline");
    (document.querySelector("main") || document.body).appendChild(root);
    listen(root);
    return root;
  }
  function ensureKop() {
    let k = document.getElementById("kop-tl");
    const nav = document.getElementById("mode-tabs");
    if (!nav) return null;
    if (!k) {
      k = document.createElement("div");
      k.id = "kop-tl"; k.className = "kop-tl";
      nav.appendChild(k);
      k.addEventListener("click", (e) => {   // 📅 | 🎲
        const b = e.target.closest(".tab[data-tlmode]");
        if (b) setMode(b.dataset.tlmode);
      });
      if (window.ResizeObserver) { const ro = new ResizeObserver(() => center()); ro.observe(k); }
    }
    k.innerHTML = kopHtml();
    return k;
  }
  // het logo echt in het midden van de kop als er ruimte is, zoals bij Duels (centerLogo in duel.js): het woord zelf;
  // nooit dichter dan 6 px bij de deur of het schuifje
  function center() {
    const k = document.getElementById("kop-tl"), nav = document.getElementById("mode-tabs"), lg = k && k.querySelector(".tl-logo");
    if (!k || !nav || !lg || !k.offsetParent) return;
    lg.style.setProperty("--kd-dx", "0px");
    const r = lg.getBoundingClientRect(), w = lg.querySelector(".tl-logo-in").getBoundingClientRect(), n = nav.getBoundingClientRect();
    const door = document.getElementById("world-door"), snb = k.querySelector(".tl-seg");
    const lo = (door && door.offsetParent ? door.getBoundingClientRect().right : r.left) + 6 - r.left;
    const hi = (snb ? snb.getBoundingClientRect().left : n.right) - 6 - r.right;
    const want = n.left + n.width / 2 - (w.left + w.width / 2);
    lg.style.setProperty("--kd-dx", (hi < lo ? 0 : Math.round(Math.min(hi, Math.max(lo, want)))) + "px");
  }
  function useLang(l) { LANG = T[l] ? l : "en"; L = T[LANG]; }
  // game.js: de deur op de Duels-pagina, de nieuwsbalk of het adres /timeline/. Een lopend potje gaat gewoon verder waar je was. Geeft een
  // promise die afloopt zodra de kaarten er liggen (of de foutmelding met "Opnieuw"): zolang houdt game.js het laadscherm op (worldGo, 26/11).
  function open(host) {
    H = host;
    const was = LANG;
    useLang(H.lang);
    if (was !== LANG && (GF || GD)) { nextDeck = null; retext(); }   // 🌐 gewisseld op een andere pagina: je run en de daily in de nieuwe taal
    ensureCss(); ensurePage(); ensureKop();
    H.openModal(PAGE_ID);
    center();
    if (G && GD && GD.done) dayPlay(GD);   // 🃏 bot | Jaardle vers (een andere bot, of ⚡/⚔️ gewisseld in Duels)
    if (G || loading) draw(); else start(true);
    return loading ? new Promise((r) => loadWait.push(r)) : Promise.resolve();
  }
  // 🌐 op de Timeline-pagina: de teksten in de nieuwe taal, en sinds 4/12 ook de kaarten die al liggen (zijn "als je bij timelines wisselt bij
  // language dat de kaartjes niet een andere taal komen; als je wisselt per url dan wel"); de volgende stapel komt in de nieuwe taal
  function setLang(l) {
    if (!H) return;
    H.lang = l;
    useLang(l);
    nextDeck = null;
    ensureKop();
    center();
    if (root) draw();
    retext();
  }
  // db/281: de kaarten van je run (op tafel, in je hand, op de stapel) en van de daily in de taal van nu, zonder opnieuw te beginnen. De server
  // kent je stapel aan zijn id en de daily aan zijn dag, en geeft de teksten in dezelfde volgorde (k). Mislukt het (of een server van vóór
  // db/281), dan blijven ze zoals ze waren; de volgende stapel komt hoe dan ook in de nieuwe taal.
  let RT = 0;
  async function retext() {
    const lang = LANG, gf = GF, gd = GD, id = (gf && gf.deckId) || null, day = (gd && gd.day) || null;
    if (!id && !day) return;
    const n = ++RT;
    let j = null;
    try { const r = await post("get_timeline_texts", { p_lang: lang, p_id: id, p_day: day }); j = r.ok ? await r.json() : null; } catch (e) { j = null; }
    if (n !== RT || lang !== LANG || !j) return;   // intussen nog eens gewisseld: die aanroep doet het
    const a = gf && Array.isArray(j.cards) && swapTexts(gf, j.cards), b = gd && Array.isArray(j.daily) && swapTexts(gd, j.daily);
    if (b && DY && DY.day === gd.day) DY.cards.forEach((c, k) => { if (typeof j.daily[k] === "string" && j.daily[k]) c.t = j.daily[k]; });
    // een kaart in de lucht of een schudbeurt: die tekent zelf opnieuw als hij klaar is, met de nieuwe teksten
    if ((a || b) && root && G && (G === gf || G === gd) && !drag && !SH && G.phase === "idle") draw({});
  }
  function swapTexts(g, ts) {
    let hit = false;
    const set = (c) => { const t = c && ts[c.k]; if (typeof t === "string" && t && t !== c.t) { c.t = t; hit = true; } };
    g.line.forEach(set); g.pile.forEach(set); set(g.cur);
    return hit;
  }
})();
