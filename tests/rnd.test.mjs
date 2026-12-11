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
