// Saves a copy of every page the history cites, so a source that disappears can still be checked.
//   node scripts/capture.mjs          captures what is not saved yet
//   node scripts/capture.mjs --list   only counts, by site
// captures/<id>.gz holds the page as served; captures/index.json says when it was captured (UTC), the status, the size, and
// the SHA-256 of the page. The copies belong to their publishers: they stay out of git and off the site, and go to the
// private bucket with `node scripts/pictures.mjs push`.
// Archived pages (web.archive.org) already carry their capture time in the address, so they are listed but not copied.
import fs from "fs";
import path from "path";
import { createHash } from "crypto";
import { gzipSync } from "zlib";
const dir = path.resolve(import.meta.dirname, ".."),
  out = path.join(dir, "captures"),
  idx = path.join(out, "index.json");
const read = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
fs.mkdirSync(out, { recursive: true });
const index = fs.existsSync(idx) ? JSON.parse(fs.readFileSync(idx, "utf8")) : {};
const urls = new Set();
const add = (s) => {
  const u = typeof s === "string" ? s : s?.url;
  if (/^https?:\/\//.test(u || "")) urls.add(u.split("#")[0]);
};
for (const f of fs.readdirSync(path.join(dir, "apps"))) {
  const t = read("apps/" + f);
  (t.sources || []).forEach(add);
}
Object.values(read("articles/sources.json").sources).forEach(add);
for (const e of read("data/milestones.json")) (e.sources || [e.source]).forEach(add);
// A single post is read through X's public embed service, which gives its text, author, and date, but no pictures.
const tweet = (u) =>
  /^https?:\/\/(www\.)?(x|twitter)\.com\/[^/]+\/status\/\d+/.test(u) &&
  "https://publish.x.com/oembed?omit_script=1&url=" + encodeURIComponent(u);
const hosts = new Map();
for (const u of urls) {
  const h = new URL(u).hostname.replace(/^www\./, "");
  if (h === "web.archive.org") {
    const m = /\/web\/(\d{14})/.exec(u);
    index[u] ??= { archived: m ? m[1].replace(/(....)(..)(..)(..)(..)(..)/, "$1-$2-$3T$4:$5:$6Z") : null };
    continue;
  }
  if (/^(x|twitter)\.com$/.test(h) && !tweet(u)) {
    index[u] ??= { note: "X profile: needs a signed-in browser" };
    continue;
  }
  if (index[u]?.sha256) continue;
  // One queue per organization, so its sites never get two requests at once.
  const q =
    h.endsWith("wikipedia.org") || h.endsWith("wikimedia.org")
      ? "wikimedia"
      : /github|githubusercontent/.test(h)
        ? "github"
        : /apple\.com$/.test(h)
          ? "apple"
          : h;
  hosts.set(q, [...(hosts.get(q) || []), u]);
}
const left = [...hosts.values()].flat().length;
console.log(urls.size, "addresses;", left, "to capture from", hosts.size, "sites");
if (process.argv[2] === "--list") {
  for (const [h, l] of [...hosts].sort((a, b) => b[1].length - a[1].length).slice(0, 15)) console.log(l.length, h);
  process.exit();
}
const save = () => fs.writeFileSync(idx, JSON.stringify(Object.fromEntries(Object.entries(index).sort()), null, 1) + "\n");
const wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  MAX = 8e6;
async function one(u) {
  const captured = new Date().toISOString().replace(/\.\d+/, "");
  try {
    const r = await fetch(tweet(u) || u, {
      headers: {
        "user-agent": "research-reader/1.0",
        accept: "text/html,application/xhtml+xml,application/json,application/pdf;q=0.9,*/*;q=0.8",
      },
      signal: AbortSignal.timeout(30000),
    });
    if (!r.ok) {
      await r.body?.cancel();
      index[u] = { captured, status: r.status };
      return r.status;
    }
    const type = r.headers.get("content-type") || "",
      b = Buffer.from(await r.arrayBuffer());
    if (b.length > MAX) {
      index[u] = { captured, status: r.status, type, bytes: b.length, note: "too large to keep" };
      return r.status;
    }
    const file = createHash("sha1").update(u).digest("hex").slice(0, 16) + ".gz";
    fs.writeFileSync(path.join(out, file), gzipSync(b, { level: 9 }));
    const e = { captured, status: r.status, type, bytes: b.length, sha256: createHash("sha256").update(b).digest("hex"), file };
    if (!tweet(u) && r.url !== u) e.landed = r.url;
    const rev = /"wgRevisionId":(\d+)/.exec(b.subarray(0, 200000).toString("utf8"));
    if (rev) e.revision = +rev[1];
    index[u] = e;
    return r.status;
  } catch (e) {
    index[u] = { captured, error: String(e.cause?.code || e.name) };
    return 0;
  }
}
const queues = [...hosts.entries()].sort((a, b) => b[1].length - a[1].length);
let done = 0;
await Promise.all(
  Array.from({ length: 8 }, async () => {
    for (let q; (q = queues.shift());)
      for (const u of q[1]) {
        const s = await one(u);
        if (++done % 50 === 0) {
          save();
          console.log(done + "/" + left);
        }
        if (s === 429 || s === 503) {
          console.log("asked to slow down:", q[0], "- leaving its other pages for a later run");
          break;
        }
        await wait(q[0] === "wikimedia" ? 2500 : 1500);
      }
  }),
);
save();
const v = Object.values(index);
console.log(
  "saved",
  v.filter((e) => e.sha256).length,
  "| already archived",
  v.filter((e) => "archived" in e).length,
  "| refused or gone",
  v.filter((e) => !e.sha256 && !("archived" in e)).length,
);
