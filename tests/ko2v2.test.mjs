// Tests voor ⚡ Knock-out 2v2 tegen bots (db/286, 11/12/2026): de telregel (per team het gemiddelde), de opstelling (op sterkte uit de
// actieve bots, generiek: ook met een gast en een vierde bot), de pop-up, de strook, de uitslag en het K.O.-scherm. Geen DB, geen DOM:
// duel.js en ko.js draaien samen in een vm met een kale window (zoals ko.test.mjs).
import { test } from "node:test";
import vm from "node:vm";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const dir = dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(join(dir, "..", f), "utf8");
const KOSRC = read("ko.js"), DUEL = read("duel.js");

function load() {
  const head = { kids: [], appendChild(e) { this.kids.push(e); } };
  const win = {};
  const doc = { head, body: { setAttribute() {}, removeAttribute() {} }, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
    createElement: () => ({ setAttribute() {}, textContent: "" }) };
  const ctx = vm.createContext({ window: win, document: doc, String, Object, Array, Math, Date, Number, JSON, Intl, Set, Map, URL, encodeURIComponent, setTimeout, clearTimeout, setInterval, clearInterval });
  vm.runInContext(DUEL, ctx);
  vm.runInContext(KOSRC, ctx);
  return win;
}
const W = load(), KO = W.KO, X = W.Duel._, T = W.Duel.copy("nl");
const plain = (x) => JSON.parse(JSON.stringify(x));
const host = (o = {}) => ({ lang: "nl", intl: "nl-NL", loggedIn: false, myName: () => null, myFlair: () => null, faceHue: () => 330,
  state: () => ({ duel: { code: "KT2ABC", round: 3, ko: true }, done: false }), ...o });
X.setHost(host());

// de bots zoals duel_list ze geeft (elo uit public.bots); w/l/bw/bl = jouw stand
const B = (key, elo, o = {}) => ({ key, k: "k" + key, name: key[0].toUpperCase() + key.slice(1), flair: { pip: "🐣", robo: "🤖", prof: "🧠", santa: "🎅🏻" }[key] || "🙂", elo, ...o });
const pip = (o) => B("pip", 1100, o), robo = (o) => B("robo", 1455, o), prof = (o) => B("prof", 1800, o);
const santa = (o) => B("santa", 1125, { guest: true, ends: "2026-12-27", ...o }), sint = (o) => B("sint", 1200, o), gast = (o) => B("gast", 1950, { guest: true, ...o });
const pick = (list) => { const L = X.t2Lineup(list); return L && L.keys.join(" "); };
// jouw niveau = de bot die klaarstaat op de ladder: nieuw (niemand verslagen) = Pip; Pip verslagen = Robo; Robo verslagen = Prof
const NEW = {}, ROBO = { pip: { w: 1 } }, PROF = { pip: { w: 2 }, robo: { w: 1 } };
const lv = (lvl, ...bots) => bots.map((b) => ({ ...b, ...(lvl[b.key] || {}) }));

test("2v2 — telregel: per team het gemiddelde van de twee scores, afgerond zoals Postgres (db/286 _ko_resolve)", () => {
  const S = KO._.t2Score;
  assert.equal(S(5000, 4000), 4500);
  assert.equal(S(4975, 0), 2488, "4975 + 0 = 2487,5 → 2488 (round in Postgres = half van nul af; voor ≥ 0 hetzelfde als Math.round)");
  assert.equal(S(0, 0), 0); assert.equal(S(5000, 5000), 5000);
  assert.equal(S(4925, 4900), 4913);
  // de schade en de levens volgen de teamscores zoals bij 1 tegen 1 (mine/theirs = de teamscores)
  const g = { mine: [S(5000, 4000), S(1000, 0)], theirs: [S(4900, 3900), S(4000, 4000)], hp_max: 6000 };
  assert.deepEqual(plain(KO._.hpPath(g)), [[6000, 6000], [6000, 5900], [6000 - 3500, 5900]]);
  // de server en de client rekenen hetzelfde (db/286): round((score1 + score2) / 2.0)::smallint
  if (existsSync(join(dir, "..", "..", "jaardle-tools", "db", "286_ko_2v2.sql"))) {
    const sql = readFileSync(join(dir, "..", "..", "jaardle-tools", "db", "286_ko_2v2.sql"), "utf8");
    assert.match(sql, /g\.a_scores := g\.a_scores \|\| round\(\(public\._ko_score\(g\.a_years\[v_r\] - v_true\) \+ public\._ko_score\(\(g\.t2->'y'->0->>\(v_r - 1\)\)::int - v_true\)\) \/ 2\.0\)::smallint;/);
    assert.match(sql, /g\.b_scores := g\.b_scores \|\| round\(\(public\._ko_score\(\(g\.t2->'y'->1->>\(v_r - 1\)\)::int - v_true\) \+ public\._ko_score\(\(g\.t2->'y'->2->>\(v_r - 1\)\)::int - v_true\)\) \/ 2\.0\)::smallint;/);
  }
});

test("2v2 — de opstelling: drie vaste bots = jij + Robo tegen Pip & Prof; nieuw of zwak = jij + Prof (de sterkste) tegen Pip & Robo; nooit jij + Pip", () => {
  assert.equal(pick(lv(NEW, pip(), robo(), prof())), "prof pip robo", "nieuw: de sterkste bot als maatje");
  assert.equal(pick(lv(ROBO, pip(), robo(), prof())), "robo pip prof");
  assert.equal(pick(lv(PROF, pip(), robo(), prof())), "robo pip prof", "sterk: niet jij + Pip (kansloos), maar jij + Robo");
  // achter tegen Robo (en Pip ooit verslagen) = de ladder zakt naar Pip = zwak: weer Prof als maatje
  assert.equal(pick(lv({ pip: { w: 1 }, robo: { l: 2 } }, pip(), robo(), prof())), "prof pip robo");
  // de volgorde van de lijst doet er niet toe (op elo, niet op naam of plek)
  assert.equal(pick(lv(ROBO, prof(), pip(), robo())), "robo pip prof");
  for (const L of [NEW, ROBO, PROF]) assert.notEqual(X.t2Lineup(lv(L, pip(), robo(), prof())).mate.key, "pip", "Pip is nooit het maatje bij de drie vaste");
  const p = X.t2Lineup(lv(ROBO, pip(), robo(), prof())).p;
  assert.ok(p > 0.55 && p < 0.75, `jullie winkans volgens het model (${p})`);
});

test("2v2 — de opstelling is generiek: een gast (Santa) staat altijd in de schijnwerper, ook een vierde of een sterke gast werkt (zelfde keuzes als sim/rule.py)", () => {
  // Santa (kerst, gast, 1125): nieuw → jij + Prof tegen Santa & Robo; Robo-niveau → jij + Santa tegen Pip & Robo; Prof-niveau → jij + Santa tegen Pip & Prof
  assert.equal(pick(lv(NEW, pip(), robo(), prof(), santa())), "prof santa robo");
  assert.equal(pick(lv(ROBO, pip(), robo(), prof(), santa())), "santa pip robo");
  assert.equal(pick(lv(PROF, pip(), robo(), prof(), santa())), "santa pip prof");
  // een sterke gast (1950): nieuw → hij is je maatje; Prof-niveau → hij zit in het duo
  assert.equal(pick(lv(NEW, pip(), robo(), prof(), gast())), "gast pip prof");
  assert.equal(pick(lv(ROBO, pip(), robo(), prof(), gast())), "gast robo prof");
  assert.equal(pick(lv(PROF, pip(), robo(), prof(), gast())), "prof gast robo");
  // twee gasten: allebei erin
  for (const L of [NEW, ROBO, PROF]) { const k = pick(lv(L, pip(), robo(), prof(), santa(), gast())).split(" "); assert.ok(k.includes("santa") && k.includes("gast"), k.join(" ")); }
  // vier vaste bots (een nieuwe op de ladder, geen gast): drie van de vier, nog steeds op sterkte
  assert.equal(pick(lv(NEW, pip(), sint(), robo(), prof())), "prof sint robo");
  assert.equal(pick(lv(ROBO, pip(), sint(), robo(), prof())), "robo pip prof", "Pip verslagen = de volgende op de ladder (Sint 1200) klaar: jouw niveau 1200");
  assert.equal(pick(lv({ pip: { w: 1 }, sint: { w: 1 } }, pip(), sint(), robo(), prof())), "robo sint prof", "Robo klaar");
  // een gast vooraan in het duo (zijn tint is die van het duo), anders de laagste elo
  assert.deepEqual(plain(X.t2Lineup(lv(NEW, pip(), robo(), prof(), santa())).duo.map((b) => b.key)), ["santa", "robo"]);
  // minder dan drie bots, of een verdwenen bot (ended): geen 2v2 met hem
  assert.equal(X.t2Lineup([pip(), robo()]), null);
  assert.equal(X.t2Lineup([pip(), robo(), prof({ ended: true })]), null);
  assert.ok(!pick(lv(ROBO, pip(), robo(), prof(), santa({ ended: true }))).includes("santa"));
  // jullie winkans volgens hetzelfde model (Robo zegt hem in het aftellen): sterker maatje = meer kans
  assert.ok(X.t2Chance([prof(), pip(), robo()]) > X.t2Chance([robo(), pip(), prof()]));
  assert.equal(X.t2Chance([pip(), robo()]), null);
});

test("2v2 — de bot-pop-up: ⚡ Knock-out · 👥 2v2 · ⚔️ Best of 5, één regel met de opstelling (tik = beginnen), onthouden; elders geldt ⚡", () => {
  X.setHost(host());
  X.applyList({ items: [], h2h: {}, targets: [], bots: lv(ROBO, pip(), robo(), prof()), t2: { w: 2, l: 1 } });
  X.setBotMode("t");
  assert.equal(X.botMode(), "t"); assert.equal(X.vsMode(), "k");
  const L = X.t2Lineup();
  const row = X.t2OptHtml(T, L);
  assert.match(row, /^<button type="button" class="dl-opt bot-opt t2-opt" data-t2="robo,pip,prof">/, "de hele regel = beginnen, met de drie sleutels");
  assert.match(row, /<b>Jij \+ Robo<\/b><small>tegen<span class="t2-vsf">[^]*<\/span>Pip &amp; Prof<\/small>/, "jij + je maatje, tegen het duo (gezichtjes + namen)");
  assert.match(row, /<span class="bo-say">„Elke gok in precies 10 seconden\. Biep\.”<\/span>/, "de zin van je maatje (bestaand)");
  assert.match(row, /<span class="bo-rec up">2–1<\/span>/, "je stand in 2v2");
  // de strook: drie vormen in de bot-pop-up, twee bij een vriend (daar geldt ⚡ als 2v2 gekozen is)
  const pop3 = X.dkHtml(T, { t2: true }), pop2 = X.dkHtml(T, { rated: true });
  assert.match(pop3, /class="bm-seg m3"[^]*data-v="k" aria-checked="false"[^]*data-v="t" aria-checked="true"><span class="bm-i" aria-hidden="true">👥<\/span>2v2<\/button>[^]*data-v="b" aria-checked="false"/);
  assert.doesNotMatch(pop2, /2v2/);
  assert.match(pop2, /data-v="k" aria-checked="true"/, "een vriend: ⚡ Knock-out");
  // de kaart van de bot die klaarstaat in Duels (t2: de lege staat heeft alleen deze kaart): ook 👥; in 2v2 toont hij de opstelling
  const card = X.botCardHtml(T, X.listBots()[1], { t2: true });
  assert.match(card, /^<div class="dl-card inc bot t2c" data-act="t2go" data-t2="robo,pip,prof"><div class="vb t2c"/);
  assert.match(card, /<b>Jij &amp; Robo<\/b>[^]*<b>Pip &amp; Prof<\/b>/, "de band: jullie tweeën tegen het duo");
  assert.match(card, /<small><b>Jij \+ Robo<\/b><span class="bm-mini">[^]*data-bmode="t" aria-checked="true"[^]*<span class="bm-n">2v2<\/span><\/span><br>tegen Pip &amp; Prof<\/small>/);
  assert.match(card, /<button type="button" class="dl-go" data-act="t2go" data-t2="robo,pip,prof">Speel<\/button>/);
  // de kaart op het eindscherm van de daily (geen t2) blijft 1 tegen 1: ⚡ of ⚔️, en ⚡ staat aan als 2v2 gekozen is
  assert.match(X.botCardHtml(T, X.listBots()[1]), /data-bmode="k" aria-checked="true"[^]*<span class="bm-n">Knock-out/);
  assert.doesNotMatch(X.botCardHtml(T, X.listBots()[1]), /2v2|👥/);
  X.setBotMode("k");
  assert.match(X.botCardHtml(T, X.listBots()[1], { t2: true }), /data-bmode="k" aria-checked="true"[^]*data-bmode="t" aria-checked="false"[^]*<span class="bm-n">Knock-out/, "in Duels ⚡ 👥 ⚔️, ook in ⚡");
  assert.match(DUEL, /if \(act === "t2go"\) \{   \/\/ ⚡ db\/286: 2v2 van de kaart \(de opstelling\)\n\s+gc\("duel-bot-card-2v2", "Duel: ready 2v2 started from Duels"\);\n\s+return t2Go\(\(b\.dataset\.t2 \|\| ""\)\.split\(","\)\);/);
  assert.match(DUEL, /const t2 = e\.target\.closest\("\[data-t2\]"\);   \/\/ ⚡ db\/286: de opstelling van 2v2\n\s+if \(t2\) \{ H\.closeModal\(BOTS_ID\); return t2Go\(t2\.dataset\.t2\.split\(","\)\); \}/);
  assert.match(DUEL, /return H\.ko\?\.\(\)\.then\(\(K\) => K\.teamStart\?\.\(H, keys, false, \{ theme: pickedTheme\(\) \}\)\)/, "in de gekozen jaren");
  assert.match(KOSRC, /K\.gc\("ko-2v2-" \+ keys\.map\(\(k\) => String\(k\)\.replace\(\/\[\^a-z0-9\]\/g, ""\)\)\.join\("-"\), "Knockout 2v2: started against bots"\);/, "meetpunt ko-2v2-<maatje>-<duo1>-<duo2>");
  assert.match(KOSRC, /call\("ko_team_start", \{ p_team: keys, \.\.\.\(o\.theme \? \{ p_theme: o\.theme \} : \{\}\) \}\)/);
});

// een 2v2 zoals ko_get hem geeft (db/286): Robo is je maatje, Pip & Prof het duo
const T2G = (o = {}) => ({ code: "KT2ABC", state: "live", me: "a", round: 3, round_at: new Date(Date.now() - 4000).toISOString(), deadline: null, hp: 6000, opp_hp: 4200, hp_max: 6000,
  opp_name: "Pip", opp_flair: "🐣", bot: "pip", bot_elo: 1100, mine: [4500, 2488], theirs: [3600, 4000], my_years: [1910, 1500], answers: [1912, 1530],
  t2: { bots: [{ key: "robo", name: "Robo", flair: "🤖", elo: 1455, on: true }, { key: "pip", name: "Pip", flair: "🐣", elo: 1100, on: true }, { key: "prof", name: "Prof", flair: "🧠", elo: 1800, on: true }],
        ok: [true, false, true], y: [[1872, 1530], [1950, 1525], [1890, 1537]] }, ...o });

test("2v2 — de strook: per kant twee gezichtjes (✓ = gegokt), één levensbalk; geen jaartallen, de klok pas als een heel team klaar is", () => {
  const h = host({ state: () => ({ duel: { code: "KT2ABC", round: 3, ko: true }, done: false }) });
  const s = KO._.strip4(h, T2G());
  assert.equal((s.match(/class="db-av/g) || []).length, 4, "vier gezichtjes");
  assert.equal((s.match(/class="t2-ok"/g) || []).length, 2, "Robo en Prof gokten (✓), jij en Pip nog niet");
  assert.match(s, /--hp:100;[^]*--hp:70;/, "jullie 6000, het duo 4200");
  assert.doesNotMatch(s, /1[5-9]\d\d|ko-clock/, "geen jaartallen, nog geen klok");
  assert.match(s, /ko-dots/);
  // jij gokte (en je maatje): wachten op het duo (alleen wie nog niet gokte)
  const hd = host({ state: () => ({ duel: { code: "KT2ABC", round: 3, ko: true }, done: true }) });
  assert.match(KO._.strip4(hd, T2G({ t2: { ...T2G().t2, ok: [true, false, true] } })), /Wachten op Pip/);
  assert.equal(KO._.waitName(hd, T2G()), "Pip");
  assert.equal(KO._.waitName(hd, T2G({ t2: { ...T2G().t2, ok: [false, false, true] } })), "Robo & Pip", "ook je maatje kan nog moeten gokken");
  // de klok loopt (een heel team klaar): alleen het getal
  const c = KO._.strip4(hd, T2G({ deadline: new Date(Date.now() + 9000).toISOString() }));
  assert.match(c, /<span class="ko-t">…<\/span>[^]*ko-clock/);
  // de kop: ⚡ 2v2
  assert.match(KOSRC, /⚡ \$\{T2\(g\) \? `2v2\$\{m \? ` \$\{m\.ico\}` : ""\}`/);
});

test("2v2 — de uitslag (A, twee kaartjes): per kant beide gokken met gezichtje in de kleur van de afstand, hun scores als chips, de teamscore en de schade", () => {
  const h = host({ flairHtml: (f) => f });
  X.setHost(h);
  const g = T2G({ round: 3, mine: [4500, 2488, 4688], theirs: [3600, 4000, 4750], my_years: [1910, 1500, 1520], answers: [1912, 1530, 1520],
    t2: { ...T2G().t2, ok: [false, false, false], y: [[1872, 1530, 1545], [1950, 1525, 1535], [1890, 1537, 1525]] } });
  const r = KO._.showHtml(h, g, 3);
  assert.match(r, /<b class="ks-yr ks-ans delta-badge correct">1520<\/b>/, "het echte jaar");
  assert.match(r, /<div class="ks-g me t2-g"><b class="ks-yr delta-badge correct t2-c"><span class="db-av"[^>]*>J<\/span>1520<\/b><b class="ks-yr delta-badge warm t2-c"><span class="db-av fl"[^>]*>🤖<\/span>1545<\/b><\/div>/,
    "jij precies goed (groen), Robo 25 ernaast");
  assert.match(r, /<div class="ks-g op t2-g"><b class="ks-yr delta-badge warm t2-c">1535<span/, "Pip 15 ernaast, het jaartal voor het gezichtje");
  assert.match(r, /<div class="ks-s me lose"><strong class="dmg">−62<\/strong><small><span class="ks-pen delta-badge correct t2-pts" data-v="5000">5000<\/span><span class="ks-pen delta-badge warm t2-pts" data-v="4375">4375<\/span><\/small><\/div>/,
    "jullie: 5000 en 4375 = 4688 (het gemiddelde), het duo 4750: 62 schade voor jullie");
  assert.match(r, /<div class="ks-s op win"><strong>4750<\/strong><small><span class="ks-pen delta-badge warm t2-pts" data-v="4625">4625<\/span><span class="ks-pen delta-badge near t2-pts" data-v="4875">4875<\/span><\/small><\/div>/,
    "het duo: 4625 en 4875 → 4750");
  assert.match(r, /<div class="ks-nb me lose"><span class="t2-nbav">[^]*<\/span><b>Jij &amp; Robo<\/b><\/div><div class="ks-nb op"><b>Pip &amp; Prof<\/b>/);
  const q = KO._.roundOf(g, 3);
  assert.equal(q.x, 62); assert.equal(q.who, "me");
  assert.deepEqual(plain(q.t2.me.map((p) => p.pts)), [5000, 4375]); assert.deepEqual(plain(q.t2.op.map((p) => p.pts)), [4625, 4875]);
  assert.equal(KO._.t2Score(...q.t2.me.map((p) => p.pts)), g.mine[2], "de chips en de teamscore kloppen met elkaar");
  assert.equal(KO._.t2Score(...q.t2.op.map((p) => p.pts)), g.theirs[2]);
  assert.equal(q.mvp.bot.key, "prof", "de ronde won het duo, Prof zat het dichtst bij");
  // de regel na de laag: de twee gezichtjes van wie schade kreeg (jij en Robo)
  assert.match(KO._.lineHtml(h, g, 3), /<span class="ka-who me"><span class="t2-avs"><span class="db-av"[^>]*>J<\/span><span class="db-av fl"[^>]*>🤖<\/span><\/span><em class="">−62<\/em>/);
  // geen gok = een grijs kaartje met een streep, 0 punten
  const none = KO._.showHtml(h, { ...g, my_years: [1910, 1500, null] }, 3);
  assert.match(none, /<b class="ks-yr delta-badge none t2-c"><span class="db-av"[^>]*>J<\/span>—<\/b>/);
  assert.match(none, /data-v="0">0<\/span>/);
});

test("2v2 — het K.O.-scherm: band van vier (wie verloor grijs, met sterretjes), hun eigen laatste woord, per ronde wie hem won, revanche met dezelfde drie", () => {
  const h = host({ openModal() {}, closeModal() {}, flairHtml: (f) => f });
  X.setHost(h);
  const done = T2G({ state: "done", winner: "me", round: 3, hp: 3100, opp_hp: 0, finished_at: new Date().toISOString(), deadline: null,
    mine: [4500, 2488, 4688], theirs: [3600, 4000, 0], my_years: [1910, 1500, 1520], answers: [1912, 1530, 1520],
    t2: { ...T2G().t2, ok: null, y: [[1872, 1530, 1545], [1950, 1525, null], [1890, 1537, 900]] } });
  // het levensverloop: de teamnamen, en per ronde het gezichtje van wie hem won (de beste gok van het team zonder schade)
  const l = KO._.lifeHtml(h, done);
  assert.match(l, /<div class="ko-life t2"/);
  assert.match(l, /<span><i><\/i>Jij &amp; Robo<\/span><span><i class="op"><\/i>Pip &amp; Prof<\/span>/);
  assert.match(l, /<b>R1<\/b><small>×1<\/small><span class="db-av t2-w"/, "ronde 1: jullie (jij, 2 ernaast)");
  assert.match(l, /<b>R2<\/b><small>×1<\/small><span class="db-av t2-w op fl" aria-hidden="true">🐣<\/span>/, "ronde 2: het duo; Pip zat het dichtst bij");
  // de band van vier: de opstelling in volgorde (Jij, Robo ⚡ Pip, Prof), sterretjes bij het duo
  const b = KO._.band4(h, done, "K.O.", " ko-end");
  assert.match(b, /<span class="vb-side me"><span class="t2-m" data-k="me">[^]*<b>Jij<\/b><\/span><span class="t2-m" data-k="robo">[^]*<b>Robo<\/b><\/span><\/span>/);
  assert.match(b, /<span class="vb-side op"><span class="t2-m" data-k="prof"><span class="t2-dz"[^]*<span class="t2-m" data-k="pip"><span class="t2-dz"/, "row-reverse: Pip bij de naad");
  assert.doesNotMatch(b.split('vb-side op')[0], /t2-dz/, "geen sterretjes bij de winnaars");
  assert.match(KO._.band4(h, { ...done, winner: "opp" }, "K.O.", " ko-end lost").split('vb-side op')[0], /t2-dz/, "verloren: sterretjes bij jullie");
  // de zinnen: alleen bestaande (BOT_TXT), elk uit zijn eigen kant: Robo (won) "lose", Pip en Prof (verloren) "win"
  const src = KOSRC.slice(KOSRC.indexOf("function showEnd4("), KOSRC.indexOf("function showEnd(g)"));
  assert.match(src, /t2Say\(b\[0\], last\(b\[0\], won\), "me"\) \+ t2Say\(b\[1\], last\(b\[1\], !won\), "op"\) \+ t2Say\(b\[2\], last\(b\[2\], !won\), "op wide"\)/);
  assert.match(src, /pickOf\(theyWon \? B\.lose : B\.win, g\.code \+ ":" \+ x\.key\)/);
  assert.doesNotMatch(src, /pzEnd|drLine|duelAchv|rxRow|botFirst|nextBot/, "geen prijs, rating, prestaties, reacties of volgende bot");
  assert.match(src, /teamStart\(H, b\.map\(\(x\) => x\.key\), true, \{ theme: g\.theme \|\| null \}\)/, "revanche: dezelfde drie, dezelfde jaren");
  assert.match(src, /const can = b\.every\(\(x\) => x\.on !== false\);/, "een gast die weg is: geen revanche");
  assert.match(src, /<h2>\$\{esc\(!g\.winner \? T\.draw : won \? T\.koWin : T\.youKo\)\}<\/h2>/, "bestaande titels (geen nieuwe zinnetjes)");
});

test("2v2 — geluid: na een gewonnen 2v2 de verslagen-kreetjes van het hele duo na elkaar, daarna de noten; in het aftellen je maatje en een bot van het duo", () => {
  assert.match(KOSRC, /for \(const k of \[\]\.concat\(bot \|\| \[\]\)\) \{ const d = A\.cry\?\.\(b, k, t, true\) \|\| 0; if \(d\) \{ w = t \+ d - 0\.06; t \+= d \+ 0\.1; \} \}/);
  assert.match(KOSRC, /sfx\(`ko:\$\{g\.code\}`, g\.winner \? "ko" : "draw", won, won \? \[b\[1\]\.key, b\[2\]\.key\] : null\)/);
  assert.match(KOSRC, /cry2: \(b, mate, op\) => \{ A\.cry\?\.\(b, mate, 0\.3\); A\.cry\?\.\(b, op, 1\.3\); \}/);
});

test("2v2 — server db/286: de app roept ko_team_start met [maatje, duo1, duo2]; de klok pas als een heel team klaar is; telt nergens mee", { skip: !existsSync(join(dir, "..", "..", "jaardle-tools", "db", "286_ko_2v2.sql")) }, () => {
  const sql = readFileSync(join(dir, "..", "..", "jaardle-tools", "db", "286_ko_2v2.sql"), "utf8");
  assert.match(sql, /create or replace function public\.ko_team_start\(p_team text\[\], p_client uuid default null, p_theme text default null\)/);
  assert.match(sql, /grant execute on function public\.ko_team_start\(text\[\], uuid, text\) to anon, authenticated;/);
  for (const f of ["_ko_t2_at(public.ko_games, integer)", "_ko_t2_play(public.ko_games, integer)", "_ko_t2_step(public.ko_games)", "_ko_t2_due(public.ko_games)"])
    assert.ok(sql.includes(`revoke all on function public.${f} from public, anon, authenticated;`), f);
  assert.match(sql, /elsif \(v_a or v_b\) and g\.deadline is null then\n\s+update public\.ko_games set deadline = now\(\) \+ interval '15 seconds'/, "een heel team klaar = de klok");
  assert.match(sql, /x\.b_user = p_bot and x\.a_user = p_uid and x\.state = 'done' and x\.winner = 'a' and x\.t2 is null\)/, "telt niet voor de prijs van een gast");
  assert.equal((sql.match(/x\.b_user = b\.id and x\.state = 'done' and x\.t2 is null/g) || []).length, 2, "niet in de stand per bot (duel_list + get_daily_bots)");
  assert.match(sql, /'pz', case when v_bot\.prize is not null and g\.t2 is null/);
  assert.match(sql, /'ok', case when g\.state = 'live' and g\.round >= 1 then jsonb_build_array\(/, "alleen ✓, nooit het jaartal van een lopende ronde");
});
