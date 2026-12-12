# Concert Companion — status

_Updated 10 Dec 2026, 10:55 AM PT

## Where we are
- Phase 0: kickoff APPROVED 9 Dec.
- Phase 1 (Design): IN PROGRESS. Task P1-01 (clickable mockups, 2 live-tracker variants A/B) sent to TRIAGE -> Juan's CLI. Output: ~/Documents/Concert Companion/mockups/.

## Known facts
- Source of truth: squad-brief.md. v10 HTML copied to source/Concert_Companion.html (original on Mac, ~/Documents/Concert Companion, also local working folder).
- Demo only, no real concert planned. Repo: Juan's personal GitHub (name needs approval).
- Step 1 airplane-mode wording replaced (approved by Juan).
- Reports: hourly sitrep, English, military style, short.
- Proposed latency target (to confirm in Phase 2): live step reaches phones in <= 5 s (p95).

## Next
- Review P1-01 output, then design review memo (variant A vs B, demo controls placement) to Juan.


## 10 Dec 10:40 PT
- P1-01 build done 9 Dec 12:28 (claude -p direct, TRIAGE bypassed). Output: mockups/live-A.html, live-B.html, README.md. Code-read only by builder.
- Now: browser QA vs P1-01 acceptance + screenshots. Next: design review memo A vs B.
- Open: intro line "Tap Next as the evening moves on" contradicts live tracker; fix in later task.

## 10 Dec 10:55 PT
- Browser QA done (headless Chrome, box): A and B pass all P1-01 checks except touch targets; sub-44 px controls are inherited from v10 (top-bar toggles 32 px, step grid 34 px, glossary words, stage filters). New controls all >= 44 px. Safari not tested.
- Design review memo sent to Juan. Waiting: Phase 1 gate (variant choice + approval).

## 10 Dec 12:00 PT
- Juan picked C Hybrid. Phase 1 gate held: awaiting his change list, then mockup revision.
- 12:01 Juan switched to B Status strip. Still awaiting his change list.

## 10 Dec 12:02 PT
- PHASE 1 APPROVED (variant B). PHASE 2 Architecture started: round 1 memo = live-sync options + granularity.
- 12:06 Arch round 1 memo (live-sync + granularity) sent to Juan; awaiting decision. File: docs/arch-round1-live-sync.md
- 13:43 Arch round 1 decided: timeline only, 13 steps, <=10 s. Round 2 (repo structure, repo name, CLI plan, cost) sent.

## 10 Dec 13:46 PT
- PHASE 2 APPROVED. PHASE 3 MVP started. Repo concert-companion-demo (public) to create. TRIAGE fix requested. MVP spec in progress.

## 10 Dec 1:49 PM PT
- Phase 3: MVP task specs written (specs only, no code): docs/tasks/P3-01-mvp-app.md (app), P3-02-qa.md (automated QA + phone checklist), P3-03-readme.md.
- Routine details logged in decisions.md: TL start 2026-12-05 19:10, Offline/manual definition, load-in-window rule.
- Next: route P3-01 through TRIAGE (Juan: fix TRIAGE first).
- 13:50 TRIAGE dispatch confirmed: ~/.triage/dispatch.sh --bg <json>; results ~/.triage/tasks/<id>/ (status.json state done|failed). claude edits OK, chatgpt/cursor read-only, gemini off. gh 2.106.1 installed on Mac; awaiting Juan gh auth login.
- 13:52 Repo created (public, empty). gh + claude logins done by Juan.
- 13:54 P3-01 build done (claude via TRIAGE): app/index.html. Builder did not run browser tests. 2 h 46 min late in review.
- 14:42 QA + code review started on box.
- 15:09 MVP QA PASS: 269/269 automated rows, 0 fails. Phone tests (iOS+Android) pending. Next: P3-03 README via TRIAGE, push to repo, deploy approval request.
- 15:15 README done (P3-03). Pushed 9e7d92b to main. Awaiting Juan deploy approval (GitHub Pages) + phone tests.
- 15:16 Pages enabled (main /). First build was running; verify command aborted from Mac. URL 404 at 15:16 (build pending).
- 15:27 Pages LIVE: root + /app/ 200. Next: Juan iPhone test, then Phase 3 gate memo.
- 17:13 Juan iPhone test PASS (0 bugs). Requested assessment of 3 demo changes (5 min settling + 30x default, remove stage dot, orchestra team note).

## 11 Dec 5:36 PM PT
- P3-04 demo tweaks DONE (TRIAGE claude, 63 s): 5 min settling (TL 19:25, 111 min), demo default 30x, stage dot removed, note = orchestra team (#note).
- Automated QA rerun: 278/278 PASS (run 2 had one http timing flake, runs 3-4 clean). Report: docs/qa-mvp-01.md.
- Next: push to main, verify Pages, then Phase 3 gate memo (Android gap open).
- 17:35 P3-04 demo tweaks live (commit 18d1554). Automated QA 278/278 PASS. Phase 3 gate memo + survey sent to Juan.
- 17:40 Phase 3 CLOSED (approved by Juan; Android = Option 1 iOS + Chromium emulation). Phase 4 (Iterate) STARTED. Awaiting Round 1 feedback.

## 11 Dec 5:58 PM PT
- Phase 4 R1 DONE: P4-01 Play Concert Demo button in Offline strip (TRIAGE claude, 36 s). Automated QA 320/320 PASS (278 old + 42 new). Screenshot app/shots/strip-390-en-offline-demo-btn.png.
- Next: push to main, verify Pages, report to Juan.

## 11 Dec 6:25 PM PT
- Phase 4 R2: P4-02 language links built (TRIAGE claude). ?lang=en|es + /en/ /es/ redirects. Automated QA 350/350 PASS (320 old + 30 new).
- Next: push to main, verify Pages /en/ /es/ /app/, send Juan the two links.
