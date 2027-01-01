// Which pages there are: one for every article, app, feature, and category, and the few others. Pages are known by a key: the app's id,
// f:<feature>, or c:<category>.
import fs from "node:fs";
import { NOW } from "../timeline/rules.mjs";
import { T, and, bad, features, gone, nm, root, slug, titled, tools, top3 } from "./base.mjs";
export const P = new Map(),
  url = (k) => "/wiki/" + (P.get(k)?.slug ?? bad.push("no page " + k)) + "";
const add = (k, slug, title, desc, o = {}) => {
  for (const p of P.values()) if (p.slug === slug) bad.push("two pages at " + slug);
  P.set(k, { k, slug, title, desc, links: new Set(), ...o });
};
const texts1 = (d) =>
  fs
    .readdirSync(root + d)
    .filter((f) => f.endsWith(".md"))
    .map((f) => ({ k: f.slice(0, -3), body: fs.readFileSync(root + d + "/" + f, "utf8") }));
export const LONG = texts1("articles")
  .map(({ k, body }) => {
    const m = /^---\ntitle: (".*")\ndescription: (".*")\norder: (\d+)\n---\n/.exec(body);
    if (!m) throw Error(`articles/${k}.md needs a title, a description, and an order at the top`);
    return { k, title: JSON.parse(m[1]), desc: JSON.parse(m[2]), order: +m[3], body: body.slice(m[0].length).trim() };
  })
  .sort((a, b) => a.order - b.order);
export const TOPIC = Object.fromEntries(texts1("articles/featureset").map((a) => [a.k, a.body.trim()])); // More about one feature, for its page.
for (const a of LONG) add(a.k, a.k, a.title, a.desc, { type: "Article", a });
// The badge: a site is a place to post drawings, a webapp runs first of all in a browser, and the rest are apps.
const SITE = new Set([
  "2draw",
  "10eastern",
  "drawr",
  "sketchfu",
  "sketchport",
  "ratemydrawings",
  "queeky",
  "odosketch",
  "pixiv-sketch",
  "slimber",
  "tegaki-blog",
  "sketchswap",
]);
// What the badge says. A demo is a kind of its own, whatever it runs on.
const kindOf = (t) =>
  t.demo
    ? "Demo"
    : t.era === "share" || SITE.has(t.id)
      ? "Site"
      : (t.era === "browser" && (!t.tags || t.tags.platforms.length)) || (t.era !== "studio" && t.tags?.platforms?.[0] === "Web")
        ? "Webapp"
        : "App";
for (const id of SITE) if (!T.get(id)) bad.push("no record for the site " + id);
for (const t of tools) add(t.id, t.id, titled(t), t.summary, { type: kindOf(t), t });
// Notes to whoever fills in the records, such as "(note price)", stay out of the pages.
for (const f of features) f.desc = f.desc.replace(/ \(note [^)]*\)/, "").replace(/ Left blank for .*$/, "");
for (const f of features) add("f:" + f.id, "feature/" + slug(f.label), f.label, f.desc, { type: "Featureset", f });
export const KIND = {
  studio: "Desktop painting programs",
  vector: "Vector drawing programs",
  mobile: "Phone and tablet apps",
  console: "Drawing on game consoles",
  applet: "Oekaki applets and boards",
  browser: "Browser drawing apps",
  canvas: "Shared canvases",
  game: "Drawing games",
  social: "Drawing communities",
  share: "Art websites",
};
// Some apps are of more than one kind. Drawing in a web page began with plug-ins, so the Java and Flash ones are browser apps too.
const ALSO = {
  browser: [
    "ascii2draw",
    "bbspainter",
    "capycanvas",
    "chibipaint",
    "entropybrush",
    "lascaux-sketch",
    "nico-oekakiko",
    "odosketch",
    "oekakibbs",
    "paintbbs",
    "picturebbs",
    "ratemydrawings",
    "shipainter",
    "slimber",
    "sumopaint",
  ],
  canvas: ["paintchat", "drawpile", "opencanvas", "tldraw", "reveriepaint", "figma"],
  game: ["quickdraw", "drawesome"],
  console: ["drawful", "pictionary"],
  social: ["2draw", "flipnote", "colors-ds", "miiverse", "penup", "sketchclub"],
  vector: ["boxysvg", "svg-edit", "figma", "concepts", "linearity", "adobe-ideas", "lascauxpro"],
  mobile: ["drawsomething"],
  applet: ["takamin-oekaki-chat", ...tools.filter((t) => t.oekaki).map((t) => t.id)],
};
for (const id of Object.values(ALSO).flat()) if (!T.get(id)) bad.push("no record for " + id);
export const kinds = (t) => [t.era, ...Object.keys(ALSO).filter((k) => k !== t.era && ALSO[k].includes(t.id))];
export const cats = new Map(),
  cat = (g, title, t, k = "c:" + slug(title)) => {
    if (!cats.has(k)) cats.set(k, { g, title, l: [] });
    const c = cats.get(k);
    if (!c.l.includes(t)) c.l.push(t);
    return k;
  };
export const catsOf = new Map(
  tools.map((t) => [
    t.id,
    [
      ...kinds(t).map((k) => cat("By kind", KIND[k] || bad.push("kind of " + t.id), t)),
      cat("By decade", `Apps of the ${Math.floor(t.year / 10) * 10}s`, t),
      ...(t.tags?.platforms || [])
        .filter((p) => p !== "Other" && p !== "Console")
        .map((p) => cat("By platform", p === "Web" ? "Apps on the web" : `Apps for ${p}`, t)),
      ...(t.tags?.open === "yes" ? [cat("By license", "Open-source apps", t)] : []),
      ...(t.tags?.ai === "yes" ? [cat("By how they were made", "Apps built with AI", t)] : []),
      ...(t.size === "indie" ? [cat("By how they were made", "Apps by independent makers", t)] : []),
      ...(t.demo ? [cat("By status", "Demos and experiments", t)] : []),
      ...(gone(t) ? [cat("By status", "Discontinued apps", t)] : []),
      ...(t.orgs || [])
        .filter((o) => tools.filter((x) => x.orgs?.includes(o)).length > 1)
        .map((o) => cat("By maker", o, t, "m:" + slug(o))),
    ],
  ]),
);
// Two makers with the same apps, such as Apple and Claris, share one list: the first one's.
for (const [k, c] of [...cats])
  if (
    c.g === "By maker" &&
    [...cats].find(([, x]) => x.g === c.g && x.l.join() === c.l.join() && x.l.every((t, i) => t === c.l[i]))[0] !== k
  ) {
    cats.delete(k);
    for (const [id, l] of catsOf)
      catsOf.set(
        id,
        l.filter((x) => x !== k),
      );
  }
// A few words about each maker, for its page. `also` is another name that its apps are credited to.
export const MAKER = Object.fromEntries(
  texts1("articles/makers").map(({ k, body }) => {
    const m = /^---\nname: (".*")\n(?:also: (".*")\n)?---\n/.exec(body);
    if (!m) throw Error(`articles/makers/${k}.md needs a name at the top`);
    const name = JSON.parse(m[1]);
    if (slug(name) !== k || cats.get("m:" + k)?.title !== name) bad.push(`articles/makers/${k}.md is about nobody with two apps here`);
    return ["m:" + k, { k, names: [name, ...(m[2] ? [JSON.parse(m[2])] : [])], body: body.slice(m[0].length).trim() }];
  }),
);
for (const k of cats.keys()) if (k.startsWith("m:") && !MAKER[k]) bad.push(`articles/makers/${k.slice(2)}.md is missing`);
// The newest year has its own list, opened from the main page. It adds nothing to an app’s page, which already has its decade.
export const THIS = NOW - 1,
  FRESH = `New in ${THIS}`;
for (const t of tools) if (t.year === THIS) cat("By decade", FRESH, t);
// The three with the most sources stand for the list, in order of year.
for (const [k, c] of cats) {
  c.l.sort((a, b) => a.year - b.year || nm(a).localeCompare(nm(b)));
  if (MAKER[k]) {
    add(
      k,
      "maker/" + k.slice(2),
      c.title,
      `${c.l.length} apps${c.l.some((t) => t.era === "share") ? " and sites" : ""} by ${c.title}${c.l.length > 3 ? ", including " : ": "}${and(top3(c.l).map(nm))}.`,
      { type: "Maker", c, m: MAKER[k] },
    );
    continue;
  }
  add(
    k,
    "category/" + slug(c.title),
    c.title,
    c.title === "Demos and experiments"
      ? `${c.l.length} apps that their makers or publishers call a demo, an experiment, or a test, or whose public work took less than a month and then stopped.`
      : `${c.l.length} ${c.title === KIND.share ? "sites" : c.l.length === 1 ? "app" : "apps"}${c.l.length > 3 ? ", including " : ": "}${and(top3(c.l).map(nm))}.`,
    { type: "Category", c },
  );
}
add("about", "about", "About this site", "Who made this, and why.", { type: "About" });
add("how-this-site-works", "how-this-site-works", "How this site works", "The pages, the search, and the timeline.", { type: "About" });
add("feedback", "feedback", "Feedback and contributing", "How to report a mistake, suggest an app, or send a change.", { type: "About" });
add("changes", "changes", "Changelog", "What changed, day by day.", { type: "About" });
add("search", "search", "Search", "Search every page.", { type: "" });
add("index", "all", "Apps and sites", `${tools.length} drawing and painting apps and art websites, A to Z.`, { type: "" });
add("articles", "articles", "Articles", `${LONG.length} stories and explainers on how people draw and paint with computers.`, { type: "" });
add("timeline", "timeline", "Timeline", `${tools.length} drawing and painting apps and art websites by year, and how they connect.`, {
  type: "",
});
add("home", "", "Main page", "An open source illustrated encyclopedia of drawing and painting apps, 1973 to today.", { type: "" });
