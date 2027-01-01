// Puts the timeline's script together: the facts it needs about each app, the rules and the drawing (rules.mjs and draw.js), and what the page does
// with them (view.js). The page draws the map itself, so it can lay it out again for any filter.
import fs from "node:fs";
import path from "node:path";
const read = (f) => fs.readFileSync(path.join(import.meta.dirname, f), "utf8");
// What the drawing asks of a page: where to draw, how wide, and which apps.
const FRAME = (parts) => `const drawMap = (() => {
let group = "type", inView = () => true, el = {}, bars = {}, cat = "";
const $ = (id) => el[id], pic = "icon", near = true, mapPics = () => {}, stay = () => {}, nearMap = null, requestAnimationFrame = () => {}, at = new Map(tools.map((t) => [t.id, t])), by = (id) => at.get(id), iconFile = (id) => (by(id)?.icon ? "/" + by(id).icon : ""), shotOf = (t) => t.shot && [t.shot];
${parts}
return (svg, o) => { group = o.group; inView = o.fits; bars = { matches: o.width < 1200 }; el = { map: svg, mapbox: { clientWidth: o.width, least: 0 }, maplg: {} }; map(); return el.maplg.innerHTML; };
})();`;
/** The script of the timeline page, and the words of its key. `tagsOf` gives an app's filters, `files` its icon and its picture. */
export function timeline(tools, events, tagsOf, files) {
  const parts = read("rules.mjs").replace(/^export /gm, "") + read("draw.js");
  const pick = (o, ...k) => Object.fromEntries(k.filter((x) => o[x] != null && o[x] !== false).map((x) => [x, o[x]]));
  const T = tools.map((t) => {
    const n = Math.max(0, ...(t.reach || []).filter((r) => !/across the whole/.test(r.text)).map((r) => r.n || 0)),
      { icon, shot } = files(t);
    return {
      ...pick(
        t,
        "id",
        "name",
        "year",
        "ended",
        "revived",
        "done",
        "approx",
        "era",
        "kind",
        "status",
        "updates",
        "orgs",
        "byKind",
        "oekaki",
      ),
      ...(t.lastRelease ? { lastRelease: { date: t.lastRelease.date } } : {}),
      ...(t.versions ? { versions: t.versions.map((v) => pick(v, "name", "year")) } : {}),
      ...(t.parents?.length ? { parents: t.parents.map((p) => pick(p, "id", "name", "year", "rel")) } : {}),
      ...(n ? { reach: [{ n }] } : {}),
      ...(t.signals?.wiki ? { signals: { wiki: t.signals.wiki } } : {}),
      ...(icon ? { icon } : shot ? { shot } : {}),
      f: tagsOf(t),
    };
  });
  const data = `const tools = ${JSON.stringify(T)}, events = ${JSON.stringify(events.filter((e) => e.mark).map((e) => pick(e, "year", "title", "mark")))};\n`,
    draw = data + FRAME(parts);
  const key = new Function(
    draw + `return drawMap({ dataset: {}, setAttribute() {} }, { group: "type", width: 1225, fits: () => true });`,
  )().replace(/<span class="mo2">.*?<\/span>/, "");
  return { js: `(() => {\n${draw}\n${read("view.js")}\n})();\n`, draw, key };
}
