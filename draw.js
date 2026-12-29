/* ===== 전선 자동 경로: 8칸 격자에서 부품을 피해 꺾임과 겹침이 적은 길을 찾음 =====
   items:[{id,x,y,w,h,terms}]  off: 단자 중심에서 선이 시작되는 거리 */
const G=8;
const itemsOf=doc=>doc.parts.map(p=>({id:p.id,x:p.x,y:p.y,w:W(p),h:H(p),terms:T(p)}));
function routeAll(items,wires,off=11){
  /* 왼쪽이나 위로 벗어난 부품이 있으면 옮겨 계산하고 되돌린다 */
  let sx=0,sy=0;for(const p of items){sx=Math.min(sx,p.x);sy=Math.min(sy,p.y)}
  if(sx<0||sy<0){sx=Math.floor(sx/G)*G;sy=Math.floor(sy/G)*G;return routeAll(items.map(p=>({...p,x:p.x-sx,y:p.y-sy})),wires,off).map(P=>P&&P.map(([x,y])=>[x+sx,y+sy]))}
  const by=Object.fromEntries(items.map(i=>[i.id,i]));let MX=0,MY=0;for(const p of items){MX=Math.max(MX,p.x+p.w);MY=Math.max(MY,p.y+p.h)}
  const pad=9,cols=Math.ceil(MX/G)+2*pad,rows=Math.ceil(MY/G)+2*pad,ix=(c,r)=>r*cols+c,block=new Uint8Array(cols*rows),hv=[new Uint8Array(cols*rows),new Uint8Array(cols*rows)];
  for(const p of items)for(let x=p.x;x<=p.x+p.w;x+=G)for(let y=p.y;y<=p.y+p.h;y+=G){const c=Math.round(x/G)+pad,r=Math.round(y/G)+pad;if(c>=0&&r>=0&&c<cols&&r<rows)block[ix(c,r)]=1}
  const DX=[1,-1,0,0],DY=[0,0,1,-1],out=wires.map(()=>null);
  const exit=t=>{const[i,n]=t.split('.'),p=by[i],q=p&&p.terms[n];if(!q)return null;const x=p.x+q[0],y=p.y+q[1],d=q[2],ey=d>0?p.y+p.h+G:p.y-G;return{c:Math.round(x/G)+pad,r:Math.round(ey/G)+pad,x,y,d}};
  const order=wires.map((w,i)=>{const a=exit(w.a),b=exit(w.b);return a&&b?[i,Math.abs(a.x-b.x)+Math.abs(a.y-b.y),a,b]:null}).filter(Boolean).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
  const N=cols*rows*4,dist=new Float64Array(N),prev=new Int32Array(N);
  for(const[i,,A,B]of order){const goal=ix(B.c,B.r),heap=[];dist.fill(1e9);prev.fill(-1);
    const push=(k,d)=>{let j=heap.push([d,k])-1;while(j){const p=j-1>>1;if(heap[p][0]<=heap[j][0])break;[heap[p],heap[j]]=[heap[j],heap[p]];j=p}};
    const pop=()=>{const t=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let j=0;for(;;){let m=2*j+1;if(m>=heap.length)break;if(m+1<heap.length&&heap[m+1][0]<heap[m][0])m++;if(heap[j][0]<=heap[m][0])break;[heap[j],heap[m]]=[heap[m],heap[j]];j=m}}return t};
    const est=(c,r)=>Math.abs(c-B.c)+Math.abs(r-B.r),sd=A.d>0?2:3,s=ix(A.c,A.r)*4+sd;dist[s]=0;push(s,est(A.c,A.r));let end=-1;
    while(heap.length){const[f,k]=pop(),cell=k>>2,dir=k&3,c=cell%cols,r=cell/cols|0,d=dist[k];if(f>d+est(c,r)+1e-6)continue;if(cell===goal){end=k;break}
      for(let n=0;n<4;n++){if((n^1)===dir)continue;const c2=c+DX[n],r2=r+DY[n];if(c2<0||r2<0||c2>=cols||r2>=rows)continue;const m=ix(c2,r2);if(block[m]&&m!==goal)continue;
        const o=n<2?0:1;let nd=d+1+(n!==dir?4:0)+(hv[o][m]?14:0)+(hv[o][cell]&&n!==dir?14:0)+(hv[1-o][m]?.6:0);if(m===goal&&n!==(B.d>0?3:2))nd+=4;
        const k2=m*4+n;if(nd<dist[k2]-1e-9){dist[k2]=nd;prev[k2]=k;push(k2,nd+est(c2,r2))}}}
    const pts=[];for(let k=end;k>=0;k=prev[k]){const cell=k>>2;pts.push([cell%cols,cell/cols|0,k&3])}pts.reverse();
    if(!pts.length)pts.push([A.c,A.r,sd],[B.c,B.r,sd]);
    pts.forEach((p,j)=>{const m=ix(p[0],p[1]);hv[p[2]<2?0:1][m]=1;if(pts[j+1])hv[pts[j+1][2]<2?0:1][m]=1});
    const P=[[A.x,A.y+A.d*off],...pts.map(p=>[(p[0]-pad)*G,(p[1]-pad)*G]),[B.x,B.y+B.d*off]],S=[P[0]];
    for(let j=1;j<P.length-1;j++){const a=S[S.length-1],b=P[j],c=P[j+1];if((a[0]===b[0]&&b[0]===c[0])||(a[1]===b[1]&&b[1]===c[1]))continue;S.push(b)}
    S.push(P[P.length-1]);out[i]=S}
  return out}
const pathD=(P,r=5)=>{let d=`M${P[0]}`;for(let i=1;i<P.length-1;i++){const[a,b,c]=[P[i-1],P[i],P[i+1]],la=Math.hypot(b[0]-a[0],b[1]-a[1]),lc=Math.hypot(c[0]-b[0],c[1]-b[1]),q=Math.min(r,la/2,lc/2)||0;
  d+=`L${b[0]-(b[0]-a[0])/(la||1)*q} ${b[1]-(b[1]-a[1])/(la||1)*q}Q${b[0]} ${b[1]} ${b[0]+(c[0]-b[0])/(lc||1)*q} ${b[1]+(c[1]-b[1])/(lc||1)*q}`}return d+`L${P[P.length-1]}`};

/* ===== 도면 기호 ===== */
const ink='var(--ink)',paper='var(--paper)';
function contactSym(x,cy,c,shut,label,nm){
  const cc=shut?'var(--hot)':ink,w=shut?3.2:2,nc=c.k==='b',bx=x+(nc?4.5:10);
  let o=`<circle cx="${x}" cy="${cy-9}" r="4" fill="${paper}" stroke="${cc}" stroke-width="${w}"/><circle cx="${x}" cy="${cy+9}" r="4" fill="${paper}" stroke="${cc}" stroke-width="${w}"/><path d="M${bx} ${cy-14}V${cy+14}" stroke="${cc}" stroke-width="${w}"/>`,lx=x+18;
  if(c.pb){o+=`<path d="M${bx} ${cy}h8m0 -6v12" stroke="${cc}" stroke-width="${w}" fill="none"/>`;lx=x+26}
  if(c.sel){o+=`<path d="M${bx} ${cy}h5" stroke="${cc}" stroke-width="${w}"/><circle cx="${bx+8}" cy="${cy}" r="3" fill="none" stroke="${cc}" stroke-width="${w}"/>`;lx=x+26}
  if(c.tm){o+=`<path d="M${bx} ${cy-5}l8 5l-8 5" stroke="${cc}" stroke-width="${w}" fill="none"/>`;lx=x+24}
  return o+`<text x="${lx}" y="${cy+4.5}">${label}</text>${nm?`<text class="nm" x="${lx}" y="${cy+17.5}">${nm}</text>`:''}`}
function loadSym(x,cy,p,on,li=0){
  const id=esc(p.id),t=typ(p).sym||p.type,f=on?typ(p).col?typ(p).col:(t==='lamp'||t==='pbl'?lampColor(p)[1]:t==='tower'?TWC['RYG'[li]][1]:t==='heater'?'#ff8a5a':'var(--wire)'):paper,st=on?' style="fill:#17191a"':'',z=p.id.length>2?' font-size="10.5px"':'';
  const txt=`<text x="${x}" y="${cy+4.5}" text-anchor="middle"${on||z?` style="${on?'fill:#17191a;':''}${z?'font-size:11px':''}"`:''}>${id}</text>`;
  if(t==='lamp'||t==='pbl'||t==='tower')return`<path d="M${x-15} ${cy-15}l30 30m0 -30l-30 30" stroke="${ink}" stroke-width="2"/><circle cx="${x}" cy="${cy}" r="14" fill="${f}" stroke="${ink}" stroke-width="2"/>${txt}`;
  if(t==='sol')return`<rect x="${x-15}" y="${cy-12}" width="30" height="24" fill="${f}" stroke="${ink}" stroke-width="2"/><path d="M${x-15} ${cy+12}L${x+15} ${cy-12}" stroke="${ink}" stroke-width="1.4" opacity=".5"/>${txt}`;
  if(typ(p).pwr||typ(p).vfd)return`<rect x="${x-16}" y="${cy-13}" width="32" height="26" rx="4" fill="${f}" stroke="${ink}" stroke-width="2"/>${txt}`;
  if(t==='heater')return`<rect x="${x-13}" y="${cy-15}" width="26" height="30" fill="${f}" stroke="${ink}" stroke-width="2"/>${txt}`;
  if(t==='bz')return`<path d="M${x-15} ${cy+13}V${cy}A15 15 0 0 1 ${x+15} ${cy}V${cy+13}Z" fill="${f}" stroke="${ink}" stroke-width="2"/>${txt}`;
  return`<circle cx="${x}" cy="${cy}" r="15" fill="${f}" stroke="${ink}" stroke-width="2"/>${txt}`}

/* ===== 보조회로(조작 회로) 도면 자동 작성 =====
   같은 전선 묶음은 가로줄, 접점과 부하는 세로로 놓는 방식 */
function ladder(parts,nets,fx){
  const nt={},U=uf(),has=Object.fromEntries(parts.map(p=>[p.id,p]));for(const n in nets){U.f(n);for(const t of nets[n])nt[t]=n}
  for(const p of parts)for(const c of ctOf(p))if(thru(p,c)){const a=nt[p.id+'.'+c.a],b=nt[p.id+'.'+c.b];if(a&&b)U.u(b,a)}
  const ph={};for(const p of parts)if(typ(p).poles&&opt(p,'src')!=='off')for(const h of typ(p).poles)for(const s of'12'){const n=nt[`${p.id}.${s}${h}`];if(n)ph[U.f(n)]=h}
  const R2=rails2(parts);for(const[p,t,l]of R2){const n=nt[p.id+'.'+t];if(n)ph[U.f(n)]??=l}
  const node=n=>ph[U.f(n)]?'@'+ph[U.f(n)]:U.f(n),E=[];
  for(const p of parts){if(typ(p).poles)continue;for(const c of ctOf(p)){if(c.k!=='a'&&c.k!=='b')continue;const a=nt[p.id+'.'+c.a],b=nt[p.id+'.'+c.b];if(a&&b&&node(a)!==node(b))E.push({p,c,ta:c.a,tb:c.b,a:node(a),b:node(b),na:a,nb:b})}
    if(typ(p).loads&&!typ(p).main?.includes('U')&&!typ(p).meter)for(const[li,[x,y]]of typ(p).loads(p,{}).entries()){const a=nt[p.id+'.'+x],b=nt[p.id+'.'+y];if(a&&b&&node(a)!==node(b))E.push({p,li,load:1,ta:x,tb:y,a:node(a),b:node(b),na:a,nb:b})}}
  /* 인버터 조작 단자: 전원과 따로 노는 무전압 입력이라 CM을 윗줄로 삼아 따로 그린다 */
  for(const p of parts)for(const[c,x]of typ(p).dry||[]){const a=nt[p.id+'.'+c],b=nt[p.id+'.'+x];if(a&&b&&a!==b){ph[U.f(a)]='CM';E.forEach(e=>{if(e.a===a)e.a='@CM';if(e.b===a)e.b='@CM'});E.push({p,li:0,dry:x,load:1,ta:x,tb:'',a:U.f(b),b:'@입력',na:b,nb:a})}}
  const CW=92,RH=54,X0=54,out=[];let yOff=0,wMax=0;const lost=new Set(E.map(e=>e.p.id));let body='';
  for(const top of['@R','@S','@T',...R2.filter(q=>!q[3]).map(q=>'@'+q[2]),'@CM']){
    const rail=n=>n[0]==='@'&&n!==top,level={[top]:0},ord=[top],free=E.filter(e=>!e.done);
    if(!free.some(e=>e.a===top||e.b===top))continue;
    for(const pass of[0,1])for(let i=0;i<ord.length;i++)for(const e of free){if(e.load&&!pass)continue;const u=ord[i],v=e.a===u?e.b:e.b===u?e.a:null;if(!v||rail(v)||v in level)continue;level[v]=level[u]+1;ord.push(v)}
    const mine=free.filter(e=>(e.a in level||e.b in level)&&!(rail(e.a)&&rail(e.b)));if(!mine.length)continue;
    /* N까지 가까운 쪽(부하 쪽)을 아래에 두어 위에서 아래로 읽히게 함 */
    const dn={};let fr=[...new Set(mine.flatMap(e=>[e.a,e.b]).filter(rail))];fr.forEach(n=>dn[n]=0);while(fr.length){const nx=[];for(const u of fr)for(const e of mine){const v=e.a===u?e.b:e.b===u?e.a:null;if(v&&v!==top&&!(v in dn)){dn[v]=dn[u]+1;nx.push(v)}}fr=nx}
    for(let k=0;k<30;k++){const e=mine.find(e=>e.a in level&&e.b in level&&level[e.a]===level[e.b]);if(!e)break;const x=dn[e.a]??99,y=dn[e.b]??99;level[x!==y?(x<y?e.a:e.b):ord.indexOf(e.a)>ord.indexOf(e.b)?e.a:e.b]++}
    const LB=Math.max(...Object.values(level))+1;
    for(const e of mine){e.done=1;lost.delete(e.p.id);const flip=rail(e.a)||(!rail(e.b)&&level[e.a]>level[e.b]);if(flip){[e.a,e.b]=[e.b,e.a];[e.na,e.nb]=[e.nb,e.na];[e.ta,e.tb]=[e.tb,e.ta]}e.bot=rail(e.b)}
    const placed=new Set([top]);
    const place=(n,x0)=>{let x=x0;const dn=mine.filter(e=>e.a===n&&e.x==null),bots=dn.filter(e=>e.bot),g=new Map;dn.filter(e=>!e.bot).forEach(e=>{(g.get(e.b)||g.set(e.b,[]).get(e.b)).push(e)});
      const doB=()=>bots.forEach(e=>{e.x=x++}),doG=()=>{for(const[c,es]of[...g].sort((a,b)=>placed.has(a[0])-placed.has(b[0]))){es.forEach((e,i)=>e.x=x+i);let w=0;if(!placed.has(c)){placed.add(c);w=place(c,x)}x+=Math.max(es.length,w)}};
      if(n===top){doG();doB()}else{doB();doG()}return x-x0};
    let width=place(top,0);mine.filter(e=>e.x==null).forEach(e=>e.x=width++);
    const Xp=c=>X0+c*CW,Y=l=>yOff+24+l*RH,bots=[...new Set(mine.filter(e=>e.bot).map(e=>e.b))].sort((a,b)=>(a==='@N')-(b==='@N')),yb=b=>Y(LB)+bots.indexOf(b)*16,xe=Xp(width-1)+44;
    const ln=(x1,y1,x2,y2,n)=>{const[c,w]=fx.col(n);return`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`};
    const nname=n=>n[0]==='@'?(mine.find(e=>e.a===n)?.na??mine.find(e=>e.b===n)?.nb):n;
    let o=ln(Math.max(26,8+9*(top.length-1)),Y(0),xe,Y(0),nname(top))+`<text x="6" y="${Y(0)+5}" font-weight="700">${top.slice(1)}</text>`,dots='',pills='';
    for(const b of bots)o+=b==='@입력'?'':ln(Math.max(26,8+9*(b.length-1)),yb(b),xe,yb(b),nname(b))+`<text x="6" y="${yb(b)+5}" font-weight="700">${b.slice(1)}</text>`;
    for(const n of ord){if(n===top)continue;const xs=[];for(const e of mine)if(e.a===n||e.b===n)xs.push(e.x);if(!xs.length)continue;const lo=Math.min(...xs),hi=Math.max(...xs);if(hi>lo)o+=ln(Xp(lo),Y(level[n]),Xp(hi),Y(level[n]),nname(n));
      for(const x of new Set(xs)){const k=xs.filter(v=>v===x).length+(x>lo)+(x<hi);if(k>2)dots+=`<circle cx="${Xp(x)}" cy="${Y(level[n])}" r="4" fill="${fx.col(nname(n))[0]}"/>`}}
    const seen={};
    for(const e of mine){const x=Xp(e.x),y0=Y(level[e.a]),y1=e.bot?yb(e.b):Y(level[e.b]),cell=e.bot?Y(LB-1):y0,cy=cell+RH/2,gap=e.load?15:12;
      let s=ln(x,y0,x,cy-gap,e.na)+(e.dry?'':ln(x,cy+gap,x,y1,e.nb));
      s+=e.load?loadSym(x,cy,e.p,e.dry?fx.dry?.(e.p,e.dry):fx.lit(e.p,e.li),e.li):contactSym(x,cy,e.c,fx.shut(e.p,e.c),esc(e.p.id),e.p.nm&&esc(e.p.nm));if(e.load&&e.p.nm)s+=`<text class="nm" x="${x+19}" y="${cy+4.5}">${esc(e.p.nm)}</text>`;
      const tx=x-(e.load?18:9);s+=`<text class="n" x="${tx}" y="${cy-(e.load?12:6)}" text-anchor="end">${e.ta}</text><text class="n" x="${tx}" y="${cy+(e.load?20:15)}" text-anchor="end">${e.tb}</text>`;
      o+=`<g data-p="${esc(e.p.id)}"><rect x="${x-34}" y="${cell+2}" width="${CW-10}" height="${RH-4}" fill="transparent"/>${s}</g>`;
      for(const[n,xx,yy]of[[e.na,x,y0],[e.nb,x,e.bot?null:y1]])if(yy!=null&&!seen[n]){seen[n]=1;const c=fx.col(n)[0],w=Math.max(17,8+7*String(n).length);pills+=`<rect x="${xx+6}" y="${yy-8}" width="${w}" height="16" rx="8" fill="${c}"/><text x="${xx+6+w/2}" y="${yy+4.5}" text-anchor="middle" style="fill:var(--paper);font-size:12px;font-weight:700">${n}</text>`}}
    body+=o+dots+pills;wMax=Math.max(wMax,xe+20);yOff=Y(LB)+bots.length*16+14}
  return{svg:body,w:wMax,h:yOff,lost:[...lost]}}

/* ===== 주회로(동력) 도면 자동 작성 ===== */
function mainDiagram(parts,nets,fx){
  const nt={};for(const n in nets)for(const t of nets[n])nt[t]=n;
  const pins=p=>{const t=typ(p);return t.poles&&t.poles.length>2?t.poles.filter(h=>h!=='N').map(h=>'2'+h):t.main||[]};
  const C=parts.filter(p=>pins(p).some(n=>nt[p.id+'.'+n])&&(typ(p).main||parts.some(q=>q!==p&&typ(q).main&&pins(q).some(n=>pins(p).some(m=>nt[p.id+'.'+m]&&nt[p.id+'.'+m]===nt[q.id+'.'+n])))));
  if(!C.some(p=>typ(p).main))return null;
  const L={},q=C.filter(p=>typ(p).poles);q.forEach(p=>L[p.id]=0);if(!q.length){q.push(C[0]);L[C[0].id]=0}
  for(let i=0;i<q.length;i++){const S=new Set(pins(q[i]).map(n=>nt[q[i].id+'.'+n]).filter(Boolean));for(const p of C)if(!(p.id in L)&&pins(p).some(n=>S.has(nt[p.id+'.'+n]))){L[p.id]=L[q[i].id]+1;q.push(p)}}
  const isM=p=>p.type==='motor3'||p.type==='motor6'||!!typ(p).d3,mx=Math.max(0,...C.filter(p=>!isM(p)).map(p=>L[p.id]||0));C.forEach(p=>{if(isM(p))L[p.id]=mx+1;L[p.id]??=1});
  const rows=[];[...q.filter(p=>C.includes(p)),...C.filter(p=>!q.includes(p))].forEach(p=>(rows[L[p.id]]??=[]).push(p));const wd=p=>p.type==='motor6'?192:96,GX=72,rw=rows.map(r=>r?r.reduce((s,p)=>s+wd(p)+GX,-GX):0),WW=Math.max(...rw,200),items=[];let y=32;
  rows.forEach((r,i)=>{if(!r)return;let x=Math.round((WW-rw[i])/16)*8+24;for(const p of r){const t=typ(p),w=wd(p),h=isM(p)?80:48;let terms;
      if(t.vfd)terms={R:[16,0,-1],S:[48,0,-1],T:[80,0,-1],U:[16,48,1],V:[48,48,1],W:[80,48,1]};
      else if(t.poles)terms={'2R':[16,48,1],'2S':[48,48,1],'2T':[80,48,1]};else if(isM(p))terms=Object.fromEntries((p.type==='motor6'?['U','V','W','Z','X','Y']:['U','V','W']).map((n,k)=>[n,[16+32*k,0,-1]]));
      else terms={1:[16,0,-1],3:[48,0,-1],5:[80,0,-1],2:[16,48,1],4:[48,48,1],6:[80,48,1]};items.push({id:p.id,p,x,y,w,h,terms});x+=w+GX}y+=(rows[i].some(isM)?80:48)+80});
  const wires=[];for(const n in nets){const Tn=nets[n].filter(t=>{const it=items.find(i=>i.id===t.split('.')[0]);return it&&it.terms[t.split('.')[1]]});const pos=t=>{const it=items.find(i=>i.id===t.split('.')[0]),z=it.terms[t.split('.')[1]];return[it.x+z[0],it.y+z[1]]};
    const inn=Tn.slice(0,1),rest=Tn.slice(1);while(rest.length){let b=null;for(const a of inn)for(const c of rest){const[p1,p2]=[pos(a),pos(c)],d=Math.abs(p1[0]-p2[0])+Math.abs(p1[1]-p2[1]);if(!b||d<b.d)b={a,c,d}}wires.push({a:b.a,b:b.c,n});inn.push(b.c);rest.splice(rest.indexOf(b.c),1)}}
  const P=routeAll(items,wires,0);let o='',tags='',x1=0,y1=0,x0=0;const seen={};
  wires.forEach((w,i)=>{if(!P[i])return;const[c,z]=(fx.main||fx.col)(w.n);P[i].forEach(q=>{x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])});o+=`<path d="${pathD(P[i],3)}" stroke="${c}" stroke-width="${z}" fill="none"/>`;
    if(!seen[w.n]){seen[w.n]=1;const q=P[i][0],wd=Math.max(17,8+7*w.n.length),dn=P[i][1][1]>=q[1];tags+=`<rect x="${q[0]-wd/2}" y="${q[1]+(dn?6:-20)}" width="${wd}" height="15" rx="7" fill="${c}"/><text x="${q[0]}" y="${q[1]+(dn?17.5:-8.5)}" text-anchor="middle" style="fill:var(--paper);font-size:11px;font-weight:700">${w.n}</text>`}});
  for(const it of items){const{p,x,y,w,h}=it,t=typ(p),s=fx.st(p);x1=Math.max(x1,x+w+60);y1=Math.max(y1,y+h);let g='';
    if(isM(p))g=`<path d="${Object.values(it.terms).map(z=>`M${z[0]} 0V14`).join('')}M16 14H${w-16}" stroke="${ink}" stroke-width="2"/>${Object.entries(it.terms).map(([n,z])=>`<text class="n" x="${z[0]+4}" y="10">${n}</text>`).join('')}<circle cx="${w/2}" cy="46" r="31" fill="${s.spd>0||s.hot?'var(--wire)':paper}" stroke="${ink}" stroke-width="2"/><text x="${w/2}" y="44" text-anchor="middle"${s.spd>0||s.hot?' style="fill:#17191a"':''}>${esc(p.id)}</text><text x="${w/2}" y="59" text-anchor="middle" style="font-size:11px${s.spd>0||s.hot?';fill:#17191a':''}">${t.d3?t.d3:s.spd>0?(s.dir>0?'정회전':'역회전'):'3상 모터'}</text>`;
    else if(t.vfd)g=`<rect x="4" y="6" width="${w-8}" height="36" rx="4" fill="${s.run?'var(--wire)':paper}" stroke="${ink}" stroke-width="2"/><path d="${[16,48,80].map(v=>`M${v} 0V6M${v} 42V48`).join('')}" stroke="${ink}" stroke-width="2"/><text x="${w/2}" y="28" text-anchor="middle"${s.run?' style="fill:#17191a"':''}>${s.run?t.vfd===2?Math.round((s.hz||0)/.6)+'%':(s.hz||0).toFixed(0)+'Hz':t.vfd===2?'기동기':'인버터'}</text>`;
    else if(p.type==='th')g=`<rect x="4" y="10" width="${w-8}" height="28" fill="${s.trip?'var(--hot)':paper}" stroke="${ink}" stroke-width="2"/><path d="${[16,48,80].map(v=>`M${v} 0V17h-6v14h6V48`).join('')}" stroke="${s.trip?paper:ink}" stroke-width="2" fill="none"/>`;
    else if(p.type==='eocr')g=`<rect x="4" y="10" width="${w-8}" height="28" fill="${s.trip?'var(--hot)':paper}" stroke="${ink}" stroke-width="2"/><path d="${[16,48,80].map(v=>`M${v} 0V16h6v16h-6V48`).join('')}" stroke="${s.trip?paper:ink}" stroke-width="2" fill="none"/>`;
    else{const on=t.poles?s.on:s.on;g=[16,48,80].map(v=>`<path d="M${v} 0V14M${v} 48V36M${v} 36L${v-(on?0:11)} 15" stroke="${on?'var(--hot)':ink}" stroke-width="${on?3.4:2.2}" fill="none" stroke-linecap="round"/>`+(t.poles?`<path d="M${v-4} 10l8 8m0 -8l-8 8" stroke="${ink}" stroke-width="1.8"/><text class="n" x="${v}" y="-4" text-anchor="middle">${'RST'[(v-16)/32]}</text>`:`<path d="M${v-5} 12a5 5 0 0 1 10 0" stroke="${ink}" stroke-width="2" fill="none"/>`)).join('')+`<path d="M8 26H${w-14}" stroke="${ink}" stroke-dasharray="3 3"/>`}
    o+=`<g data-p="${esc(p.id)}" transform="translate(${x} ${y})"><rect width="${w+40}" height="${h}" fill="transparent"/>${g}${isM(p)?'':`<text x="${w+2}" y="29">${esc(p.id)}</text>`}</g>`}
  return{svg:`<g transform="translate(${-x0+10} 0)">${o}${tags}</g>`,w:x1-x0+24,h:y1+20}}
