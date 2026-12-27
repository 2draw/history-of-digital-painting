// Counts how much each tool is used and talked about, the same way for every tool, and writes
// `signals` into apps/*.json. Run: node scripts/signals.mjs [id ...]   (well under a minute for all)
//   wiki  : views of its English Wikipedia article over the last 12 full months (Wikimedia REST API)
//   hn    : Hacker News stories with its name in the title (Algolia API); only for names that mean nothing else
//   stars : GitHub stars (one GraphQL request through the `gh` command)
//   ios   : App Store ratings, United States store (one iTunes lookup)
// data/signals-map.json says where each tool lives on those sites. A count that fails keeps its old value.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
process.chdir(import.meta.dirname + "/..");
const map = JSON.parse(fs.readFileSync("data/signals-map.json", "utf8")),
  only = process.argv.slice(2);
const jobs = Object.entries(map).filter(([id]) => (!only.length || only.includes(id)) && fs.existsSync(`apps/${id}.json`));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  out = {},
  failed = [];
const set = (id, k, v) => {
  if (v != null) (out[id] ??= {})[k] = v;
};
const get = async (u) => {
  for (let a = 0; a < 4; a++) {
    const r = await fetch(u, {
      headers: { "User-Agent": "research-reader/1.0 (occasional counts, one at a time per site)" },
      signal: AbortSignal.timeout(15000),
    }).catch(() => null);
    if (r?.ok) return r.json();
    if (r?.status === 404) return null;
    await sleep(4000 * (a + 1));
  }
  throw new Error("no answer");
};
const queue = async (k, gap, f) => {
  for (const [id, w] of jobs)
    if (w[k]) {
      try {
        set(id, ...(await f(w[k])));
      } catch (e) {
        failed.push(`${id} ${k}: ${e.message}`);
      }
      await sleep(gap);
    }
};
const now = new Date(),
  y = now.getUTCFullYear(),
  m = String(now.getUTCMonth() + 1).padStart(2, "0"),
  from = `${y - 1}${m}0100`,
  to = `${y}${m}0100`;
await Promise.all([
  queue("wiki", 900, async (t) => {
    const r = await get(
      `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/${encodeURIComponent(t).replace(/!/g, "%21")}/monthly/${from}/${to}`,
    );
    const it = (r?.items || []).filter((x) => x.timestamp < to);
    return ["wiki", it.length ? it.reduce((n, x) => n + x.views, 0) : null];
  }),
  queue("hn", 120, async (t) => [
    "hn",
    (
      await get(
        `https://hn.algolia.com/api/v1/search?tags=story&hitsPerPage=0&typoTolerance=false&restrictSearchableAttributes=title&advancedSyntax=true&query=${encodeURIComponent('"' + t + '"')}`,
      )
    )?.nbHits,
  ]),
  (async () => {
    const a = jobs.filter(([, w]) => w.ios);
    if (!a.length) return;
    try {
      const r = await get(`https://itunes.apple.com/lookup?id=${a.map(([, w]) => w.ios).join(",")}&country=us`);
      for (const [id, w] of a) set(id, "ios", r.results.find((x) => x.trackId === w.ios)?.userRatingCount);
    } catch (e) {
      failed.push("ios: " + e.message);
    }
  })(),
  (async () => {
    const a = jobs.filter(([, w]) => w.gh);
    if (!a.length) return;
    const q = `{${a
      .map(([, w], i) => {
        const [o, n] = w.gh.split("/");
        return `r${i}:repository(owner:"${o}",name:"${n}"){stargazerCount}`;
      })
      .join(" ")}}`;
    let r;
    try {
      r = JSON.parse(execFileSync("gh", ["api", "graphql", "-f", "query=" + q], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
    } catch (e) {
      try {
        r = JSON.parse(e.stdout);
      } catch {
        failed.push("stars: gh did not answer");
        return;
      }
    }
    a.forEach(([id], i) => {
      const v = r.data?.[`r${i}`]?.stargazerCount;
      v == null ? failed.push(id + " stars: no such repository") : set(id, "stars", v);
    });
  })(),
]);
const day = now.toISOString().slice(0, 10);
for (const id in out) {
  const f = `apps/${id}.json`,
    t = JSON.parse(fs.readFileSync(f, "utf8"));
  t.signals = { ...t.signals, ...out[id], day };
  if (!process.env.DRY) fs.writeFileSync(f, JSON.stringify(t, null, 1) + "\n");
  console.log(id.padEnd(24), JSON.stringify(out[id]));
}
if (failed.length) console.error("FAILED\n" + failed.join("\n"));
