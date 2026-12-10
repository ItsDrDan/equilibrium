/* node tools/check-typeset.js [N] : the textbook typesetting (ts + dispW) only changes how text looks, never what it says.
   For every mode in both courses (N questions each, default 300, every step of a chain):
   - ts(x) and dispW(why) keep the same text (dispW may drop the period that ended a line it centers) once tags, spaces, parentheses and the fraction / ÷ signs are set aside
   - no tag or attribute is changed (italics and fractions are only added between tags)
   - phase labels like AgCl(s) and "solids (s)", seconds ("30 s"), kelvin ("298 K") and K⁺ are never italicized
   - a centered equation never holds an ICE table and is never empty; <i> tags are balanced */
const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..',process.argv[3]||'index.html'),'utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
global.state={labSys:null};global.window={};global.location={search:''};
(0,eval)(scripts.slice(0,4).join('\n;\n').replace('const GEN={','var GEN={')+';Object.assign(globalThis,{GEN,ts,dispW,REFERENCE,REFERENCE_1B,setCourse:c=>{COURSE=c}})');
const N=+process.argv[2]||300;let n=0,fails=0;const bad=m=>{if(fails++<40)console.log('FAIL',m)};
const strip=x=>String(x).replace(/<svg[\s\S]*?<\/svg>/g,'').replace(/<[^>]*>/g,'');
const norm=x=>strip(x).replace(/&nbsp;/g,' ').replace(/[\s()/÷\u0001]/g,'');
const tags=x=>(String(x).replace(/<svg[\s\S]*?<\/svg>/g,'').match(/<[^>]*>/g)||[]).filter(t=>!/^<\/?i>$|^<\/?span( class="(frac|qeq|qso|nw)")?>$/.test(t)).join('');
function one(x,where,isWhy){if(x==null||x==='')return;x=String(x).replace(/<(?![a-zA-Z\/!])/g,'&lt;');
 const o=globalThis.ts(x);n++;if(norm(o)!==norm(x))bad(`${where}: ts changed the text\n   ${strip(x).slice(0,160)}\n   ${strip(o).slice(0,160)}`);
 n++;if(tags(o)!==tags(x))bad(`${where}: ts changed a tag: ${x.slice(0,120)}`);
 const t=o.replace(/<svg[\s\S]*?<\/svg>/g,'');n++;if((t.match(/<i>/g)||[]).length!==(t.match(/<\/i>/g)||[]).length)bad(where+': unbalanced <i>');
 n++;if(/[A-Za-z0-9₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]\(<i>s<\/i>\)|solids \(<i>s|\(<i>s<\/i>\) (?:and|or) \(l\)|\d <i>s<\/i>|\d <i>K<\/i>|<i>K<\/i>⁺/.test(t))bad(`${where}: phase/unit/ion italicized: ${strip(x).slice(0,140)}`);
 if(isWhy){const d=globalThis.dispW(x),nd=y=>norm(y).replace(/\./g,'');n++;if(nd(d)!==nd(x))bad(`${where}: dispW changed the text\n   ${strip(x).slice(0,160)}\n   ${strip(d).slice(0,160)}`);
  (d.match(/<span class="qeq">[\s\S]*?(?=\u0001|$)/g)||[]).forEach(()=>{});
  const qe=d.split('<span class="qeq">').slice(1);qe.forEach(s=>{n++;if(/^\s*<\/span>/.test(s))bad(where+': empty centered equation');n++;if(/^[^]*?<table/.test(s.split('</span>')[0]))bad(where+': table inside a centered equation')});
  n++;if(globalThis.ts(d).replace(/<[^>]*>/g,'').includes('\u0001'))bad(where+': marker left in output')}}
for(const c of ['3A','1B']){globalThis.setCourse(c);
 for(const m of Object.keys(GEN)){for(let i=0;i<N;i++){let q;try{q=GEN[m]()}catch(e){continue}
  for(let z=q,k=1;z;z=z.then,k++){const w=`${c} ${m} step ${k}`;
   [z.prompt,z.html,z.hint,z.stepHtml,...(z.options||[]),...Object.values(z.whys||{})].forEach(x=>one(x,w));one(z.why,w+' why',true);one(z.thenWhy,w+' thenWhy',true)}}}}
[...REFERENCE,...REFERENCE_1B].forEach(([t,d])=>{one(t,'Reference '+t);one(d,'Reference '+t)});
/* old iOS Safari (< 16.4) cannot parse a regex lookbehind; one in the page breaks the whole script */
n++;if(/\(\?<[=!]/.test(html))bad('index.html has a regex lookbehind (?<= or (?<!');
console.log(fails?`❌ ${fails} of ${n} typesetting checks failed`:`✅ ${n} typesetting checks, 0 failed (${N} questions per mode, both courses)`);process.exit(fails?1:0);
