// Tests voor /timeline.js (🗓️ Timeline, alpha, db/226): de spelregels (gat past, waar hij wél hoort), de teksten in alle vijf talen,
// de deeltekst, en sinds 22/11 de Timeline-pagina in de app: /timeline/ uit de template (noindex, niet in de sitemap), timeline.js lui
// geladen door game.js, en de deur naast 🌐 die rondgaat (Jaardle → Duels → Timeline → Jaardle).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url));
const ROOT = join(dir, "..");
const SRC = readFileSync(join(ROOT, "timeline.js"), "utf8");

// timeline.js zonder pagina: zonder #tl start hij niet en geeft hij alleen zijn kern op window.JaardleTimeline
function core() {
  const win = {};
  const doc = { getElementById: () => null };
  new Function("window", "document", SRC)(win, doc);
  return win.JaardleTimeline;
}

test("een gat past als het jaar ertussen ligt; hetzelfde jaar telt aan beide kanten", () => {
  const { fits, rightIdx } = core();
  const line = [{ y: -45 }, { y: 1436 }, { y: 1436 }, { y: 1969 }];
  assert.equal(fits(line, 0, { y: -300 }), true);
  assert.equal(fits(line, 0, { y: 100 }), false);
  assert.equal(fits(line, 1, { y: 1436 }), true);
  assert.equal(fits(line, 2, { y: 1436 }), true);
  assert.equal(fits(line, 3, { y: 1436 }), true);
  assert.equal(fits(line, 4, { y: 1436 }), false);
  assert.equal(fits(line, 4, { y: 2014 }), true);
  assert.equal(fits([{ y: 1900 }], 1, { y: 1900 }), true);
  // waar hij wél hoort: na alle kaarten met een jaar ≤ het zijne, en dat gat past altijd
  for (const y of [-500, -45, 0, 1436, 1500, 1969, 2022]) assert.equal(fits(line, rightIdx(line, { y }), { y }), true, `jaar ${y}`);
  assert.equal(rightIdx(line, { y: 1436 }), 3);
  assert.equal(rightIdx(line, { y: -100 }), 0);
});

test("alle vijf talen hebben dezelfde teksten, en elke functie geeft tekst", () => {
  const { T } = core();
  const langs = ["nl", "en", "de", "es", "pt"];
  assert.deepEqual(Object.keys(T).sort(), [...langs].sort());
  const keys = Object.keys(T.nl).sort();
  for (const l of langs) {
    assert.deepEqual(Object.keys(T[l]).sort(), keys, `sleutels ${l}`);
    for (const k of keys) {
      const v = T[l][k];
      assert.equal(typeof v, typeof T.nl[k], `${l}.${k}`);
      if (typeof v === "function") assert.equal(typeof v(2, 3), "string", `${l}.${k}()`);
      if (typeof v === "string") assert.ok(v.length > 0, `${l}.${k} leeg`);
    }
    assert.equal(T[l].cats.length, 8, `${l}: acht categorieën`);
  }
});

test("de reeks in treden (3 · 5 · 10 · 15 · 20 · 30) en na 30 elke 5 belletjes, steeds meer (23/11)", () => {
  const { tierOf, isStep, bubOf, bubN } = core();
  assert.deepEqual([0, 2, 3, 4, 5, 9, 10, 14, 15, 19, 20, 29, 30, 53].map(tierOf), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
  for (const n of [3, 5, 10, 15, 20, 30, 35, 40, 45, 50, 55]) assert.equal(isStep(n), true, `${n} is een mijlpaal`);
  for (const n of [1, 2, 4, 11, 29, 31, 34, 36, 52]) assert.equal(isStep(n), false, `${n} geen mijlpaal`);
  assert.equal(bubOf(30), null);
  assert.deepEqual([35, 40, 45, 50, 55].map((n) => bubOf(n)[0]), ["🤯", "🚀", "🌟", "🐐", "🤯"]);
  assert.deepEqual([35, 40, 45, 50, 55, 60, 80].map(bubN), [9, 12, 15, 18, 21, 24, 24]);
  // de emoji van de belletjes moeten in ons emoji-font zitten (jaardle-emoji.woff2: 🤯🔥✨🚀☄️⚡🌟💎🐐🏆🎉)
  const ok = new Set(["🤯", "🔥", "✨", "🚀", "☄️", "⚡", "🌟", "💎", "🐐", "🏆", "🎉"]);
  for (const n of [35, 40, 45, 50]) for (const e of bubOf(n)) assert.ok(ok.has(e), `${e} niet nagekeken in het emoji-font`);
});

test("de deeltekst: score, blokjes in speelvolgorde en het adres", () => {
  const { T, shareText, endBand } = core();
  const s = shareText(T.nl, 11, [true, true, false, true], true);
  assert.equal(s, "Jaardle Timeline: 🗓️ 11 kaarten (record!)\n📊 🟩🟩🟥🟩\njaardle.com/timeline");
  assert.match(shareText(T.en, 1, [true], false), /^Jaardle Timeline: 🗓️ 1 card\n/);
  assert.deepEqual([0, 4, 5, 9, 10, 19, 20, 55].map(endBand), ["0-4", "0-4", "5-9", "5-9", "10-19", "10-19", "20+", "20+"]);
});

test("Timeline-pagina — de build schrijft /timeline/ in elke taal: vindbaar, in de sitemap, eigen kop, het lijstje naast 🌐 linkt naar Jaardle", () => {
  const read = (f) => readFileSync(join(ROOT, f), "utf8");
  const pages = { "timeline/index.html": ["en", "/timeline/", "/"], "en/timeline/index.html": ["en", "/timeline/", "/"],
    "nl/timeline/index.html": ["nl", "/nl/timeline/", "/nl/"], "de/timeline/index.html": ["de", "/de/timeline/", "/de/"],
    "es/timeline/index.html": ["es", "/es/timeline/", "/es/"], "pt/timeline/index.html": ["pt", "/pt/timeline/", "/pt/"] };
  const main = read("nl/index.html");
  for (const [f, [lang, url, home]] of Object.entries(pages)) {
    assert.ok(existsSync(join(ROOT, f)), `${f} bestaat (npm run build)`);
    const h = read(f);
    assert.match(h, new RegExp(`<html lang="${lang}">`), f);
    assert.doesNotMatch(h, /<meta name="robots"/, `${f}: vindbaar in Google (sinds 24/11)`);
    assert.match(h, new RegExp(`<link rel="canonical" href="https://jaardle\\.com${url}">`), f);
    assert.match(h, /<title>Jaardle Timeline[^<]*<\/title>/, f);
    assert.match(h, /<header class="site-intro sr-only">\n\s+<h1>Jaardle Timeline[^<]*<\/h1>/, `${f}: eigen kop zonder data-i18n`);
    assert.match(h, /<button id="world-door" class="kop-door kop-wheel" type="button" data-at="t" aria-haspopup="menu" aria-expanded="false" aria-controls="world-pop" aria-label="Timeline"/, `${f}: de knop zegt Timeline`);
    assert.match(h, new RegExp(`<a class="wd-item" role="menuitem" data-w="j" href="${home}">`), `${f}: het lijstje linkt naar Jaardle in dezelfde taal`);
    assert.ok(!/<script[^>]+timeline\.js/.test(h), `${f}: timeline.js laadt lui (game.js)`);
    assert.equal(h.match(/content="(default-src[^"]*)"/)[1], main.match(/content="(default-src[^"]*)"/)[1], `${f}: zelfde CSP als de hoofdpagina`);
  }
  for (const url of Object.values(pages).map(([, u]) => u)) assert.match(read("sitemap.xml"), new RegExp(`<loc>https://jaardle\\.com${url}</loc>`), `${url} in de sitemap`);
  assert.ok(!/<meta name="robots"/.test(main) && !/<meta name="robots"/.test(read("nl/duels/index.html")), "Jaardle en Duels zijn ook vindbaar");
  // ld+json (24/11): elke modus heet in de structured data naar zichzelf, Duels in de taal van de pagina
  const ldName = (f) => JSON.parse(read(f).match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]).name;
  for (const f of Object.keys(pages)) assert.equal(ldName(f), "Jaardle Timeline", `${f}: ld+json-naam`);
  for (const [f, n] of [["index.html", "Jaardle"], ["nl/index.html", "Jaardle"], ["duels/index.html", "Jaardle Duels"], ["nl/duels/index.html", "Jaardle Duels"],
    ["de/duels/index.html", "Jaardle Duelle"], ["es/duels/index.html", "Jaardle Duelos"], ["pt/duels/index.html", "Jaardle Duelos"]]) assert.equal(ldName(f), n, `${f}: ld+json-naam`);
  // de knop zegt waar je bent; het lijstje erachter is op elke pagina hetzelfde (alle spellen, in de taal van de pagina)
  assert.match(read("nl/duels/index.html"), /<button id="world-door" class="kop-door kop-wheel" type="button" data-at="d" [^>]*aria-label="Duels"/);
  assert.match(main, /<button id="world-door" class="kop-door kop-wheel" type="button" data-at="j" [^>]*aria-label="Jaardle"/);
  const list = (h) => h.match(/<div id="world-pop" class="wd-pop" role="menu" hidden>[^]*?<\/div>/)[0];
  assert.equal(list(read("nl/duels/index.html")), list(main));
  assert.equal(list(read("nl/timeline/index.html")), list(main));
  assert.match(list(main), /data-w="j" href="\/nl\/"[^]*data-w="d" href="\/nl\/duels\/"[^]*data-w="t" href="\/nl\/timeline\/"/);
});

test("timeline.js — lui geladen door game.js, een pagina zoals /duels/ (één tegelijk), de kop in #mode-tabs, 🗓️-laadscherm", () => {
  const GAME = readFileSync(join(ROOT, "game.js"), "utf8"), TPL = readFileSync(join(ROOT, "index.template.html"), "utf8");
  const tl = core();
  assert.equal(typeof tl.open, "function");
  assert.equal(typeof tl.setLang, "function");
  assert.ok(!/<script[^>]+timeline\.js/.test(TPL), "niet in de pagina: alleen lui");
  assert.match(GAME, /const loadTl = fxLoader\("\/timeline\.js", "JaardleTimeline"\);/);
  assert.match(GAME, /const TL_PAGE = "modal-tl", APP_PAGES = \[DUELS_PAGE, TL_PAGE\];/);
  assert.match(GAME, /function onTlPath\(\) \{ return \/\\\/timeline\\\/\?\$\/\.test\(location\.pathname\); \}/);
  assert.match(GAME, /else if \(tlLand\) loadTl\(\)\.then\(\(TL\) => TL\.open\(tlHost\(\)\)\)\.catch\(\(\) => \{\}\)\.finally\(veilOff\);/, "het adres /timeline/ opent de pagina");
  assert.match(GAME, /for \(const other of APP_PAGES\) \{   \/\/ één pagina tegelijk/);
  assert.match(GAME, /const page = \{ d: "duels", t: "timeline" \}\[worldNow\(\)\] \|\| "";/, "🌐 houdt de pagina");
  assert.match(GAME, /if \(page === "timeline"\) window\.JaardleTimeline\?\.setLang\?\.\(lang\);/);
  // het laadscherm: head-script voor het pad (sinds 26/11 de TI/ME-tegel, data-load="t"); open() geeft een promise die afloopt zodra de
  // kaarten er liggen, game.js haalt het dan weg (veilOff; ook het 🗓️ van een oude pagina uit de cache, data-tlload)
  assert.match(TPL, /\/\\\/timeline\\\/\?\$\/\.test\(p\) \? "t" : "j"/);
  assert.match(GAME, /r\.removeAttribute\("data-tlload"\);/);
  assert.match(SRC, /return loading \? new Promise\(\(r\) => loadWait\.push\(r\)\) : Promise\.resolve\(\);/);
  assert.match(SRC, /loading = false;\n\s+loadWait\.splice\(0\)\.forEach\(\(f\) => f\(\)\);/);
  // het scherm in <main>, de kop (logo + 🔈) in #mode-tabs; de CSS verbergt het spel en de tabs zolang
  assert.match(SRC, /root\.id = PAGE_ID; root\.className = "modal tl-page tl"; root\.hidden = true;/);
  assert.match(SRC, /k\.id = "kop-tl"; k\.className = "kop-tl";\n\s+nav\.appendChild\(k\);/);
  assert.match(tl.CSS, /\[data-tlhome\] main > :not\(#modal-tl\):not\(#mode-tabs\)/);
  assert.match(tl.CSS, /\[data-tlhome\] #mode-tabs > :is\(\.jl-mid, \.mode-seg\) \{ display: none; \}/);
  assert.match(tl.CSS, /\.tl-snd \{ flex: none;[^}]*width: 1\.95rem; height: 1\.95rem;[^}]*border: 1px solid var\(--border\); border-radius: 50%; \}/, "🔈 als rondje van 31 px, zoals op Duels");
  assert.match(tl.CSS, /\.tl-c \.tl-t \{[^}]*overflow-wrap: anywhere; hyphens: auto;/, "lange woorden vallen niet van de kaart");
  assert.ok(!/\btl-kop\b|HOME\[/.test(SRC), "geen eigen kop of terugknop meer");
});

test("de knop naast 🌐 klapt uit tot een lijstje met de spellen (8/12; was de rondgaande deur van 22/11); de tegel is waar je bent", () => {
  const GAME = readFileSync(join(ROOT, "game.js"), "utf8"), CSS = readFileSync(join(ROOT, "style.css"), "utf8");
  const TPL = readFileSync(join(ROOT, "index.template.html"), "utf8");
  assert.ok(!/DOOR_NEXT|doorTap|kw-dots|kw-fan/.test(GAME + CSS + TPL), "niets meer van het rondgaan, de stipjes of de waaier");
  assert.match(GAME, /const WORLD_DIR = \{ j: "", d: "duels", t: "timeline" \};/);
  assert.match(GAME, /function worldTap\(w\) \{\n\s+if \(w === worldNow\(\)\) return;[^\n]*\n\s+if \(w === "d"\) \{ newsSeen\("duels"\); openDuels\("door"\); \}\n\s+else if \(w === "t"\) openTimeline\("door"\);\n\s+else goJaardle\(\);/, "elk spel rechtstreeks, langs de wegen van de nieuwsbalk");
  assert.match(GAME, /function goJaardle\(\) \{\n\s+const show = \(\) => \{ APP_PAGES\.forEach\(\(id\) => \{ if \(document\.getElementById\(id\)\?\.hidden === false\) closeModal\(id\); \}\); return firstGameP; \};/, "naar Jaardle vanaf Duels én Timeline");
  assert.match(GAME, /function worldNow\(\) \{ const b = document\.body; return b\.hasAttribute\("data-tlhome"\) \? "t" : b\.hasAttribute\("data-duelshome"\) \? "d" : "j"; \}/);
  assert.match(GAME, /function appPageSet\(id, on\) \{[^]*?syncDoor\(\);\n\}/, "elke wissel van pagina zet de knop en het lijstje goed");
  // syncDoor: de tegels in het lijstje zijn een kopie uit de knop, de links in de taal van nu, ✓ (aria-current) waar je bent
  assert.match(GAME, /if \(tile && !tile\.firstChild\) tile\.innerHTML = d\.querySelector\(`\.kw-tile\[data-w="\$\{w\}"\]`\)\?\.innerHTML \|\| "";/);
  assert.match(GAME, /a\.setAttribute\("href", langHref\(WORLD_DIR\[w\] \|\| ""\)\);\n\s+if \(w === at\) a\.setAttribute\("aria-current", "page"\); else a\.removeAttribute\("aria-current"\);/);
  // open en dicht: de knop, een tik ernaast, Esc; ⋮ en 🌐 sluiten elkaar en het lijstje
  assert.match(GAME, /pop\.hidden = !open;\n\s+btn\.setAttribute\("aria-expanded", String\(open\)\);\n\s+pop\.classList\.remove\("wd-in"\);/);
  assert.match(GAME, /document\.addEventListener\("click", \(e\) => \{ if \(!worldPop\.hidden && !worldWrap\.contains\(e\.target\)\) toggleWorldMenu\(false\); \}\);/);
  assert.match(GAME, /const wp = document\.getElementById\("world-pop"\);[^\n]*\n\s+if \(wp && !wp\.hidden\) \{/, "Esc sluit eerst het lijstje");
  assert.match(GAME, /toggleLangMenu\(false\); toggleWorldMenu\(false\); toggleMenu\(\);/);
  assert.match(GAME, /toggleMenu\(false\); toggleWorldMenu\(false\); toggleLangMenu\(\);/);
  // de template: de knop met alle tegels en ▾, daarna het lijstje met een regel per spel
  for (const w of ["j", "d", "t"]) assert.match(TPL, new RegExp(`<span class="kw-tile" data-w="${w}">`));
  assert.match(TPL, /<\/span><\/span><span class="wd-caret" aria-hidden="true">▾<\/span><\/button>\n\s+<div id="world-pop" class="wd-pop" role="menu" hidden>/);
  assert.match(TPL, /<a class="wd-item" role="menuitem" data-w="j" href="\{\{href:\}\}">[^\n]*<span class="wd-name">Jaardle<\/span><\/a>/);
  assert.match(TPL, /<a class="wd-item" role="menuitem" data-w="t" href="\{\{href:timeline\}\}">[^\n]*<span class="wd-name">Timeline<\/span><\/a>/);
  // CSS: in het vak van de oude deur (2.5rem), de tegel van waar je bent voor, het lijstje zoals 🌐
  assert.match(CSS, /\.kop-door \{[^}]*width: 2\.5rem;\n\s+height: 2\.5rem;/);
  assert.match(CSS, /\.kop-wheel\[data-at="j"\] \.kw-tile\[data-w="j"\], \.kop-wheel\[data-at="d"\] \.kw-tile\[data-w="d"\], \.kop-wheel\[data-at="t"\] \.kw-tile\[data-w="t"\] \{ opacity: 1; transform: none;/);
  assert.match(CSS, /\.kop-wheel\[aria-expanded="true"\] \.wd-caret \{ transform: rotate\(180deg\); \}/);
  assert.match(CSS, /#lang-pop, #world-pop \{\n\s+position: absolute;/, "dezelfde pop als de taalkeuze");
  assert.match(CSS, /\.wd-item\[aria-current="page"\] \.wd-name::after \{ content: " ✓"; \}/, "✓ waar je bent, zoals bij de talen");
  assert.match(CSS, /\.wd-item \{[^}]*min-height: 2\.75rem;/, "rijen van 44 px");
  assert.match(CSS, /\.kop-wheel\.has-new::after \{ display: none; \}/, "niet het algemene deur-stipje: dat staat in de hoek van de knop, niet van de tegel");
  assert.match(CSS, /\.kop-wheel\.has-new:not\(\[data-at="d"\]\) \.kw-face::after \{[^}]*top: -3px; right: -3px;[^}]*background: var\(--achv-new, #e5484d\);/, "jouw beurt: rood stipje rechtsboven op de tegel (niet op Duels zelf)");
  assert.match(CSS, /#world-door\.has-new:not\(\[data-at="d"\]\) ~ #world-pop \.wd-item\[data-w="d"\] \.wd-tile::after \{/, "en op de Duels-regel");
  assert.match(CSS, /@media \(prefers-reduced-motion: no-preference\) \{\n\s+#world-pop\.wd-in \{ animation: wd-pop/, "de val alleen zonder minder beweging");
  // de TI/ME-tegel: blauw, met de tijdlijnen erachter (make_time_icon.py)
  assert.match(TPL, /<span class="kw-tile" data-w="t"><svg class="kd-logo" viewBox="0 0 512 512" aria-hidden="true" focusable="false"><rect width="512" height="512" rx="128" fill="#1e88e5"\/><g fill="#1565c0">/);
});

test("Wie haal je in? (db/238, 24/11): de doelen van een run en het eerstvolgende doel", () => {
  const { chaseMarks, chaseNext } = core();
  const board = { rows: [{ name: "Sanne", flair: "🦉", v: 24 }, { name: "Joris", v: 19 }, { name: "Kim", me: true, v: 9 }, { name: "Eva", v: 11 }, { name: "Nul", v: 0 }] };
  const m = chaseMarks(board, 23);
  // de anderen (wie op 0 staat niet), dan jij (je beste van deze week), dan je record als dat hoger is
  assert.deepEqual(m.map((x) => x.kind + x.v), ["p24", "p19", "p11", "self9", "rec23"]);
  const at = (n) => { const g = chaseNext(m, n); return g ? g.items.map((x) => x.kind + x.v).join("+") : "top"; };
  assert.equal(at(0), "self9");
  assert.equal(at(9), "self9");     // gelijk = nog niet ingehaald
  assert.equal(at(10), "p11");
  assert.equal(at(12), "p19");
  assert.equal(at(20), "rec23");
  assert.equal(at(24), "p24");
  assert.equal(at(25), "top");
  // record = je beste van deze week: één doel ("jij"), niet twee
  assert.deepEqual(chaseMarks({ rows: [{ me: true, v: 23 }] }, 23).map((x) => x.kind), ["self"]);
  // nog niet gespeeld deze week: alleen je record
  assert.deepEqual(chaseMarks({ rows: [{ name: "Pip", flair: "🐣", bot: true, v: 7 }] }, 12).map((x) => x.kind + x.v), ["bot7", "rec12"]);
  // twee op hetzelfde getal: samen één doel
  assert.equal(chaseNext(chaseMarks({ rows: [{ name: "A", v: 19 }, { name: "B", v: 19 }] }, 0), 3).items.length, 2);
  // geen bord: geen doelen
  assert.deepEqual(chaseMarks(null, 30), [{ kind: "rec", name: "", flair: null, v: 30 }]);
  assert.equal(chaseNext([], 0), null);
});

test("db/238: het bord komt mee met de stapel (speler-id en team), zonder extra aanroep; het chipje vervangt 'goed'", () => {
  const GAME = readFileSync(join(ROOT, "game.js"), "utf8");
  assert.match(SRC, /const args = \{ p_lang: LANG, p_client: [^}]+, p_pool: activePool\(\) \};/);
  assert.match(SRC, /H\.rpc\("get_timeline_deck2", args\)/);   // met een account: met je sessie, dan kent de server je team
  assert.match(SRC, /e\.code === "PGRST202"/);                  // vóór db/238: terug naar de aanroep met alleen p_lang
  // get_timeline_board alleen na een teamwissel (eindscherm of pop-up), nooit bij de start van een run
  assert.equal((SRC.match(/H\.rpc\("get_timeline_board"/g) || []).length, 2);
  assert.match(SRC, /\$\{chip \? "" : `<span>\$\{esc\(L\.good\)\}<\/span>`\}/);
  assert.match(GAME, /flairGlyph: \(raw\) => \{ const p = parseFlair\(raw\); return p\.emoji \? flairGlyphHtml\(p\.emoji\) : ""; \}/);
  // 👑 en 🏆 staan in ons emoji-font (het chipje); de smalle-telefoon-regel zit in de CSS
  assert.match(SRC, /@container tl-hud \(max-width: 20\.5rem\) \{ \.tl-next-n \{ display: none; \}/);
});

test("↻ naast de hartjes (24/11): halverwege een run eerst onze eigen pop-up, de run eindigt dan en telt als score", () => {
  // de knop staat in de balk, direct na de hartjes; de kop blijft logo + 🔈
  assert.match(SRC, /<span class="tl-hl"><span class="tl-hearts"[^`]*\$\{hearts\}<\/span>\$\{rst\}<\/span>/);
  assert.ok(!/kopHtml = [^\n]*\n[^\n]*tl-rst/.test(SRC), "↻ niet in de kop");
  // geen systeem-pop-up: een .modal boven het scherm (over), Esc en de achtergrond sluiten alleen die
  assert.ok(!/\bconfirm\(/.test(SRC), "geen window.confirm");
  assert.match(SRC, /H\.openModal\(ASK_ID, \{ over: true \}\)/);
  // zonder zetten, op het eindscherm of na een laadfout meteen; nooit terwijl een kaart onderweg is
  assert.match(SRC, /if \(!G \|\| G\.done \|\| !G\.moves\.length\) \{ start\(\); return; \}\n\s*if \(G\.phase !== "idle"\) return;/);
  // de afgebroken run naar de server zoals een gewoon einde (die telt de zetten tot nu na), zonder account alleen het record hier
  assert.match(SRC, /if \(g\.n > 0\) \{\n\s*if \(isLive\(g\)\) finishRun\(g\);[^\n]*\n\s*else if \(g\.n > REC\)/);
  // de vraag zegt dat de run eindigt, niet dat je kaarten blijven liggen (zijn "dubbelzinnig")
  const { T } = core();
  assert.equal(T.nl.rstSub(12), "Deze run eindigt op 12.");
  for (const l of Object.keys(T)) assert.match(T[l].rstSub(7), /7/, `${l}: het getal staat in de vraag`);
});


// ── 📅 Timeline van de dag (db/241, 26/11) ──────────────────────────────────────────────────────────────────────────
test("📅 dayReplay = _timeline_daily_replay (db/241): 8 kaarten, 7 zetten, geen levens, een fout schuift naar zijn plek", () => {
  const { dayReplay } = core();
  const ys = [1700, -300, 1400, 2000, 1850, 1930, 1750, 1960];
  assert.equal(dayReplay(ys, [0, 1, 3, 3, 4, 3, 6]), "1111111");
  // de eerste fout (achteraan i.p.v. vooraan) schuift naar voren; daarna rekent alles met de goede lijn verder
  assert.equal(dayReplay(ys, [1, 1, 3, 3, 4, 3, 6]), "0111111");
  // hetzelfde jaar telt aan beide kanten (zoals fits)
  // (de tweede 1900 vooraan = goed; jaar 1 vooraan = goed; jaar 2 vóór jaar 1 = fout, enz.)
  assert.equal(dayReplay([1900, 1900, 1, 2, 3, 4, 5, 6], [0, 0, 0, 0, 0, 0, 0]), "1100000");
  // onzin-zetten = fout, nooit een crash; verkeerde lengtes = null (de server weigert ze ook)
  assert.equal(dayReplay(ys, [99, -1, 1.5, null, "a", 99, 99]), "0000000");
  assert.equal(dayReplay(ys, [0, 1, 3, 3, 4, 3]), null);
  assert.equal(dayReplay(ys.slice(1), [0, 1, 3, 3, 4, 3, 6]), null);
});

test("📅 de deeltekst van de daily: nummer, uitslag, rijtje, adres; geen jaartal en geen kaart", () => {
  const { dayShareText, T } = core();
  assert.equal(dayShareText(T.nl, 12, "1101011"), "Jaardle Timeline #12: 🗓️ 5/7\n📊 🟩🟩🟥🟩🟥🟩🟩\njaardle.com/timeline");
  for (const l of Object.keys(T)) {
    const txt = dayShareText(T[l], 3, "1111111");
    assert.match(txt, /#3/, l); assert.match(txt, /7\/7/, l); assert.ok(!/\b1[0-9]{3}\b/.test(txt), `${l}: geen jaartal`);
  }
});

test("📅 de kop: het schuifje van Jaardle (📅 | 🎲) i.p.v. 🔈; 🔈 staat in ⚙️ (Timeline-geluid)", () => {
  const GAME = readFileSync(join(ROOT, "game.js"), "utf8"), TPL = readFileSync(join(ROOT, "index.template.html"), "utf8");
  // het schuifje: dezelfde klassen als Jaardle (style.css), eigen data-tlmode zodat game.js (els.tabs, switchMode) er niet aan komt
  assert.match(SRC, /<div class="mode-seg tl-seg" role="tablist"/);
  assert.match(SRC, /class="tab" data-tlmode="daily"/);
  assert.match(SRC, /class="tab" data-tlmode="free"/);
  assert.ok(!/data-mode="/.test(SRC), "geen data-mode in timeline.js");
  assert.match(SRC, /\.tl-seg:has\(\.tab\[data-tlmode="free"\]\[aria-selected="true"\]\)::before \{ transform: translateX\(36px\); \}/);
  assert.match(GAME, /tabs: Array\.from\(document\.querySelectorAll\("#mode-tabs \.tab"\)\)/, "els.tabs wordt bij het laden gevuld, vóór #kop-tl bestaat");
  assert.ok(!/class="tl-snd"/.test(SRC), "geen 🔈 meer in de kop");
  // ⚙️ Timeline-geluid: vinkje in de template, in alle talen, en timeline.js luistert
  assert.match(TPL, /data-action="tl-sound" data-i18n="menu_tl_sound" hidden>\{\{i18n:menu_tl_sound\}\}<\/button>/);
  assert.equal((GAME.match(/menu_tl_sound: "/g) || []).length, 5);
  assert.match(GAME, /if \(action === "tl-sound"\) \{/);
  assert.match(GAME, /window\.JaardleTimeline\?\.setSound\?\.\(on\);/);
  assert.match(SRC, /setSound: \(on\) => \{ snd = !!on; \}/);
});

test("📅 de daily: alle 7 leggen (geen levens, geen ↻), halverwege bewaard, één aanroep aan het eind, de streak via game.js", () => {
  const GAME = readFileSync(join(ROOT, "game.js"), "utf8");
  assert.match(SRC, /if \(!G\.daily\) G\.lives--;/);
  assert.match(SRC, /if \(G\.pile\.length\) saveProg\(G\);/);
  assert.equal((SRC.match(/H\.rpc\("record_timeline_daily"/g) || []).length, 1);
  assert.match(SRC, /'daily'|j\.daily/);
  // de balk van de daily: vakjes, geen hartjes en geen ↻
  const hud = SRC.slice(SRC.indexOf("function hudHtml("), SRC.indexOf("// db/238: wie je hierna inhaalt"));
  assert.match(hud, /if \(s\.daily\) \{/);
  assert.ok(!/tl-rst/.test(hud.slice(0, hud.indexOf("const hearts"))), "geen ↻ in de balk van de daily");
  // game.js: de streak-regel voor het eindscherm, en de Timeline-dagen in de streak (getStreakExtras → computeStats)
  assert.match(GAME, /tlStreak: tlStreakHtml/);
  assert.match(GAME, /const withTlDays = \(x\) =>/);
  assert.match(GAME, /tlServer: Array\.isArray\(r\.tl_days\)/);
});

// ── 26/11 (na de livegang): 7/7 goud, 🌍 iedereen vandaag, Kroniekschrijver na de daily, de viering ────────────────────────
test("📅 7/7: goud in de vakjes en ieders rijtje, 🏆 in het deelbericht; de viering via game.js (nooit het Jaardle-antwoord)", () => {
  const { dayShareText, T } = core();
  for (const l of Object.keys(T)) {
    assert.match(dayShareText(T[l], 2, "1111111"), /7\/7 🏆\n/, `${l}: 7/7 met 🏆`);
    assert.ok(!/🏆/.test(dayShareText(T[l], 2, "1111101")), `${l}: 6/7 zonder 🏆`);
  }
  assert.match(SRC, /\$\{s\.done && s\.n === 7 \? " tl-gold" : ""\}/);
  assert.match(SRC, /r\.m === "1111111" \? " tl-gold" : ""/);
  assert.match(SRC, /if \(H && H\.celebrate\) H\.celebrate\(y\);/);
  const GAME = readFileSync(join(ROOT, "game.js"), "utf8");
  assert.match(GAME, /celebrate: tlCelebrate/);
  assert.match(GAME, /function showGoldYears\(firstTry, year\) \{\n  const yr = year \?\? state\.event\?\.year \?\? "";/);
  const cel = GAME.slice(GAME.indexOf("function tlCelebrate("), GAME.indexOf("async function tlStreakHtml("));
  assert.ok(!/state\.event/.test(cel), "de viering van Timeline leest het antwoord van de Jaardle-daily niet");
});

test("📅 🌍 iedereen vandaag: vanaf 2 spelers, uit 'all' bij het bord (db/242), in alle talen met het getal en het gemiddelde", () => {
  const { T } = core();
  for (const l of Object.keys(T)) { const s = T[l].dayAll(23, "5,1"); assert.match(s, /^🌍 23 /, l); assert.match(s, /5,1$/, l); }
  assert.match(SRC, /if \(n < 2 \|\| !Number\.isFinite\(\+a\.avg\)\) return "";/);
  // 🃏 na de daily ook het kaartje van Kroniekschrijver (de server telt de daily-kaarten mee)
  assert.match(SRC, /if \(res && !quiet && H\.tlAchv && H\.user && H\.user\(\)\) \{/);
});

test("🃏 schudden bij elke nieuwe start: drie manieren, willekeurig; blijft schudden tot de stapel er is; een tik = klaar; minder beweging = zoals vroeger", () => {
  const { CSS } = core();
  // drie manieren, nooit twee keer dezelfde achter elkaar
  assert.match(SRC, /const SHUF = \{ riffle: shRiffle, fan: shFan, cut: /);
  assert.match(SRC, /const vs = Object\.keys\(SHUF\)\.filter\(\(v\) => v !== shufLast\)/);
  // niet bij minder beweging, een dicht scherm of als er al geschud wordt
  assert.match(SRC, /if \(!root \|\| root\.hidden \|\| SH \|\| reduced\(\) \|\| !Element\.prototype\.animate\) return null;/);
  // start(): eerst pakken wat er ligt, dan pas het oude spel weg; de stapel laadt terwijl er geschud wordt
  assert.match(SRC, /const sh = shufGrab\(\);[^\n]*\n\s+G = null; GF = null;\n\s+loading = true;\n\s+draw\(\);\n\s+if \(sh\) shufRun\(sh\);/);
  assert.match(SRC, /if \(!shufDeal\(sh, G\)\) draw\(\{ deal: !G\.done \}\);/);
  assert.match(SRC, /nextDeck = null;\n\s+shufStop\(sh\);\n\s+if \(!G\) draw\(\{ error: true \}\);/);
  // alleen een vers potje wordt gedeeld (een halve of gespeelde daily niet)
  assert.match(SRC, /if \(g\.done \|\| g\.moves\.length\) \{ shufStop\(me\); return false; \}/);
  // zolang hij laadt: een lege tafel i.p.v. "Kaarten schudden…"; hand en tafel onzichtbaar tot de kaarten liggen
  assert.match(SRC, /const html = G \? gameHtml\(G, o\) : SH && !o\.error \? gameHtml\(SHELL\(\), \{\}\) : msgHtml/);
  assert.match(SRC, /\$\{SH \? " tl-pre" : ""\}/);
  assert.match(CSS, /\.tl-pre \.tl-handin > \*, \.tl-pre \.tl-cue, \.tl-pre \.tl-strip \{ visibility: hidden; \}/);
  // blijft schudden tot de stapel er is; met een tik wacht hij stil (geen lus zonder pauze)
  assert.match(SRC, /if \(me\.ok === null\) \{ if \(me\.skip\) await me\.ready; else await shWait\(me, 60\); \}/);
  // een tik in het scherm of op het schuifje = meteen klaar
  assert.match(SRC, /if \(SH\) \{ shufSkip\(\); return; \}   \/\/ 🃏 een tik tijdens het schudden/);
  assert.match(SRC, /function setMode\(mode\) \{\n\s+if \(SH\) \{ shufSkip\(\); return; \}/);
  // de les van 26/11: een opacity-animatie maakt de 3D plat (dan geen rug); na het invagen weg
  assert.match(SRC, /deck\.forEach\(\(e\) => \{ e\.getAnimations\(\)\.forEach\(\(a\) => \{ try \{ a\.commitStyles\(\); \} catch \(x\) \{\} a\.cancel\(\); \}\);/);
  // de volgende kaart komt van de stapel: van de plek van b1, met de rug naar je toe, en draait om
  assert.match(CSS, /@keyframes tl-deal \{ 0% \{ transform: perspective\(800px\) translate\(9px, 5px\) rotate\(4deg\) rotateY\(180deg\); \}/);
  assert.match(CSS, /\.tl-card\.tl-deal::before \{ display: none; \}/, "minder beweging: geen rug over de kaart");
});

test("db/281: 🌐 vertaalt ook de kaarten die al liggen (op tafel, in je hand, op de stapel, de daily), zonder opnieuw te beginnen", () => {
  const { swapTexts } = core();
  // je run: op tafel kopieën met ok (place/dayPlace), de kaart in je hand, de stapel; k = de plek in de stapel van de server
  const g = { line: [{ y: 1500, t: "Een", c: 1, k: 3 }, { y: 1600, t: "Twee", c: 2, k: 0, ok: true }], cur: { y: 1700, t: "Drie", c: 1, k: 1 },
    pile: [{ y: 1800, t: "Vier", c: 3, k: 2 }, { y: 1900, t: "Vijf", c: 4, k: 4 }] };
  assert.equal(swapTexts(g, ["Two", "Three", "Four", "One", null]), true);
  assert.deepEqual([...g.line, g.cur, ...g.pile].map((c) => c.t), ["One", "Two", "Three", "Four", "Vijf"], "null of leeg: de oude tekst blijft");
  assert.equal(g.line[1].ok, true, "goed/fout en het jaar blijven");
  assert.equal(g.line[1].y, 1600);
  assert.equal(swapTexts(g, ["Two", "Three", "Four", "One", ""]), false, "niets veranderd: niet opnieuw tekenen");
  assert.equal(swapTexts({ line: [{ t: "A", k: 0 }], cur: null, pile: [] }, ["B"]), true, "zonder kaart in je hand (eindscherm)");
  // de server: get_timeline_texts met het id van je stapel en de dag van de daily, via de anonieme sleutel
  assert.match(SRC, /post\("get_timeline_texts", \{ p_lang: lang, p_id: id, p_day: day \}\)/);
  assert.match(SRC, /if \(n !== RT \|\| lang !== LANG \|\| !j\) return;/, "nog eens gewisseld: alleen de laatste aanroep telt");
  assert.match(SRC, /&& !drag && !SH && G\.phase === "idle"\) draw\(\{\}\);/, "een kaart in de lucht of een schudbeurt tekent zelf opnieuw");
  // waar het gebeurt: 🌐 op de pagina, 🌐 op een andere pagina gewisseld (open), en een stapel die onderweg was in de oude taal
  assert.match(SRC, /nextDeck = null;\n\s+ensureKop\(\);\n\s+center\(\);\n\s+if \(root\) draw\(\);\n\s+retext\(\);/);
  assert.match(SRC, /if \(was !== LANG && \(GF \|\| GD\)\) \{ nextDeck = null; retext\(\); \}/);
  assert.match(SRC, /const at = performance\.now\(\), lang = LANG;/);
  assert.match(SRC, /if \(deck\.lang !== LANG\) retext\(\);/);
});

test("🎖️ de ereronde (5/12): de waaier telt alleen goede kaarten, stipjes op de treden, gezichten bij inhalen, 🏆 bij je record, ✨ en 😬", () => {
  const { lapPlan } = core();
  // de beginkaart (ok undefined) telt niet; 6 goed, 2 fout (de tweede bijna goed)
  const line = [
    { y: 1, k: 0, ok: true }, { y: 2, k: 1, ok: true }, { y: 3, k: 2 }, { y: 4, k: 3, ok: false }, { y: 5, k: 4, ok: true },
    { y: 6, k: 5, ok: true }, { y: 7, k: 6, ok: false, near: true }, { y: 8, k: 7, ok: true }, { y: 9, k: 8, ok: true },
  ];
  const marks = [{ kind: "p", name: "Eva", flair: "🍀", v: 2 }, { kind: "self", name: "Kim", v: 4 }, { kind: "bot", name: "Pip", flair: "🐣", v: 4 }, { kind: "p", name: "Sanne", v: 6 }];
  const p = lapPlan(line, { marks, rec: 4, best: 5 });
  assert.equal(p.good, 6);
  assert.deepEqual(p.cards.map((x) => x.cnt), [1, 2, 0, 0, 3, 4, 0, 5, 6]);
  assert.deepEqual(p.cards.map((x) => x.tier), [0, 0, 0, 0, 1, 0, 0, 2, 0], "brons op 3, zilver op 5");
  // Eva (2) bij de 3e goede, Pip (4) en 🏆 (record 4) bij de 5e; jezelf niet; Sanne (6) niet: die haal je niet in (6 = gelijk)
  const kinds = p.cards.map((x) => x.marks.map((m) => m.kind).join("+"));
  assert.deepEqual(kinds, ["", "", "", "", "p", "star", "near", "bot+rec", ""]);
  assert.deepEqual(p.cards[7].marks.map((m) => m.lv), [0, 1], "twee tekens op één kaart: de tweede een laag hoger");
  assert.equal(p.cards[0].f, 0); assert.equal(p.cards[8].f, 1);
  assert.equal(p.cards[0].r, -p.cards[8].r, "de waaier is symmetrisch");
  assert.equal(p.dense, false);
  // geen record als je hem niet haalde; geen ✨ op een fout; een record van 0 (je eerste run) geeft geen 🏆
  assert.ok(!lapPlan(line, { rec: 6 }).cards.some((x) => x.marks.some((m) => m.kind === "rec")));
  assert.ok(!lapPlan(line, { rec: 0 }).cards.some((x) => x.marks.some((m) => m.kind === "rec")));
  assert.ok(!lapPlan(line, { best: 3 }).cards.some((x) => x.best), "✨ alleen op een goede kaart");
  // meer dan 22 kaarten = dicht (een lint); tekens die te dicht naast elkaar staan gaan een laag hoger
  const long = Array.from({ length: 40 }, (_, i) => ({ y: i, k: i, ok: true }));
  const pl = lapPlan(long, { marks: [{ kind: "p", v: 10 }, { kind: "p", v: 11 }, { kind: "p", v: 12 }] });
  assert.equal(pl.dense, true);
  assert.deepEqual(pl.cards.slice(10, 13).map((x) => x.marks[0].lv), [0, 1, 2]);
  assert.equal(pl.top, 2);
});

test("🎖️ de ereronde zit in het eindscherm van een vrije run (niet de daily), telt op, en het bord schuift pas na afloop", () => {
  assert.match(SRC, /G\.lap = lapBuild\(G\);/);
  assert.match(SRC, /if \(G\.lap\.on\) lapRun\(G\);/);
  assert.match(SRC, /if \(lap && lap\.on\) \{ draw\(\{\}\); lap\.climb = true; climbHold\(\); \}/);
  assert.match(SRC, /if \(lap\.climb\) \{ lap\.climb = false; climb\(\); \}/);
  assert.match(SRC, /const endHtml = \(s\) => \{\n\s+if \(s\.daily\) return dayEndHtml\(s\);/);
  // geen nieuwe woorden: je beste van de week = chSelf met een hoofdletter
  assert.match(SRC, /const wkBest = \(\) => L\.chSelf\.charAt\(0\)\.toUpperCase\(\) \+ L\.chSelf\.slice\(1\);/);
  // swipen: pan-y, zodat omhoog/omlaag de pagina blijft scrollen
  assert.match(SRC, /\.tl-lap \{[^}]*touch-action: pan-y;/);
  // en de tafel eronder schuift mee naar dezelfde kaart (met een randje)
  assert.match(SRC, /big\.classList\.add\("tl-peek"\);\n\s+row\.scrollTo\(\{ left:/);
});
