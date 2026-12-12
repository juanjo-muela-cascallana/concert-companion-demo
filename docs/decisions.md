# Concert Companion — decision log

Decisions approved by Juan and routine decisions made by the PM.

| Date | Decision | Made by | Notes |
|---|---|---|---|
| — | Repo will be public | Juan (brief §4) | No secrets in repo. |
| — | Default hosting: GitHub Pages for static parts | Juan (brief §6) | Other hosting only for what Pages cannot serve. |
| 9 Dec 2026 | Kickoff approved; hourly English sitreps | Juan | |
| 9 Dec 2026 | Step 1 text: drop airplane mode, recommend silent/DND | Juan | Live needs connection. |
| 9 Dec 2026 | Repo under Juan's personal GitHub | Juan | Name still needs approval. |
| 9 Dec 2026 | Mockups = v10 copy + live layer; 2 variants (quiet tag vs status strip) | PM | Other screens reviewed as-is. |
| 2026-12-10 | Raise inherited v10 controls (top-bar toggles, step grid, stage filters) to >= 44 px touch targets in MVP | Concert PM | Found in P1-01 QA; glossary inline words exempt (inline text) |
| 2026-12-10 | Rewrite intro line "Tap Next as the evening moves on" for live mode in MVP | Concert PM | Contradicts live tracker |
| 2026-12-10 | Live indicator: C Hybrid (quiet tag on Now playing + top-bar warning dot on other screens in Manual/Offline only) | Juan | Phase 1 not yet approved; Juan has changes pending |
| 2026-12-10 | Live indicator changed C -> B Status strip (32 px strip under top bar, every screen) | Juan | Supersedes C same day. Fix B offline title truncation at 390 px |
| 2026-12-10 | Phase 1 approved, variant B. B offline-title truncation fix deferred to MVP | Juan | Phase 2 started |
| 2026-12-10 | Live sync: timeline only, client-side, no server, no account, $0 | Juan | Arch round 1. Accepted risk: drift vs real concert (demo only, no real concert) |
| 2026-12-10 | Granularity: 13 steps (Appendix C) only | Juan | Data model keeps room for cues later |
| 2026-12-10 | Latency target: <= 10 s p95 | Juan | Supersedes 5 s proposal. Under timeline-only, measured as step-change accuracy vs schedule on 2 phones |
| 2026-12-10 | Timeline anchor: start time + per-step durations in a data block in the HTML; URL param ?start=HH:MM overrides; clock = phone clock | Concert PM | Routine detail; no server |
| 2026-12-10 | Structure: single self-contained HTML file | Juan | Keeps v1 shape; offline after first load |
| 2026-12-10 | Repo: public `concert-companion-demo` on Juan's personal GitHub | Juan | |
| 2026-12-10 | Build route: fix TRIAGE first, then route MVP tasks through it | Juan | |
| 2026-12-10 | Phase 2 approved; Phase 3 MVP started | Juan | |
| 2026-12-10 | Timeline start: `TL` data block has date "2026-12-05" + start "19:10" (step 1 Settle in; concert 7:30 pm). `?start=HH:MM` = that time today (phone local date); `?start=YYYY-MM-DDTHH:MM` = that date | Concert PM | P3-01. Mockup B replay values, 126 min |
| 2026-12-10 | Offline/manual = before start, at/after end (Bows), or no valid start. Network state not used (no server). After end: step 13 kept | Concert PM | P3-01. Label "Offline / Sin conexión" kept from mockup B |
| 2026-12-10 | On load in window: show live step (ignore stored cc_step). Outside window: restore cc_step | Concert PM | P3-01. Resolves cc_step persistence vs live following |
| 2026-12-10 | Demo state lasts from Play until reload (paused included). New intro line nowS EN/ES written in P3-01 | Concert PM | P3-01 |
| 2026-12-10 | MVP task specs written: docs/tasks/P3-01-mvp-app.md, P3-02-qa.md, P3-03-readme.md | Concert PM | Specs only, no code |
| 2026-12-10 | Repo created: github.com/juanjo-muela-cascallana/concert-companion-demo (public, empty) via gh CLI on Mac | Concert PM | Approved by Juan; gh 2.106.1 in ~/.local/bin |
| 2026-12-10 | Root index.html redirects to app/ so Pages root URL works | Concert PM | Static file, no library |
| 2026-12-10 | MVP automated QA: 269/269 rows pass (29 checks, file:// + http). Step timing within 0.5 s. Phone tests pending | Concert PM | docs/qa-mvp-01.md |
| 2026-12-10 | Repo contents: app, docs, qa, mockups, README, root redirect, v10 ref. Excluded: tasks/, logs/, product spec md, app/shots | Concert PM | Pushed 9e7d92b to main |
| 2026-12-10 | Deploy approved: GitHub Pages main / root. Live tests on iPhone only (no Android available) | Juan | Done criterion "2 phones iOS+Android" cannot be fully met; flag at Phase 3 gate |
| 2026-12-10 | GitHub Pages live: root + /app/ return 200 (15:27 PT) | Concert PM | Deploy approved by Juan 15:14 |
| 2026-12-11 | iPhone live test PASS (0 bugs) | Juan | Phase 3 live test, iOS |
| 2026-12-11 | Demo tweaks approved (Option 1, before Phase 3 gate): settling 5 min (TL.start 19:25, window 111 min), demo default speed 30x, stage personal dot removed, note rewritten as "orchestra team" (id #note) | Juan | Task P3-04. Timeline schedule only; musical program unchanged
| 2026-12-11 | P3-04 built (claude via TRIAGE, 63 s) and QA 278/278 PASS. Builder also removed unused UI key "me" and "(me!)" notes in Schubert I | Concert PM | QA script updated for 19:25 / 111 min timeline, #note, 30x default
| 2026-12-11 | Phase 3 gate approved; Android gap resolved via Option 1 (iOS device + Playwright Chromium emulation); start Phase 4 (Iterate) | Juan | Commit 18d1554, QA 278/278 PASS |

| 2026-12-11 | Phase 4 Round 1: "Play Concert Demo" button in the Offline status strip (EN "Play Concert Demo", ES "Reproducir demo"). Click = playDemo() at 30× and go to Now. Hidden in Live, Demo, Manual | Juan | Task P4-01 (claude via TRIAGE, 36 s). Button shown on every screen while offline; strip wraps to 2 lines. QA 320/320 PASS |
| 2026-12-11 | Phase 4 Round 2: language links. ?lang=en / ?lang=es (any case) set the initial language and always win over saved cc_lang; invalid or missing keeps saved/default. Short static redirects /en/ to ../app/?lang=en, /es/ to ../app/?lang=es (keep extra query + hash). URL language is not written to localStorage on load | Juan | Task P4-02. Juan asked for the two links ("Please return me the two links.") |
