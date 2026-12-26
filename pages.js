// Writes what search engines and people without the script need, into dist/ of the history repo:
//   tools/<id>/index.html  a plain page for every tool, made from the popup the main page draws, so the two always say the same
//   tools/index.html       every tool, by year or A to Z, with pictures or icons
//   style.css, sitemap.xml, robots.txt, 404.html, and the head of the main page
//   node pages.js          (after build.js, in the history repo; publish.sh runs it)
const fs = require("fs"), os = require("os"), path = require("path"), { spawnSync } = require("child_process");
const dir = __dirname, dist = process.env.DIST || path.join(dir, "dist"), SITE = "https://history-of-digital.2draw.net/", NAME = "A History of Digital Painting";
const DESC = "An illustrated, sourced history of the tools people paint and draw with on computers, from SuperPaint in 1973 to today.";
const extra = require("./extra.js");
const chrome = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const { tools } = JSON.parse(fs.readFileSync(path.join(dir, "data.json"), "utf8")), by = new Map(tools.map((t) => [t.id, t]));
const yr = (t) => (t.approx?.includes("year") ? "c.\u00a0" : "") + (t.year || "");
const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"), json = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;
const plain = (s) => String(s || "").replace(/\[\^[\d,]+\]/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\s+/g, " ").trim();
// A name without its note in parentheses; a Japanese name keeps its translation.
const short = (n) => (/[\u3040-\u30ff\u4e00-\u9fff]/.test(n) ? n : n.replace(/ \(.*/, ""));

// Names that say too little by themselves in a list of search results.
const FULL = { "facebook-graffiti": "Graffiti (Facebook app)", pictionary: "Pictionary video games", flash: "Adobe Flash (now Animate)", twitter: "Twitter (now X)", "canvas-deneba": "Canvas, drawing program", paper: "Paper, sketching app", "layers-iphone": "Layers, iPhone painting app", "sketch-app": "Sketch, Mac vector drawing app" };
for (const id in FULL) if (!by.has(id)) console.log("no such tool in FULL:", id);

// 1. The popups, as the page draws them: from POPUPS (draw.mjs) if that was made from this very preview.html, else drawn here in a hidden Chrome.
const preview = fs.readFileSync(path.join(dir, "preview.html"), "utf8"); let drawn = null;
if (process.env.POPUPS && fs.existsSync(process.env.POPUPS)) { const d = JSON.parse(fs.readFileSync(process.env.POPUPS, "utf8")); if (d.key === require("crypto").createHash("sha256").update(preview).digest("hex")) drawn = d; }
if (!drawn) {
const probe = `<script>addEventListener("load",()=>setTimeout(()=>{const o={},e=[],$=i=>document.getElementById(i);for(const id of ${JSON.stringify(tools.map((t) => t.id))}){try{openTool(id);if($("dt").dataset.id!==id)throw Error("did not open");o[id]={years:$("dty").textContent,icon:$("dti").innerHTML,name:$("dtn").innerHTML,sum:$("dts").innerHTML,body:$("dtb").innerHTML}}catch(x){e.push(id+": "+x.message)}}
const ev=[$("ev").innerHTML,$("ev2").innerHTML];
const p=document.createElement("pre");p.id="out";p.textContent=btoa(unescape(encodeURIComponent(JSON.stringify({o,e,ev}))));document.body.replaceChildren(p)},1200))</script>`;
const page = path.join(dir, "pages.tmp.html"), prof = fs.mkdtempSync(path.join(os.tmpdir(), "pages-"));
fs.writeFileSync(page, preview.replace(/<\/body>|$/, () => probe));
const r = spawnSync(chrome, ["--headless=new", "--disable-gpu", "--no-first-run", "--window-size=1280,900", "--virtual-time-budget=8000", "--user-data-dir=" + prof, "--dump-dom", "file://" + page], { encoding: "utf8", maxBuffer: 1 << 29, timeout: 60000 });
fs.unlinkSync(page); fs.rmSync(prof, { recursive: true, force: true });
const m = /<pre id="out">([\s\S]*?)<\/pre>/.exec(r.stdout || ""); if (!m) { console.log("FAILED\nthe popups were not drawn"); process.exit(1); }
drawn = JSON.parse(Buffer.from(m[1], "base64").toString("utf8"));
}
const { o: pop, e: errs, ev } = drawn, bad = [...errs]; if (!Object.keys(pop).length) { console.log("FAILED\nno popup was read: " + errs[0]); process.exit(1); }

// 2. The same markup as a page: buttons that open popups become links, footnotes point at the page's own list.
const href = (id) => `/tools/${id}/`;
const still = (h, id) => {
  h = h.replace(/<button class="bk"[\s\S]*?<\/button>/g, "").replace(/<button[^>]*class="cell ([\w-]+)"[^>]*>([\s\S]*?)<\/button>/g, '<span class="cell $1">$2</span>');
  h = h.replace(/<button([^>]*)data-tool="([\w-]+)"[^>]*>([\s\S]*?)<\/button>/g, (_, a, x, t) => `<a${/class="node/.test(a) ? ' class="node"' : ""} href="${href(x)}">${t}</a>`);
  h = h.replace(/ (src|href)="((?:icons|screens|shots|thumbs)\/)/g, ' $1="/$2').replace(/href="#([\w-]+)"/g, (a, x) => (by.has(x) ? `href="${href(x)}"` : x === "table" ? 'href="/#table"' : a));
  const own = new Set([...h.matchAll(/id="d-source-(\d+)"/g)].map((x) => x[1]));
  h = h.replace(/href="#source-(\d+)" data-ref="\d+"/g, (_, n) => `href="${own.has(n) ? "#s" : "/#source-"}${n}"`).replace(/id="d-source-/g, 'id="s').replace(/ tabindex="-1"/g, "");
  h = h.replace("See its drawings by year on this page", 'See <a href="/#on-2draw">its drawings by year</a>');
  // The page already opens with the strip's first picture.
  const lead = /<figure class="pic"><img src="\/screens\/([^"]+)"/.exec(h)?.[1]; if (lead) h = h.replace(/(<div class="vs"[^>]*>)([\s\S]*?)<\/div>/, (_, a, f) => a + f.replace(/<figure>[\s\S]*?<\/figure>/g, (x) => (x.includes("/" + lead + '"') ? "" : x)) + "</div>");
  // The strip shows the small copies, while its addresses stay the full pictures, which is what a picture search reads.
  h = h.replace(/(<div class="vs"[^>]*>)([\s\S]*?)<\/div>/, (_, a, f) => a + f.replace(/src="\/thumbs\/([^"]+)"/g, 'src="/screens/$1" srcset="/thumbs/$1"') + "</div>");
  if (/<button/.test(h)) bad.push(id + ": a button is left on its page"); return h;
};
// The main page numbers its sources once for everything. A page of its own counts from 1, in the order it cites them.
const renumber = (h) => { const n = new Map(), at = h.indexOf('<ol class="refs">'), to = (x) => (n.has(x) || n.set(x, n.size + 1), n.get(x)); if (at < 0) return h;
  const top = h.slice(0, at).replace(/<sup class="fn">([\s\S]*?)<\/sup>/g, (_, l) => `<sup class="fn">${[...l.matchAll(/<a href="#s(\d+)"([^>]*?) aria-label="Source \d+">\[\d+\]<\/a>/g)].map((m) => [to(m[1]), m[2]]).sort((a, b) => a[0] - b[0]).map(([k, a]) => `<a href="#s${k}"${a} aria-label="Source ${k}">[${k}]</a>`).join("")}</sup>`);
  const end = h.indexOf("</ol>", at), li = [...h.slice(at, end).matchAll(/<li id="s(\d+)"([^>]*)><i>\d+<\/i>([\s\S]*?)<\/li>/g)].map((m) => [to(m[1]), m[2], m[3]]).sort((a, b) => a[0] - b[0]);
  return top + '<ol class="refs">' + li.map(([k, a, x]) => `<li id="s${k}"${a}><i>${k}</i>${x}</li>`).join("") + h.slice(end); };
const cut = (s, n) => { if (s.length <= n) return s; const c = s.slice(0, n + 1), dot = Math.max(-1, ...[...c.matchAll(/(?<!\b(?:[A-Z]|Mr|Mrs|Ms|Dr|Jr|Sr|St|vs|No))\. /g)].map((m) => m.index)); return dot > n * 0.55 ? c.slice(0, dot + 1) : c.slice(0, c.lastIndexOf(" ")).replace(/[,;:]$/, "") + "…"; };
const described = (t) => { const a = plain(t.summary), b = plain(t.story); return cut(a.length > 110 || b.startsWith(a.slice(0, 40)) ? a : a + " " + b, 158); };
const card = { url: SITE + "social/card.jpg", w: 1200, h: 630, alt: `${NAME}, brushed onto the canvas of an old paint program beside screenshots of MacPaint, Deluxe Paint, PaintBBS, and Procreate.` };
const head = ({ title, og, desc, url, pic = card, type = "article", css = true }) => `<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="max-image-preview:large">
<meta property="og:site_name" content="${NAME}">
<meta property="og:title" content="${esc(og || title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:type" content="${type}">
<meta property="og:image" content="${pic.url}">
<meta property="og:image:width" content="${pic.w}">
<meta property="og:image:height" content="${pic.h}">
<meta property="og:image:alt" content="${esc(pic.alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:creator" content="@marcello3d">
<link rel="icon" type="image/png" sizes="96x96" href="/icon-96.png">
<link rel="apple-touch-icon" href="/icon-180.png">${css ? '\n<link rel="stylesheet" href="/style.css">' : ""}`;
const pre = ["dotgothic16n-400", "mplus1p-400"].map((f) => `<link rel="preload" href="/fonts/${f}-latin.woff2" as="font" type="font/woff2" crossorigin>`).join("\n");
const note = /<p class="note"[\s\S]*?<\/p>/.exec(html)[0], updated = /<time id="upd" datetime="([\d-]+)"/.exec(html)[1];
const shell = (meta, ld, body) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${head(meta)}
${pre}
${ld}
</head>
<body class="one" id="top">
<header><div class="wrap"><p class="home"><a href="/">${NAME}</a></p></div></header>
<main class="wrap">
${body}
</main>
<footer><div class="wrap">${note}<p><a href="/">${NAME}</a> · <a href="/tools/">All ${tools.length} tools and art websites</a> · <a href="/#sources">Sources</a> · <a href="/data.json">Data</a> · <a href="/changes/">Changelog</a> · <a href="/feedback/">Feedback and contributing</a> · <a href="${extra.REPO}">Open source on GitHub</a></p></div></footer>
</body>
</html>
`;
const ME = { "@type": "Person", name: "Marcello Bastéa-Forte", url: "https://2draw.net/", sameAs: ["https://x.com/marcello3d"] }, ORG = { "@type": "Organization", name: "2draw.net", url: "https://2draw.net/" };
const crumbs = (l) => ({ "@type": "BreadcrumbList", itemListElement: l.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) });

// When each record last changed, for the sitemap: today for what is not committed yet, else its last commit.
const git = (...a) => spawnSync("git", a, { cwd: dir, encoding: "utf8", maxBuffer: 1 << 28 }).stdout || "", mod = new Map(); let day = "";
for (const l of git("log", "--format=@%cs", "--name-only", "--", "tools").split("\n")) if (l[0] === "@") day = l.slice(1); else if (l && !mod.has(l)) mod.set(l, day);
for (const l of git("status", "--porcelain", "--", "tools").split("\n")) if (l) mod.set(l.slice(3), updated);

// Each page says when its record last changed, and where that history is.
const CHECKED = /<p class="cap">Checked ([^<]*)\.<\/p>/;
const dated = (h, t) => { const f = `tools/${t.id}.json`, l = `<p class="when2">Last updated ${extra.nice(mod.get(f) || updated)}, facts checked $1. <a href="${extra.REPO}/commits/main/${f}">What changed</a> · <a href="${extra.REPO}/blob/main/${f}">Edit this record on GitHub</a></p>`; if (!CHECKED.test(h)) { bad.push(t.id + ": no date it was checked"); return h; } return h.replace(CHECKED, l); };

// Every section gets an address, and the menu of them stays in view (menu.js).
const ids = new Set();
const menu = (h) => { const l = [["top", "Overview"]]; h = h.replace(/<h2([^>]*)>([^<]+)<\/h2>/g, (_, a, t) => { const id = t.toLowerCase().replace(/[^a-z0-9]+/g, "-"); l.push([id, t]); ids.add(id); return `<h2 id="${id}"${a}>${t}</h2>`; });
  return l.length < 3 ? h : h.replace('<div class="sum">', () => `<nav class="toc" aria-label="Sections" data-small="700" data-wide="row"><details open><summary>Sections</summary><ol>${l.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join("")}</ol></details></nav>\n<div class="sum">`).replace(/$/, '\n<script src="/menu.js" defer></script>'); };
const order = tools.filter((t) => t.year).sort((a, b) => a.year - b.year || short(a.name).localeCompare(short(b.name))), titles = new Map(), map = [];
fs.rmSync(path.join(dist, "tools"), { recursive: true, force: true });
for (const t of tools) {
  const p = pop[t.id]; if (!p) { bad.push(t.id + ": no popup"); continue; }
  const url = SITE + "tools/" + t.id + "/", name = short(t.name), i = order.indexOf(t), years = p.years.replace(/^Since/, "since");
  // Two tools with one name are told apart by their maker; the year is there for all.
  const twin = tools.some((x) => x !== t && short(x.name).toLowerCase() === name.toLowerCase()), title = `${FULL[t.id] || (twin ? t.name : name)}${t.year && years ? (/^since/.test(years) ? ", " + years : ` (${years})`) : ""} | ${NAME}`;
  if (titles.has(title)) bad.push(`${t.id} and ${titles.get(title)} have the same title`); titles.set(title, t.id);
  const shots = [t.shot, ...(t.versions || []).map((v) => v.shot), t.now].filter(Boolean), s = shots.find((x) => x.w >= 600), pic = s ? { url: SITE + s.file, w: s.w, h: s.h, alt: s.alt } : undefined, desc = described(t);
  const pics = [...new Set([t.shot, ...(t.versions || []).map((v) => v.shot), ...(t.pics || []), t.now].filter(Boolean).map((x) => x.file))].map((f) => SITE + f);
  const web = t.era === "share" || /web ?site|community/i.test(t.kind || "");
  const about = { "@type": web ? "WebSite" : "SoftwareApplication", name: t.name, ...(/>(?:Website|Project page|Archived page)\b/.test(p.body) ? { url: t.url } : /en\.wikipedia\.org/.test(t.url || "") ? { sameAs: t.url } : {}), ...(t.year && !t.approx?.includes("year") ? { datePublished: String(t.year) } : {}), ...(web ? {} : { applicationCategory: "MultimediaApplication", ...(t.platforms ? { operatingSystem: plain(t.platforms) } : {}) }) };
  const ld = json({ "@context": "https://schema.org", "@graph": [{ "@type": "WebPage", "@id": url, url, name: title, description: desc, inLanguage: "en", isPartOf: { "@id": SITE + "#site" }, about, author: ME, publisher: ORG, dateModified: mod.get(`tools/${t.id}.json`) || updated, ...(pics.length ? { primaryImageOfPage: { "@type": "ImageObject", url: pics[0] } } : {}) }, crumbs([[NAME, SITE], ["All tools", SITE + "tools/"], [t.name, url]])] });
  const step = (x, k) => (x ? `<a href="${href(x.id)}" rel="${k}"><small>${k === "prev" ? "Previous" : "Next"}</small>${esc(short(x.name))}, ${yr(x)}</a>` : "<span></span>");
  const body = menu(renumber(still(`<nav class="crumb" aria-label="Where this is"><a href="/">History</a> › <a href="/tools/">All tools</a> › <span aria-current="page">${esc(name)}</span></nav>
<article><div class="top">${p.icon}<div><h1>${p.name}</h1><p class="when">${esc(p.years)}</p></div></div>
<div class="sum">${p.sum}</div>
${dated(p.body, t)}</article>
<nav class="steps2" aria-label="Neighbors in the list">${step(order[i - 1], "prev")}<a class="tl" href="/#timeline"><small>On the main page</small>See the timeline</a>${step(i < 0 ? null : order[i + 1], "next")}</nav>`, t.id)).replace(/<h3 style="[^"]*">Sources<\/h3>/, "<h2>Sources</h2>").replace(/<h3 class="vh">([^<]*)<\/h3>/g, '<h2 class="vh">$1</h2>').replace('<dl class="kv">', '<h2 class="vh">Facts</h2><dl class="kv">'));
  fs.mkdirSync(path.join(dist, "tools", t.id), { recursive: true }); fs.writeFileSync(path.join(dist, "tools", t.id, "index.html"), shell({ title, desc, url, pic }, ld, body));
  map.push({ url, mod: mod.get(`tools/${t.id}.json`) || updated, pics });
}

// 3. Every tool on one page: plain links by decade that need no script. The script adds the A to Z order and the icons.
const az = new Map([...tools].sort((a, b) => short(a.name).toLowerCase().localeCompare(short(b.name).toLowerCase())).map((t, i) => [t.id, i]));
const line = (t) => {
  const q = /<figure class="pic"><img[^>]* src="(?:screens|shots|thumbs)\/([^"]+)"[^>]*>/.exec(pop[t.id]?.body || "")?.[1], tall = (t.shot?.h || 0) > (t.shot?.w || 1);
  const ic = t.icon ? `<img src="/${t.icon.file}" alt="" loading="lazy" decoding="async">` : `<i aria-hidden="true">${esc(short(t.name)[0])}</i>`;
  return `<li data-n="${az.get(t.id)}"><a href="${href(t.id)}"><span class="ph${q ? "" : " no"}">${q ? `<img src="/thumbs/${esc(q)}" alt=""${tall ? ' style="object-position:50% 8%"' : ""} loading="lazy" decoding="async">` : ic}</span><span class="ico">${ic}</span><b>${esc(short(t.name))}</b></a><i>${yr(t)}</i><small>${esc(plain(t.summary))}</small></li>`;
}, dec = [...new Set(order.map((t) => Math.floor(t.year / 10) * 10))], rest = tools.filter((t) => !t.year);
const key = (k, v, l, on) => `<button class="key" data-${k}="${v}" aria-pressed="${on}">${l}</button>`;
const SW = `<div class="picks" id="sw" hidden><div class="seg" role="group" aria-label="Order">${key("order", "", "By year", true)}${key("order", "name", "A to Z", false)}</div><div class="seg" role="group" aria-label="Show">${key("show", "", "Pictures", true)}${key("show", "icons", "Icons", false)}</div></div>`;
// Both choices are kept in the address, so a link or the back button brings the same list again.
const SWITCH = `(()=>{const $=i=>document.getElementById(i),sw=$("sw"),yrs=$("yrs"),az=$("az"),L=[...yrs.querySelectorAll("li")].map(li=>[li,li.parentNode]),q=new URLSearchParams(location.search),O={order:q.get("order")==="name"?"name":"",show:q.get("show")==="icons"?"icons":""};
const draw=()=>{const n=O.order==="name";if(n)az.append(...L.map(x=>x[0]).sort((a,b)=>a.dataset.n-b.dataset.n));else if(az.firstChild)for(const [li,ul] of L)ul.append(li);az.hidden=!n;yrs.hidden=n;document.querySelector("main").classList.toggle("icons",O.show==="icons");for(const b of sw.querySelectorAll("button")){const k=b.dataset.order===undefined?"show":"order";b.setAttribute("aria-pressed",b.dataset[k]===O[k])}};
sw.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const k=b.dataset.order===undefined?"show":"order";O[k]=b.dataset[k];draw();const s=new URLSearchParams(Object.entries(O).filter(x=>x[1])).toString();history.replaceState(null,"",s?"?"+s:location.pathname)});sw.hidden=false;draw()})()`;
const allDesc = `All ${tools.length} paint programs, drawing apps, oekaki tools, and art websites in this history, by year or A to Z, each with its dates, pictures, and sources.`, allTitle = `All ${tools.length} Paint Programs, Drawing Apps, and Art Websites | ${NAME}`;
fs.writeFileSync(path.join(dist, "tools", "index.html"), shell({ title: allTitle, desc: allDesc, url: SITE + "tools/", type: "website" }, json({ "@context": "https://schema.org", "@graph": [{ "@type": "CollectionPage", "@id": SITE + "tools/", url: SITE + "tools/", name: allTitle, description: allDesc, isPartOf: { "@id": SITE + "#site" }, dateModified: updated }, crumbs([[NAME, SITE], ["All tools", SITE + "tools/"]])] }),
  `<nav class="crumb" aria-label="Where this is"><a href="/">History</a> › <span aria-current="page">All tools</span></nav><h1>All ${tools.length} tools and art websites</h1>${SW}<div id="yrs">${dec.map((d) => `<h2>${d}s</h2><ul class="all">${order.filter((t) => Math.floor(t.year / 10) * 10 === d).map(line).join("")}</ul>`).join("")}${rest.length ? `<h2>Year unknown</h2><ul class="all">${rest.map(line).join("")}</ul>` : ""}</div><ul class="all" id="az" hidden></ul>
<script>${SWITCH}</script>`));
const homeTitle = `${NAME}: Paint Programs from 1973 to Today`;
const homeLd = json({ "@context": "https://schema.org", "@graph": [{ "@type": "WebSite", "@id": SITE + "#site", url: SITE, name: NAME, description: DESC, inLanguage: "en", publisher: ORG }, { "@type": "Article", "@id": SITE + "#article", headline: NAME, description: DESC, mainEntityOfPage: SITE, isPartOf: { "@id": SITE + "#site" }, author: ME, publisher: ORG, image: [card.url], datePublished: "2026-12-23T09:38:41-08:00", dateModified: updated + "T12:00:00-08:00", inLanguage: "en", isAccessibleForFree: true }] });
let h = html.replace(/<meta name="claude:search"[^>]*>\n/, "").replace(/<title>[\s\S]*?<\/title>/, () => head({ title: homeTitle, og: NAME, desc: DESC, url: SITE, type: "website", css: false }) + "\n" + homeLd).replace("<style>", () => pre + '\n<link rel="preload" href="data.json" as="fetch" crossorigin>\n<style>');
// The turning points, so they can be read without the script; the page draws them again over these.
h = h.replace('<p class="ld">Loading the moments…</p>', "").replace('<ul id="ev"></ul>', () => `<ul id="ev">${ev[0]}</ul>`).replace(/(<ul id="ev2"[^>]*>)<\/ul>/, (_, a) => a + ev[1] + "</ul>");
// The data's address carries a fingerprint of its contents, so a browser never pairs this page with a data.json it saved earlier.
const stamp = "data.json?v=" + require("crypto").createHash("sha256").update(fs.readFileSync(path.join(dir, "data.json"))).digest("hex").slice(0, 12);
h = h.replace('href="data.json" as="fetch"', () => `href="${stamp}" as="fetch"`).replace("fetch('data.json')", () => `fetch('${stamp}')`);
if (h.split(stamp).length !== 3) bad.push("the data's address was not stamped in both places");
if (!h.includes("SuperPaint turns pixels")) bad.push("the turning points were not added to the main page");
if (!h.includes('href="/tools/"') || !h.includes("application/ld+json")) bad.push("the main page's head or its link to all tools is missing");
fs.writeFileSync(path.join(dist, "index.html"), h);
const css = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((x) => x[1]).join("\n");
// The main page's styles come along, so a section's address must not be one that those style by itself.
for (const id of ids) if (new RegExp("(^|[},\\s])#" + id + "(?![\\w-])[^{}]*\\{", "m").test(css)) bad.push("the main page styles #" + id + ", which is also a section's address on the tool pages");
fs.writeFileSync(path.join(dist, "style.css"), css + `
.one header{padding:14px 16px;background:var(--desk);border-bottom:1px solid var(--edge)}.one .wrap{max-width:820px}.one main.wrap{max-width:852px;padding:14px 16px 40px}.one footer .note{margin:0 0 12px}.one footer p:last-child{margin:0}
.home{margin:0;font-family:DotGothic16,"Plus fallback",sans-serif;font-size:20px;line-height:1.2}.home a{color:var(--ink);text-decoration:none}.crumb{font-size:14px;color:var(--mute);margin:0 0 18px}.crumb a{color:var(--mute)}.one main{overflow-wrap:anywhere}
.top{display:flex;gap:16px;align-items:center;margin:0 0 12px}.top img{width:64px;height:64px;flex:none}.one h1{font-size:clamp(28px,5vw,42px);line-height:1.1;margin:0}.one h1 span{display:inline}.one h1 small{display:block;font-size:.5em;color:var(--mute)}.when{margin:4px 0 0;color:var(--acc);font-size:19px}
.one h2{font-size:24px;margin:30px 0 8px}.sum{margin:0 0 18px;font-size:17px}.one .fl h3{margin-top:12px}.one .cell{display:inline-block}.one .refs li:target{background:var(--key)}.one li{scroll-margin:20px}
.when2{color:var(--mute);font-size:14px;margin:22px 0 0}.steps2{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:36px 0 0}@media(max-width:600px){.steps2{grid-template-columns:1fr 1fr}.steps2 .tl{display:none}}.steps2 a{padding:10px 14px;border:1px solid var(--edge);background:var(--panel);color:var(--ink);text-decoration:none}.steps2 a:hover{background:var(--key)}.steps2 small{display:block;color:var(--mute);font-size:13px}
.all{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:18px 12px}.one main.wrap:has(.all){max-width:1180px}.all li{min-width:0;color:var(--mute)}.all a{display:block;color:var(--ink);text-decoration:none}.all a:hover b{text-decoration:underline}.all b{display:block;margin-top:6px;font-weight:500;line-height:1.3;overflow-wrap:break-word}.all i{font:400 17px/1.2 "DotGothic16","Dot fallback",monospace;color:var(--acc)}.ph{display:grid;place-items:center;aspect-ratio:3/2;overflow:hidden;border:1px solid var(--edge);background:var(--key)}.ph>img{width:100%;height:100%;object-fit:cover;min-height:0}.ph.no>img{width:64px;height:64px;object-fit:contain}.all .ph i{font-size:44px;color:var(--ink)}.all small{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;font-size:13.5px;line-height:1.4}
#yrs h2{position:sticky;top:0;z-index:3;margin:26px -16px 14px;padding:7px 16px 8px;background:var(--key);border-block:1px solid var(--edge)}.picks{display:flex;flex-wrap:wrap;gap:10px 18px;margin:16px 0 4px}.picks .seg{gap:0}.picks .key+.key{border-left:0}#az{margin-top:22px}.ico{display:none}
.icons .all{grid-template-columns:repeat(auto-fill,minmax(min(230px,100%),1fr));gap:0 20px}.icons .all li{display:flex;align-items:center;gap:8px}.icons .all a{display:flex;align-items:center;gap:10px;min-height:44px;min-width:0}.icons .all b{margin:0}.icons .all li>i{flex:none;white-space:nowrap}.icons .all :is(.ph,small){display:none}.icons .ico{display:block;flex:none}.ico>img,.ico>i{display:block;width:30px;height:30px;object-fit:contain}.all .ico>i{display:grid;place-items:center;background:var(--key);border:1px solid var(--edge);color:var(--ink)}
` + fs.readFileSync(path.join(dir, "menu.css"), "utf8")); fs.copyFileSync(path.join(dir, "menu.js"), path.join(dist, "menu.js"));

// Feedback and contributing, and the changelog (extra.js).
const more = [["feedback", "Feedback and Contributing", "How to report a mistake, suggest a tool, or send a change to this open source history.", extra.feedback({ list: "/tools/", log: "/changes/" })], ["changes", "Changelog", "What changed in this history of digital painting, day by day.", extra.changes()]];
for (const [k, t, d, b] of more) { fs.mkdirSync(path.join(dist, k), { recursive: true }); fs.writeFileSync(path.join(dist, k, "index.html"), shell({ title: `${t} | ${NAME}`, desc: d, url: SITE + k + "/", type: "website" }, "", `<nav class="crumb" aria-label="Where this is"><a href="/">History</a> › <span aria-current="page">${t}</span></nav>` + b)); }

// 4. For crawlers, and for wrong addresses.
const loc = (e) => `<url><loc>${e.url}</loc><lastmod>${e.mod}</lastmod>${(e.pics || []).map((p) => `<image:image><image:loc>${p}</image:loc></image:image>`).join("")}</url>`;
fs.writeFileSync(path.join(dist, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${[{ url: SITE, mod: updated, pics: [card.url] }, { url: SITE + "tools/", mod: updated }, ...more.map(([k]) => ({ url: SITE + k + "/", mod: updated })), ...map].map(loc).join("\n")}\n</urlset>\n`);
fs.writeFileSync(path.join(dist, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
fs.writeFileSync(path.join(dist, "404.html"), shell({ title: `Page Not Found | ${NAME}`, desc: DESC, url: SITE }, "", `<h1>That page isn’t here</h1><p>Try the <a href="/">history itself</a> or the list of <a href="/tools/">all ${tools.length} tools</a>.</p>`).replace(/<link rel="canonical"[^>]*>\n/, "").replace("max-image-preview:large", "noindex"));
fs.writeFileSync(path.join(dist, "_headers"), "/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n/data.json\n  Access-Control-Allow-Origin: *\n" + ["screens", "thumbs", "icons", "shots", "social", "fonts"].map((d) => `/${d}/*\n  Cache-Control: public, max-age=86400\n`).join(""));

// Every local link and picture must lead somewhere.
const has = (u) => { const f = path.join(dist, decodeURI(u.split(/[?#]/)[0])); return fs.existsSync(f) && (!fs.statSync(f).isDirectory() || fs.existsSync(path.join(f, "index.html"))); }, seen = new Set();
for (const f of [...tools.map((t) => `tools/${t.id}/index.html`), "tools/index.html", "feedback/index.html", "changes/index.html", "404.html"]) { const x = fs.existsSync(path.join(dist, f)) ? fs.readFileSync(path.join(dist, f), "utf8") : ""; for (const [, u] of x.matchAll(/ (?:src|href)="(\/[^"/][^"]*|\/)"/g)) if (!seen.has(u)) { seen.add(u); if (!has(u)) bad.push(f + " points at a missing file: " + u); }
  const ids = new Set([...x.matchAll(/ id="([^"]+)"/g)].map((y) => y[1])); for (const [, a] of x.matchAll(/href="#([^"]+)"/g)) if (!ids.has(a)) { bad.push(f + " has a dead footnote: #" + a); break; } if ((x.match(/<h1/g) || []).length !== 1) bad.push(f + " needs exactly one h1"); }
console.log(bad.length ? "FAILED\n" + bad.slice(0, 40).join("\n") : `${map.length} tool pages, ${map.reduce((a, e) => a + e.pics.length, 0)} pictures in the sitemap`); process.exit(bad.length ? 1 : 0);
