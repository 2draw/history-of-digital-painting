// The files beside the pages: styles, scripts, the search, the pictures, the data, and what crawlers and the host read.
import fs from "node:fs";
import path from "node:path";
import { HERE, T, W, bad, out, root, shotOf, slug, small, yr } from "./base.mjs";
import { LINE } from "../pages/timeline.mjs";
import { P } from "./catalog.mjs";
import { cover } from "./covers.mjs";
import { dayOf, siteDay } from "./dates.mjs";
import { inOrder } from "../pages/images.mjs";
import { load } from "./records.mjs";
import { made } from "./written.mjs";
import { mirror } from "./mirror.mjs";
import { pack } from "./pack.mjs";
import { shell, web } from "./layout.mjs";
// Other names people type. A name here goes straight to its article.
const NICK = {
  mspaint: "MS Paint|MSPaint|Paint.exe|Paintbrush",
  clipstudio: "CSP|Manga Studio|Comic Studio",
  painter: "Fractal Design Painter|MetaCreations Painter",
  photoshop: "PS",
  kleki: "Klecks",
  procreate: "Procrete",
};
for (const k of Object.keys(NICK)) if (!P.has(k)) bad.push("nickname for " + k + ", which has no article");
export const writeFiles = () => {
  // The search holds the articles in the same order as the start of index.json.
  const texts = [...P.values()].filter((p) => p.type && !["Category", "About"].includes(p.type)),
    size = pack(
      texts.map((p) => [p.title, p.f ? made.get(p.k).replace(/<div class="tw">[\s\S]*/, "") : made.get(p.k)]),
      path.join(W, "text"),
    );
  if (size.text > 5e5) bad.push("the page on how the site works says the words are less than half a megabyte");
  for (const p of texts)
    for (const m of made.get(p.k).matchAll(/<h2 id="([^"]*)"[^>]*>([^<]*)/g))
      if (slug(m[2].replace(/&amp;/g, "&")) !== m[1]) bad.push(`heading ${m[2]} on ${p.k} has another address`);
  fs.writeFileSync(
    path.join(W, "index.json"),
    JSON.stringify(
      [...texts, ...[...P.values()].filter((p) => p.type && !texts.includes(p))].map((p) => [
        p.slug,
        p.title,
        p.t ? `${yr(p.t)} · ${p.desc.replace(/^(.*?[.!?])\s.*$/s, "$1")}` : p.a || p.type === "About" ? p.desc : `${p.type}. ${p.desc}`,
        p.t
          ? small(shotOf(p.t)?.file || "")
          : p.a
            ? /src="([^"]+)"/.exec(cover(p.k))?.[1] || small(shotOf(T.get(/^!(\S+)/m.exec(p.a.body)[1])).file)
            : "",
        [p.t?.name, p.t?.maker].filter(Boolean).join(" "),
        ...(NICK[p.k] || p.a || p.t ? [NICK[p.k] || ""] : []),
        ...(p.a ? ["Article"] : p.t ? ["", p.type] : []),
      ]),
    ),
  );
  const read = (f) => fs.readFileSync(root + "site/" + f, "utf8");
  fs.writeFileSync(path.join(W, "map.js"), LINE.js);
  fs.writeFileSync(path.join(W, "wiki.js"), read("scripts/page.js") + read("scripts/menu.js"));
  fs.copyFileSync(root + "site/search/engine.wasm", path.join(W, "search.wasm"));
  fs.writeFileSync(path.join(W, "search.js"), read("scripts/search.js").replace("TEXT_NAME", size.name));
  fs.writeFileSync(path.join(W, "wiki.css"), ["fonts", "base", "page", "menu"].map((f) => read(`styles/${f}.css`)).join(""));
  // Pictures keep their path, and the two icons that browsers ask for by name are at the top too. The files behind the map's tile and the pages' photos go in /wiki.
  for (const d of ["icons", "screens", "shots", "thumbs"])
    if (fs.existsSync(root + "pictures/" + d)) mirror(root + "pictures/" + d, path.join(out, d));
  mirror(root + "site/fonts", path.join(out, "fonts"));
  for (const d of ["social", "wiki"])
    if (fs.existsSync(root + "pictures/" + d)) fs.cpSync(root + "pictures/" + d, path.join(out, d), { recursive: true });
  for (const f of ["icon-96.png", "icon-180.png"])
    if (fs.existsSync(root + "pictures/social/" + f)) fs.copyFileSync(root + "pictures/social/" + f, path.join(out, f));
  // data.json: the whole history in one file, one record a line.
  const lines = (l) => "[\n" + l.map((x) => JSON.stringify(x)).join(",\n") + "\n]",
    D = load();
  fs.writeFileSync(
    path.join(out, "data.json"),
    `{"features":${lines(D.features.map((f, order) => ({ ...f, order })))},\n"tools":${lines(D.tools)},\n"events":${lines(D.events)}}\n`,
  );
  fs.copyFileSync(path.join(W, "index.html"), path.join(out, "index.html"));
  fs.writeFileSync(
    path.join(out, "404.html"),
    shell(
      { title: "Page not found", desc: "There is no page at this address.", lost: true },
      `<div class="page"><main id="main"><h1>That page isn’t here</h1><p>Try the search above, the <a href="/">main page</a>, or the list of <a href="/wiki/all">all apps</a>.</p></main></div>`,
    ),
  );
  fs.writeFileSync(
    path.join(out, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${[
      ...P.values(),
    ]
      .filter((p) => p.k !== "search")
      .map((p) => {
        const home = p.k === "home",
          pics = p.t ? inOrder.filter((i) => i.t === p.t).map((i) => i.s.file) : home ? ["social/card.jpg"] : [];
        return `<url><loc>${web(p, home)}</loc><lastmod>${p.type && p.type !== "About" ? dayOf(p) : siteDay}</lastmod>${pics.map((f) => `<image:image><image:loc>${HERE}${f}</image:loc></image:image>`).join("")}</url>`;
      })
      .join("\n")}\n</urlset>\n`,
  );
  fs.writeFileSync(path.join(out, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${HERE}sitemap.xml\n`);
  fs.writeFileSync(
    path.join(out, "_headers"),
    "/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n/data.json\n  Access-Control-Allow-Origin: *\n" +
      ["screens", "thumbs", "icons", "shots", "social", "cards", "fonts"]
        .map((d) => `/${d}/*\n  Cache-Control: public, max-age=86400\n`)
        .join("") +
      "/wiki/text/*\n  Cache-Control: public, max-age=31536000, immutable\n",
  );
  return size;
};
