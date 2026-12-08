/* node tools/check-1b.js : re-solves every CHEM 1B question (K, Q & ICE; Solubility & Ksp; the 1B Skill Check)
   with its OWN math, independent of the game's formulas:
   - Q vs K, Kp = Kc(RT)^Δn (Δn counted here from the phases), K for scaled or added reactions (the added equations are balanced species by species)
   - ICE tables: x from the measured concentration; small-x / quadratic / perfect-square answers by bisection on the K expression; the 5% call
   - Ksp ⇄ molar solubility (bisection), g/L with molar masses computed here from questionbank/data/elements.json, common ion (bisection),
     will a precipitate form (dilution + Q), which solid forms first, free metal ion with Kf (exact bisection), K = Ksp × Kf and solubility in a ligand
   Every generated question also gets the general checks (answer shown with the right sig figs, a reason for each wrong choice, no undefined/NaN text). */
const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..',process.argv[2]||'index.html'),'utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
global.state={labSys:null};global.window={};global.location={search:''};
(0,eval)(scripts.slice(0,4).join('\n;\n').replace('const GEN={','var GEN={')+
 ';Object.assign(globalThis,{GEN,topicQ,QUIZ_PLAN_1B,nf,NUM,RX,SALTS,CPLX,KSUM,IDEAS13,IDEAS15,kbErrors,qkQ,kpQ,kManQ,iceFindK,iceX,kspBuildQ,kspFromSQ,sFromKspQ,commonIonQ,pptQ,selQ,complexQ,coupledQ,setCourse:c=>{COURSE=c}})');
setCourse('1B');
let fails=0,n=0;const bad=m=>{if(fails++<40)console.log('FAIL',m)};
const rel=(a,b)=>Math.abs(a-b)/Math.abs(b);
const near=(a,b,t,msg)=>{n++;if(!(rel(a,b)<=t))bad(`${msg}: game ${a} vs re-solved ${b}`)};
/* bisection for an increasing f on [lo, hi] */
const bis=(f,lo,hi)=>{for(let i=0;i<300;i++){const m=(lo+hi)/2;if(f(m)>0)hi=m;else lo=m}return (lo+hi)/2};
/* ---------- molar masses from the shared element table ---------- */
/* fallback (IUPAC standard atomic weights) only for an element the shared table lacks or if the questionbank clone is missing */
const MASS={H:1.008,C:12.011,N:14.007,O:15.999,F:18.998,P:30.974,S:32.06,Cl:35.45,Ca:40.078,Cr:51.996,Fe:55.845,Br:79.904,Sr:87.62,Ag:107.87,I:126.90,Ba:137.33,Pb:207.2,Mg:24.305};
let fromBank=0;try{const E=JSON.parse(fs.readFileSync(path.join(__dirname,'..','..','questionbank','data','elements.json'),'utf8')).elements;E.forEach(e=>{if(e.symbol in MASS&&typeof e.mass==='number'){MASS[e.symbol]=e.mass;fromBank++}})}catch(e){}
function molarMass(f){const st=[{}];const add=(o,el,k)=>o[el]=(o[el]||0)+k;let i=0;
 while(i<f.length){const ch=f[i];if(ch==='('){st.push({});i++;continue}
  if(ch===')'){i++;let d='';while(/\d/.test(f[i]||''))d+=f[i++];const top=st.pop();for(const k in top)add(st[st.length-1],k,top[k]*(+d||1));continue}
  let el=ch;i++;while(/[a-z]/.test(f[i]||''))el+=f[i++];let d='';while(/\d/.test(f[i]||''))d+=f[i++];add(st[st.length-1],el,+d||1)}
 let m=0;for(const k in st[0]){if(!(k in MASS))throw 'no mass '+k;m+=MASS[k]*st[0][k]}return m}
const MM={};for(const S of SALTS){MM[S.a]=molarMass(S.a);near(S.mm,MM[S.a],0.0006,'molar mass '+S.a);
 /* the salt's ions must balance its charge */ const z=t=>{const m=t.match(/([⁺⁻])$/);if(!m)return 0;const d=t.match(/([¹²³⁴])[⁺⁻]$/);return (d?'¹²³⁴'.indexOf(d[1])+1:1)*(m[1]==='⁺'?1:-1)};n++;if(S.m*z(S.cat)+S.n*z(S.an)!==0)bad('charge balance '+S.a)}
const saltBy=a=>SALTS.find(s=>s.a===a);
/* ---------- Δn and K from RX, counted here ---------- */
const keep=e=>e[2]==='g'||e[2]==='aq';
const myK=(r,c)=>r.R.filter(keep).reduce((p,e)=>p*c[e[1]]**e[0],1)/r.L.filter(keep).reduce((p,e)=>p*c[e[1]]**e[0],1);
const myDn=r=>r.R.filter(e=>e[2]==='g').reduce((s,e)=>s+e[0],0)-r.L.filter(e=>e[2]==='g').reduce((s,e)=>s+e[0],0);
/* ---------- equation ledger for "add the reactions" ---------- */
function ledger(eq,sign,acc){const [l,r]=eq.split('⇌');const side=(t,sg)=>t.split(' + ').map(x=>x.trim()).forEach(x=>{const m=x.match(/^(\d+)?\s*(.+)$/);acc[m[2]]=(acc[m[2]]||0)+sg*(+m[1]||1)});side(l,-sign);side(r,sign);return acc}
for(const s of KSUM){const sum=ledger(s.b,s.inv?-1:1,ledger(s.a,1,{})),t=ledger(s.t,1,{});const keys=new Set([...Object.keys(sum),...Object.keys(t)]);
 n++;for(const k of keys)if((sum[k]||0)!==(t[k]||0)){bad(`KSUM does not add up to "${s.t}" at ${k}`);break}}
/* ---------- re-solve one question ---------- */
const shown=(q)=>q.prompt+(q.html||'');
const seen={};
function verify(q,where){const c=q.chk;if(!c)return;seen[c.t]=(seen[c.t]||0)+1;
 switch(c.t){
  case'qk':{const r=RX.find(x=>x.id===c.rid),Q=myK(r,c.c),ratio=Q/c.K;n++;const want=ratio<0.3?'R':ratio>3?'L':(ratio>0.95&&ratio<1.05)?'0':'?';
   if(want==='?')bad(`${where} qk borderline Q/K = ${ratio}`);else if(want!==c.ans)bad(`${where} qk key ${c.ans}, re-solved ${want}`);
   n++;if(!q.answer.startsWith({R:'Q < K',L:'Q > K','0':'Q = K'}[want]))bad(`${where} qk answer text "${q.answer}"`);
   n++;if(!shown(q).includes(nf(c.K,2)))bad(`${where} qk K not shown`);break}
  case'kp':{const r=RX.find(x=>x.id===c.rid),f=(0.08206*c.T)**myDn(r);near(q.answer,c.toKp?c.K*f:c.K/f,1e-9,where+' Kp/Kc '+c.rid);n++;if(!shown(q).includes(nf(c.K,2))||!shown(q).includes(c.T+' K'))bad(where+' kp givens not shown');break}
  case'scale':near(q.answer,c.K**c.n,1e-9,where+' scaled K n='+c.n);break;
  case'sum':near(q.answer,c.inv?c.K1/c.K2:c.K1*c.K2,1e-9,where+' summed K');break;
  case'iceK':{const r=RX.find(x=>x.id===c.rid),sp=[...r.L.map(e=>[e[1],e[0],-1]),...r.R.map(e=>[e[1],e[0],1])],k=sp.find(s=>s[0]===c.kn);
   const x=k[2]>0?c.E/k[1]:(c.I[c.kn]-c.E)/k[1],E={};sp.forEach(([f,co,sg])=>E[f]=c.I[f]+sg*co*x);
   n++;if(Object.values(E).some(v=>v<0.0995))bad(where+' ice E below 0.100 (sig figs)');near(q.answer,myK(r,E),1e-6,where+' ICE K '+c.rid);break}
  case'iceX':{const sp=c.sp,init=[c.a,c.b];let ri=0;const I=sp.map(s=>s[2]<0?init[ri++]:0);
   const Kx=x=>{let top=1,bot=1;sp.forEach(([f,co,sg],i)=>{const v=I[i]+sg*co*x;if(sg>0)top*=v**co;else bot*=v**co});return top/bot};
   const lim=Math.min(...sp.map(([f,co,sg],i)=>sg<0?I[i]/co:Infinity))*(1-1e-12),x=bis(t=>Kx(t)-c.K,0,lim);
   const s=sp[c.ask],val=s[2]<0?I[c.ask]-s[1]*x:s[1]*x;near(q.answer,val,1e-6,where+' ICE x '+c.f);
   (q.alts||[]).forEach(a=>near(a,val,0.012,where+' small-x shortcut close enough to exact '+c.f));break}
  case'iceCan':{const base=Math.min(c.a,c.b),ap=c.f==='AB'?Math.sqrt(c.K*c.a):c.f==='A2B'?Math.sqrt(c.K*c.a/4):Math.sqrt(c.K*c.a*c.b)/2,pct=ap/base*100;
   n++;if(c.ok!==(pct<5))bad(`${where} 5% call ${c.ok} but x/C = ${pct.toFixed(2)}%`);n++;if(pct>1&&pct<12)bad(where+' 5% case too close to call '+pct);
   n++;if(!q.answer.startsWith(pct<5?'Yes: K is tiny':'No: x is too big'))bad(where+' 5% answer text '+q.answer);break}
  case'kspFromS':{const S=saltBy(c.a),s=c.gL?c.given/MM[S.a]:c.given;near(q.answer,S.m**S.m*S.n**S.n*s**(S.m+S.n),0.002,where+' Ksp from s '+S.a);break}
  case'sFromKsp':{const S=saltBy(c.a),s=bis(t=>(S.m*t)**S.m*(S.n*t)**S.n-S.ksp,0,1);near(q.answer,c.gL?s*MM[S.a]:s,0.002,where+' s from Ksp '+S.a);break}
  case'common':{const S=saltBy(c.a),s=bis(t=>(S.m*t+(c.onCat?c.C:0))**S.m*(S.n*t+(c.onCat?0:c.C))**S.n-S.ksp,0,1);near(q.answer,s,1e-6,where+' common ion '+S.a);
   (q.alts||[]).forEach(a=>near(a,s,0.012,where+' common-ion shortcut close enough '+S.a));break}
  case'ppt':{const S=saltBy(c.a),M=c.c1*c.V1/(c.V1+c.V2),X=c.c2*c.V2/(c.V1+c.V2),r=M**S.m*X**S.n/S.ksp;n++;if(c.yes!==(r>1))bad(`${where} ppt key ${c.yes}, Q/Ksp = ${r}`);
   n++;if(r>0.2&&r<5)bad(where+' ppt too close to call');n++;if(q.answer.startsWith('Yes: Q >')!==c.yes)bad(where+' ppt answer text');break}
  case'sel':{const A=saltBy(c.a),B=saltBy(c.b),sc=A.cat===B.cat,need=S=>sc?bis(t=>t**S.m*c.c**S.n-S.ksp,0,10):bis(t=>c.c**S.m*t**S.n-S.ksp,0,10);
   const first=need(A)<need(B)?A:B;n++;if(first.a!==c.first)bad(`${where} which first: key ${c.first}, re-solved ${first.a}`);n++;if(q.answer!==first.f+' forms first')bad(where+' sel answer text');break}
  case'kf':{const y=bis(t=>{const cx=c.CM-t,L=c.L0-c.n*cx;return -(cx/(t*L**c.n)-c.kf)},1e-300,c.CM);/* Kf(y) falls as y rises */near(q.answer,y,0.005,where+' free metal ion');break}
  case'couple':{const S=saltBy(c.a);near(q.answer,S.ksp*c.kf,1e-9,where+' K = Ksp × Kf');break}
  case'dissolve':{const S=saltBy(c.a),K=S.ksp*c.kf,s=bis(t=>t*t/(c.L0-2*t)**2-K,0,c.L0/2*(1-1e-12));near(q.answer,s,1e-6,where+' solubility in ligand '+S.a);break}
  default:bad(where+' unknown chk '+c.t)}}
/* ---------- general checks + re-solve, over many random questions ---------- */
function general(q,where){const all=[q,q.then].filter(Boolean);
 for(const z of all){n++;const txt=[z.prompt,z.html,z.hint,z.why,z.stepHtml,...(z.options||[]),...Object.values(z.whys||{}),...(z.slips||[]).map(s=>s[1])].join(' ');
  if(/undefined|NaN|Infinity|\[object/.test(txt))bad(`${where} bad text in ${z.item}: ${txt.slice(0,160)}`);
  if(!z.prompt||!z.hint||!z.why)bad(where+' missing prompt/hint/why '+z.item);if(!z.topic)bad(where+' no topic '+z.item);
  if(z.type==='num'){const sh=nf(z.answer,z.sf);if(!(z.answer>0)||!isFinite(z.answer))bad(`${where} bad answer ${z.item} ${z.answer}`);
   else{if(NUM.sfCount(sh)!==z.sf)bad(`${where} shown ${sh} has wrong sig figs (${z.sf})`);if(rel(NUM.parseValue(sh),Number(z.answer.toPrecision(z.sf)))>1e-9)bad(`${where} shown ${sh} != ${z.answer}`)}
   (z.slips||[]).forEach(([v,m])=>{if(!m)bad(where+' slip without message')});verify(z,where)}
  else if(z.type==='mc'){if(!z.options.includes(z.answer))bad(where+' answer missing');if(new Set(z.options).size!==z.options.length)bad(where+' duplicate options '+z.options);
   z.options.forEach(o=>{if(o!==z.answer&&!z.whys[o])bad(`${where} no reason for "${o}"`)});verify(z,where)}
  else if(z.type==='build'){z.rows.forEach((x,i)=>z.st[i]={p:x.want,e:x.want==='out'?1:x.coef});if(kbErrors(z).length)bad(where+' correct Ksp build rejected');
   const o=z.rows.findIndex(x=>x.want==='out');if(o>=0){z.st[o]={p:'top',e:1};if(!kbErrors(z).length)bad(where+' kept a solid in K')}}}
 if(q.then&&q.item==='ice.change'){/* the right Change row: reactants −coef·x, products +coef·x, in column order */
  const sp=q.html.match(/<th scope="col">\[(.*?)\]<\/th>/g).map(t=>t.replace(/<[^>]+>|\[|\]/g,''));const r=RX.find(x=>x.id===q.then.chk.rid);
  const want=sp.map(f=>{const L=r.L.find(e=>e[1]===f),R=r.R.find(e=>e[1]===f),e=L||R;return (L?'−':'+')+(e[0]===1?'':e[0])+'x'}).join(', ');n++;if(q.answer!==want)bad(`${where} change row ${q.answer} vs ${want}`)}}
const N=+process.env.N||2500;
for(const [name,g] of Object.entries({'mode ice':GEN.ice,'mode ksp':GEN.ksp,'quiz':GEN.quiz,qkQ,kpQ,kManQ,'iceFindK':()=>iceFindK(true),'iceX':()=>iceX(true,'x'),'iceSq':()=>iceX(false,'sq'),kspBuildQ,kspFromSQ,sFromKspQ,commonIonQ,pptQ,selQ,complexQ,coupledQ}))
 for(let i=0;i<N;i++){let q;try{q=g()}catch(e){bad(name+' throws '+e.message);break}general(q,name)}
for(const t of QUIZ_PLAN_1B)for(let i=0;i<300;i++){const q=topicQ(t);n++;if(q.then||q.task)bad('Skill Check question has a step/task: '+t);general(q,'quiz '+t)}
/* every fixed concept question: one right answer, reasons for the others; the worked numbers in the AgCl vs Ag₂CrO₄ item */
for(const it of [...IDEAS13,...IDEAS15]){n++;if(it.c.filter(c=>c[1]).length!==1)bad('idea needs one right answer: '+it.p);it.c.forEach(c=>{if(!c[2])bad('idea reason missing: '+c[0])})}
{const sA=Math.sqrt(1.6e-10),sB=bis(t=>(2*t)**2*t-9.0e-12,0,1),it=IDEAS15.find(x=>/Ag₂CrO₄/.test(x.p));n++;if(!(it.c[0][0].includes(nf(sB,2))&&it.c[0][0].includes(nf(sA,2))&&sB>sA))bad('AgCl vs Ag₂CrO₄ numbers '+nf(sA,2)+' '+nf(sB,2))}
/* the 3A side is unchanged: no 1B mode or topic in a 3A Skill Check */
setCourse('3A');for(let i=0;i<300;i++){const q=GEN.quiz();n++;if(['qk','kp','ice','smallx','ksp','common','ppt','complex','lec'].includes(q.topic))bad('3A quiz drew a 1B topic '+q.topic)}
for(const t of ['qk','kp','scale','sum','iceK','iceX','iceCan','kspFromS','sFromKsp','common','ppt','sel','kf','couple','dissolve']){n++;if(!(seen[t]>=50))bad('re-solved too few '+t+' questions: '+(seen[t]||0))}
console.log('re-solved per type:',JSON.stringify(seen));console.log(`molar masses: ${fromBank} of ${Object.keys(MASS).length} elements from questionbank/data/elements.json`);console.log(fails?`${fails} problems`:`OK · ${n} checks (CHEM 1B: K, Q & ICE + Solubility & Ksp)`);process.exit(fails?1:0);
