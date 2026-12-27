// Tables, and lists of apps.
import { A, text } from "./text.mjs";
import { esc, span } from "./base.mjs";
import { icon } from "./pictures.mjs";
export const table = (cols, rows, cls = "") =>
  `<div class="tw"><table class="${cls}"><thead><tr>${cols.map((c) => `<th scope="col">${c}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join("")}</tr>`).join("")}</tbody></table></div>`;
const demo = (t) => (t.demo ? ` <span class="dm">demo</span>` : "");
// A list of apps, with a switch between the two orders. The page is sent in the order given; wiki.js changes it.
const orders = (l) => {
  const az = l.every((t, i) => !i || l[i - 1].year <= t.year) ? 0 : 1;
  return `<div class="seg ord" role="group" aria-label="Order">${["By year", "A to Z"].map((s, i) => `<button type="button" aria-pressed="${i === az}">${s}</button>`).join("")}</div>`;
};
export const toolRows = (l, note, what = "App", head = note ? "How" : "What it is") =>
  (l.length > 3 && new Set(l.map((t) => t.year)).size > 1 ? orders(l) : "") +
  table(
    [what, "Years", head],
    l.map((t) => [
      `<span class="tn">${icon(t, 24)}<span>${A(t.id)}${demo(t)}</span></span>`,
      esc(span(t)),
      note ? note(t) : text(t.summary.replace(/^(.*?[.!?])\s+(?=[A-Z“]).*$/s, "$1").replace(/^(.*?\.)\s.*$/s, "$1"), t.id, false),
    ]),
    "tl",
  );
