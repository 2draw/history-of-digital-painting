// The history site's Worker: sends http addresses to https, tells browsers to remember that for a year (HSTS, the same length
// as 2draw.net), leads the first version's addresses to the page that took their place, and otherwise serves the files in dist/.
const HOST = "history-of-digital.2draw.net";
// Categories whose names changed, or that another one took in.
// Makers with the same apps share a page, and a renamed one keeps its old address.
const MAKER = { claris: "apple", zynga: "omgpop", "2draw-net": "marcello-bastea-forte" };
const CATEGORY = {
  "browser-drawing-tools": "browser-drawing-apps",
  "open-source-tools": "open-source-apps",
  "discontinued-tools": "discontinued-apps",
  "drawing-games-chats-and-communities": "drawing-communities",
  "apps-for-console": "drawing-on-game-consoles",
};
/** Where an old address leads now, or "". */
export const moved = (p) => {
  if (/^\/wiki(\/(index(\.html)?)?)?$/.test(p)) return "/";
  if (p === "/wiki/webpaint") return "/wiki/all"; // taken out: no source we could read
  let m;
  if ((m = /^\/(changes|feedback)\/?$/.exec(p))) return "/wiki/" + m[1];
  if ((m = /^\/tools(?:\/([\w-]*)\/?)?$/.exec(p))) return "/wiki/" + (m[1] || "all");
  if ((m = /^\/wiki\/(?:category\/apps-by|maker)[-/]((?!independent-makers$)[\w-]+)$/.exec(p))) {
    const to = "/wiki/maker/" + (Object.hasOwn(MAKER, m[1]) ? MAKER[m[1]] : m[1]);
    return to === p ? "" : to;
  }
  if ((m = /^\/wiki\/category\/([\w-]+)$/.exec(p))) {
    const to = Object.hasOwn(CATEGORY, m[1]) ? CATEGORY[m[1]] : m[1].replace(/^tools-/, "apps-");
    if (to !== m[1]) return "/wiki/category/" + to;
  }
  return "";
};
export default {
  async fetch(request, env) {
    const url = new URL(request.url),
      to = moved(url.pathname),
      plain = url.protocol === "http:" && url.hostname === HOST;
    if (plain) url.protocol = "https:";
    if (to) url.pathname = to;
    if (plain || to) return Response.redirect(url.href, 301);
    const file = await env.ASSETS.fetch(request),
      r = new Response(file.body, file);
    r.headers.set("Strict-Transport-Security", "max-age=31536000");
    return r;
  },
};
