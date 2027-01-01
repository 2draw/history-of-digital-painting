// Turns the records' and the articles' words into HTML: links, footnotes, and names that link to their own pages.
import fs from "node:fs";
import { P, url } from "./catalog.mjs";
import { T, bad, date, esc, events, nm, root, tools } from "./base.mjs";
// Sources and pictures that belong to an article and to no tool: [^nist], and @photo plotter.
export const EXTRA = JSON.parse(fs.readFileSync(root + "articles/sources.json", "utf8"));
export let page, refs, seen; // the page being written, its footnotes in order, and what it has linked to already
/** Starts a page: its footnotes and links are counted from here. */
export const begin = (k) => {
  page = P.get(k);
  refs = new Map();
  seen = new Set([k]);
};
export const A = (key, text) => {
  const [k, at] = key.split("#"),
    p = P.get(k);
  if (!p) {
    bad.push(`${page.k}: link to nothing: ${k}`);
    return text;
  }
  page.links.add(k);
  return `<a href="${url(k)}${at ? "#" + at : ""}">${text ?? esc(p.title)}</a>`;
};
const sourceOf = (r, own) => {
  if (EXTRA.sources[r]) return EXTRA.sources[r];
  const [a, n] = r.includes(":") ? r.split(":") : [own, r],
    e = /^e(\d+)$/.exec(a),
    s = (e ? events[+e[1]] : T.get(a))?.sources?.[n - 1];
  if (!s) bad.push(`${page.k}: no source ${r}`);
  return s;
};
export const cite = (list, own) => {
  const u = [...new Set(list.map(String))]
    .map((r) => sourceOf(r, own))
    .filter(Boolean)
    .filter((s, i, l) => l.findIndex((x) => (x.url || x.by + x.title) === (s.url || s.by + s.title)) === i);
  return u
    .map((s) => {
      const k = s.url || s.by + s.title;
      if (!refs.has(k)) refs.set(k, { s, n: refs.size + 1, at: [] });
      const r = refs.get(k),
        id = `r${r.n}-${r.at.length + 1}`;
      r.at.push(id);
      return `&#8288;<sup id="${id}"><a href="#n${r.n}">[${r.n}]</a></sup>`;
    })
    .join("");
};
// Names that are ordinary words are never linked by themselves; an article can still link them by hand.
const PLAIN = new Set(
    "Canvas Paper Brushes Layers Sketch Concepts Expression Pigment Compositor goo impasto IMPASTO Alchemy Epilogue Moko Sara Klad Solstice Pictionary Pincel Harmony Colors! Darkly Watercolour Graffiti aibrush Rebelle! Linea Penup Pikado Magma".split(
      " ",
    ),
  ),
  alias = new Map();
for (const t of tools) for (const n of [nm(t)]) if (n.length > 3 && !PLAIN.has(n)) alias.set(n, t.id);
for (const [n, k] of Object.entries({
  Paintbox: "paintbox",
  Painter: "painter",
  deviantART: "deviantart",
  Aggie: "aggie",
  "PC Paintbrush": null,
  "Corel Painter": "painter",
  "Adobe Illustrator": "illustrator",
  "Adobe Flash": "flash",
  "Adobe Fresco": "fresco",
  PaintChatApp: "paintchat",
  Flash: "flash",
  Twitter: "twitter",
  Magma: "magma",
  Rebelle: "rebelle",
  "Flash Player": "flash",
  "Infinite Painter": "infinitepainter",
  "Digital Painter": null,
  "Micro Illustrator": null,
  "Illustrator Draw": "adobe-ideas",
  "Adobe Ideas": "adobe-ideas",
  Klecks: "kleki",
  CGSociety: "cgtalk",
  "Photoshop Sketch": "adobe-sketch",
  Wacintaki: "wacintaki",
  muro: "deviantart-muro",
}))
  k ? alias.set(n, k) : alias.set(n, "");
const LINKED = [
  [/\bJTablet\b/, "how-drawing-tablets-work#jtablet-2002"],
  [/\boekaki\b/i, "oekaki"],
  [/\bvibe[- ]cod(?:ed|ing)\b/i, "ai-built"],
  [/\b(?:pen|stylus|tablet) pressure\b|\bpressure[- ]sensitiv\w+/i, "f:pressure"],
  [/\blayers\b/i, "f:layers"],
  [/\bpigment mixing\b/i, "f:pigment"],
  [/\bnatural[- ]media\b/i, "natural-media"],
  [/\b(?:brush dabs|Bresenham|triangle strips?|fragment shaders?|brush shaders?)\b/i, "how-brushes-work"],
  [/\b(?:(?:drawing|graphics|pen) tablets?|light pens?|electromagnetic resonance|Apple Pencil|S Pen|Wacom)\b/i, "how-drawing-tablets-work"],
];
const names = new RegExp(
  "(?<![\\p{L}\\p{N}.])(" +
    [...alias.keys()]
      .sort((a, b) => b.length - a.length)
      .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .join("|") +
    ")(?![\\p{L}\\p{N}]|\\.\\p{L})",
  "gu",
);
const auto = (s) => {
  // s is escaped text without tags
  const hits = [];
  for (const m of s.matchAll(names)) {
    const k = alias.get(m[1]);
    if (k && !seen.has(k)) {
      seen.add(k);
      hits.push([m.index, m[1], k]);
    }
  }
  for (const [re, k] of LINKED) {
    if (seen.has(k) || k.startsWith(page.k + "#")) continue;
    const m = re.exec(s);
    if (m && !hits.some(([i, t]) => m.index < i + t.length && i < m.index + m[0].length)) {
      seen.add(k);
      hits.push([m.index, m[0], k]);
    }
  }
  for (const [i, t, k] of hits.sort((a, b) => b[0] - a[0])) s = s.slice(0, i) + A(k, t) + s.slice(i + t.length);
  return s;
};
export const text = (s, own, link = true) =>
  esc(s)
    .split(/(\[\^[^\]]+\]|\[\[[^\]]+\]\]|\[[^\][]+\]\(https:\/\/[^\s)]+\)|\*\*[^*]+\*\*)/)
    .map((x) => {
      let m;
      if ((m = /^\[\^([^\]]+)\]$/.exec(x))) return cite(m[1].split(","), own);
      if ((m = /^\[\[([^\]|]+)(?:\|(.+))?\]\]$/.exec(x))) {
        seen.add(m[1]);
        return A(m[1], m[2] ?? (T.has(m[1]) ? esc(nm(T.get(m[1]))) : undefined));
      }
      if ((m = /^\[([^\]]+)\]\((https:.+)\)$/.exec(x))) return `<a class="ext" href="${m[2]}">${m[1]}</a>`;
      if ((m = /^\*\*(.+)\*\*$/.exec(x))) return `<b>${m[1]}</b>`;
      return link ? auto(x) : x;
    })
    .join("");
/** Starts something that is not in the catalog, such as the page of a picture. */
export const aside = () => {
  page = { k: "a picture", links: new Set() };
  refs = new Map();
  seen = new Set();
};
/** Counts a footnote that comes with its source instead of a number. */
export const note1 = (key, s) => {
  if (!refs.has(key)) refs.set(key, { s, n: refs.size + 1, at: [] });
  const r = refs.get(key),
    id = `r${r.n}-${r.at.length + 1}`;
  r.at.push(id);
  return `&#8288;<sup id="${id}"><a href="#n${r.n}">[${r.n}]</a></sup>`;
};
export const refList = () => {
  if (!refs.size) return "";
  return `<h2 id="references">References</h2><ol class="refs">${[...refs.values()]
    .map(({ s, n, at }) => {
      const back = `<a class="up" href="#${at[0]}" aria-label="Back to the text">↑</a>`,
        w = /web\.archive\.org\/web\/(\d{4})(\d\d)?(\d\d)?/.exec(s.url || "");
      const t = `“${esc(s.title.replace(/[“”]/g, "’"))}”`,
        en = s.titleEn ? ` (“${esc(s.titleEn.replace(/[“”]/g, "’"))}”)` : "";
      return `<li id="n${n}">${back} ${s.by && s.by !== s.site ? esc(s.by.replace(/\.$/, "")) + ". " : ""}${s.url ? `<a class="ext" href="${esc(s.url)}">${t}</a>` : t}${en}.${s.site ? ` <i>${esc(s.site)}</i>${s.date ? ", " + date(s.date) : ""}.` : s.date ? ` ${date(s.date)}.` : ""}${w ? ` Archived ${date(w.slice(1).filter(Boolean).join("-"))}.` : ""}${s.read ? ` Read ${date(s.read)}.` : ""}</li>`;
    })
    .join("")}</ol>`;
};
