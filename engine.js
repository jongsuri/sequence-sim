var FZ=1; /* 글자 크기 배율 */
/* ===== 엔진: 화면과 무관한 계산 =====
   회로 = {parts:[{id,type,x,y,o:{설정}}], wires:[{a:"X1.3",b:"GL.1",c:색}]}
   전압은 3상 벡터(실수, 허수)로 계산. R 기준, S는 120도 늦고 T는 120도 빠름 */
const VP={R:[220,0],S:[-110,-190.526],T:[-110,190.526],N:[0,0]};
const typ=p=>TYPES[p.type];
const T=p=>{const t=typ(p).terms;return typeof t==='function'?t(p):t};
const W=p=>{const w=typ(p).w;return typeof w==='function'?w(p):w};
const H=p=>typ(p).h;
const opt=(p,k)=>p.o?.[k]??typ(p).set?.find(s=>s.k===k)?.v;
const rated=p=>+(opt(p,'volt')??typ(p).volt??220);
function uf(){const p=Object.create(null);const f=x=>{if(p[x]===undefined)p[x]=x;while(p[x]!==x)x=p[x]=p[p[x]];return x};return{f,u:(a,b)=>{p[f(a)]=f(b)}}}
const ctOf=p=>{const c=typ(p).ct;return typeof c==='function'?c(p):c||[]};
/* 단자대, 퓨즈, 전류계처럼 전기가 그대로 지나는 길 */
const thru=(p,c)=>(c.k==='link'||c.k==='wire')&&!(typ(p).poles&&opt(p,'src')!=='off');
/* 2차 전원의 두 줄 이름: [부품, 단자, 이름, 낮은쪽인가] */
const rails2=parts=>{const o=[];let k=0;for(const p of parts){const t=typ(p).out;if(!t)continue;const n=k++?k:'',v=t.v(p);o.push([p,t.hi,v+'V'+n,0],[p,t.lo,'0V'+n,1])}return o};
const closed=(p,s)=>ctOf(p).filter(c=>c.on(s||{},p));

/* ac가 참이면 직류 전원을 0으로 두고 교류만 푼다 (테스터용) */
function solve(doc,st,ac){
  const U=uf(),UA=uf(),E=[],M=[],src=[],keys=[];
  doc.wires.forEach((w,i)=>{E.push([w.a,w.b,i]);U.u(w.a,w.b);UA.u(w.a,w.b)});
  for(const p of doc.parts){const id=p.id+'.',t=typ(p),s=st[p.id];
    for(const n in T(p)){keys.push(id+n);U.f(id+n);UA.f(id+n)}
    for(const c of closed(p,s)){const a=id+c.a,b=id+c.b;E.push([a,b,-1]);UA.u(a,b);if(c.m)M.push([a,b,p.id,c.a]);else U.u(a,b)}
    if(t.poles&&opt(p,'src')!=='off')for(const h of t.poles)src.push([id+'1'+h,h])}
  /* 단락: 서로 다른 상이 부하 없이 만난 경우 */
  const ph={};for(const[k,h]of src){const r=UA.f(k);if(ph[r]&&ph[r][1]!==h)return{short:{wires:shortPath(E,ph[r][0],src.filter(x=>x[1]===h).map(x=>x[0])),ph:[ph[r][1],h]},v:()=>null,dv:()=>0,load:{},I:{},root:U.f,xs:[]};ph[r]??=[k,h]}
  const vol=Object.create(null);for(const[k,h]of src)vol[U.f(k)]=VP[h];
  /* 변압기와 직류 전원 장치의 2차 쪽: 1차와 떨어져 있어 기준점(#g)에 아주 약하게 묶어 둔다 */
  const X2=[],xs=[];for(const p of doc.parts)for(const q of typ(p).src2?.(p,st[p.id]||{})||[]){const f=n=>U.f(p.id+'.'+n);if(f(q.hi)===f(q.lo))xs.push(p.id);X2.push({...q,hi:f(q.hi),lo:f(q.lo),a:q.a&&f(q.a),b:q.b&&f(q.b)})}
  if(X2.length)vol['#g']=[0,0];
  const G=[],loads=[];let gm=2000;for(const p of doc.parts)for(const l of typ(p).loads?.(p,st[p.id]||{})||[])gm=Math.max(gm,l[2]*600);
  for(const[a,b,id,c]of M)G.push([U.f(a),U.f(b),gm,id,c]);
  for(const p of doc.parts){const f=typ(p).loads;if(!f)continue;f(p,st[p.id]||{}).forEach((l,i)=>{const a=U.f(p.id+'.'+l[0]),b=U.f(p.id+'.'+l[1]);loads.push([p.id,i,a,b,l[2]]);if(a!==b)G.push([a,b,l[2]])})}
  for(const q of X2){G.push([q.lo,'#g',1e-7]);if(q.hi!==q.lo)G.push([q.hi,q.lo,q.k==='dc'?100:1e-9])}
  const seen=Object.assign(Object.create(null),vol),unk=[];let grow=true;
  while(grow){grow=false;for(const[a,b]of G){if(seen[a]&&!seen[b]){seen[b]=1;unk.push(b);grow=true}else if(seen[b]&&!seen[a]){seen[a]=1;unk.push(a);grow=true}}}
  const n=unk.length;
  if(n){const ix=Object.create(null);unk.forEach((k,i)=>ix[k]=i);const A=unk.map(()=>new Float64Array(n+2));
    for(const[a,b,g]of G){if(a===b)continue;for(const[x,y]of[[a,b],[b,a]]){const i=ix[x];if(i===undefined)continue;A[i][i]+=g;const j=ix[y];if(j!==undefined)A[i][j]-=g;else if(vol[y]){A[i][n]+=g*vol[y][0];A[i][n+1]+=g*vol[y][1]}}}
    for(const q of X2){if(q.hi===q.lo&&q.k==='dc')continue;
      if(q.k==='dc'){for(const[x,z]of[[q.hi,1],[q.lo,-1]])if(ix[x]!==undefined)A[ix[x]][n]+=ac?0:z*100*q.v}
      else{const C=[[q.a,q.n],[q.b,-q.n],[q.hi,-1],[q.lo,1]];for(const[x,u]of C){const i=ix[x];if(i===undefined)continue;for(const[y,w]of C){const j=ix[y],g=100*u*w;if(j!==undefined)A[i][j]+=g;else if(vol[y]){A[i][n]-=g*vol[y][0];A[i][n+1]-=g*vol[y][1]}}}}}
    for(let i=0;i<n;i++){let q=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[q][i]))q=r;if(q!==i)[A[i],A[q]]=[A[q],A[i]];const d=A[i][i];if(Math.abs(d)<1e-12)continue;
      for(let r=i+1;r<n;r++){const f=A[r][i]/d;if(f)for(let c=i;c<n+2;c++)A[r][c]-=f*A[i][c]}}
    const X=unk.map(()=>[0,0]);for(let i=n-1;i>=0;i--)for(let z=0;z<2;z++){let v=A[i][n+z];for(let c=i+1;c<n;c++)v-=A[i][c]*X[c][z];X[i][z]=Math.abs(A[i][i])<1e-12?0:v/A[i][i]}
    unk.forEach((k,i)=>vol[k]=X[i])}
  const v=k=>vol[U.f(k)]||null,d=(a,b)=>a&&b?[a[0]-b[0],a[1]-b[1]]:[0,0],mag=z=>Math.hypot(z[0],z[1]);
  const load={},I={},live=new Set;
  for(const[id,i,a,b,g]of loads){const z=d(vol[a],vol[b]),m=mag(z);(load[id]??=[])[i]={v:m,i:m*g,z};if(m*g>.002){live.add(a);live.add(b)}}
  for(const[a,b,g,id,c]of G)if(id){const i=mag(d(vol[a],vol[b]))*g;(I[id]??={})[c]=i;if(i>.002){live.add(a);live.add(b)}}
  return{v,dv:(a,b)=>mag(d(v(a),v(b))),load,I,root:U.f,live,xs,parts:doc.parts,st}}

function shortPath(E,a,B){
  const adj={};E.forEach(([x,y,i])=>{(adj[x]??=[]).push([y,i]);(adj[y]??=[]).push([x,i])});
  const prev={[a]:null},q=[a];
  while(q.length){const k=q.shift();if(B.includes(k)){const w=[];let c=k;while(prev[c]){if(prev[c][1]>=0)w.push(prev[c][1]);c=prev[c][0]}return w}
    for(const[m,i]of adj[k]||[])if(!(m in prev)){prev[m]=[k,i];q.push(m)}}
  return[]}

function initState(doc,on){const st={_env:{temp:22,level:60,hour:8,lux:500}};for(const p of doc.parts)st[p.id]={...(typ(p).init?.(p)||{}),on:typ(p).poles?!!on:!!typ(p).on0};return st}
/* 코일처럼 즉시 바뀌는 것들. 한 번에 하나씩 바꾸고 다시 계산 */
function flip(doc,st,r,done){for(const p of doc.parts){const f=typ(p).flip;if(f&&!done?.has(p.id)&&f(p,st[p.id],r,st._env))return p.id}return null}
function tick(doc,st,dt){
  const done=new Set;let r=solve(doc,st),id;
  while(!r.short&&(id=flip(doc,st,r,done))){done.add(id);r=solve(doc,st)}
  if(!r.short){let ch=false;/* 누전: 절연이 나쁜 부하에 전압이 걸렸는가 */st._env.leak=doc.parts.some(p=>opt(p,'leak')==='on'&&(r.load[p.id]||[]).some(l=>l.v>90));for(const p of doc.parts)if(typ(p).adv?.(p,st[p.id],r,dt,st._env))ch=true;
    envStep(doc,st,dt);if(ch)r=solve(doc,st)}
  return{r,flips:[...done]}}
function envStep(doc,st,dt){
  const e=st._env;let heat=0,fill=0,out=0,drain=false,cold=0;
  /* 타임스위치가 있으면 2초를 1시간으로 본다 */
  if(doc.parts.some(p=>p.type==='tsw'&&st[p.id].on))e.hour=(e.hour+dt/2)%24;
  for(const p of doc.parts){if(p.type==='heater'&&st[p.id].hot)heat+=opt(p,'w')/1000;if(p.type==='heater3'&&st[p.id].hot)heat+=opt(p,'kw');if(p.type==='motor1'){const o=opt(p,'wt')==='out';if(o)drain=true;if(st[p.id].spd>.5)o?out++:fill++}
    if(p.type==='sol'&&st[p.id].open)opt(p,'use')==='fill'?fill++:opt(p,'use')==='cold'&&cold++}
  e.temp+=(heat*4-cold*1.6-(e.temp-22)*.05)*dt;
  /* 급수: 펌프나 밸브가 열리면 오르고 평소에는 쓰는 만큼 내려간다. 배수: 물이 계속 들어오고 펌프가 돌면 내려간다 */
  e.level=Math.max(0,Math.min(100,e.level+(drain?(fill?14:5)-out*14:fill?14:-5)*dt))}
/* 안정될 때까지 진행. 타이머는 다음 동작 시점으로 건너뜀 */
function settle(doc,st,jumps=4){
  let r,ev=[];
  for(let j=0;j<=jumps;j++){let k=0,id;
    for(;;){r=solve(doc,st);if(r.short)return{r,stable:true,ev};id=flip(doc,st,r);if(!id)break;if(++k>40)return{r,stable:false,ev}}
    ev.push(r);
    let next=1e9;for(const p of doc.parts){const w=typ(p).wait?.(p,st[p.id]);if(w>0)next=Math.min(next,w)}
    if(next===1e9||j===jumps)break;
    for(const p of doc.parts)typ(p).wait&&typ(p).adv(p,st[p.id],r,next+.001,st._env)}
  return{r,stable:true,ev}}

/* 회로 점검: 누를 수 있는 경우를 돌려 봄 */
function explore(doc){
  const inp=doc.parts.filter(p=>typ(p).alts),wired=new Set(doc.wires.flatMap(w=>[w.a,w.b])),L=doc.parts.filter(p=>typ(p).loads&&!typ(p).meter&&!(typ(p).free&&typ(p).loads(p,{}).every(l=>typ(p).free.includes(l[0])&&!wired.has(p.id+'.'+l[0]))));
  const A=inp.map(p=>typ(p).alts(p)),prod=A.reduce((s,a)=>s*a.length,1),combos=[];
  const rec=(i,c,dev)=>{if(i===inp.length){combos.push([...c]);return}A[i].forEach((_,k)=>{if(k&&dev>=(prod<=96?9:2))return;c[i]=k;rec(i+1,c,dev+(k?1:0))})};rec(0,[],0);
  const mem=doc.parts.filter(p=>typ(p).flip),key=s=>mem.map(p=>(s[p.id].on?1:0)+(s[p.id].done?2:0)).join('');
  const lit=new Set,maxV={},shorts=[],chat=[],loss=new Set,s0=initState(doc,true),seen=new Set([key(s0)]),q=[s0];let count=0;const t0=Date.now();
  while(q.length&&count<900&&Date.now()-t0<2500){const base=q.shift();
    for(const c of combos){if(++count>900)break;const s=JSON.parse(JSON.stringify(base));inp.forEach((p,i)=>A[i][c[i]].f(s[p.id],s._env));
      const who=inp.map((p,i)=>c[i]?A[i][c[i]].n:null).filter(Boolean),{r,stable,ev}=settle(doc,s);
      const on=doc.parts.filter(p=>typ(p).coil&&s[p.id].on).map(p=>p.id);
      if(!stable){if(chat.length<3&&!chat.some(x=>x.join()===who.join()))chat.push(who);continue}
      for(const e of ev)for(const p of L){const l=e.load[p.id];if(!l)continue;const v=Math.max(...l.map(z=>z.v)),lo=Math.min(...l.map(z=>z.v));maxV[p.id]=Math.max(maxV[p.id]||0,v);
        if(typ(p).main&&l.length===3){if(lo>150)lit.add(p.id);else if(v>150)loss.add(p.id)}else if(v>=rated(p)*.8)lit.add(p.id)}
      if(r.short){if(shorts.length<4&&!shorts.some(x=>x.who.every(w=>who.includes(w))))shorts.push({who,on,wires:r.short.wires,ph:r.short.ph});continue}
      for(const id of r.xs)if(shorts.length<4&&!shorts.some(x=>x.id===id))shorts.push({id,who,on,wires:[],ph:['V','0V']});
      const k=key(s);if(!seen.has(k)&&seen.size<40){seen.add(k);q.push(s)}}}
  const used=wired,open=[];
  for(const p of L){const need=new Set(typ(p).loads(p,{}).flatMap(l=>[l[0],l[1]]).filter(n=>n in T(p)));const o=[...need].filter(n=>!used.has(p.id+'.'+n)&&!typ(p).free?.includes(n));if(o.length)open.push([p.id,o])}
  return{shorts,chat,open,loss:[...loss].filter(id=>!open.some(o=>o[0]===id)),
    over:L.filter(p=>maxV[p.id]>rated(p)*1.25&&!typ(p).main).map(p=>[p.id,Math.round(maxV[p.id])]),
    never:L.filter(p=>!lit.has(p.id)&&!loss.has(p.id)&&!open.some(o=>o[0]===p.id)).map(p=>[p.id,Math.round(maxV[p.id]||0)]),count}}

/* ===== 배선 도우미 ===== */
const deg=(doc,t)=>doc.wires.reduce((s,w)=>s+(w.a===t)+(w.b===t),0);
const partOf=(doc,t)=>doc.parts.find(p=>p.id===t.split('.')[0]);
const termPos=(doc,t)=>{const p=partOf(doc,t);if(!p)return null;const q=T(p)[t.split('.')[1]];return q?{x:p.x+q[0],y:p.y+q[1],d:q[2],p}:null};
const joined=(doc,a,b)=>{const U=uf();doc.wires.forEach(w=>U.u(w.a,w.b));return U.f(a)===U.f(b)};
const netOf=(nets,t)=>{for(const n in nets)if(nets[n].includes(t))return n;return null};
function nextWire(les,doc){
  const U=uf();doc.wires.forEach(w=>U.u(w.a,w.b));
  for(const n of les.order||Object.keys(les.nets)){const N=les.nets[n],r0=U.f(N[0]);const A=N.filter(t=>U.f(t)===r0&&deg(doc,t)<2),B=N.filter(t=>U.f(t)!==r0&&deg(doc,t)<2);if(!B.length)continue;
    let best=null;for(const a of A)for(const b of B){const p=termPos(doc,a),q=termPos(doc,b),d=Math.abs(p.x-q.x)+Math.abs(p.y-q.y)+(p.d!==q.d?20:0);if(!best||d<best.d)best={a,b,d,net:n}}
    return best}
  return null}
const netDone=(nets,doc,n)=>{const U=uf();doc.wires.forEach(w=>U.u(w.a,w.b));return nets[n].every(t=>U.f(t)===U.f(nets[n][0]))};
const total=les=>Object.values(les.nets).reduce((s,t)=>s+t.length-1,0);
/* 전선에서 선번호별 단자 묶음 만들기 */
function netsFrom(doc){
  const U=uf(),m=new Map;doc.wires.forEach(w=>U.u(w.a,w.b));
  doc.wires.forEach(w=>{const r=U.f(w.a);if(!m.has(r))m.set(r,new Set);m.get(r).add(w.a).add(w.b)});
  const out={};let k=0;const isN=S=>[...S].some(t=>{const p=partOf(doc,t);return p&&typ(p).poles&&/^[12]N$/.test(t.split('.')[1])});
  const rest=[];for(const S of m.values())if(isN(S))out['N'+(out.N?++k+"'":'')]=[...S];else rest.push(S);
  k=0;for(const S of rest)out[++k]=[...S];return out}
