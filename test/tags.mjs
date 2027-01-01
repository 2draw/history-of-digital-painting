// The list of all articles: every entry and tag there, each tag showing as many articles as it says, two tags together, the address that
// keeps them, and the filter's own opening and closing on a phone.
export default [
  [1280, 900],
  [390, 844],
].map(([w, h]) => ({
  name: "tags " + w,
  async run(t) {
    const ok = (c, m) => t.ok(m, c),
      D = t.read("site/wiki/all.html");
    // Every tool is in the list, and nothing else that can be searched.
    const N = t
      .json("site/wiki/index.json")
      .filter(
        (x) =>
          !/^(category|feature|maker)\//.test(x[0]) &&
          x[6] !== "Article" &&
          !["about", "how-this-site-works", "feedback", "changes"].includes(x[0]),
      ).length;
    ok(N > 200, "articles " + N);
    const p = await t.open(t.wiki + "all", { viewport: { width: w, height: h } });
    await p.evaluate(() => document.fonts.ready.then(() => 1));
    await p.settle();
    const vis = () => p.$$eval(".ls li", (l) => l.filter((e) => e.offsetParent).length),
      wide = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    await t.shot(p, `tg-${w}a`);
    ok((await vis()) === N, "all shown " + (await vis()));
    ok(await p.$$eval(".ls li", (l) => l.every((e) => e.querySelector(".tags button"))), "every entry has a tag");
    ok((await p.$eval("#tb", (e) => e.open)) === w > 700, "filter open only on desktop");
    if (w < 700) await p.click("#tb summary");
    await t.shot(p, `tg-${w}b`);
    // Every tag, pressed from inside the page, and each is where a press would reach it; the ones after this are pressed with the mouse.
    for (const r of await p.evaluate(() =>
      [...document.querySelectorAll("#tb [data-tag]")].map((b) => {
        b.scrollIntoView({ block: "center" });
        const q = b.getBoundingClientRect(),
          top = b.contains(document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2)),
          says = +b.querySelector("small").textContent,
          x = b.dataset.tag;
        b.click();
        const shows = [...document.querySelectorAll(".ls li")].filter((e) => e.offsetParent).length,
          text = document.querySelector("#found").textContent,
          again = document.querySelector(`#tb [data-tag="${x}"]`);
        again.click();
        return { x, top, says, shows, text };
      }),
    )) {
      ok(r.shows === r.says && r.shows > 0, `${r.x} says ${r.says}, shows ${r.shows}`);
      ok(r.text.startsWith(r.says + " app"), "count text " + r.x);
      ok(r.top, r.x + " can be pressed");
    }
    ok((await vis()) === N, "back to all");
    await p.click("#tb [data-tag=ipad]");
    await p.click("#tb [data-tag=built-with-ai]");
    const v = await vis();
    ok(p.url().endsWith("?tags=ipad,built-with-ai"), p.url());
    ok(!(await p.isVisible(".az")), "letters hidden");
    ok((await p.isVisible("#tgo")) === w < 700, "show button on phones only");
    if (w < 700) {
      await p.click("#tgo");
      ok(!(await p.$eval("#tb", (e) => e.open)), "filter closes");
    }
    ok((await wide()) <= 0, "too wide");
    await p.evaluate(() => scrollTo(0, (w = document.querySelector("#found").offsetTop - 90)));
    await t.shot(p, `tg-${w}c`);
    await p.reload();
    ok((await vis()) === v, "kept on reload");
    await p.click("#tclr");
    ok((await vis()) === N && !p.url().includes("?"), "clear");
    await p.click('.ls li:has(a[href="/wiki/krita"]) .tags [data-tag=open-source]');
    ok((await vis()) === +D.match(/data-tag="open-source">.*?<span>Open source<\/span> <small>(\d+)/)[1], "tag on an entry");
    const y = await p.$eval("#found", (e) => e.getBoundingClientRect().top);
    ok(y > 0 && y < h, "result in view " + y);
    ok(!p.errs.length, "script error " + p.errs);
  },
}));
