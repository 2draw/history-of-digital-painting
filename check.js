// Opens preview.html in a hidden Chrome and fails on any script error, an empty section, a story link that opens nothing, a picture
// file that is missing, or a year, name, or count typed into index.html that no longer matches the records.
//   node preview.js && node check.js
//   node check.js --write     types the records' values into index.html (then run both again)
const fs = require("fs"), os = require("os"), path = require("path"), { spawnSync } = require("child_process");
// test/check.mjs runs the same check in the tests' own browser.
const src = path.join(__dirname, "index.html");
exports.run = async (look) => {
const html = fs.readFileSync(src, "utf8"), bad = [];
// The public repo leaves out pictures that are not ours to share, so a missing file is fine there.
const part = fs.existsSync(path.join(__dirname, "PICTURES.md")), gone = (f) => !part && !fs.existsSync(path.join(__dirname, f));
// Every small picture the page can ask for: one per screenshot in the records, 2draw's own, and the ones named in the page.
const own = [...(/^const SHOT=\{(.*)\};$/m.exec(html)?.[1] || "").matchAll(/\['([\w-]+)',\d+,\d+,/g)].map((m) => "shots/" + m[1] + ".webp");
const shots = [...JSON.parse(fs.readFileSync(path.join(__dirname, "data.json"), "utf8")).tools.map((t) => t.shot?.file).filter(Boolean), ...own];
for (const e of JSON.parse(fs.readFileSync(path.join(__dirname, "events.json"), "utf8"))) if (e.pic) { for (const f of [e.pic.file, "thumbs/" + path.basename(e.pic.file)]) if (gone(f)) bad.push("missing picture: " + f); if (!e.pic.alt || !e.pic.cap || !(e.pic.w > 0) || (!e.pic.tool && !(e.pic.by && /^https?:/.test(e.pic.url)))) bad.push("a picture lacks its size, words, or credit: " + e.title); }
const cut = (/const CUT=\[([^\]]*)\]/.exec(html)?.[1].match(/[\w-]+/g) || []).map((id) => "thumbs/cut-" + id + ".webp");
if (cut.length < 6) bad.push("could not read CUT in index.html");
const typed = [...html.matchAll(/ src="((?:thumbs|icons|shots|screens)\/[\w.-]+)"/g)].map((m) => m[1]);
if (own.length < 5) bad.push("could not read SHOT in index.html");
for (const f of new Set([...shots, ...shots.flatMap((f) => ["thumbs/" + path.basename(f), "thumbs/map-" + path.basename(f)]), ...cut, ...typed])) if (gone(f)) bad.push("missing picture: " + f + (f.startsWith("thumbs/") ? " (run node thumbs.mjs in docs/tool-matrix of the 2draw.net repo)" : ""));
const probe = `<script>window.ERR=[];window.TYPED=[...document.querySelectorAll("[data-live]")].map(x=>[x.dataset.live,x.innerHTML]);const ce=console.error;console.error=(...a)=>{ERR.push(a.map(String).join(" "));ce(...a)};addEventListener("error",e=>ERR.push(e.message));
addEventListener("load",()=>setTimeout(()=>{for(const id of ["map","rl","rc","axs","ev","ev2","gal","sh","uf","box","cv-use"])if(!document.getElementById(id)?.childElementCount)ERR.push("empty: #"+id);
if(!document.getElementById("dt").open)ERR.push("#paintbbs opened no story");
for(const l of document.querySelectorAll("#ev li,#ev2 li"))if(!l.querySelector(".ep img"))ERR.push("no picture: "+l.querySelector("h3").textContent);
const now=[...document.querySelectorAll("[data-live]")].map(x=>[x.dataset.live,x.innerHTML]);if(new Set(now.map(x=>x[0])).size!==now.length||now.length<30)ERR.push("data-live names repeat or are missing: "+now.length);
const p=document.createElement("pre");p.id="verdict";p.textContent=btoa(unescape(encodeURIComponent(JSON.stringify({err:ERR,now,typed:TYPED}))));document.body.append(p)},WAIT))</script>`;
const got = await look((wait) => fs.readFileSync(path.join(__dirname, "preview.html"), "utf8").replace("<script>", () => probe.replace("WAIT", wait) + "\n<script>"));
if (!got) bad.push("the page never finished loading");
else {
  bad.push(...got.err); const was = new Map(got.typed), off = got.now.filter(([k, v]) => was.get(k) !== v), strip = (s) => s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 60) || "a drawing";
  if (process.argv.includes("--write") && off.length) {
    let h = html; for (const [k, v] of off) h = h.replace(new RegExp(`(<(\\w+)[^>]*data-live="${k}"[^>]*>)[\\s\\S]*?(</\\2>)`), (_, a, tag, z) => a + v + z);
    fs.writeFileSync(src, h); console.log("typed in", off.length, "values:", off.map((x) => x[0]).join(", ") + ". Run node preview.js and node check.js again.");
  } else for (const [k, v] of off) bad.push(`index.html has "${strip(was.get(k) || "")}" for ${k}, the records say "${strip(v)}" (node check.js --write fixes it)`);
}
return bad;
};
// By itself: in a Chrome of its own, with nothing to install.
const alone = (html) => {
  const chrome = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", page = path.join(__dirname, "check.html"); fs.writeFileSync(page, html(1500));
  const r = spawnSync(chrome, ["--headless=new", "--disable-gpu", "--no-first-run", "--window-size=1280,900", "--virtual-time-budget=6000", "--user-data-dir=" + fs.mkdtempSync(path.join(os.tmpdir(), "chk-")), "--dump-dom", "file://" + page + "#paintbbs"], { encoding: "utf8", maxBuffer: 1 << 28, timeout: 40000 });
  fs.unlinkSync(page); const m = /<pre id="verdict">([\s\S]*?)<\/pre>/.exec(r.stdout || ""); return m && JSON.parse(Buffer.from(m[1], "base64").toString("utf8"));
};
// Or in one that is already running, a third of a second instead of three: LOOK is an address that opens the page it is sent and answers with the verdict.
const lent = async (html) => (await fetch(process.env.LOOK, { method: "POST", body: html(150) })).json();
if (require.main === module) exports.run(process.env.LOOK ? lent : alone).then((bad) => { console.log(bad.length ? "FAILED\n" + bad.join("\n") : "page check passed"); process.exit(bad.length ? 1 : 0); });
