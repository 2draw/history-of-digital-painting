// The contents menu, in Chrome and Safari's engine at three widths each: its form, opening it, picking every section, where
// the page lands, staying in view, and following the scroll in order.
const PAGES = ["wiki/krita", "wiki/chickenpaint", "wiki/history"];
export default [
  ["chrome", 390],
  ["chrome", 800],
  ["chrome", 1280],
  ["safari", 390],
  ["safari", 667],
  ["safari", 1280],
].flatMap(([e, w]) =>
  PAGES.map((u) => ({
    name: `menu ${e} ${w} ${u}`,
    async run(t) {
      const ok = (c, m) => t.ok(m, c),
        id = "",
        small = w <= 1000;
      const p = await t.open(t.site + u, { browser: e, viewport: { width: w, height: w < 700 ? 800 : 860 }, reducedMotion: "reduce" });
      await p.evaluate(() => document.fonts.ready.then(() => 1));
      await p.settle();
      const st = () =>
        p.evaluate(() => {
          const n = document.querySelector("nav.toc"),
            r = n.getBoundingClientRect(),
            o = n.querySelector("a.on");
          return {
            top: r.top,
            bottom: r.bottom,
            on: o?.textContent,
            cn: n.querySelector(".cn").textContent,
            open: n.firstElementChild.open,
            cls: n.className,
            y: scrollY,
            over: document.documentElement.scrollWidth - innerWidth,
            left: document.documentElement.scrollHeight - innerHeight - scrollY,
          };
        });
      let a = await st();
      ok(a.over <= 0, id + " too wide " + a.over);
      ok(a.cls.includes(small ? "sm" : "toc") && a.open === !small, id + " form " + a.cls);
      const names = await p.$$eval("nav.toc ol a", (l) => l.map((x) => x.textContent));
      ok(a.on === names[0], id + " starts at the first");
      for (let i = 1; i < names.length; i++) {
        if (small) {
          const y = (await st()).y;
          {
            const q = await p.locator("nav.toc summary").boundingBox();
            await p.mouse.click(q.x + 60, q.y + 15);
            await p.settle();
          }
          ok(Math.abs((await st()).y - y) < 2, id + " opening moved the page " + ((await st()).y - y));
        }
        {
          const q = await p.locator("nav.toc ol a").nth(i).boundingBox();
          await p.mouse.click(q.x + 20, q.y + 12);
        }
        await p.settle();
        a = await st();
        ok(a.on === names[i], id + " picked " + names[i] + " shows " + a.on);
        if (small) ok(!a.open && a.cn === names[i], id + " closes");
        const h = await p.evaluate(
          (i) => document.getElementById(document.querySelectorAll("nav.toc ol a")[i].hash.slice(1)).getBoundingClientRect().top,
          i,
        );
        ok(
          a.left < 3 || (h >= (small ? a.bottom - 2 : 50) && h < a.bottom + 60) || (!small && h < 130 && h > 50),
          id + " " + names[i] + " lands at " + Math.round(h) + " under " + Math.round(a.bottom),
        );
        if (a.y > 700 && a.left > 100) ok(a.top >= -1 && a.top < (w > 700 ? 90 : 3), id + " stays in view " + a.top);
      }
      await p.evaluate(() => scrollTo(0, 0));
      await p.keyboard.press("Shift");
      await p.settle();
      const seen = await p.evaluate(async () => {
        const o = [],
          n = document.querySelector("nav.toc"),
          f = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
        for (let y = 0; ; y += 250) {
          scrollTo(0, y);
          await f();
          await f();
          const s = n.querySelector("a.on")?.textContent;
          if (o.at(-1) !== s) o.push(s);
          if (document.documentElement.scrollHeight - innerHeight - scrollY < 2) return o;
        }
      });
      await p.settle();
      ok((await st()).on === names.at(-1), id + " ends at the last");
      ok(
        seen.every((x, i) => !i || names.indexOf(x) > names.indexOf(seen[i - 1])),
        id + " in order " + seen,
      );
      if (/krita/.test(u)) {
        await p.evaluate(() => document.querySelector("#family-tree").scrollIntoView());
        await p.settle();
        await t.shot(p, `menu-${e}-${w}-wiki`);
      }
      ok(!p.errs.length, "script error " + p.errs);
    },
  })),
);
