// The local editor (scripts/dev.mjs): what it offers on each kind of page, what it refuses, and what a save would write. It never writes here.
import { wordsOf, apply } from "../scripts/dev.mjs";
const no = (c) => {
  try {
    apply(c);
    return "";
  } catch (e) {
    return e.message;
  }
};
export default [
  {
    name: "editor",
    quick: true,
    run({ ok, reads }) {
      reads("scripts/dev.mjs", "apps/krita.json", "articles/oekaki.md", "data/words.json", "data/manual-edits.json", "changelog.md");
      const k = wordsOf("/wiki/krita"),
        story = k.find((x) => x.at === "story"),
        word = wordsOf("/")[0],
        md = wordsOf("/wiki/oekaki")[0],
        day = /^\d{4}-\d\d-\d\d$/;
      ok(
        "an app's words",
        story && k.some((x) => x.at === "summary") && k.every((x) => x.file === "apps/krita.json"),
        k.map((x) => x.at),
      );
      ok("an article", md?.file === "articles/oekaki.md");
      ok(
        "a feature's article",
        wordsOf("/wiki/feature/pressure")[0]?.file === "articles/featureset/pressure.md",
        wordsOf("/wiki/feature/pressure"),
      );
      ok("the maker's own words", wordsOf("/wiki/about").length > 2 && word.at === "note");
      ok("nothing on a list", !wordsOf("/wiki/all").length && !wordsOf("/wiki/../../etc/passwd").length);
      const a = JSON.parse(apply([{ ...story, now: story.was + " More." }]).get("apps/krita.json"));
      ok("a record is saved with a dated note", a.story.endsWith(" More.") && day.test(a.manualEdits.story), a.manualEdits);
      const b = apply([{ ...word, now: word.was + " More." }]);
      ok(
        "so are the maker's words",
        JSON.parse(b.get("data/words.json")).note.endsWith(" More.") &&
          JSON.parse(b.get("data/manual-edits.json")).some((n) => n.now.endsWith("Send feedback More.") && day.test(n.date)),
      );
      const c = apply([{ ...md, now: md.was + "\nA new line.\n" }]);
      ok(
        "and an article's new lines",
        c.get("articles/oekaki.md").endsWith("\nA new line.\n") && JSON.parse(c.get("data/manual-edits.json")).at(-1).now === "A new line.",
      );
      ok("refuses what changed meanwhile", /changed since/.test(no([{ ...story, was: "Something else.", now: "x" }])));
      ok("refuses an empty text", /emptied/.test(no([{ ...story, now: " " }])));
      ok(
        "refuses other files",
        ["package.json", "apps/../package.json", "../x.json", "apps/nothing.json"].every((file) =>
          /Nothing editable/.test(no([{ file, at: "name", was: "a", now: "b" }])),
        ),
      );
      ok("refuses other fields", /Nothing editable/.test(no([{ file: "apps/krita.json", at: "id", was: "krita", now: "x" }])));
    },
  },
];
