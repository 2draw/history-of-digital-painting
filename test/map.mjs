// The encyclopedia's map and its search, in both engines: the map's picture, zoom, drag, wheel, pinch, groupings, full screen, lit links and
// previews, the keyboard; then answers, the results page, nicknames, and no answer.
const P = [
  ["chrome", 1280, 900],
  ["safari", 1280, 900],
  ["safari", 390, 844],
  ["chrome", 390, 844],
  ["safari", 667, 900],
];
const start = async (t, e, w, h) => {
  const mob = w < 700,
    ok = (c, m) => t.ok(m, c),
    c = await t.context({ browser: e, viewport: { width: w, height: h }, hasTouch: mob, isMobile: mob }),
    p = await c.newPage(),
    U = t.wiki;
  p.setDefaultTimeout(12000);
  p.on("response", (r) => r.status() >= 400 && ok(0, r.status() + " " + r.url()));
  await p.goto(U);
  return { mob, ok, c, p, U };
};
export default P.flatMap(([e, w, h]) => [
  // The map on a page of its own, /wiki/timeline.
  {
    name: `map ${e} ${w}`,
    async run(t) {
      const { mob, ok, c, p, U } = await start(t, e, w, h),
        TOOLS = t.json("site/data.json").tools.length;
      await p.goto(U);
      ok(!(await p.$("#mapw")), "no second map on the main page");
      await p.settle();
      const tile = await p.locator(".mapt").boundingBox();
      ok(tile.y < (w < 540 ? 500 : w < 700 ? 600 : 300), "map picture on the first screen " + tile.y);
      ok(await p.$eval(".mapt img", (i) => i.complete && i.naturalWidth > 300), "map picture loads");
      await p.click(".mapt a");
      await p.waitForURL(U + "timeline");
      await p.waitForSelector("#mapw[data-ready=type]");
      await p.settle();
      const top = await p.evaluate(() => scrollY),
        box = await p.locator("#mapv").boundingBox();
      ok(
        box.y > 0 && box.y < 125 && Math.abs(box.y + box.height - h) < 2 && box.width === w,
        "the map fills the window " + JSON.stringify(box),
      );
      ok(await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight), "only the map scrolls");
      await t.shot(p, `mp-${e}-${w}`);
      // A touch screen has no zoom buttons: a pinch does it, and the keys still work.
      const coarse = await p.evaluate(() => matchMedia("(pointer:coarse)").matches),
        by = async (k) => {
          if (coarse) {
            await p.focus("#mapv");
            await p.keyboard.press(k > 0 ? "+" : "-");
          } else await p.click(k > 0 ? "#zin" : "#zout");
          await p.settle();
        };
      ok((await p.isVisible("#zin")) === !coarse, "zoom buttons only without a touch screen");
      const st = () =>
        p.evaluate(() => {
          const v = document.querySelector("#mapv");
          return {
            s: parseFloat(v.querySelector("svg").style.width),
            x: v.scrollLeft,
            y: v.scrollTop,
            over: document.documentElement.scrollWidth - innerWidth,
          };
        });
      const a = await st();
      ok(a.over <= 0, "page too wide");
      ok((await p.$$eval("#mapv a.nd2", (l) => l.length)) === TOOLS, TOOLS + " tools " + (await p.$$eval("#mapv a.nd2", (l) => l.length)));
      await by(1);
      const z = await st();
      ok(z.s > a.s * 1.4, "zoom in " + a.s + " " + z.s);
      if (!mob) {
        await p.mouse.move(700, box.y + 300);
        await p.mouse.down();
        await p.mouse.move(600, box.y + 150, { steps: 4 });
        await p.mouse.up();
        const d = await st();
        ok(d.x - z.x > 90 && d.y - z.y > 140, "drag " + JSON.stringify([z, d]));
        ok(p.url() === U + "timeline", "a drag opens nothing");
        const y0 = (await st()).y;
        /* WebKit drops the first tick after a script has scrolled, on any page: a second one may be needed. */ for (
          let i = 0;
          i < 2 && (await st()).y <= y0;
          i++
        ) {
          await p.mouse.wheel(0, 200);
          await p.waitForFunction((y) => document.querySelector("#mapv").scrollTop > y, y0, { timeout: 1500 }).catch(() => {});
        }
        ok((await st()).y > y0, "wheel moves the map " + y0);
        await p.settle();
        if (e === "chrome") {
          await p.keyboard.down("Control");
          await p.mouse.wheel(0, -60);
          await p.keyboard.up("Control");
          await p.settle();
          ok(
            (await st()).s >= z.s && (await p.textContent("#zpc")) === "150%",
            "a trackpad pinch stops at 150% " + (await p.textContent("#zpc")),
          );
        }
      } else if (e === "chrome") {
        const cdp = await c.newCDPSession(p),
          y = box.y + 200,
          f = (d, t) =>
            cdp.send("Input.dispatchTouchEvent", {
              type: t,
              touchPoints:
                t === "touchEnd"
                  ? []
                  : [
                      { x: 190 - d, y, id: 1 },
                      { x: 190 + d, y, id: 2 },
                    ],
            });
        const q = await st();
        await f(30, "touchStart");
        for (const d of [40, 50, 60]) await f(d, "touchMove");
        await f(0, "touchEnd");
        await p.settle();
        const r = await st();
        ok(r.s > q.s && (await p.textContent("#zpc")) === "150%", "two fingers stop at 150% " + q.s + " " + r.s);
        await t.shot(p, `mp-pinch`);
      }
      if (mob) {
        while (!(await p.$eval("#zout", (b) => b.disabled))) {
          await by(-1);
        }
        ok(await p.$eval("#zfit", (b) => !b.offsetWidth), "no Fit on a phone");
        await by(1);
      } else await p.click("#zfit");
      await p.settle();
      if (!mob)
        ok(
          await p.evaluate(() => {
            const v = document.querySelector("#mapv");
            return Math.abs(v.scrollWidth - v.clientWidth) < 3;
          }),
          "fit shows the whole width",
        );
      if (mob) {
        ok((await p.$eval("#mapv", (v) => getComputedStyle(v).overflowY)) === "auto", "a finger moves the map");
      }
      if (e === "chrome") await t.shot(p, `mp-fit-${w}`);
      await (mob ? p.selectOption("#gsel", "family") : p.click("[data-group=family]"));
      await p.waitForSelector("#mapw[data-ready=family]");
      await (mob ? p.selectOption("#gsel", "decade") : p.click("[data-group=decade]"));
      await p.waitForSelector("#mapw[data-ready=decade]");
      await (mob ? p.selectOption("#gsel", "type") : p.click("[data-group=type]"));
      await p.waitForSelector("#mapw[data-ready=type]");
      await p.evaluate(() => document.querySelector("#mapv").scrollTo(0, 1500));
      await p.settle();
      ok(
        await p.evaluate(() => {
          const r = document.querySelector(".rule").getBoundingClientRect(),
            v = document.querySelector("#mapv").getBoundingClientRect();
          return Math.abs(r.top - v.top) < 2 && document.querySelectorAll(".rule text").length > 10;
        }),
        "the years stay at the top",
      );
      await p.click(".mk.ky summary");
      ok(await p.isVisible(".mk.ky .lg"), "key opens");
      const kb = await p.locator(".mk.ky .lg").boundingBox();
      ok(kb.x >= 0 && kb.x + kb.width <= w && kb.y + kb.height <= h, "key fits " + JSON.stringify(kb));
      await p.keyboard.press("Escape");
      ok(!(await p.isVisible(".mk.ky .lg")), "key closes");
      await (mob ? p.selectOption("#gsel", "family") : p.click("[data-group=family]"));
      await p.waitForSelector("#mapw[data-ready=family]");
      ok(/\?by=family$/.test(p.url()), "grouping is in the address");
      await by(1);
      await p.evaluate(() => document.querySelector("#mapv").scrollTo(80, 900));
      await p.settle();
      const k0 = await st();
      await p.evaluate(() => {
        location.href = "/wiki/krita";
      });
      await p.waitForURL("**/krita");
      await p.goBack();
      await p.waitForSelector("#mapw[data-ready=family]");
      await p.settle();
      const k1 = await st();
      ok(
        Math.abs(k0.s - k1.s) < 2 && Math.abs(k0.x - k1.x) < 3 && Math.abs(k0.y - k1.y) < 3,
        "Back lands on the same spot " + JSON.stringify([k0, k1]),
      );
      await p.goto(U + "timeline?by=decade");
      await p.waitForSelector("#mapw[data-ready=decade]");
      ok(1, "a link opens its grouping");
      await p.goto(U + "timeline");
      await p.waitForSelector("#mapw[data-ready=type]");
      await p.settle();
      if (!mob) {
        const nd = p.locator('#mapv a.nd2[href$="/chibipaint"]');
        await nd.scrollIntoViewIfNeeded();
        await nd.hover();
        ok((await p.$$eval("#mapv .lk2.on", (l) => l.length)) > 1, "links light up");
        await p.waitForSelector("#pv", { timeout: 8000 });
        if (e === "chrome") await t.shot(p, `mp-hover`);
        ok((await p.textContent("#pv .ty")) === "Webapp", "the preview says what kind of page it is");
        ok(await p.$$eval("#mapv .nd2", (l) => l.every((x) => +getComputedStyle(x).opacity === 1)), "nothing is dimmed");
        // The icon and its title are two shapes: going from one to the other keeps the preview.
        await p.evaluate(() => {
          window.gone = 0;
          new MutationObserver((m) =>
            m.forEach((x) =>
              x.removedNodes.forEach((y) => {
                if (y.id === "pv") gone++;
              }),
            ),
          ).observe(document.body, { childList: true });
        });
        const two = await p.$$eval('#mapv a[href$="/chibipaint"]', (l) =>
          l.map((x) => {
            const r = x.getBoundingClientRect();
            return [r.x + r.width / 2, r.y + r.height / 2];
          }),
        );
        ok(two.length === 2, "an icon and a title");
        for (const q of [two[1], two[0], two[1]]) await p.mouse.move(...q, { steps: 10 });
        ok((await p.evaluate(() => gone)) === 0 && !!(await p.$("#pv")), "no flicker from icon to title");
        // A sideways swipe past either end stays in the map, and one in the middle moves it.
        const sw = await p.evaluate(() => {
          const v = document.querySelector("#mapv"),
            f = (at, d) => {
              v.scrollLeft = at;
              return !v.dispatchEvent(new WheelEvent("wheel", { deltaX: d, deltaY: 0, bubbles: true, cancelable: true }));
            },
            r = [f(0, -40), f(1e6, 40), getComputedStyle(document.documentElement).overscrollBehaviorX];
          v.scrollLeft = 0;
          return r.join();
        });
        ok(sw === "true,true,none", "a swipe does not leave the page " + sw);
      }
      // The sections: every heading of the map, each reached from the menu, and the menu knows where the map is.
      {
        await p.click(".go summary");
        const l = await p.$$eval(".go li button", (l) => l.map((x) => x.textContent));
        ok(l.length > 8 && new Set(l).size > 8, "sections " + l.join());
        const gb = await p.locator(".go .lg").boundingBox();
        ok(gb.x >= 0 && gb.x + gb.width <= w && gb.y + gb.height <= h, "sections fit " + JSON.stringify(gb));
        await t.shot(p, `mp-go-${e}-${w}`);
        await p.keyboard.press("Escape");
        for (const i of [3, l.length - 1, 0]) {
          await p.click(".go summary");
          await p.locator(".go li button").nth(i).click();
          await p.settle();
          /* the smooth scroll is over: it has arrived, or 4 s have passed, and it no longer moves */ await p.evaluate(async (i) => {
            const v = document.querySelector("#mapv"),
              h = v.querySelectorAll("svg:not(.rule) :is(.ch,.eh)")[i],
              f = () => new Promise(requestAnimationFrame),
              t = performance.now(),
              there = () => {
                const y = h.getBoundingClientRect().top - v.getBoundingClientRect().top;
                return (y > 15 && y < 90) || v.scrollTop + v.clientHeight >= v.scrollHeight - 2;
              };
            for (let was = -1, same = 0; performance.now() - t < 4000 && !(there() && same > 5);) {
              await f();
              same = v.scrollTop === was ? same + 1 : 0;
              was = v.scrollTop;
            }
          }, i);
          const d = await p.evaluate((i) => {
            const v = document.querySelector("#mapv"),
              h = v.querySelectorAll("svg:not(.rule) :is(.ch,.eh)")[i].getBoundingClientRect(),
              r = v.getBoundingClientRect();
            return { top: h.top - r.top, end: v.scrollTop + v.clientHeight >= v.scrollHeight - 2, h: v.clientHeight };
          }, i);
          ok(d.top > 15 && (d.top < 90 || (d.end && d.top < d.h)), "goes to " + l[i] + " " + JSON.stringify(d));
          await p.click(".go summary");
          await p.settle();
          const c = await p.$$eval(".go li button", (l) => l.findIndex((x) => x.hasAttribute("aria-current")));
          ok(c === i || d.end, "marks " + l[i] + ", not " + l[c]);
          await p.keyboard.press("Escape");
        }
      }
      // The filters say the same as the list of apps, lay the map out again with only those, and stay when the grouping changes and in the address.
      {
        const seen = () => p.$$eval("#mapv a.nd2", (l) => l.filter((x) => +getComputedStyle(x).opacity === 1).length);
        ok((await seen()) === TOOLS, "nothing is filtered at first");
        const tall = () => p.$eval("#mapv svg:not(.rule)", (s) => +s.getAttribute("viewBox").split(" ")[3]),
          all = await tall();
        await p.click(".mf summary");
        const fb = await p.locator(".mf .lg").boundingBox();
        ok(fb.x >= 0 && fb.x + fb.width <= w && fb.y + fb.height <= h, "filters fit " + JSON.stringify(fb));
        await p.click(".mf [data-tag=open-source]");
        await p.click(".mf [data-tag=ipad]");
        await p.settle();
        const n = +/^\d+/.exec(await p.textContent("#fsay"))[0];
        ok(
          n > 3 && n < TOOLS / 3 && (await seen()) === n && (await tall()) < all / 3,
          "filters lay the map out again " + n + " " + (await seen()) + " " + (await tall()),
        );
        ok(
          await p.evaluate(() => {
            const on = new Set([...document.querySelectorAll("#mapv a.nd2")].map((x) => x.dataset.n));
            return (
              [...document.querySelectorAll("#mapv .lk2")].every(
                (l) => on.has(l.dataset.b) && (l.dataset.a[0] === "~" || on.has(l.dataset.a)),
              ) && document.querySelectorAll(".go li").length === document.querySelectorAll("#mapv svg:not(.rule) :is(.ch,.eh)").length
            );
          }),
          "no line to an app that is not there, and only their sections",
        );
        if (mob) ok(await p.$eval("#mapv", (v) => v.scrollWidth <= v.clientWidth + 2), "a few apps fit the phone");
        await t.shot(p, `mp-filter-${e}-${w}`);
        ok(
          await p.evaluate(() =>
            [...document.querySelectorAll("#mapv a.nd2")].some((x) => {
              const r = x.getBoundingClientRect();
              return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
            }),
          ),
          "one that fits is in the window",
        );
        await p.keyboard.press("Escape");
        ok(!(await p.isVisible(".mf .lg")) && (await p.textContent(".mf summary")) === "Filter (2)", "the button counts them");
        await (mob ? p.selectOption("#gsel", "org") : p.click("[data-group=org]"));
        await p.waitForSelector("#mapw[data-ready=org]");
        ok((await seen()) === n && /\?by=org&tags=open-source,ipad$/.test(p.url()), "they stay with another grouping " + p.url());
        await p.reload();
        await p.waitForSelector("#mapw[data-ready=org]");
        ok((await seen()) === n, "and after a reload");
        const q = await c.newPage();
        await q.goto(U + "all?tags=open-source,ipad");
        await q.settle?.();
        ok(
          (await q.$$eval(
            ".ls li",
            (l) => new Set(l.filter((x) => x.offsetParent).map((x) => x.querySelector("a").getAttribute("href"))).size,
          )) === n,
          "the list of apps finds as many",
        );
        await q.close();
        await p.click(".mf summary");
        await p.click("#fclr");
        ok((await seen()) === TOOLS && /\?by=org$/.test(p.url()), "clear");
        await p.keyboard.press("Escape");
      }
      await p.locator("#mapv a.nd2").first().focus();
      const href = await p.locator("#mapv a.nd2").first().getAttribute("href");
      await p.keyboard.press("Enter");
      await p.waitForURL("**" + href);
      ok(1, "opens article");
      ok(!p.errs.length, "script error " + p.errs);
    },
  },
  {
    name: `map search ${e} ${w}`,
    async run(t) {
      const { mob, ok, p, U } = await start(t, e, w, h);
      if (mob && !(await p.isVisible("#q"))) await p.click("#fb");
      await p.fill("#q", "sold in a paint can");
      await p.waitForFunction(() => document.querySelector("#hits mark"), null, { timeout: 15000 });
      ok(/^Corel Painter/.test(await p.textContent("#hits li")), "finds Painter: " + (await p.textContent("#hits li")).slice(0, 80));
      await t.shot(p, `sr-${e}-${w}`);
      await p.reload();
      if (mob && !(await p.isVisible("#q"))) await p.click("#fb");
      await p.fill("#q", "watercolor");
      await p.waitForFunction(() => document.querySelector("#hits mark"), null, { timeout: 15000 });
      await p.press("#q", "Enter");
      await p.waitForURL("**/search?q=watercolor");
      await p.waitForSelector("#srl li");
      ok((await p.$$eval("#srl li", (l) => l.length)) > 10, "results page");
      ok((await p.$$eval("#srl mark", (l) => l.length)) > 10, "marks");
      await t.shot(p, `sp-${e}-${w}`);
      if (mob && !(await p.isVisible("#q"))) await p.click("#fb");
      await p.fill("#q", "ms paint");
      await p.waitForFunction(
        () => /Microsoft Paint/.test(document.querySelector("#hits li")?.textContent) && document.querySelector("#hits mark"),
        null,
        { timeout: 8000 },
      );
      ok(/^Microsoft Paint/.test(await p.textContent("#hits li")), "nickname first");
      await p.press("#q", "Enter");
      await p.waitForURL("**/mspaint");
      if (mob && !(await p.isVisible("#q"))) await p.click("#fb");
      await p.fill("#q", "krita");
      await p.settle();
      await p.press("#q", "Enter");
      await p.waitForURL("**/krita");
      await p.goto(U + "search?q=zzqqx");
      await p.waitForFunction(() => /No page/.test(document.querySelector("#srn").textContent));
      ok(1, "nothing found");
      await p.goto(U + "history");
      await p.settle();
      if (mob) {
        const im = await p.$$eval(".th img", (l) => l.map((i) => [i.clientWidth / (i.naturalWidth || 1e9), i.clientHeight]));
        ok(
          im.every(([k, h]) => h <= 381),
          "picture heights " + JSON.stringify(im),
        );
        await p.evaluate(() => {
          document.querySelector("#touch-and-the-pencil-2008-to-2019").scrollIntoView();
        });
        await p.settle();
        await t.shot(p, `pic-${w}`);
      }
      ok(!p.errs.length, "script error " + p.errs);
    },
  },
]);
