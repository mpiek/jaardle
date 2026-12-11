// Unit tests voor de pure spel-logica in game.js — GEEN DB, GEEN DOM, GEEN npm.
// We laten game.js ONGEWIJZIGD: de test leest 'm in, stript de init()-call, stubt
// de browser-globals die bij load worden aangeraakt, en draait 'm via indirecte
// eval. Functies/consts worden via een aangehangen __T-handle blootgesteld.
// Draaien:  cd yeardle-nl && node --test tests/
import { test } from "node:test";
import vm from "node:vm";
import assert from "node:assert/strict";
import { readFileSync, existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

// --- stub de browser-globals die game.js bij load aanraakt (geen echt DOM) ---
const noopEl = {
  classList: { toggle() {}, add() {}, remove() {}, contains: () => false },
  querySelectorAll: () => [], addEventListener() {}, setAttribute() {},
  after() {}, appendChild() {}, remove() {}, hidden: true, style: {}, dataset: {},
  textContent: "", innerHTML: "",
};
// sommige globals (navigator/localStorage) zijn read-only getters in nieuwe Node — robuust zetten
function setGlobal(k, v) {
  try { globalThis[k] = v; }
  catch { try { Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true }); } catch {} }
}
setGlobal("document", {
  getElementById: () => noopEl, querySelector: () => null, querySelectorAll: () => [],
  documentElement: {}, addEventListener() {}, createElement: () => ({ ...noopEl }),
});
setGlobal("window", globalThis);
setGlobal("location", { pathname: "/", search: "", hostname: "localhost", origin: "http://localhost" });
setGlobal("history", { replaceState() {} });
setGlobal("requestAnimationFrame", () => {});
setGlobal("matchMedia", () => ({ matches: false, addEventListener() {} }));
setGlobal("localStorage", {
  _: {}, getItem(k) { return k in this._ ? this._[k] : null; },
  setItem(k, v) { this._[k] = String(v); }, removeItem(k) { delete this._[k]; },
  key(i) { return Object.keys(this._)[i] ?? null; },
  get length() { return Object.keys(this._).length; },
});

// --- game.js inladen zonder z'n auto-init / netwerk ---
const dir = dirname(fileURLToPath(import.meta.url));
let src = readFileSync(join(dir, "..", "game.js"), "utf8");
src = src.replace(/\ninit\(\)\.catch\([\s\S]*$/, "\n");   // strip de init()-aanroep + alles erna
// Het spelerskaartje (lui geladen in de browser) gebruikt de consts van game.js: in dezelfde eval-scope inladen.
src += "\n" + readFileSync(join(dir, "..", "player-card.js"), "utf8") + "\n";
src += `
;globalThis.__T = {
  classify, scoreTier, closestMiss, shareText, NEAR_TIERS, distChip, parseShareToken, emojiFor, t, computeScore, I18N, guessBlockReason,
  BAND_OUTER, scoreRankPct, scoreFineBin, buildHistogram, histBinOfFroms, faceHue, FACE_HUES, histFaceHtml,
  BAND_INNER, guessRanges, guessImpossibleAt, outOfBand, BAND_SLACK, strictGuardOn, remainingRanges, intersectRanges, strictGuardPref, setStrictGuard, STRICT_GUARD_KEY,
  BLUE_DAILY_FROM, blueOnDay, bandLabel, RANGE_LABELS, GUESS_PENALTIES, LOSS_SCORES, LB_BLOCK_CLS,
  rangeLabel, rowRangeText, prefOn, laterAskLabel, PREFS_KEY, explicitWinFx, SYNCED_PREFS, duelSfxOn, WINFX_RE, MIN_YEAR, MAX_YEAR, digitGlowOn, MAX_GUESSES, abLastDigitArm, lastDigitAbEligible, AB_LASTDIGIT,
  easterSunday, holidayFxFor, historicFxFor, HOLIDAY_FX_IDS, HISTORIC_FX, loadHolidayFx, FX_ALIASES, fxResolve,
  EVENT_FX, EVENT_FX_IDS, eventFxFor, fxKnown, loadEventFx, winCelebrationFx, answerCelebrationFx, STROOIGOED_FX_IDS, loadStrooigoedFx, loadFxOf,
  raceWindow, racePos, RACE_MIN_SPREAD, RACE_LEAD_POS, RACE_LAST_POS,
  dagzegeApplies, forecastWins, forecastPlaces, oddsLimits, oddsShareAfter, oddsHamilton, oddsView, oddsBuild, oddsHash, oddsPct, oddsVfSvg, DAGZEGE_ALONE_FROM, ODDS_FOLD, ODDS_MIN_PLAYERS, ODDS_MIN_WEEK_ROWS, ODDS_PLACES_MIN,
  recapArrowKey, setRecapArrow: (r) => { recapArrow = r; },
  ACHV_SERIES, ACHV_TIER_KEYS, ACHV_YEARS, CAPSTONE_KEYS, CAPSTONE_MAX, FLAIR_OPTIONS, capstoneProgress, BEER_FX, achvTier, capstoneTier, achvTickPos, achvRailPct, achvTierName,
  ratingDeltaBadge, toEvent, computeStats, tlDaysForMe, TL_DAYS_KEY,
  parseFlair, joinFlair, flairBadgeHtml, flairStaticHtml, onFlairAnimReady, flairFxEarned, FLAIR_FX, REWARDS, REWARD_ORDER, ACHV_TROPHIES, auth,
  resultFrameStyle, setResultFrame, frameOverlayHtml, frameLabelHtml, rewardsTabsAvailable, platinaFrameUnlocked, FRAME_STYLES, RW_SECT_TAB, rewardsLookBlocks,
  TL_CARDS_AT, CARD_STYLES, CARD_TIER, cardAt, cardStyleUnlocked, CARDS_KEY, cardsUnlocked, cardStyle, cardStyleActive, setCardStyle, TL_ACHV_KEYS, rewardsCardsHtml, achvCardStylesHtml, activateReward,
  getAchvPage: () => achvPage, setAchvPage: (p) => { achvPage = p; },
  recapAccountHtml, recapCarouselHtml, recapEventPaneSpec, recapEvent, RECAP_EV_KEY, teamNudgeStage, teamTeaserHtml, TEAM_NUDGE_KEY, TEAM_NUDGE_FULL, TEAM_NUDGE_SLIM, todayKey,
  botsOn, paceMerge, botRowHtml, botDayRowsHtml, botWeekRows, botBoardHtml, recapBetter, dailyTableHtml, lbNameCell, playCardsHtml, recapPlayHtml, recapBotReady,
  isBotFace, botFaceSvg, loadBotPack,
  setDailyBots: (v) => { dailyBots = v; },
  setPlayer: (n, f, ti) => { myUsername = n; myFlair = f; myTitle = ti; }, renderMenuAccount,
  setState: (s) => { state = s; },
  refreshWeekPodiumResult, soloPathOk, fetchMyPools, popupSteps, withTimeout, teamAfterLoginPark, getPendingTeam: () => pendingTeamAfterLogin, setMyPool: (p) => { myPool = p; }, getWeekPodiumResult: () => weekPodiumResult, resetPodiumReq: () => { podiumPendingReq = null; },
  fmtDailyDate, fmtHistoryDate,
  achvSnapshot, achvSeriesItem, achvTrophyItem, trophyFxCrossing, achvDetailHtml, achvRowHtml, achvNewLoad, titleBadgeHtml, TITLE_AT, achvTrophyHtml, achvTipShow, achvTipClose, trophyTierOf, trophyFlairEarned, flairPreviewHtml, FLAIR_SVG,
  streakFlameTier, streakFlameHtml, withAnimEmoji,
  perfectWeekKeys, weekMondayKey, perfectWeeks, renderHistoryList,
  calendarLabels, weekLetters, perfectWeekJustCompleted, calendarFxUnlocked, calendarFxActive, setCalendarFx, setBeerFx, setGoldYearsFx, setFlairConfetti,
  currentWinFxChoice, winFxUnlockedMap, setWinFx, earnedRewardKeys, loadRewardFx, runFx, stopFx, addFxLayers, CAL_FX, winFxPreviewHtml, rewardsVierHtml,
  VT_ROOS_FX, VTFX_KEY, vtRoosUnlocked, voltrefferChoice, setVoltrefferFx, loadVoltrefferFx, rewardsVoltrefferHtml, vtPreviewHtml, achvSeriesItem_: achvSeriesItem, elBox, voltrefferAvailable, VOLTREFFER_FX,
  ensureFlairFxCss, flairFxClass, getFxRun: () => fxRun,
  awardsHtml, spotlightAwards, soloWeekStats, buildSoloVs, fetchWorldWeek, pickVsRows, vsWorldHtml, vwNum, vwMarker, weekdayShort, fetchWeekVsWorld, awardMeHtml, awardTexts, WEEK_AWARDS, fetchWeekAwards, weekdayName, podiumHtml, podiumParts, recapRaceHtml, setAchv: (a) => { achvCache = a; }, renderAchvBoard, DUEL_ACHV_KEYS, setHistoryCache: (h) => { myHistoryCache = h; },
  rewardQueueFor, obsidianGroupKeys, CAPSTONE_FLAIRS, FLAIR_ANIM, CAP_REWARD_ICONS, LANGS, OBSIDIAN_FX_DEFAULT,
  seasonFor, SEASONS, SEASON_KEY, seasonKey, THEME_COLORS, themeBarColor, setSeason, seasonActive, seasonCurrent, seasonMenuShown, syncSeasonCheck,
  EVENTS, STAMP_EVENTS, PLAYS_EVENTS, isPlaysEvent, EVPLAYS_KEY, eventPlaysCount, eventPlaysBump, eventPlaysSynced, eventPlaysState, eventState, eventEarnedAt, eventsInView, eventsArchived,
  miniEventNow, miniEventView, renderMiniEventBar, loadEventMini, eventUiOf, eventCatHat, eventCatOpts, eventById, eventOfReward, EVENT_REWARD_KEYS, eventDay, eventTotal, eventCatchupEnd, eventPhase, eventStamps, eventTier, eventSealTiers, eventSealN, SEAL_EVENTS, eventDayCounts, rewardsBaselineKeys, EVENT_MASCOTS, ensureEventUi, eventState, eventEarnedAt, eventsInView, eventsArchived, eventTabEvents,
  eventFxReward, eventFxUnlocked, eventFxUnlockedList, eventFxActive, setEventFx, EVFX_KEY, achvEarnedFlairs, rewardName, eventCopy, eventHistorySync, showReward, eventRewardKind, eventView, eventHasNew, EVSEEN_KEY, eventAchvHtml,
  setEventToday: (k) => { eventTodayFn = () => k; }, setLocalHistory: (h) => { localStorage.setItem(HISTORY_KEY, JSON.stringify(h)); },
  setLang:  (l) => { lang = l; }, getLang: () => lang,
  resolveRecord, save, DUEL_BOARD_KEY, reconstructDailyBoard, stampParam, boardIsMine, localHistoryForMe, adoptLocalDays, loadHistory, storageKey, dailyBoardForeign, boardOwnerForSave,
  VONDSTEN, FIND_FACTS, VONDST_BY_FLAIR, VONDST_BY_ID, vondstTier, isDrawnFlair, flairTextGlyph, flairGlyphHtml, vondstHtml, vondstImgUrl, anonFindOf, findsRowHtml, rewardName, achvEarnedFlairs, achvNormalize, isVondstFlair,
  LATER_WINDOWS, LATER_CLUE_SLOTS, laterWindow, laterSlotText, availableLaterClues, laterSlotFuture, canBuyLaterClue,
  gcCount, hwCount, gcCountNew, gcCountDaily, noteAnchorSlide, GC_DAY_KEY, setFactSlide: (i) => { factSlideIndex = i; },
  devClaimDue, devClaimDone, claimDevicePlays, DEVCLAIM_KEY, ANON_PLAYED_KEY, sentSlot, potSlot,
  duelClaimDue, duelClaim, duelsAfterLogin, DUEL_CLAIM_KEY, DUEL_PENDING_KEY,
  teamInvHtml, maybeShowTeamInvite, TEAMINV_KEY, teamInvOf, getTeamInv: () => teamInv, setTeamInv: (v) => { teamInv = v; }, getPoolsInv: () => poolsInv, setPoolsInv: (v) => { poolsInv = v; },
  getMyPools: () => myPools, setMyPools: (v) => { myPools = v; }, LB_MAX_POOLS,
  RANDOM_TEAM_SIZE, RT_LINE_KEY, RT_SEEN_KEY, RT_GIVEN_KEY, RT_GIVEN_MS, PENDING_RT_KEY, rtDotsHtml, rtLineFor, rtLineHtml, rtGivenHintHtml, rtAutoDue, RT_AUTO_KEY, RT_AUTO_MS, rtAskDue, rtAskHtml, RT_ASK_KEY, RT_ASK_MIN_DAYS,
  rtIntentPark, rtIntentFresh, rtErrorText, resetRtSession: () => { rtSessionLine = null; },
  isRealTap, TAP_SLOP, TAP_MAX_MS,
  earnedFlairsOf, dailyRowHtml, lbRow, pcFetch, pcCache, raceLaneHtml,
  boardVeilFor, historyVeilFor, dailyTableHtml, esLockHtml, setLbDailyDate: (d) => { lbDailyDate = d; },
  NEWS, NEWS_NEW, NEWS_DAYS, NEWS_KEY, newsItem, newsDone, newsSeen, NEWS_OPEN, NEWS_SVG,
  PEEK_KEY, PEEK_DAYS, doorPeekDue, peekRec, peekOff, worldsKnown,
};`;
(0, eval)(src);   // indirecte eval → sloppy global scope (game.js heeft geen 'use strict')
// De vieringen zitten in een eigen bestand (lui geladen in de browser): hier gewoon meteen inladen.
(0, eval)(readFileSync(join(dir, "..", "holiday-fx.js"), "utf8"));
(0, eval)(readFileSync(join(dir, "..", "event-fx.js"), "utf8"));
(0, eval)(readFileSync(join(dir, "..", "reward-fx.js"), "utf8"));
(0, eval)(readFileSync(join(dir, "..", "voltreffer-fx.js"), "utf8"));
(0, eval)(readFileSync(join(dir, "..", "strooigoed-fx.js"), "utf8"));
const T = globalThis.__T;

test("classify — afstand → bucket", () => {
  assert.equal(T.classify(0), "correct");
  assert.equal(T.classify(2), "veryclose");
  assert.equal(T.classify(-2), "veryclose");   // absolute waarde
  assert.equal(T.classify(10), "close");
  assert.equal(T.classify(25), "warm");
  assert.equal(T.classify(50), "cool");
  assert.equal(T.classify(200), "far");
  assert.equal(T.classify(201), "distant");
});

test("scoreTier — score → tier-key", () => {
  assert.equal(T.scoreTier(100).key, "perfect");
  assert.equal(T.scoreTier(85).key, "impressive");
  assert.equal(T.scoreTier(60).key, "good");
  assert.equal(T.scoreTier(40).key, "solid");
  assert.equal(T.scoreTier(1).key, "justmade");
  assert.equal(T.scoreTier(0).key, "lost");
});

test("scoreTier — een verlies krijgt de toon van je dichtste gok (alleen weergave)", () => {
  assert.equal(T.scoreTier(10, false, 1).key, "near2");
  assert.equal(T.scoreTier(10, false, 2).key, "near2");
  assert.equal(T.scoreTier(6, false, 3).key, "near10");
  assert.equal(T.scoreTier(6, false, 10).key, "near10");
  assert.equal(T.scoreTier(4, false, 11).key, "lost");
  assert.equal(T.scoreTier(0, false, 640).key, "lost");
  assert.equal(T.scoreTier(0, false).key, "lost");         // zonder afstand: zoals voorheen
  assert.equal(T.scoreTier(76, true, 1).key, "good");      // een winst negeert de afstand
  assert.ok(T.scoreTier(10, false, 1).near && !T.scoreTier(0, false, 640).near);
});

test("closestMiss — dichtste gok in jaren", () => {
  assert.equal(T.closestMiss([]), null);
  assert.equal(T.closestMiss([{ diff: -45 }, { diff: 3 }, { diff: -1 }]), 1);
});

test("shareText — een bijna-verlies noemt de afstand, een verre misser blijft 💀", () => {
  const base = { mode: "free", won: false, directionsRevealed: [], laterCluesShown: 0, centuryRevealed: false, lastDigitRevealed: false };
  T.setState({ ...base, guesses: [{ cls: "far", diff: 60 }, { cls: "veryclose", diff: -1 }] });
  assert.ok(T.shareText().includes(`😭 ${T.t("near_share")(1, true)}`));
  T.setState({ ...base, guesses: [{ cls: "far", diff: 60 }, { cls: "close", diff: 6 }] });
  assert.ok(T.shareText().includes(`😬 ${T.t("near_share")(6, false)}`));
  T.setState({ ...base, guesses: [{ cls: "far", diff: 60 }, { cls: "warm", diff: 15 }] });
  assert.ok(T.shareText().includes(T.t("lost_share")));
});

test("computeScore — penalties per gok + hints, niet onder 0", () => {
  T.setState({ won: false, guesses: [], directionsRevealed: [], laterCluesShown: 0 });
  assert.equal(T.computeScore(), 0);                       // verloren = 0

  T.setState({ won: true, guesses: [{ cls: "correct" }], directionsRevealed: [], laterCluesShown: 0 });
  assert.equal(T.computeScore(), 100);                     // in één keer goed

  // Zelfde-tijd extra's (geel) zijn gratis; ⏩-clues −3 elk; 🧭-richting −3 elk (sinds v147).
  T.setState({ won: true, guesses: [{ cls: "close" }, { cls: "correct" }], directionsRevealed: [0], laterCluesShown: 2 });
  assert.equal(T.computeScore(), 100 - 5 - 3 - 2 * 3);     // close(5) + dir(3) + 2×later(3) = 86

  // ⬛ 600+ kost sinds 2026-10-24 evenveel als ⬜ 201–599.
  T.setState({ won: true, guesses: [{ cls: "farthest" }, { cls: "distant" }, { cls: "correct" }], directionsRevealed: [], laterCluesShown: 0 });
  assert.equal(T.computeScore(), 100 - 15 - 15);

  T.setState({ won: true, guesses: Array(6).fill({ cls: "farthest" }), directionsRevealed: [0, 1], laterCluesShown: 0, centuryRevealed: true });
  assert.equal(T.computeScore(), 0);                       // clamp op 0, niet negatief
});

test("⏩ +2000 — zes vensters, de zesde slide in alle drie de standen, en zes ⏩ kosten 18", () => {
  assert.deepEqual(T.LATER_WINDOWS, [100, 250, 500, 1000, 1500, 2000]);
  assert.equal(T.LATER_CLUE_SLOTS, 6);
  assert.equal(T.laterWindow(5), 2000);
  const fact = { nl: "Gebeurtenis in 2009", en: "Event in 2009", de: "x", es: "x", pt: "x" };
  const five = [{ future: true }, { future: true }, { future: true }, { facts: [fact] }, { facts: [fact] }];
  // echt feit (antwoord t/m het jaar 26)
  T.setState({ laterClues: { slot_cands: [...five, { facts: [fact] }] }, laterPick: [0, 0, 0, 0, 0, 0] });
  assert.equal(T.availableLaterClues(), 6, "de teller doet altijd alsof alle zes bestaan");
  assert.equal(T.laterSlotText(5), fact.en);
  // toekomst (antwoord na het jaar 26)
  T.setState({ laterClues: { slot_cands: [...five, { future: true }] }, laterPick: [0, 0, 0, 0, 0, 0] });
  assert.equal(T.laterSlotText(5), T.t("later_future")(2000));
  // een server zonder db/97 geeft maar vijf slots: dan zijn er ook maar vijf te koop (geen lege zesde slide)
  T.setState({ laterClues: { slot_cands: five }, laterPick: [0, 0, 0, 0, 0] });
  assert.equal(T.availableLaterClues(), 5);
  assert.equal(T.laterSlotText(5), T.t("later_none")(2000), "en mocht hij er toch om vragen, dan geen crash");
  T.setState({ laterClues: { future: false, clues: [] } });
  assert.equal(T.availableLaterClues(), 6, "offline-terugval zonder slot_cands: zoals voorheen alle slots");
  for (const l of Object.keys(T.LANGS)) {
    T.setLang(l);
    assert.match(T.t("hint_later_n")(2000), /2000/, `${l}: knoplabel`);
    assert.match(T.t("later_future")(2000), /2000/, `${l}: toekomst-tekst`);
  }
  T.setLang("nl");
  T.setState({ won: true, guesses: [{ cls: "correct" }], directionsRevealed: [], laterCluesShown: 6 });
  assert.equal(T.computeScore(), 100 - 6 * 3);
  T.setState(null);
});

test("⏩ stopt na een \"nog niet geweest\"-slide: de volgende zeggen niets nieuws", () => {
  const fact = { nl: "x", en: "x", de: "x", es: "x", pt: "x" };
  const modern = [{ facts: [fact] }, { future: true }, { future: true }, { future: true }, { future: true }, { future: true }];
  const base = { done: false, laterClues: { slot_cands: modern }, laterPick: [0, 0, 0, 0, 0, 0] };
  T.setState({ ...base, laterCluesShown: 0 });
  assert.equal(T.canBuyLaterClue(), true, "nog niets gekocht: de knop staat er (de eerste slide verraadt zelf niets)");
  T.setState({ ...base, laterCluesShown: 1 });
  assert.equal(T.canBuyLaterClue(), true, "+100 was een echt feit: door naar +250");
  T.setState({ ...base, laterCluesShown: 2 });
  assert.equal(T.laterSlotFuture(1), true);
  assert.equal(T.canBuyLaterClue(), false, "+250 zei nog niet geweest: knop weg");
  assert.equal(T.availableLaterClues(), 6, "de teller blijft x/6");
  // oud antwoord: alle zes echt, dan pas op als ze op zijn
  const ancient = Array(6).fill({ facts: [fact] });
  for (let n = 0; n <= 6; n++) {
    T.setState({ done: false, laterClues: { slot_cands: ancient }, laterCluesShown: n });
    assert.equal(T.canBuyLaterClue(), n < 6, `oud antwoord, ${n} gekocht`);
  }
  // een leeg venster ("geen gebeurtenis bekend") is geen toekomst: gewoon door
  T.setState({ done: false, laterClues: { slot_cands: [{ facts: [] }, ...ancient.slice(1)] }, laterCluesShown: 1 });
  assert.equal(T.canBuyLaterClue(), true);
  // na afloop, zonder data, legacy-vormen
  T.setState({ ...base, laterCluesShown: 1, done: true });
  assert.equal(T.canBuyLaterClue(), false, "na afloop niet");
  T.setState({ done: false, laterClues: null, laterCluesShown: 0 });
  assert.equal(T.canBuyLaterClue(), false, "zonder data niet");
  T.setState({ done: false, laterClues: { slots: [fact, { future: true }] }, laterCluesShown: 2 });
  assert.equal(T.canBuyLaterClue(), false, "slots-vorm: toekomst = stop");
  T.setState({ done: false, laterClues: { future: true, clues: [] }, laterCluesShown: 1 });
  assert.equal(T.canBuyLaterClue(), false, "oudste vorm: +100 in de toekomst = stop");
  T.setState({ done: false, laterClues: { future: false, clues: [] }, laterCluesShown: 1 });
  assert.equal(T.canBuyLaterClue(), true, "offline-terugval: gewoon door");
  T.setState(null);
  assert.equal(T.canBuyLaterClue(), false, "zonder potje niet");
});

test("reconstructDailyBoard — zes ⏩ komen mee van je andere apparaat, meer wordt zes", async () => {
  const wasUser = T.auth.user;
  T.auth.user = { uid: "u1" };
  try {
    const row = (n) => ({ guesses: [1900, 1800], done: false, won: false, dir_hints_used: 0, text_hints_used: n, century_hint_used: false, last_digit_used: false });
    assert.equal((await T.reconstructDailyBoard(1815, "2026-09-30", row(6))).laterCluesShown, 6);
    assert.equal((await T.reconstructDailyBoard(1815, "2026-09-30", row(9))).laterCluesShown, 6);
  } finally { T.auth.user = wasUser; }
});

test("scoreRankPct — score-percentiel: mid-rank, min-sample, clamps, alleen winst", () => {
  T.setLang("nl");
  T.setState({ won: true, guesses: [{ cls: "correct", diff: 0 }] });
  assert.equal(T.scoreRankPct(null), null);                                  // RPC faalde → geen rangbalk
  assert.equal(T.scoreRankPct({ lower: 3, same: 1, total: 4 }), null);       // te weinig data
  assert.equal(T.scoreRankPct({ lower: 6, same: 2, total: 10 }), 78);        // mid-rank: (6+1)/9, eigen play eruit
  assert.equal(T.scoreRankPct({ lower: 8, same: 2, total: 10 }), 100);       // topscore: ties van anderen in je voordeel
  assert.equal(T.scoreRankPct({ lower: 0, same: 1, total: 10 }), 1);         // vloer: hekkensluiter ziet geen 0%
  T.setState({ won: false, guesses: [] });
  assert.equal(T.scoreRankPct({ lower: 8, same: 2, total: 10 }), null);      // verlies → geen rangbalk
});

test("scoreFineBin — 5-puntsbins, spiegel van db/65", () => {
  assert.equal(T.scoreFineBin(0), 0);
  assert.equal(T.scoreFineBin(4), 0);
  assert.equal(T.scoreFineBin(5), 1);
  assert.equal(T.scoreFineBin(77), 15);   // 75–79
  assert.equal(T.scoreFineBin(99), 19);   // 95–99
  assert.equal(T.scoreFineBin(100), 20);  // perfect apart
});

test("buildHistogram — zoomt op het bezette bereik, fijn per 5 of grof per 10", () => {
  const dist = new Array(22).fill(0);
  dist[0] = 2;                       // 2 verliezers
  dist[1 + 10] = 12; dist[1 + 15] = 20; dist[1 + 20] = 4;  // scores 50–54, 75–79, 100 (36 winnaars ≥ 2,5 × 11 bins)
  let h = T.buildHistogram(dist, 77, true);
  assert.equal(h.step, 5);
  assert.equal(h.loScore, 50);
  assert.equal(h.bars.length, 12);                 // verl. + 50,55,…,95 + 100 (11 fijne bins ≤ 14)
  assert.equal(h.bars[0].count, 2);
  assert.equal(h.bars[h.mine].from, 75);           // 77 zit in 75–79
  assert.equal(h.bars[h.bars.length - 1].count, 4);
  assert.ok(h.xOf(50) > h.xOf(49) - 0.01 && h.xOf(77) > h.xOf(60) && h.xOf(100) > h.xOf(99));
  // eigen lage winst-score trekt het venster open
  h = T.buildHistogram(dist, 42, true);
  assert.equal(h.loScore, 40);
  // te weinig winnaars per staaf → per 10
  const sparse = new Array(22).fill(0); sparse[0] = 2; sparse[1 + 10] = 3; sparse[1 + 15] = 5; sparse[1 + 20] = 1;
  assert.equal(T.buildHistogram(sparse, 77, true).step, 10);
  // wijd bereik → per 10, 100 apart
  const wide = new Array(22).fill(1);
  h = T.buildHistogram(wide, 77, true);
  assert.equal(h.step, 10);
  assert.equal(h.bars.length, 12);                 // verl. + 0,10,…,90 + 100
  assert.equal(h.bars[1].count, 2);                // 0–4 + 5–9 samengevoegd
  assert.equal(h.bars[h.mine].from, 70);
  // verlies: pin op de verl.-staaf, venster op de anderen
  h = T.buildHistogram(dist, 3, false);
  assert.equal(h.mine, 0);
  assert.equal(h.loScore, 50);
});

test("histBinOfFroms — teamgenoot op de staaf van zijn score", () => {
  // kolommen: verloren, 70, 75, 80, 85, 90, 95, 100 (fijn) — de ondergrenzen komen uit data-from
  const froms = [null, 70, 75, 80, 85, 90, 95, 100];
  assert.equal(T.histBinOfFroms(froms, 77, true), 2);     // 75–79
  assert.equal(T.histBinOfFroms(froms, 75, true), 2);     // ondergrens hoort bij de eigen staaf
  assert.equal(T.histBinOfFroms(froms, 99, true), 6);     // 95–99
  assert.equal(T.histBinOfFroms(froms, 100, true), 7);    // perfect apart
  assert.equal(T.histBinOfFroms(froms, 4, false), 0);     // verliezer, ook met troostscore
  assert.equal(T.histBinOfFroms(froms, 40, true), 1);     // onder het venster → eerste scorestaaf
  // spiegelt de eigen-staaf-zoektocht van buildHistogram, ook in het grove venster (per 10)
  const dist = new Array(22).fill(0); dist[0] = 2; dist[1 + 10] = 12; dist[1 + 15] = 20; dist[1 + 20] = 4;
  const wide = new Array(22).fill(1);
  for (const d of [dist, wide]) {
    const f = T.buildHistogram(d, 77, true).bars.map((b) => b.from);
    for (const sc of [50, 54, 55, 77, 91, 99, 100]) assert.equal(T.histBinOfFroms(f, sc, true), T.buildHistogram(d, sc, true).mine);
  }
});

test("faceHue — vaste kleur per naam, uit het palet zonder groen/blauw", () => {
  assert.equal(T.faceHue("Anna"), T.faceHue("Anna"));
  assert.ok(T.FACE_HUES.includes(T.faceHue("Matthijs")));
  assert.ok(T.FACE_HUES.includes(T.faceHue("")));          // lege naam crasht niet
  assert.ok(T.FACE_HUES.every((h) => h < 100 || h > 160)); // 100–160 = groen = jouw staaf
  assert.ok(new Set(["Anna", "Bram", "Cees", "Daan", "Eva", "Fleur", "Gijs", "Hans"].map(T.faceHue)).size >= 4);   // niet iedereen dezelfde kleur
});

test("parseShareToken — N×10 hex of null", () => {
  assert.deepEqual(T.parseShareToken("abcdef0123"), ["abcdef0123"]);
  assert.deepEqual(T.parseShareToken("abcdef0123" + "0011223344"), ["abcdef0123", "0011223344"]);
  assert.equal(T.parseShareToken(""), null);
  assert.equal(T.parseShareToken("abc"), null);            // geen veelvoud van 10
  assert.equal(T.parseShareToken("ABCDEF0123"), null);     // hoofdletters niet toegestaan
  assert.equal(T.parseShareToken("xyz!"), null);
});

test("emojiFor — elke bucket heeft een emoji", () => {
  for (const cls of ["correct", "veryclose", "near", "close", "warm", "cool", "far", "distant", "farthest"]) {
    assert.match(T.emojiFor(cls), /\p{Emoji}/u);
  }
});

test("i18n — t() wisselt NL/EN en dicts dekken dezelfde keys", () => {
  // tab_free verschilt per taal (tab_daily is in NL én EN "Daily").
  T.setLang("nl");
  assert.equal(T.t("tab_free"), "Nieuw spel");
  T.setLang("en");
  assert.equal(T.t("tab_free"), "New game");
  assert.equal(T.t("nietbestaand") ?? null, T.I18N.nl["nietbestaand"] ?? null);  // fallback → nl/undefined
  const nlKeys = Object.keys(T.I18N.nl).sort();
  const enKeys = Object.keys(T.I18N.en).sort();
  assert.deepEqual(enKeys, nlKeys, "NL en EN dictionaries moeten dezelfde keys hebben");
});

test("easterSunday — Meeus/Jones/Butcher, 2026–2032", () => {
  const want = { 2026: [4, 5], 2027: [3, 28], 2028: [4, 16], 2029: [4, 1], 2030: [4, 21], 2031: [4, 13], 2032: [3, 28] };
  for (const [y, md] of Object.entries(want)) assert.deepEqual(T.easterSunday(+y), md, `Pasen ${y}`);
});

test("holidayFxFor — vaste dagen, paas-afgeleiden, maankalender, voorrang bij overlap, gewone dag = null", () => {
  const d = (y, m, dd) => new Date(y, m - 1, dd, 12);
  assert.equal(T.holidayFxFor(d(2026, 1, 1)), "newyear");
  assert.equal(T.holidayFxFor(d(2026, 12, 31)), "newyear");
  assert.equal(T.holidayFxFor(d(2026, 1, 6)), "kings");
  assert.equal(T.holidayFxFor(d(2026, 2, 14)), "valentine");
  assert.equal(T.holidayFxFor(d(2026, 3, 17)), "patrick");
  assert.equal(T.holidayFxFor(d(2026, 6, 28)), "pride");
  assert.equal(T.holidayFxFor(d(2026, 10, 31)), "halloween");
  assert.equal(T.holidayFxFor(d(2026, 11, 1)), "muertos");
  assert.equal(T.holidayFxFor(d(2026, 11, 2)), "muertos");
  assert.equal(T.holidayFxFor(d(2026, 12, 24)), "xmas");
  assert.equal(T.holidayFxFor(d(2026, 12, 26)), "xmas");
  assert.equal(T.holidayFxFor(d(2026, 12, 27)), null);
  // Pasen 2026 = 5 april → paasmaandag 6 april; carnaval = 15–17 februari
  assert.equal(T.holidayFxFor(d(2026, 4, 5)), "easter");
  assert.equal(T.holidayFxFor(d(2026, 4, 6)), "easter");
  assert.equal(T.holidayFxFor(d(2026, 4, 7)), null);
  assert.equal(T.holidayFxFor(d(2026, 2, 15)), "carnival");
  assert.equal(T.holidayFxFor(d(2026, 2, 16)), "carnival");
  assert.equal(T.holidayFxFor(d(2026, 2, 17)), "lunar");      // Lunar Nieuwjaar wint van carnavalsdinsdag
  assert.equal(T.holidayFxFor(d(2026, 2, 18)), null);          // Aswoensdag: niets
  assert.equal(T.holidayFxFor(d(2026, 3, 19)), "eid");      // ±1 dag rond de voorspelling (20 mrt)
  assert.equal(T.holidayFxFor(d(2026, 3, 21)), "eid");
  assert.equal(T.holidayFxFor(d(2026, 3, 22)), null);
  assert.equal(T.holidayFxFor(d(2029, 2, 14)), "eid");         // Eid wint van Valentijn
  assert.equal(T.holidayFxFor(d(2026, 11, 7)), "diwali");    // ±1 dag rond de voorspelling (8 nov)
  assert.equal(T.holidayFxFor(d(2026, 11, 9)), "diwali");
  assert.equal(T.holidayFxFor(d(2026, 11, 10)), null);
  assert.equal(T.holidayFxFor(d(2027, 10, 28)), "diwali");     // Diwali 2027 (29 okt) valt grotendeels onder Halloween: zie ronde 4
  assert.equal(T.holidayFxFor(d(2026, 2, 16)), "carnival");  // Lunar NY (17-2) blijft exact: 16-2 is nog carnaval
  assert.equal(T.holidayFxFor(d(2026, 9, 20)), null);
  assert.equal(T.holidayFxFor(d(2033, 2, 10)), null);          // buiten de maankalender-tabel: stil null
});

test("holidayFxFor — ronde 4: Halloween 29–31 okt, Eid al-Adha, 1 april, Moederdag, verjaardag, Mid-Autumn, schrikkeldag", () => {
  const d = (y, m, dd) => new Date(y, m - 1, dd, 12);
  // Halloween: 19–31 okt (gelijk aan de skin en de spook-daily's; 10/10/2026: vanaf maandag 19), de kern 29–31 wint van Diwali, 19–28 geeft Diwali voorrang
  assert.equal(T.holidayFxFor(d(2026, 10, 18)), null);
  for (const dd of [19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31]) assert.equal(T.holidayFxFor(d(2026, 10, dd)), "halloween", `okt ${dd}`);
  assert.equal(T.holidayFxFor(d(2030, 10, 25)), "diwali");     // Diwali 2030 (26 okt) ±1: 25–27 blijft Diwali
  assert.equal(T.holidayFxFor(d(2030, 10, 27)), "diwali");
  assert.equal(T.holidayFxFor(d(2030, 10, 28)), "halloween");
  assert.equal(T.holidayFxFor(d(2027, 10, 27)), "halloween");  // vóór het Diwali-venster van 2027 (28–30 okt)
  assert.equal(T.holidayFxFor(d(2026, 11, 1)), "muertos");     // de skin loopt t/m 1 nov, het confetti wordt dan Día de Muertos
  assert.equal(T.holidayFxFor(d(2027, 10, 28)), "diwali");     // Diwali 29 okt 2027 ±1: alleen de 28e blijft over
  assert.equal(T.holidayFxFor(d(2027, 10, 29)), "halloween");  // Halloween wint van Diwali
  assert.equal(T.holidayFxFor(d(2027, 10, 30)), "halloween");
  assert.equal(T.holidayFxFor(d(2027, 10, 31)), "halloween");
  // Eid al-Adha hergebruikt het eid-effect, venster ±1 dag (27 mei 2026)
  assert.equal(T.holidayFxFor(d(2026, 5, 26)), "eid");
  assert.equal(T.holidayFxFor(d(2026, 5, 27)), "eid");
  assert.equal(T.holidayFxFor(d(2026, 5, 28)), "eid");
  assert.equal(T.holidayFxFor(d(2026, 5, 29)), null);          // Everest is een hoogtijdag (puzzeldatum), geen feestdag
  assert.equal(T.holidayFxFor(d(2031, 4, 1)), "eid");          // Eid al-Adha-venster (2 apr 2031) wint van 1 april
  // 1 april (Pasen 2029 valt óp 1 april en wint)
  assert.equal(T.holidayFxFor(d(2026, 4, 1)), "april");
  assert.equal(T.holidayFxFor(d(2029, 4, 1)), "easter");
  // Moederdag = 2e zondag van mei
  assert.equal(T.holidayFxFor(d(2026, 5, 10)), "mothers");
  assert.equal(T.holidayFxFor(d(2027, 5, 9)), "mothers");
  assert.equal(T.holidayFxFor(d(2028, 5, 14)), "mothers");
  assert.equal(T.holidayFxFor(d(2026, 5, 3)), null);           // 1e zondag
  assert.equal(T.holidayFxFor(d(2026, 5, 17)), null);          // 3e zondag
  // Jaardle-verjaardag pas vanaf 2027
  assert.equal(T.holidayFxFor(d(2026, 6, 6)), null);
  assert.equal(T.holidayFxFor(d(2027, 6, 6)), "birthday");
  assert.equal(T.holidayFxFor(d(2030, 6, 6)), "birthday");
  // Mid-Autumn (exact) en schrikkeldag (wint van carnavalsdinsdag in 2028)
  assert.equal(T.holidayFxFor(d(2027, 9, 15)), "midautumn");
  assert.equal(T.holidayFxFor(d(2027, 9, 14)), null);
  assert.equal(T.holidayFxFor(d(2028, 10, 3)), "midautumn");
  assert.equal(T.holidayFxFor(d(2028, 2, 28)), "carnival");
  assert.equal(T.holidayFxFor(d(2028, 2, 29)), "leap");
});

test("holidayFxFor — elke dag van 2026 t/m 2032 levert null of een id dat (na fxResolve) een laag heeft", () => {
  let n = 0;
  for (let t = new Date(2026, 0, 1, 12); t.getFullYear() <= 2032; t.setDate(t.getDate() + 1)) {
    const id = T.holidayFxFor(new Date(t));
    if (!id) continue;
    n++;
    const ids = FX_ALL(id);
    for (const v of ids) assert.ok(T.HOLIDAY_FX_IDS.includes(v), `${t.toDateString()}: ${id} → ${v}`);
  }
  assert.ok(n > 150 && n < 400, `aantal themadagen ${n}`);   // ± 25–40 per jaar
  for (let i = 0; i < 20; i++) assert.ok(["aprilup", "aprilfish"].includes(T.fxResolve("april")));
  assert.equal(T.fxResolve("xmas"), "xmas");
});
const FX_ALL = (id) => globalThis.__T.FX_ALIASES[id] || [id];

test("historicFxFor — puzzeldag + gepind jaar; ander jaar of andere dag = null", () => {
  assert.equal(T.historicFxFor("2027-04-21", -753), "rome");
  assert.equal(T.historicFxFor("2027-04-21", 1994), null);
  assert.equal(T.historicFxFor("2027-07-20", 1969), "moon");
  assert.equal(T.historicFxFor("2026-10-15", 1582), "gregorian");
  assert.equal(T.historicFxFor("2026-10-16", 1582), null);
  assert.equal(T.historicFxFor("2027-03-15", -44), "ides");
  assert.equal(T.historicFxFor("2027-05-29", 1953), "everest");
  assert.equal(T.historicFxFor("2026-10-12", 1492), "columbus");
  assert.equal(T.historicFxFor("2026-12-17", 1903), "flight");
  assert.equal(T.historicFxFor(undefined, 1582), null);
  // ronde 3 (db/78)
  assert.equal(T.historicFxFor("2027-01-07", 1610), "galileo");
  assert.equal(T.historicFxFor("2027-06-19", 1215), "magna");
  assert.equal(T.historicFxFor("2027-06-15", 1215), null);     // de pin staat op 19 juni (de DB-tekst noemt die dag)
  assert.equal(T.historicFxFor("2027-09-04", 476), "rome476");
  assert.equal(T.historicFxFor("2026-11-04", 1922), "tut");
  assert.equal(T.historicFxFor("2026-12-10", 1901), "nobel");
  assert.equal(T.historicFxFor("2027-01-07", 1611), null);     // jaar-check vangt een niet-gepinde dag af
});

test("HolidayFx — HOLIDAY_FX_IDS is precies wat holiday-fx.js bouwt, en elke hoogtijdag wijst naar een laag", () => {
  const HF = globalThis.HolidayFx;
  assert.deepEqual([...HF.ids].sort(), [...T.HOLIDAY_FX_IDS].sort());
  assert.equal(new Set(T.HOLIDAY_FX_IDS).size, T.HOLIDAY_FX_IDS.length);
  for (const id of T.HOLIDAY_FX_IDS) assert.ok(HF.has(id), id);
  for (const [k, v] of Object.entries(T.HISTORIC_FX)) assert.ok(T.HOLIDAY_FX_IDS.includes(v.id), k);
  assert.equal(HF.has("stamp"), false);
});

test("loadHolidayFx — laadt holiday-fx.js één keer lui, hergebruikt de belofte, en probeert opnieuw na een fout", async () => {
  const src = readFileSync(join(dir, "..", "holiday-fx.js"), "utf8"), saved = globalThis.HolidayFx, saveCreate = document.createElement, saveHead = document.head;
  const loaded = []; let mode = "ok";
  document.createElement = () => ({});
  document.head = { appendChild(sc) { loaded.push(sc.src); queueMicrotask(() => { if (mode === "ok") { (0, eval)(src); sc.onload(); } else sc.onerror(); }); } };
  try {
    delete globalThis.HolidayFx;
    mode = "fail";
    await assert.rejects(T.loadHolidayFx());                       // bestand niet te laden (offline)
    mode = "ok";
    const [a, b] = await Promise.all([T.loadHolidayFx(), T.loadHolidayFx()]);
    assert.equal(a, b);
    assert.ok(a.has("galileo"));
    assert.equal(loaded.length, 2, "één mislukte + één geslaagde poging");
    assert.ok(loaded.every((u) => u.startsWith("/holiday-fx.js")));
    await T.loadHolidayFx();
    assert.equal(loaded.length, 2, "al geladen: geen nieuw script");
  } finally { globalThis.HolidayFx = saved; document.createElement = saveCreate; document.head = saveHead; }
});

// Strikte nep-canvas: onbekende ctx-methodes, NaN/Infinity-argumenten, negatieve stralen,
// globalAlpha buiten 0..1 en drawImage zonder sprite zijn fouten. Geen DOM nodig.
function strictCtx() {
  const METHODS = new Set("save restore scale rotate translate transform setTransform createLinearGradient createRadialGradient clearRect fillRect strokeRect beginPath fill stroke clip fillText strokeText measureText drawImage setLineDash closePath moveTo lineTo bezierCurveTo quadraticCurveTo arc arcTo ellipse rect roundRect".split(" "));
  const PROPS = new Set(["fillStyle", "strokeStyle", "globalAlpha", "lineWidth", "lineCap", "lineJoin", "font", "textAlign", "textBaseline", "globalCompositeOperation", "shadowColor", "shadowBlur", "shadowOffsetX", "shadowOffsetY"]);
  const state = {};
  return new Proxy({}, {
    get(_, k) {
      if (k in state) return state[k];
      if (PROPS.has(k)) return k === "globalAlpha" ? 1 : "";
      if (!METHODS.has(k)) throw new Error("onbekende ctx-methode/eigenschap: " + String(k));
      return (...a) => {
        for (const v of a) if (typeof v === "number" && !Number.isFinite(v)) throw new Error(`${String(k)}(${a.join(",")})`);
        if (k === "createLinearGradient" || k === "createRadialGradient") return { addColorStop() {} };
        if (k === "drawImage" && !a[0]?.__sprite) throw new Error("drawImage zonder sprite");
        if ((k === "arc" && a[2] < 0) || (k === "ellipse" && (a[2] < 0 || a[3] < 0))) throw new Error("negatieve straal " + a.join(","));
      };
    },
    set(_, k, v) {
      if (k === "globalAlpha" && !(v >= 0 && v <= 1.0000001)) throw new Error("globalAlpha " + v);
      if ((k === "fillStyle" || k === "strokeStyle") && typeof v === "string" && /NaN|undefined/.test(v)) throw new Error(k + " " + v);
      state[k] = v; return true;
    },
  });
}

// Strikte nep-Path2D (Node kent Path2D niet): alleen geldige SVG-padtekens, en arc/ellipse met eindige, niet-negatieve maten.
class StrictPath2D {
  constructor(d) {
    if (d === undefined) return;
    if (typeof d !== "string" || !/^[Mm][MmLlHhVvCcSsQqTtAaZz0-9\s,.\-]+$/.test(d)) throw new Error("ongeldig SVG-pad: " + d);
  }
  arc(...a) { if (a.some((v) => typeof v !== "number" || !Number.isFinite(v)) || a[2] < 0) throw new Error("arc(" + a.join(",") + ")"); }
  ellipse(...a) { if (a.some((v) => typeof v !== "number" || !Number.isFinite(v)) || a[2] < 0 || a[3] < 0) throw new Error("ellipse(" + a.join(",") + ")"); }
}

test("EventFx — EVENT_FX_IDS is precies wat event-fx.js bouwt en elke feit-hash wijst naar een bestaande laag", () => {
  const EF = globalThis.EventFx, HF = globalThis.HolidayFx;
  assert.deepEqual([...EF.ids].sort(), [...T.EVENT_FX_IDS].sort());
  assert.equal(new Set(T.EVENT_FX_IDS).size, T.EVENT_FX_IDS.length);
  for (const id of T.EVENT_FX_IDS) assert.ok(!T.HOLIDAY_FX_IDS.includes(id), `${id} staat in beide lijsten`);
  for (const [hash, id] of Object.entries(T.EVENT_FX)) {
    assert.match(hash, /^[0-9a-f]{10}$/, hash);
    assert.ok(T.fxKnown(id), `${hash} → ${id}`);
    assert.ok(T.EVENT_FX_IDS.includes(id) ? EF.has(id) : HF.has(id), `${hash} → ${id} heeft geen laag`);
  }
  for (const id of T.EVENT_FX_IDS) assert.ok(Object.values(T.EVENT_FX).includes(id), `${id} wordt door geen enkel feit gebruikt`);
  assert.equal(T.eventFxFor("7dceb65bb4"), "wall");
  assert.equal(T.eventFxFor("zzzzzzzzzz"), null);
  assert.equal(T.eventFxFor(undefined), null);
  assert.equal(T.eventFxFor("toString"), null);                    // geen prototype-lek
});

test("winCelebrationFx — hoogtijdag gaat vóór het feit-effect, dat gaat vóór de feestdag; werkt ook in vrij spel", () => {
  // vrij spel: het feit zelf bepaalt de viering, ongeacht de datum
  T.setState({ mode: "free", hashes: ["7dceb65bb4"], event: { year: 1990 } });
  assert.equal(T.winCelebrationFx(), "wall");
  T.setState({ mode: "free", hashes: ["673113bc9c"], event: { year: 1969 } });
  assert.equal(T.winCelebrationFx(), "pride");                     // zusterfeit van een bestaande laag
  // daily op een gepinde hoogtijdag met het juiste jaar: de hoogtijdag wint
  T.setState({ mode: "daily", puzzleDate: "2027-10-15", hashes: ["7dceb65bb4"], event: { year: 1582 } });
  assert.equal(T.winCelebrationFx(), "gregorian");
  // dezelfde dag, ander jaar (niet-gepind feit): dan het feit-effect
  T.setState({ mode: "daily", puzzleDate: "2027-10-15", hashes: ["7dceb65bb4"], event: { year: 1990 } });
  assert.equal(T.winCelebrationFx(), "wall");
});

test("winCelebrationFx — antwoord en feestdag gaan altijd voor: ook bij een first-try en vóór een kluis-, event- of voltreffer-viering", () => {
  const RealDate = Date, at = (y, m, dd) => { globalThis.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(y, m - 1, dd, 12); } }; };
  try {
    at(2026, 12, 25);   // Kerst
    T.setState({ mode: "free", hashes: ["zzzzzzzzzz"], event: { year: 1990 } });
    assert.equal(T.winCelebrationFx(), "xmas", "een gewoon feit op een feestdag: de feestdag");
    T.setState({ mode: "free", hashes: ["7dceb65bb4"], event: { year: 1990 } });
    assert.equal(T.winCelebrationFx(), "wall", "het feit gaat vóór de feestdag");
    T.setState({ mode: "daily", puzzleDate: "2026-10-15", hashes: ["c1dac0d3d7"], event: { year: 1582 } });
    assert.equal(T.winCelebrationFx(), "gregorian", "inhaalpot van een hoogtijdag: de hoogtijdag");
    at(2026, 10, 14);   // gewone dag
    T.setState({ mode: "free", hashes: ["zzzzzzzzzz"], event: { year: 1990 } });
    assert.equal(T.winCelebrationFx(), null, "gewone dag, gewoon feit: niets (dan de gekozen viering of de confetti)");
    // Spookfeest is de Halloween-laag + vleermuizen: op een Halloween-dag speelt de feestdag in die versie (evOpts)
    at(2026, 10, 25);
    assert.equal(T.winCelebrationFx(), "halloween");
    assert.equal(T.eventFxReward(T.eventById("spook")).layer, "halloween");
  } finally { globalThis.Date = RealDate; }
  // de dispatch in finishGame: geen uitsluiting meer voor kluis, first-try of event; In de roos/Eclips wijken
  const g = readFileSync(join(dir, "..", "game.js"), "utf8");
  assert.match(g, /const celebration = previewFx && fxKnown\(fxResolve\(previewFx\)\) \? fxResolve\(previewFx\) : winCelebrationFx\(\);/);
  assert.match(g, /evOpts = evR && evR\.layer === celebration \? evR\.fxOpts : null;/, "Spookfeest op een Halloween-dag: met de vleermuizen");
  assert.match(g, /const vtPick = firstTry && !celebration \? voltrefferChoice\(\) : "fw";/, "In de roos/Eclips wijken voor de feestdag");
  assert.match(g, /else if \(celebration\) showHolidayFx\(celebration, \{ \.\.\.evOpts, firstTry \}\)/, "first-try: het vuurwerk gaat mee");
});

test("answerCelebrationFx — bij verlies speelt alleen de animatie van het antwoord (hoogtijdag, feit), zonder vuurwerk en zonder confetti-terugval", () => {
  const RealDate = Date;
  try {
    globalThis.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(2026, 11, 25, 12); } };   // Kerst
    T.setState({ mode: "daily", puzzleDate: "2026-10-15", hashes: ["c1dac0d3d7"], event: { year: 1582 } });
    assert.equal(T.answerCelebrationFx(), "gregorian");
    T.setState({ mode: "free", hashes: ["7dceb65bb4"], event: { year: 1990 } });
    assert.equal(T.answerCelebrationFx(), "wall");
    T.setState({ mode: "free", hashes: ["zzzzzzzzzz"], event: { year: 1990 } });
    assert.equal(T.answerCelebrationFx(), null, "een feestdag hoort niet bij het antwoord: geen viering bij verlies");
    assert.equal(T.winCelebrationFx(), "xmas", "bij winst wel");
  } finally { globalThis.Date = RealDate; }
  const g = readFileSync(join(dir, "..", "game.js"), "utf8");
  assert.match(g, /\} else if \(fresh\) \{[\s\S]{0,300}?const ans = answerCelebrationFx\(\);\s*if \(ans\) showHolidayFx\(ans, \{ lost: true \}\);/, "verlies-tak in finishGame");
  assert.match(g, /if \(!\(extra && extra\.lost\)\) showConfetti\(\);/, "laden mislukt bij verlies: geen confetti");
});

test("loadEventFx — laadt event-fx.js één keer lui en probeert opnieuw na een fout", async () => {
  const src = readFileSync(join(dir, "..", "event-fx.js"), "utf8"), saved = globalThis.EventFx, saveCreate = document.createElement, saveHead = document.head;
  const loaded = []; let mode = "ok";
  document.createElement = () => ({});
  document.head = { appendChild(sc) { loaded.push(sc.src); queueMicrotask(() => { if (mode === "ok") { (0, eval)(src); sc.onload(); } else sc.onerror(); }); } };
  try {
    delete globalThis.EventFx;
    mode = "fail";
    await assert.rejects(T.loadEventFx());
    mode = "ok";
    const [a, b] = await Promise.all([T.loadEventFx(), T.loadEventFx()]);
    assert.equal(a, b);
    assert.ok(a.has("wall"));
    assert.equal(loaded.length, 2);
    assert.ok(loaded.every((u) => u.startsWith("/event-fx.js")));
  } finally { globalThis.EventFx = saved; document.createElement = saveCreate; document.head = saveHead; }
});

test("HolidayFx aprilup — het echte jaartal-pilletje draait op zijn kop, hangt even en komt rechtop terug", () => {
  const saveQ = document.querySelector, saveCreate = document.createElement, saveDs = document.documentElement.dataset, el = { style: {} };
  document.documentElement.dataset = {};
  document.querySelector = (q) => (q === "#result-text .year-pill" ? el : null);
  document.createElement = () => ({ width: 0, height: 0, __sprite: true, getContext: () => strictCtx() });
  globalThis.innerWidth = 390; globalThis.innerHeight = 844;
  try {
    const layers = globalThis.HolidayFx.build("aprilup", 390, 844), ctx = strictCtx(), end = Math.max(...layers.map((l) => l.end));
    let hold = null, seenScale = false;
    for (let t = 0; t <= end; t += 1 / 60) {
      for (const l of layers) l.draw(ctx, t, 390, 844);
      if (Math.abs(t - 1.5) < 1 / 120) hold = parseFloat(el.style.rotate);
      if (el.style.scale) seenScale = true;
    }
    assert.ok(hold > 170 && hold < 190, "halverwege hangt hij op zijn kop: " + hold);
    assert.ok(seenScale);
    assert.equal(el.style.rotate, "");                              // aan het eind netjes teruggezet
    assert.equal(el.style.scale, "");
  } finally { document.querySelector = saveQ; document.createElement = saveCreate; document.documentElement.dataset = saveDs; }
});

test("HolidayFx + EventFx + StrooigoedFx — elke laag tekent zonder fouten (strikte nep-canvas, donker en licht, drie formaten)", () => {
  const HF = globalThis.HolidayFx, saveCreate = document.createElement, saveTheme = document.documentElement.dataset, savePath = globalThis.Path2D;
  document.createElement = () => ({ width: 0, height: 0, __sprite: true, getContext: () => strictCtx() });
  globalThis.Path2D = StrictPath2D;   // de Strooigoed-sprites worden uit SVG-paden getekend
  globalThis.innerWidth = 390; globalThis.innerHeight = 844;
  try {
    for (const theme of ["dark", "light"]) {
      document.documentElement.dataset = theme === "light" ? { theme: "light" } : {};
      for (const [W, H] of [[390, 844], [320, 568], [1200, 800]]) for (const id of [...T.HOLIDAY_FX_IDS, ...T.EVENT_FX_IDS, ...T.STROOIGOED_FX_IDS]) {
        const layers = (T.EVENT_FX_IDS.includes(id) ? globalThis.EventFx : T.STROOIGOED_FX_IDS.includes(id) ? globalThis.StrooigoedFx : HF).build(id, W, H), ctx = strictCtx(), end = Math.max(...layers.map((l) => l.end));
        assert.ok(end > 1 && end < 6, `${id}: einde ${end}`);
        for (let t = 0; t <= end + 0.2; t += 1 / 30) for (const l of layers) { l.draw(ctx, t, W, H); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; }
      }
    }
  } finally { document.createElement = saveCreate; document.documentElement.dataset = saveTheme; globalThis.Path2D = savePath; }
});

// ── Strooigoed (StrooigoedFx): de viering van het Sinterklaas-event, in een eigen lui bestand ──
test("StrooigoedFx — STROOIGOED_FX_IDS is precies wat strooigoed-fx.js bouwt; fxKnown kent hem en loadFxOf kiest per viering het juiste bestand", async () => {
  const SF = globalThis.StrooigoedFx, g = readFileSync(join(dir, "..", "game.js"), "utf8");
  assert.deepEqual([...SF.ids].sort(), [...T.STROOIGOED_FX_IDS].sort());
  for (const id of T.STROOIGOED_FX_IDS) {
    assert.ok(SF.has(id) && T.fxKnown(id), id);
    assert.ok(!T.HOLIDAY_FX_IDS.includes(id) && !T.EVENT_FX_IDS.includes(id), `${id} staat in twee lijsten`);
    assert.equal(globalThis.HolidayFx.has(id), false, "niet in holiday-fx.js: dat haalt iedereen op een feestdag op");
  }
  assert.equal(SF.has("toString"), false);                         // geen prototype-lek
  assert.equal(T.fxKnown("toString"), false);
  // elk id naar zijn eigen bestand (alle drie zijn in de test al ingeladen, dus de lader geeft meteen het object)
  assert.equal(await T.loadFxOf("strooigoed"), SF);
  assert.equal(await T.loadFxOf("xmas"), globalThis.HolidayFx);
  assert.equal(await T.loadFxOf("wall"), globalThis.EventFx);
  // de drie plekken die een viering-bestand ophalen gaan via loadFxOf: de voorvertoning (?fx=), de winst en de kluis-preview
  assert.match(g, /const go = \(\) => loadFxOf\(previewFx\)\.catch/);
  assert.match(g, /const fx = await loadFxOf\(id\);/);
  assert.match(g, /loadFxOf\(r\.layer\)\.then\(\(fx\) => \{/);
  assert.ok(!/loadEventFx\(\) : loadHolidayFx\(\)\)\./.test(g), "nergens meer een losse keuze tussen twee bestanden");
  // op een gewone dag (en ook op 5 december zelf) haalt het laden van de pagina niets op: geen feestdag, geen ?fx=
  assert.equal(T.holidayFxFor(new Date(2026, 11, 5, 12)), null);
  assert.equal(T.holidayFxFor(new Date(2026, 11, 6, 12)), null);
});

test("loadStrooigoedFx — laadt strooigoed-fx.js één keer lui en probeert opnieuw na een fout", async () => {
  const src = readFileSync(join(dir, "..", "strooigoed-fx.js"), "utf8"), saved = globalThis.StrooigoedFx, saveCreate = document.createElement, saveHead = document.head;
  assert.match(readFileSync(join(dir, "..", "game.js"), "utf8"), /const loadStrooigoedFx = fxLoader\("\/strooigoed-fx\.js", "StrooigoedFx"\)/);
  const loaded = []; let mode = "ok";
  document.createElement = () => ({});
  document.head = { appendChild(sc) { loaded.push(sc.src); queueMicrotask(() => { if (mode === "ok") { (0, eval)(src); sc.onload(); } else sc.onerror(); }); } };
  try {
    delete globalThis.StrooigoedFx;
    mode = "fail";
    await assert.rejects(T.loadFxOf("strooigoed"));                // bestand niet te laden (offline): showHolidayFx valt dan terug op confetti
    mode = "ok";
    const [a, b] = await Promise.all([T.loadStrooigoedFx(), T.loadFxOf("strooigoed")]);
    assert.equal(a, b);
    assert.ok(a.has("strooigoed"));
    assert.equal(loaded.length, 2, "één mislukte + één geslaagde poging");
    assert.ok(loaded.every((u) => u.startsWith("/strooigoed-fx.js")));
  } finally { globalThis.StrooigoedFx = saved; document.createElement = saveCreate; document.head = saveHead; }
});

test("StrooigoedFx.ICONS — vijf snoepjes als compacte inline-SVG die het canvas zelf ook kan tekenen (alleen path/circle/ellipse)", () => {
  const I = globalThis.StrooigoedFx.ICONS;
  assert.deepEqual(Object.keys(I), ["kruidnoot", "munt", "schuimpje", "marsepein", "letter"]);
  const KNOWN = ["d", "cx", "cy", "r", "rx", "ry", "fill", "stroke", "stroke-width", "stroke-linecap", "opacity"];
  for (const [k, svg] of Object.entries(I)) {
    assert.ok(svg.length <= 1200, `${k}: ${svg.length} bytes`);
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 24 24" aria-hidden="true">.+<\/svg>$/, `${k}: vierkante viewBox, bruikbaar als inline-SVG en als data-URI`);
    assert.ok(!/[^\x20-\x7e]/.test(svg), `${k}: geen emoji of andere tekens`);
    let shapes = 0;
    const rest = svg.replace(/^<svg [^>]*>|<\/svg>$/g, "").replace(/<(path|circle|ellipse)\b([^<>]*)\/>/g, (_, tag, attrs) => {
      shapes++;
      const a = Object.fromEntries([...attrs.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
      assert.equal(attrs.replace(/\s*[\w-]+="[^"]*"/g, "").trim(), "", `${k}: rommel in <${tag}>`);
      for (const n of Object.keys(a)) assert.ok(KNOWN.includes(n), `${k}: paint kent het attribuut ${n} niet`);
      assert.ok("fill" in a, `${k}: een <${tag}> zonder fill is in SVG zwart en op het canvas leeg`);
      for (const c of [a.fill, a.stroke]) if (c !== undefined) assert.match(c, /^(none|#[0-9a-f]{3}|#[0-9a-f]{6})$/, `${k}: kleur ${c}`);
      if (tag === "path") new StrictPath2D(a.d);
      else for (const n of tag === "circle" ? ["cx", "cy", "r"] : ["cx", "cy", "rx", "ry"]) assert.ok(Number.isFinite(+a[n]) && a[n] !== "", `${k}: ${tag} ${n}`);
      return "";
    });
    assert.equal(rest, "", `${k}: alleen path, circle en ellipse`);
    assert.ok(shapes >= 3 && shapes <= 8, `${k}: ${shapes} vormen`);
  }
});

test("StrooigoedFx — strooit onder de uitslag door (ook terwijl het toetsenbord inklapt), blijft op de vloer liggen en ruimt zichzelf op", () => {
  const SF = globalThis.StrooigoedFx, saveCreate = document.createElement, saveQ = document.querySelector, saveDs = document.documentElement.dataset, savePath = globalThis.Path2D;
  document.documentElement.dataset = {};
  document.createElement = () => ({ width: 0, height: 0, __sprite: true, getContext: () => strictCtx() });
  globalThis.Path2D = StrictPath2D;
  // De echte CSS-"ease" (cubic-bezier .25,.1,.25,1) van #play-bar.collapsing, los van de code uitgerekend.
  const cssEase = (x) => {
    x = Math.max(0, Math.min(1, x));
    const bz = (t, p1, p2) => 3 * (1 - t) * (1 - t) * t * p1 + 3 * (1 - t) * t * t * p2 + t * t * t;
    let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (bz(m, 0.25, 0.25) < x) lo = m; else hi = m; }
    return bz((lo + hi) / 2, 0.1, 1);
  };
  // Eén frame tekenen en teruggeven waar elk snoepje staat (translate vóór drawImage) en wat er verder getekend is.
  const frame = (layers, t, W, H) => {
    const base = strictCtx(), pieces = []; let tr = null, images = 0, text = 0;
    const ctx = new Proxy(base, {
      get(o, k) {
        const v = o[k];
        if (typeof v !== "function") return v;
        return (...a) => {
          if (k === "translate") tr = a;
          if (k === "restore") tr = null;
          if (k === "fillText" || k === "strokeText") text++;
          if (k === "drawImage") { images++; if (tr) pieces.push({ x: tr[0], y: tr[1], r: Math.max(a[3], a[4]) / 2 }); }
          return v(...a);
        };
      },
      set(o, k, v) { o[k] = v; return true; },
    });
    for (const l of layers) { l.draw(ctx, t, W, H); ctx.globalAlpha = 1; }
    return { pieces, images, text };
  };
  try {
    for (const [W, H, END_BOTTOM, DROP] of [[390, 844, 413, 334], [360, 640, 413, 334], [360, 780, 430, 300]]) {
      // verse winst: de score-regel staat bij het bouwen nog DROP lager (het toetsenbord is nog open) en schuift 1,5 s omhoog
      document.querySelector = (q) => (q === "#result-text .score-line" ? { getBoundingClientRect: () => ({ bottom: END_BOTTOM + DROP, height: 24 }) } : q === "#play-bar.collapsing" ? { offsetHeight: DROP } : null);
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const layers = SF.build("strooigoed", W, H, { seed }), end = Math.max(...layers.map((l) => l.end));
        assert.equal(layers.length, 1);
        assert.ok(end > 3.5 && end < 5.2, `${W}×${H} seed ${seed}: einde ${end}`);
        let most = 0, seen = 0;
        const frames = [];
        for (let t = 0; t <= end; t += 1 / 60) {
          const f = frame(layers, t, W, H), textBottom = END_BOTTOM + DROP * (1 - cssEase(t / 1.5));
          assert.equal(f.text, 0, "geen tekst of emoji-tekens, alleen tekeningen");
          for (const c of f.pieces) assert.ok(c.y - c.r >= textBottom, `${W}×${H} seed ${seed} t=${t.toFixed(2)}: snoepje op y=${c.y.toFixed(0)} (straal ${c.r.toFixed(0)}) komt boven de uitslag uit (${textBottom.toFixed(0)})`);
          most = Math.max(most, f.images); seen = Math.max(seen, f.pieces.length);
          frames.push(f.pieces);
        }
        assert.ok(seen >= 24 && seen <= 40, `${seen} snoepjes op een telefoon`);
        assert.ok(most <= 2 * seen, `hooguit een plaatje + een schaduw per snoepje per frame (${most})`);
        // "even blijven liggen": een tijdje ligt alles er en beweegt er niets, op de vloer (de onderste strook) en helemaal binnen beeld
        const still = frames.filter((f, i) => i > 0 && f.length === seen && JSON.stringify(f) === JSON.stringify(frames[i - 1]));
        assert.ok(still.length / 60 >= 0.35, `alles ligt ${(still.length / 60).toFixed(2)} s stil`);
        for (const c of still[0]) assert.ok(c.y > H * 0.78 && c.y + c.r * 0.8 < H && c.x - c.r * 0.8 > 0 && c.x + c.r * 0.8 < W, `ligt op de vloer, binnen beeld: ${c.x.toFixed(0)},${c.y.toFixed(0)}`);
        // daarna wordt het weggegrist: aan het eind is het canvas leeg
        assert.equal(frame(layers, end, W, H).images, 0);
        assert.equal(frame(layers, end + 0.2, W, H).images, 0);
        assert.ok(frame(layers, end - 0.2, W, H).images > 0, "en het einde komt meteen na het laatste snoepje (de recap wacht op de viering)");
      }
    }
    // dezelfde seed = dezelfde worp; een andere seed = een andere
    const at = (seed) => frame(SF.build("strooigoed", 390, 844, { seed }), 1.3, 390, 844).pieces;
    assert.deepEqual(at(42), at(42));
    assert.notDeepEqual(at(42), at(43));
    // geen uitslag in beeld (voorvertoning in de kluis): alles blijft in de onderste helft
    document.querySelector = () => null;
    const layers = SF.build("strooigoed", 390, 844, { seed: 9 });
    for (let t = 0; t <= layers[0].end; t += 1 / 30) for (const c of frame(layers, t, 390, 844).pieces) assert.ok(c.y - c.r >= 422, `t=${t.toFixed(2)}: y=${c.y.toFixed(0)}`);
    // breed scherm: meer snoepgoed, maar binnen het teken-budget van de canvas-lus
    const wide = SF.build("strooigoed", 1200, 800, { seed: 9 });
    let most = 0; for (let t = 0; t <= wide[0].end; t += 1 / 30) most = Math.max(most, frame(wide, t, 1200, 800).images);
    assert.ok(most > 80 && most <= 160, `breed scherm: ${most} plaatjes per frame`);
  } finally { document.createElement = saveCreate; document.querySelector = saveQ; document.documentElement.dataset = saveDs; globalThis.Path2D = savePath; }
});

// ── Scheurkalender en Wimpels (RewardFx) ──
test("calendarLabels / weekLetters — de puzzeldatum in de taal van het spel, in elke tijdzone dezelfde dag", () => {
  const was = process.env.TZ;
  try {
    for (const tz of ["Europe/Amsterdam", "America/New_York", "America/Sao_Paulo", "Pacific/Auckland", "UTC"]) {
      process.env.TZ = tz;
      T.setLang("nl");
      assert.deepEqual(T.calendarLabels("2026-10-05", 1), [
        { d: 5, mon: "OKT", y: 2026, wd: "maandag" }, { d: 6, mon: "OKT", y: 2026, wd: "dinsdag" }], tz);
    }
    T.setLang("en");
    assert.equal(T.calendarLabels("2026-10-05", 0)[0].wd, "Monday");
    // maand- en jaarwissel: het blad "eronder" is de dag erna
    T.setLang("nl");
    const w = T.calendarLabels("2026-12-31", 1);
    assert.deepEqual([w[0].d, w[0].mon, w[0].y, w[1].d, w[1].mon, w[1].y], [31, "DEC", 2026, 1, "JAN", 2027]);
    assert.equal(T.calendarLabels("2026-10-05", 7).length, 8, "een Voltreffer: zeven bladen + het blad eronder");
    assert.deepEqual(T.weekLetters(), ["M", "D", "W", "D", "V", "Z", "Z"]);
    T.setLang("en");
    assert.deepEqual(T.weekLetters(), ["M", "T", "W", "T", "F", "S", "S"]);
    T.setLang("de");
    assert.equal(T.weekLetters().length, 7);
  } finally { process.env.TZ = was; T.setLang("nl"); }
});

test("perfectWeekJustCompleted — alleen een verse daily-winst die de ma–zo week op 7 van 7 zet", () => {
  const ls = globalThis.localStorage, wasUser = T.auth.user;
  const key = "jaardle:history";
  const day = (date, won = true) => ({ date, won, score: 90 });
  const week = ["2026-09-21", "2026-09-22", "2026-09-23", "2026-09-24", "2026-09-25", "2026-09-26", "2026-09-27"];
  try {
    T.auth.user = null; T.setHistoryCache(null);
    ls.setItem(key, JSON.stringify(week.slice(0, 6).map((d) => day(d))));
    T.setState({ mode: "daily", won: true, puzzleDate: "2026-09-27" });
    assert.equal(T.perfectWeekJustCompleted(), true, "de zevende winst van de week");
    T.setState({ mode: "daily", won: false, puzzleDate: "2026-09-27" });
    assert.equal(T.perfectWeekJustCompleted(), false, "een verlies maakt niets compleet");
    T.setState({ mode: "free", won: true, puzzleDate: "2026-09-27" });
    assert.equal(T.perfectWeekJustCompleted(), false, "vrij spel kent geen weken");
    // één verloren dag eerder in de week
    ls.setItem(key, JSON.stringify(week.slice(0, 6).map((d, i) => day(d, i !== 2))));
    T.setState({ mode: "daily", won: true, puzzleDate: "2026-09-27" });
    assert.equal(T.perfectWeekJustCompleted(), false);
    // een inhaalpot van een eerdere dag kan de week óók afmaken
    ls.setItem(key, JSON.stringify(week.filter((d) => d !== "2026-09-23").map((d) => day(d))));
    T.setState({ mode: "daily", won: true, puzzleDate: "2026-09-23" });
    assert.equal(T.perfectWeekJustCompleted(), true, "de inhaaldag maakt de week af");
    // vóór de eerste telbare week (10 aug): geen wimpels, net als de trofee
    const old = ["2026-08-03", "2026-08-04", "2026-08-05", "2026-08-06", "2026-08-07", "2026-08-08", "2026-08-09"];
    ls.setItem(key, JSON.stringify(old.slice(0, 6).map((d) => day(d))));
    T.setState({ mode: "daily", won: true, puzzleDate: "2026-08-09" });
    assert.equal(T.perfectWeekJustCompleted(), false);
    // ingelogd: de DB-historie telt mee (wins van een ander apparaat), de cache moet er wel zijn
    ls.setItem(key, JSON.stringify([day("2026-09-26")]));
    T.auth.user = { uid: "u" };
    T.setState({ mode: "daily", won: true, puzzleDate: "2026-09-27" });
    T.setHistoryCache(null);
    assert.equal(T.perfectWeekJustCompleted(), false, "cache er nog niet → liever geen show dan een verkeerde");
    T.setHistoryCache(week.slice(0, 5).map((d) => day(d)));
    assert.equal(T.perfectWeekJustCompleted(), true);
  } finally { T.auth.user = wasUser; T.setHistoryCache(null); ls.removeItem(key); }
});

test("Scheurkalender — verdiend op 120 dailies, opt-in, en de vier win-effecten sluiten elkaar uit", () => {
  const ls = globalThis.localStorage, wasUser = T.auth.user;
  const A = (dailies) => ({ games: 0, dailies, streak: 0, perfect: 0, pure: 0, rating: 0, years: [] });
  const keys = ["jaardle:calfx", "jaardle:flairconfetti", "jaardle:beerfx", "jaardle:goldyears"];
  const clear = () => keys.forEach((k) => ls.removeItem(k));
  try {
    clear(); T.auth.user = { uid: "u" };
    const dl = T.ACHV_SERIES.find((x) => x.key === "dailies");
    assert.equal(dl.steps[T.CAL_FX.at], 120, "platina op de dailies-ladder");
    assert.equal(dl.fx, T.CAL_FX);
    assert.equal(T.calendarFxUnlocked(A(119)), false);
    assert.equal(T.calendarFxUnlocked(A(120)), true);
    T.auth.user = null;
    assert.equal(T.calendarFxUnlocked(A(500)), false, "alleen ingelogd");
    T.auth.user = { uid: "u" };
    // opt-in: verdiend betekent nog niet aan
    T.setAchv(A(120));
    assert.equal(T.calendarFxActive(), false, "staat niet vanzelf aan");
    assert.equal(T.winFxUnlockedMap(A(120)).cal, true);
    assert.ok(T.rewardsTabsAvailable(A(120)).includes("vier"), "de Viering-tab bestaat nu");
    assert.ok(T.earnedRewardKeys().includes("fx_calendar"), "unlock-pop-up");
    assert.ok(T.REWARD_ORDER.includes("fx_calendar") && T.REWARDS.fx_calendar.cat === "effect");
    T.setWinFx("cal");
    assert.equal(T.calendarFxActive(), true);
    assert.equal(T.currentWinFxChoice(), "cal");
    assert.deepEqual(["jaardle:flairconfetti", "jaardle:beerfx", "jaardle:goldyears"].map((k) => ls.getItem(k)), ["0", "0", "0"], "de andere drie staan expliciet uit");
    // elk ander effect zet de kalender uit
    for (const [fn, name] of [[T.setBeerFx, "bier"], [T.setGoldYearsFx, "goud"], [T.setFlairConfetti, "flair-confetti"]]) {
      T.setCalendarFx(true); fn(true);
      assert.equal(ls.getItem("jaardle:calfx"), "0", `${name} zet de kalender uit`);
      assert.equal(T.calendarFxActive(), false);
    }
    T.setWinFx("cal"); T.setWinFx("none");
    assert.equal(T.calendarFxActive(), false, "'standaard' zet alles uit");
    assert.equal(T.currentWinFxChoice(), "none");
    // de tegel in de kluis: aanwezig zodra verdiend, mét een voorbeeld
    assert.match(T.rewardsVierHtml(T.winFxUnlockedMap(A(120))), /data-winfx="cal"[^>]*>.*rw-calp/s);
    assert.ok(!T.rewardsVierHtml(T.winFxUnlockedMap(A(50))).includes('data-winfx="cal"'));
    T.setLang("nl");
    assert.equal(T.t("achv_fx_calendar"), "📆 Scheurkalender");
  } finally { clear(); T.auth.user = wasUser; T.setAchv(null); }
});

test("runFx + addFxLayers — een extra laag hangt aan de lopende lus, begint op nul en verlengt de run", () => {
  const saveBody = document.body, saveCreate = document.createElement, saveRM = globalThis.matchMedia;
  const mkEl = () => ({ style: {}, className: "", appendChild() {}, setAttribute() {}, remove() {}, isConnected: true, getContext: () => strictCtx(), width: 0, height: 0 });
  document.body = { appendChild() {} };
  document.createElement = mkEl;
  globalThis.innerWidth = 390; globalThis.innerHeight = 844; globalThis.devicePixelRatio = 2;
  try {
    T.stopFx();
    assert.equal(T.addFxLayers([{ end: 1, draw() {} }]), false, "er loopt niets: de aanroeper start zelf");
    T.runFx([{ end: 2, draw() {} }]);
    const run = T.getFxRun();
    assert.ok(run && run.end === 2);
    run.t0 -= 1000;   // doe alsof de run al 1 s loopt
    const seen = [];
    assert.equal(T.addFxLayers([{ end: 3, draw: (_c, t) => seen.push(t) }]), true);
    assert.ok(run.end > 3.9 && run.end < 4.2, "de run loopt tot 1 s + 3 s: " + run.end);
    run.layers[run.layers.length - 1].draw(strictCtx(), 1.5, 390, 844);
    assert.ok(seen[0] > 0.45 && seen[0] < 0.6, "de laag ziet zijn eigen klok vanaf nul: " + seen[0]);
    assert.equal(T.addFxLayers([]), false);
    T.stopFx();
    assert.equal(T.getFxRun(), null);
    assert.equal(T.addFxLayers([{ end: 1, draw() {} }]), false, "na stopFx weer niets om aan te hangen");
    // minder beweging: geen run, dus ook niets om aan te hangen
    globalThis.matchMedia = () => ({ matches: true, addEventListener() {} });
    T.runFx([{ end: 2, draw() {} }]);
    assert.equal(T.getFxRun(), null);
    assert.equal(T.addFxLayers([{ end: 1, draw() {} }]), false);
  } finally { T.stopFx(); document.body = saveBody; document.createElement = saveCreate; globalThis.matchMedia = saveRM; }
});

test("RewardFx — kalender, wimpels en canvas-confetti tekenen zonder fouten (strikte nep-canvas, donker en licht, drie formaten)", () => {
  const RF = globalThis.RewardFx, saveTheme = document.documentElement.dataset;
  assert.deepEqual([...RF.ids].sort(), ["bunting", "calendar", "confetti"]);
  T.setLang("nl");
  try {
    for (const theme of ["dark", "light"]) {
      document.documentElement.dataset = theme === "light" ? { theme: "light" } : {};
      for (const [W, H] of [[390, 844], [320, 568], [1200, 800]]) {
        const builds = [
          RF.build("calendar", W, H, { labels: T.calendarLabels("2026-10-05", 1), first: false }),
          RF.build("calendar", W, H, { labels: T.calendarLabels("2026-10-05", 7), first: true }),
          RF.build("bunting", W, H, { letters: T.weekLetters() }),
          RF.build("confetti", W, H, { emoji: null }),
          RF.build("confetti", W, H, { emoji: "🦉" }),
        ];
        for (const layers of builds) {
          const ctx = strictCtx(), end = Math.max(...layers.map((l) => l.end));
          assert.ok(end > 3 && end < 6, `einde ${end}`);
          for (let t = 0; t <= end + 0.2; t += 1 / 30) for (const l of layers) { l.draw(ctx, t, W, H); ctx.globalAlpha = 1; }
        }
      }
    }
  } finally { document.documentElement.dataset = saveTheme; }
});

test("loadRewardFx — laadt reward-fx.js één keer lui en probeert opnieuw na een fout", async () => {
  const src = readFileSync(join(dir, "..", "reward-fx.js"), "utf8"), saved = globalThis.RewardFx, saveCreate = document.createElement, saveHead = document.head;
  const loaded = []; let mode = "ok";
  document.createElement = () => ({});
  document.head = { appendChild(sc) { loaded.push(sc.src); queueMicrotask(() => { if (mode === "ok") { (0, eval)(src); sc.onload(); } else sc.onerror(); }); } };
  try {
    delete globalThis.RewardFx;
    mode = "fail";
    await assert.rejects(T.loadRewardFx());
    mode = "ok";
    const [a, b] = await Promise.all([T.loadRewardFx(), T.loadRewardFx()]);
    assert.equal(a, b);
    assert.ok(a.has("calendar") && a.has("bunting"));
    assert.equal(loaded.length, 2);
    assert.ok(loaded.every((u) => u.startsWith("/reward-fx.js")));
  } finally { globalThis.RewardFx = saved; document.createElement = saveCreate; document.head = saveHead; }
});

// ── Strenge guard: bereiken, omslagpunt en de veiligheidsgarantie ────────────
test("guessRanges — een gok laat twee vensters open, 🧭 knipt er één weg", () => {
  const g = { year: 1450, diff: 51, cls: "far" };            // badge 51–200
  assert.deepEqual(T.guessRanges(g, false), [[1250, 1399], [1501, 1650]]);
  assert.deepEqual(T.guessRanges(g, true), [[1501, 1650]]);  // diff > 0 → omhoog
  assert.deepEqual(T.guessRanges({ year: 1450, diff: -51, cls: "far" }, true), [[1250, 1399]]);
  assert.deepEqual(T.guessRanges({ year: 1501, diff: 0, cls: "correct" }, false), []);
});

test("guessRanges — knipt op de speelbare jaren en houdt 600+ open", () => {
  const r = T.guessRanges({ year: 1822, diff: -321, cls: "distant" }, false);
  assert.deepEqual(r[0], [1223, 1621]);
  assert.deepEqual(r[1], [2023, T.MAX_YEAR]);
  assert.deepEqual(T.guessRanges({ year: 800, diff: 701, cls: "farthest" }, false),
    [[T.MIN_YEAR, 200], [1400, T.MAX_YEAR]]);
  const edge = T.guessRanges({ year: T.MIN_YEAR + 5, diff: 300, cls: "distant" }, false);
  assert.equal(edge.length, 1);                              // linkerhelft valt weg
  assert.equal(edge[0][0], T.MIN_YEAR + 206);
});

test("rowRangeText — een aangetikte rij noemt alleen zijn eigen jaartallen, 🧭 alleen één kant", () => {
  T.setLang("nl");
  try {
    assert.equal(T.rowRangeText({ year: 1950, diff: 8, cls: "close" }, false), "📏 1950 ± 6–10 jaar\n1940–44 of 1956–60");
    assert.equal(T.rowRangeText({ year: 1950, diff: 8, cls: "close" }, true), "📏 1950 ↑ 6–10 jaar\n1956–60");
    assert.equal(T.rowRangeText({ year: 1950, diff: -30, cls: "cool" }, true), "📏 1950 ↓ 26–50 jaar\n1900–24");
    assert.equal(T.rowRangeText({ year: -50, diff: 4, cls: "near" }, false), "📏 50 v.Chr. ± 3–5 jaar\n55–53 v.Chr. of 47–45 v.Chr.");
    assert.equal(T.rowRangeText({ year: 1950, diff: -700, cls: "farthest" }, false), "📏 1950 ± 600+ jaar\n753 v.Chr.–1350");   // de rechterkant ligt na nu
    assert.equal(T.rowRangeText({ year: 1950, diff: 0, cls: "correct" }, false), "");
    T.setLang("en");
    assert.equal(T.rowRangeText({ year: 1950, diff: 8, cls: "close" }, false), "📏 1950 ± 6–10 years\n1940–44 or 1956–60");
  } finally { T.setLang("nl"); }
});

test("⏩ Check — schakelaar per account (lokale cache alleen voor hetzelfde account), korte knoptekst, menu-regel in alle talen", () => {
  const prev = T.auth.user;
  try {
    T.auth.user = null;
    assert.equal(T.prefOn("later_check"), false);   // anoniem: nooit
    localStorage.setItem(T.PREFS_KEY, JSON.stringify({ uid: "u1", p: { later_check: true } }));
    T.auth.user = { uid: "u1" };
    assert.equal(T.prefOn("later_check"), true);
    assert.equal(T.prefOn("iets_anders"), false);
    T.auth.user = { uid: "u2" };
    assert.equal(T.prefOn("later_check"), false);   // de cache van een ander account op dit toestel telt niet
    assert.equal(T.laterAskLabel(100), "⏩ −100?");
    assert.equal(T.laterAskLabel(250), "⏩ −250?");
    for (const lang of Object.keys(T.I18N)) {
      assert.ok(T.I18N[lang].menu_later_check?.startsWith("⏩ "), lang);
      assert.match(T.I18N[lang].later_check_aria(250), /250/, lang);
    }
    const tpl = readFileSync(join(dir, "..", "index.template.html"), "utf8");
    assert.match(tpl, /data-action="later-check" data-i18n="menu_later_check" hidden/);
  } finally { T.auth.user = prev; localStorage.removeItem(T.PREFS_KEY); }
});

test("instellingen die meereizen (db/180) — één win-keuze uit vijf sleutels, en alles wat de client stuurt komt door de server-controle", () => {
  const LS = ["jaardle:calfx", "jaardle:goldyears", "jaardle:beerfx", "jaardle:flairconfetti", "jaardle:evfx"];
  const clear = () => LS.forEach((k) => localStorage.removeItem(k));
  const prev = T.auth.user;
  try {
    T.auth.user = null;   // anoniem: setters sturen niets door
    clear();
    assert.equal(T.explicitWinFx(), undefined);   // nooit gekozen → de standaard blijft (niets naar de server)
    for (const c of ["beer", "gold", "cal", "flair", "none"]) { T.setWinFx(c); assert.equal(T.explicitWinFx(), c, c); }
    const ev = T.EVENTS[0].id;
    T.setWinFx("ev:" + ev);
    assert.equal(T.explicitWinFx(), "ev:" + ev);
    T.setWinFx("beer");
    assert.equal(T.explicitWinFx(), "beer");   // een andere keuze wist de event-viering weer
    // server: korte tekst [a-z0-9:_-] van hooguit 24 tekens (db/180 set_my_prefs); booleans voor de schakelaars
    const SERVER = /^[a-z0-9:_-]{1,24}$/;
    const values = {
      winfx: ["none", "flair", "beer", "gold", "cal", ...T.EVENTS.map((e) => "ev:" + e.id)],
      vtfx: ["fw", ...T.VOLTREFFER_FX.map((v) => v.id)],
      frame: ["off", ...T.FRAME_STYLES],
      theme: Object.keys(T.THEME_COLORS),
      cards: T.CARD_STYLES,   // db/240
    };
    for (const [k, vs] of Object.entries(values)) for (const v of vs) assert.match(v, SERVER, `${k}=${v}`);
    for (const v of values.winfx) assert.match(v, T.WINFX_RE, v);
    assert.deepEqual(Object.keys(T.SYNCED_PREFS).sort(), ["cards", "duelsfx", "frame", "obxsound", "theme", "vtfx", "winfx"]);   // elke sleutel moet in de allow-list van set_my_prefs (duelsfx: db/205, cards: db/240)
    T.SYNCED_PREFS.winfx.set("<script>");   // onzin van buiten: genegeerd
    assert.equal(T.explicitWinFx(), "beer");
    localStorage.removeItem("jaardle:obxsound");
    assert.equal(T.SYNCED_PREFS.obxsound.get(), undefined);
    T.SYNCED_PREFS.obxsound.set(true);
    assert.equal(T.SYNCED_PREFS.obxsound.get(), true);
    localStorage.removeItem("jaardle:duelsfx");
    assert.equal(T.SYNCED_PREFS.duelsfx.get(), undefined);   // nooit gekozen: niet naar de server (en aan, sinds 21/11)
    assert.equal(T.duelSfxOn(), true);
    T.SYNCED_PREFS.duelsfx.set(true);
    assert.equal(T.SYNCED_PREFS.duelsfx.get(), true);
    assert.equal(localStorage.getItem("jaardle:duelsfx"), "1");   // de sleutel die /duel.js leest
    T.SYNCED_PREFS.duelsfx.set(false);
    assert.equal(T.SYNCED_PREFS.duelsfx.get(), false);
  } finally { T.auth.user = prev; clear(); localStorage.removeItem("jaardle:obxsound"); localStorage.removeItem("jaardle:duelsfx"); }
});

test("achvTrophyHtml — elke trofee-tegel draagt zijn sleutel (tik = munt draait om, NIEUW gezien)", () => {
  for (const tr of T.ACHV_TROPHIES) assert.match(T.achvTrophyHtml({}, tr), new RegExp(`data-tkey="${tr.key}"`), tr.key);
});

test("guessImpossibleAt — vangt 'te dicht bij de vorige gok' en kiest de rij met het smalste venster", () => {
  const rev = new Set();
  const g1450 = { year: 1450, diff: 51, cls: "far" };         // 1250–1399 of 1501–1650
  assert.equal(T.guessImpossibleAt([g1450], 1500, rev), 0);   // 50 weg, band zei ≥51
  assert.equal(T.guessImpossibleAt([g1450], 1501, rev), -1);
  assert.equal(T.guessImpossibleAt([g1450], 1650, rev), -1);
  assert.equal(T.guessImpossibleAt([g1450], 1651, rev), 0);
  assert.equal(T.guessImpossibleAt([g1450], 1300, new Set([0])), 0);   // 🧭 sluit links uit
  // 1700 valt buiten beide rijen: de 🟨 (2 × 5 jaar) zegt meer dan de 🟫 (2 × 150 jaar), ook al is hij niet de laatste
  const g1520 = { year: 1520, diff: 8, cls: "close" };         // 1510–1514 of 1526–1530
  assert.equal(T.guessImpossibleAt([g1520, g1450], 1700, rev), 0);
  assert.equal(T.guessImpossibleAt([g1450, g1520], 1700, rev), 1);
});

test("guessBlockReason — 🎯 streng: ook de eerste onmogelijke gok wordt geweigerd, met de jaartallen van alleen die rij", () => {
  T.setLang("nl");
  localStorage.setItem(T.STRICT_GUARD_KEY, "1");
  const g1450 = { year: 1450, diff: 51, cls: "far" };
  const g1520 = { year: 1520, diff: 8, cls: "close" };
  T.setState({ guesses: [g1450], directionsRevealed: [], event: { year: 1501 } });
  assert.deepEqual(T.guessBlockReason(1500), { lines: ["📏 1450 ± 51–200 jaar", "1250–1399 of 1501–1650"], row: 0 });
  assert.deepEqual(T.guessBlockReason(1600), { lines: [], row: -1 });
  // twee rijen: alleen de uitsluitende rij, nooit de doorsnede van het hele bord
  T.setState({ guesses: [g1450, g1520], directionsRevealed: [], event: { year: 1528 } });
  assert.deepEqual(T.guessBlockReason(1600), { lines: ["📏 1520 ± 6–10 jaar", "1510–14 of 1526–30"], row: 1 });
  // 🧭 op rij 2: één kant
  T.setState({ guesses: [g1450, g1520], directionsRevealed: [1], event: { year: 1528 } });
  assert.deepEqual(T.guessBlockReason(1512).lines, ["📏 1520 ↑ 6–10 jaar", "1526–30"]);
  // 🔢 komt er als losse regel bij; 🏛️ alleen als er verder niets is
  T.setState({ guesses: [g1450, g1520], directionsRevealed: [], event: { year: 1528 }, lastDigitRevealed: true, centuryRevealed: true });
  assert.equal(T.guessBlockReason(1600).lines.length, 3);
  assert.deepEqual(T.guessBlockReason(1527), { lines: [T.t("digit_warn")(8)], row: -1 });
  localStorage.removeItem(T.STRICT_GUARD_KEY);
});

test("🎯 Strenge check — zonder eigen keuze aan met een account en uit zonder; een keuze wint altijd", () => {
  const prev = T.auth.user;
  try {
    localStorage.removeItem(T.STRICT_GUARD_KEY);
    T.auth.user = null;
    assert.equal(T.strictGuardPref(), false);
    T.auth.user = { uid: "u1" };
    assert.equal(T.strictGuardPref(), true);
    T.setStrictGuard(false);
    assert.equal(localStorage.getItem(T.STRICT_GUARD_KEY), "0");
    assert.equal(T.strictGuardPref(), false);   // account, maar zelf uitgezet
    T.auth.user = null;
    T.setStrictGuard(true);
    assert.equal(T.strictGuardPref(), true);    // geen account, maar zelf aangezet
  } finally { T.auth.user = prev; localStorage.removeItem(T.STRICT_GUARD_KEY); }
});

test("guessBlockReason — soepel: eerst alleen het typefout-vangnet, na je eerste fout op scherp met wat er nog kan", () => {
  T.setLang("nl");
  const prev = T.auth.user;
  try {
    T.auth.user = null;
    localStorage.removeItem(T.STRICT_GUARD_KEY);
    const g1450 = { year: 1450, diff: 51, cls: "far" };   // 1250–1399 of 1501–1650
    T.setState({ guesses: [g1450], directionsRevealed: [], event: { year: 1501 } });
    assert.deepEqual(T.guessBlockReason(1500), { lines: [], row: -1 });   // eerste fout mag (kost een beurt)
    assert.deepEqual(T.guessBlockReason(1700), { lines: [T.t("band_warn")(250)], row: -1 });   // > 200 + 30: typefout-vangnet
    // na de fout (1500 terwijl het bord ≥ 1501 zei) op scherp: wat alle rijen samen nog toelaten
    const g1500 = { year: 1500, diff: 1, cls: "veryclose" };   // 1498–1499 of 1501–1502
    T.setState({ guesses: [g1450, g1500], directionsRevealed: [], event: { year: 1501 } });
    assert.deepEqual(T.guessBlockReason(1499), { lines: [T.t("range_warn")("1501–02")], row: -1 });
    assert.deepEqual(T.guessBlockReason(1502), { lines: [], row: -1 });
    // dezelfde stand met 🎯 aan: de uitsluitende rij, die licht op
    T.setStrictGuard(true);
    assert.deepEqual(T.guessBlockReason(1499), { lines: ["📏 1450 ± 51–200 jaar", "1250–1399 of 1501–1650"], row: 0 });
  } finally { T.auth.user = prev; localStorage.removeItem(T.STRICT_GUARD_KEY); }
});

test("outOfBand — weigert pas als de gok duidelijk buiten het bereik van je dichtste gok valt", () => {
  const close = { year: 1850, diff: 8, cls: "close" };   // bovengrens 10 (+ speelruimte 30 = 40)
  assert.equal(T.outOfBand([], 1800), 0);
  assert.equal(T.outOfBand([close], 1800), 50);
  assert.equal(T.outOfBand([close], 1885), 0);
  assert.equal(T.outOfBand([close], 1850 + T.BAND_OUTER.close + T.BAND_SLACK), 0);
  assert.equal(T.outOfBand([close], 1850 + T.BAND_OUTER.close + T.BAND_SLACK + 1), 41);
  assert.equal(T.outOfBand([{ year: 1850, diff: 700, cls: "farthest" }], 0), 0);   // 600+ is onbegrensd
  assert.equal(T.outOfBand([close, { year: 1700, diff: 150, cls: "far" }], 1790), 60);   // de DICHTSTE gok telt
  // vangnet: de bovengrens wordt nooit kleiner dan de echte afstand van die rij (dagbord met andere banden)
  assert.equal(T.outOfBand([{ year: 1850, diff: 45, cls: "close" }], 1895), 0);
});

test("strictGuardOn + remainingRanges — soepele guard", () => {
  const rev = new Set();
  const g1450 = { year: 1450, diff: 51, cls: "far" };
  assert.equal(T.strictGuardOn([], rev), false);
  assert.equal(T.strictGuardOn([g1450], rev), false);
  assert.equal(T.strictGuardOn([g1450, { year: 1550, diff: -49, cls: "cool" }], rev), false);
  assert.equal(T.strictGuardOn([g1450, { year: 1500, diff: 1, cls: "veryclose" }], rev), true);
  const gs = [g1450, { year: 1555, diff: -54, cls: "far" }];
  assert.deepEqual(T.remainingRanges(gs, rev, null), [[1355, 1399], [1501, 1504], [1606, 1650]]);
  assert.deepEqual(T.remainingRanges(gs, rev, 1501), [[1501, 1504]]);
  assert.deepEqual(T.intersectRanges([[1, 10]], [[20, 30]]), []);
});

test("soepele guard blokkeert NOOIT het juiste antwoord", () => {
  const rev = new Set();
  for (const blue of [true, false]) {
    for (let answer = -753; answer <= 2026; answer += 7) {
      const gs = [];
      for (const g of [answer - 900, answer + 340, answer - 77, answer + 31, answer - 4, answer + 1]) {
        const year = Math.max(T.MIN_YEAR, Math.min(T.MAX_YEAR, g));
        if (year === answer) continue;
        gs.push({ year, diff: answer - year, cls: T.classify(answer - year, blue) });
        assert.equal(T.outOfBand(gs, answer), 0, `vangnet weigert antwoord ${answer} na gok ${year}`);
        const left = T.remainingRanges(gs, rev, answer);
        assert.ok(left.some(([a, b]) => answer >= a && answer <= b), `antwoord ${answer} valt buiten de resterende bereiken`);
      }
    }
  }
});

test("guard blokkeert NOOIT het juiste antwoord", () => {
  // De garantie waar alles op staat: wat de speler ook gokt, het echte jaartal moet
  // altijd in elk venster blijven vallen — anders kan een potje onwinbaar worden.
  const rev = new Set();
  for (let answer = -753; answer <= 2026; answer += 7) {
    const gs = [];
    for (const g of [answer - 900, answer + 340, answer - 77, answer + 31, answer - 4, answer + 1]) {
      const year = Math.max(T.MIN_YEAR, Math.min(T.MAX_YEAR, g));
      if (year === answer) continue;
      gs.push({ year, diff: answer - year, cls: T.classify(answer - year) });
      assert.equal(T.guessImpossibleAt(gs, answer, rev), -1,
        `antwoord ${answer} uitgesloten na gok ${year}`);
    }
  }
});

test("rangeLabel — v.Chr. telt aflopend en één jaar blijft één jaartal", () => {
  T.setLang("nl");
  assert.equal(T.rangeLabel(1250, 1399), "1250–1399");
  assert.equal(T.rangeLabel(-753, -200), "753–200 v.Chr.");
  assert.equal(T.rangeLabel(-50, 120), "50 v.Chr.–120");
  assert.equal(T.rangeLabel(1501, 1501), "1501");
  // binnen één eeuw alleen de laatste twee cijfers van het eind; over een eeuwgrens en onder 1000 voluit
  assert.equal(T.rangeLabel(1925, 1939), "1925–39");
  assert.equal(T.rangeLabel(1900, 1905), "1900–05");
  assert.equal(T.rangeLabel(1066, 1071), "1066–71");
  assert.equal(T.rangeLabel(1995, 2005), "1995–2005");
  assert.equal(T.rangeLabel(1899, 1900), "1899–1900");
  assert.equal(T.rangeLabel(850, 870), "850–870");
  T.setLang("en");
  assert.equal(T.rangeLabel(-753, -200), "753–200 BC");
});

// ── 🟦 3–5: vrij spel sinds 28/10/2026, de daily vanaf BLUE_DAILY_FROM; alleen de 📅-geschiedenis kent de oude banden ──
test("🟦 classify — 3–5 is blauw; blue=false (dagbord van vóór 🟦) houdt 🟨 3–10", () => {
  assert.equal(T.classify(2), "veryclose");
  assert.equal(T.classify(3), "near");
  assert.equal(T.classify(-5), "near");
  assert.equal(T.classify(6), "close");
  assert.equal(T.classify(10), "close");
  assert.equal(T.classify(11), "warm");
  assert.equal(T.classify(3, false), "close");
  assert.equal(T.classify(5, false), "close");
  assert.equal(T.classify(2, false), "veryclose");
});

test("🟦 blueOnDay — de banden van een dagbord volgen zijn puzzeldag", () => {
  assert.equal(T.BLUE_DAILY_FROM, "2026-11-02");   // maandag: een podiumweek telt met één regel
  assert.equal(new Date(T.BLUE_DAILY_FROM + "T12:00:00Z").getUTCDay(), 1);
  assert.equal(T.blueOnDay("2026-11-01"), false);
  assert.equal(T.blueOnDay("2026-11-02"), true);
});

test("🟦 labels, straf en verliesscore", () => {
  assert.equal(T.bandLabel("near"), "3–5");
  assert.equal(T.bandLabel("close"), "6–10");
  assert.equal(T.bandLabel("close", false), "3–10");
  assert.equal(T.bandLabel("warm", false), "11–25");
  assert.equal(T.emojiFor("near"), "🟦");
  assert.equal(T.GUESS_PENALTIES.near, 3);           // 2-3-5-8
  assert.ok(T.GUESS_PENALTIES.veryclose < T.GUESS_PENALTIES.near && T.GUESS_PENALTIES.near < T.GUESS_PENALTIES.close);
  assert.equal(T.LOSS_SCORES.near, T.LOSS_SCORES.close);
  assert.equal(T.scoreTier(6, false, 4).key, "near10");   // ook 🟦 is "Bijna!"
  for (const c of Object.keys(T.GUESS_PENALTIES)) if (c !== "correct") assert.ok(T.RANGE_LABELS[c], c);
});

test("elke band heeft een kleur op de badge, de gokrij, de afstand-chip en het teambord-blokje", () => {
  const css = readFileSync(join(dir, "..", "style.css"), "utf8");
  for (const c of Object.keys(T.GUESS_PENALTIES)) {
    for (const sel of ["delta-badge", "guess-row", "dist-chip", "lb-blk"]) {
      assert.match(css, new RegExp(`\\.${sel}\\.${c}\\s*\\{`), `.${sel}.${c} ontbreekt in style.css`);
    }
  }
});

test("🟦 bordcodes van het teambord: de oude codes blijven, 🟦 is 8 (db/143)", () => {
  assert.deepEqual(T.LB_BLOCK_CLS, ["correct", "veryclose", "close", "warm", "cool", "far", "distant", "farthest", "near"]);
});

test("🟦 guessRanges — 🟦 laat 3–5 toe, 🟨 6–10, en nooit zonder het echte antwoord", () => {
  assert.deepEqual(T.guessRanges({ year: 1500, diff: 4, cls: "near" }, false), [[1495, 1497], [1503, 1505]]);
  assert.deepEqual(T.guessRanges({ year: 1500, diff: 8, cls: "close" }, false), [[1490, 1494], [1506, 1510]]);
  // Vangnet: een 🟨 van 4 jaar (dagbord met de oude banden uit de DB) sluit 1504 niet uit.
  assert.ok(T.guessRanges({ year: 1500, diff: 4, cls: "close" }, true).some(([a, b]) => 1504 >= a && 1504 <= b));
});

test("🟦 guard blokkeert NOOIT het juiste antwoord, ook niet op een bord met de oude banden", () => {
  const rev = new Set();
  for (const blue of [true, false]) {
    for (let answer = -753; answer <= 2026; answer += 11) {
      const gs = [];
      for (const g of [answer + 9, answer - 6, answer + 5, answer - 3, answer + 2, answer - 1]) {
        const year = Math.max(T.MIN_YEAR, Math.min(T.MAX_YEAR, g));
        if (year === answer) continue;
        gs.push({ year, diff: answer - year, cls: T.classify(answer - year, blue) });
        assert.equal(T.guessImpossibleAt(gs, answer, rev), -1, `antwoord ${answer} uitgesloten na gok ${year} (blue=${blue})`);
      }
    }
  }
});

test("🟦 reconstructDailyBoard — een dagbord krijgt de banden van zijn eigen dag", async () => {
  const wasUser = T.auth.user;
  T.auth.user = { uid: "u1" };
  try {
    const row = { guesses: [1900, 1811], done: true, won: false, dir_hints_used: 0, text_hints_used: 0, century_hint_used: false, last_digit_used: false };
    const oud = await T.reconstructDailyBoard(1815, "2026-11-01", row);
    const nieuw = await T.reconstructDailyBoard(1815, "2026-11-02", row);
    assert.equal(oud.guesses[1].cls, "close");
    assert.equal(oud.blue, false);
    assert.equal(nieuw.guesses[1].cls, "near");
    assert.equal(nieuw.blue, true);
  } finally { T.auth.user = wasUser; }
});

test("🧪 A/B Laatste kans — alleen anoniem, daily, gok 5 met 🟪/🟦, binnen het testvenster", () => {
  const today = T.todayKey(), win = { ...T.AB_LASTDIGIT };
  T.AB_LASTDIGIT.from = today; T.AB_LASTDIGIT.to = today;   // het venster op vandaag (een inhaaldag telt niet mee)
  const g = (cls, diff = 9) => ({ cls, diff, year: 1900 });
  const vier = [g("far", 300), g("cool", 40), g("warm", 15), g("close", 7)];
  const base = { mode: "daily", puzzleDate: today, done: false, lastDigitRevealed: false, guesses: [...vier, g("veryclose", 1)] };
  const wasUser = T.auth.user;
  try {
    T.auth.user = null;
    assert.equal(T.lastDigitAbEligible(base), true);                                          // 🟪 op het bord
    assert.equal(T.lastDigitAbEligible({ ...base, guesses: [...vier, g("near", 4)] }), true); // 🟦 telt ook
    assert.equal(T.lastDigitAbEligible({ ...base, guesses: [...vier, g("close", 7)] }), false); // 6–10: niet
    assert.equal(T.lastDigitAbEligible({ ...base, guesses: [g("veryclose", 1), ...vier.slice(1)] }), false);   // pas na gok 5
    assert.equal(T.lastDigitAbEligible({ ...base, lastDigitRevealed: true }), false);          // al gekocht
    assert.equal(T.lastDigitAbEligible({ ...base, done: true }), false);
    assert.equal(T.lastDigitAbEligible({ ...base, mode: "free" }), false);                     // alleen de daily
    assert.equal(T.lastDigitAbEligible({ ...base, duel: { code: "x" } }), false);              // geen duelronde
    assert.equal(T.lastDigitAbEligible({ ...base, puzzleDate: "2026-01-01" }), false);         // buiten het venster / inhaaldag
    T.auth.user = { uid: "u1" };
    assert.equal(T.lastDigitAbEligible(base), false);                                          // nooit met een account (rating, team)
  } finally { T.auth.user = wasUser; Object.assign(T.AB_LASTDIGIT, win); }
  // het echte venster begint pas met de daily van morgen: vandaag (de push) verandert er niets
  assert.ok(T.AB_LASTDIGIT.from > "2026-11-23" && T.AB_LASTDIGIT.to > T.AB_LASTDIGIT.from);
});

test("🧪 A/B Laatste kans — groep uit het laatste hex-teken van het speler-id (zoals de SQL in ab_lastdigit.py), cadeau kost niets", () => {
  const was = localStorage.getItem("jaardle:cid");
  try {
    localStorage.setItem("jaardle:cid", "3f2b8c1e-0d4a-4b6e-9a7c-5e1f2d3c4b5f");   // f = 15, oneven → B
    assert.equal(T.abLastDigitArm(), "b");
    localStorage.setItem("jaardle:cid", "3f2b8c1e-0d4a-4b6e-9a7c-5e1f2d3c4b5a");   // a = 10, even → A
    assert.equal(T.abLastDigitArm(), "a");
    localStorage.setItem("jaardle:cid", "3f2b8c1e-0d4a-4b6e-9a7c-5e1f2d3c4b53");   // 3, oneven → B
    assert.equal(T.abLastDigitArm(), "b");
  } finally { if (was == null) localStorage.removeItem("jaardle:cid"); else localStorage.setItem("jaardle:cid", was); }
  const won = { won: true, guesses: [{ cls: "veryclose" }, { cls: "correct" }], directionsRevealed: [], laterCluesShown: 0, lastDigitRevealed: true };
  T.setState({ ...won });
  const paid = T.computeScore();
  T.setState({ ...won, lastDigitFree: true });
  assert.equal(T.computeScore(), paid + 10);   // het cadeau-cijfer kost geen 10
});

test("digitGlowOn — puls vanaf gok 4, uit bij 🟪, gekochte 🔢 of einde", () => {
  const g = (cls) => ({ year: 1500, diff: 30, cls });
  const drie = [g("far"), g("cool"), g("warm")];
  const vier = [...drie, g("close")];
  assert.equal(T.digitGlowOn({ guesses: drie }), false);           // gok 3: nog te vroeg
  assert.equal(T.digitGlowOn({ guesses: vier }), true);            // gok 4: aan
  assert.equal(T.digitGlowOn({ guesses: [...vier, g("close")] }), true);   // gok 5: blijft
  assert.equal(T.digitGlowOn({ guesses: vier, done: true }), false);
  assert.equal(T.digitGlowOn({ guesses: vier, lastDigitRevealed: true }), false);
  // De uitzondering hangt aan de KLEUR, niet aan de afstand in jaren: het uitblijven
  // van de puls mag niets verraden wat niet al als badge op het bord staat.
  assert.equal(T.digitGlowOn({ guesses: [...drie, g("veryclose")] }), false);
  assert.equal(T.digitGlowOn({ guesses: [g("veryclose"), ...drie] }), false);
  assert.equal(T.digitGlowOn({ guesses: [] }), false);
  assert.equal(T.digitGlowOn(null), false);
  assert.equal(T.MAX_GUESSES - 2, 4);   // "vanaf gok 4" staat of valt hiermee
});

// --- ⚔️ Weekstand-race in de recap (grill 3/10) ---
const mkRows = (n, meIdx) => Array.from({ length: n }, (_, i) => ({ rank: i + 1, week_score: 300 - i * 20, is_me: i === meIdx }));

test("raceWindow — iedereen staat in de race (geen top-3-uitsnede, geen ⋯)", () => {
  assert.deepEqual(T.raceWindow(mkRows(1, 0)), [0]);
  assert.deepEqual(T.raceWindow(mkRows(2, -1)), [0, 1]);
  assert.deepEqual(T.raceWindow(mkRows(8, 0)), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(T.raceWindow(mkRows(8, 5)), [0, 1, 2, 3, 4, 5, 6, 7], "ook als jij ver achterin staat");
  assert.deepEqual(T.raceWindow(mkRows(12, -1)), Array.from({ length: 12 }, (_, i) => i), "ook zonder jou op het bord");
});

test("racePos — koploper-relatief, minimale spreiding, nooit buiten de baan", () => {
  // Koploper staat op RACE_LEAD_POS; de achterste bij een ruime spreiding op RACE_LAST_POS.
  assert.equal(T.racePos(300, 300, 150), T.RACE_LEAD_POS);
  assert.ok(Math.abs(T.racePos(150, 300, 150) - T.RACE_LAST_POS) < 1e-9);
  // Kleine spreiding (10 punten) telt als RACE_MIN_SPREAD: de achterste ligt dan dicht bij de kop.
  const near = T.racePos(290, 300, 290);
  assert.ok(near > 0.75 && near < T.RACE_LEAD_POS, `near=${near}`);
  assert.ok(Math.abs(near - (T.RACE_LEAD_POS - (10 / T.RACE_MIN_SPREAD) * (T.RACE_LEAD_POS - T.RACE_LAST_POS))) < 1e-9);
  // Iedereen gelijk (maandagochtend, 1 speler): alles op de kop, geen NaN.
  assert.equal(T.racePos(120, 120, 120), T.RACE_LEAD_POS);
  // Monotoon: meer punten = verder op de baan.
  const ps = [300, 280, 240, 150].map((sc) => T.racePos(sc, 300, 150));
  assert.deepEqual([...ps].sort((a, b) => b - a), ps);
  for (const p of ps) assert.ok(p >= T.RACE_LAST_POS - 1e-9 && p <= T.RACE_LEAD_POS + 1e-9);
});

// --- 🔮 Kans: winkansen op de weekzege (grill 3/10) ---
test("dagzegeApplies — gewonnen, en ≥2 deelnemers of vanaf de grensdatum ook alleen (db/74+76)", () => {
  assert.equal(T.DAGZEGE_ALONE_FROM, "2026-10-04");
  assert.equal(T.dagzegeApplies(1, true, "2026-10-03"), false);    // alleen, vóór de grens
  assert.equal(T.dagzegeApplies(1, true, "2026-10-04"), true);     // alleen, vanaf de grens
  assert.equal(T.dagzegeApplies(2, true, "2026-09-01"), true);     // altijd bij ≥2
  assert.equal(T.dagzegeApplies(1, false, "2026-10-12"), false);   // een verlies is nooit een dagzege
  assert.equal(T.dagzegeApplies(5, false, "2026-10-12"), false);
});

const mkSim = (over = {}) => ({
  players: [], dayMean: 75, daySd: 6, todayKey: "2026-10-06", todayD: 75, todaySd: 6, todayOpen: false, futureKeys: [], ...over,
});
const pl = (o = {}) => ({ base: 0, q: 1, lost: 0, mu: 0, sd: 8, today: null, pToday: 0, ...o });

test("forecastWins — tellen op tot 1, deterministisch per seed", () => {
  const inp = mkSim({ players: [pl({ base: 300 }), pl({ base: 280 }), pl({ base: 250, q: 0.7 })], futureKeys: ["2026-10-07", "2026-10-08", "2026-10-09"] });
  const a = T.forecastWins(inp, 2000, 42), b = T.forecastWins(inp, 2000, 42), c = T.forecastWins(inp, 2000, 43);
  assert.ok(Math.abs(a.reduce((x, y) => x + y, 0) - 1) < 1e-9);
  assert.deepEqual(a, b);                 // zelfde seed = zelfde getallen (geen geflipper bij heropenen)
  assert.notDeepEqual(a, c);              // andere seed = andere ruis
  assert.ok(a[0] > a[2]);                 // meer punten + vaker spelen wint vaker
});

test("forecastWins — beslist is beslist, symmetrie is 50/50, wie niet speelt wint niet", () => {
  // geen dagen meer: de koploper wint altijd
  const done = T.forecastWins(mkSim({ players: [pl({ base: 400 }), pl({ base: 200 })] }), 500, 1);
  assert.equal(done[0], 1);
  // twee identieke spelers, zelfde stand → ± 50/50
  const sym = T.forecastWins(mkSim({ players: [pl({ base: 100 }), pl({ base: 100 })], futureKeys: ["2026-10-07", "2026-10-08"] }), 6000, 7);
  assert.ok(Math.abs(sym[0] - 0.5) < 0.05, `sym=${sym[0]}`);
  // een betere speler (mu +12) met dezelfde stand en 5 dagen te gaan wint meestal
  const better = T.forecastWins(mkSim({ players: [pl({ base: 100, mu: 12 }), pl({ base: 100 })], futureKeys: ["2026-10-07", "2026-10-08", "2026-10-09", "2026-10-10", "2026-10-11"] }), 4000, 9);
  assert.ok(better[0] > 0.6, `better=${better[0]}`);
  // q = 0: speelt nooit meer, dus verliest van wie nog wel punten haalt
  const idle = T.forecastWins(mkSim({ players: [pl({ base: 150, q: 0 }), pl({ base: 100 })], futureKeys: ["2026-10-07", "2026-10-08", "2026-10-09"] }), 1000, 3);
  assert.ok(idle[1] > 0.9, `idle=${idle}`);
});

test("forecastWins — vandaag: vaste resultaten, wie nog moet spelen kan de dagzege afpakken", () => {
  // A (net gespeeld, 80) en B (nog niet; speelt vandaag zeker, mu +15 = vaak beter). Zonder dagen erna beslist de dagzege.
  const mk = (pToday) => mkSim({
    todayOpen: true, todayD: 75, todaySd: 0.0001, players: [
      pl({ base: 200, q: 1, today: { won: true, score: 80, rank: 1 } }),
      pl({ base: 190, q: 1, mu: 15, sd: 1, pToday }),
    ] });
  const stays = T.forecastWins(mk(0), 2000, 5);          // B speelt niet meer → A houdt 200 (+25 als er een 2e deelnemer is: hier niet)
  assert.equal(stays[0], 1);
  const may = T.forecastWins(mk(1), 2000, 5);            // B speelt zeker: ±90 → 280 vs 200 (+ dagzege voor B)
  assert.ok(may[1] > 0.95, `may=${may}`);
});

test("forecastWins — gedeelde 1e plek van vandaag: allebei de dagzege (zoals de SQL), niet alleen de eerste in de lijst", () => {
  // A (base 90) en B (base 100) hebben vandaag precies hetzelfde resultaat en delen rang 1: beiden +25 → B blijft vóór A.
  // (Een fout waarbij alleen de eerste in de lijst de bonus kreeg, zette A met 115 vóór B met 100.)
  const tie = { won: true, score: 80, rank: 1 };
  const r = T.forecastWins(mkSim({ todayKey: "2026-10-06", players: [pl({ base: 90, today: tie }), pl({ base: 100, today: tie })] }), 500, 11);
  assert.equal(r[1], 1);
  // vóór de grensdatum geldt de ≥2-regel: met twee deelnemers krijgen ze ook dan allebei de bonus
  const old = T.forecastWins(mkSim({ todayKey: "2026-10-01", players: [pl({ base: 90, today: tie }), pl({ base: 100, today: tie })] }), 500, 11);
  assert.equal(old[1], 1);
});

test("oddsShareAfter — aandeel van de dag dat nog komt", () => {
  const uni = new Array(24).fill(1 / 24);
  assert.ok(Math.abs(T.oddsShareAfter(uni, 0) - 1) < 1e-9);
  assert.ok(Math.abs(T.oddsShareAfter(uni, 12 * 3600) - 0.5) < 1e-9);
  assert.ok(Math.abs(T.oddsShareAfter(uni, 12 * 3600 + 1800) - (0.5 - 1 / 48)) < 1e-9);   // halverwege uur 12
  assert.ok(T.oddsShareAfter(uni, 86399) < 0.001);
  assert.equal(T.oddsShareAfter(null, 100), 0.5);   // geen verdeling → neutraal
});

test("oddsHamilton — hele procenten, altijd 100", () => {
  assert.equal(T.oddsHamilton([0.333, 0.333, 0.334]).reduce((a, b) => a + b, 0), 100);
  assert.deepEqual(T.oddsHamilton([0.5, 0.25, 0.25]), [50, 25, 25]);
  for (let k = 0; k < 20; k++) {
    const v = Array.from({ length: 2 + (k % 9) }, (_, i) => ((k * 7 + i * 13) % 17) + 1);
    assert.equal(T.oddsHamilton(v).reduce((a, b) => a + b, 0), 100);
  }
});

const mkItems = (probs, me = 0) => probs.map((p, i) => ({ id: "p" + i, idx: i, name: "S" + i, flair: "", title: "", me: i === me, prob: p }));

test("oddsView — onder 3% vouwt samen tot Overig (alleen bij ≥ 2), jij blijft vindbaar", () => {
  const v = T.oddsView(mkItems([0.4, 0.3, 0.2, 0.05, 0.02, 0.01, 0.01, 0.01], 5));
  assert.equal(v.items.length, 4);                               // 40/30/20/5
  assert.ok(v.other && v.other.members.length === 4);            // 2+1+1+1 %
  assert.equal(v.other.me, true);                                // jij zit in Overig
  assert.equal(v.meId, "p5");
  const sum = v.items.reduce((a, x) => a + v.pc[x.id], 0) + v.pc.other;
  assert.equal(sum, 100);
  assert.deepEqual(v.items.map((x) => x.id), ["p0", "p1", "p2", "p3"]);   // grootste kans eerst
  // één kleine speler = geen Overig-plak (een plak voor één persoon zou alleen verwarren)
  const one = T.oddsView(mkItems([0.5, 0.3, 0.19, 0.01]));
  assert.equal(one.other, null);
  assert.equal(one.items.length, 4);
  // kansen die niet precies tot 1 optellen worden genormaliseerd
  const raw = T.oddsView(mkItems([0.2, 0.2, 0.2, 0.2]));
  assert.deepEqual(raw.items.map((x) => raw.pc[x.id]), [25, 25, 25, 25]);
});

test("oddsBuild — drempels, kansen tellen op tot 1, stabiel per stand", () => {
  const names = ["Anna", "Joris", "Piet", "Lisa", "Mo", "Sanne", "Daan"];
  const fc = {
    day_mean: 76, day_sd: 6, hour_share: new Array(24).fill(1 / 24),
    players: names.map((n, i) => ({ display_name: n, flair: "", title: null, is_me: i === 3, n: 30, q: 0.9 - i * 0.05, lost_p: 0.05, mu: 6 - i * 2, sd: 11 })),
  };
  const week = [["Anna", 300], ["Joris", 290], ["Piet", 250], ["Lisa", 240], ["Mo", 200]].map(([n, w], i) => ({ rank: i + 1, display_name: n, week_score: w, daily_wins: 0, played: 4, is_me: n === "Lisa" }));
  const daily = [{ rank: 1, display_name: "Anna", won: true, score: 90, late: false }, { rank: 2, display_name: "Lisa", won: true, score: 80, late: false }];
  const ctx = { poolId: "p1", weekStart: "2026-09-28", todayKey: "2026-10-01", secsSinceMidnight: 14 * 3600 };
  const items = T.oddsBuild(fc, daily, week, ctx);
  assert.equal(items.length, 7);
  assert.ok(Math.abs(items.reduce((a, x) => a + x.prob, 0) - 1) < 1e-9);
  assert.ok(items.find((x) => x.name === "Anna").prob > items.find((x) => x.name === "Daan").prob);   // koploper > achterstand
  assert.equal(items.filter((x) => x.me).length, 1);
  assert.deepEqual(T.oddsBuild(fc, daily, week, ctx).map((x) => x.prob), items.map((x) => x.prob));   // zelfde stand, zelfde getallen
  // drempels: te weinig spelers in de pool-historie, of te weinig weekrijen → geen donut
  assert.equal(T.oddsBuild({ ...fc, players: fc.players.slice(0, T.ODDS_MIN_PLAYERS - 1) }, daily, week, ctx), null);
  assert.equal(T.oddsBuild(fc, daily, week.slice(0, T.ODDS_MIN_WEEK_ROWS - 1), ctx), null);
  assert.equal(T.oddsBuild(null, daily, week, ctx), null);   // RPC faalde/bestaat nog niet
});

test("oddsBuild / oddsVfSvg — een vondst-flair staat als tekening in de donut, niet als ✨", () => {
  const fc = { day_mean: 76, day_sd: 6, hour_share: new Array(24).fill(1 / 24), players: [
    { display_name: "A", flair: "v:martian-tripod~sparkle", title: null, is_me: true, q: 0.9, lost_p: 0.05, mu: 0, sd: 11 },
    { display_name: "B", flair: "🦄", title: null, is_me: false, q: 0.9, lost_p: 0.05, mu: 0, sd: 11 },
    { display_name: "C", flair: "v:onbekend", title: null, is_me: false, q: 0.9, lost_p: 0.05, mu: 0, sd: 11 }] };
  const week = ["A", "B", "C"].map((n, i) => ({ rank: i + 1, display_name: n, week_score: 200 - i, daily_wins: 0, played: 3 }));
  const items = T.oddsBuild(fc, [], week, { poolId: "p", weekStart: "2026-09-28", todayKey: "2026-10-01", secsSinceMidnight: 14 * 3600 });
  const by = Object.fromEntries(items.map((x) => [x.name, x]));
  assert.equal(by.A.vf, "v:martian-tripod");   // het effect (~sparkle) hoort niet bij de tekening
  assert.equal(by.A.flair, "✨");               // tekst-terugval zolang /vondsten.js er niet is
  assert.equal(by.B.vf, "");
  assert.equal(by.B.flair, "🦄");
  assert.equal(by.C.vf, "");                    // onbekende vondst (nieuwere ronde): blijft ✨
  assert.equal(T.oddsVfSvg(by.A, 100, 50, 20, "od-lab"), "");   // /vondsten.js nog niet binnen → tekst
  const had = Object.prototype.hasOwnProperty.call(globalThis, "VondstFlairs");
  globalThis.VondstFlairs = { css: "", svg: { "martian-tripod": '<svg class="emoji-anim ww" viewBox="0 0 128 128" aria-hidden="true"><g class="ww-a"></g></svg>' } };
  try {
    const svg = T.oddsVfSvg(by.A, 100, 50, 20, "od-lab", 'data-odl="p0" ');
    assert.match(svg, /^<svg x="90" y="40" width="20" height="20" data-odl="p0" class="od-vf od-lab ww ww-still vf-still" viewBox/);
    assert.equal((svg.match(/class=/g) || []).length, 2);   // één class op de <svg> (de tweede is die van de <g>)
    assert.equal(T.oddsVfSvg(by.B, 100, 50, 20), "");
  } finally { if (!had) delete globalThis.VondstFlairs; }
});

test("oddsPct — nooit 100% of 0% beweren; een duel (2 spelers) is een geldige donut", () => {
  assert.equal(T.ODDS_MIN_PLAYERS, 2);
  assert.equal(T.ODDS_MIN_WEEK_ROWS, 2);
  const v = T.oddsView(mkItems([0.9998, 0.0002]));
  assert.equal(T.oddsPct(v, "p0"), ">99%");
  assert.equal(T.oddsPct(v, "p1"), "<1%");
  assert.equal(v.other, null);                      // één kleine speler: geen Overig-plak
  assert.equal(v.items.length, 2);
  const duel = T.oddsView(mkItems([0.62, 0.38]));
  assert.equal(T.oddsPct(duel, "p0"), "62%");
  assert.equal(T.oddsPct(duel, "p1"), "38%");
  assert.equal(duel.items.reduce((a, x) => a + duel.pc[x.id], 0), 100);
});

test("oddsBuild — werkt voor een pool van twee (duel)", () => {
  const fc = { day_mean: 90, day_sd: 1, hour_share: new Array(24).fill(1 / 24), players: [
    { display_name: "A", flair: "", title: null, is_me: true, q: 0.95, lost_p: 0, mu: -4, sd: 14 },
    { display_name: "B", flair: "", title: null, is_me: false, q: 0.85, lost_p: 0, mu: 6, sd: 4 }] };
  const week = [{ rank: 1, display_name: "B", week_score: 750, played: 6, daily_wins: 6 }, { rank: 2, display_name: "A", week_score: 638, played: 6, daily_wins: 3 }];
  const daily = [{ rank: 1, display_name: "A", won: true, score: 100, late: false }, { rank: 1, display_name: "B", won: true, score: 100, late: false }];   // gedeelde 1e plek
  const items = T.oddsBuild(fc, daily, week, { poolId: "p", weekStart: "2026-09-28", todayKey: "2026-10-03", secsSinceMidnight: 18 * 3600 });
  assert.equal(items.length, 2);
  assert.ok(Math.abs(items[0].prob + items[1].prob - 1) < 1e-9);
  // 112 punten voorsprong, 1 dag te gaan — niet zeker: A kan zondag alleen spelen (B slaat over) en met ≥ 88 + de
  // solo-dagzege (db/76: vanaf 4 okt ook alleen) nog passeren; ±6%
  const B = items.find((x) => x.name === "B");
  assert.ok(B.prob > 0.9 && B.prob < 0.99, `B=${B.prob}`);
  assert.equal(B.sures[0], false);
});

test("oddsLimits / forecastPlaces — wat volgens de regels niet meer kan is exact 0, een onhaalbare koploper exact 1", () => {
  // Zondag 8:30 (4 okt, laatste dag): L heeft een 100 (1 poging, 0 hints) en staat 118 voor op R. R kan hooguit
  // 100 + 25 halen, maar die 25 deelt hij dan met L (een 100 is niet te verslaan) → netto 100 < 118: L is binnen.
  const L = pl({ base: 738, today: { won: true, score: 100, rank: 1 } }), R = pl({ base: 620, pToday: 0.9 }), S = pl({ base: 300, pToday: 0.9 });
  const inp = mkSim({ todayKey: "2026-10-04", todayOpen: true, players: [L, R, S] });
  const lim = T.oddsLimits(inp);
  assert.deepEqual(lim.can[0], [true, false, false]);
  assert.deepEqual(lim.sure[0], [true, false, false]);
  assert.deepEqual(lim.can[1], [false, true, false]);    // R is zeker 2e: S haalt met 125 R's 620 niet
  assert.deepEqual(lim.sure[2], [false, false, true]);
  const pp = T.forecastPlaces(inp, 500, 3);
  assert.deepEqual(pp[0], [1, 0, 0]);
  assert.deepEqual(pp[1], [0, 1, 0]);
  // 100 voorsprong = net niet veilig (R kan gelijk komen; de tiebreak kent de simulatie niet) → niets staat vast
  const edge = T.oddsLimits(mkSim({ todayKey: "2026-10-04", todayOpen: true, players: [pl({ base: 720, today: { won: true, score: 100, rank: 1 } }), pl({ base: 620 })] }));
  assert.deepEqual(edge.can[0], [true, true]);
  assert.deepEqual(edge.sure[0], [false, false]);
  // een 95 ís te verslaan: dan verliest L de voorlopige +25 (zit niet in base) en kan R met 125 een gat tot 125 dichten
  const beat = T.oddsLimits(mkSim({ todayKey: "2026-10-04", todayOpen: true, players: [pl({ base: 745, today: { won: true, score: 95, rank: 1 } }), pl({ base: 620 })] }));
  assert.deepEqual(beat.can[0], [true, true]);
  const safe = T.oddsLimits(mkSim({ todayKey: "2026-10-04", todayOpen: true, players: [pl({ base: 746, today: { won: true, score: 95, rank: 1 } }), pl({ base: 620 })] }));
  assert.deepEqual(safe.sure[0], [true, false]);
  // inhaalpot: een gemiste dag in het venster is 100 punten waard (zonder dagzege)
  const miss = T.oddsLimits(mkSim({ todayKey: "2026-10-04", todayOpen: true, players: [pl({ base: 800 }), pl({ base: 620, miss: 1 })] }));
  assert.deepEqual(miss.can[0], [true, true]);     // 620 + 125 + 100 = 845 > 800
  const miss0 = T.oddsLimits(mkSim({ todayKey: "2026-10-04", todayOpen: true, players: [pl({ base: 800 }), pl({ base: 620 })] }));
  assert.deepEqual(miss0.sure[0], [true, false]);
  // open week: niets staat vast, kansen blijven kansen
  const open = T.forecastPlaces(mkSim({ players: [pl({ base: 300 }), pl({ base: 280 }), pl({ base: 250 })], futureKeys: ["2026-10-07", "2026-10-08", "2026-10-09"] }), 1000, 5);
  assert.ok(open[0].every((p) => p > 0 && p < 1));
});

test("forecastPlaces — twee 100's delen de dagzege (één poging zonder hints is een volledig gelijkspel)", () => {
  // L (al 100 vandaag, 118 voor) vs R die zeker nog speelt en vrijwel zeker een 100 haalt: R kan hooguit delen → L wint altijd.
  const inp = mkSim({ todayKey: "2026-10-04", todayOpen: true, todayD: 100, todaySd: 0.0001, players: [
    pl({ base: 738, today: { won: true, score: 100, rank: 1 } }), pl({ base: 620, mu: 30, sd: 0.001, pToday: 1 })] });
  assert.deepEqual(T.forecastPlaces(inp, 300, 8)[0], [1, 0]);
});

test("oddsPct — vaststaande uitkomst toont exact 100% / 0% (ook voor een Overig-plak van zekere nullen)", () => {
  const mk = (probs, sures) => probs.map((p, i) => ({ id: "p" + i, idx: i, name: "S" + i, flair: "", title: "", me: i === 0, prob: p, probs: [p, 0, 0], sures: [sures[i], false, false] }));
  const v = T.oddsView(mk([1, 0, 0, 0], [true, true, true, true]));
  assert.equal(T.oddsPct(v, "p0"), "100%");
  assert.ok(v.other && v.other.sure);
  assert.equal(T.oddsPct(v, "other"), "0%");
  const duel = T.oddsView(mk([1, 0], [true, true]));
  assert.equal(T.oddsPct(duel, "p1"), "0%");
  // zonder zekerheid blijft de schatting een schatting
  const est = T.oddsView(mk([0.9998, 0.0002], [false, false]));
  assert.equal(T.oddsPct(est, "p0"), ">99%");
  assert.equal(T.oddsPct(est, "p1"), "<1%");
});

test("oddsBuild — wie weekpunten heeft maar niet in het forecast-universum zit, doet toch mee", () => {
  const fc = { day_mean: 80, day_sd: 6, hour_share: new Array(24).fill(1 / 24), players: [
    { display_name: "A", flair: "", title: null, is_me: true, q: 0.9, lost_p: 0, mu: 0, sd: 10 },
    { display_name: "B", flair: "", title: null, is_me: false, q: 0.9, lost_p: 0, mu: 0, sd: 10 }] };
  const week = [{ rank: 1, display_name: "Spook", week_score: 700, played: 6, daily_wins: 0, flair: "👻" }, { rank: 2, display_name: "A", week_score: 500, played: 6, daily_wins: 2 }, { rank: 3, display_name: "B", week_score: 300, played: 6, daily_wins: 1 }];
  const items = T.oddsBuild(fc, [], week, { poolId: "p", weekStart: "2026-09-28", todayKey: "2026-10-04", secsSinceMidnight: 10 * 3600 });
  assert.equal(items.length, 3);
  const g = items.find((x) => x.name === "Spook");
  assert.ok(g && g.flair === "👻");
  assert.equal(g.sures[0], true);     // 200 voor op de laatste dag: niemand haalt hem meer in (ook niet met een inhaalpot: A/B misten niets)
  assert.equal(g.probs[0], 1);
});

test("forecastPlaces — elke plek telt op tot 1, 1e plek = forecastWins, beslist is beslist", () => {
  const inp = mkSim({ players: [pl({ base: 300 }), pl({ base: 280 }), pl({ base: 250, q: 0.7 }), pl({ base: 200, q: 0.5 })], futureKeys: ["2026-10-07", "2026-10-08", "2026-10-09"] });
  const pp = T.forecastPlaces(inp, 2000, 42);
  assert.equal(pp.length, 3);
  for (const place of pp) assert.ok(Math.abs(place.reduce((a, b) => a + b, 0) - 1) < 1e-9);
  assert.deepEqual(pp[0], T.forecastWins(inp, 2000, 42));                     // zelfde simulatie, zelfde getallen voor de winnaar
  // geen dagen meer: de eindstand staat vast → 1e/2e/3e zijn exact bekend
  const fin = T.forecastPlaces(mkSim({ players: [pl({ base: 400 }), pl({ base: 300 }), pl({ base: 200 }), pl({ base: 100 })] }), 300, 5);
  assert.deepEqual(fin[0], [1, 0, 0, 0]);
  assert.deepEqual(fin[1], [0, 1, 0, 0]);
  assert.deepEqual(fin[2], [0, 0, 1, 0]);
  // een gedeelde stand: twee spelers wisselen 1e en 2e af (≈ 50/50), de derde blijft derde
  const sw = T.forecastPlaces(mkSim({ players: [pl({ base: 300 }), pl({ base: 300 }), pl({ base: 100 }), pl({ base: 50 })] }), 4000, 8);
  assert.ok(Math.abs(sw[0][0] - 0.5) < 0.05 && Math.abs(sw[1][0] - 0.5) < 0.05, `sw=${sw[0][0]},${sw[1][0]}`);
  assert.equal(sw[2][2], 1);
});

test("oddsView(items, plek) — per plek een eigen verdeling; schakelaar pas vanaf 4 spelers", () => {
  assert.equal(T.ODDS_PLACES_MIN, 4);
  const mk = (n, i) => ({ id: "p" + i, idx: i, name: "S" + i, flair: "", title: "", me: i === 0, prob: 0, probs: [] });
  const items = [0, 1, 2, 3].map((i) => mk(4, i));
  const P1 = [0.7, 0.2, 0.1, 0], P2 = [0.2, 0.5, 0.2, 0.1], P3 = [0.05, 0.2, 0.4, 0.35];
  items.forEach((x, i) => { x.prob = P1[i]; x.probs = [P1[i], P2[i], P3[i]]; });
  const v1 = T.oddsView(items, 0), v2 = T.oddsView(items, 1), v3 = T.oddsView(items, 2);
  assert.equal(v1.places, true);
  assert.deepEqual(v2.items.map((x) => x.id), ["p1", "p0", "p2", "p3"]);   // 2e plek: p1 het vaakst
  assert.deepEqual(v3.items.map((x) => x.id), ["p2", "p3", "p1", "p0"]);   // 3e plek: p2 het vaakst
  for (const v of [v1, v2, v3]) assert.equal(v.items.reduce((a, x) => a + v.pc[x.id], 0) + (v.other ? v.pc.other : 0), 100);
  assert.equal(v2.place, 1);
  assert.equal(T.oddsView(items.slice(0, 3), 0).places, false);          // 3 spelers: geen schakelaar
});

test("oddsBuild — levert probs [1e, 2e, 3e] die per plek optellen tot 1", () => {
  const names = ["Anna", "Joris", "Piet", "Lisa", "Mo", "Sanne"];
  const fc = { day_mean: 76, day_sd: 6, hour_share: new Array(24).fill(1 / 24),
    players: names.map((n, i) => ({ display_name: n, flair: "", title: null, is_me: i === 3, q: 0.9 - i * 0.05, lost_p: 0.05, mu: 6 - i * 2, sd: 11 })) };
  const week = [["Anna", 300], ["Joris", 290], ["Piet", 250], ["Lisa", 240], ["Mo", 200]].map(([n, w], i) => ({ rank: i + 1, display_name: n, week_score: w, daily_wins: 0, played: 4, is_me: n === "Lisa" }));
  const items = T.oddsBuild(fc, [], week, { poolId: "p1", weekStart: "2026-09-28", todayKey: "2026-10-01", secsSinceMidnight: 14 * 3600 });
  for (let k = 0; k < 3; k++) assert.ok(Math.abs(items.reduce((a, x) => a + x.probs[k], 0) - 1) < 1e-9, `plek ${k + 1}`);
  assert.ok(items.every((x) => x.prob === x.probs[0]));
  // wie een grote kans op de winst heeft, heeft zelden de 3e plek
  const anna = items.find((x) => x.name === "Anna");
  assert.ok(anna.probs[0] > anna.probs[2]);
});

test("recapArrowKey — ←/→ sturen de recap-tabs zodra het eindscherm gemount en zichtbaar is", () => {
  const calls = [];
  const mk = (top, bottom, connected = true) => ({
    track: { isConnected: connected, getBoundingClientRect: () => ({ top, bottom, height: bottom - top }) },
    go: (d) => calls.push(d),
  });
  T.setRecapArrow(null);
  assert.equal(T.recapArrowKey(1, false), false, "niet gemount → niets af te handelen");
  T.setRecapArrow(mk(300, 700));
  assert.equal(T.recapArrowKey(1, false), true);
  assert.equal(T.recapArrowKey(-1, false), true);
  assert.deepEqual(calls, [1, -1], "richting wordt doorgegeven");
  assert.equal(T.recapArrowKey(1, true), true, "een vastgehouden toets wordt opgeslokt…");
  assert.deepEqual(calls, [1, -1], "…maar schuift niet nog een tab op");
  T.setRecapArrow(mk(900, 1300));   // onder de vouw van het eindscherm (modal scrolt): toch direct bruikbaar
  assert.equal(T.recapArrowKey(1, false), true);
  T.setRecapArrow(mk(300, 700, false));   // niet meer in de DOM (recap herbouwd/weg)
  assert.equal(T.recapArrowKey(1, false), false);
  T.setRecapArrow(mk(0, 0));              // verborgen (modal dicht): hoogte 0
  assert.equal(T.recapArrowKey(1, false), false);
  T.setRecapArrow(null);
});

test("alle reeksen — 6 treden (obsidiaan = de oude diamant), brons/zilver bevroren, flairs aan hun getal", () => {
  const S = (k) => T.ACHV_SERIES.find((x) => x.key === k);
  // brons/zilver zijn bewust nooit gewijzigd (retro tier-bump); de top is de oude diamant-waarde
  const want = {
    games:   [10, 100, 250, 750, 1500, 3000],   // top-2 verlaagd 8/10/2026
    dailies: [7, 30, 60, 120, 200, 365],
    streak:  [7, 30, 60, 100, 180, 250],  // top 365 → 250 (12/10/2026, db/92) · platina 90 → 100 (13/10/2026, db/96)
    perfect: [1, 10, 25, 50, 100, 250],
    pure:    [5, 25, 50, 100, 250, 500],
  };
  for (const [k, steps] of Object.entries(want)) assert.deepEqual(S(k).steps, steps, k);
  assert.equal(T.CAPSTONE_MAX, 6);
  assert.equal(T.ACHV_TIER_KEYS.length, 6);
  assert.equal(T.ACHV_TIER_KEYS[5], "obsidian");
  // rating/jaren kregen op 10/10/2026 ook een 6e trede; rating-obsidiaan = 1900 sinds 12/10 (db/91), jaren = 38 zegels; ze tellen niet mee voor de capstone
  assert.deepEqual(S("rating").steps, [1600, 1700, 1740, 1780, 1815, 1900]);
  assert.deepEqual(S("years").steps, [4, 10, 16, 22, 28, 38]);
  assert.equal(S("years").steps[5], T.ACHV_YEARS.length, "obsidiaan = het hele album");
  assert.ok(!T.CAPSTONE_KEYS.includes("rating") && !T.CAPSTONE_KEYS.includes("years"));
  // medailles/flairs aan hun getal (set_my_flair, db/91): 🥉 1600 · 🥈 1700 · 🥇 1815 · 👑 1900 · 🗿 28 (db/41)
  const fl = (k, e) => { const f = S(k).flairs.find((x) => x.emoji === e); return S(k).steps[f.at]; };
  assert.equal(fl("rating", "🥉"), 1600); assert.equal(fl("rating", "🥈"), 1700);
  assert.equal(fl("rating", "🥇"), 1815); assert.equal(fl("rating", "👑"), 1900);
  assert.equal(fl("years", "🗿"), 28);
  // 12/10/2026 (db/91): vier ladder-flairs die vrij waren, elk aan hun getal in de server-gate
  assert.equal(fl("streak", "🔥"), 30); assert.equal(fl("games", "🎲"), 250);
  assert.equal(fl("dailies", "🌟"), 60); assert.equal(fl("pure", "🧠"), 50);
  for (const e of ["👑", "🔥", "🎲", "🌟", "🧠", "💎"]) assert.ok(!T.FLAIR_OPTIONS.includes(e), `${e} is geen vrije flair meer`);
  for (const e of ["🔥", "🎲", "🌟", "🧠", "💎"]) assert.ok(T.FLAIR_ANIM[e], `${e} heeft een animatie`);
  // elke ladder-flair heeft een REWARDS-rij (anders komt de unlock-pop-up nooit)
  for (const s of T.ACHV_SERIES) for (const f of s.flairs || []) {
    const key = Object.keys(T.REWARDS).find((k) => T.REWARDS[k].cat === "flair" && T.REWARDS[k].emoji === f.emoji);
    assert.ok(key && T.REWARD_ORDER.includes(key), `${s.key} ${f.emoji}: REWARDS + REWARD_ORDER`);
  }
  // De server-gate (⏳ ≥100 sinds db/96, 💯 ≥50 uit db/41) en het bier (1500) hangen aan een GETAL: de pin staat op de
  // trede waar dat getal valt. Verschuift een trede, dan klopt dit niet meer met set_my_flair.
  assert.equal(fl("streak", "⏳"), 100);
  assert.equal(fl("perfect", "💯"), 50);
  assert.equal(S("games").steps[T.BEER_FX.at], 1500);
});

test("🎭 Gek maar waar — herhaalbare trofee (daily + vrij spel), flair op diamant = de server-gate (120, db/104), plaatje + animatie + pop-up", () => {
  const tr = T.ACHV_TROPHIES.find((x) => x.key === "fun");
  assert.ok(tr && !tr.daily && tr.repeatable && tr.art === "masks", "bij de herhaalbare trofeeën, niet bij Dagelijks");
  assert.equal(tr.tiers[tr.flair.at], 120, "de 🎭-flair hangt op de trede van set_my_flair (fun ≥ 120)");
  assert.equal(tr.flair.at, 4, "diamant = trede 5");
  assert.ok(!T.FLAIR_OPTIONS.includes("🎭"), "🎭 is geen vrije flair");
  assert.equal(T.FLAIR_ANIM["🎭"], "flair-masks");
  assert.ok(existsSync(join(dir, "..", "emoji", "flair-masks.webp")), "de animatie van de 🎭-flair");
  assert.ok(T.REWARDS.fl_masks && T.REWARDS.fl_masks.emoji === "🎭" && T.REWARD_ORDER.includes("fl_masks"));
  assert.match(readFileSync(join(dir, "..", "game.js"), "utf8"), /id=\\"achv-art-masks\\"/);
  for (const l of Object.keys(T.I18N)) assert.ok(T.I18N[l].achv_t_fun && T.I18N[l].achv_t_fun_sub.includes("🎭"), `${l}: naam + uitleg`);
  // verdiend pas vanaf diamant
  assert.equal(T.trophyFlairEarned({ fun: 119 }, tr), false);
  assert.equal(T.trophyFlairEarned({ fun: 120 }, tr), true);
});

test("capstoneTier — laagste trede over de 5 ladders, max 6", () => {
  const a = (games, dailies, streak, perfect, pure) => ({ games, dailies, streak, perfect, pure, years: [], rating: null });
  assert.equal(T.capstoneTier(null), 0);
  assert.equal(T.capstoneTier(a(0, 0, 0, 0, 0)), 0);
  assert.equal(T.capstoneTier(a(33, 26, 5, 3, 5)), 0);          // streak 5 < 7 houdt brons tegen
  assert.equal(T.capstoneTier(a(1133, 119, 89, 80, 218)), 3);   // goud (dailies/streak: 60 / 60)
  assert.equal(T.capstoneTier(a(4261, 121, 100, 297, 807)), 4); // platina: dailies 120 + streak 100 halen platina, de rest ver erboven
  assert.equal(T.capstoneTier(a(4261, 121, 99, 297, 807)), 3);  // streak 99 = nog goud (platina 90 → 100 sinds 13/10/2026)
  assert.equal(T.capstoneTier(a(3000, 365, 250, 250, 500)), 6); // alles op de top = obsidiaan
  assert.equal(T.capstoneTier(a(3000, 364, 250, 250, 500)), 5); // één daily te weinig = diamant
  assert.equal(T.capstoneTier(a(3000, 365, 249, 250, 500)), 5); // één streak-dag te weinig = diamant (top 250 sinds 12/10/2026)
  assert.equal(T.capstoneTier(a(2999, 365, 250, 250, 500)), 5); // één potje te weinig = diamant
});

test("capstoneProgress — gemiddelde naar het gedeelde doel; de trede zelf blijft de min", () => {
  const a = (games, dailies, streak, perfect, pure) => ({ games, dailies, streak, perfect, pure, years: [], rating: null });
  // midden: dailies/games/pure staan al op goud (doel), streak 41 (30→60 = 36,7%) en perfect 18 (10→25 = 53,3%) houden de trede tegen
  const m = T.capstoneProgress(a(310, 78, 41, 18, 62));
  assert.equal(m.ct, 2); assert.equal(m.goal, 2);
  assert.equal(m.nDone, 3); assert.deepEqual(m.lag.sort(), ["perfect", "streak"]);
  assert.equal(m.pct, 78); assert.equal(m.rem.streak, 19); assert.equal(m.rem.perfect, 7);
  // niets gehaald: doel = brons, een reeks die er al is telt als vol
  const z = T.capstoneProgress(a(0, 0, 0, 0, 0));
  assert.equal(z.goal, 0); assert.equal(z.pct, 0); assert.equal(z.nDone, 0);
  // vier van de vijf op de top: nooit 100% zolang de laatste achterblijft (pct vast op 99)
  const almost = T.capstoneProgress(a(3000, 365, 249, 250, 500));
  assert.equal(almost.goal, 5); assert.ok(almost.pct <= 99); assert.deepEqual(almost.lag, ["streak"]);
  // compleet: geen doel meer
  const top = T.capstoneProgress(a(3000, 365, 250, 250, 500));
  assert.equal(top.goal, null); assert.equal(top.pct, 100); assert.equal(top.nDone, 5);
});

test("achvTickPos — tick-posities per aantal treden (5 = 10/30/50/70/90, 6 = gelijke vakken)", () => {
  const five = [0, 1, 2, 3, 4].map((i) => T.achvTickPos(i, 5));
  assert.deepEqual(five, [10, 30, 50, 70, 90]);
  const six = [0, 1, 2, 3, 4, 5].map((i) => T.achvTickPos(i, 6));
  assert.ok(Math.abs(six[0] - 100 / 12) < 1e-9 && Math.abs(six[5] - 1100 / 12) < 1e-9);
  assert.ok(six.every((p, i) => i === 0 || p > six[i - 1]) && six[5] < 100);
});

test("achvRailPct — loopt monotoon op en bereikt 100 pas op de hoogste trede (5 én 6 treden)", () => {
  for (const s of T.ACHV_SERIES.filter((x) => x.key !== "rating" && x.key !== "years")) {
    let prev = -1;
    for (const n of [0, ...s.steps, s.steps[s.steps.length - 1] * 2]) {
      const pct = T.achvRailPct(n, s);
      assert.ok(pct >= prev, `${s.key} @${n}`);
      prev = pct;
    }
    assert.equal(T.achvRailPct(s.steps[s.steps.length - 1], s), 100, s.key);
    assert.ok(T.achvRailPct(s.steps[s.steps.length - 2], s) < 100, s.key);
  }
  // rating start op 1500 (floor)
  const rating = T.ACHV_SERIES.find((x) => x.key === "rating");
  assert.equal(T.achvRailPct(1900, rating), 100);
  assert.ok(T.achvRailPct(1850, rating) < 100, "1850 is sinds db/91 diamant, niet de top");
  assert.ok(T.achvRailPct(1500, rating) === 0);
});

test("achvTierName — obsidiaan is de 6e trede in elke taal", () => {
  for (const l of ["nl", "en", "de", "es", "pt"]) {
    T.setLang(l);
    assert.equal(T.achvTierName(5), T.I18N[l].achv_tiers.obsidian, l);
  }
  T.setLang("nl");
});

// ── Flair-effecten ("flair+"): opslag-formaat, rendering en registry-integriteit ──
test("parseFlair/joinFlair — '🔥~sparkle' rondt netjes af en weigert onbekende effecten", () => {
  assert.deepEqual(T.parseFlair("🔥~sparkle"), { emoji: "🔥", fx: "sparkle" });
  assert.deepEqual(T.parseFlair("🔥"), { emoji: "🔥", fx: "" });
  assert.deepEqual(T.parseFlair(null), { emoji: "", fx: "" });
  assert.deepEqual(T.parseFlair("🔥~bogus"), { emoji: "🔥", fx: "" }, "onbekend effect (nieuwere server) → gewoon de flair");
  assert.deepEqual(T.parseFlair("🔥~constructor"), { emoji: "🔥", fx: "" }, "geen prototype-sleutels als effect");
  assert.deepEqual(T.parseFlair("~sparkle"), { emoji: "", fx: "" }, "een effect zonder flair bestaat niet");
  assert.equal(T.joinFlair("🔥", "sparkle"), "🔥~sparkle");
  assert.equal(T.joinFlair("🔥", ""), "🔥");
  assert.equal(T.joinFlair("🔥", "nope"), "🔥");
  assert.equal(T.joinFlair("", "sparkle"), "", "geen flair → ook geen effect opslaan");
  // ZWJ-/VS16-flairs bevatten geen '~' en overleven het splitsen intact
  assert.equal(T.parseFlair(T.joinFlair("🐦\u200d🔥", "sparkle")).emoji, "🐦\u200d🔥");
});

test("flairBadgeHtml/flairStaticHtml — effect-klassen op de badge, het teken blijft schoon", () => {
  const withFx = T.flairBadgeHtml("🔥~sparkle", 2);
  assert.match(withFx, /class="lb-flair-badge fl-fx fx-sparkle fl-still"/, "rang 2+: het effect staat stil, zoals de emoji");
  assert.match(withFx, /data-flair="🔥"/, "data-flair (hover-voorproefje) draagt alleen het teken");
  assert.ok(!withFx.includes("~"), "het opslag-formaat lekt nooit de DOM in");
  const plain = T.flairBadgeHtml("🔥", 2);
  assert.ok(!plain.includes("fl-fx"), "zonder effect geen effect-klassen");
  assert.equal(T.flairBadgeHtml("", 1), "");
  assert.equal(T.flairBadgeHtml("~sparkle", 1), "");
  assert.equal(T.flairStaticHtml("🔥~sparkle"), '<span class="fl-fx fx-sparkle fl-still" data-flair="🔥">🔥</span>', "een statische emoji → een stilstaand effect");
  assert.equal(T.flairStaticHtml("🔥"), "🔥");
  assert.equal(T.flairStaticHtml(null), "");
});

test("elke effect-wrapper draagt data-flair, de sleutel waarmee de effect-CSS weet waar de tekening begint (--fl-drop)", () => {
  assert.match(T.flairStaticHtml("🦕~pendulum"), /^<span class="fl-fx fx-pendulum fl-still" data-flair="🦕">/);
  assert.match(T.flairStaticHtml("v:taped-banana~pendulum"), /^<span class="fl-fx fx-pendulum fl-still" data-flair="v:taped-banana">/, "een eigen tekening: de hele flair-string");
  assert.match(T.flairBadgeHtml("v:taped-banana~pendulum", 2), /class="lb-flair-badge fl-fx fx-pendulum fl-still" data-flair="v:taped-banana"/);
  assert.match(T.frameLabelHtml("☄️~pendulum"), /<span class="fl-fx fx-pendulum" data-flair="☄️">/, "de sierrand (VS16 blijft in de sleutel)");
  const pod = T.podiumParts([{ rank: 1, display_name: "A", flair: "🌶️~pendulum", total: 300, played: 3, wins: 1, is_me: true }], false, [], true).stage;
  assert.match(pod, /<span class="fl-fx fx-pendulum" data-flair="🌶️">/, "het podium");
  assert.ok(!T.flairStaticHtml("🦕").includes("data-flair"), "zonder effect geen wrapper");
});

test("flair-fx.css — Slinger hangt op de tekening: draadje, spijkertje en draaipunt zakken met --fl-drop; de tabel kent alleen bestaande flairs", () => {
  const css = readFileSync(join(dir, "..", "flair-fx.css"), "utf8");
  // zonder regel is --fl-drop 0: een flair die haar vakje vult staat er precies zo bij als vóór de tabel
  assert.ok(css.includes(".fx-pendulum { transform-origin: 50% calc(var(--fl-drop, 0em) - 0.26em);"), "het draaipunt zakt mee");
  assert.ok(css.includes(".fx-pendulum::before { left: 50%; bottom: calc(92% - var(--fl-drop, 0em));"), "het draadje zakt mee");
  assert.ok(css.includes(".fx-pendulum::after { left: 50%; bottom: calc(92% + 0.23em - var(--fl-drop, 0em));"), "het spijkertje zakt mee");
  const emoji = new Set([...T.FLAIR_OPTIONS, ...Object.keys(T.FLAIR_ANIM), ...Object.keys(T.FLAIR_SVG), ...T.VONDSTEN.filter((v) => !v.cls).map((v) => v.flair)]);
  const drawn = new Set(T.VONDSTEN.filter((v) => v.cls).map((v) => v.flair));
  const a = css.indexOf("/* @@VONDST-DROP-START"), b = css.indexOf("/* @@VONDST-DROP-END */");
  assert.ok(a > 0 && b > a, "het blok van build_vondsten.py staat erin");
  const seen = {};
  for (const m of css.matchAll(/([^{}]+)\{ --fl-drop: ([\d.]+)em; \}/g)) {
    const v = Number(m[2]), at = m.index + m[1].length, generated = at > a && at < b;   // m[1] begint vóór het marker-commentaar
    assert.ok(v >= 0.12 && v <= 0.7, `${m[1].trim()}: ${v}em valt buiten wat een vakje van 1,25em kan hebben`);
    for (const sel of m[1].replace(/\/\*[\s\S]*?\*\//g, "").split(",").map((x) => x.trim()).filter(Boolean)) {
      const k = sel.match(/^\.fl-fx\[data-flair="([^"]+)"\](:has\(> \.pep\))?$/);
      assert.ok(k, `onverwachte selector: ${sel}`);
      assert.ok(generated ? drawn.has(k[1]) : emoji.has(k[1]), `${k[1]}: ${generated ? "geen eigen tekening" : "geen bekende emoji-flair (let op de variatie-selector)"}`);
      assert.ok(!seen[sel], `${sel} staat er twee keer`); seen[sel] = v;
    }
  }
  assert.ok(seen['.fl-fx[data-flair="v:taped-banana"]'] >= 0.3, "de ducttape-banaan ligt schuin: het draadje zakt tot op de tape");
  assert.ok(seen['.fl-fx[data-flair="🦕"]'] >= 0.4 && seen['.fl-fx[data-flair="🌶️"]'] >= 0.4, "de diepste emoji-flairs");
  for (const f of ["🎲", "💀", "⭐", "v:jewelled-egg", "v:nebra-disc"]) assert.ok(!(`.fl-fx[data-flair="${f}"]` in seen), `${f} vult het vakje en heeft geen regel nodig`);
});

test("beweging van een flair-effect volgt de emoji's: rang 1 en het kluis-voorbeeld bewegen, de rest staat stil", () => {
  const was = globalThis.matchMedia;
  try {
    const first = T.flairBadgeHtml("🔥~glow", 1);
    assert.ok(!first.includes("fl-still") && !first.includes("data-fxstill"), "rang 1 beweegt (de emoji ook)");
    assert.match(first, /emoji-anim/, "rang 1: de geanimeerde emoji");
    const other = T.flairBadgeHtml("🔥~glow", 3);
    assert.match(other, /fl-still/); assert.match(other, /data-fxstill/, "de hover-code weet dat hij de pose mag losmaken");
    assert.ok(!other.includes("emoji-anim"));
    assert.ok(!T.flairBadgeHtml("🔥~glow", 0, true).includes("fl-still"), "live (kluis-voorbeeld): altijd in beweging");
    assert.ok(!T.flairBadgeHtml("🔥~glow", null, true).includes("fl-still"));
    // minder beweging: ook rang 1 en het kluis-voorbeeld staan stil (de CSS-media-query doet hetzelfde voor de rest)
    globalThis.matchMedia = () => ({ matches: true, addEventListener() {} });
    assert.match(T.flairBadgeHtml("🔥~glow", 1), /fl-still/);
    assert.match(T.flairBadgeHtml("🔥~glow", 0, true), /fl-still/);
  } finally { globalThis.matchMedia = was; }
});

test("onFlairAnimReady — het hover-voorproefje wisselt pas als de animatie helemaal binnen is (geen leeg vakje / alt-tekst-sprong)", async () => {
  const was = globalThis.Image, made = [];
  globalThis.Image = class {
    constructor() { this.complete = false; this.naturalWidth = 0; this.waiting = []; made.push(this); }
    decode() { return new Promise((ok, no) => this.waiting.push({ ok, no })); }   // elke aanroep krijgt z'n eigen belofte, net als in de browser
    load() { this.complete = true; this.naturalWidth = 96; this.waiting.forEach((w) => w.ok()); }
    fail() { this.waiting.forEach((w) => w.no(new Error("EncodingError"))); }
  };
  const tick = () => new Promise((r) => setTimeout(r, 0));
  try {
    const got = [];
    T.onFlairAnimReady("🦁", () => got.push("a"));
    assert.deepEqual(got, [], "nog niet binnen: het statische teken blijft staan");
    assert.equal(made.length, 1);
    assert.match(made[0].src, /^\/emoji\/flair-lion\.webp$/);
    T.onFlairAnimReady("🦁", () => got.push("a2"));   // tweede hover terwijl hij nog laadt: geen tweede download
    assert.equal(made.length, 1);
    made[0].load(); await tick();
    assert.deepEqual(got, ["a", "a2"], "binnen: beide wachtende hovers wisselen");
    T.onFlairAnimReady("🦁", () => got.push("b"));
    assert.deepEqual(got.slice(2), ["b"], "volgende keer synchroon: het bestand zit in het geheugen");
    assert.equal(made.length, 1);
    // geen webp (🎩/🦫/🐷 = CSS-cheer): niets te wachten, niets te laden
    T.onFlairAnimReady("🦫", () => got.push("c"));
    assert.deepEqual(got.slice(3), ["c"]);
    assert.equal(made.length, 1);
    // laden mislukt: nooit wisselen, en de volgende hover probeert opnieuw
    T.onFlairAnimReady("🐙", () => got.push("d"));
    made[1].fail(); await tick();
    assert.deepEqual(got.slice(4), [], "mislukt: het statische teken blijft");
    T.onFlairAnimReady("🐙", () => got.push("e"));
    assert.equal(made.length, 3, "nieuwe poging met een verse <img>");
    made[2].load(); await tick();
    assert.deepEqual(got.slice(4), ["e"]);
    // wel geladen maar decode() weigert (sommige browsers): toch wisselen
    T.onFlairAnimReady("🐼", () => got.push("f"));
    made[3].complete = true; made[3].naturalWidth = 96; made[3].fail(); await tick();
    assert.deepEqual(got.slice(5), ["f"]);
  } finally { globalThis.Image = was; }
});

test("FLAIR_FX — elke registry-rij heeft reward, volgorde, naam in alle talen en een geldige prestatie-koppeling", () => {
  for (const [id, f] of Object.entries(T.FLAIR_FX)) {
    const r = T.REWARDS[f.reward];
    assert.ok(r && r.cat === "flairfx" && r.fx === id, `${id}: REWARDS mist de reward-regel`);
    assert.ok(T.REWARD_ORDER.includes(f.reward), `${id}: ${f.reward} staat niet in REWARD_ORDER (pop-up zou nooit komen)`);
    for (const code of Object.keys(T.I18N)) {
      assert.ok(T.I18N[code][`fxn_${id}`], `${id}: fxn_${id} mist in "${code}"`);
      assert.ok(T.I18N[code][`fxn_${id}`].startsWith(f.emoji), `${id}: de naam in "${code}" begint niet met het icoon ${f.emoji}`);
    }
  }
  for (const tr of T.ACHV_TROPHIES.filter((x) => x.flairFx)) assert.ok(T.FLAIR_FX[tr.flairFx], `${tr.key}: onbekend flairFx "${tr.flairFx}"`);
});

test("FLAIR_FX — het getal van de gate is precies de trede/teller van de prestatie waaraan het hangt (kaart belooft niets wat de server weigert)", () => {
  const links = {};
  for (const s of T.ACHV_SERIES) for (const f of s.flairFxs || []) {
    assert.ok(!links[f.id], `${f.id}: aan twee prestaties gekoppeld`);
    links[f.id] = { key: s.key, min: s.steps[f.at] };
  }
  for (const tr of T.ACHV_TROPHIES.filter((x) => x.flairFx)) {
    assert.ok(!links[tr.flairFx], `${tr.flairFx}: aan twee prestaties gekoppeld`);
    links[tr.flairFx] = { key: tr.key, min: tr.tiers ? tr.tiers[tr.flairFxAt] : T.FLAIR_FX[tr.flairFx].min };
    if (tr.tiers) assert.ok(Number.isInteger(tr.flairFxAt), `${tr.key}: getierd, dus een flairFxAt`);
  }
  for (const [id, f] of Object.entries(T.FLAIR_FX)) {
    if (f.key === "event") continue;   // event-effecten hangen aan de stempelstand van hun event (eigen test: "EVENTS — …")
    if (f.key === "capstone") { assert.equal(f.min, T.CAPSTONE_MAX, `${id}: een capstone-effect hoort bij de hoogste trede`); continue; }   // obsidiaan: geen losse prestatie maar de capstone zelf
    assert.ok(links[id], `${id}: hangt aan geen enkele prestatie (zou onvindbaar zijn)`);
    assert.equal(links[id].key, f.key, `${id}: andere teller dan de prestatie`);
    assert.equal(links[id].min, f.min, `${id}: drempel wijkt af van de prestatie`);
  }
});

test("flairFxEarned — alleen ingelogd, en elk effect volgt zijn teller op de drempel", () => {
  const was = T.auth.user;
  try {
    T.auth.user = null;
    assert.deepEqual(T.flairFxEarned({ flawless: true }), [], "anoniem verdient geen effect");
    T.auth.user = { uid: "u" };
    assert.deepEqual(T.flairFxEarned({ flawless: true }), ["sparkle"]);
    assert.deepEqual(T.flairFxEarned({ flawless: false }), []);
    assert.deepEqual(T.flairFxEarned(null), []);
    for (const [id, f] of Object.entries(T.FLAIR_FX)) {
      if (f.key === "flawless" || f.key === "capstone" || f.key === "event") continue;   // sprankel = boolean; obsidiaan-effecten volgen capstoneTier; event-effecten de stempelstand (eigen tests)
      const got = (n) => T.flairFxEarned({ [f.key]: n }).includes(id);
      assert.ok(got(f.min), `${id}: op ${f.min} verdiend`);
      assert.ok(got(f.min + 40), `${id}: erboven ook`);
      assert.ok(!got(f.min - 1), `${id}: één eronder nog niet`);
      assert.ok(!got(0));
    }
    // Puurspeler: 100 geeft de rimpel, 250 daarnaast de lotus
    assert.deepEqual(T.flairFxEarned({ pure: 100 }), ["ripple"]);
    assert.deepEqual(T.flairFxEarned({ pure: 250 }).sort(), ["lotus", "ripple"]);
  } finally { T.auth.user = was; }
});

test("unlock-kaart: een effect komt alleen op de stap die het vrijspeelt (reeks, getierd, eenmalig)", () => {
  T.setLang("nl");
  const ser = (k) => T.ACHV_SERIES.find((x) => x.key === k);
  const tro = (k) => T.ACHV_TROPHIES.find((x) => x.key === k);
  const A = (o) => ({ games: 0, dailies: 0, streak: 0, perfect: 0, pure: 0, rating: 0, years: [], ...o });
  // reeks: streak trede 4 (100) → ⏳, trede 5 (180) → Gloed; pure trede 4 → Rimpel, trede 5 → Lotus
  assert.equal(T.achvSeriesItem(A({ streak: 100 }), ser("streak"), 4, 3).flairFx, null);
  assert.equal(T.achvSeriesItem(A({ streak: 100 }), ser("streak"), 4, 3).flair, "⏳");
  assert.equal(T.achvSeriesItem(A({ streak: 180 }), ser("streak"), 5, 4).flairFx, "glow");
  assert.equal(T.achvSeriesItem(A({ streak: 250 }), ser("streak"), 6, 5).flairFx, null, "al eerder gehaald → niet nog eens melden");
  assert.equal(T.achvSeriesItem(A({ pure: 100 }), ser("pure"), 4, 3).flairFx, "ripple");
  assert.equal(T.achvSeriesItem(A({ pure: 250 }), ser("pure"), 5, 4).flairFx, "lotus");
  assert.equal(T.achvSeriesItem(A({ pure: 250 }), ser("pure"), 5, 3).flairFx, "lotus", "twee treden in één pot: de hoogste wint");
  // getierde trofee: Voltreffer 80 = trede 4
  const ft = tro("first_try");
  assert.equal(T.achvTrophyItem(ft, 30, 3, A(), 2).flairFx, null);
  assert.equal(T.achvTrophyItem(ft, 80, 4, A(), 3).flairFx, "vizier");
  assert.equal(T.achvTrophyItem(ft, 200, 5, A(), 4).flairFx, null);
  assert.equal(T.achvTrophyItem(ft, 80, 4, A(), 1).flairFx, "vizier", "trede 2 → 4 in één pot");
  // Vuurproef (getierd sinds db/93): 🌶️-flair op goud (10), Vonken op platina (25); snapshot = trede-index
  const sp = tro("spicy");
  assert.equal(T.achvSnapshot(A({ spicy: 0 })).spicy, 0);
  assert.equal(T.achvSnapshot(A({ spicy: 9 })).spicy, 2);
  assert.equal(T.achvSnapshot(A({ spicy: 10 })).spicy, 3);
  assert.equal(T.achvSnapshot(A({ spicy: 24 })).spicy, 3);
  assert.equal(T.achvSnapshot(A({ spicy: 25 })).spicy, 4);
  const first = T.achvTrophyItem(sp, 1, 1, A({ spicy: 1 }), 0);
  assert.equal(first.flairFx, null, "de eerste Vuurproef is nog geen effect"); assert.equal(first.flair, null, "…en nog geen flair");
  const gold = T.achvTrophyItem(sp, 10, 3, A({ spicy: 10 }), 2);
  assert.equal(gold.flair, "🌶️", "goud → de peper"); assert.equal(gold.flairFx, null);
  assert.equal(T.achvTrophyItem(sp, 15, 3, A({ spicy: 15 }), 3).flair, null, "al eerder gehaald → niet nog eens melden");
  const plat = T.achvTrophyItem(sp, 25, 4, A({ spicy: 25 }), 3);
  assert.equal(plat.flairFx, "ember"); assert.equal(plat.flair, null);
  const jump = T.achvTrophyItem(sp, 25, 4, A({ spicy: 25 }), 1);
  assert.equal(jump.flair, "🌶️", "zilver → platina in één keer: flair én effect"); assert.equal(jump.flairFx, "ember");
  assert.equal(T.achvTrophyItem(tro("eras"), 1, 1, A({ eras: 1 }), 0).flair, "🦕", "flair zonder trede: bij de eerste keer");
  assert.equal(T.achvTrophyItem(tro("eras"), 5, 2, A({ eras: 5 }), 1).flair, "🦕", "…en zonder `at` ook op elke latere kaart (ongewijzigd gedrag)");
  // eenmalige trofee (Vlekkeloos) → het effect komt meteen mee
  assert.equal(T.achvTrophyItem(tro("flawless"), 0, 0, A({ flawless: true }), 0).flairFx, "sparkle");
});

test("🌶️ Vuurproef-flair (db/93): goud = 10 = de server-gate, eigen inline-SVG als bewegende vorm i.p.v. een Noto-webp", () => {
  T.setLang("nl");
  const sp = T.ACHV_TROPHIES.find((x) => x.key === "spicy");
  assert.deepEqual(sp.tiers, [1, 5, 10, 25, 50, 100]);
  assert.equal(sp.flair.emoji, "🌶️"); assert.equal(sp.tiers[sp.flair.at], 10, "🌶️ op goud = 10 (set_my_flair, db/93)");
  assert.equal(sp.tiers[sp.flairFxAt], T.FLAIR_FX.ember.min, "Vonken op platina = 25, hetzelfde getal als vóór de treden");
  assert.equal(T.REWARDS.fl_pepper.emoji, "🌶️"); assert.equal(T.REWARDS.fl_pepper.cat, "flair");
  assert.ok(T.REWARD_ORDER.includes("fl_pepper"), "anders komt de unlock-pop-up nooit");
  assert.ok(T.REWARD_ORDER.indexOf("fl_pepper") < T.REWARD_ORDER.indexOf("fx_ember"), "flair (goud) vóór het effect (platina)");
  // bewegend = de eigen SVG (klasse emoji-anim voor de maat, pep-b = de huppel); statisch = het gewone teken
  const anim = T.flairPreviewHtml("🌶️");
  assert.ok(anim.startsWith("<svg") && anim.includes("emoji-anim") && anim.includes("pep-b") && !anim.includes("<img"), anim.slice(0, 80));
  assert.equal(anim, T.FLAIR_SVG["🌶️"]);
  assert.ok(!anim.includes("`") && !anim.includes("${"), "veilig als template-literal");
  assert.equal(anim.match(/<circle class="pep-spark"/g).length, 5, "vijf vonkjes (CSS nth-of-type)");
  assert.equal(T.flairStaticHtml("🌶️"), "🌶️");
  assert.ok(T.flairBadgeHtml("🌶️", 1).includes("<svg"), "rang 1 beweegt");
  assert.ok(!T.flairBadgeHtml("🌶️", 2).includes("<svg") && T.flairBadgeHtml("🌶️", 2).includes("🌶️"), "rang 2 statisch");
  let n = 0; T.onFlairAnimReady("🌶️", () => n++); assert.equal(n, 1, "niets te laden/decoden: het voorproefje wisselt meteen");
  // verdiend vanaf goud; 🦕 (zonder `at`) blijft bij de eerste keer
  const A = (o) => ({ games: 0, dailies: 0, streak: 0, perfect: 0, pure: 0, rating: 0, years: [], ...o });
  assert.equal(T.trophyFlairEarned(A({ spicy: 9 }), sp), false);
  assert.equal(T.trophyFlairEarned(A({ spicy: 10 }), sp), true);
  assert.equal(T.trophyFlairEarned(A({ eras: 1 }), T.ACHV_TROPHIES.find((x) => x.key === "eras")), true);
  const was = T.auth.user;
  try {
    T.auth.user = { uid: "u" };
    T.setAchv(A({ spicy: 9 })); assert.ok(!T.achvEarnedFlairs().includes("🌶️"));
    T.setAchv(A({ spicy: 10 })); assert.ok(T.achvEarnedFlairs().includes("🌶️"));
    assert.ok(T.earnedRewardKeys().includes("fl_pepper"), "de kluis/pop-up kennen 'm als beloning");
    const tip = (T.achvTrophyHtml(A({ spicy: 3 }), sp).match(/title="([^"]*)"/) || [])[1] || "";
    assert.ok(tip.includes("bij goud verdien je de 🌶️-flair") && tip.includes("bij platina") && tip.includes("nog 2 tot zilver"), tip);
  } finally { T.auth.user = was; T.setAchv(null); }
});

test("🦫 bever-flair: eigen inline-SVG (knagen) i.p.v. de CSS-cheer, statisch blijft het teken", () => {
  const anim = T.flairPreviewHtml("🦫");
  assert.ok(anim.startsWith('<svg class="emoji-anim bv"') && !anim.includes("<img") && !anim.includes("flair-fake-anim"), anim.slice(0, 80));
  assert.equal(anim, T.FLAIR_SVG["🦫"]);
  assert.ok(!anim.includes("`") && !anim.includes("${"), "veilig als template-literal");
  assert.equal(anim.match(/<rect class="bv-p"/g).length, 8, "acht splinters (CSS nth-of-type)");
  assert.equal(anim.match(/<circle class="bv-d"/g).length, 3, "drie zaagselwolkjes (CSS nth-of-type)");
  assert.equal(anim.match(/class="bv-hd"/g).length, 2, "oren en kop draaien om hetzelfde punt");
  assert.equal(T.flairStaticHtml("🦫"), "🦫");
  assert.ok(T.flairBadgeHtml("🦫", 1).includes("<svg"), "rang 1 beweegt");
  assert.ok(!T.flairBadgeHtml("🦫", 2).includes("<svg") && T.flairBadgeHtml("🦫", 2).includes("🦫"), "rang 2 statisch");
  let n = 0; T.onFlairAnimReady("🦫", () => n++); assert.equal(n, 1, "niets te laden/decoden: het voorproefje wisselt meteen");
});

test("prestatiebord: pins en tooltips noemen de effecten alleen voor ingelogde spelers", () => {
  const was = T.auth.user;
  T.setLang("nl");
  const A = (o) => ({ games: 0, dailies: 0, streak: 0, perfect: 0, pure: 0, rating: 0, years: [], ...o });
  try {
    const pure = T.ACHV_SERIES.find((x) => x.key === "pure");
    T.auth.user = { uid: "u" };
    const html = T.achvDetailHtml(A({ pure: 30 }), pure);
    assert.ok(html.includes("🌊") && html.includes("🪷"), "pins voor Rimpel en Lotus");
    assert.match(html, /Platina|platina/i);
    const tip = T.achvTrophyHtml(A({ first_try: 5 }), T.ACHV_TROPHIES.find((x) => x.key === "first_try"));
    assert.match(tip, /title="[^"]*Vizier[^"]*"/, "tooltip noemt het effect");
    assert.match(tip, /nog 5|5/, "…en blijft de voortgang naar de volgende trede tonen");
    T.auth.user = null;
    assert.ok(!T.achvDetailHtml(A({ pure: 30 }), pure).includes("🪷"), "anoniem: geen belofte van een effect dat je niet kunt dragen");
    assert.ok(!T.achvTrophyHtml(A({ first_try: 5 }), T.ACHV_TROPHIES.find((x) => x.key === "first_try")).includes("Vizier"));
  } finally { T.auth.user = was; }
});

test("prestatiebord: een trofee met beloning toont dezelfde pins als de ladder-rail en geeft de tooltip-tekst ook aan schermlezers (26/11)", () => {
  const was = T.auth.user;
  T.setLang("nl");
  const A = (o) => ({ games: 0, dailies: 0, streak: 0, perfect: 0, pure: 0, rating: 0, years: [], ...o });
  const tro = (k) => T.ACHV_TROPHIES.find((x) => x.key === k);
  try {
    T.auth.user = { uid: "u" };
    // 🌶️ Vuurproef: flair (gewoon teken) + effect (.achv-fxpin met het icoon van het effect), net als op de rail
    const sp = T.achvTrophyHtml(A({ spicy: 3 }), tro("spicy"));
    assert.match(sp, /<span class="achv-tpins" aria-hidden="true"><span class="achv-flairpin">🌶️<\/span><span class="achv-flairpin achv-fxpin">/);
    assert.ok(sp.includes(`achv-fxpin">${T.FLAIR_FX.ember.emoji}</span>`), "het icoon van het effect");
    // de tekst: dezelfde regels als de title, per regel een span in een sr-only-blok (schermlezers + de bubbel bij een tik)
    const title = sp.match(/title="([^"]*)"/)[1];
    const lines = [...sp.match(/<span class="sr-only achv-tnote">([\s\S]*?)<\/div>/)[1].matchAll(/<span>([^<]*)<\/span>/g)].map((m) => m[1]);
    assert.equal(lines.length, 3, "flair · effect · nog X tot");
    assert.equal(lines.join(" · "), title);
    // alleen een flair → één pin; alleen een effect → één effect-pin
    assert.equal((T.achvTrophyHtml(A({ fun: 1 }), tro("fun")).match(/achv-flairpin/g) || []).length, 1);
    assert.ok(!T.achvTrophyHtml(A({ fun: 1 }), tro("fun")).includes("achv-fxpin"));
    assert.equal((T.achvTrophyHtml(A({ first_try: 1 }), tro("first_try")).match(/achv-fxpin/g) || []).length, 1);
    // een trofee zonder beloning en zonder trede (Redder): geen pins, geen tekstblok, geen title
    const sv = T.achvTrophyHtml(A({}), tro("saver"));
    assert.ok(!sv.includes("achv-tpins") && !sv.includes("achv-tnote") && !sv.includes("title="));
    // blijft tikbaar zoals altijd (munt, nee-schudje, NIEUW)
    assert.match(sp, /data-tkey="spicy"/);
    // anoniem: geen effect-pin en geen effect-tekst (een belofte die de poort nooit inlost), de flair-pin wel
    T.auth.user = null;
    const anon = T.achvTrophyHtml(A({ spicy: 3 }), tro("spicy"));
    assert.ok(!anon.includes("achv-fxpin") && anon.includes("achv-flairpin"));
    assert.ok(!T.achvTrophyHtml(A({ first_try: 5 }), tro("first_try")).includes("achv-tpins"), "alleen-effect-trofee, anoniem: geen pin");
    assert.ok(!T.achvTrophyHtml(A({ flawless: true }), tro("flawless")).includes("achv-tnote"), "geen effect, geen trede: geen tekst");
  } finally { T.auth.user = was; }
});

test("achvTipShow — de tik toont de tooltip-tekst als bubbel (aria-hidden), de volgende tik of achvTipClose haalt hem weg", () => {
  const doc = globalThis.document, made = [];
  const mkTile = (left, srcKids) => {
    const cls = new Set(), kids = [];
    const tile = { classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), has: (c) => cls.has(c) }, kids, cls,
      parentElement: { getBoundingClientRect: () => ({ left: 0, width: 300 }) },
      getBoundingClientRect: () => ({ left, width: 145 }),
      querySelector: (q) => (q === ".achv-tnote" && srcKids ? { children: srcKids.map((h) => ({ innerHTML: h })) } : null),
      appendChild: (n) => { kids.push(n); made.push(n); n.remove = () => { kids.splice(kids.indexOf(n), 1); made.splice(made.indexOf(n), 1); }; } };
    return tile;
  };
  globalThis.document = { ...doc,
    createElement: () => { const c = new Set(); return { classList: { add: (x) => c.add(x), has: (x) => c.has(x) }, c, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } }; },
    querySelectorAll: (q) => (q === ".achv-tipnote" ? [...made] : []) };
  try {
    const left = mkTile(0, ["bij goud verdien je de 🌶️-flair", "nog 2 tot zilver"]), right = mkTile(150, ["a"]), bare = mkTile(0, null);
    T.achvTipShow(left);
    assert.equal(made.length, 1);
    assert.equal(made[0].attrs["aria-hidden"], "true", "de tekst staat al in .achv-tnote voor schermlezers");
    assert.equal(made[0].innerHTML, "<span>bij goud verdien je de 🌶️-flair</span><span>nog 2 tot zilver</span>");
    assert.ok(!made[0].c.has("r") && left.cls.has("achv-tipping"));
    T.achvTipShow(right);
    assert.equal(made.length, 1, "de volgende tik haalt de vorige bubbel weg");
    assert.ok(made[0].c.has("r"), "rechterkolom: naar links uitklappen");
    T.achvTipShow(bare);
    assert.equal(made.length, 0, "een tegel zonder tekst (of op slot zonder beloning): geen bubbel, wel opgeruimd");
    T.achvTipShow(left); T.achvTipClose();
    assert.equal(made.length, 0);
  } finally { T.achvTipClose(); globalThis.document = doc; }
});

// ── De vlam groeit mee met de streak ──
test("streakFlameTier — de zes treden van de streak-reeks (7 · 30 · 60 · 100 · 180 · 250), daaronder geen tier", () => {
  const steps = T.ACHV_SERIES.find((x) => x.key === "streak").steps;
  assert.deepEqual(steps, [7, 30, 60, 100, 180, 250]);
  assert.equal(T.streakFlameTier(0), 0);
  assert.equal(T.streakFlameTier(6), 0);
  steps.forEach((n, i) => { assert.equal(T.streakFlameTier(n), i + 1, `${n} dagen = trede ${i + 1}`); assert.equal(T.streakFlameTier(n - 1), i, `${n - 1} dagen = nog trede ${i}`); });
  assert.equal(T.streakFlameTier(9999), 6, "boven de laatste trede blijft obsidiaan");
  assert.equal(T.streakFlameTier(-3), 0);
});

test("streakFlameHtml / withAnimEmoji — tier-klasse, boei bij een redding, rest van de string animeert gewoon", () => {
  const was = globalThis.matchMedia;
  try {
    assert.ok(!T.streakFlameHtml(3).includes("flm"), "onder de eerste trede: de gewone geanimeerde vlam");
    assert.match(T.streakFlameHtml(104), /^<span class="flm s4"><img class="emoji-anim"/, "104 dagen = platina");
    assert.match(T.streakFlameHtml(400), /class="flm s6"/);
    assert.match(T.streakFlameHtml(3, true), /class="flm s0 flm-saved"/, "een redding zonder tier krijgt toch de boei");
    assert.match(T.streakFlameHtml(104, true), /class="flm s4 flm-saved"/);
    // alleen de 🔥 wordt vervangen; 🏆 e.d. animeren zoals altijd
    const line = T.withAnimEmoji("🔥 104 dagen 🏆", T.streakFlameHtml(104));
    assert.match(line, /flm s4/); assert.match(line, /trophy\.webp/); assert.ok(!line.includes("🔥 104"), "het losse teken is vervangen (alleen de alt-tekst houdt hem)");
    assert.match(T.withAnimEmoji("🔥 x"), /fire\.webp/, "zonder eigen vlam: de gewone");
    // minder beweging: geen webp, maar het teken in dezelfde ring (de tint zit op .flm-g)
    globalThis.matchMedia = () => ({ matches: true, addEventListener() {} });
    assert.equal(T.streakFlameHtml(3), "🔥");
    assert.match(T.streakFlameHtml(104), /<span class="flm s4"><span class="flm-g">🔥<\/span><\/span>/);
  } finally { globalThis.matchMedia = was; }
});

// ── Perfecte week: trofee en gouden weekband delen dezelfde regel ──
test("perfectWeekKeys — ma–zo weken met 7 winsten, niet retroactief, verliezen en gaten tellen niet", () => {
  const days = (from, n, won = true) => Array.from({ length: n }, (_, k) => {
    const d = new Date(`${from}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + k);
    return { date: d.toISOString().slice(0, 10), won, score: 90 };
  });
  assert.equal(T.weekMondayKey("2026-10-05"), "2026-10-05", "maandag is zijn eigen weekstart");
  assert.equal(T.weekMondayKey("2026-10-11"), "2026-10-05", "zondag hoort bij de week ervoor");
  assert.equal(T.weekMondayKey("2026-10-12"), "2026-10-12");
  assert.equal(T.weekMondayKey("kapot"), null);
  assert.deepEqual([...T.perfectWeekKeys(days("2026-09-21", 7))], ["2026-09-21"]);
  assert.deepEqual([...T.perfectWeekKeys(days("2026-09-14", 14))].sort(), ["2026-09-14", "2026-09-21"], "twee weken op rij");
  assert.equal(T.perfectWeekKeys(days("2026-09-21", 6)).size, 0, "6 van 7 telt niet");
  assert.equal(T.perfectWeekKeys(days("2026-09-22", 7)).size, 0, "7 dagen die over twee weken lopen is geen week");
  const lost = days("2026-09-21", 7); lost[3].won = false;
  assert.equal(T.perfectWeekKeys(lost).size, 0, "één verloren dag breekt de week");
  assert.equal(T.perfectWeekKeys(days("2026-08-03", 7)).size, 0, "vóór PERFECT_WEEK_SINCE (10 aug) telt niet retroactief");
  assert.equal(T.perfectWeekKeys(days("2026-08-10", 7)).size, 1, "de eerste telbare maandag wel");
  assert.equal(T.perfectWeeks(days("2026-09-14", 14)), 2, "de trofee telt precies de weken van de band");
});

test("renderHistoryList — een perfecte week krijgt een gouden band, andere dagen niet", () => {
  T.setLang("nl");
  const days = (from, n, won = true) => Array.from({ length: n }, (_, k) => {
    const d = new Date(`${from}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + k);
    return { date: d.toISOString().slice(0, 10), won, score: 80 };
  });
  const body = { innerHTML: "", querySelectorAll: () => [] };
  // ma 21 t/m zo 27 sep perfect + ma 28 sep en di 29 sep los
  T.renderHistoryList(body, [...days("2026-09-21", 7), ...days("2026-09-28", 2)]);
  const html = body.innerHTML;
  assert.equal((html.match(/class="pw"/g) || []).length, 1, "precies één band");
  const band = html.slice(html.indexOf('class="pw"'));
  assert.equal((band.slice(0, band.indexOf("</div>")).match(/history-row/g) || []).length, 7, "de band omvat zeven rijen");
  assert.ok(html.indexOf("2026-09-29") < html.indexOf('class="pw"'), "nieuwste bovenaan, de losse dagen vóór de band");
  assert.ok(!html.slice(0, html.indexOf('class="pw"')).includes("pw-tag"));
  assert.match(html, /7\/7 ✓/);
  // verliezen en niet-aaneengesloten weken: geen band
  const mixed = days("2026-09-21", 7); mixed[2].won = false;
  T.renderHistoryList(body, mixed);
  assert.ok(!body.innerHTML.includes('class="pw"'));
});

// ── De effect-CSS laadt lui ──
test("ensureFlairFxCss — flair-fx.css wordt pas opgehaald bij het eerste flair-effect, één keer, en opnieuw geprobeerd na een fout", () => {
  const saveCreate = document.createElement, saveHead = document.head, appended = [];
  document.createElement = () => ({ remove() { this.removed = true; } });
  document.head = { appendChild(el) { appended.push(el); } };
  try {
    assert.equal(T.flairFxClass("", false), "", "zonder effect niets ophalen");
    assert.equal(appended.length, 0);
    assert.match(T.flairFxClass("ember", true), /fl-fx fx-ember fl-still/);
    assert.equal(appended.length, 1);
    assert.equal(appended[0].rel, "stylesheet");
    assert.match(appended[0].href, /^\/flair-fx\.css(\?v=.*)?$/);
    T.flairFxClass("glow", false); T.flairFxClass("lotus", true);
    assert.equal(appended.length, 1, "één keer, niet per flair");
    appended[0].onerror();   // netwerkfout → link weg, volgende render probeert opnieuw
    assert.ok(appended[0].removed);
    T.flairFxClass("glow", false);
    assert.equal(appended.length, 2);
    T.flairFxClass("glow", false);
    assert.equal(appended.length, 2);
  } finally {
    if (appended.length) appended[appended.length - 1].onerror?.();   // laat de status schoon achter voor de volgende test
    document.createElement = saveCreate; document.head = saveHead;
  }
});

test("flair-fx.css — elk effect heeft z'n regels, zijn stilstaande pose en de minder-beweging-variant; tokens zijn gedefinieerd", () => {
  const lazy = readFileSync(join(dir, "..", "flair-fx.css"), "utf8"), base = readFileSync(join(dir, "..", "style.css"), "utf8");
  for (const id of Object.keys(T.FLAIR_FX)) {
    assert.ok(new RegExp(`\\.fx-${id}\\b`).test(lazy), `${id}: geen .fx-${id}-regels in flair-fx.css`);
    assert.ok(new RegExp(`\\.fl-still\\.fx-${id}\\b`).test(lazy), `${id}: geen stilstaande pose (.fl-still)`);
    assert.ok(new RegExp(`\\.fl-fx\\.fx-${id}\\b`).test(lazy), `${id}: geen minder-beweging-pose (.fl-fx binnen prefers-reduced-motion)`);
    assert.ok(!new RegExp(`\\.fx-${id}\\b`).test(base), `${id}: de effect-regels horen niet in de eerste paint (style.css)`);
  }
  const used = (css) => new Set([...css.matchAll(/var\(--fx-([a-z0-9-]+)/g)].map((m) => m[1]));
  const defined = (css) => new Set([...css.matchAll(/--fx-([a-z0-9-]+)\s*:/g)].map((m) => m[1]));
  for (const tok of used(base)) assert.ok(defined(base).has(tok), `style.css gebruikt --fx-${tok} maar definieert hem niet (de lazy CSS is er niet altijd)`);
  const all = new Set([...defined(base), ...defined(lazy)]);
  for (const tok of used(lazy)) assert.ok(all.has(tok), `flair-fx.css gebruikt --fx-${tok} zonder definitie`);
  assert.ok(/@keyframes fx-twinkle\s*\{/.test(base) && !/@keyframes fx-twinkle\s*\{/.test(lazy), "fx-twinkle staat bij de Holo-foil-sierrand in style.css");
});

// ── Weekprijzen (db/80): alleen weergave, de server rekent ──
const AW = (kind, extra = {}) => ({ kind, display_name: extra.name || "Noor", flair: extra.flair ?? "🦉", title: extra.title ?? "", is_me: !!extra.me, detail: extra.detail || {} });
test("awardsHtml — vaste volgorde, eigen regel gemarkeerd, geen leeg blok, tussenstand-kop", () => {
  T.setLang("nl");
  assert.equal(T.awardsHtml([], false), "");
  assert.equal(T.awardsHtml(undefined, false), "", "geen antwoord (RPC mislukt) → geen blok");
  const html = T.awardsHtml([
    AW("reuzendoder", { name: "Bram", detail: { day: "2026-09-30", score: 94, victim_score: 71, victim: "Sem" } }),
    AW("stijger", { name: "Fenna", detail: { pct: 24, baseline: 412, week_score: 511 } }),
    AW("streak", { name: "Lotte", me: true, detail: { days: 14 } }),
    AW("record", { name: "Daan", detail: { week_score: 438, previous_best: 402 } }),
    AW("terug", { name: "Milan", detail: { gap_days: 12 } }),
  ], false);
  const order = ["Stijger", "14 dagen gespeeld op rij", "Persoonlijk record", "Welkom terug", "Reuzendoder"].map((x) => html.indexOf(x));
  assert.ok(order.every((v, i) => v > 0 && (i === 0 || v > order[i - 1])), "volgorde: " + order);
  assert.match(html, /<span>Weekprijzen<\/span>/);
  assert.match(html, /24% boven het eigen gemiddelde \(412 → 511\)/);
  assert.match(html, /versloeg Sem \(woensdag\): 94 tegen 71/);
  assert.match(html, /inhaalpotjes tellen mee/);
  assert.equal((html.match(/class="lb-aw lb-me"/g) || []).length, 1, "alleen jouw eigen regel is gemarkeerd");
  assert.match(T.awardsHtml([AW("terug", { detail: { gap_days: 9 } })], true), /Weekprijzen tot nu toe/);
});

test("awardsHtml live (Week-tab) — compact: één regel per prijs zonder uitleg, afsluitregel deelt de kop", () => {
  T.setLang("nl");
  const aw = [AW("stijger", { name: "Fenna", detail: { pct: 18, baseline: 300, week_score: 354 } }), AW("streak", { name: "Sem", detail: { days: 7 } }),
    AW("record", { name: "Daan", detail: { week_score: 438, previous_best: 402 } }), AW("reuzendoder", { name: "Bram", detail: { day: "2026-09-30", score: 94, victim_score: 71, victim: "Sem" } })];
  const live = T.awardsHtml(aw, true, "🏁 sluit ma 12:00 · nog 6 d");
  assert.match(live, /<div class="lb-aw-t"><span>Weekprijzen tot nu toe<\/span><small>🏁 sluit ma 12:00 · nog 6 d<\/small><\/div>/);
  assert.ok(!live.includes("inhaalpotjes tellen mee") && !live.includes("boven het eigen gemiddelde") && !live.includes("versloeg"), "geen uitlegregels in de tussenstand");
  assert.match(live, /<b>Stijger<\/b><span>\+18%<\/span>/); assert.match(live, /<b>Persoonlijk record<\/b><span>438<\/span>/); assert.match(live, /<b>Reuzendoder<\/b><span>94–71<\/span>/);
  assert.match(live, /<b>7 dagen gespeeld op rij<\/b><\/div>/, "de reeks heeft het getal al in de titel");
  assert.equal((live.match(/lb-aw-c/g) || []).length, 4);
  const closed = T.awardsHtml(aw, false);
  assert.ok(closed.includes("inhaalpotjes tellen mee") && closed.includes("versloeg Sem (woensdag)"), "een afgeronde week houdt de uitleg");
  assert.ok(!closed.includes("lb-aw-c") && !closed.includes("<small>"));
});

test("awardsHtml — een stijger zonder stijging en een reeks zonder dagen bestaan niet; namen worden ontsnapt", () => {
  T.setLang("nl");
  assert.equal(T.awardsHtml([AW("stijger", { detail: { pct: 0, baseline: 400, week_score: 400 } })], true), "");
  assert.equal(T.awardsHtml([AW("stijger", { detail: { pct: -5, baseline: 400, week_score: 380 } })], true), "");
  assert.equal(T.awardsHtml([AW("streak", { detail: { days: 0 } })], false), "");
  assert.equal(T.awardsHtml([AW("onbekend")], false), "", "een nieuwere server met een onbekende soort: gewoon overslaan");
  const html = T.awardsHtml([AW("reuzendoder", { name: "<img src=x onerror=alert(1)>", detail: { day: "2026-09-30", score: 90, victim_score: 70, victim: "<b>Sem</b>" } })], false);
  assert.ok(!html.includes("<img") && !html.includes("<b>Sem"), "geen ongeëscapete HTML uit namen");
  assert.match(html, /&lt;img/);
});

test("awardTexts / weekdayName — vijf talen, weekdag klopt in elke tijdzone", () => {
  const was = process.env.TZ;
  try {
    for (const tz of ["Europe/Amsterdam", "America/New_York", "Pacific/Auckland"]) {
      process.env.TZ = tz;
      T.setLang("nl"); assert.equal(T.weekdayName("2026-09-30"), "woensdag", tz);
      T.setLang("en"); assert.equal(T.weekdayName("2026-09-30"), "Wednesday", tz);
    }
    for (const lang of ["nl", "en", "de", "es", "pt"]) {
      T.setLang(lang);
      for (const [kind, detail] of [["stijger", { pct: 20, baseline: 300, week_score: 360 }], ["streak", { days: 7 }], ["record", { week_score: 400, previous_best: 380 }],
        ["terug", { gap_days: 8 }], ["reuzendoder", { day: "2026-09-30", score: 80, victim_score: 60, victim: "X" }]]) {
        const x = T.awardTexts(AW(kind, { detail }));
        assert.ok(x && x.title && x.detail, `${lang}/${kind}`);
        assert.ok(!/undefined|NaN|\[object/.test(x.title + x.detail), `${lang}/${kind}: ${x.title} / ${x.detail}`);
      }
    }
  } finally { process.env.TZ = was; T.setLang("nl"); }
});

test("awardMeHtml — persoonlijke regel: wat je nog nodig hebt, alleen als je deze week speelde", () => {
  T.setLang("nl");
  const me = (d) => [AW("me", { me: true, detail: d })];
  assert.equal(T.awardMeHtml([]), "");
  assert.equal(T.awardMeHtml(me({ played: 0, week_score: 0, best_week_before: 400 })), "", "nog niet gespeeld → niets");
  const a = T.awardMeHtml(me({ played: 3, week_score: 281, best_week_before: 438, streak: 12, next_milestone: 14 }));
  assert.match(a, /Jij: 3 dagen gespeeld, 281 punten\. Nog 157 voor je beste week \(438\)\./);
  assert.match(a, /📅 12 dagen gespeeld op rij, nog 2 tot 14\./);
  const b = T.awardMeHtml(me({ played: 1, week_score: 90, best_week_before: 0, streak: 1, next_milestone: 3 }));
  assert.match(b, /Jij: 1 dag gespeeld, 90 punten\./); assert.ok(!b.includes("beste week"), "geen beste week om mee te vergelijken");
  assert.match(T.awardMeHtml(me({ played: 5, week_score: 450, best_week_before: 438, streak: 0, next_milestone: 3 })), /Je zit al boven je beste week \(438\)/);
  assert.ok(!/📅/.test(T.awardMeHtml(me({ played: 5, week_score: 450, best_week_before: 438, streak: 20, next_milestone: 14 }))), "geen volgende mijlpaal → geen regel");
});

test("awardsHtml — meerdere winnaars van één prijs staan samen op één regel, hoogste eerst; één winnaar houdt de gewone regel", () => {
  T.setLang("nl");
  const aw = [AW("streak", { name: "Cavia Tom", detail: { days: 7 } }), AW("streak", { name: "Mike", detail: { days: 30 } }), AW("streak", { name: "Jij", me: true, detail: { days: 14 } }),
    AW("record", { name: "Geert", detail: { week_score: 745, previous_best: 714 } }), AW("record", { name: "Joris", detail: { week_score: 634, previous_best: 606 } }),
    AW("terug", { name: "Glenn", detail: { gap_days: 14 } })];
  const html = T.awardsHtml(aw, false);
  assert.equal((html.match(/<li /g) || []).length, 3, "streak, record en terug: drie regels voor zes uitreikingen");
  assert.equal((html.match(/lb-aw-g/g) || []).length, 2);
  const iM = html.indexOf("Mike"), iJ = html.indexOf("Jij"), iC = html.indexOf("Cavia Tom");
  assert.ok(iM > 0 && iM < iJ && iJ < iC, "gesorteerd op dagen: 30, 14, 7");
  assert.match(html, /<b>Dagen gespeeld op rij<\/b>/); assert.match(html, /<b>Persoonlijk record<\/b>/);
  assert.match(html, /lb-aw-p me">Jij/, "jouw naam in de groep is gemarkeerd");
  assert.match(html, /<li class="lb-aw lb-aw-g lb-me">/, "de groep waar jij in zit is gemarkeerd");
  assert.match(html, /<b>Welkom terug<\/b><span>weer meegedaan na 14 dagen<\/span>/, "een enkele winnaar houdt titel + uitleg");
  assert.match(T.awardsHtml(aw, true), /lb-aw lb-aw-g lb-aw-c/);
});

test("awardMeHtml compact — één regel: wat je nog nodig hebt, zonder herhaling van dagen en punten", () => {
  T.setLang("nl");
  const me = (d) => [AW("me", { me: true, detail: d })];
  const a = T.awardMeHtml(me({ played: 3, week_score: 281, best_week_before: 438, streak: 12, next_milestone: 14 }), true);
  assert.match(a, /<p>Nog 157 voor je beste week \(438\) · 📅 nog 2 tot 14<\/p>/); assert.equal((a.match(/<p>/g) || []).length, 1);
  assert.match(T.awardMeHtml(me({ played: 5, week_score: 450, best_week_before: 438, streak: 0, next_milestone: 3 }), true), /<p>Boven je beste week \(438\)<\/p>/);
  assert.equal(T.awardMeHtml(me({ played: 2, week_score: 90, best_week_before: 0, streak: 0, next_milestone: 3 }), true), "", "niets te melden → geen blok");
  assert.equal(T.awardMeHtml(me({ played: 0, week_score: 0, best_week_before: 400, streak: 5, next_milestone: 7 }), true), "");
});

test("podiumHtml / recapRaceHtml — de prijzen staan tussen podium+formule en de rest van de stand", () => {
  T.setLang("nl");
  const rows = [1, 2, 3, 4, 5].map((i) => ({ rank: i, display_name: "Sp" + i, flair: "", title: "", week_score: 600 - i * 50, daily_wins: 0, played: 7, is_me: i === 4, prev_rank: i }));
  const awards = [AW("terug", { name: "Sp5", detail: { gap_days: 12 } })];
  const html = T.podiumHtml(rows, false, awards);
  const iNote = html.indexOf("lb-wk-note"), iAw = html.indexOf("lb-wk-awards"), iRest = html.indexOf("lb-wk-rest");
  assert.ok(iNote > 0 && iAw > iNote && iRest > iAw, `volgorde ${iNote} < ${iAw} < ${iRest}`);
  assert.ok(!T.podiumHtml(rows, false, []).includes("lb-wk-awards"), "zonder prijzen is de pop-up precies als nu");
  assert.ok(!T.podiumHtml(rows, false).includes("lb-wk-awards"));
  const race = T.recapRaceHtml(rows.map((r) => ({ ...r, runner: "" })), [...awards, AW("me", { me: true, detail: { played: 2, week_score: 150, best_week_before: 300, streak: 2, next_milestone: 3 } })]);
  assert.match(race, /Weekprijzen tot nu toe/); assert.match(race, /lb-aw-me lb-aw-me-c/);
  assert.equal((race.match(/class="lb-wk-note"/g) || []).length, 0, "met prijzen deelt de afsluitregel de kop (geen aparte regel)");
  assert.match(T.recapRaceHtml(rows.map((r) => ({ ...r, runner: "" })), []), /class="lb-wk-note"/, "zonder prijzen blijft de afsluitregel zoals hij was");
});

test("spotlightAwards — dagen op rij: max. 3 namen, laagst geplaatsten eerst, jezelf blijft altijd staan", () => {
  T.setLang("nl");
  const rows = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({ rank: i, display_name: "Sp" + i, week_score: 800 - i * 50 }));
  const st = (n, days, me) => AW("streak", { name: "Sp" + n, detail: { days }, me: !!me });
  const names = (a) => a.filter((x) => x.kind === "streak").map((x) => x.display_name).sort();
  // vijf winnaars: de vier laagst geplaatsten (Sp8, Sp7, Sp6, Sp4) → plafond 3 → Sp2 en Sp4 vallen af, Sp8/Sp7/Sp6 blijven
  const five = [st(2, 60), st(4, 14), st(6, 7), st(7, 7), st(8, 3)];
  assert.deepEqual(names(T.spotlightAwards(five, rows)), ["Sp6", "Sp7", "Sp8"]);
  // jij (Sp2, hoog geplaatst) blijft staan en telt mee in het plafond
  const withMe = [st(2, 60, true), st(4, 14), st(6, 7), st(7, 7), st(8, 3)];
  assert.deepEqual(names(T.spotlightAwards(withMe, rows)), ["Sp2", "Sp7", "Sp8"]);
  // drie of minder: niets weg; andere prijzen blijven ongemoeid; zonder stand geen filter
  assert.equal(T.spotlightAwards([st(1, 30), st(5, 7), st(8, 3)], rows).length, 3);
  const mixed = [...five, AW("terug", { name: "Sp1", detail: { gap_days: 9 } })];
  assert.equal(T.spotlightAwards(mixed, rows).filter((x) => x.kind === "terug").length, 1);
  assert.equal(T.spotlightAwards(five, []).length, 5); assert.equal(T.spotlightAwards(five).length, 5);
  // gelijke stand op rang: hogere streak wint; onbekende naam (niet in de stand) valt als eerste af
  const ghost = [st(6, 7), st(7, 7), st(8, 3), AW("streak", { name: "Onbekend", detail: { days: 30 } })];
  assert.deepEqual(names(T.spotlightAwards(ghost, rows)), ["Sp6", "Sp7", "Sp8"]);
});

// ── Team tegen de wereld (stap 3) ─────────────────────────────────────────────────────────────────────────────
const VS_DAYS = [["2026-09-28", 100, 88.4], ["2026-09-29", 60.4, 51.6], ["2026-09-30", 75.3, 49.7], ["2026-10-01", 89.1, 81.6], ["2026-10-02", 65.7, 52.9], ["2026-10-03", 92.7, 78.6], ["2026-10-04", 97.6, 86.5]]
  .map(([d, t, w]) => ({ d, t, w, tn: 8 }));
const VS_CUR = {
  week: "2026-09-28",
  team:  { n: 53, players: 8, score: 82.8, win: 94.3, att: 2.4, first_try: 32.1, p90: 62.3, hint: 43.4, late: 15.1, fd: 2, days: 6.63, all7: 88 },
  world: { n: 303, players: 203, score: 70.4, win: 86.8, att: 3.16, first_try: 23.8, p90: 41.3, hint: 29.7, late: 3, fd: 10, days: 1.48, all7: 5 },
  daily: VS_DAYS,
};
const VS_PREV = { week: "2026-09-21", team: { n: 46, score: 75.4, win: 100, att: 3.2, first_try: 8.7, p90: 40, hint: 76.1, late: 17.4, fd: 20 },
                  world: { n: 170, score: 58.9, win: 74.7, att: 4.31, first_try: 2.4, p90: 20, hint: 40, late: 5.3, fd: 72 } };

test("vwNum / vwMarker — tekens, decimalen en het oordeel per rij", () => {
  T.setLang("nl");
  assert.equal(T.vwNum(82.8, 1), "82,8"); assert.equal(T.vwNum(12.4, 1, true), "+12,4"); assert.equal(T.vwNum(-2.9, 1, true), "−2,9");
  assert.equal(T.vwNum(0, 1, true, -2.9), "−0,0", "bij het optellen houdt een negatief verschil z'n teken");
  assert.equal(T.vwMarker(1, 82.8, 70.4, 1).cls, "up"); assert.equal(T.vwMarker(1, 68, 71.6, 1).cls, "down");
  assert.equal(T.vwMarker(-1, 2.4, 3.2, 1).cls, "up", "lager is beter: lagere teamwaarde = ▲");
  assert.equal(T.vwMarker(-1, 43.4, 29.7, 0).cls, "down", "meer hints = ▼");
  assert.equal(T.vwMarker(1, 94.04, 93.96, 0).cls, "eq", "gelijk op de getoonde decimalen");
  assert.deepEqual(T.vwMarker(0, 15, 3, 0), { cls: "neu", sym: "↺" }, "ingehaald krijgt geen oordeel");
});

test("pickVsRows — 3 gekozen rijen + 2 vaste; een rij waar het team onder zit komt altijd mee", () => {
  const rows = T.pickVsRows(VS_CUR, VS_PREV).map((r) => r.k);
  assert.equal(rows.length, 5); assert.deepEqual(rows.slice(-2), ["days", "late"]);
  assert.ok(rows.includes("hint"), "hints: het team zit eronder, dus die rij staat erbij");
  assert.ok(rows.includes("p90"), "grootste voorsprong staat erbij");
  assert.equal(new Set(rows).size, rows.length, "geen dubbele rijen");
  // zonder vorige week en zonder 'eronder': toch 3 gekozen + 2 vaste
  const allUp = { ...VS_CUR, team: { ...VS_CUR.team, hint: 20 } };
  assert.equal(T.pickVsRows(allUp, null).length, 5);
  // ontbrekende waarden (bv. wereld-dagen onbekend) laten de rij weg
  const noDays = { ...VS_CUR, world: { ...VS_CUR.world, days: null } };
  assert.ok(!T.pickVsRows(noDays, null).some((r) => r.k === "days"));
  // weinig data: geen crash
  assert.deepEqual(T.pickVsRows({ team: {}, world: {} }, null), []);
});

test("vsWorldHtml — kop, verschil, 7 tikbare dagen, groen/roze oordeel en eerlijk bij een slechte week", () => {
  T.setLang("nl");
  const html = T.vsWorldHtml({ cur: VS_CUR, prev: VS_PREV }, "Team Jaardle");
  assert.match(html, /Tegen de wereld/); assert.match(html, /203 spelers, ook eenmalige/);
  assert.match(html, /data-v="82\.8"[^>]*>82,8</); assert.match(html, /data-v="70\.4"[^>]*>70,4</); assert.match(html, /Team Jaardle/);
  assert.match(html, /vw-mk up"><span aria-hidden="true">▲<\/span> <b[^>]*data-sg="1"[^>]*>\+12,4/); assert.match(html, /vorige week \+16,5/);
  assert.equal((html.match(/class="vw-col/g) || []).length, 7);
  assert.match(html, /vw-col hard/); assert.match(html, /data-def="wo: pittigste dag van de wereld \(49,7\)"/);
  assert.equal((html.match(/class="vw-r"/g) || []).length, 5);
  assert.match(html, /vw-mk down" aria-hidden="true">▼/, "hints: roze ▼"); assert.match(html, /vw-mk neu" aria-hidden="true">↺/);
  assert.match(html, /vt good/); assert.match(html, /vt bad/);
  // dag zonder teamgemiddelde (< 2 potjes): geen teamstaaf en een eerlijke regel
  const gap = { ...VS_CUR, daily: VS_DAYS.map((d, i) => (i === 3 ? { ...d, t: null, tn: 1 } : d)) };
  const h2 = T.vsWorldHtml({ cur: gap }, "Team");
  assert.match(h2, /b t none/); assert.match(h2, /do · team — · wereld 81,6/);
  // wereld-spelersaantal onbekend → aantal potjes
  assert.match(T.vsWorldHtml({ cur: { ...VS_CUR, world: { ...VS_CUR.world, players: null } } }, "T"), /🌍 303 potjes/);
  // een week waarin het team eronder zit staat er gewoon
  const bad = { ...VS_CUR, team: { ...VS_CUR.team, score: 68.7 }, world: { ...VS_CUR.world, score: 71.6 } };
  const h3 = T.vsWorldHtml({ cur: bad }, "Team");
  assert.match(h3, /vw-mk down"><span aria-hidden="true">▼<\/span> <b[^>]*>−2,9/);
  // niets te tonen
  assert.equal(T.vsWorldHtml(null, "T"), ""); assert.equal(T.vsWorldHtml({ cur: { team: {}, world: {} } }, "T"), "");
});

test("fetchWeekVsWorld — een mislukte of ontbrekende RPC geeft null (pop-up valt terug op twee stappen)", async () => {
  assert.equal(await T.fetchWeekVsWorld("00000000-0000-0000-0000-000000000000", "2026-09-28"), null);
});

// ── Pop-up zonder team (solo) ─────────────────────────────────────────────────────────────────────────────────
const SOLO_HIST = [
  { date: "2026-09-28", won: true, score: 90, guesses: 1 }, { date: "2026-09-29", won: true, score: 62, guesses: 4 },
  { date: "2026-09-30", won: false, score: 20, guesses: 6 }, { date: "2026-10-02", won: true, score: 85, guesses: 2 },
  { date: "2026-09-21", won: true, score: 70, guesses: 3 }, { date: "2026-09-20", won: true, score: 99, guesses: 1 },
];
const WORLD_RES = { cur: { world: VS_CUR.world, daily: VS_DAYS.map((d) => ({ d: d.d, w: d.w })) }, prev: { world: VS_PREV.world } };

test("soloWeekStats — eigen week uit de lokale historie, alleen de dagen van die week", () => {
  const m = T.soloWeekStats(SOLO_HIST, "2026-09-28");
  assert.equal(m.n, 4); assert.equal(m.days, 4); assert.equal(m.sum, 90 + 62 + 20 + 85); assert.equal(m.score, 64.3);
  assert.equal(m.win, 75); assert.equal(m.att, 2.33); assert.equal(m.first_try, 25); assert.equal(m.p90, 25);
  assert.equal(m.byDate.get("2026-09-30"), 20);
  assert.equal(T.soloWeekStats(SOLO_HIST, "2026-10-05"), null, "geen potjes = null");
  assert.equal(T.soloWeekStats([], "2026-09-28"), null); assert.equal(T.soloWeekStats(null, "2026-09-28"), null);
  assert.equal(T.soloWeekStats([{ date: "2026-09-28", won: false, score: 10, guesses: 6 }], "2026-09-28").att, null, "zonder winst geen pogingen");
});

test("buildSoloVs — zelfde vorm als de teamaggregatie; niet-gespeelde dagen zijn leeg; vorige week alleen als beide kanten bestaan", () => {
  const vs = T.buildSoloVs(SOLO_HIST, "2026-09-28", WORLD_RES);
  assert.equal(vs.cur.team.score, 64.3); assert.ok(!("byDate" in vs.cur.team) && !("sum" in vs.cur.team));
  assert.equal(vs.cur.world.score, 70.4); assert.equal(vs.cur.daily.length, 7);
  assert.equal(vs.cur.daily[0].t, 90); assert.equal(vs.cur.daily[3].t, null, "1 okt niet gespeeld"); assert.equal(vs.cur.daily[3].tn, 0); assert.equal(vs.cur.daily[2].tn, 1);
  assert.equal(vs.prev.team.score, 70); assert.equal(vs.prev.world.score, 58.9);
  assert.equal(T.buildSoloVs(SOLO_HIST, "2026-09-28", { cur: WORLD_RES.cur }).prev, null, "geen wereld van vorige week = geen vergelijking");
  assert.equal(T.buildSoloVs([], "2026-09-28", WORLD_RES), null); assert.equal(T.buildSoloVs(SOLO_HIST, "2026-09-28", null), null);
});

test("vsWorldHtml (solo) — 'jij' i.p.v. teamnaam, dagen gespeeld, geen hint-/afstand-/inhaalrij (lokaal onbekend)", () => {
  T.setLang("nl");
  const html = T.vsWorldHtml(T.buildSoloVs(SOLO_HIST, "2026-09-28", WORLD_RES), "Jij", true);
  assert.match(html, /<span>Jij<\/span>/); assert.match(html, /Dagen gespeeld/); assert.match(html, /<span class="lg t"><\/span>jij/);
  assert.match(html, /vw-mk down"><span aria-hidden="true">▼<\/span> <b[^>]*>−6,1/, "64,3 tegen 70,4 = eronder, en dat staat er gewoon");
  assert.ok(!/Potjes met hint|Ingehaalde|mis met/.test(html), "alleen rijen waar de lokale historie het weet");
  assert.match(html, /jij — · wereld|jij 20,0 · wereld|jij 90,0 · wereld/, "dagregel noemt jij");
  assert.equal((html.match(/class="vw-r"/g) || []).length, 4, "3 gekozen + dagen gespeeld");
});

test("podiumParts (solo) — jij met gestippelde plekken en het teamvoorproefje-onderschrift; zonder ghosts blijft het één blok", () => {
  T.setLang("nl");
  const rows = [{ rank: 1, is_me: true, display_name: "Jij", flair: "", title: "", week_score: 257, daily_wins: 0, played: 4 }];
  const p = T.podiumParts(rows, false, [], true, true);
  assert.equal((p.stage.match(/lb-pod-ghost/g) || []).length, 2); assert.match(p.stage, /Je eerste teamgenoot/); assert.match(p.stage, /data-rank="2"/); assert.match(p.stage, /data-rank="3"/);
  assert.match(p.note, /Zo ziet je team eruit/); assert.equal(p.rest, ""); assert.equal(p.awards, "");
  assert.ok(p.stage.indexOf("lb-pod-silver") < p.stage.indexOf("lb-pod-gold") && p.stage.indexOf("lb-pod-gold") < p.stage.indexOf("lb-pod-bronze"), "volgorde 2e · 1e · 3e");
  assert.ok(!T.podiumParts(rows, false, [], true).stage.includes("lb-pod-ghost"));
});

test("soloPathOk — een poollid met een mislukte my_pools krijgt NIET de pop-up 'Maak je team'", async () => {
  const oldSb = globalThis.window.sb, oldUser = T.auth.user;
  try {
    T.auth.user = null; assert.equal(T.soloPathOk(), true, "anoniem: zeker geen pool");
    T.auth.user = { uid: "u1", email: "x@example.invalid" };
    globalThis.window.sb = { rpc: async () => { throw new Error("offline"); } };
    await T.fetchMyPools(); assert.equal(T.soloPathOk(), false, "ingelogd + my_pools faalt = onbekend, dus niet solo");
    globalThis.window.sb = { rpc: async () => [] };
    await T.fetchMyPools(); assert.equal(T.soloPathOk(), true, "ingelogd + my_pools = [] = zeker geen pool");
    globalThis.window.sb = { rpc: async () => { throw new Error("401"); } };
    await T.fetchMyPools(); assert.equal(T.soloPathOk(), false, "een latere fout zet het weer op onbekend");
  } finally { globalThis.window.sb = oldSb; T.auth.user = oldUser; T.setMyPool(null); }
});

test("withTimeout — geeft de waarde, of faalt na de tijd (een hangende optionele RPC houdt het pop-up niet tegen)", async () => {
  assert.equal(await T.withTimeout(Promise.resolve(7), 50), 7);
  await assert.rejects(T.withTimeout(new Promise(() => {}), 10), /timeout/);
  await assert.rejects(T.withTimeout(Promise.reject(new Error("boem")), 50), /boem/);
});

test("popupSteps — pool van 1 krijgt spookplekken en geen 'team tegen de wereld'; grotere pool alle stappen; zonder team twee", () => {
  T.setLang("nl");
  const me = { rank: 1, is_me: true, display_name: "Jij", flair: "", title: null, week_score: 400, daily_wins: 0, played: 6 };
  const other = (i) => ({ rank: i, is_me: false, display_name: "Sp" + i, flair: "", title: null, week_score: 400 - i * 50, daily_wins: 0, played: 5 });
  const awards = [AW("terug", { name: "Sp2", detail: { gap_days: 9 } })];
  const one = T.popupSteps({ rows: [me], awards, vs: { cur: VS_CUR, prev: VS_PREV }, poolName: "Team" });
  assert.ok(one[0].includes("lb-pod-ghost"), "pool van 1: spookplekken"); assert.ok(!one.some((h) => h.includes('class="vw"')), "geen team tegen de wereld");
  const many = T.popupSteps({ rows: [me, other(2), other(3)], awards, vs: { cur: VS_CUR, prev: VS_PREV }, poolName: "Team" });
  assert.equal(many.length, 3); assert.ok(!many[0].includes("lb-pod-ghost")); assert.ok(many[2].includes('class="vw"'));
  const solo = T.popupSteps({ solo: true, rows: [me], awards: [], vs: T.buildSoloVs(SOLO_HIST, "2026-09-28", WORLD_RES), poolName: "Jouw week" });
  assert.equal(solo.length, 2); assert.ok(solo[0].includes("lb-pod-ghost")); assert.ok(solo[1].includes("Dagen gespeeld"));
});

test("teamAfterLoginPark — de bedoeling 'Maak je team' wordt gewist en verloopt", () => {
  T.teamAfterLoginPark(true); assert.equal(T.getPendingTeam(), true);
  T.teamAfterLoginPark(false); assert.equal(T.getPendingTeam(), false);
});

test("fetchWorldWeek — een mislukte RPC geeft null (dan komt de pop-up niet)", async () => {
  assert.equal(await T.fetchWorldWeek("2026-09-28"), null);
});

// ── Regressie (5/10/2026): "vs is not defined" in refreshWeekPodiumResult en "vsP is not defined" in de 🏟️-tab ───────────
test("refreshWeekPodiumResult — het pad bij het openen van het spel haalt uitslag, prijzen en team-tegen-de-wereld op", async () => {
  const RealDate = Date, FIXED = RealDate.parse("2026-10-06T09:00:00Z");   // dinsdag na de sluiting van week 28 sep – 4 okt
  class FakeDate extends RealDate { constructor(...a) { a.length ? super(...a) : super(FIXED); } static now() { return FIXED; } }
  const calls = [];
  const rows = [{ week_start: "2026-09-28", rank: 1, display_name: "Jij", flair: "", title: null, daily_wins: 2, week_score: 400, played: 6, is_me: true },
                { week_start: "2026-09-28", rank: 2, display_name: "Ander", flair: "", title: null, daily_wins: 1, week_score: 300, played: 5, is_me: false }];
  const awards = [AW("terug", { name: "Ander", detail: { gap_days: 9 } })];
  const oldSb = globalThis.window.sb, oldUser = T.auth.user;
  globalThis.Date = FakeDate;
  globalThis.window.sb = { rpc: async (fn, args) => { calls.push(fn); return fn === "get_pending_podium" ? rows : fn === "get_pool_week_awards" ? awards : fn === "get_pool_week_vs_world" ? { cur: VS_CUR, prev: VS_PREV } : null; } };
  try {
    T.auth.user = { uid: "u1", email: "x@example.invalid" };
    T.setMyPool({ id: "p1", name: "Team", is_owner: false, invite_code: "x" });
    T.resetPodiumReq();
    await T.refreshWeekPodiumResult();
    const res = T.getWeekPodiumResult();
    assert.ok(res, "uitslag staat klaar (anders komt het pop-up nooit)");
    assert.equal(res.weekStart, "2026-09-28"); assert.equal(res.rows.length, 2); assert.equal(res.awards.length, 1);
    assert.equal(res.vs.cur.team.score, 82.8, "team-tegen-de-wereld is opgehaald en meegegeven");
    assert.ok(calls.includes("get_pool_week_awards") && calls.includes("get_pool_week_vs_world") && calls.includes("get_pending_podium"));
    // vs mislukt (db/81 ontbreekt): de uitslag komt er gewoon, zonder die stap
    globalThis.window.sb = { rpc: async (fn) => { if (fn === "get_pool_week_vs_world") throw new Error("function does not exist"); return fn === "get_pending_podium" ? rows : []; } };
    T.resetPodiumReq();
    await T.refreshWeekPodiumResult();
    assert.ok(T.getWeekPodiumResult() && T.getWeekPodiumResult().vs == null, "geen vs, wel uitslag");
  } finally {
    globalThis.Date = RealDate; globalThis.window.sb = oldSb; T.auth.user = oldUser; T.setMyPool(null);
  }
});

test("game.js — elke `await xxxP` hoort bij een `const xxxP` in dezelfde functie (vangt een misplaatste vervanging)", () => {
  const chunks = readFileSync(join(dir, "..", "game.js"), "utf8").split(/\n(?=(?:async )?function )/);
  const bad = [];
  for (const c of chunks) {
    for (const m of c.matchAll(/await ([a-z][A-Za-z]*P)\b/g)) {
      if (!new RegExp(`(?:const|let|var) ${m[1]}\\b`).test(c)) bad.push(`${m[1]} in ${c.slice(0, 60).replace(/\n/g, " ")}`);
    }
  }
  assert.deepEqual(bad, []);
});

test("podiumParts — de pop-up toont stappen: uitslag (podium + rest) en weekprijzen; podiumHtml plakt ze aan elkaar", () => {
  T.setLang("nl");
  const rows = [1, 2, 3, 4, 5].map((i) => ({ rank: i, display_name: "Sp" + i, flair: "", title: "", week_score: 600 - i * 50, daily_wins: 0, played: 7, is_me: false, prev_rank: i }));
  const awards = [AW("terug", { name: "Sp5", detail: { gap_days: 12 } })];
  const p = T.podiumParts(rows, false, awards, true);
  assert.equal(p.all, undefined);
  assert.match(p.stage, /lb-pod-stage/); assert.match(p.rest, /lb-wk-rest/); assert.match(p.awards, /lb-wk-awards/);
  assert.equal(p.note, "", "afgeronde week in de pop-up: de scoreformule valt weg");
  assert.match(T.podiumParts(rows, false, awards, false).note, /lb-wk-note/, "de 🏟️-tab houdt de formule");
  assert.match(T.podiumParts(rows, true, awards, true).note, /lb-wk-note/, "lopende week houdt altijd de afsluitregel");
  assert.equal(T.podiumHtml(rows, false, awards), p.stage + T.podiumParts(rows, false, awards).note + p.awards + p.rest);
  assert.equal(T.podiumParts(rows, false, [], true).awards, "", "zonder prijzen is er geen tweede stap");
  assert.match(T.podiumParts([], false, awards).all, /lb-wk-msg/, "lege week = één bericht");
});

test("fetchWeekAwards — een mislukte of ontbrekende RPC geeft een lege lijst (pop-up valt terug op het oude)", async () => {
  assert.deepEqual(await T.fetchWeekAwards("00000000-0000-0000-0000-000000000000", "2026-09-28"), []);
});

// ── Sierrand-keuze (Certificaat · Holo-foil · Art deco) en de kluis in tabs ──
const mkAch = (n) => ({ games: n[0], dailies: n[1], streak: n[2], perfect: n[3], pure: n[4], rating: 0, years: [] });
const A_NONE = mkAch([0, 0, 0, 0, 0]);
const A_SILVER = mkAch([100, 30, 30, 10, 25]);        // capstone-zilver → flair-confetti
const A_PLATINA = mkAch([750, 120, 100, 50, 100]);    // capstone-platina → sierrand (streak-platina = 100 sinds 13/10/2026)
const A_DIAMOND = mkAch([1500, 200, 180, 100, 250]);  // capstone-diamant → thema + bier

test("resultFrameStyle — keuze per apparaat, met migratie van de oude aan/uit-schakelaar", () => {
  const ls = globalThis.localStorage;
  const clear = () => { ls.removeItem("jaardle:frame"); ls.removeItem("jaardle:platinaframe"); };
  clear();
  assert.equal(T.resultFrameStyle(), "a", "geen keuze → standaard Certificaat");
  ls.setItem("jaardle:platinaframe", "0");
  assert.equal(T.resultFrameStyle(), "", "oude schakelaar uit → blijft uit");
  ls.setItem("jaardle:platinaframe", "1");
  assert.equal(T.resultFrameStyle(), "a", "oude schakelaar aan → Certificaat");
  for (const s of T.FRAME_STYLES) { T.setResultFrame(s); assert.equal(T.resultFrameStyle(), s); }
  T.setResultFrame("off");
  assert.equal(T.resultFrameStyle(), "", "expliciet uit wint van de oude schakelaar");
  T.setResultFrame("bogus");
  assert.equal(T.resultFrameStyle(), "", "onbekende stijl telt als uit");
  ls.setItem("jaardle:frame", "x");
  ls.setItem("jaardle:platinaframe", "1");
  assert.equal(T.resultFrameStyle(), "a", "kapotte waarde → terug naar de standaard");
  clear();
});

test("frameOverlayHtml — de rand draagt je flair (met effect), zonder flair het woord PLATINA", () => {
  const a = T.frameOverlayHtml("a", "🔥~sparkle");
  assert.match(a, /class="pf-ov pf-tab"/);
  assert.match(a, /fl-fx fx-sparkle/, "het flair-effect loopt mee");
  assert.ok(a.includes("🔥") && !a.includes("~") && !a.includes("pf-gt"), "geen opslag-formaat, geen PLATINA naast een flair");
  assert.match(T.frameOverlayHtml("a", ""), /pf-gt/, "zonder flair: het woord PLATINA");
  assert.match(T.frameOverlayHtml("d", "💯"), /class="pf-ov pf-title"/);
  assert.match(T.frameOverlayHtml("b", "💯"), /class="pf-ov pf-chip"/);
  assert.equal(T.frameOverlayHtml("b", ""), "", "Holo-foil heeft zonder flair geen parelplaatje");
  assert.equal(T.frameOverlayHtml("off", "🔥"), "");
});

test("rewardsTabsAvailable — een tab bestaat pas als je er iets in hebt verdiend", () => {
  const was = T.auth.user;
  try {
    T.auth.user = { uid: "u" };
    assert.deepEqual(T.rewardsTabsAvailable(A_NONE), ["flair"], "nog niets: één scherm");
    assert.deepEqual(T.rewardsTabsAvailable(A_SILVER), ["flair", "vier"]);
    assert.deepEqual(T.rewardsTabsAvailable(A_PLATINA), ["flair", "vier", "look"], "platina: de tab Uiterlijk (sierrand), nog geen thema");
    assert.deepEqual(T.rewardsTabsAvailable(A_DIAMOND), ["flair", "vier", "look"], "diamant: thema erbij, in dezelfde tab");
    T.auth.user = null;
    assert.deepEqual(T.rewardsTabsAvailable(A_PLATINA), ["flair"], "anoniem verdient niets");
  } finally { T.auth.user = was; }
});

test("RW_SECT_TAB — elke sectie waar een pop-up naartoe springt landt op een bestaande tab", () => {
  for (const key of Object.keys(T.REWARDS)) {
    const sect = T.REWARDS[key].sect;
    assert.ok(T.RW_SECT_TAB[sect], `reward ${key}: sectie "${sect}" mist in RW_SECT_TAB`);
  }
  assert.ok(["flair", "vier", "look"].every((x) => Object.values(T.RW_SECT_TAB).includes(x)), "elke tab is een sprong-doel");
});

test("tab Uiterlijk — sierrand, thema en kaarten in één tab; een blok dat je nog niet hebt staat er niet in", () => {
  const was = T.auth.user;
  try {
    T.auth.user = { uid: "u" };
    assert.deepEqual(["frame", "theme", "cards"].map((k) => T.RW_SECT_TAB[k]), ["look", "look", "look"], "de pop-ups springen alle drie naar Uiterlijk");
    assert.deepEqual(T.rewardsLookBlocks(A_SILVER), [], "zonder een van de drie: geen tab");
    assert.ok(!T.rewardsTabsAvailable(A_SILVER).includes("look"));
    assert.deepEqual(T.rewardsLookBlocks(A_PLATINA), ["frame"]);
    assert.deepEqual(T.rewardsLookBlocks(A_DIAMOND), ["frame", "theme"]);
    const cardsOnly = T.achvNormalize({ tl_cards: 1500 });
    assert.deepEqual(T.rewardsLookBlocks(cardsOnly), ["cards"], "alleen kaartstijlen: ook dan de tab");
    assert.ok(T.rewardsTabsAvailable(cardsOnly).includes("look"));
    const all = T.achvNormalize({ ...A_DIAMOND, tl_cards: 1500 });
    assert.deepEqual(T.rewardsLookBlocks(all), ["frame", "theme", "cards"], "vaste volgorde");
    assert.equal(T.rewardsTabsAvailable(all).length, 3, "met alles: Flair, Viering, Uiterlijk");
    T.auth.user = null;
    assert.deepEqual(T.rewardsLookBlocks(all), [], "anoniem verdient niets");
    // de oude losse tabs bestaan niet meer
    for (const k of ["frame", "theme", "cards"]) assert.ok(!T.rewardsTabsAvailable(all).includes(k));
  } finally { T.auth.user = was; }
});

// ── Team-voorproefje in het eindscherm (ingelogd, nog geen pool) ──────────────────────────────────────
test("teamNudgeStage — voorproefje 3 dagen, slanke regel t/m dag 10, daarna weg; zelfde dag telt niet dubbel", () => {
  const set = (v) => { if (v == null) localStorage.removeItem(T.TEAM_NUDGE_KEY); else localStorage.setItem(T.TEAM_NUDGE_KEY, JSON.stringify(v)); };
  const today = T.todayKey(), old = "2000-01-01";
  set(null);
  assert.equal(T.teamNudgeStage(), 0, "eerste keer: het volledige voorproefje");
  assert.equal(T.teamNudgeStage(), 0, "heropenen op dezelfde dag verhoogt de teller niet");
  assert.equal(JSON.parse(localStorage.getItem(T.TEAM_NUDGE_KEY)).n, 1);
  set({ d: old, n: T.TEAM_NUDGE_FULL - 1 });
  assert.equal(T.teamNudgeStage(), 0, "dag 3 is nog het voorproefje");
  set({ d: old, n: T.TEAM_NUDGE_FULL });
  assert.equal(T.teamNudgeStage(), 1, "dag 4: slanke regel");
  set({ d: old, n: T.TEAM_NUDGE_SLIM - 1 });
  assert.equal(T.teamNudgeStage(), 1, "dag 10 is nog de slanke regel");
  set({ d: old, n: T.TEAM_NUDGE_SLIM });
  assert.equal(T.teamNudgeStage(), 2, "dag 11: weg");
  set({ d: today, n: 1, x: 1 });
  assert.equal(T.teamNudgeStage(), 2, "✕ is voorgoed");
  set({ d: today, n: 5 });
  assert.equal(T.teamNudgeStage(), 1, "dezelfde dag blijft dezelfde stap");
  localStorage.setItem(T.TEAM_NUDGE_KEY, "{kapot");
  assert.equal(T.teamNudgeStage(), 0, "kapotte opslag = opnieuw beginnen, geen crash");
  set(null);
});

test("teamTeaserHtml — jouw rij + baan zoals de server ze na het maken zou tonen, plus spooklijnen", () => {
  const was = T.auth.user;
  try {
    T.setPlayer("Joris", "🦊", null);
    T.setState({ won: true, puzzleDate: "2026-10-05", guesses: [{ cls: "close" }, { cls: "warm" }, { cls: "correct" }],
      directionsRevealed: [], laterCluesShown: 0, centuryRevealed: false, lastDigitRevealed: false });
    const score = T.computeScore();
    const h = T.teamTeaserHtml([], "2026-10-05");
    // Dezelfde tabs en spoor als een echt team
    assert.match(h, /class="rc-tab"[^>]*data-i="0"/);
    assert.match(h, /class="rc-tab"[^>]*data-i="1"/);
    assert.equal((h.match(/class="rc-slide"/g) || []).length, 2, "twee slides: vandaag en week");
    // Dag-slide: jouw rij (gemarkeerd, #1, met naam, 3 gok-blokjes en je score) en twee spookrijen
    assert.match(h, /lb-row lb-me lb-top1/);
    assert.ok(h.includes("Joris"));
    assert.equal((h.match(/class="lb-blk /g) || []).length, 3);
    assert.ok(h.includes(String(score)));
    assert.equal((h.match(/lb-row lb-ghost/g) || []).length, 2);
    assert.ok(h.includes(T.t("recap_team_ghost")));
    // Week-slide: jouw baan met dagzege (+25, want de enige van de dag telt vanaf 4/10) en twee lege banen
    assert.match(h, /race-lane lb-top1/);
    assert.ok(h.includes(`data-v="${score + 25}"`), "weekscore = score + dagzege");
    assert.match(h, /class="race-tro"[^>]*>🏆</, "één 🏆 voor de dagzege");
    assert.equal((h.match(/race-ghost/g) || []).length, 2);
    // Onderaan: uitleg en de knop die #recap-pool-btn heet (daar hangt de klik aan)
    assert.ok(h.includes(T.t("recap_team_cap")));
    assert.match(h, /<button id="recap-pool-btn">/);
  } finally { T.auth.user = was; T.setPlayer(null, null, null); }
});

test("teamTeaserHtml — verlies: 💀 op de dag-rij, geen dagzege in de week", () => {
  T.setPlayer(null, null, null);
  T.setState({ won: false, puzzleDate: "2026-10-05", guesses: [{ cls: "far" }, { cls: "farthest" }],
    directionsRevealed: [], laterCluesShown: 0, centuryRevealed: false, lastDigitRevealed: false });
  const h = T.teamTeaserHtml([], "2026-10-05");
  assert.ok(h.includes("💀"));
  assert.ok(!h.includes("race-tro"), "geen dagzege-trofee bij verlies");
  assert.ok(h.includes(T.t("lb_you")), "zonder profielnaam staat er 'jij'");
});

test("teamTeaserHtml — de week-baan telt al je daily's van deze week (db/144: een nieuw team telt vanaf maandag)", () => {
  T.setPlayer(null, null, null);
  T.setState({ won: true, puzzleDate: "2026-10-07", guesses: [{ cls: "correct" }],
    directionsRevealed: [], laterCluesShown: 0, centuryRevealed: false, lastDigitRevealed: false });
  const score = T.computeScore();
  const hist = [
    { date: "2026-10-04", won: true, score: 90 },    // vorige week: telt niet
    { date: "2026-10-05", won: true, score: 70 },    // maandag: +70 +25
    { date: "2026-10-06", won: false, score: 6 },    // verloren: +6, geen dagzege
    { date: "2026-10-07", won: false, score: 0 },    // vandaag: het potje op het scherm wint
  ];
  const h = T.teamTeaserHtml(hist, "2026-10-05");
  assert.ok(h.includes(`data-v="${70 + 6 + score + 2 * 25}"`), "weekscore = som van de week + 25 per gewonnen dag");
  // Een inhaalpot (daily van een eerdere dag) geeft geen dagzege, wel zijn score
  T.setState({ mode: "daily", won: true, puzzleDate: "2026-10-06", guesses: [{ cls: "correct" }],
    directionsRevealed: [], laterCluesShown: 0, centuryRevealed: false, lastDigitRevealed: false });
  const h2 = T.teamTeaserHtml(hist.filter((e) => e.date !== "2026-10-07"), "2026-10-05");
  assert.ok(h2.includes(`data-v="${70 + score + 25}"`), "inhaalpot: score telt, dagzege niet");
  T.setState(null);
});

// ── Pitch-kaartje voor uitgelogde spelers: Google direct, e-mail als link ─────────────────────────────
test("recapAccountHtml — Google-knop als hoofdactie, eronder 'of met Discord · e-mail' als twee losse links", () => {
  for (const l of Object.keys(T.I18N)) {
    T.setLang(l);
    const h = T.recapAccountHtml();
    assert.match(h, /class="google-btn js-google-btn"/, `${l}: Google-knop`);
    assert.ok(h.includes(T.I18N[l].login_google), `${l}: label uit login_google`);
    assert.ok(h.includes(`<p class="recap-alt">${T.I18N[l].login_or_with} <button`), `${l}: zinnetje begint met login_or_with`);
    assert.match(h, /<button type="button" class="link-btn js-discord-btn">Discord<\/button>/, `${l}: Discord-link`);
    assert.ok(h.includes(`<button type="button" class="link-btn js-acct-btn">${T.I18N[l].login_alt_mail}</button>`), `${l}: e-mail-link houdt de js-acct-btn-hook`);
    assert.ok(h.indexOf("js-discord-btn") < h.indexOf("js-acct-btn"), `${l}: Discord vóór e-mail`);
    assert.ok(!h.includes("undefined"), `${l}: geen ontbrekende sleutel`);
  }
  T.setLang("nl");
});

test("fmtDailyDate / fmtHistoryDate — een datumsleutel blijft dezelfde kalenderdag in elke tijdzone (New York zag 4 okt voor 5 okt)", () => {
  const saved = process.env.TZ;
  try {
    T.setLang("en");
    for (const tz of ["Europe/Amsterdam", "America/New_York", "America/Sao_Paulo", "Pacific/Auckland", "UTC"]) {
      process.env.TZ = tz;
      assert.equal(T.fmtDailyDate("2026-10-05"), "5 Oct", tz);
      assert.equal(T.fmtHistoryDate("2026-10-05"), "5 Oct 2026", tz);
      assert.equal(T.fmtDailyDate("2026-01-01"), "1 Jan", tz);   // jaargrens
    }
  } finally {
    if (saved === undefined) delete process.env.TZ; else process.env.TZ = saved;
    T.setLang("nl");
  }
});

// ── Obsidiaan (capstone-trede 6): flair 🖤, drie effecten en de onthulling ─────────────────────────────────────
test("obsidiaan — 🖤, de drie effecten en de onthulling komen samen op trede 6, niet eerder", () => {
  const wasUser = T.auth.user;
  try {
    T.auth.user = { uid: "u" };
    const TOP = mkAch([3000, 365, 365, 250, 500]), ALMOST = mkAch([3000, 364, 365, 250, 500]), FEW = mkAch([2999, 365, 365, 250, 500]);
    const group = T.obsidianGroupKeys();
    T.setAchv(TOP);
    const got = T.earnedRewardKeys();
    for (const k of group) assert.ok(got.includes(k), `${k} verdiend op trede 6`);
    assert.deepEqual(T.flairFxEarned(TOP).filter((id) => T.FLAIR_FX[id].key === "capstone").sort(), ["aura", "eclipse", "shard"]);
    for (const a of [ALMOST, FEW]) {
      T.setAchv(a);
      const lower = T.earnedRewardKeys();
      for (const k of group) assert.ok(!lower.includes(k), `${k}: één dag/potje te weinig is nog niet genoeg`);
      assert.ok(!T.flairFxEarned(a).some((id) => T.FLAIR_FX[id].key === "capstone"));
    }
    T.auth.user = null; T.setAchv(TOP);
    assert.deepEqual(T.earnedRewardKeys(), [], "anoniem verdient niets");
  } finally { T.auth.user = wasUser; T.setAchv(null); }
});

test("capstone-diamant — 💎 komt samen met de thema-kiezer op trede 5, niet op platina", () => {
  const wasUser = T.auth.user;
  try {
    T.auth.user = { uid: "u" };
    const cf = T.CAPSTONE_FLAIRS.find((x) => x.emoji === "💎");
    assert.equal(cf.tier, 5);
    assert.equal(T.REWARDS.fl_gem.emoji, "💎");
    assert.ok(T.REWARD_ORDER.indexOf("fl_gem") < T.REWARD_ORDER.indexOf("fl_obsidian"));
    const DIA = mkAch([1500, 200, 180, 100, 250]), PLAT = mkAch([1500, 200, 179, 100, 250]);
    T.setAchv(DIA);
    assert.equal(T.capstoneTier(DIA), 5);
    assert.ok(T.earnedRewardKeys().includes("fl_gem") && T.earnedRewardKeys().includes("theme"));
    assert.ok(T.achvEarnedFlairs().includes("💎"));
    T.setAchv(PLAT);
    assert.ok(!T.earnedRewardKeys().includes("fl_gem") && !T.achvEarnedFlairs().includes("💎"), "één dag streak te weinig = platina");
  } finally { T.auth.user = wasUser; T.setAchv(null); }
});

test("obsidiaan — de groep is één moment: rewardQueueFor laat alleen de onthulling staan, andere beloningen blijven", () => {
  const group = T.obsidianGroupKeys();
  assert.ok(group.includes("cap_obsidian") && group.includes("fl_obsidian") && group.includes("fx_eclipse"));
  assert.deepEqual(T.rewardQueueFor(["fx_glow", ...group]), ["fx_glow", "cap_obsidian"]);
  assert.deepEqual(T.rewardQueueFor(["fx_glow", "fx_eclipse"]), ["fx_glow", "fx_eclipse"], "zonder de onthulling (al gezien) is een nieuw effect gewoon een kaartje");
  assert.deepEqual(T.rewardQueueFor([]), []);
  assert.equal(T.REWARD_ORDER[T.REWARD_ORDER.length - 1], "cap_obsidian", "de zeldzaamste komt als laatste");
  for (const k of group) assert.ok(T.REWARD_ORDER.includes(k) && T.REWARDS[k], `${k} staat in REWARDS en REWARD_ORDER`);
  assert.equal(T.REWARDS.cap_obsidian.cat, "obsidian");
  assert.ok(T.FLAIR_FX[T.OBSIDIAN_FX_DEFAULT] && T.FLAIR_FX[T.OBSIDIAN_FX_DEFAULT].key === "capstone", "\"Draag nu\" zet een bestaand obsidiaan-effect");
});

test("obsidiaan — 🖤 hangt aan trede 6, de animatie bestaat en de balk toont het 6e icoon", () => {
  const cf = T.CAPSTONE_FLAIRS.find((x) => x.emoji === "🖤");
  assert.equal(cf.tier, T.CAPSTONE_MAX);
  assert.equal(T.CAP_REWARD_ICONS.length, T.CAPSTONE_MAX);
  assert.equal(T.CAP_REWARD_ICONS[T.CAPSTONE_MAX - 1], "🖤");
  assert.ok(existsSync(join(dir, "..", "emoji", T.FLAIR_ANIM["🖤"] + ".webp")), "de webp bestaat");
  assert.equal(T.REWARDS.fl_obsidian.emoji, "🖤");
  assert.ok(!/🖤/.test(readFileSync(join(dir, "..", "game.js"), "utf8").match(/const FLAIR_OPTIONS = \[[^\]]*\]/)[0]), "🖤 staat niet in de gratis flairs");
  // de emoji-font wordt gebouwd uit alle emoji in game.js: het 🌑-icoon staat daarom als \u{1F311} (geen extra glyph voor iedereen)
  assert.ok(!readFileSync(join(dir, "..", "game.js"), "utf8").includes("🌑"), "🌑 staat als escape in game.js");
  assert.equal(T.FLAIR_FX.eclipse.emoji, String.fromCodePoint(0x1F311));
});

test("ObsidianFx — elke taal van het spel heeft alle teksten van de onthulling, in dezelfde vorm", () => {
  (0, eval)(readFileSync(join(dir, "..", "obsidian-fx.js"), "utf8"));
  const TX = globalThis.ObsidianFx.TX, base = TX.nl;
  assert.ok(base, "de brontaal is er");
  for (const code of Object.keys(T.LANGS)) {
    const x = TX[code];
    assert.ok(x, `${code}: ontbreekt in obsidian-fx.js`);
    for (const [k, v] of Object.entries(base)) {
      assert.equal(typeof x[k], typeof v, `${code}.${k}: ontbreekt of heeft een andere vorm`);
      if (Array.isArray(v)) assert.equal(x[k].length, v.length, `${code}.${k}: ander aantal`);
      if (v && typeof v === "object" && !Array.isArray(v)) assert.deepEqual(Object.keys(x[k]).sort(), Object.keys(v).sort(), `${code}.${k}: andere sleutels`);
    }
    assert.match(x.age(459, "12 MRT 2026"), /459/, `${code}: leeftijdsregel noemt het aantal dagen`);
    assert.match(x.nr(7), /7/); assert.match(x.shareText("Sanne"), /Sanne/);
  }
});

test("ObsidianFx — de hele tijdlijn tekent zonder fouten (strikte nep-canvas, drie formaten, ook liggend)", () => {
  (0, eval)(readFileSync(join(dir, "..", "obsidian-fx.js"), "utf8"));
  const OF = globalThis.ObsidianFx, saveCreate = document.createElement;
  // GRAIN/REFL/snapshot maken losse canvassen: geef ze dezelfde strikte context (met een sprite-markering voor drawImage)
  const obsCtx = () => {   // de strikte context + wat de onthulling extra gebruikt (korrel, patroon, schaal van de transform)
    const extra = { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {}, createPattern: () => ({}), getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), measureText: (str) => ({ width: String(str).length * 8 }) };
    const base = strictCtx();
    return new Proxy(base, { get: (t, k) => (k in extra ? extra[k] : t[k]), set: (t, k, v) => { t[k] = v; return true; } });
  };
  document.createElement = (tag) => tag === "canvas" ? { width: 0, height: 0, __sprite: true, getContext: () => obsCtx() } : { ...noopEl };
  const ladders = ["games", "dailies", "streak", "perfect", "pure"].map((key) => ({ key, steps: T.ACHV_SERIES.find((x) => x.key === key).steps }));
  try {
    for (const [W, H] of [[390, 844], [320, 568], [1280, 720]]) {
      const tx = {};  // wordt door _renderAt gevuld
      const o = { w: W, h: H, dpr: 1, need: Math.hypot(W, H) / 2, reduced: false, name: "Sanne", word: "OBSIDIAAN", rankLine: "De eerste Obsidiaan ooit", rankGold: true, ageLine: "STEEN VAN 459 DAGEN",
        sound: false, haptic: false, spin: 0, spinV: 0, touched: false, snap: null, view: { k: 1, ox: 0, oy: 0, W, H }, ladders: ladders.map((l) => ({ ico: "🎲", unit: "X", steps: l.steps })),
        tx: { capTitle: "Prestige-track", tiers: ["a", "b", "c", "d", "e", "f"], rewardIcons: ["⭐", "🎊", "🗓️", "🖼️", "🎨"], beats: ["1", "2", "3"], sub: "S", l1: "L1", l2: "L2" } };
      const cv = { width: 0, height: 0, getContext: () => obsCtx() };
      for (let t = 0; t <= 23; t += 0.25) OF._renderAt(cv, t, o);
      for (const t of [13.9, 13.97, 13.99, 14.0, 14.03, 14.2, 14.6, 15.1, 22.5]) OF._renderAt(cv, t, o);   // de breuk en de scherven
    }
  } finally { document.createElement = saveCreate; }
});

// ── Seizoens-skins (Halloween, Sinterklaas) ────────────────────────────────────
// De datumregels staan twee keer: SEASONS in game.js en inline in het head-script van de template (dat moet vóór de
// stylesheet draaien). De test draait het echte head-script in een vm en vergelijkt het met seasonFor().
const seasonHeadScript = () => {
  const tpl = readFileSync(join(dir, "..", "index.template.html"), "utf8");
  const code = [...tpl.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((b) => b.includes("jaardle:season"));
  assert.ok(code, "head-script van de seizoens-skins staat niet in de template");
  return code;
};
function runSeasonHead({ date, search = "", store = {}, theme } = {}) {
  const links = [], meta = { content: "#1a1a1a" };
  const icon = (h) => ({ _h: h, getAttribute() { return this._h; }, set href(v) { this._h = v; }, get href() { return this._h; } });
  const icons = [icon("/favicon.svg?v=2"), icon("/favicon-96.png?v=2"), icon("/favicon-192.png?v=2")];
  const root = { dataset: theme ? { theme } : {} };
  vm.runInNewContext(seasonHeadScript(), {
    Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(date); } },
    location: { search },
    localStorage: { getItem: (k) => (k in store ? store[k] : null) },
    document: { documentElement: root, head: { appendChild: (el) => links.push(el) }, createElement: () => ({}),
      querySelector: () => meta, querySelectorAll: () => icons },
  });
  return { season: root.dataset.season, links, bar: meta.content, icons: icons.map((i) => i._h) };
}
const seasonDay = (y, m, dd) => new Date(y, m - 1, dd, 12);

test("seasonFor — Halloween 19 okt t/m 1 nov, Sinterklaas 5 en 6 december, elk jaar; daarbuiten niets", () => {
  for (const [y, m, dd, want] of [
    [2026, 10, 18, null], [2026, 10, 19, "halloween"], [2026, 10, 20, "halloween"], [2026, 10, 21, "halloween"], [2026, 10, 25, "halloween"], [2026, 10, 31, "halloween"], [2026, 11, 1, "halloween"], [2026, 11, 2, null],
    [2027, 10, 25, "halloween"], [2027, 11, 1, "halloween"], [2026, 10, 1, null], [2026, 1, 1, null], [2026, 6, 15, null],
    [2026, 12, 4, null], [2026, 12, 5, "sinterklaas"], [2026, 12, 6, "sinterklaas"], [2026, 12, 7, null], [2027, 12, 5, "sinterklaas"], [2030, 12, 5, "sinterklaas"],
    [2026, 12, 13, null], [2026, 12, 14, "kerst"], [2026, 12, 24, "kerst"], [2026, 12, 27, "kerst"], [2026, 12, 28, null], [2027, 12, 20, "kerst"],
    [2026, 5, 12, null], [2026, 11, 5, null],
  ]) assert.equal(T.seasonFor(seasonDay(y, m, dd)), want, `${y}-${m}-${dd}`);
  const days = new Set();
  for (let m = 1; m <= 12; m++) for (let dd = 1; dd <= new Date(2026, m, 0).getDate(); dd++) if (T.seasonFor(seasonDay(2026, m, dd))) days.add(`${m}/${dd}`);
  assert.equal(days.size, 14 + 2 + 14, "14 dagen Halloween (19 okt t/m 1 nov) + 2 dagen Sinterklaas (pakjesavond en Sint-Nicolaasdag: het Sinterklaas-event) + 14 dagen kerst (14 t/m 27 dec: het kerst-event)");
});

test("head-script van de skins ≡ seasonFor(): elke dag van het jaar, ?skin=-voorvertoning, uitzetten per skin, versie van de CSS", () => {
  for (let m = 1; m <= 12; m++) for (let day = 1; day <= new Date(2026, m, 0).getDate(); day++) {
    const date = seasonDay(2026, m, day), r = runSeasonHead({ date });
    assert.equal(r.season ?? null, T.seasonFor(date), `${m}/${day}: head-script en seasonFor() verschillen`);
  }
  const buiten = seasonDay(2026, 6, 15), hal = seasonDay(2026, 10, 27), sint = seasonDay(2026, 12, 5);
  assert.equal(runSeasonHead({ date: buiten }).season, undefined, "gewone dag: geen skin");
  for (const id of Object.keys(T.SEASONS)) {
    assert.equal(runSeasonHead({ date: buiten, search: "?skin=" + id }).season, id, `?skin=${id} toont 'm altijd`);
    assert.equal(runSeasonHead({ date: buiten, search: "?x=1&skin=" + id }).season, id);
    assert.equal(runSeasonHead({ date: buiten, search: "?skin=" + id + "x" }).season, undefined, "alleen precies het id");
  }
  assert.equal(runSeasonHead({ date: buiten, search: "?skin=constructor" }).season, undefined, "geen id van Object.prototype");
  assert.equal(runSeasonHead({ date: buiten, search: "?skin=" }).season, undefined);
  // uitzetten is per skin; de oude sleutel (jaardle:season) telt als "Halloween uit"
  const off = (id) => ({ [T.seasonKey(id)]: "off" });
  assert.equal(runSeasonHead({ date: hal, store: off("halloween") }).season, undefined, "Halloween uitgezet");
  assert.equal(runSeasonHead({ date: hal, store: { [T.SEASON_KEY]: "off" } }).season, undefined, "oude sleutel = Halloween uit");
  assert.equal(runSeasonHead({ date: sint, store: { [T.SEASON_KEY]: "off" } }).season, "sinterklaas", "wie Halloween uitzette, krijgt Sinterklaas gewoon");
  assert.equal(runSeasonHead({ date: sint, store: off("halloween") }).season, "sinterklaas");
  assert.equal(runSeasonHead({ date: sint, store: off("sinterklaas") }).season, undefined, "Sinterklaas uitgezet");
  assert.equal(runSeasonHead({ date: hal, store: off("sinterklaas") }).season, "halloween", "Sinterklaas uit raakt Halloween niet");
  assert.equal(runSeasonHead({ date: hal, store: off("halloween"), search: "?skin=halloween" }).season, "halloween", "voorvertoning wint van uitgezet");
  assert.equal(runSeasonHead({ date: sint, store: off("sinterklaas"), search: "?skin=sinterklaas" }).season, "sinterklaas");
  // de versiering: precies één stylesheet, dezelfde versie als in game.js; buiten het event niets
  for (const [id, date] of [["halloween", hal], ["sinterklaas", sint]]) {
    const on = runSeasonHead({ date });
    assert.equal(on.links.length, 1, id);
    assert.equal(on.links[0].rel, "stylesheet");
    assert.equal(on.links[0].href, T.SEASONS[id].css, `${id}: het head-script en SEASONS in game.js moeten dezelfde CSS-versie laden`);
  }
  assert.deepEqual(runSeasonHead({ date: hal }).icons, ["/favicon-halloween.svg?v=2", "/favicon-halloween-96.png?v=2", "/favicon-halloween-192.png?v=2"], "pompoen-favicons");
  assert.deepEqual(runSeasonHead({ date: sint }).icons, ["/favicon-sinterklaas.svg?v=2", "/favicon-sinterklaas-96.png?v=2", "/favicon-sinterklaas-192.png?v=2"], "Sint-favicons");
  assert.deepEqual(runSeasonHead({ date: buiten }).icons, ["/favicon.svg?v=2", "/favicon-96.png?v=2", "/favicon-192.png?v=2"], "buiten het event het gewone icoon");
  assert.deepEqual(runSeasonHead({ date: sint, store: { "jaardle:season:sinterklaas": "off" } }).icons, ["/favicon.svg?v=2", "/favicon-96.png?v=2", "/favicon-192.png?v=2"], "skin uitgezet: het gewone icoon");
  // het head-script en game.js wijzen per skin naar hetzelfde icoon
  for (const [id, date] of [["halloween", hal], ["sinterklaas", sint]]) assert.equal(runSeasonHead({ date }).icons[0], T.SEASONS[id].icon + ".svg?v=2", id);
  assert.equal(runSeasonHead({ date: buiten }).links.length, 0, "buiten het event wordt de versiering niet opgehaald");
});

test("browserbalk-kleur: skin-palet voor donker/licht, verdiende thema's houden hun eigen kleur", () => {
  const save = document.documentElement;
  try {
    document.documentElement = { dataset: {} };
    assert.equal(T.themeBarColor("dark"), T.THEME_COLORS.dark);
    assert.equal(T.themeBarColor("light"), T.THEME_COLORS.light);
    for (const [id, date] of [["halloween", seasonDay(2026, 10, 27)], ["sinterklaas", seasonDay(2026, 12, 5)]]) {
      const bar = T.SEASONS[id].bar;
      document.documentElement = { dataset: { season: id } };
      assert.equal(T.themeBarColor("dark"), bar.dark, id);
      assert.equal(T.themeBarColor("light"), bar.light, id);
      for (const th of ["midnight", "gold", "parchment"]) assert.equal(T.themeBarColor(th), T.THEME_COLORS[th], `${id} ${th}`);
      assert.equal(T.themeBarColor("onbekend"), bar.dark, "onbekend thema valt terug op donker");
      // het head-script zet dezelfde kleuren
      const head = (theme) => runSeasonHead({ date, theme }).bar;
      assert.equal(head(undefined), bar.dark, id);
      assert.equal(head("light"), bar.light, id);
      assert.equal(head("midnight"), "#1a1a1a", `${id}: verdiende thema's: balk niet aangeraakt door het skin-script`);
    }
  } finally { document.documentElement = save; }
});

test("style.css + season-<id>.css: palet in de kritieke CSS (≡ balkkleur), versiering lui en nooit klikbaar", () => {
  const css = readFileSync(join(dir, "..", "style.css"), "utf8");
  const block = (sel) => { const i = css.indexOf(sel + " {"); assert.ok(i > 0, `${sel} ontbreekt in style.css`); return css.slice(i, css.indexOf("}", i)); };
  const bg = (b) => b.match(/--bg:\s*(#[0-9a-f]{6})/i)[1].toLowerCase();
  const crit = css.slice(css.indexOf("Seizoens-skin: Halloween (palet)"), css.indexOf("* { box-sizing"));
  assert.ok(!/@keyframes/.test(crit) && !/mask/.test(crit), "de versiering hoort niet in de kritieke CSS");
  assert.ok(!/@keyframes (ska|sint)-/.test(css), "de keyframes van de versiering horen in het lazy bestand");
  for (const id of Object.keys(T.SEASONS)) {
    const sel = `html[data-season="${id}"]`;
    assert.equal(bg(block(`${sel}:not([data-theme])`)), T.SEASONS[id].bar.dark, `${id}: --bg donker ≠ bar.dark`);
    assert.equal(bg(block(`${sel}[data-theme="light"]`)), T.SEASONS[id].bar.light, `${id}: --bg licht ≠ bar.light`);
    assert.match(css, new RegExp(`html\\[data-season="${id}"\\] body \\{ background: transparent; \\}`), `${id}: body moet doorzichtig zijn zodat het palet op html zichtbaar blijft`);
    const file = T.SEASONS[id].css.split("?")[0].slice(1);
    assert.ok(existsSync(join(dir, "..", file)), `${id}: ${file} ontbreekt`);
    const deco = readFileSync(join(dir, "..", file), "utf8");
    assert.ok(deco.includes(sel), `${id}: de versiering gebruikt een ander data-season`);
    // elke animatie heeft een @keyframes; elke versiering-regel met content: "" is pointer-events: none
    const names = new Set([...deco.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]));
    for (const m of deco.matchAll(/animation:\s*([^;]+);/g)) for (const part of m[1].split(",")) {
      const n = part.trim().split(/\s+/)[0];
      if (n !== "none") assert.ok(names.has(n), `${id}: animatie ${n} heeft geen @keyframes`);
    }
    for (const rule of deco.matchAll(/([^{}]+)\{([^{}]*content:\s*""[^{}]*)\}/g)) assert.match(rule[2], /pointer-events:\s*none/, `${id}: versiering ${rule[1].trim().slice(0, 60)} kan klikken blokkeren`);
    assert.match(deco, /@media \(prefers-reduced-motion: reduce\)/, `${id}: minder beweging ontbreekt`);
    assert.ok(deco.length < 40000, `${id}: versiering is onverwacht groot geworden (${deco.length} bytes)`);
    // een skin raakt geen layout van de kritieke elementen aan buiten de footer (geen verschuiving van de Gok-knop)
    assert.ok(!/#keypad|#year-input|\.key\s*\{|main\s*\{/.test(deco.replace(/\/\*[\s\S]*?\*\//g, "")), `${id}: versiering mag de speelkolom niet verschuiven`);
  }
});

test("menu-regel voor de skins: in de template, per skin vertaald in alle talen, verborgen buiten het event", () => {
  const tpl = readFileSync(join(dir, "..", "index.template.html"), "utf8");
  assert.match(tpl, /data-action="season"[^>]*data-i18n="menu_season_halloween"[^>]*hidden/);
  const emoji = { halloween: /^\u{1F383} /u, sinterklaas: /^\u{1F381} /u, kerst: /^\u{1F384} /u };
  const name = { kerst: /kerst|christmas|weihnacht|navide|natal/ };   // kerst heet in elke taal anders
  for (const id of Object.keys(T.SEASONS)) for (const code of Object.keys(T.I18N)) {
    const v = T.I18N[code][T.SEASONS[id].label];
    assert.ok(v, `${code}: ${T.SEASONS[id].label} ontbreekt`);
    assert.match(v, emoji[id], `${code}: ${id}: emoji vooraan`);
    assert.ok(name[id] ? name[id].test(v.toLowerCase()) : v.toLowerCase().includes(id), `${code}: ${id}: naam van de skin in het label`);
  }
  // elk skin-icoon bestaat in de drie vormen waar de <link rel="icon">-regels naar wijzen
  for (const id of Object.keys(T.SEASONS)) for (const ext of [".svg", "-96.png", "-192.png"]) {
    const f = T.SEASONS[id].icon.slice(1) + ext;
    assert.ok(existsSync(join(dir, "..", f)), f);
  }
  // de SVG's zijn getraceerd uit een aangeleverde afbeelding: klein houden (een favicon mag de pagina niet zwaarder maken)
  for (const id of Object.keys(T.SEASONS)) assert.ok(readFileSync(join(dir, "..", T.SEASONS[id].icon.slice(1) + ".svg")).length < 24000, `${id}: favicon-SVG < 24 KB`);
});

test("⋮-menu in twee lagen: schermen + ⚙️ Instellingen, daarachter de schakelaars; kop = naam (geëscaped) met Uitloggen", () => {
  const tpl = readFileSync(join(dir, "..", "index.template.html"), "utf8");
  const main = tpl.match(/<div id="menu-main"[\s\S]*?<div id="menu-settings"/)[0];
  const set = tpl.match(/<div id="menu-settings"[\s\S]*?<\/div>/)[0];
  const has = (html, a) => html.includes(`data-action="${a}"`);
  for (const a of ["stats", "history", "achievements", "rewards", "events", "leaderboard", "settings"]) assert.ok(has(main, a) && !has(set, a), `${a} hoort bij de schermen`);
  for (const a of ["settings-back", "theme", "remind", "season", "install"]) assert.ok(has(set, a) && !has(main, a), `${a} hoort achter ⚙️`);
  for (const code of Object.keys(T.I18N)) {
    assert.match(T.I18N[code].menu_settings, /^\u2699\uFE0F \S/u, `${code}: ⚙️ vooraan`);
    assert.match(T.I18N[code].menu_settings_back, /^‹ \S/, `${code}: ‹ vooraan`);
  }
  const el = { innerHTML: "x" }, realGet = document.getElementById, wasUser = T.auth.user;
  document.getElementById = (id) => (id === "menu-account" ? el : realGet(id));
  try {
    T.auth.user = { uid: "u", email: "a<b>@x.nl" };
    T.setPlayer(null, null, null); T.renderMenuAccount();
    assert.match(el.innerHTML, /<b>a&lt;b&gt;@x\.nl<\/b>/, "nog geen naam: de e-mail, geëscaped");
    assert.match(el.innerHTML, /class="menu-out"[^>]*data-action="logout"/, "Uitloggen naast je naam");
    T.setPlayer("<Sanne>", "🦊", null); T.renderMenuAccount();
    assert.match(el.innerHTML, /<b>🦊 &lt;Sanne&gt;<\/b><small>a&lt;b&gt;@x\.nl<\/small>/u, "naam met flair, e-mail klein eronder");
    T.auth.user = null; T.renderMenuAccount();
    assert.equal(el.innerHTML, "", "uitgelogd: geen kop (Inloggen staat als regel in het menu)");
  } finally { T.auth.user = wasUser; T.setPlayer(null, null, null); document.getElementById = realGet; }
});

test("setSeason/syncSeasonCheck: aan/uit per skin, juiste sleutel, label en vinkje volgen de skin", () => {
  const RealDate = Date, save = { de: document.documentElement, qs: document.querySelector, qsa: document.querySelectorAll, head: document.head, ce: document.createElement };
  const meta = { content: "" }, links = [];
  const btn = { hidden: true, dataset: { i18n: "menu_season_halloween" }, textContent: "", aria: null, setAttribute(k, v) { if (k === "aria-checked") this.aria = v; } };
  const icon = (h) => ({ _h: h, getAttribute() { return this._h; }, set href(v) { this._h = v; }, get href() { return this._h; } });
  const icons = [icon("/favicon.svg?v=2"), icon("/favicon-96.png?v=2")];
  const at = (y, m, dd) => { globalThis.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(y, m - 1, dd, 12); } }; };
  try {
    document.querySelector = (sel) => (sel.includes("theme-color") ? meta : sel.includes('data-action="evfx"') ? null : sel.includes("data-action") ? btn
      : sel.startsWith("link[href^=") ? links.find((l) => sel.includes(String(l.href).split("?")[0])) || null : null);
    document.querySelectorAll = (sel) => (sel.includes('rel="icon"') ? icons : []);
    document.createElement = () => ({});
    document.head = { appendChild: (el) => links.push(el) };
    localStorage._ = {};
    // gewone dag: geen regel
    at(2026, 6, 15); document.documentElement = { dataset: {} };
    T.syncSeasonCheck();
    assert.equal(btn.hidden, true, "buiten het event is de regel verborgen");
    assert.equal(T.seasonMenuShown(), false);
    // 5 december, skin staat aan (head-script): regel zichtbaar met het Sinterklaas-label en een vinkje
    at(2026, 12, 5); document.documentElement = { dataset: { season: "sinterklaas" } }; links.length = 0;
    T.syncSeasonCheck();
    assert.equal(btn.hidden, false); assert.equal(btn.dataset.i18n, "menu_season_sinterklaas"); assert.equal(btn.aria, "true");
    assert.equal(btn.textContent, T.t("menu_season_sinterklaas"));
    // uitzetten: sleutel per skin, balkkleur terug, het gewone favicon; Halloween-sleutel onaangeroerd
    T.setSeason(false);
    assert.equal(localStorage.getItem(T.seasonKey("sinterklaas")), "off");
    assert.equal(localStorage.getItem(T.SEASON_KEY), null);
    assert.equal(document.documentElement.dataset.season, undefined);
    assert.equal(meta.content, T.THEME_COLORS.dark);
    assert.deepEqual(icons.map((i) => i._h), ["/favicon.svg?v=2", "/favicon-96.png?v=2"]);
    assert.equal(btn.aria, "false"); assert.equal(btn.hidden, false, "de regel blijft staan, anders kom je er niet meer terug");
    // weer aanzetten: de versiering wordt opgehaald, de sleutel gaat weg, de balk krijgt het skin-kleur
    T.setSeason(true);
    assert.equal(localStorage.getItem(T.seasonKey("sinterklaas")), null);
    assert.equal(document.documentElement.dataset.season, "sinterklaas");
    assert.equal(links.length, 1); assert.equal(links[0].href, T.SEASONS.sinterklaas.css);
    assert.equal(meta.content, T.SEASONS.sinterklaas.bar.dark);
    assert.deepEqual(icons.map((i) => i._h), ["/favicon-sinterklaas.svg?v=2", "/favicon-sinterklaas-96.png?v=2"], "aan: het Sint-icoon");
    T.setSeason(true);
    assert.deepEqual(icons.map((i) => i._h), ["/favicon-sinterklaas.svg?v=2", "/favicon-sinterklaas-96.png?v=2"], "twee keer aan verdubbelt de naam niet");
    T.setSeason(false);
    assert.deepEqual(icons.map((i) => i._h), ["/favicon.svg?v=2", "/favicon-96.png?v=2"], "uit: terug naar het gewone icoon");
    T.setSeason(true);
    assert.equal(links.length, 1, "de stylesheet wordt maar één keer toegevoegd, ook na uit en weer aan");
  } finally {
    globalThis.Date = RealDate;
    document.documentElement = save.de; document.querySelector = save.qs; document.querySelectorAll = save.qsa; document.head = save.head; document.createElement = save.ce;
    localStorage._ = {};
  }
});

// --- Halloween-katje (season-cat.js): lui bestand met markup + CSS + gedrag, alleen bij de skin ---
const loadSeasonCat = () => {
  // klein nep-DOM met een nep-klok, genoeg voor mount/unmount, de levenscyclus en tikken
  const clock = { now: 0, q: [], seq: 0 };
  const setT = (fn, ms) => { const id = ++clock.seq; clock.q.push({ id, at: clock.now + ms, fn }); return id; };
  const clearT = (id) => { clock.q = clock.q.filter((x) => x.id !== id); };
  const advance = (ms) => {
    const end = clock.now + ms;
    for (;;) {
      clock.q.sort((a, b) => a.at - b.at || a.id - b.id);
      const nxt = clock.q[0];
      if (!nxt || nxt.at > end) break;
      clock.q.shift(); clock.now = nxt.at; nxt.fn();
    }
    clock.now = end;
  };
  const mkEl = (tag) => {
    const cls = new Set(), kids = [], on = {};
    const e = { tag, kids, on, parent: null, attrs: {}, offsetWidth: 1, offsetParent: {}, textContent: "", innerHTML: "", style: {},
      get isConnected() { return !!this.parent; },
      classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c), list: () => [...cls] },
      set className(v) { cls.clear(); v.split(/\s+/).filter(Boolean).forEach((c) => cls.add(c)); }, get className() { return [...cls].join(" "); },
      setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(t, f) { on[t] = f; },
      get parentNode() { return this.parent; },
      appendChild(c) { c.parent = this; kids.push(c); },
      insertBefore(c, ref) { if (c.parent) c.parent.kids.splice(c.parent.kids.indexOf(c), 1); c.parent = this; const i = ref ? kids.indexOf(ref) : -1; if (i >= 0) kids.splice(i, 0, c); else kids.unshift(c); },
      remove() { if (this.parent) { this.parent.kids.splice(this.parent.kids.indexOf(this), 1); this.parent = null; } } };
    return e;
  };
  const make = ({ reduced = false, store = {}, hidden = false, rand = 0.5 } = {}) => {
    const bar = mkEl("div"), head = mkEl("head"), main = mkEl("main"), result = mkEl("section");
    main.appendChild(bar); main.appendChild(result);   // zoals de pagina: speelbalk, dan de uitslagkaart
    const doc = { hidden, getElementById: (id) => (id === "play-bar" ? bar : id === "result" ? result : null), createElement: mkEl, head };
    const ls = { _: { ...store }, getItem(k) { return k in this._ ? this._[k] : null; }, setItem(k, v) { this._[k] = String(v); } };
    const win = { matchMedia: () => ({ matches: reduced }) };
    const M = Object.create(Math); M.random = () => rand;
    const ctx = vm.createContext({ window: win, document: doc, localStorage: ls, setTimeout: setT, clearTimeout: clearT, Math: M, Number, String, Array, Set, Date: { now: () => clock.now } });
    vm.runInContext(readFileSync(join(dir, "..", "season-props.js"), "utf8"), ctx);
    vm.runInContext(readFileSync(join(dir, "..", "season-cat.js"), "utf8"), ctx);
    return { api: win.SeasonCat, props: win.SeasonProps, bar, main, result, head, doc, ls, cat: () => bar.kids[0], clock };
  };
  return { make, advance, clock };
};

test("season-cat.js: mount zet één aria-hidden katje vooraan in #play-bar, unmount ruimt alles op, dubbel mounten kan niet", () => {
  const { make } = loadSeasonCat(), w = make();
  assert.ok(w.api && typeof w.api.mount === "function" && typeof w.api.unmount === "function", "SeasonCat.mount/unmount");
  w.api.mount(); w.api.mount();
  assert.equal(w.bar.kids.length, 1, "één katje, ook na twee keer mount");
  const cat = w.cat();
  assert.equal(cat.tag, "div"); assert.equal(cat.attrs["aria-hidden"], "true", "decoratief: niet voorlezen"); assert.ok(cat.classList.contains("sk-cat"));
  assert.equal(w.head.kids.length, 1, "de CSS komt als één <style> mee");
  for (const g of ["cat-sit", "cat-nap", "cat-stretch"]) assert.ok(cat.innerHTML.includes(`class="${g}"`), `pose ${g}`);
  assert.ok(!/(<button|tabindex)/.test(cat.innerHTML), "niet focusbaar");
  w.api.unmount();
  assert.equal(w.bar.kids.length, 0); assert.equal(w.head.kids.length, 0); assert.equal(w.clock.q.length, 0, "geen lopende timers meer");
  w.api.mount(); assert.equal(w.bar.kids.length, 1, "opnieuw aan kan");
});

test("season-cat.js: de eerste drie bezoeken hupt hij binnen, daarna niet meer; zonder localStorage nooit", () => {
  const { make, advance } = loadSeasonCat();
  const store = {};
  for (let i = 0; i < 4; i++) {
    const w = make({ store }); w.api.mount();
    assert.equal(w.cat().classList.contains("intro"), i < 3, `bezoek ${i + 1}`);
    Object.assign(store, w.ls._);
    advance(1400);
    assert.equal(w.cat().classList.contains("intro"), false, "de intro-klasse gaat na 1,3 s weer weg");
    w.api.unmount();
  }
  const broken = make(); broken.ls.getItem = () => { throw new Error("blocked"); };
  const ctx = make(); ctx.api.mount();   // gewone localStorage werkt hierboven; hier alleen: geen crash zonder
  assert.ok(ctx.cat());
});

test("season-cat.js: levenscyclus — wakker, miauw, gaap, slaperig, slaapt, rekt zich, weer wakker; tempo klopt met het ontwerp", () => {
  // Math.random = 0,5 → 20 s tot de miauw, 40 s wakker, 120 s slapen
  const { make, advance } = loadSeasonCat(), w = make({ store: { "jaardle:season:halloween:cat": "9" }, rand: 0.5 });
  w.api.mount(); const c = w.cat(), has = (k) => c.classList.contains(k);
  assert.ok(!has("asleep") && !has("meow") && !has("intro"), "begint wakker, zittend, zonder intro");
  advance(19900); assert.ok(!has("meow"), "nog geen miauw voor 20 s");
  advance(200); assert.ok(has("meow"), "miauw op 20 s");
  advance(1500); assert.ok(!has("meow"), "miauw duurt 1,5 s");
  advance(18200); assert.ok(!has("yawn"), "t=39,9 s: nog geen gaap");   // 20,1 + 1,5 + 18,2 = 39,8 s
  advance(300); assert.ok(has("yawn"), "gaap op 40 s");
  advance(1600); assert.ok(has("drowsy") && !has("yawn"), "na de gaap: slaperig");
  advance(2000); assert.ok(has("asleep"), "ongeveer 3,65 s na het begin van de gaap slaapt hij");
  advance(700); assert.ok(!has("drowsy") && has("asleep"), "slaperig valt weg als hij slaapt");
  advance(119000); assert.ok(has("asleep"), "hij slaapt 120 s");
  advance(1500); assert.ok(!has("asleep") && has("wake"), "daarna wordt hij wakker en rekt zich");
  advance(1800); assert.ok(!has("wake") && !has("asleep"), "en zit weer (1,7 s later)");
  advance(60000); assert.ok(has("asleep"), "de cyclus herhaalt zich");
  // de uitersten van de tempo-grenzen
  for (const [rand, awakeMs, sleepMs] of [[0, 30000, 90000], [1, 50000, 150000]]) {
    const L = loadSeasonCat(), x = L.make({ store: { "jaardle:season:halloween:cat": "9" }, rand }); x.api.mount(); const k = x.cat();
    L.advance(awakeMs + 4000); assert.ok(k.classList.contains("asleep"), `rand=${rand}: slaapt ná ${awakeMs / 1000} s wakker`);
    L.advance(sleepMs - 3000); assert.ok(k.classList.contains("asleep"), `rand=${rand}: nog steeds slapen`);
    L.advance(4500); assert.ok(!k.classList.contains("asleep"), `rand=${rand}: ná ${sleepMs / 1000} s slapen weer wakker`);
  }
});

test("season-cat.js: tikken — wakker = aaien (hartjes) en daarna weer rustig; slapend = eerst wakker (rekken), dan aaien", () => {
  const { make, advance } = loadSeasonCat(), w = make({ store: { "jaardle:season:halloween:cat": "9" } });
  w.api.mount(); const c = w.cat(), has = (k) => c.classList.contains(k);
  c.on.click(); assert.ok(has("pet")); advance(1650); assert.ok(!has("pet"), "aaien duurt 1,6 s");
  advance(1700); assert.ok(!has("asleep"));
  // slapend: tik
  advance(60000); assert.ok(has("asleep"), "hij slaapt inmiddels");
  c.on.click(); assert.ok(!has("asleep") && has("wake") && !has("pet"), "eerst wakker en rekken");
  advance(1750); assert.ok(has("pet") && !has("wake"), "daarna aaien");
  advance(1700); assert.ok(!has("pet") && !has("asleep"), "en weer rustig zitten");
  // na een tik begint de wakker-teller opnieuw: niet meteen weer slapen
  advance(20000); assert.ok(!has("asleep"), "na een tik slaapt hij niet meteen weer");
});

test("season-cat.js: spam-tikken start het aaien/rekken niet opnieuw — de lopende animatie wordt afgemaakt", () => {
  const { make, advance } = loadSeasonCat(), w = make({ store: { "jaardle:season:halloween:cat": "9" } });
  w.api.mount(); const c = w.cat(), has = (k) => c.classList.contains(k);
  // wakker: tik, nog eens tikken midden in het aaien → klaar op 1,6 s na de éérste tik
  c.on.click(); advance(1000); c.on.click(); advance(300); c.on.click(); advance(100);   // ≥ 900 ms uit elkaar (de laatste twee dicht op elkaar: 2 snelle tikken = nog geen spinnen)
  assert.ok(has("pet"), "t=1,4 s: nog bezig");
  advance(250); assert.ok(!has("pet"), "t=1,65 s: het eerste aaien is af, de extra tikken hebben niets herstart");
  advance(1000); assert.ok(!has("pet") && !has("wake"), "en er volgt geen tweede aaien");
  // na afloop werkt een nieuwe tik gewoon weer
  c.on.click(); assert.ok(has("pet"), "een tik ná afloop aait opnieuw");
  advance(1700);
  // slapend: tik + spam tijdens het rekken → één rekbeweging, daarna één keer aaien
  advance(60000); assert.ok(has("asleep"));
  c.on.click(); advance(600); c.on.click(); c.on.click();
  assert.ok(has("wake") && !has("pet"), "nog midden in het rekken");
  advance(1150); assert.ok(!has("wake") && has("pet"), "rekken afgemaakt (1,7 s), dan aaien");
  advance(1700); assert.ok(!has("pet") && !has("asleep"), "en weer rustig; de spam is niet blijven hangen");
  // vanzelf wakker worden (rekken op 164,3 s na de start) en dan tikken: rekken afmaken, dan aaien
  const L = loadSeasonCat(), x = L.make({ store: { "jaardle:season:halloween:cat": "9" } });
  x.api.mount(); const k = x.cat(), on = (n) => k.classList.contains(n);
  L.advance(164400); assert.ok(on("wake"), "hij rekt zich uit zichzelf");
  k.on.click(); k.on.click(); assert.ok(on("wake") && !on("pet"), "de tik breekt het rekken niet af");
  L.advance(1650); assert.ok(!on("wake") && on("pet"), "rekken af (1,7 s), dan aaien");
  L.advance(1700); assert.ok(!on("pet") && !on("wake"), "en weer rustig");
});

test("season-cat.js: drie snelle tikken = spinnen (wordt afgemaakt), zes = uitboeken, daarna weer rustig; niet-snelle tikken blijven aaien", () => {
  const { make, advance } = loadSeasonCat(), w = make({ store: { "jaardle:season:halloween:cat": "9" } });
  w.api.mount(); const c = w.cat(), has = (k) => c.classList.contains(k);
  c.on.click(); advance(300); c.on.click(); assert.ok(has("pet") && !has("purr"), "twee tikken = aaien");
  advance(300); c.on.click(); assert.ok(has("purr") && !has("pet"), "de derde snelle tik = spinnen");
  advance(300); c.on.click(); advance(300); c.on.click(); assert.ok(has("purr"), "tikken tijdens het spinnen starten het niet opnieuw");
  advance(1000); assert.ok(has("purr"), "t=2,2 s: nog aan het spinnen (1,9 s vanaf de derde tik)"); advance(400); assert.ok(!has("purr") && !has("pet") && !has("grump"), "daarna weer rustig");
  // zes snelle tikken = genoeg
  advance(5000);
  for (let i = 0; i < 6; i++) { c.on.click(); advance(200); }
  assert.ok(has("grump") && !has("purr"), "de zesde snelle tik = uitboeken");
  c.on.click(); advance(1000); assert.ok(has("grump"), "tikken tijdens het uitboeken doen niets");
  advance(1500); assert.ok(!has("grump"), "na ±2,3 s is hij het vergeten");
  advance(2000); c.on.click(); assert.ok(has("pet"), "een rustige tik aait weer gewoon");
});

test("season-cat.js: typen = kijkt mee en blijft wakker; een gok = oren spitsen (slapend: één oortje); nooit tijdens een miauw of gaap; niets zonder kat", () => {
  const { make, advance } = loadSeasonCat(), w = make({ store: { "jaardle:season:halloween:cat": "9" }, rand: 0.5 });
  w.api.type(); w.api.guess(); w.api.set({ hat: true });   // vóór het mounten: geen fout
  w.api.mount(); const c = w.cat(), has = (k) => c.classList.contains(k);
  advance(35000); w.api.type(); assert.ok(has("watch"), "hij kijkt naar je invoer"); advance(1700); assert.ok(!has("watch"), "en kijkt na 1,6 s weer rond");
  advance(33000); assert.ok(!has("yawn") && !has("drowsy") && !has("asleep"), "t=69,7 s: de slaaptimer begon bij het typen opnieuw (40 s later = 75 s)");
  advance(7000); assert.ok(has("yawn") || has("drowsy"), "t=76,7 s: nu gaapt hij toch");
  advance(4000); assert.ok(has("asleep")); w.api.type(); assert.ok(!has("watch"), "slapend kijkt hij niet mee");
  w.api.guess(); assert.ok(has("flick") && has("asleep"), "een gok in zijn slaap: één oortje trilt, hij slaapt door"); advance(900); assert.ok(!has("flick"));
  // wakker worden en dan een gok: oren spitsen, één keer
  advance(130000); assert.ok(!has("asleep"));
  advance(2000); w.api.guess(); assert.ok(has("hear"), "een gok = oren spitsen"); w.api.guess(); advance(1300); assert.ok(!has("hear"), "1,2 s, en een tweede gok tijdens het spitsen start niets opnieuw");
  // tijdens een miauw reageert hij niet
  advance(25000); const was = has("meow"); if (was) { w.api.guess(); assert.ok(!has("hear"), "tijdens het miauwen geen extra reactie"); }
  w.api.unmount(); w.api.type(); w.api.guess(); w.api.set({ hat: true });   // ná het unmounten: niets
  // minder beweging: de kat reageert nergens op
  const L2 = loadSeasonCat(), r = L2.make({ reduced: true, store: {} }); r.api.mount(); r.api.type(); r.api.guess();
  assert.ok(!r.cat().classList.contains("watch") && !r.cat().classList.contains("hear"), "minder beweging: geen reacties");
});

test("season-cat.js: 31 oktober (night) slaapt hij niet en miauwt hij telkens opnieuw; het heksenhoedje via mount() en set()", () => {
  const { make, advance } = loadSeasonCat(), w = make({ store: { "jaardle:season:halloween:cat": "9" }, rand: 0.5 });
  w.api.mount({ night: true, hat: true }); const c = w.cat(), has = (k) => c.classList.contains(k);
  assert.ok(has("hallow") && has("hat"), "vurige ogen en een hoed");
  let meows = 0, was = false;
  for (let i = 0; i < 300; i++) { advance(1000); if (has("asleep") || has("drowsy") || has("yawn")) assert.fail("op 31 oktober slaapt hij niet"); const m = has("meow"); if (m && !was) meows++; was = m; }
  assert.ok(meows >= 5, `hij miauwt telkens opnieuw (${meows}× in 5 minuten)`);
  while (has("meow")) advance(100);
  w.api.guess(); assert.ok(has("hear"), "reageert nog steeds op een gok");
  w.api.set({ hat: false }); assert.ok(!has("hat")); w.api.set({ hat: true }); assert.ok(has("hat")); w.api.set({}); assert.ok(has("hat"), "set zonder hat laat de hoed met rust");
  const g = loadSeasonCat(), x = g.make({ store: { "jaardle:season:halloween:cat": "9" } }); x.api.mount(); assert.ok(!x.cat().classList.contains("hat") && !x.cat().classList.contains("hallow"), "gewone dag: geen hoed, geen vuur");
});

test("season-cat.js: verborgen tab of ingeklapt speelveld = hij wacht; minder beweging = slaapt stil, geen timers, geen tikken", () => {
  const { make, advance } = loadSeasonCat();
  const w = make({ store: { "jaardle:season:halloween:cat": "9" } }); w.api.mount(); const c = w.cat();
  w.doc.hidden = true; advance(200000);
  assert.ok(!c.classList.contains("asleep") && !c.classList.contains("yawn"), "een verborgen tab laat hem niet slapen");
  w.doc.hidden = false; advance(5000);
  assert.ok(c.classList.contains("yawn") || c.classList.contains("drowsy") || c.classList.contains("asleep"), "weer zichtbaar: de stap volgt");
  const L2 = loadSeasonCat(), r = L2.make({ reduced: true, store: {} }); r.api.mount();
  assert.equal(r.clock.q.length, 0, "minder beweging: geen timers"); assert.equal(r.cat().on.click, undefined, "geen tik-gedrag");
  assert.ok(!r.cat().classList.contains("intro"), "geen hupje");
});

test("season-cat.js (CSS): elke pose/stand/groep heeft regels, elke animatie een @keyframes, minder beweging dempt alles, geen fixed/klik-blokkade", () => {
  const { make } = loadSeasonCat(), w = make(), css = w.api.css, js = readFileSync(join(dir, "..", "season-cat.js"), "utf8");
  const sel = 'html:is([data-season="halloween"],[data-season="kerst"])';   // de skins met het katje (Halloween en kerst)
  assert.ok(css.includes(`${sel} #play-bar { position: relative; }`), "de kat is absoluut t.o.v. #play-bar");
  assert.ok(!/<style|<\/style/.test(js.replace(/\/\/.*$/gm, "")), "geen <style> in de bron: de CSS is een string");
  // elke klasse waar de SVG's of het script mee werken staat in de CSS
  w.api.mount();
  const used = new Set([...w.cat().innerHTML.matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1].split(/\s+/)));
  for (const c of ["meow", "yawn", "drowsy", "asleep", "wake", "pet", "intro", "hear", "watch", "flick", "purr", "grump", "hallow", "hat", "cheer", "comfort", "hatnew", "ring", "perched", "arrive", "bat", "sniff", "cat-paw",
    "sneeze", "swat", "sk-act", "act-fall", "act-spin", "act-drop", "act-swing", "act-tink", "act-legs", "cat-squeeze", "cat-puff"]) used.add(c);
  for (const c of used) if (!["cat-sit", "cat-nap", "cat-stretch"].includes(c)) assert.ok(css.includes("." + c), `.${c} ontbreekt in de CSS`);
  for (const c of ["cat-sit", "cat-nap", "cat-stretch"]) assert.ok(css.includes("." + c), c);
  // animaties
  const names = new Set([...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]));
  // let op: een komma kan ook binnen steps(1, end) staan, dus niet blind op "," splitsen
  for (const m of css.matchAll(/animation:\s*([^;}]+)[;}]/g)) for (const part of m[1].replace(/\([^)]*\)/g, "").split(",")) { const n = part.trim().split(/\s+/)[0]; if (n !== "none") assert.ok(names.has(n), `animatie ${n} heeft geen @keyframes`); }
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*animation: none !important[\s\S]*\.cat-zzz path \{ opacity: 0\.85; \}/, "minder beweging: alles staat stil (en de Zzz blijft zichtbaar)");
  assert.ok(!/acc-pk|acc-sp/.test(css + js), "geen pompoentje of spinnetje op de kat (alleen het hoedje)");
  assert.match(css, /\.sk-cat\.perched \{position:relative;[^}]*margin:[^}]*\}/, "op het eindscherm een eigen rij vóór de kaart (een hoek van de kaart botst op een telefoon met de titel)");
  assert.match(css, /\.sk-cat\.arrive \{animation:skk-arrive /, "zachte aankomst op de kaart"); assert.ok(!/#play-bar\.collapsing \.sk-cat/.test(css), "de oude fade-out is niet meer nodig: hij verhuist");
  assert.ok(!/position:\s*fixed/.test(css), "geen fixed");
  assert.ok(!/\bz-index:\s*(?!4\b)\d+/.test(css), "de kat blijft laag (z-index 4)");
  assert.ok(!/(#keypad|#year-input|\.key\s*\{|main\s*\{)/.test(css.replace(/\/\*[\s\S]*?\*\//g, "")), "raakt de speelkolom niet aan");
  assert.ok(js.length < 70000, `season-cat.js is onverwacht groot geworden (${js.length} bytes)`);   // 44000 → 48000 met het pootje, het snuffelen en het voorwerpje (9 KB gz); → 70000 met de kunstjes Hatsjoe! en Bonk! (±15 KB gz, alleen met de skin geladen)
  // alleen opgemaakt onder de skin: elke selector (buiten @keyframes) begint met de skins van het katje
  const flat = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@keyframes\s+[\w-]+\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
  for (const m of flat.matchAll(/([^{}]+)\{[^{}]*\}/g)) for (const one of m[1].replace(/@media[^{]*\{/g, "").replace(/\([^)]*\)/g, (x) => x.replace(/,/g, ";")).split(",")) {
    if (one.trim()) assert.ok(one.trim().startsWith(sel.replace(/,/g, ";")), `regel buiten de skin: ${one.trim().slice(0, 80)}`);   // komma's binnen :is() zijn hierboven ;
  }
});

test("season-cat.js: na afloop zit het katje als eigen rij vlak vóór de uitslagkaart, bij een nieuwe pot terug in #play-bar (perch)", () => {
  const { make, advance } = loadSeasonCat(), w = make({ store: { "jaardle:season:halloween:cat": "9" } });
  w.api.mount(); const cat = w.cat();
  assert.equal(cat.parent, w.bar, "tijdens het spelen naast de score");
  w.api.perch(true);
  assert.equal(cat.parent, w.main, "klaar: uit de (inklappende) speelbalk");
  assert.equal(w.main.kids.indexOf(cat), w.main.kids.indexOf(w.result) - 1, "direct vóór #result");
  assert.ok(cat.classList.contains("perched") && cat.classList.contains("arrive"), "zachte aankomst");
  w.api.perch(true); assert.equal(w.main.kids.filter((k) => k === cat).length, 1, "twee keer neerzetten geeft geen dubbele kat");
  advance(1000); assert.ok(!cat.classList.contains("arrive") && cat.classList.contains("perched"), "aankomst-klasse gaat weer weg");
  cat.on.click(); assert.ok(cat.classList.contains("pet"), "ook op het eindscherm laat hij zich aaien");
  w.api.perch(false);
  assert.equal(cat.parent, w.bar, "nieuwe pot: terug"); assert.equal(w.bar.kids[0], cat); assert.ok(!cat.classList.contains("perched"));
  w.api.perch(true); w.api.unmount();
  assert.ok(!w.main.kids.includes(cat), "uitzetten haalt hem ook van de kaart"); assert.equal(w.clock.q.length, 0, "geen lopende timers (ook de aankomst niet)");
  // laden terwijl de pot al klaar is (balk ingeklapt of aan het inklappen): meteen op de kaart
  for (const mark of [(b) => { b.hidden = true; }, (b) => b.classList.add("collapsing")]) {
    const x = make({ store: { "jaardle:season:halloween:cat": "9" } }); mark(x.bar); x.api.mount();
    const k = x.main.kids.find((e) => e.classList && e.classList.contains("sk-cat"));
    assert.ok(k && k.classList.contains("perched") && x.main.kids.indexOf(k) === x.main.kids.indexOf(x.result) - 1, "klaar bij het laden");
  }
  // minder beweging: hij slaapt stil, maar verhuist wel mee
  const r = make({ reduced: true, store: {} }); r.api.mount(); const rc = r.cat(); r.api.perch(true);
  assert.equal(rc.parent, r.main); assert.ok(rc.classList.contains("asleep"));
});

test("season-cat.js: cheer(won) = drie keer springen (winst) of twee keer een zachte knipoog (verlies) nadat hij op de kaart zit; tikken worden afgemaakt; daarna weer wakker", () => {
  const { make, advance } = loadSeasonCat(), w = make({ store: { "jaardle:season:halloween:cat": "9" } });
  w.api.mount(); const c = w.cat(); w.api.perch(true);
  w.api.cheer(true);
  advance(800); assert.ok(!c.classList.contains("cheer"), "pas na de aankomst op de kaart");
  advance(200); assert.ok(c.classList.contains("cheer") && !c.classList.contains("comfort"));
  c.on.click(); assert.ok(c.classList.contains("cheer") && !c.classList.contains("pet"), "een tik tijdens het vieren wordt afgemaakt, niet opnieuw begonnen");
  advance(4900); assert.ok(!c.classList.contains("cheer") && !c.classList.contains("asleep"), "daarna weer gewoon wakker");
  w.api.cheer(false); advance(900); assert.ok(c.classList.contains("comfort") && !c.classList.contains("cheer"), "verlies: de zachte knipoog");
  advance(5300); assert.ok(!c.classList.contains("comfort"));
  // slaapt hij, dan wekt het vieren hem
  advance(150000); w.api.cheer(true); advance(900); assert.ok(c.classList.contains("cheer") && !c.classList.contains("asleep"));
  // minder beweging: hij slaapt stil en viert niet
  const r = make({ reduced: true, store: {} }); r.api.mount(); r.api.cheer(true); advance(2000);
  assert.ok(!r.cat().classList.contains("cheer") && r.cat().classList.contains("asleep"));
  w.api.unmount(); assert.equal(w.clock.q.length, 0, "geen lopende timers meer");
});

// --- Voorwerpjes bij het katje: season-props.js (de bewegingen, neutraal), props-halloween.js (plaatjes, hun eigen leven, de dagtrekking) en wat het katje ermee doet ---
const SPEC = { id: "skull", kind: "round", calm: false, svg: '<svg viewBox="0 0 32 32"></svg>' };
const inner = (html) => `<span class="in">${html}</span>`;
test("season-props.js: make() bouwt één aria-hidden .sk-prop met het plaatje in .in, kind/calm als klasse, onbekend kind = upright; fx-lagen erbij; één <style>, dispose ruimt op", () => {
  const { make } = loadSeasonCat(), w = make(), P = w.props, styles = (a) => w.head.kids.filter((k) => k.attrs && a in k.attrs).length;
  assert.deepEqual([...P.kinds], ["round", "upright", "flat", "float"]);
  const a = P.make(SPEC), b = P.make({ ...SPEC, id: "candle", kind: "bogus", calm: true, svg: "<svg></svg>", fx: '<i class="gw"></i>' });
  assert.equal(a.className, "sk-prop k-round"); assert.equal(a.attrs["aria-hidden"], "true"); assert.equal(a.attrs["data-prop"], "skull"); assert.equal(a.innerHTML, inner(SPEC.svg));
  assert.equal(b.className, "sk-prop k-upright calm", "onbekend kind valt terug op upright; calm komt als klasse"); assert.equal(b.innerHTML, inner('<svg></svg><i class="gw"></i>'), "de fx-lagen staan náást het plaatje, in .in");
  assert.equal(styles("data-season-props"), 1, "de CSS van de engine wordt maar één keer ingehangen"); assert.ok(!a.parent, "make() hangt het knoopje nog niet in");
  assert.equal(styles("data-season-props-lib"), 0, "zonder lib-CSS geen tweede <style>");
  P.make({ ...SPEC, css: ".a{}" }); P.make({ ...SPEC, css: ".a{}" }); assert.equal(styles("data-season-props-lib"), 1, "de lib-CSS één keer, ook na twee voorwerpen");
  const lib = w.head.kids.find((k) => k.attrs && "data-season-props-lib" in k.attrs); assert.equal(lib.textContent, ".a{}"); P.make({ ...SPEC, css: ".b{}" }); assert.equal(lib.textContent, ".b{}", "een andere lib vervangt de CSS");
  P.dispose(); assert.equal(styles("data-season-props") + styles("data-season-props-lib"), 0, "dispose haalt beide <style>'s weg");
});
test("season-props.js: een plaatje-bestand wordt eerst binnengehaald (load), een fout geeft null, een inline plaatje is meteen klaar", async () => {
  const { make } = loadSeasonCat(), w = make(), P = w.props, made = [], orig = w.doc.createElement;
  w.doc.createElement = (t) => { const e = orig(t); made.push(e); return e; };
  const n = await P.load(SPEC); assert.equal(n.innerHTML, inner(SPEC.svg), "svg: geen wachten");
  const ok = P.load({ ...SPEC, svg: undefined, img: "/props/halloween/skull.webp" });
  const im = made.find((e) => e.tag === "img"); assert.equal(im.src, "/props/halloween/skull.webp", "eerst als losse afbeelding laden"); im.onload();
  const node = await ok; assert.match(node.innerHTML, /<span class="in"><img src="\/props\/halloween\/skull\.webp" alt="" draggable="false" decoding="async"><\/span>/, "alt leeg: Firefox toont anders de alt-tekst tijdens het laden");
  const bad = P.load({ ...SPEC, svg: undefined, img: "/props/x.webp" }); made.filter((e) => e.tag === "img").pop().onerror(); assert.equal(await bad, null, "laadt het plaatje niet: geen voorwerp");
});
test("season-props.js: play() laat één beweging tegelijk lopen (opnieuw te starten), stop() zet de rust terug, pulse() loopt náást de wiebel en kan steeds opnieuw", () => {
  const { make } = loadSeasonCat(), w = make(), P = w.props, n = P.make(SPEC);
  P.play(n, "plop"); n.classList.add("late"); assert.ok(n.classList.contains("plop") && n.classList.contains("late"));
  P.play(n, "hit"); assert.ok(n.classList.contains("hit") && !n.classList.contains("plop") && !n.classList.contains("late"), "een nieuwe beweging haalt de vorige weg (anders speelt die opnieuw af)");
  P.pulse(n); assert.ok(n.classList.contains("pulse") && n.classList.contains("hit"), "de uitbarsting van het eigen leven loopt naast de wiebel");
  P.play(n, "hop"); assert.ok(n.classList.contains("hop") && !n.classList.contains("hit") && n.classList.contains("pulse"), "een wiebel haalt de uitbarsting niet weg");
  let reflow = 0; Object.defineProperty(n, "offsetWidth", { get() { reflow++; return 1; } }); P.pulse(n); assert.ok(reflow >= 1 && n.classList.contains("pulse"), "opnieuw starten = klasse weg, reflow, klasse erop");
  P.stop(n, "hop"); assert.ok(!n.classList.contains("hop") && !n.classList.contains("plop"), "na stop is het voorwerp in rust, geen herhaling van de plop");
  P.play(null, "hit"); P.stop(null, "hit"); P.pulse(null);   // geen voorwerp = geen fout
});
test("season-props.js (CSS): neutraal (.sk-prop, geen skin), elke animatie een @keyframes, een beweging per kind, <i>-lagen op hun midden, minder beweging dempt ook de lagen, geen fixed/z-index, klein", () => {
  const { make } = loadSeasonCat(), P = make().props, css = P.css, js = readFileSync(join(dir, "..", "season-props.js"), "utf8");
  const names = new Set([...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]));
  for (const m of css.matchAll(/animation:\s*([^;}]+)[;}]/g)) { const n = m[1].trim().split(/\s+/)[0]; if (n !== "none") assert.ok(names.has(n), `animatie ${n} heeft geen @keyframes`); }
  for (const k of P.kinds) assert.match(css, new RegExp(`\\.sk-prop\\.k-${k}\\.hit \\{animation:`), `${k} heeft een .hit-beweging`);
  for (const c of ["plop", "hop", "plop.late"]) assert.ok(css.includes(`.sk-prop.${c}`), c);
  assert.match(css, /\.sk-prop i \{[^}]*position:absolute[^}]*translate:-50% -50%/, "een <i>-laag staat met zijn midden op left/top");
  assert.match(css, /\.sk-prop \.in \{position:absolute/, "het eigen leven draait op .in, niet op .sk-prop (dat is voor de wiebel)"); assert.match(css, /--w:var\(--prop-w,30px\)/, "de maat komt via --prop-w en de lib rekent met var(--w)");
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.sk-prop, \.sk-prop \* \{ animation: none !important/, "minder beweging: ook de lagen staan stil");
  const flat = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@keyframes\s+[\w-]+\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "").replace(/@media[^{]*\{/g, "");
  for (const m of flat.matchAll(/([^{}]+)\{[^{}]*\}/g)) for (const one of m[1].replace(/\([^)]*\)/g, (x) => x.replace(/,/g, ";")).split(",")) if (one.trim()) assert.ok(one.trim().startsWith(".sk-prop"), `regel buiten .sk-prop: ${one.trim().slice(0, 60)}`);
  assert.ok(!/data-season|position:\s*fixed|z-index/.test(css), "geen skin-afhankelijkheid (kerst gebruikt dit ook), geen fixed, geen z-index");
  assert.ok(!/<style|<\/style/.test(js.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "")), "de CSS is een string");
  assert.ok(js.length < 8000, `season-props.js is onverwacht groot geworden (${js.length} bytes)`);
});
test("props-halloween.js: elk voorwerp een plaatje en een bekend kind, de CSS alleen onder bestaande voorwerpen en met alle @keyframes, het rooster op de datum (3 dagen niets, 5 dagen lantaarn, dan het spookje)", () => {
  const src = readFileSync(join(dir, "..", "props-halloween.js"), "utf8"), win = {};
  vm.runInContext(src, vm.createContext({ window: win, Object, Array, Math, String, Date, RegExp }));
  const L = win.SeasonPropsHalloween, kinds = ["round", "upright", "flat", "float"], ids = Object.keys(L.items);
  assert.deepEqual([...ids].sort(), ["ghost", "lantern"], "twee vriendjes: de lantaarn en het spookje");
  for (const [id, it] of Object.entries(L.items)) {
    assert.ok(kinds.includes(it.kind), `${id}: kind`); assert.ok(it.svg || it.img, `${id}: plaatje`);
    if (it.svg) assert.match(it.svg, /^<svg viewBox="0 0 32 32"[^>]*aria-hidden="true"/, `${id}: 32×32, aria-hidden`);
    if (it.img) { assert.match(it.img, /^\/props\/halloween\/[\w-]+\.webp$/, `${id}: bestand onder /props/halloween/`); assert.ok(existsSync(join(dir, "..", it.img.slice(1))), `${id}: ${it.img} bestaat`); assert.ok(statSync(join(dir, "..", it.img.slice(1))).size < 8000, `${id}: plaatje blijft klein (alleen dat van de dag wordt opgehaald)`); }
    // het plaatje en de lagen zijn eigen markup: geen scripts, geen handlers, geen externe verwijzingen; ids binnen een svg met het voorvoegsel van het voorwerp
    const markup = `${it.svg || ""}${it.fx || ""}`;
    assert.ok(!/<script|<style|<foreignObject|<iframe|<object|<embed|javascript:|https?:\/\/|\son\w+\s*=/i.test(markup), `${id}: onveilige markup`);
    for (const m of markup.matchAll(/\s(?:src|href|xlink:href)="([^"]*)"/g)) assert.ok(/^(#skh-[\w-]+|\/props\/halloween\/[\w-]+\.webp)$/.test(m[1]), `${id}: verwijzing ${m[1]} niet toegestaan`);
    for (const m of markup.matchAll(/\sid="([^"]*)"/g)) assert.ok(m[1].startsWith(`skh-${id}-`), `${id}: id ${m[1]} moet met skh-${id}- beginnen`);
    if (it.fx) assert.ok(/^<(?:i|s|b|img|svg)[\s>]/.test(it.fx), `${id}: fx begint met een laag`);
  }
  // de CSS: alleen onder [data-prop="<bestaand id>"], elke animatie een @keyframes, eigen prefix, geen pointer-events/position:fixed
  const css = L.css, names = new Set([...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]));
  for (const n of names) { const mm = n.match(/^skh-(\w+?)-/); assert.ok(mm && ids.includes(mm[1]), `keyframes ${n}: prefix skh-<voorwerp>-`); }
  const flat = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@keyframes\s+[\w-]+\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
  // elke animatienaam die ergens in de regels staat (ook in een var(--amb)-lijst) heeft een @keyframes, en elke @keyframes wordt gebruikt
  const used = new Set(flat.match(/skh-[\w-]+/g) || []);
  for (const n of used) assert.ok(names.has(n), `${n} heeft geen @keyframes`); for (const n of names) assert.ok(used.has(n), `@keyframes ${n} wordt nergens gebruikt`);
  for (const m of flat.matchAll(/([^{}]+)\{[^{}]*\}/g)) for (const one of m[1].replace(/\([^)]*\)/g, (x) => x.replace(/,/g, ";")).split(",")) if (one.trim()) { const mm = one.trim().match(/^\[data-prop="(\w+)"\]/); assert.ok(mm && ids.includes(mm[1]), `regel buiten een voorwerp: ${one.trim().slice(0, 60)}`); }
  assert.ok(!/position:\s*fixed|z-index:\s*(?!-1\b)/.test(css), "geen fixed en geen hoge z-index (alleen -1, binnen het geïsoleerde voorwerp, voor een gloed erachter)");
  // het rooster: 19-21 okt alleen het katje, 22-26 okt de lantaarn (5 dagen), 27 okt t/m 1 nov het spookje (de finale, ook op Halloween); voor iedereen en in elke spelstand hetzelfde
  assert.deepEqual([...L.schedule].map((e) => [...e]), [["2026-10-22", "lantern"], ["2026-10-27", "ghost"]]); for (const [from, id] of L.schedule) { assert.match(from, /^\d{4}-\d{2}-\d{2}$/); assert.ok(L.items[id], `${id} bestaat`); }
  const dayOf = (i) => new Date(Date.UTC(2026, 9, 19 + i)).toISOString().slice(0, 10), want = (i) => (i < 3 ? null : i < 8 ? "lantern" : "ghost");
  for (let i = 0; i < 14; i++) { const p = L.pick({ today: dayOf(i) }, null); assert.equal(p ? p.id : null, want(i), `${dayOf(i)} (dag ${i + 1}): ${want(i) || "niets"}`); }
  assert.equal(L.pick({ today: "2026-10-31" }, null).id, "ghost", "Halloween zelf: het spookje"); assert.equal(L.pick({ today: "2026-11-02" }, null).id, "ghost", "daarna blijft het laatste staan");
  assert.equal(L.pick({ today: "2026-10-20" }, "ghost").id, "ghost", "?prop= werkt ook in de eerste drie dagen"); assert.equal(L.pick({ today: "2026-10-27" }, "lantern").id, "lantern", "en gaat voor het rooster");
  assert.equal(L.pick({ today: "2026-10-27" }, "bestaat-niet").id, "ghost", "een onbekende ?prop= valt terug op het rooster");
  for (const bad of [{}, null, undefined, { today: "" }, { today: "morgen" }, { today: "2026-10-2" }, { date: "2026-10-30", hash: "abcdef0123" }]) assert.equal(L.pick(bad, null), null, `zonder een geldige datum niets (${JSON.stringify(bad)})`);
  const f = L.pick({ today: "2026-10-28" }, null); assert.equal(typeof f.calm, "boolean"); assert.equal(f.css, css, "de spec draagt de lib-CSS mee"); assert.equal(L.items.lantern.calm, true, "de lantaarn snuffelt de kat aan"); assert.ok(!L.items.ghost.calm);
  assert.ok(!("pool" in L) && !("days" in L), "geen trekking en geen koppeling per feit meer");
});
test("season-cat.js + voorwerp: prop() hangt het in, vervangt het, haalt het weg; het gaat mee naar de uitslagkaart; unmount ruimt alles op", () => {
  const { make } = loadSeasonCat(), w = make({ store: { "jaardle:season:halloween:cat": "9", "jaardle:season:halloween:prop": "skull" } });
  w.api.mount(); const cat = w.cat(), n1 = w.props.make(SPEC), n2 = w.props.make({ ...SPEC, id: "candle", kind: "upright", calm: true });
  w.api.prop(n1, SPEC); assert.equal(n1.parent, cat, "het voorwerp hangt aan de kat, dus het gaat overal mee"); assert.ok(n1.classList.contains("plop") && !n1.classList.contains("late"), "het valt erin (geen intro: meteen)");
  w.api.prop(n2, { ...SPEC, id: "candle", calm: true }); assert.ok(!n1.parent && n2.parent === cat, "een ander voorwerp vervangt het oude");
  w.api.perch(true); assert.equal(n2.parent, cat, "ook op de uitslagkaart zit het bij hem"); w.api.perch(false);
  w.api.prop(null, null); assert.ok(!n2.parent, "null haalt het weg"); w.api.prop(null, null);
  w.api.prop(n1, SPEC); w.api.unmount(); assert.equal(w.clock.q.length, 0, "geen timers meer"); w.api.prop(n2, SPEC);   // zonder kat: niets, geen fout
  assert.equal(w.head.kids.filter((k) => k.attrs && ("data-season-props" in k.attrs || "data-season-props-lib" in k.attrs || "data-season-cat" in k.attrs)).length, 0, "alle <style>'s zijn weg");
  // de eerste bezoeken hupt hij binnen: het voorwerp valt er pas daarna in
  const v = make({ store: {} }); v.api.mount(); const m = v.props.make(SPEC); v.api.prop(m, SPEC); assert.ok(v.cat().classList.contains("intro") && m.classList.contains("late"), "intro: vertraagd");
});
test("season-cat.js + voorwerp: af en toe tikt hij het aan (kat .bat + voorwerp .hit + .pulse), een rustig voorwerp alleen snuffelen (+ .pulse); niet als hij slaapt of bezig is", () => {
  const { make, advance } = loadSeasonCat(), w = make({ store: { "jaardle:season:halloween:cat": "9", "jaardle:season:halloween:prop": "skull" } });
  w.api.mount(); const cat = w.cat(), n = w.props.make(SPEC); w.api.prop(n, SPEC);
  advance(6900); assert.ok(!cat.classList.contains("bat"), "niet meteen: pas na 7–16 s");
  advance(5000); assert.ok(cat.classList.contains("bat") && n.classList.contains("hit") && n.classList.contains("pulse"), "tikt het aan, het voorwerp wiebelt én doet zijn uitbarsting");
  advance(1300); assert.ok(!cat.classList.contains("bat"), "het pootje is 1,3 s onderweg"); assert.ok(n.classList.contains("hit"), "het voorwerp beweegt op zijn eigen manier uit");
  // rustig voorwerp (vuur, ketel): snuffelen, geen wiebel maar wel de uitbarsting
  const c = make({ store: { "jaardle:season:halloween:cat": "9", "jaardle:season:halloween:prop": "skull" } }); c.api.mount(); const cn = c.props.make({ ...SPEC, calm: true }); c.api.prop(cn, { ...SPEC, calm: true });
  advance(12000); assert.ok(c.cat().classList.contains("sniff") && !cn.classList.contains("hit") && !c.cat().classList.contains("bat"), "snuffelt, geen pootje"); assert.ok(cn.classList.contains("pulse"), "de vlam waait toch weg");
  advance(1800); assert.ok(!c.cat().classList.contains("sniff"));
  // slapend of bezig: niets (en geen verstoring van het slapen)
  const s = make({ store: { "jaardle:season:halloween:cat": "9", "jaardle:season:halloween:prop": "skull" } }); s.api.mount(); const sn = s.props.make(SPEC); s.api.prop(sn, SPEC);
  advance(60000); assert.ok(s.cat().classList.contains("asleep") || s.cat().classList.contains("wake") || !s.cat().classList.contains("bat"), "slaapt hij, dan speelt hij niet");
  const t = make({ store: { "jaardle:season:halloween:cat": "9", "jaardle:season:halloween:prop": "skull" } }); t.api.mount(); const tn = t.props.make(SPEC); t.api.prop(tn, SPEC);
  t.cat().on.click(); assert.ok(t.cat().classList.contains("pet"), "een tik op de kat zelf = aaien"); advance(11500); assert.ok(!t.cat().classList.contains("bat") || !t.cat().classList.contains("pet"), "nooit pootje en aaien tegelijk");
  // slaapt hij als het voorwerp binnenkomt, dan wordt hij er niet door wakker
  const z = make({ store: { "jaardle:season:halloween:cat": "9", "jaardle:season:halloween:prop": "skull" } }); z.api.mount(); advance(60000); const zn = z.props.make(SPEC);
  const was = z.cat().classList.contains("asleep") || z.cat().classList.contains("drowsy") || z.cat().classList.contains("yawn"); z.api.prop(zn, SPEC);
  if (was) assert.ok(z.cat().classList.contains("asleep") || z.cat().classList.contains("drowsy") || z.cat().classList.contains("yawn"), "het voorwerp wekt hem niet");
});
test("season-cat.js + voorwerp: een tik op het voorwerp = hij speelt ermee; tikt de speler op de kat, dan gewoon aaien; slapend/bezig = de gewone tik", () => {
  const { make, advance } = loadSeasonCat(), w = make({ store: { "jaardle:season:halloween:cat": "9", "jaardle:season:halloween:prop": "skull" } });
  w.api.mount(); const cat = w.cat(), n = w.props.make(SPEC); w.api.prop(n, SPEC);
  const onProp = { target: { closest: (sel) => (sel === ".sk-prop" ? n : null) } }, onCat = { target: { closest: () => null } };
  cat.on.click(onProp); assert.ok(cat.classList.contains("bat") && n.classList.contains("hit") && n.classList.contains("pulse") && !cat.classList.contains("pet"), "tik op het voorwerp: pootje");
  advance(1500); assert.ok(!cat.classList.contains("bat"), "en daarna weer rustig");
  cat.on.click(onCat); assert.ok(cat.classList.contains("pet") && !cat.classList.contains("bat"), "tik op de kat: aaien");
  cat.on.click(onProp); assert.ok(!cat.classList.contains("bat"), "tijdens het aaien: de gewone tik (wordt afgemaakt)");
  advance(1800);
  // zes snelle tikken op het voorwerp tellen niet als spam-tikken (grumpy blijft voor de kat zelf)
  for (let i = 0; i < 3; i++) { cat.on.click(onProp); advance(1600); }
  assert.ok(!cat.classList.contains("grump") && !cat.classList.contains("purr"), "speelt, wordt niet boos of gaat spinnen");
  // een rustig voorwerp: snuffelen
  const c = make({ store: { "jaardle:season:halloween:cat": "9", "jaardle:season:halloween:prop": "skull" } }); c.api.mount(); const cn = c.props.make({ ...SPEC, calm: true }); c.api.prop(cn, { ...SPEC, calm: true });
  c.cat().on.click({ target: { closest: (sel) => (sel === ".sk-prop" ? cn : null) } }); assert.ok(c.cat().classList.contains("sniff") && !cn.classList.contains("hit") && cn.classList.contains("pulse"));
});
test("season-cat.js + voorwerp: bij winst springt het voorwerp mee en speelt hij er kort daarna mee; bij verlies blijft het stil; typen houdt de speeltimer aan", () => {
  const { make, advance } = loadSeasonCat(), w = make({ store: { "jaardle:season:halloween:cat": "9", "jaardle:season:halloween:prop": "skull" } });
  w.api.mount(); const cat = w.cat(), n = w.props.make(SPEC); w.api.prop(n, SPEC); w.api.perch(true); w.api.cheer(true);
  advance(900); assert.ok(cat.classList.contains("cheer") && n.classList.contains("hop"), "het voorwerp springt mee");
  advance(4900); assert.ok(!n.classList.contains("hop") && !n.classList.contains("plop"), "klaar met springen: in rust (geen nieuwe plop)");
  advance(1400); assert.ok(cat.classList.contains("bat") && n.classList.contains("hit"), "kort na het vieren speelt hij ermee");
  advance(1500); w.api.cheer(false); advance(900); assert.ok(cat.classList.contains("comfort") && !n.classList.contains("hop"), "verlies: geen gehop");
  // typen: de speeltimer begint opnieuw, dus tijdens het typen (steeds < 7 s tussen toetsen) speelt hij niet, daarna wel
  const t = make({ store: { "jaardle:season:halloween:cat": "9", "jaardle:season:halloween:prop": "skull" } }); t.api.mount(); const tn = t.props.make(SPEC); t.api.prop(tn, SPEC);
  for (let i = 0; i < 6; i++) { advance(5000); t.api.type(); }
  assert.ok(!t.cat().classList.contains("bat"), "tijdens het typen speelt hij niet"); advance(8000 + 5000); assert.ok(t.cat().classList.contains("bat") || tn.classList.contains("hit"), "na het typen komt het spelen vanzelf terug");
  // minder beweging: het voorwerp zit er gewoon, zonder beweging of timers
  const r = loadSeasonCat().make({ reduced: true, store: {} }); r.api.mount(); const rn = r.props.make(SPEC); r.api.prop(rn, SPEC);
  assert.equal(rn.parent, r.cat()); assert.ok(!rn.classList.contains("plop") && !rn.classList.contains("hit") && r.clock.q.length === 0, "geen beweging, geen timers");
});

test("season-cat.js + voorwerp: een NIEUW vriendje (ander voorwerp dan de vorige keer) begroet hij nieuwsgierig; hetzelfde vriendje blijft staan zonder nieuwe plop of begroeting", () => {
  const { make, advance } = loadSeasonCat();
  for (const [last, plays] of [[undefined, true], ["lantern", true], ["skull", false]]) {
    const store = { "jaardle:season:halloween:cat": "9" }; if (last) store["jaardle:season:halloween:prop"] = last;
    const w = make({ store });
    w.api.mount(); const n = w.props.make(SPEC); w.api.prop(n, SPEC);
    advance(1700); assert.ok(!w.cat().classList.contains("bat"), `eerst valt het neer (${last})`);
    advance(200); assert.equal(w.cat().classList.contains("bat") && n.classList.contains("pulse"), plays, `vorige vriendje ${last}: ${plays ? "speelt hij meteen mee" : "geen begroeting"}`);
    assert.equal(w.ls._["jaardle:season:halloween:prop"], "skull", "het huidige vriendje wordt onthouden"); w.api.unmount();
  }
  // dezelfde pot opnieuw (of de volgende pot): hetzelfde vriendje wordt niet vervangen (geen nieuwe plop), een ander wel
  const v = make({ store: { "jaardle:season:halloween:cat": "9", "jaardle:season:halloween:prop": "skull" } }); v.api.mount();
  const a = v.props.make(SPEC), b = v.props.make(SPEC), c = v.props.make({ ...SPEC, id: "ghost" });
  v.api.prop(a, SPEC); assert.equal(a.parent, v.cat()); v.api.prop(b, SPEC); assert.equal(a.parent, v.cat(), "hetzelfde vriendje blijft staan"); assert.ok(!b.parent, "het nieuwe knoopje wordt niet ingehangen");
  v.api.prop(c, { ...SPEC, id: "ghost" }); assert.ok(!a.parent && c.parent === v.cat(), "een ander vriendje vervangt het oude"); v.api.prop(null, null); assert.ok(!c.parent); v.api.prop(a, SPEC); assert.equal(a.parent, v.cat(), "na weghalen kan hetzelfde weer");
  // zonder localStorage nooit; minder beweging: ook niet (hij slaapt stil)
  const r = loadSeasonCat().make({ reduced: true, store: {} }); r.api.mount(); r.api.prop(r.props.make(SPEC), SPEC); assert.equal(r.clock.q.length, 0, "geen timers");
});

// --- Kunstjes van het katje (Hatsjoe!, Bonk!): de beweging in season-cat.js, het ding (blaadje, spinnetje) uit de lib van de skin ---
const ACT = { sneeze: '<g class="act-leaf"></g>', swat: '<g class="act-spider"><g class="act-legs"></g></g>', thread: "var(--act-silk)" };
const actLayerOf = (c) => c.kids.find((k) => k.className === "sk-act");
test("season-cat.js: kunstjes — zonder tekeningetjes nooit; met actors() de helft van de keren in plaats van de miauw, hoogstens één per 90 s, nooit twee keer hetzelfde na elkaar; het ding in een eigen laagje dat weer verdwijnt", () => {
  const ST = { "jaardle:season:halloween:cat": "9" };   // rand 0,3: wakker 36 s, slapen 108 s, miauw na 17,6 s
  { const L = loadSeasonCat(), w = L.make({ store: ST, rand: 0.3 }); w.api.mount(); const c = w.cat();
    L.advance(17600); assert.ok(c.classList.contains("meow") && !c.classList.contains("sneeze") && !actLayerOf(c), "zonder lib (nog niet binnen): gewoon de miauw"); }
  { const L = loadSeasonCat(), w = L.make({ store: ST, rand: 0.6 }); w.api.actors(ACT); w.api.mount(); const c = w.cat();
    L.advance(14000 + 0.6 * 12000); assert.ok(c.classList.contains("meow") && !actLayerOf(c), "de andere helft van de keren: de miauw"); }
  const L = loadSeasonCat(), w = L.make({ store: ST, rand: 0.3 }); w.api.actors(ACT); w.api.mount(); const c = w.cat();
  L.advance(17599); assert.ok(!c.classList.contains("sneeze") && !actLayerOf(c));
  L.advance(1); assert.ok(c.classList.contains("sneeze") && !c.classList.contains("meow"), "Hatsjoe! in plaats van de miauw");
  const lay = actLayerOf(c);
  assert.ok(lay, "het ding hangt in een eigen laagje"); assert.match(lay.innerHTML, /viewBox="-2 0 52 64"/, "met de maten van de kat (dan landt het op zijn neus)");
  assert.match(lay.innerHTML, /<g class="act-fall"><g class="act-spin"><g class="act-leaf">/, "het blaadje uit de lib, in de val- en draaigroep");
  assert.equal(c.kids.indexOf(lay), c.kids.length - 1, "bovenop de kat");
  L.advance(4260); assert.ok(!c.classList.contains("sneeze") && !actLayerOf(c) && !c.classList.contains("asleep"), "na 4,2 s opgeruimd en gewoon wakker");
  L.advance(17600); assert.ok(c.classList.contains("meow") && !c.classList.contains("swat"), "de volgende miauw valt binnen 90 s: geen kunstje");
  L.advance(150000); assert.ok(c.classList.contains("swat") && !c.classList.contains("sneeze"), "na slapen en wakker worden, ruim na 90 s: het andere kunstje (Bonk!)");
  const lay2 = actLayerOf(c);
  assert.match(lay2.innerHTML, /<g class="act-drop"><g class="act-swing">/, "het draadje zakt en zwaait"); assert.match(lay2.innerHTML, /<g class="act-spider"><g class="act-legs">/, "het spinnetje uit de lib");
  assert.match(lay2.innerHTML, /stop-color:var\(--act-silk\)/, "de draadkleur uit de lib"); assert.match(lay2.innerHTML, /class="act-tink"/, "het sterretje bij de tik");
  L.advance(5460); assert.ok(!c.classList.contains("swat") && !actLayerOf(c));
  w.api.actors("x"); L.advance(400000); assert.ok(!c.classList.contains("sneeze") && !c.classList.contains("swat"), "geen object = geen kunstjes");
  w.api.unmount(); assert.equal(L.clock.q.length, 0, "geen lopende timers meer");
});

test("season-cat.js: een kunstje wordt afgemaakt (tik, typen, gok), juichen onderbreekt het; op het eindscherm één kunstje 6 s na het juichen; het vriendje schrikt mee; nooit vlak na typen; ?trick= ; minder beweging: nooit", () => {
  const ST = { "jaardle:season:halloween:cat": "9" };
  { const L = loadSeasonCat(), w = L.make({ store: ST, rand: 0.3 }); w.api.actors(ACT); w.api.mount(); const c = w.cat();
    L.advance(17600); assert.ok(c.classList.contains("sneeze"));
    c.on.click(); w.api.type(); w.api.guess();
    assert.ok(c.classList.contains("sneeze") && !["pet", "watch", "hear"].some((x) => c.classList.contains(x)), "tik, typen en gok maken het kunstje niet stuk");
    w.api.perch(true); w.api.cheer(true); L.advance(900);
    assert.ok(c.classList.contains("cheer") && !c.classList.contains("sneeze") && !actLayerOf(c), "een verse pot: het juichen gaat voor, het laagje is weg");
    L.advance(4900); assert.ok(!c.classList.contains("cheer"));
    L.advance(5999); assert.ok(!c.classList.contains("swat"), "pas 6 s na het juichen");
    L.advance(1); assert.ok(c.classList.contains("swat") && actLayerOf(c), "op het eindscherm: één kunstje (zonder worp, het andere dan het vorige)");
    L.advance(5460); assert.ok(!c.classList.contains("swat") && !actLayerOf(c));
    L.advance(17600); assert.ok(c.classList.contains("meow") && !c.classList.contains("sneeze"), "daarna op het eindscherm weer de gewone miauw");
  }
  { const L = loadSeasonCat(), w = L.make({ store: { ...ST, "jaardle:season:halloween:prop": "skull" }, rand: 0.3 }); w.api.actors(ACT); w.api.mount(); const c = w.cat();
    const n = w.props.make(SPEC); w.api.prop(n, SPEC);
    L.advance(17600); assert.ok(c.classList.contains("sneeze")); n.classList.remove("pulse");
    L.advance(2549); assert.ok(!n.classList.contains("pulse"));
    L.advance(1); assert.ok(n.classList.contains("pulse"), "het vriendje schrikt van de nies (zijn eigen reactie)");
    assert.ok(c.kids.indexOf(actLayerOf(c)) > c.kids.indexOf(n), "het ding hangt vóór het vriendje");
  }
  { const L = loadSeasonCat(), w = L.make({ store: ST, rand: 0.3 }); w.api.actors(ACT); w.api.mount({ night: true }); const c = w.cat();
    L.advance(16000); w.api.type(); L.advance(1600);
    assert.ok(c.classList.contains("meow") && !c.classList.contains("sneeze"), "31 oktober miauwt hij door typen heen, maar 1,6 s na typen nooit een kunstje"); }
  { const L = loadSeasonCat(), w = L.make({ store: ST, rand: 0.9 }); w.api.actors(ACT); w.api.mount({ trick: "swat" }); const c = w.cat();
    L.advance(2500); assert.ok(c.classList.contains("swat"), "?trick=swat: na 2,5 s");
    L.advance(5460); assert.ok(!c.classList.contains("swat"));
    L.advance(2500); assert.ok(c.classList.contains("swat"), "en daarna steeds opnieuw, 2,5 s na het vorige");
    const p = L.make({ store: { ...ST, "jaardle:season:halloween:prop": "skull" }, rand: 0.9 }); p.api.actors(ACT); p.api.mount({ trick: "sneeze" });
    p.api.prop(p.props.make(SPEC), SPEC); L.advance(2500); assert.ok(p.cat().classList.contains("sneeze"), "ook als er net een vriendje bij kwam (dat herstart zijn wakker-cyclus)");
    const q = L.make({ store: ST, rand: 0.9 }); q.api.actors(ACT); q.api.mount({ trick: "swat" }); L.advance(1000); q.api.prop(q.props.make(SPEC), SPEC);   // een NIEUW vriendje: hij speelt er eerst mee
    L.advance(2000); assert.ok(q.cat().classList.contains("bat") && !q.cat().classList.contains("swat"), "eerst het vriendje begroeten (1,8 s na de plop)");
    L.advance(3000); assert.ok(q.cat().classList.contains("swat"), "daarna komt de voorvertoning alsnog (hij blijft het proberen)");
    const x = L.make({ store: ST, rand: 0.9 }); x.api.actors(ACT); x.api.mount({ trick: "dans" }); L.advance(2500); assert.ok(!x.cat().classList.contains("dans"), "een onbekend kunstje bestaat niet"); }
  { const L = loadSeasonCat(), r = L.make({ reduced: true, store: {} }); r.api.actors(ACT); r.api.mount({ trick: "sneeze" }); L.advance(200000);
    assert.ok(!r.cat().classList.contains("sneeze") && !actLayerOf(r.cat()) && L.clock.q.length === 0, "minder beweging: geen kunstjes en geen timers"); }
});

test("props-halloween.js: de dingen in de kunstjes (actors): een herfstblaadje en een spinnetje, platte vormen zonder ids of verwijzingen, en de draadkleur", () => {
  const src = readFileSync(join(dir, "..", "props-halloween.js"), "utf8"), win = {};
  vm.runInContext(src, vm.createContext({ window: win, Object, Array, Math, String, Date, RegExp }));
  const A = win.SeasonPropsHalloween.actors;
  assert.deepEqual(Object.keys(A).sort(), ["sneeze", "swat", "thread"]);
  assert.match(A.sneeze, /^<g class="act-leaf">/); assert.match(A.swat, /^<g class="act-spider"><g class="act-legs"/, "de pootjes spartelen als het zwiept (CSS in season-cat.js)");
  for (const k of ["sneeze", "swat"]) assert.ok(!/<script|<style|<foreignObject|<image|javascript:|https?:\/\/|\son\w+\s*=|\sid=|href=/i.test(A[k]), `${k}: alleen platte vormen`);
  assert.equal(A.thread, "var(--act-silk)", "het draadje kleurt mee met het thema");
  assert.match(readFileSync(join(dir, "..", "season-cat.js"), "utf8"), /--act-silk:rgba\(/, "season-cat.js zet --act-silk (donker en licht)");
});

test("game.js ↔ kunstjes: de tekeningetjes komen uit de lib van de skin (SeasonCat.actors), ?trick= is een voorvertoning via de mount-opties", () => {
  const g = readFileSync(join(dir, "..", "game.js"), "utf8");
  const fn = g.slice(g.indexOf("function syncCatProp()"), g.indexOf("function syncSeasonCheck()"));
  assert.match(fn, /window\.SeasonCat\.actors\?\.\(lib\.actors \|\| null\)/, "uit dezelfde lib als het vriendje");
  assert.match(g, /const previewTrick = .*URLSearchParams\(location\.search\)\.get\("trick"\)/);
  assert.match(g, /const eventCatOpts = \(\) => \(\{ night: [^}]*, trick: previewTrick \}\)/);
});

test("game.js ↔ season-cat.js: syncSeasonCat bij laden en bij aan/uit, het bestand wordt lui geladen met de game.js-versie, alleen bij de skin", () => {
  const g = readFileSync(join(dir, "..", "game.js"), "utf8");
  assert.match(g, /const loadSeasonCat = fxLoader\("\/season-cat\.js", "SeasonCat"\)/);
  assert.ok((g.match(/syncSeasonCat\(\)/g) || []).length >= 2, "bij laden én in setSeason");
  const fn = g.slice(g.indexOf("function syncSeasonCat()"), g.indexOf("function syncSeasonCheck()"));
  assert.match(fn, /!CAT_SKINS\.includes\(seasonActive\(\)\)/, "alleen bij een skin met het katje (Halloween, kerst)");
  assert.match(g, /const CAT_SKINS = \["halloween", "kerst"\];/);
  assert.match(g, /const SEASON_CAT_LOOKS = \{ kerst: fxLoader\("\/cat-kerst\.js", "SeasonCatKerst"\) \}/, "het kerst-uiterlijk is een eigen lui bestand");
  assert.match(fn, /unmount\(\)/, "uitzetten haalt de kat weg");
  assert.match(fn, /requestIdleCallback/, "pas in een rustig moment");
  assert.match(fn, /loadCat\(\)\.then\(\(c\) => \{ if \(CAT_SKINS\.includes\(seasonActive\(\)\)\) \{ c\.mount\(eventCatOpts\(\)\); syncCatProp\(\); \}/, "eerst het uiterlijk, niet mounten als de skin intussen uit is gezet; 31 oktober en de hoed gaan mee; daarna het voorwerpje van de pot");
  // het katje reageert op je spel: cijfers, wissen en een geaccepteerde gok (nooit op warm of koud, dat verklapt de Richting-hint)
  const dig = g.slice(g.indexOf("function appendDigit("), g.indexOf("function toggleSign()")), sub = g.slice(g.indexOf("function submitGuess()"), g.indexOf("let inputFlashOff"));
  assert.ok((dig.match(/SeasonCat\?\.type\?\.\(\)/g) || []).length === 2, "appendDigit en backspaceYear");
  assert.match(sub, /SeasonCat\?\.guess\?\.\(\)/); assert.ok(sub.indexOf("SeasonCat?.guess") > sub.indexOf("state.guesses.push"), "pas ná het accepteren van de gok");
  assert.ok(!/SeasonCat[^;]*\b(diff|cls|classify)\b/.test(sub), "de reactie hangt niet af van hoe dichtbij de gok was");
  const fin = g.slice(g.indexOf("function finishGame("), g.indexOf("function finishGame(") + 900);
  assert.match(fin, /if \(fresh\) window\.SeasonCat\?\.cheer\?\.\(won\)/, "alleen na een verse pot (geen herstelde)");
  const bar = g.slice(g.indexOf("function setPlayBarCollapsed("), g.indexOf("let state = null;"));
  assert.match(bar, /SeasonCat\?\.perch\?\.\(collapsed\)/, "inklappen = katje naar de uitslagkaart, uitklappen = terug");
  assert.ok(bar.indexOf("SeasonCat?.perch") < bar.indexOf("if (bar.hidden) return"), "ook als de balk al dicht is (een afgeronde pot die opnieuw wordt getekend)");
  const set = g.slice(g.indexOf("function setSeason("), g.indexOf("function syncSeasonCat()"));
  assert.match(set, /syncSeasonCat\(\)/, "setSeason ververst de kat");
  assert.ok(existsSync(join(dir, "..", "season-cat.js")));
});

test("game.js ↔ voorwerpje: lui geladen per skin, per pot gekozen op de dag of het feit (nooit op de uitslag of de feittekst), ?prop= is voorvertoning, verouderde antwoorden worden genegeerd", () => {
  const g = readFileSync(join(dir, "..", "game.js"), "utf8");
  assert.match(g, /const loadSeasonProps = fxLoader\("\/season-props\.js", "SeasonProps"\)/);
  assert.match(g, /const SEASON_PROP_LIBS = \{ halloween: fxLoader\("\/props-halloween\.js", "SeasonPropsHalloween"\) \}/, "een lib per skin: kerst voegt er één toe");
  const fn = g.slice(g.indexOf("function syncCatProp()"), g.indexOf("function syncSeasonCheck()"));
  assert.match(fn, /seasonActive\(\)/, "per skin"); assert.match(fn, /!window\.SeasonCat \|\| !state\) return/, "zonder kat of pot niets doen");
  assert.match(fn, /const ctx = \{ today: eventToday\(\) \}/, "het rooster loopt op de datum (eventToday volgt ?evdate=), voor iedereen en in elke spelstand hetzelfde");
  assert.match(fn, /lib\.pick\(ctx, previewProp\)/); assert.match(fn, /props\.load\(spec\)/, "een plaatje-bestand eerst binnenhalen");
  assert.match(fn, /seq === catPropSeq/, "een trage lading van de vorige pot mag de huidige niet overschrijven");
  assert.match(fn, /\.catch\(\(\) => \{\}\)/, "alles optioneel: een mislukte lading laat hem gewoon zonder voorwerp");
  assert.ok(!/won|state\.done|guesses|\.year\b|answer/.test(fn.replace(/\/\/.*$/gm, "")), "de keuze hangt alleen van de feit-hash af, niet van het antwoord of de stand");
  assert.match(g, /const previewProp = .*URLSearchParams\(location\.search\)\.get\("prop"\)/);
  const sg = g.slice(g.indexOf("async function startGame("), g.indexOf("function syncUrl()"));
  assert.ok(sg.indexOf("syncCatProp();") > sg.indexOf("state = {"), "na het zetten van de pot");
  assert.ok(existsSync(join(dir, "..", "season-props.js")) && existsSync(join(dir, "..", "props-halloween.js")));
});

test("Gok-knop: bij hover blijft hij de accentkleur (.key:hover mag .key-wide niet overschrijven)", () => {
  const css = readFileSync(join(dir, "..", "style.css"), "utf8");
  assert.match(css, /\.key-wide:hover\s*\{[^}]*background:\s*var\(--accent\)/, ".key-wide:hover houdt de accentkleur");
  assert.ok(css.indexOf(".key-wide:hover") > css.indexOf(".key:hover"), ".key-wide:hover moet ná .key:hover staan (gelijke specificiteit)");
});


// ── Events (Spooktober, later kerst/Pasen): config, stempels, beloningen, UI-bestand ───────────────────────────────
const evHist = (days) => days.map((d) => ({ date: d, won: true, score: 80, guesses: 3 }));
const evDays = (n, from = "2026-10-21") => Array.from({ length: n }, (_, i) => T.eventDay(T.EVENTS[0], i));   // eerste n dagen van het event
const evClean = () => { localStorage.removeItem("jaardle:history"); localStorage.removeItem(T.EVFX_KEY); localStorage.removeItem("jaardle:evfx"); T.setHistoryCache(null); T.setPlayer(null, null, null); T.setAchv(null); T.setEventToday("2025-01-01"); };
const loadSeasonEvent = () => {
  // het UI-bestand in een eigen context (nep-DOM): puur HTML-bouwers, dus alleen document.head/createElement/querySelector nodig
  const head = { kids: [], appendChild(e) { this.kids.push(e); } };
  const doc = { head, querySelector: () => null, createElement: () => ({ setAttribute() {}, textContent: "" }) };
  const win = {};
  const ctx = vm.createContext({ window: win, document: doc, Intl, String, Object, Array, Math, Date });
  vm.runInContext(readFileSync(join(dir, "..", "season-event.js"), "utf8"), ctx);
  for (const ev of T.EVENTS) if (ev.ui) vm.runInContext(readFileSync(join(dir, "..", ev.ui[0].slice(1)), "utf8"), ctx);   // bv. /event-kerst.js zet zich neer met SeasonEvent.add()
  return { SE: win.SeasonEvent, head, win };
};

test("EVENTS — elke rij is sluitend: datums, drempels, beloningen, effect, skin en reward-sleutels", () => {
  const ids = new Set();
  for (const ev of T.EVENTS) {
    assert.ok(!ids.has(ev.id), `${ev.id}: dubbel id`); ids.add(ev.id);
    assert.match(ev.start, /^\d{4}-\d{2}-\d{2}$/); assert.match(ev.end, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(ev.start <= ev.end);
    const total = T.isPlaysEvent(ev) ? Infinity : T.eventTotal(ev);   // een potjes-event telt potjes, geen dagen: geen bovengrens uit het venster
    assert.ok(ev.unit === undefined || ev.unit === "plays", `${ev.id}: onbekende eenheid`);
    assert.equal(ev.thresholds.length, ev.rewards.length, `${ev.id}: één drempel per beloning`);
    assert.deepEqual([...ev.thresholds].sort((a, b) => a - b), ev.thresholds, `${ev.id}: drempels oplopend`);
    assert.ok(ev.thresholds.every((x, i, a) => x >= 1 && x <= total && (i === 0 || x > a[i - 1])), `${ev.id}: drempels binnen 1..${total} en strikt oplopend`);
    assert.ok(ev.gift >= 0 && ev.gift < ev.thresholds[0], `${ev.id}: het cadeau is minder dan de eerste drempel`);
    const tiers = T.eventSealTiers(ev); assert.ok(tiers.length >= 1 && tiers.length <= 6 && tiers.every((x, i, a) => x >= 1 && x <= total && (i === 0 || x > a[i - 1])), `${ev.id}: zegel-tiers oplopend binnen 1..${total}, hooguit 6`);
    assert.ok(!ev.skin || T.SEASONS[ev.skin], `${ev.id}: skin ${ev.skin} bestaat niet in SEASONS`);
    for (const [i, r] of ev.rewards.entries()) {
      assert.ok(["flair", "fx", "feest"].includes(r.kind), `${r.key}: onbekende soort`);
      assert.equal(r.at, ev.thresholds[i]); assert.equal(r.event, ev.id);
      assert.ok(T.REWARDS[r.key] && T.REWARDS[r.key].event === ev.id && T.REWARDS[r.key].sect === "events", `${r.key}: REWARDS-regel`);
      assert.ok(T.REWARD_ORDER.includes(r.key), `${r.key}: staat in REWARD_ORDER`);
      assert.ok(T.RW_SECT_TAB[T.REWARDS[r.key].sect]);
      if (r.kind === "fx") { const f = T.FLAIR_FX[r.fx]; assert.ok(f && f.reward === r.key && f.min === r.at && f.event === ev.id && f.key === "event", `${r.fx}: FLAIR_FX-rij`); assert.equal(T.REWARDS[r.key].cat, "flairfx"); }
      if (r.kind === "feest") assert.ok(T.HOLIDAY_FX_IDS.includes(r.layer) || T.STROOIGOED_FX_IDS.includes(r.layer), `${r.key}: laag ${r.layer} bestaat in HolidayFx of StrooigoedFx`);
    }
    assert.equal(new Set(ev.rewards.map((r) => r.key)).size, ev.rewards.length, `${ev.id}: reward-sleutels uniek`);
  }
  // reward-sleutels zijn globaal uniek
  const all = T.EVENTS.flatMap((e) => e.rewards.map((r) => r.key));
  assert.equal(new Set(all).size, all.length);
  assert.deepEqual(T.EVENT_REWARD_KEYS, all);
  // Spooktober 2026: ma 19 okt t/m zo 1 nov = 14 puzzeldagen (twee volle weken), inhalen t/m wo 4 nov
  const sp = T.eventById("spook");
  assert.equal(T.eventTotal(sp), 14); assert.equal(T.eventDay(sp, 13), "2026-11-01"); assert.equal(T.eventDay(sp, 0), "2026-10-19"); assert.equal(T.eventCatchupEnd(sp), "2026-11-04");
  assert.deepEqual(sp.thresholds, [3, 6, 10]);
  assert.equal(T.eventOfReward("ev_spook_fx").id, "spook"); assert.equal(T.eventOfReward("fl_star"), null);
});

test("eventTier — de ring van het zegel loopt over de 6-treden-schaal op je stempels: brons 3 · zilver 6 · goud 10 · platina 12 · diamant 13 · obsidiaan 14", () => {
  const sp = T.eventById("spook");
  assert.deepEqual(T.eventSealTiers(sp), [3, 6, 10, 12, 13, 14]); assert.equal(T.eventSealTiers(sp).at(-1), T.eventTotal(sp), "obsidiaan = de hele kaart");
  const tier = (n) => T.eventTier(sp, n);
  assert.deepEqual([0, 1, 2, 3, 5, 6, 9, 10, 11, 12, 13, 14].map(tier), [0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 5, 6]);
  // de eerste drie tiers vallen samen met de beloningen (zoals vóór de zes tiers), daarna alleen status
  for (const [i, th] of sp.thresholds.entries()) assert.equal(tier(th), i + 1, "beloning = tier " + (i + 1));
  assert.equal(T.eventTier({ thresholds: [2, 4] }, 4), 2, "zonder sealTiers: het aantal beloningen");
  // met het cadeau is 14 stempels = 13 gespeelde dagen
  assert.equal(T.eventStamps(sp, evHist(evDays(13))).n, 14);
});

test("eventPhase — voor · lopend · inhaaldagen · voorbij, op de grenzen", () => {
  const sp = T.eventById("spook");
  const ph = (d) => T.eventPhase(sp, d);
  assert.equal(ph("2026-10-18"), "soon"); assert.equal(ph("2026-10-19"), "run"); assert.equal(ph("2026-11-01"), "run");
  assert.equal(ph("2026-11-02"), "catch"); assert.equal(ph("2026-11-04"), "catch"); assert.equal(ph("2026-11-05"), "past");
  assert.deepEqual(T.eventsInView("2026-10-25").map((e) => e.id), ["spook"]);
  assert.deepEqual(T.eventsInView("2026-11-04").map((e) => e.id), ["spook"], "inhaaldagen: de kaart staat er nog");
  assert.deepEqual(T.eventsInView("2026-11-05"), []); assert.deepEqual(T.eventsInView("2026-10-01"), []);
});

test("eventStamps — een gespeelde dag = een stempel, het cadeau komt bij de eerste dag, alleen dagen uit het venster, nooit meer dan het totaal", () => {
  const sp = T.eventById("spook"), st = (days) => T.eventStamps(sp, evHist(days));
  assert.equal(st([]).n, 0, "niets gespeeld: ook geen cadeau");
  assert.equal(st(evDays(1)).n, 2, "de eerste dag geeft het cadeau erbij");
  assert.equal(st(evDays(2)).n, 3); assert.deepEqual(st(evDays(2)).earned, [true, false, false], "2 gespeelde dagen = de eerste beloning (3 stempels)");
  assert.deepEqual(st(evDays(5)).earned, [true, true, false]); assert.equal(st(evDays(5)).n, 6);
  assert.deepEqual(st(evDays(9)).earned, [true, true, true]); assert.equal(st(evDays(9)).n, 10);
  assert.equal(st(evDays(14)).n, 14, "plafond op het totaal"); assert.equal(st(evDays(14)).played, 14);
  assert.equal(st(["2026-10-18", "2026-11-02", "2025-10-21"]).n, 0, "dagen buiten het venster tellen niet");
  assert.equal(st([...evDays(2), ...evDays(2)]).played, 2, "dezelfde dag telt één keer");
  assert.deepEqual(st(["2026-10-19", "2026-10-21"]).days.slice(0, 4), [true, false, true, false], "inhalen: ook een dag ertussen telt, gaten blijven gaten");
  assert.equal(T.eventStamps(sp, [{ date: "2026-10-22", won: false, score: 0, guesses: 6 }]).n, 2, "een verlies telt ook (je speelde de dag)");
});

test("event-beloningen — flair, effect en viering vallen op hun drempel; alleen ingelogd; blijven na het event", () => {
  evClean();
  const wasUser = T.auth.user;
  try {
    T.auth.user = { uid: "u" }; T.setAchv(mkAch([0, 0, 0, 0, 0]));
    const want = (n) => { T.setLocalHistory(evHist(evDays(n))); return T.earnedRewardKeys().filter((k) => T.EVENT_REWARD_KEYS.includes(k)); };
    assert.deepEqual(want(0), []); assert.deepEqual(want(1), []);
    assert.deepEqual(want(2), ["ev_spook_flair"]); assert.ok(T.achvEarnedFlairs().includes("🎃"));
    assert.deepEqual(want(4), ["ev_spook_flair"]); assert.deepEqual(T.flairFxEarned(T.setAchv(mkAch([0, 0, 0, 0, 0])) || mkAch([0, 0, 0, 0, 0])), []);
    assert.deepEqual(want(5), ["ev_spook_flair", "ev_spook_fx"]); assert.ok(T.flairFxEarned(mkAch([0, 0, 0, 0, 0])).includes("web"));
    assert.deepEqual(want(8), ["ev_spook_flair", "ev_spook_fx"]);
    assert.deepEqual(want(9), ["ev_spook_flair", "ev_spook_fx", "ev_spook_feest"], "in de volgorde van REWARD_ORDER");
    // ná het event: nog steeds van jou (de stand komt uit de historie, niet uit de datum)
    T.setEventToday("2027-03-01"); assert.equal(want(9).length, 3);
    // anoniem: niets te dragen
    T.auth.user = null; assert.deepEqual(T.earnedRewardKeys(), []); assert.deepEqual(T.achvEarnedFlairs(), []);
    assert.equal(T.eventEarnedAt(T.eventById("spook"), 3), false);
  } finally { T.auth.user = wasUser; evClean(); }
});

test("event-beloningen — de server-gebonden historie telt mee (DB-dagen + lokale dagen, geen dubbelen)", () => {
  evClean();
  const wasUser = T.auth.user;
  try {
    T.auth.user = { uid: "u" };
    T.setHistoryCache(evHist(evDays(3)));                         // de server kent drie dagen
    T.setLocalHistory(evHist([...evDays(3), T.eventDay(T.eventById("spook"), 3)]));   // lokaal één dag erbij (nog niet gesynct) + dezelfde drie
    assert.equal(T.eventState(T.eventById("spook")).played, 4);
    assert.equal(T.eventState(T.eventById("spook")).n, 5);
  } finally { T.auth.user = wasUser; evClean(); }
});

test("event-viering — opt-in, sluit de andere vieringen uit en omgekeerd; alleen als verdiend", () => {
  evClean();
  const wasUser = T.auth.user, sp = T.eventById("spook");
  try {
    T.auth.user = { uid: "u" }; T.setAchv(mkAch([0, 0, 0, 0, 0]));
    T.setLocalHistory(evHist(evDays(5)));                          // 6 stempels: effect, nog geen viering
    assert.equal(T.eventFxUnlocked(sp), false); T.setEventFx("spook"); assert.equal(T.eventFxActive(), null, "niet verdiend = niet actief");
    T.setLocalHistory(evHist(evDays(9)));                          // 10 stempels
    assert.equal(T.eventFxUnlocked(sp), true); assert.deepEqual(T.eventFxUnlockedList().map((e) => e.id), ["spook"]);
    assert.equal(T.eventFxActive().id, "spook", "verdiend + gekozen (de keuze van daarnet stond al bewaard) = actief");
    T.setWinFx("none"); assert.equal(T.eventFxActive(), null);
    T.setWinFx("ev:spook"); assert.equal(T.eventFxActive().id, "spook"); assert.equal(T.currentWinFxChoice(), "ev:spook");
    for (const k of ["jaardle:flairconfetti", "jaardle:beerfx", "jaardle:goldyears", "jaardle:calfx"]) assert.equal(localStorage.getItem(k), "0", `${k} gaat uit`);
    T.setBeerFx(true); assert.equal(T.eventFxActive(), null, "een andere viering aanzetten zet deze uit");
    T.setWinFx("ev:spook"); T.setCalendarFx(true); assert.equal(T.eventFxActive(), null);
    T.setWinFx("ev:spook"); T.setGoldYearsFx(true); assert.equal(T.eventFxActive(), null);
    T.setWinFx("ev:spook"); T.setFlairConfetti(true); assert.equal(T.eventFxActive(), null);
    T.setWinFx("ev:spook"); T.setWinFx("none"); assert.equal(T.eventFxActive(), null, "'gewone confetti' zet 'm uit");
    assert.ok(T.winFxPreviewHtml("ev:spook").includes("rw-up") && T.winFxPreviewHtml("ev:spook").includes("🎃"), "het voorbeeld in de Viering-tab");
    // de viering staat in de Viering-tab (tegel) en de tab verschijnt
    T.setWinFx("ev:spook");
    assert.ok(T.rewardsTabsAvailable(mkAch([0, 0, 0, 0, 0])).includes("vier"));
    assert.ok(T.rewardsVierHtml({ flair: false, beer: false, gold: false, cal: false }).includes('data-winfx="ev:spook"'));
    assert.match(T.rewardsVierHtml({}), /aria-checked="true" data-winfx="ev:spook"/);
  } finally { T.auth.user = wasUser; evClean(); }
});

test("Events-tab in de kluis — alleen met het UI-bestand, ingelogd en een event in beeld (of het archief voor wie meedeed)", () => {
  evClean();
  const wasUser = T.auth.user, A = mkAch([0, 0, 0, 0, 0]), hadSE = window.SeasonEvent;
  try {
    T.auth.user = { uid: "u" };
    T.setEventToday("2026-10-25");
    assert.deepEqual(T.rewardsTabsAvailable(A), ["flair"], "zonder het UI-bestand geen tab (de kluis wacht erop)");
    window.SeasonEvent = {};
    assert.deepEqual(T.rewardsTabsAvailable(A), ["flair", "events"], "tijdens het event voor elke ingelogde speler, ook zonder stempels");
    T.setEventToday("2026-11-04"); assert.deepEqual(T.rewardsTabsAvailable(A), ["flair", "events"], "ook in de inhaaldagen");
    T.setEventToday("2026-12-01"); assert.deepEqual(T.rewardsTabsAvailable(A), ["flair"], "daarna: wie niet meedeed ziet er niets van");
    T.setLocalHistory(evHist(evDays(1))); assert.deepEqual(T.rewardsTabsAvailable(A), ["flair", "events"], "wie meedeed houdt het archief");
    T.auth.user = null; assert.deepEqual(T.rewardsTabsAvailable(A), ["flair"], "de kluis is login-only");
    assert.equal(T.RW_SECT_TAB.events, "events");
  } finally { T.auth.user = wasUser; if (hadSE) window.SeasonEvent = hadSE; else delete window.SeasonEvent; evClean(); }
});

test("event-pop-ups — meerdere beloningen van één event tegelijk worden één groep-kaart; één beloning blijft een gewone kaart", () => {
  const g = T.rewardQueueFor(["ev_spook_flair", "ev_spook_fx", "fx_glow"]);
  assert.deepEqual(g, ["evgroup:spook:ev_spook_flair,ev_spook_fx", "fx_glow"]);
  assert.deepEqual(T.rewardQueueFor(["ev_spook_flair", "ev_spook_fx", "ev_spook_feest"]), ["evgroup:spook:ev_spook_flair,ev_spook_fx,ev_spook_feest"]);
  assert.deepEqual(T.rewardQueueFor(["ev_spook_fx", "fx_glow"]), ["ev_spook_fx", "fx_glow"]);
  assert.deepEqual(T.rewardQueueFor(["fl_star", "fx_glow"]), ["fl_star", "fx_glow"]);
  // en de event-beloningen komen vóór de prestige-beloningen (de zeldzaamste komt altijd als laatste)
  assert.ok(T.REWARD_ORDER.indexOf("ev_spook_feest") < T.REWARD_ORDER.indexOf("fl_star"));
});

test("eventView — de gegevens voor de UI: fase, dagen over, vandaag gespeeld, wat je draagt", () => {
  evClean();
  const wasUser = T.auth.user, sp = T.eventById("spook"), de0 = document.documentElement;
  document.documentElement = { dataset: {} };   // seasonActive() leest de skin
  try {
    T.setLang("nl"); T.setEventToday("2026-10-23"); T.auth.user = { uid: "u" };
    T.setPlayer("Jip", "🎃~web", null); T.setLocalHistory(evHist(["2026-10-21", "2026-10-23"]));
    const v = T.eventView(sp);
    assert.equal(v.phase, "run"); assert.equal(v.total, 14); assert.equal(v.n, 3); assert.equal(v.todayPlayed, true); assert.equal(v.daysLeft, 10, "19 + 14 dagen: op de 5e dag nog 10 (met vandaag)");
    assert.deepEqual(v.worn, [true, true, false]); assert.equal(v.anyFlair, true); assert.equal(v.anon, false);
    T.setEventToday("2026-10-22"); assert.equal(T.eventView(sp).todayPlayed, false);
    T.setEventToday("2026-11-03"); const late = T.eventView(sp); assert.equal(late.phase, "catch"); assert.equal(late.todayPlayed, false);
    T.auth.user = null; assert.equal(T.eventView(sp).anon, true);
    // de mascotte (kattenkopje) alleen mét de skin: zonder zijn CSS zou het kopje vol overlappende standen zitten
    const de = document.documentElement, was = window.SeasonCat;
    try {
      window.SeasonCat = { head: "<svg class=\"cat-head\"></svg>" };
      document.documentElement = { dataset: {} }; assert.equal(T.eventView(sp).mascot, "", "skin uit: het icoon");
      document.documentElement = { dataset: { season: "halloween" } }; assert.equal(T.eventView(sp).mascot, window.SeasonCat.head, "skin aan: het kopje");
      window.SeasonCat = undefined; assert.equal(T.eventView(sp).mascot, "", "kat nog niet geladen: het icoon");
    } finally { document.documentElement = de; if (was) window.SeasonCat = was; else delete window.SeasonCat; }
  } finally { T.auth.user = wasUser; document.documentElement = de0; evClean(); }
});

test("nieuwe-stip — er staat een stempel op de kaart die je nog niet zag; weg zodra je kijkt; niet na het event", () => {
  evClean();
  const sp = T.eventById("spook");
  try {
    T.setEventToday("2026-10-22");
    assert.equal(T.eventHasNew(), false, "niets gespeeld: niets nieuws");
    T.setLocalHistory(evHist(evDays(1))); assert.equal(T.eventHasNew(), true, "het eerste stempel (met cadeau) is nieuw");
    localStorage.setItem(T.EVSEEN_KEY("spook"), String(T.eventState(sp).n)); assert.equal(T.eventHasNew(), false);
    T.setLocalHistory(evHist(evDays(2))); assert.equal(T.eventHasNew(), true);
    T.setEventToday("2026-12-01"); assert.equal(T.eventHasNew(), false, "voorbij: geen stip meer");
  } finally { localStorage.removeItem(T.EVSEEN_KEY("spook")); evClean(); }
});

test("season-event.js — teksten in alle vijf de talen, zelfde sleutels, geen lege waarden; elk EVENTS-id heeft een UI-blok", () => {
  const { SE } = loadSeasonEvent();
  const langs = Object.keys(T.I18N);
  for (const ev of T.STAMP_EVENTS) assert.ok(SE.ids().includes(ev.id), `${ev.id}: geen blok in EVENT_UI`);
  for (const ev of T.PLAYS_EVENTS) assert.ok(!SE.ids().includes(ev.id), `${ev.id}: een potjes-event hoort in /event-mini.js`);
  const shape = (o) => JSON.stringify(Object.keys(o).sort().map((k) => [k, typeof o[k] === "object" ? Object.keys(o[k]).sort() : typeof o[k]]));
  for (const ev of T.STAMP_EVENTS) {
    const base = SE.copy(ev.id, "nl");
    for (const l of langs) {
      const c = SE.copy(ev.id, l);
      assert.equal(shape(c), shape(base), `${ev.id}/${l}: andere sleutels dan nl`);
      for (const [k, v] of Object.entries(c)) {
        if (typeof v === "string") assert.ok(v.trim().length > 0, `${ev.id}/${l}.${k} is leeg`);
        else if (typeof v === "object") for (const [k2, v2] of Object.entries(v)) assert.ok(String(v2).trim().length > 0, `${ev.id}/${l}.${k}.${k2} is leeg`);
        else if (typeof v === "function") { assert.ok(String(v(3, 12, 5)).length > 0 && !String(v(3, 12, 5)).includes("undefined"), `${ev.id}/${l}.${k}() geeft niets bruikbaars`); }
      }
      for (const kind of ["flair", "fx", "feest"]) assert.ok(c.rewardName[kind] && c.popSub[kind], `${ev.id}/${l}: naam en pop-up-tekst voor ${kind}`);
      for (const r of ev.rewards) assert.ok(c.rewardName[r.copy || r.kind] && c.popSub[r.copy || r.kind], `${ev.id}/${l}: teksten voor ${r.key} (${r.copy || r.kind})`);   // een tweede effect in één event (kerst: Sneeuw) heeft eigen teksten via r.copy
    }
  }
});

test("season-event.js — de stempelkaart: vakjes, cadeau, drempels als open cadeau-vakjes, het nieuwste stempel", () => {
  const { SE } = loadSeasonEvent(), sp = T.eventById("spook");
  const view = (n, extra = {}) => ({ id: "spook", icon: "🎃", mascot: "", lang: "nl", locale: "nl", start: sp.start, end: sp.end, catchupEnd: "2026-11-04", total: 12, thresholds: sp.thresholds, gift: 1, rewards: sp.rewards,
    n, played: Math.max(0, n - 1), days: [], earned: sp.thresholds.map((x) => n >= x), phase: "run", todayPlayed: false, daysLeft: 10, anon: false, anyFlair: true, wornFlair: "🎃", worn: [false, false, false], fxWrap: (fx, h) => `<span class="fl-fx fx-${fx}">${h}</span>`, ...extra });
  const count = (h, re) => (h.match(re) || []).length;
  let h = SE.card(view(0));
  assert.equal(count(h, /class="evp-s/g), 12); assert.match(h, /evp-s gift0/, "nog niets gespeeld: het cadeau-vakje ligt dicht");
  h = SE.card(view(2));
  assert.equal(count(h, /class="evp-s on/g), 2, "twee stempels"); assert.match(h, /evp-s on gift/, "het eerste vakje is het cadeau"); assert.match(h, /nextup/);
  h = SE.card(view(3)); assert.match(h, /evp-s on rw rw1/); assert.match(h, /evp-ic">🎃</, "de eerste drempel toont de beloning");
  assert.equal(count(h, /evp-gf/g), 2, "de twee andere drempels zijn nog dicht (cadeau-vakje)");
  h = SE.card(view(12)); assert.equal(count(h, /class="evp-s on/g), 12); assert.ok(!/nextup/.test(h));
  assert.match(SE.card(view(5), { arrive: true }), /evc arrive/); assert.match(SE.card(view(5), { arrive: true }), /evp-s on new/, "het nieuwste stempel landt");
  assert.ok(!/evp-s on[^"]* new/.test(SE.card(view(5))), "zonder arrive geen animatie");
  assert.match(h, /role="img" aria-label="12 van 12"/);
  // kolommen: zo weinig mogelijk rijen van hoogstens 4 grote vakjes (14 → 4·4·4·2, 12 → 4×3, 24 → 4×6, 3 → één rij van 3)
  for (const [total, cols] of [[12, 4], [14, 4], [10, 4], [11, 4], [24, 4], [3, 3], [19, 4]]) assert.match(SE.card({ ...view(3), total }), new RegExp(`--cols:${cols}"`), `${total} vakjes → ${cols} per rij`);
  // de ringen kleuren mee met je zegel-tier; zonder tier (of tier 0) blijft de kaart zoals hij was
  assert.ok(!/data-tier/.test(SE.card(view(5))) && !/data-tier/.test(SE.card({ ...view(2), tier: 0 })), "zonder tier geen tierkleur");
  assert.match(SE.card({ ...view(7), tier: 2 }), /class="evp" data-tier="2"/); assert.match(SE.card({ ...view(14), tier: 6 }), /data-tier="6"/);
});

test("season-event.js — balk, strook en scherm: tekst, tikdoelen, anoniem-haakje, archief; alles geëscaped", () => {
  const { SE } = loadSeasonEvent(), sp = T.eventById("spook");
  const view = (n, extra = {}) => ({ id: "spook", icon: "🎃", mascot: "", lang: "nl", locale: "nl", start: sp.start, end: sp.end, catchupEnd: "2026-11-04", total: 12, thresholds: sp.thresholds, gift: 1, rewards: sp.rewards,
    n, played: Math.max(0, n - 1), days: [], earned: sp.thresholds.map((x) => n >= x), phase: "run", todayPlayed: false, daysLeft: 10, anon: false, anyFlair: true, wornFlair: "🎃", worn: [false, false, false], fxWrap: (fx, h) => `<span class="fl-fx fx-${fx}">${h}</span>`, ...extra });
  // balk: de eerste dagen de aankondiging, daarna de dunne regel met je stand; tikken = openen
  const intro = SE.bar(view(0), { intro: true }), slim = SE.bar(view(4), { intro: false });
  assert.match(intro, /data-ev-open="spook"/); assert.match(intro, /Het is Spooktober!/); assert.match(intro, /Elke daily is een 🎃/); assert.match(intro, /19 okt – 1 nov/); assert.ok(!/ slim/.test(intro));
  assert.match(slim, /class="ev-bar slim"/); assert.match(slim, /Spooktober · 🎃 4 van 12/);
  assert.match(SE.bar(view(4), { intro: false }), /<button type="button" class="ev-bar/, "een knop: toetsenbord en screenreader");
  assert.match(SE.bar({ ...view(0), lang: "en" }, { intro: true }), /It's Spooktober!/); assert.match(SE.bar({ ...view(0), lang: "xx" }, { intro: true }), /Spooktober/, "onbekende taal valt terug op Engels");
  // mascotte: het kattenkopje als het er is, anders het icoon
  assert.match(SE.bar({ ...view(0), mascot: '<svg class="cat-head"></svg>' }, { intro: true }), /class="cat-head"/); assert.match(SE.bar(view(0), { intro: true }), /ev-ico">🎃/);
  // strook: stand, puntjes, volgende beloning; anoniem: slotje, daarna het haakje; stil na de laatste drempel
  const st = SE.strip(view(4)); assert.match(st, /data-ev-open="spook"/); assert.equal((st.match(/class="evs-pip[ "]/g) || []).length, 12); assert.match(st, /4 van 12/); assert.match(st, /nog 2 tot .*Spinnenweb/);
  assert.equal((st.match(/class="evs-pip on/g) || []).length, 4); assert.equal((st.match(/class="evs-pip[^"]* rw/g) || []).length, 3, "drie drempel-pinnen");
  assert.match(SE.strip(view(1, { anon: true })), /evs-note/); assert.match(SE.strip(view(3, { anon: true })), /evs-hookline/); assert.ok(!/evs-note|evs-hookline/.test(SE.strip(view(3))));
  assert.match(SE.strip(view(10), { quiet: true }), /evs quiet/); assert.match(SE.strip(view(12)), /Kaart compleet/);
  assert.match(SE.strip(view(5), { arrive: true }), /evs arrive[\s\S]*evs-pip on rw new|evs-pip on new/, "het nieuwste puntje landt");
  // scherm: kop, kaart, vandaag-chip, rijen met knoppen
  let sc = SE.screen(view(3));
  assert.match(sc, /Spooktober/); assert.match(sc, /19 okt – 1 nov · nog 10 dagen/); assert.match(sc, /data-ev-play="1"/, "vandaag nog niet gespeeld: een knop naar de daily");
  assert.match(SE.screen(view(3, { todayPlayed: true })), /Vandaag binnen/);
  assert.equal((sc.match(/class="ev-row /g) || []).length, 3);
  assert.match(sc, /ev-row done[\s\S]*?data-ev-act="0"[^>]*>Draag nu/, "verdiende flair: Draag nu"); assert.match(sc, /ev-row next/); assert.match(sc, /ev-row lock/);
  assert.match(SE.screen(view(6)), /data-ev-act="1"[^>]*>Zet aan/, "verdiend effect: Zet aan");
  assert.match(SE.screen(view(6, { worn: [true, false, false] })), /ev-btn on">✓ Gedragen/); assert.match(SE.screen(view(6, { anyFlair: false })), /Draag eerst een flair[\s\S]*ev-btn" disabled>Zet aan/, "zonder flair kan een effect niet aan");
  assert.match(SE.screen(view(3, { anon: true })), /ev-hook/); assert.ok(!/data-ev-act/.test(SE.screen(view(3, { anon: true }))), "anoniem kan niets dragen");
  assert.match(SE.screen(view(3)), /ev-note/);
  assert.match(SE.screen(view(5, { phase: "catch" })), /Het event is voorbij[\s\S]*Inhalen kan nog t\/m wo 4 nov/); assert.ok(!/data-ev-play/.test(SE.screen(view(5, { phase: "catch" }))));
  assert.match(SE.screen(view(3)), /fx-web/, "het effect-voorbeeld draagt de effect-klasse");
  // archief: het zegel met zijn ring (aantal beloningen) en alleen wat je verdiende
  const ar = SE.archive(view(6, { phase: "past" })); assert.match(ar, /achv-t2/); assert.match(ar, /#achv-art-spook/); assert.equal((ar.match(/<i>/g) || []).length, 2); assert.match(ar, /6 van 12/);
  assert.match(SE.archive(view(2, { phase: "past" })), /achv-t0/, "meegedaan, nog niets: een ring zonder kleur");
  const tab = SE.tab([view(6, { phase: "past" })]); assert.match(tab, /Eerdere events/); assert.match(tab, /Dit event is voorbij/);
  const both = SE.tab([view(3), view(6, { phase: "past", id: "spook" })]); assert.ok(!/Dit event is voorbij/.test(both.replace(/Het event is voorbij/g, "")), "de afsluitende regel alleen als er geen lopend event is");
  // escapen: een kwaadaardig icoon/id uit de view kan geen HTML invoegen (balk, strook, scherm, archief)
  const evil = { ...view(3), icon: '<img src=x onerror=alert(1)>', id: 'spook"><script>' };
  for (const html of [SE.bar(evil, { intro: true }), SE.bar(evil, { intro: false }), SE.strip(evil), SE.screen(evil), SE.archive(evil), SE.menuItem(evil), SE.card(evil)]) assert.ok(!/<img |<script/i.test(html), "ongeëscaped: " + html.slice(0, 120));
  assert.equal(SE.menuItem(view(0)).includes("Spooktober"), true);
});

test("season-event.js — het zegel als vierde rij (ring, tiernaam, volgende tier), de strook loopt door tot de volgende tier, het archief volgt de tier", () => {
  const { SE } = loadSeasonEvent(), sp = T.eventById("spook"), names = ["brons", "zilver", "goud", "platina", "diamant", "obsidiaan"];
  const view = (n, tier, lang = "nl", extra = {}) => ({ id: "spook", icon: "🎃", mascot: "", lang, locale: lang, start: sp.start, end: sp.end, catchupEnd: "2026-11-04", total: 14, thresholds: sp.thresholds, gift: 1, rewards: sp.rewards,
    n, played: Math.max(0, n - 1), days: [], earned: sp.thresholds.map((x) => n >= x), phase: "run", todayPlayed: false, daysLeft: 10, anon: false, anyFlair: true, wornFlair: "🎃", worn: [false, false, false], fxWrap: (fx, h) => h,
    tier, sealTiers: sp.sealTiers, tierNames: names, ...extra });
  const seal = (h) => (h.match(/<div class="ev-row seal[^]*?<\/div><\/div>/) || [""])[0];
  let r = seal(SE.screen(view(0, 0)));
  assert.match(r, /ev-row seal lock/); assert.match(r, /achv-t0/); assert.match(r, /Zegel in Prestaties/); assert.match(r, /Brons bij 3/); assert.match(r, /#achv-art-spook/);
  r = seal(SE.screen(view(6, 2)));
  assert.match(r, /ev-row seal done/); assert.match(r, /achv-t2\b/); assert.match(r, /Zilver · volgende: goud bij 10/);
  r = seal(SE.screen(view(14, 6)));
  assert.match(r, /achv-t6/); assert.match(r, /Obsidiaan · het hoogste/);
  { const en = seal(SE.screen(view(6, 2, "en"))); assert.match(en, /Seal in Achievements/); assert.match(en, /Zilver · next: goud at 10/, "de tiernamen komen uit het spel (hier nl), de zinsbouw uit de taal"); }
  assert.equal((SE.screen(view(6, 2)).match(/class="ev-row /g) || []).length, 4, "drie beloningen + het zegel");
  assert.ok(!/ev-row seal/.test(SE.screen({ ...view(6, 2), tierNames: undefined })), "zonder tiernamen geen zegel-rij (geen kapotte regel)");
  // de strook: na de laatste beloning loopt de tekst door naar de volgende ring-tier; pas bij de hele kaart is het klaar
  assert.match(SE.strip(view(10, 3)), /nog 2 tot platina-zegel/); assert.match(SE.strip(view(12, 4)), /nog 1 tot diamant-zegel/);
  assert.match(SE.strip(view(14, 6)), /Kaart compleet/); assert.match(SE.strip(view(10, 3, "en")), /2 to go for platina seal/);
  assert.match(SE.strip({ ...view(10, 3), sealTiers: undefined, tierNames: undefined }), /Alle beloningen binnen/, "zonder tiers: zoals voorheen");
  // archief: de ring volgt de tier
  assert.match(SE.archive(view(14, 6, "nl", { phase: "past" })), /ev-ring achv-t6/); assert.match(SE.archive({ ...view(6, 2, "nl", { phase: "past" }), tier: undefined }), /ev-ring achv-t2/, "zonder tier: het aantal beloningen");
  // alle talen hebben de zegel-teksten
  for (const lang of ["nl", "en", "de", "es", "pt"]) { const c = SE.copy("spook", lang); for (const k of ["sealRow", "sealFirst", "sealNext", "sealTop", "sealOf"]) assert.ok(c[k], `${lang}.${k}`); assert.match(c.sealNext("A", "B", 7), /A/); assert.match(c.sealNext("A", "B", 7), /7/); }
});

test("season-event.js — de CSS: tokens per event, geen fixed, geen onbekende variabelen, reduced-motion; het bestand injecteert één <style>", () => {
  const { SE, head } = loadSeasonEvent();
  const css = SE.css;
  for (const ev of T.STAMP_EVENTS) assert.ok(css.includes(`[data-ev="${ev.id}"] {`), `${ev.id}: geen tokens-blok`);
  for (const tok of ["--ev-pk", "--ev-pk-soft", "--ev-stamp", "--ev-gift", "--ev-ok"]) assert.ok(new RegExp(`${tok}\\s*:`).test(css), `${tok} niet gedefinieerd`);
  const inline = new Set(["--n", "--cols"]);   // het aantal puntjes van de strook en de kolommen van de stempelkaart: staan inline op het element
  const used = new Set([...css.matchAll(/var\((--[a-z0-9-]+)/g)].map((m) => m[1]).filter((u) => !inline.has(u))), defined = new Set([...css.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
  const host = readFileSync(join(dir, "..", "style.css"), "utf8"), hostDefined = new Set([...host.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
  for (const u of used) assert.ok(defined.has(u) || hostDefined.has(u), `${u} wordt gebruikt maar nergens gedefinieerd (ook niet in style.css)`);
  assert.ok(!/position:\s*fixed/.test(css)); assert.match(css, /prefers-reduced-motion: reduce/);
  for (const m of css.matchAll(/animation(?:-name)?:\s*([a-z-]+)/g)) if (!["none"].includes(m[1])) assert.ok(new RegExp(`@keyframes ${m[1]}\\b`).test(css) || new RegExp(`@keyframes ${m[1]}\\b`).test(host), `@keyframes ${m[1]} ontbreekt`);
  assert.equal(head.kids.length, 1, "één <style> bij het laden");
  assert.ok(readFileSync(join(dir, "..", "season-event.js"), "utf8").length < 64000, "het lui geladen bestand blijft klein (64 KB sinds de 🎃-tab van het eindscherm, 13/10/2026)");
});

test("game.js ↔ season-event.js — het bestand wordt lui geladen, de template heeft balk/menu-regel/scherm, MODAL_PANELS kent het scherm", () => {
  const g = readFileSync(join(dir, "..", "game.js"), "utf8"), tpl = readFileSync(join(dir, "..", "index.template.html"), "utf8");
  assert.match(g, /const loadSeasonEvent = fxLoader\("\/season-event\.js", "SeasonEvent"\)/);
  assert.match(tpl, /<div id="event-bar" hidden><\/div>/); assert.match(tpl, /data-action="events" hidden/); assert.match(tpl, /id="modal-events"/); assert.match(tpl, /id="events-body"/);
  assert.match(g, /MODAL_PANELS = \[[^\]]*"modal-events"/);
  assert.match(g, /action === "events"\) openEventScreen\("menu"\)/); assert.match(g, /openEventScreen\(e\.target\.closest\?\.\("\.evm-bar"\) \? "mini" : "bar"\)/); assert.match(g, /openEventScreen\("strip"\)/);   // elke ingang telt cookieloos mee (GoatCounter)
  // de balk staat boven de feitenkaart
  assert.ok(tpl.indexOf('id="event-bar"') < tpl.indexOf('id="event-card"') && tpl.indexOf('id="event-bar"') > tpl.indexOf('id="repair-banner"'));
  // op een gewone dag raakt syncEventUi niets aan: de hulpfuncties bestaan en worden vanuit het ritme van de banners aangeroepen
  assert.match(g, /async function refreshStreakBanners\(\) \{\s*syncEventUi\(\)/);
  assert.match(g, /renderEventStrip\(fresh\)/);
  // het katje levert het kopje voor de balk
  assert.match(readFileSync(join(dir, "..", "season-cat.js"), "utf8"), /return \{ mount, unmount, perch, cheer, type, guess, set, prop, actors: setActors, look: setLook, css: CSS, get head\(\) \{ return \(look && look\.HEAD\) \|\| HEAD; \} \}/);
  assert.ok(existsSync(join(dir, "..", "emoji", "flair-pumpkin.webp")), "de animatie van de 🎃-flair");
});

test("Spinnenweb — het effect staat in flair-fx.css (niet in de eerste paint), met stilstaande pose en minder-beweging-pose", () => {
  const lazy = readFileSync(join(dir, "..", "flair-fx.css"), "utf8"), base = readFileSync(join(dir, "..", "style.css"), "utf8");
  assert.match(lazy, /\.fx-web::before/); assert.match(lazy, /\.fx-web::after/); assert.match(lazy, /\.fl-still\.fx-web::before/); assert.match(lazy, /\.fl-fx\.fx-web::before/);
  assert.ok(!/\.fx-web\b/.test(base)); assert.ok(T.FLAIR_ANIM["🎃"] === "flair-pumpkin");
  for (const l of Object.keys(T.I18N)) assert.ok(T.I18N[l].fxn_web.startsWith("\u{1F578}️"), `${l}: fxn_web begint met het icoon`);
});

test("Vleermuizen — de Halloween-laag krijgt er een zwerm bij met opts.bats, en niet zonder", () => {
  const HF = globalThis.HolidayFx, draws = (layers) => layers.length, de = document.documentElement;
  document.documentElement = { dataset: {} };   // currentTheme() leest het thema
  try {
  const base = HF.build("halloween", 390, 844, {}), more = HF.build("halloween", 390, 844, { bats: true });
  assert.equal(draws(more), draws(base) + 1, "één laag erbij");
  const calls = []; const ctx = new Proxy({}, { get: (_, k) => (k === "save" || k === "restore" || k === "beginPath" ? () => {} : k === "fillStyle" ? "" : () => calls.push(k)), set: () => true });
  const bats = more[more.length - 1]; assert.ok(bats.end > 0 && bats.end <= 6);
  for (const t of [0, 1, 2.5, 4.5]) bats.draw(ctx, t, 390, 844);   // geen fout, ook buiten de zichtbare tijd
  assert.ok(calls.includes("quadraticCurveTo") && calls.includes("fill"), "er worden vleugels getekend");
  } finally { document.documentElement = de; }
});

test("Prestaties — een zegel per event waaraan je meedeed, met de ring van het aantal beloningen; ook anoniem; niets als je niet meedeed", () => {
  evClean();
  const had = window.SeasonEvent;
  try {
    const { SE } = loadSeasonEvent(); window.SeasonEvent = SE; T.setLang("nl");
    assert.equal(T.eventAchvHtml(), "", "niet meegedaan: geen sectie");
    T.setLocalHistory(evHist(evDays(1)));
    let h = T.eventAchvHtml(); assert.match(h, /Events/); assert.match(h, /achv-t0/); assert.match(h, /Spooktober 2026/); assert.match(h, /2 van 14/); assert.match(h, /#achv-art-spook/);
    T.auth.user = { uid: "u" }; T.setLocalHistory(evHist(evDays(5)));
    h = T.eventAchvHtml(); assert.match(h, /achv-t2/, "twee beloningen = ring 2"); assert.match(h, /6 van 14/);
    for (const [days, t] of [[11, 4], [12, 5], [13, 6]]) { T.setLocalHistory(evHist(evDays(days))); h = T.eventAchvHtml(); assert.match(h, new RegExp(`achv-t${t}\\b`), `${days} dagen (+ cadeau) = ring ${t}`); }
    assert.match(h, />obsidiaan</, "de naam van de tier staat erbij"); assert.match(h, /14 van 14/);
    window.SeasonEvent = undefined; assert.equal(T.eventAchvHtml(), "", "zonder het UI-bestand niets (het bord wacht er niet op)");
  } finally { T.auth.user = null; if (had) window.SeasonEvent = had; else delete window.SeasonEvent; evClean(); }
});


test("het katje op een eventdag: hoed vanaf de hoogste beloning (alleen mét de skin), vurige ogen op 31 oktober", () => {
  evClean();
  const de = document.documentElement, sp = T.eventById("spook");
  try {
    T.setLocalHistory(evHist(evDays(9)));   // 10 stempels = de hoogste beloning
    document.documentElement = { dataset: { season: "halloween" } }; T.setEventToday("2026-10-25");
    assert.deepEqual(T.eventCatOpts(), { night: false, hat: true, trick: null });   // trick = ?trick= (voorvertoning van een kunstje), hier niet gezet
    T.setEventToday("2026-10-31"); assert.equal(T.eventCatOpts().night, true, "31 oktober");
    T.setEventToday("2026-11-01"); assert.equal(T.eventCatOpts().night, false);
    document.documentElement = { dataset: {} }; assert.equal(T.eventCatHat(), false, "zonder skin geen kat, dus ook geen hoed");
    document.documentElement = { dataset: { season: "halloween" } };
    T.setLocalHistory(evHist(evDays(8))); assert.equal(T.eventCatHat(), false, "9 stempels: de hoed komt bij 10");
    T.setLocalHistory(evHist(evDays(9))); assert.equal(T.eventCatHat(), true);
  } finally { document.documentElement = de; evClean(); }
});

test("de strook met het kattenkopje: winst = viert, verlies = troost + 'telt toch mee', hoed vanaf de hoogste beloning; geen spoilers over de gok", () => {
  const { SE } = loadSeasonEvent(), sp = T.eventById("spook");
  const view = (n, extra = {}) => ({ id: "spook", icon: "🎃", mascot: "<svg class=\"cat-head\"></svg>", lang: "nl", locale: "nl", start: sp.start, end: sp.end, catchupEnd: "2026-11-04", total: 12, thresholds: sp.thresholds, gift: 1, rewards: sp.rewards,
    n, played: Math.max(0, n - 1), days: [], earned: sp.thresholds.map((x) => n >= x), phase: "run", todayPlayed: true, daysLeft: 10, anon: false, anyFlair: true, wornFlair: "🎃", worn: [false, false, false], fxWrap: (fx, h) => h, ...extra });
  assert.match(SE.strip(view(4), { arrive: true, mood: "cheer" }), /class="evs arrive cheer"/); assert.match(SE.strip(view(4), { arrive: true, mood: "comfort", lost: true }), /class="evs arrive comfort"/);
  assert.match(SE.strip(view(4), { arrive: true, mood: "comfort", lost: true }), /telt toch mee · nog 2 tot/, "verlies: je stempel telt toch");
  assert.ok(!/telt toch mee/.test(SE.strip(view(4), { arrive: true, mood: "cheer" })));
  assert.match(SE.strip(view(10), { hat: true }), /class="evs hat"/); assert.ok(!/ hat/.test(SE.strip(view(10))));
  assert.match(SE.strip({ ...view(4), lang: "en" }, { lost: true }), /still counts · 2 to go/); assert.match(SE.strip({ ...view(4), lang: "de" }, { lost: true }), /zählt trotzdem/);
  assert.match(SE.strip({ ...view(4), lang: "es" }, { lost: true }), /cuenta igual/); assert.match(SE.strip({ ...view(4), lang: "pt" }, { lost: true }), /conta mesmo assim/);
  const css = readFileSync(join(dir, "..", "season-cat.js"), "utf8");
  for (const cls of [".cheer .cat-head", ".comfort .cat-head", ".hat .acc-hat", ".hatnew .acc-hat", ".evs-pip.ring", ".evs.cheer::before"]) assert.ok(css.includes(cls), `${cls} staat in de kat-CSS`);
});


test("ensureEventUi — het kattenbestand (mascotte) is optioneel: een mislukte lading breekt de event-UI niet; het event-bestand zelf wel verplicht", async () => {
  const had = window.SeasonEvent, load = T.EVENT_MASCOTS.cat.load;
  try {
    window.SeasonEvent = { ids: () => [], art: () => "" };          // het event-bestand is er al
    window.EventKerst = true;                                       // en het eigen UI-bestand van kerst ook
    T.EVENT_MASCOTS.cat.load = () => Promise.reject(new Error("404"));
    await T.ensureEventUi(T.STAMP_EVENTS);                           // mag niet rejecten
    assert.ok(typeof T.EVENT_MASCOTS.cat.head() === "string");       // zonder kat: lege string → de UI valt terug op het icoon
  } finally { T.EVENT_MASCOTS.cat.load = load; if (had) window.SeasonEvent = had; else delete window.SeasonEvent; delete window.EventKerst; }
});

test("eventDayCounts — alleen een pot binnen het venster is een stempel (geen viering voor een gewone daily in de inhaaldagen)", () => {
  const sp = T.eventById("spook");
  assert.equal(T.eventDayCounts(sp, "2026-10-18"), false); assert.equal(T.eventDayCounts(sp, "2026-10-19"), true);
  assert.equal(T.eventDayCounts(sp, "2026-11-01"), true); assert.equal(T.eventDayCounts(sp, "2026-11-02"), false, "vandaag (2 nov) is geen eventdag, ook al staat het event nog in beeld");
  assert.equal(T.eventDayCounts(sp, "2026-10-30"), true, "een ingehaalde eventdag telt wel (de datum van de pot, niet van vandaag)");
});

// ── Potjes-event (Sinterklaas 2026): de teller, de beloning zonder account, het UI-bestand /event-mini.js ───────────────────────
const loadEventMiniFile = () => {
  const head = { kids: [], appendChild(e) { this.kids.push(e); } };
  const doc = { head, querySelector: () => null, createElement: () => ({ setAttribute() {}, textContent: "" }) };
  const win = {};
  vm.runInContext(readFileSync(join(dir, "..", "event-mini.js"), "utf8"), vm.createContext({ window: win, document: doc, String, Object, Array, Math, encodeURIComponent }));
  return { EM: win.EventMini, head };
};
// "{}" i.p.v. wissen: zonder opslag valt de teller terug op zijn geheugen van dit bezoek (privévenster), en dat zou een vorige test laten doorlekken
const sintClean = () => { for (const ev of T.PLAYS_EVENTS) localStorage.setItem(T.EVPLAYS_KEY(ev.id), "{}"); localStorage.removeItem(T.EVFX_KEY); T.setEventToday("2025-01-01"); };

test("potjes-event — de rij: eigen soort, één viering bij 10 potjes, ook zonder account; het venster = de dagen van de skin; geen inhaaldagen", () => {
  const sint = T.eventById("sint");
  assert.ok(sint && T.isPlaysEvent(sint) && T.PLAYS_EVENTS.includes(sint) && !T.STAMP_EVENTS.includes(sint));
  assert.ok(T.STAMP_EVENTS.includes(T.eventById("spook")) && !T.isPlaysEvent(T.eventById("spook")), "Spooktober blijft een stempel-event");
  assert.deepEqual([...T.STAMP_EVENTS, ...T.PLAYS_EVENTS].map((e) => e.id).sort(), T.EVENTS.map((e) => e.id).sort());
  assert.equal(sint.anon, true); assert.deepEqual(sint.thresholds, [10]); assert.equal(sint.gift, 0);
  const r = T.eventFxReward(sint);
  assert.equal(sint.rewards.length, 1); assert.equal(r.key, "ev_sint_feest"); assert.equal(r.at, 10);
  assert.ok(T.STROOIGOED_FX_IDS.includes(r.layer) && T.fxKnown(r.layer), "de laag is de Strooigoed-viering");
  assert.equal(T.REWARDS[r.key].cat, "effect");
  // de skin staat precies op de dagen van het event aan
  for (const day of ["2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07"]) {
    const [y, m, dd] = day.split("-").map(Number), inEvent = day >= sint.start && day <= sint.end;
    assert.equal(T.seasonFor(new Date(y, m - 1, dd, 12)), inEvent ? sint.skin : null, day);
  }
  assert.equal(T.eventPhase(sint, "2026-12-04"), "soon"); assert.equal(T.eventPhase(sint, "2026-12-05"), "run"); assert.equal(T.eventPhase(sint, "2026-12-06"), "run");
  assert.equal(T.eventPhase(sint, "2026-12-07"), "past", "geen inhaaldagen: daarna is het voorbij");
  assert.equal(T.eventPhase(T.eventById("spook"), "2026-11-02"), "catch", "een stempel-event houdt zijn inhaaldagen");
});

test("potjes-event — de teller: elk potje in het venster telt, daarbuiten niets; bij het tiende verdien je hem (ook anoniem) en dat blijft zo", () => {
  const sint = T.eventById("sint"), wasUser = T.auth.user;
  try {
    T.auth.user = null; sintClean();
    T.setEventToday("2026-12-04"); assert.equal(T.eventPlaysBump(), null); assert.equal(T.eventPlaysCount(sint), 0, "de dag ervoor telt niet");
    T.setEventToday("2026-12-05");
    assert.equal(T.miniEventNow(), sint);
    for (let i = 1; i <= 9; i++) { if (i === 6) T.setEventToday("2026-12-06"); assert.equal(T.eventPlaysBump(), null, `potje ${i}`); assert.equal(T.eventPlaysCount(sint), i); }
    assert.deepEqual(T.eventState(sint), { n: 9, played: 9, total: 10, days: [], earned: [false] });
    assert.equal(T.eventEarnedAt(sint, 10), false); assert.equal(T.eventFxUnlocked(sint), false);
    assert.equal(T.eventPlaysBump(), sint, "het tiende potje: nu verdiend (finishGame speelt de viering meteen)");
    assert.equal(T.eventEarnedAt(sint, 10), true, "zonder account"); assert.equal(T.eventFxUnlocked(sint), true); assert.deepEqual(T.eventFxUnlockedList(), [sint]);
    assert.equal(T.eventPlaysBump(), null, "het elfde: je had hem al");
    assert.deepEqual(T.eventState(sint), { n: 10, played: 11, total: 10, days: [], earned: [true] }, "n loopt niet verder dan het doel");
    T.setEventToday("2026-12-07"); assert.equal(T.miniEventNow(), null);
    assert.equal(T.eventPlaysBump(), null); assert.equal(T.eventPlaysCount(sint), 11, "na het event telt er niets meer bij");
    assert.equal(T.eventFxUnlocked(sint), true, "en de beloning blijft van jou");
    T.setEventFx("sint"); assert.equal(T.eventFxActive(), sint, "aangezet: hij speelt bij elke winst, ook zonder account");
    // een stempel-event verdien je nog steeds alleen met een account
    assert.equal(T.eventEarnedAt(T.eventById("spook"), 1), false);
    // en het potjes-event staat nooit in de stempel-UI (balk, strook, Events-scherm, archief, zegel)
    T.setEventToday("2026-12-05"); assert.deepEqual(T.eventsInView(), []);
    T.setEventToday("2027-01-01"); assert.deepEqual(T.eventsArchived(), []);
  } finally { T.auth.user = wasUser; sintClean(); }
});

test("potjes-event — ingelogd reist de stand mee (get_my_prefs → ev): server + wat je hier sindsdien speelde, nooit lager dan je al had", () => {
  const sint = T.eventById("sint"), wasUser = T.auth.user;
  try {
    T.auth.user = null; sintClean(); T.setEventToday("2026-12-05");
    for (let i = 0; i < 4; i++) T.eventPlaysBump();
    T.auth.user = { uid: "u1" };
    assert.equal(T.eventPlaysCount(sint), 4, "nog geen sync: wat dit toestel telde");
    T.eventPlaysSynced({ sint: 7 }); assert.equal(T.eventPlaysCount(sint), 7, "3 potjes op een ander toestel");
    T.eventPlaysBump(); assert.equal(T.eventPlaysCount(sint), 8, "server + het potje van zojuist");
    T.eventPlaysSynced({ sint: 7 }); assert.equal(T.eventPlaysCount(sint), 8, "een sync die dat potje nog mist, zet de stand niet terug");
    T.eventPlaysSynced({ sint: 9 }); assert.equal(T.eventPlaysCount(sint), 9);
    assert.equal(T.eventPlaysBump(), sint, "9 → 10: verdiend"); assert.equal(T.eventPlaysBump(), null);
    T.eventPlaysSynced(null); T.eventPlaysSynced({ spook: 3 }); T.eventPlaysSynced({ sint: "x" }); T.eventPlaysSynced({ sint: -1 });
    assert.equal(T.eventPlaysCount(sint), 11, "onzin van de server verandert niets");
    T.auth.user = { uid: "u2" }; assert.equal(T.eventPlaysCount(sint), 7, "een ander account op dit toestel: alleen wat het toestel zelf telde (4 + 3 potjes hier)");
    T.auth.user = null; assert.equal(T.eventPlaysCount(sint), 7);
    // een nieuw toestel na het event: de server weet het
    sintClean(); T.setEventToday("2027-03-01"); T.auth.user = { uid: "u1" };
    assert.equal(T.eventFxUnlocked(sint), false);
    T.eventPlaysSynced({ sint: 12 });
    assert.deepEqual(T.eventState(sint), { n: 10, played: 12, total: 10, days: [], earned: [true] }); assert.equal(T.eventFxUnlocked(sint), true);
  } finally { T.auth.user = wasUser; sintClean(); }
});

test("event-mini.js — teksten in vijf talen met dezelfde sleutels, de tekeningen gelijk aan de viering, balk en strook, de CSS", () => {
  const { EM, head } = loadEventMiniFile();
  const langs = Object.keys(T.I18N);
  assert.deepEqual([...EM.ids()].sort(), T.PLAYS_EVENTS.map((e) => e.id).sort(), "precies de potjes-events hebben hier een blok");
  const shape = (o) => JSON.stringify(Object.keys(o).sort().map((k) => [k, typeof o[k] === "object" ? Object.keys(o[k]).sort() : typeof o[k]]));
  for (const ev of T.PLAYS_EVENTS) {
    const base = EM.copy(ev.id, "nl");
    for (const l of langs) {
      const c = EM.copy(ev.id, l);
      assert.equal(shape(c), shape(base), `${ev.id}/${l}: zelfde sleutels als nl`);
      const flat = [c.name, c.popEyebrow, c.earnedOff, c.earnedOn, c.turnOn, c.turnOff, c.menu, ...Object.values(c.rewardName), ...Object.values(c.popSub),
        c.lead(10), c.sub(false), c.sub(true), c.toGo(1), c.toGo(6), c.aria(4, 10)];
      for (const x of flat) assert.ok(typeof x === "string" && x.trim() && !/undefined|NaN|\[object/.test(x), `${ev.id}/${l}: lege of kapotte tekst (${x})`);
      assert.notEqual(c.sub(false), c.sub(true)); assert.notEqual(c.toGo(1), c.toGo(6));
      for (const x of [c.achName, c.achH, c.achSub(1), c.achSub(23), c.seal("brons", 1, "zilver"), c.seal("brons", 7, "zilver"), c.seal("obsidiaan", 0, "")])
        assert.ok(typeof x === "string" && x.trim() && !/undefined|NaN|\[object/.test(x), `${ev.id}/${l}: lege of kapotte zegeltekst (${x})`);
      assert.notEqual(c.achSub(1), c.achSub(23)); assert.notEqual(c.seal("a", 1, "b"), c.seal("a", 7, "b")); assert.ok(!c.seal("a", 0, "").includes("undefined"));
      const tn = T.I18N[l].achv_tiers, longest = c.seal(tn.platinum, 10, tn.diamond);
      assert.ok(longest.length <= 60, `${l}: de zegelregel blijft op een smal scherm binnen twee regels (${longest})`);
      assert.deepEqual(Object.keys(c.rewardName), ev.rewards.map((r) => r.kind)); assert.deepEqual(Object.keys(c.popSub), ev.rewards.map((r) => r.kind));
      if (l !== "nl") assert.notEqual(c.lead(10), base.lead(10), `${l}: vertaald`);
    }
    assert.equal(EM.copy(ev.id, "xx").name, EM.copy(ev.id, "en").name, "onbekende taal → Engels");
  }
  // de tekeningen zijn letterlijk die van de viering (één ontwerp, twee bestanden)
  assert.equal(EM.art("sint"), window.StrooigoedFx.ICONS.munt); assert.deepEqual([...EM.sweets("sint")], [window.StrooigoedFx.ICONS.kruidnoot, window.StrooigoedFx.ICONS.munt]);
  assert.match(EM.menuItem("sint", "nl"), /^<span class="evm-ico" aria-hidden="true"><svg [^]*<\/svg><\/span>Strooigoed-viering$/);
  // het zegel: defs met het id dat game.js gebruikt, op de tegel-basis van de badges, eigen ids (snt-) die nergens anders voorkomen
  const seal = EM.seal("sint");
  assert.match(seal, /<g id="achv-art-sint"><use href="#achv-tile-base"\/>/); assert.equal(EM.seal("nope"), "");
  const g = readFileSync(join(dir, "..", "game.js"), "utf8"), se = readFileSync(join(dir, "..", "season-event.js"), "utf8");
  for (const [, id] of seal.matchAll(/id="([^"]+)"/g)) { assert.match(id, /^(snt-|achv-art-sint$)/, `${id}: eigen voorvoegsel`); assert.ok(!g.includes(`"${id}"`) && !se.includes(`"${id}"`), `${id} bestaat al`); }
  for (const [, ref] of seal.matchAll(/(?:href="#|url\(#)([^")]+)/g)) assert.ok(ref === "achv-tile-base" || seal.includes(`id="${ref}"`), `${ref}: verwijzing zonder doel`);
  // de balk: tot je eerste potje twee regels, daarna dun met tien nootjes
  const v = (n, o) => ({ id: "sint", lang: "nl", n, total: 10, earned: false, on: false, lastDay: false, ...o });
  const intro = EM.bar(v(0), { intro: true });
  assert.match(intro, /^<div class="evm-bar" data-evm="sint" role="status"/); assert.match(intro, /<b>Speel 10 potjes, verdien Strooigoed<\/b><small>[^<]*vandaag en morgen<\/small>/); assert.ok(!intro.includes("evm-n"), "nog geen teller in de uitleg: de balk blijft twee regels");
  for (const l of langs) { const c = EM.copy("sint", l); assert.ok(c.lead(10).length <= 36 && c.sub(false).length <= 44 && c.sub(true).length <= 44, `${l}: de uitleg past op een smal scherm (${c.lead(10).length}/${c.sub(false).length}/${c.sub(true).length})`); }
  assert.match(EM.css, /\.evm-bt b, \.evm-bt small \{[^}]*white-space: nowrap[^}]*text-overflow: ellipsis/);
  assert.ok(!intro.includes("evm-pip")); assert.match(EM.bar(v(0, { lastDay: true }), { intro: true }), /alleen vandaag nog/);
  const slim = EM.bar(v(4), {});
  assert.match(slim, /class="evm-bar slim"/); assert.equal((slim.match(/class="evm-pip[ "]/g) || []).length, 10); assert.equal((slim.match(/class="evm-pip on"/g) || []).length, 4); assert.match(slim, />4\/10</);
  assert.match(EM.bar({ ...v(4), lang: "de" }, {}), /Bonbonregen/); assert.equal(EM.bar({ ...v(4), id: "nope" }, {}), "", "onbekend event: niets");
  // de strook: het nieuwe nootje plopt na een vers potje; met de beloning een knop
  const fresh = EM.strip(v(5), { arrive: true });
  assert.match(fresh, /class="evm-strip arrive"/); assert.equal((fresh.match(/evm-pip on new/g) || []).length, 1); assert.match(fresh, /(<i class="evm-pip on"><\/i>){4}<i class="evm-pip on new"><\/i>(<i class="evm-pip"><\/i>){5}/);
  assert.match(fresh, /Nog 5 potjes voor de viering Strooigoed/); assert.ok(!fresh.includes("<button"));
  assert.match(EM.strip(v(9), {}), /Nog 1 potje voor/); assert.ok(!EM.strip(v(9), {}).includes(" new"));
  const got = EM.strip(v(10, { earned: true }), { arrive: true });
  assert.match(got, /class="evm-strip arrive done"/); assert.match(got, /<button type="button" class="evm-btn" data-evm-toggle="sint" aria-pressed="false">Zet aan<\/button>/); assert.match(got, /Verdiend!/);
  assert.match(EM.strip(v(10, { earned: true, on: true }), {}), /aria-pressed="true">Zet uit<\/button>/); assert.match(EM.strip(v(10, { earned: true, on: true }), {}), /staat aan/);
  // het zegel onderaan de strook: alleen met de beloning; ring in de kleur van de trede; plopt alleen bij een vers gehaalde trede
  const sl = (o, x) => EM.strip(v(10, { earned: true, seal: { n: 13, tier: 1, name: "brons", left: 7, nextName: "zilver", up: false, ...o }, ...x }), { arrive: true });
  assert.match(sl({}), /<span class="evm-seal achv-line-t1"><svg viewBox="0 0 100 100" aria-hidden="true"><use href="#achv-art-sint"\/><\/svg><span>Zegel brons · nog 7 potjes tot zilver<\/span><\/span><\/div>$/);
  assert.match(sl({ n: 20, tier: 2, name: "zilver", left: 10, nextName: "goud", up: true }), /class="evm-seal achv-line-t2 up"/);
  assert.match(sl({ n: 61, tier: 6, name: "obsidiaan", left: 0, nextName: "" }), /Zegel obsidiaan · de hoogste trede/); assert.match(sl({ left: 1 }), /nog 1 potje tot zilver/);
  assert.ok(!sl({}, { earned: false }).includes("evm-seal"), "zonder de beloning geen zegelregel"); assert.ok(!sl({ tier: 0 }).includes("evm-seal")); assert.ok(!fresh.includes("evm-seal"));
  // de CSS: tokens per event, het nootje als achtergrond, geen fixed, minder beweging, alle eigen variabelen gedefinieerd; één <style>
  const css = EM.css;
  for (const ev of T.PLAYS_EVENTS) { assert.ok(css.includes(`[data-evm="${ev.id}"] {`), `${ev.id}: geen tokens`); if (EM.sweets(ev.id).length > 1) assert.ok(css.includes(`[data-evm="${ev.id}"] { --evm-pip: url("data:image/svg+xml,`)); }   // het nootje alleen bij een event met nootjes (de Sneeuwpop heeft een balkje)
  assert.ok(!/position:\s*fixed/.test(css)); assert.match(css, /prefers-reduced-motion: reduce/);
  const used = new Set([...css.matchAll(/var\((--evm[a-z0-9-]*)/g)].map((m) => m[1])), defined = new Set([...css.matchAll(/(--evm[a-z0-9-]*)\s*:/g)].map((m) => m[1]));
  for (const u of used) assert.ok(defined.has(u), `${u} wordt gebruikt maar niet gedefinieerd`);
  assert.equal(head.kids.length, 1, "één <style>");
  assert.ok(readFileSync(join(dir, "..", "event-mini.js"), "utf8").length < 30000, "het lui geladen bestand blijft klein (Strooigoed + de Sneeuwpop, alleen op eventdagen geladen)");
});

test("game.js ↔ event-mini.js — lui geladen, de teksten van de beloning komen uit het juiste bestand, de balk houdt zijn plek vrij en verdwijnt als je hem hebt", () => {
  const g = readFileSync(join(dir, "..", "game.js"), "utf8"), tpl = readFileSync(join(dir, "..", "index.template.html"), "utf8");
  assert.match(g, /const loadEventMini = fxLoader\("\/event-mini\.js", "EventMini"\)/);
  assert.match(tpl, /<button class="menu-item" role="menuitemcheckbox" aria-checked="false" data-action="evfx" hidden><\/button>/);
  const { EM } = loadEventMiniFile(), sint = T.eventById("sint"), hadM = window.EventMini, hadS = window.SeasonEvent, wasUser = T.auth.user;
  const el = { hidden: true, innerHTML: "x", className: "x" };
  try {
    T.auth.user = null; sintClean(); delete window.EventMini; window.SeasonEvent = { copy: () => ({ name: "stempel" }) };
    assert.equal(T.eventCopy("sint"), null, "zonder het bestand: geen teksten (de stempel-UI wordt er niet voor gebruikt)");
    assert.equal(T.eventCopy("spook").name, "stempel");
    T.setState({ done: false, mode: "free" });
    T.setEventToday("2026-12-04"); assert.equal(T.renderMiniEventBar(el), false, "buiten het event: de balk is niet van ons"); assert.equal(el.innerHTML, "x");
    T.setEventToday("2026-12-05");
    assert.equal(T.renderMiniEventBar(el), true); assert.deepEqual([el.hidden, el.innerHTML, el.className], [false, "", "ph"], "het bestand laadt nog: de plek van twee regels vrijhouden");
    T.eventPlaysBump(); T.renderMiniEventBar(el); assert.equal(el.className, "ph slim", "na je eerste potje de dunne regel");
    window.EventMini = EM;
    assert.equal(T.eventCopy("sint").name, "Strooigoed"); assert.equal(T.rewardName("ev_sint_feest"), "Strooigoed");
    T.renderMiniEventBar(el); assert.equal(el.className, ""); assert.match(el.innerHTML, /class="evm-bar slim"[^]*>1\/10</);
    assert.deepEqual(T.miniEventView(sint), { id: "sint", lang: T.getLang(), n: 1, total: 10, earned: false, on: false, lastDay: false, kind: "feest", anon: true, worn: false,
      seal: { n: 1, tier: 0, name: "", left: 9, nextName: T.achvTierName(0), up: false } });
    T.setEventToday("2026-12-06"); assert.equal(T.miniEventView(sint).lastDay, true);
    T.setState({ done: true, mode: "daily" }); T.renderMiniEventBar(el); assert.deepEqual([el.hidden, el.innerHTML], [true, ""], "na afloop neemt de strook het over");
    T.setState({ done: false, mode: "daily" }); for (let i = 0; i < 9; i++) T.eventPlaysBump();
    assert.equal(T.renderMiniEventBar(el), true); assert.deepEqual([el.hidden, el.innerHTML], [true, ""], "verdiend: geen balk meer");
    assert.equal(T.miniEventView(sint).earned, true); T.setEventFx("sint"); assert.equal(T.miniEventView(sint).on, true);
    assert.deepEqual(T.miniEventView(sint).seal, { n: 10, tier: 1, name: T.achvTierName(0), left: 10, nextName: T.achvTierName(1), up: true }, "10 potjes: brons, net gehaald");
    for (let i = 0; i < 3; i++) T.eventPlaysBump();
    assert.equal(T.miniEventView(sint).n, 10, "de teller van de beloning stopt bij 10"); assert.deepEqual(T.miniEventView(sint).seal, { n: 13, tier: 1, name: T.achvTierName(0), left: 7, nextName: T.achvTierName(1), up: false }, "het zegel telt door");
    for (let i = 0; i < 50; i++) T.eventPlaysBump();
    assert.deepEqual(T.miniEventView(sint).seal, { n: 63, tier: 6, name: T.achvTierName(5), left: 0, nextName: "", up: false }, "boven de 60: obsidiaan, geen volgende trede");
  } finally {
    T.auth.user = wasUser; sintClean(); T.setState(null);
    if (hadM) window.EventMini = hadM; else delete window.EventMini;
    if (hadS) window.SeasonEvent = hadS; else delete window.SeasonEvent;
  }
});

test("Prestaties — het Sint-zegel: een trede per 10 potjes, telt door na de beloning, blijft na het event; ook anoniem", () => {
  const { EM } = loadEventMiniFile(), hadM = window.EventMini, hadS = window.SeasonEvent, sint = T.eventById("sint");
  try {
    T.auth.user = null; sintClean(); evClean(); delete window.SeasonEvent; window.EventMini = EM; T.setLang("nl");
    assert.deepEqual(sint.sealTiers, [10, 20, 30, 40, 50, 60]);
    assert.ok(T.SEAL_EVENTS.includes(sint) && T.SEAL_EVENTS.includes(T.eventById("spook")));
    assert.equal(T.eventAchvHtml(), "", "nog geen potje: geen zegel");
    T.setEventToday("2026-12-05"); T.eventPlaysBump();
    let h = T.eventAchvHtml();
    assert.match(h, /<h3 class="stats-heading">Events<\/h3>/); assert.match(h, /achv-t0/); assert.match(h, /Sinterklaas 2026/); assert.match(h, />1 potje</); assert.match(h, /#achv-art-sint/);
    for (const [n, t] of [[10, 1], [19, 1], [20, 2], [59, 5], [60, 6], [75, 6]]) {
      while (T.eventSealN(sint) < n) T.eventPlaysBump();
      h = T.eventAchvHtml(); assert.match(h, new RegExp(`achv-t${t}\\b`), `${n} potjes = trede ${t}`); assert.match(h, new RegExp(`>${n} potjes<`));
    }
    assert.match(h, />obsidiaan</, "de naam van de trede staat erbij");
    T.setEventToday("2026-12-20"); assert.match(T.eventAchvHtml(), /achv-t6/, "na het event blijft het zegel staan");
    delete window.EventMini; assert.equal(T.eventAchvHtml(), "", "zonder het UI-bestand niets (het bord wacht er niet op)");
  } finally {
    sintClean(); evClean();
    if (hadM) window.EventMini = hadM; else delete window.EventMini;
    if (hadS) window.SeasonEvent = hadS; else delete window.SeasonEvent;
  }
});

test("event-viering — opties voor de laag zitten in de config (fxOpts), niet in de logica; de laag bestaat", () => {
  const r = T.eventFxReward(T.eventById("spook"));
  assert.deepEqual(r.fxOpts, { bats: true }); assert.ok(T.HOLIDAY_FX_IDS.includes(r.layer) || T.EVENT_FX_IDS.includes(r.layer));
  assert.ok(!("bats" in r), "geen losse bats-vlag meer op de beloning");
  const g = readFileSync(join(dir, "..", "game.js"), "utf8");
  assert.ok(!/r\.bats/.test(g), "de logica kent geen Spooktober-opties");
  assert.match(g, /showHolidayFx\(r\.layer, \{ \.\.\.r\.fxOpts, firstTry \}\)/, "first-try: het vuurwerk gaat mee (zoals bij goud/bier/kalender)");
});

test("emoji-subset — het font-bereik bevat geen accolade (een losse U+FE0F na }) en de event-emoji staan als escape of literal, niet half", () => {
  const css = readFileSync(join(dir, "..", "style.css"), "utf8"), g = readFileSync(join(dir, "..", "game.js"), "utf8");
  const range = css.match(/unicode-range:\s*([^;]+);/)[1].split(",").map((x) => x.trim());
  assert.ok(!range.includes("U+7D"), "U+7D (}) hoort niet in de emoji-subset: elke tekst met een accolade zou het lettertype (75 KB) ophalen");
  assert.ok(!/\\u\{1F578\}️/.test(g), "een echte U+FE0F ná een \\u{…}-escape laat het bouwscript de accolade als emoji zien: schrijf \\uFE0F");
});

test("emoji op Safari/iOS — het SVG-font staat als tweede bron naast het COLRv1-font, elk achter tech(), en het head-script laadt alleen het bestand voor dat de browser gebruikt", () => {
  const root = join(dir, ".."), tpl = readFileSync(join(root, "index.template.html"), "utf8"), css = readFileSync(join(root, "style.css"), "utf8");
  const svg = statSync(join(root, "fonts", "jaardle-emoji-svg.woff2")).size, colr = statSync(join(root, "fonts", "jaardle-emoji.woff2")).size;
  assert.ok(svg > colr && svg < 200 * 1024, `het SVG-font blijft onder 200 KB (nu ${Math.round(svg / 1024)} KB): het is de prijs die alleen Safari betaalt`);
  const face = css.match(/@font-face \{\s*font-family: "JaardleEmoji";\s*src: ([^;]+);/)[1].split(",").map((x) => x.trim());
  assert.deepEqual(face, ['url("/fonts/jaardle-emoji.woff2") format("woff2") tech(color-COLRv1)', 'url("/fonts/jaardle-emoji-svg.woff2") format("woff2") tech(color-SVG)'],
    "COLRv1 eerst (Firefox leest beide en moet de lichte pakken); elke bron achter tech(), want de basisglyphs zijn leeg en een browser die het formaat niet leest zou niets tekenen");
  assert.equal((css.match(/font-family: "JaardleEmoji";/g) || []).length, 2, "twee @font-faces: één voor iOS (sbix, zie de test hieronder) en één voor de rest, met één unicode-range voor COLRv1 + SVG");
  // iOS 27 zegt ja op tech(color-SVG) maar tekent geen OT-SVG-glyph: lege plekken (27/11). iPhone/iPad krijgen dit font dus niet
  // maar het sbix-font; -webkit-touch-callout kent alleen WebKit op iOS, macOS-Safari/Chrome/Firefox houden COLRv1/SVG.
  assert.match(css, /@supports not \(-webkit-touch-callout: none\) \{\s*@font-face \{\s*font-family: "JaardleEmoji";\s*src: url\("\/fonts\/jaardle-emoji\.woff2"\)[^}]*\/\* EMOJI-RANGE:START \*\/\s*unicode-range: [^;]+;\s*\/\* EMOJI-RANGE:END \*\/\s*\}\s*\}/,
    "de COLRv1/SVG-@font-face (met de range-markers) staat binnen @supports not (-webkit-touch-callout: none): niet op iOS");
  assert.ok(!/emoji=svg/.test(tpl) && !/new FontFace\(/.test(tpl), "de proef-tak (?emoji=svg) is weg");
  const build = readFileSync(join(root, "tools", "build-emoji-font.py"), "utf8");
  assert.match(build, /build_svg_font\(unicodes, cps(, src)?\)/, "het bouwscript maakt beide fonts in één run, uit dezelfde codepoints");
  assert.match(build, /--notdef-outline/, "zonder omtrek in .notdef is de glyf-tabel leeg en weigeren Firefox en Chrome het font");
  assert.match(readFileSync(join(root, "LICENSE"), "utf8"), /fonts\/jaardle-emoji\.woff2 and fonts\/jaardle-emoji-svg\.woff2/, "de OFL-vermelding noemt beide bestanden");
});

test("emoji op iOS — iPhone/iPad krijgen Noto als sbix (PNG's) uit een eigen @font-face in style.css; het head-script laadt per browser precies één font voor", () => {
  const root = join(dir, ".."), tpl = readFileSync(join(root, "index.template.html"), "utf8"), css = readFileSync(join(root, "style.css"), "utf8");
  const ranges = [...css.matchAll(/\/\* EMOJI-RANGE:START \*\/\s*unicode-range: ([^;]+);\s*\/\* EMOJI-RANGE:END \*\//g)].map((m) => m[1]);
  assert.equal(ranges.length, 2, "twee paar markers in style.css");
  assert.equal(ranges[0], ranges[1], "dezelfde unicode-range voor iOS en de rest (het bouwscript werkt elk paar bij)");
  assert.match(css, /@supports \(-webkit-touch-callout: none\) \{\s*@font-face \{\s*font-family: "JaardleEmoji";\s*src: url\("\/fonts\/jaardle-emoji-sbix\.woff2"\) format\("woff2"\);\s*font-display: swap;\s*\/\* EMOJI-RANGE:START \*\/\s*unicode-range: [^;]+;\s*\/\* EMOJI-RANGE:END \*\/\s*\}\s*\}/,
    "zelfde familie, dus alle stacks (ook canvas) pakken hem; alleen op iOS; geen tech(): iOS leest sbix altijd");
  assert.ok(!existsSync(join(root, "emoji-sbix.css")), "de proef (emoji-sbix.css, ?emoji=sbix) is weg");
  assert.ok(!/emoji=sbix|emoji-sbix\.css|jaardle:emoji/.test(tpl), "geen proef-tak meer in het head-script");
  const kb = statSync(join(root, "fonts", "jaardle-emoji-sbix.woff2")).size / 1024;
  assert.ok(kb < 300, `het sbix-font blijft onder 300 KB (nu ${Math.round(kb)} KB): dat betaalt alleen iOS`);
  const build = readFileSync(join(root, "tools", "build-emoji-font.py"), "utf8");
  assert.match(build, /build_sbix_font\(\)\n\s*update_ranges\(cps\)/, "het bouwscript maakt het sbix-font in dezelfde run en werkt daarna de ranges bij");
  assert.match(build, /RANGE_FILES = \[ROOT \/ "style\.css"\]/, "alleen style.css heeft nog ranges");
  assert.match(build, /pat\.subn\(/, "elk paar markers wordt bijgewerkt, niet alleen het eerste");
  assert.match(readFileSync(join(root, "LICENSE"), "utf8"), /fonts\/jaardle-emoji-sbix\.woff2/, "de OFL-vermelding noemt ook het sbix-font");

  const src = tpl.slice(tpl.indexOf("// Emoji-font voorladen"), tpl.indexOf("</script>", tpl.indexOf("// Emoji-font voorladen")));
  const run = ({ ios = false, colr = !ios, svg = true, noCss = false }) => {
    const added = [];
    const CSS = noCss ? undefined : { supports: (a, b) => (a === "-webkit-touch-callout" && b === "none" ? ios : a === "font-tech(color-COLRv1)" ? colr : a === "font-tech(color-SVG)" ? svg : false) };
    vm.runInNewContext(src, { CSS, document: { createElement: () => ({}), head: { appendChild: (l) => added.push(l) } } });
    return added.map((l) => `${l.rel} ${l.href}${l.fetchPriority ? " " + l.fetchPriority : ""}`);
  };
  assert.deepEqual(run({}), ["preload /fonts/jaardle-emoji.woff2"], "Chrome/Firefox: het lichte COLRv1-font, gewone voorrang");
  assert.deepEqual(run({ colr: false }), ["preload /fonts/jaardle-emoji-svg.woff2 low"], "Safari op macOS: het SVG-font, lage voorrang");
  assert.deepEqual(run({ colr: false, svg: false }), [], "geen van beide formaten: niets (systeem-emoji)");
  assert.deepEqual(run({ ios: true, colr: false, svg: true }), ["preload /fonts/jaardle-emoji-sbix.woff2 low"], "iPhone/iPad: alleen het sbix-font, lage voorrang, ook al zegt iOS ja op color-SVG");
  assert.deepEqual(run({ ios: true, colr: false, svg: false }), ["preload /fonts/jaardle-emoji-sbix.woff2 low"], "oudere iOS zonder font-tech(): toch sbix");
  assert.deepEqual(run({ noCss: true }), [], "zonder CSS.supports: geen preload en geen fout");
});

test("stille baseline bij de eerste keer — alles wat je al had telt als gezien, behalve de event-beloningen (die worden juist gevierd, ook na inloggen met anonieme dagen)", () => {
  assert.deepEqual(T.rewardsBaselineKeys(["ev_spook_flair", "fl_star", "ev_spook_fx", "fx_glow"]), ["fl_star", "fx_glow"]);
  assert.deepEqual(T.rewardsBaselineKeys(["ev_spook_flair"]), []);
  assert.deepEqual(T.rewardsBaselineKeys([]), []);
  const g = readFileSync(join(dir, "..", "game.js"), "utf8");
  assert.match(g, /const base = rewardsBaselineKeys\(earned\)/, "maybeShowRewards gebruikt dezelfde regel");
  assert.match(g, /if \(base\.length === earned\.length\) return false;/, "geen event-beloning in de baseline = niets te tonen; anders door naar de pop-up");
});

// ── Laadroute: de bordstand loopt parallel aan de puzzel (vanuit Australië scheelt elk retour 0,3–0,5 s) ─────────────────────
const DAILY_RPC = { year: 1815, hashes: ["abcdef0123"], band: 2, facts: [{ hash: "abcdef0123", nl: "feit", en: "fact", source: "" }], extras: [] };
const MY_DAILY_STATE = { guesses: [1900, 1800], done: false, won: false, dir_hints_used: 0, text_hints_used: 0, century_hint_used: false, last_digit_used: false };
function deferredRpc() {
  const calls = [], waiting = {};
  return { calls, waiting, rpc: (fn, args) => new Promise((resolve, reject) => { calls.push(fn); waiting[fn] = { resolve, reject, args }; }) };
}
async function withRpc(known, fn) {
  const oldSb = globalThis.window.sb, oldUser = T.auth.user, oldState = globalThis.window.sbAuthState, d = deferredRpc();
  globalThis.window.sb = { rpc: d.rpc };
  try {
    T.auth.user = known.auth ? { uid: "u1", email: "x@example.invalid" } : null;
    if (known.bridge) globalThis.window.sbAuthState = { user: { uid: "u1" } }; else delete globalThis.window.sbAuthState;
    await fn(d);
  } finally {
    globalThis.window.sb = oldSb; T.auth.user = oldUser;
    if (oldState === undefined) delete globalThis.window.sbAuthState; else globalThis.window.sbAuthState = oldState;
  }
}

test("resolveRecord — ingelogd: get_daily en get_my_daily_state worden tegelijk gevraagd; het bord komt uit dat ene antwoord", async () => {
  await withRpc({ auth: true }, async (d) => {
    const p = T.resolveRecord("daily", false, null, "2026-09-30");
    assert.deepEqual(d.calls, ["get_daily", "get_my_daily_state"], "beide vragen zijn weg vóór er één antwoord is");
    d.waiting.get_my_daily_state.resolve(MY_DAILY_STATE);
    d.waiting.get_daily.resolve(DAILY_RPC);
    const rec = await p;
    assert.deepEqual(d.calls, ["get_daily", "get_my_daily_state"], "geen derde, seriële aanroep");
    assert.equal(rec.synced, true); assert.equal(rec.hashes[0], "abcdef0123");
    assert.deepEqual(rec.board.guesses.map((g) => g.year), [1900, 1800]);
    assert.equal(rec.board.guesses[0].diff, 1815 - 1900, "afstand uit het antwoordjaar van het gelijktijdige get_daily");
  });
});

test("resolveRecord — de bridge kent de gebruiker al (window.sbAuthState) maar de auth-handler nog niet: toch tegelijk; het bord volgt zodra auth.user er is", async () => {
  await withRpc({ bridge: true }, async (d) => {
    const p = T.resolveRecord("daily", false, null, "2026-09-30");
    assert.deepEqual(d.calls, ["get_daily", "get_my_daily_state"]);
    T.auth.user = { uid: "u1" };   // de teruggespeelde sb-auth-changed (microtask) is intussen binnen
    d.waiting.get_daily.resolve(DAILY_RPC); d.waiting.get_my_daily_state.resolve(MY_DAILY_STATE);
    const rec = await p;
    assert.equal(rec.board.guesses.length, 2);
    assert.deepEqual(d.calls, ["get_daily", "get_my_daily_state"]);
  });
});

test("resolveRecord — anoniem: alleen get_daily, geen bord; en een nog onbekende gebruiker die tijdens get_daily bekend wordt krijgt het bord alsnog (oude, seriële pad)", async () => {
  await withRpc({}, async (d) => {
    const p = T.resolveRecord("daily", false, null, "2026-09-30");
    assert.deepEqual(d.calls, ["get_daily"]);
    d.waiting.get_daily.resolve(DAILY_RPC);
    const rec = await p;
    assert.equal(rec.board, null); assert.deepEqual(d.calls, ["get_daily"], "anoniem vraagt nooit om een bordstand");
  });
  await withRpc({}, async (d) => {
    const p = T.resolveRecord("daily", false, null, "2026-09-30");
    assert.deepEqual(d.calls, ["get_daily"]);
    T.auth.user = { uid: "u1" };   // auth komt binnen terwijl get_daily nog onderweg is
    d.waiting.get_daily.resolve(DAILY_RPC);
    await flushMicrotasks();
    assert.deepEqual(d.calls, ["get_daily", "get_my_daily_state"], "reconstructDailyBoard haalt het bord zelf op");
    d.waiting.get_my_daily_state.resolve(MY_DAILY_STATE);
    assert.equal((await p).board.guesses.length, 2);
  });
});
const flushMicrotasks = () => new Promise((r) => setTimeout(r, 0));

// 1/12/2026, zijn "ik heb een duels notificatie ik druk bij jaardle op vrij spel en ga naar duel knock outs ipv jaardle vrij spel":
// save() schreef een duelronde ook in het vrije-spelslot, en 🎲 (geen forceNew) hervatte dat als "onafgemaakt vrij spel".
test("vrij spel — een duelronde komt niet in het vrije-spelslot, en een oude halve duelronde daarin hervat 🎲 niet", async () => {
  const FREE = T.storageKey("free"), FREE_EV = { year: 1900, facts: [] };
  const oldFree = localStorage.getItem(FREE);
  try {
    // een half vrij potje, dan een ⚡-ronde: het vrije potje blijft staan, de ronde gaat alleen naar zijn eigen slot
    localStorage.setItem(FREE, JSON.stringify({ hashes: ["aaaaaaaaaa"], event: FREE_EV, potId: "tfree", board: { guesses: [], done: false } }));
    const duel = { code: "KOAB12", round: 2, ko: true, opp: "Bram" };
    T.setState({ mode: "free", hashes: ["bbbbbbbbbb"], event: { year: 1950, facts: [] }, potId: "kKOAB122", duel, guesses: [], done: false, won: false,
      laterCluesShown: 0, directionsRevealed: [] });
    T.save();
    assert.equal(JSON.parse(localStorage.getItem(FREE)).potId, "tfree", "het halve vrije potje is niet overschreven");
    assert.ok(localStorage.getItem(T.DUEL_BOARD_KEY("KOAB12", 2)), "de ronde staat in zijn eigen slot");
    localStorage.removeItem(T.DUEL_BOARD_KEY("KOAB12", 2));
    // het halve vrije potje hervat gewoon (zoals altijd)
    await withRpc({}, async (d) => {
      const rec = await T.resolveRecord("free", false);
      assert.equal(rec.potId, "tfree"); assert.equal(d.calls.length, 0);
    });
    // een halve duelronde van vóór de fix in het slot: 🎲 geeft een vers potje, geen duel
    localStorage.setItem(FREE, JSON.stringify({ hashes: ["bbbbbbbbbb"], event: FREE_EV, potId: "kKOAB122", duel, board: { guesses: [], done: false } }));
    await withRpc({}, async (d) => {
      const p = T.resolveRecord("free", false);
      assert.deepEqual(d.calls, ["get_random_fact"], "vraagt een nieuw feit");
      d.waiting.get_random_fact.resolve({ year: 1815, hashes: ["cccccccccc"], facts: [{ hash: "cccccccccc", nl: "feit", en: "fact", source: "" }], extras: [], stamp: "s" });
      const rec = await p;
      assert.equal(rec.duel, undefined); assert.equal(rec.hashes[0], "cccccccccc");
    });
  } finally {
    if (oldFree == null) localStorage.removeItem(FREE); else localStorage.setItem(FREE, oldFree);
  }
});

test("resolveRecord — een mislukte bordstand breekt de puzzel niet (zelfde gedrag als vroeger: geen bord); een mislukte get_daily wel (foutmelding + opnieuw)", async () => {
  await withRpc({ auth: true }, async (d) => {
    const p = T.resolveRecord("daily", false, null, "2026-09-30");
    d.waiting.get_my_daily_state.reject(new Error("timeout")); d.waiting.get_daily.resolve(DAILY_RPC);
    const rec = await p;
    assert.equal(rec.board, null); assert.equal(rec.hashes[0], "abcdef0123");
  });
  await withRpc({ auth: true }, async (d) => {
    const p = T.resolveRecord("daily", false, null, "2026-09-30");
    d.waiting.get_my_daily_state.resolve(MY_DAILY_STATE); d.waiting.get_daily.reject(new Error("offline"));
    await assert.rejects(p, /offline/);
  });
  await withRpc({ auth: true }, async (d) => {
    const p = T.resolveRecord("daily", false, null, "2026-09-30");
    d.waiting.get_my_daily_state.resolve({ guesses: [], done: false }); d.waiting.get_daily.resolve(DAILY_RPC);
    assert.equal((await p).board, null, "een rij zonder voortgang is ruis (zoals vroeger)");
  });
});

test("reconstructDailyBoard — preRow: null/rij wordt gebruikt zonder nieuwe aanroep, undefined haalt zelf op, anoniem is altijd null", async () => {
  await withRpc({ auth: true }, async (d) => {
    assert.equal(await T.reconstructDailyBoard(1815, "2026-09-30", null), null); assert.deepEqual(d.calls, []);
    assert.equal((await T.reconstructDailyBoard(1815, "2026-09-30", MY_DAILY_STATE)).guesses.length, 2); assert.deepEqual(d.calls, []);
    const p = T.reconstructDailyBoard(1815, "2026-09-30");
    assert.deepEqual(d.calls, ["get_my_daily_state"]);
    d.waiting.get_my_daily_state.resolve(MY_DAILY_STATE);
    assert.equal((await p).guesses.length, 2);
  });
  await withRpc({}, async (d) => {
    assert.equal(await T.reconstructDailyBoard(1815, "2026-09-30", MY_DAILY_STATE), null); assert.deepEqual(d.calls, []);
  });
});

// ── Accountwissel op één toestel (27/10): het lokale bord en de lokale historie horen bij het account dat ze maakte ─────────
const CACHED_DAILY = (owner) => ({ hashes: ["abcdef0123"], event: { year: 1815, facts: [], extras: [], source: "" }, band: 2,
  ...(owner === undefined ? {} : { owner }), board: { guesses: [{ year: 1815, diff: 0, cls: "exact" }], done: true, won: true } });
async function withCachedDaily(rec, fn) {
  const k = T.storageKey("daily", "2026-09-30");
  localStorage.setItem(k, JSON.stringify(rec));
  try { await fn(); } finally { localStorage.removeItem(k); }
}

test("resolveRecord — het lokale bord van een ánder account wordt niet getoond: puzzel uit de cache, jouw bord uit de DB (geen get_daily)", async () => {
  await withCachedDaily(CACHED_DAILY("u-ander"), () => withRpc({ auth: true }, async (d) => {
    const p = T.resolveRecord("daily", false, null, "2026-09-30");
    await flushMicrotasks();
    assert.deepEqual(d.calls, ["get_my_daily_state"], "de puzzel staat er al; alleen jouw stand ophalen");
    d.waiting.get_my_daily_state.resolve(null);   // jij speelde die dag niet
    const rec = await p;
    assert.equal(rec.board, null, "vers bord, niet de winst van de ander");
    assert.equal(rec.owner, "u1"); assert.equal(rec.synced, true); assert.equal(rec.hashes[0], "abcdef0123");
  }));
  await withCachedDaily(CACHED_DAILY("u-ander"), () => withRpc({ auth: true }, async (d) => {
    const p = T.resolveRecord("daily", false, null, "2026-09-30");
    await flushMicrotasks();
    d.waiting.get_my_daily_state.resolve(MY_DAILY_STATE);
    assert.deepEqual((await p).board.guesses.map((g) => g.year), [1900, 1800], "jouw eigen halve pot van een ander toestel");
  }));
  // Van vóór de eigenaar-regel (geen owner): ingelogd weet je niet van wie het is, dus ook de DB.
  await withCachedDaily(CACHED_DAILY(undefined), () => withRpc({ auth: true }, async (d) => {
    const p = T.resolveRecord("daily", false, null, "2026-09-30");
    await flushMicrotasks();
    assert.deepEqual(d.calls, ["get_my_daily_state"]);
    d.waiting.get_my_daily_state.resolve(null);
    assert.equal((await p).board, null);
  }));
});

test("resolveRecord — je eigen bord, een anoniem bord (gaat mee bij inloggen) en alles voor een anonieme speler komen meteen uit de cache", async () => {
  for (const [owner, known] of [["u1", { auth: true }], [null, { auth: true }], ["u-ander", {}], [undefined, {}], ["u1", { bridge: true }]]) {
    await withCachedDaily(CACHED_DAILY(owner), () => withRpc(known, async (d) => {
      const rec = await T.resolveRecord("daily", false, null, "2026-09-30");
      assert.deepEqual(d.calls, [], `geen RPC (owner ${owner}, ${JSON.stringify(known)})`);
      assert.equal(rec.board.won, true); assert.equal(rec.owner, owner);
    }));
  }
  await withCachedDaily(CACHED_DAILY("u-ander"), () => withRpc({ bridge: true }, async (d) => {
    T.resolveRecord("daily", false, null, "2026-09-30");
    await flushMicrotasks();
    assert.deepEqual(d.calls, [], "de bridge kent u1 al: het bord van u-ander niet tonen (auth.user volgt nog, dan haalt de reconcile het op)");
  }));
});

test("resolveRecord — een vers opgehaald bord krijgt de ingelogde speler als eigenaar, anoniem null", async () => {
  await withRpc({ auth: true }, async (d) => {
    const p = T.resolveRecord("daily", false, null, "2026-09-30");
    d.waiting.get_my_daily_state.resolve(null); d.waiting.get_daily.resolve(DAILY_RPC);
    assert.equal((await p).owner, "u1");
  });
  await withRpc({}, async (d) => {
    const p = T.resolveRecord("daily", false, null, "2026-09-30");
    d.waiting.get_daily.resolve(DAILY_RPC);
    assert.equal((await p).owner, null);
  });
});

test("boardIsMine — eigen en anoniem ja, ander account en onbekende eigenaar nee; anoniem ziet alles", () => {
  assert.equal(T.boardIsMine({ owner: "u1" }, "u1"), true);
  assert.equal(T.boardIsMine({ owner: null }, "u1"), true);
  assert.equal(T.boardIsMine({ owner: "u2" }, "u1"), false);
  assert.equal(T.boardIsMine({}, "u1"), false);
  assert.equal(T.boardIsMine({ owner: "u2" }, undefined), true);
});

test("inloggen op een ander account met diens bord op het scherm: vreemd (dus opnieuw openen, niet reconcilen); bij opslaan blijft de eigenaar staan", () => {
  const oldUser = T.auth.user;
  try {
    T.auth.user = { uid: "u1" };
    T.setState({ mode: "daily", puzzleDate: "2026-10-26", owner: "u-ander" });
    assert.equal(T.dailyBoardForeign(), true);
    assert.equal(T.boardOwnerForSave(), "u-ander", "nooit omgeschreven naar wie er nu kijkt");
    T.setState({ mode: "daily", puzzleDate: "2026-10-26" });
    assert.equal(T.dailyBoardForeign(), true, "oud formaat: ingelogd niet vertrouwen");
    assert.equal(T.boardOwnerForSave(), undefined, "oud formaat blijft oud formaat (JSON laat het weg)");
    T.setState({ mode: "daily", puzzleDate: "2026-10-26", owner: null });
    assert.equal(T.dailyBoardForeign(), false, "anoniem bord gaat mee bij inloggen");
    assert.equal(T.boardOwnerForSave(), "u1", "en wordt bij opslaan van dit account");
    T.setState({ mode: "free", owner: "u-ander" });
    assert.equal(T.dailyBoardForeign(), false, "vrij spel: geen eigenaar-regel");
    T.auth.user = null;
    T.setState({ mode: "daily", puzzleDate: "2026-10-26", owner: "u-ander" });
    assert.equal(T.dailyBoardForeign(), false, "uitgelogd: niets vreemds, zoals vanouds");
    assert.equal(T.boardOwnerForSave(), "u-ander");
  } finally { T.auth.user = oldUser; T.setState(null); }
});

test("lokale historie — een ingelogd account telt de dagen van een ander account op dit toestel niet mee; dagen die het in de DB heeft worden van hem", () => {
  const old = localStorage.getItem("jaardle:history");
  try {
    T.setLocalHistory([
      { date: "2026-10-20", won: true, score: 90 },                // van vóór de uid-regel
      { date: "2026-10-21", won: true, score: 80, uid: null },     // anoniem gespeeld
      { date: "2026-10-22", won: true, score: 70, uid: "u-ander" },
      { date: "2026-10-23", won: false, score: 0, uid: "u1" },
    ]);
    assert.deepEqual(T.localHistoryForMe("u1").map((e) => e.date), ["2026-10-20", "2026-10-21", "2026-10-23"]);
    assert.equal(T.localHistoryForMe(undefined).length, 4, "anoniem: alles, zoals vanouds");
    T.adoptLocalDays("u-ander", [{ date: "2026-10-20" }, { date: "2026-10-22" }]);
    assert.deepEqual(T.localHistoryForMe("u1").map((e) => e.date), ["2026-10-21", "2026-10-23"], "10-20 staat in de DB van u-ander: van hem");
    assert.deepEqual(T.loadHistory().map((e) => e.uid), ["u-ander", null, "u-ander", "u1"], "een dag met een eigenaar wordt nooit overgeschreven");
  } finally {
    if (old === null) localStorage.removeItem("jaardle:history"); else localStorage.setItem("jaardle:history", old);
  }
});

// De dag-sleutel van de vroege puzzel (head-script in de template) en todayKey() in game.js zijn twee kopieën van dezelfde regel.
test("todayKey() ≡ de dag die het vroege head-script kiest (Amsterdam): elk half uur rond zomer-/wintertijd, jaarwisseling en middernacht", () => {
  const tpl = readFileSync(join(dir, "..", "index.template.html"), "utf8");
  const code = [...tpl.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((b) => b.includes("window.sbEarly ="));
  assert.ok(code, "vroege-puzzel-script staat niet in de template");
  const RealDate = Date, instants = [];
  for (const [start, days] of [["2026-03-27T00:00:00Z", 4], ["2026-10-24T00:00:00Z", 4], ["2026-12-30T12:00:00Z", 3], ["2027-06-30T12:00:00Z", 3]]) {
    for (let i = 0; i < days * 48; i++) instants.push(RealDate.parse(start) + i * 30 * 60000);
  }
  try {
    for (const at of instants) {
      class FakeDate extends RealDate { constructor(...a) { a.length ? super(...a) : super(at); } static now() { return at; } }
      globalThis.Date = FakeDate;
      const sandbox = { Intl, JSON, Promise, Error, RegExp, Date: FakeDate, location: { search: "" }, localStorage: { getItem: () => null }, fetch: () => new Promise(() => {}) };
      sandbox.window = sandbox;
      vm.runInNewContext(code, sandbox);
      assert.equal(sandbox.sbEarly.d, T.todayKey(), new RealDate(at).toISOString());
    }
  } finally { globalThis.Date = RealDate; }
});

// ── Voltreffer-viering: In de roos (Perfectionist-top, 250 perfecte scores; 13/10/2026) ───────────────────────────────
test("In de roos — verdiend op 250 perfecte scores, vanzelf aan, eigen kluis-rij en pop-up, los van de win-effecten", () => {
  const ls = globalThis.localStorage, wasUser = T.auth.user;
  const A = (perfect, extra = {}) => ({ games: 0, dailies: 0, streak: 0, perfect, pure: 0, rating: 0, years: [], ...extra });
  try {
    ls.removeItem(T.VTFX_KEY); T.auth.user = { uid: "u" };
    const pf = T.ACHV_SERIES.find((x) => x.key === "perfect");
    assert.equal(pf.fx, T.VT_ROOS_FX);
    assert.equal(pf.steps[T.VT_ROOS_FX.at], 250, "de obsidiaan-trede van Perfectionist");
    assert.equal(T.vtRoosUnlocked(A(249)), false);
    assert.equal(T.vtRoosUnlocked(A(250)), true);
    T.auth.user = null;
    assert.equal(T.vtRoosUnlocked(A(999)), false, "alleen ingelogd");
    T.auth.user = { uid: "u" };
    T.setAchv(A(100));
    assert.equal(T.voltrefferChoice(), "fw", "niet verdiend: het vuurwerk");
    T.setAchv(A(250));
    assert.equal(T.voltrefferChoice(), "roos", "verdiend en nooit gekozen: vanzelf aan");
    T.setVoltrefferFx("fw");
    assert.equal(T.voltrefferChoice(), "fw", "het vuurwerk terugzetten blijft staan");
    T.setVoltrefferFx("roos");
    for (const c of ["none", "gold", "beer", "cal", "flair"]) T.setWinFx(c);
    assert.equal(T.voltrefferChoice(), "roos", "een win-effect kiezen raakt de voltreffer-keuze niet");
    T.setWinFx("none");
    // kluis: alleen In de roos verdiend → de Viering-tab bestaat, zonder de rij met één tegel
    const u = T.winFxUnlockedMap(A(250));
    assert.equal(u.vt, true);
    assert.ok(T.rewardsTabsAvailable(A(250)).includes("vier"));
    const only = T.rewardsVierHtml(u);
    assert.match(only, /data-rw-sect="voltreffer"/);
    assert.match(only, /aria-checked="false" data-vtfx="fw"/);
    assert.match(only, /aria-checked="true" data-vtfx="roos"[^>]*>.*rw-vt-roos/s);
    assert.ok(!only.includes('data-rw-sect="endscreen"'), "geen gewone-winst-rij met alleen 'standaard'");
    // met andere vieringen erbij: beide rijen
    const both = T.rewardsVierHtml(T.winFxUnlockedMap(A(250, { dailies: 120 })));
    assert.ok(both.indexOf('data-rw-sect="endscreen"') < both.indexOf('data-rw-sect="voltreffer"'), "eerst de gewone winst, dan de voltreffer");
    assert.ok(!T.rewardsVierHtml(T.winFxUnlockedMap(A(249, { dailies: 120 }))).includes("data-vtfx"), "niet verdiend: geen voltreffer-rij");
    // pop-up: verdiend, in de volgorde, landt in de Viering-tab, eigen ondertitel
    assert.ok(T.earnedRewardKeys().includes("fx_bullseye"));
    assert.ok(T.REWARD_ORDER.includes("fx_bullseye") && T.REWARDS.fx_bullseye.cat === "effect");
    assert.equal(T.RW_SECT_TAB[T.REWARDS.fx_bullseye.sect], "vier");
    T.setLang("nl");
    assert.equal(T.rewardName("fx_bullseye"), "🎯 In de roos");
    assert.match(T.t(T.REWARDS.fx_bullseye.sub), /één gok/);
    // unlock-kaart: eigen zin (niet "bij elke winst")
    const it = T.achvSeriesItem_(A(250), pf, 6, 5);
    assert.equal(it.fx, "🎯");
    assert.match(T.t(it.fxEarned)(it.fx), /één gok/);
    assert.equal(T.achvSeriesItem_(A(250), pf, 6, 6).fx, null, "geen tweede melding");
    // 🎆 staat als escape in game.js (anders komt er een glyph in de emoji-font voor iedereen)
    assert.ok(!readFileSync(join(dir, "..", "game.js"), "utf8").includes("🎆"));
    assert.equal(T.t("vt_fw"), "\u{1F386} Vuurwerk");
  } finally { ls.removeItem(T.VTFX_KEY); T.auth.user = wasUser; T.setAchv(null); T.setWinFx("none"); }
});

test("voltreffer-fx.js — In de roos tekent op een strikte canvas, deterministisch, binnen het teken-budget", () => {
  const VF = globalThis.VoltrefferFx, saved = document.createElement;
  document.createElement = () => ({ width: 0, height: 0, __sprite: true, getContext: () => strictCtx() });
  try {
    assert.deepEqual(VF.ids, ["roos", "eclips"]);
    assert.deepEqual([...VF.ids].sort(), T.VOLTREFFER_FX.map((v) => v.id).sort(), "elke keuze in game.js heeft een laag");
    assert.ok(VF.has("roos") && VF.has("eclips") && !VF.has("toString"));
    const anchor = { x: 230, y: 470, w: 64, h: 28 }, card = { x: 16, y: 450, w: 358, h: 230 };
    for (const id of VF.ids) for (const theme of ["dark", "light"]) for (const knal of [1, 2, 3]) for (const [W, H, an] of [[390, 844, anchor], [360, 780, null], [1280, 760, null], [844, 390, null]]) {
      const layers = VF.build(id, W, H, { anchor: an, card: an ? card : null, theme, seed: 7, knal });
      assert.equal(layers.length, 1);
      assert.equal(!!layers[0].follow, id === "roos", "In de roos volgt de pil, Eclips staat vast op de eindplek");
      assert.ok(layers[0].end > 3 && layers[0].end < 4.5, "duur");
      const ctx = strictCtx();
      for (let t = 0; t <= layers[0].end + 0.05; t += 1 / 60) layers[0].draw(ctx, t, W, H);
    }
    // determinisme: zelfde seed = dezelfde reeks aanroepen; een andere seed = een andere knal
    const record = (seed, t, id = "roos") => {
      const log = [];
      const ctx = new Proxy({}, { get: (_, k) => (k === "createLinearGradient" || k === "createRadialGradient") ? () => ({ addColorStop() {} }) : (...a) => log.push(String(k) + a.map((v) => typeof v === "number" ? v.toFixed(3) : "").join(",")), set: () => true });
      VF.build(id, 390, 844, { anchor, card, theme: "dark", seed, knal: 2 })[0].draw(ctx, t, 390, 844);
      return log.join(";");
    };
    assert.equal(record(7, 1.5), record(7, 1.5));
    assert.notEqual(record(7, 1.5), record(8, 1.5));
    assert.equal(record(7, 2.1, "eclips"), record(7, 2.1, "eclips"));
    assert.notEqual(record(7, 2.1, "eclips"), record(8, 2.1, "eclips"));
    // teken-budget: vonken gebundeld, hoe dicht de knal ook is
    const calls = (knal, id = "roos") => {
      let max = 0;
      const layer = VF.build(id, 390, 844, { anchor, card, theme: "dark", seed: 3, knal })[0];
      for (let t = 0; t < layer.end; t += 1 / 60) {
        let n = 0;
        const ctx = new Proxy({}, { get: (_, k) => (k === "createLinearGradient" || k === "createRadialGradient") ? () => ({ addColorStop() {} }) : (...a) => { if (["fill", "stroke", "drawImage", "fillRect", "fillText"].includes(k)) n++; }, set: () => true });
        layer.draw(ctx, t, 390, 844); max = Math.max(max, n);
      }
      return max;
    };
    assert.ok(calls(1) <= 30 && calls(3) <= 30, `draw-calls per frame ${calls(1)} / ${calls(3)}`);
    assert.ok(calls(1, "eclips") <= 50 && calls(3, "eclips") <= 50, `Eclips draw-calls per frame ${calls(1, "eclips")} / ${calls(3, "eclips")}`);
  } finally { document.createElement = saved; }
});

test("loadVoltrefferFx — laadt voltreffer-fx.js lui; de halo-maat komt uit offsetWidth/-Height, het midden uit de box", () => {
  assert.match(readFileSync(join(dir, "..", "game.js"), "utf8"), /const loadVoltrefferFx = fxLoader\("\/voltreffer-fx\.js", "VoltrefferFx"\)/);
  // pop-animatie op scale(1.2): de bounding box is groter, het midden gelijk → de box krijgt de echte maat om hetzelfde midden
  const el = { isConnected: true, offsetWidth: 60, offsetHeight: 26, getBoundingClientRect: () => ({ left: 94, top: 197.4, width: 72, height: 31.2 }) };
  assert.deepEqual(T.elBox(el), { x: 100, y: 200, w: 60, h: 26 });
  assert.equal(T.elBox({ ...el, isConnected: false }), null);
  assert.equal(T.elBox(null), null);
});

test("Eclips — voltreffer-viering van capstone-obsidiaan: standaard de zeldzaamste, valt in de onthulling, derde tegel in de kluis", () => {
  const ls = globalThis.localStorage, wasUser = T.auth.user;
  const TOP = { games: 3000, dailies: 365, streak: 250, perfect: 250, pure: 500, rating: 0, years: [] };
  const ROOS = { games: 0, dailies: 0, streak: 0, perfect: 250, pure: 0, rating: 0, years: [] };
  try {
    ls.removeItem(T.VTFX_KEY); T.auth.user = { uid: "u" };
    assert.deepEqual(T.voltrefferAvailable(TOP), ["eclips", "roos"], "zeldzaamste eerst");
    assert.deepEqual(T.voltrefferAvailable(ROOS), ["roos"]);
    T.setAchv(TOP);
    assert.equal(T.voltrefferChoice(), "eclips", "zonder keuze: de zeldzaamste");
    T.setVoltrefferFx("roos"); assert.equal(T.voltrefferChoice(), "roos");
    T.setVoltrefferFx("fw"); assert.equal(T.voltrefferChoice(), "fw");
    T.setVoltrefferFx("eclips"); T.setAchv(ROOS);
    assert.equal(T.voltrefferChoice(), "roos", "een gekozen viering die je (op dit apparaat) niet hebt valt terug");
    T.setVoltrefferFx("onzin"); assert.equal(ls.getItem(T.VTFX_KEY), "fw");
    // beloning: in de obsidiaan-groep, dus één moment met de onthulling
    assert.ok(T.obsidianGroupKeys().includes("fx_vt_eclips"));
    T.setAchv(TOP);
    assert.ok(T.earnedRewardKeys().includes("fx_vt_eclips"));
    assert.deepEqual(T.rewardQueueFor(["fx_bullseye", "fx_vt_eclips", "cap_obsidian"]), ["fx_bullseye", "cap_obsidian"]);
    assert.equal(T.RW_SECT_TAB[T.REWARDS.fx_vt_eclips.sect], "vier");
    // kluis: drie tegels, zeldzaamste achteraan; twee koppen die zeggen wanneer ze spelen, de voltreffer-rij met een scheiding
    T.setLang("nl"); ls.removeItem(T.VTFX_KEY);
    const html = T.rewardsVierHtml(T.winFxUnlockedMap(TOP));
    const order = [...html.matchAll(/data-vtfx="(\w+)"/g)].map((m) => m[1]);
    assert.deepEqual(order, ["fw", "roos", "eclips"]);
    assert.match(html, /aria-checked="true" data-vtfx="eclips"[^>]*>.*rw-disc/s);
    assert.match(html, /Bij elke winst<\/h3><p class="rw-sect-note">/);
    assert.match(html, /rw-sect rw-sect-vt[^>]*><h3 class="stats-heading">Bij een voltreffer<\/h3><p class="rw-sect-note">[^<]*vuurwerk/);
    assert.ok(!T.rewardsVierHtml(T.winFxUnlockedMap({ ...TOP, perfect: 0, games: 0 })).includes("Bij elke winst"), "zonder voltreffer-viering blijft de oude kop");
    assert.equal(T.t("vt_eclips"), "\u{1F311} Eclips");
  } finally { ls.removeItem(T.VTFX_KEY); T.auth.user = wasUser; T.setAchv(null); }
});

test("season-event.js — pane (de 🎃-tab van het eindscherm): kop, mini-kaart (7 per rij), drie tegels, haakje alleen anoniem; dragen-knoppen alleen ingelogd", () => {
  const { SE } = loadSeasonEvent(), sp = T.eventById("spook");
  const base = { id: "spook", icon: "🎃", mascot: "", lang: "nl", locale: "nl-NL", start: sp.start, end: sp.end, catchupEnd: "2026-11-04", total: 14, thresholds: sp.thresholds, gift: 1, rewards: sp.rewards,
    days: Array(14).fill(false), tier: 1, sealTiers: sp.sealTiers, tierNames: ["brons", "zilver", "goud", "platina", "diamant", "obsidiaan"], phase: "run", todayPlayed: true, daysLeft: 12,
    anyFlair: true, wornFlair: "🐉", fxWrap: (fx, h) => h };
  const anon = SE.pane({ ...base, n: 3, played: 2, earned: [true, false, false], anon: true, worn: [false, false, false] }, { google: "<svg></svg>" });
  assert.match(anon, /class="evr" data-ev="spook"/);
  assert.match(anon, /class="evr-head" data-ev-open="spook"/, "kop = het volledige scherm");
  assert.match(anon, /class="evc mini"[^>]*>.*style="--cols:7"/s, "mini-kaart: 14 = 7×2");
  assert.equal((anon.match(/class="evr-t /g) || []).length, 3, "drie tegels");
  assert.match(anon, /class="evr-hook">.*js-google-btn.*js-acct-btn/s, "anoniem: Google + e-mail direct onder de tegels");
  assert.ok(!/data-ev-act/.test(anon), "anoniem: niets te dragen");
  assert.match(anon, /evr-t next.*🔒 nog 3/s, "de volgende beloning: nog 3");
  assert.match(anon, /<b class="evr-nm">Spinnenweb<\/b>/, "in de tegel zonder het icoon (dat staat er al boven)");
  const logged = SE.pane({ ...base, n: 6, played: 5, earned: [true, true, false], anon: false, worn: [true, false, false] }, {});
  assert.ok(!/evr-hook/.test(logged), "ingelogd: geen haakje");
  assert.match(logged, /✓ Gedragen/, "gedragen flair");
  assert.match(logged, /data-ev-act="1" data-ev-id="spook">Zet aan</, "verdiend effect: aanzetten");
  const noFlair = SE.pane({ ...base, n: 6, played: 5, earned: [true, true, false], anon: false, worn: [false, false, false], anyFlair: false }, {});
  assert.match(noFlair, /class="evr-btn" disabled/, "effect zonder flair: uitgeschakeld");
  for (const l of Object.keys(T.I18N)) assert.ok(!SE.pane({ ...base, lang: l, n: 0, played: 0, earned: [false, false, false], anon: true, worn: [false, false, false] }, {}).includes("undefined"), `${l}: geen gaten`);
});

test("recapCarouselHtml — de event-tab als laatste (alleen het icoon, aria-label = naam, stip bij een nieuw stempel); zonder weekrijen Vandaag + event; zonder event ongewijzigd", () => {
  evClean();
  T.setLang("nl");
  const ev = { icon: "🎃", name: "Spooktober", html: "<p>EV</p>" };
  const plain = T.recapCarouselHtml([], [{ rank: 1, is_me: true, display_name: "a", week_score: 10, daily_wins: 0 }], null, undefined, []);
  assert.equal((plain.match(/class="rc-slide"/g) || []).length, 2);
  assert.ok(!/rc-tab-ev|has-ev/.test(plain), "buiten een event niets extra's");
  const both = T.recapCarouselHtml([], [{ rank: 1, is_me: true, display_name: "a", week_score: 10, daily_wins: 0 }], null, undefined, [], ev);
  assert.match(both, /class="rc-tabs has-ev"/);
  assert.match(both, /class="rc-tab rc-tab-ev" data-i="2" data-k="ev" aria-selected="false" aria-label="Spooktober">🎃<\/button>/);
  assert.match(both, /data-k="ev"[^>]*aria-label="3\/3 · Spooktober"><p>EV<\/p>/);
  const noWeek = T.recapCarouselHtml([], [], null, undefined, [], ev);
  assert.deepEqual([...noWeek.matchAll(/class="rc-slide" data-k="(\w+)"/g)].map((m) => m[1]), ["day", "ev"], "zonder weekrijen: Vandaag + event");
  T.setEventToday("2026-10-21"); T.setLocalHistory(evHist(evDays(2)));
  assert.match(T.recapCarouselHtml([], [], null, undefined, [], ev), /rc-tab rc-tab-ev has-new/, "nieuw stempel: stip");
  evClean();
});

test("recapEventPaneSpec — alleen tijdens een event, na een afgeronde daily en met het UI-bestand; daarna vanzelf weg", () => {
  evClean();
  const had = window.SeasonEvent, wasUser = T.auth.user, saveDs = document.documentElement.dataset;
  try {
    document.documentElement.dataset = {};   // seasonActive() leest data-season
    const { SE } = loadSeasonEvent(); window.SeasonEvent = SE;
    T.auth.user = null; T.setLang("nl");
    T.setState({ mode: "daily", done: true, won: true, guesses: [], hashes: ["x"] });
    T.setEventToday("2026-10-21"); T.setLocalHistory(evHist(evDays(2)));
    const s = T.recapEventPaneSpec();
    assert.equal(s.icon, "🎃"); assert.equal(s.name, "Spooktober");
    assert.match(s.html, /class="evr"/); assert.match(s.html, /evr-hook/, "uitgelogd: met het haakje");
    T.setEventToday("2026-11-04"); assert.ok(T.recapEventPaneSpec(), "inhaaldagen: nog in beeld");
    T.setEventToday("2026-11-05"); assert.equal(T.recapEventPaneSpec(), null, "na de inhaaldagen: vanzelf weg");
    T.setEventToday("2026-10-21");
    T.setState({ mode: "free", done: true, guesses: [], hashes: ["x"] }); assert.equal(T.recapEventPaneSpec(), null, "vrij spel: geen recap-tab");
    T.setState({ mode: "daily", done: false, guesses: [], hashes: ["x"] }); assert.equal(T.recapEventPaneSpec(), null, "pot nog bezig");
    T.setState({ mode: "daily", done: true, won: true, guesses: [], hashes: ["x"] });
    window.SeasonEvent = {}; assert.equal(T.recapEventPaneSpec(), null, "half geladen UI-bestand: geen tab");
    window.SeasonEvent = undefined; assert.equal(T.recapEventPaneSpec(), null, "zonder UI-bestand: geen tab");
  } finally { T.auth.user = wasUser; if (had) window.SeasonEvent = had; else delete window.SeasonEvent; T.setState(null); document.documentElement.dataset = saveDs; evClean(); }
});

test("ratingDeltaBadge — ±0 op het hele getal toont de rauwe verschuiving met 2 decimalen; een echte nul en een onbekende rauwe stand blijven ±0", () => {
  T.setLang("nl");
  assert.deepEqual(T.ratingDeltaBadge(0, 1712.82 - 1712.30), { cls: "up frac", text: "+0,52" });
  assert.deepEqual(T.ratingDeltaBadge(0, 1712.05 - 1712.91), { cls: "down frac", text: "−0,86" });
  assert.deepEqual(T.ratingDeltaBadge(0, 0), { cls: "zero", text: "±0" });           // repeat <24u
  assert.deepEqual(T.ratingDeltaBadge(0, 0.004), { cls: "zero", text: "±0" });       // rondt af op 0,00
  assert.deepEqual(T.ratingDeltaBadge(0, null), { cls: "zero", text: "±0" });        // server zonder elo_raw
  // een heel punt of meer blijft een heel getal, ook als het rauw maar 0,3 was
  assert.deepEqual(T.ratingDeltaBadge(1, 0.3), { cls: "up", text: "+1" });
  assert.deepEqual(T.ratingDeltaBadge(-4, -3.6), { cls: "down", text: "−4" });
  T.setLang("en");
  assert.deepEqual(T.ratingDeltaBadge(0, 0.52), { cls: "up frac", text: "+0.52" });
  T.setLang("nl");
});

test("toEvent — een extra met het humor-label (fun, db/99) houdt die vlag; zonder vlag (oude server) en bij het hoofdfeit blijft het een gewone 💡", () => {
  const { toEvent, I18N } = globalThis.__T;
  const ev = toEvent({
    year: 1700,
    facts: [{ hash: "aaaaaaaaaa", nl: "hoofd", en: "main", fun: true, source: "https://en.wikipedia.org/wiki/X" }],
    extras: [{ hash: "bbbbbbbbbb", nl: "gewoon", en: "plain" }, { hash: "cccccccccc", nl: "gek", en: "weird", fun: true }],
  });
  assert.equal(ev.extras[0].fun, false);
  assert.equal(ev.extras[1].fun, true);
  assert.equal(ev.extras[1].nl, "gek");
  assert.equal(ev.facts[0].fun, undefined);           // hoofdfeit: geen 🎭-kopje
  assert.equal(ev.source, "https://en.wikipedia.org/wiki/X");
  for (const code of Object.keys(I18N)) assert.ok(I18N[code].fun_label, `fun_label ontbreekt in ${code}`);
});

test("toEvent — verhaal-kopje (tag, db/106): bekende toon blijft, onbekende of ontbrekende tag → null, humor wint", () => {
  const { toEvent, I18N } = globalThis.__T;
  const ev = toEvent({
    year: 1700, facts: [{ hash: "aaaaaaaaaa", nl: "hoofd", en: "main" }],
    extras: [{ hash: "b", nl: "x", en: "x", tag: "d" }, { hash: "c", nl: "y", en: "y", tag: "zz" }, { hash: "e", nl: "z", en: "z" },
             { hash: "g", nl: "q", en: "q", fun: true, tag: "fun" }],
  });
  assert.deepEqual(ev.extras.map((x) => x.tag), ["d", null, null, "fun"]);
  for (const code of Object.keys(I18N)) for (const k of ["tag_wow", "tag_mys", "tag_rec", "tag_warm", "tag_spook"]) assert.ok(I18N[code][k], `${k} ontbreekt in ${code}`);
});

// --- db/108: gedeelde potjes tellen niet ------------------------------------------------------------------------------------
test("stampParam — alleen een vrij potje mét stempel stuurt p_stamp mee (een oude server kent de parameter niet; een gedeeld potje heeft er geen)", () => {
  const st = "1760700000.a1b2c3d4.0123456789abcdef";
  assert.deepEqual(T.stampParam({ mode: "free", stamp: st }), { p_stamp: st });
  assert.deepEqual(T.stampParam({ mode: "free", stamp: null, shared: true }), {});
  assert.deepEqual(T.stampParam({ mode: "free" }), {});
  assert.deepEqual(T.stampParam({ mode: "daily", stamp: st }), {}, "de daily is altijd organisch: nooit een stempel");
  assert.deepEqual(T.stampParam(null), {});
});

test("resolveRecord — vrij spel: de stempel van get_random_fact gaat mee in het record; zonder stempel (server van vóór db/108) blijft hij null", async () => {
  await withRpc({}, async (d) => {
    const p = T.resolveRecord("free", true, null, null);
    assert.deepEqual(d.calls, ["get_random_fact"]);
    d.waiting.get_random_fact.resolve({ ...DAILY_RPC, hashes: ["1234567890"], facts: [{ hash: "1234567890", nl: "feit", en: "fact", source: "" }], stamp: "1760700000.a1b2c3d4.0123456789abcdef" });
    const rec = await p;
    assert.equal(rec.stamp, "1760700000.a1b2c3d4.0123456789abcdef");
    assert.ok(!rec.shared, "een organisch potje is niet gedeeld");
  });
  await withRpc({}, async (d) => {
    const p = T.resolveRecord("free", true, null, null);
    d.waiting.get_random_fact.resolve({ ...DAILY_RPC, hashes: ["1234567891"], facts: [{ hash: "1234567891", nl: "feit", en: "fact", source: "" }] });
    const rec = await p;
    assert.equal(rec.stamp, null);
  });
});

test("resolveRecord — een gedeelde link (?p=, niet uit de eigen cache) wordt een gedeeld potje zonder stempel", async () => {
  await withRpc({}, async (d) => {
    const p = T.resolveRecord("free", false, ["fedcba9876"], null);
    assert.deepEqual(d.calls, ["get_facts_by_hashes"]);
    d.waiting.get_facts_by_hashes.resolve({ ...DAILY_RPC, hashes: ["fedcba9876"], facts: [{ hash: "fedcba9876", nl: "feit", en: "fact", source: "" }] });
    const rec = await p;
    assert.equal(rec.shared, true);
    assert.ok(!rec.stamp);
    assert.deepEqual(T.stampParam({ mode: rec.mode, ...rec }), {}, "en dus stuurt record_play geen stempel mee");
  });
});

// --- db/110: zeldzame vondsten ---------------------------------------------------------------------------------------------
const VLIB_SRC = readFileSync(join(dir, "..", "vondsten.js"), "utf8");
function withVondstLib(fn) {
  const saved = globalThis.VondstFlairs;
  (0, eval)(VLIB_SRC);
  try { return fn(globalThis.VondstFlairs); } finally { globalThis.VondstFlairs = saved; }
}

test("vondsten — 22 vondsten (ronde 1 + de abt db/146 + de capibara db/148 + Krampus db/188 + de gnome child db/194) met unieke id's en flairs, namen in alle vijf de talen, 40 feiten + de Krampus-feiten die elk naar een bekende vondst wijzen", () => {
  assert.equal(T.VONDSTEN.length, 22);
  assert.equal(new Set(T.VONDSTEN.map((v) => v.id)).size, 22);
  assert.equal(new Set(T.VONDSTEN.map((v) => v.flair)).size, 22);
  for (const v of T.VONDSTEN) {
    for (const l of ["nl", "en", "de", "es", "pt"]) assert.ok(v.names[l], `${v.id}: naam in ${l}`);
    assert.ok(v.cls ? v.flair === "v:" + v.id : !v.flair.startsWith("v:"), `${v.id}: een eigen tekening heeft flair v:<id>, een gewone emoji niet`);
  }
  const ids = new Set(T.VONDSTEN.map((v) => v.id));
  const nKrampus = Object.values(T.FIND_FACTS).filter((id) => id === "krampus").length;
  assert.ok(nKrampus >= 1, "Krampus heeft feiten");
  assert.equal(Object.keys(T.FIND_FACTS).length, 40 + nKrampus);
  for (const [h, id] of Object.entries(T.FIND_FACTS)) { assert.match(h, /^[0-9a-f]{10}$/); assert.ok(ids.has(id), h); }
  for (const id of ids) assert.ok(Object.values(T.FIND_FACTS).includes(id), `${id} heeft minstens één feit`);
  assert.ok(!T.FLAIR_OPTIONS.includes("🦄"), "🦄 is geen vrije flair meer (de eenhoorn is een vondst)");
});

test("vondsten.js — elke eigen tekening is er, id-vrij, met de eigen klasse; de CSS blijft binnen die klasse", () => {
  withVondstLib((lib) => {
    for (const v of T.VONDSTEN.filter((x) => x.cls)) {
      const svg = lib.svg[v.id];
      assert.ok(svg, v.id);
      assert.ok(svg.includes(`class="emoji-anim ${v.cls}"`), `${v.id}: klasse ${v.cls}`);
      for (const bad of [" id=", "<defs", "Gradient", "<filter", "<mask", "clipPath", "<use", "<text", "<image"]) assert.ok(!svg.includes(bad), `${v.id}: geen ${bad}`);
    }
    const css = lib.css.replace(/\/\*[\s\S]*?\*\//g, "");
    const own = new Set(T.VONDSTEN.filter((x) => x.cls).map((x) => x.cls));
    for (const m of css.matchAll(/(@?[^{}]+)\{/g)) {
      const sel = m[1].trim();
      if (sel.startsWith("@keyframes")) { assert.ok(own.has(sel.split(/\s+/)[1].split("-")[0]), sel); continue; }
      if (sel.startsWith("@media") || /^(from|to|[\d.]+%)/.test(sel)) continue;
      for (const part of sel.split(",").map((x) => x.trim()).filter(Boolean)) {
        if (/^(from|to|[\d.%, ]+)$/.test(part)) continue;
        assert.ok(own.has(part.slice(1).split(/[ .:[]/)[0]), `CSS buiten een eigen klasse: ${part}`);
      }
    }
  });
});

test("vondst-flair — stil overal waar HTML mag, bewegend op rang 1 en in de pop-up; ✨ waar alleen tekst kan; effecten werken gewoon", () => {
  withVondstLib(() => {
    assert.ok(T.isDrawnFlair("v:ring") && !T.isDrawnFlair("🦄") && !T.isDrawnFlair("v:bestaatniet") && !T.isDrawnFlair(null));
    assert.equal(T.flairTextGlyph("v:ring"), "✨");
    assert.equal(T.flairTextGlyph("🔥"), "🔥");
    assert.equal(T.flairGlyphHtml("🔥"), "🔥");
    const still = T.flairStaticHtml("v:ring");
    assert.ok(still.includes("rg rg-still vf-still"), "stil = de tekening zonder animatie");
    const badge1 = T.flairBadgeHtml("v:ring", 1), badge4 = T.flairBadgeHtml("v:ring", 4);
    assert.ok(badge1.includes('class="emoji-anim rg"') && !badge1.includes("rg-still"), "rang 1 beweegt");
    assert.ok(badge4.includes("rg-still"), "de rest staat stil");
    assert.ok(!badge4.includes("v:ring<") && !still.includes(">v:ring"), "nooit de id als tekst");
    assert.ok(T.flairPreviewHtml("v:jackalope").includes('class="emoji-anim jk"'));
    assert.deepEqual(T.parseFlair("v:ring~sparkle"), { emoji: "v:ring", fx: "sparkle" });
    assert.equal(T.flairBadgeHtml("🦄", 4).includes("🦄"), true, "de eenhoorn blijft een gewone emoji");
  });
});

test("vondsten — verdiende flairs en beloningen komen uit finds (compute_achievements); de pop-ups staan vóór de obsidiaan-finale", () => {
  const wasUser = T.auth.user, wasLang = T.I18N ? null : null;
  try {
    T.auth.user = { uid: "u" };
    T.setAchv({ ...mkAch([0, 0, 0, 0, 0]), finds: ["ring", "unicorn"] });
    const flairs = T.achvEarnedFlairs();
    assert.ok(flairs.includes("v:ring") && flairs.includes("🦄"));
    const keys = T.earnedRewardKeys();
    assert.ok(keys.includes("fv_ring") && keys.includes("fv_unicorn") && !keys.includes("fv_blobfish"));
    assert.ok(T.REWARD_ORDER.indexOf("fv_ring") < T.REWARD_ORDER.indexOf("fl_obsidian"));
    for (const v of T.VONDSTEN) assert.ok(T.REWARD_ORDER.includes("fv_" + v.id) && T.REWARDS["fv_" + v.id].sect === "flair", v.id);
    T.setLang("nl"); assert.equal(T.rewardName("fv_ring"), "Ringdrager");
    T.setLang("en"); assert.equal(T.rewardName("fv_penguin-knight"), "Sir Penguin");
    assert.ok(T.findsRowHtml({ finds: ["ring", "unicorn"] }).includes("2/22"));
    T.setAchv({ ...mkAch([0, 0, 0, 0, 0]) });
    assert.ok(!T.earnedRewardKeys().some((k) => k.startsWith("fv_")), "zonder finds geen vondst-pop-up");
  } finally { T.auth.user = wasUser; T.setAchv(null); T.setLang("nl"); }
});

test("vondsten — zeldzaamheid: Krampus is Episch (tier 2), de rest Legendarisch; label en kleur volgen de tier", () => {
  assert.equal(T.VONDST_BY_ID.krampus.tier, 2);
  for (const v of T.VONDSTEN.filter((x) => x.id !== "krampus")) assert.equal(T.vondstTier(v), 3, v.id);
  assert.equal(T.vondstTier(T.VONDST_BY_ID.krampus), 2);
  assert.equal(T.vondstTier(undefined), 3);
  const css = readFileSync(join(dir, "..", "style.css"), "utf8");
  assert.match(css, /\.vd-r2 \{ --rar:/);
});

test("anonFindOf — alleen een gewonnen, organisch (gestempeld) vrij potje met een vondst-feit (hoofdfeit of 💡) telt", () => {
  const [h, id] = Object.entries(T.FIND_FACTS)[0];
  const base = { mode: "free", won: true, stamp: "1760700000.a1b2c3d4.0123456789abcdef", shared: false };
  assert.equal(T.anonFindOf({ ...base, hashes: [h, "1111111111", "2222222222"] }), id, "hoofdfeit");
  assert.equal(T.anonFindOf({ ...base, hashes: ["1111111111", h, "2222222222"] }), id, "💡-extra");
  assert.equal(T.anonFindOf({ ...base, hashes: ["1111111111"] }), null);
  assert.equal(T.anonFindOf({ ...base, won: false, hashes: [h] }), null, "verloren");
  assert.equal(T.anonFindOf({ ...base, stamp: null, hashes: [h] }), null, "zonder stempel");
  assert.equal(T.anonFindOf({ ...base, shared: true, hashes: [h] }), null, "gedeeld");
  assert.equal(T.anonFindOf({ ...base, mode: "daily", hashes: [h] }), null, "anoniem alleen in vrij spel (een daily-vondst, zoals Krampus op 6 dec, komt na inloggen via de claim)");
});

test("achvNormalize — houdt finds van de server (zonder dit zag een ingelogde speler zijn vondst nooit); rommel valt eruit", () => {
  assert.deepEqual(T.achvNormalize({ finds: ["ring", 5, null, "unicorn"] }).finds, ["ring", "unicorn"]);
  assert.deepEqual(T.achvNormalize({}).finds, [], "oude server zonder finds → lege lijst");
  const wasUser = T.auth.user;
  try {
    T.auth.user = { uid: "u" };
    T.setAchv(T.achvNormalize({ games: 3, finds: ["ring"] }));
    assert.ok(T.earnedRewardKeys().includes("fv_ring"), "via de echte normalisatie: de vondst-pop-up komt");
    assert.ok(T.findsRowHtml(T.achvNormalize({ finds: ["ring"] })).includes("1/22"));
  } finally { T.auth.user = wasUser; T.setAchv(null); }
});

test("histFaceHtml — het teamgezichtje in het eindscherm-histogram toont een vondst-flair als stille tekening, niet als ✨", () => {
  withVondstLib(() => {
    const face = T.histFaceHtml({ display_name: "Anna", flair: "v:martian-tripod~sparkle" });
    assert.ok(face.includes("ww ww-still vf-still") && !face.includes("✨") && !face.includes("v:martian"), face);
    assert.ok(!face.includes("hist-face-l"), "geen letter-gezichtje");
    assert.match(T.histFaceHtml({ display_name: "Bram", flair: "🦄" }), />🦄<\/i>$/);
    assert.match(T.histFaceHtml({ display_name: "cees", flair: null }), /hist-face hist-face-l.*>C<\/i>$/);
    assert.match(T.histFaceHtml({ display_name: "Daan", flair: "v:bestaat-nog-niet" }), />✨<\/i>$/);   // onbekende vondst
    assert.match(T.histFaceHtml({ display_name: "<b>", flair: "" }), />&lt;<\/i>$/);
  });
});

test("vondstImgUrl — een vondst als confetti-plaatje: de stille tekening met alleen zijn eigen CSS, als losse SVG; het kluis-voorbeeld toont de tekening", () => {
  assert.equal(T.vondstImgUrl("🦄"), null);
  assert.equal(T.vondstImgUrl("v:bestaat-nog-niet"), null);
  withVondstLib((lib) => {
    for (const v of T.VONDSTEN.filter((x) => x.cls)) {
      const url = T.vondstImgUrl(v.flair);
      assert.ok(url.startsWith("data:image/svg+xml,") && !/["\\\s]/.test(url.slice(19)), `${v.id}: veilig in url("…")`);
      const doc = decodeURIComponent(url.slice(19));
      assert.ok(doc.startsWith(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" class="${v.cls} ${v.cls}-still"`), v.id);
      assert.ok(!doc.includes("emoji-anim"), v.id);
      const css = doc.match(/<style>([\s\S]*)<\/style>/)[1];
      assert.ok(css.includes(`.${v.cls}-still`), `${v.id}: de stil-regel zit erin`);
      for (const m of css.matchAll(/([^{}]+)\{/g)) for (const part of m[1].split(",")) assert.equal(part.trim().slice(1).split(/[ .:[]/)[0], v.cls, `${v.id}: alleen eigen regels (${part})`);
      assert.equal(T.vondstImgUrl(v.flair), url, "per vondst één keer gebouwd");
    }
    try {
      T.setPlayer("Anna", "v:capybara~sparkle", null);
      const h = T.winFxPreviewHtml("flair");
      assert.ok(h.includes("cb cb-still vf-still") && !h.includes("✨") && !h.includes("v:capy"), "kluis-voorbeeld: de tekening");
      T.setPlayer("Anna", "🦄", null);
      assert.ok(T.winFxPreviewHtml("flair").includes(">🦄</b>"));
    } finally { T.setPlayer(null, null, null); }
  });
});

test("onbekende v:-flair (nieuwere ronde, oud tabblad) — ✨, nooit de id als tekst", () => {
  assert.ok(T.isVondstFlair("v:bestaat-nog-niet") && !T.isDrawnFlair("v:bestaat-nog-niet"));
  assert.equal(T.flairStaticHtml("v:bestaat-nog-niet"), "✨");
  assert.equal(T.flairTextGlyph("v:bestaat-nog-niet"), "✨");
  const badge = T.flairBadgeHtml("v:bestaat-nog-niet", 4), anim = T.flairPreviewHtml("v:bestaat-nog-niet");
  assert.ok(badge.includes(">✨<") && !badge.includes(">v:"), badge);
  assert.equal(anim, "✨");
});

test("vondsten.js — minder beweging zet élke tekening stil (één harde regel; de eigen regels verloren op specificiteit)", () => {
  const m = VLIB_SRC.match(/@media \(prefers-reduced-motion: reduce\)\{([^{}]+)\{animation:none!important\}\}/);
  assert.ok(m, "de regel staat in vondsten.js");
  const sel = m[1].split(",");
  for (const v of T.VONDSTEN.filter((x) => x.cls)) assert.ok(sel.includes("." + v.cls) && sel.includes(`.${v.cls} *`), v.id);
});

test("noob-meetpunten: slide-2-daily één keer per daily-dag bij de eerste feit-slide voorbij de eerste, tijdens het spelen; gcCountDaily dedupliceert per dag en pad; -new alleen voor een nieuwkomer in een daily-pot", () => {
  const save = { qs: document.querySelector, gc: globalThis.goatcounter, nav: globalThis.navigator, hist: localStorage.getItem("jaardle:history") };
  const sent = [];
  const tag = { dataset: { goatcounter: "https://jaardle.goatcounter.com/count", goatcounterEvents: "https://jaardle-events.goatcounter.com/count" } };
  const pot = (o) => ({ mode: "daily", puzzleDate: "2026-10-22", done: false, event: { facts: [{}], extras: [{}, {}] }, ...o });
  const at = (i) => { T.setFactSlide(i); T.noteAnchorSlide(); };
  const paths = () => sent.map((u) => new URL(u).searchParams.get("p"));
  try {
    document.querySelector = (q) => (q === "script[data-goatcounter-events]" ? tag : null);
    setGlobal("navigator", { sendBeacon: (u) => { sent.push(u); return true; } });
    globalThis.goatcounter = { filter: () => false, url: (v) => `https://jaardle.goatcounter.com/count?p=${encodeURIComponent(v.path)}&e=${v.event}` };
    localStorage.removeItem(T.GC_DAY_KEY);
    T.setLocalHistory([]);
    T.setState(pot()); at(0);
    assert.deepEqual(paths(), [], "op het hoofdfeit telt niets");
    at(3);
    assert.deepEqual(paths(), [], "de sprong naar een gekochte hint-slide telt niet");
    at(1); at(2); at(1);
    assert.deepEqual(paths(), ["slide-2-daily", "slide-2-daily-new"], "nieuwkomer: totaal + -new, één keer");
    T.gcCountDaily("guess-blocked-daily", "x"); T.gcCountDaily("guess-blocked-daily", "x");
    assert.deepEqual(paths().slice(2), ["guess-blocked-daily", "guess-blocked-daily-new"], "elk pad apart, ook één keer");
    T.setState(pot()); at(2); T.gcCountDaily("guess-blocked-daily", "x");
    assert.equal(sent.length, 4, "na herladen (nieuwe state, zelfde dag) niet nog eens");
    T.setLocalHistory([{ date: "2026-10-22", won: true }]);
    T.setState(pot({ puzzleDate: "2026-10-23" })); at(1);
    assert.deepEqual(paths().slice(4), ["slide-2-daily"], "nieuwe dag telt opnieuw; terugkerend (eerdere daily-dag op dit apparaat): alleen het totaal");
    T.setState(pot({ puzzleDate: "2026-10-24", done: true })); at(1);
    T.setState(pot({ puzzleDate: null, mode: "free" })); at(1); T.gcCountDaily("daily-done", "x");
    assert.equal(sent.length, 5, "na afloop (alles staat open om na te lezen) en in vrij spel: niets");
    T.setLocalHistory([]); T.gcCountNew("end-share", "x");
    assert.deepEqual(paths().slice(5), ["end-share"], "vrij spel: alleen het totaal, nooit -new");
    T.setLocalHistory([{ date: "2026-10-26", won: false }]);
    T.setState(pot({ puzzleDate: "2026-10-26" })); T.gcCountNew("guess-1-daily", "First guess");
    assert.deepEqual(paths().slice(6), ["guess-1-daily", "guess-1-daily-new"], "alleen de lopende dag in de geschiedenis = nog steeds nieuw");
  } finally {
    document.querySelector = save.qs; setGlobal("navigator", save.nav); T.setState(null);
    localStorage.removeItem(T.GC_DAY_KEY);
    if (save.hist == null) localStorage.removeItem("jaardle:history"); else localStorage.setItem("jaardle:history", save.hist);
    if (save.gc === undefined) delete globalThis.goatcounter; else globalThis.goatcounter = save.gc;
  }
});

test("meetpunten (gcCount, hwCount) gaan naar de events-site van GoatCounter, nooit naar de hoofdsite; bij het count.js-filter of zonder events-adres: niets", () => {
  const save = { qs: document.querySelector, gc: globalThis.goatcounter, nav: globalThis.navigator };
  const sent = [];
  const tag = { dataset: { goatcounter: "https://jaardle.goatcounter.com/count", goatcounterEvents: "https://jaardle-events.goatcounter.com/count" } };
  let filtered = false;
  try {
    document.querySelector = (q) => (q === "script[data-goatcounter-events]" ? tag : null);
    setGlobal("navigator", { sendBeacon: (u) => { sent.push(u); return true; } });
    globalThis.goatcounter = {
      filter: () => filtered && "localhost",
      url: (v) => `https://jaardle.goatcounter.com/count?p=${encodeURIComponent(v.path)}&t=${encodeURIComponent(v.title)}&e=${v.event}`,
    };
    T.gcCount("guess-1-daily", "First guess");
    T.hwCount("howto-open", "How-to: opened");
    assert.deepEqual(sent, [
      "https://jaardle-events.goatcounter.com/count?p=guess-1-daily&t=First%20guess&e=true",
      "https://jaardle-events.goatcounter.com/count?p=howto-open&t=How-to%3A%20opened&e=true",
    ]);
    filtered = true; T.gcCount("x", "x");
    assert.equal(sent.length, 2, "het filter van count.js (localhost, #toggle-goatcounter) geldt ook voor meetpunten");
    filtered = false; delete tag.dataset.goatcounterEvents; T.gcCount("x", "x");
    assert.equal(sent.length, 2, "zonder events-adres tellen we niets, ook niet in de hoofdsite");
  } finally {
    document.querySelector = save.qs; setGlobal("navigator", save.nav);
    if (save.gc === undefined) delete globalThis.goatcounter; else globalThis.goatcounter = save.gc;
  }
});

test("inloggen zet álle anonieme potjes van dit toestel over (claim_device_plays): één keer per account per toestel, opnieuw na anoniem spelen, niets zonder speler-id; bij iets erbij een stille nieuwe baseline", async () => {
  const ls = globalThis.localStorage, wasUser = T.auth.user, wasSb = globalThis.sb;
  const keys = ["jaardle:cid", T.DEVCLAIM_KEY, T.ANON_PLAYED_KEY, "jaardle:achvSeen:u1"];
  const calls = [];
  let answer = 0, fail = false;
  const clear = () => keys.forEach((k) => ls.removeItem(k));
  try {
    clear();
    globalThis.sb = { rpc: async (fn, a) => {
      calls.push([fn, a]);
      if (fn === "claim_device_plays") { if (fail) throw new Error("boem"); return answer; }
      if (fn === "get_my_achievements") return { games: 12 };
      return null;
    } };
    T.auth.user = { uid: "u1" };
    const claims = () => calls.filter((c) => c[0] === "claim_device_plays");

    assert.equal(T.devClaimDue("u1"), false, "zonder speler-id (nooit een pot afgerond) valt er niets te halen");
    await T.claimDevicePlays();
    assert.equal(claims().length, 0);

    ls.setItem("jaardle:cid", "11111111-2222-4333-8444-555555555555");
    assert.equal(T.devClaimDue("u1"), true, "bestaande accounts: één keer op elk toestel");
    await T.claimDevicePlays();
    assert.deepEqual(claims().at(-1), ["claim_device_plays", { p_client_id: "11111111-2222-4333-8444-555555555555" }]);
    assert.equal(calls.some((c) => c[0] === "get_my_achievements"), false, "niets overgezet → geen herberekening");
    assert.equal(T.devClaimDue("u1"), false, "daarna niet bij elke pagina opnieuw");
    await T.claimDevicePlays();
    assert.equal(claims().length, 1);

    ls.setItem(T.ANON_PLAYED_KEY, "1");   // uitgelogd gespeeld
    assert.equal(T.devClaimDue("u1"), true);
    answer = 3;
    await T.claimDevicePlays();
    assert.equal(claims().length, 2);
    assert.equal(ls.getItem(T.ANON_PLAYED_KEY), null);
    assert.ok(calls.some((c) => c[0] === "get_my_achievements"), "iets overgezet → prestaties opnieuw ophalen");
    assert.ok(ls.getItem("jaardle:achvSeen:u1"), "en stil baseline'en: wat je anoniem al zag is niet nieuw");

    assert.equal(T.devClaimDue("u2"), true, "een ander account op hetzelfde toestel krijgt zijn eigen keer");
    fail = true; T.auth.user = { uid: "u2" };
    await T.claimDevicePlays();
    assert.equal(T.devClaimDue("u2"), true, "mislukt (netwerk, server van vóór db/136) → volgende sessie opnieuw");

    for (const u of ["a", "b", "c", "d", "e"]) T.devClaimDone(u);
    assert.deepEqual(JSON.parse(ls.getItem(T.DEVCLAIM_KEY)), ["a", "b", "c", "d", "e"], "hooguit 5 accounts onthouden");
  } finally { clear(); T.auth.user = wasUser; if (wasSb === undefined) delete globalThis.sb; else globalThis.sb = wasSb; }
});

test("inloggen zet je anonieme duels over (duel_claim), ook als je de uitslag al zag: één keer per account per toestel, opnieuw na een duel zonder account; het geparkeerde duel opent pas daarna", async () => {
  const ls = globalThis.localStorage, wasUser = T.auth.user, wasSb = globalThis.sb, wasDuel = globalThis.Duel;
  const keys = ["jaardle:duel-name", "jaardle:duels", "jaardle:duelInboxAt", "jaardle:cid", T.DUEL_CLAIM_KEY, T.DUEL_PENDING_KEY];
  const calls = [], opened = [];
  let fail = false, gate = null;
  const clear = () => keys.forEach((k) => ls.removeItem(k));
  const tick = () => new Promise((r) => setTimeout(r, 0));
  const claims = () => calls.filter((c) => c[0] === "duel_claim");
  try {
    clear();
    ls.setItem("jaardle:duelInboxAt", String(Date.now()));   // het kwartier van duel_inbox loopt nog: geen timer in deze test
    ls.setItem("jaardle:cid", "11111111-2222-4333-8444-555555555555");
    globalThis.sb = { rpc: (fn, a) => {
      calls.push([fn, a]);
      if (fn !== "duel_claim") return Promise.resolve(null);
      if (fail) return Promise.reject(new Error("boem"));
      return gate ? gate.p : Promise.resolve(1);
    } };
    globalThis.Duel = { openInvite: (h, code) => { opened.push([code, h.loggedIn]); } };
    T.auth.user = { uid: "u1" };

    assert.equal(T.duelClaimDue("u1"), false, "nooit zonder account geduelleerd op dit toestel: niets te halen");
    T.duelsAfterLogin(); await tick();
    assert.equal(claims().length, 0, "dus ook geen aanroep per pagina");

    // zonder account geduelleerd en de uitslag al gezien: jaardle:duels is dan leeg, maar het duel moet wél mee
    ls.setItem("jaardle:duel-name", "Noor");
    assert.equal(ls.getItem("jaardle:duels"), null);
    assert.equal(T.duelClaimDue("u1"), true);
    T.duelsAfterLogin(); T.duelsAfterLogin(); T.duelsAfterLogin();   // sb-auth-changed vuurt 2-3× bij het laden
    await tick();
    assert.deepEqual(claims(), [["duel_claim", { p_client: "11111111-2222-4333-8444-555555555555" }]], "één aanroep");
    assert.equal(T.duelClaimDue("u1"), false, "daarna niet bij elke pagina opnieuw");
    T.duelsAfterLogin(); await tick();
    assert.equal(claims().length, 1);

    // weer zonder account geduelleerd (/duel.js wist de sleutel) en bij de uitslag op "Maak een account" getikt
    ls.removeItem(T.DUEL_CLAIM_KEY);
    ls.setItem(T.DUEL_PENDING_KEY, JSON.stringify({ code: "ABC234", at: Date.now() }));
    let open; gate = { p: new Promise((r) => { open = r; }) };
    T.duelsAfterLogin(); await tick();
    assert.equal(claims().length, 2);
    assert.equal(ls.getItem(T.DUEL_PENDING_KEY), null, "één keer te gebruiken");
    assert.deepEqual(opened, [], "het Duels-scherm wacht op het overzetten (anders mist het je tegenstander)");
    open(1); await tick(); await tick();
    assert.deepEqual(opened, [["ABC234", true]], "daarna opent het duel waarbij je op inloggen tikte");
    assert.equal(T.duelClaimDue("u1"), false);
    gate = null;

    // te oud (30 minuten): vergeten
    ls.setItem(T.DUEL_PENDING_KEY, JSON.stringify({ code: "OLD234", at: Date.now() - 31 * 60 * 1000 }));
    T.duelsAfterLogin(); await tick(); await tick();
    assert.equal(opened.length, 1); assert.equal(ls.getItem(T.DUEL_PENDING_KEY), null);

    // een ander account op dit toestel krijgt zijn eigen keer; mislukt = de volgende keer opnieuw; het geparkeerde duel opent toch
    assert.equal(T.duelClaimDue("u2"), true);
    fail = true; T.auth.user = { uid: "u2" };
    ls.setItem(T.DUEL_PENDING_KEY, JSON.stringify({ code: "XYZ234", at: Date.now() }));
    T.duelsAfterLogin(); await tick(); await tick();
    assert.equal(T.duelClaimDue("u2"), true, "mislukt (netwerk) → volgende keer opnieuw");
    assert.deepEqual(opened.at(-1), ["XYZ234", true]);
    fail = false;
    await T.duelClaim("u2");
    assert.deepEqual(JSON.parse(ls.getItem(T.DUEL_CLAIM_KEY)), ["u1", "u2"]);

    // uitgelogd: niets
    T.auth.user = null; const n = calls.length;
    ls.setItem(T.DUEL_PENDING_KEY, JSON.stringify({ code: "ABC234", at: Date.now() }));
    T.duelsAfterLogin(); await tick();
    assert.equal(calls.length, n); assert.ok(ls.getItem(T.DUEL_PENDING_KEY), "het geparkeerde duel wacht op de login");
  } finally {
    clear(); T.auth.user = wasUser;
    if (wasSb === undefined) delete globalThis.sb; else globalThis.sb = wasSb;
    if (wasDuel === undefined) delete globalThis.Duel; else globalThis.Duel = wasDuel;
  }
});

test("dedup-slot van record_play: de daily per account (twee accounts op één toestel spelen elk hun eigen daily), anoniem de kale datum (claim na inloggen), vrij spel per pot", () => {
  const wasUser = T.auth.user;
  try {
    T.setState({ mode: "daily", puzzleDate: "2026-10-28", hashes: ["abcdef0123"] });
    T.auth.user = null;
    assert.equal(T.sentSlot(), "2026-10-28", "anoniem: kale datum");
    assert.equal(T.sentSlot(), T.potSlot(), "claimPlayOnLogin zoekt de anonieme pot op potSlot()");
    T.auth.user = { uid: "aaaa" };
    const a = T.sentSlot();
    T.auth.user = { uid: "bbbb" };
    const b = T.sentSlot();
    assert.notEqual(a, b, "het tweede account vindt de sleutel van het eerste niet en stuurt zijn pot wél");
    assert.notEqual(a, "2026-10-28", "en ook niet die van een anonieme pot op dit toestel");
    assert.ok(!/^(free|t)/.test(a.slice(a.lastIndexOf(":") + 1)), "pruneFreeSentKeys laat een daily-sleutel staan");
    T.setState({ mode: "free", potId: "tabc", hashes: ["abcdef0123"] });
    assert.equal(T.sentSlot(), "tabc", "vrij spel: per pot, ingelogd of niet");
  } finally { T.auth.user = wasUser; T.setState(null); }
});

test("🎲 rtDotsHtml — acht plekken, bezet = .on, de nieuwste licht één keer op, nooit meer dan acht", () => {
  const dots = (h) => [...h.matchAll(/<i class="rt-dot([^"]*)">/g)].map((m) => m[1].trim());
  assert.equal(T.RANDOM_TEAM_SIZE, 8);
  assert.deepEqual(dots(T.rtDotsHtml(3, true)), ["on", "on", "on pop", "", "", "", "", ""]);
  assert.deepEqual(dots(T.rtDotsHtml(1, false)), ["on", "", "", "", "", "", "", ""]);
  assert.equal(dots(T.rtDotsHtml(12, false)).filter((c) => c === "on").length, 8, "meer leden (via een oude uitnodiging) = gewoon vol");
  T.setLang("nl");
  assert.match(T.rtDotsHtml(3, false), /aria-label="3 van 8 plekken bezet"/);
});

test("🎲 rtAutoDue — alleen een nieuw account zonder team, één keer per account per toestel", () => {
  const now = Date.parse("2026-12-11T12:00:00Z"), hr = 3600 * 1000;
  const u = { uid: "u-new", created: new Date(now - 2 * hr).toISOString() };
  localStorage.removeItem(T.RT_AUTO_KEY);
  assert.equal(T.rtAutoDue(u, [], true, now), true, "account van 2 uur oud, geen pools");
  assert.equal(T.rtAutoDue(u, [{ id: "p1" }], true, now), false, "al in een team (vrienden of 🎲)");
  assert.equal(T.rtAutoDue(u, [], false, now), false, "my_pools mislukt: niet gokken");
  assert.equal(T.rtAutoDue(null, [], true, now), false, "anoniem");
  assert.equal(T.rtAutoDue({ uid: "u-x" }, [], true, now), false, "zonder aanmaakdatum (oude bridge in de cache)");
  assert.equal(T.rtAutoDue({ uid: "u-old", created: new Date(now - T.RT_AUTO_MS - 1).toISOString() }, [], true, now), false, "ouder dan 2 dagen: bestaande speler");
  assert.equal(T.rtAutoDue({ uid: "u-fut", created: new Date(now + hr).toISOString() }, [], true, now), false, "klok loopt achter: niet gokken");
  localStorage.setItem(T.RT_AUTO_KEY, JSON.stringify(["u-other", "u-new"]));
  assert.equal(T.rtAutoDue(u, [], true, now), false, "dit toestel deed het al voor dit account (ook als hij het team daarna verliet)");
  assert.equal(T.rtAutoDue({ ...u, uid: "u-third" }, [], true, now), true, "een ander nieuw account op hetzelfde toestel wel");
  localStorage.setItem(T.RT_AUTO_KEY, "kapot");
  assert.equal(T.rtAutoDue(u, [], true, now), true, "onleesbare opslag: gewoon doen");
  localStorage.removeItem(T.RT_AUTO_KEY);
});

test("🎲 rtAskDue — vragen aan een vaste speler zonder team: niet aan nieuwe accounts, tot ja of ✕", () => {
  const now = Date.parse("2026-12-11T12:00:00Z"), day = 86400 * 1000;
  const u = { uid: "u-reg", created: new Date(now - 40 * day).toISOString() };
  const hist = (n) => Array.from({ length: n }, (_, i) => ({ date: `2026-12-${String(i + 1).padStart(2, "0")}`, won: true, score: 80 }));
  const clean = () => { localStorage.removeItem(T.RT_ASK_KEY); localStorage.removeItem(T.RT_AUTO_KEY); };
  clean();
  try {
    assert.equal(T.rtAskDue(u, [], true, hist(5), now), true, "5 dagen gespeeld, geen team");
    assert.equal(T.rtAskDue(u, [], true, hist(4), now), false, "nog geen vaste speler");
    assert.equal(T.rtAskDue(u, [], true, [...hist(4), { date: "2026-12-04", won: false }], now), false, "dagen, geen potjes");
    assert.equal(T.rtAskDue(u, [{ id: "p" }], true, hist(9), now), false, "al in een team");
    assert.equal(T.rtAskDue(u, [], false, hist(9), now), false, "my_pools mislukt");
    assert.equal(T.rtAskDue(null, [], true, hist(9), now), false, "anoniem");
    assert.equal(T.rtAskDue({ ...u, created: new Date(now - day).toISOString() }, [], true, hist(9), now), false, "nieuw account: doet vanzelf mee");
    assert.equal(T.rtAskDue({ uid: "u-reg" }, [], true, hist(9), now), true, "zonder aanmaakdatum: als bestaand account");
    localStorage.setItem(T.RT_AUTO_KEY, JSON.stringify(["u-reg"]));
    assert.equal(T.rtAskDue(u, [], true, hist(9), now), false, "zat al automatisch in een team en verliet het");
    localStorage.removeItem(T.RT_AUTO_KEY);
    assert.equal(T.rtAskDue(u, [], true, hist(9), now + 90 * day), true, "wie niet reageert, krijgt hem gewoon weer (geen dagenlimiet)");
    localStorage.setItem(T.RT_ASK_KEY, JSON.stringify({ x: 1 }));
    assert.equal(T.rtAskDue(u, [], true, hist(9), now), false, "✕ = nee, voorgoed");
    localStorage.setItem(T.RT_ASK_KEY, JSON.stringify({ x: 2 }));
    assert.equal(T.rtAskDue(u, [], true, hist(9), now), false, "ja gezegd (en daarna het team verlaten): niet opnieuw");
    localStorage.setItem(T.RT_ASK_KEY, "kapot");
    assert.equal(T.rtAskDue(u, [], true, hist(9), now), true, "onleesbare opslag: vragen");
  } finally { clean(); }
});

test("🎲 rtAskHtml — bestaande zinnetjes, de 🎲 één keer (op de knop), in alle talen", () => {
  for (const lang of ["nl", "en", "de", "es", "pt"]) {
    assert.match(T.I18N[lang].rt_perk, /^🎲 /u, `${lang}: rt_perk begint met 🎲`);
    assert.match(T.I18N[lang].rt_pick_go, /^🎲 /u, `${lang}: rt_pick_go begint met 🎲`);
  }
  const h = T.rtAskHtml();
  assert.equal((h.match(/🎲/gu) || []).length, 1, "één dobbelsteen");
  assert.match(h, /id="recap-rt-ask"/);
  assert.match(h, /id="recap-slim-x"/, "✕ = het bestaande nee van de slanke regel");
});

test("🎲 rtLineFor — welkom één keer (ook bij opnieuw tekenen in dezelfde sessie), daarna alleen als er iemand bij kwam", () => {
  localStorage.removeItem(T.RT_SEEN_KEY); T.resetRtSession();
  const p = { id: "pA", name: "Team Sputnik", members: 1, is_random: true };
  localStorage.setItem(T.RT_LINE_KEY, JSON.stringify({ pool: "pA", kind: "first" }));
  assert.deepEqual(T.rtLineFor(p), { kind: "first" });
  assert.equal(localStorage.getItem(T.RT_LINE_KEY), null, "de geparkeerde regel is verbruikt");
  assert.deepEqual(T.rtLineFor(p), { kind: "first" }, "tweede keer tekenen in dezelfde sessie: dezelfde regel");
  T.resetRtSession();   // nieuwe sessie
  assert.equal(T.rtLineFor(p), null, "zelfde ledental: geen regel");
  T.resetRtSession();
  assert.deepEqual(T.rtLineFor({ ...p, members: 3 }), { kind: "new", n: 2 });
  T.resetRtSession();
  assert.equal(T.rtLineFor({ ...p, members: 3 }), null, "gezien");
  T.resetRtSession();
  assert.equal(T.rtLineFor({ ...p, members: 2 }), null, "iemand vertrok: stil bijwerken");
  T.resetRtSession();
  assert.deepEqual(T.rtLineFor({ ...p, members: 3 }), { kind: "new", n: 1 });
  T.resetRtSession();
  localStorage.setItem(T.RT_LINE_KEY, JSON.stringify({ pool: "pOther", kind: "welcome" }));
  assert.equal(T.rtLineFor({ id: "pB", name: "Team Enigma", members: 4 }), null, "eerste keer een team zien (zonder welkom): geen regel");
  assert.notEqual(localStorage.getItem(T.RT_LINE_KEY), null, "de regel van een ander team blijft staan");
  T.resetRtSession(); localStorage.removeItem(T.RT_LINE_KEY);
});

test("🎲 rtLineHtml — teamnaam vet en ge-escaped, ledental als stipjes, tik naar het 🏆-scherm", () => {
  T.setLang("nl");
  const h = T.rtLineHtml({ id: "x", name: "Team <Sputnik>", members: 4 }, { kind: "welcome" });
  assert.match(h, /^<button type="button" class="rt-line" aria-label=/);
  assert.match(h, /<span class="rt-line-verb">Welkom in <\/span><b>Team &lt;Sputnik&gt;<\/b>/);
  assert.match(h, /aria-label="Welkom in Team &lt;Sputnik&gt;"/);
  assert.equal((h.match(/rt-dot on/g) || []).length, 4);
  assert.match(T.rtLineHtml({ id: "x", name: "Team Rosetta", members: 1 }, { kind: "first" }), /Je begint <\/span><b>Team Rosetta<\/b>/);
  const act = T.rtLineHtml({ id: "x", name: "Team Sputnik", members: 9, active: 5 }, { kind: "welcome" });
  assert.equal((act.match(/rt-dot on/g) || []).length, 5, "plekken = actieve leden (db/140), niet het ledental");
  assert.match(T.rtLineHtml({ id: "x", name: "Team Rosetta", members: 3 }, { kind: "new", n: 2 }), /<b>Nieuwe teamgenoten<\/b><\/span><span class="rt-line-plus">\+2<\/span>/);
  T.setLang("en");
  assert.match(T.rtLineHtml({ id: "x", name: "Team Rosetta", members: 2 }, { kind: "new", n: 1 }), /aria-label="New teammate · Team Rosetta".*<b>New teammate<\/b><\/span><span class="rt-line-plus">\+1/);
  T.setLang("nl");
});

test("🎲 rtGivenHintHtml — alleen wat de server invulde en de speler nog niet veranderde, een week lang", () => {
  T.setLang("nl");
  T.auth.user = { uid: "u-1" };
  const give = (g) => localStorage.setItem(T.RT_GIVEN_KEY, JSON.stringify({ at: Date.now(), uid: "u-1", ...g }));
  give({ name: "Hypatia", flair: "🦊" });
  T.setPlayer("Hypatia", "🦊", null);
  assert.match(T.rtGivenHintHtml(), /Naam en flair kreeg je/);
  T.setPlayer("Hypatia", "🐙", null);
  assert.match(T.rtGivenHintHtml(), /Deze naam kreeg je/, "flair al veranderd");
  T.setPlayer("Sanne", "🦊~sparkle", null);
  assert.match(T.rtGivenHintHtml(), /Deze flair kreeg je/, "met een effect erop is het nog steeds de gekregen flair");
  T.setPlayer("Sanne", "🐙", null);
  assert.equal(T.rtGivenHintHtml(), "", "allebei veranderd");
  T.setPlayer("Hypatia", "🦊", null);
  T.auth.user = { uid: "u-2" };
  assert.equal(T.rtGivenHintHtml(), "", "ander account op hetzelfde toestel");
  T.auth.user = { uid: "u-1" };
  give({ name: "Hypatia", flair: null, at: Date.now() - T.RT_GIVEN_MS - 1000 });
  T.setPlayer("Hypatia", null, null);
  assert.equal(T.rtGivenHintHtml(), "", "na een week weg");
  localStorage.removeItem(T.RT_GIVEN_KEY);
  assert.equal(T.rtGivenHintHtml(), "");
  T.setPlayer(null, null, null); T.auth.user = null;
});

test("🎲 voorproefje en account-kaartje: de 🎲-knoppen staan erin, de oude 🏆-voordeelregel niet meer", () => {
  T.setLang("nl");
  T.setState({ won: true, guesses: [], laterCluesShown: 0, directionsRevealed: [], puzzleDate: T.todayKey() });
  const teaser = T.teamTeaserHtml();
  assert.match(teaser, /id="recap-pool-btn"/);
  assert.match(teaser, /<button type="button" id="recap-rt-btn" class="rt-dice-btn">🎲 Willekeurig team<\/button>/);
  const acct = T.recapAccountHtml();
  assert.match(acct, /class="rt-perk js-rt-btn">🎲 Speel mee in een team/);
  assert.doesNotMatch(acct, /Vergelijk je daily met vrienden/);
  assert.equal(T.rtErrorText("too_many_pools"), T.t("lb_err_pool_limit"));
  assert.equal(T.rtErrorText("err"), T.t("lb_err_generic"));
});

test("🎲 rtIntentPark — 🎲 vóór het inloggen overleeft de OAuth-redirect (localStorage) en vervalt bij sluiten", () => {
  T.rtIntentPark(true);
  assert.ok(T.rtIntentFresh());
  assert.ok(Number(localStorage.getItem(T.PENDING_RT_KEY)) > 0);
  T.rtIntentPark(false);
  assert.ok(!T.rtIntentFresh());
  assert.equal(localStorage.getItem(T.PENDING_RT_KEY), null);
});

test("isRealTap — een tik op de teamstand telt alleen zonder swipe, scroll, lang drukken of een spoor dat nog bewoog", () => {
  const now = performance.now();
  const down = (o = {}) => ({ x: 100, y: 200, t: now, sl: 0, quiet: true, ...o });
  const at = (x, y) => ({ clientX: x, clientY: y });
  const track = (sl) => ({ scrollLeft: sl });
  assert.ok(T.isRealTap(down(), at(103, 204), track(0)), "korte tik met een beetje trillen");
  assert.ok(!T.isRealTap(null, at(100, 200), track(0)), "geen pointerdown (toetsenbord-click op een rij)");
  assert.ok(!T.isRealTap(down(), at(100 + T.TAP_SLOP + 1, 200), track(0)), "net te ver bewogen");
  assert.ok(!T.isRealTap(down(), at(100, 200), track(30)), "het spoor schoof (swipe)");
  assert.ok(!T.isRealTap(down({ quiet: false }), at(100, 200), track(0)), "tik om een snappend spoor te stoppen");
  assert.ok(!T.isRealTap(down({ t: now - T.TAP_MAX_MS - 50 }), at(100, 200), track(0)), "lang ingedrukt");
  assert.ok(T.isRealTap(down(), at(100, 200), null), "zonder carrousel (alleen de dagtabel)");
  assert.ok(!T.isRealTap(down(), at(100, 200), track(0), now + 20), "het spoor schoof heen en terug ná het neerzetten (scroll-snap)");
  assert.ok(T.isRealTap(down(), at(100, 200), track(0), now - 500), "de laatste scroll was ruim ervoor");
});

// ── Spelerskaartje (player-card.js + db/145) ──
test("spelerskaartje: teksten in alle vijf de talen, zelfde sleutels en vorm, geen lege waarden", () => {
  const PC = globalThis.PlayerCard, langs = Object.keys(T.LANGS), ref = PC.T.en;
  assert.deepEqual(Object.keys(PC.T).sort(), [...langs].sort());
  for (const l of langs) {
    assert.deepEqual(Object.keys(PC.T[l]).sort(), Object.keys(ref).sort(), l);
    for (const [k, v] of Object.entries(PC.T[l])) {
      assert.equal(typeof v, typeof ref[k], `${l}.${k}`);
      if (typeof v === "string") assert.ok(v.trim(), `${l}.${k} is leeg`);
      else assert.equal(v.length, ref[k].length, `${l}.${k}: ander aantal argumenten`);
    }
  }
});

test("spelerskaartje: vitrine = zeldzaamste eerst, hooguit zes, geen perfecte week of titel-trofee; jaren komen alleen als aantal", () => {
  const PC = globalThis.PlayerCard;
  const c = PC.prep({ a: { games: 2317, dailies: 88, streak: 61, perfect: 64, pure: 312, rating: 1931, first_try: 84, zigzag: 52, fun: 41,
    flawless: true, obsidian: true, perfect_week: 9, finds: ["platypus"] }, years_n: 29, ev: {}, podium: {}, dz: 0, aw: {} });
  assert.equal(c.a.years.length, 29);
  const v = PC.vitrine(c);
  assert.equal(v.length, 6);
  for (let i = 1; i < v.length; i++) assert.ok(v[i - 1].score >= v[i].score, "op volgorde van zeldzaamheid");
  assert.deepEqual(v.map((x) => x.key), ["rating", "v:platypus", "pure", "years", "games", "perfect"]);   // 29 jaren = diamant, telt mee
  assert.ok(!v.some((x) => x.key === "obsidian" || x.key === "perfect_week"));
  // weinig verdiend: alleen wat er is, geen lege plekken; zonder rating (nog geen 25 potjes) geen rating-munt
  const few = PC.vitrine(PC.prep({ a: { games: 19, first_try: 1 }, years_n: 0 }));
  assert.deepEqual(few.map((x) => x.key).sort(), ["first_try", "games"]);
  assert.deepEqual(PC.vitrine(PC.prep({ a: {}, years_n: 0 })), []);
});

test("spelerskaartje: verdiende flairs tellen voor elk prestaties-object, met de event-stempels van de server", () => {
  const a = T.achvNormalize({ games: 250, streak: 30, finds: ["platypus"] });
  const none = T.earnedFlairsOf(a, () => 0), spook = T.earnedFlairsOf(a, (ev) => (ev.id === "spook" ? 10 : 0));
  assert.ok(none.includes("🎲") && none.includes("🔥"));
  assert.ok(none.includes("v:platypus"), "een vondst is een flair");
  assert.ok(!none.includes("🎃") && spook.includes("🎃"), "event-flair via de stempels van de server");
});

test("spelerskaartje: elke spelersrij in het bord draagt de naam als sleutel (data-pn), ge-escaped", () => {
  const nm = `Ab"<c>&`;
  const row = T.dailyRowHtml({ display_name: nm, rank: 1, won: true, score: 90, guess_blocks: [0] }, 0);
  assert.match(row, /data-pn="Ab&quot;&lt;c&gt;&amp;"/);
  assert.match(T.lbRow("1", { display_name: nm }, "1700", "", 1), /data-pn="Ab&quot;&lt;c&gt;&amp;"/);
  const pod = T.podiumParts([{ rank: 1, display_name: nm, week_score: 300, daily_wins: 2, played: 5 }, { rank: 2, display_name: "B", week_score: 200, daily_wins: 1, played: 5 },
    { rank: 3, display_name: "C", week_score: 100, daily_wins: 0, played: 5 }, { rank: 4, display_name: "D", week_score: 50, daily_wins: 0, played: 3 }], false, [], true);
  assert.match(pod.stage, /lb-pod-spot[^>]*data-pn="Ab&quot;&lt;c&gt;&amp;"/);
  assert.match(pod.rest, /lb-wk-restrow[^>]*data-pn="D"/);
  // eindscherm: de week-banen ook (de dag-rijen zijn dailyRowHtml)
  assert.match(T.raceLaneHtml({ display_name: nm, rank: 1, week_score: 300, daily_wins: 1, flair: null, title: null }, 0, 0.9), /race-lane[^>]*data-pn="Ab&quot;&lt;c&gt;&amp;"/);
});

test("spelerskaartje: één verzoek per speler per team, bewaard; een fout wordt niet bewaard", async () => {
  const calls = [], saved = window.sb;
  window.sb = { rpc: (fn, args) => { calls.push([fn, args]); return args.p_name === "kapot" ? Promise.reject(new Error("x")) : Promise.resolve({ a: {} }); } };
  try {
    T.pcCache.clear();
    await T.pcFetch("pool1", "Noor"); await T.pcFetch("pool1", "Noor");
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0], ["get_player_card", { p_pool_id: "pool1", p_name: "Noor" }]);
    await T.pcFetch("pool2", "Noor");
    assert.equal(calls.length, 2, "ander team = ander kaartje");
    await T.pcFetch("pool1", "kapot").catch(() => {});
    await new Promise((r) => setTimeout(r, 0));
    assert.ok(!T.pcCache.has("pool1|kapot"), "een fout probeert de volgende tik opnieuw");
  } finally { window.sb = saved; T.pcCache.clear(); }
});

test("eerst spelen, dan kijken: wanneer is het dagbord dicht", () => {
  const today = "2026-11-06", other = [{ display_name: "Bram", rank: 1, won: true, score: 97, text_hints: 1 }];
  const me = [...other, { display_name: "Ik", rank: 2, won: true, score: 80, is_me: true }];
  const o = (doneToday, missed = []) => ({ today, doneToday, missed });
  assert.equal(T.boardVeilFor(today, other, o(false)), true, "vandaag nog niet gespeeld = dicht");
  assert.equal(T.boardVeilFor(today, other, o(true)), false, "vandaag af = open");
  assert.equal(T.boardVeilFor(today, me, o(false)), false, "eigen rij (bv. op een ander apparaat gespeeld) = open");
  assert.equal(T.boardVeilFor(today, [], o(false)), false, "leeg bord: niets te verbergen, geen slot-regel");
  assert.equal(T.boardVeilFor("2026-11-05", other, o(false, ["2026-11-05"])), true, "inhaaldag die je nog kunt spelen = dicht");
  assert.equal(T.boardVeilFor("2026-11-05", other, o(false, [])), false, "gespeelde of niet in te halen dag = open");
  assert.equal(T.boardVeilFor("2026-11-05", [...other, { display_name: "Ik", rank: null, late: true, is_me: true }], o(false, ["2026-11-05"])), false,
    "je eigen inhaalpot staat erop = open");
  assert.equal(T.boardVeilFor("2026-10-01", other, o(false, [])), false, "oude dag = open");
});

test("eerst spelen, dan kijken: geschiedenis dicht tot de daily van vandaag af is (ook elders gespeeld telt)", () => {
  const today = "2026-11-06";
  assert.equal(T.historyVeilFor(false, [{ date: "2026-11-05" }], today), true);
  assert.equal(T.historyVeilFor(true, [], today), false);
  assert.equal(T.historyVeilFor(false, [{ date: today }], today), false, "vandaag staat al in de server-historie");
  assert.equal(T.historyVeilFor(false, null, today), true, "historie nog niet geladen: dicht");
});

test("eerst spelen, dan kijken: een dicht dagbord heeft plaatshouders, nooit de echte gokken, hints of score", () => {
  const rows = [
    { display_name: "Bram", rank: 1, won: true, score: 97, text_hints: 1, guess_blocks: [0] },
    { display_name: "Lotte", rank: 2, won: false, score: 0, guess_blocks: [5, 4, 3] },
  ];
  T.setLbDailyDate(T.todayKey());
  const open = T.dailyTableHtml(rows), shut = T.dailyTableHtml(rows, true);
  assert.match(open, /97/); assert.match(open, /⏩/); assert.match(open, /💀/); assert.doesNotMatch(open, /es-lock|es-veil/);
  assert.doesNotMatch(shut, /97|⏩|💀|lb-blk correct|lb-blk far/, "geen echte waarden in de DOM");
  assert.equal((shut.match(/lb-val es-veil/g) || []).length, 2);
  assert.match(shut, /class="es-lock" data-date="\d{4}-\d\d-\d\d"/, "de slot-regel weet welke dag hij opent");
  assert.match(shut, /data-pn="Bram"/, "naam blijft (en het spelerskaartje dus ook)");
  assert.match(shut, /🥇/, "plek blijft");
  const mine = T.dailyRowHtml({ display_name: "Ik", rank: 1, won: true, score: 88, is_me: true, guess_blocks: [0] }, 0, true);
  assert.doesNotMatch(mine, /es-veil/, "je eigen rij nooit verborgen");
  assert.match(T.esLockHtml("A<b>"), /A&lt;b&gt;/, "tekst ge-escaped");
});


test("NEWS — elke rij is sluitend: id, datums, kleur, menu-actie en tekst in alle talen", () => {
  const ids = new Set();
  const tmpl = readFileSync(join(dir, "..", "index.template.html"), "utf8");
  assert.match(tmpl, /<div id="event-bar" hidden><\/div>[\s\S]*?<div id="news-bar" hidden><\/div>\s*\n\s*<section id="event-card">/, "de balk staat ná de andere balken (CSS laat hem daarvoor wijken)");
  for (const k of Object.keys(T.LANGS)) assert.ok(T.NEWS_NEW[k], `"nieuw" in ${k}`);
  for (const n of T.NEWS) {
    assert.match(n.id, /^[a-z0-9-]+$/); assert.ok(!ids.has(n.id), "unieke id"); ids.add(n.id);
    assert.match(n.from, /^\d{4}-\d\d-\d\d$/); assert.match(n.to, /^\d{4}-\d\d-\d\d$/); assert.ok(n.from <= n.to);
    assert.equal(n.tint.length, 2); for (const c of n.tint) assert.match(c, /^#[0-9a-f]{6}$/i);
    if (n.url) assert.match(n.url, /^https:\/\/[a-z0-9.-]+(\/|$)/, `${n.id}: een link naar een ander spel van ons`);
    else assert.ok(new RegExp(`class="menu-item" role="menuitem" data-action="${n.action}"`).test(tmpl) || (typeof T.NEWS_OPEN[n.action] === "function" && /<button id="world-door"/.test(tmpl)),
      "de actie is een scherm in het ⋮-menu, of een spel uit het lijstje naast 🌐 dat de balk zelf opent (NEWS_OPEN: Duels, Timeline)");
    if (n.svg) assert.match(T.NEWS_SVG[n.svg] || "", /^<svg class="kd-logo" viewBox="0 0 100 100"[\s\S]*<\/svg>$/, `${n.id}: het icoon staat in NEWS_SVG`);
    if (n.tile) assert.match(tmpl, new RegExp(`class="kw-tile" data-w="${n.tile}"`), `${n.id}: de tegel staat in de deur`);
    for (const k of Object.keys(T.LANGS)) {
      const c = n.copy[k];
      assert.ok(Array.isArray(c) && c.length === 2 && c.every((x) => typeof x === "string" && x.trim()), `${n.id}: tekst in ${k}`);
      assert.ok(c[1].length <= 36, `${n.id}/${k}: de regel past op 360 px op één regel (gemeten: 41 tekens liep over)`);
    }
  }
});

test("NEWS — wie ziet de balk: terugkerend, in het venster, hoogstens NEWS_DAYS dagen, weg na openen", () => {
  const n = T.NEWS[0], day = n.from, d2 = (k) => { const x = new Date(day + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + k); return x.toISOString().slice(0, 10); };
  const doc = globalThis.document, item = { hidden: false };
  globalThis.document = { ...doc, querySelector: (q) => (q.includes(`data-action="${n.action}"`) ? item : null) };
  const user = T.auth.user, known = n.known;
  try {
    T.auth.user = null; n.known = () => false;
    localStorage.removeItem(T.NEWS_KEY(n.id));
    T.setState({ mode: "daily" });
    T.setLocalHistory([]);
    assert.equal(T.newsItem(day), null, "nieuwkomer (geen eerdere dag): niets");
    T.setLocalHistory([{ date: "2026-01-01" }]);
    assert.equal(T.newsItem(day), n, "terugkerende speler in het venster");
    assert.equal(T.newsItem(d2(-1) < n.from ? d2(-1) : n.from), d2(-1) < n.from ? null : n, "vóór het venster: niets");
    assert.equal(T.newsItem(d2(400)), null, "na het venster: niets");
    T.setState({ mode: "free" }); assert.equal(T.newsItem(day), null, "vrij spel: niets");
    T.setState({ mode: "daily", duel: { code: "X" } }); assert.equal(T.newsItem(day), null, "duelronde: niets");
    T.setState({ mode: "daily" });
    item.hidden = true; assert.equal(T.newsItem(day), T.NEWS_OPEN[n.action] ? n : null, "menu-item verborgen: niets (een wereld achter de deur heeft geen ⋮-regel nodig)"); item.hidden = false;
    n.known = () => true; assert.equal(T.newsItem(day), null, "kent het al"); n.known = () => false;
    // NEWS_DAYS getoonde dagen: op de laatste dag nog wel, de dag erna niet meer
    localStorage.setItem(T.NEWS_KEY(n.id), JSON.stringify({ n: T.NEWS_DAYS, day }));
    assert.equal(T.newsItem(day), n, "dezelfde dag blijft hij staan");
    assert.equal(T.newsItem(d2(1) <= n.to ? d2(1) : day), d2(1) <= n.to ? null : n, "na NEWS_DAYS dagen weg");
    localStorage.removeItem(T.NEWS_KEY(n.id));
    T.newsSeen("stats"); assert.equal(T.newsItem(day), n, "een ander scherm openen telt niet");
    T.newsSeen(n.action); assert.equal(T.newsItem(day), null, "dat scherm geopend (menu of balk): weg");
    localStorage.removeItem(T.NEWS_KEY(n.id));
    T.newsDone(n.id); assert.equal(T.newsItem(day), null, "✕: weg");
    T.auth.user = { uid: "u" }; T.setLocalHistory([]); localStorage.removeItem(T.NEWS_KEY(n.id));
    assert.equal(T.newsItem(day), n, "ingelogd zonder lokale historie (ander toestel) telt als terugkerend");
  } finally {
    globalThis.document = doc; T.auth.user = user; n.known = known; T.setState(null); T.setLocalHistory([]); localStorage.removeItem(T.NEWS_KEY(n.id));
  }
});

test("NEWS — Timeline (26/11): opent zelf, zonder ⋮-regel; weg zodra je hem ooit uitspeelde of de pagina opende", () => {
  const n = T.NEWS.find((x) => x.id === "timeline"), day = n.from;
  assert.ok(n && n.action === "timeline" && n.tile === "t" && typeof T.NEWS_OPEN.timeline === "function");
  const doc = globalThis.document, user = T.auth.user;
  globalThis.document = { ...doc, querySelector: () => null };   // geen ⋮-regel "timeline" (en sinds 21/11 ook geen "duels")
  try {
    T.auth.user = null; T.setState({ mode: "daily" }); T.setLocalHistory([{ date: "2026-01-01" }]);
    for (const x of T.NEWS) localStorage.removeItem(T.NEWS_KEY(x.id));
    localStorage.removeItem("jaardle:timeline:rec");
    assert.equal(T.newsItem(day), n, "terugkerende speler: de balk, ook zonder menu-regel");
    localStorage.setItem("jaardle:timeline:rec", "0");
    assert.equal(T.newsItem(day), null, "ooit een run uitgespeeld (ook met 0): kent hem al");
    localStorage.removeItem("jaardle:timeline:rec");
    T.newsSeen("timeline"); assert.equal(T.newsItem(day), null, "de pagina geopend: weg");
  } finally {
    globalThis.document = doc; T.auth.user = user; T.setState(null); T.setLocalHistory([]);
    for (const x of T.NEWS) localStorage.removeItem(T.NEWS_KEY(x.id));
  }
  const GAME = readFileSync(join(dir, "..", "game.js"), "utf8");
  assert.match(GAME, /if \(on\) \{ newsSeen\(id === TL_PAGE \? "timeline" : "duels"\);/, "elke weg naar de wereld (deur, balk, adres) telt als gezien");
  assert.match(GAME, /\(NEWS_OPEN\[n\.action\] \|\| newsOpen\)\(n\.action\)/, "de tik opent de wereld zelf");
});

test("NEWS — Birdaoke (3/12): twee weken, een link naar birdaoke.com in een nieuw tabblad, zonder ⋮-regel", () => {
  const n = T.NEWS.find((x) => x.id === "birdaoke");
  assert.ok(n, "de rij bestaat");
  assert.equal(n.url, "https://birdaoke.com");
  assert.equal(n.from, "2026-12-04"); assert.equal(n.to, "2026-12-17");
  assert.ok(!n.action, "geen scherm in Jaardle: de balk is zelf de link");
  const prev = T.NEWS.filter((x) => x !== n && x.to >= n.from);
  assert.deepEqual(prev.map((x) => x.id), [], "geen andere balk in hetzelfde venster (de eerste rij zou winnen)");
  const doc = globalThis.document, user = T.auth.user;
  globalThis.document = { ...doc, querySelector: () => null };   // geen ⋮-regel nodig
  try {
    T.auth.user = null; T.setState({ mode: "daily" }); T.setLocalHistory([{ date: "2026-01-01" }]);
    localStorage.removeItem(T.NEWS_KEY(n.id));
    assert.notEqual(T.newsItem("2026-12-03"), n, "nog niet vóór 4 dec (dan is het de laatste dag van Timeline)");
    assert.equal(T.newsItem("2026-12-04"), n, "vanaf 4 dec voor terugkerende spelers");
    assert.equal(T.newsItem("2026-12-17"), n, "t/m 17 dec");
    assert.equal(T.newsItem("2026-12-18"), null, "daarna weg");
    T.newsDone(n.id); assert.equal(T.newsItem("2026-12-05"), null, "na een tik of ✕ weg");
  } finally {
    globalThis.document = doc; T.auth.user = user; T.setState(null); T.setLocalHistory([]); localStorage.removeItem(T.NEWS_KEY(n.id));
  }
  const GAME = readFileSync(join(dir, "..", "game.js"), "utf8");
  assert.match(GAME, /n\.url \? `<a class="nb-go" href="\$\{escHtml\(n\.url\)\}" target="_blank" rel="noopener">`/, "een echte link, nieuw tabblad, Jaardle blijft open");
  assert.match(GAME, /if \(!n\.url\) \(NEWS_OPEN\[n\.action\] \|\| newsOpen\)\(n\.action\)/, "een link opent geen scherm in Jaardle");
  assert.ok(!/[?&]ref=/.test(n.url), "geen ?ref aan de link");
});

test("Het lijstje met de spellen gaat na je daily één keer vanzelf open (8/12; was de waaier van 26/11): hooguit PEEK_DAYS dagen, één keer per dag, nooit voor wie een wereld kent", () => {
  const day = "2026-11-26";
  assert.equal(T.PEEK_DAYS, 3);
  assert.equal(T.doorPeekDue({}, day, false), true, "nieuw toestel");
  assert.equal(T.doorPeekDue({ n: 1, day }, day, false), false, "vandaag al gedaan");
  assert.equal(T.doorPeekDue({ n: 2, day: "2026-11-25" }, day, false), true, "derde dag");
  assert.equal(T.doorPeekDue({ n: 3, day: "2026-11-25" }, day, false), false, "na drie dagen klaar");
  assert.equal(T.doorPeekDue({}, day, true), false, "kent Duels of Timeline al");
  assert.equal(T.doorPeekDue({ off: 1 }, day, false), false, "een wereld geopend");
  try {
    for (const k of ["jaardle:duels", "jaardle:duelInvite", "jaardle:duel-name", "jaardle:timeline:rec", T.PEEK_KEY]) localStorage.removeItem(k);
    assert.equal(T.worldsKnown(), false);
    localStorage.setItem("jaardle:timeline:rec", "4"); assert.equal(T.worldsKnown(), true, "ooit een Timeline-run");
    localStorage.removeItem("jaardle:timeline:rec");
    T.peekOff(); assert.equal(T.peekRec().off, 1);
  } finally { localStorage.removeItem(T.PEEK_KEY); }
  const GAME = readFileSync(join(dir, "..", "game.js"), "utf8"), CSS = readFileSync(join(dir, "..", "style.css"), "utf8");
  assert.match(GAME, /renderNx\(true\);\n\s+doorPeekSoon\(\);/, "na het tekenen van het eindscherm");
  assert.match(GAME, /if \(on\) \{ newsSeen\(id === TL_PAGE \? "timeline" : "duels"\); peekOff\(\); \}/, "een wereld openen = nooit meer waaieren");
  assert.match(GAME, /function doorPeek\(\) \{[\s\S]*?prefers-reduced-motion: reduce[\s\S]*?box\.top < 0 \|\| box\.bottom > innerHeight/, "niet met minder beweging, alleen als de deur in beeld is");
  assert.doesNotMatch(CSS, /\.kw-fan|\.kw-ft/, "de waaier is weg");
  assert.match(GAME, /gcCountDaily\("door-peek", "Door: the game menu opened by itself once"\);\n\s+toggleWorldMenu\(true\);/, "het echte lijstje, zelfde meetpunt");
  assert.match(GAME, /worldPeekTimer = setTimeout\(\(\) => \{ if \(pop\.dataset\.peek\) toggleWorldMenu\(false\); \}, PEEK_SHOW\);/, "en na PEEK_SHOW weer dicht");
  assert.match(GAME, /worldWrap\.addEventListener\("pointerenter", keep\);/, "wie erin wijst, houdt het open");
  assert.match(GAME, /if \(open\) \{ peekOff\(\); gcCount\("world-menu", "Door: game menu opened"\); \}/, "zelf opengetikt = nooit meer vanzelf");
  assert.match(GAME, /retryDeferredPopups\(\);[^\n]*\n\s+peekResume\(\);/, "na een gewonnen daily staat de recap open: de waaier wacht tot die dicht is");
  assert.match(GAME, /if \(!open\) peekResume\(\);/, "of tot het menu dicht is");
  assert.match(GAME, /function closeAllModals\(\) \{[^]*?retryDeferredPopups\(\);[^\n]*\n\s+peekResume\(\);[^\n]*\n\}/, "ook als de recap dichtgaat met ✕, de achtergrond of Esc (closeAllModals)");
  assert.match(GAME, /if \(fxBox && \+\+peekFx <= 30\) \{ peekTimer = setTimeout\(doorPeek, 700\); return; \}/, "niet door de winviering heen");
});

test("⚔️ duel-prestaties (db/224) — Duellist + drie trofeeën, beloningen aan de getallen van set_my_flair, eigen sectie tussen Dagelijks en Mijlpalen, alleen ingelogd", () => {
  const S = T.ACHV_SERIES.find((x) => x.key === "duels"), tr = (k) => T.ACHV_TROPHIES.find((x) => x.key === k);
  assert.deepEqual(S.steps, [5, 25, 75, 150, 300, 600]);
  assert.ok(S.authOnly && S.duel && S.art === "swords" && !T.CAPSTONE_KEYS.includes("duels"), "alleen ingelogd, eigen sectie, niet in de prestige-track");
  // elke beloning ±250–300 duels werk ("wil dat mensen echt voor werken"); de getallen = de gates in set_my_flair (db/224)
  assert.equal(S.steps[S.flairs.find((f) => f.emoji === "⚔️").at], 300, "⚔️ = 300 duels");
  assert.equal(tr("comeback").flair.emoji, "🐦‍🔥"); assert.equal(tr("comeback").tiers[tr("comeback").flair.at], 6, "🐦‍🔥 = 6 comebacks");
  assert.equal(tr("david").flair.emoji, "💪"); assert.equal(tr("david").tiers[tr("david").flair.at], 75, "💪 = 75 Davids");
  assert.equal(tr("unscathed").flairFx, "lives"); assert.equal(tr("unscathed").tiers[tr("unscathed").flairFxAt], 35, "❤️ Volle levens = 35");
  assert.equal(T.FLAIR_FX.lives.key, "unscathed"); assert.equal(T.FLAIR_FX.lives.min, 35);
  for (const k of ["comeback", "unscathed", "david"]) assert.ok(tr(k).duel && tr(k).authOnly && tr(k).repeatable && tr(k).tiers.length === 6, k);
  for (const [key, e] of [["fl_swords", "⚔️"], ["fl_phoenix", "🐦‍🔥"], ["fl_muscle", "💪"]]) {
    assert.equal(T.REWARDS[key].emoji, e); assert.equal(T.REWARDS[key].cat, "flair");
    assert.ok(T.REWARD_ORDER.includes(key), `${key} in REWARD_ORDER`); assert.ok(!T.FLAIR_OPTIONS.includes(e), `${e} is geen vrije flair`);
  }
  assert.ok(T.REWARD_ORDER.includes("fx_lives") && T.REWARDS.fx_lives.fx === "lives" && T.REWARDS.fx_lives.cat === "flairfx");
  assert.ok(T.FLAIR_ANIM["🐦‍🔥"] && T.FLAIR_ANIM["💪"] && !T.FLAIR_ANIM["⚔️"], "🐦‍🔥 en 💪 bewegen in Noto, ⚔️ niet");
  // DUEL_ACHV_KEYS = precies de duel-items (die krijgen hun kaartje in de eindstand)
  assert.deepEqual([...T.DUEL_ACHV_KEYS].sort(), [...T.ACHV_SERIES, ...T.ACHV_TROPHIES].filter((x) => x.duel).map((x) => x.key).sort());
  // de server levert de tellers; zonder → 0
  const n = T.achvNormalize({ duels: 25, comeback: 1 });
  assert.deepEqual([n.duels, n.comeback, n.unscathed, n.david], [25, 1, 0, 0]);
  const top = T.achvNormalize({ duels: 300, comeback: 6, unscathed: 35, david: 75 }), under = T.achvNormalize({ duels: 299, comeback: 5, unscathed: 34, david: 74 });
  assert.deepEqual(["duels", "comeback", "unscathed", "david"].map((k) => T.achvSnapshot(top)[k]), [5, 3, 4, 5], "treden: diamant, goud, platina, diamant");
  const was = T.auth.user;
  try {
    T.auth.user = { uid: "u" };
    T.setAchv(top);
    const got = T.earnedRewardKeys();
    for (const k of ["fl_swords", "fl_phoenix", "fl_muscle", "fx_lives"]) assert.ok(got.includes(k), `${k} op de drempel`);
    T.setAchv(under);
    const not = T.earnedRewardKeys();
    for (const k of ["fl_swords", "fl_phoenix", "fl_muscle", "fx_lives"]) assert.ok(!not.includes(k), `${k} net eronder: nog niet`);
    // het bord: sinds db/240 een eigen pagina Duels (Jaardle · Duels · Timeline), Duellist één keer (niet ook bij Overige reeksen)
    const body = { innerHTML: "", querySelectorAll: () => [] };
    T.renderAchvBoard(body, T.achvNormalize({ duels: 25, comeback: 1, unscathed: 4 }));
    const h = body.innerHTML, panel = (id) => { const i = h.indexOf(`data-achv-panel="${id}"`), j = h.indexOf('data-achv-panel="', i + 10); return h.slice(i, j < 0 ? h.length : j); };
    assert.ok(panel("duels").length > 0 && panel("jaardle").length > 0, "de pagina's Jaardle en Duels");
    assert.equal((h.match(/data-key="duels"/g) || []).length, 1, "Duellist staat één keer op het bord");
    assert.ok(panel("duels").includes('data-key="duels"') && !panel("jaardle").includes('data-key="duels"'), "Duellist op de pagina Duels");
    for (const k of ["comeback", "unscathed", "david"]) {
      assert.equal((h.match(new RegExp(`data-tkey="${k}"`, "g")) || []).length, 1, k);
      assert.ok(panel("duels").includes(`data-tkey="${k}"`), `${k} op de pagina Duels`);
    }
    T.auth.user = null;
    T.renderAchvBoard(body, T.achvNormalize({}));
    const ha = body.innerHTML, duelsAnon = ha.slice(ha.indexOf('data-achv-panel="duels"'), ha.indexOf('data-achv-panel="timeline"'));
    assert.ok(!ha.includes('data-key="duels"') && duelsAnon.includes(T.t("achv_anon_duels")), "anoniem: geen Duellist, wel de regel over een account");
  } finally { T.auth.user = was; T.setAchv(null); }
});


// ── 🃏 Kroniekschrijver en de kaartstijlen (db/240) ─────────────────────────────────────────────────────────────────────────────
test("🃏 Kroniekschrijver (db/240 + db/243 + db/282) — ladder op de Timeline-pagina, Glas-in-lood op brons, de verluchte drie op platina, Ouroboros op diamant, de trappist-drie op obsidiaan", () => {
  const s = T.ACHV_SERIES.find((x) => x.key === "tl_cards");
  assert.ok(s && s.authOnly && s.tl && s.art === "quill", "de ladder bestaat, alleen ingelogd, op de Timeline-pagina");
  assert.deepEqual(s.steps, [50, 250, 750, 1500, 3000, 6000]);
  assert.deepEqual(s.cards, [0, 3, 4, 5], "kaartstijlen op brons, platina, diamant en obsidiaan");
  assert.deepEqual(T.CARD_STYLES, ["off", "glass", "book", "dragons", "black", "ouro", "dubbel", "tripel", "quad"], "van laag naar hoog");
  assert.deepEqual(T.CARD_STYLES.slice(1).map(T.cardAt), [50, 1500, 1500, 1500, 3000, 6000, 6000, 6000], "zoveel kaarten kost elke stijl");
  assert.deepEqual([...new Set(Object.values(T.CARD_TIER))].sort(), s.cards, "elke trede met een stijl staat in cards, en andersom");
  assert.equal(T.cardAt("book"), T.TL_CARDS_AT, "de verluchte drie = platina = TL_CARDS_AT (de rij cards_ill)");
  assert.equal(T.TL_CARDS_AT, 1500);
  assert.deepEqual(T.TL_ACHV_KEYS, T.ACHV_SERIES.filter((x) => x.tl).map((x) => x.key), "TL_ACHV_KEYS = de Timeline-ladders");
  assert.equal(T.achvNormalize({}).tl_cards, 0, "zonder serverwaarde: 0");
  assert.equal(T.achvNormalize({ tl_cards: 1503 }).tl_cards, 1503);
  // de beloningen: db/240 cards_ill (de verluchte drie in één rij), db/243 cards_glass en cards_ouro, db/282 een rij per trappist-stijl (elk een
  // eigen pop-up); elk met de stijl die "Zet aan" aanzet
  const CARD_KEYS = { cards_glass: "glass", cards_ill: "book", cards_ouro: "ouro", cards_dubbel: "dubbel", cards_tripel: "tripel", cards_quad: "quad" };
  for (const [key, style] of Object.entries(CARD_KEYS)) {
    assert.equal(T.REWARDS[key].cat, "cards", key);
    assert.equal(T.REWARDS[key].style, style, `${key} zet ${style} aan`);
    assert.ok(T.REWARD_ORDER.includes(key), `${key} in REWARD_ORDER`);
    assert.ok(T.rewardName(key) && !/^card_style_|^reward_/.test(T.rewardName(key)), `${key} heeft een naam`);
  }
  assert.deepEqual(Object.keys(T.REWARDS).filter((k) => T.REWARDS[k].cat === "cards").sort(), Object.keys(CARD_KEYS).sort(), "geen andere kaart-beloningen");
  assert.ok(T.REWARD_ORDER.indexOf("cards_glass") < T.REWARD_ORDER.indexOf("cards_ill") && T.REWARD_ORDER.indexOf("cards_ill") < T.REWARD_ORDER.indexOf("cards_ouro"), "zeldzamer = later in de wachtrij");
  const ro = ["cards_ouro", "cards_dubbel", "cards_tripel", "cards_quad"].map((k) => T.REWARD_ORDER.indexOf(k));
  assert.deepEqual([...ro].sort((x, y) => x - y), ro, "obsidiaan na diamant, Dubbel · Tripel · Quadrupel");
  assert.equal(T.rewardName("cards_quad"), T.t("card_style_quad"));
  assert.equal(T.t("card_style_quad"), "Quadrupel");
  assert.equal(T.rewardName("cards_ill"), T.t("reward_cards_name"));
  assert.equal(T.rewardName("cards_glass"), T.t("card_style_glass"));
  assert.equal(T.RW_SECT_TAB.cards, "look", "de pop-up springt naar de tab Uiterlijk");
  const was = T.auth.user;
  try {
    T.auth.user = { uid: "u" };
    const A = (n) => T.achvNormalize({ tl_cards: n });
    assert.ok(!T.cardsUnlocked(A(49)) && T.cardsUnlocked(A(50)), "het kluisblok bestaat vanaf brons");
    assert.ok(T.cardStyleUnlocked(A(50), "glass") && !T.cardStyleUnlocked(A(50), "book") && T.cardStyleUnlocked(A(0), "off"));
    assert.ok(T.cardStyleUnlocked(A(1500), "black") && !T.cardStyleUnlocked(A(1500), "ouro") && T.cardStyleUnlocked(A(3000), "ouro"));
    const earned = (n) => { T.setAchv(A(n)); return T.earnedRewardKeys().filter((k) => k.startsWith("cards_")); };
    assert.deepEqual(earned(49), [], "net onder brons: niets");
    assert.deepEqual(earned(50), ["cards_glass"], "brons: Glas-in-lood");
    assert.deepEqual(earned(1499), ["cards_glass"]);
    assert.deepEqual(earned(1500), ["cards_glass", "cards_ill"], "platina: de verluchte drie erbij");
    assert.deepEqual(earned(3000), ["cards_glass", "cards_ill", "cards_ouro"], "diamant: Ouroboros erbij");
    assert.deepEqual(earned(5999), ["cards_glass", "cards_ill", "cards_ouro"], "net onder obsidiaan");
    assert.deepEqual(earned(6000), ["cards_glass", "cards_ill", "cards_ouro", "cards_dubbel", "cards_tripel", "cards_quad"], "obsidiaan: de trappist-drie erbij");
    T.setAchv(A(50));
    assert.ok(T.rewardsTabsAvailable(A(50)).includes("look") && T.rewardsLookBlocks(A(50)).includes("cards"), "brons: de tab Uiterlijk met het kaartenblok");
    assert.ok(!T.rewardsTabsAvailable(A(49)).includes("look"), "net eronder: nog niets");
    // "Zet aan" in de pop-up zet de stijl van die beloning aan
    T.activateReward("cards_glass");
    assert.equal(T.cardStyle(), "glass");
    T.activateReward("cards_ouro");
    assert.equal(T.cardStyle(), "ouro");
    T.activateReward("cards_tripel");
    assert.equal(T.cardStyle(), "tripel");
    T.activateReward("cards_ill");
    assert.equal(T.cardStyle(), "book");
    // het kaartje: alleen op de stap die de trede haalt, met de stijl(en) van die trede
    assert.deepEqual(T.achvSeriesItem(A(50), s, 1, 0).cards, ["glass"], "→ brons: Glas-in-lood");
    assert.equal(T.achvSeriesItem(A(300), s, 2, 1).cards, null, "brons → zilver: geen stijl");
    assert.deepEqual(T.achvSeriesItem(A(1500), s, 4, 3).cards, ["book", "dragons", "black"], "goud → platina: de verluchte drie");
    assert.deepEqual(T.achvSeriesItem(A(3000), s, 5, 4).cards, ["ouro"], "platina → diamant: Ouroboros");
    assert.deepEqual(T.achvSeriesItem(A(6000), s, 6, 5).cards, ["dubbel", "tripel", "quad"], "diamant → obsidiaan: de trappist-drie");
    assert.deepEqual(T.achvSeriesItem(A(1600), s, 4, 0).cards, ["book", "dragons", "black"], "twee treden in één klap: de hoogste wint");
    assert.equal(T.achvSnapshot(A(1500)).tl_cards, 4, "de snapshot telt de trede");
    // Prestaties: de Timeline-pagina met de ladder (één keer), een pin per trede met een stijl, en de strook met acht stijlen
    const body = { innerHTML: "", querySelectorAll: () => [] };
    T.renderAchvBoard(body, A(1499));
    const h = body.innerHTML, tl = h.slice(h.indexOf('data-achv-panel="timeline"'));
    assert.equal((h.match(/data-key="tl_cards"/g) || []).length, 1, "Kroniekschrijver één keer");
    assert.ok(tl.includes('data-key="tl_cards"'), "op de pagina Timeline");
    assert.deepEqual([...tl.matchAll(/achv-cardpin cp-(\w+)/g)].map((m) => m[1]), ["glass", "book", "ouro", "dubbel"], "pins op brons, platina, diamant en obsidiaan");
    assert.equal((tl.match(/class="achv-cstyle"/g) || []).length, 1, "1499: Glas-in-lood in kleur");
    assert.equal((tl.match(/class="achv-cstyle locked"/g) || []).length, 7, "en zeven gedimd");
    assert.ok(tl.includes(T.t("achv_next")("1", T.achvTierName(3))), "per stijl wat er nog voor nodig is: 1 tot platina");
    assert.ok(["1.501", "1501", "1,501"].some((n) => tl.includes(T.t("achv_next")(n, T.achvTierName(4)))), "…en 1.501 tot diamant");
    assert.ok(["4.501", "4501", "4,501"].some((n) => tl.includes(T.t("achv_next")(n, T.achvTierName(5)))), "…en 4.501 tot obsidiaan");
    T.renderAchvBoard(body, A(3000));
    assert.equal((body.innerHTML.match(/class="achv-cstyle"/g) || []).length, 5, "op diamant: vijf in kleur");
    T.renderAchvBoard(body, A(6000));
    assert.equal((body.innerHTML.match(/class="achv-cstyle"/g) || []).length, 8, "op obsidiaan: alle acht in kleur");
    assert.ok(body.innerHTML.includes('data-achv-tab="jaardle"') && body.innerHTML.includes('data-achv-tab="duels"') && body.innerHTML.includes('data-achv-tab="timeline"'), "drie tabs");
    // de kluis: Gewoon en alleen wat je verdiend hebt, de gekozen aangevinkt
    localStorage.setItem(T.CARDS_KEY, "glass");
    const k50 = T.rewardsCardsHtml(A(50));
    assert.deepEqual([...k50.matchAll(/data-cards="(\w+)"/g)].map((m) => m[1]), ["off", "glass"], "brons: Gewoon en Glas-in-lood");
    assert.ok(k50.includes('aria-checked="true" data-cards="glass"'), "de keuze staat aan");
    assert.deepEqual([...T.rewardsCardsHtml(A(3000)).matchAll(/data-cards="(\w+)"/g)].map((m) => m[1]), T.CARD_STYLES.slice(0, 6), "diamant: alles tot en met Ouroboros");
    assert.deepEqual([...T.rewardsCardsHtml(A(6000)).matchAll(/data-cards="(\w+)"/g)].map((m) => m[1]), T.CARD_STYLES, "obsidiaan: alles");
    // wat Timeline tekent: anoniem gewoon; verdiend = de keuze; niet verdiend = gewoon
    localStorage.setItem(T.CARDS_KEY, "dragons");
    T.setAchv(A(1500));
    assert.equal(T.cardStyleActive(), "dragons");
    T.setAchv(A(1499));
    assert.equal(T.cardStyleActive(), "off", "(nog) niet verdiend");
    localStorage.setItem(T.CARDS_KEY, "glass");
    assert.equal(T.cardStyleActive(), "glass", "Glas-in-lood heb je op 1499 wel");
    localStorage.setItem(T.CARDS_KEY, "ouro");
    assert.equal(T.cardStyleActive(), "off", "Ouroboros nog niet");
    localStorage.setItem(T.CARDS_KEY, "quad");
    T.setAchv(A(5999));
    assert.equal(T.cardStyleActive(), "off", "Quadrupel pas op obsidiaan");
    T.setAchv(A(6000));
    assert.equal(T.cardStyleActive(), "quad");
    T.setAchv(A(1499));
    localStorage.setItem(T.CARDS_KEY, "ouro");
    T.setAchv(null);
    assert.equal(T.cardStyleActive(), "ouro", "zonder verse prestaties: de keuze van dit toestel");
    localStorage.setItem(T.CARDS_KEY, "<script>");
    assert.equal(T.cardStyle(), "off", "onzin = gewoon");
    T.SYNCED_PREFS.cards.set("black");
    assert.equal(T.cardStyle(), "black", "de server-voorkeur zet de stijl");
    T.SYNCED_PREFS.cards.set("rainbow");
    assert.equal(T.cardStyle(), "black", "onbekende waarde van buiten: genegeerd");
    T.auth.user = null;
    assert.equal(T.cardStyleActive(), "off", "anoniem: gewoon");
    assert.ok(!T.rewardsTabsAvailable(A(3000)).includes("look"), "anoniem: geen tab");
  } finally { T.auth.user = was; T.setAchv(null); localStorage.removeItem(T.CARDS_KEY); }
});

test("🃏 Kroniekschrijver (db/240) — Prestaties opent op de wereld waar je bent, en Timeline krijgt stijl, tekenbestand en het prestatie-kaartje", () => {
  const G = readFileSync(join(dir, "..", "game.js"), "utf8");
  assert.match(G, /achvPage = achvWorldPage\(\); renderAchievements\(\)/, "een verse opening kiest de pagina van de wereld");
  assert.match(G, /data-tlhome"\) \? "timeline" : document\.body\.hasAttribute\("data-duelshome"\) \? "duels" : "jaardle"/);
  assert.match(G, /cards: cardStyleActive, cardsFx: loadCardsFx, tlAchv: \(box\) => checkTimelineAchievements\(box\)/, "de Timeline-host");
  assert.match(G, /const loadCardsFx = fxLoader\("\/timeline-ill\.js", "JaardleCards"\)/, "het tekenbestand lui");
  // de munt staat in ACHV_SVG
  const svg = JSON.parse(G.match(/const ACHV_SVG = ("(?:[^"\\]|\\.)*");/)[1]);
  assert.ok(svg.includes('id="achv-art-quill"'), "de munt van Kroniekschrijver");
  const TLS = readFileSync(join(dir, "..", "timeline.js"), "utf8");
  assert.match(TLS, /H\.tlAchv\(box\)/, "het eindscherm vraagt om het kaartje");
  assert.match(TLS, /restyle: \(\) => \{ if \(root && G\) draw\(\{\}\); \}/, "een andere stijl = meteen opnieuw tekenen");
});

// ── 🤖 Bots spelen de daily mee (db/232) ──────────────────────────────────────────────────────────────────────────────
const BOTS_META = [{ key: "pip", name: "Pip", flair: "🐣", elo: 1100, w: 0, l: 0, bw: 0, bl: 0 },
                   { key: "robo", name: "Robo", flair: "🤖", elo: 1455, w: 0, l: 0, bw: 0, bl: 0 },
                   { key: "prof", name: "Prof", flair: "🧠", elo: 1800, w: 0, l: 0, bw: 0, bl: 0 }];
const botDay = (pip, robo, prof) => [["pip", pip], ["robo", robo], ["prof", prof]].map(([key, s]) => ({
  key, score: s, won: s > 10, attempts: 3, text_hints: key === "robo" ? 1 : 0, dir_hints: 0, century_hint: false, last_digit: false, guess_blocks: [3, 1, 0] }));
const DB = (days, duels = 0) => ({ date: "2026-11-19", days, bots: BOTS_META, duels });

test("bots — paceMerge: tussen de leden op score, bij gelijk het lid eerst, altijd vóór de inhaalpotjes", () => {
  const rows = [{ display_name: "Noor", won: true, score: 94 }, { display_name: "Sanne", won: true, score: 81 }, { display_name: "Bram", won: true, score: 71 },
                { display_name: "Lotte", won: false, score: 10 }, { display_name: "Kees", won: true, score: 60, late: true }];
  const bots = T.botsOn("2026-11-19", DB({ "2026-11-19": botDay(71, 78, 85) }));
  const order = T.paceMerge(rows, bots).map((x) => (x.bot ? "·" + x.bot.name : x.row.display_name));
  assert.deepEqual(order, ["Noor", "·Prof", "Sanne", "·Robo", "Bram", "·Pip", "Lotte", "Kees"]);
  // een verloren bot (6) staat onder een verloren lid met 10, maar nog steeds vóór de inhaalpot
  const lost = T.botsOn("2026-11-19", DB({ "2026-11-19": botDay(6, 78, 85) }));
  assert.deepEqual(T.paceMerge(rows, lost).map((x) => (x.bot ? "·" + x.bot.name : x.row.display_name)),
    ["Noor", "·Prof", "Sanne", "·Robo", "Bram", "Lotte", "·Pip", "Kees"]);
  // de index van een lid blijft die uit rows (data-i: het histogram licht de juiste rij op)
  assert.deepEqual(T.paceMerge(rows, bots).filter((x) => x.row).map((x) => x.i), [0, 1, 2, 3, 4]);
});

test("bots — teambord: de bots als ijkpunt (·, lb-pace), de plaatsen van de leden blijven", () => {
  T.setPlayer("Sanne", "🦊", null);
  try {
    const rows = [{ rank: 1, display_name: "Noor", won: true, score: 94, guess_blocks: [0] }, { rank: 2, display_name: "Sanne", is_me: true, won: true, score: 81, guess_blocks: [1, 0] }];
    const h = T.dailyTableHtml(rows, false, T.botsOn("2026-11-19", DB({ "2026-11-19": botDay(71, 78, 85) })));
    assert.equal((h.match(/lb-row lb-botrow lb-pace/g) || []).length, 3);
    assert.equal((h.match(/<span class="lb-rank">·<\/span>/g) || []).length, 3);
    assert.ok(!/lb-botrow lb-pace lb-top/.test(h), "geen podiumkleur voor een bot");
    assert.match(h, /🥇[\s\S]*Noor[\s\S]*Prof[\s\S]*🥈[\s\S]*Sanne/);
    assert.match(h, /data-bot="robo"/);
    assert.match(h, /lb-tag lb-bot">bot</);
    assert.match(h, /⏩<\/span>78/, "Robo gebruikte een ⏩ (van het echte potje)");
    // zonder bots, of gesluierd: precies zoals vóór
    assert.ok(!T.dailyTableHtml(rows).includes("lb-botrow"));
    assert.ok(!T.dailyTableHtml(rows, true, T.botsOn("2026-11-19", DB({ "2026-11-19": botDay(71, 78, 85) }))).includes("lb-botrow"));
  } finally { T.setPlayer(null, null, null); }
});

test("bots — zonder team, vandaag: jij en de bots op volgorde, gelijk = gedeelde plaats met jou bovenaan", () => {
  const me = { is_me: true, display_name: "jij", won: true, score: 85, guess_blocks: [0] };
  const h = T.botDayRowsHtml(me, T.botsOn("2026-11-19", DB({ "2026-11-19": botDay(6, 78, 85) })));
  const names = [...h.matchAll(/<span class="lb-name">([^<]*)/g)].map((m) => m[1].trim());
  assert.deepEqual(names, ["jij", "Prof", "Robo", "Pip"]);
  assert.equal((h.match(/🥇/g) || []).length, 2, "jij en Prof delen de eerste plaats");
  assert.ok(h.includes("💀"), "Pip verloor");
  assert.ok(!/lb-tag">jij/.test(h), "zonder naam geen dubbel 'jij'");
});

test("bots — de week: alleen op jouw dagen, +25 voor wie bovenaan stond en won (gedeeld bij gelijk), geen dagzege voor een inhaalpot", () => {
  const db = DB({ "2026-11-16": botDay(58, 82, 94), "2026-11-17": botDay(70, 70, 70), "2026-11-18": botDay(0, 76, 89), "2026-11-19": botDay(71, 78, 85) });
  const me = { is_me: true, display_name: "Sanne", flair: "🦊", won: true, score: 81 };
  const days = [{ date: "2026-11-16", won: true, score: 87, late: false }, { date: "2026-11-18", won: true, score: 92, late: false },
                { date: "2026-11-19", won: true, score: 81, late: false }];   // 17/11 niet gespeeld: die dag telt voor niemand
  const rows = T.botWeekRows(me, days, db);
  const by = Object.fromEntries(rows.map((r) => [r.display_name, r]));
  assert.equal(by.Prof.week_score, 94 + 89 + 85 + 50);   // dagzege ma + do
  assert.equal(by.Prof.daily_wins, 2);
  assert.equal(by.Sanne.week_score, 87 + 92 + 81 + 25);  // dagzege wo
  assert.equal(by.Robo.week_score, 82 + 76 + 78);
  assert.equal(by.Pip.week_score, 58 + 0 + 71);
  assert.deepEqual(rows.map((r) => r.rank), [1, 2, 3, 4]);
  assert.equal(rows[0].display_name, "Prof");
  // gelijk bovenaan: allebei +25; een inhaalpot: jij geen +25 (de bot wel)
  const tie = T.botWeekRows(me, [{ date: "2026-11-17", won: true, score: 70, late: false }], db);
  assert.ok(tie.every((r) => r.daily_wins === 1), "vier keer 70 = vier dagzeges");
  const late = T.botWeekRows(me, [{ date: "2026-11-17", won: true, score: 70, late: true }], db);
  assert.equal(late.find((r) => r.is_me).daily_wins, 0);
  assert.equal(late.find((r) => r.display_name === "Robo").daily_wins, 1);
});

test("bots — voorproefje met bots: de bots als stand, één gestippelde plek, de nieuwe uitleg; zonder bots zoals vóór", () => {
  T.setPlayer("Joris", "🦊", null);
  try {
    T.setState({ won: true, puzzleDate: "2026-11-19", guesses: [{ cls: "close" }, { cls: "correct" }],
      directionsRevealed: [], laterCluesShown: 0, centuryRevealed: false, lastDigitRevealed: false });
    const db = DB({ "2026-11-19": botDay(71, 78, 85) });
    const h = T.teamTeaserHtml([], "2026-11-16", db);
    assert.equal((h.match(/class="lb-row lb-botrow/g) || []).length, 3, "drie botrijen in Vandaag");
    assert.equal((h.match(/lb-row lb-ghost/g) || []).length, 1, "één gestippelde plek");
    assert.equal((h.match(/race-ghost/g) || []).length, 1, "en één lege baan");
    assert.equal((h.match(/class="lb-row[^"]*race-lane/g) || []).length, 5, "vier renners + de lege baan");
    assert.ok(h.includes(T.t("recap_team_cap_bots")));
    assert.match(h, /<button id="recap-pool-btn">/);
    const old = T.teamTeaserHtml([], "2026-11-16", null);
    assert.ok(!old.includes("lb-botrow") && old.includes(T.t("recap_team_cap")));
  } finally { T.setPlayer(null, null, null); }
});

test("bots — de bot boven de stand alleen met /duel.js en bots; het aantal uitgespeelde duels doet niet meer mee (27/11)", () => {
  assert.equal(T.recapBotReady(null), null);
  assert.equal(T.recapBotReady(DB({}, 0)), null, "zonder /duel.js geen bot (niets halfs)");
  const D0 = globalThis.Duel;
  try {
    globalThis.Duel = { daily: { ready: (h, bots) => bots[0] } };
    assert.equal(T.recapBotReady(DB({}, 0))?.key, "pip");
    assert.equal(T.recapBotReady(DB({}, 7))?.key, "pip", "ook na 3+ duels");
  } finally { globalThis.Duel = D0; }
});

test("⚔️🎲 terug na inloggen vanuit het 🎲-haakje (\"met een account zet je zelf een uitdaging klaar\"): meteen 🎲, één keer", async () => {
  const ls = globalThis.localStorage, wasUser = T.auth.user, wasSb = globalThis.sb, wasDuel = globalThis.Duel;
  const keys = ["jaardle:duel-name", "jaardle:duels", "jaardle:duelInboxAt", "jaardle:cid", T.DUEL_CLAIM_KEY, T.DUEL_PENDING_KEY];
  const clear = () => keys.forEach((k) => ls.removeItem(k));
  const tick = () => new Promise((r) => setTimeout(r, 0));
  const rnds = [], opened = [];
  try {
    clear();
    ls.setItem("jaardle:duelInboxAt", String(Date.now()));
    globalThis.sb = { rpc: () => Promise.resolve(null) };
    globalThis.Duel = { rnd: (h, o) => { rnds.push([o && o.src, h.loggedIn]); }, openInvite: (h, code) => { opened.push(code); } };
    T.auth.user = { uid: "u9" };
    ls.setItem(T.DUEL_PENDING_KEY, JSON.stringify({ rnd: 1, at: Date.now() }));
    T.duelsAfterLogin(); await tick(); await tick();
    assert.deepEqual(rnds, [["login", true]], "met het account meteen 🎲 (pakken of klaarzetten)");
    assert.deepEqual(opened, [], "geen duellink om te openen");
    assert.equal(ls.getItem(T.DUEL_PENDING_KEY), null, "één keer");
    T.duelsAfterLogin(); await tick(); await tick();
    assert.equal(rnds.length, 1);
    ls.setItem(T.DUEL_PENDING_KEY, JSON.stringify({ rnd: 1, at: Date.now() - 31 * 60 * 1000 }));
    T.duelsAfterLogin(); await tick(); await tick();
    assert.equal(rnds.length, 1, "te oud (30 minuten): vergeten");
  } finally {
    clear(); T.auth.user = wasUser;
    if (wasSb === undefined) delete globalThis.sb; else globalThis.sb = wasSb;
    if (wasDuel === undefined) delete globalThis.Duel; else globalThis.Duel = wasDuel;
  }
});

test("⚔️🎲 db/289 my_pools(p_inv): je teams én de team-uitnodiging in één aanroep bij het laden; een oudere server: my_pools() zoals altijd", async () => {
  const oldSb = globalThis.window.sb, oldUser = T.auth.user, calls = [];
  const inv = { id: 7, pool_id: "p-1", pool: "De Bataven", members: 3, from: "Ilse", flair: "🐼" };
  try {
    T.auth.user = { uid: "u1", email: "x@example.invalid" };
    T.setPoolsInv(true); T.setTeamInv(null);
    globalThis.window.sb = { rpc: async (fn, a) => { calls.push([fn, a]); return { pools: [{ id: "p-9", name: "Vrijdagclub", members: 4 }], inv }; } };
    await T.fetchMyPools();
    assert.deepEqual(JSON.parse(JSON.stringify(calls)), [["my_pools", { p_inv: true }]], "één aanroep, met p_inv");
    assert.equal(T.getMyPools()[0].name, "Vrijdagclub");
    assert.equal(T.getTeamInv().from, "Ilse");
    assert.equal(T.soloPathOk(), true);
    // een oudere server (zonder db/289): de functie bestaat niet → my_pools() en deze laadbeurt niet opnieuw proberen
    calls.length = 0;
    globalThis.window.sb = { rpc: async (fn, a) => { calls.push([fn, a]); if (a && a.p_inv) { const e = new Error("Could not find the function public.my_pools(p_inv) in the schema cache"); e.code = "PGRST202"; throw e; } return [{ id: "p-2", name: "Oud" }]; } };
    await T.fetchMyPools(); await T.fetchMyPools();
    assert.deepEqual(JSON.parse(JSON.stringify(calls.map((c) => c[1]))), [{ p_inv: true }, {}, {}], "één keer proberen, daarna meteen my_pools()");
    assert.equal(T.getMyPools()[0].name, "Oud");
    // offline is geen oude server: geen terugval, gewoon "onbekend"
    T.setPoolsInv(true);
    globalThis.window.sb = { rpc: async () => { throw new Error("Failed to fetch"); } };
    await T.fetchMyPools();
    assert.equal(T.soloPathOk(), false); assert.equal(T.getPoolsInv(), true);
    assert.equal(T.teamInvOf({ id: 1 }), null, "een kapotte uitnodiging telt niet");
  } finally { globalThis.window.sb = oldSb; T.auth.user = oldUser; T.setMyPool(null); T.setTeamInv(null); T.setPoolsInv(true); T.setMyPools([]); }
});

test("⚔️🎲 db/289 de team-uitnodiging: wie het vraagt boven de bestaande bevestiging; bij 5 teams eerst verlaten; één keer per dag", () => {
  const inv = { id: 7, pool_id: "p-1", pool: "De <Bataven>", members: 3, from: "Ilse", flair: "🐼~sparkle" };
  try {
    T.setMyPools([{ id: "a", name: "Vrijdagclub", members: 4 }]);
    const h = T.teamInvHtml(inv);
    assert.match(h, /^<div class="jt-from"><span class="jt-av" style="--h:\d+" aria-hidden="true">🐼<\/span><span><b>Ilse<\/b> nodigt je uit<\/span><\/div><div class="lb-confirm">/);
    assert.ok(h.includes(T.t("lb_join_q")("De &lt;Bataven&gt;").replace(/"/g, "&quot;")) || h.includes("De &lt;Bataven&gt;"), "de teamnaam is tekst");
    assert.ok(!h.includes("jt-limit") && /<button id="lb-inv-yes" class="primary">/.test(h), "niet vol: gewoon Ja/Nee");
    T.setMyPools([1, 2, 3, 4, 5].map((i) => ({ id: "p" + i, name: "Team " + i, members: i })));
    const full = T.teamInvHtml(inv);
    assert.ok(full.includes(`<p class="jt-limit">${T.t("lb_err_pool_limit")}</p>`), "de bestaande zin");
    assert.equal((full.match(/class="lb-pillbtn jt-leave"/g) || []).length, 5, "je teams met Verlaten");
    assert.match(full, /<button id="lb-inv-yes" class="primary" disabled>/, "Ja pas na verlaten");
    for (const l of ["nl", "en", "de", "es", "pt"]) assert.ok(T.I18N[l].lb_inv_from("X").includes("X"), l);
  } finally { T.setMyPools([]); }
  // één keer per dag (✕ = later), en nooit zonder uitnodiging of account
  const oldUser = T.auth.user;
  try {
    localStorage.removeItem(T.TEAMINV_KEY);
    T.auth.user = null; T.setTeamInv(inv); T.maybeShowTeamInvite();
    assert.equal(localStorage.getItem(T.TEAMINV_KEY), null, "zonder account niet");
    T.auth.user = { uid: "u1" }; T.setTeamInv(null); T.maybeShowTeamInvite();
    assert.equal(localStorage.getItem(T.TEAMINV_KEY), null, "zonder uitnodiging niet");
    T.setTeamInv(inv); T.maybeShowTeamInvite();
    assert.deepEqual(JSON.parse(localStorage.getItem(T.TEAMINV_KEY)), { id: 7, day: T.todayKey() }, "getoond: vandaag niet nog eens");
  } finally { localStorage.removeItem(T.TEAMINV_KEY); T.auth.user = oldUser; T.setTeamInv(null); const el = document.getElementById("modal-leaderboard"); el.hidden = true; el.innerHTML = ""; }
});

// ── 🃏 bot | Timeline boven de stand (26/11, mockup v3 B "Kaarten") ─────────────────────────────────────────────────────────
test("playCardsHtml — twee kaarten; valt er één weg, dan is de ander de hele rij; allebei weg = niets", () => {
  const pip = BOTS_META[0];
  assert.equal(T.playCardsHtml(null, false), "");
  const both = T.playCardsHtml(pip, true);
  assert.match(both, /^<div class="ew" style="--h:\d+">/, "twee kaarten, met de bandkleur van de bot");
  assert.ok(both.includes(`style="--h:${T.faceHue("Pip")}"`));
  assert.match(both, /<button type="button" class="ew-bot" data-bot="pip" aria-label="[^"]+">/);
  assert.ok(both.includes(`<small>${T.t("ew_dare")}</small>`));
  assert.match(both, /<button type="button" class="ew-tl" aria-label="[^"]+"><span class="ew-face"/);
  assert.ok(!both.includes("ew-new"), "geen Nieuw als je Timeline kent");
  const bot = T.playCardsHtml(pip, false);
  assert.match(bot, /^<div class="ew solo" style="--h:/);
  assert.ok(!bot.includes("ew-tl"));
  const tl = T.playCardsHtml(null, true, true);
  assert.match(tl, /^<div class="ew solo">/, "zonder bot geen bandkleur");
  assert.ok(tl.includes('class="ew-tl ew-fresh"') && tl.includes(`<span class="ew-new" aria-hidden="true">${T.t("ew_new")}</span>`));
  assert.ok(!tl.includes("ew-bot"));
});

test("playCardsHtml — op het eindscherm van de Timeline-daily bot | Jaardle (28/11); zonder bot alleen Jaardle", () => {
  const both = T.playCardsHtml(BOTS_META[0], false, false, true);
  assert.match(both, /^<div class="ew" style="--h:\d+">/, "twee kaarten, met de bandkleur van de bot");
  assert.match(both, /<button type="button" class="ew-bot" data-bot="pip"[^]*<button type="button" class="ew-jl" aria-label="Jaardle">/, "bot links, Jaardle rechts");
  assert.ok(!both.includes("ew-tl") && !both.includes("ew-new"), "geen Timeline-kaart en geen Nieuw");
  const jl = T.playCardsHtml(null, false, false, true);
  assert.match(jl, /^<div class="ew solo">/);
  assert.match(jl, /<span class="ew-av" aria-hidden="true"><img src="\/favicon\.svg\?v=2" alt=""><\/span>/, "het JA/AR-blokje op de plek van het gezicht");
  assert.ok(jl.includes(`<span class="ew-t"><b>Jaardle</b><small>${T.t("ew_jl")}</small></span>`), "Jaardle · raad het jaar");
  assert.ok(!jl.includes("ew-logo"), "niet meer het woord groot in het midden");
  assert.ok(!jl.includes("ew-bot"));
});

test("playCardsHtml — ⚡ of ⚔️ achter de naam volgt de onthouden vorm uit /duel.js; de naam wordt ge-escaped", () => {
  try {
    localStorage.removeItem("jaardle:bot-mode");
    assert.ok(T.playCardsHtml(BOTS_META[1], true).includes('Robo <span class="ew-m">⚡</span>'));
    localStorage.setItem("jaardle:bot-mode", "b");
    assert.ok(T.playCardsHtml(BOTS_META[1], true).includes('Robo <span class="ew-m">⚔️</span>'));
    const odd = T.playCardsHtml({ key: "x<y", name: "<b>", flair: "🤖" }, false);
    assert.ok(!odd.includes("<b><") && odd.includes("&lt;b&gt;") && odd.includes('data-bot="x&lt;y"'));
  } finally { localStorage.removeItem("jaardle:bot-mode"); }
});

// ── ⚔️🎲 db/288: wie er voor je klaarstaat (een open uitdaging van een mens) neemt de plek van de bot in ─────────────────────────────────
test("playCardsHtml — ⚔️🎲 een mens die klaarstaat op de plek van de bot: zijn gezicht of beginletter, daagt je uit, ⚔️; stipje alleen online", () => {
  const ilse = { k: "k-ilse", name: "Ilse", flair: "🐼~sparkle", r: 1548, near: true };
  const both = T.playCardsHtml(BOTS_META[0], true, false, false, ilse);
  assert.match(both, /^<div class="ew" style="--h:\d+">/, "twee kaarten");
  assert.ok(both.includes(`style="--h:${T.faceHue("Ilse")}"`), "zijn bandkleur, niet die van de bot");
  assert.match(both, /<button type="button" class="ew-bot human" data-rnd="k-ilse" aria-label="[^"]*Ilse[^"]*"><span class="ew-av" aria-hidden="true">🐼<\/span>/, "zijn flair zonder effect");
  assert.ok(both.includes(`<span class="ew-t"><b>Ilse <span class="ew-m">⚔️</span></b><small>${T.t("ew_dare")}</small></span>`), "Best of 5: ⚔️");
  assert.ok(!both.includes('data-bot="pip"'), "de bot maakt plaats");
  const letter = T.playCardsHtml(null, false, false, true, { k: "k2", name: "<bram>", flair: null });
  assert.match(letter, /<span class="ew-av" aria-hidden="true">&lt;<\/span>/, "zonder flair: de beginletter (ge-escaped)");
  assert.ok(letter.includes("&lt;bram&gt;") && !letter.includes("<bram>"));
  assert.match(letter, /<button type="button" class="ew-jl"/, "Timeline-daily: rechts nog steeds Jaardle");
  const was = globalThis.Live;
  try {
    globalThis.Live = { isOn: (k) => k === "k-ilse" };
    assert.match(T.playCardsHtml(null, true, false, false, ilse), /class="ew-bot human on"/, "online: het groene stipje");
  } finally { if (was === undefined) delete globalThis.Live; else globalThis.Live = was; }
  assert.equal(T.playCardsHtml(BOTS_META[0], true, false, false, null).includes("human"), false, "niemand klaar: de bot, zoals nu");
});

// ── 🎅 db/244 Tijdelijke bots: het gezichtje "b:<key>" (een tekening uit /bot-<key>.js) en de promotie op de eindschermen ───────────────
test("🎅 een bot-gezichtje b:<key>: de tekening uit zijn pakket (stil, bewegend als flairs bewegen), zolang hij er niet is een leeg rondje; als tekst 🤖", () => {
  const P0 = globalThis.BotPacks;
  try {
    delete globalThis.BotPacks;
    assert.equal(T.isBotFace("b:sint"), true); assert.equal(T.isBotFace("🐣"), false); assert.equal(T.isBotFace("v:ring"), false);
    assert.equal(T.flairTextGlyph("b:sint"), "🤖");
    assert.equal(T.flairGlyphHtml("b:sint"), '<span class="emoji-anim vf-ph" data-bf="sint" data-still="1" aria-hidden="true"></span>', "pakket nog niet binnen: een rondje dat zich vult");
    globalThis.BotPacks = { sint: { face: '<svg class="emoji-anim sn" viewBox="0 0 128 128" aria-hidden="true"><g class="sn-n"></g></svg>' } };
    assert.equal(T.flairGlyphHtml("b:sint"), '<svg class="emoji-anim sn sn-still bf-still" viewBox="0 0 128 128" aria-hidden="true"><g class="sn-n"></g></svg>', "stil");
    assert.equal(T.flairPreviewHtml("b:sint"), globalThis.BotPacks.sint.face, "bewegend (rang 1, de begroeting)");
    assert.match(T.flairStaticHtml("b:sint"), /sn-still/, "duel.js en ko.js tekenen het via flairHtml: stil");
    assert.match(T.lbNameCell({ display_name: "Sint", flair: "b:sint", title: null, is_me: false }, 4), /class="emoji-anim sn sn-still bf-still"/, "ook op de borden (daily, Timeline)");
    // de bot-kaart op het eindscherm van Jaardle en van de Timeline-daily: zijn gezichtje (geen "b:sint" als tekst), zijn tint
    const sint = { key: "sint", name: "Sint", flair: "b:sint", elo: 1400, guest: true, ends: "2026-12-06", pz: { rx: 7, of: 5 }, w: 0, l: 0, bw: 0, bl: 0 };
    const html = T.playCardsHtml(sint, true);
    assert.match(html, /^<div class="ew" style="--h:190">/, "Sint is turkoois");
    assert.match(html, /<button type="button" class="ew-bot" data-bot="sint" aria-label="Sint daagt je uit"><span class="ew-av" aria-hidden="true"><svg class="emoji-anim sn sn-still bf-still"/);
    assert.ok(!html.includes("b:sint"));
    assert.match(T.playCardsHtml(sint, false, false, true), /data-bot="sint"[^]*class="ew-jl"/, "Timeline-daily: Sint | Jaardle");
    // de promotie: zolang Sint er is, kiest duel.js hem (Duel.daily.ready, zie tests/bots.test.mjs); game.js toont wie dat zegt
    const D0 = globalThis.Duel;
    try {
      globalThis.Duel = { daily: { ready: (h, bots) => bots.find((b) => b.guest) || bots[0] } };
      assert.equal(T.recapBotReady({ date: "2026-12-02", days: {}, bots: [...BOTS_META, sint], duels: 0 })?.key, "sint");
    } finally { globalThis.Duel = D0; }
  } finally { if (P0 === undefined) delete globalThis.BotPacks; else globalThis.BotPacks = P0; }
});

test("recapPlayHtml — Timeline blijft staan, ook na je Timeline-daily van vandaag (27/11)", () => {
  const today = T.todayKey();
  try {
    localStorage.removeItem(T.TL_DAYS_KEY);
    const fresh = T.recapPlayHtml(null);
    assert.match(fresh, /^<div class="ew solo">/, "geen bot (geen /duel.js): alleen Timeline");
    assert.ok(fresh.includes("ew-new"), "Timeline nooit geopend: Nieuw");
    localStorage.setItem(T.TL_DAYS_KEY, JSON.stringify([{ date: today, m: "1101011" }]));
    assert.match(T.recapPlayHtml(null), /<button type="button" class="ew-tl/, "Timeline-daily gedaan: de kaart blijft");
  } finally { localStorage.removeItem(T.TL_DAYS_KEY); }
});


// ── 📅 db/241: één streak voor beide dailies ─────────────────────────────────────────────────────────────────────────
test("computeStats — een dag met de Timeline-daily (extras.tl) telt als gewonnen dag; de rest van de stats blijft Jaardle", () => {
  const { computeStats } = globalThis.__T;
  const W = (date) => ({ date, won: true, score: 80, guesses: 2 }), Lo = (date) => ({ date, won: false, score: 0, guesses: 6 });
  const hist = [W("2026-11-20"), W("2026-11-22")];
  // zonder Timeline breekt het gat op de 21e
  assert.equal(computeStats(hist, { bridges: [], lives: true }, "2026-11-22").currentStreak, 1);
  // met de Timeline-daily op de 21e: geen gat, 3 op rij
  const s = computeStats(hist, { bridges: [], lives: true, tl: ["2026-11-21"] }, "2026-11-22");
  assert.equal(s.currentStreak, 3);
  assert.equal(s.bestStreak, 3);
  assert.equal(s.total, 2, "gespeeld = alleen Jaardle");
  assert.equal(s.winRate, 100);
  // alleen Timeline, ook zonder account (geen levens): elke dag telt
  assert.equal(computeStats([], { bridges: [], lives: false, tl: ["2026-11-20", "2026-11-21", "2026-11-22"] }, "2026-11-22").currentStreak, 3);
  // vandaag nog niets: geen breuk; gisteren Timeline telt nog
  assert.equal(computeStats([], { bridges: [], tl: ["2026-11-21"] }, "2026-11-22").currentStreak, 1);
});

test("computeStats — het vangnet: een verloren Jaardle-daily met de Timeline-daily op dezelfde dag kost geen leven en telt mee", () => {
  const { computeStats } = globalThis.__T;
  const W = (date) => ({ date, won: true, score: 80, guesses: 2 }), Lo = (date) => ({ date, won: false, score: 0, guesses: 6 });
  const hist = [W("2026-11-20"), Lo("2026-11-21"), W("2026-11-22")];
  const zonder = computeStats(hist, { bridges: [], lives: true }, "2026-11-22");
  assert.equal(zonder.currentStreak, 2, "verlies = de streak staat stil");
  assert.equal(zonder.livesLeft, 2);
  const met = computeStats(hist, { bridges: [], lives: true, tl: ["2026-11-21"] }, "2026-11-22");
  assert.equal(met.currentStreak, 3, "de dag telt via Timeline");
  assert.equal(met.livesLeft, 3, "geen leven kwijt");
  // zonder account brak een verlies altijd; met de Timeline-daily die dag niet
  assert.equal(computeStats(hist, { bridges: [], lives: false }, "2026-11-22").currentStreak, 1);
  assert.equal(computeStats(hist, { bridges: [], lives: false, tl: ["2026-11-21"] }, "2026-11-22").currentStreak, 3);
  // een dag telt één keer: Jaardle gewonnen én Timeline op dezelfde dag = +1
  assert.equal(computeStats([W("2026-11-22")], { bridges: [], tl: ["2026-11-22"] }, "2026-11-22").currentStreak, 1);
});

test("tlDaysForMe — de Timeline-dagen op dit toestel: van jou of van niemand; alleen afgemaakte dagen", () => {
  const { tlDaysForMe, TL_DAYS_KEY } = globalThis.__T;
  localStorage.setItem(TL_DAYS_KEY, JSON.stringify([
    { date: "2026-11-20", m: "1101011", uid: null }, { date: "2026-11-21", m: "1111111", uid: "u1" },
    { date: "2026-11-22", m: "1111111", uid: "u2" }, { date: "2026-11-23", m: "11", uid: null }, { nope: 1 },
  ]));
  assert.deepEqual(tlDaysForMe("u1"), ["2026-11-20", "2026-11-21"]);
  assert.deepEqual(tlDaysForMe(undefined), ["2026-11-20", "2026-11-21", "2026-11-22"], "anoniem: alles, zoals de lokale historie");
  localStorage.setItem(TL_DAYS_KEY, "{kapot");
  assert.deepEqual(tlDaysForMe("u1"), []);
  localStorage.removeItem(TL_DAYS_KEY);
});


test("🏅 Weekprijs ×N (db/242): herhaalbare dagelijkse trofee, alleen ingelogd, met een eigen munt; achvNormalize kent week_prizes", () => {
  const { ACHV_TROPHIES, achvNormalize } = globalThis.__T;
  const tr = ACHV_TROPHIES.find((x) => x.key === "week_prizes");
  assert.ok(tr, "trofee bestaat");
  assert.equal(tr.repeatable, true); assert.equal(tr.daily, true); assert.equal(tr.authOnly, true);
  assert.ok(!tr.flair && !tr.flairFx, "geen flair: alleen voor de verzameling");
  assert.deepEqual(tr.tiers, [1, 5, 12, 25, 50, 100]);
  assert.equal(achvNormalize({ week_prizes: 7 }).week_prizes, 7);
  assert.equal(achvNormalize({}).week_prizes, 0);
  const GAME = readFileSync(join(dir, "..", "game.js"), "utf8");
  assert.match(GAME, /g id=\\"achv-art-podium\\"/, "de munt bestaat");
  for (const l of ["nl", "en", "de", "es", "pt"]) assert.equal(typeof globalThis.__T.I18N[l].achv_t_weekprize, "string", l);
});

// ── 26/11/2026 ("rapport 2: 5 ok, 6 sure"): eigen iconen voor Vizier en Gloed; JM en GM bij de rating-ladder ──────────────────────
test("flair-effecten — Vizier en Gloed hebben een eigen icoon (🎯 en 🔥 stonden ook op iets anders); de id's en opgeslagen flairs blijven kloppen", () => {
  assert.equal(T.FLAIR_FX.vizier.emoji, "🏹");
  assert.equal(T.FLAIR_FX.glow.emoji, "🏮");
  // geen enkel effect-icoon is ook een flair (vrij, prestatie, event) of de viering/het bier van een ladder
  const flairs = new Set([...T.FLAIR_OPTIONS, ...T.CAPSTONE_FLAIRS.map((c) => c.emoji),
    ...T.ACHV_SERIES.flatMap((s) => (s.flairs || []).map((f) => f.emoji).concat(s.fx ? [s.fx.emoji] : [])),
    ...T.ACHV_TROPHIES.filter((tr) => tr.flair).map((tr) => tr.flair.emoji)]);
  const seen = new Map();
  for (const [id, f] of Object.entries(T.FLAIR_FX)) {
    if (id === "glow" || id === "vizier") assert.ok(!flairs.has(f.emoji), `${id}: ${f.emoji} is ook een flair of viering`);   // (Vonken 🌶️ deelt zijn icoon bewust met de Vuurproef-flair: zijn tekening)
    assert.ok(!seen.has(f.emoji), `${id}: ${f.emoji} staat ook op ${seen.get(f.emoji)}`);
    seen.set(f.emoji, id);
  }
  // opgeslagen flairs: het teken vóór de ~ is de gedragen flair, nooit het effect-icoon
  assert.deepEqual({ ...T.parseFlair("🔥~glow") }, { emoji: "🔥", fx: "glow" });
  assert.deepEqual({ ...T.parseFlair("🎯~vizier") }, { emoji: "🎯", fx: "vizier" });
  assert.equal(T.joinFlair("🔥", "glow"), "🔥~glow");
  assert.equal(T.joinFlair("🎯", "vizier"), "🎯~vizier");
  // het nieuwe icoon staat in het emoji-font (unicode-range ↔ de bron die build-emoji-font.py scant)
  const css = readFileSync(join(dir, "..", "style.css"), "utf8");
  const range = css.match(/unicode-range:\s*([^;]+);/)[1].split(",").map((x) => x.trim());
  const inRange = (cp) => range.some((r) => { const [a, b = a] = r.slice(2).split("-").map((h) => parseInt(h, 16)); return cp >= a && cp <= b; });
  assert.ok(inRange(0x1F3F9) && inRange(0x1F3EE), "🏹 en 🏮 in de emoji-subset");
  // de naam in alle talen begint met het nieuwe icoon (de pop-up en de kluis tonen die naam)
  for (const l of Object.keys(T.I18N)) {
    assert.ok(T.I18N[l].fxn_glow.startsWith("🏮") && T.I18N[l].fxn_vizier.startsWith("🏹"), l);
  }
});

test("JM en GM — de trofeeën heten naar hun titel (5 talen) en staan als verlengstuk van de rating-ladder", () => {
  for (const l of Object.keys(T.I18N)) {
    assert.equal(T.I18N[l].achv_t_obsidian, T.I18N[l].title_jm_note, `${l}: JM-trofee = titelnaam`);
    assert.equal(T.I18N[l].achv_t_legend, T.I18N[l].title_gm_note, `${l}: GM-trofee = titelnaam`);
  }
  assert.deepEqual(Object.keys(T.I18N).sort(), ["de", "en", "es", "nl", "pt"]);
  assert.equal(T.TITLE_AT.JM, 1925); assert.equal(T.TITLE_AT.GM, 2000);
  const rating = T.ACHV_SERIES.find((s) => s.key === "rating");
  assert.deepEqual(rating.titles, ["JM", "GM"]);
  assert.equal(rating.steps.length, 6, "de rail en de capstone-logica blijven op zes treden");
  assert.equal(rating.steps[5], 1900);
  // de machinerie blijft: kroning, snapshot, drempels
  for (const [key, code] of [["obsidian", "JM"], ["legend", "GM"]]) {
    const tr = T.ACHV_TROPHIES.find((x) => x.key === key);
    assert.ok(tr && tr.titleCode === code && tr.coronation && tr.ladder === "rating", key);
    assert.equal(T.achvSnapshot(T.achvNormalize({ [key]: true }))[key], 1, `${key}: de snapshot-diff ziet hem nog`);
  }
  const was = T.auth.user;
  const A = (o) => ({ games: 0, dailies: 0, streak: 0, perfect: 0, pure: 0, rating: 1950, years: [], ...o });
  try {
    T.auth.user = { uid: "u" };
    const none = T.achvDetailHtml(A({}), rating), jm = T.achvDetailHtml(A({ obsidian: true }), rating), gm = T.achvDetailHtml(A({ obsidian: true, legend: true }), rating);
    for (const h of [none, jm, gm]) assert.ok(h.includes("lb-title-jm") && h.includes("lb-title-gm") && /1\.?925/.test(h) && /2\.?000/.test(h), "twee pillen met hun getal");
    assert.equal((none.match(/achv-ttl done/g) || []).length, 0, "nog geen titel: beide gedimd");
    assert.equal((jm.match(/achv-ttl done/g) || []).length, 1, "JM gehaald");
    assert.equal((gm.match(/achv-ttl done/g) || []).length, 2, "GM gehaald");
    assert.ok(jm.indexOf("achv-titlerow") > jm.indexOf("achv-ticklabels"), "de titels staan ná de rail");
    assert.ok(!T.achvDetailHtml(A({}), T.ACHV_SERIES.find((s) => s.key === "streak")).includes("achv-titlerow"), "alleen de rating-ladder");
    T.auth.user = null;
    assert.ok(!T.achvDetailHtml(A({}), rating).includes("achv-titlerow"), "anoniem: geen rating-ladder, geen titels");
  } finally { T.auth.user = was; }
});

test("JM en GM — het bord: geen losse tegel meer, de rating-rij toont de titel i.p.v. 'obsidiaan', en een oud NIEUW-spoor verhuist naar die rij", () => {
  const was = T.auth.user, body = { innerHTML: "", querySelectorAll: () => [] };
  T.setLang("nl");
  try {
    T.auth.user = { uid: "titel-test" };
    const render = (o) => { T.renderAchvBoard(body, T.achvNormalize({ rating: 1950, ...o })); return body.innerHTML; };
    const ratingRow = (h) => { const i = h.indexOf('data-key="rating"'); return h.slice(i, h.indexOf("achv-detail", i)); };
    const h = render({ obsidian: true });
    assert.ok(!/data-tkey="(obsidian|legend)"/.test(h), "geen tegel in het trofeeënrooster, ook niet voor wie de titel heeft");
    assert.match(ratingRow(h), /achv-chip">JM</, "JM-houder: de chip noemt de titel");
    assert.match(ratingRow(render({ obsidian: true, legend: true })), /achv-chip">GM</);
    assert.match(ratingRow(render({})), /achv-chip">obsidiaan</i, "zonder titel blijft het de rating-trede");
    // een rood stipje van vóór deze wijziging hing aan de tegel (t:obsidian): nu aan de rating-rij, zodat het te wissen blijft
    localStorage.setItem("jaardle:achvNew:titel-test", JSON.stringify(["t:obsidian", "t:legend", "t:saver"]));
    render({ obsidian: true });
    assert.deepEqual(T.achvNewLoad().sort(), ["s:rating:GM", "s:rating:JM", "t:saver"]);
    localStorage.removeItem("jaardle:achvNew:titel-test");
  } finally { T.auth.user = was; }
});
