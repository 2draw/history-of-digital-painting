// The checks on the records, checked: every kind of mistake is made once in a copy in memory, and each must be reported.
import path from "node:path";
import { load, check } from "../site/lib/records.mjs";
const root = path.resolve(import.meta.dirname, "..");
const at = (d, id) => d.tools.find((t) => t.id === id),
  krita = (f) => (d) => f(at(d, "krita"), d);
// what is broken, how, and what the report must say
const BREAKS = [
  ["no story", krita((t) => delete t.story), "krita has no story"],
  ["no sources", krita((t) => delete t.sources), "krita has no sources"],
  ["no check date", krita((t) => delete t.lastChecked), "krita has no lastChecked"],
  ["no features", krita((t) => delete t.features), "krita has no features"],
  ["unknown era", krita((t) => (t.era = "stone")), 'krita era is "stone"'],
  ["misspelled field", krita((t) => (t.sumary = "x")), "krita has an unknown field: sumary"],
  ["bad answer", krita((t) => (t.features.layers.v = "maybe")), 'krita features.layers.v is "maybe"'],
  ["missing answer", krita((t) => delete t.features.layers), "krita has no answer for the feature layers"],
  ["extra feature", krita((t) => (t.features.smell = { v: "no" })), "krita extra feature smell"],
  ["parent without a record", krita((t) => t.parents.push({ id: "nobody", rel: "fork of" })), "krita parent has no record: nobody"],
  [
    "parent without a footnote",
    krita((t) => {
      t.parents = [{ id: "gimp", rel: "fork of" }];
      t.cites.parents = [[]];
    }),
    "krita has a parent without a footnote",
  ],
  [
    "line with no public source",
    krita((t) => {
      t.parents = [{ id: "gimp", rel: "fork of" }];
      t.cites.parents = [[1]];
      delete t.sources[0].url;
    }),
    "krita has a line with no public source: gimp",
  ],
  ["parent with no name", krita((t) => (t.parents = [{ rel: "fork of" }])), "krita parents[0] needs an id or a name"],
  ["source without a title", krita((t) => delete t.sources[1].title), "krita sources[1] has no title"],
  ["bad address", krita((t) => (t.sources[1].url = "krita.org")), "krita sources[1].url needs a web address"],
  ["bad date", krita((t) => (t.sources[1].read = "2026-13-01")), "krita sources[1].read needs a date"],
  ["story footnote out of range", krita((t) => (t.story += " Yes.[^999]")), "krita footnote out of range: story 999"],
  ["cites out of range", krita((t) => (t.cites.year = [999])), "krita footnote out of range: year 999"],
  ["cites below 1", krita((t) => (t.cites.year = [0])), "krita cites.year[0] is 0"],
  ["rating footnote out of range", krita((t) => (t.features.layers.src = [999])), "krita footnote out of range: layers 999"],
  [
    "version footnote out of range",
    (d) => (d.tools.find((t) => t.versions?.length).versions[0].src = [999]),
    "footnote out of range: versions 999",
  ],
  ["reach footnote out of range", (d) => (d.tools.find((t) => t.reach?.length).reach[0].src = [999]), "footnote out of range: reach 999"],
  ["reach without a footnote", (d) => delete d.tools.find((t) => t.reach?.length).reach[0].src, "reach[0] has no src"],
  ["reach unit", (d) => (d.tools.find((t) => t.reach?.length).reach[0].unit = "people"), 'reach[0].unit is "people"'],
  ["reach of zero", (d) => (d.tools.find((t) => t.reach?.length).reach[0].n = 0), "reach[0].n is 0"],
  ["reach without words", (d) => delete d.tools.find((t) => t.reach?.length).reach[0].text, "reach[0] has no text"],
  ["year without a footnote", krita((t) => delete t.cites.year), "krita has a year without a footnote"],
  ["year with an empty footnote", krita((t) => (t.cites.year = [])), "krita has a year without a footnote"],
  [
    "end year without a footnote",
    krita((t) => {
      t.ended = 2020;
      delete t.cites.ended;
    }),
    "krita has an end year without a footnote",
  ],
  ["year as text", krita((t) => (t.year = "2005")), "krita year is string"],
  [
    "approx without a note",
    krita((t) => {
      t.approx = ["year"];
      delete t.yearNote;
    }),
    "krita approx needs a year and a note",
  ],
  [
    "approx without an end year",
    krita((t) => {
      t.approx = ["ended"];
      t.ended = null;
      t.endedNote = "x";
    }),
    "krita approx needs an end year",
  ],
  ["approx of something else", krita((t) => (t.approx = ["price"])), 'krita approx[0] is "price"'],
  ["note that starts with c.", krita((t) => (t.yearNote = "c. 2004")), "krita yearNote starts with c."],
  [
    "other system without a name",
    krita((t) => {
      t.tags.platforms.push("Other");
      delete t.tags.systems;
    }),
    "krita tags runs on another system",
  ],
  ["icon file", krita((t) => (t.icon.file = "icons/none.webp")), "krita icon file missing"],
  ["picture file", krita((t) => (t.shot.file = "screens/none.webp")), "krita picture file missing"],
  ["picture without words", krita((t) => delete t.shot.alt), "krita shot has no alt"],
  ["picture without a size", krita((t) => (t.shot.w = 0)), "krita shot.w is 0"],
  [
    "picture without credit",
    krita((t) => {
      t.shot.how = "press";
      delete t.shot.by;
    }),
    "krita shot has no by",
  ],
  ["picture without an address", krita((t) => delete t.shot.url), "krita shot has no url"],
  ["id that is not the file's name", krita((t) => (t.id = "krito")), "krita.json has the id krito"],
  ["story without a footnote", krita((t) => (t.story = "It paints.")), "stories without a footnote: krita"],
  ["moment footnote out of range", (d) => (d.events[0].text += "[^99]"), "footnote out of range: text 99"],
  ["moment source without a title", (d) => delete d.events[0].sources[0].title, "events[0].sources[0] has no title"],
  ["moment source address", (d) => (d.events[0].sources[0].url = "ftp://x"), "events[0].sources[0].url needs a web address"],
  ["moment about a tool with no record", (d) => (d.events[0].show = "nobody"), "names a tool with no record: nobody"],
  [
    "moment picture without credit",
    (d) => {
      const p = d.events.find((e) => e.pic?.by).pic;
      delete p.by;
      delete p.tool;
    },
    "needs a tool, or a maker",
  ],
  ["story picture of no version", krita((t) => (t.storyShot = "0.0")), "krita storyShot names no version"],
  ["demo without a sentence", krita((t) => (t.demo = { why: "a test", src: [1] })), "krita demo.why needs a reason"],
  ["demo without a source", krita((t) => (t.demo = { why: "A test.", src: [] })), "krita demo.src"],
  ["demo footnote out of range", krita((t) => (t.demo = { why: "A test.", src: [999] })), "krita footnote out of range: demo 999"],
  ["two features with one id", (d) => (d.features[1].id = d.features[0].id), "two features have one id"],
  ["feature without a label", (d) => delete d.features[0].label, "features[0] has no label"],
];
export default [
  {
    name: "records",
    run({ ok, reads }) {
      reads("apps", "data", "site/lib/records.mjs", "site/lib/schema.mjs");
      const good = load(root),
        clean = check(good, root).bad;
      ok("the records are right", !clean.length, clean.slice(0, 20));
      // Only the records a break can touch are copied and checked again, which keeps this quick.
      const keep = new Set(["krita", "gimp", good.tools.find((t) => t.versions?.length).id, good.tools.find((t) => t.reach?.length).id]),
        few = good.tools.filter((t) => keep.has(t.id)),
        ids = JSON.stringify({ tools: few, names: few.map((t) => t.id), events: good.events, features: good.features }),
        base = new Set(check(JSON.parse(ids), root).bad);
      for (const [name, spoil, want] of BREAKS) {
        const d = JSON.parse(ids);
        spoil(d);
        let got;
        try {
          got = check(d, root).bad.filter((x) => !base.has(x));
        } catch (e) {
          got = ["threw " + e.message];
        }
        ok(
          "reports " + name,
          got.some((x) => x.includes(want)),
          got.slice(0, 4),
        );
      }
    },
  },
];
