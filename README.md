# Concert Companion (demo)

## 1. What it is

Concert Companion is a mobile-first web app for one classical concert: the UC Berkeley Philharmonia Orchestra at Hertz Hall, 5 December 2026.

- Two languages: English and Spanish (EN/ES).
- Three content levels: New, Curious and Nerd.
- A live "Now playing" tracker follows the concert on a schedule timeline.
- A Demo / replay mode replays the concert on a compressed timeline.

It is a demo. The app is one self-contained HTML file. There is no backend.

## 2. Files

| Path | What it is |
|---|---|
| [`app/index.html`](app/index.html) | The app. |
| [`index.html`](index.html) | Small redirect from the repo root to `app/`. |
| [`docs/`](docs/) | [Decision log](docs/decisions.md) and [project status](docs/status.md). |
| [`qa/`](qa/) | QA script and reports. |
| [`mockups/`](mockups/) | Design mockups. |
| [`Concert_Companion.html`](Concert_Companion.html) | The v10 original. Reference only, not the app. |

## 3. Run locally

No install and no build.

1. Download or clone this repo.
2. Double-click `app/index.html`. It opens in your browser from `file://`.

Optional, with a local web server:

```sh
cd app
python3 -m http.server
```

Then open `http://localhost:8000`.

## 4. Set the start time

**Default.** The start time is in the data block `TL` in `app/index.html`:

```js
const TL = {
  date: "2026-12-05",   // local date of the concert
  start: "19:25",       // step 1 (Settle in, 5 min) starts; the concert starts at 19:30
  // ...step durations in minutes
};
```

To change the concert, edit only `TL`.

**URL.** Add a `start` parameter to the URL:

- `?start=HH:MM` (24 h) sets the start to that time today, in the phone's local time.
- `?start=YYYY-MM-DDTHH:MM` sets the date and the time.
- Example: `…/app/index.html?start=19:30`

**States.** The tracker shows one of these states:

- **Live**: the time is inside the concert window.
- **Offline / manual**: before the start, after the end, or with no start time.
- **Manual**: after you tap Back, Next or a step in the step grid. Tap "Back to live" to return to Live.
- **Demo**: while the replay runs.

**Known limit.** The timeline follows the schedule, not the real performance. It can drift. This is accepted for a demo.

**See live behaviour at any time.** Open Now playing and use Demo / replay. Speeds: 1×, 30× (default) and 60×.

## 5. Deploy to GitHub Pages

Do this only after the owner approves publishing. This README does not mean the app is deployed.

1. In the repo, open **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Set the branch to `main` and the folder to `/ (root)`.
4. Click **Save**.

After GitHub builds the site:

- The app is at `https://<owner>.github.io/concert-companion-demo/app/`.
- The root URL `https://<owner>.github.io/concert-companion-demo/` also works. The root `index.html` redirects to `app/` (PM approved).

GitHub Pages is free for public repos.

## 6. QA

Reports:

- [`qa/qa-mvp-01.md`](qa/qa-mvp-01.md): automated QA report (P3-02).
- [`qa/manual-phone-checklist.md`](qa/manual-phone-checklist.md): manual checklist for real phones.

Run the automated script with Node and Playwright. Playwright is a test-only dev tool. It is not part of the app.

```sh
npm i -D playwright
node qa/qa-mvp.mjs
```

**Path edit needed first.** [`qa/qa-mvp.mjs`](qa/qa-mvp.mjs) contains absolute paths from the original QA machine:

- `ROOT = '/workspace/concert-companion'` (line 7).
- `/workspace/cc-qa/mvp` for `results.json` (line 671).

Change these paths to your local copy of the repo before you run the script. The script also writes screenshots to `app/shots/` and a report to `docs/qa-mvp-01.md`. Do not commit `app/shots/`.

## 7. No secrets

This repo is public. Do not put API keys, tokens or passwords in any file. The app does not need any.
