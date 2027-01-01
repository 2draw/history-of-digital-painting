# Research brief: drawing-tool feature matrix

Goal: one JSON file per tool in `apps/<id>.json`, mapping the tool
against every feature in `data/features.json` (58 features).

Format (exactly):
{
  "id": "heavypaint",               // lowercase, letters/digits/hyphens
  "name": "Heavy Paint",
  "maker": "HEAVYPOLY (Ben Ingram?)", // person or company; say if unsure
  "kind": "app" | "web-app" | "sdk" | "open-source project" | "community" | "research",
  "status": "released" | "beta" | "prototype" | "abandoned" | "unknown",
  "url": "https://...",             // main page
  "platforms": "short text",
  "price": "short text",
  "tech": "short text (engine, language, GPU API)",
  "summary": "1-2 plain sentences: what it is and who it is for",
  "strengths": "1 sentence",
  "traction": "short text: downloads, stars, HN points, followers, or unknown",
  "lastChecked": "2026-12-19",
  "sources": [{"url": "https://...", "title": "...", "by": "author", "site": "...", "date": "2015-03-01", "read": "2026-12-23"}, ...],
  "features": {
    "<featureId>": {"v": "yes" | "partial" | "no" | "unknown", "note": "optional short note, e.g. price or API name"}
    // one entry for EVERY feature id in features.json
  }
}

Rules:
- Use web pages (WebFetch / WebSearch, or the web-fetch agent). Read the tool's own
  site, store page, README, changelog. Don't run, download or install anything.
- "yes" only with evidence (a page says so, a video/screenshot shows it, or it is
  general knowledge for big apps like Photoshop). "no" when the docs clearly cover the
  area and it is absent, or the platform rules it out. Otherwise "unknown". Don't guess.
- One rule for every app: a page that needed a plug-in runs in a browser "partial". Something only planned is "no". Several apps rated the
  same way get the same words. If the note would say the app doesn't have it, the answer is "no".
- An app gets a page only if we could read a source about it. A search engine's description isn't one.
- `tags.platforms` names only what `platforms` says it runs on.
- Notes: short, factual, American spelling. Prices in USD with period.
- Never put personal data beyond a public maker name.
- Do not open x.com / twitter.com (needs login; the main session reads those).
- Finish by running `node -e "JSON.parse(require('fs').readFileSync(process.argv[1]))" <file>`
  on each file you wrote.

## History fields (added 2026-12-22)

Every record also carries its place in history:

  "year": 1999,                      // number: first public release of the tool itself; null if not found
  "yearNote": "c.; from the author's copyright line",  // optional: how sure, what it rests on
  "ended": 2015,                     // number: year it shut down, was discontinued, or its last release if abandoned; null if alive
  "endedNote": "site closed 2015-03",// optional
  "era": "early" | "vector" | "studio" | "mobile" | "applet" | "browser" | "ai" | "canvas" | "game" | "social",
      // which band on the map: see "Era" below
  "oekaki": true | false,            // draws on or for oekaki boards, or is a direct port or descendant of one that did
  "origin": "Japan",                 // country, only if a source says so; else null
  "revived": 2026,                   // optional: year it came back, with "revivedNote" (how, by whom)
  "parents": [{"id": "paintbbs", "rel": "rewrite of"}],
      // documented lineage only. rel: "port of" | "fork of" | "rewrite of" | "sequel to" | "remake of" |
      // "built on" | "extends" | "inspired by". Use "name" in place of "id" when the parent has no record.
  "story": "2 to 4 plain sentences: who made it, why, what it changed, how it ended. Facts with dates."

Three more features in `features.json`, group "Oekaki": `boardpost`, `tones`, `masks`.

History rules: a date needs a source in `sources` (Wayback captures, changelogs, repo first commits,
store pages, press). When sources disagree, take the best one and say so in `yearNote`. Never invent a
date, a quote, or a cause. Name people only as they name themselves in public (handles stay handles), and
never give them pronouns. Paraphrase; no quotations. A tool whose existence you cannot confirm gets no
record: list it in your report instead.

Write the `summary` and `story` by the rules under "Writing" in [STYLE.md](STYLE.md).

## Footnotes (added 2026-12-23)

Every claim points at the source that states it, by position in the record's own `sources` (1 is the first):

- `story`: `[^2]` or `[^1,3]` right after the sentence or clause it supports.
- `cites`: `{"year": [1], "ended": [2], "maker": [1], "parents": [[1], [3]], ...}` for the other text fields
  (`parents` has one list per parent). A `year` or `ended` with no footnote stops the build.
- `features.<id>.src`: `[4]`, only when that page states the rating. No `src` means it is our own reading.

Cite a page only after reading it, and only for what it says; keep a short exact quote for each claim while
you work so it can be checked against the saved page. Drop a claim no source supports, or say so. A page that is
gone: cite the Wayback Machine capture you read (`https://web.archive.org/web/<timestamp>/<url>`). A first capture
shows a site was up by then, not that it opened then. Check that an old address still belongs to the tool before
linking it live (chibipaint.com and slimber.com no longer do). Sources that are not public pages have no `url`.

`icon`: `{"file": "icons/<id>.webp", "url": page it came from, "title", "by", "site", "read", "note"}`, 128 px, the
tool's real icon: App Store or Google Play listing, its repository, its site, or Wikimedia Commons.

## Reach (added 2026-12-23)

How widely a tool was or is used, as someone published it. Optional; leave it out when no source gives a number.

  "reach": [
    {"n": 630000, "unit": "users", "year": 2018, "text": "over 630,000 registered users when it closed", "src": [1]}
  ]

- `unit`: "users" (registered or total), "active" (active in a month), "copies" (sold or shipped), "downloads"
  (or installs), "works" (drawings or files made in it), "boards" (rooms or boards set up).
- `n` is the plain number; `year` is when it was true or published; `text` is a short plain phrase that says who
  claims it if that is the maker; `src` points into `sources`.
- Best evidence first, at most four entries. Prefer the maker, then the press. An estimate says so in `text`.
  Revenue, valuation, and rankings are not reach. Never add up or convert figures.

`signals` holds what we count ourselves, the same way for every tool; `signals.mjs` writes it. Don't fill it in by hand.


## Last release

For a tool that has not `ended`, record its newest release, so the map can show how long it was kept up:
`"lastRelease": {"date": "2026-11-03", "what": "version 5.2.9", "src": [4]}`. `date` may be `"2019"` or `"2019-06"`
when that is all the source says. A web tool with no versions: the newest dated change its maker posted. Use
`ended` only for a shutdown, a withdrawal from sale, or a maker saying that work has stopped; a tool that still
runs but has had no release for years keeps `lastRelease` and no `ended`. An app that its maker has
finished and still offers gets `"done": 2027`, with a footnote in `cites.done`. `releases.mjs` fills this in for tools
with an App Store or GitHub address in `signals-map.json`.

## Being a good guest

- Wikipedia: read `/wiki/Title` pages (they are cached), never `index.php?action=raw`; one request at a time, with an
  honest client name that does not pretend to be a browser, and keep a copy so nothing is fetched twice. For more than a
  few hundred articles use the dumps (https://dumps.wikimedia.org/) instead. Rules: https://wikitech.wikimedia.org/wiki/Robot_policy
- The Web Archive: one request at a time across all agents, with a pause between them.
- Counts (stars, ratings, views): ask for many at once where the API allows it, as `signals.mjs` and `releases.mjs` do.

## Era

Era picks the band on the map: `early` before the web; `vector` vector drawing; `studio` desktop paint programs;
`mobile` apps first made for a tablet, phone, or handheld console; `applet` the oekaki applets; `browser` paint in the
browser; `ai` built with AI agents; `canvas` one canvas for several people; `game` drawing games; `social` communities for drawing and posting. When two fit, go by where the
tool first came out.

## Lines between tools

Add a parent only when a public page states the relation: the maker, the code or its license, or a published interview or
article. Similar looks or features, private repositories, and guesses don't count. "Inspired by" needs the source to say
the older tool influenced the newer one; a rival, a replacement, or a shared idea is not enough. Cite that page in
`cites.parents`; the build reports a line whose source has no public address.

## Company

`orgs`: every company, team, or person the tool belonged to, oldest first, spelled the same way in every record (`Adobe`, not `Adobe Inc.`); empty when nobody is named. `byKind`: `company`, `people`, `community`, or `unknown`. The timeline groups by them.

`size`: who makes the tool now, or made it last: `indie` (one person or a few), `small` (an independent company whose business is its tools or site), `large` (a big or publicly traded company, or part of one), `community`, or `unknown`. `x`: accounts on X, `[{"handle", "name", "seen"}]`, only when the profile names the tool or its maker and it posted in the year before `seen`. Both are written by `node scripts/size.mjs`; edit the lists there.

## Demos

`demo`: `{"why", "src"}`, only on an app that is more of a demo than a supported app. It is one when its maker or publisher calls it a demo, an experiment, or a test, or when all of its public work, on every branch, took less than a month and nothing has changed in the four weeks since. `why` is one plain sentence saying which, and `src` cites it. An app that is sold, in an app store, or still being worked on is not a demo because it is new, small, or unfinished. Take the label off when work starts again.

## Scope

Painting and drawing. A tool made mainly for animation or diagramming stays out, even when it can draw (Synfig,
OmniGraffle). A painting tool that also animates stays in, and its story keeps to the painting.

## Where to try it

`try` lists up to four links where the tool can be used today: `{"url", "label", "kind", "platform", "price", "checked"}`. `kind` is `browser`, `emulation`, `remake`, `store`, `download`, or `source`; the first three come first and are drawn as "Try it". Only the maker's own pages, official stores, 2draw.net, and browser emulations from the Internet Archive, a museum, or a known emulation project count. No ROM, abandonware, or "free download" sites. A successor or remake says so in its label.

## Pictures of versions

`shot` is the earliest picture there is and leads everywhere. A `shot` inside a `versions` entry shows that version, `pics` holds dated pictures that belong to no version entry, and `now` is today's look when no version entry has it. `storyShot` names the version whose picture belongs beside the story (Painter's paint can).

## Text edited by hand

A `manualEdits` note (`{"story": "2026-12-23"}`) means a person wrote that field in the local editor on that date. Do not reword,
shorten, or replace it. If a source contradicts it, report that instead.

`approx`: `["year"]`, `["ended"]`, or both, for a year the sources do not settle: they disagree on the year, it comes from a copyright line, or they only show the tool was already online, or still there, by a date. The page then writes "c." before that year and draws a hollow dot on the map, so `yearNote` or `endedNote` must say why (without a "c." of its own). When a site is only known to be "online by" a date, look up when its address was registered (`https://rdap.verisign.com/com/v1/domain/<name>`): a date a little before settles the year.

`tags.systems`: the real names (`["Amiga", "MS-DOS"]`) whenever `tags.platforms` has `Other`. The page shows them in place of "Other systems", which is only the filter's name.

`try` links of kind `emulation` on a tool with a picture put it in "Originals you can run in your browser", under Restored editors.
