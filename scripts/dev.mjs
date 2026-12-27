// Keeps both sites built and checked while you work: node dev.mjs [<clone of the history repo>]
//   http://localhost:8831/   the live site        http://localhost:8832/wiki/   the encyclopedia        (PORT=<n> for other numbers)
// Every save rebuilds what it changed, runs the quick checks it can reach (records, page text, the page check, the first screens, the changed articles), then
// the rest of the checks it can reach. A newer save takes over at once. It keeps one hidden browser open, and while it runs
// `node test/run.mjs …` hands its work to it, so that starts without waiting for a browser either. Never publishes.
import fs from "node:fs"; import http from "node:http"; import path from "node:path";
const dir = import.meta.dirname, S = path.join(dir, ".site"), note = path.join(S, "dev.json"), PORT = +process.env.PORT || 8831;
const { build } = await import("./build.mjs"), { browser, closeAll } = await import("./browser.mjs"), { run, main } = await import("./test/run.mjs"), { serve, unserve } = await import("./test/lib.mjs");
if (process.argv[2]) process.env.HISTORY = path.resolve(process.argv[2]);
fs.mkdirSync(S, { recursive: true }); await serve({ live: PORT, site: PORT + 1 }); await browser("chrome");
let turn = 0, owed = false, last = Promise.resolve(); const clock = () => new Date().toTimeString().slice(0, 8);
/** One thing at a time. A save or a command stops the work a save started; a command itself always runs to its end, and what it stopped goes on after it. */
const next = (f, guest = false) => { const mine = ++turn, stop = () => !guest && mine !== turn; return (last = last.catch(() => {}).then(() => (stop() ? null : f(stop)))); };
const work = async (stop, why) => { const t = performance.now(), sec = () => ((performance.now() - t) / 1000).toFixed(1) + " s", r = await build(); if (r.made.length || !r.ok) console.log(`${clock()} ${why}${r.ok ? "built" : "NOT BUILT"} in ${(r.ms / 1000).toFixed(1)} s${r.made.length ? ": " + r.made.join(", ") : ""}`);
  for (const p of r.problems) console.log("FAIL " + p); owed = stop(); if (!r.ok || owed) return; const say = (s) => console.log("  " + s);
  const q = await run({ quick: true, say, stop }); if (!stop() && q.ran) console.log(`  ${q.ok ? "looks right" : "look above"} after ${sec()}; the longer checks follow`); if (!stop()) await run({ say, stop }); owed = stop(); };
const saved = new Set(); let soon; const MADE = /^(\.|data\.json|preview\.html|check\.html|node_modules|changes\/)|\/\.|~$/;
const stir = (f) => { if (!f || MADE.test(f)) return; if (/^(build|draw|mirror|browser|dev)\.mjs$|^test\/(lib|run)\.mjs$/.test(f)) console.log(`${clock()} ${f} changed: stop this and start it again to use it`); saved.add(f); clearTimeout(soon); soon = setTimeout(() => { const l = [...saved]; saved.clear(); next((stop) => work(stop, l.slice(0, 2).join(", ") + (l.length > 2 ? ` and ${l.length - 2} more` : "") + ": ")); }, 60); };
fs.watch(dir, { recursive: true }, (_, f) => stir(f)); const media = path.join(dir, "../../html/media/tools"); if (fs.existsSync(media)) fs.watch(media, () => stir("html/media/tools"));
// For test/run.mjs: the body is its arguments, the answer its lines and, last, its exit code.
const s = http.createServer(async (q, a) => { let b = ""; for await (const x of q) b += x; const code = await next((stop) => main(JSON.parse(b), (l) => a.write(l + "\n"), stop), true).catch((e) => (a.write(e.message + "\n"), 1)); a.end("exit " + (code ?? 1)); if (owed) next((stop) => work(stop, "")); }).listen(0, "127.0.0.1", () => fs.writeFileSync(note, JSON.stringify({ pid: process.pid, port: s.address().port })));
const end = async () => { turn++; fs.rmSync(note, { force: true }); await closeAll().catch(() => {}); unserve(); process.exit(0); }; process.on("SIGINT", end); process.on("SIGTERM", end);
console.log(`live site http://localhost:${PORT}/   encyclopedia http://localhost:${PORT + 1}/wiki/   (Ctrl-C to stop)`); next((stop) => work(stop, ""));
