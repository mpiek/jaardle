// Tests voor ⚔️🎲 Willekeurig, de open uitdaging voor Best of 5 (11/12/2026, db/288). duel.js draait in een vm met een klein nep-DOM
// (genoeg voor het Duels-scherm) en een nep-server; game.js-stukken (de kaart na de daily, terug na inloggen) via de bron.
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
const CSS = readFileSync(join(dir, "..", "style.css"), "utf8");
const DB = join(dir, "..", "..", "jaardle-tools", "db");
const plain = (x) => JSON.parse(JSON.stringify(x));

// een element dat alles slikt; de Duels-pagina houdt haar body vast (renderList schrijft erin)
function fakeEl(tag = "div") {
  const subs = {};
  const el = {
    tag, id: "", innerHTML: "", textContent: "", hidden: true, dataset: {}, style: { setProperty() {} }, attrs: {}, kids: [], className: "",
    setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k] ?? null; }, removeAttribute(k) { delete this.attrs[k]; },
    hasAttribute(k) { return k in this.attrs; }, addEventListener() {}, removeEventListener() {}, appendChild(c) { this.kids.push(c); doc._reg(c); return c; },
    querySelector(sel) { return subs[sel] || (subs[sel] = fakeEl()); }, querySelectorAll: () => [], closest: () => null, matches: () => false,
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, focus() {}, remove() {}, after() {}, before() {}, getAnimations: () => [],
    getBoundingClientRect: () => ({ left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 }),
  };
  return el;
}
let doc;
function loadDuel() {
  const store = {};
  const ls = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const byId = {};
  doc = {
    _reg(c) { if (c && c.id) byId[c.id] = c; },
    head: fakeEl("head"), body: fakeEl("body"), documentElement: fakeEl("html"),
    getElementById: (id) => byId[id] || null, querySelector: () => null, querySelectorAll: () => [],
    createElement: (t) => fakeEl(t), addEventListener() {}, visibilityState: "visible",
  };
  const win = { addEventListener() {}, removeEventListener() {}, innerWidth: 390 };
  const ctx = vm.createContext({ window: win, document: doc, localStorage: ls, String, Object, Array, Math, Date, Number, JSON, Intl, Set, Map, URL,
    encodeURIComponent, setTimeout, clearTimeout, Promise, matchMedia: () => ({ matches: true }), performance: { now: () => 0 } });
  vm.runInContext(SRC, ctx);
  return { D: win.Duel, ls, store, byId, win };
}

const T0 = loadDuel().D.copy("nl");
const ILSE = { k: "k-ilse", name: "Ilse", flair: "🐼", r: 1548, n: 12, near: true };
const BOTS = [{ key: "pip", k: "kp", name: "Pip", flair: "🐣", elo: 1100, w: 0, l: 0 }, { key: "robo", k: "kr", name: "Robo", flair: "🤖", elo: 1500, w: 0, l: 0 }];
// een host zoals duelHost() in game.js, met een nep-server: rpc(fn, args) → antwoord, of een Error om te gooien
function hostWith(o = {}, server = () => null) {
  const calls = [], gcs = [], modals = [];
  const h = {
    lang: "nl", intl: "nl-NL", loggedIn: false, myName: () => null, clientId: () => "cid-1", flairHtml: (f) => `<span class="fl">${f}</span>`, faceHue: () => 262,
    rpc: async (fn, a) => { calls.push([fn, a]); const v = server(fn, a); if (v instanceof Error) throw v; return v; },
    gc: (p) => gcs.push(p), openModal: (id) => modals.push(id), closeModal() {}, renderMenuDot() {}, ...o,
  };
  return { h, calls, gcs, modals };
}
const listV = (extra = {}) => ({ items: [], news: 0, h2h: {}, targets: [], bots: BOTS, rnd: null, ...extra });
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 6; i++) await tick(); }

test("🎲 teksten: Willekeurig en het account-haakje in vijf talen, vertaald, zonder seintje-belofte", () => {
  const { D } = loadDuel();
  for (const l of D.langs()) {
    const c = D.copy(l);
    assert.ok(c.rnd && c.rnd.length <= 12, `${l}: kort genoeg voor onder een gezichtje (${c.rnd})`);
    assert.ok(c.rndAcct && !/seintje|notif|Benachricht|aviso/i.test(c.rndAcct), `${l}: het haakje`);
    if (l !== "nl") { assert.notEqual(c.rnd, D.copy("nl").rnd, l); assert.notEqual(c.rndAcct, D.copy("nl").rndAcct, l); }
  }
});

test("🎲 het gezichtje: naast 🤖, groen stipje = er staat iemand klaar, \"loopt\" = de jouwe staat klaar; oude server = geen 🎲", () => {
  const { D } = loadDuel(), X = D._;
  X.setHost(hostWith().h);
  X.applyList({ items: [], h2h: {}, targets: [], bots: BOTS });   // oude server: geen "rnd"
  assert.equal(X.listRndOk(), false);
  assert.equal(X.rndFaceHtml(T0, []), "");
  assert.ok(!X.listBody(T0, [], "", null).includes('data-act="rnd"'), "lege staat zonder 🎲");
  X.applyList(listV());
  assert.equal(X.listRndOk(), true);
  const none = X.rndFaceHtml(T0, []);
  assert.match(none, /^<button type="button" class="dl-face rnd" data-act="rnd"><span class="dl-av fl" aria-hidden="true"><span class="fl">🎲<\/span><\/span><b>Willekeurig<\/b><small class="new">nieuw<\/small><\/button>$/);
  X.applyList(listV({ rnd: ILSE }));
  assert.match(X.rndFaceHtml(T0, []), /class="dl-av on fl"/, "groen stipje: iemand klaar");
  const mine = { code: "MMMMMM", rnd: true, status: "open", me: "c", c_name: "Noor", for_name: null, locked: false, deadline: null };
  assert.match(X.rndFaceHtml(T0, [mine]), /class="dl-face rnd busy"[^]*<small class="run">loopt<\/small>/);
  assert.equal(X.rndMine({ ...mine, for_name: "Kim" }), false, "een 🎲-revanche (voor iemand) is niet je klaargezette");
  // in "Daag iemand uit": direct na 🤖, vóór je vrienden
  X.setHost(hostWith({ loggedIn: true, myName: () => "Noor" }).h);
  X.applyList(listV({ rnd: ILSE, targets: [{ k: "kb", name: "Bram", flair: "🐢", team: true }] }));
  const pick = X.pickHtml(T0, "", []);
  assert.ok(pick.indexOf('class="dl-face bot') < pick.indexOf('data-act="rnd"') && pick.indexOf('data-act="rnd"') < pick.indexOf('data-face="kb"'), "🤖, 🎲, vrienden");
  // de lege staat: 🤖 en 🎲 samen boven de grote knop
  const empty = X.listBody(T0, [], "", null);
  assert.match(empty, /<div class="dl-pick bot-only"><div class="dl-faces"><button type="button" class="dl-face bot"[^]*data-act="rnd"/);
});

test("🎲 wie er klaarstaat: één kaart zoals de bot (\"Ilse daagt je uit · ⚔️ 1548 · ≈ jij\"), in Wacht boven de bot, ook in de lege staat", () => {
  const { D } = loadDuel(), X = D._;
  X.setHost(hostWith({ faceHue: () => 262 }).h);
  const card = X.rndCardHtml(T0, ILSE);
  assert.match(card, /^<div class="dl-card inc rnd" data-act="rndgo" data-k="k-ilse"><div class="vb" style="--h:262"/, "de hele kaart = pakken, de band in zijn kleur");
  assert.match(card, /<b>Ilse daagt je uit<\/b><br><span class="oc-r">⚔️ 1548<\/span> · ≈ jij<\/small><button type="button" class="dl-go" data-act="rndgo" data-k="k-ilse">Speel<\/button>/);
  assert.ok(!X.rndCardHtml(T0, { ...ILSE, near: false }).includes("≈ jij"), "niet in de buurt: geen ≈ jij");
  assert.match(X.rndCardHtml(T0, { ...ILSE, r: null, near: false }), /<b>Ilse daagt je uit<\/b><\/small>/, "nog geen duelrating: alleen de titel");
  assert.match(X.rndCardHtml(T0, { ...ILSE, name: "<i>x" }), /&lt;i&gt;x daagt je uit/, "de naam is tekst");
  // de lege staat (nog nooit geduelleerd): Wacht met eerst Ilse, dan de bot
  X.applyList(listV({ rnd: ILSE }));
  const empty = X.listBody(T0, [], "", null);
  assert.ok(empty.indexOf('data-sec="wait"') < empty.indexOf('data-act="rndgo"') && empty.indexOf('data-act="rndgo"') < empty.indexOf('data-act="botgo"'));
  // met duels: na je eigen wachtende duels, boven de bot; het getal van Wacht telt alleen mensen waarop je wacht
  const now = new Date().toISOString(), soon = new Date(Date.now() + 5 * 3600e3).toISOString();
  const out = { code: "OOOOO1", status: "open", me: "c", c_name: "Noor", created_at: now, deadline: soon, mine: [], theirs: [] };
  X.applyList(listV({ rnd: ILSE, items: [out] }));
  const h = X.listBody(T0, [out], "", null);
  assert.ok(h.indexOf('data-code="OOOOO1"') < h.indexOf('data-act="rndgo"') && h.indexOf('data-act="rndgo"') < h.indexOf('data-act="botgo"'), "eigen link, Ilse, bot");
  assert.match(h, /data-sec="wait" aria-expanded="true">Wacht<span class="dl-hc"/);
  // niemand klaar: de bot, zoals nu
  X.applyList(listV({ items: [out] }));
  assert.ok(!X.listBody(T0, [out], "", null).includes('data-act="rndgo"'));
});

test("🎲 je eigen klaargezette: de kaart van een link met 🎲, zonder klok en zonder link, ✕ = intrekken", () => {
  const { D } = loadDuel(), X = D._;
  X.setHost(hostWith({ loggedIn: true, myName: () => "Noor" }).h);
  const mine = { code: "MMMMMM", rnd: true, status: "open", me: "c", c_name: "Noor", for_name: null, locked: false, deadline: null, created_at: new Date().toISOString(), mine: [], theirs: [] };
  X.applyList(listV({ items: [mine] }));
  const h = X.listBody(T0, [mine], "", null);
  assert.match(h, /<div class="dl-card out rnd-mine"><div class="vb"[^]*<span class="vb-side op"><span class="vb-av fl" aria-hidden="true"><span class="fl">🎲<\/span><\/span><\/span>/, "🎲 als tegenstander, zonder naam");
  assert.match(h, /<b>Je uitdaging staat klaar<\/b><span class="dl-th"><span aria-hidden="true">🎲<\/span>Willekeurig<\/span><\/small><button type="button" class="dl-x" data-act="withdraw" data-code="MMMMMM"/);
  const card = h.slice(h.indexOf("rnd-mine"), h.indexOf("rnd-mine") + 900);
  assert.ok(!/nog \d|NaN|dl-link|data-act="resend"/.test(card), "geen klok, geen link, geen Stuur opnieuw");
  assert.match(h, /data-act="rnd"[^]*<small class="run">loopt<\/small>/, "🎲 staat op loopt");
});

test("🎲 net gepakt: bij de uitdager draait de 🎲 op het bord één keer om naar zijn gezicht, met zijn duelrating in de regel", () => {
  const { D, store } = loadDuel(), X = D._;
  X.setHost(hostWith({ loggedIn: true, myName: () => "Noor" }).h);
  const now = new Date().toISOString(), later = new Date(Date.now() + 60.5 * 3600e3).toISOString();
  const taken = { code: "TTTTTT", rnd: true, rematch: false, status: "active", me: "c", c_name: "Noor", o_name: "Bram", o_flair: null, opp_r: 1512,
    created_at: now, deadline: later, mine: [], theirs: [], their_done: 1 };
  X.applyList(listV({ items: [taken] }));
  const first = X.listBody(T0, [taken], "", null);
  assert.match(first, /<span class="db-av fl oc-rev" aria-hidden="true"><i><span class="fl">🎲<\/span><\/i><i class="lt">B<\/i><\/span><b>Bram<\/b>/, "🎲 → zijn beginletter");
  assert.match(first, /Bram speelt · 1\/5 · <span class="oc-r">⚔️ 1512<\/span>/);
  assert.match(first, /nog 60 u/, "3 dagen: de klok volgt de deadline van de server");
  assert.ok(JSON.parse(store["jaardle:rnd-rev"]).includes("TTTTTT"));
  // het scherm tekent intussen opnieuw (de lijst komt binnen): hij draait verder waar hij was, niet opnieuw vanaf 🎲
  assert.match(X.listBody(T0, [taken], "", null), /<span class="db-av fl oc-rev" style="animation-delay:0\.\d{3}s" aria-hidden="true">/);
  // een volgende keer (nieuwe laadbeurt, hetzelfde toestel): zijn gezicht, zonder omdraaien
  const again = loadDuel();
  again.ls.setItem("jaardle:rnd-rev", store["jaardle:rnd-rev"]);
  again.D._.setHost(hostWith({ loggedIn: true, myName: () => "Noor" }).h);
  again.D._.applyList(listV({ items: [taken] }));
  assert.ok(!again.D._.listBody(T0, [taken], "", null).includes("oc-rev"), "daarna niet meer");
  assert.equal(X.rndRev({ ...taken, code: "RRRRRR", rematch: true }), false, "een revanche: geen 🎲");
  assert.equal(X.rndRev({ ...taken, code: "OOOOOO", me: "o" }), false, "wie pakte, kent hem al");
  assert.match(D.css, /@media \(prefers-reduced-motion: no-preference\) \{\n  \.oc-rev \{ animation: oc-turn/, "alleen met beweging; de rust is al omgedraaid");
});

test("🎲 één tik zonder account: niemand klaar = meteen het haakje (geen aanroep), iemand klaar = eerst je naam, dan pakken", async () => {
  const { D } = loadDuel(), X = D._;
  const a = hostWith({}, (fn) => (fn === "duel_list" ? listV() : null));
  X.setHost(a.h);
  X.applyList(listV());
  await X.rndGo(a.h, { src: "face" });
  await settle();
  assert.ok(!a.calls.some(([fn]) => fn === "duel_random"), "zonder account en zonder naam: niet eens vragen");
  assert.match(X.listTop(), /^<div class="dl-sent dl-hook"><button type="button" class="dl-x" data-act="sent-x"[^]*<b>🎲 Met een account zet je zelf een uitdaging klaar<\/b>/);
  assert.match(X.listTop(), /data-act="rlogin">Maak een account<\/button><button type="button" class="dl-mini" data-act="rbot" data-bot="pip">🤖 Speel tegen een bot<\/button>/, "de bot ernaast");
  assert.deepEqual(plain(a.gcs.filter((g) => g.startsWith("duel-rnd"))), ["duel-rnd-tap", "duel-rnd-none"]);
  // iemand klaar en nog geen naam: het naamveld (met Speel), nog geen aanroep
  X.applyList(listV({ rnd: ILSE }));
  await X.rndGo(a.h, { k: "k-ilse", src: "card" });
  await settle();
  assert.match(X.listTop(), /^<form class="dl-name" data-rnd="1" data-k="k-ilse"><label for="duel-name-new">Je naam \(die ziet je tegenstander\)<\/label>[^]*<button type="submit">Speel<\/button>/);
  assert.ok(!a.calls.some(([fn]) => fn === "duel_random"));
  // met een naam (bewaard op dit toestel, jaardle:duel-name): vers vragen; was hij net weg en staat er niemand meer: het haakje
  const ctx = loadDuel();
  ctx.ls.setItem("jaardle:duel-name", "Kim");
  const b = hostWith({}, (fn, x) => (fn === "duel_random" ? { none: true } : fn === "duel_list" ? listV() : null));
  ctx.D._.setHost(b.h);
  ctx.D._.applyList(listV());
  await ctx.D._.rndGo(b.h, { src: "face" });
  await settle();
  const r = b.calls.find(([fn]) => fn === "duel_random");
  assert.ok(r, "met een naam vraagt hij het de server (vers)");
  assert.deepEqual(plain(r[1]), { p_client: "cid-1", p_name: "Kim" }, "zonder kaart geen p_k");
  assert.match(ctx.D._.listTop(), /dl-hook/, "niemand meer: het haakje, niets klaargezet");
});

test("🎲 één tik met een account: niemand klaar = de jouwe staat klaar (groen vak, zonder seintje-knop of link); de kaart stuurt p_k mee", async () => {
  const { D, store } = loadDuel(), X = D._;
  const own = { code: "MMMMMM", rnd: true, status: "open", me: "c", c_name: "Noor", for_name: null, locked: false, deadline: null, opp_push: null, mine: [], theirs: [] };
  const a = hostWith({ loggedIn: true, myName: () => "Noor", ensureIdentity: async () => {} },
    (fn) => (fn === "duel_random" ? own : fn === "duel_list" ? listV({ items: [own] }) : fn === "get_my_duel_rating" ? null : null));
  X.setHost(a.h);
  X.applyList(listV());
  await X.rndGo(a.h, { src: "face" });
  await settle();
  assert.deepEqual(plain(a.calls.find(([fn]) => fn === "duel_random")[1]), { p_client: "cid-1", p_name: "Noor" });
  assert.match(X.listTop(), /^<div class="dl-sent" data-code="MMMMMM"><button type="button" class="dl-x" data-act="sent-x"[^]*<b>✓ Je uitdaging staat klaar<span class="dl-th"><span aria-hidden="true">🎲<\/span>Willekeurig<\/span><\/b><span>Wie hem als eerste aanneemt, speelt tegen je\.<\/span><\/div>$/);
  assert.ok(!/dl-bell|data-act="send"|dl-link/.test(X.listTop()), "geen seintje-knop en geen link");
  assert.ok(a.gcs.includes("duel-rnd-set"));
  assert.ok(JSON.parse(store["jaardle:duels"]).some((x) => x.c === "MMMMMM"), "het toestel kijkt bij het laden of hij gepakt is (rode stipje)");
  // de kaart: p_k = wie je zag (die gaat voor zolang hij er is); de server zegt "name" → het naamveld
  const b = hostWith({ loggedIn: true, myName: () => "Noor", ensureIdentity: async () => {} }, (fn) => (fn === "duel_random" ? new Error("name") : fn === "duel_list" ? listV() : null));
  X.setHost(b.h);
  await X.rndGo(b.h, { k: "k-ilse", src: "card" });
  await settle();
  assert.deepEqual(plain(b.calls.find(([fn]) => fn === "duel_random")[1]), { p_client: "cid-1", p_name: "Noor", p_k: "k-ilse" });
  assert.match(X.listTop(), /^<form class="dl-name" data-rnd="1" data-k="k-ilse">/);
  // dubbel tikken: één aanroep tegelijk
  let release; const gate = new Promise((r) => { release = r; });
  const c = hostWith({ loggedIn: true, myName: () => "Noor", ensureIdentity: async () => {} }, (fn) => (fn === "duel_random" ? gate.then(() => own) : fn === "duel_list" ? listV() : null));
  X.setHost(c.h);
  const p1 = X.rndGo(c.h, { src: "face" }), p2 = X.rndGo(c.h, { src: "face" });
  await settle();
  assert.equal(c.calls.filter(([fn]) => fn === "duel_random").length, 1);
  release(); await p1; await p2;
});

test("🎲 pakken: meteen de opening (met \"🎲 Willekeurig\" onder zijn naam) en ronde 1, geen pop-up", async () => {
  const { D, ls } = loadDuel(), X = D._;
  ls.setItem("jaardle:duel-name", "Kim");   // zonder account: de naam van dit toestel
  const rounds = [0, 1, 2, 3, 4].map((i) => ({ hashes: ["h" + i], fact: "f" }));
  const took = { took: true, code: "PPPPPP", rnd: true, rematch: false, status: "active", me: "o", c_name: "Ilse", c_flair: "🐼", o_name: "Kim", mine: [], theirs: [], their_done: 0,
    deadline: new Date(Date.now() + 72 * 3600e3).toISOString(), rounds };
  const started = [];
  const a = hostWith({ myName: () => "Kim", startRound: async (rec) => { started.push(rec); }, toEvent: (p) => p, duelBoard: () => null, state: () => null },
    (fn) => (fn === "duel_random" ? took : null));
  X.setHost(a.h);
  X.applyList(listV({ rnd: ILSE }));
  const html = [];
  doc.body.appendChild = (c) => { html.push(c.innerHTML || ""); return c; };
  await X.rndGo(a.h, { k: "k-ilse", src: "card" });
  await settle();
  assert.ok(a.gcs.includes("duel-rnd-card") && a.gcs.includes("duel-rnd-take"));
  assert.equal(started.length, 1, "ronde 1 start");
  assert.equal(started[0].duel.code, "PPPPPP");
  assert.equal(started[0].duel.round, 0);
  const intro = html.find((x) => x.includes("dix-half op"));
  assert.ok(intro, "de opening");
  assert.match(intro, /<div class="dix-half op"><div class="dix-in"><span class="dix-av fl"><span class="fl">🐼<\/span><\/span><b class="dix-nm">Ilse<\/b><small class="dix-tag">🎲 Willekeurig<\/small>/);
  assert.equal(X.listRnd(), null, "die is weg");
});

test("🎲 nooit een seintje: geen bel, geen \"Laat X het weten\", geen opt-in-regel; een 🎲-revanche zonder link", async () => {
  // de server stuurt niets (db/288), en de app biedt het niet aan
  assert.match(SRC, /const bell = d\.rnd \? "" : bellHtml\(T\.bellDone\(opp\), T\.onDone\(opp\)\);/, "na je laatste ronde: geen bel");
  assert.match(SRC, /setButtons\(after, d\.opp_push \|\| d\.rnd \? null : \{ kind: "turn"/, "geen Laat X het weten");
  assert.match(SRC, /const meOn = pushOn\(\), sup = !d\.rnd && pushSupport\(\);/, "de eindstand-pop-up tijdens het wachten: geen bel of seintje-regel");
  assert.match(SRC, /\(d\.opp_push \|\| d\.rnd \? "" : `<button type="button" class="duel-btn\$\{bell \? " ep-ghost" : ""\}" data-act="share-turn">/);
  const { D } = loadDuel(), X = D._;
  X.setHost(hostWith().h);
  const w = { code: "WWWWWW", rnd: true, status: "active", me: "o", c_name: "Ilse", o_name: "Kim", mine: [1, 2, 3, 4, 5], theirs: [], their_done: 0, deadline: new Date(Date.now() + 9e6).toISOString() };
  X.setOpenWait("WWWWWW"); X.setOpenWait("XXXXXX");
  assert.ok(!X.waitItemHtml(T0, w, "").includes('data-act="turn"'), "opengeklapt: geen Laat Ilse het weten");
  assert.ok(X.waitItemHtml(T0, { ...w, code: "XXXXXX", rnd: false }, "").includes('data-act="turn"'), "een gewoon duel wel");
  // revanche op een 🎲-duel: ook 🎲 (de server); hier alleen "Kim is uitgedaagd", zonder bel en zonder link
  const rm = { code: "RRRRRR", rnd: true, rematch: true, status: "open", me: "c", c_name: "Ilse", for_name: "Kim", locked: true, opp_push: null,
    deadline: new Date(Date.now() + 72 * 3600e3).toISOString(), created_at: new Date().toISOString(), mine: [], theirs: [] };
  const a = hostWith({ loggedIn: true, myName: () => "Ilse", ensureIdentity: async () => {} }, (fn) => (fn === "duel_create" ? rm : fn === "duel_list" ? listV({ items: [rm] }) : null));
  X.setHost(a.h);
  await X.create(a.h, { rematch: "PPPPPP" });
  await settle();
  assert.match(X.listTop(), /^<div class="dl-sent"><button type="button" class="dl-x" data-act="sent-x"[^]*<b>✓ Kim is uitgedaagd<\/b><\/div>$/);
  assert.ok(!/dl-bell|data-act="send"|dl-link/.test(X.listTop()));
  // de uitnodiging zelf zegt geen "24 uur"
  assert.ok(!X.popBody(T0, { ...rm, me: null, can_accept: true, locked: false }).includes("24 uur"));
});

test("🎲 de uitslag: 🎲 in de kop; zonder account het bestaande account-haakje; de meetpunten", () => {
  assert.match(SRC, /<p class="ep-eyebrow">\$\{ICON\} \$\{esc\(T\.duelWith\(opp\)\)\}\$\{thHtml\(d\)\}\$\{rndFresh\(d\) \? rndPill\(T\) : ""\}<\/p>/);
  assert.match(SRC, /if \(d\.rnd\) gc\("duel-rnd-login-end"/);
  for (const g of ["duel-rnd-tap", "duel-rnd-card", "daily-rnd-card", "timeline-daily-rnd", "duel-rnd-take", "duel-rnd-set", "duel-rnd-none", "duel-rnd-login", "duel-rnd-bot", "duel-rnd-withdraw"])
    assert.ok(SRC.includes(`"${g}"`), `meetpunt ${g}`);
  // het haakje: Maak een account parkeert 🎲 (terug na inloggen), de bot = meteen spelen
  assert.match(SRC, /if \(act === "rlogin"\) \{ gc\("duel-rnd-login"[^}]*writeJson\(PENDING_KEY, \{ rnd: 1, at: Date\.now\(\) \}\); return H\.openLogin\?\.\(\); \}/);
  assert.match(SRC, /if \(act === "rbot"\) \{ gc\("duel-rnd-bot"[^}]*return botGo\(b\.dataset\.bot\); \}/);
});

test("🎲 na de daily: wie er klaarstaat neemt de plek van de bot in (Jaardle en de Timeline-daily); niemand = de bot", () => {
  assert.match(GAME, /function playCardsHtml\(bot, tl, fresh = false, jl = false, human = null\) \{\n  if \(human\) bot = null;/);
  assert.match(GAME, /return playCardsHtml\(recapBotReady\(db\), true, !tlKnown\(\), false, recapRndReady\(db\)\);/, "Jaardle");
  assert.match(GAME, /return playCardsHtml\(bot, false, false, true, recapRndReady\(db\)\);/, "Timeline-daily");
  assert.match(GAME, /rnd: dailyRndOf\(r\.rnd\) \}\);/, "uit get_daily_bots: geen extra aanroep");
  // de klik: vóór de bot (zelfde .ew-bot), alles dicht, dan pakken via /duel.js
  const h = GAME.indexOf('const human = e.target.closest("#modal-recap .ew-bot[data-rnd], #modal-tl .ew-bot[data-rnd]");');
  assert.ok(h > 0 && h < GAME.indexOf('const tlBot = e.target.closest("#modal-tl .ew-bot");') && h < GAME.indexOf('const card = e.target.closest("#modal-recap .ew-bot, #modal-recap .dl-card.bc-in");'));
  assert.match(GAME, /closeAllModals\(\);\n    loadDuel\(\)\.then\(\(D\) => D\.daily\.rnd\(duelHost\(\), human\.dataset\.rnd, src\)\)/);
  // terug na inloggen vanuit het 🎲-haakje: 🎲 meteen (pakken of klaarzetten)
  assert.match(GAME, /p\.rnd \? D\.rnd\?\.\(duelHost\(\), \{ src: "login" \}\) : D\.openInvite\(duelHost\(\), p\.code, \{ afterLogin: true \}\)/);
  // het stipje op zijn gezicht alleen als hij online is
  assert.match(CSS, /\.ew \.ew-bot\.human:not\(\.on\) \.ew-av::after \{ content: none; \}/);
  // /duel.js: de ingang voor game.js
  assert.match(SRC, /rnd: \(h, k, src\) => rndGo\(h, \{ k: k \|\| null, src: src \|\| "daily" \}\),/);
});

test("db/288 — de server: één tik, slaapregel, 3 dagen, nooit een seintje (alleen als jaardle-tools er is)", { skip: !existsSync(join(DB, "288_open_uitdaging.sql")) }, () => {
  const sql = readFileSync(join(DB, "288_open_uitdaging.sql"), "utf8");
  assert.match(sql, /alter table public\.duels add column if not exists rnd boolean not null default false;/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\._duel_notify\(d duels, p_to text, p_kind text\)[^]*?begin\n  if d\.rnd then return; end if;/, "_duel_notify stopt meteen");
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.push_outbox_due\(\)[^]*?and not d\.rnd/, "dubbele zekerheid bij het versturen");
  assert.match(sql, /'deadline', case st when 'open' then case when d\.rnd and d\.for_user is null and d\.for_client is null then null/, "klaargezet: geen klok");
  assert.match(sql, /now\(\) >= d\.accepted_at \+ case when d\.rnd then interval '72 hours' else interval '24 hours' end then 'done'/, "3 dagen");
  assert.match(sql, /pl\.created_at > now\(\) - interval '48 hours'/, "de slaapregel");
  assert.match(sql, /for update skip locked/, "atomair: nooit twee tegelijk");
  assert.match(sql, /if v_uid is null then return jsonb_build_object\('none', true\); end if;   -- zonder account: alleen pakken, nooit klaarzetten/);
  assert.match(sql, /grant execute on function public\.duel_random\(uuid, text, text\) to anon, authenticated;/);
  assert.match(sql, /revoke all on function public\._duel_rnd_cands\(uuid, uuid, text\) from public, anon, authenticated;/);
  assert.ok(existsSync(join(DB, "288_open_uitdaging_test.sql")) && existsSync(join(DB, "288_open_uitdaging_rollback.sql")), "proefdraai en terugweg");
});

test("⚔️🎲 db/289 het team-haakje onder de uitslag: alleen als de server ja zegt, in de vorm van het account-haakje; tik = uitnodigen, geen link", async () => {
  const { D } = loadDuel(), X = D._;
  const d = { code: "UUUUUU", rnd: true, status: "done", me: "c", c_name: "Noor", o_name: "Ilse", o_flair: "🐼", opp_acc: true, mine: [1, 1, 1, 1, 1], theirs: [2, 2, 2, 2, 2] };
  const mk = (q) => hostWith({ loggedIn: true, myName: () => "Noor", t: (k) => (k === "lb_invite" ? "📢 Nodig uit" : k), teamPool: () => "pool-1" },
    (fn) => (fn === "duel_team_q" ? { q } : fn === "duel_team_invite" ? "ok" : null));
  // ja: het haakje met haar gezichtje en het bestaande "📢 Nodig uit"
  const a = mk(true), box = { innerHTML: "", hidden: true, isConnected: true };
  X.setHost(a.h);
  await X.teamHook(box, d);
  assert.deepEqual(plain(a.calls), [["duel_team_q", { p_code: "UUUUUU" }]], "één aanroep bij de uitslag (geen p_client)");
  assert.equal(box.hidden, false);
  assert.match(box.innerHTML, /^<span><span class="dl-av fl hue" style="--h:262" aria-hidden="true"><span class="fl">🐼<\/span><\/span>Samen in een team\?<\/span><button type="button" class="dl-mini" data-act="teaminv">📢 Nodig uit<\/button>$/);
  // tik: naar je actieve team, dan ✓ (geen link, geen seintje)
  const btn = { disabled: false, textContent: "📢 Nodig uit" };
  await X.teamInvite(btn, d);
  assert.deepEqual(plain(a.calls.at(-1)), ["duel_team_invite", { p_code: "UUUUUU", p_pool: "pool-1" }]);
  assert.equal(btn.textContent, "✓");
  assert.ok(a.gcs.includes("duel-team-invite"));
  // nee (al samen in een team, al eens uitgenodigd), geen account, geen 🎲, of een tegenstander zonder account: niets
  const b = mk(false), box2 = { innerHTML: "", hidden: true, isConnected: true };
  X.setHost(b.h); await X.teamHook(box2, d);
  assert.equal(box2.hidden, true);
  for (const [o, dd] of [[{ loggedIn: false }, d], [{}, { ...d, rnd: false }], [{}, { ...d, opp_acc: false }], [{}, { ...d, bot: "pip" }]]) {
    const c = hostWith({ loggedIn: true, ...o }, () => ({ q: true })), bx = { innerHTML: "", hidden: true, isConnected: true };
    X.setHost(c.h); await X.teamHook(bx, dd);
    assert.equal(c.calls.length, 0); assert.equal(bx.hidden, true);
  }
  // de plek in de eindstand: na het account-haakje (dat alleen zonder account staat)
  assert.match(SRC, /if \(done && H\.loggedIn && d\.rnd && oppAcc\(d\) && !d\.bot\) inner \+= `<div class="ep-keep ep-team\$\{af\}" hidden><\/div>`;/);
  for (const l of D.langs()) assert.ok(D.copy(l).teamQ.endsWith("?"), l);
});

test("db/289 — de server: één uitnodiging per tweetal, zonder link, bij het laden met my_pools(p_inv); alleen nieuwe dingen (alleen als jaardle-tools er is)", { skip: !existsSync(join(DB, "289_open_uitdaging_team.sql")) }, () => {
  const sql = readFileSync(join(DB, "289_open_uitdaging_team.sql"), "utf8");
  assert.match(sql, /create unique index if not exists pool_invites_pair_uidx on public\.pool_invites \(least\(from_user, to_user\), greatest\(from_user, to_user\)\);/, "één keer per tweetal");
  assert.ok(!/create or replace function public\.(my_pools\(\)|duel_list|duel_inbox|join_pool)/i.test(sql), "geen bestaande functie aangepast");
  assert.match(sql, /create or replace function public\.my_pools\(p_inv boolean\)/, "een eigen variant, my_pools() blijft");
  assert.match(sql, /if \(select count\(\*\) from public\.pool_members m where m\.user_id = v_uid\) >= 5 then return 'too_many_pools'; end if;/, "de grens van 5 teams");
  assert.ok(!/push_outbox|_duel_notify/.test(sql.replace(/--[^\n]*/g, "")), "nooit een seintje");
  const rb = readFileSync(join(DB, "289_open_uitdaging_team_rollback.sql"), "utf8");
  assert.match(rb, /drop table if exists public\.pool_invites;/);
  // de app vraagt precies wat de server kent
  assert.match(SRC, /H\.rpc\("duel_team_q", \{ p_code: d\.code \}\)/);
  assert.match(SRC, /H\.rpc\("duel_team_invite", \{ p_code: d\.code, p_pool: H\.teamPool\?\.\(\) \|\| null \}\)/);
  assert.match(GAME, /rpc\("my_pools", \{ p_inv: true \}\)/);
  assert.match(GAME, /rpc\("team_invite_answer", \{ p_id: inv\.id, p_yes: true \}\)/);
  assert.match(sql, /function public\.duel_team_q\(p_code text\)/); assert.match(sql, /function public\.duel_team_invite\(p_code text, p_pool uuid default null\)/);
  assert.match(sql, /function public\.team_invite_answer\(p_id bigint, p_yes boolean\)/);
});

test("⚔️🎲 db/290 Nodig uit zonder eigen team: dezelfde tik en dezelfde ✓; maakte de server je eerste team, dan haalt de app je teams opnieuw op", async () => {
  const { D } = loadDuel(), X = D._;
  const d = { code: "UUUUUU", rnd: true, status: "done", me: "c", c_name: "Noor", o_name: "Ilse", o_flair: "🐼", opp_acc: true, mine: [1, 1, 1, 1, 1], theirs: [2, 2, 2, 2, 2] };
  let refreshed = 0;
  const mk = (pool, answer) => hostWith({ loggedIn: true, myName: () => "Noor", t: (k) => (k === "lb_invite" ? "📢 Nodig uit" : k), teamPool: () => pool,
    poolsChanged: () => { refreshed++; } }, (fn) => (fn === "duel_team_q" ? { q: true } : fn === "duel_team_invite" ? answer : null));
  // zonder team: het haakje zoals altijd (de server beslist), dezelfde aanroep zonder team, ✓, en daarna je teams opnieuw (het nieuwe team)
  const a = mk(null, "ok"), box = { innerHTML: "", hidden: true, isConnected: true };
  X.setHost(a.h);
  await X.teamHook(box, d);
  assert.equal(box.hidden, false);
  assert.match(box.innerHTML, /Samen in een team\?<\/span><button type="button" class="dl-mini" data-act="teaminv">📢 Nodig uit<\/button>$/, "geen nieuwe zinnetjes");
  const btn = { disabled: false, textContent: "📢 Nodig uit" };
  await X.teamInvite(btn, d);
  assert.deepEqual(plain(a.calls.at(-1)), ["duel_team_invite", { p_code: "UUUUUU", p_pool: null }]);
  assert.equal(btn.textContent, "✓");
  assert.equal(refreshed, 1, "je nieuwe team: teams opnieuw ophalen");
  assert.deepEqual(plain(a.gcs.filter((g) => g.startsWith("duel-team"))), ["duel-team-invite", "duel-team-new"]);
  // met een team: naar dat team, niets opnieuw ophalen, geen duel-team-new
  const b = mk("pool-1", "ok"), btn2 = { disabled: false, textContent: "📢 Nodig uit" };
  X.setHost(b.h); await X.teamInvite(btn2, d);
  assert.equal(btn2.textContent, "✓"); assert.equal(refreshed, 1); assert.ok(!b.gcs.includes("duel-team-new"));
  // zonder team, maar de ander was je net voor ('already'): ✓, geen team gemaakt, niets ophalen
  const c = mk(null, "already"), btn3 = { disabled: false, textContent: "📢 Nodig uit" };
  X.setHost(c.h); await X.teamInvite(btn3, d);
  assert.equal(btn3.textContent, "✓"); assert.equal(refreshed, 1); assert.ok(!c.gcs.includes("duel-team-new"));
  // mislukt (offline, 'no_pool'): de knop gaat weer aan, niets ophalen
  for (const ans of [new Error("offline"), "no_pool"]) {
    const e = mk(null, ans), btn4 = { disabled: false, textContent: "📢 Nodig uit" };
    X.setHost(e.h); await X.teamInvite(btn4, d);
    assert.equal(btn4.disabled, false); assert.equal(btn4.textContent, "📢 Nodig uit"); assert.equal(refreshed, 1);
  }
  // een host zonder poolsChanged (een andere pagina): geen fout
  const f = hostWith({ loggedIn: true, teamPool: () => null }, (fn) => (fn === "duel_team_invite" ? "ok" : null)), btn5 = { disabled: false, textContent: "x" };
  X.setHost(f.h); await X.teamInvite(btn5, d);
  assert.equal(btn5.textContent, "✓");
  // game.js geeft het door: je teams opnieuw ophalen (my_pools), zoals na ja op een uitnodiging
  assert.match(GAME, /poolsChanged: \(\) => refreshPoolState\(\)\.catch\(\(\) => \{\}\),/);
  assert.ok(SRC.includes('"duel-team-new"'), "meetpunt");
});

test("db/290 — de server: de slaapregel telt Timeline en knock-out; Nodig uit maakt zonder team eerst het team (alleen als jaardle-tools er is)", { skip: !existsSync(join(DB, "290_open_uitdaging_2.sql")) }, () => {
  const sql = readFileSync(join(DB, "290_open_uitdaging_2.sql"), "utf8");
  const cands = sql.slice(sql.indexOf("FUNCTION public._duel_rnd_cands"), sql.indexOf("FUNCTION public._team_inv_ok"));
  // gespeeld = een Jaardle-potje (zoals db/288), een Timeline-run, de Timeline-daily, of een knock-out die begon (als a of b: mens, bot, 2v2)
  assert.match(cands, /and \(exists \(select 1 from public\.plays pl where pl\.user_id = c\.c_user and pl\.created_at > now\(\) - interval '48 hours'\)/);
  assert.match(cands, /or exists \(select 1 from public\.timeline_runs tr where tr\.user_id = c\.c_user and tr\.created_at > now\(\) - interval '48 hours'\)/);
  assert.match(cands, /or exists \(select 1 from public\.timeline_daily_plays td where td\.user_id = c\.c_user[^]*?and td\.created_at > now\(\) - interval '48 hours'\)/);
  assert.match(cands, /g\.a_user = c\.c_user and g\.round >= 1 and g\.created_at > now\(\) - interval '48 hours'/, "KO: alleen als hij begon");
  assert.match(cands, /g\.b_user = c\.c_user and g\.round >= 1 and g\.created_at > now\(\) - interval '48 hours'\)\)/, "ook als de uitgedaagde");
  assert.match(sql, /create index if not exists timeline_runs_user_at_idx on public\.timeline_runs \(user_id, created_at\) where user_id is not null;/);
  // het haakje ook zonder eigen team; Nodig uit maakt dan het team met create_pool (zoals 🏆 Maak je team), pas na de controles
  const ok = sql.slice(sql.indexOf("FUNCTION public._team_inv_ok"), sql.indexOf("FUNCTION public.duel_team_invite"));
  assert.ok(!/from public\.pool_members m where m\.user_id = p_a\)/.test(ok), "a hoeft zelf geen team te hebben");
  assert.match(ok, /not exists \(select 1 from public\.pool_invites i/, "één keer per tweetal blijft");
  const inv = sql.slice(sql.indexOf("FUNCTION public.duel_team_invite"));
  assert.match(inv, /pg_advisory_xact_lock\(hashtext\('team_inv:'/, "twee tikken tegelijk: één uitnodiging, één team");
  assert.ok(inv.indexOf("then return 'shared'") < inv.indexOf("public.create_pool(") && inv.indexOf("return 'already';") < inv.indexOf("public.create_pool("),
    "eerst de controles, dan pas een team: nooit een team zonder uitnodiging");
  assert.match(inv, /if public\.create_pool\('Team ' \|\| left\(v_name, 25\)\) = 'ok' then/);
  assert.ok(!/push_outbox|_duel_notify|compute_achievements/.test(sql.replace(/--[^\n]*/g, "")), "geen seintje; de prestaties niet aangeraakt");
  assert.ok(existsSync(join(DB, "290_open_uitdaging_2_test.sql")), "proefdraai");
  const rb = readFileSync(join(DB, "290_open_uitdaging_2_rollback.sql"), "utf8");
  assert.match(rb, /and exists \(select 1 from public\.pool_members m where m\.user_id = p_a\)/, "terug: het haakje weer alleen met een team");
  assert.match(rb, /drop index if exists public\.timeline_runs_user_at_idx;/);
});

// ⚔️🎲 db/291 (12/12/2026, zijn "bouw maar"): wie je via 🎲 leerde kennen blijft 🎲 tot jullie een team delen. De server zegt het
// (duel_list.targets[].rnd, _duel_json.direct); de app laat een stille uitdaging via het gezichtje niet als verse 🎲 zien en laat ⚡
// naar zo iemand alleen toe als hij online is (een uitnodiging zonder seintje komt anders nooit aan).
test("db/291 — een 🎲-kennis: via zijn gezichtje stil en geen verse 🎲; ⚡ alleen als hij online is", async () => {
  const { D, win } = loadDuel(), X = D._;
  const now = new Date().toISOString(), later = new Date(Date.now() + 70 * 3600e3).toISOString();
  const direct = { code: "DDDDDD", rnd: true, direct: true, rematch: false, status: "active", me: "c", c_name: "Ilse", o_name: "Noor", o_flair: null,
    created_at: now, deadline: later, mine: [], theirs: [], their_done: 1, for_name: "Noor" };
  X.setHost(hostWith({ loggedIn: true, myName: () => "Ilse" }).h);
  assert.equal(X.rndFresh(direct), false, "geen 🎲-label in de opening en op de uitslag");
  assert.equal(X.rndFresh({ ...direct, direct: false }), true, "een verse 🎲 (uit het aanbod) wel");
  assert.equal(X.rndRev(direct), false, "geen dobbelsteentje dat omdraait: je kent hem al");
  assert.equal(X.rndMine({ code: "OOOOOO", rnd: true, direct: true, status: "open", me: "c", for_name: null }), false, "ook zonder naam niet je klaargezette");
  // de pop-up met ⚡ gekozen: Noor is een 🎲-kennis en niet online → ⚡ staat uit, de knop is Best of 5, geen seintje-regel
  const el = { innerHTML: "", setAttribute(k, v) { this[k] = v; } };
  X.setBotMode("k"); X.setPickTheme(""); X.setRated(true);
  X.setPickFor({ k: "k-noor", name: "Noor", flair: null, rnd: true });
  X.pickFill(el, T0);
  let p = el.innerHTML;
  assert.match(p, /data-dk="m" data-v="k" aria-checked="false" disabled><span class="bm-i" aria-hidden="true">⚡<\/span>/);
  assert.match(p, /data-dk="m" data-v="b" aria-checked="true"><span class="bm-i" aria-hidden="true">⚔️<\/span>Best of 5<\/button>/);
  assert.match(p, /<span class="duel-ico" aria-hidden="true">⚔️<\/span> Daag Noor uit<\/button>/);
  assert.doesNotMatch(p, /dk-note|ko-z/);
  // komt ze online: ⚡ kan (de uitnodiging verschijnt bij haar), zonder seintje-regel
  win.Live = { isOn: (k) => k === "k-noor" };
  X.pickFill(el, T0); p = el.innerHTML;
  assert.match(p, /<span class="vb-badge ko-z">⚡<\/span>/);
  assert.match(p, /data-dk="m" data-v="k" aria-checked="true"><span class="bm-i" aria-hidden="true">⚡/);
  assert.doesNotMatch(p, / disabled|dk-note/);
  // een gewone vriend die niet online is: zoals altijd ⚡ met "krijgt een seintje en 1 minuut"
  win.Live = { isOn: () => false };
  X.setPickFor({ k: "kb", name: "Bram", flair: null, rnd: false });
  X.pickFill(el, T0); p = el.innerHTML;
  assert.match(p, /<p class="dk-note">Bram krijgt een seintje en 1 minuut<\/p>/);
  assert.doesNotMatch(p, / disabled/);
  // tik op Daag Noor uit (offline, ⚡ gekozen): Best of 5 via het gezichtje (p_for); de server maakt hem 🎲: "✓", geen link, geen bel
  const made = { ...direct, status: "open", their_done: 0, code: "NNNNNN" };
  const a = hostWith({ loggedIn: true, myName: () => "Ilse" }, (fn) => (fn === "duel_create" ? made : fn === "duel_list" ? listV() : null));
  X.setHost(a.h);
  X.setPickFor({ k: "k-noor", name: "Noor", flair: null, rnd: true });
  await X.onPickClick({ target: { closest: (sel) => (sel === "[data-close]" ? null : { dataset: { act: "pgo" } }) } });
  await settle();
  assert.deepEqual(plain(a.calls.find((c) => c[0] === "duel_create")), ["duel_create", { p_client: "cid-1", p_name: "Ilse", p_rematch: null, p_for: "k-noor" }]);
  assert.ok(a.gcs.includes("duel-rnd-face") && a.gcs.includes("duel-create-team"), "meetpunt: een 🎲-kennis opnieuw uitgedaagd");
  assert.ok(!a.calls.some((c) => c[0] === "ko_invite"), "geen ⚡");
  assert.equal(X.setBotMode("k"), false, "de onthouden vorm blijft ⚡");
  // online: ⚡ via ko.js, meetpunt duel-rnd-face-ko
  const acts = [];
  win.Live = { isOn: (k) => k === "k-noor" };
  const b = hostWith({ loggedIn: true, myName: () => "Ilse", ko: () => ({ then: (f) => { f({ invite: (h, k, n) => acts.push([k, n]) }); return { catch() {} }; } }) });
  X.setHost(b.h);
  X.onPickClick({ target: { closest: (sel) => (sel === "[data-close]" ? null : { dataset: { act: "pgo" } }) } });
  assert.deepEqual(acts, [["k-noor", "Noor"]]);
  assert.ok(b.gcs.includes("duel-rnd-face-ko"));
  assert.match(D.css, /\.bm-o:disabled \{ opacity: 0\.4; cursor: default; \}/);
  // in Wacht: "Noor is uitgedaagd", 3 dagen, ✕ intrekken, maar geen "Stuur link" (een 🎲-duel gaat nooit via een link)
  const w = X.openLinkHtml(T0, { code: "NNNNNN", rnd: true, direct: true, status: "open", me: "c", for_name: "Noor", for_flair: null, opp: "k-noor", deadline: later });
  assert.match(w, /^<div class="dl-card out"><div class="vb/);
  assert.match(w, /<b>Noor is uitgedaagd<\/b>/);
  assert.doesNotMatch(w, /resend/);
  assert.match(w, /data-act="withdraw" data-code="NNNNNN"/);
  assert.match(X.openLinkHtml(T0, { code: "GGGGGG", rnd: false, status: "open", me: "c", for_name: "Bram", opp: "k-bram", deadline: later }), /data-act="resend"/, "een gewone uitdaging wel");
  X.setPickFor(null);
});

test("db/291 — de server: de naam uit het duel, stil tot een team, KO zonder push voor een 🎲-kennis (alleen als jaardle-tools er is)", { skip: !existsSync(join(DB, "291_rnd_kennis.sql")) }, () => {
  const sql = readFileSync(join(DB, "291_rnd_kennis.sql"), "utf8");
  const pair = sql.slice(sql.indexOf("function public._duel_rnd_pair"), sql.indexOf("revoke all on function public._duel_rnd_pair"));
  assert.match(pair, /exists \(select 1 from public\.duels x where x\.rnd and x\.accepted_at is not null/, "samen een 🎲-duel gespeeld");
  assert.match(pair, /not exists \(select 1 from public\.duels x where not x\.rnd and x\.accepted_at is not null/, "nooit een gewoon duel");
  assert.match(pair, /not exists \(select 1 from public\.pool_members m1 join public\.pool_members m2 on m2\.pool_id = m1\.pool_id/, "geen gedeeld team");
  assert.match(sql, /revoke all on function public\._duel_rnd_pair\(uuid, uuid\) from public, anon, authenticated;/);
  const create = sql.slice(sql.indexOf("FUNCTION public.duel_create"), sql.indexOf("FUNCTION public.duel_list"));
  assert.match(create, /if v_for_user is null then raise exception 'not_target'; end if;\n    v_rnd := public\._duel_rnd_pair\(auth\.uid\(\), v_for_user\);/, "via het gezichtje");
  assert.match(create, /if v_rnd and auth\.uid\(\) is not null and v_for_user is not null then v_rnd := public\._duel_rnd_pair\(auth\.uid\(\), v_for_user\); end if;/, "revanche: 🎲 tot een team");
  assert.match(sql, /if public\._duel_has_push\(v_b, null\) and not public\._duel_rnd_pair\(v_me, v_b\) then/, "⚡: geen push naar een 🎲-kennis");
  const list = sql.slice(sql.indexOf("FUNCTION public.duel_list"), sql.indexOf("FUNCTION public.ko_invite"));
  assert.match(list, /'busy', t\.busy, 'rnd', t\.rnd\)/);
  assert.match(list, /left join public\.profiles p on p\.user_id = g\.u/);
  assert.match(list, /where nm\.name is not null\n\s+and not exists \(select 1 from public\.bots b where b\.id = g\.u\)/, "geen bots als gezichtje");
  const json = sql.slice(sql.indexOf("FUNCTION public._duel_json"), sql.indexOf("FUNCTION public.duel_create"));
  assert.match(json, /'direct', d\.for_user is not null or d\.for_client is not null,/);
  assert.ok(!/nullif\(trim\(p\.username\), ''\) is not null\) end,/.test(json), "opp_acc zonder spelersnaam");
  assert.match(sql, /'from', coalesce\(nullif\(trim\(pr\.username\), ''\),\n\s+\(select nullif\(trim\(case when d\.c_user = i\.from_user then d\.c_name else d\.o_name end\), ''\) from public\.duels d where d\.id = i\.duel_id\)/);
  assert.ok(existsSync(join(DB, "291_rnd_kennis_test.sql")), "proefdraai");
  const rb = readFileSync(join(DB, "291_rnd_kennis_rollback.sql"), "utf8");
  assert.match(rb, /drop function if exists public\._duel_rnd_pair\(uuid, uuid\);\ncommit;/);
  assert.ok(rb.indexOf("drop function if exists public._duel_rnd_pair") > rb.lastIndexOf("CREATE OR REPLACE FUNCTION"), "eerst de oude defs, dan pas de functie weg");
});
