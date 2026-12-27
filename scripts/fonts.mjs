// Keeps site/fonts/ holding only the characters this site uses, so no page waits for a font service: DotGothic16 for headings and
// M PLUS 1p for text, each as a small Latin file and a Japanese file that loads only where Japanese is shown. Writes the
// @font-face rules into site/styles/fonts.css. Does nothing when no new character has appeared.   node scripts/fonts.mjs
// Both fonts are under the SIL Open Font License 1.1 (site/fonts/LICENSE.txt).
import fs from "node:fs";
import zlib from "node:zlib";
// DotGothic16 gives every character the same width, which leaves a hole after a comma or a period. Our copy makes those two half as wide.
export const narrow = (b) => {
  let p = 48,
    at = 0;
  const vary = () => {
      let r = 0,
        x;
      do {
        x = b[p++];
        r = r * 128 + (x & 127);
      } while (x & 128);
      return r;
    },
    KNOWN = ["cmap", "head", "hhea", "hmtx"],
    T = {};
  for (let n = b.readUInt16BE(12); n--;) {
    const f = b[p++],
      own = (f & 63) === 63,
      tag = own ? b.toString("latin1", p, (p += 4)) : KNOWN[f & 63],
      glyf = [10, 11].includes(f & 63),
      full = vary(),
      size = (glyf ? f >> 6 !== 3 : f >> 6) ? vary() : full;
    if (tag) T[tag] = { at, plain: !(f >> 6) };
    at += size;
  }
  const d = zlib.brotliDecompressSync(b.subarray(p, p + b.readUInt32BE(20)));
  if (d.length !== at || !T.hmtx?.plain) throw Error("the font is packed in a way this can't edit");
  const c = d.subarray(T.cmap.at),
    wide = d.readUInt16BE(T.hhea.at + 34),
    glyph = (ch) => {
      for (let i = 0; i < c.readUInt16BE(2); i++) {
        const q = c.readUInt32BE(8 + 8 * i);
        if (c.readUInt16BE(q) !== 4) continue;
        const s = c.readUInt16BE(q + 6),
          at = (n, j) => q + 14 + (n ? 2 : 0) + n * s + 2 * j;
        for (let j = 0; j < s / 2; j++)
          if (ch <= c.readUInt16BE(at(0, j))) {
            const a = c.readUInt16BE(at(1, j));
            if (ch < a) break;
            const delta = c.readUInt16BE(at(2, j)),
              r = at(3, j),
              ro = c.readUInt16BE(r);
            return ro ? (c.readUInt16BE(r + ro + 2 * (ch - a)) + delta) & 65535 : (ch + delta) & 65535;
          }
      }
      throw Error("no character " + ch);
    };
  for (const ch of ",.") {
    const g = glyph(ch.charCodeAt(0)),
      o = T.hmtx.at + 4 * g;
    if (g >= wide || d.readUInt16BE(o) !== 500) throw Error(`${ch} is not half an em wide`);
    d.writeUInt16BE(250, o);
  }
  const z = zlib.brotliCompressSync(d, {
      params: {
        [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_FONT,
        [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
        [zlib.constants.BROTLI_PARAM_SIZE_HINT]: d.length,
      },
    }),
    pad = Buffer.alloc(-(p + z.length) & 3),
    out = Buffer.concat([b.subarray(0, p), z, pad]);
  out.writeUInt32BE(out.length, 8);
  out.writeUInt32BE(z.length, 20);
  return out;
};
process.chdir(import.meta.dirname + "/..");
const cjk = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/,
  ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join("");
const text = [
  "data/words.json",
  "data/milestones.json",
  "data/features.json",
  "changelog.md",
  ...["apps", "articles", "site"].flatMap((d) =>
    fs
      .readdirSync(d, { recursive: true })
      .filter((f) => /\.(json|md|m?js)$/.test(f) && !f.startsWith("fonts/"))
      .map((f) => d + "/" + f),
  ),
]
  .map((f) => fs.readFileSync(f, "utf8"))
  .join("");
const used = [...new Set(text)].filter((c) => c > "~" && !/\p{Emoji_Presentation}|\ufe0f/u.test(c)).sort(),
  sets = {
    latin: [...new Set(ascii + "©®°·×–—‘’“”…†‡•→←↑↓›‹«»éèêëáàâäãåíìîïóòôöõøúùûüçñßÉ" + used.filter((c) => !cjk.test(c)).join(""))].join(""),
    ja: used.filter((c) => cjk.test(c)).join(""),
  };
const mark = JSON.stringify(sets),
  faces = [
    ["DotGothic16", "DotGothic16", 400],
    ["M PLUS 1p", "M+PLUS+1p", 400],
    ["M PLUS 1p", "M+PLUS+1p", 500],
    ["M PLUS 1p", "M+PLUS+1p", 700],
  ],
  file = (q, w, s) => `fonts/${q.replace(/\+/g, "").toLowerCase().replace("dotgothic16", "dotgothic16n")}-${w}-${s}.woff2`;
if (!fs.existsSync("site/fonts/chars.json") || fs.readFileSync("site/fonts/chars.json", "utf8") !== mark) {
  await Promise.all(
    faces.flatMap(([, q, w]) =>
      Object.entries(sets).map(async ([s, chars]) => {
        const css = await (
          await fetch(
            `https://fonts.googleapis.com/css2?family=${q}:wght@${w}&text=${encodeURIComponent(chars)}`.replace(
              "DotGothic16:wght@400",
              "DotGothic16",
            ),
            {
              headers: {
                "user-agent":
                  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
              },
            },
          )
        ).text();
        const urls = [...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)];
        if (urls.length !== 1) throw Error(`${q} ${w} ${s}: ${urls.length} files`);
        const b = Buffer.from(await (await fetch(urls[0][1])).arrayBuffer());
        if (b.subarray(0, 4).toString() !== "wOF2") throw Error("not a woff2");
        fs.writeFileSync("site/" + file(q, w, s), q === "DotGothic16" && s === "latin" ? narrow(b) : b);
      }),
    ),
  );
  fs.writeFileSync("site/fonts/chars.json", mark);
  console.log("fonts remade for", sets.latin.length, "Latin and", sets.ja.length, "Japanese characters");
}
const range = (s) => {
  const n = [...sets[s]].map((c) => c.codePointAt(0)).sort((a, b) => a - b),
    out = [];
  for (const c of n) {
    const l = out.at(-1);
    if (l && c <= l[1] + 1) l[1] = c;
    else out.push([c, c]);
  }
  return out.map(([a, b]) => "U+" + a.toString(16) + (b > a ? "-" + b.toString(16) : "")).join(",");
};
const R = { latin: range("latin"), ja: range("ja") },
  css = faces
    .flatMap(([n, q, w]) =>
      ["latin", "ja"].map(
        (s) =>
          `@font-face{font-family:"${n}";font-weight:${w};font-display:swap;src:url(/${file(q, w, s)}) format("woff2");unicode-range:${R[s]}}`,
      ),
    )
    .join("\n");
if (fs.readFileSync("site/styles/fonts.css", "utf8") !== css + "\n") fs.writeFileSync("site/styles/fonts.css", css + "\n");
