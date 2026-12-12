// Tests voor ⚔️ Duels (/duel.js, lui geladen; server db/185). Geen DB, geen DOM: duel.js draait in een vm met een kale window.
// Draaien:  cd yeardle-nl && node --test tests/
import { test } from "node:test";
import vm from "node:vm";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const dir = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(join(dir, "..", "duel.js"), "utf8");
const GAME = readFileSync(join(dir, "..", "game.js"), "utf8");
const TPL = readFileSync(join(dir, "..", "index.template.html"), "utf8");
const KO_SRC_FOR_MUSIC = readFileSync(join(dir, "..", "ko.js"), "utf8");

function loadDuel() {
  const head = { kids: [], appendChild(e) { this.kids.push(e); } };
  const win = {};
  const doc = { head, getElementById: () => null, querySelector: () => null, createElement: () => ({ setAttribute() {}, textContent: "" }) };
  vm.runInContext(SRC, vm.createContext({ window: win, document: doc, String, Object, Array, Math, Date, Number, JSON, Intl, Set, Map, URL, encodeURIComponent, setTimeout }));
  return win.Duel;
}
const D = loadDuel();
const X = D._;
const plain = (x) => JSON.parse(JSON.stringify(x));   // objecten uit de vm zijn van een ander "realm": zo vergelijkt deepEqual ze gewoon
const host = (o = {}) => ({ lang: "nl", intl: "nl-NL", loggedIn: false, myName: () => null, ...o });

test("duel.js — teksten in vijf talen met dezelfde sleutels, niets leeg of kapot", () => {
  const langs = D.langs();
  assert.deepEqual(plain([...langs].sort()), ["de", "en", "es", "nl", "pt"]);
  const nl = D.copy("nl");
  const sample = (v) => (typeof v === "function" ? v("Noor", 3, 2, "w") : v);
  for (const l of langs) {
    const c = D.copy(l);
    assert.deepEqual(Object.keys(c).sort(), Object.keys(nl).sort(), `${l}: zelfde sleutels als nl`);
    for (const [k, v] of Object.entries(c)) {
      assert.equal(typeof v, typeof nl[k], `${l}.${k}: zelfde soort`);
      const s = sample(v);
      assert.ok(typeof s === "string" && s.trim() && !/undefined|NaN|\[object/.test(s), `${l}.${k}: leeg of kapot (${s})`);
    }
    if (l !== "nl") assert.notEqual(c.newBtn, nl.newBtn, `${l}: vertaald`);
    assert.match(c.shInvite("Noor"), /^⚔️ /, `${l}: de uitnodiging begint met het zwaard`);
    assert.ok(c.left(23, 0) !== c.left(0, 40));
  }
  assert.equal(D.copy("xx").title, D.copy("en").title, "onbekende taal → Engels");
});

test("duel.js — uitslag: hoogste score per ronde, niet gespeeld verliest, gelijk → totaal", () => {
  const o = X.outcome([87, 74, 6, 100, 72], [95, 52, 38, 92, 85]);
  assert.deepEqual([o.w, o.l, o.res], [2, 3, "l"]);
  assert.deepEqual(plain(o.per), ["l", "w", "l", "w", "l"]);
  assert.equal(o.a, 339); assert.equal(o.b, 362);
  // Bram wint de eerste 3 en stopt; Noor speelde alles: de 2 rondes die Bram liet liggen zijn voor Noor, het duel 3–2 voor Bram.
  const stop = X.outcome([40, 40, 40, 40, 40], [90, 90, 90]);
  assert.deepEqual([stop.w, stop.l, stop.res], [2, 3, "l"], "drie gewonnen rondes blijven gewonnen");
  assert.deepEqual(plain(X.outcome([], []).per), ["n", "n", "n", "n", "n"], "allebei niet gespeeld = niemand");
  assert.equal(X.outcome([], []).res, "d");
  const tie = X.outcome([50, 60, 70, 80, 90], [60, 50, 70, 70, 95]);
  assert.deepEqual([tie.w, tie.l], [2, 2]); assert.equal(tie.res, "w", "2–2 met één gelijke ronde: het totaal beslist (350 tegen 345)");
  assert.equal(X.outcome([50, 50], [50, 50]).res, "d");
  assert.deepEqual(plain(X.stand([95, 52], [87, 74, 6, 100, 72])), { w: 1, l: 1, n: 2 }, "tussenstand: alleen rondes die jullie allebei speelden");
  assert.deepEqual(plain(X.stand([95, 52], [])), { w: 0, l: 0, n: 0 });
});

test("duel.js — scorebord (19/11): de score van de ander pas na je eigen ronde (slotje), klaar = alles, rondes in de kleur van de winnaar, onthulling klapt om", () => {
  const T = D.copy("nl");
  X.setHost(host());
  const active = { status: "active", me: "c", c_name: "Noor", o_name: "Bram", mine: [95, 52], theirs: [87], their_done: 5 };
  const h = X.boardHtml(T, active, { cur: 2, fresh: 1, meta: "nog 21 u", peek: false });
  assert.equal((h.match(/class="db-c/g) || []).length, 10, "twee regels van vijf rondes");
  assert.match(h, /<span class="db-c w">95<\/span>/, "R1: jij won, in jouw kleur");
  assert.match(h, /<span class="db-c l">87<\/span>/, "R1: de ander verloor");
  assert.match(h, /<span class="db-c p new">52<\/span>/, "R2: gespeeld, uitslag nog niet bekend; net gespeeld = klapt om");
  assert.match(h, /<span class="db-c">\?<\/span>/, "de ander speelde R2 al, maar die score kwam (nog) niet mee: ?");
  assert.equal((h.match(/db-c seal/g) || []).length, 3, "rondes die de ander al speelde en jij nog niet: slotje");
  assert.match(h, /<span class="db-c seal cur">/, "de ronde die je nu speelt");
  assert.match(h, /<b class="db-n lead">1<\/b><\/div><div class="db-rw op">/, "jij staat voor: 1–0");
  const wait = X.boardHtml(T, { status: "active", mine: [95, 52, 87, 92, 85], theirs: [87, 74], their_done: 2 });
  assert.ok(!wait.includes("seal"), "de ander speelde nog niet verder: geen slotje");
  assert.equal((wait.match(/<span class="db-c p">/g) || []).length, 3, "jouw rondes waar de ander nog niet speelde: nog geen kleur");
  const notYet = X.boardHtml(T, { status: "active", mine: [95], theirs: [], their_done: 0 });
  assert.ok(!/<span class="db-c">\?<\/span>/.test(notYet) && !notYet.includes("seal"), "de ander speelde nog niets: geen ? en geen slotje");
  const done = X.boardHtml(T, { status: "done", mine: [87, 74, 6, 100, 72], theirs: [95, 52, 38, 92, 85] });
  assert.match(done, /<div class="db-rw op">[^]*<span class="db-c w">95<\/span>/, "R1 voor de ander: in zijn kleur");
  assert.match(done, /<b class="db-n lead champ">3<\/b><\/div><\/div>$/, "de winnaar: het eindcijfer met een gouden rand");
  const timeout = X.boardHtml(T, { status: "done", mine: [87], theirs: [] });
  assert.match(timeout, /<span class="db-c w">87<\/span>/); assert.equal((timeout.match(/>–</g) || []).length, 9, "niet gespeeld: –");
  const flip = X.boardHtml(T, { status: "done", mine: [95, 52, 38, 92, 85], theirs: [87, 74, 6, 100, 72] }, { flip: true });
  assert.equal((flip.match(/class="fv/g) || []).length, 12, "tien cellen en de twee eindcijfers klappen om");
  assert.match(flip, /<span class="db-c" style="--i:0">95<i class="fv w">95<\/i><\/span>/); assert.match(flip, /<span class="db-c" style="--i:0">\?<i class="fv l">87<\/i><\/span>/, "vóór het omklappen: ?");
  assert.match(flip, /<b class="db-n">\?<i class="fv lead">3<\/i><\/b>/); assert.ok(!flip.includes("champ"), "de gouden rand verklapt niets vóór het omdraaien");
});

test("duel.js — tijd, groeperen per tegenstander, link", () => {
  const T = D.copy("nl"), now = Date.parse("2026-11-14T12:00:00Z");
  assert.equal(X.leftText(T, "2026-11-15T11:30:00Z", now), "nog 23 u");
  assert.equal(X.leftText(T, "2026-11-14T12:40:00Z", now), "nog 40 min");
  assert.equal(X.leftText(T, "2026-11-14T11:00:00Z", now), "nog 0 min");
  const items = [
    { code: "AAAAAA", status: "done", opp: "b", me: "c", c_name: "Noor", o_name: "Bram", finished_at: "2026-11-12T20:00:00Z", mine: [1], theirs: [2] },
    { code: "BBBBBB", status: "done", opp: "l", me: "o", c_name: "Lotte", o_name: "Noor", finished_at: "2026-11-13T20:00:00Z", mine: [3], theirs: [2] },
    { code: "CCCCCC", status: "done", opp: "b", me: "o", c_name: "Bram", o_name: "Noor", finished_at: "2026-11-14T08:00:00Z", mine: [5], theirs: [1] },
    { code: "DDDDDD", status: "active", opp: "b", me: "c" },
  ];
  const g = X.groupsOf(items);
  assert.deepEqual(plain(g.map((x) => x.k)), ["b", "l"], "nieuwste tegenstander eerst; lopende duels niet");
  assert.deepEqual(plain(g[0].ds.map((d) => d.code)), ["CCCCCC", "AAAAAA"]);
  assert.equal(X.LINK("K7QX2M"), "https://jaardle.com/duels/?duel=K7QX2M", "de deellink gaat naar de Duels-pagina (eigen deelvoorbeeld)");
});

test("duel.js — pop-up bij een link: aannemen (met naamveld zonder account), eigen link, al aangenomen, verlopen, revanche voor een ander", () => {
  X.setHost(host());
  const base = { code: "K7QX2M", c_name: "Noor<b>", deadline: new Date(Date.now() + 23.5 * 3600e3).toISOString() };
  const inv = X.popBody(D.copy("nl"), { ...base, me: null, status: "open", can_accept: true });
  assert.match(inv, /Noor&lt;b&gt; daagt je uit/, "namen ge-escaped");
  assert.match(inv, /id="duel-name-acc"/); assert.match(inv, /data-act="accept"/); assert.match(inv, /data-act="decline"/); assert.match(inv, /Nog 23 u om aan te nemen/);
  X.setHost(host({ loggedIn: true, myName: () => "Bram" }));
  assert.ok(!X.popBody(D.copy("nl"), { ...base, me: null, status: "open", can_accept: true }).includes("duel-name-acc"), "ingelogd met naam: geen naamveld");
  X.setHost(host());
  assert.match(X.popBody(D.copy("nl"), { ...base, me: "c", status: "open" }), /Dit is je eigen uitdaging[^]*data-act="send"/);
  assert.match(X.popBody(D.copy("nl"), { ...base, me: null, status: "active", o_name: "Sanne" }), /Sanne nam deze uitdaging al aan[^]*Daag zelf iemand uit/);
  assert.match(X.popBody(D.copy("nl"), { ...base, me: null, status: "expired" }), /verlopen[^]*Daag Noor&lt;b&gt; uit/);
  assert.match(X.popBody(D.copy("nl"), { ...base, me: null, status: "open", can_accept: false, locked: true, rematch: true }), /Deze revanche is voor iemand anders/);
  assert.match(X.popBody(D.copy("nl"), { ...base, me: null, status: "open", can_accept: false, locked: true }), /Log in met je account om hem aan te nemen[^]*data-act="login"/, "directe uitdaging zonder account: eerst inloggen");
  X.setHost(host({ loggedIn: true, myName: () => "Sanne" }));
  assert.match(X.popBody(D.copy("nl"), { ...base, me: null, status: "open", can_accept: false, locked: true }), /Deze uitdaging is voor iemand anders/);
  X.setHost(host());
  assert.match(X.popBody(D.copy("nl"), null), /Deze duellink klopt niet/);
});

test("duel.js — CSS: één <style>, geen fixed, minder beweging, klein bestand", () => {
  assert.ok(!/position:\s*fixed/.test(D.css.replace(/#duel-intro \{[^}]*\}/, "")), "alleen de opening van een ronde ligt over het hele scherm");
  assert.match(D.css, /prefers-reduced-motion: reduce/);
  const used = new Set([...D.css.matchAll(/var\((--duel[a-z0-9-]*)/g)].map((m) => m[1])), defined = new Set([...D.css.matchAll(/(--duel[a-z0-9-]*)\s*:/g)].map((m) => m[1]));
  for (const u of used) assert.ok(defined.has(u), `${u} gebruikt maar niet gedefinieerd`);
  assert.ok(SRC.length < 381000, `het lui geladen bestand blijft klein (${SRC.length})`);   // 12/12: +⚔️🎲 db/291 een 🎲-kennis (⚡ uit als hij offline is, een stille uitdaging via het gezichtje is geen verse 🎲); 11/12: +⚔️🎲 het team-haakje onder de uitslag (db/289); 11/12: +⚔️🎲 Willekeurig, de open uitdaging (gezichtje, kaart in Wacht, je eigen klaargezette, het account-haakje, de 🎲 die omdraait, geen seintje-knoppen bij 🎲; twee zinnetjes in vijf talen; db/288); 11/12: +⚡ db/286 2v2 (de opstelling, de regel in de pop-up, de strook met drie vormen)   // 29/11: +🎅 db/244 tijdelijke bots (een gast naast de ladder, verdwenen bots, het pakket /bot-<key>.js, ruis in het kreetje) en +🎁 verdiende reacties (Pepernoten) met de voortgang ernaar; 29/11: +🐣 een kreetje per bot (synth, drie bots, verslagen-variant); 25/11: +⚔️ de kiesstrook in een pop-up (vorm + jaren, 1900+ ook voor knock-outs en bots; het ▾-lijstje en het vak onder een gezichtje weg; vijf talen; db/239); 22/11: +⚔️ Best of 5 tegen een bot (schakelaar in de pop-up, ⚡/⚔️ op de kaart, stand per vorm, gedag en laatste woord, de volgende bot; vijf talen; db/227); 22/11: +🤖 de bot die klaarstaat (kaart bovenaan, regel Pip/dichtste rating), online vooraan, ‹ in een ronde naar Duels; 22/11: +🤖 db/226 de zin van elke bot in de pop-up (vijf talen) en de groene rand; 22/11: +⚔️ duelrating (strook bovenaan Jouw stand, pop-up met lijntje en duellisten, Rated-schakelaar, label unrated, regel op de eindstand; vijf talen; db/225); 22/11: +"Jij tegen X" per vorm, het knock-out-icoon ook voor ko.js; 22/11: +Jouw stand per vorm (twee kaarten als schakelaar, iconen van de vormen, knock-outcijfers per tegenstander, vijf talen; de rij bovenaan weg); 22/11: +⚔️ duel-prestaties (kaartje in de eindstand, "had je … opgeleverd" zonder account, ❤️ Volle levens op het deelplaatje, db/224); 21/11: +🎵 drie noten bij het aanzetten van de muziek; 21/11: +🎵 de luidspreker met drie standen, drie opnames (lui, /sfx/), muziek aan/uit (de muziek zelf in /duel-music.js); 21/11: +de kop van de Duels-pagina in de balk van Jaardle (Jaardle-deur, "Hoe werkt het?" onderaan); 21/11: +🤖 bots (gezichtje, pop-up, vijf talen); 21/11: +de opening met opties (⚡ bij de start van een knock-out); 20/11: +⚡ terug in een lopende knock-out vanaf Duels (kaart + gezichtje); 20/11: +⚡ knock-outs terugzien in de lijst per tegenstander (db/215); 20/11: +🔈 ook in de kop van een ronde; 19/11: +slepen met de muis (gezichtjes, carrousel) en één uitklapknop; 19/11: +"Om de beurt | ⚡ Live" na het kiezen van een vriend; 19/11: +⚡ Live in het ▾-menu en de haakjes naar /ko.js (de knock-out zelf staat in ko.js); 19/11: +online-stipjes bij de gezichtjes (db/206, live.js); 19/11: +duel-geluid (Web Audio, geen bestanden) + knop naast de ?; 19/11: +inklapbare koppen, gedempte band; 19/11: +scorebord, uitslag per ronde, tikbare kaarten, twee kanten bij een uitdaging (mockup v9 "mix"; gzip hoeft niet meer gemeten, zijn woorden);   // 18/11: +verversen bij kijken (logo als knop, tik op een lopend duel, terug in de app; ≈ +1 KB gzip); 18/11: +duelmodus 1900+ (▾-knop, pilletje, teksten; ≈ +2 KB gzip, db/202); 18/11: +de Duels-pagina (logo-zwaarden, thuisknop, uitleg als pop-up; ≈ +2 KB gzip); db/189: +teamgenoten, seintjes, stand (≈ +7 KB gzip); db/190: +deelplaatje, toeschouwer, flair-effecten op het plaatje; alleen voor wie duelleert; 17/11: +de opening van een ronde (≈ +4 KB gzip); 17/11: +bewaarde uitnodiging (≈ +1,2 KB gzip); 18/11: +de vraag van een ronde terugzien, met carrouselletje (≈ +3,5 KB gzip)
});

test("game.js ↔ duel.js — lui geladen, de deur naast 🌐, link, duelronde gaat naar duel_submit en telt als vrij potje", () => {
  assert.match(GAME, /const loadDuel = fxLoader\("\/duel\.js", "Duel"\);/);
  assert.ok(!/<script[^>]+duel\.js/.test(TPL), "duel.js staat niet in de pagina: alleen lui");
  // 21/11: geen menu-regel meer, maar de deur naast 🌐 (het Duels-icoon in de vorm van het Jaardle-icoontje: DU/EL, zwaarden erachter)
  assert.ok(!/data-action="duels"/.test(TPL), "geen ⚔️ Duels meer in het ⋮-menu");
  // 22/11: de deur ging rond (Jaardle → Duels → Timeline → Jaardle); 8/12: een knop met de tegel van waar je bent die uitklapt tot een
  // lijstje met alle spellen (#world-pop, zoals 🌐). De build zet per pagina waar je bent (data-at) en hoe dat heet; de DU/EL-tegel is dezelfde
  assert.match(TPL, /<\/div>\n\s+<!--[^]*?-->\n\s+<div id="world-wrap" class="wd-wrap">\n\s+<button id="world-door" class="kop-door kop-wheel" type="button" data-at="\{\{doorAt\}\}" aria-haspopup="menu" aria-expanded="false" aria-controls="world-pop" aria-label="\{\{doorLabel\}\}" title="\{\{doorLabel\}\}">/, "direct na 🌐, vóór de tabs");
  assert.ok(TPL.indexOf('id="world-door"') > TPL.indexOf('id="lang-wrap"') && TPL.indexOf('id="world-door"') < TPL.indexOf('class="tab" data-mode="daily"'));
  assert.match(TPL, /<span class="kw-tile" data-w="d"><svg class="kd-logo" viewBox="0 0 512 512" aria-hidden="true" focusable="false"><rect width="512" height="512" rx="128" fill="#e8794a"\/>/, "de DU/EL-tegel");
  assert.ok(!/menu_duels|menu_login_short/.test(GAME), "oude teksten weg");
  assert.equal((GAME.match(/door_duels: "Duel(s|le|os)",/g) || []).length, 5, "de deur in vijf talen");
  assert.match(GAME, /else if \(action === "duels"\) openDuels\(\);/, "de nieuws-balk opent Duels nog steeds");
  assert.match(GAME, /worldPop\.addEventListener\("click", \(e\) => \{\n\s+const a = e\.target\.closest\("\.wd-item"\);\n\s+if \(!a \|\| newTabClick\(e\)\) return;\n\s+e\.preventDefault\(\);\n\s+toggleWorldMenu\(false\);\n\s+worldTap\(a\.dataset\.w\);/, "een regel: in de app; Ctrl/⌘-klik = nieuw tabblad");
  assert.match(GAME, /if \(w === "d"\) \{ newsSeen\("duels"\); openDuels\("door"\); \}/, "de Duels-regel gaat naar Duels");
  // de regels zijn echte links (Google vindt /duels/ en /timeline/ via elke pagina), in elke taal naar de eigen /…/duels/
  assert.match(TPL, /<a class="wd-item" role="menuitem" data-w="d" href="\{\{href:duels\}\}"><span class="wd-tile" aria-hidden="true"><\/span><span class="wd-name" data-i18n="door_duels">\{\{i18n:door_duels\}\}<\/span><\/a>/);
  assert.match(TPL, /<\/div>\n\s+<\/div>\n\s+<!-- Het logo in het midden/, "het lijstje sluit; daarna het logo (23/11)");
  assert.match(GAME, /  syncDoor\(\);   \/\/ de link en het label van de deur in de nieuwe taal/, "taalwissel: de links gaan mee");
  assert.match(GAME, /document\.getElementById\("world-door"\)\?\.classList\?\.toggle\("has-new", duel\);/, "het stipje voor een duel staat op de deur");
  assert.match(GAME, /const has = achvNewLoad\(\)\.length > 0 \|\| podiumHasNew\(\) \|\| eventHasNew\(\);/, "⋮ zonder duel-stipje");
  assert.match(GAME, /"modal-leaderboard", "modal-recap", "modal-login"\];/, "één paneel tegelijk; de Duels-pagina is geen paneel (die blijft eronder staan)");
  assert.match(GAME, /if \(!hash \|\| state\.duel\) return Promise\.resolve\(\);/, "geen record_play voor een duelronde (duel_submit schrijft de rij)");
  // db/200: een duelronde telt als een vrij potje, zonder rating. Dezelfde gegevens als record_play (playFields) gaan mee als
  // p_play; de ronde is niet meer "gedeeld" (anders tellen de lokale tellers en de potjes-events hem niet); zonder db/200 nog
  // eens zonder p_play. Geen ⚡-regel: de server schrijft het potje ongewaardeerd.
  assert.match(GAME, /p_fact_hash: hash,\n    \.\.\.playFields\(\),/, "record_play en duel_submit krijgen dezelfde gegevens");
  assert.match(GAME, /function duelPlayStart\(st\) \{\n  if \(st !== state \|\| !st\.done\) return null;/);
  { const fn = GAME.slice(GAME.indexOf("function duelPlayStart(st)"), GAME.indexOf("function openDuels("));
    assert.ok(!/ratingLineStart|showLiveRating|refreshMyRating/.test(fn), "een duelronde raakt de rating niet: geen ⚡-regel");
    assert.match(fn, /checkAchievements\(\)/, "wel een unlock-kaartje");
    assert.match(fn, /ANON_PLAYED_KEY/, "en na inloggen gaan de duelpotjes mee (claimDevicePlays)"); }
  assert.match(GAME, /play: playFields\(\),/);
  assert.match(GAME, /done: \(id\) => \{\n      if \(id == null\) return;/, "geen rij (herladen, oude server): niets bijwerken");
  assert.ok(!/shared: true/.test(SRC), "een duelronde is geen gedeeld potje meer");
  assert.match(SRC, /call\("duel_submit", \{ p_code: dl\.code, p_round: dl\.round, p_score: score, p_play: sent \? sent\.play : null \}\)/);
  assert.match(SRC, /if \(!r\.ok && \/PGRST202\|schema cache\|p_play\/i\.test\(r\.e \|\| ""\)\) r = await call\("duel_submit", \{ p_code: dl\.code, p_round: dl\.round, p_score: score \}\);/, "server zonder db/200: de ronde telt nog");
  assert.match(SRC, /try \{ if \(sent\) sent\.done\(r\.ok && r\.v && r\.v\.play != null \? r\.v\.play : null\); \} catch \(e\) \{\}/);
  assert.match(SRC, /let sent = null; try \{ sent = H\.playStart \? H\.playStart\(st\) : null; \} catch \(e\) \{\}/, "het potje mag de ronde nooit tegenhouden");
  assert.match(GAME, /if \(state\.duel\) loadDuel\(\)\.then\(\(D\) => D\.roundDone\(duelHost\(\), doneState, fresh\)\)/);
  assert.match(GAME, /if \(state\.duel\) localStorage\.setItem\(DUEL_BOARD_KEY\(state\.duel\.code, state\.duel\.round\), JSON\.stringify\(board\)\);/);
  assert.match(GAME, /\? `\$\{window\.location\.pathname\}\?duel=\$\{state\.duel\.code\}`/, "het duelscherm: ?duel= in de adresbalk, geen ?p=");
  assert.match(GAME, /duelsAfterLogin\(\);/); assert.match(GAME, /rpc\("duel_claim", \{ p_client: clientId\(\) \}\)/, "na inloggen: anonieme duels naar je account");
  assert.match(GAME, /lbParams\.get\("duel"\)/); assert.match(GAME, /D\.openInvite\(duelHost\(\), duelCode\)/);
  assert.match(GAME, /else if \(duelKnown\(\)\) setTimeout/, "het stipje: alleen wie duels heeft vraagt het na");
  for (const k of ["startRound", "newFree", "duelBoard", "dropDuelBoard", "dailyDone", "renderMenuDot", "showConfetti", "toEvent", "score", "flairHtml", "myFlair", "openLogin", "ready", "playStart"]) {
    assert.ok(new RegExp(`\\b${k}\\b`).test(GAME.slice(GAME.indexOf("function duelHost()"), GAME.indexOf("function openDuels()"))), `duelHost mist ${k}`);
  }
});

test("db/185 + 189 + 200 + 288 ↔ duel.js — elke RPC die duel.js aanroept bestaat, met de juiste argumentnamen", { skip: !existsSync(join(dir, "..", "..", "jaardle-tools", "db", "288_open_uitdaging.sql")) }, () => {
  // de laatste definitie telt (db/189 maakt duel_create opnieuw, met p_for; db/200 duel_submit, met p_play; db/288 duel_random, ⚔️🎲)
  const sql = ["185_duels.sql", "186_duels_flair_claim.sql", "189_duel_push.sql", "200_duel_plays.sql", "288_open_uitdaging.sql"].map((f) => readFileSync(join(dir, "..", "..", "jaardle-tools", "db", f), "utf8")).join("\n");
  const calls = [...SRC.matchAll(/call\("(duel_[a-z]+)", \{([^}]*)\}/g)].map((m) => [m[1], [...m[2].matchAll(/(p_[a-z]+):/g)].map((x) => x[1])]);
  assert.ok(calls.length >= 8);
  assert.ok(calls.some(([fn, a]) => fn === "duel_create" && a.includes("p_for")), "direct uitdagen stuurt p_for");
  assert.ok(calls.some(([fn, a]) => fn === "duel_submit" && a.includes("p_play")), "een ronde stuurt het potje mee (p_play)");
  for (const [fn, args] of calls) {
    const defs = [...sql.matchAll(new RegExp(`create (?:or replace )?function public\\.${fn}\\(([^)]*)\\)`, "gi"))], def = defs[defs.length - 1];
    assert.ok(def, `${fn} bestaat niet in db/185–200`);
    const params = [...def[1].matchAll(/(p_[a-z]+)\s/g)].map((x) => x[1]);
    assert.ok(params.includes("p_client"), `${fn}: p_client (call() stuurt hem altijd mee)`);
    for (const a of args) assert.ok(params.includes(a), `${fn}: argument ${a} bestaat niet`);
  }
});

test("duel.js v2 — duelscherm, eindstand, uitleg, link, flair en account-moment", () => {
  X.setHost(host({ flairHtml: (f) => `<span class="fl">${f}</span>`, myFlair: () => "🦊", loggedIn: true, myName: () => "Noor" }));
  const T = D.copy("nl");
  const vs = X.boardHtml(T, { me: "c", c_name: "Noor", o_name: "Bram", o_flair: "🐢", mine: [95, 52], theirs: [87], their_done: 3, status: "active" });
  assert.match(vs, /<div class="db-rw me"><span class="db-who"><span class="db-av fl" aria-hidden="true"><span class="fl">🦊<\/span><\/span><b>Jij<\/b>/, "jij: je flair");
  assert.match(vs, /<div class="db-rw op"><span class="db-who"><span class="db-av fl" aria-hidden="true"><span class="fl">🐢<\/span><\/span><b>Bram<\/b>/, "de ander: zijn flair");
  X.setHost(host());
  const noFlair = X.boardHtml(T, { me: "o", c_name: "Noor", o_name: "Bram", mine: [], theirs: [], their_done: 0, status: "active" });
  assert.match(noFlair, /<div class="db-rw op"><span class="db-who"><span class="db-av" aria-hidden="true">N<\/span><b>Noor<\/b>/, "zonder flair: de beginletter");
  // de uitnodiging zonder account: "Al een account? Log in"; met account niet
  const inv = { code: "K7QX2M", c_name: "Noor", c_flair: "🦊", me: null, status: "open", can_accept: true, deadline: new Date(Date.now() + 5e7).toISOString() };
  X.setHost(host({ flairHtml: (f) => `<i>${f}</i>` }));
  assert.match(X.popBody(T, inv), /^<div class="vb vbf"[^]*<span class="vb-side op"><span class="vb-av fl" aria-hidden="true"><i>🦊<\/i><\/span><b>Noor<\/b>[^]*<span class="vbf-tag">5 rondes<\/span><\/div><h2>Noor daagt je uit<\/h2>/, "de uitnodiging: de twee kanten groot (zoals de opening), daaronder de titel"); assert.match(X.popBody(T, inv), /data-act="login"[^>]*>Al een account\? Log in</);
  assert.match(X.popBody(T, { ...inv, rematch: true }), /Noor wil revanche/);
  X.setHost(host({ loggedIn: true, myName: () => "Bram" }));
  assert.ok(!X.popBody(T, inv).includes('data-act="login"'));
  // jouw stand per tegenstander
  const items = [{ status: "done", opp: "b", mine: [9, 9, 9], theirs: [1, 1, 1] }, { status: "done", opp: "b", mine: [1], theirs: [9, 9] }, { status: "done", opp: "x", mine: [9], theirs: [1] }, { status: "active", opp: "b" }];
  assert.deepEqual(plain(X.h2hOf(items, "b")), [1, 1]);
  // CSS: duelscherm, duelkleur, nudges weg, eindstand, link
  for (const sel of ["[data-duelpage] #mode-tabs { display: none; }", "[data-arena] {", ".duel-top {", ".duel-vs {", ".ep {", ".dl-link {", ".dl-steps li::before", ".ms-card {", ".ms-cards {", "[data-duelpage] #catchup-bar"]) assert.ok(D.css.includes(sel), `CSS mist ${sel}`);
  assert.ok(!D.css.includes(".duel-bar {"), "de dunne balk is weg");
  assert.ok(!D.css.includes(".tab.duel-tab"), "geen tabblad-variant (gekozen: eigen duelscherm)");
});

test("duel — GoatCounter-meetpunten over de hele trechter (via gcCount, site jaardle-events)", () => {
  for (const p of ["duel-create", "duel-rematch", "duel-invite-", "duel-copy-link", "duel-resend", "duel-withdraw", "duel-link-", "duel-accept", "duel-decline",
    "duel-login-invite", "duel-round-", "duel-done-first", "duel-done-second", "duel-reveal", "duel-tell", "duel-share-result", "duel-exit", "duel-help", "duel-login-end", "duel-login-list"]) {
    assert.ok(SRC.includes(`"${p}`), `meetpunt ${p} ontbreekt in duel.js`);
  }
  assert.match(GAME, /gcCount\("duel-list", /, "⋮ → Duels telt in game.js");
  assert.match(GAME, /gcCount\("duel-login-back", /, "terug na het inloggen (teller bij duel-login-invite|-end|-list) telt in game.js");
  assert.match(GAME.slice(GAME.indexOf("function duelHost()"), GAME.indexOf("function openDuels()")), /\bgc: gcCount\b/, "duel.js telt via gcCount (jaardle-events), niet zelf");
});

test("duel.js — de Duels-lijst verklapt geen ongeziene uitslag; jouw beurt en het groene vak staan boven 'Daag een vriend uit'", () => {
  X.setHost(host());
  const T = D.copy("nl"), soon = new Date(Date.now() + 5e7).toISOString(), now = new Date().toISOString();
  const lost = { code: "AAAAAA", status: "done", seen: false, opp: "b", me: "o", c_name: "Bram", o_name: "Noor", finished_at: now, mine: [95, 100, 92, 90, 63], theirs: [100, 95, 100, 82, 76] };
  const turn = { code: "BBBBBB", status: "active", opp: "l", me: "o", c_name: "Lotte", o_name: "Noor", deadline: soon, mine: [], theirs: [], their_done: 5 };
  // ongezien: geen stand, geen "verloren", geen blokjes; wel de uitnodiging om te tikken (het rode stipje blijft)
  const h = X.listBody(T, [lost, turn], "", null);
  assert.ok(!/verloren|dl-stats|dl-rec|2–3|0–1/.test(h), "niets van de uitslag in de lijst");
  assert.match(h, /has-new[^]*Uitslag binnen · tik om te onthullen/);
  assert.deepEqual(plain(X.h2hOf([lost], "b")), [0, 0], "telt ook niet mee in 'jullie a–b'");
  // gezien: dan wel stand, uitslag en blokjes
  const seen = X.listBody(T, [{ ...lost, seen: true }], "", null);
  assert.match(seen, /Jouw stand[^]*class="ms-card b" data-act="stand" data-mode="b" aria-pressed="true">[^]*<span class="w">0<\/span><span class="dash">–<\/span><span class="l">1<\/span>[^]*1 gespeeld · 0% gewonnen/);
  assert.match(seen, /Vandaag: verloren 2–3/); assert.match(seen, /<b>0–1<\/b>/);
  assert.deepEqual(plain(X.h2hOf([{ ...lost, seen: true }], "b")), [0, 1]);
  // volgorde: jouw beurt vóór de grote knop; net verstuurd: het groene vak vóór de grote knop; naamveld: geen grote knop
  assert.ok(h.indexOf('data-act="play"') < h.indexOf('class="dl-new" data-act="pick"'), "Speel boven Daag een vriend uit");
  const sent = X.listBody(T, [turn], `<div class="dl-sent">✓</div>`, null);
  assert.ok(sent.indexOf("dl-sent") < sent.indexOf('data-act="play"') && sent.indexOf('data-act="play"') < sent.indexOf('class="dl-new" data-act="pick"'));
  assert.ok(!X.listBody(T, [turn], `<form class="dl-name"></form>`, null).includes('class="dl-new" data-act="pick"'));
  assert.match(X.listBody(T, [], "", null), /dl-hero[^]*class="dl-new" data-act="pick"/, "lege staat: dezelfde knop");
});

test("duel.js v3 (db/189) — gezichtjes met jullie stand, kiezen → 'Daag X uit', loopt = geen keuze; zonder account alleen de link", () => {
  const T = D.copy("nl");
  X.setHost(host({ loggedIn: true, myName: () => "Noor", faceHue: (n) => (n === "Bram" ? 28 : 190), flairHtml: (f) => `<i>${f}</i>` }));
  const now = new Date().toISOString();
  X.applyList({
    items: [{ code: "AAAAAA", status: "done", seen: true, opp: "kb", me: "c", c_name: "Noor", o_name: "Bram", finished_at: now, mine: [9, 9, 9, 9, 9], theirs: [1, 1, 1, 1, 1] }],
    h2h: { kb: { w: 4, l: 2, n: 6, rw: 16, rl: 13, a: 2400, b: 2200, best: [4, 1] }, kj: { w: 1, l: 3, n: 4 } },
    targets: [{ k: "kb", name: "Bram", flair: "🦫", team: true, busy: null }, { k: "kj", name: "Joost", flair: null, team: true, busy: null },
              { k: "ks", name: "Sanne", flair: null, team: true, busy: null }, { k: "kl", name: "Lotte", flair: "🔥", team: true, busy: "LLLLLL" }],
  });
  let h = X.pickHtml(T, "<NEW>");
  assert.match(h, /Daag iemand uit/);
  assert.match(h, /data-face="kb" aria-haspopup="dialog"><span class="dl-av fl hue" style="--h:28" aria-hidden="true"><i>🦫<\/i><\/span><b>Bram<\/b><small class="up">4–2<\/small>/, "Bram: flair, kleur zoals het histogram, groen 4–2");
  assert.match(h, /<b>Joost<\/b><small class="down">1–3<\/small>/); assert.match(h, /<b>Sanne<\/b><small class="new">nieuw<\/small>/);
  assert.match(h, /class="dl-face busy" data-face="kl">[^]*<small class="run">loopt<\/small>/, "loopt: geen pop-up");
  assert.match(h, /<NEW><\/div>$/, "de gewone knop (db/239: de pop-up voor een link) onder de gezichtjes");
  // db/239: een gezichtje opent de pop-up: wie (band + jullie stand), de strook (vorm, jaren, Rated), één knop, de link als uitweg
  const el = { innerHTML: "", setAttribute(k, v) { this[k] = v; } };
  X.setBotMode("b"); X.setPickTheme(""); X.setRated(true);
  X.setPickFor({ k: "kb", name: "Bram", flair: "🦫" });
  X.pickFill(el, T);
  let p = el.innerHTML;
  assert.match(p, /^<div class="modal-backdrop" data-close><\/div><div class="modal-card duel-pop dk-pop"><button type="button" class="modal-close" data-close aria-label="Sluiten">✕<\/button><div class="duel-inv"><div class="vb vbf"/);
  assert.equal(el["aria-label"], "Daag Bram uit");
  assert.match(p, /<div class="dl-vsline"><span>Jij tegen Bram:<\/span><span class="vs-m"><span class="vs-e" aria-hidden="true">⚔️<\/span><b>4–2<\/b>/, "22/11: per vorm, ⚔️ = Best of 5 (hier alleen Best of 5)");
  assert.match(p, /data-dk="m" data-v="b" aria-checked="true"><span class="bm-i" aria-hidden="true">⚔️<\/span>Best of 5<\/button>/);
  assert.match(p, /<button type="button" class="duel-go dk-go" data-act="pgo"><span class="duel-ico" aria-hidden="true">⚔️<\/span> Daag Bram uit<\/button>/);
  assert.doesNotMatch(p, /dk-note/, "Best of 5: geen regel over online");
  assert.match(p, /<button type="button" class="duel-no" data-act="plink">Liever een link sturen<\/button><\/div><\/div>$/);
  X.setBotMode("k");
  X.pickFill(el, T); p = el.innerHTML;
  assert.match(p, /<span class="vb-badge ko-z">⚡<\/span>/, "het rondje in de band volgt de vorm");
  assert.match(p, /<span class="duel-ico" aria-hidden="true">⚡<\/span> Daag Bram uit<\/button><p class="dk-note">Bram krijgt een seintje en 1 minuut<\/p>/, "⚡ Knock-out, ook als Bram niet online is");
  assert.match(p, /data-dk="t" data-v="" aria-checked="true">Alle jaren<\/button><button type="button" class="bm-o" role="radio" data-act="dk" data-dk="t" data-v="1900" aria-checked="false"><span class="bm-i" aria-hidden="true">📻<\/span>1900\+<\/button>/);
  assert.match(p, /<button type="button" class="dk-rt" role="switch" aria-checked="true" data-act="rated">Rated<span class="dk-sw" aria-hidden="true"><\/span><\/button><\/div><\/div>/, "met account: Rated rechts op de jarenregel");
  // een link: altijd Best of 5, dus geen vormregel
  X.setPickFor(null);
  X.pickFill(el, T); p = el.innerHTML;
  assert.match(p, /<h2>Daag een vriend uit<\/h2><div class="dk"><div class="dk-row">/);
  assert.doesNotMatch(p, /data-dk="m"/);
  assert.match(p, /<button type="button" class="duel-go dk-go" data-act="pgo"><span class="duel-ico" aria-hidden="true">⚔️<\/span> Maak een link<\/button><\/div><\/div>$/);
  // de knoppen: Knock-out = ko.js invite met Rated en de jaren; Best of 5 = create met de vriend en de jaren; een link = create
  const acts = [];
  const H0 = host({ loggedIn: true, myName: () => "Noor", closeModal: (id) => acts.push(["close", id]), ko: () => ({ then: (f) => { f({ invite: (h, k, n, o) => acts.push(["invite", k, n, o]) }); return { catch() {} }; } }) });
  X.setHost(H0);
  const click = (a, extra = {}) => X.onPickClick({ target: { closest: (sel) => (sel === "[data-close]" ? null : { dataset: { act: a, ...extra } }) } });
  X.setPickTheme("1900"); X.setPickFor({ k: "kb", name: "Bram", flair: "🦫" });
  click("pgo");
  assert.deepEqual(plain(acts.slice(-2)), [["close", "modal-duel-pick"], ["invite", "kb", "Bram", { rated: true, theme: "1900" }]], "⚡ uitnodiging in 1900+");
  X.setPickTheme("");
  X.setHost(host({ loggedIn: true, myName: () => "Bram" }));
  X.setHost(host({ loggedIn: false }));
  assert.equal(X.pickHtml(T, "<NEW>"), "<NEW>", "zonder account geen gezichtjes");
  X.setPickFor(null); X.setBotMode("k");
  X.applyList({ items: [], h2h: {}, targets: [] });
});

test("duel.js v3 — een uitdaging aan jou bovenaan (Neem aan / ✕), je directe uitdaging onder Wacht, stand van de server", () => {
  const T = D.copy("nl"), soon = new Date(Date.now() + 5e7).toISOString();
  X.setHost(host({ loggedIn: true, myName: () => "Noor" }));
  const inc = { code: "IIIIII", status: "open", me: null, can_accept: true, locked: true, opp: "kl", c_name: "Lotte", c_flair: "🔥", deadline: soon };
  const out = { code: "OOOOOO", status: "open", me: "c", locked: true, opp: "kb", c_name: "Noor", for_name: "Bram", for_flair: "🦫", deadline: soon };
  X.applyList({ items: [inc, out], h2h: { kl: { w: 1, l: 1, n: 2 }, kb: { w: 4, l: 2, n: 6 } }, targets: [] });
  const h = X.listBody(T, [inc, out], "", null);
  assert.match(h, /Jouw beurt[^]*Lotte daagt je uit[^]*Jullie 1–1[^]*data-act="accept" data-code="IIIIII"[^]*data-act="decline" data-code="IIIIII"/);
  assert.match(h, /Wacht[^]*<div class="dl-card out" data-act="resend" data-code="OOOOOO"><div class="vb"[^]*<b>Bram<\/b>[^]*<b>Bram is uitgedaagd<\/b><br>Jullie 4–2 · <em>nog \d+ u<\/em>[^]*data-act="withdraw" data-code="OOOOOO" aria-label="Intrekken"/,
    "je eigen uitdaging: dezelfde kaart met de twee kanten als een uitdaging aan jou (19/11), ✕ = intrekken");
  assert.ok(h.indexOf("Lotte daagt je uit") < h.indexOf("Daag een vriend uit"), "eerst wat op je wacht");
  assert.ok(!h.includes("ms-cards") && !h.includes("dl-stats"), "nog niets uitgespeeld: geen stand (22/11: die staat onderaan, per vorm)");
  X.applyList({ items: [], h2h: {}, targets: [] });
});

test("duel.js v3 — seintjes-knop: niets zonder push, knop zonder toestemming, regel als ze aan staan", () => {
  X.setHost(host({ remindSupport: () => null }));
  assert.equal(X.bellHtml("Seintje als Bram begint", "aan"), "");
  X.setHost(host({ remindSupport: () => "push" }));   // geen Notification in de vm: nog niet aan
  assert.match(X.bellHtml("Seintje als Bram begint", "Je krijgt een seintje als Bram begint"), /<button type="button" class="dl-bell" data-act="push" data-on="Je krijgt een seintje als Bram begint">[^]*Seintje als Bram begint<\/button>/);
  const T = D.copy("nl");
  assert.equal(T.bellAcc("Bram"), "Seintje als Bram begint");
  assert.match(T.pushYes("Bram"), /meteen een seintje/);
  assert.match(D.css, /\.dl-av\.hue \{ color: var\(--fg\); background: color-mix\(in srgb, hsl\(var\(--h\) 65% 52%\) 38%, var\(--card-soft\)\); \}/, "zelfde achtergrond als .hist-face");
  for (const sel of [".dl-face {", ".dl-faces {", ".dl-vsline {", ".dl-bell {", ".dl-x {", ".dl-h2h-sub {", ".duel-inv .duel-h2h {"]) assert.ok(D.css.includes(sel), `CSS mist ${sel}`);
});

test("game.js / sw.js / remind.js ↔ db/189 — kleur, seintjes-schakelaar, rode stip voor een uitdaging, tag per duel", () => {
  const host = GAME.slice(GAME.indexOf("function duelHost()"), GAME.indexOf("function openDuels()"));
  for (const k of ["faceHue", "remindSupport", "remindOn", "openInstall", "onPushChange"]) assert.ok(new RegExp(`\\b${k}\\b`).test(host), `duelHost mist ${k}`);
  assert.match(TPL, /data-action="duel-push" data-i18n="menu_duel_push" hidden>\{\{i18n:menu_duel_push\}\}<\/button>/);
  assert.equal((GAME.match(/menu_duel_push: "⚔️ /g) || []).length, 5);
  assert.match(GAME, /if \(action === "duel-push"\) \{/); assert.match(GAME, /D\.pushToggle\(duelHost\(\)\)/);
  assert.match(GAME, /if \(!duelKnown\(\)\) duelInboxCheck\(\);/, "met een account zonder duels op dit toestel: één klein getal");
  assert.match(GAME, /rpc\("duel_inbox", \{ p_client: clientId\(\) \}\)/); assert.match(GAME, /15 \* 60 \* 1000/, "hooguit eens per kwartier");
  const SW = readFileSync(join(dir, "..", "sw.js"), "utf8"), RM = readFileSync(join(dir, "..", "remind.js"), "utf8");
  assert.match(SW, /tag: d\.tag \|\| "jaardle-daily"/);
  assert.match(RM, /if \(sub && !duelKeep\) await sub\.unsubscribe\(\);/, "het dagelijkse seintje uit laat zelf aangezette duel-seintjes staan");
  assert.match(SRC, /"jaardle:duelpush"/); assert.match(GAME, /"jaardle:duelpush"/); assert.match(RM, /"jaardle:duelpush"/);
  for (const p of ["duel-create-direct", "duel-create-team", "duel-push-on", "duel-push-off", "duel-push-denied"]) assert.ok(SRC.includes(`"${p}`), `meetpunt ${p}`);
});

// ── stap 2 (db/190, mockup v6): uitslag delen als plaatje + link, en de uitslag voor wie de link opent zonder mee te spelen ──
const FACE_HUES_GAME = JSON.parse(GAME.match(/const FACE_HUES = (\[[^\]]+\])/)[1]);
function faceHueGame(name) { let h = 0; const s = String(name || ""); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return FACE_HUES_GAME[h % FACE_HUES_GAME.length]; }

test("duel.js v4 — de kleuren van het plaatje zijn die van de gezichtjes; winnaar links; gelijke kleur schuift vast op", () => {
  assert.deepEqual(plain(X.HUES), FACE_HUES_GAME, "HUES in duel.js = FACE_HUES in game.js");
  X.setHost(host({ faceHue: faceHueGame }));
  assert.equal(faceHueGame("Noor"), faceHueGame("Bram"), "Noor en Bram hebben toevallig dezelfde kleur (zo test dit het opschuiven)");
  const spec = (c, o) => ({ code: "K7QX2M", status: "done", me: null, c_name: "Noor", o_name: "Bram", spec: { c, o, c_key: "kc", o_key: "ko" } });
  const win = X.duelSides(spec([95, 52, 87, 92, 85], [87, 74, 64, 100, 72]));
  const loss = X.duelSides(spec([87, 74, 64, 100, 72], [95, 52, 87, 92, 85]));
  assert.equal(win.a.name, "Noor"); assert.equal(loss.a.name, "Bram", "de winnaar staat links");
  assert.deepEqual([win.o.w, win.o.l, win.o.res], [3, 2, "w"]); assert.deepEqual([loss.o.w, loss.o.l], [3, 2]);
  assert.notEqual(win.a.hue, win.b.hue, "twee verschillende kleuren");
  assert.equal(win.a.hue, loss.b.hue, "Noor houdt haar kleur, wie er ook won"); assert.equal(win.b.hue, loss.a.hue);
  assert.equal(win.b.hue, faceHueGame("Bram"), "Bram (eerder in het alfabet) houdt de kleur van zijn gezichtje");
  const tie = X.duelSides(spec([90, 60, 80, 70, 85], [85, 65, 80, 75, 80]));
  assert.equal(tie.o.res, "d"); assert.equal(tie.a.name, "Noor", "gelijk: de uitdager links");
  // je eigen duel: jij en de ander
  const own = X.duelSides({ code: "K7QX2M", status: "done", me: "o", c_name: "Bram", o_name: "Noor", c_flair: "🦫", o_flair: "🎲~sparkle", mine: [95, 52, 87, 92, 85], theirs: [87, 74, 64, 100, 72] });
  assert.equal(own.a.name, "Noor"); assert.equal(own.a.flair, "🎲~sparkle"); assert.equal(own.b.flair, "🦫");
  assert.equal(X.flairEmoji("🎲~sparkle"), "🎲", "effect eraf"); assert.equal(X.flairEmoji("v:capibara"), null, "een vondst-tekening → beginletter"); assert.equal(X.flairEmoji(null), null);
});

test("duel.js v4 — pop-up voor een buitenstaander: uitslag met omdraaiende rondes, 'Daag zelf iemand uit'; teamgenoot: 'Daag <winnaar> uit'", () => {
  const T = D.copy("nl");
  const d = { code: "K7QX2M", status: "done", me: null, c_name: "Noor<b>", o_name: "Bram", finished_at: "2026-11-16T19:00:00Z",
    spec: { c: [95, 52, 87, 92, 85], o: [87, 74, 64, 100, 72], c_key: "kc", o_key: "ko" } };
  X.setHost(host({ faceHue: faceHueGame }));
  const anon = X.spectateBody(T, d);
  assert.match(anon, /🏆 Noor&lt;b&gt; wint 3–2 van Bram/, "kop met winnaar, ge-escaped");
  assert.match(anon, /class="side me win"[^]*Noor&lt;b&gt;[^]*class="side op"[^]*Bram/, "winnaar links met de gouden rand");
  assert.equal((anon.match(/class="sp-rd /g) || []).length, 5);
  assert.match(anon, /class="sp-rd wa" style="--i:0"><small>R1<\/small><b class="a">95<\/b><b class="b lo">87<\/b>/);
  assert.match(anon, /class="sp-rd wb" style="--i:1"><small>R2<\/small><b class="a lo">52<\/b><b class="b">74<\/b>/);
  assert.match(anon, /data-act="new">⚔️ Daag zelf iemand uit/); assert.match(anon, /data-act="sp-daily">Speel de daily van vandaag/);
  assert.match(anon, /Nieuw hier\?/, "zonder account: één zin over wat Jaardle is");
  assert.ok(!/sp-for/.test(anon), "zonder account geen directe uitdaging");
  // ingelogd, Noor is een teamgenoot (vrij) met een stand
  X.setHost(host({ faceHue: faceHueGame, loggedIn: true, myName: () => "Sanne" }));
  X.applyList({ items: [], targets: [{ k: "kc", name: "Noor", team: true, busy: null }], h2h: { kc: { w: 1, l: 2, n: 3 } } });
  const mate = X.spectateBody(T, d);
  assert.match(mate, /Jij tegen Noor&lt;b&gt; <b>1–2<\/b>/); assert.match(mate, /data-act="sp-for" data-k="kc" data-name="Noor&lt;b&gt;">⚔️ Daag Noor&lt;b&gt; uit/);
  assert.match(mate, /data-act="new">Daag iemand anders uit/); assert.ok(!/Nieuw hier/.test(mate));
  X.applyList({ items: [], targets: [{ k: "kc", name: "Noor", team: true, busy: "ABCDEF" }], h2h: {} });
  assert.ok(!/sp-for/.test(X.spectateBody(T, d)), "loopt er al een duel met de winnaar: geen directe uitdaging");
  X.applyList({ items: [], targets: [], h2h: {} });
  const tie = X.spectateBody(T, { ...d, spec: { ...d.spec, c: [90, 60, 80, 70, 85], o: [85, 65, 80, 75, 80] } });
  assert.match(tie, /Gelijkspel tussen Noor&lt;b&gt; en Bram/); assert.ok(!/class="side me win"/.test(tie), "gelijk: geen gouden rand");
  const pts = X.spectateBody(T, { ...d, spec: { ...d.spec, c: [50, 60, 70, 80, 90], o: [60, 50, 70, 70, 95] } });
  assert.match(pts, /wint op totaal van/); assert.match(pts, /<small>op totaal<\/small>/);
});

test("duel.js v4 — delen: plaatje + link als het toestel bestanden kan delen, anders tekst mét link; de link opent de uitslag", () => {
  const share = SRC.slice(SRC.indexOf("function share(host"), SRC.indexOf("async function markSeen"));
  assert.match(share, /shareImage\(s\.d, `\$\{line\}\\n\$\{url\}`\)/, "plaatje met regel + link");
  assert.match(share, /shareText\(T, `\$\{line\}\\n\$\{squares\(o\)\} · \$\{T\.shTotals\(o\.a, o\.b\)\}`, url, btn\)/, "zonder plaatje: tekst met de link (was zonder)");
  assert.match(SRC, /navigator\.canShare\(\{ files: \[file\], text \}\)/); assert.match(SRC, /navigator\.share\(\{ files: \[file\], text \}\)/);
  assert.match(SRC, /H\?\.isMobile\?\.\(\)/, "alleen op een telefoon (op een computer kopiëren, zoals nu)");
  const end = SRC.slice(SRC.indexOf("function renderEnd("), SRC.indexOf("function next(host)"));
  assert.equal((end.match(/prepShare\(d\)/g) || []).length, 2, "plaatje klaarzetten op de eindkaart en in de eindstand-pop-up");
  assert.match(SRC, /if \(!d \|\| d\.status !== "done" \|\| pngs\[d\.code\] \|\| !canShareFiles\(\)\) return;/, "alleen bij een afgelopen duel, één keer, en alleen waar het kan");
  const inv = SRC.slice(SRC.indexOf("async function openInvite("), SRC.indexOf("function popBody("));
  assert.match(inv, /if \(d && !d\.me && d\.status === "done" && d\.spec\)/, "buitenstaander + afgelopen duel → de uitslag");
  assert.ok(inv.indexOf("d.spec") > inv.indexOf("if (d && d.me &&"), "spelers zelf gaan eerst naar hun eigen duel");
  assert.match(SRC, /"\/favicon-192\.png"/); assert.match(SRC, /toBlob\(/);
  for (const p of ["duel-share-image", "duel-link-spectate", "duel-spectate-challenge", "duel-spectate-challenge-direct", "duel-spectate-daily"]) assert.ok(SRC.includes(`"${p}"`), `meetpunt ${p}`);
  assert.match(D.css, /\.sp\.rev \.sp-rd \{ animation: dsp-flip/); assert.match(D.css, /prefers-reduced-motion: reduce\) \{\n  \.sp\.rev \.sp-rd/, "omdraaien valt weg bij minder beweging");
  assert.ok(!/\?ref=/.test(SRC.slice(SRC.indexOf("const LINK"), SRC.indexOf("const LINK") + 80)), "geen ref aan de deellink");
});

test("duel.js v4 — het plaatje tekent je flair zoals in het spel: emoji of vondst-tekening, met elk effect uit flair-fx.css", () => {
  const FXCSS = readFileSync(join(dir, "..", "flair-fx.css"), "utf8");
  const ids = [...new Set([...FXCSS.matchAll(/\.fx-([a-z]+)\b/g)].map((m) => m[1]))];   // de klassen (keyframes heten fx-… zonder punt)
  assert.ok(ids.length >= 15, `effecten gevonden: ${ids}`);
  for (const id of ids) assert.ok(X.FX_IDS.includes(id), `effect ${id} uit flair-fx.css wordt niet getekend`);
  assert.deepEqual(plain(X.flairParts("v:martian-tripod~pendulum")), { em: null, vf: "v:martian-tripod", fx: "pendulum" });
  assert.deepEqual(plain(X.flairParts("🎲~sparkle")), { em: "🎲", vf: null, fx: "sparkle" });
  assert.deepEqual(plain(X.flairParts("🦫~onbekend")), { em: "🦫", vf: null, fx: null }, "onbekend effect (nieuwere server) → alleen de flair");
  assert.deepEqual(plain(X.flairParts(null)), { em: null, vf: null, fx: null });
  for (const id of X.FX_IDS) assert.ok(SRC.includes(`fx === "${id}"`) || ["glow", "aura"].includes(id), `drawFx kent ${id}`);
  assert.match(SRC, /halo = gl\.fx === "glow"[^]*gl\.fx === "aura"/, "gloed en aura als schaduw om de flair");
  assert.match(GAME.slice(GAME.indexOf("function duelHost()"), GAME.indexOf("function openDuels()")), /\bvondstImage,/, "game.js geeft de vondst-tekening als plaatje mee");
  assert.match(SRC, /tc\.getImageData\(0, 0, 1, 1\)/, "een tekening die het canvas onleesbaar maakt → beginletter, niet het hele plaatje kwijt");
});

test("duel.js — onder Wacht: een revanche staat er net als een directe uitdaging (geen linkveld); alleen een gewone link heeft het linkveld", () => {
  X.setHost(host({ loggedIn: true, myName: () => "Matthijs", faceHue: faceHueGame }));
  X.applyList({ items: [], targets: [], h2h: { ko: { w: 3, l: 1, n: 4 } } });
  const T = D.copy("nl"), soon = new Date(Date.now() + 20 * 3600e3).toISOString();
  const open = (o) => ({ code: "K7QX2M", status: "open", me: "c", c_name: "Matthijs", deadline: soon, mine: [], ...o });
  const html = (d) => X.listBody(T, [d], "", null);
  const rem = html(open({ for_name: "Maarten", for_flair: "🦫", rematch: true, locked: true, opp: "ko" }));
  assert.match(rem, /<b>Maarten is uitgedaagd<\/b><br>Revanche · Jullie 3–1 · <em>nog \d+ u<\/em>/);
  assert.match(rem, /data-act="resend"[^>]*>Stuur link</); assert.ok(!/class="dl-link"/.test(rem), "geen linkveld bij een revanche");
  const dir = html(open({ for_name: "Tosti Tim", locked: true, opp: "kt" }));
  assert.match(dir, /<b>Tosti Tim is uitgedaagd<\/b><br><em>Nog \d+ u<\/em>/); assert.ok(!/class="dl-link"/.test(dir));
  for (const x of [rem, dir]) assert.match(x, /class="dl-card out"[^]*class="vb"/, "de band met de twee kanten");
  const link = html(open({}));
  assert.match(link, /<div class="dl-card out"[^]*<b>Je link<\/b>/); assert.match(link, /class="dl-link"/, "een gewone link houdt het linkveld met Kopieer");
  assert.match(link, /class="vb-side op"><span class="vb-av"[^>]*>\?<\/span><\/span>/, "een gewone link: ? aan de andere kant, zonder naam");
  assert.match(SRC, /if \(e\.target\.closest\("\.dl-link"\)\) return;/, "tik in het linkveld deelt niet");
});

test("duel.js — een ingetrokken link staat niet in de Duels-lijst; verlopen en afgewezen wel (grijze rij onder Stand per tegenstander)", () => {
  X.setHost(host({ loggedIn: true, myName: () => "Matthijs" }));
  const T = D.copy("nl"), now = new Date().toISOString();
  const mine = (o) => ({ code: "WWWWWW", me: "c", c_name: "Matthijs", created_at: now, mine: [], ...o });
  const wd = mine({ status: "withdrawn" }), exp = mine({ code: "EEEEEE", status: "expired" }), decl = mine({ code: "DDDDDD", status: "declined", o_name: "Bram" });
  // de lijst van de server: de ingetrokken link valt eraf; alleen die → de lege staat (Jij vs ?), geen losse kop
  assert.deepEqual(plain(X.applyList({ items: [wd, exp], targets: [], h2h: {} }).map((d) => d.code)), ["EEEEEE"]);
  const only = X.listBody(T, X.applyList({ items: [wd], targets: [], h2h: {} }), "", null);
  assert.match(only, /dl-hero/); assert.ok(!/Stand per tegenstander|Verlopen/.test(only));
  // en ook wie hem toch meekrijgt tekent hem niet
  const h = X.listBody(T, [wd, exp, decl], "", null);
  assert.equal((h.match(/class="dl-res"/g) || []).length, 2, "twee grijze rijen: verlopen en afgewezen");
  assert.match(h, /Niemand nam hem aan/); assert.match(h, /Bram wees af/); assert.ok(!/Ingetrokken/.test(h));
  for (const l of ["nl", "en", "de", "es", "pt"]) assert.equal(D.copy(l).withdrawn, undefined, `${l}: de tekst "Ingetrokken" is weg`);
  assert.match(SRC, /duel_withdraw[^]{0,120}listItems = listItems\.filter\(\(x\) => x\.code !== code\)/, "na Intrekken is de rij meteen weg");
  X.applyList({ items: [], targets: [], h2h: {} });
});

test("duel.js — account-momenten zonder account: bij de uitslag wat je er met déze tegenstander aan hebt, in het Duels-scherm één regel, tijdens het wachten niets", () => {
  const T = D.copy("nl"), now = new Date().toISOString();
  X.setHost(host());
  const done = { code: "AAAAAA", status: "done", seen: true, opp: "kb", me: "o", c_name: "Bram", o_name: "Noor", finished_at: now, mine: [9, 9, 9, 9, 9], theirs: [1, 1, 1, 1, 1] };
  // de uitslag: heeft de ander een account met een naam (opp_acc, db/193), dan de regel met die naam; anders (ook een oudere server) de algemene
  assert.equal(X.keepHtml(T, { ...done, opp_acc: true }, " after"),
    `<div class="ep-keep after"><span>Met een account daag je Bram uit zonder link</span><button type="button" class="dl-mini" data-act="login">Maak een account</button></div>`);
  assert.match(X.keepHtml(T, done), /^<div class="ep-keep"><span>Bewaar je duels op al je toestellen<\/span>/);
  assert.match(X.keepHtml(T, { ...done, opp_acc: false }), /Bewaar je duels op al je toestellen/);
  assert.match(X.keepHtml(T, { ...done, me: "c", o_name: "<b>x", opp_acc: true }), /daag je &lt;b&gt;x uit/, "de naam is tekst, geen opmaak");
  for (const l of D.langs()) assert.ok(D.copy(l).keepVs("Bram").includes("Bram") && /^<u>[^<]+<\/u>/.test(D.copy(l).keepList), `${l}: naam in de regel, het werkwoord onderstreept`);
  // het Duels-scherm: de regel onder de knop, zodra je een uitslag zag van een duel tegen iemand met een account
  const withAcc = X.listBody(T, [{ ...done, opp_acc: true }], "", null);
  assert.match(withAcc, /class="dl-new" data-act="pick"[^]*?<\/button><button type="button" class="dl-linkb dl-acct" data-act="login" data-code="AAAAAA"><u>Log in<\/u>, dan staan je tegenstanders hier en daag je ze uit met één tik<\/button>/);
  assert.ok(withAcc.indexOf("dl-acct") < withAcc.indexOf("Jouw stand"), "boven je stand, direct onder de knop");
  assert.ok(!X.listBody(T, [done], "", null).includes("dl-acct"), "tegenstander zonder account (of een oudere server): geen regel");
  assert.ok(!X.listBody(T, [{ ...done, opp_acc: true, seen: false }], "", null).includes("dl-acct"), "een uitslag die je nog niet zag: de onthulling heeft haar eigen regel");
  assert.ok(!X.listBody(T, [{ ...done, opp_acc: true, status: "active", mine: [9], theirs: [1], deadline: now }], "", null).includes("dl-acct"), "een lopend duel telt nog niet");
  assert.ok(!X.listBody(T, [], "", null).includes("dl-acct"), "lege staat: alleen de uitleg");
  assert.ok(!X.listBody(T, [{ ...done, opp_acc: true }], `<form class="dl-name"></form>`, null).includes("dl-acct"), "met het naamveld open: alleen het naamveld");
  X.setHost(host({ loggedIn: true, myName: () => "Noor" }));
  assert.ok(!X.listBody(T, [{ ...done, opp_acc: true }], "", null).includes("dl-acct"), "met een account: geen regel");
  assert.equal(X.acctHtml(T, [{ ...done, opp_acc: true }]), "");
  X.setHost(host());
  // de eindstand-pop-up: alleen bij de uitslag (tijdens het wachten staan de seintjes-knop en "Laat X het weten" er al)
  assert.match(SRC, /if \(done && !H\.loggedIn\) inner \+= keepHtml\(T, d, af\);/);
  // inloggen parkeert het duel: uitnodiging, uitslag en Duels-scherm via dezelfde plek; game.js opent het daarna (duelsAfterLogin)
  assert.match(SRC, /const parkLogin = \(code\) => \{ if \(code\) writeJson\(PENDING_KEY, \{ code, at: Date\.now\(\) \}\); \};/);
  assert.match(SRC, /gc\("duel-login-end", [^)]*\); parkLogin\(d\.code\); close\(\); return H\.openLogin\?\.\(\);/);
  assert.match(SRC, /gc\("duel-login-list", [^)]*\); parkLogin\(code\); return H\.openLogin\?\.\(\);/);
  assert.match(SRC, /gc\("duel-login-invite", [^)]*\);\s+parkLogin\(code\);/);
  // je eigen afgelopen duel openen = het Duels-scherm bij dat duel (daar komt de terugkeer na het inloggen uit); via een link of
  // seintje met de eindstand-pop-up erboven, na het inloggen zonder (dan zie je je tegenstander bij de gezichtjes)
  assert.match(SRC, /if \(d && d\.me && \(d\.status === "active" \|\| d\.status === "done"\)\) \{[^]*?return openList\(H, \{ focus: d\.code, end: afterLogin \? null : d \}\);/);
  assert.match(GAME, /D\.openInvite\(duelHost\(\), p\.code, \{ afterLogin: true \}\)/);
  // zonder account geduelleerd → game.js zet de duels bij de volgende login (opnieuw) over
  assert.match(SRC, /CLAIM_KEY = "jaardle:duelclaim"/); assert.match(GAME, /DUEL_CLAIM_KEY = "jaardle:duelclaim"/);
  assert.match(SRC, /if \(!H\?\.loggedIn\) \{ try \{ localStorage\.removeItem\(CLAIM_KEY\); \} catch \(e\) \{\} \}/);
  for (const sel of [".dl-acct {", ".dl-acct u {"]) assert.ok(D.css.includes(sel), `CSS mist ${sel}`);
  X.applyList({ items: [], targets: [], h2h: {} });
});

test("duel.js — 🏁› rechts op de kaart opent de eindstand (Deel uitslag) boven het Duels-scherm; een regel Vandaag/Gisteren kiest alleen; geen confetti", () => {
  X.setHost(host({ loggedIn: true, myName: () => "Noor" }));
  const T = D.copy("nl"), now = Date.now(), iso = (h) => new Date(now - h * 3600e3).toISOString();
  const duel = (code, h, o) => ({ code, status: "done", seen: true, opp: "kb", me: "o", c_name: "Bram", o_name: "Noor", finished_at: iso(h), mine: [9, 9, 9, 9, 9], theirs: [1, 1, 1, 1, 1], ...o });
  const a = duel("AAAAAA", 0), b = duel("BBBBBB", 26, { mine: [1, 1, 1, 1, 1], theirs: [9, 9, 9, 9, 9] });
  X.setGrp("kb");
  const h = X.listBody(T, [a, b], "", null);
  assert.match(h, /<div class="duel-head"><b>Vandaag, [^<]*<\/b><span class="duel-r">totaal 45–5<\/span><button type="button" class="dl-endb" data-act="end" data-code="AAAAAA" aria-label="Eindstand" title="Eindstand">🏁<span aria-hidden="true">›<\/span><\/button><\/div>/,
    "het knopje staat helemaal rechts in de kop van de kaart, voor het gekozen duel");
  assert.equal((h.match(/data-act="end"/g) || []).length, 1, "één knopje");
  assert.match(h, /data-sel="AAAAAA" data-grp-of="kb"[^>]*><span>Vandaag<\/span>/);
  assert.match(h, /data-sel="BBBBBB" data-grp-of="kb"[^>]*><span>Gisteren<\/span>/);
  for (const l of D.langs()) assert.ok(D.copy(l).final.trim(), `${l}: tekst voor het knopje (aria-label)`);
  assert.ok(!X.listBody(T, [{ ...a, seen: false }], "", null).includes('data-act="end"'), "een uitslag die je nog niet zag: de onthulling, geen knopje");
  X.setGrp(null);
  assert.ok(!X.listBody(T, [a, b], "", null).includes('data-act="end"'), "dichtgeklapt: geen knopje");
  const click = SRC.slice(SRC.indexOf("function onListClick"), SRC.indexOf("async function acceptFromList"));
  assert.match(click, /if \(b\.dataset\.grpOf\) \{ selInGrp\[b\.dataset\.grpOf\] = b\.dataset\.sel; renderList\(T, null\); return; \}/, "een regel kiest alleen: de kaart verspringt");
  assert.match(click, /if \(act === "end"\) \{[^]*?!unrevealed\(d\)[^]*?gc\("duel-result-open"[^]*?showEndPop\(T, d, \{ again: true \}\)/);
  assert.match(SRC, /o\.res === "w" && !again && !\(fresh && wonLast\)\) H\.showConfetti\(\)/, "opnieuw geopend: geen confetti");
  assert.match(SRC, /H\.openModal\("modal-duel-end", \{ over: true \}\)/, "de eindstand gaat bóven het Duels-scherm open");
  const om = GAME.slice(GAME.indexOf("function openModal(id, opts)"), GAME.indexOf("document.getElementById(id).hidden = false;", GAME.indexOf("function openModal(id, opts)")));
  assert.match(om, /if \(pid === id \|\| opts\?\.over\) continue;/, "openModal met over laat het open scherm staan (anders sluit het Duels-scherm en kom je bij Jaardle uit)");
  assert.match(GAME, /const dl = APP_PAGES\.map[^\n]+\n\s+if \(dl\) \{\n\s+const over = [^\n]+\n\s+if \(over\.length\) \{ over\.forEach\(\(m\) => closeModal\(m\.id\)\); return; \}/, "Esc sluit alleen de eindstand (wat boven de Duels-pagina ligt)");
  assert.match(SRC.slice(0, SRC.indexOf("window.Duel")), /duel-result-open/, "meetpunt in de kopregel");
  X.setHost(host());
});

test("duel.js — de opening van een ronde: pil met de ronde, vanaf ronde 2 met de stand (jij eerst), in elke taal", () => {
  const d = { mine: [92, 61, 70], theirs: [85, 74, 88, 90, 60] };
  for (const l of D.langs()) {
    const T = D.copy(l);
    assert.equal(X.introLabel(T, d, 0), T.roundN(1), `${l}: ronde 1 zonder stand`);
    assert.equal(X.introLabel(T, d, 3), `${T.roundN(4)} · 1–2`, `${l}: ronde 4 met de stand over de rondes die jullie allebei speelden`);
  }
  // de ander speelde ronde 3 nog niet: die telt nog niet mee
  assert.equal(X.introLabel(D.copy("nl"), { mine: [92, 61, 70], theirs: [85, 74] }, 3), "Ronde 4/5 · 1–1");
});

test("duel.js — een seintje of link (?duel=) opent achter het ⚔️-laadscherm, nooit eerst de daily; en dat scherm gaat altijd weer weg", () => {
  // het head-script zet het vóór de eerste tekening, style.css tekent het
  // (26/11: de andere pagina's kregen een eigen laadscherm met de tegel uit de deur, html[data-load]; zie tests/veil.test.mjs)
  assert.match(TPL, /if \(\/\[\?&\]duel=\[A-Za-z0-9\]\/\.test\(location\.search\)\) root\.setAttribute\("data-duelload", ""\);/);
  assert.match(TPL, /setTimeout\(function \(\) \{ root\.removeAttribute\("data-duelload"\);[^}]*\}, 12000\)/, "vangnet in het head-script zelf");
  const CSS = readFileSync(join(dir, "..", "style.css"), "utf8");
  assert.match(CSS, /html\[data-duelload\]::after \{ content: "⚔️";/);
  // game.js: bij een fout bij het laden van duel.js weg, en na 10 s altijd
  assert.match(GAME, /loadDuel\(\)\.then\(\(D\) => D\.openInvite\(duelHost\(\), duelCode\)\)\.catch\(uncoverDuel\)/);
  assert.match(GAME, /setTimeout\(uncoverDuel, 10000\)/);
  // duel.js: de opening neemt het over; een pop-up, het Duels-scherm of een ronde zonder opening haalt het weg
  assert.match(SRC, /function showPop\([^)]*\) \{\n    uncover\(\);/);
  assert.match(SRC, /async function openList\(host, opts = \{\}\) \{\n    H = host;\n    uncover\(\);/);
  assert.match(SRC, /if \(intro\) await intro\.covered; else uncover\(\);/);
  // tussen twee rondes de korte band, een ander duel de volle opening; een ronde die al liep zonder opening
  assert.match(SRC, /if \(m\.kind === "round"\) return play\(H, m\.code, null, "short"\);/);
  assert.match(SRC, /const begun = !!\(board && \(board\.done \|\| \(board\.guesses \|\| \[\]\)\.length\)\);/);
  // de band tussen rondes: geen zwart scherm, en tikken en toetsen gaan erdoorheen naar de nieuwe ronde
  assert.match(D.css, /#duel-intro\.short \{ pointer-events: none;/);
  assert.match(SRC, /coverAt = 0; holdTo = INTRO_MS\.bandIn \+ INTRO_MS\.bandHold;/);
  assert.match(SRC, /if \(!short\) \{ e\.preventDefault\(\); e\.stopImmediatePropagation\(\); \}/);
});

test("duel.js — een link-uitnodiging zonder antwoord blijft bewaard (17/11: terug naar WhatsApp, app later open → kon niet meer aannemen)", async () => {
  const store = {};
  const ls = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const win = {};
  const doc = { head: { appendChild() {} }, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ setAttribute() {}, textContent: "" }) };
  vm.runInContext(SRC, vm.createContext({ window: win, document: doc, localStorage: ls, String, Object, Array, Math, Date, Number, JSON, Intl, Set, Map, URL, encodeURIComponent, setTimeout }));
  const Y = win.Duel._, T = win.Duel.copy("nl"), KEY = Y.INVITE_KEY, soon = new Date(Date.now() + 3600e3).toISOString();
  const calls = [];
  let reply = null;
  Y.setHost({ lang: "nl", loggedIn: false, myName: () => null, clientId: () => "c1", rpc: async (fn, a) => { calls.push([fn, a.p_code]); return reply; } });
  const inv = { code: "ABC123", status: "open", me: null, can_accept: true, c_name: "Geert", opp: "kg", deadline: soon };
  // ✕ = later: hij staat in het Duels-scherm onder Jouw beurt, met Neem aan, en telt mee voor het stipje
  store[KEY] = JSON.stringify({ c: "ABC123", u: Date.now() + 3600e3, later: true });
  reply = inv;
  let v = await Y.withInvite({ items: [], news: 0 });
  assert.deepEqual(plain(v.items.map((x) => x.code)), ["ABC123"]);
  assert.equal(v.news, 1);
  assert.match(Y.listBody(T, v.items, "", null), /data-act="accept" data-code="ABC123"/);
  assert.ok(KEY in store);
  // staat hij al in de lijst (een directe uitdaging): geen extra aanroep, niet dubbel
  calls.length = 0;
  v = await Y.withInvite({ items: [inv], news: 1 });
  assert.equal(v.items.length, 1); assert.equal(calls.length, 0);
  // geen netwerk: bewaren voor de volgende keer
  Y.setHost({ lang: "nl", loggedIn: false, myName: () => null, clientId: () => "c1", rpc: async () => { throw new Error("offline"); } });
  v = await Y.withInvite({ items: [], news: 0 });
  assert.equal(v.items.length, 0); assert.ok(KEY in store, "offline: niet weggooien");
  // al aangenomen (door jou elders of iemand anders), afgewezen of verlopen: stil weg
  Y.setHost({ lang: "nl", loggedIn: false, myName: () => null, clientId: () => "c1", rpc: async () => reply });
  reply = { ...inv, status: "active", can_accept: false, o_name: "Bram" };
  v = await Y.withInvite({ items: [], news: 0 });
  assert.equal(v.items.length, 0); assert.ok(!(KEY in store));
  // de 24 uur voorbij: weg zonder aanroep
  store[KEY] = JSON.stringify({ c: "ABC123", u: Date.now() - 1 });
  calls.length = 0;
  Y.setHost({ lang: "nl", loggedIn: false, myName: () => null, clientId: () => "c1", rpc: async (fn) => { calls.push(fn); return reply; } });
  await Y.withInvite({ items: [], news: 0 });
  assert.equal(calls.length, 0); assert.ok(!(KEY in store));
  // de bedrading: bewaren bij het tonen, weg bij aannemen/afwijzen, ✕ = later, game.js toont hem bij het volgende openen opnieuw
  assert.match(SRC, /if \(d && incoming\(d\)\) inviteKeep\(d\); else inviteDrop\(code\);/);
  assert.match(SRC, /if \(later\) inviteKeep\(d, true\);/);
  assert.equal((SRC.match(/inviteDrop\(code\)/g) || []).length >= 5, true, "aannemen (pop-up + lijst), afwijzen (pop-up + lijst), link");
  assert.match(SRC, /applyList\(await withInvite\(r\.v\)\)/);
  assert.match(GAME, /else if \(duelInviteWaiting\(\) && !duelInviteWaiting\(\)\.later && !sharedHashes\) setTimeout\(\(\) => loadDuel\(\)\.then\(\(D\) => D\.resumeInvite\(duelHost\(\)\)\)/);
  assert.match(GAME, /localStorage\.getItem\("jaardle:duelInvite"\)/); assert.equal(KEY, "jaardle:duelInvite");
});

test("duel.js — ingelogd blijft ingelogd: geen naamveld of \"J\" (van Jij) door een te vroege host of een terugkeer naar de app", () => {
  // de host leest loggedIn live, en een ?duel=-link wacht eerst tot bekend is of je ingelogd bent
  assert.match(GAME, /get loggedIn\(\) \{ return !!auth\.user; \}/);
  assert.match(GAME, /authReady: \(\) => Promise\.race\(\[authResolvedP, /);
  assert.match(SRC, /await H\.authReady\?\.\(\);\s+if \(H\.loggedIn\) await H\.ensureIdentity/);
  // supabase-js meldt SIGNED_IN bij elke terugkeer naar de app: zelfde speler → niets wissen of opnieuw ophalen (naam en flair
  // blijven staan), alleen de daily naast de DB leggen (hooguit eens per 30 s) en het duel-stipje; het wissen staat ná die uitgang
  assert.match(GAME, /const prev = auth\.user, sameUser = auth\.resolved && \(prev\?\.uid \?\? null\) === \(e\.detail\?\.uid \?\? null\);/);
  const h = GAME.slice(GAME.indexOf("const onAuthChanged = async"));
  const exit = h.indexOf("if (sameUser) {"), wipe = h.indexOf("myFlair = null; myUsername = null;"), achv = h.indexOf("achvRefreshBaseline();"), pools = h.indexOf("await refreshPoolState();");
  assert.ok(exit > 0 && exit < wipe && exit < achv && exit < pools, "uitgang vóór het wissen en de zware aanroepen");
  assert.match(h.slice(exit, wipe), /if \(!reconcileFresh\(\)\) reconcileDailyProgress\(\);\s+duelsAfterLogin\(\);\s+return;/);
  // ook de volle route slaat een reconcile over die net (< 30 s, zelfde speler) al liep of waarvan het bord vers van de server kwam
  assert.match(GAME, /else if \(!reconcileFresh\(\)\) reconcileDailyProgress\(\); claimPlayOnLogin\(\)/);
  assert.match(GAME, /if \(answerYear == null\) return;\s+const hash = state\.hashes\?\.\[0\];\s+reconcileMark\(auth\.user\.uid\);/);
  assert.match(GAME, /\]\);\s+if \(me\) reconcileMark\(me\.uid\);/);
  // ingelogd maar toch een (leeg) naamveld: je profielnaam
  assert.match(SRC, /const name = \(inp && cleanName\(inp\.value\)\) \|\| myName\(\);/);
});

test("duel.js — een uitgespeeld duel via seintje of link: eindstand-pop-up boven het Duels-scherm, ook als je hem al zag (zonder confetti)", () => {
  assert.match(SRC, /if \(d && d\.status === "done"\) \{ openGrp = d\.opp \|\| oppName\(d\); selInGrp\[openGrp\] = d\.code; standFocus = "b"; if \(!d\.seen \|\| opts\.end\) pop = d; \}/);
  assert.match(SRC, /if \(pop\) showEndPop\(T, pop, pop\.seen \? \{ again: true \} : \{ flip: true \}\);/);
});

test("duel.js — de vraag van een ronde terugzien: alleen rondes die je speelde (alles als het duel klaar is), tip dooft uit", () => {
  X.setHost(host({ t: (k) => ({ bc: "v.Chr.", source: "Bron:" })[k] }));
  const T = D.copy("nl");
  const q = (h) => [...new Set([...h.matchAll(/data-q="([A-Z2-9]{6})\.(\d)"/g)].map((m) => Number(m[2])))];
  // lopend: R1 en R2 gespeeld, de rest dicht (ook al speelde de ander verder)
  const act = { code: "ABCDEF", me: "c", status: "active", mine: [95, 52], theirs: [87], their_done: 5, c_name: "Noor", o_name: "Bram" };
  assert.deepEqual(q(X.boardHtml(T, act)), [0, 1]);
  assert.match(X.boardHtml(T, act), /<span class="db-c w" data-q="ABCDEF\.0" role="button" tabindex="0" aria-haspopup="dialog">95<\/span>/);
  assert.deepEqual(q(X.boardHtml(T, act, { peek: false })), [], "een kaart in de lijst is zelf de knop: geen vraag-tik op het bord");
  // klaar (ook na een time-out): alle vijf, ook in de onthulling
  const done = { ...act, status: "done", mine: [87], theirs: [] };
  assert.deepEqual(q(X.boardHtml(T, done)), [0, 1, 2, 3, 4]);
  assert.deepEqual(q(X.boardHtml(T, { ...done, mine: [1, 2, 3, 4, 5], theirs: [5, 4, 3, 2, 1] }, { flip: true })), [0, 1, 2, 3, 4]);
  // geen deelnemer (buitenstaander) of geen code: niets tikbaar
  assert.deepEqual(q(X.boardHtml(T, { ...done, me: null })), []);
  assert.equal(X.canPeek({ status: "done", mine: [] }, 0), false);
  // de tip alleen op verzoek (eindstand, Duels-scherm), en bij de onthulling pas ná het omdraaien
  assert.match(X.boardHtml(T, done, { hint: true }), /<p class="duel-tip">Tik op een ronde om de vraag terug te zien<\/p>$/);
  assert.ok(!X.boardHtml(T, done).includes("duel-tip"));
  assert.match(X.boardHtml(T, done, { hint: true, flip: true }), /class="duel-tip after"/);
  assert.ok(!X.boardHtml(T, { status: "done", mine: [1], theirs: [] }, { hint: true }).includes("duel-tip"), "niets tikbaar → geen tip");
});

test("duel.js — pop-up van een ronde: feit in jouw taal, jaartal (v.Chr.), beide scores, wie de ronde won, bron alleen als http(s)", () => {
  X.setHost(host({ t: (k) => ({ bc: "v.Chr.", source: "Bron:" })[k] }));
  const T = D.copy("nl");
  const d = { code: "ABCDEF", me: "o", status: "done", c_name: "Bram", o_name: "Noor", mine: [40, 90], theirs: [70, 90] };
  const p = { year: -44, facts: [{ nl: "Caesar <vermoord>", en: "Caesar murdered", source: "https://nl.wikipedia.org/wiki/Caesar" }] };
  const h = X.peekHtml(T, d, 0, p, "nl");
  assert.match(h, /<p class="rq-fact">Caesar &lt;vermoord&gt;<\/p>/, "eigen taal, ge-escaped");
  assert.match(h, /<p class="rq-year">44 v\.Chr\.<\/p>/);
  assert.match(h, /rq-sc me"><small>Jij<\/small><b>40<\/b>.*rq-sc op won"><small>Bram<\/small><b>70<\/b>/);
  assert.match(h, /<p class="rq-verdict">Deze is voor Bram\.<\/p>/);
  assert.match(h, /<a class="rq-src" href="https:\/\/nl\.wikipedia\.org\/wiki\/Caesar" target="_blank" rel="noopener">Bron: nl\.wikipedia\.org<\/a>/);
  assert.match(X.peekHtml(T, d, 1, { ...p, year: 1648 }, "nl"), /rq-year">1648<.*Gelijk\./);
  assert.match(X.peekHtml(T, d, 0, p, "de"), /Caesar murdered/, "geen Duits → Engels");
  assert.ok(!X.peekHtml(T, d, 0, { ...p, facts: [{ nl: "x", source: "javascript:alert(1)" }] }, "nl").includes("<a"), "geen javascript:-link");
  // één feit: geen puntjes; met 💡-extra's: een carrouselletje zoals in de ❓-uitleg (label + kleur per soort, emoji-puntjes)
  assert.ok(!h.includes("rq-dots"));
  X.setHost(host({ t: (k) => ({ main_label: "Dit jaar", extra_label: "Ook dit jaar", fun_label: "Gek maar waar", bc: "v.Chr." })[k] }));
  const car = X.peekHtml(T, d, 0, { ...p, extras: [{ nl: "Extra een" }, { nl: "Een grap", fun: true }, { en: "only en", tag: "d" }, { nl: "" }] }, "nl");
  assert.equal((car.match(/class="rq-fs /g) || []).length, 4, "hoofdfeit + 3 extra's (een lege valt weg)");
  assert.match(car, /rq-fs c-extra"><div class="rq-tag"><span aria-hidden="true">💡<\/span><span>Dit jaar<\/span><\/div><p class="rq-fact">Caesar/);
  assert.match(car, /rq-fs c-extra"><div class="rq-tag"><span aria-hidden="true">💡<\/span><span>Ook dit jaar<\/span><\/div><p class="rq-fact">Extra een/);
  assert.match(car, /rq-fs c-fun"><div class="rq-tag"><span aria-hidden="true">🎭<\/span><span>Gek maar waar/);
  assert.match(car, /rq-fs c-spook">.*<p class="rq-fact">only en</, "verhaal-kopje + terugval op Engels");
  assert.match(car, /<div class="rq-dots"><button type="button" data-i="0" class="on" aria-label="1\/4">💡<\/button><button type="button" data-i="1" aria-label="2\/4">💡/);
  assert.match(SRC, /\.rq-fs\.c-fun \{ --c: var\(--h-fun\); \}/);
  // de ander speelde de ronde (nog) niet: – en geen oordeel
  const half = X.peekHtml(T, { ...d, status: "active", theirs: [] }, 0, p, "nl");
  assert.match(half, /rq-sc op"><small>Bram<\/small><b>–<\/b>/); assert.ok(!half.includes("rq-verdict"));
});

test("duel.js — pop-up van een ronde ligt bóven het scherm eronder: openModal over, Esc sluit alleen die", () => {
  assert.equal(X.PEEK_ID, "modal-duel-q");
  assert.match(SRC, /H\.openModal\(PEEK_ID, \{ over: true \}\)/);
  // game.js: Esc sluit eerst alleen de vraag (vóór de eindstand-regel en vóór closeAllModals)
  const esc = GAME.slice(GAME.indexOf('if (e.key !== "Escape") return;'));
  const q = esc.indexOf('if (dq && !dq.hidden) { closeModal("modal-duel-q"); return; }'), all = esc.indexOf("closeAllModals();");
  assert.ok(q > 0 && q < esc.indexOf("const over = ") && q < all);
  // het Duels-scherm heeft de puzzels niet (duel_list): dan haalt een tik dat ene duel op
  assert.match(SRC, /if \(!rounds\?\.\[i\]\) \{[^\n]*\n\s+const r = await call\("duel_get", \{ p_code: code \}\);/);
});

// ── De Duels-pagina (/duels/, 18/11/2026): een eigen scherm met een eigen adres i.p.v. een pop-up ──────────────────────────
test("Duels-pagina — /duels/ opent het scherm, het adres volgt open/dicht, de pagina is geen paneel en heeft geen scroll-slot", () => {
  // het adres: /duels/ en /nl/duels/ herkennen; de basis houdt de taal uit het pad (of de root)
  assert.match(GAME, /function onDuelsPath\(\) \{ return \/\\\/duels\\\/\?\$\/\.test\(location\.pathname\); \}/);
  const re = /\/duels\/?$/;
  for (const [p, ok] of [["/duels/", true], ["/duels", true], ["/nl/duels/", true], ["/", false], ["/nl/", false], ["/duelsx/", false]]) assert.equal(re.test(p), ok, p);
  // init: zonder ?duel= opent /duels/ meteen het scherm (meetpunt duel-page); met ?duel= gaat de uitnodiging voor
  assert.match(GAME, /else if \(duelsLand\) \{[^]*?gcCount\("duel-page"[^]*?loadDuel\(\)\.then\(\(D\) => D\.openList\(duelHost\(\), \{\}\)\)\.catch\(\(\) => \{\}\)\.finally\(veilOff\);/, "het laadscherm blijft tot de lijst er staat");
  assert.match(GAME, /if \(!duelCode && !duelsLand\) uncoverDuel\(\);/);
  // het laadscherm in de head ook voor het pad (geen daily die eerst flitst): sinds 26/11 de DU/EL-tegel (data-load="d")
  assert.match(TPL, /root\.setAttribute\("data-load", \/\\\/duels\\\/\?\$\/\.test\(p\) \? "d"/);
  // openModal/closeModal/closeAllModals: adres + body[data-duelshome], geen scroll-slot voor de pagina zelf
  // 22/11: zo ook de Timeline-pagina (APP_PAGES); één pagina tegelijk
  assert.match(GAME, /if \(APP_PAGES\.includes\(id\)\) appPageOpened\(id\); else lockBodyScroll\(\);/);
  assert.match(GAME, /if \(APP_PAGES\.includes\(id\)\) appPageSet\(id, false\);\n  if \(noPanelOpen\(\)\) unlockBodyScroll\(\);/);
  assert.match(GAME, /const noPanelOpen = \(\) => !\[\.\.\.document\.querySelectorAll\("\.modal"\)\]\.some\(\(m\) => !m\.hidden && !APP_PAGES\.includes\(m\.id\)\);/);
  assert.match(GAME, /for \(const id of APP_PAGES\) appPageSet\(id, false\);   \/\/ de Duels- of Timeline-pagina ging mee dicht/);
  // Esc op de pagina: eerst wat erboven ligt
  assert.match(GAME, /const over = \[\.\.\.document\.querySelectorAll\("\.modal:not\(\[hidden\]\)"\)\]\.filter\(\(m\) => m !== dl\);/);
  // duel.js: het scherm staat in <main>, met de kop van een duelronde, en de CSS verbergt het spel zolang
  assert.match(SRC, /el\.className = "modal dl-page";/);
  assert.match(SRC, /\(document\.querySelector\("main"\) \|\| document\.body\)\.appendChild\(el\);/);
  assert.match(SRC, /el\.innerHTML = `<div class="modal-body dl"><\/div><div class="dl-foot" hidden><button type="button" class="dl-how" data-act="help" aria-haspopup="dialog">\$\{HELPI\}<span><\/span><\/button><\/div>`;/, "\"Hoe werkt het?\" onderaan (21/11)");
  assert.match(SRC, /\[data-duelshome\] main > :not\(#modal-duels\):not\(#mode-tabs\)/, "de kop (#mode-tabs) blijft staan");
  // 21/11: de kop = die van Jaardle (profiel, 🌐, de deur); sinds 22/11 geen eigen Jaardle-icoontje meer: de gedeelde deur gaat hier
  // naar Timeline (game.js syncDoor), dus de kop van Duels is alleen het logo en 🔈
  assert.match(SRC, /const nav = document\.getElementById\("mode-tabs"\);[^]*?k\.id = "kop-duels"; k\.className = "kop-d";[^]*?nav\.appendChild\(k\);/);
  assert.match(SRC, /k\.innerHTML = `<h2 id="duels-title" class="duel-title dl-logo"><\/h2>` \+/);
  assert.match(SRC, /k\.addEventListener\("click", onListClick\);/);
  assert.ok(!/kd-home|H\.swap/.test(SRC), "geen eigen terugknop meer");
  assert.match(SRC, /const door = document\.getElementById\("world-door"\);/, "het logo houdt afstand van de gedeelde deur");
  // het logo echt in het midden van de kop als er ruimte is, anders zo dichtbij als past (nooit over het icoontje of 🔈)
  assert.match(SRC, /\.kop-d \.duel-title \{ justify-self: center; margin: 0; transform: translateX\(var\(--kd-dx, 0px\)\); \}/);
  assert.match(SRC, /const dx = hi < lo \? 0 : Math\.round\(Math\.min\(hi, Math\.max\(lo, want\)\) - left0\);/);
  assert.match(SRC, /H\.openModal\("modal-duels"\);\n\s+centerLogo\(\);/);
  assert.match(SRC, /body\[data-duelshome\] #mode-tabs \{ display: flex; \}/, "ook als een duelronde (data-duelpage) hem verborg");
  assert.match(SRC, /\[data-duelshome\] #mode-tabs > :is\(\.jl-mid, \.mode-seg\) \{ display: none; \}/, "het Jaardle-logo en de schakelaar weg, de deur blijft (23/11)");
  assert.match(GAME, /function kopSwap\(dir, update\) \{[^]*?if \(!document\.startViewTransition \|\| matchMedia\("\(prefers-reduced-motion: reduce\)"\)\.matches\) \{ update\(\); return; \}/, "zonder View Transitions of met minder beweging: in één keer");
  assert.match(GAME, /function goDuels\(\) \{ return worldGo\("d", loadDuel, \(D\) => D\.openList\(duelHost\(\), \{\}\), \(\) => window\.Duel\?\.listed\?\.\(\)\); \}/);
  assert.match(GAME, /if \(hot\) return load\(\)\.then\(\(m\) => kopSwap\("in", \(\) => \{ show\(m\); \}\)\)\.catch\(\(\) => \{\}\);/, "warm: eerst laden, dan wisselen; geen promise naar de overgang");
  assert.match(GAME, /if \(page === "duels" && window\.Duel\) window\.Duel\.openList\(duelHost\(\), \{ keepTop: true \}\);/, "🌐 op de Duels-pagina: opnieuw in de nieuwe taal");
  assert.ok(!/modal-backdrop" data-close><\/div><div class="modal-card"><header class="modal-header"><h2 id="duels-title"/.test(SRC), "geen pop-up meer");
  // de kop: logo (de ⚔️ áchter het woord), thuisknop = ‹ + het Jaardle-icoontje (van de skin), "?" = een pop-up boven de pagina
  assert.match(SRC, /<span class="dl-logo-sw" aria-hidden="true">\$\{ICON\}<\/span><span class="dl-logo-txt">\$\{esc\(T\.title\)\}<\/span>/);
  assert.match(SRC, /\.dl-logo > \* \{ grid-area: 1 \/ 1; \}/, "zwaarden en woord op dezelfde plek: het woord ligt erover");
  assert.match(SRC, /const homeIcon = \(\) => \{ const s = document\.documentElement\.dataset\.season; return s \? `\/favicon-\$\{s\}\.svg\?v=2` : "\/favicon\.svg\?v=2"; \};/,
    "het icoontje van de skin als die er is, uit data-season: /duels/ heeft een eigen favicon");
  assert.ok(!/‹ \$\{esc\(T\.exit\)\}/.test(SRC), "geen \"‹ Jaardle\"-pil meer (pagina en ronde)");
  assert.match(SRC, /if \(act === "help"\) \{ gc\("duel-help", "Duel: how it works"\); return openHowto\(T\); \}/);
  assert.match(SRC, /H\.openModal\(HOWTO_ID, \{ over: true \}\)/, "de uitleg ligt bóven de pagina; dicht = terug op de pagina");
});

test("Duels-pagina — de build schrijft /duels/ in elke taal met een eigen titel, canonical, hreflang en deelplaatje", () => {
  const root = join(dir, "..");
  const read = (f) => readFileSync(join(root, f), "utf8");
  const pages = { "duels/index.html": ["en", "https://jaardle.com/duels/"], "en/duels/index.html": ["en", "https://jaardle.com/duels/"],
    "nl/duels/index.html": ["nl", "https://jaardle.com/nl/duels/"], "de/duels/index.html": ["de", "https://jaardle.com/de/duels/"],
    "es/duels/index.html": ["es", "https://jaardle.com/es/duels/"], "pt/duels/index.html": ["pt", "https://jaardle.com/pt/duels/"] };
  const main = read("nl/index.html");
  for (const [f, [lang, url]] of Object.entries(pages)) {
    assert.ok(existsSync(join(root, f)), `${f} bestaat (npm run build)`);
    const h = read(f);
    assert.match(h, new RegExp(`<html lang="${lang}">`), f);
    assert.match(h, new RegExp(`<link rel="canonical" href="${url}">`), f);
    assert.match(h, /<meta property="og:image" content="https:\/\/jaardle\.com\/og-duel\.jpg">/, f);
    assert.match(h, /<meta name="twitter:card" content="summary_large_image">/, f);
    assert.match(h, /<title>[^<]*(Duel|Duelo)[^<]*<\/title>/, f);
    assert.match(h, /<link rel="alternate" hreflang="x-default" href="https:\/\/jaardle\.com\/duels\/">/, f);
    // 22/11: een eigen <h1> en intro (anders is /duels/ voor Google bijna een kopie van de hoofdpagina), zonder data-i18n,
    // zodat applyLang() er bij het laden niet de tekst van de hoofdpagina overheen zet
    const intro = (x) => x.match(/<header class="site-intro sr-only">\n\s+<h1>([^<]+)<\/h1>\n\s+<p>([^]+?)<\/p>\n\s+<\/header>/);
    const mi = intro(h);
    assert.ok(mi, `${f}: eigen intro zonder data-i18n`);
    assert.match(mi[1], /Duel/, `${f}: de kop gaat over duels`);
    assert.match(mi[2], /<strong>[^<]+<\/strong>[^]*<strong>[^<]+<\/strong>/, `${f}: beide vormen genoemd`);
    assert.match(h, /<button id="world-door" class="kop-door kop-wheel" type="button" data-at="d" aria-haspopup="menu" aria-expanded="false" aria-controls="world-pop" aria-label="Duel(s|le|os)"/, `${f}: de knop zegt Duels`);
    assert.match(h, new RegExp(`<a class="wd-item" role="menuitem" data-w="t" href="${url.slice("https://jaardle.com".length).replace(/duels\/$/, "timeline/")}">`), `${f}: het lijstje linkt naar Timeline in dezelfde taal`);
    // verder precies de hoofdpagina (zelfde scripts, CSP, game.js-versie): alleen de <head>-teksten, de intro en de knop verschillen
    const body = (x) => x.slice(x.indexOf("<body>")).replace(/<header class="site-intro sr-only">[^]*?<\/header>/, "").replace(/<button id="world-door"[^>]*>/, "");
    if (lang === "nl") assert.equal(body(h), body(main), "zelfde <body> als /nl/ (op de intro na)");
    assert.equal(h.match(/content="(default-src[^"]*)"/)[1], main.match(/content="(default-src[^"]*)"/)[1], `${f}: zelfde CSP`);
  }
  assert.ok(existsSync(join(root, "og-duel.jpg")), "het deelplaatje staat in de repo");
  assert.ok(!/<meta property="og:image"/.test(main), "de hoofdpagina houdt (voorlopig) geen og:image");
  assert.match(read("sitemap.xml"), /<loc>https:\/\/jaardle\.com\/nl\/duels\/<\/loc>/);
  // de hoofdpagina houdt de vertaalbare intro, en linkt naar de Duels-pagina in de eigen taal
  assert.match(main, /<h1 data-i18n="intro_h1">/);
  assert.match(main, /<button id="world-door" class="kop-door kop-wheel" type="button" data-at="j" aria-haspopup="menu" aria-expanded="false" aria-controls="world-pop" aria-label="Jaardle"/);
  assert.match(main, /<a class="wd-item" role="menuitem" data-w="d" href="\/nl\/duels\/">/);
  assert.match(read("index.html"), /<a class="wd-item" role="menuitem" data-w="d" href="\/duels\/">/);
});

test("Duels-pagina — /duel/ (enkelvoud) stuurt in elke taal door naar /…/duels/, met ?query; noindex en niet in de sitemap", () => {
  const root = join(dir, "..");
  const read = (f) => readFileSync(join(root, f), "utf8");
  const stubs = { "duel/index.html": ["en", "/duels/"], "en/duel/index.html": ["en", "/duels/"], "nl/duel/index.html": ["nl", "/nl/duels/"],
    "de/duel/index.html": ["de", "/de/duels/"], "es/duel/index.html": ["es", "/es/duels/"], "pt/duel/index.html": ["pt", "/pt/duels/"] };
  for (const [f, [lang, target]] of Object.entries(stubs)) {
    assert.ok(existsSync(join(root, f)), `${f} bestaat (npm run build)`);
    const h = read(f);
    assert.match(h, new RegExp(`<html lang="${lang}`), f);
    assert.ok(h.includes(`<script>location.replace(${JSON.stringify(target)} + location.search + location.hash);</script>`), `${f}: JS-doorsturen`);
    assert.ok(h.includes(`<meta http-equiv="refresh" content="0; url=${target}">`), `${f}: vangnet zonder JS`);
    assert.ok(h.includes(`<link rel="canonical" href="https://jaardle.com${target}">`) && h.includes('<meta name="robots" content="noindex">'), `${f}: niet zelf indexeren`);
    assert.ok(h.indexOf("location.replace") < h.indexOf('http-equiv="refresh"'), `${f}: eerst JS (houdt ?duel= vast), dan pas meta-refresh`);
  }
  assert.ok(!/\/duel\/</.test(read("sitemap.xml")), "/duel/ staat niet in de sitemap");
});

test("db/201 ↔ duel.js — revanche volgt 'één duel per tweetal', intrekken telt een uur mee: elke fout van duel_create heeft een eigen melding", { skip: !existsSync(join(dir, "..", "..", "jaardle-tools", "db", "201_duel_limits.sql")) }, () => {
  const sql = readFileSync(join(dir, "..", "..", "jaardle-tools", "db", "201_duel_limits.sql"), "utf8");
  for (const code of ["'incoming:%'", "'running'", "'too_many_open'", "'too_many_recent'"]) assert.ok(sql.includes(`raise exception ${code}`), `db/201 geeft ${code}`);
  // incoming eerst testen (/running/ en /too_many_open/ mogen hem niet wegvangen), de naam ook bij een revanche (nameOf)
  assert.match(SRC, /const nm = forName \|\| nameOf\(rematch\) \|\| "\?", inc = \/incoming:\/\.test\(r\.e\);/);
  assert.match(SRC, /inc \? T\.errIncoming\(nm\) : \/too_many_open\/\.test\(r\.e\) \? T\.errMax : \/too_many_recent\/\.test\(r\.e\) \? T\.errRecent\s*: \/running\/\.test\(r\.e\) \? T\.errRunning\(nm\)/);
  for (const lang of ["nl", "en", "de", "es", "pt"]) {
    const T = D.copy(lang);
    assert.ok(T.errIncoming("Mike").includes("Mike") && T.errRunning("Mike").includes("Mike"), lang);
    assert.ok(/3/.test(T.errRecent) && T.errRecent !== T.errMax, lang);
  }
});

test("duel.js — duelmodus 1900+ (db/202): ▾ naast de grote knop, pilletje, uitnodiging, gok-guard in game.js", () => {
  X.setHost(host());
  const T = D.copy("nl");
  // db/239: geen ▾-lijstje meer. 1900+ is een jarenkeuze in de strook (naast Alle jaren), geen vorm; een link heeft geen vormregel
  X.setPickTheme("");
  let h = X.dkHtml(T, { vorm: false });
  assert.equal(h, '<div class="dk"><div class="dk-row"><span class="bm-seg" role="radiogroup" aria-label="Welke jaren"><button type="button" class="bm-o" role="radio" data-act="dk" data-dk="t" data-v="" aria-checked="true">Alle jaren</button>' +
    '<button type="button" class="bm-o" role="radio" data-act="dk" data-dk="t" data-v="1900" aria-checked="false"><span class="bm-i" aria-hidden="true">📻</span>1900+</button></span></div></div>');
  X.setPickTheme("1900");
  h = X.dkHtml(T);
  assert.match(h, /^<div class="dk"><span class="bm-seg" role="radiogroup" aria-label="Kies een vorm">[^]*data-dk="m" data-v="k"[^]*⚡<\/span>Knock-out<\/button>[^]*data-dk="m" data-v="b"[^]*⚔️<\/span>Best of 5<\/button><\/span><div class="dk-row">/);
  assert.match(h, /data-dk="t" data-v="" aria-checked="false">Alle jaren[^]*data-dk="t" data-v="1900" aria-checked="true">/);
  assert.equal(X.pickTheme(), "1900");
  X.setPickTheme("onbekend"); assert.equal(X.pickTheme(), "", "een onbekend thema = alle jaren");
  for (const l of D.langs()) { const c = D.copy(l); assert.ok(c.allYears && c.yearsAria && c.makeLink, `${l}: teksten van de strook`); }
  // pilletje alleen bij een bekend thema (een oudere server stuurt geen theme)
  assert.equal(X.thHtml({ theme: "1900" }), `<span class="dl-th"><span aria-hidden="true">📻</span>1900+</span>`);
  assert.equal(X.thHtml({ theme: null }), "");
  assert.equal(X.thHtml({}), "");
  assert.equal(X.thHtml({ theme: "onbekend" }), "");
  // de uitnodiging: pilletje onder de titel en de eerste regel zegt over welke jaren het gaat
  const inv = { code: "AAAAAA", status: "open", me: null, can_accept: true, c_name: "Noor", deadline: new Date(Date.now() + 864e5).toISOString() };
  assert.match(X.popBody(T, { ...inv, theme: "1900" }), /Noor daagt je uit<\/h2><span class="dl-th">[^]*?<li><b>5 rondes<\/b> uit <b>1900 tot nu<\/b>/);
  assert.ok(!X.popBody(T, inv).includes("dl-th"));
  assert.match(X.popBody(T, inv), /<li><b>5 rondes<\/b>, van makkelijk naar moeilijk<\/li>/);
  for (const l of D.langs()) { const c = D.copy(l); assert.ok(c.eraPh(1900).startsWith("1900 – ") && c.inv1Era.includes("1900"), `${l}: 1900+-teksten`); }
  // game.js: een gok vóór state.duel.from wordt geweigerd, met de tekst in vijf talen
  // (de tekst staat in het lui geladen duel.js: game.js haalt hem op via window.Duel, met een terugval als duel.js er nog niet is)
  assert.match(GAME, /if \(state\?\.duel\?\.from && year < state\.duel\.from && !lines\.length\) lines\.push\(window\.Duel\?\.copy\?\.\(lang\)\?\.eraRefuse\?\.\(state\.duel\.from\) \|\| `📻 \$\{state\.duel\.from\}\+`\);/);
  for (const l of D.langs()) assert.match(D.copy(l).eraRefuse(1900), /^📻 .*1900/, `${l}: weigertekst`);
  // de server krijgt p_theme alleen bij een modus (zo blijft een gewoon duel werken tegen een server zonder db/202)
  assert.match(SRC, /\.\.\.\(theme && !rematch \? \{ p_theme: theme \} : \{\}\)/);
});

test("db/203 ↔ duel.js — hooguit 3 lopende duels per tweetal: uitdagen, revanche én een link aannemen; de melding noemt de naam", { skip: !existsSync(join(dir, "..", "..", "jaardle-tools", "db", "203_duel_pair3.sql")) }, () => {
  const sql = readFileSync(join(dir, "..", "..", "jaardle-tools", "db", "203_duel_pair3.sql"), "utf8");
  for (const fn of ["duel_create", "duel_accept", "duel_list"]) assert.match(sql, new RegExp(`FUNCTION public\\.${fn}\\(`), `db/203 raakt ${fn}`);
  assert.equal((sql.match(/\) >= 3 then\n\s+raise exception 'running';/g) || []).length, 2, "aanmaken en aannemen: running bij 3");
  assert.match(sql, /case when count\(\*\) >= 3 then \(array_agg\(x\.code order by x\.created_at desc\)\)\[1\] end/, "gezichtje pas bezig bij 3");
  // aannemen (Duels-scherm en pop-up) zegt waarom het niet lukt, met de naam van wie uitdaagde
  assert.match(SRC, /if \(\/running\/\.test\(r\.e\)\) listTop = `<p class="dl-msg duel-err">\$\{esc\(T\.errRunning\(\(d && d\.c_name\) \|\| "\?"\)\)\}<\/p>`;/);
  assert.match(SRC, /const full = \/running\/\.test\(r\.e\) && g\.ok && g\.v \? `<p class="duel-err">\$\{esc\(T\.errRunning\(g\.v\.c_name \|\| "\?"\)\)\}<\/p>` : "";/);
  for (const lang of ["nl", "en", "de", "es", "pt"]) assert.ok(/3/.test(D.copy(lang).errRunning("Mike")) && D.copy(lang).errRunning("Mike").includes("Mike"), lang);
});

// ── db/204: een duel-seintje toont rechts het gezichtje van de tegenstander (sw.js tekent het zelf, zonder netwerk) ──
function loadSw(canvas, env = {}) {
  const handlers = {}, shown = [], posted = [], closed = [];
  const tabs = (env.tabs || []).map((t) => ({ ...t, postMessage: (m) => posted.push(m) }));
  const self = {
    addEventListener: (t, f) => { handlers[t] = f; },
    registration: { showNotification: async (title, o) => { shown.push({ title, ...o }); },
      ...(env.endpoint ? { pushManager: { getSubscription: async () => ({ endpoint: env.endpoint }) } } : {}),
      getNotifications: async ({ tag }) => (env.open || []).filter((t) => t === tag).map((t) => ({ close: () => closed.push(t) })) },
    clients: { claim: async () => {}, matchAll: async () => tabs }, skipWaiting() {}, location: { origin: "https://jaardle.com" },
  };
  const ctx = vm.createContext({ self, String, Math, Promise, Uint8Array, setTimeout, btoa: (s) => Buffer.from(s, "binary").toString("base64"), ...(canvas ? { OffscreenCanvas: canvas } : {}) });
  vm.runInContext(readFileSync(join(dir, "..", "sw.js"), "utf8"), ctx);
  const push = async (payload) => {
    let p; handlers.push({ data: { json: () => payload, text: () => "" }, waitUntil: (x) => { p = x; } }); await p; return shown.at(-1);
  };
  return { ctx, push, shown, posted, closed };
}
function fakeCanvas(log) {
  return class { constructor(w, h) { log.size = [w, h]; }
    getContext() { return { set font(v) { log.font = v; }, set fillStyle(v) { (log.fills ||= []).push(v); }, beginPath() {}, arc() {}, fill() {},
      measureText: () => ({ actualBoundingBoxAscent: 70, actualBoundingBoxDescent: 0, actualBoundingBoxLeft: 40, actualBoundingBoxRight: 40 }),
      fillText(t, x, y) { log.text = t; log.at = [x, y]; } }; }
    async convertToBlob() { return { arrayBuffer: async () => new Uint8Array([137, 80, 78, 71]).buffer }; } };
}

test("sw.js (db/204) — duel-seintje met het gezichtje van de ander: zijn kleur, zijn flair of zijn beginletter; anders het gewone icoon", async () => {
  const SW = readFileSync(join(dir, "..", "sw.js"), "utf8");
  const { ctx } = loadSw();
  assert.deepEqual(plain(vm.runInContext("FACE_HUES", ctx)), FACE_HUES_GAME, "FACE_HUES in sw.js = game.js");
  for (const n of ["Geert", "Maarten", "Tosti Tim", "Jij", "é", ""]) assert.equal(ctx.faceHue(n), faceHueGame(n), n);
  // achtergrond = color-mix(in srgb, hsl(h 65% 52%) 38%, #2c2c2c) zoals .dl-av.hue in het donkere thema
  assert.equal(ctx.faceBg(8), "rgb(108,55,47)");   // hsl(8 65% 52%) = (212,74,53), × 0.38 + 44 × 0.62
  assert.equal(ctx.faceBg(190), "rgb(47,98,108)");   // hsl(190 65% 52%) = (53,186,212)

  // met flair: de emoji, gecentreerd, als data-URL (geen netwerk)
  let log = {};
  let n = await loadSw(fakeCanvas(log)).push({ title: "⚔️ Geert is begonnen", tag: "jaardle-duel-ABC", face: { n: "Geert", f: "🦕" } });
  assert.match(n.icon, /^data:image\/png;base64,/);
  assert.equal(log.text, "🦕"); assert.match(log.font, /Noto Color Emoji/);
  assert.deepEqual(log.size, [192, 192]); assert.deepEqual(log.at, [96, 131]);
  assert.equal(log.fills[0], ctx.faceBg(faceHueGame("Geert")), "achtergrond in de kleur van Geert");
  assert.equal(n.badge, "/badge-96.png"); assert.equal(n.tag, "jaardle-duel-ABC");
  // zonder flair: de beginletter, als hoofdletter (ook bij een naam die met een emoji of accent begint: het eerste teken)
  log = {};
  n = await loadSw(fakeCanvas(log)).push({ title: "x", face: { n: "élise", f: null } });
  assert.equal(log.text, "É"); assert.match(log.font, /^700 96px/);
  // het dagelijkse seintje, een browser zonder OffscreenCanvas of een tekenfout: het gewone icoon
  assert.equal((await loadSw(fakeCanvas({})).push({ title: "Daily" })).icon, "/favicon-192.png?v=2");
  assert.equal((await loadSw().push({ title: "x", face: { n: "Geert", f: "🦕" } })).icon, "/favicon-192.png?v=2");
  const broken = class { constructor() { throw new Error("nee"); } };
  const b = await loadSw(broken).push({ title: "x", tag: "jaardle-duel-ABC", face: { n: "Geert" } });
  assert.equal(b.icon, "/favicon-192.png?v=2"); assert.equal(b.title, "x");
  assert.ok(!/fetch\(|caches\./.test(SW), "sw.js haalt niets van het net en cachet niets");
});

test("duel.js — verversen bij kijken (18/11): het ⚔️ DUELS-logo, een tik op een lopend duel en terug in de app halen de lijst vers op", () => {
  for (const lang of ["nl", "en", "de", "es", "pt"]) assert.ok(D.copy(lang).refresh, `refresh in ${lang}`);
  assert.match(SRC, /<button type="button" class="dl-logo-btn" data-act="sync" title="\$\{esc\(T\.refresh\)\}">/, "het logo is een knop");
  assert.match(SRC, /if \(act === "sync"\) \{ gc\("duel-sync", "Duel: Duels logo tapped \(refresh\)"\); return syncList\(T, true\); \}/);
  assert.match(SRC, /if \(listSync \|\| \(!force && Date\.now\(\) - listAt < 4000\)\)/, "één tegelijk; zonder tik op het logo hooguit eens per 4 s");
  assert.match(SRC, /function applyList\(v\) \{\n    listAt = Date\.now\(\);/, "elke verse lijst telt (net geopend = al vers)");
  assert.match(SRC, /else \{ openWait\.add\(c\); syncCode = c; syncList\(T\); \}/, "openklappen van een lopend duel kijkt even vers");
  assert.match(SRC, /document\.visibilityState === "visible" && H && m && !m\.hidden\) syncList\(tx\(H\.lang\)\)/, "terug in de app alleen als het Duels-scherm open is");
  assert.match(SRC, /openWait\.has\(d\.code\) \|\| d\.code === focus\) && was\.get\(d\.code\) === "active" && d\.status === "done" && !d\.seen/, "net klaar en nog niet gezien → eindstand");
  assert.match(D.css, /\.dl-logo\.sync \.dl-logo-sw \{ animation: dl-clash/);
  assert.match(D.css, /prefers-reduced-motion: reduce\) \{ \.dl-logo\.sync \.dl-logo-sw \{ animation: none/);
});

test("sw.js (db/204) — geen systeemmelding voor een duel als Jaardle open en in beeld is (behalve bij Apple); 'klaar' vlak na een eerder seintje is stil", async () => {
  const FCM = "https://fcm.googleapis.com/fcm/send/x", APPLE = "https://web.push.apple.com/x";
  const duel = { title: "⚔️ Geert is klaar", tag: "jaardle-duel-ABC", face: { n: "Geert", f: null } };
  const inBeeld = [{ visibilityState: "visible", focused: true }];
  let sw = loadSw(null, { endpoint: FCM, tabs: inBeeld, open: ["jaardle-duel-ABC", "jaardle-daily"] });
  await sw.push(duel);
  assert.equal(sw.shown.length, 0, "in de app: geen melding");
  assert.deepEqual(plain(sw.posted), [{ jaardle: "duel-push", code: "ABC" }], "de pagina krijgt het door");
  assert.deepEqual(plain(sw.closed), ["jaardle-duel-ABC"], "een oude melding over dat duel gaat weg, andere niet");
  sw = loadSw(null, { endpoint: APPLE, tabs: inBeeld }); await sw.push(duel);
  assert.equal(sw.shown.length, 1, "Apple eist altijd een melding"); assert.equal(sw.posted.length, 0);
  sw = loadSw(null, { endpoint: FCM, tabs: [{ visibilityState: "visible", focused: false }, { visibilityState: "hidden", focused: false }] }); await sw.push(duel);
  assert.equal(sw.shown.length, 1, "Jaardle niet vooraan: gewoon de melding");
  sw = loadSw(null, { endpoint: FCM, tabs: inBeeld }); await sw.push({ title: "Daily", body: "x" });
  assert.equal(sw.shown.length, 1, "het dagelijkse seintje blijft altijd");
  // stil: vervangt zonder geluid of trilling
  sw = loadSw(null, { endpoint: FCM });
  const q = await sw.push({ ...duel, quiet: true });
  assert.equal(q.silent, true); assert.equal(q.renotify, false);
  const l = await sw.push(duel);
  assert.equal(l.silent, false); assert.equal(l.renotify, true);
  // de pagina: game.js luistert, duel.js ververst het Duels-scherm (met de eindstand als dat duel net klaar is) of het stipje
  assert.match(GAME, /if \(e\.data\?\.jaardle === "duel-push"\) loadDuel\(\)\.then\(\(D\) => D\.pushed\(duelHost\(\), e\.data\.code\)\)/);
  assert.match(SRC, /if \(m && !m\.hidden\) return syncList\(tx\(H\.lang\), true, code \|\| null\);\n    return checkNews\(H\);/);
  assert.match(SRC, /\(openWait\.has\(d\.code\) \|\| d\.code === focus\) && was\.get\(d\.code\) === "active"/);
});

test("duel.js — mix (19/11): logo bovenin een ronde = Duels-scherm, kaarten in de lijst zijn zelf de knop, uitslag van de ronde i.p.v. het gewone kopje", () => {
  const T = D.copy("nl");
  assert.match(SRC, /<button type="button" class="duel-title duel-home dl-logo" [^>]*>\$\{logoHtml\(T\)\}<\/button>/, "het ⚔️ DUELS-logo bovenin een ronde is een knop, met hetzelfde logo als de Duels-pagina");
  assert.match(SRC, /class="dl-logo-btn" data-act="sync" title="\$\{esc\(T\.refresh\)\}">\$\{logoHtml\(T\)\}<\/button>/, "… en de Duels-pagina gebruikt hetzelfde stukje");
  assert.ok(!/duelTitle/.test(SRC), "geen los ⚔️ DUEL-woord meer");
  assert.match(SRC, /if \(e\.target\.closest\("\.duel-home"\)\) \{ gc\("duel-home", "[^"]*"\); H\.switchMode\("daily"\); openList\(H, \{\}\); \}/, "… naar het Duels-scherm");
  assert.match(D.css, /#result\.dv-res #result-text \{ display: none; \}/, "het gewone kopje gaat weg zodra de uitslag van de ronde er staat");
  assert.match(SRC, /placeCard\(html, "jr-card"\);/);
  X.setHost(host());
  const later = new Date(Date.now() + 5e7).toISOString();
  const turn = { code: "TURN22", me: "o", status: "active", c_name: "Sanne", o_name: "Noor", mine: [100, 61], theirs: [95, 88], their_done: 5, deadline: later };
  const inc = { code: "INC333", me: null, status: "open", can_accept: true, c_name: "Lotte", deadline: later };
  const h = X.listBody(T, [inc, turn], "", null);
  assert.match(h, /<div class="dl-card turn" data-act="play" data-code="TURN22">/, "tik op het bord = Speel");
  assert.match(h, /<div class="dl-card inc" data-act="accept" data-code="INC333"><div class="vb"/, "tik op de uitdaging = Neem aan (met de twee kanten)");
  assert.match(h, /data-act="decline" data-code="INC333"/, "✕ blijft apart");
  assert.ok(!/data-q=/.test(h), "in de lijst geen vraag-tik op het bord");
  assert.match(SRC, /const card = b\.closest\?\.\("\.dl-card"\) \|\| b, btn = /, "aannemen vanaf de kaart: de knop erin, niet twee keer");
  for (const l of ["nl", "en", "de", "es", "pt"]) {
    const t = D.copy(l);
    assert.ok(t.rWin(3).includes("3") && t.rLoss(3, "Xq").includes("Xq") && t.rTie(3).includes("3") && t.barSub("Xq", "97", 3).includes("97"), l);
    assert.ok(t.bar && t.yet && t.itWas && t.decider && t.toDuels && t.fiveR, l);
  }
});

test("duel.js — het groene vak na het uitdagen kun je wegklikken (19/11): ✕ rechtsboven, weg = alleen het vak", () => {
  assert.match(SRC, /const sentX = \(T\) => `<button type="button" class="dl-x" data-act="sent-x" aria-label="\$\{esc\(T\.close\)\}"/);
  // 11/12 (⚔️🎲 db/288): ook het vak na klaarzetten, na een 🎲-revanche en het account-haakje: élk groen vak begint met het ✕
  const boxes = [...SRC.matchAll(/<div class="dl-sent(?: [^"]*)?"[^>]*>(.{0,20})/g)].map((m) => m[1]);
  assert.ok(boxes.length >= 5, `alle groene vakken gevonden (${boxes.length})`);
  for (const b of boxes) assert.ok(b.startsWith("${sentX(T)}"), `een groen vak zonder ✕: ${b}`);
  assert.match(SRC, /if \(act === "sent-x"\) \{ listTop = ""; return renderList\(T, null\); \}/, "weg = alleen het vak, de uitdaging blijft");
  assert.match(D.css, /\.dl-sent > \.dl-x \{ position: absolute;/);
});

// ── ⚔️ Duel-geluid (19/11): standaard uit, vinkje in ⚙️, reist mee (db/205) ──
function fakeAudio() {
  const log = { nodes: 0, errs: [], src: [] };
  const param = (name) => {
    let last = -Infinity;
    const chk = (v, t, exp) => {
      if (!Number.isFinite(v) || !Number.isFinite(t) || t < 0) log.errs.push(`${name}: ${v}@${t}`);
      if (exp && !(v > 0)) log.errs.push(`${name}: exponentieel naar ${v} (gooit in een browser)`);
      if (t < last - 1e-9) log.errs.push(`${name}: tijd terug (${t} < ${last})`);
      last = t;
    };
    return { value: 1, setValueAtTime: (v, t) => chk(v, t, false), linearRampToValueAtTime: (v, t) => chk(v, t, false),
      exponentialRampToValueAtTime: (v, t) => chk(v, t, true), setTargetAtTime: (v, t, c) => { if (!(t >= 0 && c > 0)) log.errs.push(`${name}: setTarget`); } };
  };
  const node = (x = {}) => { log.nodes++; return { connect() {}, disconnect() {}, ...x }; };
  const source = (kind, x) => { const r = { kind }; log.src.push(r); return node({ ...x, start: (t, off = 0) => Object.assign(r, { t, off }), stop: (t) => { r.end = t; } }); };
  class Ctx {
    constructor() { this.currentTime = 10; this.sampleRate = 8000; this.state = "running"; this.destination = node(); }
    createGain() { return node({ gain: param("gain") }); }
    createDynamicsCompressor() { return node({ threshold: param("thr"), knee: param("knee"), ratio: param("ratio"), attack: param("att"), release: param("rel") }); }
    createBuffer(ch, n, rate) { const d = new Float32Array(n); return { duration: n / rate, getChannelData: () => d }; }
    createBufferSource() { return source("noise", { buffer: null }); }
    createOscillator() { return source("osc", { frequency: param("osc-f"), detune: param("det") }); }
    createBiquadFilter() { return node({ type: "", Q: param("Q"), frequency: param("filter-f") }); }
    createStereoPanner() { return node({ pan: param("pan") }); }
    resume() { return Promise.resolve(); }
    suspend() { return Promise.resolve(); }
  }
  return { Ctx, log };
}
function loadDuelAudio(on) {
  const A = fakeAudio(), win = { AudioContext: A.Ctx, addEventListener() {} };
  const doc = { hidden: false, head: { appendChild() {} }, getElementById: () => null, querySelector: () => null, createElement: () => ({ setAttribute() {}, textContent: "" }) };
  const localStorage = { getItem: (k) => (k === "jaardle:duelsfx" ? (on === null ? null : on ? "1" : "0") : null) };
  vm.runInContext(SRC, vm.createContext({ window: win, document: doc, localStorage, performance: { now: () => 0 }, Float32Array, String, Object, Array, Math, Date, Number, JSON, Intl, Set, Map, URL,
    encodeURIComponent, setTimeout: () => 0, clearTimeout: () => {} }));
  return { D: win.Duel, log: A.log };
}

test("duel.js — duel-geluid: standaard aan (21/11), Web Audio zonder bestanden, op de tijden van de opening", () => {
  const off = loadDuelAudio(false);
  off.D.sfxTest();
  assert.equal(off.log.nodes, 0, "zelf uitgezet (\"0\"): geen AudioContext, geen geluid");
  assert.match(SRC, /const sfxOn = \(\) => \{ try \{ return localStorage\.getItem\(SFX_KEY\) !== "0"; \} catch \(e\) \{ return false; \} \};/, "alleen een expliciete 0 zet hem uit");
  const fresh = loadDuelAudio(null);
  fresh.D.sfxTest();
  assert.ok(fresh.log.nodes > 0, "nooit gekozen (leeg): geluid aan");
  assert.ok(!/new Audio\(|\.ogg|\.wav/.test(SRC), "geen <audio>, geen ogg/wav");
  // 21/11: drie opnames (/sfx/*.mp3), pas geladen als het geluid wakker wordt; tot dan (en in deze test: geen fetch) de synth
  assert.match(SRC, /const SMP = \{ "duel-hit": [\d.]+, "ko-tick": [\d.]+, "ko-bam": [\d.]+ \};/);
  assert.match(SRC, /Object\.assign\(AU, \{ x, out, noise: nb \}\);\n\s+auLoad\(x\);/, "laden bij het wakker worden, niet bij het laden van duel.js");
  assert.match(SRC, /window\.fetch\(`\/sfx\/\$\{n\}\.mp3/);

  const { D: DA, log } = loadDuelAudio(true);
  DA.sfxTest();
  assert.ok(log.src.length > 0, "met vinkje: de botsing klinkt");
  const XA = DA._, bus = { connect() {}, disconnect() {}, gain: { setTargetAtTime() {} } };
  assert.deepEqual(plain(Object.keys(XA.SFX).sort()), ["bandIn", "bandOut", "hit", "in", "mus", "out", "skip", "still"]);
  for (const k of Object.keys(XA.SFX)) XA.SFX[k](bus, 0);
  assert.deepEqual(plain(log.errs), [], "geen ramp naar 0, geen tijd terug, geen NaN");
  for (const r of log.src) {
    assert.ok(r.t >= 10 && r.end > r.t, `${r.kind}: start en stop kloppen`);
    if (r.kind === "noise") assert.ok(r.off + (r.end - r.t) <= 2, "de ruis past in de buffer van 2 s");
    assert.ok(r.end - 10 < 2.5, "alles is binnen 2,5 s uitgeklonken");
  }
  // "in" eindigt op de botsing (INTRO_MS.hit), en "hit" begint daar
  log.src.length = 0;
  XA.SFX.in(bus);
  const hit = XA.INTRO_MS.hit / 1000;
  assert.ok(log.src.every((r) => Math.abs(r.end - (10 + hit + 0.02)) < 1e-6), "de zwiepen lopen tot de botsing");
  log.src.length = 0;
  XA.SFX.hit(bus, hit);
  assert.ok(log.src.every((r) => r.t >= 10 + hit - 1e-9) && log.src.some((r) => Math.abs(r.t - (10 + hit)) < 1e-9), "de klang valt op de botsing");
});

test("duel.js — duel-geluid in de opening: één bus per opening, wegschuiven klinkt, overslaan/weghalen dempt", () => {
  assert.equal((SRC.match(/const bus = sfxBus\(\);/g) || []).length, 1);
  assert.match(SRC, /if \(still\) sfx\(bus, "still"\);\n\s+else if \(short\) sfx\(bus, "bandIn"\);\n\s+else \{ sfx\(bus, "in"\); sfx\(bus, "hit", HIT \/ 1000\); \}/);
  assert.match(SRC, /if \(fast\) \{ sfxHush\(bus\); sfx\(sfxBus\(\), "skip"\); \}/);
  assert.match(SRC, /else if \(!still\) sfx\(bus, short \? "bandOut" : "out"\);/);
  assert.match(SRC, /kill\(\) \{ gone = true; off\(\); sfxHush\(bus, 0\.01\); el\.remove\(\); \}/);
  assert.match(SRC, /if \(!sfxOn\(\) \|\| document\.hidden\) return null;/, "uit of tabblad op de achtergrond: stil");
  assert.match(SRC, /if \(x\.state !== "running"\) setTimeout\(\(\) => \{ if \(x\.state !== "running"\) try \{ bus\.disconnect\(\); \} catch \(e\) \{\} \}, 300\);/, "niet wakker zonder tik: geen uitgestelde salvo");
  assert.match(SRC, /for \(const ev of \["pointerup", "touchend", "click", "keydown"\]\) window\.addEventListener\?\.\(ev,/, "een tik maakt het geluid wakker (iOS)");
});

test("game.js — ⚔️ Duel-geluid in ⚙️: vinkje bij de andere, standaard aan (21/11), reist mee als duelsfx (db/205)", () => {
  assert.match(TPL, /data-action="duel-push" data-i18n="menu_duel_push" hidden>\{\{i18n:menu_duel_push\}\}<\/button>\n\s+<!--[^\n]*-->\n\s+<button class="menu-item" role="menuitemcheckbox" aria-checked="false" data-action="duel-sfx" data-i18n="menu_duel_sfx" hidden>\{\{i18n:menu_duel_sfx\}\}<\/button>/);
  assert.equal((GAME.match(/menu_duel_sfx: "⚔️ /g) || []).length, 5, "vijf talen");
  assert.match(GAME, /const DUEL_SFX_KEY = "jaardle:duelsfx";/);
  assert.ok(SRC.includes('const SFX_KEY = "jaardle:duelsfx";'), "dezelfde sleutel in duel.js");
  assert.match(GAME, /function duelSfxOn\(\) \{ try \{ return localStorage\.getItem\(DUEL_SFX_KEY\) !== "0"; \}/, "leeg = aan (21/11)");
  assert.match(GAME, /prefChanged\("duelsfx", !!on\);/);
  assert.match(GAME, /duelsfx: \{ get: \(\) => \{ const v = lsGet\(DUEL_SFX_KEY\); return v == null \? undefined : v === "1"; \},/);
  assert.match(GAME, /if \(action === "duel-sfx"\) \{/);
  assert.match(GAME, /if \(on\) \{ if \(window\.Duel\) window\.Duel\.sfxTest\?\.\(\); else loadDuel\(\)/, "aanzetten = één keer de botsing, binnen de tik");
  assert.match(GAME, /syncDuelSfxUi\(\);\s+\/\/ ⚔️ Duel-geluid/, "renderMenu zet hem goed");
  for (const p of ["duel-sfx-on", "duel-sfx-off"]) assert.ok(GAME.includes(`"${p}"`), `meetpunt ${p}`);
});

test("duel.js — ⚔️ Duel-geluid ook als knop naast de ? op de Duels-pagina: hetzelfde vinkje", () => {
  assert.match(SRC, /`<div class="dl-tools"><button type="button" class="dl-snd-btn" data-act="sfx" aria-pressed="false">\$\{SND\}<\/button><\/div>`;\n\s+nav\.appendChild\(k\);/, "rechts in de kop van de Duels-pagina (het ? staat sinds 21/11 onderaan)");
  assert.match(SRC, /const sb = kop\.querySelector\("\.dl-snd-btn"\);\n\s+sndSet\(sb, T\);/, "stand bij het openen");
  assert.match(SRC, /if \(act === "sfx"\) return toggleSfx\(b\);/);
  assert.match(SRC, /function toggleSfx\(b\) \{[^]*?const n = \[2, 0, 1\]\[sndState\(\)\];[^]*?if \(H\?\.setSnd\) H\.setSnd\(n\);[^]*?if \(n === 2\) musTest\(\); else if \(n\) sfxTest\(\);/, "21/11: drie standen; game.js bewaart ze; aan = meteen de klang, op alles de drie noten");
  assert.match(D.css, /\.dl-snd-btn\[aria-pressed="true"\] \.on \{ display: inline; \}/);
  assert.match(D.css, /\.dl-snd-btn \{ appearance: none; display: grid; place-items: center; width: 1\.95rem; height: 1\.95rem;/, "🔈 overal even groot als het poppetje (23/11): kop, ronde en knock-out");
  assert.match(GAME, /setSfx: setDuelSfx,/);
  assert.match(GAME, /function syncDuelSfxUi\(\) \{[^}]*?if \(window\.Duel\?\.sndSync\) window\.Duel\.sndSync\(\);\n\s+else document\.querySelectorAll\("\.dl-snd-btn"\)\.forEach\(\(b\) => b\.setAttribute\("aria-pressed", String\(duelSfxOn\(\)\)\)\);\n\s+const item =/, "vinkje in ⚙️ verandert → elke knop ook (vóór de vroege return)");
});

test("duel.js + ko.js — 🔈 ook in de kop van een ronde (20/11: altijd kunnen indrukken, ook in een duel)", () => {
  const KO = readFileSync(new URL("../ko.js", import.meta.url), "utf8");
  assert.match(SRC, /top\.innerHTML = `<div class="duel-left"><button type="button" class="duel-exit"[^`]*<\/button>\$\{sndHtml\(T\)\}<\/div>[^]*?`;\n\s+armSnd\(top\);/, "gewone ronde: links naast het Jaardle-icoontje");
  assert.match(KO, /top\.innerHTML = `<div class="duel-left"><button type="button" class="duel-exit"[^`]*<\/button>\$\{K\.sndHtml\(dt\)\}<\/div>`[^]*?`;\n\s+K\.setHost\(H\); K\.armSnd\(top\);/, "⚡ Knock-out: dezelfde knop");
  assert.match(D.css, /\.duel-left \{ justify-self: start; display: flex;/);
  assert.match(SRC, /kit: \{[^}]*\bsndHtml, armSnd\b/);
  assert.match(SRC, /b\.onmousedown = \(e\) => e\.preventDefault\(\);/, "muisklik laat de focus in het jaartal-vak");
  assert.match(SRC, /b\.onclick = \(\) => toggleSfx\(b\);/, "eigen klik: niet dubbel via de luisteraars van de kop");
});

test("duel.js (db/215) — knock-outs terugzien: onder Jouw stand in hun eigen vorm (22/11), kaartje met het verloop via ko.js", async () => {
  const T = D.copy("nl"), now = new Date().toISOString(), earlier = new Date(Date.now() - 3600e3).toISOString();
  const calls = [];
  const K = { lifeHtml: (h, g) => `<div class="ko-life">${g.code}</div>`, review: (h, g) => calls.push(["review", g.code]), invite: (h, k, n) => calls.push(["invite", k, n]) };
  X.setHost(host({ loggedIn: true, myName: () => "Noor", ko: () => Promise.resolve(K) }));
  const duel = { code: "AAAAAA", status: "done", seen: true, opp: "kb", me: "c", c_name: "Noor", o_name: "Bram", finished_at: earlier, mine: [95, 100, 92, 90, 63], theirs: [100, 95, 100, 82, 76] };
  const ko = { code: "KWIN01", state: "done", me: "a", opp: "kb", opp_name: "Bram", opp_flair: null, hp: 40, opp_hp: 0, hp_max: 150, winner: "me", finished_at: now,
    mine: [90, 80, 70, 60, 50], theirs: [40, 30, 20, 10, 0], my_years: [], their_years: [], my_hints: [], their_hints: [], answers: [] };
  const quit = { ...ko, code: "KQUIT1", winner: "opp", hp: 120, opp_hp: 90, mine: [50, 50], theirs: [60, 60], finished_at: earlier };
  X.applyList({ items: [duel], h2h: { kb: { w: 0, l: 1, n: 1, rw: 2, rl: 3, a: 440, b: 453, kw: 1, kl: 1, kn: 2 }, kz: { kw: 1, kl: 0, kn: 1 } }, targets: [], ko: [ko, quit, { ...ko, code: "KLIVE1", state: "live" }] });
  assert.deepEqual(plain(X.listKo().map((d) => d.code)), ["KWIN01", "KQUIT1"], "alleen afgelopen knock-outs");
  // de stand: 0–1 in gewone duels + 1–1 in knock-outs = 1–2; boven: gewonnen 1+1 (kz alleen knock-outs), verloren 1+1
  assert.deepEqual(plain(X.recOf("kb")), [1, 2]);
  assert.deepEqual(plain(X.recOf("kz")), [1, 0], "een tegenstander met alleen knock-outs");
  const h = X.listBody(T, [duel], "", null);
  // Jouw stand (22/11): Best of 5 0–1 (server), Knock-out 1–1 + 1–0 = 2–1 in 3; open op de vorm van je laatste duel (de knock-out)
  assert.match(h, /class="ms-card b" data-act="stand" data-mode="b" aria-pressed="false">[^]*<span class="w">0<\/span><span class="dash">–<\/span><span class="l">1<\/span><\/span><span class="ms-sub">1 gespeeld · 0% gewonnen/);
  assert.match(h, /class="ms-card k" data-act="stand" data-mode="k" aria-pressed="true">[^]*<span class="w">2<\/span><span class="dash">–<\/span><span class="l">1<\/span><\/span><span class="ms-sub">3 gespeeld · 67% gewonnen/);
  assert.ok(!h.includes("dl-stats"), "geen gemengde stand bovenaan meer");
  assert.match(h, /<b>Bram<\/b><small>Vandaag: gewonnen · ronde 5<\/small>/, "alleen de knock-outs");
  assert.match(h, /<b>1–1<\/b>/, "de stand tegen Bram in knock-outs");
  // openklappen: het kaartje van de knock-out, de eigen cijfers, alleen knock-outs in het lijstje, revanche met het icoon van de vorm
  X.setGrp("kb");
  const o = X.listBody(T, [duel], "", null);
  assert.match(o, /class="duel-card dl-ko"[^]*· ⚡ Knock-out<\/b><span class="duel-r">5 rondes<\/span>[^]*data-act="koend" data-code="KWIN01"/);
  assert.match(o, /data-ko-life="KWIN01"[^]*Jij wint, K\.O\. in ronde 5/);
  assert.match(o, /<span class="mid"><b>1–1<\/b><small>2 knock-outs<\/small>/);
  assert.match(o, /<span>Snelste K\.O\. <b>ronde 5<\/b><\/span><span>Gemiddeld <b>3,5 rondes<\/b><\/span>/, "snelste K.O. (niet opgegeven) en gemiddeld aantal rondes");
  assert.ok(!/Rondes <b>|ko-mk|⚡ Knock-outs/.test(o), "geen cijfers of merkjes van de andere vorm");
  assert.match(o, /Vandaag<\/span><span class="dl-res w">gewonnen · ronde 5[^]*verloren · ronde 2/);
  assert.match(o, /data-act="korev" data-k="kb" data-name="Bram">⚡ Revanche/);
  // Best of 5: alleen het gewone duel
  X.setStand("b");
  const b5 = X.listBody(T, [duel], "", null);
  assert.match(b5, /<b>Bram<\/b><small>Vandaag: verloren 2–3<\/small>[^]*<b>0–1<\/b>/);
  assert.match(b5, /data-act="rematch" data-code="AAAAAA"><span class="duel-ico" aria-hidden="true">⚔️<\/span> Revanche/);
  assert.ok(!b5.includes("KWIN01"), "geen knock-outs bij Best of 5");
  X.setStand(null);
  assert.match(X.koCardHtml(T, X.listKo()[1], "Bram"), /Je stopte/, "opgegeven");
  // het verloop komt van ko.js (lui), in de lege houder
  const box = { dataset: { koLife: "KWIN01" }, isConnected: true, innerHTML: "" };
  X.fillKo({ querySelectorAll: () => [box] });
  await new Promise((r) => setImmediate(r));
  assert.equal(box.innerHTML, '<div class="ko-life">KWIN01</div>');
  // 🏁› = het eindscherm (ko.js review), ⚡ Revanche = een live uitnodiging
  const click = (ds) => X.onListClick({ target: { closest: () => ({ dataset: ds }) } });
  click({ act: "koend", code: "KWIN01" }); click({ act: "korev", k: "kb", name: "Bram" });
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(plain(calls), [["review", "KWIN01"], ["invite", "kb", "Bram"]]);
  // geen knock-outs van de server (oude server, anoniem): niets anders dan eerst
  X.applyList({ items: [duel], h2h: { kb: { w: 0, l: 1, n: 1 } }, targets: [] });
  assert.equal(X.listKo().length, 0);
  assert.deepEqual(plain(X.recOf("kb")), [0, 1]);
  X.setGrp(null);
});

test("duel.js — Jouw stand per vorm (22/11): twee kaarten als schakelaar, onthouden, bot met labeltje, een lege vorm, iconen", () => {
  const T = D.copy("nl"), now = new Date().toISOString(), earlier = new Date(Date.now() - 3600e3).toISOString();
  X.setHost(host({ loggedIn: true, myName: () => "Noor" }));
  X.setStand(null);
  const duel = { code: "AAAAAA", status: "done", seen: true, opp: "kb", me: "c", c_name: "Noor", o_name: "Bram", finished_at: now, mine: [95, 100, 92, 90, 63], theirs: [100, 95, 100, 82, 76] };
  const bot = { code: "KBOT01", state: "done", me: "a", opp: "kr", opp_name: "Robo", opp_flair: "🤖", hp: 300, opp_hp: 0, winner: "me", finished_at: earlier,
    mine: [1, 2, 3], theirs: [0, 0, 0], bot: "robo", my_years: [], their_years: [], my_hints: [], their_hints: [], answers: [] };
  X.applyList({ items: [duel], h2h: { kb: { w: 0, l: 1, n: 1 }, kr: { kw: 1, kl: 0, kn: 1 } }, targets: [], ko: [bot],
    bots: [{ key: "robo", k: "kr", name: "Robo", flair: "🤖", elo: 1500, w: 1, l: 0 }] });
  // zonder keuze: de vorm van je laatst afgelopen duel (het gewone duel van zojuist)
  assert.equal(X.standMode([duel]), "b");
  let h = X.listBody(T, [duel], "", null);
  assert.match(h, /<h3 class="dl-h"><button type="button" class="dl-hb" data-act="sec" data-sec="done" aria-expanded="true">Jouw stand/);
  assert.match(h, /aria-pressed="true"><svg class="ms-ico" viewBox="0 0 512 512"[^]*?<\/svg><span class="ms-name">Best of 5<\/span>/);
  assert.match(h, /class="ms-card k none" data-act="stand" data-mode="k" aria-pressed="false">[^]*nog niet gespeeld<\/span><span class="ms-sub">live, tegen een vriend of bot/, "alleen tegen een bot: telt niet mee");
  assert.ok(!h.slice(h.indexOf('data-sec="done"')).includes("Robo"), "Best of 5: geen knock-outs in de lijst");   // (bovenaan staat Robo wel klaar: de bot-kaart)
  // tik op de kaart Knock-out: onthouden; alleen knock-outs, de bot met een labeltje, Bram (alleen Best of 5) klapt dicht
  X.setGrp("kb");
  X.onListClick({ target: { closest: () => ({ dataset: { act: "stand", mode: "k" } }) } });
  assert.equal(X.standMode([duel]), "k");
  h = X.listBody(T, [duel], "", null);
  assert.match(h, /<b>Robo<span class="ms-bot">bot<\/span><\/b><small>Vandaag: gewonnen · ronde 3<\/small>/);
  assert.ok(!h.includes("<b>Bram</b>"), "Knock-out: geen gewone duels");
  assert.ok(!/class="dl-item open"/.test(h), "de opengeklapte tegenstander had geen knock-outs: dicht");
  // een vorm zonder potjes: één regel; een ongeziene uitslag gaat voor (die moet je kunnen onthullen)
  X.applyList({ items: [duel], h2h: { kb: { w: 0, l: 1, n: 1 } }, targets: [] });
  assert.match(X.listBody(T, [duel], "", null), /<p class="ms-empty">Nog geen knock-outs\. Daag een vriend die online is live uit, of speel er een tegen een bot\.<\/p>/);
  assert.equal(X.standMode([{ ...duel, seen: false }]), "b");
  X.setStand(null);
  // de iconen alleen groot op de kaarten; klein (menu) blijft het ⚔️ (22/11: "die kleine KO zijn niet mooi")
  assert.match(X.dkHtml(T), /<span class="bm-i" aria-hidden="true">⚔️<\/span>Best of 5<\/button>/, "db/239: Best of 5 in de strook");
  assert.ok(!/class="dm-i"|class="dm-mo"/.test(SRC), "geen kleine iconen meer");
  assert.match(X.dmIco("k"), /fill="#d9433f"[^]*<rect x="62" y="233" width="116" height="46" rx="4" fill="#fff"\/><\/svg>$/, "knock-out: de levensbalk bijna op");
  assert.match(X.dmIco("b"), /fill="#e8794a"[^]*<rect x="44" y="215" width="72" height="82" rx="16"\/>[^]*stroke-width="8"\/><\/g><\/svg>$/, "best of 5: drie volle en twee open blokjes");
  // de keuze blijft bewaard (localStorage) en een tik meet de vorm (GoatCounter)
  assert.match(SRC, /if \(act === "stand"\) \{[^]*?standPick = m; standFocus = null; showAll = false;\n\s+try \{ localStorage\.setItem\("jaardle:duelStand", m\); \}[^]*?gc\(`duel-stand-\$\{m\}`/);
  assert.match(SRC, /let standPick = null, standFocus = null; try \{ standPick = localStorage\.getItem\("jaardle:duelStand"\); \}/);
  for (const l of D.langs()) {
    const c = D.copy(l);
    assert.ok(!/^Normal/.test(c.turnBtn) && c.koNone && c.bo5None && c.notYet && c.koNotYetSub, l);
    assert.match(c.playedPct(19, 53), /19[^]*53%/, l);
  }
  X.applyList({ items: [], h2h: {}, targets: [] });
  X.setGrp(null);
});

test("duel.js — 🤖 bots (db/218): één gezichtje vooraan (ook zonder account en in de lege staat), de pop-up met drie, je stand bovenaan alleen tegen mensen", () => {
  const T = D.copy("nl");
  const BOTS = [{ key: "pip", k: "kp", name: "Pip", flair: "🐣", elo: 1100, w: 3, l: 0 }, { key: "robo", k: "kr", name: "Robo", flair: "🤖", elo: 1500, w: 1, l: 2 },
                { key: "prof", k: "kf", name: "Prof", flair: "🧠", elo: 1800, w: 0, l: 0 }];
  X.setHost(host({ loggedIn: true, myName: () => "Noor", faceHue: () => 330, flairHtml: (f) => `<i>${f}</i>`, myRating: () => 1560 }));
  X.applyList({ items: [], h2h: { kb: { w: 4, l: 2, n: 6 }, kr: { kw: 1, kl: 2, kn: 3 } }, targets: [{ k: "kb", name: "Bram", flair: null, team: true, busy: null }], bots: BOTS });
  let h = X.pickHtml(T, "<NEW>");
  assert.match(h, /<div class="dl-faces"><button type="button" class="dl-face bot" data-act="bots" aria-haspopup="dialog"><span class="dl-av on fl" aria-hidden="true"><i>🤖<\/i><\/span><b>Bots<\/b><small class="up">4–2<\/small><\/button><button type="button" class="dl-face" data-face="kb"/,
    "de bots vooraan, met je stand tegen alle bots samen (3–0 + 1–2)");
  // zonder vrienden en zonder account: alleen de bot, boven de grote knop
  X.applyList({ items: [], h2h: {}, targets: [], bots: BOTS });
  assert.match(X.pickHtml(T, "<NEW>"), /Daag iemand uit<\/h3><div class="dl-pick"><div class="dl-faces"><button type="button" class="dl-face bot"[^]*<\/div><NEW><\/div>/);
  X.setHost(host({ loggedIn: false, faceHue: () => 330 }));
  X.applyList({ items: [], h2h: {}, targets: [], bots: BOTS.map((b) => ({ ...b, w: 0, l: 0 })) });
  assert.match(X.pickHtml(T, "<NEW>"), /class="dl-face bot"[^]*<small class="new">nieuw<\/small>/, "anoniem: de bot staat er ook");
  // lege staat (22/11): Jij vs ?, de stappen en de knop; daaronder Wacht met de bot die klaarstaat (zijn "onder de challenge a friend,
  // bij waiting"); het 🤖-gezichtje staat er dan niet meer
  const hero = X.listBody(T, [], "", null);
  assert.match(hero, /^<div class="dl-hero"><div class="vb"[^]*<h3>Daag een vriend uit voor een duel<\/h3>[^]*class="dl-new" data-act="pick"[^]*<\/button><\/div><h3 class="dl-h"><button type="button" class="dl-hb" data-act="sec" data-sec="wait" aria-expanded="true">Wacht<span class="dl-hc"[^]*<\/h3><div class="dl-card inc bot" data-act="botgo" data-bot="pip"><div class="vb"[^]*<b>Pip daagt je uit<\/b><span class="bm-mini">[^]*<span class="bm-n">Knock-out<\/span><\/span><br><i>„Ik ben net uit het ei\. Ik lees alles twee keer\.”<\/i><\/small><button type="button" class="dl-go" data-act="botgo" data-bot="pip">Speel<\/button><\/div><\/div>$/, "lege staat: vriendendeel, dan Wacht met Pip");
  assert.ok(!hero.includes("bot-only"), "lege staat: geen 🤖-gezichtje");
  // geen bots van de server (oude server): alles zoals het was
  X.applyList({ items: [], h2h: {}, targets: [] });
  assert.equal(X.pickHtml(T, "<NEW>"), "<NEW>");
  assert.match(X.listBody(T, [], "", null), /^<div class="dl-hero"><div class="vb"/, "zonder bots: Jij vs ? zoals eerst");
  assert.equal(X.readyBot(), null);
  // een regel in de pop-up: niveau + rating, zijn zin (db/226), je stand, "≈ jij", de groene rand als je hem ooit versloeg; als volgende bot
  // op het eindscherm zonder stand
  X.setHost(host({ loggedIn: true, faceHue: () => 330, flairHtml: (f) => `<i>${f}</i>` }));
  assert.match(X.botOptHtml(T, BOTS[1], 1, { you: true }), /data-bot="robo"><span class="dl-av won fl hue" style="--h:330" aria-hidden="true"><i>🤖<\/i><\/span><span class="bo-t"><b>Robo <span class="bo-you">≈ jij<\/span><\/b><small>Gemiddeld · 1500<\/small><span class="bo-say">„Elke gok in precies 10 seconden\. Biep\.”<\/span><\/span><span class="bo-rec down">1–2<\/span><\/button>/);
  const pf = X.botOptHtml(T, BOTS[2], 2, { next: true, attrs: 'data-ko="bot"' });
  assert.match(pf, /data-bot="prof" data-ko="bot">[^]*<small>Volgende: Sterk · 1800<\/small><span class="bo-say">„Vraag me alles over de Romeinen\. Popmuziek\? Nooit van gehoord\.”<\/span><\/span><\/button>/);
  assert.ok(!/dl-av won/.test(pf), "nog nooit verslagen: geen groene rand");
  assert.ok(!/bo-say/.test(X.botOptHtml(T, { key: "nieuw", k: "kn", name: "Nieuw", flair: "🦊", elo: 2000, w: 0, l: 0 }, 3)), "een bot zonder zin: geen lege regel");
  // de vaste bots hebben hun zin in duel.js; een tijdelijke bot (db/244) in zijn pakket /bot-<key>.js (zie tests/bots.test.mjs)
  for (const l of D.langs()) { const c = D.copy(l); for (const k of Object.keys(c).filter((x) => /^say[a-z0-9]+$/.test(x)).map((x) => x.slice(3))) assert.ok(c["say" + k] && c.botQ(c["say" + k]).length > c["say" + k].length, `${l}: zin van ${k}`);
    for (const k of ["pip", "robo", "prof"]) assert.ok(c["say" + k], `${l}: zin van ${k}`); }
  // je stand bovenaan telt de bots niet mee
  const done = { code: "AAAAAA", status: "done", seen: true, opp: "kb", me: "c", c_name: "Noor", o_name: "Bram", finished_at: new Date().toISOString(), mine: [9, 9, 9, 9, 9], theirs: [1, 1, 1, 1, 1] };
  X.applyList({ items: [done], h2h: { kb: { w: 4, l: 2, n: 6 }, kr: { kw: 5, kl: 7, kn: 12 } }, targets: [], bots: BOTS });
  const bh = X.listBody(T, [done], "", null);
  assert.match(bh, /class="ms-card b"[^]*<span class="w">4<\/span><span class="dash">–<\/span><span class="l">2<\/span>/, "Best of 5 van de server");
  assert.match(bh, /class="ms-card k none"[^]*nog niet gespeeld/, "knock-outs tegen een bot tellen niet mee op de kaart (alleen tegen mensen)");
  for (const l of D.langs()) { const c = D.copy(l); assert.equal(c.botLvl.split("|").length, 3, l); assert.ok(c.botsH && c.botsNote && c.botYou && c.botNext && c.botsFace && c.botsAny && c.botsNoteB && c.errBotCool, l); }
  assert.match(GAME, /myRating: \(\) => \(auth\.user && Number\.isFinite\(auth\.rating\) \? Math\.round\(auth\.rating\) : null\)/);
  X.applyList({ items: [], h2h: {}, targets: [] });
});

test("style.css — één kop Jaardle ↔ Duels (21/11): deur, tabs naar hun woord, poppetje zonder account, schuifovergang", () => {
  const CSS = readFileSync(join(dir, "..", "style.css"), "utf8");
  assert.match(CSS, /\.kop-door \.kd-logo \{ display: block; width: 28px; height: 28px; border-radius: 7px; \}/, "even groot als het Jaardle-icoontje op Duels");
  assert.match(CSS, /\.kop-door\.has-new::after \{/, "het stipje op de deur");
  // 23/11: geen tabs met woorden meer (die liepen op 360 px in DE/ES naar twee regels), maar de schakelaar 📅|🎲 en het logo
  assert.match(CSS, /\.mode-seg \{ flex: none;[^}]*border-radius: 999px; background: var\(--seg-track\); \}/, "één pil in het grijs van de kop, zonder gekleurde rand (23/11, zijn \"het past gewoon niet\")");
  assert.ok(!/\.mode-seg \{[^}]*var\(--accent\)/.test(CSS), "geen blauw meer in de schakelaar");
  assert.match(CSS, /\.tab \{\n  position: relative;\n  flex: none;\n  width: 36px;/, "twee vakken van 36 px (+ 2 × 2 px rand = 76, zoals eerst)");
  assert.match(CSS, /\.mode-seg \{ flex: none; align-self: center; display: flex; height: 1\.95rem;/, "even hoog als het poppetje (31 px)");
  assert.match(CSS, /\.jl-badge \{ display: block; width: 108px; max-width: 100%; height: auto; \}/, "het logo ook 31 px hoog");
  assert.match(CSS, /\.tab \.ms-dice \{ font-size: 1\.4em; \}/, "🎲 even groot als het kalendertje");
  assert.match(CSS, /\.mode-seg::before \{ content: ""; position: absolute; top: 2px; bottom: 2px; left: 2px; width: 36px; border-radius: 999px;/, "een schuifje 2 px binnen de bak");
  assert.ok(!/\.tab\[data-mode="daily"\] \{ border-radius/.test(CSS), "geen helften met een rechte middenlijn meer: het schuifje is rond");
  assert.match(CSS, /@media \(max-width: 480px\) \{\n  #menu-btn \.menu-label \{ display: none; \}\n\}/, "telefoon zonder account: alleen het poppetje");
  assert.ok(!/menu-label-short/.test(CSS + GAME), "geen kort label meer");
  assert.match(CSS, /html\[data-kop\] #mode-tabs \{ view-transition-name: kop; \}/, "de kop blijft staan tijdens het wisselen");
  assert.ok(!/^#mode-tabs \{ view-transition-name/m.test(CSS), "alleen tijdens het wisselen: altijd aan = eigen stapel, en dan viel het ⋮-menu onder de inhoud");
  assert.match(GAME, /root\.dataset\.kop = dir;\n\s+const vt = document\.startViewTransition/, "de naam staat er al vóór de oude stand wordt vastgelegd");
  for (const k of ["kop-out-l", "kop-in-r", "kop-out-r", "kop-in-l"]) assert.match(CSS, new RegExp(`@keyframes ${k} \\{`), k);
  assert.match(CSS, /html\[data-kop="in"\]::view-transition-old\(root\) \{ animation-name: kop-out-l; \}/);
});

// ── 🎵 21/11: de luidspreker met drie standen (zijn "3-way: sfx, uit, alles"; standaard sfx) + achtergrondmuziek (/duel-music.js) ──
function loadDuelSnd() {
  const A = fakeAudio(), store = new Map(), btns = [], win = { AudioContext: A.Ctx, addEventListener() {} };
  const doc = { hidden: false, head: { appendChild() {} }, getElementById: () => null, querySelector: () => null, addEventListener() {},
    querySelectorAll: (q) => (q === ".dl-snd-btn" ? btns : []), createElement: () => ({ setAttribute() {}, textContent: "" }) };
  const localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };
  vm.runInContext(SRC, vm.createContext({ window: win, document: doc, localStorage, performance: { now: () => 0 }, Float32Array, String, Object, Array, Math, Date, Number, JSON, Intl, Set, Map, URL,
    encodeURIComponent, Promise, setTimeout: () => 0, clearTimeout: () => {} }));
  const btn = () => { const b = { a: {}, setAttribute(k, v) { this.a[k] = v; } }; btns.push(b); return b; };
  return { D: win.Duel, store, btn, log: A.log };
}

test("duel.js — 🎵 drie standen: effecten (standaard) → uit → alles → effecten; elke knop volgt, met de stand in het label", () => {
  const { D, store, btn } = loadDuelSnd(), X = D._, b = btn(), b2 = btn();
  assert.equal(X.sndState(), 2, "nooit gekozen = alles (21/11 middag, zijn \"standaard alles aan sfx+muziek\")");
  store.set("jaardle:duelmusic", "0");
  assert.equal(X.sndState(), 1, "wie effecten koos, houdt effecten");
  X.toggleSfx(b);
  assert.equal(X.sndState(), 0); assert.equal(store.get("jaardle:duelsfx"), "0");
  assert.equal(b2.a["data-snd"], "0"); assert.equal(b2.a["aria-pressed"], "false"); assert.equal(b2.a["aria-label"], "Duel sounds: off");
  X.toggleSfx(b);
  assert.equal(X.sndState(), 2); assert.equal(store.get("jaardle:duelmusic"), "1"); assert.equal(b.a["data-snd"], "2"); assert.equal(b.a["aria-pressed"], "true");
  X.toggleSfx(b);
  assert.equal(X.sndState(), 1); assert.equal(store.get("jaardle:duelmusic"), "0");
  for (const l of ["nl", "en", "de", "es", "pt"]) { const T = D.copy(l); assert.ok(T.snd0 && T.snd1 && T.snd2, `${l}: drie standen`); }
  assert.match(D.css, /\.dl-snd-btn\[data-snd="2"\] \.mus \{ display: inline; \}/, "op 'alles' een muzieknoot in plaats van de golfjes");
});

test("duel.js — 🎵 muziek alleen op 'alles', alleen in een ronde; de knock-out geeft de spanning door", async () => {
  const { D, store } = loadDuelSnd(), X = D._, calls = [];
  const M = { on: false, start() { this.on = true; calls.push("start"); }, stop() { this.on = false; calls.push("stop"); }, tense(t) { calls.push(`tense:${t}`); } };
  X.setHost({ lang: "nl", music: () => Promise.resolve(M), state: () => null });
  store.set("jaardle:duelmusic", "0");   // stand effecten
  X.music(true);
  await Promise.resolve(); await Promise.resolve();
  assert.deepEqual(calls, [], "stand effecten: geen muziek (het bestand laadt niet eens)");
  store.delete("jaardle:duelmusic");   // nooit gekozen = alles
  X.music(true, true);
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(calls, ["start", "tense:true"]);
  X.music(false);
  assert.deepEqual(calls.slice(-1), ["stop"], "uit de ronde: muziek weg");
  assert.match(SRC, /if \(!st\?\.duel\?\.ko\) music\(!!st\?\.duel && !st\.done\);/, "om de beurt: tijdens de ronde");
  assert.match(SRC, /AU\.x\?\.state === "running" && !MUS\.m\?\.on\) AU\.x\.suspend\(\)/, "niet in slaap zolang de muziek speelt");
  assert.match(GAME, /const loadDuelMusic = fxLoader\("\/duel-music\.js", "DuelMusic"\);/, "lui geladen");
  assert.equal((GAME.match(/menu_duel_music: "🎵 /g) || []).length, 5, "vinkje in vijf talen");
  assert.match(TPL, /data-action="duel-music" data-i18n="menu_duel_music" hidden>\{\{i18n:menu_duel_music\}\}<\/button>/);
  assert.match(GAME, /if \(action === "duel-music"\) \{[^}]*setDuelSnd\(on \? 2 : 1\);\n\s+if \(on\) \{ if \(window\.Duel\) window\.Duel\.musTest\?\.\(\);/, "aan = de drie noten");
});

test("duel-music.js — 🎵 de muziek zelf: alleen Web Audio, start/tense/stop zonder fouten", () => {
  const MSRC = readFileSync(join(dir, "..", "duel-music.js"), "utf8");
  assert.ok(!/fetch\(|\.mp3|new Audio\(/.test(MSRC), "geen bestanden");
  assert.match(MSRC, /nextStep \+= L \? 0\.25 - 0\.1 \* k5 : 0\.25;/, "21/11 zijn keuze: de laatste 5 s versnellen (120 → ±200 bpm)");
  assert.match(MSRC, /if \(on\) padG\.gain\.setTargetAtTime\(last \? 0\.3 : 0\.6,/, "de bodem zakt weg, het loopje neemt het over");
  assert.match(KO_SRC_FOR_MUSIC, /A\.music\?\.\(live, live && g\.deadline && st\.duel\.round === g\.round \? Math\.max\(0, at\(g\.deadline\) - now\(\)\) : 0\);/, "ko.js geeft de resterende tijd van de klok door");
  const A = fakeAudio(), ivs = [], win = {};
  class C2 extends A.Ctx {
    createDelay() { return { delayTime: { value: 0 }, connect() {}, disconnect() {} }; }
    createGain() { const g = super.createGain(); g.gain.cancelScheduledValues = () => {}; return g; }
  }
  vm.runInContext(MSRC, vm.createContext({ window: win, Math, setInterval: (f) => { ivs.push(f); return ivs.length; }, clearInterval() {}, setTimeout: () => 0, clearTimeout() {} }));
  const M = win.DuelMusic, x = new C2();
  M.start(x, { connect() {} });
  assert.equal(M.on, true);
  ivs[0](); M.tense(15000);   // de klok begint nu (10 s) en loopt tot 25 s
  for (let t = 10.1; t < 26; t += 0.1) { x.currentTime = t; ivs[0](); }   // de tijd loopt in stapjes, zoals in de browser
  const at = (a, b) => new Set(A.log.src.filter((r) => r.kind === "osc" && r.t >= a && r.t < b).map((r) => r.t.toFixed(3))).size / (b - a);
  assert.ok(at(12, 18) >= 3.5, `de klok loopt: het loopje in achtsten (${at(12, 18).toFixed(1)} per s)`);
  assert.ok(at(23, 25) > at(12, 18) * 1.2, `de laatste 5 s sneller (${at(23, 25).toFixed(1)} tegen ${at(12, 18).toFixed(1)} per s)`);
  M.tense(0);
  assert.deepEqual(plain(A.log.errs), [], "geen ramp naar 0, geen tijd terug, geen NaN");
  M.stop();
  assert.equal(M.on, false);
});

test("duel.js — ⚔️ duel-prestaties (db/224): zonder account zegt de uitslag wat dit duel had opgeleverd; met account een vak voor het kaartje; ❤️ Volle levens op het deelplaatje", () => {
  const T = D.copy("nl"), names = { achv_t_comeback: "Remontada", achv_t_unscathed: "Ongeschonden" };
  X.setHost(host({ t: (k) => names[k] || k }));
  const base = { code: "AAAAAA", status: "done", seen: true, opp: "kb", me: "o", c_name: "Bram", o_name: "Noor", opp_acc: true };
  assert.match(X.keepHtml(T, { ...base, mine: [10, 20, 90, 90, 90], theirs: [50, 60, 10, 10, 10] }), /<span>Met een account had deze zege je Remontada opgeleverd<\/span>/, "0–2 achter en gewonnen");
  assert.match(X.keepHtml(T, { ...base, mine: [90, 90, 90, 90, 90], theirs: [10, 10, 10, 10, 10] }), /had deze zege je Ongeschonden opgeleverd/, "geen ronde verloren");
  assert.match(X.keepHtml(T, { ...base, mine: [90, 20, 90, 20, 90], theirs: [10, 60, 10, 60, 10] }), /daag je Bram uit zonder link/, "gewoon gewonnen: de regel van db/193");
  assert.match(X.keepHtml(T, { ...base, mine: [90, 90, 90, 90, 90], theirs: [10, 10, 10] }), /daag je Bram uit/, "de ander speelde niet uit: geen trofee");
  assert.match(X.keepHtml(T, { ...base, mine: [50, 60, 10, 10, 10], theirs: [10, 20, 90, 90, 90] }), /daag je Bram uit/, "verloren: niets");
  X.setHost(host());
  assert.match(X.keepHtml(T, { ...base, mine: [90, 90, 90, 90, 90], theirs: [10, 10, 10, 10, 10] }), /daag je Bram uit/, "zonder namen van game.js: de oude regel");
  for (const l of D.langs()) assert.ok(D.copy(l).keepWould("Remontada").includes("Remontada"), `${l}: keepWould`);
  // met account: een vak onder de uitslag (niet bij terugkijken); game.js vult het, bij een onthulling pas na het omdraaien
  assert.match(SRC, /\(H\.loggedIn && H\.duelAchv && !again && !d\.bot \? `<div class="ep-achv"><\/div>` : ""\)/, "geen kaartje tegen een bot (db/227: telt niet)");
  assert.match(SRC, /if \(box && typeof H\.duelAchv === "function"\) setTimeout\(\(\) => \{ H\.duelAchv\(box\)\?\.catch\?\.\(\(\) => \{\}\); \}, flip && !reduced \? FLIP_MS : 0\);/);
  // ❤️ Volle levens op het deelplaatje: dezelfde plek als .fx-lives (bovenrand 0,33em, 0,78em breed)
  assert.ok(X.FX_IDS.includes("lives") && SRC.includes('fx === "lives"') && SRC.includes("y0 - 0.33 * E"));
});

test("duel.js — ⚔️ duelrating (db/225): Rated-schakelaar alleen met account, label unrated, strook vast/voorlopig, pop-up met duellisten", () => {
  const T = D.copy("nl");
  // Rated: alleen het woord + het schakelaartje, standaard aan; zonder account niets (db/239: rechts op de jarenregel van de strook)
  X.setHost(host());
  assert.doesNotMatch(X.dkHtml(T, { rated: true }), /dk-rt/);
  X.setHost(host({ loggedIn: true, myName: () => "Bram" }));
  X.setRated(true);
  assert.match(X.dkHtml(T, { rated: true }), /<button type="button" class="dk-rt" role="switch" aria-checked="true" data-act="rated">Rated<span class="dk-sw" aria-hidden="true"><\/span><\/button><\/div><\/div>$/);
  assert.doesNotMatch(X.dkHtml(T), /dk-rt/, "tegen een bot (geen rated gevraagd): geen Rated");
  X.setRated(false);
  assert.match(X.dkHtml(T, { rated: true }), /class="dk-rt" role="switch" aria-checked="false"/);
  X.setRated(true);
  // label: alleen een duel dat niet meetelt
  assert.match(X.thHtml({ rated: false }), /class="dl-th dr-fr">unrated</);
  assert.equal(X.thHtml({ rated: true }), "");
  assert.match(X.thHtml({ theme: "1900", rated: false }), /1900\+[\s\S]*unrated/);
  // strook: niets zonder rating of zonder account
  X.setDr(null);
  assert.equal(X.drStripHtml(T), "");
  X.setDr({ r: 1563, n: 3, prov: true, week: 63, hist: [1500, 1610, 1490, 1563], rank: [{ k: "a", name: null, r: 1563, n: 3, me: true }] });
  const prov = X.drStripHtml(T);
  assert.match(prov, /Duelrating · voorlopig/);
  assert.match(prov, /1563<span class="dr-q">\?<\/span>/);
  assert.equal((prov.match(/<i class="on"><\/i>/g) || []).length, 3, "drie van de tien stipjes");
  assert.match(prov, /nog 7 duels/);
  assert.ok(!/dr-rank/.test(prov), "voorlopig: geen plek in de rij");
  const v = { r: 1612, n: 28, prov: false, week: 14, hist: [1548, 1561, 1612],
    rank: [{ k: "s", name: "Sanne", flair: "🦊", r: 1688, n: 30 }, { k: "m", r: 1612, n: 28, me: true }, { k: "b", name: "Bas", r: 1590, n: 15 }, { k: "r", name: "Ravi", r: 1552, n: 4 }] };
  X.setDr(v);
  const vast = X.drStripHtml(T);
  assert.match(vast, /<span class="dr-num">1612<\/span><span class="dr-trend up">\+14 <small>deze week<\/small><\/span>/);
  assert.match(vast, /<b>#2<\/b><small>van 3<\/small>/, "plek tussen de vaste ratings");
  assert.match(vast, /data-act="dr"/, "de hele strook is de knop");
  X.setDr({ ...v, week: -9 });
  assert.match(X.drStripHtml(T), /dr-trend down">−9 /);
  X.setDr({ ...v, week: null });
  assert.ok(!/dr-trend/.test(X.drStripHtml(T)), "geen duel deze week: geen trend");
  // pop-up: vaste ratings op volgorde met plek, voorlopige onderaan zonder plek; drie regels uitleg
  const pop = X.drPopHtml(T, v);
  assert.ok(pop.indexOf("Sanne") < pop.indexOf(">Jij<") && pop.indexOf(">Jij<") < pop.indexOf("Bas") && pop.indexOf("Bas") < pop.indexOf("Ravi"));
  assert.match(pop, /<li class="me"><span class="rk">2<\/span>/);
  assert.match(pop, /<li class=" prov"><span class="rk"><\/span>[\s\S]*Ravi<small>voorlopig · 4 van 10<\/small>[\s\S]*1552<span class="dr-q">\?<\/span>/);
  assert.equal((pop.match(/<li>/g) || []).length, 3, "drie regels uitleg");
  assert.match(X.drSparkHtml(T, v), /<polyline class="ln" points="[^"]+"\/>[\s\S]*>1612<\/text>/);
  assert.equal(X.drSparkHtml(T, { hist: [1500] }), "", "één punt is geen lijn");
  X.setDr(null);
  X.setHost(host());
});

test("duel.js ↔ db/225 — Rated gaat alleen mee als hij uit staat; de eindstand en de knock-out halen get_my_duel_rating(p_code)", { skip: !existsSync(join(dir, "..", "..", "jaardle-tools", "db", "225_duel_rating.sql")) }, () => {
  const sql = readFileSync(join(dir, "..", "..", "jaardle-tools", "db", "225_duel_rating.sql"), "utf8");
  assert.match(SRC, /\.\.\.\(H\.loggedIn && !ratedOn && !rematch \? \{ p_rated: false \} : \{\}\) \}\);/, "een revanche neemt Rated van de server over");
  assert.match(sql, /CREATE FUNCTION public\.duel_create\([^)]*p_rated boolean DEFAULT NULL::boolean\)/);
  assert.match(sql, /CREATE FUNCTION public\.ko_invite\(p_k text, p_rated boolean DEFAULT true\)/);
  assert.match(sql, /create function public\.get_my_duel_rating\(p_code text default null\)/);
  assert.match(sql, /grant execute on function public\.get_my_duel_rating\(text\) to anon, authenticated;/);
  // geen p_client: get_my_duel_rating heeft hem niet (de gewone call() van duel.js stuurt hem altijd mee)
  assert.match(SRC, /H\.rpc\("get_my_duel_rating", \{\}\)/);
  assert.match(SRC, /H\.rpc\("get_my_duel_rating", \{ p_code: code \}\)/);
  assert.ok(!/call\("get_my_duel_rating"/.test(SRC));
  // de eindstand: een vak voor de regel, niet bij terugkijken en niet bij unrated
  assert.match(SRC, /\(H\.loggedIn && !again && d\.rated !== false \? `<p class="fact-stats rating-line rating-line-link dr-endline"/);
  assert.match(KO_SRC_FOR_MUSIC, /\(fresh && !g\.bot && H\.loggedIn && g\.rated !== false \? `<p class="fact-stats rating-line rating-line-link dr-endline"/);
  assert.match(KO_SRC_FOR_MUSIC, /call\("ko_invite", \{ p_k: k, \.\.\.\(o\.rated === false \? \{ p_rated: false \} : \{\}\), \.\.\.\(o\.theme \? \{ p_theme: o\.theme \} : \{\}\) \}\)/, "db/239: de jaren alleen als ze gekozen zijn");
  // Stats: een vierde tab ⚔️ Duels, verborgen tot er een duelrating is; dezelfde grafiek als ⚡ (drawRatingChart)
  assert.match(GAME, /data-tab="duel" hidden>\$\{segLabel\("⚔️", t\("stats_duel"\)\)\}<\/button>/);
  assert.match(GAME, /rpc\("get_my_duel_rating_history", \{\}\)/);
  assert.match(GAME, /drawRatingChart\(pane, pts, \{ curTxt, extremes, unit: "🎲" \}\)/, "⚡ tekent nog precies zo");
  assert.match(sql, /create function public\.get_my_duel_rating_history\(\)/);
});

test("duel.js — 🤖 de bot die klaarstaat (22/11, 24/11): de ladder op vanaf Pip, nooit een bot waar je achterstaat; als laatste in Wacht", () => {
  const T = D.copy("nl");
  const B = (pw, rw, fw) => [{ key: "prof", k: "kf", name: "Prof", flair: "🧠", elo: 1800, w: fw, l: 0 }, { key: "pip", k: "kp", name: "Pip", flair: "🐣", elo: 1100, w: pw, l: 0 },
                             { key: "robo", k: "kr", name: "Robo", flair: "🤖", elo: 1455, w: rw, l: 1 }];
  const ready = (h, bots) => { X.setHost(host({ faceHue: () => 330, ...h })); X.applyList({ items: [], h2h: {}, targets: [], bots }); return X.readyBot()?.key; };
  // Pip, na een zege op de klaarstaande bot de volgende; alles verslagen = de sterkste
  assert.equal(ready({}, B(0, 0, 0)), "pip");
  assert.equal(ready({}, B(2, 1, 0)), "prof", "Robo 1–1 = gelijk, dus door naar Prof (0–0)");
  assert.equal(ready({}, B(1, 1, 1)), "prof");
  assert.equal(ready({}, B(0, 0, 1)), "prof", "de hoogste die je ooit versloeg + 1 (hier al de top)");
  // 24/11 (zijn "alleen de bot aanraden bij duels waar je een neutraal of hogere score hebt"): sta je achter, dan een stap omlaag
  assert.equal(ready({}, B(1, 0, 0)), "pip", "Pip verslagen, maar tegen Robo 0–1: Pip blijft klaarstaan");
  const P = (pip, robo, prof) => [{ key: "pip", name: "Pip", elo: 1100, ...pip }, { key: "robo", name: "Robo", elo: 1455, ...robo }, { key: "prof", name: "Prof", elo: 1800, ...prof }];
  assert.equal(ready({}, P({ w: 3 }, { w: 2 }, { w: 1, bl: 3 })), "robo", "Prof ooit verslagen, nu 1–3 (⚡ + ⚔️ samen): Robo");
  assert.equal(ready({}, P({ w: 3 }, { w: 1, l: 1, bw: 0, bl: 1 }, { w: 1, l: 2 })), "pip", "twee stappen omlaag");
  assert.equal(ready({}, P({ l: 1 }, {}, {})), "pip", "overal achter of nooit gespeeld boven Pip: Pip");
  assert.equal(ready({}, P({ w: 1, bl: 1 }, { bw: 1 }, {})), "prof", "Pip 1–1 telt als gelijk; Robo in Best of 5 verslagen: Prof (0–0)");
  // je ⚡ telt niet meer mee (24/11, zijn "je rating is niet indicatief genoeg")
  assert.equal(ready({ loggedIn: true, myRating: () => 1700 }, B(0, 0, 0)), "pip");
  assert.equal(ready({ loggedIn: true, myRating: () => 1250 }, B(3, 3, 3)), "prof");
  // de kaart: zijn zin zolang je nooit tegen hem speelde, daarna jullie stand
  ready({}, B(0, 0, 0));
  const robo = X.listBots().find((b) => b.key === "robo");
  assert.match(X.botCardHtml(T, robo), /<b>Robo daagt je uit<\/b><span class="bm-mini">[^]*<br>Jullie 0–1<\/small>/);
  // in de lijst: onder Daag iemand uit, als laatste in Wacht; het getal telt hem niet mee
  const now = new Date().toISOString(), soon = new Date(Date.now() + 5 * 3600e3).toISOString();
  const turn = { code: "TTTTTT", status: "active", opp: "kb", me: "c", c_name: "Noor", o_name: "Bram", created_at: now, deadline: soon, mine: [80], theirs: [70, 60], their_done: 2 };
  X.setHost(host({ loggedIn: true, myName: () => "Noor", faceHue: () => 330, myRating: () => 1500 }));
  X.applyList({ items: [turn], h2h: {}, targets: [], bots: B(0, 0, 0) });
  const h = X.listBody(T, [turn], "", null);
  assert.ok(h.indexOf('data-code="TTTTTT"') < h.indexOf("Daag iemand uit") && h.indexOf("Daag iemand uit") < h.indexOf('data-sec="wait"') &&
    h.indexOf('data-sec="wait"') < h.indexOf('data-act="botgo" data-bot="pip"'), "Jouw beurt, Daag iemand uit, dan Wacht met de bot");
  assert.match(h, /data-sec="wait" aria-expanded="true">Wacht<span class="dl-hc"/, "het getal van Wacht telt de bot niet");
  // wacht je op iemand: die eerst, de bot als laatste; Wacht · 2 blijft het aantal mensen
  const out1 = { code: "OOOOO1", status: "open", me: "c", c_name: "Noor", created_at: now, deadline: soon, mine: [], theirs: [] };
  const out2 = { ...out1, code: "OOOOO2" };
  X.applyList({ items: [out1, out2], h2h: {}, targets: [], bots: B(0, 0, 0) });
  const hw = X.listBody(T, [out1, out2], "", null);
  assert.match(hw, />Wacht · 2<span class="dl-hc"/);
  assert.ok(hw.indexOf('data-code="OOOOO2"') < hw.indexOf('data-bot="pip"'), "de bot na je eigen uitdagingen");
  // een afgemaakt duel, niets lopend: geen kop Jouw beurt, wel Wacht met alleen de bot
  const done = { ...turn, code: "DDDDDD", status: "done", seen: true, finished_at: now, mine: [9, 9, 9, 9, 9], theirs: [1, 1, 1, 1, 1] };
  X.applyList({ items: [done], h2h: {}, targets: [], bots: B(0, 0, 0) });
  const hd = X.listBody(T, [done], "", null);
  assert.ok(!hd.includes('data-sec="turn"') && /data-sec="wait"[^]*data-act="botgo" data-bot="pip"/.test(hd));
  // tik = een knock-out tegen die bot (zoals de pop-up)
  let started = null;
  X.setHost(host({ ko: () => Promise.resolve({ botStart: (h2, k) => { started = k; } }) }));
  X.onListClick({ target: { closest: () => ({ dataset: { act: "botgo", bot: "robo" } }) } });
  return Promise.resolve().then(() => Promise.resolve()).then(() => {
    assert.equal(started, "robo");
    for (const l of D.langs()) { const c = D.copy(l); assert.ok(c.koTag && c.play && c.invTitle("Pip").includes("Pip"), l); }
    X.applyList({ items: [], h2h: {}, targets: [] });
  });
});

test("duel.js — online vooraan in de gezichtjesrij (22/11), de bots blijven op 1; ‹ in een ronde gaat naar Duels", () => {
  const head = { kids: [], appendChild(e) { this.kids.push(e); } };
  const win = { Live: { isOn: (k) => k === "kc" || k === "ka" } };
  const doc = { head, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ setAttribute() {}, textContent: "" }) };
  vm.runInContext(SRC, vm.createContext({ window: win, document: doc, String, Object, Array, Math, Date, Number, JSON, Intl, Set, Map, URL, encodeURIComponent, setTimeout }));
  const Y = win.Duel._, T = win.Duel.copy("nl");
  Y.setHost({ lang: "nl", loggedIn: true, myName: () => "Noor", faceHue: () => 330 });
  const tg = (k, name) => ({ k, name, flair: null, team: true, busy: null });
  Y.applyList({ items: [], h2h: {}, targets: [tg("kb", "Bram"), tg("kc", "Cas"), tg("kd", "Dirk"), tg("ka", "Anna")],
    bots: [{ key: "pip", k: "kp", name: "Pip", flair: "🐣", elo: 1100, w: 0, l: 0 }] });
  const h = Y.pickHtml(T, "<NEW>");
  const order = [...h.matchAll(/class="dl-face( bot)?[^"]*" (?:data-face="(\w+)"|data-act="bots")/g)].map((m) => m[2] || "bots");
  assert.deepEqual(order, ["bots", "kc", "ka", "kb", "kd"], "bots eerst, dan wie online is (in serververvolgorde), dan de rest");
  // de terugknop in een ronde: naar Duels (duel.js en ko.js), het DU/EL-icoon uit de kop (sinds 22/11 de DU/EL-tegel van de draaiende deur)
  assert.match(SRC, /closest\("\.duel-exit"\)\) \{ gc\("duel-exit", "Duel: back to Duels"\); H\.switchMode\("daily"\); openList\(H, \{\}\); return; \}/);
  assert.match(SRC, /const duelIcon = \(\) => document\.querySelector\('#duels-door svg, #world-door \[data-w="d"\] svg'\)/);
  assert.match(SRC, /class="duel-exit" aria-label="\$\{esc\(T\.toDuels\)\}">\$\{exitHtml\(\)\}/);
  assert.match(KO_SRC_FOR_MUSIC, /closest\("\.duel-exit, \.duel-home"\)\) \{ H\.switchMode\("daily"\); K\.openList\(H, \{\}\); \}/);
  assert.match(TPL, /id="world-door"[^>]*>[^]*?<span class="kw-tile" data-w="d"><svg class="kd-logo"/, "het icoon staat in de kop van elke pagina");
});

test("duel.js — ⚔️ Best of 5 tegen een bot (db/227): één schakelaar voor de pop-up en de kaart, stand per vorm, revanche en de volgende bot", async () => {
  const T = D.copy("nl");
  const BOTS = [{ key: "pip", k: "kp", name: "Pip", flair: "🐣", elo: 1100, w: 2, l: 0, bw: 0, bl: 1 },
                { key: "robo", k: "kr", name: "Robo", flair: "🤖", elo: 1455, w: 0, l: 1, bw: 1, bl: 0 },
                { key: "prof", k: "kf", name: "Prof", flair: "🧠", elo: 1800, w: 0, l: 0 }];
  X.setHost(host({ faceHue: () => 330 }));
  X.applyList({ items: [], h2h: {}, targets: [], bots: BOTS });
  const [pip, robo, prof] = X.listBots();
  // de kaart: ⚡ en ⚔️ als knopjes (niet spelen), de gekozen vorm erachter; de stand volgt de vorm
  X.setBotMode("k");
  let c = X.botCardHtml(T, pip);
  assert.match(c, /data-act="bmode" data-bmode="k" aria-checked="true" aria-label="Knock-out"[^]*data-act="bmode" data-bmode="b" aria-checked="false" aria-label="Best of 5"/);
  assert.match(c, /<span class="bm-n">Knock-out<\/span><\/span><br>Jullie 2–0<\/small>/);
  X.setBotMode("b");
  c = X.botCardHtml(T, pip);
  assert.match(c, /data-bmode="b" aria-checked="true"[^]*<span class="bm-n">Best of 5<\/span><\/span><br>Jullie 0–1<\/small>/);
  assert.equal(X.botMode(), "b");
  // db/239: bij 1900+ staat dat achter de vorm op de kaart
  X.setPickTheme("1900");
  assert.match(X.botCardHtml(T, pip), /<span class="bm-n">Best of 5 · 📻 1900\+<\/span><\/span><br>Jullie 0–1<\/small>/);
  X.setPickTheme("");
  // de pop-up: de strook (vorm + jaren, geen Rated); per bot de stand van de gekozen vorm; groene rand = ooit verslagen, in welke vorm ook
  assert.match(SRC, /dkHtml\(T, \{ t2: can2 \}\) \+   \/\/ db\/239: dezelfde strook als bij een vriend, zonder Rated/);
  assert.match(X.botOptHtml(T, robo, 1), /<span class="bo-rec up">1–0<\/span>/);
  assert.match(X.botOptHtml(T, robo, 1, { mode: "k" }), /<span class="bo-rec down">0–1<\/span>/);
  assert.match(X.botOptHtml(T, robo, 1), /dl-av[^"]* won/, "Robo in Best of 5 verslagen: groene rand");
  assert.doesNotMatch(X.botOptHtml(T, prof, 2), / won/);
  assert.doesNotMatch(X.botOptHtml(T, prof, 2), /bo-rec/, "nog nooit gespeeld: geen stand");
  // het 🤖-gezichtje telt beide vormen (2–0 + 0–1 en 0–1 + 1–0)
  assert.match(X.botFaceHtml(T), /<small class="up">3–2<\/small>/);
  // de bot die klaarstaat: ook een zege in Best of 5 telt (Robo verslagen → Prof)
  assert.equal(X.readyBot()?.key, "prof");
  // na winst de volgende bot (data-act botnext, Best of 5), niet na verlies of na de laatste
  const d = { code: "BBBBBB", bot: "pip", status: "done", me: "c", c_name: "Noor", o_name: "Pip", o_flair: "🐣" };
  assert.match(X.botNextHtml(T, d, { res: "w" }), /^<div class="bot-next ep-botnext"><button type="button" class="dl-opt bot-opt" data-bot="robo" data-act="botnext">/);
  assert.equal(X.botNextHtml(T, d, { res: "l" }), "");
  assert.equal(X.botNextHtml(T, { ...d, bot: "prof" }, { res: "w" }), "");
  assert.equal(X.botNextHtml(T, { ...d, bot: null }, { res: "w" }), "", "een mens: geen volgende bot");
  // de stand zonder server-h2h (oude server) telt een duel tegen een bot niet mee
  const done = { ...d, status: "done", seen: true, mine: [90, 90, 90, 90, 90], theirs: [10, 10, 10, 10, 10], finished_at: new Date().toISOString(), created_at: new Date().toISOString() };
  X.applyList({ items: [done], h2h: {}, targets: [], bots: BOTS });
  assert.equal(X.standTotals([done]).b.n, 0);
  assert.equal(X.wouldEarn(done), null, "zonder account: geen \"had je … opgeleverd\" tegen een bot");
  assert.equal(X.thHtml({ ...done, rated: false }), "", "geen label unrated tegen een bot");
  // wat de bot zegt: de zinnen van ko.js (zonder "rond|…" e.d.), Robo's {p} = zijn winkans; zonder ko.js niets
  assert.equal(X.botLine(d, "hi", "X"), "");
  // revanche op een bot-duel = duel_bot_start (nooit duel_create, dat weigert 'bot')
  const calls = [];
  X.setHost(host({ clientId: () => "c1", rpc: async (fn, a) => { calls.push([fn, a.p_bot, a.p_rematch]); throw new Error("offline"); }, closeModal() {}, openModal() {} }));
  await X.create(X.host(), { rematch: "BBBBBB" }).catch(() => {});
  assert.deepEqual(plain(calls[0]), ["duel_bot_start", "pip", null]);
  assert.match(SRC, /if \(act === "botgo"\) \{[^]*return botGo\(b\.dataset\.bot\);/, "de kaart start in de gekozen vorm");
  assert.match(SRC, /H\.closeModal\(BOTS_ID\);\n        botGo\(b\.dataset\.bot\);/, "de pop-up ook");
  assert.match(SRC, /function botGo\(key\) \{\n    if \(vsMode\(\) === "b"\) return botDuel\(H, key, pickedTheme\(\)\);\n    return H\.ko\?\.\(\)\.then\(\(K\) => K\.botStart\?\.\(H, key, false, \{ theme: pickedTheme\(\) \}\)\)/, "db/239: in de gekozen jaren");
  X.setBotMode("k");
});

test("de kop van Jaardle (23/11): JAARDLE-logo in het midden zoals DUELS en TIMELINE, Daily | vrij spel als schakelaar 📅|🎲", () => {
  const CSS = readFileSync(join(dir, "..", "style.css"), "utf8");
  // het logo: het groene deelplaatje in het klein, letters als paden (geen extra lettertype), na de deur en vóór de schakelaar
  assert.match(TPL, /<div class="jl-mid"><button id="jl-logo" class="jl-logo" type="button" aria-label="Jaardle" title="Jaardle"><svg class="jl-badge" viewBox="0 0 90\.36 26" aria-hidden="true" focusable="false"><rect width="90\.36" height="26" rx="7" fill="#4caf50"\/><path fill="#fff" d="M/);
  assert.ok(!/fonts\.googleapis|Comfortaa/.test(TPL.replace(/<!--[^]*?-->/g, "") + CSS), "geen webfont voor het logo");
  const iDoor = TPL.indexOf('id="world-door"'), iLogo = TPL.indexOf('id="jl-logo"'), iSeg = TPL.indexOf('id="mode-seg"');
  assert.ok(iDoor < iLogo && iLogo < iSeg, "deur → logo → schakelaar");
  // de schakelaar: nog steeds de twee .tab-knoppen (switchMode en aria-selected werken zoals eerst), zonder woorden maar met label en tooltip
  assert.match(TPL, /<nav id="mode-tabs">/, "de tablist is de schakelaar, niet de hele kop");
  assert.match(TPL, /<div id="mode-seg" class="mode-seg" role="tablist">\n\s+<button class="tab" data-mode="daily" role="tab" aria-selected="true" aria-label="\{\{i18n:tab_daily\}\}" data-i18n-aria="tab_daily" title="\{\{i18n:tab_daily\}\} \(D\)" data-i18n-title="tab_daily" data-title-key="D"><span class="tab-icon tab-cal" id="tab-cal" aria-hidden="true"><\/span><\/button>\n\s+<button class="tab" data-mode="free" role="tab" aria-selected="false" aria-label="\{\{i18n:tab_free\}\}" data-i18n-aria="tab_free" title="\{\{i18n:tab_free\}\} \(N\)" data-i18n-title="tab_free" data-title-key="N"><span class="tab-icon ms-dice" aria-hidden="true">🎲<\/span><\/button>/);
  assert.match(GAME, /document\.querySelectorAll\("\[data-i18n-title\]"\)\.forEach\(\(el\) => \{\n\s+const v = t\(el\.dataset\.i18nTitle\); if \(v != null\) el\.title = el\.dataset\.titleKey \? `\$\{v\} \(\$\{el\.dataset\.titleKey\}\)` : v;/, "de tooltip gaat mee met de taal");
  assert.match(CSS, /\.mode-seg:has\(\.tab\[data-mode="free"\]\[aria-selected="true"\]\)::before \{ transform: translateX\(36px\); \}/, "het schuifje glijdt naar 🎲");
  assert.match(CSS, /\.tab:not\(\[aria-selected="true"\]\) \.tab-icon \{ filter: grayscale\(1\); opacity: 0\.45; \}/, "het andere icoon dooft");
  assert.match(CSS, /@supports not selector\(:has\(\*\)\) \{[^]*?\.tab\[aria-selected="true"\] \{ background: var\(--seg-thumb\);/, "zonder :has draagt het actieve vak het schuifje");
  assert.match(CSS, /\.jl-badge rect \{ fill: var\(--jl-green\); \}/, "het logo kleurt via --jl-green");
  assert.match(CSS, /:root \{[^}]*--jl-green: #4caf50;[^}]*--jl-door-dim: none;/, "donker: weer ons eigen groen, de deur niet gedimd (24/11)");
  assert.match(CSS, /html\[data-theme="light"\] \{[^}]*--jl-green: #4caf50;/, "licht: het gewone groen");
  // echt in het midden als er ruimte is (zoals centerLogo in duel.js), en een tik = naar de daily
  assert.match(GAME, /function centerJlLogo\(\) \{[^]*?const dx = hi < lo \? 0 : Math\.round\(Math\.min\(hi, Math\.max\(lo, n\.left \+ \(n\.width - r\.width\) \/ 2\)\) - left0\);/);
  assert.match(GAME, /const ro = new ResizeObserver\(\(\) => centerJlLogo\(\)\);[^]*?await whenSbReady\(\);/, "meten vóór het wachten op Supabase");
  assert.match(GAME, /document\.getElementById\("jl-logo"\)\?\.addEventListener\("click", \(\) => switchMode\("daily"\)\);/);
  assert.match(CSS, /@media \(max-width: 340px\) \{ \.jl-mid \{ display: none; \} \}/, "te smal: alleen deur en schakelaar");
  // de uitleg (demo stap 4 en de helptekst) legt de icoontjes uit
  assert.match(GAME, /hwCap\(hwText\("c4a", "📅 " \+ t\("tab_daily"\), "🎲 " \+ t\("tab_free"\)\)\);/);
  assert.equal((GAME.match(/<li><strong>📅 [^<]+<\/strong>[^<]+<strong>🎲 /g) || []).length, 5, "helptekst in vijf talen");
});

test("duel.js — 🤖 db/232 de bot-kaart op het eindscherm van de daily: zelfde kaart, zonder band onder een botrij, zelfde bot als in Duels", () => {
  const T = D.copy("nl");
  const bots = [{ key: "prof", name: "Prof", flair: "🧠", elo: 1800, w: 0, l: 0, bw: 0, bl: 0 },
                { key: "pip", name: "Pip", flair: "🐣", elo: 1100, w: 0, l: 0, bw: 0, bl: 0 },
                { key: "robo", name: "Robo", flair: "🤖", elo: 1455, w: 0, l: 0, bw: 0, bl: 0 }];
  const h = host({ faceHue: () => 330 });
  // dezelfde keuze als in Duels: Pip; na een zege op Pip Robo; achter tegen Robo weer Pip; je ⚡ telt niet
  assert.equal(D.daily.ready(h, bots).key, "pip");
  assert.equal(D.daily.ready(h, bots.map((b) => (b.key === "pip" ? { ...b, w: 1 } : b))).key, "robo");
  assert.equal(D.daily.ready(h, bots.map((b) => (b.key === "pip" ? { ...b, w: 1 } : b.key === "robo" ? { ...b, bl: 1 } : b))).key, "pip");
  assert.equal(D.daily.ready(host({ loggedIn: true, myRating: () => 1750 }), bots).key, "pip");
  assert.equal(D.daily.ready(h, []), null);
  // met band (boven de stand) en zonder band (onder de rij), met zijn eigen regel
  D.daily.mode("k");
  const full = D.daily.card(h, bots[1]);
  assert.match(full, /^<div class="dl-card inc bot" data-act="botgo" data-bot="pip"><div class="vb"/);
  assert.match(full, /<b>Pip daagt je uit<\/b>/);
  const bare = D.daily.card(h, bots[2], { band: false, say: "Systeem verslagen. Revanche? [J/N]" });
  assert.match(bare, /^<div class="dl-card inc bot bc-in" data-act="botgo" data-bot="robo"><div class="dl-card-f">/);
  assert.ok(!bare.includes('class="vb"'), "geen band");
  assert.match(bare, /<i>„Systeem verslagen\. Revanche\? \[J\/N\]”<\/i>/);
  assert.match(bare, /data-bmode="k" aria-checked="true"/);
  // de keuze ⚡/⚔️ is dezelfde als in Duels
  assert.equal(D.daily.mode("b"), true);
  assert.match(D.daily.card(h, bots[2], { band: false }), /data-bmode="b" aria-checked="true"/);
  D.daily.mode("k");
});

// 28/11/2026: listdle.com (en Google's favicon-dienst) nemen het favicon van een pagina, geen og:image. /timeline/ en /duels/ hebben
// daarom hun eigen favicon (de tegel uit de deur), zonder een groot deelplaatje bij een gedeelde uitslag.
test("Eigen favicon voor Duels en Timeline — de <link>-regels per pagina, de JA/AR-tegel en de skins blijven Jaardle", () => {
  const root = join(dir, "..");
  const read = (f) => readFileSync(join(root, f), "utf8");
  const links = (h) => [...h.matchAll(/<link rel="(?:icon|apple-touch-icon)"[^>]*? href="([^"]+)"/g)].map((m) => m[1]);
  const set = (b) => [`${b}.svg?v=2`, `${b}-96.png?v=2`, `${b}-192.png?v=2`, `${b}-192.png?v=2`];
  for (const [f, base] of [["index.html", "/favicon"], ["nl/index.html", "/favicon"], ["timeline/index.html", "/favicon-timeline"],
    ["de/timeline/index.html", "/favicon-timeline"], ["duels/index.html", "/favicon-duels"], ["pt/duels/index.html", "/favicon-duels"]]) {
    const h = read(f);
    assert.deepEqual(links(h), set(base), `${f}: svg, 96, 192 en apple-touch-icon`);
    assert.match(h, /<span class="kw-tile" data-w="j"><img class="kd-logo" src="\/favicon\.svg\?v=2" alt="">/, `${f}: de JA/AR-tegel in de deur blijft Jaardle`);
    assert.ok(!/og-timeline|<meta property="og:image"[^>]*timeline/.test(h), `${f}: geen deelplaatje voor Timeline`);
  }
  for (const b of ["favicon-timeline", "favicon-duels"]) for (const ext of [".svg", "-96.png", "-192.png"]) assert.ok(existsSync(join(root, b + ext)), `${b}${ext} staat in de repo`);
  // het favicon is de tegel uit de deur (zelfde kleur)
  assert.match(read("favicon-timeline.svg"), /<rect width="512" height="512" fill="#1e88e5"\/>/);
  assert.match(read("favicon-duels.svg"), /<rect width="512" height="512" fill="#e8794a"\/>/);
  // de skins zetten alleen het Jaardle-icoon om; de thuisknop en de JA/AR-tegel komen uit data-season, niet uit het favicon
  assert.match(TPL, /n = h\.replace\(\/\^\\\/favicon\(\?=\\\.svg\|-\\d\)\/, s\.icon\);/);
  assert.match(GAME, /n = on \? h\.replace\(\/\^\\\/favicon\(\?=\\\.svg\|-\\d\)\/, icon\) : h\.replace\(icon, "\/favicon"\);/);
  assert.match(GAME, /const sk = document\.documentElement\?\.dataset\?\.season;\n\s+return sk && SEASONS\[sk\]\?\.icon \? `\$\{SEASONS\[sk\]\.icon\}\.svg\?v=2` : "\/favicon\.svg\?v=2";/, "jlIconSrc");
  assert.match(GAME, /const ic = jlIconSrc\(\);\n\s+if \(ic\) document\.querySelectorAll\('#world-wrap \[data-w="j"\] img, \.acct-promise-logo'\)/, "de JA/AR-tegel in de knop en in het lijstje (en de Jaardle-kaart op het eindscherm van de Timeline-daily)");
  // zo gedraagt het season-script zich op /timeline/ met de kerst-skin: Jaardle-iconen worden kerst, het Timeline-icoon blijft
  const swap = (h, icon) => h.replace(/^\/favicon(?=\.svg|-\d)/, icon);
  assert.equal(swap("/favicon-96.png?v=2", "/favicon-kerst"), "/favicon-kerst-96.png?v=2");
  assert.equal(swap("/favicon.svg?v=2", "/favicon-kerst"), "/favicon-kerst.svg?v=2");
  assert.equal(swap("/favicon-timeline-96.png?v=2", "/favicon-kerst"), "/favicon-timeline-96.png?v=2");
  assert.equal(swap("/favicon-kerst.svg?v=2", "/favicon-kerst"), "/favicon-kerst.svg?v=2", "twee keer aan verdubbelt de naam niet");
});
