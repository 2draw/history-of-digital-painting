// Makes one folder the same as another. Pictures and fonts, which are most of the bytes, are copied only when their size or time differs;
// anything else is always copied, because the build writes over its own copies.
import fs from "node:fs";
import path from "node:path";
const STILL = /\.(webp|png|jpe?g|woff2)$/;
/** keep: names at the top of `to` that are left alone. only: which files of `from` to take, by name; the rest are removed from `to`. */
export function mirror(from, to, { keep = [], only = () => true } = {}) {
  let n = 0;
  fs.mkdirSync(to, { recursive: true });
  const here = new Map(
    fs
      .readdirSync(from, { withFileTypes: true })
      .filter((e) => e.isDirectory() || only(e.name))
      .map((e) => [e.name, e]),
  );
  for (const e of fs.readdirSync(to, { withFileTypes: true }))
    if (!keep.includes(e.name) && here.get(e.name)?.isDirectory() !== e.isDirectory())
      fs.rmSync(path.join(to, e.name), { recursive: true, force: true });
  for (const [name, e] of here) {
    const a = path.join(from, name),
      b = path.join(to, name);
    if (e.isDirectory()) {
      n += mirror(a, b, { only });
      continue;
    }
    const s = fs.statSync(a),
      t = STILL.test(name) && fs.statSync(b, { throwIfNoEntry: false });
    if (t && t.size === s.size && t.mtimeMs === s.mtimeMs) continue;
    fs.copyFileSync(a, b, fs.constants.COPYFILE_FICLONE);
    if (STILL.test(name)) fs.utimesSync(b, s.atimeMs / 1000, s.mtimeMs / 1000);
    n++;
  }
  return n;
}
