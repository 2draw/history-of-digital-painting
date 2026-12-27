// Checks every record, writes data.json, and writes preview.html (gitignored): index.html with
// its data built in, to open straight from disk. The page itself loads data.json from its own folder.
//   node build.js
const fs = require("fs"), path = require("path");
const dir = __dirname, read = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
const tools = fs.readdirSync(path.join(dir, "tools")).filter((f) => f.endsWith(".json")).map((f) => read("tools/" + f));
const events = fs.existsSync(path.join(dir, "events.json")) ? read("events.json") : [];
const features = read("features.json").map((f, order) => ({ ...f, order }));
const need = ["id", "name", "summary", "era", "story", "features", "sources", "lastChecked"], ids = new Set(tools.map((t) => t.id));
for (const t of tools) {
  for (const k of need) if (!t[k]) console.log(t.id, "has no", k);
  if (t.era !== "share") for (const f of features) if (!["yes", "partial", "no", "unknown"].includes(t.features[f.id]?.v)) console.log(t.id, "bad", f.id);
  for (const k of Object.keys(t.features)) if (!features.some((f) => f.id === k)) console.log(t.id, "extra feature", k);
  for (const p of t.parents || []) if (p.id && !ids.has(p.id)) console.log(t.id, "parent has no record:", p.id);
}
// Footnotes: every [^n], cites number and rating src must point at a source that exists and has a title.
const checkRefs = (name, srcs, uses) => {
  srcs.forEach((s, i) => { if (!s.title) console.log(name, "source has no title:", i + 1, s.url || ""); if (s.url && !/^https?:/.test(s.url)) console.log(name, "bad address:", s.url); });
  for (const [where, n] of uses) if (!(n >= 1 && n <= srcs.length)) console.log(name, "footnote out of range:", where, n);
};
const marks = (s) => [...String(s || "").matchAll(/\[\^([\d,]+)\]/g)].flatMap((m) => m[1].split(",").map(Number));
let rated = 0, sourced = 0, noStory = [];
for (const t of tools) {
  const uses = [...marks(t.story).map((n) => ["story", n]), ...Object.entries(t.cites || {}).flatMap(([k, v]) => v.flat().map((n) => [k, n])), ...Object.entries(t.features).flatMap(([k, c]) => (c.src || []).map((n) => [k, n]))];
  for (const r of t.reach || []) { uses.push(...(r.src || [NaN]).map((n) => ["reach", n])); if (!(r.n > 0) || !["users", "active", "copies", "downloads", "works", "boards"].includes(r.unit) || !r.text) console.log(t.id, "bad reach", JSON.stringify(r)); }
  checkRefs(t.id, t.sources, uses);
  (t.parents || []).forEach((p, i) => { if (!(t.cites?.parents?.[i] || []).some((n) => /^https?:/.test(t.sources[n - 1]?.url || "") || /^Per the author/.test(t.sources[n - 1]?.title || ""))) console.log(t.id, "has a line with no public source:", p.id || p.name); });
  if ((t.parents || []).some((p, i) => !t.cites?.parents?.[i]?.length)) console.log(t.id, "has a parent without a footnote");
  if (!marks(t.story).length) noStory.push(t.id);
  if (t.year && !t.cites?.year?.length) console.log(t.id, "has a year without a footnote");
  if (t.ended && !t.cites?.ended?.length) console.log(t.id, "has an end year without a footnote");
  for (const c of Object.values(t.features)) if (c.v !== "unknown") { rated++; if (c.src?.length) sourced++; }
  if (t.icon && t.icon.file.endsWith(".webp") && !fs.existsSync(path.join(dir, "PICTURES.md")) && !fs.existsSync(path.join(dir, t.icon.file))) console.log(t.id, "icon file missing");
}
for (const e of events) checkRefs(e.title, e.sources || [], marks(e.text).map((n) => ["text", n]));
if (noStory.length) console.log("stories without a footnote:", noStory.join(" "));
console.log(sourced, "of", rated, "ratings have a footnote;", tools.filter((t) => t.icon).length, "tools have an icon");
// data.json: the whole history in one file, one record per line. The page loads it from its own folder.
const lines = (l) => "[\n" + l.map((x) => JSON.stringify(x)).join(",\n") + "\n]";
fs.writeFileSync(path.join(dir, "data.json"), `{"features":${lines(features)},\n"tools":${lines(tools)},\n"events":${lines(events)}}\n`);
const data = JSON.stringify({ tools, events, features }).replace(/</g, "\\u003c");
const stub = `<script>{const D=${data};window.fetch=async()=>({ok:true,json:async()=>D});window.claude={use:async()=>null}}</script>\n`;
fs.writeFileSync(path.join(dir, "preview.html"), fs.readFileSync(path.join(dir, "index.html"), "utf8").replace("<script>\n{", () => stub + "<script>\n{"));
console.log(tools.length, "tools,", events.length, "events");
