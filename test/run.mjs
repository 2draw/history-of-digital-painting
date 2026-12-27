// Runs the checks of both sites, side by side, and only those that something changed since they last passed can reach.
//   node test/run.mjs [<suite> …]     suites are the files in this folder: records structure check live behave wiki menu tags map split narrow edit
//   --all        every check, whatever passed before (before a publish)      --list   says what would run, and why
//   --quick      only the quick ones: records, structure, check, the first screens at two widths, and the changed articles (a few if there are many)
//   --no-build   the sites as they are in .site/ (else build.mjs brings them up to date first)
//   JOBS=4       how many at once      SHOTS=<folder>   keeps pictures to look at      HISTORY=<clone of the history repo>, for build.mjs
// While `node dev.mjs` runs, it does the work, with its open browser. Exits 1 when anything fails.
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { createHash } from "node:crypto";
import { build } from "../build.mjs"; import { closeAll } from "../browser.mjs"; import { job, prints, serve, unserve, root } from "./lib.mjs";
const cache = path.join(root, ".test-cache"), here = import.meta.dirname, NOT = new Set(["lib.mjs", "run.mjs"]);
export const suites = () => fs.readdirSync(here).filter((f) => f.endsWith(".mjs") && !NOT.has(f)).map((f) => f.slice(0, -4));
/** Runs the named suites (or all of them). Returns {ok, ran, skipped, checks, bad}. */
export async function run({ only = [], all = false, list = false, say = console.log, jobs = +process.env.JOBS || 4, quick = false, stop = () => false } = {}) {
  const t0 = performance.now(); await serve(); fs.mkdirSync(cache, { recursive: true }); const chrome = fs.statSync(process.env.CHROME || "/Applications/Google Chrome.app/Contents/Info.plist", { throwIfNoEntry: false })?.mtimeMs, lib = fs.readFileSync(path.join(here, "lib.mjs")) + chrome, todo = [], bad = []; let checks = 0, skipped = 0;
  const wrong = only.filter((s) => !suites().includes(s)); if (wrong.length) throw Error("no such suite: " + wrong.join(", ") + ". There are " + suites().join(", "));
  for (const s of only.length ? only : suites()) {
    const file = path.join(here, s + ".mjs"), code = createHash("sha1").update(lib).update(fs.readFileSync(file)).digest("hex");
    for (const j of (await import(file + "?" + code)).default) {
      const keep = path.join(cache, createHash("sha1").update(s + j.name).digest("hex").slice(0, 16) + ".json"); let was = null; try { was = JSON.parse(fs.readFileSync(keep, "utf8")); } catch {}
      let why = !was ? "has not passed yet" : was.code !== code ? "its own code changed" : all ? "asked for" : ""; if (!why) { const now = prints(Object.keys(was.files)), k = Object.keys(now).filter((k) => now[k] !== was.files[k]); if (k.length) why = `${k[0].replace(/^\w+:\//, "")}${k.length > 1 ? ` and ${k.length - 1} more` : ""} changed`; }
      if (!why) { skipped++; checks += was.checks; continue; } todo.push({ s, j, keep, code, why, ms: was?.ms || 5000, done: !all && was?.code === code ? was.done : [] });
    }
  }
  if (quick) { const n = todo.length; todo.splice(0, n, ...todo.filter((x) => x.j.quick || /^(records|structure|check)$/.test(x.s))); }
  if (list) { for (const x of todo) say(`${x.j.name}: ${x.why}`); say(`${todo.length} to run, ${skipped} unchanged since they passed`); return { ok: true }; }
  // The longest first, so none is left running alone at the end.
  todo.sort((a, b) => b.ms - a.ms); const slow = [], total = todo.length; let ran = 0; const busy = new Set(), watch = setInterval(() => { if (stop()) { todo.length = 0; for (const t of busy) t.close(); } }, 50);
  const one = async ({ j, keep, code, done }) => { const t = job(j.name, done, quick), t1 = performance.now(); let timer; busy.add(t); try { await Promise.race([j.run(t), new Promise((_, no) => (timer = setTimeout(() => no(Error("took more than 90 s")), 90000)))]); } catch (e) { t.ok("ran to its end", false, e.message.split("\n").slice(0, 3).join(" ")); } clearTimeout(timer); await t.close(!t.bad.length && !stop()); busy.delete(t); if (stop()) return;
    const ms = Math.round(performance.now() - t1); ran += t.count(); slow.push([ms, j.name]); if (!t.count()) t.ok("checked something", false); if (t.bad.length) { bad.push(...t.bad); fs.rmSync(keep, { force: true }); for (const b of t.bad.slice(0, 4)) say("FAIL " + b); if (t.bad.length > 4) say(`FAIL ${j.name}: and ${t.bad.length - 4} more`); } else if (t.asked.size && !t.partial) fs.writeFileSync(keep, JSON.stringify({ name: j.name, code, checks: t.count(), ms, done: t.done, files: Object.fromEntries(t.asked) })); };
  await Promise.all(Array.from({ length: Math.min(jobs, todo.length) }, async () => { while (todo.length) await one(todo.shift()); })); clearInterval(watch); if (stop()) { say("stopped: a newer save or request took over"); return { ok: false }; }
  if (!total && quick) return { ok: true, ran: 0 };
  slow.sort((a, b) => b[0] - a[0]); const s = ((performance.now() - t0) / 1000).toFixed(1);
  say(`${bad.length ? `${bad.length} FAILED` : "all passed"}: ${ran.toLocaleString("en-US")} checks in ${total} jobs, ${s} s (load ${os.loadavg()[0].toFixed(0)})${skipped ? `; ${skipped} jobs, ${checks.toLocaleString("en-US")} checks, unchanged since they passed` : ""}${slow.length ? `. Longest: ${slow.slice(0, 3).map(([m, n]) => `${n} ${(m / 1000).toFixed(1)} s`).join(", ")}` : ""}`);
  return { ok: !bad.length, bad, slow, ran };
}
/** The command: its arguments, where to write, and when to stop. Returns the exit code. */
export async function main({ args = [], history } = {}, say = console.log, stop) {
  const flag = (f) => args.includes("--" + f); if (!flag("no-build") && !flag("list")) { const r = await build(history ? { history } : {}); for (const p of r.problems) say("FAIL " + p); say(`${r.ok ? "built" : "NOT BUILT"} in ${(r.ms / 1000).toFixed(1)} s${r.made.length ? ": " + r.made.join(", ") : ", nothing had changed"}`); if (!r.ok) return 1; }
  return (await run({ only: args.filter((x) => x[0] !== "-"), all: flag("all"), list: flag("list"), quick: flag("quick"), say, stop })).ok ? 0 : 1;
}
if (process.argv[1] === import.meta.filename) {
  const ask = { args: process.argv.slice(2), history: process.env.HISTORY && path.resolve(process.env.HISTORY) }; let dev = null; try { dev = JSON.parse(fs.readFileSync(path.join(root, ".site/dev.json"), "utf8")); process.kill(dev.pid, 0); } catch { dev = null; }
  if (dev) { const http = await import("node:http"); let left = ""; const code = await new Promise((r) => { const q = http.request({ port: dev.port, host: "127.0.0.1", method: "POST" }, (a) => { a.setEncoding("utf8"); a.on("data", (d) => { const l = (left + d).split("\n"); left = l.pop(); l.forEach((x) => console.log(x)); }); a.on("end", () => r(/^exit 0$/.test(left) ? 0 : 1)); a.on("error", () => r(1)); }); q.on("error", (e) => { console.log("node dev.mjs did not answer: " + e.message); r(1); }); q.end(JSON.stringify(ask)); }); process.exit(code); }
  const code = await main(ask); await closeAll(); unserve(); process.exit(code);
}
