// The day each page last changed, from git. data/days.json has the days from before the records moved to this repo.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { root, tools } from "./base.mjs";
const git = (...a) => {
  try {
    return execFileSync("git", ["-C", root, ...a], { encoding: "utf8", maxBuffer: 1 << 28, stdio: "pipe" });
  } catch {
    return "";
  }
};
const { since, days } = JSON.parse(fs.readFileSync(root + "data/days.json", "utf8")),
  today = new Date().toLocaleDateString("en-CA"),
  changed = git("status", "--porcelain").trim();
/** The site's own day: today while something is not committed yet, or else the last commit's. */
export const siteDay = changed ? today : git("log", "-1", "--format=%cs").trim() || today;
const mod = new Map();
let day = "";
for (const l of git("log", `${since}..HEAD`, "-M", "--name-status", "--format=@%cs").split("\n"))
  if (l[0] === "@") day = l.slice(1);
  else if (l && !l.startsWith("R100")) {
    const f = l.split("\t").at(-1);
    if (/^(apps|articles)\//.test(f) && !mod.has(f)) mod.set(f, day);
  }
for (const l of git("status", "--porcelain", "-uall").split("\n"))
  if (l && !l.startsWith("R ")) mod.set(l.slice(3).split(" -> ").at(-1), today);
const dayOfFile = (f) => mod.get(f) || days[f] || siteDay;
/** An app or an article has the day of its file; a list, the newest day of its apps. */
export const dayOf = (p) => {
  const l = p.t ? [p.t] : p.c ? p.c.l : p.f ? tools.filter((t) => ["yes", "partial"].includes(t.features?.[p.f.id]?.v)) : [];
  return l.length
    ? [...l.map((t) => `apps/${t.id}.json`), ...(p.m ? [`articles/makers/${p.m.k}.md`] : [])].map(dayOfFile).sort().at(-1)
    : p.a
      ? dayOfFile(`articles/${p.a.k}.md`)
      : siteDay;
};
