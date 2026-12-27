// About this site, how it works, feedback, the changelog, and the search page.
import fs from "node:fs";
import { HERE, REPO, root, save } from "../lib/base.mjs";
import { P } from "../lib/catalog.mjs";
import { WORDS, shell } from "../lib/layout.mjs";
const plain = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"),
  nice = (d) => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
const typeset = (s) =>
  plain(s)
    .replace(/"([^"]*)"/g, "“$1”")
    .replace(/'/g, "’");
const feedback = `<h1>Feedback and contributing</h1>
<p>I'm sure there are mistakes! Send me feedback via e-mail, tweet, or file an issue or PR on GitHub. You don’t need to code: a link to a page that says otherwise is enough.</p>
<p class="acts"><a href="mailto:marcello@2draw.net">marcello@2draw.net</a><a href="https://x.com/marcello3d">@marcello3d on X</a><a href="${REPO}/issues/new">Open an issue</a></p>
<h2 id="fix">Fix it yourself</h2>
<ol><li>Open the page of the <a href="/wiki/all">app or art website</a> and follow “Edit this record on GitHub” at the bottom. Each one is a single file.</li><li>Make the change, and add the public page that backs it up to the record’s sources.</li><li>Open a pull request. Accepted changes appear the next time the site is published.</li></ol>
<p>The <a href="${REPO}/blob/main/CONTRIBUTING.md">contributing guide</a> has the full steps and the rules for facts. If you use a coding agent, point it at <a href="${REPO}/blob/main/AGENTS.md">AGENTS.md</a>.</p>
<h2 id="open-source">Open source</h2>
<ul><li><b>Code:</b> free to use under the <a href="${REPO}/blob/main/LICENSE">MIT license</a>.</li><li><b>Text and data:</b> free to reuse with credit, under <a href="${REPO}/blob/main/LICENSE-DATA">CC BY 4.0</a>. All of it is in one file, <a href="/data.json">data.json</a>.</li><li><b>Pictures and app icons:</b> these belong to their makers, unless <a href="${REPO}/blob/main/PICTURES.md">listed as open</a>.</li></ul>
<h2 id="changes">What changed</h2>
<p>The <a href="/wiki/changes">changelog</a> lists changes by day.</p>`;
// A day is a paragraph, its overview, then maybe a list, its details. A link is [words](address).
const words = (s) =>
  typeset(s).replace(/\[([^\]]+)\]\((https:[^)\s]+)\)/g, (m, said, to) => `<a href="${to.replace(HERE, "/")}">${said}</a>`);
const changes = () => {
  const [top, ...days] = fs.readFileSync(root + "changelog.md", "utf8").split(/^## /m),
    dates = days.map((d) => d.slice(0, 10));
  if (!days.length || dates.some((d, i) => !/^\d{4}-\d\d-\d\d$/.test(d) || (i && d >= dates[i - 1])))
    throw Error("changelog.md needs days as ## YYYY-MM-DD, newest first");
  const day = (d) => {
    const over = d.slice(10).split(/^- /m)[0].trim(),
      li = [...d.matchAll(/^- (.*)$/gm)].map((m) => `<li>${words(m[1])}</li>`);
    if (!over) throw Error("changelog.md needs an overview for " + d.slice(0, 10));
    return `<p>${words(over)}</p>${li.length ? `<details class="log"><summary>${li.length} more changes</summary><ul>${li.join("")}</ul></details>` : ""}`;
  };
  return (
    `<h1>Changelog</h1>\n<p>${typeset(top.replace(/^# .*\n/, "").trim()).replace("history on GitHub", `<a href="${REPO}/commits/main">history on GitHub</a>`)}</p>\n` +
    days.map((d) => `<h2 id="d-${d.slice(0, 10)}">${nice(d.slice(0, 10))}</h2>${day(d)}`).join("\n")
  );
};
// How the site is made, in the third person: only Marcello writes as Marcello.
const howMade = `<h2 id="made">Made with AI</h2>
<p>This site is a back-and-forth between a person and an AI. Opus 5.6, a model from Anthropic, researches, writes, and builds. Marcello looks at the result and says what’s wrong, what’s missing, and what to cut, and Opus tries again. The first week took hundreds of rounds, and the main page had more than nine designs.</p>
<p><a href="/wiki/how-this-site-works">How this site works</a> covers the pages, the search, and the timeline.</p>`;
const ENGINE = Math.ceil(fs.statSync(root + "site/search/engine.wasm").size / 1024),
  how = `<h2 id="pages">Pages</h2>
<p>Every app is a file of facts and their sources. A script turns those files and the articles into finished pages, more than ${Math.floor(P.size / 100) * 100} of them, plus one for each picture. It stops if a link goes nowhere, a picture is missing, or a footnote has no source.</p>
<h2 id="serving">Serving</h2>
<p>The finished pages sit on Cloudflare’s network, which sends them as they are. There is no database, and nothing is put together when you visit. One small script sends old addresses to their new pages.</p>
<h2 id="search">Search</h2>
<p>Searching happens in your browser. The first search fetches two files:</p>
<ul><li>the words of every article, less than half a megabyte</li><li>a ${ENGINE} KB program, written in Rust, that reads all of them for every search</li></ul>
<p>Reading everything takes a few milliseconds, so there is no index. Any change to an article makes a new file of words. The program changes only when its own code does.</p>
<h2 id="timeline">Timeline</h2>
<p>The timeline is drawn in your browser too, from a short list of facts about each app. That lets it lay itself out again for any filter.</p>
<p class="acts"><a href="${REPO}">See the code on GitHub</a></p>`;
export const writeAbout = () => {
  save(
    "about",
    shell(
      P.get("about"),
      `<div class="page"><main id="main"><h1>About this site</h1>${WORDS.introduction.map((x) => `<p>${x}</p>`).join("\n")}<div class="me"><a href="https://2draw.net/users/marcello/"><img src="/wiki/marcello.webp" width="120" height="120" alt="Marcello's picture on 2draw.net: a green hand with a sad face drawn on it"></a><div><p class="by">${WORDS.byline.replace(/\s*<a href="\/wiki\/about"[\s\S]*?<\/a>/, "")}</p><p class="acts"><a href="https://marcello.cellosoft.com/">marcello.cellosoft.com</a><a href="https://x.com/marcello3d">@marcello3d on X</a><a href="mailto:marcello@2draw.net">marcello@2draw.net</a></p></div></div>${howMade}<p class="upd">The under construction sign is signed Paul Horn and dated February 12, 1996. It was saved from <a class="ext" href="http://www.textfiles.com/underconstruction/">a GeoCities page by Archive Team</a>. Its timing is slowed for today’s browsers.</p></main></div>`,
    ),
  );
  const wide = (h) => h.replace(/<a href="https/g, '<a class="ext" href="https');
  save("feedback", shell(P.get("feedback"), `<div class="page"><main id="main">${wide(feedback)}</main></div>`));
  save(
    "how-this-site-works",
    shell(P.get("how-this-site-works"), `<div class="page"><main id="main"><h1>How this site works</h1>${how}</main></div>`),
  );
  save("changes", shell(P.get("changes"), `<div class="page"><main id="main">${wide(changes())}</main></div>`));
  save(
    "search",
    shell(
      P.get("search"),
      `<div class="page"><main id="main"><h1>Search</h1><p id="srn" role="status">Type something in the box above.</p><ol id="srl"></ol></main></div>`,
    ),
  );
};
