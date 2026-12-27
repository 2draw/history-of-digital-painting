// Makes thumbs/, the small pictures the contents cards and the timeline list use. Needs cwebp and dwebp.
//   thumbs/<name>.webp       a small copy of every picture a record or the editors section uses
//   thumbs/map-<name>.webp  a tiny copy, 3 by 2, for the map
//   thumbs/cut-<id>.webp     a cropped copy for each tool in CUT (index.html): the Timeline card at the top and some decade cards
// A picture is made again only when it is missing or older than what it is made from; a new crop needs --all.
//   node thumbs.mjs          node thumbs.mjs --all
import fs from "fs"; import os from "os"; import path from "path"; import { execFileSync as run } from "child_process";
const dir = path.dirname(new URL(import.meta.url).pathname), W = 560, CUTW = 420, all = process.argv.includes("--all"), tmp = path.join(os.tmpdir(), "thumb-" + process.pid + ".png");
// What each cropped copy shows, as [left, top, width, height] in fractions of the picture, chosen so no words or controls are cut in half.
const CROP = { superpaint: [0, 0, 1, 1], macpaint: [0, 0, 0.88, 1], deluxepaint: [0.345, 0.055, 0.58, 0.87], mariopaint: [0, 0, 1, 1], opencanvas: [0.024, 0.127, 0.606, 0.552], procreate: [0.13, 0.09, 0.465, 0.6], lascauxpro: [0.301, 0.116, 0.457, 0.55], klad: [0.113, 0.07, 0.546, 0.866] };
// A crop made from another picture of the tool than its first one.
const FROM = { procreate: "screens/procreate-3-2015.webp" };
const shotOf = (id) => JSON.parse(fs.readFileSync(dir + "/research/" + id + ".json", "utf8")).shot?.file;
// A fresh checkout has no shots/ (git ignores it), so take what is missing from the site's own copies, as preview.js does.
const media = dir + "/../../html/media/tools/shots"; fs.mkdirSync(dir + "/shots", { recursive: true });
if (fs.existsSync(media)) for (const f of fs.readdirSync(media)) if (!fs.existsSync(dir + "/shots/" + f)) fs.copyFileSync(media + "/" + f, dir + "/shots/" + f);
const shots = fs.readdirSync(dir + "/shots").filter((f) => /-desk-(archive|editor)\.webp$/.test(f)).map((f) => "shots/" + f);
const files = [...fs.readdirSync(dir + "/research").map((f) => shotOf(f.slice(0, -5))).filter(Boolean), ...shots];
fs.mkdirSync(dir + "/thumbs", { recursive: true }); let made = 0;
function make(from, name, width, quality, crop) {
  const to = path.join(dir, "thumbs", name); from = path.join(dir, from);
  if (!all && fs.existsSync(to) && fs.statSync(to).mtimeMs >= fs.statSync(from).mtimeMs) return;
  run("dwebp", ["-quiet", from, "-o", tmp]); const head = fs.readFileSync(tmp), w = head.readUInt32BE(16), h = head.readUInt32BE(20);
  const c = crop && [crop[0] * w, crop[1] * h, crop[2] * w, crop[3] * h].map(Math.round), wide = c ? c[2] : w;
  run("cwebp", ["-quiet", "-q", quality, "-m", "6", ...(c ? ["-crop", ...c.map(String)] : []), ...(wide > width ? ["-resize", String(width), "0"] : []), tmp, "-o", to]);
  if (!crop && fs.statSync(to).size > fs.statSync(from).size) fs.copyFileSync(from, to); made++;
}
// Width and height from a WebP file's header.
const size = (b) => { const k = b.toString("latin1", 12, 16); return k === "VP8X" ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)] : k === "VP8L" ? [1 + (b.readUInt32LE(21) & 0x3fff), 1 + ((b.readUInt32LE(21) >> 14) & 0x3fff)] : [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; };
for (const f of files) make(f, path.basename(f), W, "68");
// The pictures of other versions, which the turning points use.
for (const f of fs.readdirSync(dir + "/research")) { const t = JSON.parse(fs.readFileSync(dir + "/research/" + f, "utf8")); for (const s of [...(t.versions || []).map((v) => v.shot), ...(t.pics || []), t.now]) if (s && !files.includes(s.file)) make(s.file, path.basename(s.file), W, "68"); }
for (const e of JSON.parse(fs.readFileSync(dir + "/events.json", "utf8"))) if (e.pic && !files.includes(e.pic.file)) make(e.pic.file, path.basename(e.pic.file), W, "68");
const html = fs.readFileSync(dir + "/index.html", "utf8"), cut = /const CUT=\[([^\]]*)\]/.exec(html)[1].match(/[\w-]+/g);
for (const id of cut) { if (!CROP[id]) throw Error("no crop for " + id); make(FROM[id] || shotOf(id), "cut-" + id + ".webp", CUTW, "72", CROP[id]); }
// The map's copies: the middle of a wide picture, the top of a tall one, or of the crop above where there is one.
let map = 0;
for (const f of files) {
  const id = path.basename(f, ".webp"), b = fs.readFileSync(path.join(dir, f)), [w, h] = size(b), c = CROP[id] || [0, 0, 1, 1], W0 = c[2] * w, H0 = c[3] * h, k = Math.min(W0, H0 * 1.5);
  make(f, "map-" + path.basename(f), 168, "62", [c[0] + (W0 - k) / 2 / w, c[1] + (H0 - k / 1.5) * (H0 > W0 ? 0.08 : 0.35) / h, k / w, k / 1.5 / h]); map++;
}
fs.rmSync(tmp, { force: true }); console.log(files.length + cut.length + map, "small pictures,", made, "made now;", cut.length, "cropped");
