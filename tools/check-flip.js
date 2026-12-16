/* node tools/check-flip.js : independent check of the harder / flipped questions (v6.4)
   kExprHardQ  right choice = products over reactants with exponents, pure (s)/(l) left out; every wrong choice differs
   kFlipQ      parses each reaction choice back into species and rebuilds its K: only the right one matches the shown K
   shiftFlipQ  re-applies Le Chatelier to every choice: only the right change gives the stated direction AND K change */
const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..',process.argv[2]||'index.html'),'utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
global.state={labSys:null};global.window=global.window||{};
(0,eval)(scripts.slice(0,4).join('\n;\n').replace('const GEN={','var GEN={')+';Object.assign(globalThis,{RX,rxHTML,kExprHardQ,kFlipQ,shiftFlipQ,topicQ,GEN,methodId:typeof methodId!=="undefined"?methodId:null})');
let n=0,fails=0;const bad=m=>{if(fails++<30)console.log('FAIL',m)};
/* my own K builder: separate from the game's */
const sup=k=>k>1?`<sup>${k}</sup>`:'';
const myK=sp=>{const inK=e=>e.ph==='g'||e.ph==='aq',t=e=>`[${e.f}]${sup(e.k)}`;const top=sp.R.filter(inK).map(t).join(''),bot=sp.L.filter(inK).map(t).join('');
 return 'K = '+(bot?`<span class="frac"><span>${top||'1'}</span><span>${bot}</span></span>`:top)};
const fromRX=r=>({L:r.L.map(e=>({k:e[0],f:e[1],ph:e[2]})),R:r.R.map(e=>({k:e[0],f:e[1],ph:e[2]}))});
const parse=txt=>{const side=s=>s.split(' + ').map(x=>{const m=x.match(/^(?:(\d+) )?(.+)\((g|aq|l|s)\)$/);if(!m)throw new Error('parse '+x);return{k:m[1]?+m[1]:1,f:m[2],ph:m[3]}});
 txt=txt.replace(/\u00a0/g,' ');const [l,r]=txt.split(' ⇌ ');return{L:side(l),R:side(r)}};
const ok=q=>{n++;if(!q.options.includes(q.answer))bad('answer missing '+q.item);if(new Set(q.options).size!==q.options.length)bad('dup options '+q.item);
 for(const o of q.options){n++;if(!q.whys[o])bad('no reason for '+o);if(/undefined|NaN/.test(o+q.whys[o]+q.prompt+q.hint))bad('text '+q.item+': '+o+q.whys[o])}
 if(q.options.length!==4)bad(q.item+' has '+q.options.length+' options');if(methodId&&!methodId(q))bad('no method card '+q.item)};
for(let i=0;i<4000;i++){const q=kExprHardQ();ok(q);const r=RX.find(x=>rxHTML(x,false,false)===q.html);n++;
 if(!r){bad('hard: reaction not found');continue}const want=myK(fromRX(r));if(q.answer!==want)bad('hard right '+q.answer+' vs '+want);
 for(const o of q.options)if(o!==q.answer&&o===want)bad('hard: wrong option equals K')}
for(let i=0;i<4000;i++){const q=kFlipQ();ok(q);const shown=q.html.replace(/^<div class="rxn">|<\/div>$/g,'');
 for(const o of q.options){n++;const k=myK(parse(o));if(o===q.answer&&k!==shown)bad(`flip right ${o}: ${k} vs ${shown}`);if(o!==q.answer&&k===shown)bad(`flip wrong ${o} also gives ${shown}`)}}
const dirOf={'toward products':'R','toward reactants':'L'};
for(let i=0;i<6000;i++){const q=shiftFlipQ();ok(q);const r=RX.find(x=>rxHTML(x,true)===q.html);if(!r){bad('shift flip: reaction not found');continue}
 const m=q.prompt.match(/shifted (toward \w+)<\/b> and the value of <b>K (got larger|got smaller|stayed the same)/);if(!m){bad('prompt '+q.prompt);continue}
 const D=dirOf[m[1]],K=m[2];
 /* independent Le Chatelier from ΔH, gas moles and which side the species is on */
 const gas=l=>l.filter(e=>e[2]==='g').reduce((a,e)=>a+e[0],0);
 const effect=lab=>{let d,k='stayed the same';const sp=[...r.L.map(e=>[e,'L']),...r.R.map(e=>[e,'R'])],nm=lab.replace(/^(Add more|Remove some|Add more solid) /,'');
  if(/^Raise/.test(lab)){d=r.dH>0?'R':'L';k=d==='R'?'got larger':'got smaller'}else if(/^Lower/.test(lab)){d=r.dH>0?'L':'R';k=d==='R'?'got larger':'got smaller'}
  else if(/catalyst|solid/.test(lab))d='0';else if(/^Decrease the volume/.test(lab)){const a=gas(r.L),b=gas(r.R);d=a===b?'0':a>b?'R':'L'}
  else if(/^Increase the volume/.test(lab)){const a=gas(r.L),b=gas(r.R);d=a===b?'0':a>b?'L':'R'}
  else{const hit=sp.find(([e])=>e[1]===nm);if(!hit)return null;const side=hit[1];d=/^Add/.test(lab)?(side==='L'?'R':'L'):side}
  return d+'|'+k};
 for(const o of q.options){n++;const e=effect(o);if(e==null){bad('unknown change '+o);continue}const match=e===D+'|'+K;
  if(o===q.answer&&!match)bad(`shift flip right "${o}" gives ${e}, prompt ${D}|${K}`);if(o!==q.answer&&match)bad(`shift flip wrong "${o}" also fits ${D}|${K}`)}}
/* routing: the kexpr Skill Check topic and the temp topic draw the new types */
const seen=new Set();for(let i=0;i<3000;i++){seen.add(topicQ('kexpr').item.split('.').slice(0,2).join('.'));seen.add(topicQ('temp').item.split('.').slice(0,2).join('.'))}
for(const w of ['kexpr.hard','kexpr.flip','shift.flip']){n++;if(!seen.has(w))bad('topic never draws '+w)}
console.log(fails?`${fails} FAILURES of ${n} checks`:`OK · ${n} checks (harder K expressions, K → reaction, flipped Le Châtelier)`);process.exit(fails?1:0)
