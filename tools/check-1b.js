/* node tools/check-1b.js : re-solves every CHEM 1B question (K, Q & ICE; Solubility & Ksp; the 1B Skill Check)
   with its OWN math, independent of the game's formulas:
   - Q vs K, Kp = Kc(RT)^Δn (Δn counted here from the phases), K for scaled or added reactions (the added equations are balanced species by species)
   - ICE tables: x from the measured concentration; small-x / quadratic / perfect-square answers by bisection on the K expression; the 5% call
   - ICE Tables mode: every box of the typed table (direction from its own Q vs K), the right method (its own linear / perfect-square /
     5%-rule tests), x by bisection, tables from one measured value, the 5% check; correct typed tables pass and broken ones fail
   - Ksp ⇄ molar solubility (bisection), g/L with molar masses computed here from questionbank/data/elements.json, common ion (bisection),
     will a precipitate form (dilution + Q), which solid forms first, free metal ion with Kf (exact bisection), K = Ksp × Kf and solubility in a ligand
   Every generated question also gets the general checks (answer shown with the right sig figs, a reason for each wrong choice, no undefined/NaN text). */
const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..',process.argv[2]||'index.html'),'utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
global.state={labSys:null};global.window={};global.location={search:''};
(0,eval)(scripts.slice(0,4).join('\n;\n').replace('const GEN={','var GEN={')+
 ';Object.assign(globalThis,{GEN,topicQ,QUIZ_PLAN_1B,nf,NUM,RX,SALTS,CPLX,KSUM,IDEAS13,IDEAS15,kbErrors,qkQ,kpQ,kManQ,iceFindK,iceX,kspBuildQ,kspFromSQ,sFromKspQ,commonIonQ,pptQ,selQ,complexQ,coupledQ,tblSetupQ,tblNumQ,tblKspQ,tblBigQ,tblPctQ,parseLin,iceFillErrors,setCourse:c=>{COURSE=c}})');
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
   n++;if(!shown(q).includes(nf(c.K,3)))bad(`${where} qk K not shown`);
   /* v6.2: Q and K on screen agree exactly when the key is Q = K, and clearly differ otherwise */
   n++;const qs=nf(Q,3),ks=nf(c.K,3);if(c.ans==='0'?qs!==ks:qs===ks)bad(`${where} qk shows Q = ${qs}, K = ${ks} with key ${c.ans}`);break}
  case'kp':{const r=RX.find(x=>x.id===c.rid),f=(0.08206*c.T)**myDn(r);near(q.answer,c.toKp?c.K*f:c.K/f,1e-9,where+' Kp/Kc '+c.rid);n++;if(!shown(q).includes(nf(c.K,2))||!shown(q).includes(c.T+' K'))bad(where+' kp givens not shown');break}
  case'scale':{near(q.answer,c.K**c.n,1e-9,where+' scaled K n='+c.n);
   /* v6.2: forgetting to flip a reversed reaction gets the reversing reason, not the coefficient one */
   if(c.n<0){n++;const sl=q.slips.find(([v])=>Math.abs(v-c.K**-c.n)<=1e-9*Math.abs(v));if(!sl||!/reversed/.test(sl[1]))bad(where+' scale n='+c.n+' forgot-to-flip reason')}break}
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
  case'kspFromS':{n++;if(c.a==='Fe(OH)3')bad(where+' Fe(OH)3 in a pure-water item');const S=saltBy(c.a),s=c.gL?c.given/MM[S.a]:c.given;near(q.answer,S.m**S.m*S.n**S.n*s**(S.m+S.n),0.002,where+' Ksp from s '+S.a);break}
  case'sFromKsp':{n++;if(c.a==='Fe(OH)3')bad(where+' Fe(OH)3 in a pure-water item');const S=saltBy(c.a),s=bis(t=>(S.m*t)**S.m*(S.n*t)**S.n-S.ksp,0,1);near(q.answer,c.gL?s*MM[S.a]:s,0.002,where+' s from Ksp '+S.a);break}
  case'common':{const S=saltBy(c.a),s=bis(t=>(S.m*t+(c.onCat?c.C:0))**S.m*(S.n*t+(c.onCat?0:c.C))**S.n-S.ksp,0,1);near(q.answer,s,1e-6,where+' common ion '+S.a);
   (q.alts||[]).forEach(a=>near(a,s,0.012,where+' common-ion shortcut close enough '+S.a));break}
  case'ppt':{const S=saltBy(c.a),M=c.c1*c.V1/(c.V1+c.V2),X=c.c2*c.V2/(c.V1+c.V2),r=M**S.m*X**S.n/S.ksp;n++;if(c.yes!==(r>1))bad(`${where} ppt key ${c.yes}, Q/Ksp = ${r}`);
   n++;if(r>0.2&&r<5)bad(where+' ppt too close to call');n++;if(q.answer.startsWith('Yes: Q >')!==c.yes)bad(where+' ppt answer text');break}
  case'sel':{const A=saltBy(c.a),B=saltBy(c.b),sc=A.cat===B.cat,need=S=>sc?bis(t=>t**S.m*c.c**S.n-S.ksp,0,10):bis(t=>c.c**S.m*t**S.n-S.ksp,0,10);
   const first=need(A)<need(B)?A:B;n++;if(first.a!==c.first)bad(`${where} which first: key ${c.first}, re-solved ${first.a}`);n++;if(q.answer!==first.f+' forms first')bad(where+' sel answer text');break}
  case'kf':{const y=bis(t=>{const cx=c.CM-t,L=c.L0-c.n*cx;return -(cx/(t*L**c.n)-c.kf)},1e-300,c.CM);/* Kf(y) falls as y rises */near(q.answer,y,0.005,where+' free metal ion');break}
  case'couple':{const S=saltBy(c.a);near(q.answer,S.ksp*c.kf,1e-9,where+' K = Ksp × Kf');break}
  case'dissolve':{const S=saltBy(c.a),K=S.ksp*c.kf,s=bis(t=>t*t/(c.L0-2*t)**2-K,0,c.L0/2*(1-1e-12));near(q.answer,s,1e-6,where+' solubility in ligand '+S.a);break}
  case'tblFill':{const sp=mySp(c.r),Q0=sp.reduce((p,o,j)=>p*c.I[j]**(o.s*o.c),1),d=Q0<c.K?1:-1;n++;if(Math.abs(Math.log(Q0/c.K))<0.5)bad(where+' Q too close to K to call the direction');
   tblCellsOk(q,sp,c.I,d,where);
   n++;if(/with\s*[.,]|with and|\(\s*\)|  /.test(q.prompt.replace(/<[^>]+>/g,'')))bad(where+' broken start sentence: '+q.prompt);
   /* every starting amount is in the problem text */
   sp.forEach((o,j)=>{if(!c.I[j])return;n++;const t=q.prompt;if(q.mol){if(!t.includes(q.molS[j]+' mol')||rel(+q.molS[j]/+q.VS,c.I[j])>1e-9)bad(where+' moles/volume do not give I for '+o.f)}else if(!t.includes(nf(c.I[j],3))&&!t.includes(nf(c.I[j],2)))bad(where+' starting amount not in the prompt: '+o.f)});break}
  case'tblMeth':{const sp=mySp(c.r),m=myMethod(sp,c.I,c.d,c.K);n++;if(m!==c.m)bad(`${where} method key ${c.m}, re-solved ${m}`);
   /* every reason that quotes the 5% check must be true */ const sc=myShortcut(sp,c.I,c.K);
   Object.values(q.whys||{}).forEach(w=>{n++;if(sc&&/over 5%/.test(w)&&sc.pct<5)bad(where+' reason says over 5% but the shortcut is '+sc.pct.toFixed(2)+'%');if(sc&&/(under 5%|passes the 5%)/.test(w)&&sc.pct>=5)bad(where+' reason says under 5% but it is '+sc.pct.toFixed(2)+'%')});
   n++;if(!q.answer.startsWith(M_START[m]||'??'))bad(where+' method answer text '+q.answer);break}
  case'tblX':{const sp=mySp(c.r),x=myX(sp,c.I,c.d,c.K),E=sp.map((o,j)=>c.I[j]+c.d*o.s*o.c*x);n++;if(E.some(v=>!(v>0)))bad(where+' negative E');
   const exact=c.ask<0?x:E[c.ask],sc=myShortcut(sp,c.I,c.K);
   if(c.m==='small'&&c.ask>=0&&c.I[c.ask]===0){near(q.answer,sp[c.ask].c*sc.xa,1e-9,where+' small-x key = the shortcut answer');n++;if(!(q.alts||[]).some(a=>rel(a,exact)<1e-6))bad(where+' exact answer not accepted');near(q.answer,exact,0.05,where+' shortcut within 5% of exact')}
   else{near(q.answer,exact,1e-6,where+' ICE x '+c.m);(q.alts||[]).forEach(a=>near(a,q.answer,0.05,where+' shortcut within 5% of exact'))}
   /* E = I ± c·x keeps the fewest decimal places (Dr. Dan's subtraction rule); digits counted here, never just 1 */
   if(c.ask>=0&&c.I[c.ask]>0){const lp=(v,s)=>Math.floor(Math.log10(Number(v.toPrecision(s)))+1e-9)-s+1,o=sp[c.ask],p=Math.max(lp(c.I[c.ask],3),lp(o.c*x,2)),sf=String(Math.round(exact/10**p+1e-9)).length;
    n++;if(sf<2||q.sf!==sf)bad(`${where} E row sum asks for ${q.sf} sig figs, the rule leaves ${sf}`)}
   else{n++;if(q.sf!==2)bad(where+' product of x asks for '+q.sf+' sig figs')}
   /* the working shows x to 3 sig figs: that x must give the same answer */
   if(c.m!=='small'&&c.ask>=0){const xr=Number(x.toPrecision(3)),o=sp[c.ask];near(c.I[c.ask]+c.d*o.s*o.c*xr,q.answer,0.006,where+' answer from the shown x (cancellation)')}
   if(c.m==='quad'){/* own coefficients: no vanishing x² term; the shown equation gives x */
    const P=t=>{let N=1,D=1;sp.forEach((o,j)=>{const v=c.I[j]+c.d*o.s*o.c*t;if(o.s>0)N*=v**o.c;else D*=v**o.c});return N-c.K*D},c0=P(0),a=(P(1)+P(-1))/2-c0,b=(P(1)-P(-1))/2;
    n++;if(Math.abs(a)<0.01*Math.max(Math.abs(b),Math.abs(c0)))bad(where+' quadratic with a vanishing x² term');
    const mm=q.why.replace(/<[^>]+>/g,'').match(/Multiply out: (.+?)x² ([+−]) (.+?)x ([+−]) (.+?) = 0/);n++;
    if(!mm)bad(where+' no quadratic shown');else{const v=t=>NUM.parseValue(t.trim()),A=v(mm[1]),B=(mm[2]==='−'?-1:1)*v(mm[3]),C=(mm[4]==='−'?-1:1)*v(mm[5]),Dd=B*B-4*A*C;
     n++;if(!(Dd>=0&&[1,-1].some(g=>rel((-B+g*Math.sqrt(Dd))/(2*A),x)<=0.005)))bad(`${where} shown quadratic ${mm[0]} does not give x = ${x}`)}}
   break}
  case'tblNum':{const sp=mySp(c.r),o=sp[c.kj],x=Math.abs(c.Ek-c.I[c.kj])/o.c,E=sp.map((s,j)=>c.I[j]+s.s*s.c*x);n++;if(E.some(v=>v<0.0995))bad(where+' E below 0.100');
   n++;if(!q.prompt.includes(c.Ek.toFixed(3)))bad(where+' measured value not shown');
   q.cells.forEach(z=>{n++;const want=z.r==='I'?c.I[z.j]:z.r==='C'?sp[z.j].s*sp[z.j].c*x:E[z.j];if(z.e.b||Math.abs(z.e.a-want)>1e-9)bad(`${where} numeric ${z.r} box for ${sp[z.j].f}: ${z.e.a} vs ${want}`)});
   fillTry(q,where);break}
  case'tblNumK':{const sp=mySp(c.r),o=sp[c.kj],x=Math.abs(c.Ek-c.I[c.kj])/o.c,E={};sp.forEach((s,j)=>E[s.f]=c.I[j]+s.s*s.c*x);near(q.answer,myK(c.r,E),1e-6,where+' K from the E row');break}
  case'tblPct':near(q.answer,c.c*c.xs/c.I*100,1e-9,where+' percent');n++;if(/\.$/.test(nf(q.answer,2)))bad(where+' percent shown with a trailing point: '+nf(q.answer,2));n++;if(!q.prompt.includes(nf(c.xs,2)))bad(where+' shortcut x not shown');n++;if(c.pct>3&&c.pct<8)bad(where+' 5% call too close');break;
  case'tblPctOk':n++;if(c.ok!==(c.pct<5))bad(where+' 5% call');n++;if(q.answer.startsWith('Yes: under')!==(c.pct<5))bad(where+' 5% answer text');break;
  default:bad(where+' unknown chk '+c.t)}}
/* ---------- ICE Tables mode: own species list, method, x and typed-table tests ---------- */
function mySp(r){return [...r.L.filter(keep).map(e=>({f:e[1],c:e[0],s:-1})),...r.R.filter(keep).map(e=>({f:e[1],c:e[0],s:1}))]}
const M_START={small:'Drop x',quad:'Keep x',square:'Take the square root',linear:'Solve it directly',direct:'Nothing to drop'};
function myX(sp,I,d,K){const lim=Math.min(1e3,...sp.map((o,j)=>d*o.s<0?I[j]/o.c:Infinity))*(1-1e-12);
 const lq=x=>sp.reduce((t,o,j)=>t+o.s*o.c*Math.log(I[j]+d*o.s*o.c*x),0);return bis(x=>d*(lq(x)-Math.log(K)),0,lim)}
function myShortcut(sp,I,K){let A=1,p=0;sp.forEach((o,j)=>{if(I[j]>0)A*=I[j]**(o.s*o.c);else{A*=o.c**(o.s*o.c);p+=o.s*o.c}});if(!p)return null;
 const xa=(K/A)**(1/p);return {xa,pct:Math.max(...sp.map((o,j)=>I[j]>0?o.c*xa/I[j]*100:0))}}
function myMethod(sp,I,d,K){if(sp.length===2&&sp[0].c===1&&sp[1].c===1&&sp[0].s===-sp[1].s)return 'linear';if(I.every(v=>v===0))return 'direct';
 const even=s=>{const g={};sp.forEach((o,j)=>{if(o.s===s){const k=I[j]+'/'+d*o.s*o.c;g[k]=(g[k]||0)+o.c}});return Object.values(g).every(e=>e%2===0)};if(even(1)&&even(-1))return 'square';
 /* the shortcut, done here: starting amounts kept, zero boxes become c·x; K = A·x^p */
 let A=1,p=0;sp.forEach((o,j)=>{if(I[j]>0)A*=I[j]**(o.s*o.c);else{A*=o.c**(o.s*o.c);p+=o.s*o.c}});if(!p)return 'quad';
 const xa=(K/A)**(1/p),pct=Math.max(...sp.map((o,j)=>I[j]>0?o.c*xa/I[j]*100:0)),xe=myX(sp,I,d,K);
 if(pct<5){n++;if(rel(xa,xe)>0.05)bad('shortcut passes 5% but misses exact x by '+rel(xa,xe));return 'small'}return 'quad'}
const numS=v=>String(Number(v.toPrecision(4)));
function tblCellsOk(q,sp,I,d,where){n++;if(q.cols.join('|')!==sp.map(o=>o.f).join('|'))bad(where+' columns '+q.cols);
 q.cells.forEach(z=>{const o=sp[z.j],del=d*o.s*o.c,want=z.r==='I'?{a:I[z.j],b:0}:z.r==='C'?{a:0,b:del}:{a:I[z.j],b:del};n++;
  if(Math.abs(z.e.a-want.a)>1e-9||z.e.b!==want.b)bad(`${where} ${z.r} box for ${o.f}: ${JSON.stringify(z.e)} vs ${JSON.stringify(want)}`)});fillTry(q,where)}
/* a student's correct typing passes; each kind of slip is caught with a reason */
function fillTry(q,where){const typed=q.cells.map(z=>z.give?'':z.e.b?`${z.e.a?numS(z.e.a)+' ':''}${z.e.b<0?'−':'+'} ${Math.abs(z.e.b)===1?'':Math.abs(z.e.b)}x`:numS(z.e.a));
 n++;let r=iceFillErrors(q,typed);if(r.errs.length)bad(`${where} correct table rejected: ${typed.join(' | ')} → ${r.errs.map(e=>e[1]).join(' / ')}`);
 n++;r=iceFillErrors(q,q.cells.map(z=>z.t));if(r.errs.length)bad(where+' the shown answer table is rejected');
 const tryBad=(k,v,what)=>{const t=typed.slice();t[k]=v;const e=iceFillErrors(q,t);n++;if(!e.errs.some(x=>x[0]===k&&x[1]))bad(`${where} ${what} not caught: ${v}`)};
 q.cells.forEach((z,k)=>{if(z.give)return;
  if(z.r==='C'&&z.e.b)tryBad(k,`${z.e.b<0?'+':'−'} ${Math.abs(z.e.b)===1?'':Math.abs(z.e.b)}x`,'sign flip');
  if(z.r==='C'&&Math.abs(z.e.b)>1)tryBad(k,`${z.e.b<0?'−':''}x`,'missing coefficient');
  if(z.r==='E'&&z.e.a&&z.e.b)tryBad(k,`${z.e.b<0?'−':''}${Math.abs(z.e.b)===1?'':Math.abs(z.e.b)}x`,'E without I');
  if(z.r==='I'&&z.e.a)tryBad(k,numS(z.e.a*1.1),'wrong I');
  if(!z.e.b&&z.e.a)tryBad(k,numS(-z.e.a*0.9)+'x','x in a number box')})}
/* ---------- general checks + re-solve, over many random questions ---------- */
function general(q,where){const all=[];for(let z=q;z;z=z.then)all.push(z);n++;if(all.length>3)bad(where+' chain longer than 3');
 for(const z of all){n++;const txt=[z.prompt,z.html,z.hint,z.why,z.stepHtml,...(z.options||[]),...Object.values(z.whys||{}),...(z.slips||[]).map(s=>s[1])].join(' ');
  if(/undefined|NaN|Infinity|\[object/.test(txt))bad(`${where} bad text in ${z.item}: ${txt.slice(0,160)}`);
  if(!z.prompt||!z.hint||!z.why)bad(where+' missing prompt/hint/why '+z.item);if(!z.topic)bad(where+' no topic '+z.item);
  if(z.type==='num'){const sh=nf(z.answer,z.sf);if(!(z.answer>0)||!isFinite(z.answer))bad(`${where} bad answer ${z.item} ${z.answer}`);
   else{if(NUM.sfCount(sh)!==z.sf)bad(`${where} shown ${sh} has wrong sig figs (${z.sf})`);if(rel(NUM.parseValue(sh),Number((z.answer*(1+1e-12)).toPrecision(z.sf)))>1e-9)bad(`${where} shown ${sh} != ${z.answer}`)}
   (z.slips||[]).forEach(([v,m])=>{if(!m)bad(where+' slip without message')});verify(z,where)}
  else if(z.type==='mc'){if(!z.options.includes(z.answer))bad(where+' answer missing');if(new Set(z.options).size!==z.options.length)bad(where+' duplicate options '+z.options);
   z.options.forEach(o=>{if(o!==z.answer&&!z.whys[o])bad(`${where} no reason for "${o}"`)});verify(z,where)}
  else if(z.type==='build'){z.rows.forEach((x,i)=>z.st[i]={p:x.want,e:x.want==='out'?1:x.coef});if(kbErrors(z).length)bad(where+' correct Ksp build rejected');
   const o=z.rows.findIndex(x=>x.want==='out');if(o>=0){z.st[o]={p:'top',e:1};if(!kbErrors(z).length)bad(where+' kept a solid in K')}}
  else if(z.type==='icefill'){n++;if(!z.cells.length||!z.cells.every(c=>c.e&&isFinite(c.e.a)&&isFinite(c.e.b)))bad(where+' icefill cells');verify(z,where)}
  if(all.length>2&&z!==q&&!z.stepLabel)bad(where+' step without a label '+z.item)}
 if(q.then&&q.item==='ice.change'){/* the right Change row: reactants −coef·x, products +coef·x, in column order */
  const sp=q.html.match(/<th scope="col">\[(.*?)\]<\/th>/g).map(t=>t.replace(/<[^>]+>|\[|\]/g,''));const r=RX.find(x=>x.id===q.then.chk.rid);
  const want=sp.map(f=>{const L=r.L.find(e=>e[1]===f),R=r.R.find(e=>e[1]===f),e=L||R;return (L?'−':'+')+(e[0]===1?'':e[0])+'x'}).join(', ');n++;if(q.answer!==want)bad(`${where} change row ${q.answer} vs ${want}`)}}
const N=+process.env.N||2500;
for(const [name,g] of Object.entries({'mode ice':GEN.ice,'mode ksp':GEN.ksp,'quiz':GEN.quiz,qkQ,kpQ,kManQ,'iceFindK':()=>iceFindK(true),'iceX':()=>iceX(true,'x'),'iceSq':()=>iceX(false,'sq'),kspBuildQ,kspFromSQ,sFromKspQ,commonIonQ,pptQ,selQ,complexQ,coupledQ,'mode tbl':GEN.tbl,'tbl small':()=>tblSetupQ('small'),'tbl quad':()=>tblSetupQ('quad'),'tbl square':()=>tblSetupQ('square'),'tbl linear':()=>tblSetupQ('linear'),'tbl direct':()=>tblSetupQ('direct'),
  tblNumQ:()=>tblNumQ(),tblKspQ:()=>tblKspQ(),tblBigQ,tblPctQ}))
 for(let i=0;i<N;i++){let q;try{q=g()}catch(e){bad(name+' throws '+e.message);break}general(q,name)}
for(const t of QUIZ_PLAN_1B)for(let i=0;i<300;i++){const q=topicQ(t);n++;if(q.then||q.task)bad('Skill Check question has a step/task: '+t);general(q,'quiz '+t)}
/* every fixed concept question: one right answer, reasons for the others; the worked numbers in the AgCl vs Ag₂CrO₄ item */
for(const it of [...IDEAS13,...IDEAS15]){n++;if(it.c.filter(c=>c[1]).length!==1)bad('idea needs one right answer: '+it.p);it.c.forEach(c=>{if(!c[2])bad('idea reason missing: '+c[0])})}
{const sA=Math.sqrt(1.6e-10),sB=bis(t=>(2*t)**2*t-9.0e-12,0,1),it=IDEAS15.find(x=>/Ag₂CrO₄/.test(x.p));n++;if(!(it.c[0][0].includes(nf(sB,2))&&it.c[0][0].includes(nf(sA,2))&&sB>sA))bad('AgCl vs Ag₂CrO₄ numbers '+nf(sA,2)+' '+nf(sB,2))}
/* the 3A side is unchanged: no 1B mode or topic in a 3A Skill Check */
setCourse('3A');for(let i=0;i<300;i++){const q=GEN.quiz();n++;if(['qk','kp','ice','smallx','ksp','common','ppt','complex','lec'].includes(q.topic))bad('3A quiz drew a 1B topic '+q.topic)}
/* the box parser: numbers, x terms, unicode minus, E notation; junk is refused */
for(const [t,want] of [['0.250',{a:0.25,b:0}],['−2x',{a:0,b:-2}],['0.250 − 2x',{a:0.25,b:-2}],['+x',{a:0,b:1}],['x',{a:0,b:1}],['1.2e-3 + 3x',{a:0.0012,b:3}],['-x+0.5',{a:0.5,b:-1}],['0',{a:0,b:0}],['.5',{a:0.5,b:0}],['0,250',{a:0.25,b:0}],['(0.5 − x)',{a:0.5,b:-1}],['0.250 M',{a:0.25,b:0}],['0.40 atm',{a:0.4,b:0}],['0,5-2x',{a:0.5,b:-2}]]){n++;const g=parseLin(t);if(!g||g.err||Math.abs(g.a-want.a)>1e-12||g.b!==want.b)bad('parseLin '+t+' → '+JSON.stringify(g))}
for(const t of ['x2','2e','-','abc','0.25 0.5','2xx','x/2','0.5 + -x']){n++;const g=parseLin(t);if(!g||!g.err)bad('parseLin should refuse '+t+' → '+JSON.stringify(g))}
n++;if(parseLin('  ')!==null)bad('parseLin empty');
for(const t of ['qk','kp','scale','sum','iceK','iceX','iceCan','kspFromS','sFromKsp','common','ppt','sel','kf','couple','dissolve','tblFill','tblMeth','tblX','tblNum','tblNumK','tblPct','tblPctOk']){n++;if(!(seen[t]>=50))bad('re-solved too few '+t+' questions: '+(seen[t]||0))}
console.log('re-solved per type:',JSON.stringify(seen));console.log(`molar masses: ${fromBank} of ${Object.keys(MASS).length} elements from questionbank/data/elements.json`);console.log(fails?`${fails} problems`:`OK · ${n} checks (CHEM 1B: K, Q & ICE + Solubility & Ksp)`);process.exit(fails?1:0);
