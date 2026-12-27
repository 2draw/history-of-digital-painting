// Builds the site in dist/ and runs its checks, side by side, and only those that something changed since they last passed can reach.
//   node test/run.mjs [<suite> …]     suites are the files in this folder: map menu narrow records site split structure tags wiki words private editor
//   --all        every check, whatever passed before (before a publish)      --list   says what would run, and why
//   --quick      only the quick ones: records, structure, the first screens at two widths, and the changed articles (a few if there are many)
//   --no-build   the site as it is in dist/
//   SHARD=1/3    a third of them, for several computers at once
//   JOBS=4       how many at once      SHOTS=<folder>   keeps pictures to look at
// Exits 1 when anything fails.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { FULL } from "../site/lib/base.mjs";
import { closeAll } from "../scripts/browser.mjs";
import { job, prints, serve, unserve, root } from "./lib.mjs";
const cache = path.join(root, ".cache/tests"),
  here = import.meta.dirname,
  NOT = new Set(["lib.mjs", "run.mjs"]);
export const suites = () =>
  fs
    .readdirSync(here)
    .filter((f) => f.endsWith(".mjs") && !NOT.has(f))
    .map((f) => f.slice(0, -4));
/** Runs the named suites (or all of them). Returns {ok, ran, skipped, checks, bad}. */
export async function run({ only = [], all = false, list = false, say = console.log, jobs = +process.env.JOBS || 4, quick = false } = {}) {
  const t0 = performance.now();
  await serve();
  fs.mkdirSync(cache, { recursive: true });
  const chrome = fs.statSync(process.env.CHROME || "/Applications/Google Chrome.app/Contents/Info.plist", {
      throwIfNoEntry: false,
    })?.mtimeMs,
    lib = fs.readFileSync(path.join(here, "lib.mjs")) + chrome,
    todo = [],
    bad = [];
  let checks = 0,
    skipped = 0;
  const wrong = only.filter((s) => !suites().includes(s));
  if (wrong.length) throw Error("no such suite: " + wrong.join(", ") + ". There are " + suites().join(", "));
  for (const s of only.length ? only : suites()) {
    const file = path.join(here, s + ".mjs"),
      code = createHash("sha1").update(lib).update(fs.readFileSync(file)).digest("hex");
    for (const j of (await import(file + "?" + code)).default) {
      const keep = path.join(
        cache,
        createHash("sha1")
          .update(s + j.name)
          .digest("hex")
          .slice(0, 16) + ".json",
      );
      let was = null;
      try {
        was = JSON.parse(fs.readFileSync(keep, "utf8"));
      } catch {}
      let why = !was ? "has not passed yet" : was.code !== code ? "its own code changed" : all ? "asked for" : "";
      if (!why) {
        const now = prints(Object.keys(was.files)),
          k = Object.keys(now).filter((k) => now[k] !== was.files[k]);
        if (k.length) why = `${k[0].replace(/^\w+:\//, "")}${k.length > 1 ? ` and ${k.length - 1} more` : ""} changed`;
      }
      if (!why) {
        skipped++;
        checks += was.checks;
        continue;
      }
      todo.push({ s, j, keep, code, why, ms: was?.ms || 5000, done: !all && was?.code === code ? was.done : [] });
    }
  }
  if (quick) {
    const n = todo.length;
    todo.splice(0, n, ...todo.filter((x) => x.j.quick || /^(records|structure)$/.test(x.s)));
  }
  if (process.env.SHARD) {
    const [k, n] = process.env.SHARD.split("/").map(Number);
    todo.splice(0, todo.length, ...todo.filter((_, i) => i % n === k - 1));
  }
  if (list) {
    for (const x of todo) say(`${x.j.name}: ${x.why}`);
    say(`${todo.length} to run, ${skipped} unchanged since they passed`);
    return { ok: true };
  }
  // The longest first, so none is left running alone at the end.
  todo.sort((a, b) => b.ms - a.ms);
  const slow = [],
    total = todo.length;
  let ran = 0;
  const one = async ({ j, keep, code, done }) => {
    const t = job(j.name, done, quick),
      t1 = performance.now();
    let timer;
    try {
      await Promise.race([j.run(t), new Promise((_, no) => (timer = setTimeout(() => no(Error("took more than 90 s")), 90000)))]);
    } catch (e) {
      t.ok("ran to its end", false, e.message.split("\n").slice(0, 3).join(" "));
    }
    clearTimeout(timer);
    await t.close(!t.bad.length);
    const ms = Math.round(performance.now() - t1);
    ran += t.count();
    slow.push([ms, j.name]);
    if (!t.count()) t.ok("checked something", false);
    if (t.bad.length) {
      bad.push(...t.bad);
      fs.rmSync(keep, { force: true });
      for (const b of t.bad.slice(0, 4)) say("FAIL " + b);
      if (t.bad.length > 4) say(`FAIL ${j.name}: and ${t.bad.length - 4} more`);
    } else if (t.asked.size && !t.partial)
      fs.writeFileSync(
        keep,
        JSON.stringify({ name: j.name, code, checks: t.count(), ms, done: t.done, files: Object.fromEntries(t.asked) }),
      );
  };
  await Promise.all(
    Array.from({ length: Math.min(jobs, todo.length) }, async () => {
      while (todo.length) await one(todo.shift());
    }),
  );
  if (!total && quick) return { ok: true, ran: 0 };
  slow.sort((a, b) => b[0] - a[0]);
  const s = ((performance.now() - t0) / 1000).toFixed(1);
  say(
    `${bad.length ? `${bad.length} FAILED` : "all passed"}: ${ran.toLocaleString("en-US")} checks in ${total} jobs, ${s} s (load ${os.loadavg()[0].toFixed(0)})${skipped ? `; ${skipped} jobs, ${checks.toLocaleString("en-US")} checks, unchanged since they passed` : ""}${
      slow.length
        ? `. Longest: ${slow
            .slice(0, 3)
            .map(([m, n]) => `${n} ${(m / 1000).toFixed(1)} s`)
            .join(", ")}`
        : ""
    }`,
  );
  return { ok: !bad.length, bad, slow, ran };
}
if (import.meta.main) {
  const args = process.argv.slice(2),
    flag = (f) => args.includes("--" + f);
  if (!FULL) {
    console.log("Some pictures are missing. Get them from the live site first: node scripts/pictures.mjs pull");
    process.exit(1);
  }
  if (!flag("no-build") && !flag("list")) {
    const b = spawnSync(process.execPath, [path.join(root, "site/build.mjs")], { cwd: root, encoding: "utf8" });
    if (b.status) {
      console.log("NOT BUILT\n" + b.stdout + b.stderr);
      process.exit(1);
    }
  }
  const r = await run({ only: args.filter((x) => x[0] !== "-"), all: flag("all"), list: flag("list"), quick: flag("quick") });
  await closeAll();
  unserve();
  process.exit(r.ok ? 0 : 1);
}
