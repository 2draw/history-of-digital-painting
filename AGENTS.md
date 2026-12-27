# Notes for coding agents

This repo is the site at https://history-of-digital.2draw.net: one JSON file per app, the longer articles, and the Node scripts that
turn them into pages. There are no dependencies, no bundler, and nothing to install.

- Read [CONTRIBUTING.md](CONTRIBUTING.md) first: its rules for facts and the fields of a record apply to you too.
- Before you change any words or styles, read [STYLE.md](STYLE.md). When Marcello corrects wording or a design, fix it everywhere it
  happens, and add the rule there if it's missing.
- Before you add or change a record, read [RESEARCH-BRIEF.md](RESEARCH-BRIEF.md).

## Files

| Path | What it is |
|---|---|
| `apps/<id>.json` | one app or art website |
| `articles/*.md`, `articles/sources.json` | the longer articles, and their sources and photos |
| `data/milestones.json` | the milestones |
| `data/features.json` | the features and their groups. Every record needs a rating for each, so change it only on purpose |
| `data/words.json`, `data/manual-edits.json` | Marcello's own words, and a list of what was written by hand |
| `data/schema.json` | what a record may hold |
| `data/pictures.json`, `PICTURES.md` | every picture, and the ones in git. Written by `node scripts/pictures.mjs list` |
| `site/build.mjs` | makes the site: read this first, then `site/lib/` (shared parts) and `site/pages/` (one file for each kind of page) |
| `site/styles/`, `site/scripts/` | the look of the pages, and what runs in them |
| `site/timeline/` | the timeline: `draw.js` lays it out, `view.js` moves and filters it |
| `site/search/` | the search, in Rust. `build.sh` makes `engine.wasm` |
| `site/worker.js` | leads old addresses to new ones, on Cloudflare |
| `test/` | the tests: one file for each part, run by `run.mjs` |
| `changelog.md` | what a visitor would notice, day by day |

## Build and check

```bash
npm run dev               # http://localhost:8080, built again on every save
npm run build             # dist/; stops on a wrong record, a dead link, a missing picture, or a bad footnote
npm test                  # builds, then runs the tests that your change can reach
node test/run.mjs --all   # every test
```

- The tests need Chrome, and `playwright-core` with its WebKit for Safari's engine. If your computer has neither, say so in the pull
  request.
- Missing pictures are normal. Git leaves out the ones that aren't ours to share, and the build works without them.
  `node scripts/pictures.mjs pull` gets them from the live site. Don't add them with `git add -f`.
- `scripts/signals.mjs`, `releases.mjs`, and `size.mjs` refresh popularity counts, last releases, and makers. Run them only when the
  task is about those.
- GitHub runs every test on each pushed branch and pull request (`.github/workflows/test.yml`), in about two minutes.
- Only Marcello can publish: `bash scripts/publish.sh "What changed"`, on `main`. It waits for GitHub's tests, or runs them here with
  `LOCAL=1` or when a private picture is new.

## Working on the data

- Keep the JSON format: one-space indent, and a newline at the end if the file has one. Don't reorder keys or reformat records
  you aren't changing.
- Add new sources to the **end** of a record's `sources`. Footnotes point at a source by its position, so inserting or removing one
  in the middle silently breaks the rest.
- Never invent a date, a number, a quote, or a source. Open each page and check that it says what you're citing it for. If you
  can't open it, leave the fact out and say so in the pull request.
- Use `unknown` for a feature you couldn't confirm.
- Fields under `manualEdits` name text that a person wrote by hand. Fix a mistake in it if that's the task, but don't reword it.

## Working on the page

- It is plain HTML, CSS, and JavaScript. Keep it that way: no frameworks, packages, or bundlers.
- Check it at 375 px and 1280 px wide, in light and dark.
- Keep text at 12 px or larger, touch targets at 44 px or larger, and contrast at 4.5 to 1 or better.
- The note under the title, the line by Marcello, and the introduction are Marcello's own words. Don't reword them.
- Text from a record goes through `esc()` before it becomes HTML.
- Write in plain American English, with the Oxford comma. Put a translation next to anything in Japanese.

## Make a pull request

```bash
gh repo fork 2draw/history-of-digital-painting --clone
cd history-of-digital-painting
git switch -c fix-paintbbs-date
# make the change
npm test
git add -A && git commit -m "PaintBBS: correct the release year"
git push -u origin HEAD
gh pr create --repo 2draw/history-of-digital-painting
```

- One subject per pull request.
- In the description, say what changed and why, link the page behind each new fact, and note anything you couldn't check. For a
  change to the page, add a screenshot.
- Say that an agent helped. That's welcome here, since this project was vibe-coded too.
- Get your user's go-ahead before you open a pull request, an issue, or a comment in their name.
