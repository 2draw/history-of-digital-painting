# Contributing

Corrections, missing tools, and better sources are all welcome. You don't need to code: an issue with a link is enough.

Using a coding agent? [AGENTS.md](AGENTS.md) tells it how this repo works.

## Tell us about a mistake or a missing tool

[Open an issue](https://github.com/2draw/history-of-digital-painting/issues/new) with:

- the tool or milestone it's about,
- what's wrong or missing,
- a link to a public page that says so, if you have one. A
  [Wayback Machine](https://web.archive.org/) copy is great for sites that are gone.

Were you there? If you made one of these tools or ran one of these sites, we'd love to hear from you, even without a link.
Email marcello@2draw.net if you'd rather not post in public.

## What belongs here

Programs, applets, apps, and websites for drawing and painting, and the art websites where people post that work. Tools mainly
for animation or diagrams are left out, to keep this from getting too broad.

## Send a change

1. Fork the repo and edit the right file:
   - `tools/<id>.json` for a tool or art website,
   - `events.json` for a milestone,
   - `articles/<name>.md` for a longer article,
   - `wiki/` for how the site looks and works.

   Leave `data.json` and `PICTURES.md` alone. They are made by scripts.
2. Run `node build.js`. It names any record with a missing field or a footnote that points nowhere.
3. Run `node wiki/build.mjs dist`. It stops on a dead link, a missing picture, or a footnote that points at nothing.
4. Run `node serve.js` and look at your change at http://localhost:8080.
5. Open a pull request that says what changed and which page backs it up.

This repo is a copy of the site's data, articles, and code. We put accepted changes into the originals, and they appear here the next time the
site is published, so your pull request may be closed rather than merged even though the change went in.

## How an article is written

An article is Markdown with a title, a description, and its place in the list at the top. It has a few marks of its own:

- `[[krita]]` links to an app or article, and `[[krita|the app]]` gives the link other words.
- `[^painter:4]` is the fourth source in `tools/painter.json`, `[^e13:1]` the first source of the 14th milestone in `events.json`, and
  `[^nist]` a source in `articles/sources.json`.
- `!superpaint` on its own line shows that app's picture, and `@photo plotter` a photo from `articles/sources.json`.
- `@draw dabs | A caption` shows a diagram from `wiki/diagrams.mjs`, and `@table pens` a table from `wiki/build.mjs`.

A new article also needs a cover, in `COVER` in `wiki/build.mjs`.

## Rules for facts

- **Every date and claim needs a source.** Add the page to that record's `sources`, then point at it by its position in the
  list, counting from 1: `[^2]` in the `story`, and numbers in `cites` for the other fields.
- **Open the page before you cite it**, and cite it only for what it says. If it's gone, link the Wayback Machine copy you read.
- **Say when you're not sure.** Explain it in `yearNote`. A first Wayback Machine copy shows a site was up by then, not
  that it opened then.
- **A line between two tools needs a public page that states the influence.** Looking alike isn't enough.
- **Features are `yes`, `partial`, `no`, or `unknown`.** Add `src` when a page states it. Use `unknown` rather than guessing.
- **Use your own words.** Please don't paste text from the source.
- **Name people as they name themselves in public**, and leave out private details.
- **Using AI is fine**, since this whole project was vibe-coded. Just open every source yourself and check that it says what the
  record says.

## Add a tool

Copy a record for a similar tool in `tools/`, rename it to a short lowercase id, and replace everything in it. It needs at least:

| Field | What it is |
|---|---|
| `id`, `name`, `maker`, `url` | the file's name, the tool's name, who made it, and its main page |
| `year`, `ended` | first public release, and the year it ended, or `null` if it is still around |
| `era` | its group: `applet`, `browser`, `canvas`, `game`, `social`, `studio`, `mobile`, `console`, `vector`, or `share` for an art website |
| `summary`, `story` | one or two plain sentences, then two to four with dates and footnotes |
| `parents` | what it grew from, such as `[{"id": "paintbbs", "rel": "inspired by"}]`, or `[]` |
| `features` | a rating for every id in `features.json`, such as `{"layers": {"v": "yes", "src": [2]}}` |
| `sources` | the pages you read: `url`, `title`, `by`, `site`, `date`, and `read`, the day you read it |
| `cites` | which sources back up each field, such as `{"year": [1], "maker": [2]}` |
| `demo` | only for an app that is more of a demo than a supported app: `{"why": "One sentence.", "src": [1]}`. Its maker or publisher calls it a demo, an experiment, or a test, or all its public work took less than a month and then stopped |
| `lastChecked` | today's date, such as `2026-12-24` |

A new tool changes the counts on the page, so finish with `node build.js && node check.js --write && node build.js && node check.js`. That needs Chrome. Not on a Mac?
Put its path in `CHROME`, as in `CHROME=/usr/bin/google-chrome node check.js`.

Delete `icon`, `shot`, `signals`, and `reach` from your copy. We add icons and popularity counts ourselves.

## Pictures

Please don't add picture files to a pull request unless you made them, or their license allows sharing. For anything else, put a
link in an issue. If you own a picture on the site and want it credited differently or taken down, email marcello@2draw.net.

## Licenses

By contributing, you agree to share code under [MIT](LICENSE), and data and writing under [CC BY 4.0](LICENSE-DATA).
