// The front page.
import { FRESH, P, cats, url } from "../lib/catalog.mjs";
import { NAME, REPO, T, bad, esc, events, save, slug, tools } from "../lib/base.mjs";
import { WORDS, shell, signed } from "../lib/layout.mjs";
import { begin, seen, text } from "../lib/text.mjs";
import { cover, pic } from "../lib/covers.mjs";
import { icon } from "../lib/pictures.mjs";
/** How many different sources the site has. */
export const cited = new Set(
  tools
    .flatMap((t) => t.sources)
    .concat(events.flatMap((e) => e.sources))
    .map((s) => s.url || s.title),
).size;
const badge = (p) => `<span class="ty">${p.a ? "Article" : p.type}</span>`,
  tag = badge({ a: true }),
  tile = (k, pc, line, name) =>
    `<a class="go" href="${url(k)}">${P.get(k).a || P.get(k).t ? badge(P.get(k)) : ""}${P.get(k).a ? pc.replace(/<\/span>$/, `<span class="ov" aria-hidden="true"><i>${esc(P.get(k).desc.replace(/^(.*?[.!?])\s.*$/s, "$1"))}</i></span></span>`) : pc}<span class="lb"><b>${esc(name || P.get(k).title)}</b><small>${line}</small></span></a>`;
// Six show at a time, and wiki.js shows the next six on each load. Each fact is on the page it links to, with its source.
const FACTS = [
  ["painter", "The first version of [[painter|Painter]] was sold in a real paint can."],
  ["kidpix", "[[kidpix]] began after its maker’s 3-year-old struggled with [[macpaint]]."],
  ["paintbox", "A Quantel [[paintbox|Paintbox]] cost about $250,000 when it came out in 1981, by one account."],
  ["brushes", "A 2009 cover of The New Yorker was painted on an iPhone, in [[brushes|Brushes]], on 42nd Street."],
  [
    "flash",
    "[[flash|Flash]] grew out of a drawing program for [[how-drawing-tablets-work|pen computers]], the tablets of the early 1990s.",
  ],
  ["artrage", "[[artrage]] won Microsoft’s contest for [[how-drawing-tablets-work|Tablet PC]] programs in December 2004."],
  ["mariopaint", "[[mariopaint]] came in a box with a mouse, and could save one picture at a time."],
  ["drawsomething", "Zynga paid $180 million for the maker of [[drawsomething]] the month after the game came out."],
  ["superpaint", "[[superpaint]] drew graphics for NASA’s Pioneer missions to Venus and Saturn."],
  ["tuxpaint", "Bill Kendrick released [[tuxpaint]], a drawing program for children, four days after starting it."],
  ["macpaint", "Bill Atkinson, who wrote [[macpaint]], found a way to draw circles with only [[how-brushes-work|adding and subtracting]]."],
  ["miiverse", "An unofficial archive of Nintendo’s [[miiverse]] holds about 72 million drawings."],
  ["mspaint", "Microsoft said in July 2017 that it would stop developing [[mspaint|Paint]]. After an outcry, it said Paint would stay."],
  ["quickdraw", "Players of Google’s [[quickdraw]] made a billion drawings in about a year."],
  ["oekakibbs", "[[oekakibbs]], the earliest [[oekaki|oekaki]] board anyone has found, had seven releases in its first month."],
  ["alchemy", "[[alchemy]] let people draw by shouting at the computer."],
  ["freshpaint", "More than 100,000 people painted with a prototype of [[freshpaint]] at the Museum of Modern Art."],
  ["inkscape", "[[inkscape]] took more than 16 years to reach version 1.0."],
  ["brushes", "By November 2010, David Hockney was showing finger-drawn pictures on [[history|more than a dozen iPads]] in Paris."],
  ["gimp", "The buttons and menus of many Linux programs come from GTK, a kit first written for [[gimp]]."],
  ["sketchswap", "On [[sketchswap]], you drew a picture and got someone else’s back, redrawn step by step."],
  ["paintbbs", "The last release of [[paintbbs]], in October 2004, was a one-line keyboard fix."],
  ["aseprite", "The games TowerFall and Celeste were made with [[aseprite]], which began as a spare-time project."],
  ["drawful", "In the party game [[drawful]], players draw on their phones with no eraser."],
];
if (FACTS.length % 6) bad.push(`Odd facts come in sets of six, and there are ${FACTS.length}`);
export const writeFront = () => {
  begin("home");
  seen.add("oekaki");
  save(
    "index",
    shell(
      P.get("home"),
      `<main class="front"><div class="words" id="main"><h1>${NAME}</h1><div class="hello"><p class="intro">An <a href="${REPO}">open source</a> illustrated encyclopedia of drawing and painting apps, 1973 to today.</p><p class="by">${WORDS.byline}</p>${signed}</div></div>
<div class="pal"><ul role="list"><li class="big story"><a class="go" href="${url("history")}">${tag}${cover("history")}<span class="lb"><b>${esc(P.get("history").title)}</b><small>From SuperPaint to apps built with AI</small></span></a></li>
<li class="big mapt"><a class="go" href="/wiki/timeline"><picture class="pc"><source media="(max-width:540px) and (prefers-color-scheme:dark)" srcset="/wiki/part/slim-dark.webp"><source media="(max-width:540px)" srcset="/wiki/part/slim-light.webp"><source media="(prefers-color-scheme:dark)" srcset="/wiki/part/wide-dark.webp"><img src="/wiki/part/wide-light.webp" alt="Part of the map: PaintBBS, Shi-Painter, Kleki, Lascaux Sketch, 2draw.net, and OekakiPoteto, joined by lines." fetchpriority="high"></picture><span class="lb"><b>Timeline</b><small>What came when, and how it connects</small></span></a></li>
<li class="mid wide">${tile("oekaki", cover("oekaki"), "Draw on a page and post it, from Japan in 1999")}</li>
<li class="mid">${tile("natural-media", cover("natural-media"), "Oils, watercolor, and ink")}</li>
<li class="mid">${tile("ai-built", cover("ai-built"), `${tools.filter((t) => t.tags?.ai === "yes").length} apps from 2026, ${tools.filter((t) => t.tags?.ai === "yes" && t.demo).length} of them demos`, "Built with AI")}</li>
<li class="mid">${tile("index", `<span class="pc ics">${["macpaint", "kidpix", "photoshop", "oekakibbs", "clipstudio", "krita", "procreate", "aseprite"].map((id) => icon(T.get(id), 32)).join("")}</span>`, `${tools.length}, by kind, decade, or featureset`, "All apps")}</li>
<li>${tile("how-drawing-tablets-work", cover("how-drawing-tablets-work"), "Wacom, Tablet PC, S Pen, and Apple Pencil")}</li>
<li>${tile("how-brushes-work", cover("how-brushes-work"), "Dabs, outlines, triangles, and shaders")}</li>
<li>${tile("c:" + slug(FRESH), pic("capycanvas"), `${cats.get("c:" + slug(FRESH)).l.length} apps so far`)}</li></ul></div>
<section class="card"><h2 id="odd-facts">Odd facts</h2>${Array.from(
        { length: FACTS.length / 6 },
        (_, n) =>
          `<ul class="facts"${n ? " hidden" : ""}>${FACTS.slice(n * 6, n * 6 + 6)
            .map(([id, s]) => `<li>${icon(T.get(id), 32)}<span>${text(s, null, false)}</span></li>`)
            .join("")}</ul>`,
      ).join("")}</section></main>`,
      true,
    ),
  );
};
