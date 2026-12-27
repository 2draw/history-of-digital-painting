// Checks data against schema.json (JSON Schema, draft 2020-12): only the keywords our schema uses, in one small file, so nothing has to be
// installed. A keyword it does not know is an error, never skipped, so no rule can look checked when it is not.
//   const { validate } = await import("./schema.mjs"); validate("tool", record)   →  ["reach[0].unit is \"people\": needs one of …", …]
import fs from "node:fs";
import path from "node:path";
const SCHEMA = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "../../data/schema.json"), "utf8")),
  regs = new Map();
const re = (p) => regs.get(p) || (regs.set(p, new RegExp(p, "u")), regs.get(p));
const typeOf = (v) => (v === null ? "null" : Array.isArray(v) ? "array" : Number.isInteger(v) ? "integer" : typeof v),
  isObj = (v) => typeOf(v) === "object";
const is = (v, t) => typeOf(v) === t || (t === "number" && typeOf(v) === "integer"),
  say = (v) => {
    const s = JSON.stringify(v) ?? "nothing";
    return s.length > 70 ? s.slice(0, 70) + "…" : s;
  };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b),
  count = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;
const def = (ref) => {
  const d = /^#\/\$defs\/(\w+)$/.exec(ref);
  if (!d || !SCHEMA.$defs[d[1]]) throw Error("schema.json points at nothing: " + ref);
  return SCHEMA.$defs[d[1]];
};
// Each rule gets (its value in the schema, the data, where, add, the schema around it).
const RULES = {
  $ref: (r, v, at, add) => add(...run(def(r), v, at)),
  type: (t, v, at, add) => {
    const l = [].concat(t);
    if (!l.some((x) => is(v, x))) add([at, `is ${typeOf(v)}, needs ${l.join(" or ")}`]);
  },
  enum: (l, v, at, add) => {
    if (!l.some((x) => same(x, v))) add([at, `is ${say(v)}: needs one of ${l.join(", ")}`]);
  },
  const: (c, v, at, add) => {
    if (!same(c, v)) add([at, `is ${say(v)}: needs ${say(c)}`]);
  },
  pattern: (p, v, at, add) => {
    if (typeof v === "string" && !re(p).test(v)) add([at, `is ${say(v)}: does not match ${p}`]);
  },
  minLength: (n, v, at, add) => {
    if (typeof v === "string" && [...v].length < n) add([at, "is empty"]);
  },
  minimum: (n, v, at, add) => {
    if (typeof v === "number" && v < n) add([at, `is ${v}: needs ${n} or more`]);
  },
  maximum: (n, v, at, add) => {
    if (typeof v === "number" && v > n) add([at, `is ${v}: needs ${n} or less`]);
  },
  exclusiveMinimum: (n, v, at, add) => {
    if (typeof v === "number" && !(v > n)) add([at, `is ${v}: needs more than ${n}`]);
  },
  minItems: (n, v, at, add) => {
    if (Array.isArray(v) && v.length < n) add([at, `needs at least ${count(n, "item")}`]);
  },
  maxItems: (n, v, at, add) => {
    if (Array.isArray(v) && v.length > n) add([at, `has ${v.length}: ${count(n, "item")} at most`]);
  },
  uniqueItems: (u, v, at, add) => {
    if (u && Array.isArray(v) && new Set(v.map((x) => JSON.stringify(x))).size !== v.length) add([at, `repeats an item: ${say(v)}`]);
  },
  items: (s, v, at, add) => {
    if (Array.isArray(v)) v.forEach((x, i) => add(...run(s, x, `${at}[${i}]`)));
  },
  contains: (s, v, at, add) => {
    if (Array.isArray(v) && !v.some((x) => !run(s, x, at).length)) add([at, "lacks an item it needs"]);
  },
  required: (l, v, at, add) => {
    if (isObj(v)) for (const k of l) if (!Object.hasOwn(v, k)) add([at, "has no " + k]);
  },
  properties: (ps, v, at, add) => {
    if (isObj(v)) for (const k in ps) if (Object.hasOwn(v, k)) add(...run(ps[k], v[k], at ? `${at}.${k}` : k));
  },
  additionalProperties: (s, v, at, add, all) => {
    if (isObj(v))
      for (const k of Object.keys(v))
        if (!Object.hasOwn(all.properties || {}, k))
          add(...(s === false ? [[at, "has an unknown field: " + k]] : run(s, v[k], at ? `${at}.${k}` : k)));
  },
  allOf: (l, v, at, add) => {
    for (const s of l) add(...run(s, v, at));
  },
  anyOf: (l, v, at, add) => {
    if (l.every((s) => run(s, v, at).length)) add([at, "fits none of the allowed shapes"]);
  },
  not: (s, v, at, add) => {
    if (!run(s, v, at).length) add([at, `is ${say(v)}: not allowed`]);
  },
  if: (s, v, at, add, all) => {
    const next = run(s, v, at).length ? all.else : all.then;
    if (next) add(...run(next, v, at));
  },
};
const NOTES = new Set(["$schema", "$defs", "$comment", "title", "description", "then", "else"]);
/** What is wrong, as [where, what] pairs. A rule's own $comment replaces the general words. */
function run(schema, v, at) {
  const out = [];
  for (const k in schema) {
    if (NOTES.has(k)) continue;
    if (!RULES[k]) throw Error("schema.js does not know the keyword " + k);
    RULES[k](schema[k], v, at, (...e) => out.push(...e), schema);
  }
  return out.length && schema.$comment ? [[at, `${schema.$comment}${v === null || typeof v !== "object" ? ": " + say(v) : ""}`]] : out;
}
// A misspelled keyword is found at once, even in a branch that today's data never reaches.
(function known(s) {
  if (typeof s !== "object" || s === null) return;
  for (const [k, x] of Object.entries(s)) {
    if (!NOTES.has(k) && !RULES[k]) throw Error("schema.js does not know the keyword " + k);
    if (k === "$ref") def(x);
    if (k === "properties" || k === "$defs") Object.values(x).forEach(known);
    else if (k === "allOf" || k === "anyOf") x.forEach(known);
    else if (["items", "contains", "additionalProperties", "not", "if", "then", "else"].includes(k)) known(x);
  }
})(SCHEMA);
export const validate = (name, data) => run(def("#/$defs/" + name), data, "").map(([at, what]) => (at ? at + " " : "") + what);
