// The diagrams in the articles, drawn from the same steps the text describes, so what they show is what the method really makes.
// An article places one with a line like: @draw line | What the caption says.
const r = (n) => +n.toFixed(1),
  at = (pts) => pts.map(([x, y]) => `${r(x)} ${r(y)}`).join("L"),
  svg = (w, h, alt, body) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${alt}">${body}</svg>`;
// A pen's path with a pressure for each point: t runs from 0 to 1.
const pen = (x0, y0, w, a) => (t) => ({
  x: x0 + w * t,
  y: y0 - a * Math.sin(t * Math.PI * 2),
  p: Math.sin(Math.PI * Math.min(1, t * 1.02 + 0.02)) ** 0.7,
});
const normal = (f, t) => {
  const a = f(Math.max(0, t - 0.002)),
    b = f(Math.min(1, t + 0.002)),
    l = Math.hypot(b.x - a.x, b.y - a.y);
  return [-(b.y - a.y) / l, (b.x - a.x) / l];
};
const steps = (f, gap) => {
  const out = [];
  let last,
    d = gap;
  for (let i = 0; i <= 4000; i++) {
    const q = f(i / 4000);
    if (last) d += Math.hypot(q.x - last.x, q.y - last.y);
    last = q;
    if (d >= gap) {
      out.push(q);
      d = 0;
    }
  }
  return out;
};
export const DRAW = {
  // Bresenham's algorithm itself picks the squares.
  line: () => {
    const c = 20,
      W = 17,
      H = 8,
      [x0, y0, x1, y1] = [1, 6, 15, 1],
      on = [];
    let x = x0,
      y = y0;
    const dx = Math.abs(x1 - x0),
      dy = -Math.abs(y1 - y0),
      sx = Math.sign(x1 - x0),
      sy = Math.sign(y1 - y0);
    let e = dx + dy;
    for (;;) {
      on.push([x, y]);
      if (x === x1 && y === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) {
        e += dy;
        x += sx;
      }
      if (e2 <= dx) {
        e += dx;
        y += sy;
      }
    }
    const grid =
      [...Array(W + 1)].map((_, i) => `M${i * c} 0V${H * c}`).join("") + [...Array(H + 1)].map((_, i) => `M0 ${i * c}H${W * c}`).join("");
    return svg(
      W * c,
      H * c,
      "A grid of squares with a straight line across it. The squares nearest the line are filled in, making a staircase.",
      `<path class="on" d="${on.map(([a, b]) => `M${a * c} ${b * c}h${c}v${c}h-${c}z`).join("")}"/><path class="grid" d="${grid}"/><path class="hot" d="M${(x0 + 0.5) * c} ${(y0 + 0.5) * c}L${(x1 + 0.5) * c} ${(y1 + 0.5) * c}"/>`,
    );
  },
  dabs: () =>
    svg(
      360,
      176,
      "The same stroke three times: as separate circles, as overlapping circles, and as circles so close that they make one smooth mark.",
      [
        [30, 23],
        [88, 9],
        [146, 1.5],
      ]
        .map(([y, gap], i) => {
          const l = steps(pen(26, y, 308, 13), gap);
          return `<g class="${i < 2 ? "ring" : "ink"}">${l.map((q) => `<circle cx="${r(q.x)}" cy="${r(q.y)}" r="${r(2.5 + 10 * q.p)}"/>`).join("")}</g>`;
        })
        .join(""),
    ),
  outline: () => {
    const f = pen(24, 62, 312, 26),
      n = 11,
      side = (s, k) =>
        [...Array(k + 1)].map((_, i) => {
          const t = i / k,
            q = f(t),
            [nx, ny] = normal(f, t),
            w = 1 + 17 * q.p;
          return [q.x + s * nx * w, q.y + s * ny * w];
        }),
      dots = (l, c, z) => `<g class="${c}">${l.map(([x, y]) => `<circle cx="${r(x)}" cy="${r(y)}" r="${z}"/>`).join("")}</g>`;
    return svg(
      360,
      124,
      "A stroke drawn as a shape: a row of points down the middle, and a closed outline of points around them, wide in the middle and narrow at both ends.",
      `<path class="on edge" d="M${at([...side(1, 60), ...side(-1, 60).reverse()])}Z"/><path class="hot" d="M${at(
        [...Array(61)].map((_, i) => {
          const q = f(i / 60);
          return [q.x, q.y];
        }),
      )}"/>${dots([...side(1, n), ...side(-1, n)], "knob", 3)}${dots(
        [...Array(n + 1)].map((_, i) => {
          const q = f(i / n);
          return [q.x, q.y];
        }),
        "pt",
        3.2,
      )}`,
    );
  },
  strip: () => {
    const f = pen(24, 62, 312, 26),
      n = 13,
      v = [...Array(n + 1)].flatMap((_, i) => {
        const t = i / n,
          q = f(t),
          [nx, ny] = normal(f, t),
          w = 5 + 15 * q.p;
        return [
          [q.x - nx * w, q.y - ny * w],
          [q.x + nx * w, q.y + ny * w],
        ];
      });
    return svg(
      360,
      124,
      "A ribbon made of triangles that share their edges, each one leaning the opposite way from the last.",
      v
        .slice(2)
        .map((_, i) => `<path class="${i % 2 ? "on" : "lite"} edge" d="M${at(v.slice(i, i + 3))}Z"/>`)
        .join(""),
    );
  },
  bend: () => {
    const leaf = [
      [
        [0, 0],
        [1, 0],
      ],
      ...[...Array(9)].flatMap((_, i) => {
        const u = 0.08 + i * 0.09,
          h = 17 * Math.sin(Math.PI * (0.12 + i * 0.095));
        return [1, -1].map((s) => [...Array(7)].map((_, j) => [u + 0.1 * (j / 6), s * h * Math.sin(((j / 6) * Math.PI) / 2)]));
      }),
    ];
    const put = (f) =>
      leaf
        .map((l) => {
          const d = l.length === 2 ? [...Array(41)].map((_, i) => [i / 40, 0]) : l;
          return `M${at(
            d.map(([u, v]) => {
              const q = f(u),
                [nx, ny] = normal(f, u);
              return [q.x + nx * v, q.y + ny * v];
            }),
          )}`;
        })
        .join("");
    return svg(
      360,
      132,
      "A straight drawing of a leafy stem on the left, and the same stem bent to follow an S-shaped curve on the right.",
      `<path class="pen" d="${put((t) => ({ x: 14 + 118 * t, y: 66 }))}"/><path class="hot" d="M146 66h20m-6 -5l6 5l-6 5"/><path class="pen" d="${put((t) => ({ x: 184 + 156 * t, y: 66 - 38 * Math.sin(t * Math.PI * 2) }))}"/>`,
    );
  },
  // Every square works out its own shade from its distance to the pen's path, as a fragment shader does.
  shade: () => {
    const c = 8,
      W = 44,
      H = 15,
      a = [70, 78],
      b = [284, 40],
      lv = [[], [], [], []];
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const px = (x + 0.5) * c,
          py = (y + 0.5) * c,
          t = Math.max(
            0,
            Math.min(1, ((px - a[0]) * (b[0] - a[0]) + (py - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)),
          ),
          d = Math.hypot(px - a[0] - t * (b[0] - a[0]), py - a[1] - t * (b[1] - a[1])),
          k = d < 13 ? 3 : d < 20 ? 2 : d < 27 ? 1 : d < 34 ? 0 : -1;
        if (k >= 0) lv[k].push(`M${x * c} ${y * c}h${c}v${c}h-${c}z`);
      }
    const grid =
      [...Array(W + 1)].map((_, i) => `M${i * c} 0V${H * c}`).join("") + [...Array(H + 1)].map((_, i) => `M0 ${i * c}H${W * c}`).join("");
    return svg(
      W * c,
      H * c,
      "A grid of small squares, darkest along a line and lighter the farther they are from it, making a soft stroke with round ends.",
      `${lv.map((l, i) => `<path class="ink" opacity="${[0.15, 0.38, 0.66, 1][i]}" d="${l.join("")}"/>`).join("")}<path class="grid" d="${grid}"/><path class="hot" d="M${a.join(" ")}L${b.join(" ")}"/>`,
    );
  },
  // ---- how drawing tablets work ----
  // The beam sweeps the tube line by line; the pen sees it when it passes.
  beam: () => {
    const l = [...Array(9)].map((_, i) => 16 + i * 14),
      k = 5,
      px = 226;
    return svg(
      360,
      144,
      "The front of a picture tube. A beam sweeps across in rows from the top and stops at the tip of a pen, partway along the sixth row.",
      `<rect class="lite" x="24" y="4" width="312" height="136" rx="10"/><path class="grid" d="${l.map((y) => `M40 ${y}H320`).join("")}"/><path class="pen" d="${l
        .slice(0, k)
        .map((y) => `M40 ${y}H320`)
        .join(
          "",
        )}M40 ${l[k]}H${px}"/><path class="on edge" d="M${px} ${l[k]}l9 -17l64 -48l13 17l-64 48z"/><circle class="pt" cx="${px}" cy="${l[k]}" r="5"/>`,
    );
  },
  // Two sheets held apart; a push makes them meet at one place.
  sheets: () => {
    const X = 196,
      dip = (x) => 52 + 30 * Math.exp(-(((x - X) / 34) ** 2)),
      top = [...Array(81)].map((_, i) => [20 + i * 4, dip(20 + i * 4)]);
    return svg(
      360,
      112,
      "Two thin sheets seen from the side. A pen presses the upper one down until it touches the lower one at a single point.",
      `<path class="on edge" d="M${at([...top, ...[...top].reverse().map(([x, y]) => [x, y - 7])])}Z"/><path class="on edge" d="M20 82H340V89H20Z"/><path class="lite edge" d="M20 89H340V104H20Z"/>${[44, 84, 124, 268, 308].map((x) => `<circle class="ring" cx="${x}" cy="67" r="3"/>`).join("")}<path class="lite edge" d="M${X} ${r(dip(X) - 8)}l-8 -20v-46h16v46z"/><circle class="pt" cx="${X}" cy="82" r="5"/>`,
    );
  },
  // The voltage in each coil is the change in magnetic flux of a small magnet, worked out for a pen standing up and one leaning by 40 degrees.
  coils: () => {
    const c = 18,
      n = 9,
      half = (ox, lean) => {
        const a = (lean * Math.PI) / 180,
          z = 21,
          tip = ox + 81,
          F = (x) => (Math.cos(a) * x + Math.sin(a) * z) / (x * x + z * z),
          v = [...Array(n)].map((_, i) => {
            const x0 = i * c - 81;
            return Math.abs(F(x0 + c) - F(x0));
          }),
          m = Math.max(...v),
          rot = `rotate(${lean} ${tip} 72)`;
        return `<path class="lite edge" transform="${rot}" d="M${tip} 72l-7 -14v-48h14v48z"/><path class="pen" transform="${rot}" d="M${tip - 9} 56h18m-18 -5h18m-18 -5h18"/>${v.map((q, i) => `<rect class="${q === m ? "on edge" : "lite edge"}" x="${ox + i * c + 2}" y="80" width="${c - 4}" height="8" rx="4"/><rect class="${q === m ? "pt" : "ink"}" x="${ox + i * c + 4}" y="${r(158 - (54 * q) / m)}" width="${c - 8}" height="${r((54 * q) / m)}"/>`).join("")}<path class="edge" d="M${ox} 158h${n * c}"/>`;
      };
    return svg(
      360,
      164,
      "Two pens over a row of coils, one upright and one leaning. A bar under each coil shows how strongly it hears the pen. Under the upright pen the bars are the same on both sides of the tallest. Under the leaning pen they are taller on one side.",
      half(6, 0) + half(192, 40),
    );
  },
  // Two senders in the tip, and how strongly each wire of the screen hears them.
  emit: () => {
    const n = 12,
      c = 13,
      half = (ox, lean) => {
        const a = (lean * Math.PI) / 180,
          tx = ox + 62,
          up = 34,
          A = [tx, 5],
          B = [tx + up * Math.sin(a), 5 + up * Math.cos(a)],
          hear = ([x, h], k) =>
            [...Array(n)].map((_, i) => {
              const d = ox + (i + 0.5) * c - x;
              return k / (1 + (d / (9 + h * 0.35)) ** 2);
            }),
          rot = `rotate(${lean} ${tx} 73)`,
          line = (v) => `M${at(v.map((q, i) => [ox + (i + 0.5) * c, 150 - 48 * q]))}`;
        return `<path class="lite edge" transform="${rot}" d="M${tx} 73l-10 -26v-40h20v40z"/><circle class="pt" cx="${tx}" cy="70" r="4"/><circle class="ink" cx="${r(B[0])}" cy="${r(73 - up * Math.cos(a))}" r="4"/><path class="grid" d="M${ox} 78h${n * c}"/>${[...Array(n)].map((_, i) => `<rect class="on edge" x="${r(ox + i * c + 2.5)}" y="82" width="${c - 5}" height="5"/>`).join("")}<path class="edge" d="M${ox} 150h${n * c}"/><path class="hot" d="${line(hear(A, 1))}"/><path class="pen" d="${line(hear(B, 0.6))}"/>`;
      };
    return svg(
      360,
      158,
      "Two pens on a screen, one upright and one leaning, each with one sender at its tip and another higher up. Below, two curves show where the screen hears each sender. Their peaks line up under the upright pen and sit apart under the leaning one.",
      half(12, 0) + half(192, 48),
    );
  },
};
