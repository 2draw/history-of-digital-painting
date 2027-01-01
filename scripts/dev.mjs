// The site on this computer, with an Edit button on every page:
//   npm run dev        http://localhost:8080      (PORT=<n> for another number)
// Saving any file rebuilds the site and reloads the page. The Edit button opens the words behind the page: an app's record, an article, or
// Marcello's own words on the front page and About. Save writes them back to their files, with a note that a person wrote them. When the
// site can't be built with the new words, the files stay as they were. Nothing is published. It listens on this computer only.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { execFile } from "node:child_process";

const root = path.resolve(import.meta.dirname, ".."),
  dist = path.join(root, ".cache/dev"),
  PORT = +(process.env.PORT || 8080);
const TYPES = {
  html: "text/html; charset=utf-8",
  css: "text/css",
  js: "text/javascript",
  json: "application/json",
  webp: "image/webp",
  png: "image/png",
  gif: "image/gif",
  jpg: "image/jpeg",
  woff2: "font/woff2",
  wasm: "application/wasm",
  txt: "text/plain; charset=utf-8",
  xml: "text/xml",
};
const read = (f) => fs.readFileSync(path.join(root, f), "utf8"),
  json = (f) => JSON.parse(read(f)),
  text = (v) => JSON.stringify(v, null, 1) + "\n";
const today = () => new Date().toLocaleDateString("en-CA");

// ---- what a page's words are, and where they live ----
const get = (o, at) => at.split(".").reduce((x, k) => x?.[k], o);
/** Every piece of text in a record that a page shows, as paths such as "versions.0.what". */
const pathsOf = (t) =>
  [
    ..."name summary story inspiration yearNote endedNote revivedNote maker price traction".split(" "),
    ...["versions", "reach", "parents"].flatMap((k) => (t[k] || []).flatMap((_, i) => [`${k}.${i}.what`, `${k}.${i}.text`])),
    ...Object.keys(t.features || {}).map((k) => `features.${k}.note`),
  ].filter((p) => typeof get(t, p) === "string" && get(t, p));
/** The words behind an address: [{file, at, was}]. */
export function wordsOf(url) {
  const slug = url.replace(/^\/(wiki\/)?|\.html$|\/$/g, "") || "index";
  const from = (file, paths, o = json(file)) => paths.map((at) => ({ file, at, was: get(o, at) }));
  if (/^[\w.-]+$/.test(slug) && fs.existsSync(path.join(root, `apps/${slug}.json`)))
    return from(`apps/${slug}.json`, pathsOf(json(`apps/${slug}.json`)));
  const md = [
    `articles/${slug}.md`,
    `articles/featureset/${slug.replace(/^feature\//, "")}.md`,
    `articles/makers/${slug.replace(/^maker\//, "")}.md`,
  ].find((f) => /^[\w/.-]+$/.test(f) && !f.includes("..") && fs.existsSync(path.join(root, f)));
  if (md) return [{ file: md, at: "", was: read(md) }];
  if (slug === "changes") return [{ file: "changelog.md", at: "", was: read("changelog.md") }];
  if (slug === "about") return from("data/words.json", ["introduction.0", "introduction.1", "introduction.2", "introduction.3"]);
  if (slug === "index") return from("data/words.json", ["note", "byline"]);
  return [];
}

export class Refused extends Error {}
/** Checks every change, then says what each file becomes: Map(file → text). */
export function apply(changes) {
  const out = new Map(),
    records = new Map(),
    plain = (s) =>
      s
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim();
  if (!Array.isArray(changes) || !changes.length) throw new Refused("There was nothing to save.");
  const note = (was, now) => {
    const l = records.get("data/manual-edits.json") || json("data/manual-edits.json"),
      i = l.findIndex((n) => n.now === was);
    if (i >= 0) l[i] = { now, date: today() };
    else l.push({ now, date: today() });
    records.set("data/manual-edits.json", l);
  };
  for (const { file, at, was, now } of changes) {
    if (![file, at, was, now].every((x) => typeof x === "string")) throw new Refused("That save was not understood.");
    if (
      !/^(apps\/[\w.-]+\.json|articles\/(featureset\/)?[\w.-]+\.md|changelog\.md|data\/words\.json)$/.test(file) ||
      file.includes("..") ||
      !fs.existsSync(path.join(root, file))
    )
      throw new Refused("Nothing editable is called " + file + ".");
    if (!now.trim()) throw new Refused("A text was emptied. Leave some words.");
    if (file.endsWith(".md")) {
      if (read(file) !== was) throw new Refused(file + " changed since this page was loaded. Copy your text, then reload.");
      const s = now.replace(/\r\n/g, "\n").trimEnd() + "\n",
        old = new Set(was.split("\n"));
      if (file !== "changelog.md") for (const l of s.split("\n")) if (l && !old.has(l)) note("", l);
      out.set(file, s);
      continue;
    }
    const o = records.get(file) || json(file),
      up = at.includes(".") ? get(o, at.replace(/\.[^.]*$/, "")) : o,
      k = at.split(".").at(-1);
    if (get(o, at) !== was) throw new Refused(`${file} changed since this page was loaded. Copy your text, then reload.`);
    if (file.startsWith("apps/") && !pathsOf(o).includes(at)) throw new Refused("Nothing editable is called " + at + ".");
    up[k] = now.replace(/\s+/g, " ").trim();
    if (file.startsWith("apps/")) up.manualEdits = { ...up.manualEdits, [k]: today() };
    else note(plain(was), plain(now));
    records.set(file, o);
  }
  for (const [f, o] of records) out.set(f, text(o));
  return out;
}

// ---- building ----
const build = () =>
  new Promise((done) =>
    execFile(
      process.execPath,
      [path.join(root, "site/build.mjs"), dist],
      { cwd: root, maxBuffer: 1 << 26, env: { ...process.env, NO_CARDS: "1" } },
      (e, out, err) => done({ ok: !e, said: (out + err).trim() }),
    ),
  );
let queue = Promise.resolve(),
  turn = Date.now(),
  problem = "",
  quiet = 0;
const rebuild = (why) =>
  (queue = queue.then(async () => {
    const t = performance.now(),
      r = await build();
    problem = r.ok ? "" : r.said;
    turn++;
    console.log(`${why}: ${r.ok ? "built" : "NOT BUILT\n" + r.said} in ${((performance.now() - t) / 1000).toFixed(1)} s`);
    return r;
  }));
async function save(changes) {
  const files = apply(changes),
    old = new Map([...files.keys()].map((f) => [f, read(f)]));
  const write = (m) => {
    quiet = Date.now() + 1500;
    for (const [f, s] of m) fs.writeFileSync(path.join(root, f), s);
  };
  write(files);
  const r = await rebuild("saved " + [...files.keys()].join(", "));
  if (!r.ok) {
    write(old);
    await rebuild("put back");
    throw new Refused("The site can’t be built with that, so nothing was saved: " + r.said.slice(0, 600));
  }
  return { files: [...files.keys()] };
}

// ---- in the page ----
function client(turn) {
  const live = () =>
    fetch("/__dev/turn")
      .then((r) => r.json())
      .then(
        (x) => {
          if (x.turn !== turn && !box.open) location.reload();
        },
        () => {},
      )
      .finally(() => setTimeout(live, 700));
  const box = document.createElement("dialog"),
    go = document.createElement("button"),
    el = (h) => Object.assign(document.createElement("div"), { innerHTML: h }).firstElementChild;
  document.head.append(
    Object.assign(document.createElement("style"), {
      textContent: `#edgo{position:fixed;right:16px;bottom:16px;z-index:99;min-height:44px;padding:0 18px;font:16px/1 system-ui;background:#111;color:#fff;border:2px solid #fff;cursor:pointer}#edbox{width:min(760px,96vw);max-height:92vh;padding:0;font:15px/1.45 system-ui;color:#111;background:#fff;border:2px solid #111}#edbox form{padding:18px;display:grid;gap:14px}#edbox label{display:grid;gap:4px;font-weight:600}#edbox textarea{font:15px/1.5 system-ui;padding:8px;border:1px solid #777;color:#111;background:#fff;field-sizing:content;max-height:60vh;min-height:42px;width:100%;box-sizing:border-box}#edbox .bar{position:sticky;bottom:0;background:#fff;padding:10px 0;display:flex;gap:10px;align-items:center}#edbox button{min-height:44px;padding:0 16px;font:inherit}#edsay{white-space:pre-wrap;color:#a00}`,
    }),
  );
  go.id = "edgo";
  go.textContent = "Edit";
  box.id = "edbox";
  document.body.append(go, box);
  go.onclick = async () => {
    const list = await (await fetch("/__dev/words?at=" + encodeURIComponent(location.pathname))).json();
    const form = el(
        `<form><b></b><div class="bar"><button type="submit">Save</button><button type="button">Close</button><span id="edsay" role="status"></span></div></form>`,
      ),
      bar = form.querySelector(".bar"),
      say = form.querySelector("#edsay");
    form.querySelector("b").textContent = list.length
      ? list[0].file
      : "This page is made from other files, so there is nothing to edit here.";
    const areas = list.map((x) => {
      const l = document.createElement("label"),
        a = document.createElement("textarea");
      l.append(x.at || "Text", a);
      a.value = x.was;
      a.spellcheck = true;
      a.setSelectionRange(0, 0);
      bar.before(l);
      return a;
    });
    const send = async () => {
      const changes = list.flatMap((x, i) => (areas[i].value.trim() === x.was.trim() ? [] : [{ ...x, now: areas[i].value }]));
      if (!changes.length) return box.close();
      say.textContent = "Saving…";
      const r = await (
        await fetch("/__dev/save", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(changes) })
      ).json();
      if (r.error) say.textContent = r.error;
      else location.reload();
    };
    form.onsubmit = (e) => {
      e.preventDefault();
      send();
    };
    bar.children[1].onclick = () => box.close();
    form.onkeydown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        send();
      }
    };
    box.replaceChildren(form);
    box.showModal();
  };
  live();
}
const file = (u) => {
  const f = path.join(dist, decodeURIComponent(u));
  return (
    f.startsWith(dist) && [f, f + ".html", path.join(f, "index.html")].find((x) => fs.statSync(x, { throwIfNoEntry: false })?.isFile())
  );
};

export async function start(port = PORT) {
  const first = await rebuild("start");
  const s = http.createServer(async (q, a) => {
    const u = new URL(q.url, "http://localhost"),
      send = (o, code = 200) => {
        a.writeHead(code, { "content-type": "application/json", "cache-control": "no-store" });
        a.end(JSON.stringify(o));
      };
    // Another site open in this browser must not be able to read or write here.
    if (
      !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(q.headers.host || "") ||
      (q.headers.origin && new URL(q.headers.origin).host !== q.headers.host)
    ) {
      a.writeHead(403);
      return a.end();
    }
    if (u.pathname === "/__dev/turn") return send({ turn });
    if (u.pathname === "/__dev/words") return send(wordsOf(u.searchParams.get("at") || "/"));
    if (u.pathname === "/__dev/save") {
      if (q.method !== "POST" || !/^application\/json/.test(q.headers["content-type"] || "")) return send({ error: "Not a save." }, 400);
      let b = "";
      for await (const x of q) b += x;
      try {
        return send(await save(JSON.parse(b)));
      } catch (e) {
        if (!(e instanceof Refused)) console.error(e);
        return send({ error: e.message });
      }
    }
    // A picture that git leaves out comes from the live site.
    if (!file(u.pathname) && (/^\/icon-\d+\.png$/.test(u.pathname) || u.pathname.slice(1) in json("data/pictures.json"))) {
      a.writeHead(302, { location: "https://history-of-digital.2draw.net" + u.pathname });
      return a.end();
    }
    const f = file(u.pathname) || file("/404.html");
    if (!f) {
      a.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
      return a.end(problem || "Not built yet.");
    }
    let b = fs.readFileSync(f);
    const type = f.split(".").at(-1);
    if (type === "html")
      b = b
        .toString()
        .replace(
          "</body>",
          () =>
            (problem
              ? `<pre style="position:fixed;inset:auto 0 0;z-index:98;margin:0;padding:12px;background:#fff;color:#a00;white-space:pre-wrap;max-height:40vh;overflow:auto">${problem.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</pre>`
              : "") + `<script>(${client})(${turn})</script></body>`,
        );
    a.writeHead(f.endsWith("/404.html") ? 404 : 200, {
      "content-type": TYPES[type] || "application/octet-stream",
      "cache-control": "no-store",
    });
    a.end(b);
  });
  await new Promise((r, no) => s.on("error", no).listen(port, "127.0.0.1", r));
  let soon;
  const watch = ["apps", "articles", "data", "pictures", "site", "changelog.md"].map((d) =>
    fs.watch(path.join(root, d), { recursive: true }, (_, f) => {
      if (!f || /(^|\/)\.|~$/.test(f) || Date.now() < quiet) return;
      clearTimeout(soon);
      soon = setTimeout(() => rebuild(f), 80);
    }),
  );
  return {
    port: s.address().port,
    ok: first.ok,
    stop: () => {
      watch.forEach((w) => w.close());
      s.close();
      s.closeAllConnections();
      return queue;
    },
  };
}
if (import.meta.main) {
  const { port } = await start();
  console.log(`http://localhost:${port}/   (Ctrl-C to stop)`);
}
