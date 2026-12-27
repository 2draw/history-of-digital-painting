// The card a link shows on social sites and in messages: 1200 by 630, one for each page, in the style of the front page's painted one.
//   cards(root)  →  { card(spec): its address with a version, make(out): draws what is new and puts them all in <out>/cards }
// A spec is { at, badge, title, sub, say, icon, svg, stage }. The stage, on the right, is one picture, a few in windows, icons, words, or the map.
// Drawn cards are kept in .cache/cards/ under a hash of all they are made from, so a build only draws the ones that changed.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { browser } from "../../scripts/browser.mjs";
const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const CSS = `*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;overflow:hidden;color:#16161d;font:500 27px/1.35 "M PLUS 1p",sans-serif;background:#c8c8c8 linear-gradient(#d4d4d4 1px,transparent 1px) 0 0/16px 16px}
body::before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#d4d4d4 1px,transparent 1px) 0 0/16px 16px}
.l{position:absolute;left:0;top:0;bottom:0;width:440px;background:#a9a9ff;border-right:4px solid #16161d;padding:36px 30px 28px 34px;display:flex;flex-direction:column;overflow:hidden}
.ty{align-self:flex-start;background:#16161d;color:#fff;font:400 27px/1 DotGothic16,monospace;padding:8px 13px 10px;margin:-36px 0 26px -34px}
.ic{width:92px;height:92px;object-fit:contain;margin:0 0 18px;flex:none}svg.ic{width:80px;height:80px}h1{font:400 76px/1.06 DotGothic16,monospace;margin:0;letter-spacing:-.01em;text-wrap:balance}.sub{font-size:29px;font-weight:700;margin:14px 0 0}.say{margin:14px 0 0;text-wrap:pretty}
.me{margin-top:auto;padding-top:14px;display:flex;align-items:center;gap:11px;font:400 23px/1.1 DotGothic16,monospace;white-space:nowrap}.me img{width:40px;height:40px;flex:none}
.r{position:absolute;left:440px;top:0;right:0;bottom:0;padding:26px 32px 32px 28px;display:grid;gap:20px 20px;place-items:center}
.one{max-width:100%;max-height:572px;border:3px solid #16161d;box-shadow:9px 9px 0 #16161d40;background:#fff;object-fit:contain}
.w{width:100%;height:100%;min-height:0;min-width:0;border:3px solid #16161d;background:#fff;box-shadow:7px 7px 0 #16161d40;display:flex;flex-direction:column;overflow:hidden}
.w b{background:#16161d;color:#fff;font:400 25px/1 DotGothic16,monospace;padding:7px 11px 9px;display:flex;justify-content:space-between;gap:12px;white-space:nowrap}.w b span{overflow:hidden;text-overflow:ellipsis}.w b i{font-style:normal;color:#ffd84a}.w img{display:block;width:100%;flex:1;min-height:0;object-fit:cover;object-position:top}
.is{grid-template-columns:repeat(8,1fr);gap:14px}.is img{width:66px;height:66px;object-fit:contain}
.tx{width:100%;border:3px solid #16161d;background:#fff;box-shadow:9px 9px 0 #16161d40;padding:32px 36px 34px;font-size:34px;line-height:1.42}.tx .big{display:block;margin:0 0 22px;width:240px;height:240px;object-fit:contain}.tx ul{margin:0;padding:0 0 0 30px;font-size:27px}.tx li{margin:0 0 12px}.tx li:last-child{margin:0}
.px{image-rendering:pixelated;width:440px;height:440px}.dg svg{width:660px;height:auto}.dg circle{fill:#16161d}.dg .ring circle{fill:#a9a9ff;stroke:#16161d;stroke-width:1.1}.dg{border:3px solid #16161d;background:#fff;box-shadow:9px 9px 0 #16161d40;padding:26px 14px}
.map .l{top:auto;right:0;width:auto;height:178px;border:0;border-top:4px solid #16161d;padding:16px 34px 20px;display:grid;grid-template-columns:1fr auto;align-content:center;align-items:center;column-gap:30px}.map .ty{display:none}.map h1{font-size:70px}.map .sub{margin:0;font-weight:500;grid-column:1}.map .me{grid-column:2;grid-row:1/3;margin:0;padding:0}.map .r{left:0;bottom:178px;padding:0;display:block;background:#fff;overflow:hidden}.map .r img{width:1200px;display:block;margin-top:-48px}`;
export const cards = (root) => {
  const has = (f) => fs.existsSync(path.join(root, "pictures", f)),
    src = (f) => esc(pathToFileURL(path.join(root, "pictures", f)).href),
    store = path.join(root, ".cache/cards"),
    all = new Map(),
    sums = new Map(),
    self = fs.readFileSync(import.meta.filename);
  const fonts = fs
    .readFileSync(path.join(root, "site/styles/fonts.css"), "utf8")
    .replaceAll("url(/fonts/", `url(${pathToFileURL(path.join(root, "site/fonts")).href}/`);
  const sum = (f) => {
    if (!sums.has(f))
      sums.set(
        f,
        createHash("sha256")
          .update(fs.readFileSync(path.join(root, "pictures", f)))
          .digest("hex"),
      );
    return sums.get(f);
  };
  const files = (s) => [s.icon, "social/icon-180.png", ...(s.stage.pics || []).map((x) => x.f), s.stage.big].filter(Boolean);
  const stage = (g) =>
    g.map
      ? `<img src="${src(g.pics[0].f)}">`
      : g.icons
        ? g.pics.map((x) => `<img src="${src(x.f)}">`).join("")
        : g.words || g.list
          ? `<div class="tx">${g.big ? `<img class="big" src="${src(g.big)}">` : ""}${g.list ? `<ul>${g.list.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : esc(g.words)}</div>`
          : g.html
            ? `<div class="dg">${g.html}</div>`
            : g.pics.length === 1
              ? `<img class="${g.pixels ? "px" : "one"}" src="${src(g.pics[0].f)}">`
              : g.pics
                  .map(
                    (x) =>
                      `<div class="w"><b><span>${esc(x.name)}</span>${x.year ? `<i>${esc(x.year)}</i>` : ""}</b><img src="${src(x.f)}"></div>`,
                  )
                  .join("");
  const grid = (g) => {
    const n = g.pics?.length || 1;
    return g.icons || g.map || n === 1
      ? ""
      : n === 2
        ? "grid-template-rows:1fr 1fr"
        : n > 4
          ? "grid-template:repeat(3,1fr)/1fr 1fr"
          : "grid-template:1fr 1fr/1fr 1fr";
  };
  const html = (s) =>
    `<div class="${s.stage.map ? "map" : ""}"><div class="r${s.stage.icons ? " is" : ""}" style="${grid(s.stage)}">${stage(s.stage)}</div><div class="l">${s.badge ? `<span class="ty">${esc(s.badge)}</span>` : ""}${s.svg ? s.svg.replace('class="ti"', 'class="ic"') : s.icon ? `<img class="ic" src="${src(s.icon)}">` : ""}<h1>${esc(s.title)}</h1>${s.sub ? `<p class="sub">${esc(s.sub)}</p>` : ""}${s.say ? `<p class="say">${esc(s.say)}</p>` : ""}<div class="me"><img src="${src("social/icon-180.png")}"><span>A History of<br>Digital Painting</span></div></div></div>`;
  return {
    has,
    card(s) {
      const v = createHash("sha256").update(self).update(JSON.stringify(s)).update(files(s).map(sum).join()).digest("hex").slice(0, 16);
      all.set(s.at, { s, v });
      return `cards/${s.at}.jpg?v=${v.slice(0, 8)}`;
    },
    async make(out) {
      fs.mkdirSync(store, { recursive: true });
      const todo = [...all.values()].filter(({ v }) => !fs.existsSync(path.join(store, v + ".jpg"))),
        wrong = [],
        total = todo.length;
      if (total) {
        const page = path.join(store, "page.html");
        fs.writeFileSync(page, `<!DOCTYPE html><meta charset="utf-8"><style>${fonts}${CSS}</style><body></body>`);
        const c = await (await browser("chrome")).newContext({ viewport: { width: 1200, height: 630 } });
        await Promise.all(
          Array.from({ length: Math.min(5, total) }, async () => {
            const p = await c.newPage();
            await p.goto(pathToFileURL(page).href);
            for (let x; (x = todo.pop());) {
              // The name is as large as fits its column. If it would get small, the sentence under it goes first.
              const said = await p.evaluate(async (h) => {
                document.body.innerHTML = h;
                await document.fonts.ready;
                await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
                await document.fonts.ready;
                const l = document.querySelector(".l"),
                  t = document.querySelector("h1"),
                  say = document.querySelector(".say"),
                  fits = () => l.scrollHeight <= l.clientHeight && t.scrollWidth <= t.clientWidth,
                  fit = (a, b) => {
                    for (let n = a; n >= b; n -= 2) {
                      t.style.fontSize = n + "px";
                      if (fits()) return true;
                    }
                  };
                // A small old screenshot is shown up to twice its size, and then keeps its pixels sharp.
                const one = document.querySelector(".one");
                if (one) {
                  const w = one.naturalWidth,
                    h = one.naturalHeight,
                    by = Math.min(690 / w, 560 / h, 2);
                  one.style.width = w * by + 6 + "px";
                  if (by === 2) one.style.imageRendering = "pixelated";
                }
                const ok = document.querySelector(".map") ? fits() || fit(70, 52) : (say && fit(76, 52)) || (say?.remove(), fit(76, 34)),
                  r = document.querySelector(".r"),
                  dead = [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src);
                return (
                  (ok ? "" : "its name does not fit. ") +
                  (!document.querySelector(".map") && r.scrollHeight > r.clientHeight + 9
                    ? `its right side is ${r.scrollHeight - r.clientHeight} px too tall. `
                    : "") +
                  (dead.length ? "no picture " + dead : "")
                );
              }, html(x.s));
              if (said) {
                wrong.push(`the card of ${x.s.at}: ${said}`);
                continue;
              }
              const f = path.join(store, x.v + ".jpg");
              await p.screenshot({ path: f + ".tmp.jpg", type: "jpeg", quality: 84 });
              fs.renameSync(f + ".tmp.jpg", f);
            }
          }),
        );
        await c.close();
        fs.rmSync(page);
      }
      const to = path.join(out, "cards");
      fs.rmSync(to, { recursive: true, force: true });
      for (const [at, { v }] of all) {
        const f = path.join(store, v + ".jpg");
        if (!fs.existsSync(f)) continue;
        fs.mkdirSync(path.dirname(path.join(to, at)), { recursive: true });
        fs.copyFileSync(f, path.join(to, at + ".jpg"), fs.constants.COPYFILE_FICLONE);
      }
      const keep = new Set([...all.values()].map(({ v }) => v + ".jpg"));
      if (!wrong.length) for (const f of fs.readdirSync(store)) if (!keep.has(f)) fs.rmSync(path.join(store, f));
      return { drawn: total - wrong.length, all: all.size, wrong };
    },
  };
};
