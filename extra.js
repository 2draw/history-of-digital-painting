// Two pages that the live site and the encyclopedia share: feedback and contributing, and the changelog (changelog.md).
const fs = require("fs"), path = require("path"), REPO = "https://github.com/2draw/history-of-digital-painting";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), nice = (d) => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
const typeset = (s) => esc(s).replace(/"([^"]*)"/g, "“$1”").replace(/'/g, "’");
exports.REPO = REPO; exports.nice = nice;
// `what` is what the site calls a program, `list` is where all of them are listed, `log` is the changelog's address.
exports.feedback = ({ list, log, what = "tool" }) => `<h1>Feedback and contributing</h1>
<p>I'm sure there are mistakes! Send me feedback via e-mail, tweet, or file an issue or PR on GitHub. You don’t need to code: a link to a page that says otherwise is enough.</p>
<p class="acts"><a href="mailto:marcello@2draw.net">marcello@2draw.net</a><a href="https://x.com/marcello3d">@marcello3d on X</a><a href="${REPO}/issues/new">Open an issue</a></p>
<h2 id="fix">Fix it yourself</h2>
<ol><li>Open the page of the <a href="${list}">${what} or art website</a> and follow “Edit this record on GitHub” at the bottom. Each one is a single file.</li><li>Make the change, and add the public page that backs it up to the record’s sources.</li><li>Open a pull request. Accepted changes appear the next time the site is published.</li></ol>
<p>The <a href="${REPO}/blob/main/CONTRIBUTING.md">contributing guide</a> has the full steps and the rules for facts. If you use a coding agent, point it at <a href="${REPO}/blob/main/AGENTS.md">AGENTS.md</a>.</p>
<h2 id="open-source">Open source</h2>
<ul><li><b>Code:</b> free to use under the <a href="${REPO}/blob/main/LICENSE">MIT license</a>.</li><li><b>Text and data:</b> free to reuse with credit, under <a href="${REPO}/blob/main/LICENSE-DATA">CC BY 4.0</a>. All of it is in one file, <a href="/data.json">data.json</a>.</li><li><b>Pictures and app icons:</b> these belong to their makers, unless <a href="${REPO}/blob/main/PICTURES.md">listed as open</a>.</li></ul>
<h2 id="changes">What changed</h2>
<p>The <a href="${log}">changelog</a> lists changes by day.</p>`;
// A line that starts with (encyclopedia) shows only there.
exports.changes = (all) => { const [top, ...days] = fs.readFileSync(path.join(__dirname, "changelog.md"), "utf8").replace(/^- \(encyclopedia\) (.*\n)/gm, all ? "- $1" : "").split(/^## /m), dates = days.map((d) => d.slice(0, 10));
  if (!days.length || dates.some((d, i) => !/^\d{4}-\d\d-\d\d$/.test(d) || (i && d >= dates[i - 1]))) throw Error("changelog.md needs days as ## YYYY-MM-DD, newest first");
  return `<h1>Changelog</h1>\n<p>${typeset(top.replace(/^# .*\n/, "").trim()).replace("history on GitHub", `<a href="${REPO}/commits/main">history on GitHub</a>`)}</p>\n` + days.map((d) => `<h2 id="d-${d.slice(0, 10)}">${nice(d.slice(0, 10))}</h2><ul>${[...d.matchAll(/^- (.*)$/gm)].map((m) => `<li>${typeset(m[1])}</li>`).join("")}</ul>`).join("\n"); };
