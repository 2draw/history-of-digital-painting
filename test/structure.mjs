// Every tool's page on both sites, read as text: nothing left over or missing, footnotes that match their list, reasons, features, versions,
// one h1, no id twice, and a picture where the record has one. No browser.
const E=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"),TOLD=new Set(["browser","ipad","iphone","android","desktop"]),MONEY=new Set(["free","once","subscription","opensource"]);
export default [["live",id=>`live/tools/${id}/index.html`],["wiki",id=>`site/wiki/${id}.html`]].map(([k,file])=>({name:"structure "+k,run(t0){const d=t0.json("data.json"),ok=(v,m)=>t0.ok(m,v),H=[0,0];
for(const t of d.tools){const f=file(t.id);
 const id=k+" "+t.id;let h;try{h=t0.read(f)}catch{ok(false,id+" missing");continue}
 const main=h.slice(h.indexOf("<main"),h.indexOf("</main>"));
 ok(!/undefined|NaN|\[object/.test(main.replace(/<[^>]+>/g," ")),id+" stray word");ok(!/>Connections<|>Lineage<|>See also<|>Beginning<|>Kind<|>Maker type<|>Looked up<|class="draft"/.test(h),id+" old part left");
 const pre=k==="live"?/href="#s(\d+)"/g:/<a href="#n(\d+)"/g,listAt=main.indexOf('<ol class="refs"'),top=main.slice(0,listAt<0?undefined:listAt),used=[...top.matchAll(pre)].map(m=>+m[1]);let mx=0;let up=true;for(const x of used){if(x>mx+1)up=false;mx=Math.max(mx,x)}ok(up||k==="wiki",id+" footnotes not in order "+used.slice(0,12));if(k==="wiki"&&!up)H[1]++;
 const list=[...main.matchAll(k==="live"?/<li id="s(\d+)"/g:/<li id="n(\d+)"/g)].map(m=>+m[1]);ok(list.every((x,i)=>x===i+1),id+" list not 1..n");ok(used.every(x=>x<=list.length),id+" note without a source");ok(!/href="\/#source-/.test(h),id+" points at the main page's sources");
 for(const p of t.parents||[]){if(p.text)ok(main.includes(E(p.text).slice(0,12)),id+" reason missing: "+p.text)}
 if(t.era!=="share")for(const f of d.features){const c=t.features?.[f.id];if(!c||TOLD.has(f.id)||MONEY.has(f.id))continue;const has=main.includes(E(f.label));if(/yes|partial/.test(c.v))ok(has,id+" feature missing "+f.id)}
 const ids=[...h.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);ok(new Set(ids).size===ids.length,id+" double id "+ids.find((x,i)=>ids.indexOf(x)!==i));
 const fig=[...main.matchAll(/<figure/g)].length;ok(!!fig===!!(t.shot||(t.versions||[]).some(v=>v.shot)||t.pics?.length||t.now||/class="pic"/.test(main)||k==="wiki"&&fig),id+" picture");}
}}));
