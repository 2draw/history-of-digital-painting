// Turns the articles into the plain text that is searched. It is an ordinary text file, so the browser unpacks it as it arrives.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"' };
const plain = (h) =>
  h
    .replace(/<!--tree-->[\s\S]*?<!--\/tree-->/g, "")
    .replace(/<ol class="refs"[\s\S]*?<\/ol>/g, "")
    .replace(/<nav[\s\S]*?<\/nav>/g, "")
    .replace(/<h2 id="(references|see-also)"[^>]*>[^<]*<\/h2>/g, "")
    .replace(/<ul class="see"[\s\S]*?<\/ul>/g, "")
    .replace(/<sup[\s\S]*?<\/sup>/g, "")
    .replace(/<p class="bt">[\s\S]*?<\/p>/g, "")
    .replace(/<h2[^>]*>/g, "\n\x01")
    .replace(/<\/a>(?= *(<i>[^<]*<\/i>)? *<small)/g, "</a>: ")
    .replace(/<\/th>/g, ": ")
    .replace(/<\/td>\s*<td/g, "</td> <td")
    .replace(/<(br|\/p|\/li|\/h\d|\/tr|\/dt|\/figcaption)[^>]*>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&(amp|lt|gt|quot);/g, (m, k) => ENT[k])
    .replace(/&#(\d+);/g, (m, k) => String.fromCodePoint(k))
    .replace(/[\u2060\u200b]/g, "")
    .replace(/[ \t\u00a0]+/g, " ")
    .replace(/ ([,.;:])/g, "$1")
    .replace(/ ?\n\s*/g, "\n")
    .trim();
export function pack(docs, dir) {
  const text = Buffer.from(docs.map(([title, h]) => title + "\n" + plain(h)).join("\0"));
  if (text.length >= 1 << 20) throw new Error("the text no longer fits in the search");
  // The name changes with the words, so a browser can keep the file for good.
  const name = createHash("sha1").update(text).digest("hex").slice(0, 10) + ".txt";
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), text);
  return { name, text: text.length };
}
