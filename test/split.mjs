// In Safari's engine: list items drawn in two pieces, on pages with every kind of list, at five widths.
const KEYS = [
  "krita",
  "macpaint",
  "photoshop",
  "history",
  "oekaki",
  "ai-built",
  "feature/pressure",
  "category/apps-by-adobe",
  "all",
  "procreate",
];
const split = () =>
  [...document.querySelectorAll(".ft li,.refs li,.ls li,.cols li,.cg div,.see li")]
    .filter((e) => {
      const R = e.getBoundingClientRect(),
        k = [...e.querySelectorAll("a,small,span,b")].filter((c) => c.offsetParent);
      return (
        e.getClientRects().length > 1 ||
        k.some((c) => {
          const r = c.getBoundingClientRect();
          return r.left > R.right + 1 || r.top < R.top - 8;
        })
      );
    })
    .map((e) => e.closest(".ft,.refs,.ls,.cols,.cg,.see").className + ": " + e.textContent.slice(0, 40));
export default [375, 667, 703, 1000, 1280].map((w) => ({
  name: "split " + w,
  async run(t) {
    const paintbox = t.json("site/wiki/index.json").find((x) => /Paintbox/.test(x[1]))[0];
    const p = await t.open("", { browser: "safari", viewport: { width: w, height: 900 } });
    for (const k of [paintbox, ...KEYS]) {
      const r = await p.goto(t.wiki + k);
      t.ok("is there " + k, r.status() === 200, r.status());
      await p.evaluate(() => document.fonts.ready.then(() => 1));
      const x = await p.evaluate(split);
      t.ok("no split item on " + k, !x.length, x);
    }
  },
}));
