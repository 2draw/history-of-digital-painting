// The family tree on an app's page: what it came from above it, what came from it below, and the apps that share its parent.
// Other branches of its ancestors are on the ancestors' own pages.
import { A, cite, text } from "./text.mjs";
import { P, url } from "./catalog.mjs";
import { RK } from "../timeline/rules.mjs";
import { esc, nm, span, tools } from "./base.mjs";
import { icon } from "./pictures.mjs";
const DOWN = {
  Inspired: /^inspired/,
  "Remade as": /^(remake|rewrite|a rewrite)/,
  "Reused in": /^(built on|runs|port|fork|uses|shares its|takes|extends)/,
  "Succeeded by": /^(sequel|successor)/,
  "Same people also made": /^(same maker|shares a founder|grew)/,
  "Answered by": /^a reaction/,
};
export const TREE = (() => {
  const by = (k) => tools.find((t) => t.id === k),
    key = (p) => (p.id && by(p.id) ? p.id : "~" + (p.name || p.id)),
    and = (l) => (l.length < 3 ? l.join(" and ") : l.slice(0, -1).join(", ") + ", and " + l.at(-1)),
    ch = {},
    loose = {};
  const main = (t) => {
      const p = t.parents || [];
      return p.find((x) => RK(x.rel) === "code") || p.find((x) => RK(x.rel) === "people") || (p.length === 1 ? p[0] : null);
    },
    at = (id) => `<a href="${url(id)}">${esc(P.get(id).title)}</a>`,
    link = (p) => (p.id && by(p.id) ? at(p.id) : esc(p.name || p.id)),
    src = (t, i) => cite((t.cites?.parents || [])[i] || t.parents[i].src || [], t.id);
  for (const t of tools) {
    const m = main(t);
    if (m) (ch[key(m)] ??= []).push(t);
    (t.parents || []).forEach((p, i) => {
      if (p !== m) (loose[key(p)] ??= []).push([t, p, i]);
    });
  }
  const above = (t, s = new Set()) => {
    const p = t && main(t);
    if (p?.id && !s.has(p.id)) {
      s.add(p.id);
      above(by(p.id), s);
    }
    return s;
  };
  const ups = (t) => {
    const m = main(t),
      up = above(t);
    return (t.parents || []).filter((p) => p !== m && !(RK(p.rel) === "people" && up.has(p.id)));
  };
  // The article's own tool has its inspirations in the list below the tree, with the reasons.
  let inTree = new Set(); // the apps in the tree being drawn: a second link between two of them is told once, at the younger one
  const whole = (k, s = new Set()) => {
    if (!s.has(k)) {
      s.add(k);
      for (const t of ch[k] || []) whole(t.id, s);
    }
    return s;
  };
  const node = (k, rel, cur) => {
    const t = by(k),
      m = t && main(t),
      name = t ? nm(t) : k.slice(1),
      more = !t || k === cur ? [] : ups(t),
      ideas = more.filter((p) => RK(p.rel) === "idea"),
      also = [],
      one = (p) => link(p) + src(t, t.parents.indexOf(p));
    if (ideas.length) also.push((m && RK(m.rel) === "idea" ? "Also inspired by " : "Inspired by ") + and(ideas.map(one)));
    for (const p of more.filter((p) => RK(p.rel) !== "idea")) also.push(esc(p.rel[0].toUpperCase() + p.rel.slice(1)) + " " + one(p));
    if (loose[k])
      for (const [l, re] of Object.entries(DOWN)) {
        const x = loose[k].filter((y) => !inTree.has(y[0].id) && re.test(y[1].rel || ""));
        if (x.length) also.push(l + " " + and(x.map(([y, , i]) => at(y.id) + src(y, i))));
      }
    const g = t && k !== cur,
      ic = t ? icon(t, 32) : `<span class="ic none" style="width:32px;height:32px" aria-hidden="true">${esc([...name][0])}</span>`;
    return `<div class="nd"><${g ? `a class="node" href="${url(k)}"` : `span class="node${k === cur ? " cur" : ""}"${k === cur ? ' aria-current="true"' : ""}`}>${ic}<span><b>${esc(name)}</b><small>${esc([rel, t && span(t).replace("–", "\u2060–\u2060")].filter(Boolean).join(" · "))}</small></span></${g ? "a" : "span"}>${m && (k !== cur || !m.text) ? src(t, t.parents.indexOf(m)) : ""}</div>${also.length ? `<p class="also">${also.map((s) => s + ".").join(" ")}</p>` : ""}`;
  };
  const sub = (k, trail, cur) =>
    (ch[k] || [])
      .filter((t) => !trail.has(t.id) && inTree.has(t.id))
      .sort((a, b) => (RK(main(a).rel) === "idea") - (RK(main(b).rel) === "idea") || (a.year || 0) - (b.year || 0))
      .map((t) => {
        const inner = sub(t.id, new Set([...trail, t.id]), cur);
        return `<li${RK(main(t).rel) === "idea" ? ' class="idea"' : ""}>${node(t.id, main(t).rel, cur)}${inner ? `<ul>${inner}</ul>` : ""}</li>`;
      })
      .join("");
  const why = (t) => {
    const l = (t.parents || [])
      .map((p, i) =>
        p.text || ups(t).includes(p)
          ? `<li>${esc(p.rel[0].toUpperCase() + p.rel.slice(1))} ${p.id ? A(p.id) : `<b>${esc(p.name)}</b>`}${p.text ? ": " + text(p.text, t.id, false) : ""}${src(t, i)}</li>`
          : "",
      )
      .join("");
    return l && `<ul class="why">${l}</ul>`;
  };
  const H = '<h2 id="family-tree">Family tree</h2>';
  return (t) => {
    inTree = new Set();
    if (!main(t) && !ch[t.id]) {
      const w = why(t),
        l = loose[t.id]
          ? node(t.id, "", t.id)
              .replace(/^[\s\S]*?<p class="also">/, "<p>")
              .replace(/^<p>Inspired /, `<p>${esc(nm(t))} inspired `)
          : "";
      return w || l ? H + l + w : "";
    }
    let k = t.id;
    const s = new Set();
    while (by(k) && main(by(k)) && !s.has(k)) {
      s.add(k);
      k = key(main(by(k)));
    }
    inTree = new Set([...s, k, ...whole(t.id), ...(main(t) ? ch[key(main(t))].map((x) => x.id) : [])]);
    const l = sub(k, new Set([k]), t.id);
    return `${H}<!--tree--><div class="tree"><ul><li>${node(k, "", t.id)}${l ? `<ul>${l}</ul>` : ""}</li></ul></div><!--/tree-->${why(t)}`;
  };
})();
