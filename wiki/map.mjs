// The timeline's code, in one file for the page: the parts of index.html between //<map> and //</map> that draw it, what they need to know about
// each app, and wiki/map.js. The page draws the map itself, so it can lay it out again for any filter.
import fs from "node:fs"; import path from "node:path";
const root = path.join(import.meta.dirname, "..");
// What the drawing asks of a page: where to draw, how wide, and which apps.
const FRAME = (parts) => `const drawMap = (() => {
let group = "type", inView = () => true, el = {}, bars = {}, cat = "";
const $ = (id) => el[id], pic = "icon", near = true, mapPics = () => {}, stay = () => {}, nearMap = null, requestAnimationFrame = () => {}, at = new Map(tools.map((t) => [t.id, t])), by = (id) => at.get(id), iconFile = (id) => (by(id)?.icon ? "/" + by(id).icon : ""), shotOf = (t) => t.shot && [t.shot];
${parts}
return (svg, o) => { group = o.group; inView = o.fits; bars = { matches: o.width < 1200 }; el = { map: svg, mapbox: { clientWidth: o.width, least: 0 }, maplg: {} }; map(); return el.maplg.innerHTML; };
})();`;
/** The script of the timeline page, and the words of its key. `tagsOf` gives an app's filters, `files` its icon and its picture. */
export function timeline(tools, events, tagsOf, files) {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8"), parts = [...html.matchAll(/^\/\/<map>\n([^]*?)^\/\/<\/map>$/gm)].map((m) => m[1]).join("").replaceAll("'thumbs/", "'/thumbs/"); if (!/^function map\(/m.test(parts)) throw Error("index.html has no map to draw");
  const pick = (o, ...k) => Object.fromEntries(k.filter((x) => o[x] != null && o[x] !== false).map((x) => [x, o[x]]));
  const T = tools.map((t) => { const n = Math.max(0, ...(t.reach || []).filter((r) => !/across the whole/.test(r.text)).map((r) => r.n || 0)), { icon, shot } = files(t);
    return { ...pick(t, "id", "name", "year", "ended", "revived", "approx", "era", "kind", "status", "updates", "orgs", "byKind", "oekaki"), ...(t.lastRelease ? { lastRelease: { date: t.lastRelease.date } } : {}), ...(t.versions ? { versions: t.versions.map((v) => pick(v, "name", "year")) } : {}), ...(t.parents?.length ? { parents: t.parents.map((p) => pick(p, "id", "name", "year", "rel")) } : {}), ...(n ? { reach: [{ n }] } : {}), ...(t.signals?.wiki ? { signals: { wiki: t.signals.wiki } } : {}), ...(icon ? { icon } : shot ? { shot } : {}), f: tagsOf(t) }; });
  const data = `const tools = ${JSON.stringify(T)}, events = ${JSON.stringify(events.filter((e) => e.mark).map((e) => pick(e, "year", "title", "mark")))};\n`, draw = data + FRAME(parts);
  const key = new Function(draw + `return drawMap({ dataset: {}, setAttribute() {} }, { group: "type", width: 1225, fits: () => true });`)().replace(/<span class="mo2">.*?<\/span>/, "");
  return { js: `(() => {\n${draw}\n${fs.readFileSync(path.join(root, "wiki/map.js"), "utf8")}\n})();\n`, draw, key };
}
