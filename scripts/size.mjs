// Writes each maker's size and active X accounts into apps/*.json, from the lists below. Run: node scripts/size.mjs
// size is who makes the tool now, or made it last. It is our own sorting, not a count of staff:
//   indie      one person or a few, on their own or with a studio of their own
//   small      an independent company whose business is its tools or its site
//   large      a big or publicly traded company, or a part of one
//   community  an open project or a site run by its members
// x lists accounts whose profile names the tool or its maker, and that posted in the year before `seen`.
import fs from "node:fs";
const L = (s) => s.trim().split(/\s+/);
const large = L(`adobe-sketch affinity-designer artacademy artpad behance clipstudio coreldraw deluxepaint deviantart deviantart-muro
  drawsomething drawmything expression figma flash flipnote freehand fresco freshpaint illustrator imaginationcubed instagram macdraw
  macpaint mariopaint miiverse mrpicassohead mspaint nico-oekakiko paintbox painter paintshoppro paper penup photoshop pictionary
  pictochat drawr pixiv pixiv-sketch quickdraw superpaint tumblr twitter`);
const indie = L(`aggie artflow ascii2draw aseprite heavypaint iscribble lascaux-pocket lascaux-sketch lascaux-sketch-2 lascauxpro
  painttool-sai ratemydrawings`);
const seen = "2026-12-24";
const X = {
  "2draw lascauxpro lascaux-pocket lascaux-sketch lascaux-sketch-2 ascii2draw": ["marcello3d Marcello Bastéa-Forte"],
  artstation: ["ArtStationHQ"],
  artstudio: ["lucky_clan"],
  aseprite: ["davidcapello David Capello", "aseprite"],
  cara: ["zemotion Jingna Zhang"],
  clipstudio: ["clipstudiopaint"],
  "colors-ds": ["colorslive_ Colors Live"],
  compositor: ["robbietilton Robbie Tilton"],
  deviantart: ["DeviantArt"],
  drawful: ["jackboxgames Jackbox Games"],
  entropybrush: ["dnewcome dnuke"],
  excalidraw: ["Vjeux Christopher Chedeau", "excalidraw"],
  figma: ["figma"],
  firealpaca: ["firealpaca_en"],
  flockmod: ["flockmod"],
  "gartic garticphone": ["Gartic"],
  grobpaint: ["grover_burger Zach"],
  groupboard: ["groupboard"],
  harmony: ["mrdoob Mr.doob"],
  ibispaint: ["ibisPaint"],
  inkscape: ["inkscape"],
  inkwash: ["johnowhitaker Jonathan Whitaker"],
  jspaint: ["isaiahodhner Isaiah Odhner"],
  kalapaint: ["KalaPaint"],
  klad: ["klad_studio"],
  linea: ["Iconfactory The Iconfactory"],
  linearity: ["linearityhq"],
  "litachix paintbbs-neo": ["satopian さとぴあ"],
  magicaldraw: ["kukusama くくさま"],
  magma: ["magma_com"],
  medibang: ["MediBangPaint_e"],
  moko: ["MokoCreate"],
  nekophoto: ["vomitselfie Vomni"],
  paintnet: ["rickbrewPDN Rick Brewster"],
  "photocraft vectorcraft": ["echelon Brandon Thomas", "get_artcraft ArtCraft"],
  pigmentlab: ["wieslawsoltes Wiesław Šoltés"],
  "pixiv-sketch": ["pixivsketch"],
  procreate: ["Procreate"],
  "rapier-watercolor": ["jackskip22 Jack Skipworth"],
  rebelle: ["escapemotions Escape Motions"],
  "sketch-app": ["sketch"],
  solstice: ["toma424_"],
  stillwet: ["aliceisplaying alice"],
  sumie: ["microbians Gabriel Suchowolski"],
  "takamin-oekaki-chat": ["takamin123 たかみん (Takamin)"],
  tldraw: ["tldraw"],
};
const x = {};
for (const [k, v] of Object.entries(X))
  for (const id of L(k))
    x[id] = v.map((s) => {
      const [h, ...n] = s.split(" ");
      return { handle: h, ...(n.length ? { name: n.join(" ") } : {}), seen };
    });
const count = {};
process.chdir(import.meta.dirname + "/..");
for (const f of fs.readdirSync("apps")) {
  const p = "apps/" + f,
    raw = fs.readFileSync(p, "utf8"),
    t = JSON.parse(raw);
  t.size = large.includes(t.id)
    ? "large"
    : indie.includes(t.id) || t.byKind === "people"
      ? "indie"
      : t.byKind === "community"
        ? "community"
        : t.byKind === "company"
          ? "small"
          : "unknown";
  if (x[t.id]) t.x = x[t.id];
  else delete t.x;
  (count[t.size] ??= []).push(t.id);
  const out = JSON.stringify(t, null, raw.startsWith('{\n "') ? 1 : 2) + "\n";
  if (out !== raw) fs.writeFileSync(p, out);
}
const ids = Object.values(count).flat();
for (const id of [...large, ...indie, ...Object.keys(x)]) if (!ids.includes(id)) console.log("no such tool:", id);
for (const [k, v] of Object.entries(count)) console.log(k, v.length);
console.log("with an X account:", Object.keys(x).length);
