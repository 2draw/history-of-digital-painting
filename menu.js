// The menu of a page's sections: marks the one being read and how far through it the reader is. menu.css draws it.
// data-small is the widest window, in pixels, that gets the one-line bar; data-wide is how wider ones look: "row" or, without it, the plain list.
(() => { const n = document.querySelector("nav.toc"); if (!n) return; const d = n.firstElementChild, s = d.firstElementChild, A = [...n.querySelectorAll("ol a")], main = document.querySelector("main"), T = A.map((a) => (a.hash === "#top" ? main : document.getElementById(a.hash.slice(1)))), mq = matchMedia(`(max-width:${n.dataset.small || 1000}px)`), el = (t, c) => Object.assign(document.createElement(t), { className: c });
  const cw = el("span", "cw"), cn = el("b", "cn"), cc = el("small", "cc"), cs = el("span", "cs"); cw.textContent = s.textContent; cs.append(...A.map(() => el("i", ""))); s.replaceChildren(cw, cn, cc, cs); let pin = -1, wait = 0, was = -1;
  const mark = () => { wait = 0; const small = mq.matches, bar = small || n.dataset.wide ? n.getBoundingClientRect().bottom : 70, H = innerHeight, left = document.documentElement.scrollHeight - H - scrollY;
    // Near the end of the page the reading line moves down to its foot, so the last sections are reached too.
    let line = Math.max(bar, 0) + Math.min(90, H * 0.14); if (left < H) line += (H - line) * (1 - Math.max(0, left) / H) ** 2; const t = T.map((x) => x.getBoundingClientRect().top); t.push(main.getBoundingClientRect().bottom);
    // Until the page is scrolled, the reader is in the overview, even where the bar sits right above the next section.
    if (scrollY < 8) line = Math.min(line, t[1] - 1); let i = 0; A.forEach((_, k) => { if (k && t[k] <= line) i = k; }); if (pin >= 0) i = pin;
    A.forEach((a, k) => { const f = Math.round(Math.min(1, Math.max(0, (line - t[k]) / (t[k + 1] - t[k] || 1))) * 100) + "%"; a.style.setProperty("--f", f); cs.children[k].style.setProperty("--f", f); cs.children[k].style.flexGrow = Math.max(1, Math.round(t[k + 1] - t[k])); });
    if (i !== was) { was = i; A.forEach((a, k) => { a.classList.toggle("on", k === i); k === i ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"); }); cn.textContent = A[i].textContent; cc.textContent = `${i + 1} of ${A.length}`; } };
  const soon = () => (wait ||= requestAnimationFrame(mark));
  // How much room the menu takes, so a section picked in it lands just below. Measured again once the styles are sure to be there.
  const size = () => { const h = document.querySelector("header"), top = h && !(mq.matches && n.dataset.over) && getComputedStyle(h).position === "sticky" ? h.offsetHeight : 0; n.style.setProperty("--top", Math.max(0, top - 1) + "px"); document.documentElement.style.scrollPaddingTop = mq.matches ? s.offsetHeight + top + 12 + "px" : n.dataset.wide ? n.offsetHeight + top + 12 + "px" : ""; mark(); };
  const fit = () => { n.classList.toggle("sm", mq.matches); n.classList.toggle("row", !mq.matches && n.dataset.wide === "row"); d.open = !mq.matches; size(); };
  fit(); mq.addEventListener("change", fit); addEventListener("resize", size); addEventListener("scroll", soon, { passive: true }); if (document.readyState === "complete") size(); else addEventListener("load", size);
  n.addEventListener("click", (e) => { const k = A.indexOf(e.target.closest("a")); if (k < 0) return; if (mq.matches) d.open = false; pin = k; soon(); }); for (const ev of ["wheel", "touchmove", "keydown"]) addEventListener(ev, () => { if (pin >= 0) { pin = -1; soon(); } }, { passive: true });
  document.addEventListener("click", (e) => { if (mq.matches && d.open && !n.contains(e.target)) d.open = false; }); n.addEventListener("keydown", (e) => { if (e.key === "Escape" && mq.matches && d.open) { d.open = false; s.focus(); } });
})();
