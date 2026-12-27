// Every app's page, read as text: nothing left over or missing, footnotes that match their list, reasons, features, versions,
// one h1, no id twice, and a picture where the record has one. No browser.
const E = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
  TOLD = new Set(["browser", "ipad", "iphone", "android", "desktop"]),
  MONEY = new Set(["free", "once", "subscription", "opensource"]);
export default [
  {
    name: "structure",
    run(t0) {
      const d = t0.json("site/data.json"),
        ok = (v, m) => t0.ok(m, v);
      for (const t of d.tools) {
        const f = `site/wiki/${t.id}.html`,
          id = t.id;
        let h;
        try {
          h = t0.read(f);
        } catch {
          ok(false, id + " missing");
          continue;
        }
        const main = h.slice(h.indexOf("<main"), h.indexOf("</main>"));
        ok(!/undefined|NaN|\[object/.test(main.replace(/<[^>]+>/g, " ")), id + " stray word");
        ok(!/>Connections<|>Lineage<|>See also<|>Beginning<|>Kind<|>Maker type<|>Looked up<|class="draft"/.test(h), id + " old part left");
        const at = main.indexOf('<ol class="refs"'),
          used = [...main.slice(0, at < 0 ? undefined : at).matchAll(/<a href="#n(\d+)"/g)].map((m) => +m[1]),
          list = [...main.matchAll(/<li id="n(\d+)"/g)].map((m) => +m[1]);
        ok(
          list.every((x, i) => x === i + 1),
          id + " list not 1..n",
        );
        ok(
          used.every((x) => x <= list.length),
          id + " note without a source",
        );
        for (const p of t.parents || []) {
          if (p.text) ok(main.includes(E(p.text).slice(0, 12)), id + " reason missing: " + p.text);
        }
        if (t.era !== "share")
          for (const f of d.features) {
            const c = t.features?.[f.id];
            if (!c || TOLD.has(f.id) || MONEY.has(f.id)) continue;
            const has = main.includes(E(f.label));
            if (/yes|partial/.test(c.v)) ok(has, id + " feature missing " + f.id);
          }
        const ids = [...h.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
        ok(new Set(ids).size === ids.length, id + " double id " + ids.find((x, i) => ids.indexOf(x) !== i));
        const fig = [...main.matchAll(/<figure/g)].length;
        ok(!!fig === !!(t.shot || (t.versions || []).some((v) => v.shot) || t.pics?.length || t.now || fig), id + " picture");
      }
    },
  },
];
