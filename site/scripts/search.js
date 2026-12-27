// Runs beside the page: loads the text of every article and answers searches. The work is done by search.wasm.
const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(r.status + " " + u); return r.arrayBuffer(); };
const ready = (async () => { const [{ instance: { exports: e } }, buf] = await Promise.all([get("/wiki/search.wasm").then((b) => WebAssembly.instantiate(b)), get("/wiki/text/TEXT_NAME")]), text = new Uint8Array(buf); new Uint8Array(e.memory.buffer).set(text, e.text()); e.ready(text.length); return { e, text }; })();
ready.catch(() => {});
const dec = new TextDecoder(), enc = new TextEncoder();
onmessage = async ({ data: { id, q, max } }) => { try { const { e, text } = await ready, b = enc.encode(q).slice(0, 900); new Uint8Array(e.memory.buffer).set(b, e.query()); const total = e.find(b.length), o = new Uint32Array(e.memory.buffer, e.out(), 960), rows = [], str = (a, z) => dec.decode(text.subarray(a, z));
  for (let r = 0; r < Math.min(total, max, 40); r++) { const w = o.subarray(r * 24, r * 24 + 24), parts = []; let at = w[1]; for (let k = 0; k < w[5]; k++) { parts.push(str(at, w[6 + k * 2]), str(w[6 + k * 2], w[7 + k * 2])); at = w[7 + k * 2]; } parts.push(str(at, w[2])); if (w[4] & 1) parts[0] = "… " + parts[0]; if (w[4] & 2) parts[parts.length - 1] += " …"; let h = ""; if (w[3]) { let z = w[3]; while (text[z] !== 10 && z < text.length) z++; h = str(w[3], z); } rows.push([w[0], parts, h]); }
  postMessage({ id, q, total, rows }); } catch (x) { postMessage({ id, q, error: String(x) }); } };
