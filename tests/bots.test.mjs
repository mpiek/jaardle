// Tests voor tijdelijke bots (db/244, 29/11/2026): een gast naast de ladder (Sint), zijn pakket /bot-<key>.js, een verdwenen bot, de prijs
// (Pepernoten voor 5 gewonnen partijen) met de voortgang en de tweede reactieregel, en zijn kreetje. Geen DB, geen echte DOM: duel.js, ko.js
// en het pakket draaien samen in een vm met een kale window (zoals tests/ko.test.mjs). Het venster zelf staat op de server (db/244 _bots_sync,
// proefdraai in jaardle-tools); hier: wat de client met guest / ends / ended / pz / bot_on / rx doet.
import { test } from "node:test";
import vm from "node:vm";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const dir = dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(join(dir, "..", f), "utf8");
const DUEL = read("duel.js"), KOSRC = read("ko.js"), GAME = read("game.js");
const PACKS = readdirSync(join(dir, "..")).filter((f) => /^bot-[a-z0-9]+\.js$/.test(f));
const EMOJI_SCAN = (read("tools/build-emoji-font.py").match(/^SCAN = .*$/m) || [""])[0];   // 🎅 db/284: welke bestanden de fontbouwer leest
const plain = (x) => JSON.parse(JSON.stringify(x));

// ── een nep-AudioContext (zoals tests/ko.test.mjs): currentTime = 10, elke bron wordt gelogd met start/stop/offset ──
function audioCtx(log) {
  const param = (name) => {
    let last = -Infinity;
    const chk = (v, t, exp) => {
      if (!Number.isFinite(v) || !Number.isFinite(t) || t < 0) log.errs.push(`${name}: ${v}@${t}`);
      if (exp && !(v > 0)) log.errs.push(`${name}: exponentieel naar ${v}`);
      if (t < last - 1e-9) log.errs.push(`${name}: tijd terug (${t} < ${last})`);
      last = t;
    };
    const p = { setValueAtTime: (v, t) => chk(v, t, false), linearRampToValueAtTime: (v, t) => chk(v, t, false), exponentialRampToValueAtTime: (v, t) => chk(v, t, true), setTargetAtTime() {} };
    let val = 1;
    Object.defineProperty(p, "value", { get: () => val, set: (v) => { val = v; if (name === "gain") log.vals.push(v); if (name === "filter-f" || name === "osc-f") log.freqs.push(v); } });
    return p;
  };
  return class Ctx {
    constructor() { this.currentTime = 10; this.sampleRate = 8000; this.state = "running"; this.destination = this.node(); }
    node(x = {}) { return { context: this, connect() {}, disconnect() {}, ...x }; }
    source(kind, x) { const r = { kind }; log.src.push(r); return this.node({ ...x, start: (t, off = 0) => Object.assign(r, { t, off }), stop: (t) => { r.end = t; } }); }
    createGain() { return this.node({ gain: param("gain") }); }
    createDynamicsCompressor() { return this.node({ threshold: param("thr"), knee: param("knee"), ratio: param("ratio"), attack: param("att"), release: param("rel") }); }
    createBuffer(ch, n, sr) { const d = new Float32Array(n); log.bufs.push({ n, sr }); return { duration: n / sr, getChannelData: () => d }; }
    createBufferSource() { return this.source("noise", { buffer: null }); }
    createOscillator() { return this.source("osc", { type: "sine", frequency: param("osc-f"), detune: param("det"), setPeriodicWave() {} }); }
    createPeriodicWave() { return {}; }
    createBiquadFilter() { return this.node({ type: "", Q: param("Q"), frequency: param("filter-f") }); }
    createStereoPanner() { return this.node({ pan: param("pan") }); }
    resume() { return Promise.resolve(); }
    suspend() { return Promise.resolve(); }
  };
}

// duel.js + ko.js (+ de pakketten) in één vm; els = de modals die ze maken (innerHTML na het tekenen)
function load({ packs = true, audio = false } = {}) {
  const els = {}, timers = [], log = { src: [], errs: [], vals: [], freqs: [], bufs: [] };
  const mk = () => ({ hidden: true, textContent: "", innerHTML: "", dataset: {}, setAttribute() {}, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [],
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, style: { setProperty() {} }, remove() {} });
  const doc = { hidden: false, head: { appendChild() {} }, body: { setAttribute() {}, removeAttribute() {}, appendChild(e) { if (e.id) els[e.id] = e; }, classList: { add() {}, remove() {} } },
    getElementById: (id) => els[id] || null, querySelector: () => null, querySelectorAll: () => [], createElement: mk, addEventListener() {}, removeEventListener() {} };
  const win = { addEventListener() {}, ...(audio ? { AudioContext: audioCtx(log) } : {}) };
  const ctx = vm.createContext({ window: win, document: doc, localStorage: { getItem: (k) => (k === "jaardle:duelsfx" ? "1" : null), setItem() {} }, performance: { now: () => 0 },
    Float32Array, String, Object, Array, Math, Date, Number, JSON, Intl, Set, Map, URL, encodeURIComponent, CustomEvent: class { constructor(t) { this.type = t; } },
    setTimeout: (f, ms) => { timers.push({ f, ms }); return timers.length; }, clearTimeout() {}, setInterval: () => 0, clearInterval() {} });
  vm.runInContext(DUEL, ctx);
  vm.runInContext(KOSRC, ctx);
  if (packs) for (const f of PACKS) vm.runInContext(read(f), ctx);
  return { KO: win.KO, Duel: win.Duel, els, log, win };
}
const host = (o = {}) => ({ lang: "nl", intl: "nl-NL", loggedIn: true, myName: () => "Noor", myFlair: () => null, myRating: () => null, faceHue: () => 190,
  flairHtml: (f) => `<i>${f}</i>`, state: () => null, openModal() {}, closeModal() {}, rpc: async () => null, ...o });
const LADDER = [{ key: "pip", k: "kp", name: "Pip", flair: "🐣", elo: 1100, w: 3, l: 0 }, { key: "robo", k: "kr", name: "Robo", flair: "🤖", elo: 1455, w: 1, l: 2 },
                { key: "prof", k: "kf", name: "Prof", flair: "🧠", elo: 1800, w: 0, l: 0 }];
// Sint zoals duel_list hem geeft (db/244 _bot_meta): gast, zijn laatste dag, zijn prijs; jouw stand: ⚡ 2–1, ⚔️ 1–0 = 3 gewonnen partijen
const SINT = { key: "sint", k: "ks", name: "Sint", flair: "b:sint", elo: 1400, w: 2, l: 1, bw: 1, bl: 0, guest: true, ends: "2026-12-06", pz: { rx: 7, of: 5 } };
const FACE_HUES = [8, 28, 42, 168, 190, 262, 292, 330];   // = game.js (de test in duel.test.mjs bewaakt dat duel.js dezelfde heeft)
const faceHue = (n) => { let h = 0; for (const c of String(n)) h = (h * 31 + c.charCodeAt(0)) % 360; return FACE_HUES[h % FACE_HUES.length]; };

test("🤖 bot-*.js — elk pakket: vijf talen, de vaste momenten, geen jaartallen of plekhouders, zijn zin, kreetje als data, gezichtje, eigen tint", () => {
  assert.ok(PACKS.includes("bot-sint.js"), "Sint heeft een pakket");
  const { KO, Duel, win } = load();
  const base = KO.botCopy("nl").pip, MOM = Object.keys(base).filter((k) => k !== "think2").sort();
  const builtinHues = ["Pip", "Robo", "Prof"].map(faceHue);
  for (const f of PACKS) {
    const key = f.slice(4, -3), P = win.BotPacks?.[key];
    assert.ok(P, `${f}: meldt zich in window.BotPacks.${key}`);
    assert.deepEqual(Object.keys(P.txt).sort(), ["de", "en", "es", "nl", "pt"], `${f}: vijf talen`);
    for (const [l, m] of Object.entries(P.txt)) {
      assert.deepEqual(Object.keys(m).filter((k) => k !== "think2").sort(), MOM, `${f} ${l}: dezelfde momenten als de vaste bots`);
      for (const [k, v] of Object.entries(m)) for (const t of [].concat(v)) {
        assert.ok(typeof t === "string" && t.trim() && !/undefined|NaN/.test(t), `${f} ${l}.${k}: leeg of kapot`);
        assert.ok(!/\d/.test(t), `${f} ${l}.${k}: geen cijfers (dus geen jaartallen): ${t}`);
        assert.ok(!/[|{}]/.test(t), `${f} ${l}.${k}: geen voorwaarden of plekhouders (die horen bij Pip/Robo/Prof)`);
        assert.ok(t.length <= 56, `${f} ${l}.${k}: kort (een bubbel): ${t.length}`);
      }
      assert.equal(KO.botCopy(l)[key], m, `${f} ${l}: ko.js geeft zijn zinnen (botCopy) door`);
      assert.ok(P.say[l] && !/\d/.test(P.say[l]) && Duel.copy(l).botQ(P.say[l]).length > P.say[l].length, `${f} ${l}: zijn zin in de pop-up`);
    }
    // het kreetje: data (geen functie), ≤ 0,6 s, eindige getallen, ruis past in de buffer van 1 s, volume in dezelfde orde als de andere kreetjes
    const c = P.cry;
    assert.ok(c && Array.isArray(c.parts) && c.parts.length && c.len > 0 && c.len <= 0.6 && c.fl > c.len && c.fl <= 1.2, `${f}: kreetje (len ${c?.len}, fl ${c?.fl})`);
    assert.ok(c.g >= 0.1 && c.g <= 0.6 && c.gf >= 0.1 && c.gf <= 0.6, `${f}: volume t.o.v. de 3-2-1-piep (${c.g}, ${c.gf})`);
    for (const p of c.parts) {
      assert.ok(Number.isFinite(p.at) && p.at >= 0 && p.at < c.len, `${f}: begin binnen de kreet`);
      if (p.ty === "noise") assert.ok(p.f > 0 && p.dur > 0 && p.g > 0 && (p.off || 0) + p.dur * 1.8 + 0.03 <= 1, `${f}: ruis (in de buffer van 1 s, ook verslagen)`);
      else {
        assert.ok(["sine", "triangle", "sawtooth", "square", 0.5].includes(p.ty), `${f}: golfvorm ${p.ty}`);
        assert.ok(p.f.every(([t, v]) => t >= 0 && v > 0) && p.g.every(([t, v]) => t >= 0 && v >= 0 && v <= 1), `${f}: f en g eindig`);
      }
    }
    // het gezichtje: één SVG met een eigen klasse, geen scripts of verwijzingen; zijn tint is niet die van Pip, Robo of Prof
    if (P.face) {
      assert.equal((P.face.match(/<svg /g) || []).length, 1, `${f}: één SVG`);
      assert.match(P.face, /^<svg class="emoji-anim [a-z0-9]+" viewBox="0 0 128 128" aria-hidden="true">/, `${f}: emoji-anim + eigen klasse`);
      assert.ok(!/<script|href=|\sid=|url\(|<image/i.test(P.face), `${f}: geen scripts, ids of verwijzingen`);
      assert.ok(P.css && !/[<>]/.test(P.css), `${f}: CSS voor de beweging`);
    } else {   // 🎅 db/284: een gast met een gewone emoji als gezicht (bots.flair); die moet in het emoji-font (SCAN leest bot-*.js)
      assert.ok(typeof P.emoji === "string" && P.emoji && !/[\x00-\x7f]/.test(P.emoji), `${f}: zonder getekend gezicht een emoji`);
      assert.ok(EMOJI_SCAN.includes("bot-*.js"), `${f}: de fontbouwer leest bot-*.js`);
    }
    assert.ok(!builtinHues.includes(faceHue(P.name)), `${f}: eigen tint (${P.name} = ${faceHue(P.name)})`);
  }
  assert.equal(faceHue("Sint"), 190, "Sint is turkoois (Sinterklaas was 28, dezelfde als Prof)");
});

test("🎅 duel.js — de gast staat naast de ladder: klaar in Duels, eigen kaartje onder de ladder (t/m 6 dec · elo), geen niveau, geen ≈ jij, geen volgende", () => {
  const { Duel, els } = load();
  const X = Duel._, T = Duel.copy("nl"), h = host({ myRating: () => 1400 });
  X.setHost(h);
  X.applyList({ items: [], h2h: {}, targets: [], bots: [...LADDER, SINT] });
  assert.equal(X.readyBot()?.key, "sint", "zolang hij er is staat hij klaar (zijn \"tot deze bot er is deze promoten\")");
  assert.deepEqual(plain(Duel.kit.ladder().map((b) => b.key)), ["pip", "robo", "prof"], "de ladder kent geen gast");
  // de pop-up: drie ladder-regels met hun niveau, daaronder Sint in een eigen kaartje; ≈ jij alleen op de ladder (Robo, ook al is Sint 1400)
  X.openBots(T);
  const pop = els["modal-duel-bots"].innerHTML;
  const menu = pop.slice(pop.indexOf('class="dl-menu bot-menu"'), pop.indexOf('class="bot-guest"'));
  assert.equal((menu.match(/class="dl-opt bot-opt"/g) || []).length, 3);
  assert.match(menu, /Makkelijk · 1100[^]*Gemiddeld · 1455[^]*Sterk · 1800/, "de niveaus van de ladder blijven op hun plek");
  assert.match(menu, /<b>Robo <span class="bo-you">≈ jij<\/span><\/b>/);
  assert.ok(!menu.includes('data-bot="sint"'));
  const guest = pop.slice(pop.indexOf('class="bot-guest"'));
  assert.match(guest, /^class="bot-guest"><button type="button" class="dl-opt bot-opt" data-bot="sint">/);
  assert.match(guest, /<small>t\/m 6 dec · 1400<\/small>/, "op de plek van het niveau: tot wanneer");
  assert.match(guest, /<span class="bo-say">„Alles staat in het Grote Boek\. Ook de jaartallen\.”<\/span>/, "zijn zin uit het pakket");
  assert.match(guest, /<span class="bo-rec sx-rec"><span class="sx-prog" role="img" aria-label="Pepernoten: 3 van 5 partijen gewonnen">/, "rechts zijn prijs-voortgang");
  assert.ok(!/bo-you|Makkelijk|Gemiddeld|Sterk/.test(guest), "geen niveau, geen ≈ jij");
  // na een zege: de volgende op de ladder, nooit de gast; na een zege op de gast geen volgende
  assert.match(X.botNextHtml(T, { bot: "robo" }, { res: "w" }), /data-bot="prof"/);
  assert.equal(X.botNextHtml(T, { bot: "prof" }, { res: "w" }), "", "Prof blijft de sterkste: geen gast als volgende");
  assert.equal(X.botNextHtml(T, { bot: "sint" }, { res: "w" }), "");
  // de kaart in Wacht: "Sint daagt je uit" met de voortgang op de tweede regel (zonder account één regel)
  assert.match(X.listBody(T, [], "", null), /<div class="dl-card inc bot" data-act="botgo" data-bot="sint">[^]*<b>Sint daagt je uit<\/b>[^]*<br><span class="sx-prog"/);
  X.setHost(host({ loggedIn: false }));
  assert.match(X.botCardHtml(T, SINT), /<br><span class="sx-acct"><svg class="emoji-anim rx-still rxp"[^]*<span>Met een account tellen je zeges mee<\/span><\/span><\/small>/);
  X.openBots(T);
  assert.ok(!els["modal-duel-bots"].innerHTML.includes("sx-acct"), "zonder account in de pop-up rechts de gewone stand, geen lange regel");
  for (const l of Duel.langs()) { const c = Duel.copy(l); assert.ok(c.botUntil("6 dec").includes("6 dec") && c.pzAcct && c.pzProg("X", 3, 5).includes("3"), `${l}: teksten van de gast`); }
});

test("🎅 de promotie: Duel.daily.ready (eindscherm van Jaardle en van de Timeline-daily) kiest de gast; zonder gast de ladder, Bots uit = geen kaart", () => {
  const { Duel } = load();
  const h = host();
  assert.equal(Duel.daily.ready(h, [...LADDER, SINT]).key, "sint");
  assert.equal(Duel.daily.ready(h, [SINT, ...LADDER.map((b) => ({ ...b, w: 0, l: 0 }))]).key, "sint", "ook als je de ladder nog nooit speelde");
  assert.equal(Duel.daily.ready(h, LADDER.map((b) => ({ ...b, w: 0, l: 0 }))).key, "pip", "na het venster: de ladder zoals altijd");
  assert.equal(Duel.daily.ready(h, [...LADDER, { ...SINT, ended: true }]).key, "prof", "een verdwenen bot staat nooit klaar (Pip en Robo verslagen, Robo 1–2: Prof 0–0 is gelijk)");
  assert.match(GAME, /function recapBotReady\(db = dailyBots\) \{\n  const D = window\.Duel;\n  if \(teamBotsOff\(\) \|\| !D\?\.daily \|\| !db \|\| !db\.bots\.length\) return null;\n  try \{ return D\.daily\.ready\(duelHost\(\), db\.bots\) \|\| null; \}/,
    "het eindscherm vraagt duel.js welke bot klaarstaat (Bots uit in je team: geen)");
  assert.match(GAME, /const bot = recapBotReady\(db\);\n[^]*?return playCardsHtml\(bot, false, false, true, recapRndReady\(db\)\);/, "de Timeline-daily: dezelfde keuze (⚔️🎲 db/288: een mens die klaarstaat gaat voor)");
  assert.match(GAME, /if \(bot && isBotFace\(bot\.flair\)\) await withTimeout\(loadBotPack\(bot\.flair\.slice\(2\)\), 3000\)\.catch\(\(\) => null\);\n  return playCardsHtml\(bot,/,
    "3/12: in Timeline eerst het gezichtje van een gast, dan de rij (anders bleef het rondje leeg als de rij pas later in beeld kwam)");
});

test("🤖 een verdwenen bot (ended): niet klaar, niet in de pop-up, geen revanche en geen volgende; zijn spellen blijven bot (stand, label, 🤖-totaal)", () => {
  const { Duel, KO, els } = load();
  const X = Duel._, T = Duel.copy("nl"), h = host();
  X.setHost(h);
  const gone = { key: "sint", k: "ks", name: "Sint", flair: "b:sint", w: 4, l: 2, bw: 1, bl: 0, ended: true };
  X.applyList({ items: [], h2h: { ks: { kw: 4, kl: 2, kn: 6 }, kb: { w: 2, l: 1, n: 3 } }, targets: [], bots: [...LADDER, gone] });
  assert.deepEqual(plain(X.listBots().map((b) => b.key)), ["pip", "robo", "prof"]);
  assert.deepEqual(plain(X.goneBots().map((b) => b.key)), ["sint"]);
  assert.equal(X.readyBot()?.key, "prof");
  X.openBots(T);
  assert.ok(!els["modal-duel-bots"].innerHTML.includes('data-bot="sint"'), "niet meer te kiezen");
  const tot = X.standTotals([]);
  assert.deepEqual([tot.k.w, tot.k.l, tot.b.w, tot.b.l], [0, 0, 2, 1], "je stand tegen mensen telt zijn knock-outs niet (was: als mens)");
  assert.match(X.botFaceHtml(T), /<small class="up">9–4<\/small>/, "het 🤖-gezichtje: alle bots samen, ook hij (Pip 3–0, Robo 1–2, Sint 4–2 + 1–0)");
  // zijn knock-outs in de lijst: met het label "bot"
  const ko = { code: "KOLD01", state: "done", me: "a", opp: "ks", bot: "sint", opp_name: "Sint", opp_flair: "b:sint", winner: "me", hp: 300, opp_hp: 0,
    finished_at: new Date(Date.now() - 86400000).toISOString(), mine: [1, 2], theirs: [0, 0], my_years: [], their_years: [], answers: [] };
  X.applyList({ items: [], h2h: {}, targets: [], bots: [...LADDER, gone], ko: [ko] });
  X.setStand("k");
  assert.match(X.listBody(T, [], "", null), /<b>Sint<span class="ms-bot">bot<\/span><\/b>/);
  // het K.O.-scherm van zo'n spel (terugkijken): geen revanche (de server zou bad_bot zeggen) en geen volgende
  const kh = host({ openModal: (id) => { els[id].hidden = false; }, closeModal: (id) => { els[id].hidden = true; } });
  Duel.kit.setHost(kh);
  KO.review(kh, { ...ko, bot_on: false, finished_at: new Date().toISOString() });
  const end = els["modal-ko"].innerHTML;
  assert.ok(!/data-ko="re"/.test(end) && !/bot-next/.test(end), "geen Revanche, geen volgende");
  KO.review(kh, { ...ko, code: "KOLD02", bot: "robo", opp_name: "Robo", opp_flair: "🤖", bot_on: true, finished_at: new Date().toISOString() });
  assert.match(els["modal-ko"].innerHTML, /data-ko="re">⚡ Revanche<\/button>/, "een bot die er nog is: wel");
  // een Best of 5 tegen een verdwenen bot: geen revanche op de eindstand
  assert.match(DUEL, /`<div class="ep-btns\$\{af\}">` \+ \(d\.bot && d\.bot_on === false \? "" : `<button type="button" class="duel-btn" data-act="rematch"/);
});

test("🎁 de voortgang: bolletjes = gewonnen partijen (⚡ + ⚔️, een 5–0 is één); K.O.-scherm: +1 · k/5, bij de vijfde het prijsmoment, daarna niets; zonder account één regel", () => {
  const { Duel, KO, els } = load();
  const X = Duel._, T = Duel.copy("nl"), h = host({ openModal: (id) => { els[id].hidden = false; }, closeModal: (id) => { els[id].hidden = true; } });
  X.setHost(h); Duel.kit.setHost(h);
  const on = (html) => (html.match(/<i class="on"><\/i>/g) || []).length;
  assert.equal(on(X.pzHtml(T, SINT)), 3, "⚡ 2 zeges + ⚔️ 1 zege (een duel telt één keer, hoe het ook eindigde)");
  assert.equal(on(X.pzHtml(T, { ...SINT, w: 9, bw: 4 })), 5, "nooit meer dan vijf");
  assert.equal((X.pzHtml(T, SINT).match(/<i(?: class="on")?><\/i>/g) || []).length, 5, "vijf bolletjes");
  assert.equal(X.pzHtml(T, { ...SINT, pz: null }), "", "zonder prijs: niets");
  // het K.O.-scherm na een zege op Sint (pz van de server: n = je zeges tegen hem, deze erbij)
  X.applyList({ items: [], h2h: {}, targets: [], bots: [...LADDER, SINT] });
  const iso = () => new Date().toISOString();
  const won = (n, o = {}) => ({ code: "KSNT" + n + (o.code || ""), state: "done", me: "a", bot: "sint", bot_on: true, opp: "ks", opp_name: "Sint", opp_flair: "b:sint", winner: "me", hp: 900, opp_hp: 0,
    finished_at: iso(), now: iso(), mine: [4900, 4800], theirs: [100, 0], my_years: [], their_years: [], answers: [], pz: { rx: 7, of: 5, n }, ...o });
  KO.review(h, won(3));
  let end = els["modal-ko"].innerHTML;
  assert.match(end, /<p class="sx-end"><span class="sx-chip"><svg class="emoji-anim rx-still rxp"[^]*<b>\+1<\/b><span>· 3\/5<\/span><\/span><\/p>/, "+1 · 3/5");
  assert.ok(!/ko-prize/.test(end) && !/bot-first/.test(end), "geen prijs, en het chipje in plaats van \"Eerste zege op …\"");
  assert.ok(!/bot-next/.test(end), "na een gast geen volgende bot");
  KO.review(h, won(5));
  end = els["modal-ko"].innerHTML;
  assert.match(end, /<div class="ko-prize"><p class="ko-prize-h"><span class="ko-prize-e" aria-hidden="true"><svg class="emoji-anim rxp"[^]*<b>Nieuwe reactie · Pepernoten<\/b><small>Voor altijd in je knock-outs<\/small>/, "het prijsmoment bij de vijfde");
  assert.match(end, /<div class="ko-rx" aria-hidden="true">(<span[^>]*>[^<]+<\/span>){7}<i class="rx-sep"><\/i><span class="new"><svg/, "je reacties: de gewone zeven, het lijntje, de nieuwe erbij");
  KO.review(h, won(6));
  assert.ok(!/sx-chip|ko-prize/.test(els["modal-ko"].innerHTML), "die heb je al: niets meer");
  KO.review(h, won(3, { code: "L", winner: "opp", hp: 0, opp_hp: 700 }));
  assert.ok(!/sx-chip|ko-prize|sx-acct/.test(els["modal-ko"].innerHTML), "verloren: niets");
  KO.review(h, won(3, { code: "OLD", finished_at: new Date(Date.now() - 86400000).toISOString() }));
  assert.ok(!/sx-chip|ko-prize/.test(els["modal-ko"].innerHTML), "terugkijken: niets");
  const anon = host({ loggedIn: false, openModal: (id) => { els[id].hidden = false; }, closeModal() {} });
  KO.review(anon, won(null, { code: "ANON" }));
  assert.match(els["modal-ko"].innerHTML, /<p class="sx-end"><span class="sx-acct">[^]*Met een account tellen je zeges mee/, "zonder account: één regel");
  for (const l of KO.langs()) assert.ok(KO.copy(l).pzNew("Pepernoten").includes("Pepernoten") && KO.copy(l).pzSub, `${l}: het prijsmoment`);
  // dezelfde chip/prijs op de eindstand van een Best of 5 (duel.js vraagt het ko.js; geen revanche als de bot weg is)
  assert.match(KO.pzEnd(h, { rx: 7, of: 5, n: 2 }, true), /· 2\/5/);
  assert.equal(KO.pzEnd(h, { rx: 99, of: 5, n: 2 }, true), "", "een onbekende prijs: niets");
  assert.match(DUEL, /\(d\.bot && !again && o\.res === "w" && d\.pz \? `<div class="ep-pz\$\{af\}"><\/div>` : ""\)/);
  assert.match(DUEL, /pzBox\.outerHTML = K\.pzEnd\?\.\(H, d\.pz, true\) \|\| ""/);
});

test("🎁 de tweede reactieregel: alleen met de prijs (g.rx van de server, tegen een mens); 7 sturen alleen als je hem hebt; een onbekend nummer van de ander: niets", () => {
  const { Duel, KO } = load();
  const calls = [], h = host({ rpc: async (fn, a) => { calls.push([fn, a]); return null; } });
  Duel.kit.setHost(h);
  const g = { code: "KHUM01", state: "live", me: "a", round: 2, hp: 5000, opp_hp: 4000, hp_max: 6000, opp_name: "Sanne", opp_flair: null, mine: [4900], theirs: [4000] };
  const plainRow = KO._.rxRow(h, g);
  assert.equal((plainRow.match(/data-rx="/g) || []).length, 7, "zonder prijs: de gewone zeven");
  assert.ok(!plainRow.includes("rx-sep"));
  const row = KO._.rxRow(h, { ...g, rx: [7] });
  assert.match(row, /data-rx="5"[^>]*>g2g<\/button><i class="rx-sep" aria-hidden="true"><\/i><button type="button" class="rx-e" data-ko="rx" data-rx="7" aria-label="Pepernoten" title="Pepernoten"><svg class="emoji-anim rx-still rxp"/,
    "de gewone zeven precies zoals ze waren, dan het lijntje en Pepernoten (stil, zonder label)");
  assert.equal(KO._.rxRow(h, { ...g, rx: [42] }), plainRow, "een nummer dat deze app niet kent: niets erbij");
  // sturen
  KO._.react(h, g, 7);
  assert.equal(calls.length, 0, "zonder prijs geen 7");
  KO._.react(h, { ...g, rx: [7] }, 7);
  assert.deepEqual(plain(calls), [["ko_react", { p_code: "KHUM01", p_i: 7 }]]);
  assert.equal(KO._.rxKnown(7), true); assert.equal(KO._.rxKnown(6), true); assert.equal(KO._.rxKnown(9), false); assert.equal(KO._.rxKnown(-1), false);
  // het K.O.-scherm van een spel tegen een mens (de 5 minuten na afloop): dezelfde rij met de tweede regel
  const { KO: K2, Duel: D2, els } = load();
  const h2 = host({ openModal: (id) => { els[id].hidden = false; }, closeModal() {} });
  D2.kit.setHost(h2);
  K2.review(h2, { ...g, code: "KHUM02", state: "done", winner: "me", hp: 300, opp_hp: 0, finished_at: new Date().toISOString(), now: new Date().toISOString(), my_years: [], their_years: [], answers: [], rx: [7] });
  assert.match(els["modal-ko"].innerHTML, /<i class="rx-sep" aria-hidden="true"><\/i><button type="button" class="rx-e" data-ko="rx" data-rx="7"/, "ook op het K.O.-scherm");
  // tegen een bot: geen reacties (zoals altijd), dus ook geen tweede regel
  assert.doesNotMatch(KO._.stripHtml(h, { ...g, bot: "sint", rx: [7] }), /ko-rx/);
  // de ander stuurt 7: een bubbel met zijn tekening + de pepernoten (alleen als deze app hem kent: rxKnown); oude clients negeerden hem al
  assert.match(KOSRC, /if \(!p\.replayed && cur && cur\.code === p\.code && rxKnown\(p\.i\)\) \{ bubble\("op", p\.i\); sfx\(`rx:\$\{p\.code\}:\$\{Date\.now\(\)\}`, \(p\.i >= RX\.length && SFX\[K\.rxe\?\.\[p\.i\]\?\.k\]\) \? K\.rxe\[p\.i\]\.k : "rx"\); \}/);
  assert.match(KOSRC, /if \(e && e\.k === "pn" && !end\) pnFx\(who\);/, "Pepernoten strooien over de strook van de ander");
  assert.match(KOSRC, /if \(e && e\.k === "sb" && !end\) sbFx\(who, i\);/, "🎅 db/284: de Sneeuwbal vliegt naar de strook van de ander");
  assert.match(KOSRC, /const RX = \["😂", "🤯", "🔥", "😬", "gg", "g2g", "😭"\], RXGAP = 2000, RXMAX = 6, RXLIFE = 2500, RXO = \[0, 1, 2, 3, 6, 4, 5\];/, "de gewone zeven blijven precies gelijk");
});

test("🎅 het kreetje van Sint: ruis (vast zaadje) + sinus, tussen de piep van 3 en 2; verslagen lager, trager, zakt weg; de K.O.-noten wachten erop", () => {
  const { Duel, KO, log } = load({ audio: true });
  const bus = Duel.kit.au.bus();
  assert.ok(bus, "de bus (geluid aan)");
  let n = log.src.length;
  assert.equal(KO._.sfx("c:sint", "cry", "sint"), true);
  const src = log.src.slice(n);
  assert.deepEqual([src.filter((r) => r.kind === "noise").length, src.filter((r) => r.kind === "osc").length], [6, 6], "zes hoefklikken: ruisklik + tok");
  for (const r of src) assert.ok(r.t >= 10.3 - 1e-9 && r.end <= 11, `tussen de piep van 3 (0 s) en van 2 (1 s): ${r.t}–${r.end}`);
  for (const r of src.filter((x) => x.kind === "noise")) assert.ok(r.off + (r.end - r.t) <= 1, "de ruis past in zijn buffer van 1 s");
  assert.ok(log.bufs.some((b) => b.n === b.sr), "een buffer van precies 1 s (vast zaadje: elke keer dezelfde klank)");
  assert.deepEqual(log.errs, [], "geen ramp naar 0, geen tijd terug, geen NaN");
  // volume: gelijkgetrokken met de 3-2-1-piep (+3 dB), in dezelfde orde als de andere kreetjes
  const c = Duel._.cryOf("sint"), others = ["pip", "robo", "prof"].map(Duel._.cryOf);
  assert.ok(c.g * 1.41 > 0.15 && c.g * 1.41 < 0.8, `het volume (${c.g} × 1,41)`);
  assert.ok(Math.max(...others.map((o) => o.g)) < c.g * 2.5 && Math.min(...others.map((o) => o.g)) > c.g / 5, "in dezelfde orde als Pip/Robo/Prof");
  // verslagen: lager (de filter en de toon zakken) en trager (×1,8)
  log.freqs.length = 0; n = log.src.length;
  const fl = Duel._.cry(bus, "sint", 0.06, true);
  const fsrc = log.src.slice(n), ff = log.freqs.slice();
  assert.equal(fl, c.fl);
  assert.ok(Math.max(...fsrc.map((r) => r.end)) - 10.06 > 0.57 * 1.8 - 0.01, "×1,8 trager");
  assert.ok(Math.max(...ff) < 1955 * 0.61, "×0,6 lager (en zakt naar het eind nog verder)");
  // de K.O. gewonnen van Sint: klap, zijn kreet (verslagen), dán de noten
  const lastStart = (args) => { const k = log.src.length; KO._.sfx(`ko:${args.join()}`, "ko", ...args); return Math.max(...log.src.slice(k).map((r) => r.t)); };
  const plainKo = lastStart([true]), vsSint = lastStart([true, "sint"]);
  assert.ok(Math.abs(vsSint - plainKo - (c.fl + 0.06)) < 1e-6, `de noten wachten op zijn kreet (${vsSint - plainKo})`);
  // een bot zonder pakket blijft stil
  n = log.src.length;
  KO._.sfx("c:kerstman", "cry", "kerstman");
  assert.equal(log.src.length, n);
  assert.deepEqual(log.errs, []);
});

test("🤖 game.js ↔ /bot-<key>.js: lui, alleen als de server zo'n bot geeft; het gezichtje b:<key> uit zijn pakket; een speler kan het niet dragen", () => {
  assert.match(GAME, /sc\.src = `\/bot-\$\{key\}\.js` \+ \(GAME_V \? "\?v=" \+ encodeURIComponent\(GAME_V\) : ""\);/, "met ?v= (zoals de andere luie bestanden)");
  assert.match(GAME, /if \(!\/\^\[a-z0-9\]\{1,24\}\$\/\.test\(String\(key\)\)\) return Promise\.reject/, "alleen een nette sleutel");
  assert.match(GAME, /botPack: loadBotPack,/, "duel.js kan een pakket vragen (een bot die het niet kent)");
  assert.match(DUEL, /if \(!b \|\| CRY\[b\.key\] \|\| packOf\(b\.key\) \|\| !H\?\.botPack\) continue;/, "duel.js vraagt het alleen voor een onbekende bot");
  assert.ok(!/bot-sint|BotPacks\.sint/.test(read("index.template.html") + GAME), "niets van Sint in de pagina of in game.js (gewone dag: 0 bytes)");
  assert.ok(!/BotPacks\.sint|key === "sint"/.test(DUEL + KOSRC), "geen tak per bot in duel.js of ko.js");
  // duel.js: een flair b:<key> is geen emoji en geen vondst (deelplaatje: de beginletter)
  const { Duel } = load({ packs: false });
  assert.deepEqual(plain(Duel._.flairParts("b:sint")), { em: null, vf: null, fx: null });
});
