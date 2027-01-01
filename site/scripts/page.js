// Search, a random article, previews when the pointer rests on a link, and the contents following the scroll.
(() => {
  const $ = (s) => document.querySelector(s), q = $("#q"), hits = $("#hits"); let L, at = -1;
  // The first version of the site was one long page. Its addresses, such as /#oekaki or /#paintbbs, lead to the page that took over.
  const old = document.body.matches(".home") && decodeURIComponent(location.hash.slice(1));
  if (old && !document.getElementById(old)) { const to = { timeline: "timeline", families: "timeline", all: "all", gallery: "all", editors: "all", table: "all#featureset", reach: "all", oekaki: "oekaki", "on-2draw": "2draw", "turning-points": "history", sources: "about", about: "about" }[old]; if (to) location.replace("/wiki/" + to); else if (/^[\w-]+$/.test(old)) fetch("/wiki/index.json").then((r) => r.json()).then((l) => l.some((x) => x[0] === old) && location.replace("/wiki/" + old)); }
  const load = () => (L ??= fetch("/wiki/index.json").then((r) => r.json())), fold = (s) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  const el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; };
  const close = () => { hits.hidden = true; q.setAttribute("aria-expanded", "false"); q.removeAttribute("aria-activedescendant"); at = -1; };
  // Full-text answers come from search.js. Titles answer first, while the text is still on its way.
  let wk, seq = 0; const wait = new Map(), ask = (q, max) => { if (!wk) { wk = new Worker("/wiki/search.js"); wk.onmessage = ({ data }) => { wait.get(data.id)?.(data); wait.delete(data.id); }; wk.onerror = () => { for (const f of wait.values()) f({ error: 1 }); wait.clear(); }; } return new Promise((r) => { wait.set(++seq, r); wk.postMessage({ id: seq, q, max }); }); };
  const marked = (parts) => parts.map((x, i) => (i % 2 ? el("mark", { textContent: x }) : x)), where = (x, h) => "/wiki/" + x[0] + (h ? "#" + h.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") : ""), far = (s) => "/wiki/search?q=" + encodeURIComponent(s);
  const mark = (k) => (k ? [el("em", { className: "ty", textContent: k })] : []), row = (i, u, t, d, p, k) => el("li", { id: "h" + i, role: "option" }, el("a", { href: u, tabIndex: -1 }, p ? el("img", { src: p, alt: "" }) : el("i"), el("b", {}, t, ...mark(k)), el("span", {}, ...d)));
  // The dropdown has one line for each article, so it starts just before the first match.
  const near = (x) => (x.length < 34 ? x : "… " + x.slice(-26).replace(/^\S*\s/, ""));
  const named = (nick, s) => nick && fold(nick).split("|").includes(s);
  async function find() {
    const s = fold(q.value.trim()); if (!s) return close(); const l = await load(); if (fold(q.value.trim()) !== s) return;
    const score = ([, t, d, , more, nick]) => { const a = fold(t); return a === s || named(nick, s) ? 5 : a.startsWith(s) ? 4 : a.split(/[\s-]/).some((w) => w.startsWith(s)) ? 3 : a.includes(s) ? 2 : fold(more).includes(s) ? 1.5 : fold(d).includes(s) ? 1 : 0; };
    const r = l.map((x) => [score(x), x]).filter((x) => x[0]).sort((a, b) => b[0] - a[0]).slice(0, 8); at = -1; const raw = q.value.trim();
    if (!hits.dataset.q || !r.length) hits.replaceChildren(...(r.length ? r.map(([, [u, t, d, p]], i) => el("li", { id: "h" + i, role: "option" }, el("a", { href: "/wiki/" + u, tabIndex: -1 }, p ? el("img", { src: p, alt: "" }) : el("i"), el("b", { textContent: t }), el("span", { textContent: d })))) : [el("li", {}, el("p", { textContent: "Looking…" }))]));
    hits.hidden = false; q.setAttribute("aria-expanded", "true");
    const a = await ask(raw, 7); if (q.value.trim() !== raw || hits.hidden) return; if (a.error) return r.length || hits.replaceChildren(el("li", {}, el("p", { textContent: "No article matches that." })));
    const extra = r.filter(([n, x]) => n > 1 && /^category\//.test(x[0])).slice(0, a.total ? 2 : 7), all = [...a.rows.map(([d, parts, h]) => [where(l[d], parts.length > 1 ? h : ""), l[d][1], parts.length > 1 ? marked([near(parts[0]), ...parts.slice(1)]) : [l[d][2]], l[d][3], l[d][6]]), ...extra.map(([, x]) => ["/wiki/" + x[0], x[1], [x[2]], x[3], x[6]])], ex = l.find((x) => named(x[5], s)); if (ex) { const u = "/wiki/" + ex[0], k = all.findIndex((y) => y[0].split("#")[0] === u); if (k >= 0) all.splice(k, 1); all.unshift([u, ex[1], [ex[2]], ex[3], ex[6]]); } at = -1; hits.dataset.q = raw;
    hits.replaceChildren(...(all.length ? all.map((x, i) => row(i, ...x)) : [el("li", {}, el("p", { textContent: "No page mentions that." }))]), ...(a.total > a.rows.length ? [el("li", { id: "h" + all.length, role: "option" }, el("a", { className: "all", href: far(raw), tabIndex: -1, textContent: `All ${a.total} pages that mention it` }))] : []));
  }
  // The page with every result.
  if ($("#srl")) { const raw = (new URLSearchParams(location.search).get("q") || "").trim(), say = $("#srn"); if (raw) { q.value = raw; document.title = raw + " | Search"; say.textContent = "Looking…"; Promise.all([load(), ask(raw, 40)]).then(([l, a]) => { if (a.error) { const s = fold(raw), t = l.filter((x) => fold(x[1] + x[2] + x[4]).includes(s)); a = { total: t.length, rows: t.slice(0, 40).map((x) => [l.indexOf(x), [x[2]], ""]) }; }
    say.textContent = a.total ? `${a.total} ${a.total === 1 ? "page mentions" : "pages mention"} “${raw}”${a.total > 40 ? ". The best 40:" : "."}` : `No page mentions “${raw}”.`; $("#srl").replaceChildren(...a.rows.map(([d, parts, h]) => { const x = l[d]; return el("li", {}, x[3] ? el("img", { src: x[3], alt: "", loading: "lazy" }) : el("i"), el("div", {}, el("a", { href: "/wiki/" + x[0] }, el("b", { textContent: x[1] })), ...mark(x[6]), ...(h && parts.length > 1 ? [el("small", {}, "in ", el("a", { href: where(x, h), textContent: h }))] : []), el("p", {}, ...(parts.length > 1 ? marked(parts) : [x[2]])))); })); }); } }
  q.addEventListener("focus", () => { load(); ask("a", 0); }, { once: true }); q.addEventListener("input", find);
  q.addEventListener("keydown", (e) => { const o = [...hits.querySelectorAll("[role=option]")]; if (e.key === "Escape") return close(); if (!/^Arrow(Up|Down)$/.test(e.key) || !o.length) return; e.preventDefault(); at = (at + (e.key === "ArrowDown" ? 1 : at < 0 ? 0 : -1) + o.length) % o.length; o.forEach((x, i) => x.setAttribute("aria-selected", i === at)); q.setAttribute("aria-activedescendant", "h" + at); o[at].scrollIntoView({ block: "nearest" }); });
  $(".find").addEventListener("submit", async (e) => { e.preventDefault(); const s = q.value.trim(); if (!s) return; const a = at >= 0 && hits.querySelectorAll("a")[at], x = (await load()).find((y) => fold(y[1]) === fold(s) || named(y[5], fold(s))); location.href = a ? a.href : x ? "/wiki/" + x[0] : far(s); });
  addEventListener("click", (e) => { if (!e.target.closest(".find")) close(); });
  // On a phone the search box opens under the header.
  const fb = $("#fb"), bar = $(".bar"); if ($("#srl")) bar.classList.add("open"); fb.addEventListener("click", (e) => { e.preventDefault(); const on = bar.classList.toggle("open"); fb.setAttribute("aria-expanded", on); if (on) q.focus(); });
  $("#rnd").addEventListener("click", async (e) => { e.preventDefault(); const l = (await load()).filter((x) => !/^(category|feature|maker)\//.test(x[0])); location.href = "/wiki/" + l[Math.floor(Math.random() * l.length)][0]; });
  document.querySelectorAll("[data-url]").forEach((x) => (x.textContent = location.origin + location.pathname));
  // Previews, only where there is a real pointer. A link that has its own picture gets none, and a preview does not repeat the link's own words.
  if (matchMedia("(hover:hover) and (pointer:fine)").matches) { let t, out, at, pv; const hide = () => { clearTimeout(t); clearTimeout(out); pv?.remove(); pv = at = null; };
    $("main").addEventListener("mouseover", (e) => { const a = e.target.closest('a[href^="/wiki/"]'); if (!a || a.closest(".see,.pal li") || a.querySelector("img:not(.ic)")) return; const to = a.getAttribute("href"); clearTimeout(out); if (to === at) return; hide(); at = to; t = setTimeout(async () => { const x = (await load()).find((y) => "/wiki/" + y[0] === to); if (!x || at !== to) return; const r = a.getClientRects()[0]; pv = el("div", { id: "pv" }, ...(x[3] ? [...(x[6] || x[7] ? [el("span", { className: "ty", textContent: x[6] || x[7] })] : []), el("img", { src: x[3], alt: "" })] : []), el("p", {}, ...(fold(a.textContent.trim()) === fold(x[1]) ? [] : [el("b", { textContent: x[1] })]), x[2])); document.body.append(pv); const up = r.bottom + pv.offsetHeight + 16 > innerHeight && r.top > pv.offsetHeight + 80; pv.style.left = Math.max(8, Math.min(r.left, innerWidth - 336)) + "px"; pv.style.top = scrollY + (up ? r.top - pv.offsetHeight - 8 : r.bottom + 8) + "px"; }, 300); });
    $("main").addEventListener("mouseout", (e) => { if (at && e.target.closest("a")) { clearTimeout(out); out = setTimeout(hide, 180); } }); addEventListener("scroll", hide, { passive: true }); }
  // The full list, narrowed by tags. An entry must have every tag that is picked; the picks are kept in the address.
  const box = $("#tb"); if (box) { const items = [...document.querySelectorAll(".ls li")].map((e) => [e, new Set(e.dataset.t.split(" "))]), btn = [...box.querySelectorAll("[data-tag]")], name = new Map(btn.map((b) => [b.dataset.tag, b.querySelector("span").textContent])), say = $("#found"), all = say.innerHTML;
    const on = new Set((new URLSearchParams(location.search).get("tags") || "").split(",").filter((x) => name.has(x))); if (matchMedia("(max-width:700px)").matches) box.open = false;
    const draw = () => { let n = 0; for (const [e, t] of items) { e.hidden = ![...on].every((x) => t.has(x)); if (!e.hidden) n++; }
      document.querySelectorAll("section.ls").forEach((s) => { s.hidden = !s.querySelector("li:not([hidden])"); }); $("#list").classList.toggle("few", on.size > 0); $("#tgo").hidden = !on.size; $("#tgo").textContent = `Show ${n} ${n === 1 ? "app" : "apps"}`;
      const left = items.filter(([e]) => !e.hidden); for (const b of btn) { const k = b.dataset.tag, c = left.filter(([, t]) => t.has(k)).length; b.lastElementChild.textContent = c; b.setAttribute("aria-pressed", on.has(k)); b.disabled = !c && !on.has(k); }
      document.querySelectorAll(".tags [data-tag]").forEach((b) => b.classList.toggle("on", on.has(b.dataset.tag))); $("#tnow").textContent = [...on].map((x) => name.get(x)).join(" + ");
      if (on.size) say.replaceChildren(`${n} ${n === 1 ? "app" : "apps"} tagged ${[...on].map((x) => name.get(x)).join(" and ")}.`, el("button", { id: "tclr", type: "button", textContent: "Clear" })); else say.innerHTML = all; };
    $("#tgo").addEventListener("click", () => { box.open = false; $("#found").scrollIntoView(); });
    addEventListener("click", (e) => { const b = e.target.closest("[data-tag]"), clear = e.target.closest("#tclr"); if (!b && !clear) return; if (clear) on.clear(); else on.delete(b.dataset.tag) || on.add(b.dataset.tag); draw(); history.replaceState(null, "", location.pathname + (on.size ? "?tags=" + [...on].join(",") : "")); if (clear) box.querySelector("summary").focus({ preventScroll: true }); else if (b.closest(".tags")) say.scrollIntoView({ block: "center" }); });
    if (on.size) draw(); }
  // The two orders of a list of apps. The one picked holds for the next list too.
  { const sets = [...document.querySelectorAll(".ord")], name = (r) => fold(r.querySelector("a").textContent), year = (r) => parseInt(r.cells[1].textContent.replace(/^\D+/, "")) || 0;
    const put = (k) => { for (const s of sets) { if (s.children[k].getAttribute("aria-pressed") === "true") continue; [...s.children].forEach((b, i) => b.setAttribute("aria-pressed", i === k)); const t = s.nextElementSibling.querySelector("tbody"); t.append(...[...t.rows].sort((a, b) => (k ? 0 : year(a) - year(b)) || name(a).localeCompare(name(b), "en", { numeric: true }))); } };
    for (const s of sets) s.addEventListener("click", (e) => { const k = [...s.children].indexOf(e.target); if (k < 0) return; put(k); try { localStorage.order = k; } catch {} });
    let k; try { k = localStorage.order; } catch {} if (k) put(+k); }
  // Odd facts: the next six on each load.
  { const sets = [...document.querySelectorAll(".facts")]; if (sets.length) { let k; try { k = localStorage.facts; } catch {}
    k = k === undefined ? Math.floor(Math.random() * sets.length) : (+k + 1) % sets.length || 0; sets.forEach((s, i) => { s.hidden = i !== k; }); try { localStorage.facts = k; } catch {} } }
  // The letters: a tap goes to one, a slide runs through them, and the one being read is marked.
  { const az = $(".az"); if (az) { const all = [...az.children], heads = all.map((a) => document.getElementById(a.hash.slice(1))); let from = null, slid = false, wait = 0;
    const mark = (k) => all.forEach((a, i) => (i === k ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
    const read = () => { wait = 0; if (slid) return; const y = az.getBoundingClientRect().bottom + 8; mark(Math.max(0, heads.findLastIndex((h) => h.getBoundingClientRect().top <= y))); };
    az.addEventListener("pointerdown", (e) => { if (e.button) return; from = all.indexOf(e.target.closest("a")); slid = false; });
    az.addEventListener("pointermove", (e) => { if (from === null) return; const k = Math.max(0, all.findLastIndex((a) => a.getBoundingClientRect().left <= e.clientX)); if (k === from) return;
      from = k; slid = true; az.setPointerCapture(e.pointerId); mark(k); heads[k].scrollIntoView({ behavior: "instant" }); });
    for (const n of ["pointerup", "pointercancel"]) az.addEventListener(n, () => { from = null; setTimeout(() => { slid = false; }); });
    az.addEventListener("click", (e) => { if (slid) e.preventDefault(); }); az.addEventListener("dragstart", (e) => e.preventDefault());
    addEventListener("scroll", () => { wait ||= requestAnimationFrame(read); }, { passive: true }); read(); } }
  // The contents: closed on a phone, and marked as you read elsewhere.
})();
