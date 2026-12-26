# A History of Digital Painting

The programs, applets, and websites people have drawn with, from SuperPaint in 1973 to today: when each one ran, what it
grew from, how many people it reached, and what it can do.

**See it at [history-of-digital.2draw.net](https://history-of-digital.2draw.net).** This repo holds its data, and the code of
its first version, one long page. The code of the encyclopedia that replaced that page is not here yet.

**This was vibe-coded with Opus 5.6.** It did the research and wrote the code and most of the text, guided by a human who wrote
some of it too. There are surely mistakes, so corrections are very welcome: open an issue or a pull request
([how to contribute](CONTRIBUTING.md), and [AGENTS.md](AGENTS.md) for coding agents), email marcello@2draw.net, or tweet @marcello3d.

## The data

- `data.json`: everything in one file, made by `node build.js`. Don't edit it by hand.
- `tools/<id>.json`: one tool or art website each: dates, maker, lineage, story, reach, sources, and features rated yes,
  partial, no, or unknown.
- `events.json`: the milestones.
- `features.json`: the features and their groups.

Footnotes: `[^n]` in a story, and the numbers in `cites` and `src`, point at entry n (from 1) of that record's `sources`.
A rating without a footnote is our own reading. A line between two tools needs a public page that states the influence.

## The page

You need Node, and Chrome for the check. There is nothing to install.

```bash
node build.js   # checks every record, writes data.json and preview.html
node check.js   # opens the page in a hidden Chrome and looks for errors
node serve.js   # shows it at http://localhost:8080
```

- `index.html`: the whole page, as it was before the encyclopedia.
- `pages.js`: wrote that version's plain page for every tool. It is here to read; it needs the full set of pictures.
- `menu.js`, `menu.css`: the menu of sections that stays in view on each tool’s page.
- `signals.mjs` and `releases.mjs`: refresh popularity counts and last releases.

This repo is a copy, updated when the site is. Accepted changes are made in the original first, then
appear here.

## Licenses

- **Code: [MIT](LICENSE).** The scripts, and the markup, styles, and script in `index.html`.
- **Data and writing: [CC BY 4.0](LICENSE-DATA).** `data.json`, `tools/`, `events.json`, `features.json`, and the text on the
  page. Credit "A History of Digital Painting, 2draw.net" with a link to https://history-of-digital.2draw.net.
- **Pictures: each has its own terms, in [PICTURES.md](PICTURES.md).** This repo has only screenshots we took ourselves and
  ones their makers license openly. The site shows others, with credit, to identify the tools; they belong to their makers
  and are not in this repo.
- **Fonts:** their own open license, in `fonts/LICENSE.txt`.

Product names and logos belong to their owners.
