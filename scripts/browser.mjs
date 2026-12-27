// The hidden browsers the build and the tests share. Chrome is the one installed on this machine (CHROME=<path> for another); Safari's
// engine is Playwright's WebKit. playwright-core is the one installed here, or in the folder that PW names, or the one a clone of 2draw.net beside this one has. Nothing is ever installed.
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import fs from "node:fs";
const PW =
    process.env.PW ||
    [
      path.join(import.meta.dirname, "../node_modules/playwright-core"),
      path.join(os.homedir(), "github/2draw.net/worker/node_modules/playwright-core"),
    ].find((d) => fs.existsSync(d)),
  open = new Map();
let pw;
export const ready = !!PW;
/** A running browser, started at its first use and kept until closeAll(): "chrome" or "safari". */
export const browser = (which = "chrome") => {
  if (!PW) throw Error("playwright-core is not installed: npm install --no-save playwright-core");
  pw ??= createRequire(path.join(PW, "x.js"))("playwright-core");
  if (!open.has(which)) {
    const b =
      which === "safari"
        ? pw.webkit.launch({ headless: true })
        : pw.chromium.launch({ headless: true, ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" }) });
    open.set(which, b);
    b.then(
      (x) => x.on("disconnected", () => open.get(which) === b && open.delete(which)),
      () => open.delete(which),
    );
  }
  return open.get(which);
};
export const closeAll = async () => {
  const l = [...open.values()];
  open.clear();
  pages.clear();
  await Promise.all(
    l.map((b) =>
      b.then(
        (x) => x.close(),
        () => {},
      ),
    ),
  );
};
const pages = new Map();
/** A page of this width that stays open between uses: a new one takes up to a second on a busy machine. */
export const warmPage = async (width, height = 900) => {
  let p = pages.get(width);
  if (p && !p.isClosed()) return p;
  const c = await (await browser("chrome")).newContext({ viewport: { width, height } });
  p = await c.newPage();
  pages.set(width, p);
  return p;
};
