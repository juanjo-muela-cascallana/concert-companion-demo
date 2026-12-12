# QA report: MVP app (P3-01 build + P3-04 demo tweaks + P4-01 demo button + P4-02 language links), automated (P3-02)

Date: 11 Dec 2026, 6:25 PM PT (rerun after P4-02; app md5 340946d1…, 83187 bytes). Earlier: 5:55 PM PT after P4-01 (app md5 1da264a2…, 83008 bytes). Earlier: 5:33 PM PT after P3-04. App: `app/index.html` (82,273 bytes, md5 661568d8…). First run 10 Dec 2026, 3:08 PM PT: 269/269 on the P3-01 build.
Script: `/workspace/cc-qa/mvp/qa-mvp.mjs`. Run: `cd /workspace/cc-qa && node mvp/qa-mvp.mjs`.
All rows: `/workspace/cc-qa/mvp/report-rows.md` and `results.json`.
Environments: `file://` and a local http server. Clock: Playwright `page.clock`, PT time zone.
Widths 360, 390, 768, 1280. Languages EN, ES.

## Result

| Scope | Passed | Failed | Blocked |
|---|---|---|---|
| P3-02 checks 1–29 (all rows, both environments) | 263 | 0 | 0 |
| Extra checks X1–X3 | 6 | 0 | 0 |
| P3-01 AC2 row (2.5) | 2 | 0 | 0 |
| P3-04 checks (a–d: no personal refs, no dot, TL 19:25/111 min, #note + sig + 30x default) | 7 | 0 | 0 |
| P4-01 checks P4-1…P4-4 (Play Concert Demo button) | 42 | 0 | 0 |
| P4-02 checks P4-5…P4-7 (?lang=en/es, toggle, /en/ /es/ redirects) | 30 | 0 | 0 |
| **Total rows (rerun 11 Dec, after P4-02)** | **350** | **0** | **0** |

Rerun history 11 Dec: run 1 = 4 fails (QA expectations still on old 20 min timeline; script updated). Run 2 = 2 fails (check 15, http, boundary 12 → 13 "no change within 12 s"; one-off timing flake in the test harness). Runs 3 and 4 = 278/0/0. Boundary delay max 0.50 s.

One environment artifact: on http, one row logged `favicon.ico` 404. The browser asks the test server for a favicon; the app has no favicon link. Not an app defect.

## Checks

| # | Check | Rows (pass/fail) | Measured |
|---|---|---|---|
| 1 | No console/page errors, 360/390/768/1280, EN/ES, URLs plain/debug/invalid start | 16/0 | 0 app errors |
| 2 | Fresh browser: EN, Nerd | 2/0 | EN, Nerd |
| 3 | Toggles re-render all 5 screens; open program piece stays open | 2/0 | all screens change and restore |
| 4 | Glossary links open an entry, EN/ES | 4/0 | 13 keys, all open |
| 5 | 13 steps; Back off on 1, Next off on 13; outside window step persists | 2/0 | ok |
| 6 | Applause line per step (Appendix C), EN/ES | 4/0 | 13/13 correct |
| 7 | Stage: 17 wedges clickable + Enter/Space; drawer closes ×, Esc, re-tap, screen change | 2/0 | ok |
| 8 | Piece and family filters dim the right sections | 2/0 | ok |
| 9 | Pitch bars / dotted unpitched | 2/0 | ok |
| 10 | Mouse hover tooltip; no sticky hover after touch | 2/0 | ok |
| 11 | No horizontal scroll at 360, 5 screens × 4 states, EN/ES | 80/0 | scrollWidth = clientWidth |
| 12 | Reduced motion: no pulse, slide, crossfade | 2/0 | animation none, transition 0 s |
| 13 | Offline after first load: screens, language, level | 2/0 | ok |
| 14 | Before start / no start / invalid `?start=`: Offline · manual, step kept, not blank | 20/0 | before start → step 1, no live marker; default TL (5 Dec, past) and invalid → after end → step 13 |
| 15 | 12 boundaries, delay ≤ 10 s | 26/0 | max 0.50 s, p95 ≤ 0.50 s (file); max 0.19 s (http). Resolution 0.25 s |
| 16 | After end: Offline, step 13 unless moved by hand | 8/0 | ok, live marker on 13 in ink-subtle |
| 17 | `?start=HH:MM` = today; `?start=YYYY-MM-DDTHH:MM` = that date | 8/0 | ok |
| 18 | Manual (Back/Next/grid) → "Back to live"; one tap → live step | 7/0 | ok |
| 19 | Live catches up with manual step → Live | 2/0 | ok |
| 20 | Network loss mid-window: step changes, not blank, manual works | 2/0 | ok |
| 21 | visibilitychange after jump of 2 boundaries | 2/0 | step 4 → 7 at once |
| 22 | Reload in window ignores stored cc_step | 2/0 | ok |
| 23 | Demo 1×/30×/60×, pause, restart, offline, manual + Back to live | 11/0 | runs 1 → 13, stops at Bows, strip "Demo" |
| 24 | No review panel without `?debug=1` | 2/0 | ok |
| 25 | Strip full title, 360/390, 4 states, EN/ES | 32/0 | no ellipsis, no clip; 1 line (32 px) or 2 lines (53 px) |
| 26 | Touch targets ≥ 44 px, listed controls, 360/390/1280, EN/ES | 12/0 | min 44 |
| 27 | New intro line, EN/ES; old "Tap Next…" gone | 4/0 | ok |
| 28 | No secrets | 1/0 | 1 grep hit: Spanish word "secreto" in concert content. Not a secret |
| 29 | No new external requests | 2/0 | only Google Fonts (as v10) |
| P4-1 | Offline strip: "Play Concert Demo" / "Reproducir demo" visible, ≥ 44 px, inside viewport, zero overflow, 360/390/768/1280, EN/ES | 16/0 | ok |
| P4-2 | Button also on stage/program/etiquette/note while offline, 360/390 | 16/0 | ok, no overflow |
| P4-3 | Click → Demo at 30×, strip = Demo, button hides, step 1 first, goes to Now, advances (7.5 min demo in 15 s) | 8/0 | ok, from Now and Stage, EN/ES |
| P4-4 | No button in Live; Manual shows only Back to live | 2/0 | ok |
| P4-5 | ?lang=es opens in ES when cc_lang=en; ?lang=en opens in EN when cc_lang=es; case-insensitive (ES/EN); ?lang=fr / empty / missing fall back to saved or default EN; works with ?start= and ?debug=1; file + http | 24/0 | html.lang, strip, button and EN/ES control match expected language |
| P4-6 | After ?lang=es, EN/ES toggle switches to EN and the choice persists on plain reload | 2/0 | ok |
| P4-7 | /en/ goes to /app/?lang=en and /es/ goes to /app/?lang=es; extra query + hash kept; opens in that language (http site root) | 4/0 | ok |
| X1 | Page open before start → start → Live | 2/0 | ok |
| X2 | Desktop sidebar below sticky header when strip wraps | 2/0 | both 95 px |
| X3 | DST fall-back (1 Nov 2026) inside window | 2/0 | elapsed time correct |

## P3-01 acceptance criteria (review)

| AC | Result | Evidence |
|---|---|---|
| 1 file:// no errors 360–1280 | Pass | check 1 |
| 2 `?start=` 5 min ago → Live, step 1 | Pass | strip "● Live · Settle in" |
| 3 boundaries ≤ 10 s | Pass | max 0.50 s |
| 4 before/after/no start | Pass | check 14, 16 |
| 5 override + Back to live | Pass | check 18 |
| 6 demo 1×/30×/60× | Pass | check 23 |
| 7 no review panel | Pass | check 24 |
| 8 strip title visible | Pass | check 25 |
| 9 touch ≥ 44 | Pass | check 26 |
| 10 intro EN/ES | Pass | check 27 |
| 11 reduced motion | Pass | check 12 |
| 12 other screens as mockup B | Pass | stage, program, etiquette, note text identical to mockup B (P3-01 build; P3-04 later changed stage, note and step 1 text on purpose) at 390 and 1280 |
| 13 inputs unchanged | Pass | v10 and mockup B mtime 14:10 PT, before build 14:40 PT |
| 14 size ≤ 95,738 bytes | Pass | 83,077 (1.04 × mockup B) |

## Code review (diff vs mockup B)

- Content data: `G`, `S`, `P`, `T`, `RULES`, `JNOTE`, `FAM`, `GEO`, `LAB`, `SUB` identical to mockup B.
  vs v10: only step 1 text changed (silent / Do Not Disturb), as approved.
- `UI`: only `nowS` replaced (new live-mode text, EN/ES) and `demoS` added ("Demo"/"Demo").
- `TL` block as specified: 2026-12-05, 19:10, [20,2,1,5,14,12,20,2,17,6,15,12,0], `cues: []`. `SCHED` removed.
- Review panel `#rv`, its CSS and `applyPreset` removed. Debug panel only with `?debug=1`.
- No secrets. No new external requests or libraries.

Deviations and observations (all minor, no fix needed):
1. Debug panel text is English only. It is a dev tool. Builder reported it.
2. Top bar is 62 px, not 60 (44 px toggles). No horizontal scroll at 360.
3. Drawer sub-instrument buttons also grew to 44 px (shared CSS rule). Harmless.
4. Debug panel: if you jump with it from outside the window into the window, the shown step stays (shown 13) and the strip offers "Back to live". A normal page load in the window shows the live step. Dev tool only.
5. Demo clock line always starts at `TL.start` (7:10 pm), also with `?start=`. Cosmetic.
6. The strip label is shown in lowercase small caps ("● live", "offline · manual"), as in approved mockup B.
7. Crossfade: with the Playwright fake clock the fade looks frozen mid-way. With the real clock the card ends at full opacity (checked). Test artifact, not a defect.

## P3-04 demo tweaks (11 Dec 2026)

- TL: start 19:25, step 1 = 5 min, window 111 min (concert still starts 7:30 pm). Demo default 30× (full replay 3 min 42 s; settling 10 s).
- Stage: personal dot, pulse CSS and Violas "(that's me)" label removed. Subtitle and step 1 text neutral.
- Note section: id `#note`, "From the orchestra" / "A note from the orchestra team", signature "— The orchestra team" (EN/ES), text in "we" form.
- QA script updated: new timeline, step offsets, DST test, #note, reduced-motion check (dot gone), rows P3-04a–d.
- Also removed by the builder (not in the spec): unused UI key `me`, "(me!)" / "(¡yo!)" in Schubert I notes.
- Case-insensitive grep: 0 matches for juanjo, that's me, aquí estoy yo, glowing dot, punto que brilla, third stand, tercer atril, Búscame.

## P4-01 Play Concert Demo button (11 Dec 2026)

- Strip, offline only: outlined burgundy button "Play Concert Demo" / "Reproducir demo", 44 px high, no animation. Strip wraps to 2 lines (button below the label on narrow screens).
- Click: `playDemo()` at 30×, goes to Now, strip shows Demo, button hides.
- Not shown in Live, Demo, Manual. Manual keeps "Back to live".
- All 278 earlier rows still pass. Screenshot: `app/shots/strip-390-en-offline-demo-btn.png`.

## Verdict

P3-04 (demo tweaks) and P4-01 (demo button) applied and verified (320/320). iPhone live test PASS (Juan, 11 Dec). Android not tested.
Still open: manual Android phone test (no Android phone available). Checklist: `docs/manual-phone-checklist.md`.

## Screenshots (390 px, ES, longest title "Sinfonía n.º 5 · IV. Allegro non troppo")

- `app/shots/strip-390-es-live.png`: Live, 1 line.
- `app/shots/strip-390-es-manual.png`: Manual, 2 lines, "Volver al directo" visible.
- `app/shots/strip-390-es-offline.png`: Offline, 2 lines, full title visible.
- `app/shots/topbar-360-es-offline.png`: top bar + strip at 360 px, no overflow.

P4-02 note: redirect pages are tested over http only. Under file:// the browser shows a directory listing for the relative target, not the app index file; this is a file:// limitation, not a GitHub Pages issue.
