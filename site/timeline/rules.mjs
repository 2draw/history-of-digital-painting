// Facts about time that the timeline and every page agree on. The browser gets these too (timeline.mjs takes out the word "export").
/** The year after the newest one: where the timeline ends. */
export const NOW = 2027;

export const life = (t) => {
  // [first year, end of the thick part, end of the thin part or null when it still runs, comeback]
  const lr = t.lastRelease?.date || "",
    lf = lr ? +lr.slice(0, 4) + (lr[5] ? (+lr.slice(5, 7) - 0.5) / 12 : 0.5) : 0;
  if (t.ended) {
    const e = t.ended + 0.8;
    return [t.year, lf && lf < e ? Math.max(lf, t.year + 0.3) : e, e, t.revived || 0];
  }
  return [t.year, lf && lf < NOW - 1.5 ? Math.max(lf, t.year + 0.3) : t.status === "abandoned" && !lf ? t.year + 0.8 : NOW, null, 0];
};
export const openSite = (t) => /^(art site|community)$/.test(t.kind) && !t.ended && t.status !== "abandoned";
export const going = (t) => !t.ended && (openSite(t) || (t.lastRelease ? life(t)[1] === NOW : t.year >= NOW - 1.5));
// A line on the map means updates: two known versions, or a release in a later year than the first.
export const kept = (t) =>
  openSite(t) ||
  t.updates > 1 ||
  new Set((t.versions || []).map((v) => v.name)).size > 1 ||
  (t.lastRelease?.date || "").slice(0, 4) > t.year;
// What kind of link one app has to another.
export const RK = (r) =>
  /inspired|remake|reaction/.test(r || "") ? "idea" : /sequel|success|same maker|shares a founder/.test(r || "") ? "people" : "code";
