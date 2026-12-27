// What every suite in this folder is given. A suite exports a list of jobs, {name, run(t)}; run.mjs runs them side by side in one Chrome and
// one Safari engine. A job gets its own t:
//   t.ok(name, value, detail)        one check
//   t.open(url, options)             a page in a context of its own; options are Playwright's, plus browser: "safari" and init: a function
//   t.site, t.wiki                   the addresses of the front page and of the encyclopedia's pages, built in dist/
//   t.read(file)                     a file of this folder, or "site/…", as text
//   t.shot(page, name, options)      a picture for a person to look at, only with SHOTS=<folder>
//   page.settle()                    in place of a fixed wait: returns when the page has nothing left to do
// Everything a job asks for is noted, so a job that passed is run again only when one of those files, or the job itself, has changed.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { browser } from "../scripts/browser.mjs";
export const root = path.resolve(import.meta.dirname, ".."),
  SITE = path.join(root, "dist");
const TYPES = {
  html: "text/html; charset=utf-8",
  css: "text/css",
  js: "text/javascript",
  json: "application/json",
  webp: "image/webp",
  png: "image/png",
  jpg: "image/jpeg",
  woff2: "font/woff2",
  wasm: "application/wasm",
  txt: "text/plain; charset=utf-8",
};
const SITES = { site: SITE, src: root },
  PORTS = {};
/** The file behind an address, found as the host finds it, or "" for a 404. */
const find = (site, u) => {
  const f = path.join(SITES[site], decodeURIComponent(u.split(/[?#]/)[0]));
  if (!f.startsWith(SITES[site])) return "";
  for (const x of [f, f + ".html", path.join(f, "index.html")]) if (fs.statSync(x, { throwIfNoEntry: false })?.isFile()) return x;
  return "";
};
const servers = [];
export const serve = async (at = {}) => {
  for (const site in SITES)
    if (!PORTS[site])
      await new Promise((r, no) => {
        const s = http
          .createServer((q, a) => {
            if (q.url === "/favicon.ico") {
              a.writeHead(204);
              return a.end();
            }
            const f = find(site, q.url);
            if (!f) {
              a.writeHead(404);
              return a.end("404");
            }
            a.writeHead(200, { "content-type": TYPES[f.split(".").pop()] || "application/octet-stream" });
            a.end(fs.readFileSync(f));
          })
          .on("error", no)
          .listen(at[site] || 0, "127.0.0.1", () => {
            PORTS[site] = s.address().port;
            servers.push(s);
            r();
          });
      });
  return PORTS;
};
export const unserve = () =>
  servers.splice(0).forEach((s) => {
    s.close();
    s.closeAllConnections();
  });
const sums = new Map(),
  sum = (f) => {
    if (!f) return "none";
    const s = fs.statSync(f, { throwIfNoEntry: false });
    if (!s) return "none";
    const k = f + s.size + s.mtimeMs + s.ino;
    if (!sums.has(k)) sums.set(k, createHash("sha1").update(fs.readFileSync(f)).digest("base64").slice(0, 12));
    return sums.get(k);
  };
/** What is behind each noted address now: {address: fingerprint}. */
const print = (k) => {
  const i = k.indexOf(":");
  if (k.startsWith("list:"))
    return createHash("sha1")
      .update(fs.readdirSync(path.join(root, k.slice(5))).join())
      .digest("base64")
      .slice(0, 12);
  return sum(find(k.slice(0, i), k.slice(i + 1)));
};
export const prints = (keys) => Object.fromEntries([...keys].sort().map((k) => [k, print(k)]));

// Runs in every page before its own scripts: counts what the page has put off (short timers and frames), so settle() can tell when it is done.
const watch = () => {
  const T = window.setTimeout,
    C = window.clearTimeout,
    R = window.requestAnimationFrame,
    X = window.cancelAnimationFrame,
    open = new Set(),
    w = { open, T, R };
  Object.defineProperty(window, "__put_off", { value: w });
  window.setTimeout = function (f, ms, ...a) {
    if (typeof f !== "function" || ms > 2000) return T(f, ms, ...a);
    const id = T(() => {
      open.delete("t" + id);
      f(...a);
    }, ms);
    open.add("t" + id);
    return id;
  };
  window.clearTimeout = (id) => {
    open.delete("t" + id);
    C(id);
  };
  window.requestAnimationFrame = (f) => {
    const id = R((n) => {
      open.delete("f" + id);
      f(n);
    });
    open.add("f" + id);
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    open.delete("f" + id);
    X(id);
  };
};
// Done means: nothing put off, no animation running, no picture on screen still loading, and two frames in a row with the same scroll positions.
const settled = async (max) => {
  const { open, T, R } = window.__put_off,
    frame = () =>
      new Promise((r) => {
        const t = T(r, 200);
        R(() =>
          T(() => {
            clearTimeout(t);
            r();
          }, 0),
        );
      }),
    end = performance.now() + max;
  const at = () =>
    [
      scrollX,
      scrollY,
      innerWidth,
      ...[...document.querySelectorAll("dialog[open],#mapbox,#mapv")].flatMap((e) => [e.scrollLeft, e.scrollTop]),
    ].join();
  let was = "",
    still = 0;
  await frame();
  while (performance.now() < end) {
    const now = at(),
      moving = document.getAnimations().some((a) => a.playState === "running" && a.effect?.getComputedTiming().iterations !== Infinity);
    still = now === was && !open.size && !moving && document.readyState !== "loading" ? still + 1 : 0;
    if (still > 1) return true;
    was = now;
    await frame();
  }
  return false;
};
const dress = (p) => {
  p.settle = async (max = 4000) => {
    for (let i = 0; ; i++)
      try {
        return (await p.evaluate(settled, max)) === true;
      } catch (e) {
        if (i > 3 || !/context was destroyed|navigat/i.test(e.message)) throw e;
        await p.waitForLoadState("domcontentloaded");
      }
  };
  p.errs = [];
  p.on("pageerror", (e) => p.errs.push(e.message));
};
const spare = new Map();
export const job = (name, done = [], quick = false) => {
  // Each file is fingerprinted when it is asked for, so a change made while the job runs is not taken for tested.
  const seen = new Set(done),
    asked = new Map(),
    note = (k) => {
      if (!asked.has(k)) asked.set(k, print(k));
    },
    bad = [],
    contexts = [],
    lent = [];
  let n = 0,
    last = performance.now();
  const site = (url) => {
    const u = new URL(url);
    for (const s in PORTS) if (u.port === String(PORTS[s]) && u.hostname === "127.0.0.1") return s + ":" + u.pathname;
    return "";
  };
  const base = (s) => `http://127.0.0.1:${PORTS[s]}/`;
  const t = {
    name,
    quick,
    partial: false,
    bad,
    asked,
    note,
    root,
    wiki: base("site") + "wiki/",
    site: base("site"),
    count: () => n,
    ok: (what, v, x = "") => {
      n++;
      if (process.env.TIMES) {
        const now = performance.now();
        if (now - last > +process.env.TIMES) console.log(`${Math.round(now - last)} ms before ${name}: ${what}`);
        last = now;
      }
      if (!v) bad.push(`${name}: ${what} ${(typeof x === "string" ? x : (JSON.stringify(x) ?? "")).slice(0, 500)}`);
      return !!v;
    },
    read: (f) => {
      const m = /^(site)\/(.*)/.exec(f),
        [s, p] = m ? [m[1], m[2]] : ["src", f];
      note(`${s}:/${p}`);
      return fs.readFileSync(path.join(SITES[s], p), "utf8");
    },
    // Files a job reads by itself, not through read(): a folder counts as the names in it and each file.
    reads: (...l) => {
      for (const f of l)
        if (fs.statSync(path.join(root, f)).isDirectory()) {
          note("list:" + f);
          for (const x of fs.readdirSync(path.join(root, f), { withFileTypes: true })) if (x.isFile()) note(`src:/${f}/${x.name}`);
        } else note("src:/" + f);
    },
    /** For a check that is the same for many things: those of `list` that have not passed yet with the files(x) they have now, and the files (or the styles, scripts, and fonts of folders) in `shared`. */
    unseen: (list, files, shared = []) => {
      const spot = (f) => {
          const m = /^(site)\/(.*)/.exec(f);
          return m ? m[1] + ":/" + m[2] : "src:/" + f;
        },
        all = shared
          .flatMap((f) => {
            const k = spot(f),
              d = path.join(SITES[k.split(":")[0]], k.slice(k.indexOf("/")));
            return fs.statSync(d).isDirectory()
              ? fs
                  .readdirSync(d, { withFileTypes: true })
                  .filter((x) => /\.(css|js|woff2)$/.test(x.name))
                  .map((x) => k + "/" + x.name)
              : [k];
          })
          .sort();
      const same = Object.values(prints(all)).join();
      all.forEach(note);
      return list.filter((x) => {
        const own = files(x).map(spot);
        own.forEach(note);
        const h = createHash("sha1")
          .update(x + own.map(print) + same)
          .digest("base64")
          .slice(0, 12);
        t.done.push(h);
        return !seen.has(h);
      });
    },
    done: [],
    json: (f) => JSON.parse(t.read(f)),
    async context({ browser: which = "chrome", init, ...o } = {}) {
      const c = await (await browser(which)).newContext(o);
      contexts.push(c);
      c.setDefaultTimeout(15000);
      await c.addInitScript(watch);
      if (init) await c.addInitScript(init);
      c.on("request", (r) => {
        const k = /^http/.test(r.url()) && site(r.url());
        if (k) (c.t || t).note(k);
      });
      c.on("page", dress);
      return c;
    },
    /** A page that another job may have used and put back: a new one takes half a second on a busy machine. For a job that touches the history length or routes, take t.context(). */
    async open(url, o = {}) {
      const key = JSON.stringify(o),
        had = o.init ? null : spare.get(key)?.pop();
      let p = had?.isClosed() ? null : had,
        c = p?.context();
      if (!p) {
        c = await t.context(o);
        contexts.splice(contexts.indexOf(c), 1);
        p = await c.newPage();
      }
      c.t = t;
      p.errs = [];
      lent.push([key, o, c, p]);
      if (url) await p.goto(url);
      return p;
    },
    shot: async (p, file, o = {}) => {
      if (process.env.SHOTS) {
        fs.mkdirSync(process.env.SHOTS, { recursive: true });
        await p.screenshot({ path: path.join(process.env.SHOTS, file + ".png"), ...o });
      }
    },
    /** ok: the job ended well, so its pages can be used again. */
    close: (ok = false) =>
      Promise.all([
        ...contexts.map((c) => c.close().catch(() => {})),
        ...lent.splice(0).map(async ([key, o, c, p]) => {
          if (!ok || o.init) return c.close().catch(() => {});
          try {
            for (const e of ["console", "dialog", "response"]) p.removeAllListeners(e);
            p.setDefaultTimeout(15000);
            if (o.viewport) await p.setViewportSize(o.viewport);
            if (!o.isMobile) await p.mouse.move(0, 0);
            await p.goto("about:blank");
            spare.set(key, [...(spare.get(key) || []), p]);
          } catch {
            await c.close().catch(() => {});
          }
        }),
      ]),
  };
  return t;
};
