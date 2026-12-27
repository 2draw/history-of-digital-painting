// The body of a longer article: its Markdown, and the tables it can ask for.
// How each program makes its marks, where its code, its manual, or its maker says so.
import { A, cite, page, text } from "../lib/text.mjs";
import { T, bad, esc, nm, slug, tools } from "../lib/base.mjs";
import { draw, fig, photo } from "../lib/pictures.mjs";
import { table, toolRows } from "../lib/lists.mjs";
export const MARKS = {
  illustrator: "Vector paths, first with the curves of PostScript[^illustrator:3]",
  expression: "Skeletal strokes: any drawing bent along a path[^expression:3,6]",
  mypaint: "Dabs[^c-mypaint]",
  krita: "Dabs, with a spacing setting[^problem,krita]",
  photoshop: "Dabs[^problem]",
  aseprite: "Bresenham’s algorithm, for lines and shapes[^c-aseprite]",
  harmony: "Thin lines, some to points drawn earlier[^c-harmony]",
  kleki: "Dabs along a smoothed path[^c-klecks]",
  procreate: "Dabs, with spacing and jitter settings[^procreate]",
  jspaint: "Bresenham’s algorithm, for lines without soft edges[^c-jspaint]",
  tegaki: "Dabs[^c-tegaki]",
  chickenpaint: "Dabs[^c-chicken]",
  "paintbbs-neo": "Bresenham’s algorithm, for lines[^c-neo]",
  excalidraw: "A filled outline, for strokes that vary in width[^c-excalidraw]",
  tldraw: "A filled outline[^c-tldraw]",
  "lascaux-pocket": "Dabs drawn as triangles with WebGL[^c-pocket,lascaux-pocket:5]",
  lascauxpro:
    "Stamps, ribbons, bristles, and particles, with WebGPU shaders[^c-pro,lascauxpro:1], as pixels or along editable paths[^lascauxpro:7]",
  sara: "Dabs, with Vulkan shaders[^sara:1]",
  inkwash: "Shaders that simulate ink and water, with WebGL[^inkwash:2]",
  paintwheel: "Shaders that simulate watercolor, with WebGL[^paintwheel:1]",
  pigmentlab: "Shaders that simulate wet pigment, with WebGPU[^pigmentlab:1]",
};
// How each pen in the tablets article is found, one row a device.
const PENS = [
  ["1963", "Sketchpad’s light pen", "Sees the screen’s beam pass[^wplight,wpsketch]"],
  ["1963", "RAND Tablet", "Picks up signals from a grid of wires[^wprand]"],
  ["1983", "KoalaPad", "Any stylus or finger presses two sheets together[^koalapainter:3,wpresist]"],
  ["1987", "Wacom SD Series", "Magnetic, no battery. Senses pressure[^e4:1,emr]"],
  ["2011", "Samsung Galaxy Note", "Magnetic, from Wacom. Senses pressure[^feel,note]"],
  ["2014", "Surface Pro 3", "Heard by the touch screen[^sp3,ntrig,duosense]"],
  ["2015", "Apple Pencil", "Heard by the touch screen, with a battery in the pen. Senses pressure and tilt[^e19:1,applepat,ifixit]"],
];
const TABLES = {
  pens: () =>
    `<h2 id="list">The pens compared</h2>` +
    table(
      ["Year", "Device", "How the pen is found"],
      PENS.map(([y, n, s]) => [y, esc(n), text(s, null, false)]),
    ),
  brushes: () =>
    `<h2 id="list">Programs by method</h2><p>These are the ones whose code, manual, or maker says how their marks are made. Most of them have other brushes that work differently.</p>` +
    toolRows(
      Object.keys(MARKS)
        .map((k) => T.get(k))
        .sort((a, b) => a.year - b.year),
      (t) => text(MARKS[t.id], t.id, false),
    ),
  oekaki: () =>
    `<h2 id="list">Oekaki apps and boards</h2>` +
    toolRows(
      tools
        .filter(
          (t) =>
            t.era === "applet" ||
            [
              "takamin-oekaki-chat",
              "futaba-tegaki",
              "tegaki",
              "paintbbs-neo",
              "chickenpaint",
              "2draw",
              "nico-oekakiko",
              "tegaki-blog",
            ].includes(t.id),
        )
        .sort((a, b) => a.year - b.year),
    ),
  ai: () =>
    `<h2 id="list">List of programs</h2><p>Each one’s maker says so, or its published code credits an AI. The footnote is where. A ${A("c:demos-and-experiments", "demo")} is one that its maker or publisher calls a demo, an experiment, or a test, or whose public work took less than a month and then stopped.</p>` +
    toolRows(
      tools.filter((t) => t.tags?.ai === "yes").sort((a, b) => nm(a).localeCompare(nm(b), "en", { sensitivity: "base" })),
      (t) => text(t.summary.replace(/^(.*?[.!?])\s.*$/s, "$1"), t.id, false) + cite(t.tags.aiSrc || [], t.id),
    ),
  pigment: () =>
    `<h2 id="list">Programs that simulate watercolor</h2>` +
    toolRows(
      tools.filter((t) => t.features?.watercolor?.v === "yes").sort((a, b) => a.year - b.year),
      (t) => esc(t.features.watercolor.note || "Yes") + cite(t.features.watercolor.src || [], t.id),
    ),
};
// A heading that ends in a year also answers to its address without one. Dated sections run in date order.
const was = (h) => {
  const [, a] = /^(.*), \d{4}s?(?: to today)?$/.exec(h) || [];
  return a ? `<span id="${slug(a)}"></span>` : "";
};
export const long = (body) => {
  const ys = [...body.matchAll(/^## .*, (\d{4})/gm)].map((m) => +m[1]);
  if (ys.some((y, i) => y < ys[i - 1])) bad.push(`${page.k}: its sections are out of date order: ${ys.join(", ")}`);
  let html = "";
  const blocks = [];
  for (const l of body.replace("{ai}", tools.filter((t) => t.tags?.ai === "yes").length).split("\n")) {
    if (l.startsWith("- ") && blocks.at(-1)?.startsWith("- ")) blocks[blocks.length - 1] += "\n" + l;
    else if (l.trim()) blocks.push(l);
  }
  // Two or more pictures in one section go side by side under its first paragraph; a single one stands beside the text.
  for (let i = 0; i < blocks.length; i++) {
    if (!blocks[i].startsWith("## ")) continue;
    let e = i + 1;
    while (e < blocks.length && !/^(## |@table)/.test(blocks[e])) e++;
    const s = blocks.slice(i + 1, e),
      pics = s.filter((b) => /^(!|@photo )/.test(b));
    if (pics.length < 2) continue;
    const rest = s.filter((b) => !pics.includes(b));
    blocks.splice(i + 1, e - i - 1, rest[0], "@row " + pics.join("\t"), ...rest.slice(1));
  }
  for (const b of blocks) {
    let m;
    if ((m = /^## (.*)/.exec(b))) html += `${was(m[1])}<h2 id="${slug(m[1])}">${esc(m[1])}</h2>`;
    else if (b.startsWith("@row "))
      html += `<div class="trio" tabindex="0" role="group" aria-label="Pictures in this section">${b
        .slice(5)
        .split("\t")
        .map((x) => (x[0] === "!" ? fig(x.slice(1), "th") : photo(x.slice(7))))
        .join("")}</div>`;
    else if (b[0] === "!") html += fig(b.slice(1), "th");
    else if ((m = /^@photo (\S+)/.exec(b))) html += photo(m[1]);
    else if ((m = /^@draw (\w+) \| (.+)/.exec(b))) html += draw(m[1], m[2]);
    else if ((m = /^@table (\w+)/.exec(b))) html += TABLES[m[1]]();
    else if (b.startsWith("- "))
      html += `<ul>${b
        .split("\n")
        .map((x) => `<li>${text(x.slice(2))}</li>`)
        .join("")}</ul>`;
    else html += `<p>${text(b)}</p>`;
  }
  return html;
};
