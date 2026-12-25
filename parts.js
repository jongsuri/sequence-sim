/* ===== 부품 자료 =====
   terms 단자[x,y,방향]  tr 단자 설명  ct 접점(a,b,종류,이름,닫힘조건)  loads 부하(단자,단자,컨덕턴스)
   flip 즉시 동작  adv 시간에 따른 동작  set 설정값  alts 점검 때 눌러 볼 경우  pv 설명창 미리보기 상태 */
const X=i=>16+32*i;
const row=(names,y,d,x0=0)=>Object.fromEntries(names.map((n,i)=>[n,[X(i)+x0,y,d]]).filter(e=>e[0]));
const tx=(x,y,t,z=12,f='#f4f2ea',a='middle',w=700)=>`<text x="${x}" y="${y}" font-size="${z}" fill="${f}" text-anchor="${a}" font-weight="${w}">${t}</text>`;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const box=(w,h,f='url(#gK)',r=5)=>`<rect width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="#fff" stroke-opacity=".2"/>`;
const led=(x,y,on,c='#ff4a3d')=>`<circle cx="${x}" cy="${y}" r="4" fill="${on?c:'#4a3a37'}" stroke="#111" stroke-width=".8"/>`+(on?`<circle cx="${x}" cy="${y}" r="8" fill="${c}" opacity=".35"/>`:'');
const dial=(x,y,r,f,t)=>{const a=(-135+270*Math.max(0,Math.min(1,f)))*Math.PI/180;let k='';for(let i=0;i<=10;i++){const b=(-135+27*i)*Math.PI/180;k+=`M${x+Math.sin(b)*(r+1)} ${y-Math.cos(b)*(r+1)}L${x+Math.sin(b)*(r+4)} ${y-Math.cos(b)*(r+4)}`}return`<path d="${k}" stroke="#e9e6d8" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#gM)" stroke="#111"/><path d="M${x} ${y}L${x+Math.sin(a)*(r-2)} ${y-Math.cos(a)*(r-2)}" stroke="#d11f1f" stroke-width="3" stroke-linecap="round"/>${t?tx(x,y+r+16,t,11):''}`};
const LC={g:['#17803f','#5dff9b','녹색'],r:['#a51d1d','#ff6b5e','적색'],y:['#b07a00','#ffe14d','황색'],w:['#a9a8a0','#ffffff','백색'],b:['#174f9c','#6db7ff','청색']};
const lv=(r,p,i=0)=>r?.load?.[p.id]?.[i]?.v||0,li=(r,p)=>Math.max(0,...(r?.load?.[p.id]||[]).map(l=>l.i));
const coilFlip=(p,s,r,f)=>{const v=lv(r,p),R=rated(p),n=s.on?v>R*.3:v>=R*.8;if(n===!!s.on)return false;s.on=n;f?.(s,n);return true};
const VO=[['220','220V'],['380','380V']],VD=[['220','220V'],['24','24V']],VA=[...VO,['24','24V']];
/* 전압이 낮으면 같은 힘을 내려고 전류가 는다: r은 220V일 때의 저항 */
const cg=(p,r)=>(220/rated(p))**2/r;const vSet=(o=VD,l='코일 전압')=>({k:'volt',l,v:'220',o});
const num=(k,l,v,min,max,step,u)=>({k,l,v,min,max,step,u});
const breaker=(n,names)=>({cat:'전원·보호',name:`배선용 차단기 ${n}P`,pre:'CB',w:32*n,h:n===2?120:136,poles:names,vit:1,
  terms:{...row(names.map(x=>'1'+x),16,-1),...row(names.map(x=>'2'+x),n===2?104:120,1)},
  tr:Object.fromEntries(names.flatMap(x=>[['1'+x,`1차 ${x}${x==='N'?'(중성선)':'상'}. 전원이 들어오는 쪽`],['2'+x,`2차 ${x}${x==='N'?'(중성선)':'상'}. 회로로 나가는 쪽`]])),
  ct:names.map(x=>({a:'1'+x,b:'2'+x,k:'link',m:1,n:x+(x==='N'?'':'상')+' 주접점',on:s=>s.on})),
  set:[num('amp','정격 전류',20,1,1/0,5,'A'),{k:'src',l:'1차 전원',v:'on',o:[['on','있음'],['off','없음']]}],
  adv:(p,s,r,dt)=>{if(!s.on)return false;const x=Math.max(0,...Object.values(r.I[p.id]||{}))/opt(p,'amp');s.h=Math.max(0,(s.h||0)+(x*x-1.3)*dt);if(x>10||s.h>12){s.on=false;s.trip='과전류';s.h=0;return true}return false},
  pv:[['OFF',{}],['ON',{on:true}],['트립',{trip:1}]],
  info:{d:'회로에 전기를 넣고 끊는 주 스위치이면서 과전류 보호기입니다.',
    how:['위쪽 1차에 전원이 들어오고, 레버를 올리면 1차와 2차가 이어집니다.','정격을 넘는 전류가 이어지면 시간이 지나 떨어지고, 단락처럼 큰 전류는 바로 떨어집니다.','트립되면 레버가 중간에 섭니다. 실제 제품은 OFF까지 내렸다가 다시 올려야 들어갑니다.'],
    use:n===2?'단상 220V 조작 회로 전원.':n===3?'3상 동력(모터, 히터)의 주전원.':'3상 동력과 220V 조작 전원을 함께 뽑을 때(3상 4선식).',
    chk:'전원을 끄고 1차와 2차를 재면 ON에서 통전, OFF에서 끊김이어야 합니다. 1차 단자는 레버를 내려도 살아 있으니 주의하세요.'},
  draw:(p,s)=>{const w=32*n,h=n===2?120:136,m=w/2,v=s.trip?'TRIP':s.on?'ON':'OFF',y=(s.trip?52:s.on?42:62)+(h-120)/2;let o=box(w,h,'url(#gI)',4)+`<rect width="${w}" height="31" rx="4" fill="url(#gK)"/><rect y="${h-31}" width="${w}" height="31" rx="4" fill="url(#gK)"/><rect x="${m-17}" y="${36+(h-120)/2}" width="34" height="48" rx="3" fill="#1c1e1f"/><rect x="${m-14}" y="${y-2}" width="28" height="18" rx="2" fill="${s.trip?'#d99a00':s.on?'#d11f1f':'#6c6f70'}" stroke="#000" stroke-opacity=".4"/>`+tx(m,y+11,v,11);
    if(n>2)o+=tx(14,h/2+4,opt(p,'amp')+'A',11,'#17191a')+tx(w-14,h/2+4,n+'P',11,'#17191a');
    if(opt(p,'src')!=='off')o+=names.map((_,i)=>`<path d="M${X(i)} 5V-7" stroke-width="4" stroke="#17191a"/>`).join('')+tx(m,-11,n===2?'220V':'380/220V',12,'var(--ink)');return o}});
const relayInfo=(poles)=>({how:['코일에 정격 전압이 걸리면 전자석이 가동편을 끌어당깁니다.','그 순간 b접점이 먼저 떨어지고 a접점이 붙습니다. 공통(COM)은 늘 가동편에 물려 있습니다.','코일 전압이 끊기면 스프링이 되돌려 처음 상태로 돌아갑니다.'],
  use:`접점이 ${poles}회로라 자기유지, 인터록, 신호 늘리기에 씁니다. 모터처럼 큰 전류는 릴레이 대신 전자접촉기로 끊습니다.`});
const relayBody=(p,s,x,y,w=76)=>`<rect x="${x}" y="${y}" width="${w}" height="44" rx="4" fill="${s.on?'#ecdba4':'#c9ccc4'}" stroke="#8d9088"/><rect x="${x+8}" y="${y+8}" width="22" height="28" rx="2" fill="#b0642a"/><path d="M${x+8} ${y+13}h22m-22 5h22m-22 5h22m-22 5h22m-22 5h22" stroke="#7c4117"/><path d="M${x+34} ${y+(s.on?36:40)}L${x+38} ${y+6}H${x+44}L${x+(s.on?40:48)} ${y+40}Z" fill="#6d716f"/>${led(x+w-10,y+9,s.on)}${tx(x+w-16,y+32,esc(p.id),13,'#17191a')}`;
const R8={'6':[16,16,-1],'5':[48,16,-1],'4':[80,16,-1],'3':[112,16,-1],'7':[16,120,1],'8':[48,120,1],'1':[80,120,1],'2':[112,120,1]};
const roles=(m,t)=>Object.entries(t).map(([n,[x,y]])=>m[n]?tx(x,y<60?40:105,m[n],11,'#e9e6d8','middle',400):'').join('');
const timerBase=(name,ct,extra)=>({cat:'릴레이·타이머',name,pre:'T',w:128,h:136,terms:R8,coil:['2','7'],volt:220,ct,
  tr:{2:'코일(동작 전원)',7:'코일(동작 전원)',1:'순시접점 공통',3:'순시 a접점. 전원이 들어오면 바로 붙음',4:'순시 b접점. 전원이 들어오면 바로 떨어짐',8:'한시접점 공통',6:'한시 a접점. 설정시간에 따라 붙음',5:'한시 b접점. 설정시간에 따라 떨어짐'},
  loads:p=>[['2','7',cg(p,20000)]],
  ...extra});
const tCt=[{a:'1',b:'3',k:'a',n:'순시 a접점',on:s=>s.on},{a:'1',b:'4',k:'b',n:'순시 b접점',on:s=>!s.on},{a:'8',b:'6',k:'a',tm:1,n:'한시 a접점',on:s=>s.done},{a:'8',b:'5',k:'b',tm:1,n:'한시 b접점',on:s=>!s.done}];
const tDraw=(lab,rem)=>(p,s)=>box(128,136)+roles({6:'한시a',5:'한시b',4:'순시b',3:'순시a',7:'코일',8:'c한시',1:'c순시',2:'코일'},R8)+`<rect x="6" y="46" width="116" height="46" rx="4" fill="#3d4042" stroke="#777"/>`+dial(34,70,13,(opt(p,'t')||1)/30)+tx(86,63,esc(p.id),14)+tx(86,79,p.type!=='flk'&&s.on&&s.done&&p.type==='ton'?'동작':rem(p,s),12,s.on?'#ffd36b':'#c9c7bd')+led(112,54,s.on,'#3dff7a')+led(112,86,s.done)+tx(60,90,lab,11,'#c9c7bd','start',500);
const sec=v=>(Math.max(0,v)).toFixed(1)+'초';
const sw2=(cap,face,o)=>({cat:'조작 스위치',w:64,h:88,pre:'PB',draw:(p,s)=>box(64,88)+tx(32,15,esc(p.id),13)+face(s,p),...o});
const btn=(c,on,big)=>`<circle cx="32" cy="39" r="${big?22:20}" fill="url(#gM)"/><circle cx="32" cy="${on?40:39}" r="${(big?20:16)-(on?2:0)}" fill="${c[0]}"/><circle cx="32" cy="${on?40:37.5}" r="${(big?18:14)-(on?2:0)}" fill="${on?c[0]:c[1]}"/>`;
const knob=(cx,a)=>`<circle cx="${cx}" cy="39" r="20" fill="url(#gM)"/><circle cx="${cx}" cy="39" r="16" fill="#17191a"/><g transform="rotate(${a} ${cx} 39)"><rect x="${cx-4}" y="23" width="8" height="32" rx="3" fill="#55595a"/><rect x="${cx-1.2}" y="24" width="2.4" height="11" fill="#fff"/></g>`;
const co=(o)=>({terms:{C:[16,96,1],A:[48,96,1],B:[80,96,1]},w:96,h:112,cat:'센서·제어',
  ct:[{a:'C',b:'A',k:'a',n:'a접점',on:s=>s.on},{a:'C',b:'B',k:'b',n:'b접점',on:s=>!s.on}],...o});
const mTerm=['1','3','5'];
/* 인버터에 바로 물린 모터인가 */
const invOf=(p,r)=>(r.parts||[]).find(q=>typ(q).vfd&&r.root(q.id+'.U')===r.root(p.id+'.U'));
const motorAdv=(rw)=>(p,s,r,dt)=>{const iv=invOf(p,r),hz=iv?r.st[iv.id].hz||0:0;s.soft=iv?typ(iv).vfd:0;
  const l=r.load[p.id]||[],hi=Math.max(...l.map(z=>z.v)),lo=Math.min(...l.map(z=>z.v)),was=s.state;s.loss=hi>100&&lo<hi*.4;s.I=hi>50?Math.max(...l.map(z=>z.i)):0;
  if(hi<50){s.spd=Math.max(0,(s.spd||0)-dt/1.6);s.state=s.spd>0?'감속':'정지';if(!s.spd)s.dir=0}
  else if(s.loss){if(s.spd<.5)s.spd=Math.max(0,s.spd-dt/2);s.state='결상'}
  else{const[u,v]=[l[0].z,l[1].z],d=u[1]*v[0]-u[0]*v[1]>0?1:-1;if(iv&&!(s.dir&&s.dir!==d&&s.spd>.02)){s.dir=d;s.spd+=Math.max(-dt/1.6,Math.min(dt,hz/60-s.spd))}else if(s.dir&&s.dir!==d&&s.spd>0){s.spd=Math.max(0,s.spd-dt/.5);if(!s.spd)s.dir=d}else{s.dir=d;s.spd=Math.min(1,(s.spd||0)+dt/1.2*(lo/rw)**2)}s.state=s.spd<1&&!iv?'기동 중':d>0?'정회전':'역회전'}
  return was!==s.state};
const mG=(p,s,base)=>s.soft===2&&!s.loss?base*((s.spd||0)*opt(p,'lf')/100+3.2*(1-(s.spd||0))):s.soft&&!s.loss?base*opt(p,'lf')/100*1.08:base*((s.spd||0)*opt(p,'lf')/100+6*(1-(s.spd||0)))*(s.loss?(s.spd>.5?2:.87):1);
/* 전류계 눈금은 전류에 맞춰 넓어진다 */
const AMAX=v=>[30,100,300,1000,3000,10000].find(m=>v<=m*.95)||Math.max(30,v*1.2);
const lineA=p=>opt(p,'kw')*2.23;
const motorDraw=(w,lab)=>(p,s)=>{const m=w/2,c=s.state==='결상'?'#ffb000':'#e9e6d8';return`<rect x="0" y="0" width="${w}" height="32" rx="4" fill="url(#gK)" stroke="#fff" stroke-opacity=".2"/><rect x="${m-54}" y="34" width="108" height="86" rx="12" fill="url(#gB)" stroke="#0c2a44"/><path d="M${m-54} 50h12m-12 14h12m-12 14h12m-12 14h12m84-42h12m-12 14h12m-12 14h12m-12 14h12" stroke="#0c2a44" stroke-width="3"/><rect x="${m-46}" y="120" width="26" height="8" fill="#0c2a44"/><rect x="${m+20}" y="120" width="26" height="8" fill="#0c2a44"/><circle cx="${m}" cy="77" r="35" fill="#0f2f4c"/><g class="${s.spd>0?(s.dir>0?'cw':'ccw')+(s.spd<.6?' slow':''):''}" style="transform-origin:${m}px 77px">${[0,72,144,216,288].map(a=>`<path transform="rotate(${a} ${m} 77)" d="M${m-3} 73C${m-16} 58 ${m-8} 46 ${m+6} 46C${m+4} 58 ${m+6} 66 ${m+3} 73Z" fill="#a9c4da"/>`).join('')}<circle cx="${m}" cy="77" r="7" fill="url(#gM)"/></g>`+tx(m,141,`${esc(p.id)} ${s.state&&s.state!=='정지'?s.state:lab}`,12,'var(--ink)')};
const mSet=[num('kw','용량',2.2,.1,1/0,.1,'kW'),num('lf','부하율',100,1,1/0,10,'%')];
const mInfo={how:['세 단자에 R·S·T가 차례로 걸리면 정회전하고, 두 상을 서로 바꾸면 역회전합니다.','기동 순간에는 정격의 약 6배 전류가 흐르고 속도가 붙으면서 줄어듭니다.','한 상이 끊기면(결상) 제대로 돌지 못하고 남은 상에 전류가 몰려 권선이 탈 수 있습니다.'],use:'펌프, 팬, 압축기, 컨베이어 구동.',chk:'전원을 끊고 U-V, V-W, W-U 권선 저항이 서로 비슷한지, 각 단자와 외함 사이 절연저항이 충분한지 메거로 확인합니다.'};

const TYPES={
cb:breaker(2,['R','N']),
cb3:breaker(3,['R','S','T']),
cb4:breaker(4,['R','S','T','N']),
fuse:{cat:'전원·보호',name:'퓨즈 홀더 2P',pre:'F',w:64,h:104,terms:{1:[16,16,-1],3:[48,16,-1],2:[16,88,1],4:[48,88,1]},tr:{1:'1번 퓨즈 입력',2:'1번 퓨즈 출력',3:'2번 퓨즈 입력',4:'2번 퓨즈 출력'},
  ct:[{a:'1',b:'2',k:'link',m:1,n:'퓨즈 1',on:s=>!s.trip},{a:'3',b:'4',k:'link',m:1,n:'퓨즈 2',on:s=>!s.trip}],set:[num('amp','정격',5,.1,1/0,1,'A')],
  adv:(p,s,r,dt)=>{if(s.trip)return false;const x=Math.max(0,...Object.values(r.I[p.id]||{}))/opt(p,'amp');s.h=Math.max(0,(s.h||0)+(x*x-1.6)*dt);if(x>8||s.h>4){s.trip='끊어짐';return true}return false},
  pv:[['정상',{}],['끊어짐',{trip:1}]],
  info:{d:'정격을 넘는 전류가 흐르면 녹아서 회로를 끊는 보호 소자입니다.',how:['위아래 단자가 퓨즈 엘리먼트로 이어져 있습니다.','한 번 끊어지면 새 퓨즈로 갈아야 합니다. 여기서는 전원을 넣은 상태에서 누르면 교체됩니다.'],use:'주회로에서 조작 회로 전원을 뽑을 때.',chk:'퓨즈를 뽑아 양 끝을 재서 통전이면 정상입니다.'},
  draw:(p,s)=>box(64,104,'url(#gI)',4)+[16,48].map(x=>`<rect x="${x-9}" y="32" width="18" height="40" rx="4" fill="#f7f6ef" stroke="#999"/><path d="M${x} 36v${s.trip?12:32}${s.trip?'m0 10v10':''}" stroke="${s.trip?'#a33':'#777'}" stroke-width="2"/>`).join('')+tx(32,56,esc(p.id),12,'#17191a')},
tb:{cat:'전원·보호',name:'단자대',pre:'TB',w:p=>32*opt(p,'n'),h:72,terms:p=>{const o={};for(let i=0;i<opt(p,'n');i++){o[i+1+'U']=[X(i),16,-1];o[i+1+'D']=[X(i),56,1]}return o},
  ct:p=>Array.from({length:opt(p,'n')},(_,i)=>({a:i+1+'U',b:i+1+'D',k:'wire',n:`${i+1}번 극`,on:()=>true})),set:[num('n','극수',4,2,40,1,'P')],tr:{},
  info:{d:'판넬 안 배선과 바깥 배선(모터, 센서)이 만나는 곳입니다.',how:['같은 번호의 위아래 나사는 안에서 서로 이어져 있습니다.','외부 케이블을 단자대에서 떼면 판넬과 현장을 나눠 점검할 수 있습니다.'],use:'외부 기기 접속, 전선 분기.',chk:'같은 번호 위아래는 늘 통전, 옆 번호와는 끊김이어야 합니다. 나사 풀림은 과열의 흔한 원인입니다.'},
  draw:p=>{const n=opt(p,'n');return box(32*n,72,'#26282a',3)+Array.from({length:n},(_,i)=>`<path d="M${32*(i+1)} 2V70" stroke="#666"/>`).join('')+`<rect y="29" width="${32*n}" height="14" fill="#f2c200"/>`+tx(16*n,40,esc(p.id),11,'#17191a')}},

mc:{cat:'마그네트·보호',name:'전자접촉기 (마그네트)',pre:'MC',w:192,h:152,terms:{...row(['A1','1','3','5','13','21'],16,-1),...row(['A2','2','4','6','14','22'],136,1)},main:['1','2','3','4','5','6'],coil:['A1','A2'],
  tr:{A1:'코일',A2:'코일 (보통 N쪽)',1:'주접점 R상 입력',2:'주접점 R상 출력',3:'주접점 S상 입력',4:'주접점 S상 출력',5:'주접점 T상 입력',6:'주접점 T상 출력',13:'보조 a접점. 자기유지에 사용',14:'보조 a접점',21:'보조 b접점. 인터록·정지표시에 사용',22:'보조 b접점'},
  ct:[{a:'1',b:'2',k:'main',n:'주접점 R',on:s=>s.on},{a:'3',b:'4',k:'main',n:'주접점 S',on:s=>s.on},{a:'5',b:'6',k:'main',n:'주접점 T',on:s=>s.on},{a:'13',b:'14',k:'a',n:'보조 a접점',on:s=>s.on},{a:'21',b:'22',k:'b',n:'보조 b접점',on:s=>!s.on}],
  loads:p=>[['A1','A2',cg(p,4000)]],flip:(p,s,r)=>coilFlip(p,s,r),set:[vSet(VA)],pv:[['코일 OFF',{}],['코일 ON',{on:true}]],
  info:{d:'코일에 전기를 넣어 모터 같은 큰 부하를 한꺼번에 켜고 끄는 스위치입니다.',how:['A1-A2에 전압이 걸리면 주접점 3개가 동시에 붙어 부하에 3상이 들어갑니다.','보조접점도 같이 움직입니다. a접점(13-14)은 붙고 b접점(21-22)은 떨어집니다.','코일 전기가 끊기면 모두 처음 상태로 돌아갑니다.'],use:'모터·히터 개폐. 13-14는 자기유지, 21-22는 상대쪽 코일 앞에 넣어 인터록으로 씁니다.',chk:'코일 저항을 재서 끊김이면 코일 소손입니다. 붙어 있는데 부하가 안 돌면 주접점 입력과 출력 전압을 상마다 비교하세요.'},
  draw:(p,s)=>box(192,152,'url(#gG)')+`<rect y="0" width="192" height="32" rx="4" fill="#33363a"/><rect y="120" width="192" height="32" rx="4" fill="#33363a"/><rect x="30" y="38" width="100" height="76" rx="5" fill="#4b4f54" stroke="#1d1f21"/><rect x="58" y="${s.on?60:54}" width="44" height="36" rx="3" fill="${s.on?'#e8821e':'#c56a12'}" stroke="#5d3208"/>`+tx(80,(s.on?60:54)+23,s.on?'ON':'OFF',13)+`<rect x="136" y="44" width="50" height="24" rx="3" fill="#fff"/>`+tx(161,61,esc(p.id),13,'#17191a')+tx(161,86,'1a1b',11,'#dcd9cc')+tx(161,104,opt(p,'volt')+'V',11,'#dcd9cc')+led(16,76,s.on)},
eocr:{cat:'마그네트·보호',name:'전자식 과부하계전기 (EOCR)',pre:'EO',w:160,h:136,terms:{...row(['1','3','5','95','97'],16,-1),...row(['2','4','6','96','98'],120,1)},main:['1','2','3','4','5','6'],
  tr:{1:'R상 입력 (마그네트 쪽)',2:'R상 출력 (모터 쪽)',3:'S상 입력',4:'S상 출력',5:'T상 입력',6:'T상 출력',95:'b접점. 정상일 때 붙어 있음',96:'b접점. 트립되면 떨어져 코일을 끊음',97:'a접점. 정상일 때 떨어져 있음',98:'a접점. 트립되면 붙어 경보를 켬'},
  ct:[...[['1','2','R'],['3','4','S'],['5','6','T']].map(([a,b,n])=>({a,b,k:'main',m:1,n:n+'상 전류 감지',on:()=>true})),{a:'95',b:'96',k:'b',n:'트립 b접점',on:s=>!s.trip},{a:'97',b:'98',k:'a',n:'트립 a접점',on:s=>!!s.trip}],
  set:[num('amp','설정 전류',6,.1,1/0,.5,'A'),num('d','기동 지연 (D-TIME)',5,0,1/0,1,'초'),num('o','동작 시간 (O-TIME)',3,.1,1/0,.5,'초')],
  adv:(p,s,r,dt)=>{const I=mTerm.map(k=>r.I[p.id]?.[k]||0),hi=Math.max(...I),lo=Math.min(...I);s.I=hi;if(s.trip)return false;if(hi<.05){s.run=s.ov=s.pl=0;return false}s.run=(s.run||0)+dt;
    s.pl=hi>.3&&lo<hi*.3?(s.pl||0)+dt:0;s.ov=s.run>opt(p,'d')&&hi>opt(p,'amp')*1.05?(s.ov||0)+dt:0;if(s.pl>3)s.trip='결상';else if(s.ov>=opt(p,'o'))s.trip='과부하';return!!s.trip},
  alts:p=>[{n:'',f:s=>s.trip=0},{n:p.id+' 트립',f:s=>s.trip='과부하'}],pv:[['정상',{}],['트립',{trip:1}]],
  info:{d:'모터로 가는 전류를 지켜보다가 과부하나 결상이면 접점을 떨어뜨려 모터를 보호합니다.',how:['전선 3가닥이 지나가며 전류를 잽니다. 전력을 직접 끊지는 않습니다.','설정 전류를 넘은 채 동작 시간이 지나면 95-96이 떨어지고 97-98이 붙습니다. 95-96이 마그네트 코일 회로에 있어 모터가 섭니다.','기동 전류로 잘못 떨어지지 않도록 기동 지연 시간 동안은 과부하를 보지 않습니다.','트립 뒤에는 원인을 찾고 RESET 하세요. 여기서는 전원을 넣은 상태에서 누르면 복귀합니다.'],use:'95-96은 조작 회로 맨 앞, 97-98은 경보등이나 부저에 연결합니다. 이 시뮬레이터는 EOCR 자체 전원 배선을 생략했습니다.',chk:'설정 전류는 모터 명판 정격 근처(보통 1.0~1.15배)로 맞춥니다. 모터 부하율을 150%로 올려 트립되는지 시험해 보세요.'},
  draw:(p,s)=>box(160,136,'url(#gK)')+`<rect x="6" y="34" width="148" height="68" rx="4" fill="#d7d9d6" stroke="#777"/>`+[22,54,86].map(x=>`<circle cx="${x}" cy="51" r="11" fill="#1b1d1e" stroke="#8a8d8a" stroke-width="3"/>`).join('')+`<rect x="104" y="40" width="44" height="22" rx="2" fill="#160a08"/>`+tx(126,56,s.trip?(s.trip==='결상'?'PF':'OL'):(s.I||0).toFixed(1),14,'#ff5a3c')+tx(12,80,`설정 ${opt(p,'amp')}A`,11,'#17191a','start')+tx(12,95,esc(p.id),12,'#17191a','start')+`<rect x="104" y="72" width="44" height="22" rx="4" fill="${s.trip?'#d11f1f':'#3b6fb5'}"/>`+tx(126,87,'RESET',11)+led(94,83,!!s.trip)},

ry:{cat:'릴레이·타이머',name:'릴레이 8핀 (2c)',pre:'X',w:128,h:136,terms:R8,coil:['2','7'],volt:220,
  tr:{2:'코일',7:'코일',1:'1회로 공통(COM)',3:'1회로 a접점(NO)',4:'1회로 b접점(NC)',8:'2회로 공통(COM)',6:'2회로 a접점(NO)',5:'2회로 b접점(NC)'},
  ct:[{a:'1',b:'3',k:'a',n:'1회로 a접점',on:s=>s.on},{a:'1',b:'4',k:'b',n:'1회로 b접점',on:s=>!s.on},{a:'8',b:'6',k:'a',n:'2회로 a접점',on:s=>s.on},{a:'8',b:'5',k:'b',n:'2회로 b접점',on:s=>!s.on}],
  loads:p=>[['2','7',cg(p,20000)]],set:[vSet()],flip:(p,s,r)=>coilFlip(p,s,r),pv:[['코일 OFF',{}],['코일 ON',{on:true}]],
  info:{d:'코일 전기로 접점 2회로를 동시에 바꿔 주는 보조 릴레이입니다.',...relayInfo(2),chk:'전원을 끄고 1-4, 8-5가 통전, 1-3, 8-6이 끊김이면 접점은 정상입니다. 2-7 코일은 저항이 나와야 합니다.'},
  draw:(p,s)=>box(128,136)+roles({6:'a2',5:'b2',4:'b1',3:'a1',7:'코일',8:'c2',1:'c1',2:'코일'},R8)+relayBody(p,s,26,46)},
ry14:{cat:'릴레이·타이머',name:'릴레이 14핀 (4c)',pre:'X',w:144,h:176,terms:{...row(['8','7','6','5'],16,-1),...row(['4','3','2','1'],42,-1,16),14:[32,134,1],13:[128,134,1],...row(['12','11','10','9'],160,1)},coil:['14','13'],volt:220,
  tr:{13:'코일',14:'코일',...Object.fromEntries([1,2,3,4].flatMap(i=>[[i,`${i}회로 b접점(NC)`],[i+4,`${i}회로 a접점(NO)`],[i+8,`${i}회로 공통(COM)`]]))},
  ct:[1,2,3,4].flatMap(i=>[{a:String(i+8),b:String(i+4),k:'a',n:`${i}회로 a접점`,on:s=>s.on},{a:String(i+8),b:String(i),k:'b',n:`${i}회로 b접점`,on:s=>!s.on}]),
  loads:p=>[['14','13',cg(p,20000)]],set:[vSet()],flip:(p,s,r)=>coilFlip(p,s,r),pv:[['코일 OFF',{}],['코일 ON',{on:true}]],
  info:{d:'접점이 4회로인 보조 릴레이입니다. 신호를 여러 곳에 써야 할 때 고릅니다.',...relayInfo(4),chk:'9~12번이 공통입니다. 전원을 끄고 9-1, 10-2, 11-3, 12-4가 통전이면 b접점은 정상입니다.'},
  draw:(p,s)=>box(144,176)+relayBody(p,s,30,68,84)},
ton:timerBase('ON 딜레이 타이머',tCt,{set:[num('t','설정 시간',5,.1,1/0,.5,'초'),vSet()],
  flip:(p,s,r)=>coilFlip(p,s,r,(s,n)=>{s.t=0;if(!n)s.done=false}),adv:(p,s,r,dt)=>{if(!s.on||s.done)return false;s.t+=dt;if(s.t>=opt(p,'t')){s.done=true;return true}return false},wait:(p,s)=>s.on&&!s.done?opt(p,'t')-s.t:0,
  pv:[['전원 OFF',{}],['전원 ON 직후',{on:true,t:0}],['설정시간 뒤',{on:true,done:true}]],chart:[['코일',[0,1,1,1,1,1,0,0]],['순시 a',[0,1,1,1,1,1,0,0]],['한시 a',[0,0,0,0,1,1,0,0]],['한시 b',[1,1,1,1,0,0,1,1]]],
  info:{d:'전원이 들어온 뒤 설정 시간이 지나야 한시접점이 바뀌는 타이머입니다.',how:['코일 2-7에 전원이 들어오면 순시접점은 바로, 한시접점은 설정 시간 뒤에 바뀝니다.','중간에 전원이 끊기면 시간이 0으로 돌아가 처음부터 다시 잽니다.'],use:'순차 기동, Y-Δ 전환, 펌프 지연 정지. 순시접점 1-3으로 자기 자신을 유지하면 릴레이를 하나 아낄 수 있습니다.',chk:'제품에 따라 순시접점 없이 한시접점만 2회로인 것도 있으니 옆면 결선도를 꼭 확인하세요.'},
  draw:tDraw('ON',(p,s)=>s.on&&!s.done?sec(opt(p,'t')-s.t):sec(opt(p,'t')))}),
toff:timerBase('OFF 딜레이 타이머',tCt,{set:[num('t','설정 시간',5,.1,1/0,.5,'초'),vSet()],
  flip:(p,s,r)=>coilFlip(p,s,r,(s,n)=>{s.t=0;if(n)s.done=true}),adv:(p,s,r,dt)=>{if(s.on||!s.done)return false;s.t+=dt;if(s.t>=opt(p,'t')){s.done=false;return true}return false},wait:(p,s)=>!s.on&&s.done?opt(p,'t')-s.t:0,
  pv:[['전원 OFF',{}],['전원 ON',{on:true,done:true}],['끊긴 직후',{done:true,t:0}]],chart:[['코일',[0,1,1,1,0,0,0,0]],['순시 a',[0,1,1,1,0,0,0,0]],['한시 a',[0,1,1,1,1,1,0,0]],['한시 b',[1,0,0,0,0,0,1,1]]],
  info:{d:'전원이 끊긴 뒤에도 설정 시간 동안 한시접점을 붙잡고 있는 타이머입니다.',how:['전원이 들어오면 한시접점이 바로 바뀝니다.','전원이 끊기면 그때부터 시간을 재고, 설정 시간이 지나야 돌아옵니다.'],use:'정지 뒤에도 냉각 팬을 더 돌리거나, 펌프를 잠시 뒤에 세울 때.',chk:'모터 정지 뒤 잔열 제거용으로 쓰는 곳이 많습니다. 정지 후 팬이 바로 서면 이 타이머를 의심하세요.'},
  draw:tDraw('OFF',(p,s)=>!s.on&&s.done?sec(opt(p,'t')-s.t):sec(opt(p,'t')))}),
flk:timerBase('플리커·트윈 타이머',tCt,{pre:'FR',set:[num('t','OFF 시간',1,.1,1/0,.2,'초'),num('t2','ON 시간',1,.1,1/0,.2,'초'),vSet()],
  flip:(p,s,r)=>coilFlip(p,s,r,(s,n)=>{s.t=0;s.done=false}),adv:(p,s,r,dt)=>{if(!s.on)return false;s.t+=dt;if(s.t>=opt(p,s.done?'t2':'t')){s.done=!s.done;s.t=0;return true}return false},wait:(p,s)=>s.on?opt(p,s.done?'t2':'t')-s.t:0,
  pv:[['전원 OFF',{}],['OFF 구간',{on:true}],['ON 구간',{on:true,done:true}]],chart:[['코일',[0,1,1,1,1,1,1,0]],['한시 a',[0,0,1,0,1,0,1,0]],['한시 b',[1,1,0,1,0,1,0,1]]],
  info:{d:'전원이 있는 동안 접점이 붙었다 떨어지기를 되풀이하는 타이머입니다.',how:['OFF 시간과 ON 시간을 번갈아 되풀이합니다.','두 시간을 다르게 맞추면 트윈 타이머처럼 "10분 정지, 1분 운전" 같은 주기 운전이 됩니다.'],use:'경보등 점멸, 부저 단속, 교반기·제상 주기 운전.',chk:'점멸 부하가 크면 접점이 빨리 닳습니다. 모터는 릴레이나 마그네트를 거쳐 켜세요.'},
  draw:tDraw('FLK',(p,s)=>s.on?(s.done?'ON':'OFF'):opt(p,'t')+'/'+opt(p,'t2'))}),

pba:sw2('',s=>btn(['#17803f','#25a557'],s.on),{name:'푸시버튼 a접점 (기동)',terms:{13:[16,72,1],14:[48,72,1]},tr:{13:'a접점',14:'a접점'},ct:[{a:'13',b:'14',k:'a',pb:1,n:'a접점(NO)',on:s=>s.on}],mom:1,alts:p=>[{n:'',f:s=>s.on=false},{n:p.id+' 누름',f:s=>s.on=true}],pv:[['뗌',{}],['누름',{on:true}]],
  info:{d:'누르는 동안에만 붙는 버튼입니다. 손을 떼면 바로 떨어집니다.',how:['평소 13-14가 떨어져 있고, 누르면 붙습니다(평상시 열림, NO).'],use:'기동 신호. 손을 떼도 계속 돌게 하려면 릴레이나 마그네트의 a접점을 나란히 이어 자기유지합니다.',chk:'도통 시험에서 누를 때만 통전이면 정상입니다. 단자 번호 끝자리 3·4는 a접점을 뜻합니다.'}}),
pbb:sw2('',s=>btn(['#a51d1d','#d63a34'],s.on),{name:'푸시버튼 b접점 (정지)',terms:{11:[16,72,1],12:[48,72,1]},tr:{11:'b접점',12:'b접점'},ct:[{a:'11',b:'12',k:'b',pb:1,n:'b접점(NC)',on:s=>!s.on}],mom:1,alts:p=>[{n:'',f:s=>s.on=false},{n:p.id+' 누름',f:s=>s.on=true}],pv:[['뗌',{}],['누름',{on:true}]],
  info:{d:'누르는 동안에만 떨어지는 버튼입니다.',how:['평소 11-12가 붙어 있고, 누르면 떨어집니다(평상시 닫힘, NC).'],use:'정지 신호. 전선이 끊어져도 정지 쪽으로 동작하므로 정지에는 b접점을 씁니다.',chk:'평소 통전, 누르면 끊김이 정상입니다. 단자 번호 끝자리 1·2는 b접점을 뜻합니다.'}}),
ems:sw2('',s=>`<rect x="8" y="17" width="48" height="44" rx="6" fill="#f2c200"/>`+btn(['#8f1616','#e02a22'],s.on,1),{name:'비상정지 버튼',pre:'EMS',terms:{11:[16,72,1],12:[48,72,1]},tr:{11:'b접점',12:'b접점'},ct:[{a:'11',b:'12',k:'b',pb:1,n:'b접점(NC)',on:s=>!s.on}],latch:s=>s.on=!s.on,alts:p=>[{n:'',f:s=>s.on=false},{n:p.id+' 눌림',f:s=>s.on=true}],pv:[['복귀',{}],['눌림',{on:true}]],
  info:{d:'한 번 누르면 눌린 채로 잠기는 정지 버튼입니다.',how:['누르면 11-12가 떨어진 채 유지되고, 돌려서 당기면 돌아옵니다. 여기서는 다시 누르면 복귀합니다.'],use:'조작 회로 맨 앞에 직렬로 넣어, 누르면 전체 코일이 끊기게 합니다.',chk:'복귀시켰다고 기계가 저절로 다시 돌면 안 됩니다. 자기유지 회로로 다시 기동해야 돌도록 짜세요.'}}),
ss:sw2('',s=>knob(32,s.on?40:-40),{name:'셀렉터 스위치 2단',pre:'SS',terms:{13:[16,72,1],14:[48,72,1]},tr:{13:'a접점',14:'a접점'},ct:[{a:'13',b:'14',k:'a',sel:1,n:'오른쪽에서 붙음',on:s=>s.on}],latch:s=>s.on=!s.on,alts:p=>[{n:'',f:s=>s.on=false},{n:p.id+' 오른쪽',f:s=>s.on=true}],pv:[['왼쪽',{}],['오른쪽',{on:true}]],
  info:{d:'돌린 위치를 그대로 유지하는 스위치입니다.',how:['오른쪽으로 돌리면 13-14가 붙고, 왼쪽이면 떨어집니다.'],use:'운전/정지 선택, 등 켜기.',chk:'정전 뒤 전기가 다시 들어오면 바로 동작하므로, 저절로 돌면 위험한 기계에는 자기유지 회로를 쓰세요.'}}),
ss3:{cat:'조작 스위치',name:'셀렉터 스위치 3단 (수동-정지-자동)',pre:'SS',w:128,h:88,terms:row(['13','14','23','24'],72,1),tr:{13:'수동 접점',14:'수동 접점',23:'자동 접점',24:'자동 접점'},init:()=>({pos:0}),
  ct:[{a:'13',b:'14',k:'a',sel:1,n:'왼쪽(수동)에서 붙음',on:s=>s.pos===-1},{a:'23',b:'24',k:'a',sel:1,n:'오른쪽(자동)에서 붙음',on:s=>s.pos===1}],latch:(s,p,fx)=>{s.pos=Math.max(-1,Math.min(1,(s.pos||0)+(fx<.5?-1:1)))},
  alts:p=>[{n:'',f:s=>s.pos=0},{n:p.id+' 수동',f:s=>s.pos=-1},{n:p.id+' 자동',f:s=>s.pos=1}],pv:[['수동',{pos:-1}],['정지',{pos:0}],['자동',{pos:1}]],
  info:{d:'수동, 정지, 자동 세 위치를 고르는 스위치입니다.',how:['왼쪽이면 13-14, 오른쪽이면 23-24가 붙고, 가운데서는 둘 다 떨어집니다.','전원을 넣은 상태에서 스위치의 왼쪽이나 오른쪽을 누르면 그쪽으로 한 칸 돌아갑니다.'],use:'자동(센서로 운전)과 수동(사람이 운전)을 나눌 때.',chk:'점검할 때는 가운데(정지)에 두고 차단기까지 내린 뒤 작업하세요.'},
  draw:(p,s)=>box(128,88)+tx(22,34,'수동',12,s.pos===-1?'#ffd36b':'#c9c7bd')+tx(106,34,'자동',12,s.pos===1?'#ffd36b':'#c9c7bd')+tx(64,13,esc(p.id),13)+knob(64,(s.pos||0)*45)},

lim:co({name:'리밋·근접 스위치',pre:'LS',tr:{C:'공통(COM)',A:'a접점. 감지하면 붙음',B:'b접점. 감지하면 떨어짐'},latch:s=>s.on=!s.on,alts:p=>[{n:'',f:s=>s.on=false},{n:p.id+' 감지',f:s=>s.on=true}],pv:[['감지 없음',{}],['감지',{on:true}]],
  info:{d:'물체가 닿거나 가까이 오면 접점이 바뀌는 스위치입니다.',how:['감지하면 C-A가 붙고 C-B가 떨어집니다. 여기서는 누를 때마다 감지 상태가 바뀝니다.'],use:'문 닫힘 확인, 이동 끝 위치 정지, 밸브 열림·닫힘 확인.',chk:'직류 3선식 근접센서는 접점이 아니라 트랜지스터 출력입니다. 이 부품은 접점 출력형 기준입니다.'},
  draw:(p,s)=>box(96,112)+tx(48,15,esc(p.id),13)+`<rect x="14" y="36" width="44" height="26" rx="4" fill="url(#gM)"/><rect x="50" y="34" width="12" height="30" fill="#e07a1a"/><rect x="${s.on?66:80}" y="30" width="10" height="38" fill="#9aa3a8" stroke="#333"/>`+led(24,72,s.on,'#ffb000')+tx(56,76,s.on?'감지':'-',11,'#c9c7bd')}),
float:co({name:'플로트(수위) 스위치',pre:'FL',tr:{C:'공통(COM)',A:'저수위에서 붙음 (급수용)',B:'고수위에서 붙음 (배수용)'},ct:[{a:'C',b:'A',k:'a',n:'저수위 접점 (급수)',on:s=>s.on},{a:'C',b:'B',k:'b',n:'고수위 접점 (배수)',on:s=>!s.on}],
  flip:(p,s,r,e)=>{const n=s.on?e.level<80:e.level<=30;if(n===!!s.on)return false;s.on=n;return true},alts:p=>[{n:'',f:(s,e)=>e.level=95},{n:p.id+' 저수위',f:(s,e)=>e.level=10}],env:['level','지금 수위',0,100,'%'],pv:[['물 참',{}],['저수위',{on:true}]],
  info:{d:'물탱크 수위에 따라 펌프를 켜고 끄는 스위치입니다.',how:['수위가 30% 아래로 내려가면 C-A가 붙고, 80%까지 차면 떨어집니다. 두 높이가 달라 펌프가 자주 켜졌다 꺼지지 않습니다.','단상 펌프가 돌면 수위가 오르고, 서 있으면 천천히 내려갑니다.'],use:'고가수조 급수(C-A), 집수정 배수(C-B).',chk:'설명창의 수위 막대를 움직여 접점이 바뀌는 높이를 확인하세요.'},
  draw:(p,s,r,e)=>{const l=e?.level??60,y=78-l*.5;return box(96,112)+tx(48,15,esc(p.id),13)+`<rect x="14" y="24" width="46" height="56" rx="3" fill="#dfe6ea" stroke="#888"/><rect x="15" y="${y}" width="44" height="${79-y}" fill="#3c93d6"/><circle cx="37" cy="${y}" r="6" fill="#e8821e" stroke="#7a3d05"/><path d="M60 63h6M60 38h6" stroke="#fff"/>`+tx(77,43,'상',11)+tx(77,68,'하',11,s.on?'#ffd36b':'#fff')+tx(37,74,Math.round(l)+'%',11,'#08324f')}}),
ps:co({name:'압력 스위치',pre:'PS',init:()=>({v:.8}),tr:{C:'공통(COM)',A:'압력이 설정보다 높으면 붙음 (경보)',B:'압력이 설정보다 높으면 떨어짐 (정지)'},set:[num('sp','동작 압력',1.8,.05,1/0,.1,'MPa'),num('df','복귀 차압',.3,.01,1/0,.1,'MPa')],slide:['v','지금 압력',0,3,'MPa',.05],
  flip:(p,s)=>{const n=s.on?s.v>opt(p,'sp')-opt(p,'df'):s.v>=opt(p,'sp');if(n===!!s.on)return false;s.on=n;return true},alts:p=>[{n:'',f:s=>s.v=.5},{n:p.id+' 압력 상승',f:s=>s.v=3}],pv:[['정상 압력',{v:.8}],['고압',{on:true,v:2.2}]],
  info:{d:'압력이 설정값을 넘으면 접점이 바뀌는 보호 스위치입니다.',how:['동작 압력 이상이면 C-B가 떨어지고 C-A가 붙습니다.','압력이 "동작 압력 - 차압"까지 내려가야 돌아옵니다.'],use:'냉동기·보일러 고압 차단. C-B를 압축기나 버너 코일 회로에 직렬로 넣습니다.',chk:'설명창에서 지금 압력을 움직여 트립과 복귀 지점을 확인하세요. 저압용은 접점을 반대로 씁니다.'},
  draw:(p,s)=>{const a=(-120+80*(s.v??.8))*Math.PI/180;return box(96,112)+tx(48,15,esc(p.id),13)+`<circle cx="48" cy="50" r="28" fill="#fbfbf6" stroke="url(#gM)" stroke-width="4"/><path d="M48 50L${48+Math.sin(a)*21} ${50-Math.cos(a)*21}" stroke="${s.on?'#d11f1f':'#17191a'}" stroke-width="3" stroke-linecap="round"/><circle cx="48" cy="50" r="3"/>`+tx(48,71,(s.v??.8).toFixed(2),11,'#17191a')}}),
tc:{cat:'센서·제어',name:'디지털 온도조절기',pre:'TC',w:160,h:112,terms:row(['P1','P2','C','A','B'],96,1),coil:['P1','P2'],volt:220,tr:{P1:'동작 전원 220V',P2:'동작 전원 220V',C:'출력 공통(COM)',A:'출력 a접점. 출력 ON이면 붙음',B:'출력 b접점. 출력 ON이면 떨어짐'},
  ct:[{a:'C',b:'A',k:'a',n:'출력 a접점',on:s=>s.done},{a:'C',b:'B',k:'b',n:'출력 b접점',on:s=>!s.done}],loads:()=>[['P1','P2',1/30000]],
  set:[num('sv','설정 온도',40,-200,1/0,1,'℃'),num('df','편차',3,.1,1/0,1,'℃'),{k:'md',l:'제어 방식',v:'h',o:[['h','가열'],['c','냉각']]}],env:['temp','지금 온도',-30,120,'℃'],
  flip:(p,s,r,e)=>{if(coilFlip(p,s,r,(s,n)=>{if(!n)s.done=false}))return true;if(!s.on)return false;const sv=opt(p,'sv'),d=opt(p,'df'),t=e.temp,n=opt(p,'md')==='h'?(s.done?t<sv:t<=sv-d):(s.done?t>sv:t>=sv+d);if(n===!!s.done)return false;s.done=n;return true},
  alts:p=>[{n:'',f:(s,e)=>e.temp=opt(p,'md')==='h'?opt(p,'sv')+30:opt(p,'sv')-30},{n:p.id+(opt(p,'md')==='h'?' 온도 낮음':' 온도 높음'),f:(s,e)=>e.temp=opt(p,'md')==='h'?opt(p,'sv')-30:opt(p,'sv')+30}],pv:[['전원 OFF',{}],['출력 OFF',{on:true}],['출력 ON',{on:true,done:true}]],
  info:{d:'센서로 잰 온도를 설정값과 비교해 출력 접점을 켜고 끕니다.',how:['가열 방식은 "설정 - 편차" 아래에서 출력이 켜지고 설정 온도에 닿으면 꺼집니다. 냉각 방식은 반대입니다.','편차를 좁히면 온도는 일정해지지만 릴레이와 마그네트가 자주 움직입니다.','히터가 켜지면 온도가 오르고, 꺼지면 실온으로 천천히 돌아옵니다.'],use:'히터·냉동기 자동 운전.',chk:'윗줄이 지금 온도, 아랫줄이 설정 온도입니다. 센서가 끊기면 실제 제품은 보통 오류 글자를 띄웁니다.'},
  draw:(p,s,r,e)=>box(160,112)+`<rect x="8" y="8" width="104" height="66" rx="4" fill="#120d0c" stroke="#666"/>`+(s.on?tx(104,38,(e?.temp??22).toFixed(1),28,'#ff5a3c','end')+tx(104,65,opt(p,'sv'),20,'#56e08a','end'):'')+tx(14,24,'PV',11,'#aaa','start')+tx(14,60,'SV',11,'#aaa','start')+tx(136,24,esc(p.id),13)+led(124,48,s.done)+tx(144,52,'OUT',11,'#c9c7bd')},

lamp:sw2('',()=>'',{cat:'표시·부하',name:'표시등 (파일럿 램프)',pre:'L',terms:{1:[16,72,1],2:[48,72,1]},tr:{1:'전원',2:'전원 (보통 N쪽)'},loads:p=>[['1','2',cg(p,15000)]],set:[{k:'color',l:'색',v:'g',o:Object.entries(LC).map(([k,v])=>[k,v[2]])},vSet(VA,'정격 전압')],pv:[['꺼짐',{}],['켜짐',{demo:1}]],
  info:{d:'운전, 정지, 경보 상태를 알려 주는 등입니다.',how:['두 단자 사이에 정격 전압이 걸리면 켜집니다. 극성은 없습니다.','두 개를 직렬로 이으면 전압이 나뉘어 둘 다 어둡거나 꺼집니다. 여러 개는 나란히(병렬) 이으세요.'],use:'보통 녹색은 정지나 전원, 적색은 운전, 황색은 경보로 쓰지만 현장마다 다르니 도면을 따르세요.',chk:'안 켜지면 먼저 두 단자 전압을 재세요. 220V가 나오는데 꺼져 있으면 램프 불량입니다.'},
  draw:(p,s,r)=>{const c=LC[p.color||opt(p,'color')],v=s.demo?1:lv(r,p)/rated(p);return box(64,88)+tx(32,15,esc(p.id),13)+`<circle cx="32" cy="39" r="20" fill="url(#gM)"/><circle cx="32" cy="39" r="16" fill="${c[0]}"/>`+(v>.3?`<circle cx="32" cy="39" r="30" fill="${c[1]}" opacity="${Math.min(.45,.4*v*v)}"/><circle cx="32" cy="39" r="16" fill="${c[1]}" opacity="${Math.min(1,v*v)}"/>`:'')+`<ellipse cx="27" cy="32" rx="6" ry="4" fill="#fff" opacity=".45"/>`}}),
bz:sw2('',()=>'',{cat:'표시·부하',name:'부저',pre:'BZ',terms:{1:[16,72,1],2:[48,72,1]},volt:220,snd:1,tr:{1:'전원',2:'전원'},loads:p=>[['1','2',cg(p,15000)]],set:[vSet(VD,'정격 전압')],pv:[['멈춤',{}],['울림',{demo:1}]],
  info:{d:'이상이 생겼을 때 소리로 알리는 경보기입니다.',how:['정격 전압이 걸린 동안 울립니다.'],use:'EOCR 트립, 고온·고압 경보. 부저 정지 버튼을 따로 두면 원인을 찾는 동안 소리만 끌 수 있습니다.',chk:'플리커 타이머를 거치면 끊어서 울립니다.'},
  draw:(p,s,r)=>{const on=s.demo||lv(r,p)>rated(p)*.7;return box(64,88)+tx(32,15,esc(p.id),13)+`<circle cx="32" cy="39" r="20" fill="#17191a" stroke="#888"/><path d="M22 34h20M20 39h24M22 44h20" stroke="#777" stroke-width="2.4"/>`+(on?`<path class="pulse" d="M8 28q-6 11 0 22M56 28q6 11 0 22" stroke="#ffb000" stroke-width="3" fill="none"/>`:'')}}),
motor3:{cat:'표시·부하',name:'3상 모터 (3단자)',pre:'M',flat:1,w:128,h:144,terms:{U:[32,16,-1],V:[64,16,-1],W:[96,16,-1]},main:['U','V','W'],tr:{U:'R상 (정회전 기준)',V:'S상',W:'T상'},set:mSet,volt:220,
  loads:(p,s)=>{const g=mG(p,s,lineA(p)/220);return[['U','n*',g],['V','n*',g],['W','n*',g]]},adv:motorAdv(220),pv:[['정지',{}],['정회전',{spd:1,dir:1,state:'정회전'}],['역회전',{spd:1,dir:-1,state:'역회전'}]],
  info:{d:'3상 전원으로 도는 유도전동기입니다. 권선 결선이 안에서 끝나 있어 단자가 3개입니다.',...mInfo},draw:motorDraw(128,'3상 모터')},
motor6:{cat:'표시·부하',name:'3상 모터 (6단자, Y-Δ용)',pre:'M',flat:1,w:192,h:144,terms:row(['U','V','W','Z','X','Y'],16,-1),main:['U','V','W','X','Y','Z'],tr:{U:'1권선 시작 (R상)',V:'2권선 시작 (S상)',W:'3권선 시작 (T상)',X:'1권선 끝',Y:'2권선 끝',Z:'3권선 끝'},set:mSet,volt:380,
  loads:(p,s)=>{const g=mG(p,s,lineA(p)/(1.732*380));return[['U','X',g],['V','Y',g],['W','Z',g]]},adv:motorAdv(380),pv:[['정지',{}],['운전',{spd:1,dir:1,state:'정회전'}]],
  info:{d:'권선 3개의 양 끝이 모두 나와 있어 Y와 Δ 결선을 바꿀 수 있는 모터입니다.',how:['X·Y·Z를 한데 묶으면 Y결선입니다. 권선마다 220V만 걸려 기동 전류와 토크가 1/3로 줄어듭니다.','R-U-Z, S-V-X, T-W-Y로 이으면 Δ결선입니다. 권선마다 380V가 걸려 제 힘을 냅니다.','Y용과 Δ용 마그네트가 동시에 붙으면 상끼리 단락되므로 인터록이 꼭 필요합니다.'],use:'보통 5.5kW 이상 펌프·압축기의 기동 전류를 줄일 때.',chk:'U-X, V-Y, W-Z만 서로 통전이어야 합니다. 다른 조합이 통전이면 단락편이 남아 있거나 권선 불량입니다.'},draw:motorDraw(192,'6단자 모터')},
motor1:{cat:'표시·부하',name:'단상 모터 (펌프·팬)',pre:'P',flat:1,w:96,h:120,terms:{1:[32,16,-1],2:[64,16,-1]},volt:220,tr:{1:'전원 220V',2:'전원 220V'},set:[num('w','용량',400,1,1/0,50,'W')],loads:p=>[['1','2',opt(p,'w')/.8/48400]],
  adv:(p,s,r,dt)=>{const on=lv(r,p)>150,o=s.spd>.5;s.dir=1;s.spd=Math.max(0,Math.min(1,(s.spd||0)+(on?dt:-dt)));return o!==s.spd>.5},pv:[['정지',{}],['운전',{spd:1,dir:1}]],
  info:{d:'220V로 도는 작은 펌프나 팬입니다.',how:['두 단자에 220V가 걸리면 돕니다. 이 시뮬레이터에서는 돌면 물탱크 수위가 올라갑니다.'],use:'급수 펌프, 환기 팬, 응축기 팬.',chk:'웅 소리만 나고 돌지 않으면 콘덴서 불량이나 축 걸림을 의심합니다.'},
  draw:(p,s)=>box(96,30,'url(#gK)',4)+`<circle cx="48" cy="66" r="34" fill="#2c5d3a" stroke="#143020" stroke-width="3"/><g class="${s.spd>0?'cw'+(s.spd<.6?' slow':''):''}" style="transform-origin:48px 66px">${[0,90,180,270].map(a=>`<path transform="rotate(${a} 48 66)" d="M45 62C32 50 38 38 52 37C52 48 54 56 51 62Z" fill="#cfe3d2"/>`).join('')}<circle cx="48" cy="66" r="6" fill="url(#gM)"/></g>`+tx(48,115,esc(p.id),13,'var(--ink)')},
heater:{cat:'표시·부하',name:'히터',pre:'HT',flat:1,w:96,h:104,terms:{1:[32,16,-1],2:[64,16,-1]},tr:{1:'전원',2:'전원'},set:[num('w','용량',1000,1,1/0,100,'W'),{k:'volt',l:'정격 전압',v:'220',o:VO}],loads:p=>[['1','2',opt(p,'w')/rated(p)**2]],
  adv:(p,s,r)=>{const h=lv(r,p)>rated(p)*.6;if(h===!!s.hot)return false;s.hot=h;return true},pv:[['꺼짐',{}],['가열',{hot:1}]],
  info:{d:'전기로 열을 내는 저항 부하입니다.',how:['전류 = 용량 ÷ 전압입니다. 1kW·220V면 약 4.5A가 흐릅니다.'],use:'제상, 가열, 크랭크케이스 보온.',chk:'저항 = 전압² ÷ 용량입니다. 1kW·220V 히터는 약 48Ω이 나와야 합니다.'},
  draw:(p,s)=>box(96,30,'url(#gK)',4)+`<path d="M32 26V44Q32 50 26 50Q14 50 14 58T26 66H70Q82 66 82 74T70 82H20" fill="none" stroke="${s.hot?'#ff5a2a':'#8d8f8c'}" stroke-width="7" stroke-linecap="round"/><path d="M64 26V50" stroke="${s.hot?'#ff5a2a':'#8d8f8c'}" stroke-width="7"/>`+(s.hot?`<path d="M14 58T26 66H70" stroke="#ffd08a" stroke-width="2" fill="none"/>`:'')+tx(48,100,esc(p.id),13,'var(--ink)')},
vm:{cat:'계측기',name:'전압계',pre:'V',w:96,h:96,terms:{1:[32,80,1],2:[64,80,1]},tr:{1:'측정 단자',2:'측정 단자'},meter:1,loads:()=>[['1','2',1e-6]],info:{d:'두 단자 사이의 전압을 보여 줍니다.',how:['재려는 곳에 나란히(병렬) 연결합니다.'],use:'R-S-T 상간 380V, 상-N 220V 확인.',chk:'화면 아래 테스터를 쓰면 선을 달지 않고도 아무 단자나 잴 수 있습니다.'},
  draw:(p,s,r)=>{const v=lv(r,p),a=(-50+100*Math.min(1,v/500))*Math.PI/180;return box(96,96,'url(#gK)')+`<rect x="8" y="6" width="80" height="54" rx="3" fill="#fbfbf6"/><path d="M20 42A36 36 0 0 1 76 42" fill="none" stroke="#17191a" stroke-width="1.5"/><path d="M48 58L${48+Math.sin(a)*36} ${58-Math.cos(a)*36}" stroke="#d11f1f" stroke-width="2"/>`+tx(48,54,Math.round(v)+' V',13,'#17191a')+tx(16,18,esc(p.id),11,'#17191a')}},
am:{cat:'계측기',name:'전류계',pre:'A',w:96,h:96,terms:{1:[32,80,1],2:[64,80,1]},tr:{1:'입력',2:'출력'},ct:[{a:'1',b:'2',k:'link',m:1,n:'측정 회로',on:()=>true}],info:{d:'전선에 흐르는 전류를 보여 줍니다.',how:['전선을 끊고 그 사이에 직렬로 넣습니다. 큰 전류는 실제로 CT를 거쳐 잽니다.'],use:'모터 운전 전류, 기동 전류 확인.',chk:'전압계처럼 나란히 연결하면 단락이 됩니다. 이 시뮬레이터에서도 차단기가 떨어집니다.'},
  draw:(p,s,r)=>{const v=r?.I?.[p.id]?.['1']||0,a=(-50+100*Math.min(1,v/AMAX(v)))*Math.PI/180;return box(96,96,'url(#gK)')+`<rect x="8" y="6" width="80" height="54" rx="3" fill="#fbfbf6"/><path d="M20 42A36 36 0 0 1 76 42" fill="none" stroke="#17191a" stroke-width="1.5"/><path d="M48 58L${48+Math.sin(a)*36} ${58-Math.cos(a)*36}" stroke="#1a64ad" stroke-width="2"/>`+tx(48,54,v.toFixed(1)+' A',13,'#17191a')+tx(16,18,esc(p.id),11,'#17191a')}}
};
/* 램프 색은 예전 저장분(p.color)도 읽음 */
const lampColor=p=>LC[p.color||opt(p,'color')];
const DEFS=`<defs><pattern id="gD" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="16" cy="16" r="1.3" fill="var(--dim)" opacity=".35"/></pattern><linearGradient id="gK" x2="0" y2="1"><stop stop-color="#44484a"/><stop offset=".5" stop-color="#2b2d2e"/><stop offset="1" stop-color="#1e2021"/></linearGradient><linearGradient id="gI" x2="0" y2="1"><stop stop-color="#faf9f2"/><stop offset="1" stop-color="#d9d6c8"/></linearGradient><linearGradient id="gG" x2="0" y2="1"><stop stop-color="#7d8287"/><stop offset="1" stop-color="#53585d"/></linearGradient><linearGradient id="gM" x2="1" y2="1"><stop stop-color="#f3f3ee"/><stop offset=".5" stop-color="#b4b5ae"/><stop offset="1" stop-color="#83847d"/></linearGradient><linearGradient id="gB" x2="0" y2="1"><stop stop-color="#3f7fb3"/><stop offset="1" stop-color="#1e4b73"/></linearGradient></defs>`;
