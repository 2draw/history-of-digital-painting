// The text editor (edit.mjs), on a copy of the records in a temporary folder: typing, saving, footnotes and dates kept, nothing else changed;
// then the saves it must refuse, and a renamed tool.
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import net from "node:net"; import {spawn,execFileSync} from "node:child_process"; import {root} from "./lib.mjs"; import {lend} from "./check.mjs";
const FILES=["edit.mjs","index.html","events.json","features.json","preview.js","check.js","schema.json","schema.js","records.js"],DIRS=["research","icons","screens","thumbs","shots"].filter(d=>fs.existsSync(path.join(root,d)));
const free=()=>new Promise(r=>{const s=net.createServer().listen(0,"127.0.0.1",()=>{const p=s.address().port;s.close(()=>r(p))})});
const edited=(name,run)=>({name,async run(t){// The other records reach the editor only through preview.js and check.js, which have tests of their own.
 t.reads(...FILES,"test/check.mjs","research/krita.json","research/macpaint.json");const T=fs.mkdtempSync(path.join(os.tmpdir(),"hdp-edit-"));let c,eye;try{
 for(const f of FILES)fs.copyFileSync(path.join(root,f),path.join(T,f));for(const d of DIRS)fs.cpSync(path.join(root,d),path.join(T,d),{recursive:true,mode:fs.constants.COPYFILE_FICLONE});
 const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!k.startsWith("GIT_"))),git=(...a)=>execFileSync("git",["-C",T,"-c","user.name=t","-c","user.email=t@t",...a],{encoding:"utf8",maxBuffer:1e8,env});git("init","-q");git("add","index.html","events.json","research");git("commit","-qm","as it was");
 eye=await lend(await t.context({viewport:{width:1280,height:900}}),T);const PORT=await free();c=spawn(process.execPath,["edit.mjs"],{cwd:T,env:{...env,PORT,LOOK:eye.url}});await new Promise((r,no)=>{c.stdout.on("data",d=>/Editing/.test(d)&&r());c.stderr.on("data",d=>no(Error(String(d))));c.on("exit",()=>no(Error("edit.mjs stopped")))});
 const p=await t.open("",{viewport:{width:1100,height:900}}),U=`http://localhost:${PORT}/`,ok=(l,v,x)=>t.ok(l,v,x);p.setDefaultTimeout(10000);p.on("dialog",d=>d.accept());
 const diff=()=>git("diff","--word-diff=porcelain","-U0","--","index.html","events.json","research").split("\n").filter(l=>/^[-+](?![-+])/.test(l));
 const go=async h=>{await p.goto('about:blank');await p.goto(U+(h||''));await p.waitForSelector('body[data-ready]',{timeout:15000})};
const st=()=>p.textContent('#edstate'),saved=async()=>{await p.waitForFunction(()=>/^(Saved|Not saved|The save)/.test(document.querySelector('#edstate').textContent),null,{timeout:30000});return st()};
 const type=async(sel,s)=>{const l=p.locator(sel).first();await l.scrollIntoViewIfNeeded();await l.click();await p.keyboard.press('Meta+ArrowDown');await p.keyboard.type(s)};
 await run({t,T,p,ok,git,diff,go,st,saved,type});}finally{c?.kill();eye?.close();fs.rmSync(T,{recursive:true,force:true})}}});
export default [
edited("edit text",async({t,T,p,ok,git,diff,go,st,saved,type})=>{let d;
await go();const all=await p.evaluate(()=>[...document.querySelectorAll('[data-key]')].map(x=>x.dataset.key));ok('most of the page can be edited',all.filter(x=>x.startsWith('page')).length>100&&all.filter(x=>x.startsWith('event')).length>90,all.length);

// 1. no change, nothing to save
ok('starts clean',await p.isDisabled('#edsave')&&/^Editing/.test(await st()));
// 2. page text + turning point + caption + a label inside a button and a summary
await type('#gallery .lead',' Zebra one.');await type('#wb',' zebra two');await type('#timeline details.how>summary',' zebra three');ok('summary stays open',await p.evaluate(()=>document.querySelector('#timeline details.how').open));
await type('#ev li:nth-child(1) p [data-key]',' Zebra four.');await type('#ev li:nth-child(5) figcaption [data-key]',' zebra five');
ok('typing opens no popup',!(await p.evaluate(()=>document.querySelector('#dt').open)));ok('counts changes',/^5 unsaved/.test(await st()),await st());
await t.shot(p,'edit-ed1');await p.keyboard.press('Meta+s');const r1=await saved();ok('saved both files',/index\.html/.test(r1)&&/events\.json/.test(r1)&&!/Worth a look/.test(r1),r1);
d=diff();ok('only the typed words changed',d.filter(l=>/zebra/i.test(l)).length===5&&d.filter(l=>l[0]==='+'&&!/zebra/i.test(l)).every(l=>/^\+("?[\w-]*"?,?|\s*[\]}],?|\s*"(manualEdits|text|cap)":.*)$/.test(l)),d);
const M=JSON.parse(fs.readFileSync(T+'/manual-edits.json'));ok('page edits are noted',M.length===3&&M.every(m=>/zebra/i.test(m.now)&&m.date),M);await type('#why .lead',' Zebra six.');
await p.keyboard.press('Meta+s');const r5=await saved();ok('text with a footnote saves',/^Saved/.test(r5)&&(()=>{const c=h=>[...h.matchAll(/data-cite="[^"]*"/g)].map(x=>x[0]).join();const n=fs.readFileSync(T+'/index.html','utf8');return / Zebra six\./.test(n)&&c(n)===c(fs.readFileSync(root+'/index.html','utf8'))})(),r5);
await go();ok('still there after a reload',/Zebra one/.test(await p.textContent('#gallery .lead')));
// 3. a tool: name, summary, story, price, version, note
await p.evaluate(()=>document.querySelector('#gal [data-tool=krita]').click());await p.settle();ok('bar is in the popup',await p.evaluate(()=>!!document.querySelector('#dt #editbar')));
await type('#dts [data-key]',' Yak one.');await type('.story [data-key]',' Yak two.');await type('[data-key="tool|krita|price"]',' yak three');await type('[data-key="tool|krita|versions.0.what"]',' yak four');await type('[data-key^="tool|krita|features."]',' yak five');
await t.shot(p,'edit-ed2');await p.click('#dt .x');await p.evaluate(()=>document.querySelector('#gal [data-tool=krita]').click());ok('unsaved text survives closing the popup',/Yak two/.test(await p.textContent('.story')));
await p.click('#edsave');const r2=await saved();ok('saved the tool',/research\/krita\.json/.test(r2)&&!/Worth a look/.test(r2),r2);d=diff().filter(l=>!/zebra/i.test(l));ok('only krita words changed',d.filter(l=>/yak/i.test(l)).length===5,d.filter(l=>/yak/i.test(l)));
const K=JSON.parse(fs.readFileSync(T+'/research/krita.json')),K0=JSON.parse(git('show','HEAD:research/krita.json'));ok('footnotes kept',(K.story.match(/\[\^/g)||[]).length===(K0.story.match(/\[\^/g)||[]).length&&K.story===K0.story+' Yak two.'&&/^\d{4}-/.test(K.manualEdits?.story)&&/^\d{4}-/.test(K.versions[0].manualEdits?.what)&&!K0.manualEdits,K.story.slice(-90));
// 4. undo by typing it back
await type('[data-key="tool|krita|price"]','x');ok('one change',/^1 unsaved change$/.test(await st()),await st());await p.keyboard.press('Backspace');ok('typed back is no change',await p.isDisabled('#edsave'));
ok("no script errors",!p.errs.length,p.errs)}),
edited("edit refusals and names",async({T,p,ok,go,saved,type})=>{await go();await p.evaluate(()=>document.querySelector("#gal [data-tool=krita]").click());await p.settle();
// 5. the file changes underneath
await type('[data-key="tool|krita|price"]',' newer');const J=fs.readFileSync(T+'/research/krita.json','utf8');fs.writeFileSync(T+'/research/krita.json',J.replace('"price": "','"price": "someone else '));await p.click('#edsave');const r3=await saved();ok('refuses a stale save',/^Not saved.*changed since/.test(r3),r3);ok('and writes nothing',!fs.readFileSync(T+'/research/krita.json','utf8').includes('newer'));fs.writeFileSync(T+'/research/krita.json',J);
await p.click('#edsave');await p.waitForFunction(()=>/^Saved/.test(document.querySelector('#edstate').textContent),null,{timeout:30000});
// link ends mid-word: warned
{const k=await p.evaluate(()=>{const e=document.querySelector('.by[data-key]');return[e.dataset.key]});const cur=fs.readFileSync(T+'/index.html','utf8').match(/<p class="by">([\s\S]*?)<\/p>/)[1];const w=await p.evaluate(async x=>(await fetch('/save',{method:'PUT',body:JSON.stringify([x])})).json(),{key:k[0],was:cur,now:cur.replace(/[^\p{L}]*<\/a>[^<]*$/u,'</a>xyz')});ok('mid-word link is warned',w.problems?.length===1&&/middle of a word/.test(w.problems[0]),w)}
// 6. bad requests
const put=x=>p.evaluate(async x=>{const r=await fetch('/save',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify(x)});return[r.status,(await r.json()).error]},x);
const s0=JSON.parse(fs.readFileSync(T+'/research/krita.json')).story;ok('unknown footnote',(await put([{key:'tool|krita|story',was:s0,now:s0+' [^999]'}]))[0]===409);ok('emptied text',(await put([{key:'tool|krita|story',was:s0,now:'[^1]'}]))[0]===409);const bad=await put([{key:'tool|krita|sources',was:'',now:'x'}]);ok('other fields refused',bad[0]>=400,bad);ok('path refused',(await put([{key:'tool|../events|name',was:'',now:'x'}]))[0]>=400);
// 7. renaming a tool retypes it in the page
await p.keyboard.press('Escape');await p.settle();await go('#macpaint');await p.settle();await type('#dtn [data-key]',' Yes');await p.keyboard.press('Meta+s');const r4=await saved();ok('renamed',/^Saved/.test(r4),r4);ok('typed name follows',/n-macpaint">MacPaint Yes</.test(fs.readFileSync(T+'/index.html','utf8')));
ok('no script errors',!p.errs.length,p.errs);}),
];
