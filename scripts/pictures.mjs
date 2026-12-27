// The site's pictures. pictures/ mirrors their addresses on the site. Git has only the ones that are ours or openly licensed; the rest belong to
// other people, stay out of git, and are kept in a private Cloudflare R2 bucket.
//   node scripts/pictures.mjs pull     gets the pictures you don't have, from the live site (and the bucket, for whoever may read it)
//   node scripts/pictures.mjs list     after adding, changing, or removing a picture: writes data/pictures.json and PICTURES.md, and tells git
//   node scripts/pictures.mjs push     sends new and changed pictures, saved web pages (captures/), and pictures for posts (social/) to the bucket
//   node scripts/pictures.mjs same     fails when a private picture is new or changed since the last publish
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";

const root = path.resolve(import.meta.dirname, ".."),
  dir = path.join(root, "pictures"),
  LIST = path.join(root, "data/pictures.json");
const BUCKET = "history-of-digital-painting",
  SITE = "https://history-of-digital.2draw.net/";
const PICTURE = /\.(webp|png|gif|jpg)$/;
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, f), "utf8"));
const hash = (b) => createHash("sha256").update(b).digest("hex").slice(0, 16);
const files = (d) =>
  fs.existsSync(d)
    ? fs
        .readdirSync(d, { recursive: true, withFileTypes: true })
        .filter((e) => e.isFile())
        .map((e) => path.relative(d, path.join(e.parentPath, e.name)))
    : [];
const wrangler = (...a) => {
  const own = path.join(os.homedir(), "github/2draw.net/worker/node_modules/.bin/wrangler");
  return execFileSync(process.env.WRANGLER || (fs.existsSync(own) ? own : "wrangler"), ["r2", ...a, "--remote"], {
    cwd: os.tmpdir(),
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 1 << 28,
  });
};

// Our own screenshots that show only our own drawing. Ones with other people's art in them (front pages of sites, sample paintings) stay out of git.
const OURS =
  "allaprima ascii2draw boxysvg drawesome drawpile excalidraw futaba-tegaki harmony letsdrawit litachix magicaldraw magma multidraw paintbbs-neo paintwheel pixiv-sketch queeky quickdraw rapier-watercolor scribbler sketchport skribbl sumopaint svg-edit tldraw webchemy".split(
    " ",
  );
const OURS_ON_2DRAW =
  "chibipaint-desk-editor chibipaint-phone-editor kleki-desk-editor kleki-desk-layers kleki-phone-editor kleki-phone-panel lascaux-desk-editor lascaux-phone-editor lascaux2-desk-editor lascaux2-phone-editor oekakibbs-desk-editor oekakibbs-phone-editor oekakibbs-phone-tools paint95-desk-editor paint95-phone-editor paintbbs-desk-editor paintbbs-phone-editor piskel-desk-editor piskel-phone-editor shipainter-desk-editor shipainter-phone-editor tegaki-desk-editor tegaki-phone-editor tegaki-phone-panel".split(
    " ",
  );
const LICENSE = /^(CC BY(-SA)? \d|CC0|[Pp]ublic domain|MIT|GPL|Apache)/;

/** The pictures that may be in git: {ours, theirs} as rows for PICTURES.md, and files, with their small copies. */
export function open() {
  const ours = [],
    theirs = [],
    out = new Set(),
    cell = (x) => String(x).replace(/\|/g, "\\|");
  const add = (f) => {
    for (const x of [f, "thumbs/" + path.basename(f), "thumbs/map-" + path.basename(f)]) if (fs.existsSync(path.join(dir, x))) out.add(x);
  };
  const free = (s, name) => {
    theirs.push(`| \`${s.file}\` | ${cell(name)} | ${cell(s.by)} | ${cell(s.license)} | [${s.site}](${s.url}) |`);
    add(s.file);
  };
  for (const f of fs.readdirSync(path.join(root, "apps"))) {
    const t = read("apps/" + f);
    for (const s of [t.shot, ...(t.versions || []).map((v) => v.shot)]) {
      if (!s || out.has(s.file)) continue;
      if (s.how === "captured" && OURS.includes(path.basename(s.file, ".webp"))) {
        ours.push(`| \`${s.file}\` | ${cell(t.name)} |`);
        add(s.file);
      } else if (s.how === "free-license" && LICENSE.test(s.license || "")) free(s, t.name);
    }
  }
  for (const s of Object.values(read("articles/sources.json").pictures))
    if (s.how === "free-license" && LICENSE.test(s.license || "")) free(s, s.name);
  for (const n of OURS_ON_2DRAW) {
    ours.push(`| \`shots/${n}.webp\` | on 2draw.net |`);
    add(`shots/${n}.webp`);
  }
  return { ours: ours.sort(), theirs: theirs.sort(), files: out };
}
export const table = ({ ours, theirs }) => `# Pictures

Paths are in \`pictures/\`. \`pictures/thumbs/\` holds smaller copies of the pictures below, under the same terms. The site's other pictures
and all app icons belong to their makers and are not in this repo; their credits are in each record's \`shot\`, \`versions\`, and \`icon\`.

## Openly licensed by their makers

| File | App | By | License | From |
|---|---|---|---|---|
${theirs.join("\n")}

## Our own screenshots

We took these and made the drawings in them. Our part is CC BY 4.0; the programs shown belong to their makers.

| File | App |
|---|---|
${ours.join("\n")}
`;

function list() {
  const all = Object.fromEntries(
    files(dir)
      .filter((f) => PICTURE.test(f))
      .sort()
      .map((f) => [f, hash(fs.readFileSync(path.join(dir, f)))]),
  );
  const gone = Object.keys(read("data/pictures.json")).filter((f) => !(f in all));
  // Without this, listing in a clone that never pulled would forget every private picture.
  if (gone.length && !process.argv.includes("--remove"))
    throw Error(`${gone.length} pictures are missing here, such as ${gone[0]}. Run pull first, or add --remove if they are gone for good.`);
  fs.writeFileSync(LIST, JSON.stringify(all, null, 1) + "\n");
  const o = open();
  fs.writeFileSync(path.join(root, "PICTURES.md"), table(o));
  const git = (...a) => execFileSync("git", ["-C", root, ...a], { encoding: "utf8" });
  const has = git("ls-files", "pictures")
      .split("\n")
      .filter(Boolean)
      .map((f) => f.slice(9)),
    extra = has.filter((f) => !o.files.has(f));
  if (extra.length) git("rm", "-q", "--cached", "--", ...extra.map((f) => "pictures/" + f));
  git("add", "-f", "--", ...[...o.files].map((f) => "pictures/" + f));
  console.log(`${Object.keys(all).length} pictures, ${o.files.size} of them in git`);
}

async function pull() {
  const want = Object.entries(read("data/pictures.json")).filter(([f, h]) => {
      const p = path.join(dir, f);
      return !fs.existsSync(p) || hash(fs.readFileSync(p)) !== h;
    }),
    left = [];
  const save = (f, b) => {
    const p = path.join(dir, f);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, b);
  };
  const queue = [...want];
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      for (let x; (x = queue.shift());) {
        const r = await fetch(SITE + x[0]).catch(() => null),
          b = r?.ok ? Buffer.from(await r.arrayBuffer()) : null;
        if (b && hash(b) === x[1]) save(x[0], b);
        else left.push(x);
      }
    }),
  );
  const missing = [];
  for (const [f, h] of left) {
    try {
      const b = wrangler("object", "get", `${BUCKET}/pictures/${f}`, "--pipe");
      if (hash(b) !== h) throw 0;
      save(f, b);
    } catch {
      missing.push(f);
    }
  }
  console.log(
    `${want.length - missing.length} pictures downloaded` +
      (missing.length ? `; ${missing.length} not found, such as ${missing[0]}. The site still builds without them.` : ""),
  );
}

function push() {
  const local = {};
  for (const [f] of Object.entries(read("data/pictures.json"))) local["pictures/" + f] = path.join(dir, f);
  for (const d of ["captures", "social"])
    for (const f of files(path.join(root, d))) if (!f.startsWith(".")) local[`${d}/${f}`] = path.join(root, d, f);
  // The bucket's own list says what it already has.
  let had = {};
  try {
    had = JSON.parse(wrangler("object", "get", `${BUCKET}/list.json`, "--pipe"));
  } catch (e) {
    if (!/does not exist|not found|404/i.test(String(e.stderr) + e.message)) throw e;
  }
  const now = Object.fromEntries(Object.entries(local).map(([k, f]) => [k, hash(fs.readFileSync(f))])),
    send = Object.keys(now).filter((k) => now[k] !== had[k]);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pictures-")),
    at = (n, v) => {
      const f = path.join(tmp, n);
      fs.writeFileSync(f, JSON.stringify(v));
      return f;
    };
  if (send.length) {
    wrangler(
      "bulk",
      "put",
      BUCKET,
      "--filename",
      at(
        "send.json",
        send.map((key) => ({ key, file: local[key] })),
      ),
      "--concurrency",
      "20",
    );
    wrangler("object", "put", `${BUCKET}/list.json`, "--file", at("list.json", { ...had, ...now }));
  }
  fs.rmSync(tmp, { recursive: true });
  console.log(`${send.length} files sent to the bucket, ${Object.keys(now).length - send.length} were there`);
}

/** GitHub's tests can only get the private pictures that the live site already has. */
function same() {
  const was = JSON.parse(
      execFileSync("git", ["-C", root, "show", "origin/main:data/pictures.json"], { encoding: "utf8", maxBuffer: 1 << 28 }),
    ),
    shared = open().files,
    fresh = Object.entries(read("data/pictures.json")).filter(([f, h]) => was[f] !== h && !shared.has(f));
  if (fresh.length) console.log(`${fresh.length} new private pictures, such as ${fresh[0][0]}`);
  process.exitCode = fresh.length ? 1 : 0;
}

if (import.meta.main)
  await (
    { pull, list, push, same }[process.argv[2]] ||
    (() => {
      console.log("node scripts/pictures.mjs pull | list | push | same");
      process.exitCode = 1;
    })
  )();
