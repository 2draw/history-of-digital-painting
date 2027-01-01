# A History of Digital Painting

The apps and websites people have drawn with, from SuperPaint in 1973 to today: when each one ran, what it grew from, how many
people it reached, and what it can do.

**See it at [history-of-digital.2draw.net](https://history-of-digital.2draw.net).** This repo is the whole site: its articles, its
data, and the code that builds it.

**This was vibe-coded with Opus 5.6.** It did the research and wrote the code and most of the text, guided by a human who wrote
some of it too. There are surely mistakes, so corrections are very welcome: open an issue or a pull request
([how to contribute](CONTRIBUTING.md), and [AGENTS.md](AGENTS.md) for coding agents), email marcello@2draw.net, or tweet @marcello3d.

## What's here

| Folder | What it holds |
|---|---|
| `apps/` | one file for each app or art website: dates, maker, lineage, story, reach, sources, and features |
| `articles/` | one file for each longer article, `makers/` for the people and companies with two or more apps, and `sources.json` with their sources and photos |
| `data/` | the milestones, the list of features, and other lists |
| `pictures/` | the pictures that are ours or openly licensed |
| `site/` | the code that turns all of that into pages, their look, the timeline, and the search |
| `scripts/` | the local editor, publishing, and scripts that refresh data |
| `test/` | the tests |

All the data in one file: [data.json](https://history-of-digital.2draw.net/data.json).

Footnotes: `[^n]` in a story, and the numbers in `cites` and `src`, point at entry n (from 1) of that record's `sources`.
A rating without a footnote is our own reading. A line between two apps needs a public page that states the influence.

## Run it

You need Node 24.2 or newer. There is nothing to install.

```bash
npm run dev      # the site at http://localhost:8080, with an Edit button on every page
npm run build    # the finished site, in dist/
npm test         # the tests, which need Chrome and Playwright
```

Pictures that aren't ours to share are not in the repo. To see them on your computer, run `node scripts/pictures.mjs pull`, which
gets them from the live site. The tests need them too.

## Licenses

- **Code: [MIT](LICENSE).** The scripts, styles, and markup.
- **Data and writing: [CC BY 4.0](LICENSE-DATA).** `apps/`, `articles/`, `data/`, and
  the rest of the text. Credit "A History of Digital Painting, 2draw.net" with a link to https://history-of-digital.2draw.net.
- **Pictures: each has its own terms, in [PICTURES.md](PICTURES.md).** This repo has only screenshots we took ourselves and
  ones their makers license openly. The site shows others, with credit, to identify the apps; they belong to their makers
  and are not in this repo.
- **Fonts:** their own open license, in `site/fonts/LICENSE.txt`.

Product names and logos belong to their owners.
