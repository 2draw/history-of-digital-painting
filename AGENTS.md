# Notes for coding agents

This repo is the encyclopedia at https://history-of-digital.2draw.net: one JSON file per app, the longer articles, and the Node
scripts that turn them into pages. There are no dependencies, no bundler, and nothing to install. Read [CONTRIBUTING.md](CONTRIBUTING.md) first: it
has the rules for facts and the fields of a record, and they apply to you too. Before you change any words or styles, read
[STYLE.md](STYLE.md).

## Files

| Path | What it is | Edit it? |
|---|---|---|
| `tools/<id>.json` | one tool or art website | yes |
| `events.json` | the milestones | yes |
| `features.json` | the 58 features and their groups | only if the pull request is about them: every record needs a rating for each |
| `wiki/articles.md`, `wiki/extra.json` | the longer articles, and their sources and photos | yes |
| `wiki/build.mjs` and the other files in `wiki/` | the encyclopedia: how its pages are made, look, and work | yes |
| `wiki/search/engine.wasm` | the search, built by `wiki/search/build.sh` from `src/` | never by hand |
| `draw.mjs`, `browser.mjs` | draw the timeline in a hidden Chrome | yes |
| `index.html` | the site's first version, one long page. The encyclopedia uses its map, colors, and introduction | yes |
| `build.js`, `check.js`, `serve.js`, `pages.js` | the scripts | yes |
| `extra.js`, `changelog.md` | the feedback and changelog pages | yes |
| `menu.js`, `menu.css` | the menu of sections that stays in view | yes |
| `data.json` | every record in one file, written by `build.js` | never by hand |
| `PICTURES.md`, `pictures.txt`, `thumbs/`, `fonts/` | made by scripts that aren't in this repo | no |
| `signals.mjs`, `releases.mjs` | refresh popularity counts and last releases | don't run them: they expect a folder this repo doesn't have |

## Build and check

```bash
node build.js              # checks the records, writes data.json and preview.html
node wiki/build.mjs dist   # builds the encyclopedia, fails on a dead link, a missing picture, or a bad footnote
node check.js              # opens the first version in a hidden Chrome, fails on any error
node serve.js              # the encyclopedia at http://localhost:8080; `node serve.js first` shows the first version
```

- The timeline's drawing comes from the live site unless `playwright-core` is installed (`npm install --no-save playwright-core`).
  Install it to see a change to the map or to an app's dates or connections there. Don't commit a `package.json`.
- Run `node build.js` after every change to the data or `index.html`: the other two read its output.
- `build.js` prints problems but still exits 0. Read what it prints. A good run ends with only the counts.
- `check.js` looks for Chrome where a Mac keeps it. Elsewhere, set `CHROME` to its path.
- Some counts, years, and names are typed into `index.html` in `data-live` elements so they show before the data loads. When
  `check.js` says one is out of date, run `node check.js --write`, then build and check again. Don't edit them by hand.
- Missing pictures are normal. This repo leaves out the ones that aren't ours to share, and `serve.js` gets them from the live
  site.
- `pages.js` needs every picture, so it doesn't run here.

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
node build.js && node wiki/build.mjs dist && node check.js
git add -A && git commit -m "PaintBBS: correct the release year"
git push -u origin HEAD
gh pr create --repo 2draw/history-of-digital-painting
```

- One subject per pull request. Commit the `data.json` that `build.js` wrote along with your change.
- In the description, say what changed and why, link the page behind each new fact, and note anything you couldn't check. For a
  change to the page, add a screenshot.
- Say that an agent helped. That's welcome here, since this project was vibe-coded too.
- Get your user's go-ahead before you open a pull request, an issue, or a comment in their name.
- This repo is a copy of the site's data, articles, and code. Accepted changes go into the originals and show up here at the next publish, so a
  pull request may be closed rather than merged even though its change went in.
