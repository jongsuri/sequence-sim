/* ===== 화면과 조작 ===== */
{
const $=i=>document.getElementById(i),KEY='seqsim-v1',clone=o=>JSON.parse(JSON.stringify(o));
let S={les:'l3',mode:'guide',docs:{},free:null,score:{},tab:'draw',lt:'les',side:0,theme:'',look:'sym',fz:1,wf:'all',stv:'seq',shut:false,slots:[],done:{},seen:0,speed:1,snd:true,vol:40,fd:{}};
let doc,les,nets={},run=false,st={},R=null,paths=[],hist=[],pend=null,sel=null,probe=null,tester=false,tm='ac',Rac=null,RacK=null,inspect=false,shortW=[],cam={x:0,y:0,k:1},userCam=false,rub=null,note=null,flips=[],timer=null;
let pick=null,demo=null,shT='live';
/* 화면 방식은 셋: 배선 작업(전원 끔), 작동 시험(전원 켬), 배선 확인(trace). 배선 확인에서는 부품을 고르기만 하고 회로는 움직이지 않는다 */
let trace=false;
let clock=0,last=0,LOG=[],CH=new Map,SH=null,pvI=0,phase={};
const wn=n=>/^\d/.test(n)?n+'번 선':n+'선';
const KIND={cb:'차단기',cb3:'차단기',cb4:'차단기',lamp:'램프',pba:'기동',pbb:'정지',ems:'비상정지',ss:'셀렉터',ss3:'셀렉터',ry:'릴레이',ry14:'릴레이',ton:'타이머',toff:'타이머',flk:'플리커',mc:'마그네트',eocr:'EOCR',motor3:'모터',motor6:'모터',motor1:'펌프',heater:'히터',tb:'단자대',fuse:'퓨즈',bz:'부저',tc:'온도조절기',float:'플로트',lim:'리밋',ps:'압력',vm:'전압계',am:'전류계'};
/* 과부하로 떨어지고 눌러서 RESET 하는 것 */
const isOL=p=>p.type==='eocr'||p.type==='th'||p.type==='inv'||!!typ(p).ol;
const ro=w=>{const c=(w.charCodeAt(w.length-1)-44032)%28;return w+(c>0&&c!==8?'으로':'로')};
const part=id=>doc.parts.find(p=>p.id===id);
const pName=id=>{const p=part(id);if(!p)return id;if(p.nm)return p.nm+' '+id;const k=KIND[p.type]||typ(p).kn||typ(p).name;return id==='CB'||(id==='EO'&&p.type==='eocr')||(id==='ELB'&&p.type==='elb')?k:k+' '+id};
const tNo=(p,n)=>p.type==='tb'?n.replace('U','번 위').replace('D','번 아래'):/^\d+$/.test(n)?n+'번':n;
const tName=t=>{const[i,n]=t.split('.'),p=part(i);return pName(i)+' '+(p?tNo(p,n):n)};
const isFree=()=>S.les==='free';
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
let redo=[];
const push=()=>{redo=[];hist.push(JSON.stringify(doc));if(hist.length>80)hist.shift()};
const PCQ=matchMedia('(min-width:1100px)'),isPC=()=>PCQ.matches;
const commit=d=>{if(isFree())S.free=d;else S.docs[S.les]=d;doc=d};
const newScore=()=>({err:0,hint:0,t0:Date.now(),t:null});
const valid=d=>fixBoard({parts:d.parts.filter(p=>TYPES[p.type]),wires:d.wires.filter(w=>termPos(d,w.a)&&termPos(d,w.b)),...(d.board?{board:d.board}:{})});
/* 작업 구역: 부품을 놓을 수 있는 범위. 테두리 손잡이로 넓히고 좁힌다 */
const bounds=d=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of d.parts){x0=Math.min(x0,p.x);y0=Math.min(y0,p.y-(typ(p).poles?24:0));x1=Math.max(x1,p.x+W(p));y1=Math.max(y1,p.y+H(p)+(typ(p).flat||p.type==='tb'?16:0))}return d.parts.length?{x0,y0,x1,y1}:{x0:0,y0:0,x1:64,y1:64}};
const dn8=v=>Math.floor(v/G)*G,up8=v=>Math.ceil(v/G)*G;
const fitBoard=(d,w=0,h=0)=>{const b=bounds(d),x=dn8(b.x0-32),y=dn8(b.y0-32);return{x,y,w:Math.max(w,up8(b.x1+32)-x),h:Math.max(h,up8(b.y1+48)-y)}};
function fixBoard(d){let b=d.board;if(!b||!['x','y','w','h'].every(k=>isFinite(b[k])))b=fitBoard(d,480,360);else b={x:dn8(+b.x),y:dn8(+b.y),w:Math.min(8000,up8(+b.w)),h:Math.min(8000,up8(+b.h))};const q=bounds(d),x=Math.min(b.x,dn8(q.x0-8)),y=Math.min(b.y,dn8(q.y0-8));d.board={x,y,w:Math.max(b.x+b.w,up8(q.x1+8))-x,h:Math.max(b.y+b.h,up8(q.y1+8))-y};return d}
const growBoard=n=>{push();const b=doc.board;doc.board=n?{x:b.x-n,y:b.y-n,w:b.w+2*n,h:b.h+2*n}:fitBoard(doc);fit();draw();save()};
const L9=LESSONS.find(l=>l.id==='l9');
function open(id){
  if(demo)stop();if(!LESSONS.some(l=>l.id===id)&&id!=='free')id='l3';pick=null;
  S.les=id;les=LESSONS.find(l=>l.id===id)||null;
  if(!les)doc=S.free=valid(S.free||finish(L9,lessonDoc(L9)));
  else{const o=S.docs[id],d=lessonDoc(les);if(o){for(const p of d.parts){const q=o.parts?.find(q=>q.id===p.id&&q.type===p.type);if(q){p.x=q.x;p.y=q.y;if(q.o)p.o=q.o}}d.wires=(o.wires||[]).filter(w=>termPos(d,w.a)&&termPos(d,w.b));d.board=o.board}if(!d.board)d.board=fitBoard(d);doc=S.docs[id]=fixBoard(d);S.score[id]??=newScore()}
  stop();hist=[];redo=[];pend=sel=probe=note=null;tester=inspect=trace=false;closeSheet();rebuild();fit();draw();$('pane').scrollTo(0,0);save()}
/* 회로가 바뀔 때마다 다시 계산하는 것 */
function rebuild(){
  paths=routeAll(itemsOf(doc),doc.wires);nets=les?les.nets:netsFrom(doc);paneKey='';
  const U=uf();doc.wires.forEach(w=>U.u(w.a,w.b));phase={};let q=[];
  for(const p of doc.parts){const t=typ(p);if(t.poles&&opt(p,'src')!=='off')for(const h of t.poles)q.push([U.f(p.id+'.2'+h),h])}
  q.forEach(([r,h])=>phase[r]??=h);let fr=new Set(q.map(x=>x[0]));
  while(fr.size){const nx=new Set;for(const p of doc.parts)for(const c of ctOf(p))if(c.k==='main'||thru(p,c)){const a=U.f(p.id+'.'+c.a),b=U.f(p.id+'.'+c.b);for(const[x,y]of[[a,b],[b,a]])if(fr.has(x)&&!phase[y]){phase[y]=phase[x];nx.add(y)}}fr=nx}
  phase.f=U.f}
const refit=()=>{if(userCam)return;const b=svg.getBoundingClientRect();if(paths.some(P=>P?.some(([x,y])=>{const u=cam.x+x*cam.k,v=cam.y+y*cam.k;return u<4||v<4||u>b.width-4||v>b.height-4})))fit()};
const V0=v=>{const r=Math.round(v);return r===381?380:r===221?220:r};
const isMain=t=>{const p=part(t.split('.')[0]),n=t.split('.')[1];return p&&(typ(p).main?.includes(n)||(typ(p).poles?.length>2&&/^2[RST]$/.test(n)))};

/* ---------- 배선 ---------- */
const say=(t,bad)=>{note={t,bad}};
function connect(a,b){
  pend=null;sel=null;if(a===b)return;
  if(les&&!doc.wires.length&&!S.score[S.les].err)S.score[S.les].t0=Date.now();
  if(deg(doc,a)>1||deg(doc,b)>1)return say(`${tName(deg(doc,a)>1?a:b)} 단자에는 이미 2가닥이 물려 있어요. 같은 선번호의 다른 단자에서 이어 가세요.`,1);
  if(joined(doc,a,b))return say('이미 다른 전선으로 이어진 단자끼리예요.');
  if(les){const n=netOf(nets,a),m=netOf(nets,b),sc=S.score[S.les];
    if(!n||n!==m){sc.err++;const p=[a,b].find(t=>/\.1[RSTN]$/.test(t)&&typ(partOf(doc,t)).poles);
      say(p?'차단기 위쪽은 전원이 늘 살아 있는 1차측이에요. 아래쪽 2차 단자에서 따세요.':S.mode==='guide'?`틀렸어요. ${tName(a)}은(는) ${n?wn(n):'쓰지 않는 단자'}, ${tName(b)}은(는) ${m?wn(m):'쓰지 않는 단자'}이에요.`:`${tName(a)} ↔ ${tName(b)}: 도면과 다른 연결이에요. (오답 ${sc.err}회)`,1);return save()}}
  push();doc.wires.push({a,b});note=null;rebuild();refit();
  if(les&&!nextWire(les,doc)){const s=S.score[S.les];s.t??=Math.round((Date.now()-s.t0)/1000);if(S.mode==='test'&&!s.auto){const g=grade(s),o=S.done[S.les];if(!o||g.p>o.p)S.done[S.les]=g}}
  save()}
const grade=s=>{const p=Math.max(0,100-5*s.err-3*s.hint);return{p,g:p>=90?'A':p>=80?'B':p>=70?'C':'D'}};
function removeSel(){if(!sel||run)return;push();if(sel.wire!=null)doc.wires.splice(sel.wire,1);else{doc.parts=doc.parts.filter(p=>p.id!==sel.part);doc.wires=doc.wires.filter(w=>![w.a,w.b].some(t=>t.split('.')[0]===sel.part))}sel=null;closeSheet();rebuild();draw();save()}
const numOf=t=>netOf(nets,t)||'?';
function look(...ts){const b=svg.getBoundingClientRect(),q=ts.map(t=>termPos(doc,t));const x0=Math.min(...q.map(p=>p.x))-70,x1=Math.max(...q.map(p=>p.x))+70,y0=Math.min(...q.map(p=>p.y))-60,y1=Math.max(...q.map(p=>p.y))+60,k=Math.min(b.width/(x1-x0),b.height/(y1-y0),1.5);cam={k,x:(b.width-k*(x0+x1))/2,y:(b.height-k*(y0+y1))/2};userCam=true;draw()}
function guide(nx){
  const g=$('guide'),a=$('act');let t='',act=null,cls='';const left=les?nextWire(les,doc):null;
  $('mv').hidden=$('tm').hidden=!tester;if(tester)for(const e of $('tm').children)e.setAttribute('aria-pressed',e.dataset.tm===tm);
  if(tester){const m=measure();$('mv').textContent=m[0];t=m[1];cls='meter'}
  else if(inspect){t='<b>설명 보기.</b> 알고 싶은 부품, 단자, 전선, 도면 기호를 누르세요.';act=['끝내기',()=>{inspect=false;draw()}]}
  else if(trace&&!(run&&note?.bad)){const V=viewWires();if(!V)t='<b>배선 확인.</b> 볼 부품이나 전선을 누르세요. 버튼을 눌러도 회로는 움직이지 않아요.';else{const L=[...V.w].map(i=>doc.wires[i]),N=[...new Set(L.map(w=>wn(numOf(w.a))))];t=`<b>${pick.id?esc(pName(pick.id)):wn(pick.net)}</b> ${L.length?`전선 ${L.length}가닥${pick.id?': '+N.join(', '):''}`:'이어진 전선이 없습니다.'}`}
    act=V?['고르기 취소',unfocus]:null;cls='demo'}
  else if(demo){const q=les.story[Math.max(0,demo.i)];t=`<b>${demo.i+1}/${les.story.length}</b> ${esc(q[1])}`;act=['끝내기',demoEnd];cls='demo'}
  else if(sel&&!run){const w=doc.wires[sel.wire];t=w?`<b>${wn(numOf(w.a))}</b> ${esc(tName(w.a))} ↔ ${esc(tName(w.b))}`:`<b>${esc(pName(sel.part))}</b> 선택됨.${isPC()?' 끌어서 옮기거나 오른쪽 아래에서 설정을 바꾸세요.':' 길게 누르면 설명과 설정이 나와요.'}`;act=['삭제',removeSel]}
  else if(note){t=esc(note.t);cls=note.bad?'err':''}
  else if(run){const cb=doc.parts.find(p=>typ(p).poles&&opt(p,'src')!=='off');
    if(!cb)t='전원이 있는 차단기가 없어요.';else if(!st[cb.id].on)t=st[cb.id].trip?'<b>차단기가 떨어졌어요.</b> 원인을 고친 뒤 눌러서 다시 올리세요.':'<b>차단기를 눌러 ON</b> 하세요.';
    else{const on=doc.parts.filter(active).map(p=>p.id);t=`${les?esc(les.goal)+' ':''}<b>${on.length?'동작 중: '+on.map(esc).join(', '):'동작 중인 부하 없음'}</b>`}}
  else if(les&&!left){const s=S.score[S.les],q=grade(s),i=LESSONS.indexOf(les);cls='done';t=S.mode==='test'&&!s.auto?`<b>완료 ${q.g} (${q.p}점)</b> 오답 ${s.err}회, 힌트 ${s.hint}회, ${s.t>59?Math.floor(s.t/60)+'분 ':''}${s.t%60}초`:'<b>배선 완료.</b> 전원을 넣어 동작을 확인하세요.';act=LESSONS[i+1]?['다음 회로',()=>open(LESSONS[i+1].id)]:['자유 작업대',()=>open('free')]}
  else if(pend)t=`<b>${esc(tName(pend))}</b>에서 출발. 이을 단자를 누르세요.`;
  else if(les&&S.mode==='guide'){t=`다음 <b>${wn(left.net)}</b>: ${esc(tName(left.a))} ↔ ${esc(tName(left.b))}`;if(cam.k<.8)act=['위치 보기',()=>look(left.a,left.b)]}
  else if(les){t='도면만 보고 배선하세요. 단자 두 곳을 차례로 누르면 이어집니다.';act=['힌트',()=>{S.score[S.les].hint++;const n=nextWire(les,doc);say(`힌트: ${wn(n.net)}, ${tName(n.a)} ↔ ${tName(n.b)}`);save();draw()}]}
  else t=isPC()?'왼쪽 부품을 끌어다 놓고, 단자 두 곳을 눌러 전선을 이으세요. 부품을 누르면 설정, 오른쪽 단추를 누르면 메뉴가 나와요.':'단자 두 곳을 누르면 전선, 부품을 끌면 이동. 부품을 길게 누르면 설명과 설정이 나와요.';
  if(S.seen<2&&!cls&&!run&&!pend&&!note)t+='<small>부품, 단자, 버튼을 길게 누르면 설명이 나와요.</small>';
  g.className=cls;if($('msg').innerHTML!==t)$('msg').innerHTML=t;a.hidden=!act;if(act){a.textContent=act[0];a.onclick=act[1]}
  const pr=document.querySelector('#prog i');pr.parentNode.style.visibility=les?'visible':'hidden';if(les)pr.style.width=doc.wires.length/total(les)*100+'%'}

/* ---------- 운전 ---------- */
const active=p=>{const s=st[p.id]||{},t=typ(p);if(t.act)return!!t.act(p,s,R);if(t.coil)return!!s.on;if(p.type.startsWith('motor'))return s.spd>.05;if(t.loads&&!t.meter)return R?.load?.[p.id]?.some(l=>l.v>=rated(p)*.8);return false};
function start(){run=true;trace=false;pick=null;st=initState(doc,false);R=solve(doc,st);shortW=[];pend=sel=note=null;flips=[];clock=0;last=performance.now();LOG=[];CH=new Map;logv('전원 준비');snap(true);clearInterval(timer);timer=setInterval(loop,50)}
function stop(){if(demo){const d=demo;demo=null;doc=d.back;hist=d.hist;redo=d.redo;closeSheet();rebuild()}run=false;clearInterval(timer);press.clear();st=initState(doc||{parts:[]},false);R=null;shortW=[]}
const logv=(t,c)=>{LOG.unshift([clock,t,c]);if(LOG.length>200)LOG.pop()};
function sigs(){const o=[];for(const p of doc.parts){const s=st[p.id],t=typ(p);if(t.poles||p.type==='tb'||t.meter||p.type==='am'||p.type==='fuse'||t.nsg)continue;
  if(t.sg){for(const[l,v]of t.sg(p,s,st._env))o.push([l?p.id+' '+l:p.id,!!v])}
  else if(p.type==='ss3'){o.push([p.id+' 수동',s.pos===-1],[p.id+' 자동',s.pos===1])}
  else if(p.type==='inv')o.push([p.id+' 운전',!!s.run],[p.id+' 트립',!!s.trip]);
  else if(isOL(p))o.push([p.id+' 트립',!!s.trip]);
  else if(t.pwr)o.push([p.id+(p.type==='flr'?' 만수':p.type==='cnt'?' 도달':' 출력'),!!s.done]);
  else if(p.type==='pbl')o.push([p.id,!!s.on],[p.id+' 램프',!!active(p)]);
  else if(p.type==='tower')for(const[i,k]of['적색','황색','녹색'].entries())o.push([p.id+' '+k,litOf(p,st,R,i)]);
  else if(p.type==='rod')continue;
  else if(['ton','toff','flk'].includes(p.type))o.push([p.id,!!s.on],[p.id+' 한시',!!s.done]);
  else if(p.type==='tc')o.push([p.id+' 출력',!!s.done]);
  else if(t.loads&&!t.coil)o.push([p.id,!!active(p)]);else o.push([p.id,!!s.on])}return o}
function snap(first){for(const[k,v]of sigs()){const a=CH.get(k)||CH.set(k,[]).get(k);if(!a.length||a[a.length-1][1]!==v)a.push([first?0:clock,v])}}
const VERB={coil:['붙음','떨어짐'],mom:['누름','뗌'],mot:['운전','정지'],etc:['켜짐','꺼짐']};
let before={};
function loop(){
  const now=performance.now();let dt=Math.min(.4,(now-last)/1000)*S.speed*(demo&&demo.wait>3&&clock<demo.until?3:1);last=now;
  while(dt>.0005&&run){const d=Math.min(dt,.05);dt-=d;clock+=d;
    const was=Object.fromEntries(doc.parts.map(p=>[p.id,{...st[p.id],act:active(p)}])),k=tick(doc,st,d);R=k.r;
    if(R.short){shortW=R.short.wires;const ph=R.short.ph;for(const p of doc.parts)if(typ(p).poles&&st[p.id].on){st[p.id].on=false;st[p.id].trip='단락'}
      say(`단락! ${ph.join('와 ')}${ph.includes('N')?'이':'상이'} 부하 없이 바로 만나 차단기가 떨어졌어요. 깜빡이는 전선을 확인하세요.`,1);logv(`단락 (${ph.join('-')})`,'bad');R=solve(doc,st)}
    for(const pass of[0,1,2])for(const p of doc.parts){const a=was[p.id],s=st[p.id],t=typ(p);if(pass!==(s.trip&&a.trip!==s.trip?0:t.coil?1:2))continue;
      if(s.trip&&a.trip!==s.trip&&s.trip!=='단락'){logv(`${pName(p.id)} 트립: ${s.trip}`,'bad');say(`${pName(p.id)}: ${ro(s.trip)} ${p.type==='fuse'?'끊어졌어요. 눌러서 교체하세요.':'떨어졌어요.'+(isOL(p)?' 원인을 찾은 뒤 눌러서 RESET 하세요.':s.trip==='누전'?' 절연이 나빠진 부하를 찾으세요.':'')}`,1)}
      if(t.coil&&!!a.on!==!!s.on)logv(`${pName(p.id)} ${t.pwr?(s.on?'전원 들어옴':'전원 끊김'):p.type==='keep'?(s.on?'세트':'리셋'):t.lg?t.lg(s):VERB.coil[s.on?0:1]}`);
      if(a.done!==undefined&&!!a.done!==!!s.done&&p.type!=='flk')logv(`${pName(p.id)} ${p.type==='tc'||p.type==='photo'?'출력':p.type==='cnt'?`설정 수(${opt(p,'n')})`:p.type==='flr'?'만수 접점':t.dn||'한시접점'} ${s.done?'동작':'복귀'}`);
      if(p.type.startsWith('motor')&&p.type!=='motor1'&&a.state!==s.state&&(a.state||s.state!=='정지'))logv(`${pName(p.id)} ${s.state}`,s.state==='결상'?'bad':'');
      else if(!t.coil&&t.loads&&!t.meter&&p.type!=='pbl'&&!p.type.startsWith('motor')&&a.act!==active(p))logv(`${pName(p.id)} ${VERB.etc[active(p)?0:1]}`)}
    if(k.flips.length){const n=clock;k.flips.forEach(id=>flips.push([n,id]));flips=flips.filter(f=>n-f[0]<1);const c={};flips.forEach(f=>c[f[1]]=(c[f[1]]||0)+1);const w=Object.keys(c).find(i=>c[i]>12);if(w&&!note)say(`${pName(w)}이(가) 붙었다 떨어졌다를 되풀이해요(채터링). 자기 b접점으로 자기 코일을 끊고 있는지 보세요.`,1)}
    snap();if(demo)demoTick()}
  draw(true)}
const press=new Map;
function act(p,down,id,fx){
  const t=typ(p),s=st[p.id];
  if(t.tst&&s.on&&fx>t.tst){if(!down)return true;s.on=false;s.trip='누전 시험';logv(`${pName(p.id)} TEST로 떨어짐`);say('TEST 버튼으로 떨어졌어요. 왼쪽 레버를 눌러 다시 올리세요.')}
  else if(t.poles){if(!down)return true;s.on=!s.on;s.trip=0;s.h=0;shortW=[];note=null;logv(`${pName(p.id)} ${s.on?'ON':'OFF'}`)}
  else if(t.latch){if(!down)return true;t.latch(s,p,fx);logv(`${pName(p.id)} ${t.lt?t.lt(s):p.type==='ss3'?['수동','정지','자동'][s.pos+1]:s.on?(p.type==='lim'?'감지':'전환'):'복귀'}`)}
  else if(t.mom){if(down){press.set(id,p.id);s.on=true;logv(pName(p.id)+' 누름')}else{press.delete(id);s.on=[...press.values()].includes(p.id);if(!s.on)logv(pName(p.id)+' 뗌')}}
  else if((isOL(p)||p.type==='fuse')&&s.trip){if(down){s.trip=0;s.h=s.ov=s.pl=0;note=null;logv(`${pName(p.id)} ${p.type==='fuse'?'교체':'RESET'}`)}}
  else return false;
  loop();return true}

/* ---------- 작업대 그리기 ---------- */
const PH={R:['#9a5420','#17191a'],S:['#26282a','#efeee6'],T:['#9da0a0','#17191a'],N:['#2f7fd0','#17191a']},CL={y:['#efb400','황색'],r:['#d8342c','적색'],b:['#2f7fd0','청색'],k:['#26282a','흑색'],g:['#2b9a4d','녹색'],w:['#f3f2ea','백색'],o:['#9a5420','갈색'],e:['#9da0a0','회색']};
const term=(p,n,[x,y])=>{const h=pend===p.id+'.'+n;return`<g><circle cx="${x}" cy="${y}" r="10.8" fill="${h?'#ff8a3c':'#fff'}" stroke="${h?'#d94f04':'#2c3238'}" stroke-width="1.800"/><text class="T" x="${x}" y="${y+4.3}">${n.replace(/[UD]$/,m=>p.type==='tb'?'':m)}</text></g>`};
const isReal=()=>S.look==='real';
const sh_=p=>typ(p).flat?'':`<rect x="2" y="4" width="${W(p)}" height="${H(p)}" rx="5" fill="#000" opacity=".2"/>`;
const realFace=(p,s,r,e)=>{const t=T(p),[a,b]=REAL[p.type](p,s||{},r,e);let o=b;for(const n in t)o+=RTERM(p,n,t[n],pend===p.id+'.'+n);return[(/^motor|heater/.test(p.type)?'':sh_(p))+a,o]};
const face=(p,s,r,e)=>{if(isReal())return realFace(p,s,r,e).join('');const t=T(p);let o=(typ(p).flat?'':`<rect x="2" y="4" width="${W(p)}" height="${H(p)}" rx="5" fill="#000" opacity=".2"/>`)+typ(p).draw(p,s||{},r,e);for(const n in t)o+=term(p,n,t[n]);return o};
const icon=(type,o)=>{const p={id:typ({type}).pre,type,x:0,y:0,o:{src:'off',...o}};return`<svg viewBox="-4 -4 ${W(p)+8} ${H(p)+8}" aria-hidden="true">${face(p,{...(typ(p).init?.(p)||{})},null,{temp:25,level:55,hour:8,lux:500})}</svg>`};
$('bench').insertAdjacentHTML('afterbegin',DEFS);
const cache=new Map;let wKey='',oKey='';
/* 배선 확인에서 고른 부품이나 전선에 딸린 배선만: null이면 전체. S.wf가 all이면 나머지는 회색, part와 net이면 숨긴다 */
const focusOn=()=>trace&&S.wf==='all'&&!!pick;
const setTrace=(v,p)=>{trace=v;pick=null;if(v){if(demo)demo.auto=false;const i=SH?.id||sel?.part,w=doc.wires[sel?.wire];pick=p||(i?{id:i}:w?{net:numOf(w.a)}:null);tester=inspect=false;probe=pend=sel=rub=note=null;closeSheet()}paneKey='';draw()};
const unfocus=()=>{pick=null;paneKey='';draw()};
/* 위쪽 세 단추 */
const setMode=m=>{if(m==='trace')return trace||setTrace(true);if(trace)setTrace(false);if(run!==(m==='run'))$('run').click()};
function viewWires(){if(!trace||!pick||pick.id&&!part(pick.id))return null;const w=new Set,N=new Set(pick.net?[pick.net]:[]),parts=new Set(pick.id?[pick.id]:[]);
  if(pick.id)doc.wires.forEach((x,i)=>{if([x.a,x.b].some(t=>t.split('.')[0]===pick.id)){w.add(i);N.add(numOf(x.a))}});
  if(pick.net||S.wf==='net')doc.wires.forEach((x,i)=>{if(N.has(numOf(x.a)))w.add(i)});
  for(const i of w)for(const t of[doc.wires[i].a,doc.wires[i].b])parts.add(t.split('.')[0]);return{w,parts,nets:N}}
const setWf=(v,p)=>{S.wf=v;if(!trace||p)setTrace(true,p);paneKey='';draw();save()};
let bKey='';
const HND=b=>[['l',b.x,b.y+b.h/2],['r',b.x+b.w,b.y+b.h/2],['t',b.x+b.w/2,b.y],['b',b.x+b.w/2,b.y+b.h],['c',b.x+b.w,b.y+b.h]];
function drawBoard(){const b=doc.board,k=Math.min(1.6,1/cam.k),on=!run&&!tester&&!inspect&&!trace,key=[b.x,b.y,b.w,b.h,on,on?cam.k.toFixed(2):'',g?.k==='board'?g.h:''].join();if(key===bKey)return;bKey=key;
  let o=`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="10" fill="var(--board)"/><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="10" fill="url(#gD)"/><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="10" fill="none" stroke="var(--dim)" stroke-width="1.6" stroke-dasharray="9 6"/>`;
  if(on)for(const[h,x,y]of HND(b)){const s=h==='l'||h==='r'?[7,40]:h==='c'?[18,18]:[40,7],c=g?.k==='board'&&g.h===h?'var(--go)':'var(--dim)';o+=h==='c'?`<path d="M${x-22*k} ${y}H${x-6}Q${x} ${y} ${x} ${y-6}V${y-22*k}" fill="none" stroke="${c}" stroke-width="${7*k}" stroke-linecap="round"/>`:`<rect x="${x-s[0]*k/2}" y="${y-s[1]*k/2}" width="${s[0]*k}" height="${s[1]*k}" rx="${3.5*k}" fill="${c}"/>`}
  $('gBd').innerHTML=o}
const hitBoard=q=>{if(run||tester||inspect||trace)return null;let best=null,lim=26/cam.k;for(const[h,x,y]of HND(doc.board)){const d=Math.hypot(q.x-x,q.y-y);if(d<lim){lim=d;best=h}}return best};
function drawBench(nx){
  const gp=$('gP'),ids=new Set,V=viewWires(),foc=!!V&&focusOn(),hl=demo?.hl;drawBoard();
  for(const p of doc.parts){ids.add(p.id);let c=cache.get(p.id);if(!c||c.p!==p){c?.el.remove();const el=document.createElementNS('http://www.w3.org/2000/svg','g');el.innerHTML='<g></g><g></g>';gp.append(el);cache.set(p.id,c={p,el,a:'',h:'',t:''})}
    const[ia,ib]=isReal()?realFace(p,st[p.id],R,st._env):['',face(p,st[p.id],R,st._env)];if(ia!==c.a){c.el.firstChild.innerHTML=ia;c.a=ia}
    const h=ib+(sel?.part===p.id||SH?.id===p.id?`<rect x="-4" y="-4" width="${W(p)+8}" height="${H(p)+8}" rx="8" fill="none" stroke="var(--go)" stroke-width="3"/>`:hl?.has(p.id)||V&&pick.id===p.id?`<rect x="-5" y="-5" width="${W(p)+10}" height="${H(p)+10}" rx="9" fill="none" stroke="var(--go)" stroke-width="3.5" class="${hl?'pulse':''}"/>`:''),t=`translate(${p.x} ${p.y})`;
    if(h!==c.h){c.el.lastChild.innerHTML=h;c.h=h}if(t!==c.t){c.el.setAttribute('transform',t);c.t=t}const op=V&&!V.parts.has(p.id)?foc?'.45':'.25':'';if(op!==(c.o||'')){c.el.style.opacity=op;c.o=op}}
  for(const[id,c]of cache)if(!ids.has(id)){c.el.remove();cache.delete(id)}
  let o='',tags='',grey='',nms='';const TG=[];
  for(const p of doc.parts)if(p.nm){const T0=Object.values(T(p)),up=T0.some(t=>t[2]<0),dn=T0.some(t=>t[2]>0);if(up&&dn&&!typ(p).poles)continue;const w=Math.max(30,12+[...p.nm].reduce((s,c)=>s+(c>'\u02ff'?11.5:c===' '?3.5:7.5),0)),x=p.x+W(p)/2,y=typ(p).poles?p.y-33:up?p.y+H(p)+12:p.y-10;TG.push([x,y,w]);nms+=`<g${V&&!V.parts.has(p.id)?' opacity=".35"':''}><rect x="${x-w/2}" y="${y-8.5}" width="${w}" height="17" rx="8.5" fill="#ffd65a" stroke="#17191a"/><text class="tag" x="${x}" y="${y+4.2}" style="font-size:12px">${esc(p.nm)}</text></g>`}
  doc.wires.forEach((w,i)=>{const P=paths[i];if(!P)return;if(V&&!V.w.has(i)){if(foc)grey+=`<path d="${pathD(P)}" stroke-width="${isMain(w.a)&&isMain(w.b)?5:3.6}"/>`;return}const n=numOf(w.a),d=pathD(P),main=isMain(w.a)&&isMain(w.b),h=phase[phase.f(w.a)],v=run&&R&&!R.short?R.v(w.a):null,m=v?Math.hypot(v[0],v[1]):0,bad=shortW.includes(i);
    let[c,e]=w.c?[CL[w.c][0],w.c==='k'?'#efeee6':'#17191a']:h==='N'?PH.N:main&&h?PH[h]:[CL.y[0],'#17191a'],glow='';
    if(run){if(bad){c='#ff2a1f';e='#17191a'}else if(!v)c=main?c:h==='N'?'#7d8a96':'#a89f78';
      else if(m>200){glow='#ff3b2f';if(main){const a=Math.abs(v[0]-220)<40?'R':v[1]<0?'S':'T';[c,e]=PH[a]}else{c='#ff3b2f';e='#17191a'}}else if(m<20){c='#2f8ff0';glow='#2f8ff0'}else{c='#ff9d2e';glow='#ff9d2e'}}
    const z=main?5:3.6,s=sel?.wire===i;
    o+=`<g${bad?' class="pulse"':''}>${glow||s?`<path d="${d}" stroke="${s?'var(--go)':glow}" stroke-width="${z+(s?9:7)}" opacity="${s?.55:.34}"/>`:''}<path d="${d}" stroke="${e}" stroke-width="${z+2}"/><path d="${d}" stroke="${c}" stroke-width="${z}"/>${run&&v&&R.live?.has(R.root(w.a))?`<path class="flow" d="${d}" stroke="#fff" stroke-width="2.2"/>`:''}</g>`;
    const sg=P.slice(1).map((e,j)=>[Math.abs(e[0]-P[j][0])+Math.abs(e[1]-P[j][1]),j+1]).filter(e=>e[0]>30).sort((a,b)=>b[0]-a[0]).slice(0,3),q=Math.max(18,8+7*n.length);let at=null;
    for(const[,j]of sg){for(const f of[.5,.35,.65,.22,.78]){const x=P[j-1][0]+(P[j][0]-P[j-1][0])*f,y=P[j-1][1]+(P[j][1]-P[j-1][1])*f;at??=[x,y];if(!TG.some(r=>Math.abs(r[0]-x)<(r[2]+q)/2+1&&Math.abs(r[1]-y)<16)){at=[x,y];at.ok=1;break}}if(at?.ok)break}
    if(at){const[x,y]=at;TG.push([x,y,q]);tags+=`<rect x="${x-q/2}" y="${y-7}" width="${q}" height="14" rx="3" fill="#fff" stroke="#17191a"/><text class="tag" x="${x}" y="${y+4}">${n}</text>`}});
  o=`<g fill="none" stroke-linejoin="round">${grey?`<g class="gry">${grey}</g>`:''}${o}</g>${nms}${tags}`;if(o!==wKey){$('gW').innerHTML=o;wKey=o}
  o='';const ring=(t,c,cl)=>{const q=termPos(doc,t);return q?`<circle class="${cl}" cx="${q.x}" cy="${q.y}" r="16" fill="none" stroke="${c}" stroke-width="5"/>`:''};
  if(nx){if(pend!==nx.a)o+=ring(nx.a,'#ff6a13','pulse');if(pend!==nx.b)o+=ring(nx.b,'#ff6a13','pulse')}
  if(pend)o+=ring(pend,'#ff6a13','');if(SH?.term)o+=ring(SH.id+'.'+SH.term,'#ff6a13','');
  if(probe){if(probe[0])o+=ring(probe[0],'#e01b1b','');if(probe[1])o+=ring(probe[1],'#111','')}
  if(rub)o+=`<path d="M${rub.x1} ${rub.y1}L${rub.x2} ${rub.y2}" stroke="#ff6a13" stroke-width="4" stroke-dasharray="8 6" fill="none"/>`;
  if(o!==oKey){$('gO').innerHTML=o;oKey=o}
  $('cam').setAttribute('transform',`translate(${cam.x} ${cam.y}) scale(${cam.k})`)}
function draw(live){
  const nx=les&&S.mode==='guide'&&!run&&!tester&&!inspect&&!trace?nextWire(les,doc):null;
  drawBench(nx);guide(nx);pane(nx);sheetLive();pcDraw();if(live)return;
  const b=(id,d,p)=>{const e=$(id);if(d!=null)e.disabled=d;if(p!=null)e.setAttribute('aria-pressed',p)};
  $('run').querySelector('span').textContent=run?'전원 끄기':'전원 넣기';b('run',null,run);b('undo',run||!hist.length);b('auto',run||!les||!nextWire(les,doc));$('auto').hidden=!les;b('clear',run||!(doc.wires.length||isFree()&&doc.parts.length));
  b('tester',null,tester);b('look',null,isReal());$('look').querySelector('span').textContent=isReal()?'기호 보기':'실물 보기';b('info',null,inspect);for(const e of $('md').children)e.setAttribute('aria-pressed',e.dataset.m===(trace?'trace':run?'run':'wire'));$('wf').hidden=!trace;for(const e of $('wf').children)e.setAttribute('aria-pressed',e.dataset.w===S.wf);b('mGuide',null,S.mode==='guide');b('mTest',null,S.mode==='test');$('mode').hidden=!les;$('add').hidden=!!les;$('fit').hidden=!userCam;
  $('lesson').firstElementChild.textContent=les?`${les.no}. ${les.name}`:'자유 작업대'}
function measure(){
  const[a,b]=probe||[];
  if(tm==='ohm'&&run)return['---','<b>전원을 끄고 재세요.</b> 전기가 살아 있을 때 도통을 재면 테스터가 망가집니다.'];
  const V=tm==='dc'?' V⎓':' V~',vn=tm==='dc'?'직류 전압':'교류 전압';
  if(!a||!b)return[tm==='ohm'?'---':'---'+V,a?`빨간 봉: <b>${esc(tName(a))}</b>. 검은 봉을 댈 단자를 누르세요.`:tm==='ohm'?'두 단자가 이어져 있는지 봅니다. 단자 두 곳을 누르세요.':`${vn}을 잽니다. 빨간 봉을 댈 단자를 누르세요.`];
  const t=`${esc(tName(a))} ↔ ${esc(tName(b))}`;
  if(tm!=='ohm'){if(!run)return['0'+V,t+'. 전원이 꺼져 있어요.'];if(!R||R.short)return['0'+V,t];
    if(RacK!==R){RacK=R;Rac=solve(doc,st,1)}const x=(r,k)=>r.v(k)?.[0]||0,ac=Rac.short?0:Rac.dv(a,b),dc=x(R,a)-x(R,b)-x(Rac,a)+x(Rac,b);
    return tm==='ac'?[V0(ac)+V,t+(ac<1&&Math.abs(dc)>1?'. <b>직류가 걸려 있어요.</b> 직류로 바꿔 재세요.':'')]:[(dc<-.5?'−':'')+V0(Math.abs(dc))+V,t+(ac>1&&Math.abs(dc)<1?'. <b>교류가 걸려 있어요.</b> 교류로 바꿔 재세요.':dc<-.5?'. 빨간 봉이 (−)쪽에 있어요.':'')]}
  const U=uf();doc.wires.forEach(w=>U.u(w.a,w.b));for(const p of doc.parts)for(const c of closed(p,st[p.id]))U.u(p.id+'.'+c.a,p.id+'.'+c.b);if(U.f(a)===U.f(b))return['통전',t];
  for(const p of doc.parts)for(const l of typ(p).loads?.(p,{})||[])U.u(p.id+'.'+l[0],p.id+'.'+l[1]);return U.f(a)===U.f(b)?['저항',t+' (램프, 코일, 권선을 거쳐 이어짐)']:['끊김',t]}

/* ---------- 아래 화면: 도면, 타임차트, 상태, 기록, 결선표 ---------- */
const TABS=[['draw','도면','배선에서 자동으로 그린 시퀀스 도면입니다. 전원을 넣으면 전기가 흐르는 길이 색으로 바뀝니다.'],['story','동작 설명','이 회로가 어떤 순서로 움직이는지 한 단계씩 보여 주고, 부하마다 언제 켜지는지 알려 줍니다.'],['chart','타임차트','버튼, 릴레이, 타이머, 램프가 언제 켜지고 꺼졌는지 시간 순서로 보여 줍니다.'],['state','상태','상별 전압, 부하별 전압과 전류, 타이머 남은 시간, 트립을 숫자로 보여 줍니다.'],['log','동작 기록','무엇이 언제 동작했는지 적은 기록입니다.'],['nets','결선표','선번호마다 어느 단자가 이어져 있는지 보여 줍니다.']];
$('tabs').innerHTML=TABS.map(t=>`<button type="button" role="tab" data-t="${t[0]}" data-tip="${t[2]}">${t[1]}</button>`).join('')+'<button type="button" id="fold" data-tip="아래 화면을 접어 작업대를 넓게 씁니다.">접기</button>';
$('tabs').onclick=e=>{const t=e.target.dataset?.t;if(t){S.tab=t;S.shut=false}else if(e.target.id==='fold')S.shut=!S.shut;else return;paneKey='';draw();requestAnimationFrame(()=>{if(!userCam)fit();draw()});save()};
let paneKey='',paneT=0,paneP='';
function pane(nx){
  $('panel').classList.toggle('shut',S.shut);$('fold').textContent=S.shut?'펼치기':'접기';
  for(const b of $('tabs').querySelectorAll('[role=tab]'))b.setAttribute('aria-selected',b.dataset.t===S.tab&&!S.shut);
  if(S.shut&&innerWidth<900)return;const box=$('pane'),now=performance.now();
  if(S.tab==='draw'){
    const V=viewWires();const key=[S.les,run,nx?.net,FZ,V?S.wf+(pick.id||pick.net):'',doc.wires.length,doc.parts.length,doc.parts.map(p=>p.nm).join(),run&&doc.parts.map(p=>{const s=st[p.id];return[s.on?1:0,s.done?1:0,s.trip?1:0,s.pos??'',s.spd>0?s.dir:0,active(p)?1:0].join('')}).join()].join('|');
    if(key===paneKey)return;paneKey=key;
    const done={};for(const n in nets)done[n]=!les||netDone(nets,doc,n);
    const col=n=>{if(V&&!V.nets.has(n))return['var(--line)',1.6];if(run&&R&&!R.short){if(!done[n])return['var(--line)',2];const v=R.v(nets[n]?.[0]);if(!v)return['var(--dim)',2];const m=Math.hypot(v[0],v[1]);return m>200?['var(--hot)',4]:m<20?['var(--neu)',4]:['var(--go)',4]}return nx?.net===n||V?['var(--go)',V?3.4:5]:done[n]&&les?['var(--neu)',3]:[ink,1.8]};
    const MC={R:'light-dark(#a5561f,#e39a5f)',S:'var(--ink)',T:'light-dark(#8b8e8e,#a9adac)',N:'var(--neu)'},main=n=>{if(V&&!V.nets.has(n))return['var(--line)',1.6];const t=nets[n]?.find(t=>termPos(doc,t)),v=run&&R&&!R.short&&done[n]&&t?R.v(t):null,m=v?Math.hypot(v[0],v[1]):0;if(nx?.net===n)return['var(--go)',5];if(run)return m>150?[MC[Math.abs(v[0]-220)<40?'R':v[1]<0?'S':'T'],4]:['var(--line)',2];return[(les&&!done[n])?'var(--ink)':MC[phase[phase.f(t)]]||'var(--ink)',done[n]?3:1.6]};
    const fx={col,main,lit:(p,i)=>run&&(typ(p).coil&&!typ(p).pwr&&p.type!=='keep'?active(p):litOf(p,st,R,i||0)),dry:(p,x)=>run&&!!R&&!R.short&&R.root(p.id+'.'+x)===R.root(p.id+'.CM'),shut:(p,c)=>run&&c.on(st[p.id]||{},p),st:p=>st[p.id]||{}},P=doc.parts,L=ladder(P,nets,fx),m=mainDiagram(P,nets,fx),fitW=w=>`style="display:block;width:${Math.round(Math.max(w*.86,Math.min(w*1.15,box.clientWidth-4))*FZ)}px"`;
    let h='';if(L.svg)h+=(m?'<div class="cap">보조회로 (조작)</div>':'')+`<svg ${fitW(L.w)} viewBox="0 0 ${L.w} ${L.h}" role="img" aria-label="시퀀스 도면">${L.svg}</svg>`;
    if(m)h+=`<div class="cap">주회로 (동력)</div><svg ${fitW(m.w)} viewBox="0 0 ${m.w} ${m.h}" role="img" aria-label="주회로 도면">${m.svg}</svg>`;
    h+=besides(P,nets,h);
    if(!les&&L.lost.length)h+=`<p class="none">전원과 이어지지 않아 도면에 못 그린 부품: ${L.lost.map(i=>esc(pName(i))).join(', ')}</p>`;
    const y=box.scrollTop,x=box.scrollLeft;box.innerHTML=h||'<p class="none">전선을 이으면 도면이 자동으로 그려집니다.</p>';box.scrollTop=y;box.scrollLeft=x;box.classList.toggle('pk',!!V);if(V){const me=V.parts;for(const e of box.querySelectorAll('g[data-p]')){e.classList.toggle('me',S.wf==='net'||pick.net?me.has(e.dataset.p):e.dataset.p===pick.id);e.classList.toggle('pkd',e.dataset.p===pick.id)}const pk=pick.id||pick.net;if(!run||pk!==paneP)box.querySelector('.pkd')?.scrollIntoView({block:'nearest',inline:'nearest'});paneP=pk}else paneP='';return}
  box.classList.remove('pk');if(S.tab==='story')return storyPane(box);
  if(now-paneT<120&&paneKey===S.tab)return;paneT=now;const same=paneKey===S.tab;paneKey=S.tab;const y=box.scrollTop;
  if(S.tab==='chart')box.innerHTML=chart();
  else if(S.tab==='state')box.innerHTML=state();
  else if(S.tab==='log')box.innerHTML=LOG.length?`<ul class="rows">${LOG.slice(0,80).map(l=>`<li><b>${l[0].toFixed(1)}초</b><span${l[2]?' class="bad"':''}>${esc(l[1])}</span></li>`).join('')}</ul>`:'<p class="none">전원을 넣고 조작하면 동작 순서가 여기에 쌓입니다.</p>';
  else{const N=les?Object.fromEntries(Object.entries(nets).map(([n,t])=>[n,t.filter(x=>deg(doc,x))]).filter(e=>e[1].length)):nets;box.innerHTML=Object.keys(N).length?`<ul class="rows">${Object.entries(N).sort((a,b)=>(a[0][0]==='N')-(b[0][0]==='N')).map(([n,t])=>`<li><b>${wn(n)}</b><span>${t.map(x=>esc(tName(x))).join(', ')}</span></li>`).join('')}</ul>`:'<p class="none">아직 이은 전선이 없어요.</p>'}
  if(same)box.scrollTop=y}
function chart(){
  const ctl=`<div class="mini"><button type="button" data-a="s1" aria-pressed="${S.speed===1}">1배속</button><button type="button" data-a="s4" aria-pressed="${S.speed===4}">4배속</button><button type="button" data-a="wipe">지우기</button></div>`;
  if(!CH.size)return ctl+'<p class="none">전원을 넣고 조작하면 켜지고 꺼진 때가 그려집니다.</p>';
  const w=Math.max(290,($('pane').clientWidth-8)/FZ),L=78,rh=26,span=20,t1=Math.max(span,clock),t0=t1-span,X=t=>L+(t-t0)/span*(w-L-10);let o='',i=0;
  for(let s=Math.ceil(t0/5)*5;s<=t1;s+=5)o+=`<path d="M${X(s)} 6V${CH.size*rh+8}" stroke="var(--line)"/><text class="n" x="${X(s)}" y="${CH.size*rh+22}" text-anchor="middle">${s}초</text>`;
  for(const[k,a]of CH){const y=8+i++*rh,hi=y+4,lo=y+20;let d='',f='';a.forEach(([t,v],j)=>{const e=a[j+1]?.[0]??clock;if(e<t0)return;const x=X(Math.max(t,t0)),x2=X(e);d+=(d?`L${x} ${v?hi:lo}`:`M${x} ${v?hi:lo}`)+`L${x2} ${v?hi:lo}`;if(v)f+=`<rect x="${x}" y="${hi}" width="${Math.max(0,x2-x)}" height="16" fill="var(--go)" opacity=".28"/>`});o+=`${f}<path d="${d}" stroke="var(--go)" stroke-width="2" fill="none"/><text x="8" y="${y+17}" style="font-size:13px">${esc(k)}</text>`}
  return ctl+`<svg style="display:block;width:${w*FZ}px" viewBox="0 0 ${w} ${CH.size*rh+30}" role="img" aria-label="타임차트">${o}</svg>`}
function state(){
  const cb=doc.parts.find(p=>typ(p).poles&&opt(p,'src')!=='off');if(!cb)return'<p class="none">전원이 있는 차단기가 없어요.</p>';
  const v=(a,b)=>run&&R&&!R.short?V0(R.dv(cb.id+'.2'+a,cb.id+'.2'+b)):0,h=typ(cb).poles,pairs=h.length===2?[['R','N']]:h.length===3?[['R','S'],['S','T'],['T','R']]:[['R','S'],['S','T'],['T','R'],['R','N'],['S','N'],['T','N']];
  const I=run?Math.max(0,...Object.values(R?.I?.[cb.id]||{})):0;
  let o=`<div class="volts">${pairs.map(([a,b])=>`<div>${a}-${b}<b>${v(a,b)} V</b></div>`).join('')}<div>${esc(cb.id)} 최대 전류<b>${I.toFixed(1)} A</b></div><div>차단기<b>${st[cb.id].trip?'트립':st[cb.id].on?'ON':'OFF'}</b></div>${pairs.length>1?`<div>전원 넣은 시간<b>${clock.toFixed(0)}초</b></div>`:''}</div><ul class="rows">`;
  for(const p of doc.parts){const t=typ(p);if(t.poles||p.type==='tb'||t.mom)continue;const[x,n]=pNow(p);
    o+=`<li data-p="${esc(p.id)}"><b>${esc(p.id)}</b><span>${x}</span><em>${n}</em></li>`}
  return o+'</ul>'}
/* 부품 하나의 지금 상태 [말, 값]. 상태 목록과 부품 설명창이 함께 쓴다 */
function pNow(p){const t=typ(p),s=st[p.id];let x='',n='';const l=R?.load?.[p.id],V=l?Math.max(...l.map(z=>z.v)):0,A=l?Math.max(...l.map(z=>z.i)):0;
    if(t.now)[x,n]=t.now(p,s,st._env||{},V,A);
    else if(p.type.startsWith('motor')){x=s.state||(s.spd>.5?'운전':'정지');n=`${A.toFixed(1)} A`}
    else if(p.type==='inv'){x=s.trip?`<span class="bad">트립: ${s.trip}</span>`:s.run?(s.run>0?'정회전':'역회전'):s.on?'대기':'전원 없음';n=`${(s.hz||0).toFixed(0)} Hz, ${(s.I||0).toFixed(1)} A`}
    else if(p.type==='cnt'){x=s.done?'설정 수 도달':'세는 중';n=`${s.n||0} / ${opt(p,'n')}회`}
    else if(p.type==='photo'){x=`출력 ${s.done?'ON':'OFF'}`;n=s.obj?'물체 있음':'물체 없음'}
    else if(p.type==='flr'||p.type==='rod'){x=p.type==='rod'?'수위':s.done?'만수':'감수';n=Math.round(st._env.level)+'%'}
    else if(p.type==='keep'){x=s.on?'세트':'리셋';n=Math.round(V)+' V'}
    else if(isOL(p)){x=s.trip?`<span class="bad">트립: ${s.trip}</span>`:'정상';n=`${(s.I||0).toFixed(1)} / ${opt(p,'amp')} A`}
    else if(['ton','toff'].includes(p.type)){const w=t.wait(p,s);x=`${s.on?'전원 ON':'전원 OFF'}, 한시 ${s.done?'동작':'대기'}`;n=w>0?`남은 ${w.toFixed(1)}초`:`설정 ${opt(p,'t')}초`}
    else if(p.type==='tc'){x=`출력 ${s.done?'ON':'OFF'}`;n=`${st._env.temp.toFixed(1)} / ${opt(p,'sv')}℃`}
    else if(p.type==='float'){x=s.on?'저수위 접점 ON':'고수위 접점 ON';n=Math.round(st._env.level)+'%'}
    else if(p.type==='ps'){x=s.on?'동작':'정상';n=s.v.toFixed(2)+' MPa'}
    else if(p.type==='am'){n=(R?.I?.[p.id]?.['1']||0).toFixed(1)+' A'}
    else if(p.type==='ss3')x=['수동','정지','자동'][s.pos+1];
    else if(t.coil){x=s.on?'붙음':'떨어짐';n=Math.round(V)+' V'}
    else if(t.loads){x=active(p)?t.snd?'울림':'켜짐':V>20?'전압 부족':'꺼짐';n=`${V0(V)} V${A>.1?' · '+A.toFixed(1)+' A':''}`}
    else if(t.poles)x=s.trip?'트립':s.on?'ON':'OFF';
    else if(p.type==='tb')x='단자대';
    else if(t.mom)x=s.on?'누르고 있음':'평상시';
    else if(t.lt&&!s.trip)x=t.lt(s);
    else x=s.trip?'끊어짐':s.on?'전환됨':'평상시';
  return[x,n]}
$('pane').onclick=e=>{const sv=e.target.closest('[data-stv]')?.dataset.stv;if(sv){S.stv=sv;paneKey='';draw();return save()}const sg=e.target.closest('[data-sg]')?.dataset.sg;if(sg!=null){if(trace)setTrace(false);if(sg==='end')demoEnd();else if(sg==='auto'){demo.auto=!demo.auto;demo.t=performance.now();paneKey='';draw()}else demoGo(sg==='+'?(demo?demo.i+1:0):sg==='-'?demo.i-1:+sg);return}const a=e.target.closest('[data-a]')?.dataset.a;if(a){if(a==='s1')S.speed=1;if(a==='s4')S.speed=4;if(a==='wipe'){CH=new Map;if(run){clock=0;snap(true)}}paneT=0;paneKey='';draw();save();return}const g=e.target.closest('[data-p]');if(g&&part(g.dataset.p)){if(trace){pick={id:g.dataset.p};paneKey='';draw()}else info(g.dataset.p)}};

/* ---------- 동작 설명: 완성된 회로에서 한 단계씩 ---------- */
const sim=t=>{for(let i=0;i<Math.ceil(t/.05-1e-6);i++){R=tick(doc,st,.05).r;clock+=.05;snap()}};
function demoStep(i,fast){const q=les.story[i],x=demoAct(doc,st,q[0]);demo.i=i;demo.wait=x.wait;demo.rel=x.rel.map(id=>[clock+.35,id]);demo.until=clock+.4+x.wait;demo.t=performance.now();
  demo.hl=new Set([...demoIds(q[0]),...q[2].split(' ').map(e=>e.replace('!','').split('.')[0])].filter(part));logv(`${i+1}단계`);
  if(fast){if(x.rel.length){sim(.35);x.rel.forEach(id=>st[id].on=false);demo.rel=[]}sim(.3+x.wait);demo.until=0}}
function demoGo(i){if(!les?.story)return;if(i<0||i>=les.story.length)return demoEnd();
  const fresh=!demo||!run||i<=demo.i;if(!demo){if(run)stop();demo={back:doc,hist,redo,i:-1,auto:false}}
  if(fresh){const b=demo.back,d=lessonDoc(les);for(const p of d.parts){const q=b.parts.find(q=>q.id===p.id);if(q){p.x=q.x;p.y=q.y}}d.board=clone(b.board);finish(les,d);doc=d;pend=sel=note=probe=null;tester=inspect=false;closeSheet();rebuild();start();sim(.1);demo.i=-1}
  for(let j=demo.i+1;j<i;j++)demoStep(j,true);demoStep(i,false);paneKey='';refit();draw();requestAnimationFrame(()=>$('pane').querySelector('.sty .nw')?.scrollIntoView({block:'nearest'}))}
function demoTick(){demo.rel=(demo.rel||[]).filter(([t,id])=>{if(clock<t)return true;st[id].on=false;return false});
  if(demo.auto&&clock>=demo.until&&performance.now()-demo.t>Math.max(3200,les.story[demo.i][1].length*85)){if(demo.i+1<les.story.length)demoGo(demo.i+1);else{demo.auto=false;paneKey=''}}}
function demoEnd(){if(!demo)return;stop();note=null;paneKey='';draw()}
const LNAME={cnt:{P1:'전원',CP:'세는 입력',RS:'리셋 입력'},keep:{SE:'세트 코일',RE:'리셋 코일'},tower:{R:'적색',Y:'황색',G:'녹색'},inv:{FX:'정회전 지령',RX:'역회전 지령',R:'전원'},pbl:{X1:'램프'}};
let CO=null,COk='';
function storyPane(box){
  const v=les&&S.stv!=='cond'?'seq':'cond';let h=les?`<div class="sbs"><button type="button" data-stv="seq" aria-selected="${v==='seq'}">순서 따라 보기</button><button type="button" data-stv="cond" aria-selected="${v==='cond'}">켜지는 조건</button></div>`:'';
  if(v==='seq'){const n=les.story.length,i=demo?demo.i:-1,left=demo&&demo.wait>1?Math.max(0,demo.until-clock):0;
    h+=`<div class="stin">${demo?'':`<p class="goal">${esc(les.goal)}</p><p class="why"><b>핵심</b> ${esc(les.tip)}</p>`}<div class="stc">${demo?`<button type="button" data-sg="-"${i<1?' disabled':''}>◀ 이전</button><button type="button" class="p" data-sg="+">${i+1<n?'다음 ▶':'마치기'}</button><button type="button" data-sg="auto" aria-pressed="${demo.auto}">${demo.auto?'멈춤':'자동'}</button><button type="button" data-sg="end">끝내기</button>`:`<button type="button" class="p" data-sg="0">작업대에서 따라 보기 ▶</button>`}</div>
    <ol class="sty">${les.story.map((q,j)=>`<li class="${j<i?'dn':j===i?'nw':''}"><button type="button" data-sg="${j}">${esc(q[1])}${j===i&&left>.2?`<small>${Math.ceil(left)}초 기다리는 중</small>`:''}</button></li>`).join('')}</ol>${demo?'':'<p class="nt">완성된 회로를 잠시 불러와 움직여 보입니다. 지금 배선은 그대로 남습니다.</p>'}</div>`}
  else{const k=[S.les,doc.wires.length,doc.parts.length].join()+(les?'':JSON.stringify(doc.wires).length);if(k!==COk){COk=k;CO=condOf(doc.parts,nets)}
    const s0=run?st:initState(doc,false);h+=`<div class="stin">${CO.length?'':'<p class="nt">전원과 부하를 이으면 언제 켜지는지 여기에 나옵니다.</p>'}${CO.map(c=>{const t=typ(c.p),on=run&&(c.dry?R&&!R.short&&R.root(c.p.id+'.'+c.dry)===R.root(c.p.id+'.CM'):t.coil&&!t.pwr&&c.p.type!=='keep'?active(c.p):litOf(c.p,st,R,c.i)),nm=LNAME[c.p.type]?.[c.term]||t.ln?.[c.term]||(t.pwr?'전원':t.coil?'코일':'');
      return`<div class="cd${on?' on':''}"><div class="cdh"><i></i><b>${esc(pName(c.p.id))}${nm?' '+nm:''}</b>${run?`<em>${on?'켜짐':'꺼짐'}</em>`:''}</div>${c.paths.length?c.paths.map((w,j)=>`${j?'<p class="or">또는</p>':''}<div class="cdw">${w.length?w.map(e=>`<button type="button" data-p="${esc(e.p.id)}" class="${run&&e.c.on(s0[e.p.id]||{},e.p)?'ok':''}">${esc(cSay(e.p,e.c))}</button>`).join('<span>+</span>'):'<span class="al">전원이 있으면 늘 켜져 있습니다</span>'}${w.some(e=>e.p.id===c.p.id)?'<u>자기유지</u>':''}</div>`).join(''):'<p class="nt">전원까지 이어지는 길이 없습니다.</p>'}</div>`}).join('')}<p class="nt">한 줄의 조건이 모두 맞아야 켜집니다. 전원을 넣으면 지금 맞는 조건이 녹색으로 바뀝니다.</p></div>`}
  if(h===paneKey)return;const same=box.querySelector('.stin')&&box.dataset.sv===v,y=box.scrollTop;box.innerHTML=h;paneKey=h;box.dataset.sv=v;box.scrollTop=same?y:0}

/* ---------- 설명창 ---------- */
function info(id,term){const p=part(id);if(!p)return;if(S.seen<2){S.seen=2;save()}if(SH?.id!==id)pvI=0;if(term)shT='term';else if(shT==='term'||shT==='set'&&!hasSet(part(id)))shT='live';SH={id,term};pend=null;sel=null;sheetAll();$('sheet').scrollTop=0;draw()}
function closeSheet(){if(!SH)return;const f=document.activeElement;if(f&&$('sheet').contains(f))f.blur();SH=null;$('app').classList.remove('dock');$('sheet').hidden=true;draw()}
function blade(c,on,p){const n=x=>esc(tNo(p,x).replace('번',''));const w=on?'var(--hot)':'var(--ink)';return`<svg viewBox="0 0 142 38" aria-hidden="true"><path d="M28 24H48M94 24H114" stroke="${w}" stroke-width="3"/><circle cx="48" cy="24" r="3.6" fill="${w}"/><circle cx="94" cy="24" r="3.6" fill="${w}"/><path d="M48 24L${on?'94 24':c.k==='b'?'92 36':'90 8'}" stroke="${w}" stroke-width="3.4" stroke-linecap="round"/>${c.k==='b'?`<path d="M94 24V${on?33:33}" stroke="${w}" stroke-width="2"/>`:''}${[[c.a,14],[c.b,128]].map(([t,x])=>`<circle cx="${x}" cy="24" r="13" fill="var(--soft)" stroke="var(--dim)"/><text x="${x}" y="28.5" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ink)">${n(t)}</text>`).join('')}</svg>`}
function mates(p,n,s){return ctOf(p).filter(c=>c.a===n||c.b===n).map(c=>`${tNo(p,c.a===n?c.b:c.a)} 쪽으로 ${c.n}이 있고 지금은 ${c.on(s,p)?'이어져':'끊겨'} 있습니다`)}
const termTb=(p,t,n)=>{return`<table class="tt">${Object.keys(T(p)).filter(x=>p.type!=='tb'||x.endsWith('U')).map(x=>{const v=n(x),u=deg(doc,p.id+'.'+x);return`<tr class="${x===SH.term?'me':''}"><td>${esc(p.type==='tb'?x.replace('U',''):x)}</td><td>${esc(t.tr?.[x]||'위아래가 이어진 극')}</td><td>${run&&u?(v?Math.round(Math.hypot(v[0],v[1]))+' V':'전압 없음'):u?wn(numOf(p.id+'.'+x)):'-'}</td></tr>`}).join('')}</table>${run?'<p style="font-size:13px;color:var(--dim);margin:6px 0 0">전압은 N(중성선)을 기준으로 잰 값입니다.</p>':''}`};
const hasSet=p=>!!(p&&(typ(p).set||typ(p).env||typ(p).slide||isFree()&&!run));
let liveH='';
function livePart(p){
  const t=typ(p),pv=t.pv,s=run?st[p.id]:{...(t.init?.(p)||{}),...(pv?.[pvI]?.[1]||{})},r=run?R:null,env=st._env||{temp:22,level:60,hour:8,lux:500},n=x=>run&&R&&!R.short?R.v(p.id+'.'+x):null;let o='';
  if(shT==='term'){if(SH.term){const m=mates(p,SH.term,s),k=deg(doc,p.id+'.'+SH.term);o+=`<div class="term"><b>${esc(tNo(p,SH.term))} 단자</b>${esc(t.tr?.[SH.term]||'같은 번호 위아래가 안에서 이어져 있습니다')}. ${m.map(esc).join('. ')}${m.length?'. ':''}${k?`지금 ${wn(numOf(p.id+'.'+SH.term))} ${k}가닥이 물려 있습니다.`:'아직 전선이 없습니다.'}</div>`}return o+termTb(p,t,n)}
  const vb=typ(p).poles?`-4 -24 ${W(p)+8} ${H(p)+30}`:`-4 -4 ${W(p)+8} ${H(p)+10}`;o+=`<div class="pic"><svg viewBox="${vb}" aria-hidden="true">${face(p,s,r,env)}</svg><p>${t.info.d}</p></div>`;
  if(run){const[x,n]=pNow(p);o+=`<p class="now">지금 상태: ${x}${n?` <small>${n}</small>`:''}</p>`}else if(pv)o+=`<p class="now">눌러서 동작을 비교해 보세요</p><div class="pv">${pv.map((v,i)=>`<button type="button" data-pv="${i}" aria-pressed="${i===pvI}">${v[0]}</button>`).join('')}</div>`;
  const C=ctOf(p);
  if(C.length)o+=C.map(c=>{const on=c.on(s,p),a=numOf(p.id+'.'+c.a),b=numOf(p.id+'.'+c.b),u=deg(doc,p.id+'.'+c.a)&&deg(doc,p.id+'.'+c.b);return`<div class="ct">${blade(c,on,p)}<span>${c.n}<small>${u?`이 회로: ${wn(a)} → ${wn(b)}`:'이 회로에서 안 씀'}</small></span><em class="${on?'on':''}">${on?'붙음':'떨어짐'}</em></div>`}).join('');
  if(t.chart)o+=`<h3>시간에 따른 동작</h3><svg class="tch" viewBox="0 0 330 ${t.chart.length*30+4}">${t.chart.map(([l,a],i)=>{const y=i*30+6,Xc=j=>76+j*31;let d='';a.forEach((v,j)=>d+=`${j?'L':'M'}${Xc(j)} ${v?y+2:y+18}L${Xc(j+1)} ${v?y+2:y+18}`);return`<text x="0" y="${y+15}" font-size="13" fill="var(--ink)">${l}</text>${a.map((v,j)=>v?`<rect x="${Xc(j)}" y="${y+2}" width="31" height="16" fill="var(--go)" opacity=".28"/>`:'').join('')}<path d="${d}" fill="none" stroke="var(--go)" stroke-width="2"/>`}).join('')}</svg>`;
  return o}
/* 설정값이 커지면 막대 범위도 따라 넓어진다 */
const rng=p=>{const t=typ(p),e=t.env||t.slide;if(!e)return e;const q=[...e];if(p.type==='ps')q[3]=Math.max(e[3],+(opt(p,'sp')*1.4).toFixed(1));if(p.type==='tc'){q[3]=Math.max(e[3],opt(p,'sv')+30);q[2]=Math.min(e[2],opt(p,'sv')-30)}return t.rg?t.rg(p,q):q};
function sheetAll(){
  const p=part(SH.id),t=typ(p),i=t.info,sh=$('sheet');if(shT==='set'&&!hasSet(p))shT='live';sh.hidden=false;$('app').classList.toggle('dock',isPC());liveH='';
  let o=`<header><div><h2>${esc(pName(p.id))}</h2><p>${t.name}</p></div><button class="x" type="button" data-x aria-label="닫기">×</button></header><div class="sht" role="tablist">${[['live','동작'],...(hasSet(p)?[['set','설정']]:[]),['term','단자'],['info','설명']].map(([k,n])=>`<button type="button" role="tab" data-sht="${k}" aria-selected="${shT===k}">${n}</button>`).join('')}</div><div class="in">`;
  if(shT==='live'||shT==='term')o+='<div id="shLive"></div>';const e=rng(p);
  if(shT==='set'||shT==='live'&&e){if(e)o+=`<div class="set"><span>${e[1]}</span><input id="shR" type="range" min="${e[2]}" max="${e[3]}" step="${e[5]||1}"${run?'':' disabled'}><output id="shO"></output></div>${run?'':'<p class="nt">전원을 넣으면 막대를 움직일 수 있어요.</p>'}`}
  if(shT==='set'){for(const s of t.set||[]){const v=opt(p,s.k);o+=`<div class="set${s.o&&s.o.length>2?' many':''}"><span>${s.l}</span>`+(s.o?`<div class="sgo">${s.o.map(([k,l])=>`<button type="button" data-k="${s.k}" data-v="${k}" aria-pressed="${String(s.k==='color'?(p.color||v):v)===k}">${l}</button>`).join('')}</div>`:`<button type="button" data-k="${s.k}" data-d="-1" aria-label="${s.l} 줄이기">−</button><input class="nv" type="text" inputmode="decimal" autocomplete="off" data-n="${s.k}" value="${v}" aria-label="${s.l} (${s.u})"><i class="un">${s.u}</i><button type="button" data-k="${s.k}" data-d="1" aria-label="${s.l} 늘리기">+</button>`)+'</div>'}
    if(isFree()&&!run)o+=`<div class="set"><span>이름</span><input class="nv nm" id="shName" maxlength="8" value="${esc(p.id)}" aria-label="부품 이름"></div><div class="set"><span>동작 이름</span><input class="nv nm" id="shNm" maxlength="10" list="nmL" autocomplete="off" placeholder="예: 정회전" value="${esc(p.nm||'')}" aria-label="동작 이름"><datalist id="nmL">${NMS.map(n=>`<option value="${n}">`).join('')}</datalist></div><div class="acts"><button type="button" data-dup>복제</button><button type="button" class="del" data-del>삭제</button></div>`}
  if(shT==='info')o+=`<p class="lead">${i.d}</p><h3>동작 원리</h3><ul class="how">${i.how.map(h=>`<li>${h}</li>`).join('')}</ul><h3>쓰임새</h3><p>${i.use}</p><h3>점검 요령</h3><p>${i.chk}</p>`;
  sh.innerHTML=o+'</div>';sheetLive()}
function sheetLive(){if(!SH)return;const p=part(SH.id);if(!p)return closeSheet();const h=$('shLive')?livePart(p):'';if(h!==liveH&&$('shLive')){$('shLive').innerHTML=h;liveH=h}
  const e=rng(p),r=$('shR');if(e&&r){const v=typ(p).env?st._env[e[0]]:st[p.id][e[0]]??0;if(document.activeElement!==r||!r.matches(':active'))r.value=v;$('shO').textContent=(+v).toFixed(dgt(e[5]))+e[4]}}
$('sheet').addEventListener('input',e=>{if(e.target.id!=='shR')return;const p=part(SH.id),d=typ(p).env||typ(p).slide;(typ(p).env?st._env:st[p.id])[d[0]]=+e.target.value;$('shO').textContent=(+e.target.value).toFixed(dgt(d[5]))+d[4]});
/* 숫자 설정: 누르고 있으면 점점 빠르게, 키보드로 바로 입력 */
const setNum=(p,k,v)=>{const s=typ(p).set.find(s=>s.k===k);v=+Math.max(s.min,Math.min(s.max,v)).toFixed(3);if(!isFinite(v)||v===opt(p,k))return false;(p.o??={})[k]=v;if(p.type==='tb')doc.wires=doc.wires.filter(w=>termPos(doc,w.a)&&termPos(doc,w.b));rebuild();draw();return true};
let hold=null;
$('sheet').addEventListener('pointerdown',e=>{const b=e.target.closest('button[data-d]');if(!b||!SH)return;const p=part(SH.id),k=b.dataset.k,s=typ(p).set.find(s=>s.k===k),dir=+b.dataset.d;let n=0;push();
  const go=()=>{const m=n<12?1:n<40?10:n<80?100:1000,base=opt(p,k);setNum(p,k,base+dir*s.step*m);const i=$('sheet').querySelector(`[data-n=${k}]`);if(i)i.value=opt(p,k);n++;hold=setTimeout(go,n===1?420:70)};go()});
for(const n of['pointerup','pointercancel','blur'])addEventListener(n,()=>{if(hold){clearTimeout(hold);hold=null;save();if(SH){const y=$('sheet').scrollTop;sheetAll();$('sheet').scrollTop=y}}});
$('sheet').addEventListener('keydown',e=>{const k=e.target.dataset?.n;if(!k||!SH)return;const p=part(SH.id),s=typ(p).set.find(s=>s.k===k);if(e.key==='Enter')e.target.blur();else if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();push();setNum(p,k,(parseFloat(e.target.value)||0)+(e.key==='ArrowUp'?1:-1)*s.step*(e.shiftKey?10:1));e.target.value=opt(p,k);save()}});
$('sheet').addEventListener('focusin',e=>{if(e.target.dataset?.n)setTimeout(()=>e.target.select?.(),0)});
$('sheet').addEventListener('change',e=>{const nk=e.target.dataset?.n;if(nk){const p=part(SH.id),s=typ(p).set.find(s=>s.k===nk),v=parseFloat(String(e.target.value).replace(/,/g,''));if(!isFinite(v)){e.target.value=opt(p,nk);sel=null;say('숫자로 적어 주세요.',1);return draw()}push();if(v<s.min||v>s.max)sel=null,say(v<s.min?`${s.l}은(는) ${s.min}${s.u} 이상이어야 해요.`:`${s.l}은(는) ${s.max}${s.u}까지예요.`,1);else note=null;setNum(p,nk,v);e.target.value=opt(p,nk);draw();return save()}
  if(e.target.id==='shNm'){const p=part(SH.id),n=e.target.value.trim();if(n===(p.nm||''))return;push();if(n)p.nm=n;else delete p.nm;paneKey='';const y=$('sheet').scrollTop;sheetAll();$('sheet').scrollTop=y;draw();return save()}
  if(e.target.id!=='shName')return;const p=part(SH.id),n=e.target.value.trim();if(n===p.id)return;if(!/^[A-Za-z0-9가-힣_-]{1,8}$/.test(n)||part(n)){e.target.value=p.id;say(part(n)?'같은 이름의 부품이 있어요.':'이름은 한글, 영문, 숫자로 8자까지예요.',1);return draw()}
  push();const o=p.id;p.id=n;doc.wires.forEach(w=>{for(const k of['a','b'])if(w[k].split('.')[0]===o)w[k]=n+'.'+w[k].split('.')[1]});st=initState(doc);cache.clear();$('gP').innerHTML='';SH.id=n;rebuild();sheetAll();draw();save()});
$('sheet').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const p=part(SH.id),d=b.dataset;
  if('x'in d)return closeSheet();if(d.sht){shT=d.sht;if(shT!=='term')SH.term=undefined;sheetAll();$('sheet').scrollTop=0;return draw()}if(d.pv!=null){pvI=+d.pv;return sheetLive()}
  if(d.k){const s=typ(p).set.find(s=>s.k===d.k);if(d.v==null)return;push();if(d.k==='color')p.color=d.v;(p.o??={})[d.k]=d.v;if(p.type==='tb')doc.wires=doc.wires.filter(w=>termPos(doc,w.a)&&termPos(doc,w.b));rebuild();const y=$('sheet').scrollTop;sheetAll();$('sheet').scrollTop=y;draw();return save()}
  if('del'in d){sel={part:p.id};return removeSel()}if('dup'in d){closeSheet();addPart(p.type,clone(p.o||{}),p.color)}});

/* ---------- 화면 이동과 터치 ---------- */
const svg=$('bench'),pt=new Map;let g=null,lp=0;
function fit(){const b=svg.getBoundingClientRect();if(!b.width)return;const q=doc.board;let x0=q.x,y0=q.y,x1=q.x+q.w,y1=q.y+q.h;
  for(const P of paths)for(const[x,y]of P||[]){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  x0-=12;x1+=12;y0-=12;y1+=12;/* 아래쪽 단추 줄을 가리지 않게 */const bh=b.height-Math.min(54,b.height*.2),k=Math.min(b.width/(x1-x0),bh/(y1-y0),1.7);cam={k,x:(b.width-k*(x0+x1))/2,y:(bh-k*(y0+y1))/2};userCam=false}
const loc=e=>{const b=svg.getBoundingClientRect(),sx=e.clientX-b.left,sy=e.clientY-b.top;return{sx,sy,x:(sx-cam.x)/cam.k,y:(sy-cam.y)/cam.k}};
function hitTerm(q){let best=null,lim=Math.max(14,Math.min(24/cam.k,20));for(const p of doc.parts){const t=T(p);for(const n in t){const d=Math.hypot(p.x+t[n][0]-q.x,p.y+t[n][1]-q.y);if(d<lim){lim=d;best=p.id+'.'+n}}}return best}
const hitPart=q=>[...doc.parts].reverse().find(p=>q.x>=p.x&&q.y>=p.y&&q.x<=p.x+W(p)&&q.y<=p.y+H(p));
function hitWire(q){let best=null,lim=12/cam.k;const V=focusOn()?null:viewWires();paths.forEach((P,i)=>{if(P&&!(V&&!V.w.has(i)))for(let j=1;j<P.length;j++){const[a,b]=[P[j-1],P[j]],l=(b[0]-a[0])**2+(b[1]-a[1])**2,u=l?Math.max(0,Math.min(1,((q.x-a[0])*(b[0]-a[0])+(q.y-a[1])*(b[1]-a[1]))/l)):0,d=Math.hypot(a[0]+u*(b[0]-a[0])-q.x,a[1]+u*(b[1]-a[1])-q.y);if(d<lim){lim=d;best=i}}});return best}
function zoomAt(f,sx,sy){const k=Math.max(.25,Math.min(4,cam.k*f)),r=k/cam.k;cam={k,x:sx-(sx-cam.x)*r,y:sy-(sy-cam.y)*r};userCam=true}
function ask(q){const t=hitTerm(q),p=hitPart(q);if(t){const[i,n]=t.split('.');info(i,n)}else if(p)info(p.id);else{const w=hitWire(q);if(w!=null)wireInfo(w);else return false}return true}
const noLP=()=>{clearTimeout(lp);lp=0};
svg.addEventListener('pointerdown',e=>{
  if(e.button===2)return;e.preventDefault();hideHov();document.activeElement?.blur?.();try{svg.setPointerCapture(e.pointerId)}catch{}const q=loc(e);pt.set(e.pointerId,q);noLP();
  if(e.button===1){g={k:'pan',q,c:{...cam}};return}
  const p=hitPart(q),t=hitTerm(q);
  if(run&&!tester&&!inspect&&!trace&&p&&typ(p).mom){act(p,true,e.pointerId);if(pt.size===1)g={k:'press'};return}
  if(pt.size===2){const[a,b]=[...pt.values()];rub=null;if(g?.k==='wire'&&!g.had)pend=null;g={k:'pinch',d:Math.hypot(a.sx-b.sx,a.sy-b.sy),mx:(a.sx+b.sx)/2,my:(a.sy+b.sy)/2};return}
  if(pt.size>2)return;
  if(!trace)lp=setTimeout(()=>{lp=0;if(!g||g.far||g.k==='pinch')return;const h=g;g={k:'held'};if(h.k==='wire'&&!h.had)pend=null;rub=null;if(ask(q))navigator.vibrate?.(12);else g=h},470);
  if(trace)g={k:'trace',q,c:{...cam}};
  else if(inspect)g={k:'ask',q,c:{...cam}};
  else if(tester)g=t?{k:'probe',t,q}:{k:'pan',q,c:{...cam}};
  else if(run)g=p?{k:'push',p,q,c:{...cam}}:{k:'pan',q,c:{...cam}};
  else if(t){g={k:'wire',t,q,had:pend};if(!pend)pend=t;draw()}
  else if(p)g={k:'part',p,q,ox:p.x,oy:p.y,snap:JSON.stringify(doc)};
  else{const h=hitBoard(q),w=h?null:hitWire(q);if(h){g={k:'board',h,q,b:{...doc.board},snap:JSON.stringify(doc)};noLP();draw()}else g={k:'pan',q,c:{...cam},w}}});
svg.addEventListener('pointermove',e=>{
  if(!pt.has(e.pointerId)||!g)return;const q=loc(e);pt.set(e.pointerId,q);
  if(g.k==='pinch'&&pt.size>=2){const[a,b]=[...pt.values()],d=Math.hypot(a.sx-b.sx,a.sy-b.sy),mx=(a.sx+b.sx)/2,my=(a.sy+b.sy)/2;zoomAt(d/g.d,mx,my);cam.x+=mx-g.mx;cam.y+=my-g.my;Object.assign(g,{d,mx,my});draw();return}
  if(!g.q)return;const far=g.far||=Math.hypot(q.sx-g.q.sx,q.sy-g.q.sy)>9;if(!far)return;noLP();
  if((g.k==='pan'||g.k==='push'||g.k==='ask'||g.k==='trace')&&g.c){cam.x=g.c.x+q.sx-g.q.sx;cam.y=g.c.y+q.sy-g.q.sy;userCam=true;draw()}
  else if(g.k==='wire'){pend=g.t;const a=termPos(doc,g.t);rub={x1:a.x,y1:a.y,x2:q.x,y2:q.y};draw()}
  else if(g.k==='board'){const B=g.b,m=bounds(doc),dx=Math.round((q.x-g.q.x)/G)*G,dy=Math.round((q.y-g.q.y)/G)*G,n={...B},L=8000;
    if(g.h==='l'){const x=Math.max(B.x+B.w-L,Math.min(dn8(m.x0-8),B.x+dx));n.w=B.x+B.w-x;n.x=x}if(g.h==='t'){const y=Math.max(B.y+B.h-L,Math.min(dn8(m.y0-8),B.y+dy));n.h=B.y+B.h-y;n.y=y}
    if(g.h==='r'||g.h==='c')n.w=Math.min(L,Math.max(up8(m.x1+8)-B.x,B.w+dx));if(g.h==='b'||g.h==='c')n.h=Math.min(L,Math.max(up8(m.y1+8)-B.y,B.h+dy));
    if(JSON.stringify(n)!==JSON.stringify(doc.board)){g.moved=1;doc.board=n;draw()}}
  else if(g.k==='part'){const b=doc.board,top=typ(g.p).poles?24:8,X=Math.round((g.ox+q.x-g.q.x)/G)*G,Y=Math.round((g.oy+q.y-g.q.y)/G)*G,x=Math.max(b.x+8,Math.min(b.x+b.w-W(g.p)-8,X)),y=Math.max(b.y+top,Math.min(b.y+b.h-H(g.p)-8,Y));g.edge=Math.abs(X-x)>16||Math.abs(Y-y)>16;if(x!==g.p.x||y!==g.p.y){g.moved=1;g.p.x=x;g.p.y=y;rebuild();draw()}}});
function up(e){
  const q=pt.get(e.pointerId);pt.delete(e.pointerId);noLP();
  if(press.has(e.pointerId)){const p=part(press.get(e.pointerId));if(p&&run)act(p,false,e.pointerId);else press.delete(e.pointerId)}
  if(!g||!q)return;const h=g;if(h.k==='pinch'){if(pt.size<2)g=null;return}g=null;
  if(e.type==='pointercancel'){rub=null;pend=null;return draw()}
  if(h.k==='held')return;
  if(h.k==='trace'){if(!h.far){const p=hitPart(h.q),w=p?null:hitWire(h.q),n=p?{id:p.id}:w!=null?{net:numOf(doc.wires[w].a)}:null;pick=n&&pick&&n.id===pick.id&&n.net===pick.net?null:n;paneKey='';if(SH)closeSheet()}}
  else if(h.k==='ask'){if(!h.far)ask(h.q)}
  else if(h.k==='probe'){if(!h.far)probe=!probe||probe[1]?[h.t]:[probe[0],h.t]}
  else if(h.k==='push'){if(!h.far){if(!act(h.p,true,e.pointerId,(h.q.x-h.p.x)/W(h.p)))info(h.p.id)}}
  else if(h.k==='wire'){rub=null;note=null;sel=null;if(h.far){const t=hitTerm(q);pend=null;if(t&&t!==h.t)connect(h.t,t)}else if(h.had){if(h.had===h.t)pend=null;else connect(h.had,h.t)}}
  else if(h.k==='board'){if(h.moved){redo=[];hist.push(h.snap);if(!userCam)fit();else{const b=svg.getBoundingClientRect(),q=doc.board;if((q.x+q.w)*cam.k+cam.x>b.width||(q.y+q.h)*cam.k+cam.y>b.height||q.x*cam.k+cam.x<0||q.y*cam.k+cam.y<0)fit()}save()}}
  else if(h.k==='part'){if(h.moved){hist.push(h.snap);if(h.edge)say('작업 구역 끝이에요. 테두리의 손잡이를 끌면 넓어집니다.');save()}else{pend=null;note=null;sel=isFree()&&sel?.part!==h.p.id?{part:h.p.id}:null;if(isPC()){const w=sel;info(h.p.id);sel=w}else if(!isFree())say('단자(번호가 적힌 동그라미)를 누르면 전선이 나옵니다. 부품을 길게 누르면 설명이 나와요.')}}
  else if(h.k==='pan'&&!h.far){pend=null;if(!run||!note?.bad)note=null;sel=h.w!=null&&!run?{wire:h.w}:null;if(SH)closeSheet()}
  draw()}
svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',up);
addEventListener('contextmenu',e=>{if(e.target.closest('input,textarea'))return;e.preventDefault();if(e.target.closest('#bench')&&e.button===2)ctx(e)});
svg.addEventListener('wheel',e=>{e.preventDefault();const q=loc(e);zoomAt(e.deltaY<0?1.12:1/1.12,q.sx,q.sy);draw()},{passive:false});
const mid=f=>{const b=svg.getBoundingClientRect();zoomAt(f,b.width/2,b.height/2);draw()};
$('zin').onclick=()=>mid(1.3);$('zout').onclick=()=>mid(1/1.3);$('fit').onclick=()=>{fit();draw()};

/* 버튼 길게 누르기: 무슨 기능인지 말풍선으로 */
let tipT=0,tipOn=false;const tip=$('tip');
function showTip(b){tipOn=true;tip.innerHTML=`<b>${esc(b.getAttribute('aria-label')||(b.querySelector('span')||b).textContent.trim())}</b>${esc(b.dataset.tip)}`;tip.hidden=false;const r=b.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;tip.style.left=Math.max(12,Math.min(innerWidth-w-12,r.left+r.width/2-w/2))+'px';tip.style.top=(r.top>h+16?r.top-h-10:r.bottom+10)+'px'}
const hideTip=()=>{clearTimeout(tipT);if(tipOn)setTimeout(()=>{tip.hidden=true;tipOn=false},tip.hidden?0:900)};
document.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-tip]');clearTimeout(tipT);if(!tip.hidden){tip.hidden=true;tipOn=false}if(b)tipT=setTimeout(()=>{showTip(b);b.dataset.held=1;navigator.vibrate?.(12);if(S.seen<2){S.seen=2;save()}},480)});
for(const n of['pointerup','pointercancel'])document.addEventListener(n,hideTip);
document.addEventListener('pointermove',e=>{if(Math.abs(e.movementX)+Math.abs(e.movementY)>12)clearTimeout(tipT)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-tip]');if(b?.dataset.held){delete b.dataset.held;e.stopPropagation();e.preventDefault()}},true);

/* ---------- 도구 ---------- */
const IC={run:'M12 3v9M6.5 6.5a8 8 0 1 0 11 0',look:'M4 7h3l2-3h6l2 3h3v12H4zM16 13a4 4 0 1 1-8 0a4 4 0 0 1 8 0',info:'M12 11v6M12 7.2v.1M21 12a9 9 0 1 1-18 0a9 9 0 0 1 18 0',tester:'M5 3h14v18H5zM8 6h8v5H8zM12 17l2-3',check:'M9 12l2.5 2.5L16 9M12 3l8 3v6c0 5-3.5 8-8 9c-4.500-1-8-4-8-9V6z',undo:'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',auto:'M4 20L15 9M13 4v3M19 10h3M18 5l-2 2M7 6v2',clear:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',saves:'M5 3h11l3 3v15H5zM8 3v5h7V3M8 21v-7h8v7'};
$('tools').innerHTML=[['run','전원 넣기','회로에 전원을 준비합니다. 차단기를 올리고 버튼을 눌러 동작을 봅니다.'],['info','설명','켜 두면 부품, 단자, 전선, 도면 기호를 누를 때마다 설명이 나옵니다. 길게 눌러도 같은 설명이 나옵니다.'],['look','실물 보기','부품을 실물 모습과 기호 그림으로 번갈아 봅니다. 배선과 동작은 똑같습니다.'],['tester','테스터','두 단자를 차례로 눌러 교류 전압, 직류 전압, 도통을 잽니다.'],['check','회로 점검','버튼과 센서의 모든 경우를 계산해 단락, 결상, 미결선, 채터링, 전압 불일치를 찾습니다.'],['undo','되돌리기','마지막 배선이나 변경을 취소합니다.'],['auto','완성본','이 연습 회로의 남은 전선을 모두 이어 줍니다. 동작부터 보고 싶을 때 쓰세요.'],['clear','비우기','전선을 모두 지웁니다. 자유 작업대에서는 부품까지 한 번에 지울 수 있습니다.'],['saves','내 회로','만든 회로를 이름 붙여 저장하고, 다시 열거나 다른 기기로 옮깁니다.']].map(b=>`<button type="button" id="${b[0]}" data-tip="${b[2]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[b[0]]}"/></svg><span>${b[1]}</span></button>`).join('');
const dlg=$('dlg');$('dclose').onclick=()=>dlg.close();dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
const modal=(h,f)=>{$('dbody').innerHTML=h;$('dbody').onclick=f||null;if(!dlg.open)dlg.showModal();dlg.scrollTop=0};self.seqModal=modal;
$('run').onclick=()=>{if(run){stop();note=null}else{inspect=false;start()}tm=run?(tm==='ohm'?'ac':tm):'ohm';paneKey='';if(SH)sheetAll();draw()};
$('md').onclick=e=>{const m=e.target.closest('[data-m]')?.dataset.m;if(m)setMode(m)};
$('info').onclick=()=>{if(trace)setTrace(false);inspect=!inspect;tester=false;pend=sel=probe=null;draw()};
const setLook=v=>{S.look=v;if(v==='real')for(const n of REALN){const i=new Image;i.src='real/'+n+'.webp'}cache.forEach(c=>c.el.remove());cache.clear();listK='';if(SH)sheetAll();draw();save()};
$('look').onclick=()=>setLook(isReal()?'sym':'real');
$('tm').onclick=e=>{const m=e.target.closest('[data-tm]')?.dataset.tm;if(m){tm=m;draw()}};
$('tester').onclick=()=>{if(trace)setTrace(false);tester=!tester;tm=run?'ac':'ohm';inspect=false;probe=null;pend=sel=null;closeSheet();draw()};
const doRedo=()=>{if(redo.length&&!run){hist.push(JSON.stringify(doc));commit(fixBoard(JSON.parse(redo.pop())));st=initState(doc);pend=sel=note=null;closeSheet();rebuild();draw();save()}};
$('undo').onclick=()=>{if(hist.length){redo.push(JSON.stringify(doc));commit(fixBoard(JSON.parse(hist.pop())));st=initState(doc);pend=sel=note=null;closeSheet();rebuild();draw();save()}};
$('auto').onclick=()=>{push();finish(les,doc);const s=S.score[S.les];s.auto=true;s.t??=0;note=pend=sel=null;rebuild();refit();draw();save()};
const wipeAll=()=>{push();doc.parts=[];doc.wires=[];pend=sel=probe=note=null;closeSheet();rebuild();fit();say('모두 비웠어요. 되돌리기를 누르면 돌아옵니다.');draw();save()};
const askClear=()=>modal(`<h2>비우기</h2><p>부품 ${doc.parts.length}개, 전선 ${doc.wires.length}가닥이 있습니다. 비운 뒤에도 되돌리기로 돌아올 수 있어요.</p><div class="acts"><button type="button" data-cw${doc.wires.length?'':' disabled'}>전선만 지우기</button><button type="button" class="del" data-ca>부품까지 모두 지우기</button></div>`,e=>{const d=e.target.closest('button')?.dataset;if(!d)return;if('ca'in d){dlg.close();wipeAll()}else if('cw'in d){dlg.close();wipeWires()}});
$('clear').onclick=()=>isFree()?askClear():wipeWires();
const wipeWires=()=>{push();doc.wires=[];if(les)S.score[S.les]=newScore();pend=sel=note=null;rebuild();draw();save()};
$('mGuide').onclick=()=>{S.mode='guide';note=null;draw();save()};
$('mTest').onclick=()=>{if(S.mode==='test')return;S.mode='test';stop();push();commit(fixBoard(lessonDoc(les)));S.score[S.les]=newScore();pend=sel=note=null;rebuild();fit();draw();save()};
/* 접었다 펴는 목록: S.fd에 펼친 묶음을 적어 둔다. 찾는 동안에는 맞는 것만 모두 펼친다 */
const FK=k=>k==='l'?[...new Set(LESSONS.map(l=>'l:'+l.g))]:[...new Set(Object.values(TYPES).map(t=>'p:'+t.cat))];
const fold=(key,name,n,body,all,cur)=>{const o=!!all||!!S.fd[key];return`<button type="button" class="fh${cur?' cur':''}" data-fd="${key}" aria-expanded="${o}"><b>${name}</b><i>${n}</i></button>${o?body:''}`};
const foldBar=(k,q)=>`<input type="search" class="field fq" data-q="${k}" placeholder="${k==='l'?'회로 찾기 (이름, 부품)':'부품 찾기'}" value="${esc(q)}" aria-label="${k==='l'?'회로 찾기':'부품 찾기'}">${q.trim()?'':`<div class="fa"><button type="button" data-fa="${k}1">모두 펴기</button><button type="button" data-fa="${k}0">모두 접기</button></div>`}`;
/* 누른 것이 접기 단추면 처리하고 true */
const foldHit=(e,again)=>{const b=e.target.closest('[data-fd],[data-fa]');if(!b)return false;const d=b.dataset;if(d.fd)S.fd[d.fd]=b.getAttribute('aria-expanded')!=='true';else for(const k of FK(d.fa[0]))S.fd[k]=d.fa[1]==='1';again();save();
  if(e.detail===0)document.querySelector(d.fd?`${dlg.open?'#dbody':'#lBody'} [data-fd="${d.fd}"]`:`${dlg.open?'#dbody':'#lBody'} [data-fa="${d.fa}"]`)?.focus();return true};
const hitQ=(q,s)=>q.trim().toLowerCase().split(/\s+/).every(w=>s.toLowerCase().includes(w));
const lesTxt=l=>l._t??=[l.name,l.g,...l.parts.map(p=>typ(p).name+' '+(typ(p).kn||''))].join(' ');
const lesGroups=(q,row)=>{const Q=q.trim();let o='';for(const g of new Set(LESSONS.map(l=>l.g))){const L=LESSONS.filter(l=>l.g===g&&(!Q||hitQ(Q,lesTxt(l))));if(L.length)o+=fold('l:'+g,g,L.length,L.map(row).join(''),Q,L.some(l=>l.id===S.les))}return o||'<p>맞는 회로가 없습니다.</p>'};
const partGroups=(q,wrap)=>{const Q=q.trim();let o='';for(const c of new Set(Object.values(TYPES).map(t=>t.cat))){let h='',n=0;for(const k in TYPES){const t=TYPES[k];if(t.cat!==c)continue;for(const x of k==='lamp'?Object.keys(LC):['']){const m=x?'표시등 '+LC[x][2]:t.name;if(Q&&!hitQ(Q,m+' '+t.pre+' '+(t.kn||'')+' '+c))continue;n++;if(Q||S.fd['p:'+c])h+=`<button type="button" data-t="${k}" data-c="${x}" data-tip="${esc(t.info.d)}">${icon(k,x?{color:x}:0)}<span>${m}</span></button>`}}if(n)o+=fold('p:'+c,c,n,wrap?`<div class="grid">${h}</div>`:h,Q)}return o||'<p>맞는 부품이 없습니다.</p>'};
/* 고른 회로가 든 묶음은 한 번 펴 준다 */
const openGroup=()=>{if(les)S.fd['l:'+les.g]=true;if(!FK('p').some(k=>k in S.fd))S.fd[FK('p')[0]]=true};
const listModal=(head,kind,body,pick)=>{let q='';const again=()=>{$('dbody').querySelector('#fl').innerHTML=foldBar(kind,q).replace(/^<input[^>]*>/,'')+body(q)};
  modal(`<h2>${head}</h2>${foldBar(kind,q).match(/^<input[^>]*>/)[0]}<div id="fl"></div>`,e=>{if(!foldHit(e,again))pick(e)});again();$('dbody').querySelector('.fq').oninput=e=>{q=e.target.value;again()};if(matchMedia('(pointer:coarse)').matches)document.activeElement?.blur?.();const c=$('dbody').querySelector('[aria-current=true]');if(c)c.scrollIntoView({block:'center'})};
$('lesson').onclick=()=>{openGroup();listModal('회로 고르기','l',q=>{let o='<div class="pickL">'+lesGroups(q,l=>{const d=S.done[l.id],w=S.docs[l.id]?.wires?.length||0;return`<button type="button" data-l="${l.id}" aria-current="${S.les===l.id}"><b>${l.no}. ${l.name}</b><i>${d?`훈련 ${d.g} ${d.p}점`:w?`${w}/${total(l)}가닥`:total(l)+'가닥'}</i></button>`});
  return o+`<h3>직접 만들기</h3><button type="button" data-l="free" aria-current="${isFree()}"><b>자유 작업대</b><i>${S.free?S.free.parts.length+'개 부품':'새로 시작'}</i></button></div>`},
  e=>{const l=e.target.closest('[data-l]')?.dataset.l;if(l){dlg.close();open(l);if(les&&!doc.wires.length){say(les.tip);draw()}}})};
$('check').onclick=()=>{const r=explore(doc),L=[],who=w=>w.length?w.map(esc).join(', ')+' 상태에서':'아무것도 누르지 않아도';
  if(!doc.parts.some(p=>typ(p).poles&&opt(p,'src')!=='off'))L.push(['전원 없음','1차 전원이 있는 차단기를 놓아야 합니다.']);
  if(les&&nextWire(les,doc))L.push([`배선 ${total(les)-doc.wires.length}가닥 남음`,'도면과 비교해 아직 이어지지 않은 선이 있어요.']);
  for(const s of r.shorts){const l=!s.ph.includes('N');L.push(s.id?[`${pName(s.id)} 2차 단락`,`${who(s.who)} 출력 두 단자가 부하 없이 바로 만나요.`]:[l?`상간 단락 ${s.ph.join('-')}`:`단락 ${s.ph.join('-')}`,`${who(s.who)} 부하 없이 바로 만나요${s.on.length?` (${s.on.join(', ')} 붙은 상태)`:''}.${l&&s.on.filter(i=>part(i)?.type==='mc').length>1?' 두 마그네트가 같이 붙지 않도록 b접점 인터록을 넣으세요.':''}`])}
  for(const c of r.chat)L.push(['채터링',`${who(c)} 릴레이가 붙었다 떨어졌다를 되풀이해요.`]);
  for(const id of r.loss)L.push([`${pName(id)} 결상`,'세 상 가운데 일부만 들어가는 경우가 있어요. 주회로 전선과 접점을 확인하세요.']);
  for(const[id,v]of r.over)L.push([`${pName(id)} 전압 높음`,`정격 ${rated(part(id))}V인데 ${V0(v)}V가 걸려 소손될 수 있어요. 상간 전압에 물리지 않았는지 보세요.`]);
  for(const[id,o]of r.open)L.push([`${pName(id)} 미결선`,`${o.join(', ')} 단자에 전선이 없어요.`]);
  if(!r.shorts.length)for(const[id,v]of r.never)L.push([`${pName(id)} 동작 안 함`,v>20?`정격 ${rated(part(id))}V인데 최대 ${v}V까지만 걸려요. 다른 부하와 직렬이거나 전압이 맞지 않아요.`:'어떤 조작을 해도 전압이 걸리지 않아요.']);
  modal(`<h2>${L.length?`확인할 점 ${L.length}건`:'회로 논리에 문제가 없어요'}</h2><ul class="bad">${L.map(([a,b])=>`<li><b>${esc(a)}</b>${b}</li>`).join('')}</ul><p>버튼, 센서, 트립을 바꿔 가며 ${r.count}가지 경우를 계산한 결과예요. 전선 굵기, 정격 선정, 접촉 상태는 보지 않으니 실제 판넬은 통전 전에 테스터로 따로 확인하세요.</p>`)};
function addPart(type,o,color,at){if(run)stop();if(trace)setTrace(false);const pre=type==='lamp'?({g:'GL',r:'RL',y:'YL',w:'WL',b:'BL'})[color||'g']:TYPES[type].pre;let id=pre,n=1;if(['X','T','PB','MC','M','P','FR','F','V','A'].includes(pre)||part(id))while(part(id=pre+n))n++;
  push();const p={id,type,x:0,y:0,...(o&&Object.keys(o).length?{o}:{}),...(color?{color}:{})},w=W(p),h=H(p),b=doc.board,tp=TYPES[type].poles?24:8;
  const hit=(x,y,gy)=>doc.parts.some(q=>x<q.x+W(q)+16&&q.x<x+w+16&&y<q.y+H(q)+gy&&q.y<y+h+gy),X0=b.x+8,Y0=b.y+Math.max(tp,16),X1=b.x+b.w-w-8,Y1=b.y+b.h-h-8;let ok=false;
  if(at){const X=Math.round((at.x-w/2)/G)*G,Y=Math.round((at.y-h/2)/G)*G;let bd=1e9;for(let x=X0;x<=X1;x+=G)for(let y=b.y+tp;y<=Y1;y+=G){const d=(x-X)**2+(y-Y)**2;if(d<bd&&!hit(x,y,24)){bd=d;p.x=x;p.y=y;ok=true}}}
  else out:for(let y=Y0;y<=Y1;y+=16)for(let x=X0;x<=X1;x+=16)if(!hit(x,y,40)){p.x=x;p.y=y;ok=true;break out}
  if(!ok){/* 빈자리가 없으면 아래로 구역을 넓혀 놓는다 */const m=bounds(doc);p.x=X0;p.y=up8(doc.parts.length?m.y1+40:Y0);b.w=Math.max(b.w,w+16);b.h=Math.max(b.h,p.y+h+16-b.y)}
  doc.parts.push(p);st=initState(doc);sel={part:id};note=null;rebuild();if(at)refit();else fit();draw();save();return id}
$('add').onclick=()=>{openGroup();listModal('부품 추가','p',q=>partGroups(q,true)+'<p>누르면 작업대에 놓이고, 길게 누르면 설명이 나옵니다.</p>',e=>{const b=e.target.closest('[data-t]');if(b){dlg.close();addPart(b.dataset.t,0,b.dataset.c)}})};
function wireInfo(i){const w=doc.wires[i],n=numOf(w.a),v=run&&R&&!R.short?R.v(w.a):null;if(S.seen<2)S.seen=2;
  modal(`<h2>${wn(n)}</h2><ul><li><b>이 전선</b>${esc(tName(w.a))} ↔ ${esc(tName(w.b))}</li><li><b>같은 선번호로 이어진 단자</b>${(les?nets[n].filter(t=>deg(doc,t)):nets[n]||[]).map(t=>esc(tName(t))).join(', ')}</li>${run?`<li><b>지금 전압</b>${v?`N 기준 ${Math.round(Math.hypot(v[0],v[1]))}V`:'전압 없음'}</li>`:''}</ul>${run?'':`<h3>전선 색</h3><div class="mini" style="flex-wrap:wrap;padding:0 0 12px"><button type="button" data-c="" aria-pressed="${!w.c}">자동</button>${Object.entries(CL).map(([k,c])=>`<button type="button" data-c="${k}" aria-pressed="${w.c===k}">${c[1]}</button>`).join('')}</div><button type="button" class="big" style="width:100%;margin-bottom:8px" data-del>이 전선 삭제</button>`}`,
    e=>{const b=e.target.closest('button');if(!b)return;if('del'in b.dataset){dlg.close();sel={wire:i};return removeSel()}if('c'in b.dataset){push();if(b.dataset.c)w.c=b.dataset.c;else delete w.c;dlg.close();draw();save()}})}
$('saves').onclick=()=>{const L=S.slots;modal(`<h2>내 회로</h2><div style="display:flex;gap:8px"><input class="field" id="svN" maxlength="24" placeholder="회로 이름" aria-label="회로 이름" value="${esc(les?les.name:'')}"><button type="button" class="big" style="flex:none" data-s>지금 회로 저장</button></div><ul class="pickL" style="margin-top:12px">${L.map((s,i)=>`<li style="display:flex;gap:8px;align-items:center"><b style="flex:1">${esc(s.n)}<i style="display:block">${s.d.parts.length}개 부품, ${s.d.wires.length}가닥</i></b><button type="button" class="big" style="width:auto;flex:none;border:0;border-radius:6px;background:var(--soft);padding:0 14px" data-o="${i}">열기</button><button type="button" class="big" style="width:auto;flex:none;border:0;border-radius:6px;background:var(--soft);padding:0 14px" data-r="${i}">삭제</button></li>`).join('')||'<li>저장한 회로가 없어요.</li>'}</ul><h3>다른 기기로 옮기기</h3><p>저장한 회로는 이 기기 브라우저에만 남습니다. 코드를 복사해 다른 기기의 이 칸에 붙여 넣으면 그대로 열립니다.</p><textarea id="svC" aria-label="회로 코드" placeholder="회로 코드 붙여 넣기"></textarea><div class="acts" style="margin:8px 0 12px"><button type="button" data-e>지금 회로 코드 복사</button><button type="button" data-i>코드로 열기</button></div>`,
  e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if('s'in d){L.unshift({n:$('svN').value.trim()||'이름 없는 회로',d:clone(doc)});if(L.length>40)L.pop();save();$('saves').onclick()}
    else if(d.o!=null){S.free=clone(L[d.o].d);dlg.close();open('free')}
    else if(d.r!=null){if(b.dataset.sure){L.splice(d.r,1);save();$('saves').onclick()}else{b.dataset.sure=1;b.textContent='정말 삭제'}}
    else if('e'in d){const c=JSON.stringify(doc);$('svC').value=c;$('svC').select();navigator.clipboard?.writeText(c).then(()=>b.textContent='복사했어요').catch(()=>b.textContent='아래 코드를 직접 복사하세요')}
    else if('i'in d){try{const o=JSON.parse($('svC').value),ok=o.parts.every(p=>TYPES[p.type]&&/^[A-Za-z0-9가-힣_-]{1,8}$/.test(p.id)&&isFinite(p.x)&&isFinite(p.y));if(!ok||!Array.isArray(o.wires))throw 0;S.free=valid({parts:o.parts.map(p=>({id:p.id,type:p.type,x:+p.x,y:+p.y,...(p.o?{o:cleanO(p)}:{}),...(LC[p.color]?{color:p.color}:{})})),wires:o.wires.map(w=>({a:String(w.a),b:String(w.b),...(CL[w.c]?{c:w.c}:{})})),...(o.board?{board:o.board}:{})});dlg.close();open('free')}catch{b.textContent='코드를 읽을 수 없어요'}}})};
const cleanO=p=>{const o={};for(const s of TYPES[p.type].set||[]){const v=p.o[s.k];if(v==null)continue;if(s.o){if(s.o.some(x=>x[0]===String(v)))o[s.k]=String(v)}else if(isFinite(v))o[s.k]=Math.max(s.min,Math.min(s.max,+v))}return o};
new ResizeObserver(()=>{if(doc){if(!userCam)fit();paneKey='';draw()}}).observe($('benchBox'));

/* 도면 기호로 나타나지 않는 부품(전선이 지나가기만 하는 것과 계측기)이 어느 선에 있는지 글로 적는다 */
const dgt=s=>!s||s>=1?0:s>=.1?1:2;
function besides(P,nets,svg){const at={};for(const n in nets)for(const t of nets[n])at[t]=n;const L=[];
  for(const p of P){const t=typ(p);if(svg.includes(`data-p="${p.id}"`)||t.poles&&opt(p,'src')!=='off'||p.type==='tb')continue;const o=[];
    for(const c of ctOf(p))if(c.k==='link'||c.k==='wire'){const a=at[p.id+'.'+c.a],b=at[p.id+'.'+c.b];if(a&&b)o.push(`${wn(a)} → ${wn(b)}`)}
    if(t.meter&&!o.length&&t.loads){const[a,b]=t.loads(p,{})[0].map(x=>at[p.id+'.'+x]);if(a&&b)o.push(`${wn(a)}과 ${wn(b)} 사이`)}
    if(o.length)L.push(`<li><b>${esc(pName(p.id))}</b><span>${o.map(esc).join(', ')}</span></li>`)}
  return L.length?`<div class="cap">함께 물린 부품</div><ul class="rows">${L.join('')}</ul>`:''}

/* ---------- PC: 메뉴, 왼쪽 목록, 상태줄, 단축키 ---------- */
/* 지금 열린 기계 화면: 터보냉동기 또는 흡수식 */
function MC(){return Turbo.on||S.view==='tb'?Turbo:Chiller}
const desk=window.desk,drop=$('drop');
const fileDoc=()=>({app:'seqsim',v:1,name:les?les.name:S.fname||'자유 작업대',parts:doc.parts,wires:doc.wires,board:doc.board});
function loadDoc(o,name){const ok=o&&Array.isArray(o.parts)&&Array.isArray(o.wires)&&o.parts.every(p=>TYPES[p.type]&&/^[A-Za-z0-9가-힣_-]{1,8}$/.test(p.id)&&isFinite(p.x)&&isFinite(p.y));if(!ok)return false;
  S.free=valid({parts:o.parts.map(p=>({id:p.id,type:p.type,x:+p.x,y:+p.y,...(p.o?{o:cleanO(p)}:{}),...(LC[p.color]?{color:p.color}:{})})),wires:o.wires.map(w=>({a:String(w.a),b:String(w.b),...(CL[w.c]?{c:w.c}:{})})),...(o.board?{board:o.board}:{})});S.fname=name||'';open('free');return true}
let fpath='';
async function fSave(as){if(!desk)return $('saves').click();const n=fileDoc(),r=await desk.save({path:as||les?'':fpath,name:(n.name||'회로')+'.seq',kind:'seq',text:JSON.stringify(n,null,1)});if(r){if(!les){fpath=r.path;S.fname=r.name}say(`${r.name} 파일로 저장했어요.`);draw();save()}}
async function fOpen(){if(!desk)return $('saves').click();const r=await desk.open();if(!r)return;let ok=false;try{ok=loadDoc(JSON.parse(r.text),r.name)}catch{}if(ok){fpath=r.path;setView('seq');say(`${r.name}을 열었어요.`)}else say('이 프로그램에서 저장한 회로 파일이 아니에요.',1);draw()}
const fNew=()=>{const go=()=>{S.free={parts:[{id:'CB',type:'cb',x:40,y:40}],wires:[],board:{x:0,y:0,w:isPC()?880:480,h:isPC()?640:560}};S.fname='';fpath='';open('free');S.lt='part';sideList()};if(S.free?.wires?.length)modal('<h2>새 회로를 시작할까요?</h2><p>자유 작업대의 지금 회로가 지워집니다. 남기려면 먼저 저장하세요.</p><button type="button" class="big" style="width:100%;margin-bottom:8px" data-y>새로 시작</button>',e=>{if(e.target.closest('[data-y]')){dlg.close();go()}});else go()};
const toFree=()=>{S.free=clone(doc);S.fname='';fpath='';open('free');say('자유 작업대로 복사했어요. 부품과 배선을 마음대로 바꿀 수 있습니다.');draw()};
const LIGHT=':root{--paper:#fff;--ink:#17191a;--dim:#5c5b52;--line:#c4c0ae;--soft:#f4f2ea;--go:#17191a;--hot:#d11f1f;--neu:#17191a;--on:#fff}body{font-family:"IBM Plex Sans KR","Malgun Gothic",sans-serif;color:#17191a;margin:0}h1{font-size:20px;margin:0 0 2px}h2,h3{font-size:15px;margin:18px 0 6px}svg{max-width:100%;height:auto}svg text{fill:#17191a;font-size:13px;font-weight:500}svg .n{font-size:12px;fill:#5c5b52}p{font-size:12px;margin:0 0 6px}table{border-collapse:collapse;width:100%;font-size:12px}tr,svg{break-inside:avoid}h2,h3{break-after:avoid}td,th{border-bottom:1px solid #ccc;padding:4px 6px;text-align:left;vertical-align:top}';
async function fPdf(){let title,body,css=LIGHT;
  if(MC().on){const c=MC().sheet();title=c.unit+' - '+c.name;body=c.html;css+=c.css}
  else{const was=run;if(was)stop();const fx={col:()=>['#17191a',1.8],main:()=>['#17191a',2.6],lit:()=>false,shut:()=>false,st:()=>({})},L=ladder(doc.parts,nets,fx),m=mainDiagram(doc.parts,nets,fx),N=Object.entries(nets).sort((a,b)=>(a[0][0]==='N')-(b[0][0]==='N'));title=fileDoc().name.replace(/\.seq$/,'');
    body=(m?`<h2>주회로 (동력)</h2><svg viewBox="0 0 ${m.w} ${m.h}" width="${m.w}">${m.svg}</svg>`:'')+(L.svg?`<h2>보조회로 (조작)</h2><svg viewBox="0 0 ${L.w} ${L.h}" width="${L.w}">${L.svg}</svg>`:'')+`<h2>결선표</h2><table><tr><th>선번호</th><th>단자</th></tr>${N.map(([n,t])=>`<tr><td>${wn(n)}</td><td>${t.map(x=>esc(tName(x))).join(', ')}</td></tr>`).join('')}</table><h2>부품</h2><table>${doc.parts.map(p=>`<tr><td>${esc(p.id)}</td><td>${typ(p).name}</td></tr>`).join('')}</table>`;draw()}
  const r=await desk.pdf({name:title+'.pdf',html:`<!DOCTYPE html><html lang="ko"><meta charset="utf-8"><style>${css}</style><body><h1>${esc(title)}</h1><p>${new Date().toLocaleDateString('ko-KR')}</p>${body}</body></html>`});if(r&&!MC().on){say(`${r.name} 파일로 저장했어요.`);draw()}}
async function fPng(){hideHov();await new Promise(r=>setTimeout(r,160));const b=(MC().on?$('cScroll'):$('benchBox')).getBoundingClientRect();await desk.shot({name:(MC().on?MC().title:fileDoc().name)+'.png',rect:{x:Math.round(b.left),y:Math.round(b.top),width:Math.round(b.width),height:Math.round(b.height)}})}
const FZS=[[.88,'작게'],[1,'보통'],[1.15,'크게'],[1.3,'더 크게'],[1.5,'가장 크게']];
const applyFz=()=>{S.fz=Math.max(.8,Math.min(1.6,+S.fz||1));FZ=S.fz;document.documentElement.style.setProperty('--fz',S.fz);paneKey='';listK='';MC().fz()};
const setFz=v=>{S.fz=Math.round(v*100)/100;applyFz();if(!MC().on){requestAnimationFrame(()=>{if(!userCam)fit();draw()})}save()};
function viewSet(){const sg=(id,L,v)=>`<div class="sgo" role="group">${L.map(([a,b,s])=>`<button type="button" data-vs="${id}" data-v="${a}" aria-pressed="${String(a)===String(v)}"${s?` style="${s}"`:''}>${b}</button>`).join('')}</div>`;
  modal(`<h2>화면 설정</h2><h3>글자 크기</h3><div class="fzr"><button type="button" data-vs="fzd" data-v="-0.05" aria-label="글자 줄이기" style="font-size:15px">가</button><b>${Math.round(S.fz*100)}%</b><button type="button" data-vs="fzd" data-v="0.05" aria-label="글자 키우기" style="font-size:24px">가</button></div>${sg('fz',FZS,S.fz)}<h3>화면 색</h3>${sg('theme',[['','기기 설정'],['light','밝게'],['dark','어둡게']],S.theme)}<h3>부저 소리</h3>${sg('snd',[['true','켜기'],['false','끄기']],S.snd&&S.vol>0)}<div class="vol"><span>음량</span><input type="range" min="0" max="100" step="5" value="${S.vol}" data-vol aria-label="부저 음량"><output>${S.vol}%</output></div><div class="sgo" style="margin-top:8px"><button type="button" data-vs="try">소리 들어 보기</button></div>${MC().on?'':`<h3>부품 모습</h3>${sg('look',[['sym','기호 그림'],['real','실물 모습']],S.look)}<h3>작업 구역</h3><div class="sgo"><button type="button" data-vs="bd" data-v="80">넓히기</button><button type="button" data-vs="bd" data-v="0">부품에 맞추기</button></div><p style="margin-top:8px">작업대 테두리의 손잡이를 끌어도 됩니다.</p>`}<h3>업데이트</h3><div class="sgo"><button type="button" data-vs="upd">버전 ${self.SEQ_VER?.version||'?'}, 새 버전 확인</button></div>`,
    e=>{const b=e.target.closest('[data-vs]')?.dataset;if(!b)return;if(b.vs==='upd')return Upd.open();if(b.vs==='try'){if(!S.vol)S.vol=40;trySnd=performance.now()+900;sndTick();return}if(b.vs==='snd')setSnd(b.v==='true');if(b.vs==='fz')setFz(+b.v);else if(b.vs==='fzd')setFz(Math.max(.8,Math.min(1.6,S.fz+ +b.v)));else if(b.vs==='theme'){S.theme=b.v;theme();save()}else if(b.vs==='look')setLook(b.v);else if(b.vs==='bd'){if(run)stop();growBoard(+b.v)}viewSet()});
  const v=$('dbody').querySelector('[data-vol]');v.oninput=()=>{S.vol=+v.value;if(S.vol)S.snd=true;v.nextElementSibling.textContent=S.vol+'%';trySnd=performance.now()+500;sndTick()};v.onchange=()=>{save();viewSet()}}
$('cfg').onclick=viewSet;
/* 부저 소리: 전기가 들어온 부저나 냉동기 알람이 있으면 울린다 */
let trySnd=0;
const buzNow=()=>Chiller.buz?'ch':Turbo.buz?'tb':!MC().on&&run&&doc?.parts.some(p=>typ(p).snd&&active(p))?'seq':'';
function sndTick(){const k=buzNow();Snd.set(performance.now()<trySnd?'seq':S.snd?k:'',S.vol);$('snd').classList.toggle('rg',!!k&&S.snd&&S.vol>0);$('snd').setAttribute('aria-pressed',S.snd&&S.vol>0)}
const setSnd=v=>{S.snd=v;if(v&&!S.vol)S.vol=40;if(!v)trySnd=0;sndTick();save()};
$('snd').onclick=()=>setSnd(!(S.snd&&S.vol>0));setInterval(sndTick,50);document.addEventListener('visibilitychange',sndTick);
$('wf').onclick=e=>{const v=e.target.closest('[data-w]')?.dataset.w;if(v)setWf(v)};
const theme=()=>{if(S.theme)document.documentElement.dataset.theme=S.theme;else if(desk)delete document.documentElement.dataset.theme};
const dark=()=>S.theme?S.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;
const tabTo=i=>{S.tab=TABS[i][0];S.shut=false;paneKey='';draw();save()};
const tbTab=t=>{setView('tb');Turbo.tab(t)};
const chTab=t=>{setView(S.chu==='u4'?'ch4':'ch');MC().tab(t)};
const selPart=()=>sel?.part||SH?.id;
const dupSel=()=>{const p=part(selPart());if(p&&isFree()&&!run){const n=addPart(p.type,clone(p.o||{}),p.color);if(SH)info(n);sel={part:n};draw()}};
const delSel=()=>{if(run)return;if(!sel&&SH&&isFree())sel={part:SH.id};removeSel()};
const HELP=[['단자 → 단자','두 단자를 차례로 누르거나 끌어서 전선을 잇습니다'],['부품 끌기','왼쪽 목록에서 작업대로 끌어 놓거나, 놓인 부품을 옮깁니다'],['오른쪽 단추','부품, 단자, 전선의 메뉴가 나옵니다'],['휠 / 가운데 단추 끌기','확대와 축소 / 화면 이동'],['F5','전원 넣기, 끄기 (흡수식에서는 운전, 정지)'],['F7','회로 점검'],['T / I','테스터 / 설명 보기'],['E','배선 확인 켜고 끄기: 부품을 눌러도 움직이지 않고 그 부품의 전선만 보입니다'],['R','실물 모습과 기호 그림 번갈아 보기'],['Ctrl+Z / Ctrl+Y','되돌리기 / 다시 실행'],['Ctrl+D / Delete','복제 / 삭제'],['Ctrl+S / Ctrl+O / Ctrl+N','저장 / 열기 / 새 회로'],['0 / + / −','전체 보기 / 확대 / 축소'],['W','배선 확인에서 나머지 전선을 회색으로, 숨김으로'],['Ctrl++ / Ctrl+−','글자 크게 / 작게'],['Alt+1 ~ 6','도면, 동작 설명, 타임차트, 상태, 동작 기록, 결선표'],['F2 / F3 / F4','시퀀스 배선 / 흡수식 1,2호기 / 흡수식 4호기'],['Esc','취소, 닫기']];
const help=()=>modal(`<h2>단축키와 마우스</h2><ul>${HELP.map(([a,b])=>`<li style="display:flex;gap:12px"><b style="width:170px;flex:none">${a}</b><span>${b}</span></li>`).join('')}</ul>`);
const MENU=[['파일',()=>[['새 회로',fNew,'Ctrl+N'],[desk?'열기...':'내 회로에서 열기',fOpen,'Ctrl+O'],[desk?'저장':'내 회로에 저장',()=>fSave(),'Ctrl+S'],...(desk?[['다른 이름으로 저장...',()=>fSave(1),'Ctrl+Shift+S'],0,[MC().on?'지금 탭을 PDF로 저장...':'도면을 PDF로 저장...',fPdf,'Ctrl+P'],[MC().on?'계통도를 그림으로 저장...':'작업대를 그림으로 저장...',fPng]]:[]),0,['내 회로 보관함',()=>$('saves').click()]]],
['편집',()=>[['되돌리기',()=>$('undo').click(),'Ctrl+Z',run||!hist.length],['다시 실행',doRedo,'Ctrl+Y',run||!redo.length],0,['복제',dupSel,'Ctrl+D',!isFree()||run||!selPart()],['삭제',delSel,'Delete',run||!(sel||SH&&isFree())],['전선 모두 지우기',()=>wipeWires(),'',run||!doc.wires.length],['부품까지 모두 지우기',()=>wipeAll(),'',!isFree()||run||!doc.parts.length],0,['이 회로를 자유 작업대로 복사',toFree,'',isFree()],0,['작업 구역 넓히기',()=>growBoard(80),'',run],['작업 구역을 부품에 맞추기',()=>growBoard(0),'',run]],1],
['보기',()=>[[isReal()?'기호 그림으로 보기':'실물 모습으로 보기',()=>setLook(isReal()?'sym':'real'),'R'],0,...TABS.map((t,i)=>[t[1],()=>tabTo(i),'Alt+'+(i+1),MC().on]),0,['전체 보기',()=>$('fit').click(),'0',MC().on],['확대',()=>mid(1.3),'+',MC().on],['축소',()=>mid(1/1.3),'−',MC().on],0,['배선 작업 (전원 끔)',()=>setMode('wire'),'',MC().on],['작동 시험 (전원 켬)',()=>setMode('run'),'',MC().on],['배선 확인 (부품 골라 보기)',()=>setMode('trace'),'E',MC().on],0,['배선 확인: 나머지 회색',()=>setWf('all'),'W',MC().on],['배선 확인: 나머지 숨김',()=>setWf('part'),'W',MC().on],['배선 확인: 같은 선번호까지',()=>setWf('net'),'',MC().on],0,['글자 크게',()=>setFz(Math.min(1.6,S.fz+.1)),'Ctrl++'],['글자 작게',()=>setFz(Math.max(.8,S.fz-.1)),'Ctrl+−'],['화면 설정...',viewSet],[dark()?'밝은 화면':'어두운 화면',()=>{S.theme=dark()?'light':'dark';theme();save()}]]],
['운전',()=>[[run?'전원 끄기':'전원 넣기',()=>$('run').click(),'F5'],['테스터',()=>$('tester').click(),'T'],['회로 점검',()=>$('check').click(),'F7'],0,[S.snd&&S.vol>0?'부저 소리 끄기':'부저 소리 켜기',()=>setSnd(!(S.snd&&S.vol>0))],0,['1배속',()=>{S.speed=1;save()}],['4배속',()=>{S.speed=4;save()}]],1],
['냉동기',()=>[['흡수식 1,2호기 화면',()=>setView('ch'),'F3'],['흡수식 4호기 화면',()=>setView('ch4'),'F4'],['터보냉동기 화면',()=>setView('tb'),'F6'],0,...(S.view==='tb'?[['운전 순서와 계통도',()=>tbTab('op')],['조작판넬',()=>tbTab('pan')],['시퀀스 회로',()=>tbTab('cir')],['펌프 조작',()=>tbTab('kil')],['이상·경보',()=>tbTab('flt')],['작업 순서',()=>tbTab('proc')],['입출력',()=>tbTab('io')],['한글 안내서',()=>tbTab('man')],['기준값',()=>tbTab('ref')]]:[['운전 순서와 계통도',()=>chTab('op')],['조작판넬',()=>chTab('pan')],['제어회로',()=>chTab('cir')],['건물 부하',()=>chTab('bld')],['펌프 조작',()=>chTab('kil')],['이상·경보',()=>chTab('flt')],['작업 순서',()=>chTab('proc')],['입출력, 선번호 찾기',()=>chTab('io')],['기준값',()=>chTab('ref')],...(desk?[0,['매뉴얼 원문 열기',()=>desk.page(1,S.chu||'u12')],['매뉴얼 파일 다시 고르기...',()=>desk.page(0,S.chu||'u12')]]:[])])]],
['도움말',()=>[['단축키와 마우스',help,'F1'],['업데이트 확인...',()=>Upd.open()],['이 프로그램에 대해',()=>modal(`<h2>시퀀스 배선 시험판</h2><p>버전 ${self.SEQ_VER?.version||'?'}${desk?'':' (웹)'}. 회로 계산은 이 기기 안에서만 하고 밖으로 보내는 자료는 없습니다.</p><p>냉동기 화면은 학습용입니다. 1,2호기는 World E&C WDA Series 매뉴얼(Ver. 2.0)을, 4호기는 LG전자 사용자 매뉴얼(MFL68929001)과 제어 도면(EAX69748334 Rev 04)을 정리했습니다. 터보냉동기는 LG전자 RCWFH 시리즈 영문 매뉴얼을 정리했습니다. 능력과 유량은 현장 명판 값입니다. 실제 설비를 만질 때는 매뉴얼 원문과 현장 도면을 먼저 확인하세요.</p>`)]]]];
$('menu').innerHTML=MENU.map((m,i)=>`<button type="button" role="menuitem" aria-haspopup="true" aria-expanded="false" data-i="${i}">${m[0]}</button>`).join('');
let dropF=[],dropI=-1;
function showDrop(items,x,y,i=-1){dropF=[];let o='';for(const it of items){if(!it){o+='<hr>';continue}if(it.h){o+=it.h;continue}dropF.push(it[1]);o+=`<button type="button" role="menuitem" data-d="${dropF.length-1}"${it[3]?' disabled':''}><span>${it[0]}</span>${it[2]?`<kbd>${it[2]}</kbd>`:''}</button>`}
  drop.innerHTML=o;drop.classList.add('on');drop.style.left=Math.max(4,Math.min(x,innerWidth-drop.offsetWidth-6))+'px';drop.style.top=Math.max(4,Math.min(y,innerHeight-drop.offsetHeight-6))+'px';dropI=i;for(const b of $('menu').children)b.setAttribute('aria-expanded',+b.dataset.i===i)}
const hideDrop=()=>{if(!drop.classList.contains('on'))return;drop.classList.remove('on');dropI=-1;for(const b of $('menu').children)b.setAttribute('aria-expanded',false)};
const openMenu=b=>{const r=b.getBoundingClientRect(),i=+b.dataset.i;let it=MENU[i][1]();if(MENU[i][2]&&MC().on)it=it.map(x=>x&&[x[0],x[1],x[2],true]);showDrop(it,r.left,r.bottom+3,i)};
$('menu').onclick=e=>{const b=e.target.closest('button');if(b){if(dropI===+b.dataset.i)hideDrop();else openMenu(b)}};
$('menu').addEventListener('pointerover',e=>{const b=e.target.closest('button');if(b&&dropI>=0&&dropI!==+b.dataset.i)openMenu(b)});
drop.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.c!=null){const w=doc.wires[+b.dataset.w];push();if(b.dataset.c)w.c=b.dataset.c;else delete w.c;hideDrop();draw();return save()}const f=dropF[+b.dataset.d];hideDrop();f?.()};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#drop,#menu'))hideDrop()},true);addEventListener('blur',hideDrop);
function ctx(e){const q=loc(e),t=trace?null:hitTerm(q),p=t?null:hitPart(q),w=t||p?null:hitWire(q);hideHov();
  if(trace){const n=p?{id:p.id}:w!=null?{net:numOf(doc.wires[w].a)}:null;return showDrop([...(n?[['이 배선만 색으로, 나머지는 회색',()=>setWf('all',n)],['이 배선만 보기 (나머지 숨김)',()=>setWf('part',n)],['같은 선번호까지 보기',()=>setWf('net',n)],0]:[]),['고르기 취소',unfocus,'',!pick],['전체 보기',()=>$('fit').click(),'0']],e.clientX,e.clientY)}
  if(t){const[i,n]=t.split('.');return showDrop([[`${esc(tName(t))} 설명`,()=>info(i,n)],['여기서 배선 시작',()=>{pend=t;draw()},'',run]],e.clientX,e.clientY)}
  if(p){sel=isFree()&&!run?{part:p.id}:null;draw();return showDrop([['설명과 설정',()=>info(p.id)],['이 부품 배선 확인',()=>setTrace(true,{id:p.id}),'E'],['이름 바꾸기',()=>{shT='set';info(p.id);$('shName')?.focus();$('shName')?.select()},'',!isFree()||run],['동작 이름 붙이기 (정지, 기동 등)',()=>{shT='set';info(p.id);$('shNm')?.focus();$('shNm')?.select()},'',!isFree()||run],['복제',()=>{sel={part:p.id};dupSel()},'Ctrl+D',!isFree()||run],['삭제',()=>{sel={part:p.id};removeSel()},'Delete',!isFree()||run]],e.clientX,e.clientY)}
  if(w!=null){sel=run?null:{wire:w};draw();return showDrop([['전선 정보',()=>wireInfo(w)],['이 선번호 배선 확인',()=>setTrace(true,{net:numOf(doc.wires[w].a)}),'E'],['삭제',()=>{sel={wire:w};removeSel()},'Delete',run],...(run?[]:[{h:`<h4>전선 색</h4><div class="sw"><button type="button" data-w="${w}" data-c="" title="자동" aria-label="자동">A</button>${Object.entries(CL).map(([k,c])=>`<button type="button" data-w="${w}" data-c="${k}" title="${c[1]}" aria-label="${c[1]}" style="background:${c[0]}"></button>`).join('')}</div>`}])],e.clientX,e.clientY)}
  showDrop([['전체 보기',()=>$('fit').click(),'0'],['작업 구역 넓히기',()=>growBoard(80),'',run],['작업 구역을 부품에 맞추기',()=>growBoard(0),'',run],['전선 모두 지우기',()=>wipeWires(),'',run||!doc.wires.length],['부품까지 모두 지우기',()=>wipeAll(),'',!isFree()||run||!doc.parts.length],['회로 점검',()=>$('check').click(),'F7']],e.clientX,e.clientY)}
/* 마우스를 올리면 이름, 선번호, 전압 */
let hovT=0,hovK='';
function hideHov(){clearTimeout(hovT);if(hovK&&!tipOn)tip.hidden=true;hovK=''}
svg.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||e.buttons||!isPC())return;const q=loc(e),t=hitTerm(q),p=t?null:hitPart(q),w=t||p?null:hitWire(q),k=t||(p?'#'+p.id:w!=null?'w'+w:'');
  svg.style.cursor=t&&!trace?'crosshair':p?(trace?'pointer':run?(typ(p).poles||typ(p).mom||typ(p).latch?'pointer':'default'):'move'):w!=null?'pointer':'default';
  if(k===hovK)return;hideHov();hovK=k;if(!k){$('stMsg').textContent='';return}
  const volt=x=>{const v=run&&R&&!R.short?R.v(x):null;return run?(v?`, ${Math.round(Math.hypot(v[0],v[1]))}V`:', 전압 없음'):''};let a,b;
  if(t){const[i,n]=t.split('.'),d=deg(doc,t);a=tName(t);b=`${typ(part(i)).tr?.[n]||'위아래가 이어진 극'}. ${d?wn(numOf(t)):'전선 없음'}${d?volt(t):''}`}
  else if(p){a=pName(p.id);b=typ(p).name+(trace?'. 누르면 이 부품의 전선만':run?'':'. 누르면 설명과 설정')}else{const W=doc.wires[w];a=wn(numOf(W.a));b=`${tName(W.a)} ↔ ${tName(W.b)}${volt(W.a)}`}
  $('stMsg').textContent=a+'  '+b;const x=e.clientX,y=e.clientY;hovT=setTimeout(()=>{tip.innerHTML=`<b>${esc(a)}</b>${esc(b)}`;tip.hidden=false;const h=tip.offsetHeight;tip.style.left=Math.max(8,Math.min(x+14,innerWidth-tip.offsetWidth-8))+'px';tip.style.top=(y+20+h>innerHeight?y-h-12:y+18)+'px'},420)});
svg.addEventListener('pointerleave',hideHov);
let hovB=0;document.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;clearTimeout(hovB);const b=e.target.closest('[data-tip]');if(b)hovB=setTimeout(()=>{showTip(b);b.addEventListener('pointerleave',()=>{tip.hidden=true;tipOn=false},{once:true})},650)});
document.addEventListener('pointerdown',()=>clearTimeout(hovB));
/* 왼쪽 목록 */
let pq='',lq='';
function sideList(){if(!isPC())return;const B=$('lBody');for(const b of $('lTabs').children)b.setAttribute('aria-selected',b.dataset.g===S.lt);let o='';if(sideList.k!==S.lt+S.les)openGroup();
  if(S.lt==='les'){o=foldBar('l',lq)+lesGroups(lq,l=>{const d=S.done[l.id],w=S.docs[l.id]?.wires?.length||0;return`<button type="button" data-l="${l.id}" aria-current="${S.les===l.id}"><span>${l.no}. ${l.name}</span><i>${d?d.g:w?`${w}/${total(l)}`:''}</i></button>`});
    o+=`<h3>직접 만들기</h3><button type="button" data-l="free" aria-current="${isFree()}"><span>자유 작업대</span></button>${S.slots.length?`<h3>내 회로</h3>${S.slots.map((s,i)=>`<button type="button" data-s="${i}"><span>${esc(s.n)}</span></button>`).join('')}`:''}`}
  else if(!isFree())o='<p>연습 회로의 부품은 정해져 있습니다. 자유 작업대에서는 부품을 마음대로 놓을 수 있어요.</p><button type="button" class="big" data-x="copy">이 회로를 복사해 고치기</button><button type="button" class="big" data-x="free">자유 작업대 열기</button>';
  else o=foldBar('p',pq)+partGroups(pq);
  const y=B.scrollTop,sk=S.lt+S.les;B.innerHTML=o;B.scrollTop=y;if(sideList.k!==sk){sideList.k=sk;B.querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'})}}
$('lTabs').onclick=e=>{const g=e.target.dataset?.g;if(g){S.lt=g;sideList();save()}};
$('lBody').oninput=e=>{const k=e.target.dataset.q;if(k&&!e.isComposing)srch(e.target)};
const srch=t=>{const i=t.selectionStart;if(t.dataset.q==='l')lq=t.value;else pq=t.value;sideList();const n=$('lBody').querySelector('.fq');n.focus();n.setSelectionRange(i,i)};$('lBody').addEventListener('compositionend',e=>{if(e.target.dataset.q)srch(e.target)});
let pd=null;
$('lBody').onclick=e=>{if(foldHit(e,sideList))return;const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.l){open(d.l);if(les&&!doc.wires.length){say(les.tip);draw()}}else if(d.s!=null){S.free=clone(S.slots[+d.s].d);S.fname=S.slots[+d.s].n;fpath='';open('free')}else if(d.x)d.x==='copy'?toFree():open('free');else if(d.t&&!pd?.moved)addPart(d.t,0,d.c);document.activeElement?.blur?.()};
$('lBody').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-t]');pd=null;if(b&&e.button===0)pd={b,x:e.clientX,y:e.clientY}});
addEventListener('pointermove',e=>{if(!pd||!e.buttons)return;if(!pd.moved&&Math.hypot(e.clientX-pd.x,e.clientY-pd.y)>7){pd.moved=true;clearTimeout(tipT);clearTimeout(hovB);tip.hidden=true;tipOn=false;$('ghost').innerHTML=icon(pd.b.dataset.t,pd.b.dataset.c?{color:pd.b.dataset.c}:0);$('ghost').classList.add('on')}if(pd.moved){$('ghost').style.left=e.clientX-42+'px';$('ghost').style.top=e.clientY-42+'px'}});
addEventListener('pointerup',e=>{if(!pd?.moved)return;const d=pd.b.dataset;$('ghost').classList.remove('on');const b=svg.getBoundingClientRect();if(e.clientX>b.left&&e.clientX<b.right&&e.clientY>b.top&&e.clientY<b.bottom){userCam=true;addPart(d.t,0,d.c,loc(e))}setTimeout(()=>pd=null,30)});
/* 오른쪽 화면 폭 */
const setSide=()=>{if(S.side)$('app').style.setProperty('--side',S.side+'%'),document.documentElement.style.setProperty('--side',S.side+'%')};
$('split').addEventListener('pointerdown',e=>{e.preventDefault();$('split').setPointerCapture(e.pointerId);$('split').classList.add('on')});
$('split').addEventListener('pointermove',e=>{if(!$('split').classList.contains('on'))return;S.side=+Math.max(26,Math.min(64,(innerWidth-e.clientX)/innerWidth*100)).toFixed(1);setSide();dispatchEvent(new Event('resize'))});
$('split').addEventListener('pointerup',()=>{$('split').classList.remove('on');save()});$('split').addEventListener('dblclick',()=>{S.side=38;setSide();save();dispatchEvent(new Event('resize'))});
let listK='',statK='';
function pcDraw(){if(!isPC())return;const k=[S.lt,S.les,S.slots.length,S.lt==='les'?JSON.stringify(S.done)+doc.wires.length:''].join('|');if(k!==listK){listK=k;sideList()}const n=`부품 ${doc.parts.length}  전선 ${doc.wires.length}${les?'/'+total(les):''}|${Math.round(cam.k*100)}%${run?'  전원 '+clock.toFixed(0)+'초':''}`;if(n!==statK){statK=n;const[a,b]=n.split('|');$('stN').textContent=a;$('stZ').textContent=b}}
PCQ.addEventListener('change',()=>{listK='';closeSheet();if(doc)draw()});
addEventListener('keydown',e=>{const c=e.ctrlKey||e.metaKey,k=e.key.length===1?e.key.toLowerCase():e.key,inp=e.target.matches?.('input:not([type=range]),textarea');
  const hit=f=>{e.preventDefault();hideDrop();f()};
  if(k==='Escape'){if(drop.classList.contains('on'))return hideDrop();if(dlg.open)return;if(MC().on)return MC().key('esc');if(trace)return setTrace(false);pend=sel=rub=null;inspect=false;if(tester){tester=false;probe=null}if(demo)return demoEnd();if(SH&&e.target.dataset?.n)e.target.value=opt(part(SH.id),e.target.dataset.n);closeSheet();return draw()}
  if(k==='F1')return hit(help);if(k==='F2')return hit(()=>setView('seq'));if(k==='F3')return hit(()=>setView('ch'));if(k==='F4'&&!e.altKey)return hit(()=>setView('ch4'));if(k==='F6')return hit(()=>setView('tb'));
  if(dlg.open)return;
  if(c&&k==='s')return hit(()=>fSave(e.shiftKey));if(c&&k==='o')return hit(fOpen);if(c&&k==='n')return hit(fNew);if(c&&k==='p'&&desk)return hit(fPdf);
  if(k==='F5')return hit(()=>MC().on?MC().key('run'):$('run').click());
  if(c&&(k==='+'||k==='='||k==='-'))return hit(()=>setFz(Math.max(.8,Math.min(1.6,S.fz+(k==='-'?-.1:.1)))));if(c&&k==='0')return hit(()=>setFz(1));
  if(inp||MC().on)return;
  if(c&&k==='z')return hit(()=>e.shiftKey?doRedo():$('undo').disabled||$('undo').click());if(c&&k==='y')return hit(doRedo);if(c&&k==='d')return hit(dupSel);
  if(e.altKey&&/^[1-6]$/.test(k))return hit(()=>tabTo(k-1));if(c||e.altKey)return;
  if(k==='F7')return hit(()=>$('check').click());if(k==='Delete'||k==='Backspace')return hit(delSel);
  if(k==='w')return hit(()=>setWf(trace&&S.wf==='all'?'part':'all'));if(k==='r')return hit(()=>setLook(isReal()?'sym':'real'));if(k==='t')return hit(()=>$('tester').click());if(k==='e')return hit(()=>trace?setTrace(false):setMode('trace'));if(k==='i')return hit(()=>$('info').click());if(k==='0')return hit(()=>{fit();draw()});if(k==='+'||k==='=')return hit(()=>mid(1.2));if(k==='-')return hit(()=>mid(1/1.2))});

function setView(v){S.view=v==='ch'||v==='ch4'||v==='tb'?v:'seq';if(S.view!=='seq'){if(v!=='tb')S.chu=v==='ch4'?'u4':'u12';if(demo)demoEnd();if(run){stop();note=null}inspect=tester=trace=false;pick=null;closeSheet();draw();if(v==='tb'){Chiller.close();Turbo.open()}else{Turbo.close();Chiller.open(S.chu)}}else{Chiller.close();Turbo.close();paneKey='';requestAnimationFrame(()=>{if(!userCam)fit();draw()})}
  $('vSeq').setAttribute('aria-pressed',S.view==='seq');$('vCh').setAttribute('aria-pressed',S.view==='ch');$('vCh4').setAttribute('aria-pressed',S.view==='ch4');$('vTb').setAttribute('aria-pressed',S.view==='tb');save()}
$('vSeq').onclick=()=>setView('seq');$('vCh').onclick=()=>setView('ch');$('vCh4').onclick=()=>setView('ch4');$('vTb').onclick=()=>setView('tb');
function boot(d){let s=d?.S;if(!s)try{s=JSON.parse(localStorage.getItem(KEY))}catch{}if(s?.docs)S={...S,...s};if(!TABS.some(t=>t[0]===S.tab))S.tab='draw';theme();applyFz();setSide();if(S.look==='real')for(const n of REALN){const i=new Image;i.src='real/'+n+'.webp'}open(S.les);setView(S.view)}
const hot=self.claude?.hot;hot?.snapshot?.(()=>({S}));if(hot?.ready)hot.ready(boot);else boot(hot?.data??{});
}
