// The history's records: reads them and checks them.
//   data/schema.json says what one record looks like: its fields, allowed values, dates, and addresses.
//   This file checks what a schema can't see: whether a footnote's source, a parent, a feature, or a picture's file exists.
import fs from "node:fs";
import path from "node:path";
import { validate } from "./schema.mjs";
const root = path.resolve(import.meta.dirname, "../..");
export const load = (dir = root) => {
  const read = (f) => {
    const s = fs.readFileSync(path.join(dir, f), "utf8");
    try {
      return JSON.parse(s);
    } catch (e) {
      throw Error(f + " is not valid JSON: " + e.message);
    }
  };
  const files = fs.readdirSync(path.join(dir, "apps")).filter((f) => f.endsWith(".json"));
  return {
    tools: files.map((f) => read("apps/" + f)),
    names: files.map((f) => f.slice(0, -5)),
    events: read("data/milestones.json"),
    features: read("data/features.json"),
  };
};
const marks = (s) => [...String(s || "").matchAll(/\[\^([\d,]+)\]/g)].flatMap((m) => m[1].split(",").map(Number)),
  web = (s) => /^https?:/.test(s?.url || "");
/** {bad: what is wrong, said: a line of counts}. */
export const check = ({ tools, names, events, features }, dir = root) => {
  const bad = [],
    ids = new Set(tools.map((t) => t.id)),
    known = new Set(features.map((f) => f.id)),
    listed = JSON.parse(fs.readFileSync(path.join(dir, "data/pictures.json"), "utf8")),
    here = (f) => fs.existsSync(path.join(dir, "pictures", f)) || f in listed;
  let rated = 0,
    sourced = 0;
  const noStory = [];
  const inRange = (name, srcs, uses) => {
    for (const [where, n] of uses) if (!(n >= 1 && n <= (srcs || []).length)) bad.push(`${name} footnote out of range: ${where} ${n}`);
  };
  tools.forEach((t, i) => {
    const id = t.id || names[i],
      shape = validate("tool", t);
    bad.push(...shape.map((x) => id + " " + x));
    if (t.id !== names[i]) bad.push(`${names[i]}.json has the id ${t.id}`);
    if (shape.length && !(t.features && Array.isArray(t.sources))) return; // too broken for the rest
    if (t.era !== "share") for (const f of known) if (!t.features[f]) bad.push(`${id} has no answer for the feature ${f}`);
    for (const k of Object.keys(t.features)) if (!known.has(k)) bad.push(`${id} extra feature ${k}`);
    const P = Array.isArray(t.parents) ? t.parents : [],
      C = t.cites || {};
    for (const p of P) if (p.id && !ids.has(p.id)) bad.push(`${id} parent has no record: ${p.id}`);
    inRange(id, t.sources, [
      ...marks(t.story).map((n) => ["story", n]),
      ...marks(t.summary).map((n) => ["summary", n]),
      ...Object.entries(C).flatMap(([k, v]) => [v].flat(2).map((n) => [k, n])),
      ...Object.entries(t.features).flatMap(([k, c]) => (c.src || []).map((n) => [k, n])),
      ...(t.reach || []).flatMap((r) => (r.src || []).map((n) => ["reach", n])),
      ...(t.versions || []).flatMap((v) => (v.src || []).map((n) => ["versions", n])),
      ...(t.lastRelease?.src || []).map((n) => ["lastRelease", n]),
      ...(t.demo?.src || []).map((n) => ["demo", n]),
      ...(t.tags?.aiSrc || []).map((n) => ["tags.aiSrc", n]),
    ]);
    if (C.parents && C.parents.length > P.length) bad.push(`${id} has footnotes for ${C.parents.length} parents, but only ${P.length}`);
    P.forEach((p, j) => {
      if (!(C.parents?.[j] || []).some((n) => web(t.sources[n - 1]) || /^Per the author/.test(t.sources[n - 1]?.title || "")))
        bad.push(`${id} has a line with no public source: ${p.id || p.name}`);
    });
    if (P.some((p, j) => !C.parents?.[j]?.length)) bad.push(id + " has a parent without a footnote");
    if (!marks(t.story).length) noStory.push(id);
    for (const c of Object.values(t.features))
      if (c.v !== "unknown") {
        rated++;
        if (c.src?.length) sourced++;
      }
    if (t.icon?.file?.endsWith(".webp") && !here(t.icon.file)) bad.push(id + " icon file missing: " + t.icon.file);
    if (t.storyShot && !(t.versions || []).some((v) => v.name === t.storyShot && v.shot))
      bad.push(`${id} storyShot names no version with a picture: ${t.storyShot}`);
    for (const s of [t.shot, t.now, ...(t.pics || []), ...(t.versions || []).map((v) => v.shot)])
      if (s?.file && !here(s.file)) bad.push(id + " picture file missing: " + s.file);
    // A picture named twice is described the same both times.
    const told = {};
    for (const s of [t.shot, t.now, ...(t.pics || []), ...(t.versions || []).map((v) => v.shot)])
      if (s?.file)
        for (const k of ["alt", "url", "version", "read"])
          if ((told[s.file] ??= s)[k] !== s[k]) bad.push(`${id} describes ${s.file} in two ways: ${k}`);
  });
  bad.push(...validate("events", events).map((x) => "events" + x), ...validate("features", features).map((x) => "features" + x));
  for (const e of events) {
    inRange(
      e.title,
      e.sources,
      marks(e.text).map((n) => ["text", n]),
    );
    for (const k of [...(e.tools || []), e.show, e.pic?.tool])
      if (k && !ids.has(k)) bad.push(`${e.title} names a tool with no record: ${k}`);
  }
  if (known.size !== features.length) bad.push("two features have one id");
  if (noStory.length) bad.push("stories without a footnote: " + noStory.join(" "));
  return {
    bad,
    said: `${sourced} of ${rated} ratings have a footnote; ${tools.filter((t) => t.icon).length} have an icon; ${tools.filter((t) => t.shot).length} have a picture`,
  };
};
