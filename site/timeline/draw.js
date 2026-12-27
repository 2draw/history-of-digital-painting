// Draws the timeline. This is not a module: timeline.mjs puts it in the page's script, after rules.mjs and the list of apps.
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const CATS = {
  web: ["Web apps", "you draw in the browser"],
  canvas: ["Shared canvases", "that people draw on together"],
  game: ["Drawing games", "to play with others"],
  desktop: ["Desktop apps", "that began on a computer"],
  mobile: ["Phone and tablet apps", "that began on one"],
  console: ["Game consoles", "with a way to draw"],
  art: ["Art websites", "to post pictures on, not to draw with"],
};
const ERAS = {
  applet: "Java applets and their boards",
  browser: "Drawing apps in the browser",
  social: "Drawing communities",
  canvas: "Shared canvases",
  game: "Drawing games",
  studio: "Desktop painting",
  vector: "Vector drawing",
  mobile: "iPhone, iPad, and Android",
  console: "Painting and drawing on a console",
  share: "Where people posted their art",
};
const CAT = {
    applet: "web",
    browser: "web",
    social: "web",
    canvas: "canvas",
    game: "game",
    studio: "desktop",
    vector: "desktop",
    mobile: "mobile",
    console: "console",
    share: "art",
  },
  catOf = (t) => CAT[t.era];

const wide = (s, c) => [...s].reduce((n, x) => n + (x.codePointAt(0) > 0x2e80 ? 13.5 : c), 0);
const fit = (name, w, c) => {
  if (wide(name, c) <= w) return name;
  const m = name.match(/^(.+?) \((.+)\)$/);
  let s = m ? (/^[\x20-\x7e]+$/.test(m[1]) ? m[1] : m[2]) : name;
  if (wide(s, c) <= w) return s;
  while (s && wide(s + "…", c) > w) s = s.slice(0, -1);
  return s.trimEnd() + "…";
};

const ca = (t, k) => (t.approx?.includes(k) ? "c.\u00a0" : "") + t[k],
  yr = (t) => ca(t, "year");
const span = (t) => (t.year ? yr(t) + (t.ended ? "–" + ca(t, "ended") : going(t) && t.year < NOW - 1 ? "–present" : "") : "year unknown");

const RKL = {
  code: ["var(--l0)", "", "Built from it: a port, fork, rewrite, or shared engine"],
  idea: ["var(--l1)", "7 4", "Inspired by it, or a remake"],
  people: ["var(--l2)", "", "By the same people"],
};
const best = (t) => (t.reach || []).reduce((m, r) => Math.max(m, /across the whole/.test(r.text) ? 0 : r.n || 0), 0);

const vers = (t, X, x0, ty, xe) => {
  let end = x0 + 5;
  const vw = bars.matches ? 6.7 : 5.6;
  return (t.versions || [])
    .slice()
    .sort((a, b) => a.year - b.year)
    .map((v) => {
      const x = X(v.year + 0.4);
      if (x < x0 + 3 || x > xe + 3) return "";
      const w = wide(v.name, vw),
        a = Math.max(x - w / 2, end),
        ok = a - (x - w / 2) <= w / 2 + 3;
      if (ok) end = a + w + 6;
      return `<line class="vt" x1="${x}" x2="${x}" y1="${ty - 3.5}" y2="${ty + 3.5}"></line>${ok ? `<text class="vn hl" x="${a}" y="${ty + 12}">${esc(v.name)}</text>` : ""}`;
    })
    .join("");
};

const orgN = (l = tools) => {
  const n = {};
  l.forEach((t) => (t.orgs || []).forEach((o) => (n[o] = (n[o] || 0) + 1)));
  return n;
};

function sections(main, node, kin, home) {
  if (group === "type") return [Object.entries(ERAS), home];
  if (group === "") return [[["all", "All tools"]], () => "all"];
  if (group === "decade") {
    const d = (t) => (t.year < 1990 ? "1970s and 1980s" : Math.floor(t.year / 10) * 10 + "s");
    return [[...new Set([...main].sort((a, b) => a.year - b.year).map(d))].map((k) => [k, k]), d];
  }
  if (group === "org") {
    const n = orgN(main),
      last = (t) => (t.orgs || []).filter((o) => n[o] > 1).reduce((a, o) => (!a || n[o] > n[a] ? o : a), ""),
      k = (t) => {
        if (t.ghost) {
          const c = main.find((m) => !m.ghost && (m.parents || []).some((p) => p.name === t.name));
          return c ? k(c) : "~u";
        }
        return last(t) || { company: "~c", people: "~p", community: "~m" }[t.byKind] || "~u";
      },
      c = {};
    main.forEach((t) => (c[k(t)] = (c[k(t)] || 0) + 1));
    return [
      [
        ...Object.keys(c)
          .filter((x) => x[0] !== "~")
          .sort((a, b) => c[b] - c[a] || a.localeCompare(b))
          .map((x) => [x, x]),
        ["~c", "Companies with one tool here"],
        ["~p", "People and small teams"],
        ["~m", "Open communities"],
        ["~u", "Maker not known"],
      ],
      k,
    ];
  }
  const f = new Map(),
    root = (t) => {
      while (f.get(t) !== t) t = f.get(t);
      return t;
    };
  main.forEach((t) => f.set(t, t));
  const links = (t) => (t.parents || []).map(node).filter((p) => p && p !== t),
    deg = new Map();
  main.forEach((t) =>
    links(t).forEach((p) => {
      for (const x of [t, p]) deg.set(x, (deg.get(x) || 0) + 1);
      const a = root(t),
        b = root(p);
      if (a !== b) a.year < b.year || (a.year === b.year && main.indexOf(a) < main.indexOf(b)) ? f.set(b, a) : f.set(a, b);
    }),
  );
  const c = new Map();
  main.forEach((t) => c.set(root(t), (c.get(root(t)) || 0) + 1));
  const big = [...c].filter((x) => x[1] > 2).sort((a, b) => b[1] - a[1]),
    k = (t) => {
      const r = root(t),
        n = c.get(r);
      return n > 2 ? r.id : n > 1 ? "~2" : "~1";
    };
  return [
    [
      ...big.map(([r]) => {
        const m = main.filter((t) => root(t) === r).sort((a, b) => deg.get(b) - deg.get(a) || a.year - b.year);
        return [r.id, m[0].name + ", " + m[1].name + ", and relatives"];
      }),
      ["~2", "Pairs"],
      ["~1", "No documented ancestor or successor"],
    ],
    k,
  ];
}
const HT = (t) => {
  const b = t.ghost ? 0 : best(t),
    v = t.ghost || t.era === "share" ? 0 : t.signals?.wiki || 0;
  return Math.max(
    b >= 1e8 ? 34 : b >= 1e7 ? 28 : b >= 1e6 ? 23 : b >= 1e5 ? 19 : 16,
    v >= 6e5 ? 34 : v >= 2e5 ? 28 : v >= 6e4 ? 23 : v >= 2e4 ? 19 : 16,
  );
};
const picked = () => tools.filter((t) => t.year && inView(t));
// The tools on show, sorted into the chosen grouping. The wide map and the phone timeline both draw from this.
function grouped(all) {
  const vis = (id) => {
    const t = by(id);
    return t && all.includes(t) ? t : null;
  };
  // Ancestors that have no record of their own but a known year are drawn as an outline.
  const ghosts = [];
  for (const t of all)
    for (const p of t.parents || [])
      if (!by(p.id) && p.name && p.year && !ghosts.some((g) => g.name === p.name))
        ghosts.push({ id: "~" + p.name, name: p.name, year: +p.year, era: t.era, ghost: 1 });
  const main = [...all, ...ghosts];
  // A tool built on an older one, or by the same people, is drawn in that one's section, next to it.
  const node = (p) => vis(p.id) || main.find((m) => m.ghost && m.name === p.name),
    kin = (t) =>
      (t.parents || [])
        .filter((p) => !/inspired|engine|uses code|same maker/.test(p.rel || ""))
        .map(node)
        .filter((p) => p && p !== t && p.year <= t.year),
    home = (t, n = 0) => {
      const k = n < 9 && kin(t).find((p) => catOf(p) === catOf(t));
      return k ? home(k, n + 1) : t.era;
    },
    [SEC, sec] = sections(main, node, kin, home);
  return { vis, main, node, kin, SEC, sec };
}

const small = (f) => "/thumbs/" + f.split("/").pop(),
  mini = (f) => "/thumbs/map-" + f.split("/").pop();

function tidy(f, ls) {
  const cost = (o) => {
    const at = new Map(o.map((v, i) => [v, i]));
    let s = 0;
    for (const [a, b] of ls) {
      const d = at.get(b) - at.get(a);
      s += d > 0 ? d : -d * 1.2 + 0.5;
    }
    return s;
  };
  let best = cost(f);
  for (let n = 0, go = true; go && n < 12; n++) {
    go = false;
    for (const v of f.slice()) {
      const rest = f.filter((x) => x !== v);
      let bo = null;
      for (let i = 0; i <= rest.length; i++) {
        const o = [...rest.slice(0, i), v, ...rest.slice(i)],
          c = cost(o);
        if (c < best - 1e-6) {
          best = c;
          bo = o;
        }
      }
      if (bo) {
        f = bo;
        go = true;
      }
    }
  }
  return f;
}
function map() {
  const s = $("map"),
    box = $("mapbox"),
    full = box.clientWidth;
  if (!full || !tools.length) return;
  const icons = pic === "icon",
    W = Math.max(full, box.least ?? (icons && full < 700 ? 720 : 1080)),
    TOP = 36,
    PAD = 16,
    E = W - PAD;
  // With icons, a tool that has none shows a square cut from its screenshot.
  const pc = (t) => (t.ghost || (icons && iconFile(t.id)) ? null : shotOf(t)),
    IC = (t) => HT(t) + (t.ghost ? 0 : 4),
    TH = (t) => (icons || !pc(t) ? (icons ? IC(t) : HT(t)) : Math.round(HT(t) * 1.15 + 10)),
    TW = (t) => (icons || !pc(t) ? TH(t) : Math.round(TH(t) * 1.5));
  const LO = 4,
    AP = (t) => (!t.ghost && t.approx?.includes("year") ? 10 : 0),
    fs = (t) => (HT(t) >= 28 ? 14 : HT(t) >= 23 ? 13 : 12),
    lw = (n, t) => wide(n, (t ? fs(t) : 12) * 0.56),
    nm = (t) => (lw(t.name, t) > 165 ? fit(t.name, 164, fs(t) * 0.56) : t.name);
  const all = picked();
  if (!all.length) {
    s.innerHTML = '<text class="ax" x="16" y="40">No tools match these filters.</text>';
    s.setAttribute("viewBox", `0 0 ${W} 70`);
    s.setAttribute("width", W);
    s.setAttribute("height", 70);
    return;
  }
  const { vis, main, node, kin, SEC, sec } = grouped(all),
    slim = box.least == null && full < 700;
  const y0 = Math.min(...main.map((t) => t.year)),
    y1 = NOW - 1,
    cnt = {};
  main.forEach((t) => (cnt[t.year] = (cnt[t.year] || 0) + 1));
  const step1 = (t, n = 0) =>
      n > 4
        ? 0
        : Math.max(
            0,
            ...(t.parents || [])
              .map((p) => vis(p.id))
              .filter((p) => p && p.year === t.year)
              .map((p) => 1 + step1(p, n + 1)),
          ),
    need = (t) => TW(t) + 8 + AP(t) + lw(nm(t), t) + step1(t) * 22 + 10;
  // The last year is as wide as its longest name, or a few of them side by side when it is crowded; the others share the rest, busy years getting more.
  const last = main.filter((t) => t.year === y1),
    L1 = Math.max(60, ...last.map(need)),
    LK = Math.max(1, Math.min(Math.floor((E * (y0 < y1 ? 0.42 : 0.95)) / L1), Math.ceil(last.length / 8))),
    LW = L1 * LK,
    wt = (y) => 0.34 + Math.min(cnt[y] || 0, 7) * 0.3;
  let sum = 0;
  const at = {};
  for (let y = y0; y <= y1; y++) {
    at[y] = sum;
    if (y < y1) sum += wt(y);
  }
  const X0 = PAD + 12,
    SX = Math.min(E - LW - X0, ...main.filter((t) => t.year < y1 && at[t.year]).map((t) => (E - X0 - need(t)) / (at[t.year] / sum)));
  const X = (v) => {
      const y = Math.max(y0, Math.min(Math.floor(v), y1)),
        f = Math.min(v - y, 1),
        a = X0 + (at[y] / (sum || 1)) * SX;
      return a + f * ((y === y1 ? E : X0 + (at[y + 1] / (sum || 1)) * SX) - a);
    },
    col = {},
    PX = (t) => X(t.year) + (t.ghost ? 0 : step1(t) * 22) + (col[t.id] || 0) * L1,
    // In a crowded last year a tool's line stops where the next column begins, so the columns share lanes.
    END = (t) => (LK > 1 && t.year === y1 && !t.ghost && (col[t.id] || 0) < LK - 1 ? X(y1) + ((col[t.id] || 0) + 1) * L1 - 14 : E);
  // A tool with no link here and no versions to mark needs no line, so many of them share a row.
  const tied = new Set(
      main.flatMap((t) =>
        (t.parents || [])
          .map(node)
          .filter((p) => p && p !== t && sec(p) === sec(t))
          .flatMap((p) => [p.id, t.id]),
      ),
    ),
    lined = (t) => kept(t) && (openSite(t) || tied.has(t.id) || (t.versions || []).length > 1);
  // A line runs to the edge only while its tool is clearly still being updated. Otherwise it stops at the end, or fades out after the last known release.
  const TAIL = 18,
    LX = (t) => {
      const l = life(t),
        x0 = PX(t) + TW(t);
      if (!lined(t)) return x0;
      const a = going(t) ? END(t) : t.ended ? X(l[2]) : t.lastRelease ? X(l[1]) : x0;
      return Math.min(Math.max(a, x0 + (t.lastRelease || t.ended ? 8 : 0)), END(t));
    },
    STOP = (t) => (!lined(t) || going(t) || t.ended ? LX(t) : Math.min(LX(t) + TAIL, END(t)));
  // Every fifth year is named, and a crowded last year instead of a fifth one right beside it.
  const tick = (v) => (LK > 1 && v === y1) || (v % 5 === 0 && !(LK > 1 && v < y1 && X(y1) - X(v) < 40));
  const pos = {},
    par = (t) => (t.parents || []).map((p) => pos[p.id] || pos["~" + p.name]).filter(Boolean);
  let first = 0,
    out = "",
    y = TOP,
    g = "",
    ms = "",
    bars = "",
    lastCat = "";
  const mk = [];
  events
    .filter((e) => e.mark && e.year >= y0)
    .sort((a, b) => a.year - b.year)
    .forEach((e) => {
      const xx = X(e.year + 0.4),
        w = wide(e.title, 6.9) + 14,
        flip = xx + w > E,
        a = flip ? xx - w : xx - 4,
        b = flip ? xx + 4 : xx + w;
      let k = mk.findIndex((r) => r.every(([p, q]) => b <= p || a >= q));
      if (k < 0) k = mk.push([]) - 1;
      mk[k].push([a, b]);
      const my = TOP + 10 + k * 17;
      ms += `<line x1="${xx}" x2="${xx}" y1="${my - 9}" y2="${my + 3}" stroke="var(--mute)" stroke-width="2"></line><text class="ax hl" x="${xx + (flip ? -6 : 6)}" y="${my}" text-anchor="${flip ? "end" : "start"}">${esc(e.title)}</text>`;
    });
  y += mk.length * 17 + 4;
  for (const [era, title] of SEC) {
    const rows = main
      .filter((t) => sec(t) === era)
      .sort((a, b) => a.year - b.year || step1(a) - step1(b) || best(b) - best(a) || a.name.localeCompare(b.name));
    if (!rows.length) continue;
    // A crowded last year fills its columns in turn; one made from another of that year stays in its column.
    let n = 0;
    if (LK > 1)
      rows
        .filter((t) => t.year === y1 && !t.ghost)
        .forEach((t) => {
          const p = (t.parents || []).find((p) => col[p.id] != null);
          col[t.id] = p ? col[p.id] : n++ % LK;
        });
    // Every tool has a lane of its own: its line leaves the icon and nothing is drawn on it. A lane is used again only after a tool has ended.
    const sp = rows.map((t) => {
      const a = PX(t),
        nx = a + TW(t) + (t.ghost ? 6 : 8) + AP(t) + lw(nm(t), t) + 9;
      return [a - 9, Math.max(nx, t.ghost ? 0 : lined(t) ? STOP(t) + (going(t) ? (END(t) < E ? 0 : 9) : 12) : 0), nx];
    });
    // Linked tools sit together, each family in the order that keeps its links short; the rest fill the gaps. Those with a line go by how widely used they were: by year they made a long staircase.
    const N = rows.length,
      near = rows.map(() => []),
      links = [];
    rows.forEach((t, i) =>
      (t.parents || []).map(node).forEach((p) => {
        const j = p ? rows.indexOf(p) : -1;
        if (j >= 0 && j !== i && !links.some((l) => l[0] === j && l[1] === i)) {
          links.push([j, i]);
          near[i].push(j);
          near[j].push(i);
        }
      }),
    );
    const seen = new Set(),
      fams = [],
      alone = [];
    rows.forEach((t, i) => {
      if (seen.has(i)) return;
      if (!near[i].length) {
        alone.push(i);
        return;
      }
      const f = [],
        walk = (k) => {
          if (seen.has(k)) return;
          seen.add(k);
          f.push(k);
          near[k]
            .slice()
            .sort((a, b) => near[a].length - near[b].length || b - a)
            .forEach(walk);
        };
      walk(i);
      fams.push(
        tidy(
          f,
          links.filter((l) => f.includes(l[0])),
        ),
      );
    });
    const R = [],
      row = [],
      cor = [],
      hold = [],
      ups = rows.map((t, i) => links.filter((l) => l[1] === i).map((l) => l[0]));
    const free = (k, i) =>
        !(hold[k] || []).some(([a, b]) => a < sp[i][1] && b > sp[i][0] + 9) &&
        R[k].every((j) => sp[j][1] <= sp[i][0] || sp[i][1] <= sp[j][0]),
      clear = (k, i) => !cor.some(([x, a, b]) => k > a && k < b && x > sp[i][0] && x < sp[i][2]);
    const place = (i, k) => {
      if (k < 0) k = R.push([]) - 1;
      R[k].push(i);
      row[i] = k;
      for (const [a, b] of links)
        if ((a === i || b === i) && row[a] != null && row[b] != null)
          row[a] === row[b]
            ? (hold[k] ??= []).push([sp[a][1], sp[b][0]])
            : cor.push([sp[b][0], Math.min(row[a], row[b]), Math.max(row[a], row[b])]);
    };
    fams.forEach((f) => {
      const from = R.length;
      f.forEach((i) => {
        const p = ups[i].map((j) => row[j]).find((k) => k != null && free(k, i) && clear(k, i)),
          q = R.length - 1;
        place(i, p ?? (q >= from && free(q, i) && clear(q, i) ? q : -1));
      });
    });
    alone
      .sort((a, b) => lined(rows[b]) - lined(rows[a]) || (lined(rows[a]) ? best(rows[b]) - best(rows[a]) : 0) || a - b)
      .forEach((i) =>
        place(
          i,
          R.findIndex((r, k) => free(k, i) && clear(k, i)),
        ),
      );
    const tx = slim ? Math.max(PAD - 6, Math.min(...rows.map(PX), W - wide(title, 9.6) - 20) - 2) : PAD - 6;
    if (!first) first = tx;
    if (group === "type" && CAT[era] !== lastCat) {
      const c = (lastCat = CAT[era]),
        n = main.filter((t) => !t.ghost && CAT[sec(t)] === c).length,
        tw = wide(CATS[c][0], 11.6);
      y += y > TOP + 60 ? 14 : 4;
      out += `<rect x="0" y="${y}" width="${W}" height="34" fill="var(--lav)"></rect><text class="ch" x="${tx}" y="${y + 25}">${CATS[c][0]}</text><text class="cs" x="${tx + tw + 12}" y="${y + 23}">${n} ${CATS[c][1]}</text>`;
      y += 42;
    }
    if (group !== "type" || title !== CATS[CAT[era]]?.[0]) out += `<text class="eh hl" x="${tx}" y="${y + 22}">${esc(title)}</text>`;
    if (y > TOP + 60)
      for (let yr = y0, ly = -99; yr <= y1; yr++)
        if (tick(yr) && X(yr) - ly > 34 && (X(yr) > tx + wide(title, 9.6) + 30 || X(yr) < tx - 20) && (ly = X(yr)))
          g += `<text class="ax hl" x="${X(yr)}" y="${y + 22}" text-anchor="middle">${yr}</text>`;
    y += 32;
    // The line leaves a little below the icon's middle; the name sits on it, and the names of versions hang under it.
    R.forEach((r) => {
      const up = Math.max(...r.map((i) => Math.max(TH(rows[i]) / 2 + LO, fs(rows[i]) + 3))),
        dn = Math.max(...r.map((i) => Math.max(TH(rows[i]) / 2 - LO, rows[i].versions?.length ? 13 : 4)));
      y += up;
      r.forEach((i) => {
        pos[rows[i].id] = [PX(rows[i]), y - LO, TW(rows[i]), y];
      });
      y += dn + 2;
    });
    y += 6;
  }
  const B = y + 6;
  let lx = -99;
  for (let yr = y0; yr <= y1; yr++) {
    const xx = X(yr),
      big = tick(yr);
    if (big) g += `<line class="yl" x1="${xx}" x2="${xx}" y1="26" y2="${B}" stroke="var(--line)"></line>`;
    const near =
      !big &&
      [1, 2, 3, 4].some((k) => [yr - k, yr + k].some((q) => q >= y0 && q <= y1 && tick(q) && Math.abs(X(q) - xx) < (xx < 30 ? 56 : 36)));
    if (!near && (big || yr === y0 || yr === y1 || (cnt[yr] || 0) > 4) && xx - lx > 34) {
      g += `<text class="ax" x="${xx}" y="18" text-anchor="${xx < 30 ? "start" : "middle"}">${yr}</text>`;
      lx = xx;
    }
  }
  // A link to a tool in another section shows only while one of the two is pointed at: drawn always, those ran through everything.
  // Branches: off the ancestor's bar just before the new tool starts, or from the bar's end when it stopped earlier.
  // A dot is where a link leaves its ancestor's line; where it only passes another tool's line it hops over it. It keeps clear of other tools' icons and names.
  const lane = {},
    boxes = main.map((t) => {
      const [x, py, w, ty] = pos[t.id],
        e = x + w + (t.ghost ? 6 : 8) + AP(t) + lw(nm(t), t);
      return [t.id, x - 3, t.ghost ? e : x + w + 3, py - TH(t) / 2 - 2, py + TH(t) / 2 + 2, e, ty - fs(t) - 3, ty];
    }),
    lives = main
      .filter((t) => !t.ghost && lined(t))
      .map((t) => {
        const p = pos[t.id];
        return [t.id, p[3], p[0] + p[2], STOP(t)];
      }),
    used = [];
  // The outline of an ancestor with no page here; its links start at its edge.
  const gh = new Map(main.filter((t) => t.ghost).map((t) => [t.id, t])),
    GW = (k) => {
      const t = gh.get(k) || by(k);
      return t ? TW(t) + (t.ghost ? 6 : 10) + AP(t) + lw(nm(t), t) : 0;
    };
  let ln = "";
  for (const t of all)
    for (const p of t.parents || []) {
      const pk = p.id && pos[p.id] ? p.id : "~" + p.name,
        a = pos[pk],
        b = pos[t.id];
      if (!a || !b || a === b) continue;
      const pt = by(p.id),
        bare = !pt || !lined(pt),
        pe = bare ? a[0] + GW(pk) : LX(pt),
        ex = b[0] - 5,
        n = (lane[t.id] = (lane[t.id] || 0) + 1),
        b0 = Math.max(ex - 6 - n * 5, PAD - 8),
        kd = RK(p.rel),
        up = b0 <= pe,
        dn = b[1] > (bare ? a[1] : a[3]) ? 1 : -1,
        sy = bare ? a[1] + (up ? dn * (TH(gh.get(pk) || pt) / 2 + 1) : 0) : a[3],
        far = pt && sec(pt) !== sec(t),
        y1 = Math.min(sy, b[1]),
        y2 = Math.max(sy, b[1]);
      const hits = (x) =>
        boxes.reduce(
          (s, [id, l, r, u, d, e, nu, nd]) =>
            id === pk || id === t.id
              ? s
              : s +
                ((x > l && x < r && d > y1 && u < y2) || (b[1] > u && b[1] < d && l < ex && r > x) ? 6 : 0) +
                (x > r && x < e && nd > y1 && nu < y2 ? 2 : 0),
          0,
        ) + used.reduce((s, [q, u, d]) => s + (Math.abs(q - x) < 5 && u < y2 && d > y1 ? 3 : 0), 0);
      let bx = b0;
      if (!far && b0 <= pe) {
        let m = hits(b0);
        for (let x = b0 - 3; m > 0 && x > Math.max(b0 - 420, a[0] + (bare ? 8 : a[2] + 8)); x -= 3) {
          const k = hits(x) + (b0 - x) * 0.012;
          if (k < m) {
            m = k;
            bx = x;
          }
        }
        used.push([bx, y1, y2]);
      }
      const late = up && bx < a[0] - 3,
        sx = up ? bx : pe,
        r = Math.min(8, Math.abs(b[1] - sy) / 2),
        on = !bare && sx > a[0] + a[2];
      const hop = up
        ? lives
            .filter(([id, y, l, e]) => id !== pk && id !== t.id && bx > l + 1 && bx < e - 1 && y > y1 + 5 && y < y2 - r - 4)
            .map((l) => l[1])
            .sort((p, q) => (p - q) * dn)
            .map((y) => `V${y - dn * 4}a4 4 0 0 ${dn > 0 ? 1 : 0} 0 ${dn * 8}`)
            .join("")
        : "";
      const d = up
          ? `${late ? `M${a[0] - 3} ${a[1]}H${bx}` : `M${bx} ${sy}`}${hop}V${b[1] - dn * r}Q${bx} ${b[1]} ${bx + Math.min(r, ex - bx)} ${b[1]}H${ex}`
          : `M${sx} ${sy}C${sx + (ex - sx) * 0.45} ${sy} ${ex - (ex - sx) * 0.45} ${b[1]} ${ex} ${b[1]}`,
        at = `data-a="${esc(pk)}" data-b="${esc(t.id)}"`,
        cl = `lk2${far ? " far" : ""}`;
      // The curve from a tool that had ended breaks the lines it passes.
      if (!up) ln += `<path class="${cl}" ${at} style="stroke-width:7" stroke="var(--panel)" d="${d}"></path>`;
      ln +=
        `<path class="${cl}" ${at} stroke="${RKL[kd][0]}" stroke-dasharray="${RKL[kd][1]}" marker-end="url(#ah-${kd})" d="${d}"></path>` +
        (on
          ? `<circle class="${cl} lkd" ${at} cx="${up ? bx : sx}" cy="${sy}" r="3" style="fill:${RKL[kd][0]};stroke:none"></circle>`
          : "");
    }
  for (const t of main) {
    const [px, py, w0, ty] = pos[t.id],
      H = TH(t),
      sh = pc(t),
      ic = t.ghost ? "" : iconFile(t.id),
      z = H;
    if (!t.ghost) {
      const x0 = px + w0,
        x1 = LX(t),
        x2 = STOP(t);
      bars += `<g class="nb ln2" data-n="${esc(t.id)}" data-tool="${esc(t.id)}">${x1 > x0 ? `<path class="lf" d="M${x0} ${ty}H${x1}"></path>` : ""}${x2 > x1 ? `<line class="st" x1="${x1}" x2="${x2}" y1="${ty}" y2="${ty}"></line>` : ""}${t.ended && x1 > x0 ? `<circle${t.approx?.includes("ended") ? ' class="ap"' : ""} cx="${x1}" cy="${ty}" r="3.5"></circle>` : ""}${t.approx?.includes("year") ? `<circle class="ap" cx="${x0 + 7}" cy="${lined(t) ? ty : py}" r="3.5"></circle>` : ""}${vers(t, X, x0, ty, x2)}<line class="hz" x1="${x0}" x2="${x2 + 4}" y1="${ty}" y2="${ty}"></line></g>`;
    }
    out += `<g class="nd2${t.ghost ? " gone" : ""}"${t.ghost ? "" : ` tabindex="0" role="button" data-tool="${esc(t.id)}" aria-label="${esc(t.name + ", " + span(t))}"`} data-n="${esc(t.id)}">${t.ghost ? `<rect class="gh" style="fill:var(--panel)" x="${px}" y="${py - H / 2}" width="${H + 6 + lw(nm(t), t)}" height="${H}"></rect><rect class="ge" x="${px + 1}" y="${py - H / 2 + 1}" width="${H - 2}" height="${H - 2}" rx="3"></rect>` : ""}<rect class="hit" x="${px - 2}" y="${py - H / 2 - 1}" width="${w0 + 9 + AP(t) + lw(nm(t), t)}" height="${H + 2}"></rect>${sh ? `<rect x="${px}" y="${py - H / 2}" width="${w0}" height="${H}" fill="var(--key)"></rect><image data-src="${esc(mini(sh[0]))}" x="${px}" y="${py - H / 2}" width="${w0}" height="${H}" preserveAspectRatio="xMidYMid slice"></image><rect class="fr" x="${px}" y="${py - H / 2}" width="${w0}" height="${H}"></rect>` : ic ? `<image href="${ic}" x="${px}" y="${py - z / 2}" width="${z}" height="${z}" style="clip-path:inset(0 round 3px)"></image>` : t.ghost ? "" : `<rect x="${px}" y="${py - z / 2}" width="${z}" height="${z}" rx="3" fill="var(--key)"></rect><text x="${px + z / 2}" y="${py + z * 0.27}" text-anchor="middle" style="font-size:${Math.max(12, z * 0.74)}px">${esc(t.name[0])}</text>`}<text class="hl" x="${px + w0 + 5 + AP(t)}" y="${t.ghost || !lined(t) ? py + fs(t) * 0.36 : ty - 5}" style="font-size:${fs(t)}px"${t.oekaki ? ' font-weight="700"' : ""}>${esc(nm(t))}</text></g>`;
  }
  s.setAttribute("viewBox", `0 0 ${W} ${B}`);
  s.setAttribute("width", W);
  s.setAttribute("height", B);
  if (s.dataset.at !== group + cat) {
    s.dataset.at = group + cat;
    if (slim) requestAnimationFrame(() => (box.scrollLeft = first - 10));
  }
  stay();
  s.innerHTML =
    `<defs>${Object.entries(RKL)
      .map(
        ([k, v]) =>
          `<marker id="ah-${k}" viewBox="0 0 8 8" refX="5" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L8 4L0 8Z" fill="${v[0]}"></path></marker>`,
      )
      .join("")}</defs>` +
    g +
    ms +
    bars +
    ln +
    out;
  if (near) mapPics();
  else nearMap.observe(box);
  const lg = (c, b) => `<svg width="38" height="12" class="${c}">${b}</svg>`,
    ll = (c, x = 37) => `<line class="${c}" x1="1" x2="${x}" y1="6" y2="6"></line>`;
  $("maplg").innerHTML =
    `<span><b>Bold</b> for oekaki apps and their descendants</span><span>${lg("ln2", ll("lf"))}Updates up to today, or a site that is still open</span><span>${lg("ln2", ll("lf", 22) + '<line class="st" x1="22" x2="37" y1="6" y2="6"></line>')}Updates, up to the last known one</span><span>${lg("ln2", ll("lf", 32) + '<circle cx="32" cy="6" r="3.5"></circle>')}Updates, then the end</span><span>No line: no links or versions to show</span><span>${lg("ln2", ll("lf", 32) + '<circle class="ap" cx="32" cy="6" r="3.5"></circle>')}Year uncertain</span>` +
    `<span>${lg("ln2", '<line class="lf" x1="1" x2="38" y1="9" y2="9"></line><line class="lf" x1="19" x2="19" y1="4" y2="12"></line>')}Major version</span><span><svg width="40" height="16"><rect x="12" y="1" width="14" height="14" rx="3" fill="none" stroke="var(--mute)" stroke-dasharray="2.5 2.5"></rect></svg>Empty icon and gray name: an older influence that isn’t covered here</span>` +
    Object.values(RKL)
      .map(
        (v) =>
          `<span><svg width="38" height="12"><line x1="1" x2="37" y1="6" y2="6" stroke="${v[0]}" stroke-width="3" stroke-dasharray="${v[1]}"></line></svg>${v[2]}</span>`,
      )
      .join("") +
    `<span class="mo2">Point at a tool for its picture and its links to other sections</span>`;
}
