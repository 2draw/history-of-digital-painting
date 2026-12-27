// Finds each tool's latest release where a script can: the App Store (iTunes lookup) and GitHub (latest release, else
// last push). Writes `lastRelease: {date, what, src: [n]}` into apps/*.json when that is newer than what is there.
// Run: node scripts/releases.mjs [id ...]. Tools on neither site are filled in by hand, with a source.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
process.chdir(import.meta.dirname + "/..");
const map = JSON.parse(fs.readFileSync("data/signals-map.json", "utf8")),
  only = process.argv.slice(2),
  day = new Date().toISOString().slice(0, 10);
const jobs = Object.entries(map).filter(([id]) => (!only.length || only.includes(id)) && fs.existsSync(`apps/${id}.json`)),
  found = {};
const put = (id, r) => {
  if (r.date && (!found[id] || r.date > found[id].date)) found[id] = r;
};
const ios = jobs.filter(([, w]) => w.ios),
  gh = jobs.filter(([, w]) => w.gh);
await Promise.all([
  (async () => {
    const r = await (await fetch(`https://itunes.apple.com/lookup?id=${ios.map(([, w]) => w.ios).join(",")}&country=us`)).json();
    for (const [id, w] of ios) {
      const a = r.results.find((x) => x.trackId === w.ios);
      if (a)
        put(id, {
          date: a.currentVersionReleaseDate.slice(0, 10),
          what: "version " + a.version + " on the App Store",
          source: { url: a.trackViewUrl.split("?")[0], title: a.trackName, by: a.sellerName, site: "App Store" },
        });
    }
  })(),
  (async () => {
    const q = `{${gh
      .map(([, w], i) => {
        const [o, n] = w.gh.split("/");
        return `r${i}:repository(owner:"${o}",name:"${n}"){pushedAt isArchived releases(first:1,orderBy:{field:CREATED_AT,direction:DESC}){nodes{tagName publishedAt url}} defaultBranchRef{target{...on Commit{committedDate}}}}`;
      })
      .join(" ")}}`;
    let r;
    try {
      r = JSON.parse(execFileSync("gh", ["api", "graphql", "-f", "query=" + q], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
    } catch (e) {
      r = JSON.parse(e.stdout);
    }
    gh.forEach(([id, w], i) => {
      const x = r.data["r" + i];
      if (!x) return console.log(id, "no repository");
      const rel = x.releases.nodes[0],
        c = x.defaultBranchRef?.target?.committedDate,
        base = { by: w.gh.split("/")[0], site: "GitHub" };
      if (rel?.publishedAt)
        put(id, {
          date: rel.publishedAt.slice(0, 10),
          what: "release " + rel.tagName,
          source: { url: rel.url, title: w.gh + " release " + rel.tagName, ...base },
        });
      if (c)
        put(id, {
          date: c.slice(0, 10),
          what: "last change to its code",
          source: { url: `https://github.com/${w.gh}/commits`, title: w.gh + " commits", ...base },
        });
    });
  })(),
]);
for (const id in found) {
  const f = `apps/${id}.json`,
    t = JSON.parse(fs.readFileSync(f, "utf8")),
    { source, ...r } = found[id];
  if (t.lastRelease?.date > r.date) continue;
  let i = t.sources.findIndex((s) => s.url === source.url);
  if (i < 0) i = t.sources.push({ ...source, read: day }) - 1;
  t.lastRelease = { ...r, src: [i + 1] };
  if (!process.env.DRY) fs.writeFileSync(f, JSON.stringify(t, null, 1) + "\n");
  console.log(id.padEnd(22), r.date, r.what);
}
