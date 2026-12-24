/* ===== 터보냉동기 운전 모형 =====
   LG전자 2단 압축 터보냉동기 RCWFHBMBABB.AL1C (명판 400usRT, R134a, 6600V).
   순서, 타이머, 경보 값은 RCWFH 매뉴얼의 표준값이고, 온도와 압력이 오르내리는 빠르기는 이해를 돕기 위한 가정이다 */
const TB_NP={rt:400,kw:1406.8,pin:240,ir:26.9,ic:23,v:6600,chw:172.5,cw:285.3,dc:7,dw:5};
/* 타이머 표준값 (매뉴얼 50, 55쪽), 초 */
const TB_TM0={cwOn:5,cwOff:30,chOff:300,flow:2,oilOn:180,oilOff:300,oilChk:10,vcOn:120,vcOff:120,vOpen:30,s2m:20,anti:1800};
/* 이상 정지 값 (매뉴얼 19쪽), 압력은 kg/㎠ 게이지 */
const TB_LIM={cho:3,pe:1.95,pc:10,tm:90,td:70,tb:85,dp:.8,dpOk:1,toH:74,toL:30};
/* R134a 포화압력 (매뉴얼 78쪽 표에서 뽑은 점). 사이는 로그로 잇는다 */
const TB_SAT=[[-26.18,0],[-20,.3255],[-10,1.0176],[-5,1.4535],[0,1.9579],[5,2.5376],[10,3.1998],[15,3.9517],[20,4.806],[25,5.7555],[30,6.8231],[35,8.0124],[40,9.3318],[45,10.791],[50,12.4],[60,16.104],[70,20.536],[80,25.802]];
const tbP=t=>{const S=TB_SAT;t=Math.max(S[0][0],Math.min(80,t));let i=1;while(i<S.length-1&&S[i][0]<t)i++;const[a,p]=S[i-1],[b,q]=S[i],f=(1/(t+273.15)-1/(a+273.15))/(1/(b+273.15)-1/(a+273.15));return Math.exp(Math.log(p+1.0332)*(1-f)+Math.log(q+1.0332)*f)-1.0332};

const tbNew=()=>({phase:'stop',pt:0,t:0,mode:'loc',sv:7,load:.7,wb:26,cl:100,vmax:100,hgOn:true,dAuto:2,dStop:2,tm:{...TB_TM0},
  chi:24,cho:24,cwi:26,cwo:26,te:24,tc:25,pe:tbP(24),pc:tbP(25),pi:tbP(24.5),td:26,to:42,tb:30,tw:28,dp:0,u:0,us:0,vm:null,I:0,kw:0,q:0,qn:0,hg:0,fan:false,dif:0,
  out:{CHP:0,CWP:0,OP:0,HT:1,CR:0,M1:0,M2:0,FAN:0,HGV:0,VO:0,VC:0},inn:{},f:{},ft:{},flowCh:0,flowCw:0,ilC:0,ilW:0,oilT:0,last:-9e9,auto:false,alarm:null,at:0,warn:'',msg:'',buz:false,sg:[],sgN:0,sx:0,log:[],hist:[],n:0,rh:0,cfg:{},
  kill:{},force:{},prot:2,kl:'',km:'off',k0:null,dry:0});
const tbLog=(s,t,b)=>{s.log.unshift([s.t,t,b?1:0]);if(s.log.length>80)s.log.pop()};
const tbSet=(s,k,v,n)=>{v=v?1:0;if(s.out[k]===v)return;s.out[k]=v;if(n)tbLog(s,n+(v?' 켜짐':' 꺼짐'))};
const tbTo=(s,p)=>{s.phase=p;s.pt=0};
const TB_ON=['vdel','run'];           /* 압축기가 돌며 냉방하는 단계 */
const tbComp=s=>!!(s.out.M1&&!s.f.power);
/* 펌프 강제 정지(kill)와 강제 투입(force). 제어반 신호(out)와 실제로 도는 것(tbRun)이 달라진다.
   prot: 2 보호 신호 정상, 1 펌프 접점이 붙은 채 고장, 0 차압스위치와 유압 센서까지 고장 */
const TB_KO={chp:'CHP',cwp:'CWP',op:'OP',ct:'FAN'},TB_KN={chp:'냉수펌프',cwp:'냉각수펌프',op:'유압펌프',ct:'냉각탑 팬'};
const tbRun=(s,k)=>!!((s.out[TB_KO[k]]||s.force[k])&&!s.kill[k]);
function tbHand(s,k,v){const was=s.kill[k]?'off':s.force[k]?'on':'auto';if(v===was)return;delete s.kill[k];delete s.force[k];
  if(v==='auto')return tbLog(s,TB_KN[k]+' 자동으로 되돌림');
  s[v==='off'?'kill':'force'][k]=true;s.km=v;s.kl=k;s.dry=0;s.k0={run:tbComp(s),t:s.t,cho:s.cho,cwi:s.cwi,pe:s.pe,pc:s.pc,u:s.u,I:s.I,tb:s.tb,to:s.to};tbLog(s,TB_KN[k]+(v==='off'?' 강제 정지':' 강제 투입'),1)}

/* 디지털 입력 (매뉴얼 48쪽). 접점이 닫히면 1 */
function tbIn(s){const f=s.f,o=s.out;return{
  CHI:(s.ilC>=1||s.prot<2&&!!s.kill.chp&&!!o.CHP)&&!f.chp,CWI:(s.ilW>=1||s.prot<2&&!!s.kill.cwp&&!!o.CWP)&&!f.cwp,
  CHF:(s.flowCh>=1||s.prot<1&&!!s.kill.chp&&!!o.CHP)&&!f.chf,CWF:(s.flowCw>=1||s.prot<1&&!!s.kill.cwp&&!!o.CWP)&&!f.cwf,OPOL:f.opol,VCS:s.u<=1&&!f.vane,PWR:!f.power,M2:!!s.out.M2&&!f.d2m,STA:f.starter,PCS:s.pc>=TB_LIM.pc||f.condS,TES:f.evapS,BRG:false,WND:f.windS,REM:s.mode==='rem'}}

function tbStart(s){if(s.phase!=='stop')return s.phase==='idle'?'자동 대기 중입니다. 냉수 온도가 오르면 스스로 켜집니다.':'이미 운전 중입니다.';if(s.alarm)return'알람을 먼저 리셋하세요.';s.auto=false;s.warn='';tbLog(s,'운전 버튼 (1.5초 이상 누름)');tbTo(s,'chw');return''}
function tbStop(s){if(s.phase==='stop')return'이미 멈춰 있습니다.';if(['vclose','coast'].includes(s.phase)&&!s.auto)return'정지 순서가 진행 중입니다.';tbLog(s,'정지 버튼');s.auto=false;
  if(s.phase==='idle'||['chw','cw','oil','wait'].includes(s.phase)){s.warn='';return tbCoast(s,s.phase==='idle'),''}
  if(TB_ON.includes(s.phase)||s.phase==='cr')tbTo(s,'vclose');return''}
function tbCoast(s,quick){tbSet(s,'CR',0,'CR (투입 릴레이)');tbSet(s,'M1',0,'주 진공접촉기');tbSet(s,'M2',0,'2M (기동 완료)');s.oilT=0;tbTo(s,'coast');if(quick)s.pt=s.tm.cwOff}
function tbTrip(s,id){if(s.alarm)return;s.alarm=id;s.at=s.t;s.buz=true;s.warn='';s.auto=false;const F=TB_FAULT.find(f=>f.id===id);tbLog(s,'이상 정지: '+F.n,1);if(s.phase!=='stop'&&s.phase!=='coast')tbCoast(s)}
/* 원인이 남아 있으면 리셋되지 않는다 */
function tbBad(s,id){const L=TB_LIM,x=tbIn(s),f=s.f;const K=s.kill;return!!({chp:f.chp||K.chp,chf:f.chf||K.chp,cwp:f.cwp||K.cwp,cwf:f.cwf||K.cwp,opol:f.opol,oildp:f.oildp||K.op,oilhi:s.to>=L.toH||f.oilhi,start:f.start,d2m:f.d2m,starter:f.starter,power:f.power,volt:f.volt,condP:s.pc>=L.pc||f.condP,evapP:f.evapP,evapS:f.evapS,cho:s.cho<L.cho||f.cho,disT:s.td>=L.td||f.disT,wind:s.tw>=L.tm||f.wind,bear:s.tb>=L.tb||f.bear||K.op,surge:f.surge,sensor:f.sensor,comm:f.comm}[id])}
function tbReset(s){if(!s.alarm)return'';if(s.phase!=='stop')return'정지 순서가 끝난 뒤 리셋하세요.';if(tbBad(s,s.alarm))return'원인이 남아 있어 리셋되지 않습니다. 먼저 고치세요.';tbLog(s,'알람 리셋');s.alarm=null;s.buz=false;return''}
/* 이상을 만들거나 고친다 */
function tbFault(s,id){if(s.f[id]){delete s.f[id];tbLog(s,'고침: '+(TB_FAULT.find(f=>f.id===id)?.n||id));if(id===s.alarm||!Object.keys(s.f).length)s.warn=''}else{s.f[id]=true;s.ft[id]=s.t;tbLog(s,'이상 발생: '+(TB_FAULT.find(f=>f.id===id)?.n||id),1)}}
/* 정상 운전 상태로 바로 가기 */
function tbJump(s){const k=['sv','load','wb','cl','vmax','hgOn','dAuto','dStop','tm','mode','prot'],keep=Object.fromEntries(k.map(i=>[i,s[i]])),t=s.t;Object.assign(s,tbNew(),keep,{t});const L=Math.max(.15,Math.min(1.05,s.load));
  Object.assign(s,{cho:s.sv,chi:s.sv+7*L,cwi:s.wb+3+2*L,te:s.sv-2*L,ilC:1,ilW:1,flowCh:1,flowCw:1,dp:1.9,to:50,tb:58,tw:55,q:L,qn:L,last:t-1900,fan:true,n:1});s.cwi=Math.min(s.cwi,40-6.5*L);s.cwo=s.cwi+5*L;s.tc=s.cwo+1.5*L;s.td=s.tc+7;s.pe=tbP(s.te);s.pc=tbP(s.tc);s.u=s.us=s.sx=tbInvU(s,L);s.q=s.qn;s.kw=TB_NP.pin*(.17+.83*L*Math.max(.3,(s.tc-s.te)/33.5));s.I=s.kw/(Math.sqrt(3)*6.6*(.55+.363*Math.min(1,s.kw/240)));
  Object.assign(s.out,{CHP:1,CWP:1,OP:1,HT:0,CR:1,M1:1,M2:1});s.inn=tbIn(s);s.oilT=s.tm.oilOn;s.phase='run';s.pt=600;tbLog(s,'정상 운전 상태로 시작')}

/* 베인 개도(%)에서 낼 수 있는 능력 비율. 리프트가 크면 줄어든다 */
const tbCap=(s,u)=>Math.max(0,(.1+1.02*Math.pow(u/100,.75))*Math.max(.2,1-.022*((s.tc-s.te)-33.5)));
const tbInvU=(s,q)=>{let a=0,b=100;for(let i=0;i<24;i++){const m=(a+b)/2;tbCap(s,m)<q?a=m:b=m}return b};
const tbMv=(a,b,T,dt)=>a+(b-a)*(1-Math.exp(-dt/T));

function tbTick(s,dt){
  const f=s.f,o=s.out,T=s.tm,L=TB_LIM;s.t+=dt;s.pt+=dt;
  /* 펌프와 유량. 인터록은 1초, 차압스위치는 3초 뒤 붙는다 */
  s.ilC=tbRun(s,'chp')&&!f.chp?Math.min(1,s.ilC+dt):0;s.ilW=tbRun(s,'cwp')&&!f.cwp?Math.min(1,s.ilW+dt):0;
  const fl=(v,on)=>on?Math.min(1,v+dt/3):Math.max(0,v-dt/T.flow);s.flowCh=fl(s.flowCh,s.ilC>=1&&!f.chf);s.flowCw=fl(s.flowCw,s.ilW>=1&&!f.cwf);
  /* 유압 */
  const op=tbRun(s,'op')&&!f.opol&&!f.power0;s.dpA=tbMv(s.dpA??s.dp,op?(f.oildp?.62:1.9-.004*Math.max(0,s.to-50)):0,op?3:2,dt);if(!(s.kill.op&&s.prot<1))s.dp=s.dpA;/* 센서까지 고장이면 화면 값이 멎는다 */
  const dry=tbComp(s)&&s.dpA<.3;if(dry)s.dry+=dt;
  const x=s.inn=tbIn(s),flowOk=x.CHI&&x.CHF&&x.CWI&&x.CWF;

  /* ---------- 순서 제어 (매뉴얼 68~70쪽) ---------- */
  let w='';
  switch(s.phase){
  case'stop':break;
  case'chw':tbSet(s,'CHP',1,'냉수펌프');if(!x.CHI&&s.pt>3)w='냉수펌프 인터록 신호를 기다립니다.';else if(!x.CHF&&s.pt>6)w='냉수 유량 신호를 기다립니다.';if(x.CHI&&s.pt>=T.cwOn)tbTo(s,'cw');break;
  case'cw':tbSet(s,'CWP',1,'냉각수펌프');if(s.pt>=1&&x.CWI){tbSet(s,'OP',1,'유압펌프');s.oilT=0;tbTo(s,'oil')}else if(s.pt>4)w='냉각수펌프 인터록 신호를 기다립니다.';break;
  case'oil':{tbSet(s,'OP',1,'유압펌프');const dpOk=s.dp>=L.dpOk;
    if(!flowOk&&s.pt>5){s.oilT=0;w=!x.CHI?'냉수펌프 인터록 신호가 없습니다.':!x.CHF?'냉수 유량이 모자랍니다. 유량이 잡히면 오일 순환을 처음부터 다시 셉니다.':!x.CWI?'냉각수펌프 인터록 신호가 없습니다.':'냉각수 유량이 모자랍니다. 유량이 잡히면 오일 순환을 처음부터 다시 셉니다.'}
    else if(s.pt>T.oilChk&&!dpOk){tbTrip(s,'oildp');break}
    else s.oilT+=dt;
    if(s.oilT>=T.oilOn)tbTo(s,'wait');break}
  case'wait':{const c=tbReady(s);w=c.find(i=>!i[1])?.[2]||'';if(!flowOk){s.oilT=0;tbTo(s,'oil');break}if(!w){tbSet(s,'CR',1,'CR (투입 릴레이)');tbSet(s,'M1',1,'주 진공접촉기');s.last=s.t;s.n++;tbTo(s,'cr')}break}
  case'cr':if(!f.start&&s.pt>=8){tbSet(s,'M2',1,'2M (기동 완료)');s.inn.M2=!f.d2m;tbTo(s,'vdel')}else if(s.pt>=T.s2m)tbTrip(s,'start');break;
  case'vdel':if(s.pt>=T.vOpen)tbTo(s,'run');break;
  case'run':break;
  case'vclose':if(s.u<=10||x.VCS||s.pt>=T.vcOff)tbCoast(s);break;
  case'coast':if(s.pt>=T.cwOff)tbSet(s,'CWP',0,'냉각수펌프');if(s.pt>=T.oilOff)tbSet(s,'OP',0,'유압펌프');
    if(s.pt>=T.oilOff&&s.auto){tbTo(s,'idle');break}
    if(s.pt>=Math.max(T.chOff,T.oilOff)){tbSet(s,'CHP',0,'냉수펌프');s.auto=false;tbTo(s,'stop');s.warn=''}break;
  case'idle':if(s.cho>=s.sv+s.dAuto){tbLog(s,'냉수 온도가 올라 자동 운전');s.auto=false;tbTo(s,'chw')}break}
  const comp=tbComp(s),on=TB_ON.includes(s.phase);

  /* ---------- 베인 제어 ---------- */
  let lim='';
  if(on||s.phase==='cr'){const ip=s.I/TB_NP.ir*100;
    /* 예방 제어: 설정값의 95%에서 더 열지 않고, 97.5%에서 닫는다 (매뉴얼 54, 72쪽) */
    const hi=(v,m)=>v>=m*.975?2:v>=m*.95?1:0,lo=(v,m)=>v<=m*1.025?2:v<=m*1.05?1:0,G=[['응축 압력이 높아',hi(s.pc,L.pc)],['증발 압력이 낮아',lo(s.pe,L.pe)],['모터 권선 온도가 높아',hi(s.tw,L.tm)],['토출 온도가 높아',hi(s.td,L.td)],['베어링 온도가 높아',hi(s.tb,L.tb)],['냉수 온도가 낮아',s.sv>3.6?lo(s.cho,L.cho):0],['전류가 제한값에 닿아',ip>=s.cl*1.05?2:ip>=s.cl?1:0],['서징이 잡혀',s.sg.length>=4?2:s.sg.length?1:0],['전원 전압이 낮아',f.volt?2:0]].sort((a,b)=>b[1]-a[1])[0];
    if(s.phase==='run'){const e=s.cho-s.sv;s.sx=Math.max(-60,Math.min(100,s.sx+e/2*100*dt/200));let tg=e/2*100+s.sx;tg=Math.max(0,Math.min(s.vmax,tg));if(s.vm!=null)tg=Math.min(s.vmax,s.vm);
      let d=tg-s.us;const soft=.1*dt;/* 소프트 로딩: 10초에 1%씩 */d=Math.max(-.8*dt,Math.min(e>1.5?soft:.25*dt,d));if(G[1]===1&&d>0)d=0;if(G[1]===2)d=-.4*dt;s.us=Math.max(0,Math.min(100,s.us+d));if(s.vm==null&&(d===0||G[1]))s.sx=Math.min(s.sx,s.us+10);
      if(G[1])lim=G[1]===2?G[0]+' 베인을 닫습니다.':G[0]+' 베인을 더 열지 않습니다.'}else s.us=0}
  else s.us=Math.max(0,s.us-.85*dt);
  const u0=s.u;s.u=f.vane?Math.max(6,s.us):s.us;o.VO=s.u>u0+1e-4?1:0;o.VC=s.u<u0-1e-4?1:0;s.dif=Math.min(100,20+s.u*.9);
  s.hg=s.hgOn&&comp&&s.phase==='run'?Math.max(0,Math.min(100,(30-s.u)/30*100)):0;o.HGV=s.hg>1?1:0;

  /* ---------- 압축기 ---------- */
  const lift=s.tc-s.te,run2=comp&&s.phase!=='cr';let q=run2?tbCap(s,s.u):comp?.03:0;
  /* 서징: 베인이 닫힌 채 리프트가 크면 가스가 거꾸로 밀린다. 핫가스를 흘리면 여유가 생긴다 */
  const hmax=27+.3*s.u+.09*s.hg;let sur=run2&&s.phase==='run'&&(lift>hmax||f.surge);
  if(sur){s.sT=(s.sT||0)+dt;q*=.45;if(s.sT>=8){s.sT=0;s.sg.push(s.t);s.sgN++;if(s.sg.length===1)tbLog(s,'서징 감지',1)}}else s.sT=0;while(s.sg.length&&s.t-s.sg[0]>120)s.sg.shift();s.sur=sur;
  s.q=tbMv(s.q,q,run2?15:4,dt);s.qn=Math.max(0,s.q-.08*s.hg/100);
  const kw=run2?TB_NP.pin*(.17+.83*s.q*Math.max(.3,lift/33.5)):0;s.kw=tbMv(s.kw,kw,3,dt);
  const pf=.55+.363*Math.min(1,s.kw/240);let I=run2?s.kw/(Math.sqrt(3)*6.6*pf*(f.volt?.86:1)):0;if(sur)I*=1+.3*Math.sin(s.t*1.6);if(s.phase==='cr')I=TB_NP.ir*4*Math.max(.25,1-s.pt/9);s.I=s.phase==='cr'?I:tbMv(s.I,I,1.2,dt);if(!comp)s.I=0;

  /* ---------- 물과 냉매 ---------- */
  const F1=s.flowCh>=1,F2=s.flowCw>=1,am=26,ld=s.load*Math.max(0,Math.min(1.15,(am-s.cho)/(am-7)))*(f.chwLow?.02:1);
  if(F1){s.chi=tbMv(s.chi,s.cho+7*ld,150,dt);s.cho=f.cho&&comp?tbMv(s.cho,2,8,dt):tbMv(s.cho,s.chi-7*s.qn,18,dt)}else{s.chi=tbMv(s.chi,am,7000,dt);s.cho=comp?tbMv(s.cho,s.te+1,20,dt):tbMv(s.cho,am,7000,dt)}
  const ta=!F1?s.cho-14*s.q:s.cho-2*s.q-(f.leak?4.5*Math.max(.3,s.q):0);
  s.te=tbMv(s.te,comp?Math.max(-20,ta):s.cho,comp?25:240,dt);
  const h=(s.q*TB_NP.kw+s.kw)/1659;
  /* 냉각탑 팬은 냉각수 입구 30℃에서 돌고 26℃에서 멈춘다고 가정 */
  if(o.CWP){if(s.cwi>=30)s.fan=true;if(s.cwi<=26)s.fan=false;if(f.tower)s.fan=false}else s.fan=false;o.FAN=s.fan?1:0;const fn=tbRun(s,'ct')&&!f.tower;
  if(F2){s.cwi=tbMv(s.cwi,s.wb+(fn?3:f.tower||s.kill.ct?9:7)+2*h*(fn?1:2.2),fn?240:360,dt);s.cwo=tbMv(s.cwo,s.cwi+5*h,18,dt)}else{s.cwi=tbMv(s.cwi,am,7000,dt);s.cwo=comp?tbMv(s.cwo,s.tc,30,dt):tbMv(s.cwo,am,6000,dt)}
  const fo=(f.scale?5:0);s.tc=tbMv(s.tc,comp?(F2?s.cwo+1.5*h+fo*Math.max(.35,h):s.tc+16):Math.max(s.te+.5,F2?s.cwo:s.te+.5),comp?(F2?22:40):150,dt);
  /* 직접 만든 압력 이상은 예방 제어가 버티지 못할 만큼 빠르게 번진다 */
  const jump=k=>f[k]&&comp?Math.min(6,(s.t-s.ft[k])/10):0,pe=Math.max(0,tbP(s.te)-jump('evapP')),pc=tbP(s.tc)+(f.air?1.1:0)+jump('condP');s.pe=tbMv(s.pe,pe,4,dt);s.pc=tbMv(s.pc,pc,4,dt);s.pi=Math.sqrt((s.pe+1.033)*(s.pc+1.033))-1.033;
  /* 모터와 오일은 응축기 냉매액이 압력차로 흘러 식힌다 */
  const cool=Math.max(0,Math.min(1,(s.pc-s.pe)/2.5))*(f.drier?.35:1),ir=s.I/TB_NP.ir;
  s.td=tbMv(s.td,comp?s.tc+6+3*(1-s.q)+(f.disT?32:0)+(sur?14:0):s.tc,comp?60:400,dt);
  s.tw=tbMv(s.tw,comp?s.te+20+34*ir*ir*Math.max(.8,1)/Math.max(.25,cool)*(s.phase==='cr'?.3:1)+8+(f.wind?48:0):Math.max(30,s.te),comp?240:900,dt);
  s.tb=tbMv(s.tb,comp?s.to+9+3*s.q+(f.bear?34:0)+(dry?90:0):s.to-6,dry?60:comp?180:600,dt);
  if(!f.htr){if(s.to<=40)o.HT=1;if(s.to>=45||o.CR)o.HT=0}else o.HT=0;if(f.oilhi)o.HT=1;
  s.to=tbMv(s.to,comp?52+6*(1-cool)+(f.oilhi?32:0):o.HT?60:am,comp?300:f.oillo?500:o.HT?2400:9000,dt);if(f.oillo&&s.to>28)s.to=tbMv(s.to,24,120,dt);
  if(comp)s.rh+=dt/3600;

  /* ---------- 이상 판정 (매뉴얼 19, 71, 73쪽) ---------- */
  if(s.phase!=='stop'&&!s.alarm){const live=['cr','vdel','run','vclose'].includes(s.phase);
    if(f.opol&&o.OP)tbTrip(s,'opol');
    if(live){if(!x.CHI)tbTrip(s,'chp');else if(!x.CHF)tbTrip(s,'chf');else if(!x.CWI)tbTrip(s,'cwp');else if(!x.CWF)tbTrip(s,'cwf');
      else if(f.power)tbTrip(s,'power');else if(f.starter)tbTrip(s,'starter');else if(o.M2&&f.d2m)tbTrip(s,'d2m');else if(s.dp<L.dp)tbTrip(s,'oildp');else if(x.TES)tbTrip(s,'evapS');
      else if(f.volt&&s.t-s.ft.volt>20)tbTrip(s,'volt');else if(s.pc>=L.pc)tbTrip(s,'condP');else if(s.pe<=L.pe)tbTrip(s,'evapP');else if(s.cho<=L.cho)tbTrip(s,'cho');
      else if(s.td>=L.td)tbTrip(s,'disT');else if(s.tw>=L.tm)tbTrip(s,'wind');else if(s.tb>=L.tb)tbTrip(s,'bear');else if(s.sg.length>=12)tbTrip(s,'surge')}
    if(!s.alarm&&s.to>=L.toH)tbTrip(s,'oilhi');if(!s.alarm&&f.sensor)tbTrip(s,'sensor');if(!s.alarm&&f.comm)tbTrip(s,'comm')}
  /* 자동 정지: 설정보다 2℃ 낮아지면 멈추고 기다린다 */
  if(s.phase==='run'&&!s.alarm&&s.vm==null&&s.pt>60&&s.cho<=s.sv-s.dStop){tbLog(s,`냉수 ${s.cho.toFixed(1)}℃, 자동 정지`);s.auto=true;tbTo(s,'vclose')}
  s.warn=s.alarm?'':w||lim;
  const H=s.hist,l=H[H.length-1];if(!l||s.t-l[0]>=10){H.push([s.t,s.cho,s.u,s.I/TB_NP.ir*100,s.pc,s.pe,s.chi,s.tb]);if(H.length>720)H.shift()}}

/* 기동 조건 (매뉴얼 68쪽 그림 55): 네 가지가 모두 맞아야 CR이 붙는다. [이름, 지금 맞는가, 기다리는 이유, 값] */
function tbReady(s){const x=tbIn(s),r=Math.max(0,s.tm.anti-(s.t-s.last)),mm=t=>`${Math.floor(t/60)}분 ${Math.floor(t%60)}초`;return[
  ['오일탱크 온도 30℃ 초과',s.to>TB_LIM.toL,`오일이 ${s.to.toFixed(1)}℃로 차갑습니다. 30℃를 넘을 때까지 기다립니다.`,s.to.toFixed(1)+'℃'],
  ['베인 완전 닫힘 스위치',x.VCS,'베인 닫힘 스위치가 붙지 않아 기다립니다.',x.VCS?'붙음':'떨어짐'],
  [`냉수 온도가 설정 +${s.dAuto}℃ 이상`,s.cho>=s.sv+s.dAuto,`냉수가 ${s.cho.toFixed(1)}℃입니다. ${(s.sv+s.dAuto).toFixed(1)}℃가 되면 켜집니다.`,s.cho.toFixed(1)+'℃'],
  ['재기동 방지 타이머 끝남',r<=0,`재기동 방지 타이머가 ${mm(r)} 남았습니다.`,r>0?mm(r)+' 남음':'끝남']]}
