// The site as a whole, around the encyclopedia: every address of the first version leads to a page that exists, what search engines read is
// right, and the under construction sign moves, or holds still for people who ask for less motion.
import fs from "node:fs";
import path from "node:path";
import { SITE } from "./lib.mjs";
import worker, { moved } from "../site/worker.js";
const HOST = "https://history-of-digital.2draw.net",
  there = (u) => {
    const f = path.join(SITE, u.split(/[?#]/)[0]);
    return [f, f + ".html", path.join(f, "index.html")].some((x) => fs.statSync(x, { throwIfNoEntry: false })?.isFile());
  };
const walk = (d) =>
  fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
export default [
  {
    name: "site old addresses",
    async run(t) {
      t.reads("site/worker.js");
      const old = [
        "/tools/",
        "/tools",
        "/changes/",
        "/changes",
        "/feedback/",
        "/wiki",
        "/wiki/",
        "/wiki/index",
        ...t.json("site/data.json").tools.map((x) => `/tools/${x.id}/`),
      ];
      t.ok("there are old addresses", old.length > 200, old.length);
      t.ok(
        "each leads to a page",
        !old.some((u) => !moved(u) || !there(moved(u))),
        old.filter((u) => !moved(u) || !there(moved(u))),
      );
      const cats = [
        "tools-of-the-1990s",
        "browser-drawing-tools",
        "open-source-tools",
        "discontinued-tools",
        "drawing-games-chats-and-communities",
      ].map((c) => "/wiki/category/" + c);
      t.ok(
        "renamed categories",
        cats.every((u) => there(moved(u))),
        cats.map((u) => moved(u)),
      );
      const makers = ["category/apps-by-adobe", "category/apps-by-2draw-net", "category/apps-by-claris", "maker/zynga"].map((u) =>
        moved("/wiki/" + u),
      );
      t.ok(
        "the lists by maker lead to the makers",
        makers.join() === "/wiki/maker/adobe,/wiki/maker/marcello-bastea-forte,/wiki/maker/apple,/wiki/maker/omgpop" &&
          makers.every(there) &&
          !moved("/wiki/category/apps-by-independent-makers"),
        makers,
      );
      const inTree = (id) =>
        [
          .../<!--tree-->(.*?)<!--\/tree-->/s
            .exec(fs.readFileSync(path.join(SITE, "wiki", id + ".html"), "utf8"))[1]
            .matchAll(/class="node(?: cur)?".*?<b>(.*?)<\/b>/g),
        ].map((m) => m[1]);
      t.ok(
        "a family tree keeps to the app's own line, and its parent's other apps",
        !inTree("lascauxpro").includes("Wacintaki Poteto") &&
          ["OekakiPoteto", "Lascaux Sketch", "Lascaux Pocket"].every((n) => inTree("lascauxpro").includes(n)) &&
          ["Wacintaki Poteto", "Lascaux Pro"].every((n) => inTree("oekakipoteto").includes(n)),
        [inTree("lascauxpro"), inTree("oekakipoteto")],
      );
      const under = (id) =>
        /<p class="upd">(.*?)Updated/.exec(fs.readFileSync(path.join(SITE, "wiki", id + ".html"), "utf8"))[1].replace(/<[^>]+>/g, "");
      const lines = ["photoshop", "painter", "freehand", "sketchbook", "twitter", "figma", "cosketch"].map(under);
      t.ok(
        "an app's maker is under its title",
        lines.join("|") ===
          "By Adobe · |By Fractal Design, MetaCreations, and Corel · |By Altsys and 3 others · |By Alias, Autodesk, and Sketchbook, Inc. · |By Jack Dorsey, Noah Glass, Biz Stone, and Evan Williams · ||",
        lines,
      );
      const by = (id) => /(?:Made by|Maker)<\/th><td>(.*?)<\/td>/.exec(fs.readFileSync(path.join(SITE, "wiki", id + ".html"), "utf8"))[1];
      t.ok(
        "an app names its makers and links to those with a page",
        by("photoshop").includes('<a href="/wiki/maker/adobe">Adobe</a>') &&
          by("lascauxpro").includes(
            '<a href="/wiki/maker/marcello-bastea-forte">Marcello Bastéa-Forte</a> (<a href="/wiki/maker/lascaux-studio">Lascaux Studio</a>)',
          ) &&
          by("paintbbs-neo").includes('funige and <a href="/wiki/maker/satopian">satopian</a>') &&
          !by("krita").includes("/wiki/maker/"),
        [by("photoshop"), by("lascauxpro"), by("paintbbs-neo")],
      );
      t.ok(
        "no page moves away from itself",
        !walk(path.join(SITE, "wiki"))
          .map((f) => "/" + path.relative(SITE, f).replace(/\.html$/, ""))
          .some((u) => u !== "/wiki/index" && moved(u)),
      );
      const env = { ASSETS: { fetch: async () => new Response("ok", { headers: { "x-kept": "1" } }) } },
        go = (u) => worker.fetch(new Request(u), env);
      const a = await go("http://history-of-digital.2draw.net/tools/krita/?a=1");
      t.ok(
        "http and an old address in one step",
        a.status === 301 && a.headers.get("location") === HOST + "/wiki/krita?a=1",
        a.headers.get("location"),
      );
      const b = await go(HOST + "/wiki/krita");
      t.ok("a page is served", b.status === 200 && b.headers.get("strict-transport-security") && b.headers.get("x-kept"), b.status);
    },
  },
  {
    name: "site search engines",
    async run(t) {
      const map = t.read("site/sitemap.xml"),
        urls = [...map.matchAll(/<loc>([^<]*)/g)].map((m) => m[1]),
        pics = [...map.matchAll(/<image:loc>([^<]*)/g)].map((m) => m[1]),
        at = (u) => u.replace(HOST, "") || "/";
      t.ok("a full sitemap", urls.length > 320 && pics.length > 200, [urls.length, pics.length]);
      t.ok(
        "nothing in it is missing",
        ![...urls, ...pics].some((u) => !there(at(u)) || moved(at(u)) === undefined || (moved(at(u)) && at(u) !== "/")),
        [...urls, ...pics].filter((u) => !there(at(u))),
      );
      t.ok("dates", (map.match(/<lastmod>\d{4}-\d\d-\d\d</g) || []).length === urls.length);
      const wrong = [],
        titles = new Map();
      for (const f of [
        "index.html",
        "404.html",
        ...walk(path.join(SITE, "wiki"))
          .filter((f) => f.endsWith(".html") && !f.includes("/map/"))
          .map((f) => path.relative(SITE, f)),
      ]) {
        const h = fs.readFileSync(path.join(SITE, f), "utf8"),
          u = f.replace(/\.html$/, "").replace(/^wiki\/index$|^index$/, ""),
          hidden = /^(404|wiki\/search|wiki\/image\/.*)$/.test(u),
          can = /<link rel="canonical" href="([^"]*)"/.exec(h)?.[1],
          no = /name="robots" content="noindex"/.test(h);
        if (hidden !== no) wrong.push(f + " is " + (no ? "hidden" : "shown"));
        if (hidden ? can : can !== HOST + "/" + u) wrong.push(`${f} says it is ${can}`);
        if (!hidden && !urls.includes(can)) wrong.push(f + " is not in the sitemap");
        if (!hidden) {
          const title = /<title>([^<]*)/.exec(h)[1];
          if (f !== "wiki/index.html") {
            if (titles.has(title)) wrong.push(`${f} and ${titles.get(title)} have one title`);
            titles.set(title, f);
          }
          try {
            JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(h)[1]);
          } catch {
            wrong.push(f + " has no structured data");
          }
          const img = /property="og:image" content="([^"]*)"/.exec(h)?.[1];
          if (!img || !there(at(img))) wrong.push(f + " has no picture to share");
        }
        if (h.includes('href="/wiki/"')) wrong.push(f + " links to the main page's old address");
      }
      t.ok("every page's address, title, and picture", !wrong.length, wrong.slice(0, 8));
      t.ok("robots", /Sitemap: https/.test(t.read("site/robots.txt")) && !/Disallow: \S/.test(t.read("site/robots.txt")));
      t.ok(
        "the search text may be kept",
        /\/wiki\/text\/\*\n  Cache-Control: public, max-age=31536000, immutable/.test(t.read("site/_headers")),
      );
    },
  },
  // What a link to any page shows on social sites and in messages.
  {
    name: "site cards",
    async run(t) {
      const wrong = [],
        used = new Map(),
        get = (h, k) => (new RegExp(`<meta (?:property|name)="${k}" content="([^"]*)"`).exec(h) || [])[1] || "",
        size = (b) => {
          for (let i = 2; i < b.length;) {
            const m = b[i + 1],
              n = b.readUInt16BE(i + 2);
            if (m >= 0xc0 && m <= 0xc2) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
            i += 2 + n;
          }
        };
      const files = [
        "index.html",
        ...walk(path.join(SITE, "wiki"))
          .filter((f) => f.endsWith(".html") && !f.includes("/map/"))
          .map((f) => path.relative(SITE, f)),
      ];
      t.ok("there are pages", files.length > 600, files.length);
      for (const f of files) {
        const h = fs.readFileSync(path.join(SITE, f), "utf8"),
          img = get(h, "og:image"),
          file = path.join(SITE, img.replace(HOST, "").split("?")[0]),
          home = /^(wiki\/)?index\.html$/.test(f);
        if (
          get(h, "og:title").length < 2 ||
          get(h, "og:description").length < 9 ||
          get(h, "description") !== get(h, "og:description") ||
          get(h, "og:image:alt").length < 5 ||
          get(h, "twitter:card") !== "summary_large_image"
        )
          wrong.push(f + ": words");
        if (!img.startsWith(HOST + "/") || !fs.existsSync(file)) {
          wrong.push(f + ": no card");
          continue;
        }
        const b = fs.readFileSync(file),
          s = size(b);
        if (b[0] !== 0xff || String(s) !== "1200,630" || b.length > 300000) wrong.push(`${f}: ${s}, ${b.length} bytes`);
        if (!home) {
          if (used.has(file)) wrong.push(`${f} and ${used.get(file)} share a card`);
          used.set(file, f);
          if (!/\?v=[0-9a-f]{8}$/.test(img)) wrong.push(f + ": no version");
        }
      }
      t.ok("every page has a card of its own, and words to go with it", !wrong.length, wrong.slice(0, 8));
    },
  },
  ...["chrome", "safari"].map((e) => ({
    name: "site front " + e,
    async run(t) {
      for (const [h, to] of [
        ["#oekaki", "/wiki/oekaki"],
        ["#timeline", "/wiki/timeline"],
        ["#paintbbs", "/wiki/paintbbs"],
        ["#table", "/wiki/all#featureset"],
        ["#odd-facts", "/#odd-facts"],
        ["#nothing-here", "/#nothing-here"],
      ]) {
        const p = await t.open(t.site + h, { browser: e, viewport: { width: 1280, height: 800 } }),
          want = t.site.replace(/\/$/, "") + to;
        await p.waitForURL(want, { timeout: 5000 }).catch(() => {});
        await p.settle();
        t.ok("old link " + h, p.url() === want, p.url());
      }
      for (const [w, less] of [
        [320, false],
        [376, false],
        [1280, false],
        [1280, true],
      ]) {
        const p = await t.open(t.site, {
          browser: e,
          viewport: { width: w, height: 800 },
          reducedMotion: less ? "reduce" : "no-preference",
        });
        await p.settle();
        const r = await p.evaluate(() => {
          const i = document.querySelector(".uc img"),
            b = document.querySelector(".uc").getBoundingClientRect();
          return {
            src: i.currentSrc,
            w: i.naturalWidth,
            top: b.top,
            h: b.height,
            below: document.querySelector(".pal").getBoundingClientRect().top - b.bottom,
            wide: document.documentElement.scrollWidth - innerWidth,
            says: document.querySelector(".uc").innerText,
          };
        });
        t.ok(
          `the sign at ${w}${less ? ", less motion" : ""}`,
          r.src.endsWith(less ? ".png" : ".gif") &&
            r.w === 40 &&
            /^Under construction\s+Built/.test(r.says) &&
            r.h < 130 &&
            r.below >= 0 &&
            r.wide <= 0,
          r,
        );
        await t.shot?.(p, `front-${e}-${w}`);
      }
    },
  })),
];
