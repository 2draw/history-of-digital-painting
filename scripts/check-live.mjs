// Checks the live site after a publish: every page and old address answers, and the main pages work in Chrome and Safari's engine.
//   node scripts/check-live.mjs
import { browser, closeAll } from "./browser.mjs";
const L = "https://history-of-digital.2draw.net";
let n = 0,
  f = 0;
const ok = (x, m) => {
    n++;
    x || (f++, console.log("FAIL", m));
  },
  H = (u) => fetch(u, { redirect: "manual", headers: { "user-agent": "research-reader/1.0" } });
const map = await (await fetch(L + "/sitemap.xml")).text(),
  urls = [...map.matchAll(/<loc>([^<]*)/g)].map((m) => m[1]);
ok(urls.length > 320, "sitemap " + urls.length);
const ids = urls.map((u) => u.replace(L + "/wiki/", "")).filter((x) => /^[\w-]+$/.test(x));
const q = [
  ...urls.map((u) => [u, 200]),
  ...["krita", "paintbbs", "2draw", "photoshop", "paint-irl"]
    .filter((x) => ids.includes(x))
    .map((x) => [L + "/tools/" + x + "/", 301, L + "/wiki/" + x]),
  [L + "/tools/", 301, L + "/wiki/all"],
  [L + "/changes/", 301, L + "/wiki/changes"],
  [L + "/feedback/", 301, L + "/wiki/feedback"],
  [L + "/wiki/", 301, L + "/"],
  ["http://history-of-digital.2draw.net/tools/krita/", 301, L + "/wiki/krita"],
  [L + "/wiki/category/browser-drawing-tools", 301, L + "/wiki/category/browser-drawing-apps"],
  [L + "/wiki/category/apps-by-adobe", 301, L + "/wiki/maker/adobe"],
  [L + "/data.json", 200],
  [L + "/robots.txt", 200],
  [L + "/social/card.jpg", 200],
  [L + "/wiki/construction.gif", 200],
  [L + "/nothing-here", 404],
];
await Promise.all(
  [0, 1, 2, 3, 4, 5].map(async () => {
    let x;
    while ((x = q.shift())) {
      const r = await H(x[0]);
      await r.arrayBuffer();
      ok(r.status === x[1] && (!x[2] || r.headers.get("location") === x[2]), x[0] + " " + r.status + " " + r.headers.get("location"));
    }
  }),
);
await Promise.all(
  [
    ["chrome", 1280],
    ["safari", 376],
    ["safari", 604],
  ].map(async ([e, w]) => {
    const b = await browser(e),
      p = await b.newPage({ viewport: { width: w, height: 860 } }),
      er = [];
    p.on("pageerror", (x) => er.push(x.message));
    const id = e + w + " ";
    await p.goto(L + "/");
    await p.waitForTimeout(900);
    const s = await p.evaluate(() => ({
      gif: document.querySelector(".uc img")?.naturalWidth,
      says: document.querySelector(".uc")?.innerText,
      over: document.documentElement.scrollWidth - innerWidth,
      no: /noindex/.test(document.head.innerHTML),
      broken: [...document.images].filter((i) => i.complete && !i.naturalWidth).length,
    }));
    ok(s.gif === 40 && /Under construction/.test(s.says) && s.over <= 0 && !s.no && !s.broken, id + JSON.stringify(s));
    await p.goto(L + "/#paintbbs");
    await p.reload();
    await p.waitForURL(L + "/wiki/paintbbs", { timeout: 6000 }).catch(() => {});
    ok(p.url() === L + "/wiki/paintbbs", id + p.url());
    await p.goto(L + "/wiki/sara");
    ok(
      /^Demo\s+2026–present$/.test((await p.innerText(".kind")).trim()) && /^By Matěj Zeman · Updated /.test(await p.innerText(".upd")),
      id + "demo",
    );
    await p.goto(L + "/wiki/timeline");
    await p.waitForSelector("#mapv svg", { timeout: 8000 }).catch(() => {});
    ok(await p.locator("#mapv svg").count(), id + "timeline");
    await p.goto(L + "/wiki/timeline?tags=open-source,ipad");
    await p.waitForSelector("#mapw[data-ready]", { timeout: 8000 }).catch(() => {});
    ok((await p.innerText(".mf summary")) === "Filter (2)" && (await p.locator("#mapv a.nd2").count()) < 20, id + "filters");
    await p.click(".go summary");
    ok((await p.locator(".go li button").count()) > 2, id + "sections");
    await p.goto(L + "/wiki/all");
    ok((await p.innerText("h1")) === "Apps and sites", id + "title");
    await p.goto(L + "/wiki/search?q=watercolor");
    await p.waitForTimeout(1500);
    ok((await p.locator("#srl li").count()) > 5, id + "search");
    ok(!er.length, id + er);
    await p.close();
  }),
);
await closeAll();
console.log(n + " checks on the live site, " + f + " failed");
process.exit(f ? 1 : 0);
