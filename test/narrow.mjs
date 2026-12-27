// The first screens of the front page, the timeline, and an article from the smallest phone to a small laptop: nothing too wide, the name in the bar whole,
// the title in a few lines; then search and the full-screen map on a phone in the dark.
import fs from "node:fs";
import path from "node:path";
import { SITE } from "./lib.mjs";
const see = () => ({
  over: document.documentElement.scrollWidth - innerWidth,
  logo: ((l) => (l ? l.scrollWidth - l.clientWidth : 0))(document.querySelector(".logo")),
  lines: ((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)))(document.querySelector("h1")),
});
export default [
  [320, 568],
  [360, 640],
  [376, 667],
  [430, 850],
  [768, 900],
  [1024, 768],
].map(([w, h]) => ({
  name: "narrow " + w,
  quick: w === 360 || w === 1024,
  async run(t) {
    const m = w < 700,
      p = await t.open("", {
        browser: w === 376 ? "safari" : "chrome",
        viewport: { width: w, height: h },
        isMobile: m,
        hasTouch: m,
        deviceScaleFactor: m ? 2 : 1,
        colorScheme: w === 376 ? "dark" : "light",
      });
    for (const [k, u] of [
      ["encyclopedia", t.wiki],
      ["article", t.wiki + "krita"],
      ["timeline", t.wiki + "timeline"],
    ]) {
      await p.goto(u);
      await p.settle();
      const r = await p.evaluate(see);
      t.ok(k + " fits", r.over <= 0, r);
      t.ok(k + " name is whole", r.logo <= 0, r);
      t.ok(k + " title is short", !(r.lines > 4), r);
      await t.shot(p, `narrow-${k}-${w}`);
    }
    if (w === 376) {
      await p.goto(t.wiki);
      await p.settle();
      await p.fill("#q", "krita");
      await p.waitForSelector("#hits mark");
      t.ok("the main page has its search open", /Krita/.test(await p.textContent("#hits")));
      await t.shot(p, "narrow-find-home");
      await p.goto(t.wiki + "krita");
      await p.settle();
      t.ok("closed on other pages", !(await p.isVisible("#q")));
      await p.click("#fb");
      await p.fill("#q", "krita");
      await p.waitForSelector("#hits mark");
      t.ok("search opens and answers", /Krita/.test(await p.textContent("#hits")));
      await t.shot(p, "narrow-find");
      await p.click("#fb");
      t.ok("and closes", !(await p.isVisible("#q")));
      await p.goto(t.wiki);
      await p.settle();
      if (await p.$("#zfull")) {
        await p.click("#zfull");
        await p.settle();
        t.ok("full screen", !!(await p.$("#mapw.full")));
        await t.shot(p, "narrow-full");
        await p.click("#zfull");
        t.ok("and back", !(await p.$("#mapw.full")));
      }
      await p.evaluate(() => scrollTo(0, 1500));
      await p.settle();
      await t.shot(p, "narrow-down");
    }
    t.ok("no script error", !p.errs.length, p.errs);
  },
}));
