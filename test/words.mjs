// The words of the records, the milestones, and the articles, held to the lists under "Writing" in STYLE.md. Quotes, and what Marcello wrote by hand, are left alone.
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, ".."),
  LONG = 40;
const NO = {
  praise:
    /\b(legendary|iconic|acclaimed|renowned|famous|famously|beloved|celebrated|landmark|cutting-edge|innovative|revolutionary|groundbreaking|pioneering|remarkable|powerful(?! enough)|stunning|seamless(ly)?|vibrant|robust)\b/i,
  filler:
    /\b(additionally|moreover|furthermore|crucial|pivotal|delves?|underscor(es|ed|ing)|tapestry|testament|foster(s|ed|ing)?|garner(s|ed)?|boasts?|serves? as|stands as|paved the way|notably|interestingly|ultimately|essentially|it should be noted|not (just|only|merely) [^.]* but)\b/i,
  "a long word for a short one":
    /\b(utili[sz](e|es|ed|ing)|prior to|in order to|due to the fact|whilst|numerous|subsequently|thereby|generally available|general availability)\b/i,
  "no date": /\b(recently|currently|nowadays|these days|at present)\b/i,
  "nobody says it":
    /\b(is|are|was|were) (widely |generally |often )?(regarded|considered|seen|said to be)\b|\b(some|many) (people )?(say|consider|believe)\b/i,
  "takes sides": /\b(claim(s|ed)|admit(s|ted)|reveal(s|ed)|insist(s|ed))\b/i,
};
const plain = (s) =>
    s
      .replace(/\[\^[^\]]*\]/g, "")
      .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, (m, x) => x[0].toUpperCase() + x.slice(1))
      .replace(/\*\*/g, "")
      .replace(/“[^”]*”/g, "“”"),
  split = (s) => plain(s).split(/(?<=[.!?]”?)\s+(?=[A-Z“])/);
/** What is wrong with a text: [where, rule, the sentence]. */
export const faults = (where, s) =>
  split(s).flatMap((x) => [
    ...Object.entries(NO)
      .filter(([k, r]) => r.test(x) && !(k === "nobody says it" && /\b(says|said|wrote|calls|called)\b/.test(x)))
      .map(([k]) => [where, k, x.slice(0, 160)]),
    ...(x.split(/\s+/).length > LONG ? [[where, "over " + LONG + " words", x.slice(0, 160)]] : []),
  ]);
const BAD = {
  praise: "It is a powerful app.",
  filler: "It serves as a sketchbook.",
  "a long word for a short one": "It was made generally available in 2022.",
  "no date": "It was recently sold.",
  "nobody says it": "It is widely regarded as the first.",
  "takes sides": "Its maker claims it is fast.",
  ["over " + LONG + " words"]: "It" + " and it".repeat(21) + ".",
};
export default [
  {
    name: "words",
    quick: true,
    run({ ok, reads }) {
      reads("apps", "data/milestones.json", "articles", "articles/featureset", "articles/makers");
      const read = (f) => fs.readFileSync(path.join(root, f), "utf8"),
        bad = [];
      for (const f of fs.readdirSync(path.join(root, "apps")).filter((f) => f.endsWith(".json"))) {
        const t = JSON.parse(read("apps/" + f));
        for (const k of ["summary", "story", "inspiration"])
          if (typeof t[k] === "string" && !t.manualEdits?.[k]) bad.push(...faults(f.slice(0, -5) + " " + k, t[k]));
      }
      const e = JSON.parse(read("data/milestones.json"));
      (Array.isArray(e) ? e : e.events).forEach((x) => {
        if (!x.manualEdits?.text) bad.push(...faults("milestone " + x.title, x.text));
      });
      for (const f of fs.readdirSync(path.join(root, "articles"), { recursive: true }).filter((f) => f.endsWith(".md")))
        for (const l of read("articles/" + f)
          .replace(/^---\n[^]*?\n---\n/, "")
          .split("\n"))
          if (l && !/^[#@!|]/.test(l)) bad.push(...faults("article " + f, l.replace(/^- /, "")));
      ok("the words follow STYLE.md", !bad.length, bad);
      for (const [k, x] of Object.entries(BAD))
        ok(
          "catches: " + k,
          faults("", x).some((f) => f[1] === k),
          faults("", x),
        );
      ok("leaves quotes alone", !faults("", "Its maker called it “a powerful, iconic app.”").length);
    },
  },
];
