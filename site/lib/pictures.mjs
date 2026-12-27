// Pictures in the text, their credits, and app icons.
import path from "node:path";
import { A, EXTRA, note1, page } from "./text.mjs";
import { DRAW } from "./diagrams.mjs";
import { P } from "./catalog.mjs";
import { T, bad, cap, esc, has, nm, shotOf, small, tools, yr } from "./base.mjs";
export const HOW = {
  captured: "Captured for this history",
  press: "Published with an article or a review",
  archive: "From an archived page",
  developer: "Published by its maker",
  store: "From its app store page",
  other: "From another website",
  "free-license": "Shared under a free license",
  encyclopedia: "From an encyclopedia",
};
// Every picture has a page of its own: the whole picture, where it came from, and the articles that show it.
export const I = new Map(),
  kept = (s, t) => {
    if (!s || I.has(s.file)) return;
    const k = path.basename(s.file).replace(/\.\w+$/, "");
    for (const i of I.values()) if (i.slug === "image/" + k) bad.push("two pictures at image/" + k);
    if (!HOW[s.how || "captured"]) bad.push(`${s.file}: no words for how we got it (${s.how})`);
    I.set(s.file, { s, t, slug: "image/" + k, at: new Set() });
  };
for (const t of tools) for (const s of [shotOf(t), t.shot, ...(t.versions || []).map((v) => v.shot), ...(t.pics || [])]) kept(s, t);
for (const s of Object.values(EXTRA.pictures)) {
  if (!P.has(s.page)) bad.push("a picture for no page: " + s.page);
  kept(s, { id: s.page, name: s.name, extra: true });
}
export const shown = (s) => {
  const i = I.get(s?.file);
  if (!i) {
    bad.push(`${page.k}: a picture with no page: ${s?.file}`);
    return "";
  }
  i.at.add(page.k);
  return "/wiki/" + i.slug;
};
// A picture's source, numbered like any other.
export const pcite = (s) => {
  if (!s?.url || s.how === "captured") return "";
  return note1(s.url, { url: s.url, title: "Screenshot", by: s.by, site: s.site, read: s.read });
};
export const credit = (s) => {
  const by = s.by || s.site;
  return [cap(s.version), by && !s.version?.includes(by) && "Picture: " + by].filter(Boolean).join(". ");
};
/** An app and its picture in one name, without saying the app twice: "Photoshop CS2, 2005", "Krita, version 4.0, 2018". */
export const named = (name, version) =>
  !version
    ? name
    : version.toLowerCase().includes(name.toLowerCase())
      ? cap(version)
      : name + ", " + version.replace(/^Version /, "version ");
// "painter" is a tool's own picture; "painter 1.0" is the one of that version.
export const fig = (want, cls = "") => {
  const [, k, ver] = /^(\S+)(?: (.+))?$/.exec(want),
    t = T.get(k),
    s = ver ? t.versions?.find((v) => v.name === ver)?.shot : shotOf(t);
  if (!s) {
    bad.push("no picture of " + want);
    return "";
  }
  return `<figure class="${cls}"><a href="${shown(s)}"><img src="${small(s.file)}" width="${s.w}" height="${s.h}" alt="${esc(s.alt)}" loading="lazy"></a><figcaption>${ver && page.k === k ? `<small>${esc(credit(s))}</small>` : `${A(k, esc(s.version ? named(nm(t), s.version) : `${nm(t)}, ${yr(t)}`))}. <small>${esc(credit({ ...s, version: "" }))}</small>`}</figcaption></figure>`;
};
export const photo = (k) => {
  const s = EXTRA.pictures[k];
  if (!s) {
    bad.push("no picture " + k);
    return "";
  }
  return `<figure class="th"><a href="${shown(s)}"><img src="${small(s.file)}" width="${s.w}" height="${s.h}" alt="${esc(s.alt)}" loading="lazy"></a><figcaption>${esc(s.name)}. <small>${esc(s.caption)}</small></figcaption></figure>`;
};
export const draw = (k, say) => {
  if (!DRAW[k] || !say) {
    bad.push("no diagram or caption: " + k);
    return "";
  }
  return `<figure class="dg">${DRAW[k]()}<figcaption>${esc(say)} <small>Diagram drawn for this article.</small></figcaption></figure>`;
};
export const icon = (t, n = 28) =>
  t.icon?.file && has(t.icon.file)
    ? `<img class="ic" src="/${t.icon.file}" width="${n}" height="${n}" alt="" loading="lazy">`
    : `<span class="ic none" style="width:${n}px;height:${n}px" aria-hidden="true">${esc([...nm(t)][0])}</span>`;
