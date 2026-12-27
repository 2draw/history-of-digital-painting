// Edit the history's text in the browser and save it back to its files. For this machine only: it listens on 127.0.0.1.
//
//   node edit.mjs            then open http://localhost:8801/
//
// Click any text with a dashed outline and type. Save with ⌘S / Ctrl-S or the Save button. ⌥-click follows a link or presses a
// button whose label is itself text. Pasting pastes plain text. Each piece goes back where it came from:
//   headings, introductions, notes, buttons, and the footer   index.html
//   a tool's name, summary, story, facts, and notes            research/<id>.json (open the tool to edit it)
//   turning points and their captions                          events.json
// Footnotes show as [1] and stay whole: delete one with the text it belongs to, or leave it. Years, counts, and other values the
// page works out are not editable. A save changes nothing if any piece is refused, for example because its file changed since the
// page was loaded. After a save the records and the page are checked (preview.js and check.js), and problems show in the bar.
// Each change leaves a dated note: `manualEdits` beside the field in a record or a turning point, and manual-edits.json for the
// words in index.html. Whoever updates the history next leaves noted text alone unless asked.
// Saving does not publish: look at `git diff`, commit, then run publish.sh.
import { createServer } from "node:http";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";

const dir = dirname(fileURLToPath(import.meta.url)), PORT = Number(process.env.PORT ?? 8801), INDEX = join(dir, "index.html");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".woff2": "font/woff2", ".txt": "text/plain" };
const run = (...args) => new Promise((done) => execFile(process.execPath, args, { cwd: dir, timeout: 60000, maxBuffer: 1 << 26, env: { ...process.env, FORCE_COLOR: undefined, NO_COLOR: "1" } }, (e, out, err) => done({ ok: !e, out: (out + err).trim() })));

// ---- The page's own text: where each piece starts and ends in index.html ----
const BLOCK = /^(h[1-6]|p|li|summary|figcaption|dt|dd|td|th|label)$/, LABEL = /^(a|button|b|small|span|div)$/, VOID = /^(img|br|input|link|meta|hr)$/;
/** Every innermost block of text, then labels outside one, as {start, end}: the source between its tags. */
function pieces(html) {
  const from = html.indexOf("<body>") + 6, to = html.indexOf("<script>", from), all = [], stack = [];
  if (from < 6 || to < 0) throw new Error("index.html has no <body> or <script>");
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)\b[^>]*?(\/?)>/g; re.lastIndex = from;
  for (let m; (m = re.exec(html)) && m.index < to; ) {
    if (!m[2]) continue; const tag = m[2].toLowerCase(); if (VOID.test(tag) || m[3]) continue;
    if (!m[1]) { stack.push({ tag, open: m.index, start: re.lastIndex, live: /\sdata-(live|cite)=|\saria-hidden="true"/.test(m[0]) || tag === "time", kids: [] }); continue; }
    const at = stack.findLastIndex((x) => x.tag === tag); if (at < 0) throw new Error("index.html: </" + tag + "> closes nothing");
    const el = stack[at]; stack.length = at; el.end = m.index; const up = stack.at(-1); (up ? up.kids : all).push(el);
  }
  const out = [], words = (el) => /[\p{L}]/u.test(html.slice(el.start, el.end).replace(/<[^>]+>/g, "")), holds = (el, re) => el.kids.some((k) => re.test(k.tag) || holds(k, re));
  const own = (el) => { let s = "", p = el.start; for (const k of el.kids) { s += html.slice(p, k.open); p = html.indexOf(">", k.end) + 1; } return s + html.slice(p, el.end); };
  (function walk(list) {
    for (const el of list) {
      if (el.live || /^(svg|select|option|form|dialog)$/.test(el.tag)) continue;
      if (BLOCK.test(el.tag) && !holds(el, BLOCK) && words(el) && !holds(el, /^(select|input|button|svg|div)$/)) out.push(el);
      else if (LABEL.test(el.tag) && /\p{L}/u.test(own(el).replace(/&\w+;/g, "")) && !holds(el, BLOCK)) out.push(el);
      else walk(el.kids);
    }
  })(all);
  return out.map(({ start, end, open }) => ({ start, end, open }));
}

// ---- The records' text ----
const FIELD = /^(name|summary|story|yearNote|endedNote|revivedNote|maker|platforms|price|tech|strengths|traction|origin|status|kind|(versions|reach|parents)\.\d+\.(what|text)|features\.[\w-]+\.note)$/, MOMENT = /^(title|text|pic\.cap)$/;
function field(key) {
  const [kind, id, path] = key.split("|");
  if (kind === "tool" && /^[\w.-]+$/.test(id) && FIELD.test(path) && existsSync(join(dir, "research", id + ".json"))) return { file: join(dir, "research", id + ".json"), path: path.split("."), sources: (j) => j.sources || [] };
  if (kind === "event" && /^\d+$/.test(id) && MOMENT.test(path)) return { file: join(dir, "events.json"), path: [id, ...path.split(".")], sources: (j) => j[id].sources || (j[id].source ? [j[id].source] : []) };
  throw new Refused("Nothing editable is called " + key + ".");
}
const today = () => new Date().toLocaleDateString("en-CA");
const get = (o, path) => path.reduce((x, k) => x?.[k], o);
const plain = (s) => s.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim(), short = (s) => "“" + plain(s.replace(/<[^>]+>/g, "")).slice(0, 40) + "…”";
class Refused extends Error {}

/** Checks every change first, then writes: {files: Map(path → new text)}. */
function apply(changes) {
  const files = new Map(), read = new Map(), html = readFileSync(INDEX, "utf8"), list = pieces(html), cuts = [];
  if (!Array.isArray(changes) || !changes.length) throw new Refused("There was nothing to save.");
  for (const { key, was, now } of changes) {
    if (![key, was, now].every((x) => typeof x === "string")) throw new Refused("That save was not understood.");
    if (key.startsWith("page|")) {
      const p = list[+key.slice(5)]; if (!p || html.slice(p.start, p.end) !== was) throw new Refused("index.html changed since this page was loaded, near " + short(was) + ". Copy your text, then reload.");
      const tags = (s) => (s.match(/<[^>]+>/g) || []).map((x) => x.replace(/\s+/g, " ")), left = tags(was), text = now.replace(/&nbsp;|\u00a0/g, " ").replace(/^\s+|\s+$/g, "");
      for (const x of tags(text)) { const i = left.indexOf(x); if (i < 0) throw new Refused("The formatting in " + short(was) + " changed (" + x.slice(0, 60) + "). Undo and type the words only."); left.splice(i, 1); }
      if (!plain(text.replace(/<[^>]+>/g, ""))) throw new Refused(short(was) + " was emptied. Leave some words, or ask for it to be removed.");
      cuts.push([p.start, p.end, /^\s*/.exec(was)[0] + text + /\s*$/.exec(was)[0]]); continue;
    }
    const f = field(key); if (!read.has(f.file)) read.set(f.file, JSON.parse(readFileSync(f.file, "utf8")));
    const j = read.get(f.file), at = get(j, f.path.slice(0, -1)), k = f.path.at(-1), text = plain(now);
    if (typeof at?.[k] !== "string" || at[k] !== was) throw new Refused(f.file.slice(dir.length + 1) + " changed since this page was loaded, at " + short(was) + ". Copy your text, then reload.");
    if (!text.replace(/\[\^[\d,]+\]/g, "").trim()) throw new Refused(short(was) + " was emptied. Leave some words, or ask for it to be removed.");
    for (const m of text.matchAll(/\[\^([\d,]+)\]/g)) for (const n of m[1].split(",")) if (!f.sources(j)[n - 1]) throw new Refused("There is no source " + n + " for " + short(text) + ".");
    // A dated note beside the field, so whoever updates the records next knows these words were chosen by hand.
    at[k] = text; at.manualEdits = { ...at.manualEdits, [k]: today() }; files.set(f.file, JSON.stringify(j, null, 1) + "\n");
  }
  if (cuts.length) {
    const log = join(dir, "manual-edits.json"), notes = existsSync(log) ? JSON.parse(readFileSync(log, "utf8")) : [];
    for (const [a, , s] of cuts) { const text = plain(s.replace(/<[^>]+>/g, "")), i = notes.findIndex((n) => n.now === plain(html.slice(...cuts.find((c) => c[0] === a)).replace(/<[^>]+>/g, ""))); if (i >= 0) notes[i] = { now: text, date: today() }; else notes.push({ now: text, date: today() }); }
    files.set(log, JSON.stringify(notes, null, 1) + "\n");
    let h = html; for (const [a, b, s] of cuts.sort((x, y) => y[0] - x[0])) h = h.slice(0, a) + s + h.slice(b); files.set(INDEX, h); }
  return files;
}

/** A section's heading, its card, and its menu entry should say the same thing. */
function names() {
  const h = readFileSync(INDEX, "utf8"), t = (s) => plain((s || "").replace(/<[^>]+>/g, "")), off = [];
  for (const [, id, name] of h.slice(h.indexOf('<div id="jl"')).split("</div>")[0].matchAll(/<a href="#([\w-]+)">([^<]*)<\/a>/g)) {
    if (id === "top") continue; const head = t(new RegExp(`id="${id}"[\\s\\S]*?<h2[^>]*>([\\s\\S]*?)</h2>`).exec(h)?.[1]), card = t(new RegExp(`<a href="#${id}">(?:(?!</a>)[\\s\\S])*?<span class="lb"><b>([\\s\\S]*?)</b>`).exec(h)?.[1]);
    if (new Set([t(name), head, card]).size > 1) off.push(`the heading “${head}”, card “${card}”, and menu “${t(name)}” differ`);
  }
  return off;
}

let queue = Promise.resolve();
async function save(changes) {
  const files = apply(changes), old = new Map([...files.keys()].map((f) => [f, existsSync(f) ? readFileSync(f, "utf8") : "[]\n"]));
  for (const [f, s] of files) writeFileSync(f, s);
  let r = await run("preview.js");
  if (!r.ok) { for (const [f, s] of old) writeFileSync(f, s); await run("preview.js"); throw new Refused("The page could not be built, so nothing was saved: " + r.out.slice(0, 300)); }
  const bad = r.out.split("\n").filter((l) => !/^\d/.test(l));
  // Names and years typed into the page follow the records; then the page is checked again if any did.
  r = await run("check.js", "--write"); if (/typed in/.test(r.out)) { await run("preview.js"); r = await run("check.js"); }
  if (!r.ok) bad.push(...r.out.split("\n").filter((l) => l !== "FAILED"));
  // Typing at a link's end can land just outside it.
  for (const c of changes) { const m = c.key.startsWith("page|") && /<a\b[^>]*>([^<]*\p{L})<\/a>(\p{L}[^\s<]*)/u.exec(c.now); if (m) bad.push(`the link “${m[1]}” ends in the middle of a word: “${m[1].split(" ").at(-1)}|${m[2]}”`); }
  console.log("saved " + [...files.keys()].map((f) => f.slice(dir.length + 1)).join(", ") + (bad.length ? "\n  " + bad.join("\n  ") : ""));
  return { files: [...files.keys()].map((f) => f.slice(dir.length + 1)), problems: [...bad, ...names()] };
}

// ---- The page as served for editing ----
const swap = (h, a, b) => { if (h.split(a).length !== 2) throw new Error("edit.mjs no longer fits index.html: expected one " + a.slice(0, 80)); return h.replace(a, () => b); };
function page() {
  let h = readFileSync(INDEX, "utf8"); const list = pieces(h), src = list.map((p) => h.slice(p.start, p.end));
  [...list.entries()].sort((a, b) => b[1].open - a[1].open).forEach(([i, p]) => { const at = p.open + /^<[\w-]+/.exec(h.slice(p.open))[0].length; h = h.slice(0, at) + ` data-page="${i}"` + h.slice(at); });
  // Text drawn from a record is drawn as an editable piece instead: ED(key, text, sources).
  h = swap(h, "function openTool(id){", 'const ED=window.EDIT.piece,FIELDS={Maker:"maker",Kind:"kind",Status:"status",Platforms:"platforms",Price:"price",Tech:"tech",Strengths:"strengths",Traction:"traction","Made in":"origin",Released:"yearNote",Ended:"endedNote","Last release":"endedNote","Came back":"revivedNote"};\nconst EV=(t,k,v)=>{const f=FIELDS[k],raw=f&&t[f];if(typeof raw!=="string"||!raw)return esc(v);const key="tool|"+t.id+"|"+f;if(v===raw)return ED(key,raw);const n=note(raw);return n&&String(v).endsWith(n)?esc(String(v).slice(0,-n.length))+" ("+ED(key,raw)+")":esc(v)};\nfunction openTool(id){');
  h = swap(h, "$('dtn').innerHTML=nameHtml(t.name)", "$('dtn').innerHTML=ED('tool|'+t.id+'|name',t.name)");
  h = swap(h, "$('dts').innerHTML=rich(t.summary||'',S)", "$('dts').innerHTML=ED('tool|'+t.id+'|summary',t.summary||'',S,fn)");
  h = swap(h, '`<p class="story">${rich(t.story,S)}</p>`', "`<p class=\"story\">${ED('tool|'+t.id+'|story',t.story,S,fn)}</p>`");
  h = swap(h, "<dt>${k}</dt><dd>${esc(v)}${F(c)}</dd>", "<dt>${k}</dt><dd>${EV(t,k,v)}${F(c)}</dd>");
  h = swap(h, "<dt>${k}</dt><dd>${esc(v)}${c?F(c):''}", "<dt>${k}</dt><dd>${EV(t,k,v)}${c?F(c):''}");
  h = swap(h, "t.versions.map(v=>`<li><b>${esc(ver(v.name))}</b> (${v.year}): ${esc(v.what.replace(/\\.$/,''))}", "t.versions.map((v,i)=>`<li><b>${esc(ver(v.name))}</b> (${v.year}): ${ED('tool|'+t.id+'|versions.'+i+'.what',v.what)}");
  h = swap(h, "(t.reach||[]).map(r=>'<li>'+esc(r.text[0].toUpperCase()+r.text.slice(1))", "(t.reach||[]).map((r,i)=>'<li>'+ED('tool|'+t.id+'|reach.'+i+'.text',r.text)");
  h = swap(h, "(p.text?': '+esc(p.text):'')+fn(S,C.parents?.[i])", "(p.text?': '+ED('tool|'+t.id+'|parents.'+i+'.text',p.text):'')+fn(S,C.parents?.[i])");
  h = swap(h, "'<li>'+esc(use)+", "'<li>'+EV(t,'Traction',use)+"); h = swap(h, "${esc(strong)}", "${EV(t,'Strengths',strong)}");
  h = swap(h, "${c.note?`<small>${esc(c.note)}</small>`:''}", "${c.note?`<small>${ED('tool|'+t.id+'|features.'+f.id+'.note',c.note)}</small>`:''}");
  h = swap(h, "<span>${esc(e.title)}</span></h3>", "<span>${ED('event|'+e.id.slice(1)+'|title',e.title)}</span></h3>"); h = swap(h, "<p>${text(e)}</p></li>`", "<p>${ED('event|'+e.id.slice(1)+'|text',e.text,evSrc(e),fn)}</p></li>`");
  h = swap(h, "const own=p=>", "const own=(p,e)=>"); h = swap(h, "e.pic?own(e.pic)", "e.pic?own(e.pic,e)");
  h = swap(h, "<span>${esc(p.cap)}</span></button>`", "<span>${ED('event|'+e.id.slice(1)+'|pic.cap',p.cap)}</span></button>`");
  h = swap(h, "<figcaption>${esc(p.cap)}", "<figcaption>${ED('event|'+e.id.slice(1)+'|pic.cap',p.cap)}");
  const json = JSON.stringify(src).replace(/</g, "\\u003c");
  h = h.replace("<script>", () => `<style>${CSS}</style><div id="editbar"><span id="edstate" role="status">Editing. ⌥-click follows a link.</span><button id="edsave" disabled>Save</button></div>\n<script>(${client})(${json});</script>\n<script>`);
  return h.replace("<title>", "<title>Editing: ");
}
const CSS = `[data-edit]{outline:1px dashed transparent;outline-offset:2px;cursor:text}[data-edit]:hover{outline-color:color-mix(in srgb,var(--acc) 60%,transparent)}[data-edit]:focus{outline:2px solid var(--acc)}[data-edit].chg{background:color-mix(in srgb,var(--acc) 14%,transparent)}[data-edit] [contenteditable=false]{opacity:.75;user-select:all}
#editbar{position:fixed;right:16px;bottom:16px;z-index:1000;display:flex;gap:10px;align-items:center;max-width:min(560px,calc(100vw - 32px));font:14px/1.4 system-ui,sans-serif;background:var(--panel);color:var(--ink);border:1px solid var(--edge);box-shadow:3px 3px 0 #0003;padding:8px 10px}#editbar button{flex:none;white-space:nowrap;font:inherit;padding:5px 14px;border:1px solid var(--edge);background:var(--acc);color:var(--bg);cursor:pointer}#editbar button:disabled{background:transparent;color:var(--mute);cursor:default}#edstate{white-space:pre-line;max-height:40vh;overflow:auto}#jump{bottom:76px!important}.fl .cell{pointer-events:none}`;

/** Runs in the browser, before the page's own script. */
function client(SRC) {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const was = new Map(), now = new Map(); // key → the text as loaded, and as edited
  const on = 'contenteditable="plaintext-only" spellcheck="true" data-edit';
  // A record's text, with each footnote as one piece that can't be typed into.
  const inner = (text, S, fn) => esc(text).replace(/\[\^([\d,]+)\]/g, (_, n) => `<span contenteditable="false" data-mark="${n}">${(fn && fn(S, n.split(",").map(Number))) || `<sup>[${n}]</sup>`}</span>`);
  window.EDIT = { piece(key, text, S, fn) { if (!was.has(key)) was.set(key, text); const t = now.get(key) ?? was.get(key); return `<span ${on} data-key="${esc(key)}"${now.has(key) ? ' class="chg"' : ""}>${inner(t, S, fn)}</span>`; } };
  const raw = (el) => { const c = el.cloneNode(true); c.querySelectorAll("[data-mark]").forEach((m) => m.replaceWith("[^" + m.dataset.mark + "]")); return c.textContent.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim(); };
  // The page's own text, as it would be in index.html: footnotes and the attributes added here are taken out again.
  const html = (el) => { const c = el.cloneNode(true); c.querySelectorAll("[data-cite]").forEach((x) => (x.innerHTML = "")); c.querySelectorAll("*").forEach((x) => { x.removeAttribute("contenteditable"); x.removeAttribute("data-page"); if (x.id === "raw") x.removeAttribute("style"); if (x.getAttribute("style") === "") x.removeAttribute("style"); }); return c.innerHTML.replace(/&nbsp;/g, " "); };
  const norm = (s) => { const d = document.createElement("template"); d.innerHTML = s; const b = document.createElement("div"); b.append(d.content); return html(b); };
  const bar = document.getElementById("editbar"), state = document.getElementById("edstate"), button = document.getElementById("edsave");
  let saving = false;
  const say = (text) => { state.textContent = text ?? (now.size ? now.size + (now.size === 1 ? " unsaved change" : " unsaved changes") : "Editing. ⌥-click follows a link."); button.disabled = !now.size || saving; };
  addEventListener("load", () => {
    const start = () => {
      if (!document.querySelector("#ev li")) return setTimeout(start, 100);
      document.querySelectorAll("details").forEach((d) => (d.open = true)); const w = document.getElementById("why"); if (w) w.hidden = false;
      // The page keeps the word before a footnote inside it, so they never part at a line's end. Here that word goes back to the text.
      for (const x of document.querySelectorAll("[data-cite]")) { if (x._w) { x.previousSibling.data += x._w; x._w = ""; } const s = x.querySelector("sup"); if (s) x.replaceChildren(s); }
      const data = document.getElementById("raw"); if (data) data.hidden = true;
      // Only what is still as index.html has it: anything the page's script fills in is worked out, not typed.
      for (const el of document.querySelectorAll("[data-page]")) {
        if (html(el) !== norm(SRC[el.dataset.page])) { el.removeAttribute("data-page"); continue; }
        el.setAttribute("contenteditable", "plaintext-only"); el.spellcheck = true; el.dataset.edit = ""; el.dataset.key = "page|" + el.dataset.page; was.set(el.dataset.key, SRC[el.dataset.page]);
        el.querySelectorAll("[data-cite],[data-live],time").forEach((x) => (x.contentEditable = "false"));
      }
      if (data) data.style.display = "inline"; document.body.dataset.ready = "";
      const dt = document.getElementById("dt"); new MutationObserver(() => (dt.open ? dt : document.body).append(bar)).observe(dt, { attributes: true, attributeFilter: ["open"] });
      if (dt.open) dt.append(bar);
    }; start();
  });
  document.addEventListener("input", (e) => {
    const el = e.target.closest?.("[data-edit]"); if (!el) return; const k = el.dataset.key, page = k.startsWith("page|"), t = page ? html(el) : raw(el);
    if (t === (page ? norm(was.get(k)) : was.get(k))) now.delete(k); else now.set(k, t);
    for (const x of document.querySelectorAll("[data-key]")) if (x.dataset.key === k) x.classList.toggle("chg", now.has(k));
    if (!el.className) el.removeAttribute("class"); say();
  });
  // Typing and clicking in text must not press, fold, or follow what it is part of, unless ⌥ is held.
  const text = (e) => e.target.closest?.("[data-edit]");
  addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "s") { e.preventDefault(); e.stopPropagation(); return save(); }
    if (!text(e)) return; if (e.key === "Escape") { e.preventDefault(); e.target.blur(); } if (e.key === "Enter") e.preventDefault(); e.stopPropagation();
    if (e.key === " " && e.target.closest("button,summary")) { e.preventDefault(); document.execCommand("insertText", false, " "); }
  }, true);
  addEventListener("keyup", (e) => { if (text(e) && e.target.closest("button,summary")) { e.preventDefault(); e.stopPropagation(); } }, true);
  addEventListener("click", (e) => { if (!text(e)) return; if (e.altKey) { const a = e.target.closest("a[href]"); if (a) { e.preventDefault(); e.stopPropagation(); if (a.getAttribute("href")[0] === "#") location.hash = a.hash; else window.open(a.href, "_blank", "noopener"); } return; } e.preventDefault(); e.stopPropagation(); }, true);
  async function save() {
    document.activeElement?.closest?.("[data-edit]")?.dispatchEvent(new Event("input", { bubbles: true })); if (!now.size || saving) return;
    const sent = [...now].map(([key, t]) => ({ key, was: was.get(key), now: t })); saving = true; say("Saving…");
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 60000); let done;
    try {
      const r = await fetch("/save", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(sent), signal: ctrl.signal }), j = await r.json();
      if (!r.ok) done = "Not saved. " + j.error;
      else {
        // What was typed while saving stays unsaved.
        for (const s of sent) { const v = j.saved[s.key]; was.set(s.key, v); if (now.get(s.key) === s.now) now.delete(s.key); }
        document.querySelectorAll(".chg").forEach((x) => { if (!now.has(x.dataset.key)) { x.classList.remove("chg"); if (!x.className) x.removeAttribute("class"); } });
        done = "Saved to " + j.files.join(", ") + " at " + new Date().toLocaleTimeString() + (j.problems.length ? ".\nWorth a look:\n" + j.problems.join("\n") : ".") + (now.size ? "\nWhat you typed while it was saving is not saved yet." : "");
      }
    } catch (e) { done = e.name === "AbortError" ? "The save took too long. Is node edit.mjs still running?" : "Not saved: the editor can’t be reached. Is node edit.mjs still running?"; }
    clearTimeout(timer); saving = false; say(done);
  }
  button.addEventListener("click", save);
  addEventListener("beforeunload", (e) => { if (now.size) e.preventDefault(); });
}

const answer = (res, code, body, type = "application/json") => { if (!res.headersSent) res.writeHead(code, { "content-type": type, "cache-control": "no-store" }); if (!res.writableEnded) res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
const LOCAL = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`]);
createServer(async (req, res) => {
  try {
    // Only this machine's own pages: another site open in the browser can't read or save through it.
    if (!LOCAL.has(req.headers.host) || (req.headers.origin && !LOCAL.has(req.headers.origin.replace(/^http:\/\//, "")))) return answer(res, 403, { error: "This editor answers only at localhost." });
    const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (req.method === "PUT" && path === "/save") {
      let data = ""; req.setEncoding("utf8"); for await (const c of req) { data += c; if (data.length > 4e6) throw new Refused("That is too much text for one save."); }
      const changes = JSON.parse(data), job = queue.then(() => save(changes)); queue = job.catch(() => {});
      const r = await job, h = readFileSync(INDEX, "utf8"), list = pieces(h);
      r.saved = Object.fromEntries(changes.map(({ key }) => { if (key.startsWith("page|")) { const p = list[+key.slice(5)]; return [key, h.slice(p.start, p.end)]; } const f = field(key); return [key, get(JSON.parse(readFileSync(f.file, "utf8")), f.path)]; }));
      return answer(res, 200, r);
    }
    if (req.method !== "GET" && req.method !== "HEAD") return answer(res, 405, { error: "Only reading and saving." });
    if (path === "/") { const job = queue.then(() => run("preview.js")); queue = job.catch(() => {}); const r = await job; if (!r.ok) throw new Error(r.out); return answer(res, 200, page(), TYPES[".html"]); }
    const file = normalize(join(dir, path));
    if (!/^\/(data\.json|(screens|thumbs|icons|shots|fonts|social)\/[\w.-]+)$/.test(path) || !file.startsWith(dir + sep) || !existsSync(file) || !statSync(file).isFile()) return answer(res, 404, { error: "No such file." });
    answer(res, 200, readFileSync(file), TYPES[extname(file)] ?? "application/octet-stream");
  } catch (e) { const no = e instanceof Refused; if (!no) console.error("error: " + (e?.stack ?? e)); answer(res, no ? 409 : 500, { error: String(e?.message ?? e) }); }
}).on("clientError", (_e, socket) => socket.destroy()).listen(PORT, "127.0.0.1", () => console.log(`Editing the history (${readdirSync(join(dir, "research")).length} tools) at http://localhost:${PORT}/ (Ctrl-C to stop)`));
