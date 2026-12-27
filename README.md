# A History of Digital Painting

The programs, applets, and websites people have drawn with, from SuperPaint in 1973 to today: when each one ran, what it
grew from, how many people it reached, and what it can do.

**See it at [history-of-digital.2draw.net](https://history-of-digital.2draw.net).** This repo holds the whole encyclopedia: its
articles, its data, and the code that builds it.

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

## Build the site

You need Node 22 or newer.

```bash
node build.js              # checks every record, writes data.json
node wiki/build.mjs dist   # builds the encyclopedia in dist/
node serve.js              # shows it at http://localhost:8080
```

There is nothing to install. Pictures that aren't ours to share come from the live site, and so does the timeline's drawing. To
draw the timeline from your own changes, run `npm install --no-save playwright-core` first. It uses the Chrome you have.

- `wiki/articles.md`: the longer articles. `wiki/extra.json` has their sources and photos.
- `wiki/build.mjs`: makes every page. It stops on a dead link, a missing picture, or a footnote that points at nothing.
- `wiki/wiki.css`, `wiki/wiki.js`, `wiki/map.js`: the look of the pages, the search box, and the timeline.
- `wiki/search/`: the search, in Rust, with the built `engine.wasm`.
- `draw.mjs`: draws the timeline. It uses the map code in `index.html`.
- `wiki/cards.mjs`: draws the picture a link shows when it's shared. It needs the full set of pictures.
- `index.html`: the site's first version, one long page. The encyclopedia still uses its map, colors, and introduction. See it with
  `node serve.js first`, and check it with `node check.js`.
- `pages.js`: wrote the first version's page for every app. It is here to read.
- `signals.mjs` and `releases.mjs`: refresh popularity counts and last releases.

This repo is a copy, updated when the site is. Accepted changes are made in the original first, then
appear here.

## Licenses

- **Code: [MIT](LICENSE).** The scripts, styles, and markup.
- **Data and writing: [CC BY 4.0](LICENSE-DATA).** `data.json`, `tools/`, `events.json`, `features.json`, `wiki/articles.md`, and
  the rest of the text. Credit "A History of Digital Painting, 2draw.net" with a link to https://history-of-digital.2draw.net.
- **Pictures: each has its own terms, in [PICTURES.md](PICTURES.md).** This repo has only screenshots we took ourselves and
  ones their makers license openly. The site shows others, with credit, to identify the tools; they belong to their makers
  and are not in this repo.
- **Fonts:** their own open license, in `fonts/LICENSE.txt`.

Product names and logos belong to their owners.
