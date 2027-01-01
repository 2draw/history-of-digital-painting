// What every other file here starts from: the records, the folders, and how names, years, and dates are written.
import fs from "node:fs";
import path from "node:path";
import { load } from "./records.mjs";
import { NOW, going } from "../timeline/rules.mjs";
export const root = path.resolve(import.meta.dirname, "../..") + "/",
  out = path.resolve((process.argv[2]?.[0] !== "-" && process.argv[2]) || root + "dist"),
  W = path.join(out, "wiki");
export const { tools, features, events } = load(),
  T = new Map(tools.map((t) => [t.id, t])),
  F = new Map(features.map((f) => [f.id, f]));
export const NAME = "A History of Digital Painting",
  REPO = "https://github.com/2draw/history-of-digital-painting",
  HERE = "https://history-of-digital.2draw.net/";
/** What is wrong with the site. Anything in here stops the build. */
export const bad = [];
export const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
export const slug = (s) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "") // é is e
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export const jp = (n) => /[\u3040-\u30ff\u4e00-\u9fff]/.test(n),
  nm = (t) => (jp(t.name) || /\((Remotional|Facebook app)\)/.test(t.name) ? t.name : t.name.replace(/ \(.*/, "")),
  /** Its name as a title, with the one it goes by now: "Twitter (now X)". Sentences use the short one. */
  titled = (t) => nm(t) + (/ \(now [^)]+\)/.exec(t.name)?.[0] || "");
export const yr = (t) => (t.approx?.includes("year") ? "c. " : "") + t.year,
  gone = (t) => t.ended && !t.revived,
  // An app that came back runs to today when it has been updated since; its page says when it stopped and returned.
  back = (t) => t.revived && +(t.lastRelease?.date || "").slice(0, 4) >= t.revived,
  last = (t) => +(t.lastRelease?.date || "").slice(0, 4),
  /** "1987–present" while it is updated or still offered, "2010–2021" when it ended, "2009–2010" when it was left after its last update, or was finished and is still offered. */
  span = (t) =>
    yr(t) +
    (t.ended && !back(t)
      ? "–" + (t.approx?.includes("ended") ? "c. " : "") + t.ended
      : t.done
        ? "–" + t.done
        : going(t) || back(t) || t.status === "released"
          ? "–present"
          : t.status === "abandoned" && last(t) > t.year
            ? "–" + last(t)
            : "");
/** With a capital first letter, unless it starts with a name that has none, such as iPad or klad. */
export const cap = (s) =>
  !s || /^(\S*[a-z.]\S*[A-Z.]\S*|klad|wgpu|pixiv\S*|goo|drawr|perfect-freehand|portalgraphics)(?=[\s,;:]|$)/.test(s)
    ? s
    : s[0].toUpperCase() + s.slice(1);
export const date = (d) => {
  const [y, m, x] = String(d).split("-"),
    M = "January February March April May June July August September October November December".split(" ");
  return m ? `${M[m - 1]} ${x ? +x + ", " : ""}${y}` : y;
};
// Four pictures in pictures/shots/ for each of 2draw.net's own apps; this is the one that stands for it: [file, width, height, what it shows].
const SHOT = {
  oekakibbs: [
    "oekakibbs-desk-archive",
    960,
    522,
    "OekakiBBS 2.802 with a 2002 drawing on the canvas and its floating tool, layer, and color palettes",
  ],
  paintbbs: ["paintbbs-desk-archive", 960, 522, "PaintBBS 2.20 with a sketch on the canvas and its tool and color column"],
  shipainter: ["shipainter-desk-archive", 960, 522, "Shi-Painter 1.114 with a 2006 drawing on the canvas and its tool and color column"],
  "lascaux-sketch": [
    "lascaux-desk-archive",
    960,
    522,
    "Lascaux Sketch with a 2007 drawing on the canvas, its history and layers on the left, and its tools on the right",
  ],
  chickenpaint: ["chibipaint-desk-editor", 1280, 800, "ChickenPaint with its tool, color, swatch, texture, and layer palettes"],
  kleki: ["kleki-desk-editor", 1280, 800, "Kleki with its color picker and brush settings open"],
  "lascaux-sketch-2": ["lascaux2-desk-editor", 1280, 800, "Lascaux Sketch 2 with colors, brush settings, and layers on the left"],
  tegaki: ["tegaki-desk-editor", 1280, 800, "Tegaki with tools on the left and colors, size, and layers on the right"],
  jspaint: ["paint95-desk-editor", 1280, 800, "JSPaint.exe with its Windows 95 toolbox and 28-color palette"],
  "lascaux-pocket": ["pocket-desk-editor", 1280, 800, "Lascaux Pocket with its toolbar under the page"],
};
export const shotOf = (t) =>
  t.shot ||
  (SHOT[t.id]
    ? {
        file: `shots/${SHOT[t.id][0]}.webp`,
        w: SHOT[t.id][1],
        h: SHOT[t.id][2],
        alt: SHOT[t.id][3] + ".",
        version: "as it runs on 2draw.net, 2026",
        site: "2draw.net",
      }
    : t.pics?.[0]);
export const and = (l) =>
    l.length < 3 ? l.join(l.some((x) => x.includes(" and ")) ? ", and " : " and ") : l.slice(0, -1).join(", ") + ", and " + l.at(-1),
  top3 = (l) =>
    [...l]
      .sort((a, b) => b.sources.length - a.sources.length)
      .slice(0, 3)
      .sort((a, b) => a.year - b.year);

// ---- pictures on disk ----
// pictures/ holds them at the same path as their address. data/pictures.json names every one, also those that aren't ours to share: git leaves
// those out, and `node scripts/pictures.mjs pull` or the live site has them.
const LISTED = new Set(Object.keys(JSON.parse(fs.readFileSync(root + "data/pictures.json", "utf8"))));
/** True when every picture is here. Without them the site still builds, but no cards are drawn. */
export const FULL = [...LISTED].every((f) => fs.existsSync(root + "pictures/" + f));
export const has = (f) => fs.existsSync(root + "pictures/" + f) || LISTED.has(f),
  small = (f) => {
    if (!f) return "";
    const t = "thumbs/" + path.basename(f);
    return has(t) ? "/" + t : "/" + f;
  };
/** Writes a page at /wiki/<slug>. */
export const save = (s, h) => {
  const f = path.join(W, s + ".html");
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, h);
};
