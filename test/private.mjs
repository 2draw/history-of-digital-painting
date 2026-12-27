// What may be in this public repo: no private address, path, or key, and no picture that isn't ours or openly licensed.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { open, table } from "../scripts/pictures.mjs";
const NO = [
  /@cello(?=soft)/i,
  /\/User[s]\/\w+/,
  /\/private\/tm[p]/,
  /BEGIN [A-Z ]*PRIVAT[E]/,
  /\b(AKIA[0-9A-Z]{16}|gh[pousr]_\w{20}|github_pa[t]_|sk-an[t]-)/,
  /claude\.ai\/artifac[t]/,
];
export default [
  {
    name: "private",
    quick: true,
    run({ ok, root, reads }) {
      reads("PICTURES.md");
      const files = execFileSync("git", ["-C", root, "ls-files", "-co", "--exclude-standard"], { encoding: "utf8" })
          .split("\n")
          .filter((f) => f && fs.existsSync(path.join(root, f))),
        isPicture = (f) => /\.(webp|png|jpe?g|gif|svg)$/.test(f),
        may = open(),
        bad = [];
      for (const f of files)
        if (!isPicture(f) && !/\.woff2$/.test(f)) {
          const x = fs.readFileSync(path.join(root, f), "latin1");
          for (const re of NO) if (re.test(x)) bad.push(`${f} has ${re}`);
        }
      ok("there are files", files.length > 300, files.length);
      ok("nothing private", !bad.length, bad);
      const inGit = files.filter(isPicture).map((f) => f.replace(/^pictures\//, "")),
        other = inGit.filter((f) => !may.files.has(f)),
        left = [...may.files].filter((f) => !inGit.includes(f));
      ok("only pictures that may be here", inGit.length > 100 && !other.length, other);
      ok("and all of those", !left.length, left);
      ok(
        "PICTURES.md is up to date (node scripts/pictures.mjs list)",
        fs.readFileSync(path.join(root, "PICTURES.md"), "utf8") === table(may),
      );
    },
  },
];
