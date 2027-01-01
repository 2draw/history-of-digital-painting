// The encyclopedia in a browser: every page at a phone's width and a desktop's (nothing too wide, one h1, no script error), search, previews,
// contents that follow the scroll, and a random article. A page that passed at a width is looked at again only when it, or a style or
// script it uses, has changed.
import fs from "node:fs";
import path from "node:path";
import { SITE } from "./lib.mjs";
const pages = (t) => [
  ...new Set([
    "",
    "all",
    "articles",
    ...(fs.existsSync(path.join(SITE, "wiki/timeline.html")) ? ["timeline"] : []),
    ...t.json("site/wiki/index.json").map((x) => x[0]),
    ...fs.readdirSync(path.join(SITE, "wiki/image")).map((f) => "image/" + f.replace(/\.html$/, "")),
  ]),
];
/** The page, and the styles and scripts it names; the first page or the Timeline page draws the map too. */
const uses = (u) => {
  const f = "site/wiki/" + (u || "index") + ".html",
    h = fs.readFileSync(path.join(SITE, f.slice(5)), "utf8");
  return [f, ...new Set([...h.matchAll(/(?:href|src)="\/([^"?]+\.(?:css|js))"/g)].map((m) => "site/" + m[1]))];
};
const look = async ([list, w, h]) => {
  const f = document.createElement("iframe"),
    out = [];
  f.style.cssText = `position:fixed;inset:0;border:0;width:${w}px;height:${h}px`;
  document.body.append(f);
  for (const u of list) {
    await new Promise((r) => {
      f.onload = r;
      f.src = "/wiki/" + u;
    });
    const w = f.contentWindow,
      d = w.document,
      W = w.innerWidth;
    out.push({
      u,
      at: w.location.pathname,
      status: w.performance.getEntriesByType("navigation")[0]?.responseStatus,
      W,
      over: d.documentElement.scrollWidth - W,
      h1: d.querySelectorAll("h1").length,
      cut: [...d.querySelectorAll(".gal figure")].filter((f) => f.offsetWidth > f.parentElement.clientWidth + 1).length,
      wide: [...d.querySelectorAll("main *")]
        .filter((e) => !e.closest(".tw") && !e.closest("sup") && e.getBoundingClientRect().right > W + 1)
        .slice(0, 2)
        .map((e) => e.tagName + "." + e.className),
      // A row of pictures that scrolls settles on a picture, wherever it is left.
      loose: [...d.querySelectorAll(".gal,.trio")].filter((g) => {
        const end = g.scrollWidth - g.clientWidth;
        if (end < 2) return false;
        g.scrollLeft = g.children[0].offsetWidth * 0.7;
        const left = g.getBoundingClientRect().left;
        return g.scrollLeft < end - 1 && ![...g.children].some((c) => Math.abs(c.getBoundingClientRect().left - left) < 1.5);
      }).length,
    });
  }
  f.remove();
  return out;
};
const PARTS = 4,
  sweep = (w, h, phone) =>
    Array.from({ length: PARTS }, (_, i) => ({
      name: `wiki every page at ${w}, part ${i + 1}`,
      quick: true,
      async run(t) {
        const all = pages(t).filter((_, j) => j % PARTS === i),
          list = t.unseen(all, uses, ["site/fonts"]);
        t.ok("there are pages", all.length > 50, all.length);
        // Each page sits in a frame of this width: a new address in a frame takes a third of the time of a new page.
        // A new style reaches every page: the first answer looks at a few, and the rest follows.
        if (t.quick && list.length > 12) {
          list.length = 3;
          t.partial = true;
        }
        if (!list.length) return;
        const p = await t.open(t.site + "robots.txt", { viewport: { width: w, height: h }, isMobile: phone, hasTouch: phone });
        for (let k = 0; k < list.length; k += 10) {
          const some = list.slice(k, k + 10);
          for (const r of await p.evaluate(look, [some, w, h])) {
            t.ok("is there " + r.u, r.status === 200 && r.W === w, r);
            t.ok("fits " + r.u, r.over <= 0, r);
            t.ok("one h1 " + r.u, r.h1 === 1, r.h1);
            t.ok("picture rows settle on a picture " + r.u, r.loose === 0, r.loose);
            t.ok("extra pictures fit " + r.u, !r.cut, r.cut);
          }
          t.ok("no script error in " + some.join(", "), !p.errs.length, p.errs);
        }
      },
    }));
export default [
  ...sweep(1280, 900, false),
  ...sweep(375, 812, true),
  {
    name: "wiki search and previews",
    async run(t) {
      const p = await t.open(t.wiki, { viewport: { width: 1280, height: 900 } });
      await p.fill("#q", "procreate");
      await p.waitForSelector("#hits a");
      t.ok("search", (await p.textContent("#hits b")) === "Procreate");
      await t.shot(p, "wiki-search");
      await p.keyboard.press("Enter");
      await p.waitForURL("**/procreate");
      t.ok("Enter opens the first answer", true);
      await p.goto(t.wiki + "history");
      await p.hover('main a[href="/wiki/superpaint"]');
      const seen = await p
        .waitForFunction(() => document.querySelector("#pv img[src*=superpaint]") && document.querySelector("#pv").textContent.length > 20)
        .catch(() => null);
      t.ok("a preview shows", seen);
      await t.shot(p, "wiki-preview");
      t.ok("no script error", !p.errs.length, p.errs);
    },
  },
  {
    name: "wiki contents and random",
    async run(t) {
      const p = await t.open(t.wiki + "history", { viewport: { width: 1280, height: 900 } });
      await p.evaluate(() => document.getElementById("artificial-intelligence-2022-to-2026").scrollIntoView());
      await p.settle();
      t.ok("contents follow the scroll", /Artificial/.test(await p.textContent(".toc a.on")));
      await p.click("#rnd");
      await p.waitForURL((u) => !/history$/.test(u.pathname));
      t.ok("random", (await p.locator("h1").count()) === 1);
      t.ok("no script error", !p.errs.length, p.errs);
    },
  },
  // An article and a tool can't be taken for each other: the masthead, the label, the menu, the two lists, and the search.
  {
    name: "wiki articles and tools",
    async run(t) {
      const index = t.json("site/wiki/index.json"),
        arts = index.filter((x) => x[6] === "Article").map((x) => x[0]),
        p = await t.open(t.wiki + "articles", { viewport: { width: 1280, height: 900 } });
      t.ok("there are articles", arts.length > 4, arts);
      const at = () =>
        p.evaluate(() => ({
          label: document.querySelector(".kind .ty")?.textContent,
          head: !!document.querySelector(".ah"),
          h1: document.querySelector("h1").textContent,
          menu: document.querySelector(".nav [aria-current]")?.textContent,
        }));
      const listed = await p.$$eval(".acs a", (l) => l.map((a) => a.getAttribute("href").slice(6)));
      t.ok(
        "every article is on the Articles page, and only those",
        listed.length === arts.length && listed.every((x) => arts.includes(x)),
        listed,
      );
      for (const u of arts) {
        await p.goto(t.wiki + u);
        const r = await at();
        t.ok("an article looks like one: " + u, r.head && r.label === "Article" && r.menu === "Articles", r);
      }
      for (const [u, l] of [
        ["krita", "App"],
        ["sara", "Demo"],
        ["deviantart", "Site"],
        ["2draw", "Site"],
        ["kleki", "Webapp"],
        ["photoshop", "App"],
        ["feature/pressure", "Featureset"],
        ["category/apps-of-the-2020s", "Category"],
        ["category/new-in-2026", "Category"],
        ["maker/adobe", "Maker"],
      ]) {
        await p.goto(t.wiki + u);
        const r = await at();
        t.ok("not an article: " + u, !r.head && r.label === l && r.menu === "Apps", r);
      }
      for (const [u, l] of [
        ["articles", "Articles"],
        ["all", "Apps"],
        ["timeline", "Timeline"],
        ["feedback", "Feedback"],
      ]) {
        await p.goto(t.wiki + u);
        const on = await p.$$eval(".nav [aria-current]", (x) => x.map((a) => a.textContent));
        t.ok("the menu marks its own page: " + u, on.join() === l, on);
      }
      await p.goto(t.wiki + "all");
      t.ok(
        "no article among the tools",
        !(await p.$$eval(".ls a", (l) => l.map((a) => a.getAttribute("href").slice(6)))).some((x) => arts.includes(x)),
      );
      await p.goto(t.wiki);
      const kinds = (u) =>
          (/<p class="kind"><a class="ty"[^>]*>([^<]*)/.exec(fs.readFileSync(path.join(SITE, "wiki", u + ".html"), "utf8")) || [])[1],
        marks = await p.$$eval(".pal .go", (l) =>
          l.map((a) => [a.getAttribute("href").slice(6), a.querySelector(".ty")?.textContent || ""]),
        );
      t.ok(
        "front page: each badge says what it opens",
        marks.length === 9 && marks.every(([u, s]) => s === (["timeline", "all", "category/new-in-2026"].includes(u) ? "" : kinds(u))),
        marks,
      );
      await p.fill("#q", "how brushes work");
      await p.waitForSelector("#hits a em");
      t.ok("search labels an article", (await p.textContent("#hits a em")) === "Article");
      await t.shot(p, "wiki-search-article");
      t.ok("no script error", !p.errs.length, p.errs);
    },
  },
  // A picture's page says it is an image, goes back to its article, and steps through the pictures of that article only.
  ...[375, 1280].map((w) => ({
    name: "wiki picture page " + w,
    async run(t) {
      const p = await t.open(t.wiki + "how-drawing-tablets-work", { viewport: { width: w, height: 800 } }),
        mine = await p.$$eval('main figure a[href^="/wiki/image/"]', (l) => l.map((a) => a.getAttribute("href")));
      await p.click('main a[href="/wiki/image/cintiq"]');
      await p.waitForURL("**/image/cintiq");
      const see = () =>
        p.evaluate(() => {
          const b = document.querySelector(".vb").getBoundingClientRect(),
            k = [...document.querySelectorAll(".vb>*,.pn>*")].map((e) => e.getBoundingClientRect()),
            c = document.querySelector(".ct").getBoundingClientRect(),
            n = document.querySelector(".pn").getBoundingClientRect();
          return {
            count: document.querySelector(".ct").textContent,
            back: document.querySelector(".bk").getAttribute("href"),
            more: document.querySelector("#more").textContent,
            same: [...document.querySelectorAll(".gal a,.pn a")].map((a) => a.getAttribute("href")),
            names: [...document.querySelectorAll(".gal figcaption")].map((x) => x.textContent),
            inside: k.every((r) => r.left >= 0 && r.right <= innerWidth),
            apart: c.right <= n.left && document.querySelector(".ct").scrollWidth <= Math.ceil(c.width),
            top: document.querySelector(".full").getBoundingClientRect().top,
            tall: b.height,
          };
        });
      const r = await see();
      t.ok("says which image it is", /^Image 4 of [7-9]$/.test(r.count), r.count);
      t.ok("goes back to the article", r.back === "/wiki/how-drawing-tablets-work", r.back);
      t.ok("more images are named for the article", r.more === "More images in How drawing tablets work", r.more);
      t.ok("and are all in it", r.same.length > 6 && r.same.every((x) => mine.includes(x)), r.same);
      t.ok("each under its own name", r.names.includes("KoalaPad") && !r.names.includes("Wacom Cintiq 13HD"), r.names);
      t.ok("the bar fits", r.inside && r.apart, r);
      t.ok("the picture is near the top", r.top < 140, r.top);
      await p.click(".pn a:last-child");
      await p.waitForURL((u) => !/cintiq$/.test(u.pathname));
      t.ok("next", /^Image 5 of /.test(await p.textContent(".ct")));
      await p.click(".bk");
      await p.waitForURL("**/how-drawing-tablets-work");
      t.ok("no script error", !p.errs.length, p.errs);
    },
  })),
  // STYLE.md: a button's name and its small line each fit on one line, and no two buttons on a page read the same.
  // A list of apps goes by year or by name, and the next page keeps the order that was picked.
  ...[375, 1280].map((w) => ({
    name: "wiki list order " + w,
    quick: true,
    async run(t) {
      const p = await t.open(t.wiki + "category/browser-drawing-apps", { viewport: { width: w, height: 800 } }),
        see = () =>
          p.evaluate(() => ({
            on: document.querySelector(".ord [aria-pressed=true]").textContent,
            rows: [...document.querySelectorAll(".tl tbody tr")].map((r) => [
              r.querySelector("a").textContent,
              parseInt(r.cells[1].textContent.replace(/^\D+/, "")),
            ]),
          }));
      const by = (l, f) => l.every((x, i) => !i || f(l[i - 1], x) <= 0),
        a = await see();
      t.ok(
        "its closest neighbors are at the top",
        (await p.$$eval(".near a", (l) => l.map((x) => x.textContent))).join() ===
          "Oekaki applets and boards,Shared canvases,Drawing communities",
      );
      t.ok(
        "Java and Flash apps are here",
        ["OekakiBBS", "Lascaux Sketch", "Sumo Paint"].every((x) => a.rows.some((r) => r[0] === x)),
        a.rows.slice(0, 12),
      );
      t.ok("starts by year", a.on === "By year" && a.rows.length > 20 && by(a.rows, (x, y) => x[1] - y[1]), a);
      await p.click(".ord button:last-child");
      const b = await see();
      t.ok(
        "A to Z",
        b.on === "A to Z" &&
          b.rows.length === a.rows.length &&
          by(b.rows, (x, y) => x[0].localeCompare(y[0], "en", { sensitivity: "base", numeric: true })),
        b.rows.slice(0, 12),
      );
      await t.shot(p, "wiki-order");
      await p.emulateMedia({ colorScheme: "dark" });
      const c0 = await p.$eval(".ord [aria-pressed=true]", (b) => {
        const s = getComputedStyle(b),
          l = (c) => {
            const [r, g, b] = c
              .match(/[\d.]+/g)
              .slice(0, 3)
              .map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          },
          [x, y] = [l(s.color), l(s.backgroundColor)].sort((a, b) => b - a);
        return (x + 0.05) / (y + 0.05);
      });
      t.ok("the picked order can be read in the dark", c0 >= 4.5, c0);
      await p.goto(t.wiki + "category/open-source-apps");
      t.ok("the next list keeps it", (await see()).on === "A to Z");
      await p.click(".ord button:first-child");
      const c = await see();
      t.ok("and back", c.on === "By year" && by(c.rows, (x, y) => x[1] - y[1]), c.rows.slice(0, 12));
      t.ok("no script error", !p.errs.length, p.errs);
    },
  })),
  // Odd facts: six on each load, and all of them before any repeat.
  ...[375, 1280].map((w) => ({
    name: "wiki odd facts " + w,
    quick: true,
    async run(t) {
      const p = await t.open(t.site + "/", { viewport: { width: w, height: 800 } }),
        see = () =>
          p.evaluate(() => [...document.querySelectorAll(".facts li")].filter((e) => e.checkVisibility()).map((e) => e.textContent)),
        all = await p.$$eval(".facts li", (l) => l.map((e) => e.textContent)),
        sets = [await see()];
      while (sets.length <= all.length / 6) {
        await p.reload();
        sets.push(await see());
      }
      const last = sets.pop();
      t.ok(
        "six at a time",
        sets.every((s) => s.length === 6),
        sets.map((s) => s.length),
      );
      t.ok("every fact comes up before any repeat", new Set(sets.flat()).size === all.length && new Set(all).size === all.length, sets);
      t.ok("then the first ones again", last[0] === sets[0][0], last);
      t.ok("without scripts, the first six", (await (await fetch(t.site + "/")).text()).match(/<ul class="facts">/g)?.length === 1);
      t.ok("no script error", !p.errs.length, p.errs);
    },
  })),
  // The letters on the list of apps: one row at every width, a tap lands on its heading, and a slide runs through the list.
  ...[320, 375, 600, 1280].map((w) => ({
    name: "wiki letters " + w,
    quick: true,
    async run(t) {
      const p = await t.open(t.wiki + "all", { viewport: { width: w, height: 800 } }),
        at = (l) =>
          p.evaluate((l) => {
            const h = document.getElementById("l-" + l).getBoundingClientRect(),
              z = document.querySelector(".az").getBoundingClientRect();
            return {
              gap: Math.round(h.top - z.bottom),
              top: Math.round(z.top),
              on: document.querySelector(".az [aria-current]").textContent,
            };
          }, l);
      const s = await p.evaluate(() => {
        const l = [...document.querySelectorAll(".az a")];
        return {
          rows: new Set(l.map((a) => Math.round(a.getBoundingClientRect().top))).size,
          cut: l.filter((a) => a.scrollWidth > Math.ceil(a.getBoundingClientRect().width)).length,
          tall: l[0].offsetHeight,
        };
      });
      t.ok("one row, nothing cut, tall enough to press", s.rows === 1 && !s.cut && s.tall >= 44, s);
      const near = (g) => g.gap >= -1 && g.gap < 30;
      await p.click('.az a[href="#l-K"]');
      await p.waitForFunction(() => document.querySelector(".az [aria-current]").textContent === "K");
      const k = await at("K");
      t.ok("a tap lands on its heading, under the letters", near(k), k);
      await t.shot(p, "wiki-letters-" + w);
      const mid = async (l) => {
        const b = await p.locator(`.az a[href="#l-${l}"]`).boundingBox();
        return [b.x + b.width / 2, b.y + b.height / 2];
      };
      await p.mouse.move(...(await mid("K")));
      await p.mouse.down();
      await p.mouse.move(...(await mid("P")), { steps: 6 });
      const g = await at("P");
      t.ok("a slide goes along", near(g) && g.on === "P", g);
      await p.mouse.up();
      await p.waitForTimeout(80);
      const u = await at("P");
      t.ok("and stays where it stops", near(u) && u.on === "P", u);
      t.ok("no script error", !p.errs.length, p.errs);
    },
  })),
  // STYLE.md: the site's name shows once on the main page. On a computer the search and the menu come under it, then stay in view.
  ...[320, 375, 541, 700, 701, 861, 1000, 1264, 1280].map((w) => ({
    name: "wiki front bar " + w,
    quick: true,
    async run(t) {
      const p = await t.open(t.site + "/", { viewport: { width: w, height: 800 } }),
        see = () =>
          p.evaluate(() => {
            const r = (s) => document.querySelector(s).getBoundingClientRect(),
              h = document.querySelector(".words h1"),
              l = document.querySelector(".logo");
            return {
              title: r(".words h1").height > 5,
              lines: Math.round(h.offsetHeight / parseFloat(getComputedStyle(h).lineHeight)),
              logo: l.checkVisibility(),
              bar: Math.round(r(".bar").top),
              under: r(".bar").top >= r(".words").bottom - 1,
              over: document.documentElement.scrollWidth - innerWidth,
            };
          });
      const a = await see();
      t.ok("the name shows once", a.title !== a.logo, a);
      t.ok("the title is big and shows", a.title && !a.logo, a);
      t.ok("on one line, or two on a phone, nothing too wide", a.lines === (w < 541 ? 2 : 1) && a.over <= 0, a);
      t.ok("the bar is under the title", a.under, a);
      await p.evaluate(() => scrollTo(0, 600));
      await p.waitForTimeout(80);
      const b = await see();
      t.ok("the bar stays in view", b.bar === 0, b);
      {
        await p.fill("#q", "krita");
        await p.waitForSelector("#hits a");
        const h = await p.evaluate(() => {
          const b = document.querySelector("#hits a").getBoundingClientRect();
          return !!document.elementFromPoint(b.x + 20, b.y + 10)?.closest("#hits");
        });
        t.ok("what it finds is on top of the tiles", h);
        await p.goto(t.site + "/#main");
        t.ok("Skip to the page has a place to go", await p.evaluate(() => !!document.getElementById("main")?.checkVisibility()));
      }
      t.ok("no script error", !p.errs.length, p.errs);
    },
  })),
  {
    name: "wiki changelog",
    quick: true,
    async run(t) {
      const p = await t.open(t.site + "/wiki/changes", { viewport: { width: 375, height: 800 } });
      const r = await p.evaluate(() => ({
        raw: /\]\(/.test(document.querySelector("main").textContent),
        days: document.querySelectorAll("main h2").length,
        over: document.querySelectorAll("main h2+p").length,
        open: document.querySelectorAll(".log[open]").length,
        tall: document.querySelector(".log summary").getBoundingClientRect().height,
        links: [...document.querySelectorAll("main a")].map((a) => a.getAttribute("href")),
      }));
      t.ok("links are links", !r.raw && r.links.includes("/wiki/history"), r);
      t.ok("every day has an overview, its details closed", r.days > 0 && r.days === r.over && !r.open, r);
      t.ok("the button is 44 px tall", r.tall >= 44, r.tall);
      await p.click(".log summary");
      t.ok("a click opens the details", await p.evaluate(() => document.querySelector(".log li").checkVisibility()));
    },
  },
  // STYLE.md: the footer holds only what the menu doesn't.
  {
    name: "wiki footer",
    quick: true,
    async run(t) {
      const p = await t.open(t.wiki + "krita", { viewport: { width: 1280, height: 800 } }),
        at = (s) => p.$$eval(s, (l) => l.map((a) => a.getAttribute("href"))),
        menu = await at(".nav a"),
        foot = await at(".foot p:last-child a");
      t.ok("there are both", menu.length > 3 && foot.length > 2, { menu, foot });
      t.ok("nothing twice", !foot.some((x) => menu.includes(x)), { menu, foot });
    },
  },
  {
    name: "no commission links",
    quick: true,
    async run(t) {
      const paid =
          /[?&](at|ct|pt|itsct|itscg|tag|ref|aff\w*|irclickid|clickid|partner|utm_\w+|ascsubtag|linkcode)=|\/\/(amzn\.to|geni\.us|prf\.hn|\w+\.(sjv|pxf)\.io|click\.linksynergy|www\.shareasale)/i,
        all = t
          .json("site/data.json")
          .tools.flatMap((x) => [x.url, ...(x.try || []).map((y) => y.url), ...x.sources.map((y) => y.url)])
          .filter(Boolean);
      t.ok("there are links", all.length > 1000, all.length);
      t.ok(
        "none pays us",
        !all.some((u) => paid.test(u)),
        all.filter((u) => paid.test(u)),
      );
    },
  },
  ...[
    [320, true],
    [376, true],
    [1280, false],
  ].map(([w, phone]) => ({
    name: "wiki buttons at " + w,
    quick: true,
    async run(t) {
      const lists = t
        .json("site/wiki/index.json")
        .map((x) => [
          x[0],
          (/<ul class="try">.*?<\/ul>/s.exec(fs.readFileSync(path.join(SITE, "wiki", x[0] + ".html"), "utf8")) || [""])[0],
        ])
        .filter((x) => x[1]);
      t.ok("there are buttons", lists.length > 100, lists.length);
      const p = await t.open(t.wiki + "kidpix", { viewport: { width: w, height: 800 }, isMobile: phone, hasTouch: phone });
      await p.evaluate(() => document.fonts.ready);
      const r = await p.evaluate((lists) => {
        const box = document.querySelector(".box .try"),
          lines = (n) => {
            const g = document.createRange();
            g.selectNodeContents(n);
            return new Set([...g.getClientRects()].map((q) => Math.round(q.top))).size;
          },
          wraps = [],
          same = [];
        for (const [id, h] of lists) {
          box.innerHTML = h.replace(/^<ul class="try">|<\/ul>$/g, "");
          const said = new Set();
          for (const s of box.querySelectorAll("a>span")) {
            const sm = s.querySelector("small"),
              text = s.textContent;
            if (lines(s.firstChild) > 1 || (sm && lines(sm.lastChild) > 1)) wraps.push(id + ": " + text);
            if (said.has(text)) same.push(id + ": " + text);
            said.add(text);
          }
        }
        return { wraps, same };
      }, lists);
      t.ok("no button wraps", !r.wraps.length, r.wraps);
      t.ok("no two buttons read the same", !r.same.length, r.same);
    },
  })),
  // A feature's name stays on one line, with its footnotes, on every app's page.
  ...[
    [376, true],
    [430, true],
    [768, false],
    [1280, false],
  ].map(([w, phone]) => ({
    name: "wiki featureset at " + w,
    quick: true,
    async run(t) {
      const lists = t
        .json("site/wiki/index.json")
        .map((x) => [x[0], (/<dl class="ft">(.*?)<\/dl>/s.exec(fs.readFileSync(path.join(SITE, "wiki", x[0] + ".html"), "utf8")) || [])[1]])
        .filter((x) => x[1]);
      t.ok("there are lists", lists.length > 150, lists.length);
      const p = await t.open(t.wiki + "krita", { viewport: { width: w, height: 800 }, isMobile: phone, hasTouch: phone });
      await p.evaluate(() => document.fonts.ready);
      const r = await p.evaluate((lists) => {
        const box = document.querySelector(".ft"),
          out = [];
        for (const [id, h] of lists) {
          box.innerHTML = h;
          for (const li of box.querySelectorAll("li:not(.nt)")) {
            const g = document.createRange();
            g.selectNodeContents(li.querySelector("a:not(sup a)"));
            const a = [...g.getClientRects()],
              s = li.querySelector("sup:last-of-type")?.getBoundingClientRect();
            if (new Set(a.map((q) => Math.round(q.top))).size > 1 || (s && s.top > a[0].bottom)) out.push(id + ": " + li.textContent);
          }
        }
        return out;
      }, lists);
      t.ok("no feature's name wraps", !r.length, r.length + " wrap: " + r.slice(0, 8).join(" | "));
    },
  })),
  // Pictures to look at, nothing to check.
  ...(process.env.SHOTS
    ? [
        {
          name: "wiki pictures",
          async run(t) {
            const d = await t.open(t.wiki + "krita", { viewport: { width: 1280, height: 900 }, colorScheme: "dark" });
            await d.settle();
            await t.shot(d, "wiki-dark");
            t.ok("taken", true);
            const z = await t.open("", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
            for (const u of ["kleki", "ai-built"]) {
              await z.goto(t.wiki + u);
              await z.settle();
              await t.shot(z, "wiki-" + u, { fullPage: true, clip: { x: 0, y: 0, width: 390, height: 3400 } });
            }
          },
        },
      ]
    : []),
];
