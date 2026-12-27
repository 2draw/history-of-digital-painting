// What each page's card shows. cards.mjs draws them. The front page keeps its painted one.
import fs from "node:fs";
import { DRAW } from "./diagrams.mjs";
import { FULL, HERE, NAME, T, and, has, nm, root, shotOf, small, span, tools, yr } from "./base.mjs";
import { KIND } from "./catalog.mjs";
import { cards } from "./cards.mjs";
import { featIcon } from "./buttons.mjs";
import { linked } from "./written.mjs";
export const C =
    FULL && !process.env.NO_CARDS ? cards(root) : { card: (s) => `cards/${s.at}.jpg`, make: () => ({ wrong: [], drawn: 0, all: 0 }) },
  usedPic = new Map(),
  shown1 = (t) => {
    const s = shotOf(t);
    return { f: small(s.file).slice(1), name: nm(t), year: yr(t) };
  };
// Up to four apps for a list's card: one from each part of its years, the one most linked to here, unless the other cards already show it a lot.
// An old picture says nothing about what an app can do since: a list about a newer thing shows only apps that came out after it began.
const DULL = new Set(["painter", "takamin-oekaki-chat", "10eastern", "anondraw", "vcl", "2draw"]),
  SINCE = {
    "Apps for iPad": 2010,
    "Apps for iPhone": 2008,
    "Apps for Android": 2009,
    "Apps on the web": 1998,
    ipad: 2010,
    iphone: 2008,
    android: 2009,
    browser: 1998,
    aifeatures: 2020,
    gpu: 2010,
    cloudsync: 2010,
    agentapi: 2019,
    noaitraining: 2010,
    infinite: 2008,
    timelapse: 2008,
    subscription: 2010,
    multiplayer: 2000,
    wetblend: 2000,
  };
const four = (l, id) => {
  const fine = (t) => {
      const s = shotOf(t);
      return s?.file && t.year >= (SINCE[id] || 0);
    },
    flat = (t) => {
      const s = shotOf(t);
      return !DULL.has(t.id) && s.w / s.h > 1.15 && s.w / s.h < 2.2;
    };
  let ok = l.filter((t) => fine(t) && flat(t));
  if (ok.length < 4) ok = l.filter(fine);
  ok = ok.sort((a, b) => a.year - b.year);
  const n = Math.min(4, ok.length),
    q = (i) => Math.round((i * ok.length) / n);
  return Array.from({ length: n }, (_, i) => {
    const t = ok
      .slice(q(i), q(i + 1))
      .map((t) => [((linked.get(t.id)?.length || 0) + 4) / (1 + (usedPic.get(t.id) || 0)) ** 2, t])
      .sort((a, b) => b[0] - a[0])[0][1];
    usedPic.set(t.id, (usedPic.get(t.id) || 0) + 1);
    return t;
  });
};
const has4 = (f) => tools.filter((t) => ["yes", "partial"].includes(t.features?.[f.id]?.v)),
  full = (f) => {
    const l = tools.filter((t) => t.features?.[f.id]?.v === "yes");
    return l.length > 7 ? l : has4(f);
  },
  sentence = (s) => s.replace(/^(.*?[.!?])\s.*$/s, "$1"),
  only = (f) => ({ pics: [{ f }] }),
  list = (l, words, id) => {
    const p = four(l, id).map(shown1);
    return p.length ? { pics: p } : { words };
  };
const STAGE = {
  history: () => ({
    pics: ["superpaint", "macpaint", "mariopaint", "opencanvas", "procreate", "lascauxpro"].map((id) => ({
      ...shown1(T.get(id)),
      f: `thumbs/cut-${id}.webp`,
    })),
  }),
  oekaki: () => ({ pics: ["oekakibbs", "paintbbs", "shipainter", "chickenpaint"].map((id) => shown1(T.get(id))) }),
  "natural-media": () => ({ pics: ["artrage", "rebelle", "allaprima", "paintwheel"].map((id) => shown1(T.get(id))) }),
  "ai-built": () => list(tools.filter((t) => t.tags?.ai === "yes")),
  "how-brushes-work": () => ({ html: DRAW.dabs() }),
  "how-drawing-tablets-work": () => only("wiki/cintiq.webp"),
  index: () => ({
    icons: 1,
    pics: [...tools]
      .filter((t) => t.icon?.file && has(t.icon.file))
      .sort((a, b) => linked.get(b.id).length - linked.get(a.id).length)
      .slice(0, 48)
      .sort((a, b) => a.year - b.year)
      .map((t) => ({ f: t.icon.file })),
  }),
  articles: () => ({
    pics: [
      ["Oekaki", "oekakibbs"],
      ["Natural-media painting", "rebelle"],
      ["Built with AI", "paint-irl"],
    ]
      .map(([name, id]) => ({ ...shown1(T.get(id)), name, year: "" }))
      .concat({ f: "wiki/cintiq.webp", name: "Drawing tablets" }),
  }),
  timeline: () => ({ map: 1, pics: [{ f: "wiki/part/wide-light.webp" }] }),
  about: () => ({ big: "wiki/marcello.webp", words: "By Marcello Bastéa-Forte, maker of 2draw.net" }),
  "how-this-site-works": () => ({
    list: ["Finished pages, sent as they are", "Search that runs in your browser", "A timeline that lays itself out"],
  }),
  feedback: () => ({ pixels: 1, ...only("wiki/construction.png") }),
  search: () => ({
    icons: 1,
    pics: [...tools]
      .filter((t) => t.icon?.file && has(t.icon.file))
      .slice(0, 48)
      .map((t) => ({ f: t.icon.file })),
  }),
  changes: () => ({
    list: /\n## [\d-]+\n([\s\S]*?)(?=\n## |$)/
      .exec(fs.readFileSync(root + "changelog.md", "utf8"))[1]
      .split("\n")
      .filter((l) => l.startsWith("- "))
      .slice(0, 3)
      .map((l) => sentence(l.slice(2))),
  }),
};
const spec = (p) => {
  const t = p.t,
    k = p.pic ? "image" : t ? "t" : p.f ? "f" : p.c ? "c" : "";
  const s = t && (p.pic ? t.shot : shotOf(t)),
    ic = t?.icon?.file && has(t.icon.file) ? t.icon.file : "";
  return {
    at: p.slug,
    title: p.pic ? p.title.replace(/^Image: /, "") : p.title,
    ...(k === "image"
      ? { badge: "Image", stage: only(s.file) }
      : k === "t"
        ? {
            badge: p.type,
            icon: s ? ic : "",
            sub: span(t),
            say: s ? sentence(p.desc) : "",
            stage: s ? only(s.file) : { big: ic, words: sentence(p.desc) },
          }
        : k === "f"
          ? {
              badge: "Featureset",
              svg: featIcon(p.f.id),
              sub: `${has4(p.f).length} apps`,
              say: p.desc,
              stage: list(full(p.f), p.desc, p.f.id),
            }
          : k === "c"
            ? {
                badge: "Category",
                sub: `${p.c.l.length} ${p.c.title === KIND.share ? "sites" : p.c.l.length === 1 ? "app" : "apps"}`,
                stage: list(p.c.l, p.desc, p.c.title),
              }
            : {
                badge: p.a ? "Article" : "",
                ...(p.k === "timeline"
                  ? { sub: `${tools.length} apps and sites, and how they connect` }
                  : { say: p.desc.replace("A to Z", "A\u00a0to\u00a0Z") }),
                stage: STAGE[p.k](),
              }),
  };
};
export const face = (p, home) => {
    if (home || p.lost)
      return {
        url: HERE + "social/card.jpg",
        w: 1200,
        h: 630,
        alt: `${NAME}, brushed onto the canvas of an old paint program beside screenshots of MacPaint, Deluxe Paint, PaintBBS, and Procreate.`,
      };
    const s = spec(p),
      names = (s.stage.pics || []).map((x) => x.name).filter(Boolean);
    return {
      url: HERE + C.card(s),
      w: 1200,
      h: 630,
      alt: `${s.title}${s.sub && !s.stage.map ? `, ${s.sub}` : ""}${p.t && s.stage.pics ? ". " + (p.pic ? t0(p.t.shot.alt) : t0(shotOf(p.t).alt)) : names.length ? `, with pictures of ${and(names)}.` : s.stage.map ? ", with part of the map." : "."}`,
    };
  },
  t0 = (s) => s || "";
