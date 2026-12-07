#!/usr/bin/env python3
"""Bouw de zelf-gehoste kleuren-emoji-webfonts (fonts/jaardle-emoji.woff2 en
fonts/jaardle-emoji-svg.woff2).

Waarom: het spel is ontworpen op de Noto/Android-emojiset (de bewegende webp's in
/emoji/ zijn óók Noto). Op Windows/Apple wijkt de systeem-emojiset daarvan af,
waardoor de statische emoji anders ogen dan het ontwerp en dan de animaties.
Een gesubsette Noto-COLRv1-webfont vooraan in de font-stack trekt dat recht op
alle Chromium/Firefox-browsers (heel Windows + Linux). De basisglyphs zijn leeg,
dus een browser zonder COLRv1 zou lege plekken tonen; de @font-face in style.css
laadt het font daarom alleen via tech(color-COLRv1) — de rest (Safari/iOS, alle
versies) krijgt gewoon de systeem-emoji.

Bron van waarheid voor de tekens is game.js + index.template.html (de taal-mirrors
worden daaruit gegenereerd, dus die hoeven niet gescand). Zo groeit de subset
vanzelf mee als er een flair/hint-emoji bijkomt: draai dit script opnieuw.

Safari/iOS leest geen COLRv1 maar wel OpenType-SVG. Daarom bouwt dit script
dezelfde subset een tweede keer met de tekeningen in een SVG-tabel
(jaardle-emoji-svg.woff2). Dat is de route waarlangs Google Fonts Noto zelf aan
Safari levert: maximum_color uit nanoemoji zet elke COLRv1-glyph om naar SVG.
Beide bestanden komen uit dezelfde codepoints en hebben dezelfde maten, dus de
indeling is op elk toestel gelijk. Het SVG-font is ruim twee keer zo zwaar en
gaat alleen naar browsers die het COLRv1-font niet kunnen lezen.

In style.css staan beide als bron in één @font-face, de COLRv1-bron eerst
(Firefox kan beide en moet de lichte pakken); tech() laat elke browser de bron
overslaan die hij niet kan tekenen. Het head-script in index.template.html
laadt alleen het bestand voor dat de browser gaat gebruiken. Op 14/11/2026 als
proef achter ?emoji=svg in echte Safari bekeken (Sauce Labs), daarna voor
iedereen aangezet.

iPhone/iPad krijgen geen van beide: iOS 27 zegt ja op tech(color-SVG) maar
tekent geen glyph uit een OT-SVG-font (lege plekken). Die @font-face staat
daarom in @supports not (-webkit-touch-callout: none) (alleen WebKit op iOS
kent die eigenschap), en iOS krijgt in een tweede @font-face, in
@supports (-webkit-touch-callout: none), een derde font: dezelfde subset als
sbix met Noto's eigen PNG's (zie build_sbix_font). Sinds 28/11/2026 voor
iedereen op iOS, na een proef achter ?emoji=sbix op een echte iPhone. style.css
heeft dus twee paar markers, allebei ingesprongen; de range wordt op dezelfde
inspringing teruggezet.

Vereist: fontTools + brotli (pip), en het COLRv1-bronfont (zie SRC_FONT hieronder;
download eenmalig van googlefonts/noto-emoji → fonts/Noto-COLRv1.ttf, niet gecommit).
Voor het SVG-font ook nanoemoji, in een eigen venv (zie NANO_BIN hieronder):
  python3 -m venv ~/.venvs/nanoemoji && ~/.venvs/nanoemoji/bin/pip install nanoemoji brotli opentype-sanitizer

Voor het sbix-font (iPhone/iPad, zie build_sbix_font) ook Pillow, en Noto's
PNG-font van dezelfde release als het COLRv1-bronfont (niet gecommit):
  curl -sL -o fonts/Noto-CBDT.ttf https://raw.githubusercontent.com/googlefonts/noto-emoji/v2.051/fonts/NotoColorEmoji.ttf
Alleen het sbix-font opnieuw (uit het bestaande COLRv1-font, zonder nanoemoji):
  python3 tools/build-emoji-font.py --sbix-only

Uitvoer:
  fonts/jaardle-emoji.woff2       — de gesubsette webfont, COLRv1 (wél committen)
  fonts/jaardle-emoji-svg.woff2   — dezelfde subset als OpenType-SVG (wél committen)
  fonts/jaardle-emoji-sbix.woff2  — dezelfde subset als sbix met Noto's PNG's (wél committen)
  de unicode-range tussen elk paar markers in style.css
"""
import os
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC_FONT = ROOT / "fonts" / "Noto-COLRv1.ttf"       # bronfont (niet gecommit)
OUT = ROOT / "fonts" / "jaardle-emoji.woff2"
OUT_SVG = ROOT / "fonts" / "jaardle-emoji-svg.woff2"  # dezelfde subset voor Safari (macOS)
OUT_SBIX = ROOT / "fonts" / "jaardle-emoji-sbix.woff2"  # dezelfde subset als PNG's (sbix) voor iPhone/iPad
SRC_CBDT = ROOT / "fonts" / "Noto-CBDT.ttf"         # Noto's PNG-font (CBDT), zelfde release als SRC_FONT (niet gecommit)
# Bestanden met een unicode-range tussen de EMOJI-RANGE-markers (elk paar wordt bijgewerkt).
RANGE_FILES = [ROOT / "style.css"]
# Map met maximum_color, ninja en pyftsubset van nanoemoji (JAARDLE_NANOEMOJI_BIN
# wijst een andere venv aan).
NANO_BIN = Path(os.environ.get("JAARDLE_NANOEMOJI_BIN", Path.home() / ".venvs" / "nanoemoji" / "bin"))

# Opties die beide fonts delen.
SUBSET_OPTS = [
    "--layout-features=*",          # GSUB-ligaturen (ZWJ/vlag-sequenties) behouden
    "--no-hinting",
    "--desubroutinize",
    # 0 = copyright, 13 = licentie-omschrijving, 14 = licentie-URL. De OFL
    # (clause 2) eist dat elke kopie — ook een gesubsette — de copyright-
    # notice en de licentie meedraagt; deze drie name-records zijn precies
    # het "machine-readable metadata field" dat de licentie daarvoor noemt.
    # Alle overige namen (familie, versie, trademark) gaan er wél uit: die
    # zijn overbodig, want @font-face adresseert het bestand rechtstreeks.
    # Naast het font staat fonts/OFL.txt met de volledige licentietekst.
    "--name-IDs=0,13,14",
    "--drop-tables+=DSIG",
]
SCAN = [ROOT / "game.js", ROOT / "index.template.html", ROOT / "ko.js", *sorted(ROOT.glob("bot-*.js"))]   # ko.js: de reacties (😂, 20/11); bot-*.js: het gezicht van een gast met een emoji (🎅🏻, db/284)

VS16 = 0xFE0F   # variatieselector-16: dwingt emoji-presentatie af
ZWJ = 0x200D    # zero-width joiner: koppelt emoji tot één (bv. 🐦‍🔥)

# "Bare" BMP-symbolen die het spel als emoji gebruikt zónder VS16 maar die van
# nature emoji-presentatie hebben (Emoji_Presentation=Yes). Legacy/vaste set —
# nieuwe emoji zitten vrijwel altijd in het ≥U+1F000-blok en worden automatisch
# gedekt. Tekstsymbolen (← → ✓ ✕ ✖ ▾ ⌫ ≤ ≥ − …) horen hier NIET bij en blijven
# zo systeemtekst.
ALLOW_BARE = {
    0x23E9,  # ⏩ fast-forward (clue-knop)
    0x23F3,  # ⏳ zandloper
    0x2615,  # ☕ koffie
    0x26A1,  # ⚡ bliksem (rating)
    0x26C4,  # ⛄ sneeuwpop (kerst-flair, potjes-event Sneeuwpop)
    0x2728,  # ✨ sterren
    0x2795,  # ➕ plus (pool erbij)
    0x2B1B,  # ⬛ zwart vierkant (resultaat/legenda)
    0x2B1C,  # ⬜ wit vierkant
}


def collect_codepoints() -> set[int]:
    """Emoji-codepoints uit de bronbestanden: alles ≥U+1F000, plus elk teken dat
    direct door VS16 gevolgd wordt (expliciete emoji-presentatie, bv. ▶️ ☄️ ☀️),
    plus de vaste ALLOW_BARE-set. VS16 en ZWJ worden meegenomen zodat de
    ligaturen (🐦‍🔥) en presentatie-selectors intact blijven."""
    cps: set[int] = set()
    for path in SCAN:
        text = path.read_text(encoding="utf-8")
        for i, ch in enumerate(text):
            cp = ord(ch)
            nxt = ord(text[i + 1]) if i + 1 < len(text) else 0
            if cp >= 0x1F000 or cp in ALLOW_BARE or nxt == VS16:
                cps.add(cp)
    # Alleen relevant als er echt emoji zijn (dat is altijd zo): koppeltekens erbij.
    if cps:
        cps |= {VS16, ZWJ}
    return cps


SKIN = range(0x1F3FB, 0x1F400)   # de vijf huidskleuren (Fitzpatrick 1-2 … 6)


def collect_skin_pairs() -> set[tuple[int, int]]:
    """De (emoji, huidskleur)-paren die echt in de bronbestanden staan, bv. 🎅🏻 (db/284)."""
    pairs: set[tuple[int, int]] = set()
    for path in SCAN:
        text = path.read_text(encoding="utf-8")
        for i in range(len(text) - 1):
            if ord(text[i + 1]) in SKIN:
                pairs.add((ord(text[i]), ord(text[i + 1])))
    return pairs


def pruned_source(tmp: Path) -> Path:
    """Een kopie van SRC_FONT zonder de huidskleur-ligaturen die het spel niet gebruikt (7/12/2026).

    Met één huidskleur in de cmap (🎅🏻: U+1F385 + U+1F3FB) houdt de subsetter elke
    ligatuur van een emoji in de subset met die huidskleur, dus ook 👍🏻 💪🏻 👋🏻 ✌🏻 en
    hun ZWJ-reeksen: ±14 KB aan iPhone-plaatjes die nergens staan. Hier gaan alle
    ligaturen met een huidskleur eruit, behalve de paren uit collect_skin_pairs();
    daarna laat de subsetter de glyphs vallen die niet meer bereikbaar zijn. Andere
    ligaturen (ZWJ zonder huidskleur, vlaggen) blijven ongemoeid."""
    from fontTools.ttLib import TTFont
    pairs = collect_skin_pairs()
    font = TTFont(SRC_FONT)
    cp_of = {g: c for c, g in font.getBestCmap().items()}
    dropped = 0
    for lk in font["GSUB"].table.LookupList.Lookup:
        for st in lk.SubTable:
            kind = lk.LookupType
            if kind == 7:
                st, kind = st.ExtSubTable, st.ExtensionLookupType
            if kind != 4:
                continue
            for first in list(st.ligatures):
                keep = []
                for lig in st.ligatures[first]:
                    skin = [cp_of[g] for g in lig.Component if cp_of.get(g) in SKIN]
                    if skin and first in cp_of and (cp_of[first], skin[0]) not in pairs:
                        dropped += 1
                        continue
                    keep.append(lig)
                if keep:
                    st.ligatures[first] = keep
                else:
                    del st.ligatures[first]
    out = tmp / "src-pruned.ttf"
    font.save(out)
    print(f"→ huidskleur-ligaturen: {dropped} eruit, gehouden {sorted(chr(a) + chr(b) for a, b in pairs)}", file=sys.stderr)
    return out


def fmt_unicode_range(cps: set[int]) -> str:
    """Compacte CSS unicode-range: losse punten samengevoegd tot ranges."""
    out, i = [], 0
    s = sorted(cps)
    while i < len(s):
        j = i
        while j + 1 < len(s) and s[j + 1] == s[j] + 1:
            j += 1
        if i == j:
            out.append(f"U+{s[i]:X}")
        else:
            out.append(f"U+{s[i]:X}-{s[j]:X}")
        i = j + 1
    return ", ".join(out)


def build_svg_font(unicodes: str, cps: set[int], src: Path = SRC_FONT) -> None:
    """Dezelfde subset als OpenType-SVG (zie de module-docstring). Drie stappen:
    subset als TTF, maximum_color voegt de SVG-tabel toe, daarna COLR en CPAL
    eruit en opnieuw subsetten, zodat ook de losse laag-glyphs verdwijnen die
    alleen COLRv1 nodig had (±1.300 stuks).

    --notdef-outline: zonder de laag-glyphs heeft geen enkele glyph nog een
    omtrek en is de glyf-tabel leeg. De font-keuring van Firefox en Chrome (OTS)
    weigert zo'n font ("glyf: zero-length table"); met de omtrek van .notdef
    erin, zoals in het font dat Google Fonts aan Safari levert, komt het erdoor.
    De keuring draait hieronder mee, zodat dit niet ongemerkt terugkomt."""
    missing = [n for n in ("maximum_color", "ninja", "pyftsubset") if not (NANO_BIN / n).exists()]
    if missing:
        sys.exit(
            f"nanoemoji ontbreekt in {NANO_BIN} ({', '.join(missing)}).\n"
            "Installeer eenmalig:\n"
            "  python3 -m venv ~/.venvs/nanoemoji && ~/.venvs/nanoemoji/bin/pip install nanoemoji brotli opentype-sanitizer\n"
            "Zonder dit font lopen de twee bestanden uit de pas (iPhones missen dan de nieuwe emoji)."
        )
    env = {**os.environ, "PATH": f"{NANO_BIN}{os.pathsep}{os.environ.get('PATH', '')}"}
    with tempfile.TemporaryDirectory(prefix="jaardle-emoji-") as tmp:
        tmp = Path(tmp)
        sub, both = tmp / "sub.ttf", tmp / "both.ttf"
        subprocess.run(
            [str(NANO_BIN / "pyftsubset"), str(src), f"--unicodes={unicodes}", *SUBSET_OPTS, "--notdef-outline", f"--output-file={sub}"],
            check=True, env=env,
        )
        print("→ maximum_color (COLRv1 → SVG, ±1 minuut)…", file=sys.stderr)
        # --build_dir moet absoluut zijn; de uitvoer landt in die map.
        subprocess.run(
            [str(NANO_BIN / "maximum_color"), "--nobitmaps", "--build_dir", str(tmp / "mc"), "--output_file", both.name, str(sub)],
            check=True, env=env, cwd=tmp, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        subprocess.run(
            [str(NANO_BIN / "pyftsubset"), str(tmp / "mc" / both.name), f"--unicodes={unicodes}", *SUBSET_OPTS,
             "--notdef-outline", "--drop-tables+=COLR,CPAL", "--flavor=woff2", f"--output-file={OUT_SVG}"],
            check=True, env=env,
        )
    # Controle met de fontTools van nanoemoji: elke emoji heeft een SVG-tekening
    # en dezelfde breedte als in het COLRv1-font, en het font komt door de
    # keuring van de browsers (OTS).
    check = (
        "import sys\n"
        "import ots\n"
        "r = ots.sanitize(sys.argv[2], '/dev/null', capture_output=True)\n"
        "assert r.returncode == 0, 'OTS weigert het font: ' + (r.stderr or b'').decode()\n"
        "from fontTools.ttLib import TTFont\n"
        "a, b = TTFont(sys.argv[1]), TTFont(sys.argv[2])\n"
        "ca, cb = a.getBestCmap(), b.getBestCmap()\n"
        "assert set(ca) == set(cb), 'codepoints verschillen: %s' % sorted(set(ca) ^ set(cb))\n"
        "assert 'COLR' not in b and 'SVG ' in b\n"
        "gids = set()\n"
        "for d in b['SVG '].docList: gids |= set(range(d.startGlyphID, d.endGlyphID + 1))\n"
        "bare = [hex(c) for c, g in cb.items() if c not in (0x200D, 0xFE0F) and b.getGlyphID(g) not in gids]\n"
        "assert not bare, 'zonder SVG-tekening: %s' % bare\n"
        "wrong = [hex(c) for c in ca if a['hmtx'][ca[c]] != b['hmtx'][cb[c]]]\n"
        "assert not wrong, 'andere breedte: %s' % wrong\n"
        "assert (a['hhea'].ascent, a['hhea'].descent) == (b['hhea'].ascent, b['hhea'].descent)\n"
    )
    subprocess.run([str(NANO_BIN / "python3"), "-c", check, str(OUT), str(OUT_SVG)], check=True)
    kb = OUT_SVG.stat().st_size / 1024
    print(f"✓ {OUT_SVG.name}: {kb:.0f} KB, {len(cps)} codepoints, elke emoji getekend, maten gelijk, OTS akkoord", file=sys.stderr)


def _ligatures(font) -> dict[tuple[str, ...], str]:
    """GSUB-ligaturen (type 4, ook via extensie 7) als {(glyph, glyph, …): ligatuur}."""
    out: dict[tuple[str, ...], str] = {}
    if "GSUB" not in font:
        return out
    for lk in font["GSUB"].table.LookupList.Lookup:
        for st in lk.SubTable:
            kind = lk.LookupType
            if kind == 7:
                st, kind = st.ExtSubTable, st.ExtensionLookupType
            if kind == 4:
                for first, ligs in st.ligatures.items():
                    for lig in ligs:
                        out[(first, *lig.Component)] = lig.LigGlyph
    return out


def build_sbix_font() -> None:
    """Dezelfde subset als sbix (Apple's eigen bitmap-formaat, waar ook Apple
    Color Emoji in zit), alleen voor iPhone/iPad. iOS 27 tekent het OT-SVG-font
    niet (lege plekken, zie style.css); sbix tekent elke iOS-versie.

    Basis is het COLRv1-font dat hierboven gebouwd is (OUT): COLR en CPAL eruit,
    opnieuw subsetten (weg met de laag-glyphs), dus precies dezelfde cmap, GSUB
    en maten als de andere twee fonts, en de flair-tekeningen passen. De
    tekeningen zijn de PNG's uit Noto's CBDT-font (SRC_CBDT, dezelfde Noto-release
    als SRC_FONT; dat wordt gecontroleerd): losse emoji op glyphnaam, de
    ZWJ-ligaturen op hun reeks (de subsetter hernoemt die). De PNG-bytes gaan er
    ongewijzigd in: Noto's PNG's zijn al palet-PNG's met zopfli (opnieuw
    persen met pngquant/zopfli scheelde 27/11 niets, kleiner schalen maakte ze
    groter), en woff2 perst PNG's niet verder.

    CoreText zet de onderkant van een sbix-plaatje niet tegen de basislijn maar
    tegen de onderkant van de omtrek van de glyph (horizontaal wél vanaf de
    oorsprong). Daarom krijgt elke emoji een rechthoek rond de inkt als omtrek
    (niet getekend: sbix-vlag bit 1 = 0) en telt originOffsetY vanaf de
    onderkant van de inkt. Zo gemeten en op een echte iPhone met iOS 27
    nagekeken door wordplay (PR #1451, scripts/emoji/cbdt-to-sbix.py)."""
    import io

    from fontTools import subset
    from fontTools.pens.ttGlyphPen import TTGlyphPen
    from fontTools.ttLib import TTFont, newTable
    from fontTools.ttLib.tables import sbixGlyph, sbixStrike
    from PIL import Image

    if not SRC_CBDT.exists():
        sys.exit(
            f"Bronfont ontbreekt: {SRC_CBDT}\n"
            "Download eenmalig (niet committen), dezelfde release als Noto-COLRv1.ttf:\n"
            "  curl -sL -o fonts/Noto-CBDT.ttf "
            "https://raw.githubusercontent.com/googlefonts/noto-emoji/v2.051/fonts/NotoColorEmoji.ttf"
        )
    src = TTFont(SRC_CBDT)
    ver = lambda f: f["name"].getDebugName(5)  # noqa: E731
    if SRC_FONT.exists() and ver(src) != ver(TTFont(SRC_FONT, lazy=True)):
        sys.exit(f"Noto-CBDT.ttf ({ver(src)}) is een andere release dan Noto-COLRv1.ttf ({ver(TTFont(SRC_FONT, lazy=True))}): de tekeningen zouden kunnen verschillen")

    font = TTFont(OUT)
    cps = set(font.getBestCmap())
    del font["COLR"], font["CPAL"]
    opts = subset.Options()
    opts.layout_features = ["*"]
    opts.hinting = False
    opts.notdef_outline = True
    opts.name_IDs = [0, 13, 14]
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=cps)
    sub.subset(font)

    # Glyph in ons font → glyph in het CBDT-font.
    cmap, src_cmap = font.getBestCmap(), src.getBestCmap()
    pair = {g: src_cmap[c] for c, g in cmap.items()}
    rev = {g: c for c, g in cmap.items()}
    src_ligs = _ligatures(src)
    for seq, lig in _ligatures(font).items():
        src_seq = tuple(src_cmap[rev[g]] for g in seq)
        if src_seq not in src_ligs:
            sys.exit(f"ligatuur {seq} bestaat niet in Noto-CBDT.ttf")
        pair[lig] = src_ligs[src_seq]

    ppem = 109                                   # Noto's enige strike (136×128 px)
    bitmaps = next(d for s, d in zip(src["CBLC"].strikes, src["CBDT"].strikeData) if s.bitmapSizeTable.ppemY == ppem)
    upem = font["head"].unitsPerEm
    scale = upem / ppem
    strike = sbixStrike.Strike(ppem=ppem, resolution=72)
    glyf = font["glyf"]
    png_bytes = 0
    for name in font.getGlyphOrder():
        bm = bitmaps.get(pair.get(name, ""))
        if bm is None:                           # .notdef, ZWJ, VS16: geen plaatje
            strike.glyphs[name] = sbixGlyph.Glyph(glyphName=name)
            continue
        bm.decompile()
        m = bm.metrics
        box = Image.open(io.BytesIO(bm.imageData)).convert("RGBA").getchannel("A").getbbox()
        if box is None:
            strike.glyphs[name] = sbixGlyph.Glyph(glyphName=name)
            continue
        x0, y0, x1, y1 = box
        pen = TTGlyphPen(None)
        l, r = round((m.BearingX + x0) * scale), round((m.BearingX + x1) * scale)
        t, b = round((m.BearingY - y0) * scale), round((m.BearingY - y1) * scale)
        pen.moveTo((l, b)); pen.lineTo((l, t)); pen.lineTo((r, t)); pen.lineTo((r, b)); pen.closePath()
        glyf[name] = pen.glyph()
        png_bytes += len(bm.imageData)
        strike.glyphs[name] = sbixGlyph.Glyph(
            glyphName=name, graphicType="png ", imageData=bm.imageData,
            originOffsetX=m.BearingX, originOffsetY=y1 - m.height,
        )
    sbix = newTable("sbix")
    sbix.version = 1
    sbix.flags = 1                               # bit 0 verplicht; bit 1 (omtrek ook tekenen) uit
    sbix.strikes = {ppem: strike}
    font["sbix"] = sbix
    font.recalcBBoxes = True
    font.flavor = "woff2"
    font.save(OUT_SBIX)

    # Controle: zelfde codepoints, breedtes en hoogtes als het COLRv1-font, en elke emoji heeft een plaatje.
    a, b = TTFont(OUT), TTFont(OUT_SBIX)
    ca, cb = a.getBestCmap(), b.getBestCmap()
    assert set(ca) == set(cb), "codepoints verschillen: %s" % sorted(set(ca) ^ set(cb))
    assert "COLR" not in b and "sbix" in b
    pics = {g for g, gl in b["sbix"].strikes[ppem].glyphs.items() if gl.graphicType == "png "}
    bare = [hex(c) for c, g in cb.items() if c not in (ZWJ, VS16) and g not in pics]
    assert not bare, "zonder plaatje: %s" % bare
    assert all(lg in pics for lg in _ligatures(b).values()), "een ligatuur zonder plaatje"
    wrong = [hex(c) for c in ca if a["hmtx"][ca[c]][0] != b["hmtx"][cb[c]][0]]
    assert not wrong, "andere breedte: %s" % wrong
    assert (a["hhea"].ascent, a["hhea"].descent, a["head"].unitsPerEm) == (b["hhea"].ascent, b["hhea"].descent, b["head"].unitsPerEm)
    kb = OUT_SBIX.stat().st_size / 1024
    print(f"✓ {OUT_SBIX.name}: {kb:.0f} KB ({len(pics)} plaatjes, samen {png_bytes / 1024:.0f} KB PNG), maten gelijk", file=sys.stderr)


def update_ranges(cps: set[int]) -> None:
    """unicode-range automatisch bijwerken tussen élk paar markers in style.css
    (de @font-face voor iOS en die voor de rest), zodat de ranges nooit uit de
    pas lopen met de gesubsette fonts. De range komt op dezelfde inspringing als
    de START-marker (beide @font-faces staan in een @supports-blok)."""
    import re
    rng = fmt_unicode_range(cps)
    pat = re.compile(r"^([ \t]*)/\* EMOJI-RANGE:START \*/\n.*?/\* EMOJI-RANGE:END \*/", re.S | re.M)
    for css_path in RANGE_FILES:
        css = css_path.read_text(encoding="utf-8")
        css, n = pat.subn(lambda m: f"{m[1]}/* EMOJI-RANGE:START */\n{m[1]}unicode-range: {rng};\n{m[1]}/* EMOJI-RANGE:END */", css)
        if n:
            css_path.write_text(css, encoding="utf-8")
            print(f"✓ {css_path.name} unicode-range bijgewerkt ({len(cps)} codepoints, {n}×)", file=sys.stderr)
        else:
            print(f"\n! markers niet gevonden in {css_path.name} — plak de range handmatig:", file=sys.stderr)
            print(f"  unicode-range: {rng};")


def main() -> int:
    if "--sbix-only" in sys.argv[1:]:
        # Alleen het sbix-font opnieuw, uit het bestaande COLRv1-font (zonder nanoemoji).
        from fontTools.ttLib import TTFont
        build_sbix_font()
        update_ranges(set(TTFont(OUT).getBestCmap()) | {VS16, ZWJ})   # zoals collect_codepoints: koppeltekens erbij
        return 0
    if not SRC_FONT.exists():
        sys.exit(
            f"Bronfont ontbreekt: {SRC_FONT}\n"
            "Download eenmalig (niet committen):\n"
            "  curl -sL -o fonts/Noto-COLRv1.ttf "
            "https://github.com/googlefonts/noto-emoji/raw/main/fonts/Noto-COLRv1.ttf"
        )
    cps = collect_codepoints()
    unicodes = ",".join(f"U+{cp:X}" for cp in sorted(cps))
    OUT.parent.mkdir(exist_ok=True)
    tmpd = tempfile.TemporaryDirectory(prefix="jaardle-emoji-src-")
    src = pruned_source(Path(tmpd.name))
    cmd = [
        "pyftsubset", str(src),
        f"--unicodes={unicodes}",
        *SUBSET_OPTS,
        "--flavor=woff2",
        f"--output-file={OUT}",
    ]
    print("→ pyftsubset (%d codepoints)…" % len(cps), file=sys.stderr)
    subprocess.run(cmd, check=True)
    kb = OUT.stat().st_size / 1024
    print(f"✓ {OUT.name}: {kb:.0f} KB, {len(cps)} codepoints", file=sys.stderr)
    build_svg_font(unicodes, cps, src)
    tmpd.cleanup()
    build_sbix_font()
    update_ranges(cps)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
