/* ===== 흡수식 냉온수기 운전 모형 =====
   명판 값: 능력, 유량, 입출구 온도, 연료량 (NP)
   매뉴얼 값: 순서, 1분 저연소, 5~20분 희석, 4초 화염확인, 경보 값, 정격 사이클(16쪽 듀링 선도 155℃, 691mmHg, 57.8→60.9→63%)
   물성: 물 포화증기압(안토인 식), 흡수액 평형(McNeely 식)
   가정: 단계별 대기 시간, 온도가 변하는 빠르기, 희석 종료 온도, 액면이 줄어드는 빠르기 */
let NP={model:'WDAH040-2',rt:400,heat:1227000,cop:1.374,iplv:1.556,chw:172.8,cw:284,dc:7,dh:7.1,dw:7,hhv:10400,gc:86.8,gh:138.8,kc:1406.8,kh:1427};
/* 호기마다 다른 값. 1,2호기 값이 기본이고 4호기는 chiller4-data.js 에서 바꿔 끼운다 (chUse) */
let CH_A={wait:5,sol:5,purge:30,dilEnd:100,cwOff:115,dilMax:1200,tgC:165,tgH:130,limC:157,limH:108,ex:300,pg:760,te:1,cho:3,cwi:20,conc:64,lvT:0,hot:0,fanOn:30,fanOff:27,rpOff:1.5,rpOn:.5,bOff:1,bOn:-1,hz:[30,25,50]};
let CU={},UT=x=>x,UP=p=>p;
const satP=t=>10**(8.07131-1730.63/(233.426+t)),TS=p=>1730.63/(8.07131-Math.log10(p))-233.426;
/* 흡수액 평형: 이슬점 td, 농도 x% ↔ 용액 온도 */
const LA=x=>-2.00755+x*(.16976+x*(-3.133362e-3+x*1.97668e-5)),LB=x=>124.937+x*(-7.71649+x*(.152286-x*7.9509e-4));
const tSol=(td,x)=>LB(x)+td*LA(x),tDew=(t,x)=>(t-LB(x))/LA(x);
const xEq=(t,td)=>{let a=45,b=70;for(let i=0;i<14;i++){const m=(a+b)/2;tDew(t,m)>td?a=m:b=m}return(a+b)/2};
function chNew(mode){return{mode:mode||'cool',phase:'stop',pt:0,t:0,sv:7,hsv:58,hdf:3,load:.7,wb:26.4,amb:mode==='heat'?22:26,ign0:0,hold:false,rt:0,wob:1,u:0,I:0,tg:32,chi:26,cho:26,cwi:26,cwo:26,te:24,tl:28,tc:27,ex:30,conc:55.5,xw:55,xm:55.2,ta:27,b:0,q:0,rq:0,rx:0,fa:1,lv:1,la:1,th:24,kill:{},force:{},prot:true,vs:{iv:10,ih:10,mx:100,sp:1,lim:0,man:-1},kt:{},hist:[],vac:22,hz:0,fan:false,fanv:0,out:{},flame:false,on:true,f:{},alarm:null,al:[],log:[],buz:true,purge:false,hold:0,low20:0,c64:0,e1:0,tw:26,frozen:false,spare:false,drain:false,msg:'',remote:false,ahu:false,vp:vpNew()}}
function chLog(s,x,bad){s.log.unshift([s.t,x,bad?1:0]);if(s.log.length>120)s.log.pop()}
const chCool=s=>s.mode==='cool';
/* 입력 신호: 외부 접점과 릴레이 */
function chIn(s){const o=s.out,f=s.f;
  const m52CH=!!(((o.R2||s.force.R2)&&!f.chwp)||s.spare),FS1=m52CH&&(!f.chwf||s.spare),m52CO=!!((o.R3||s.force.R3)&&!f.cwp),FS2=m52CO&&!f.cwf;
  return{F52:!!((o.EF||s.force.EF)&&!f.exf),m52CH,FS1,m52CO,FS2,R6:m52CH&&FS1,R7:m52CO&&FS2,R8:s.remote}}
/* 버너: 최소 불은 난방 최대 연료의 25%(가정). 화면의 버너밸브 %는 최소 불을 0으로 본 값이다 */
/* 밸브 제어(PI): 켜질 때 지금 개도에서 튀지 않고 이어 받아 조금씩만 움직인다. 난방은 꺼지는 온도와 켜지는 온도의 가운데를 목표로 한다(가정) */
const PID={cool:[.1,900,.0008],heat:[.08,1500,.0004]};
const pidE=s=>Math.max(-3,Math.min(3,chCool(s)?s.cho-s.sv:s.hsv-s.hdf/2-s.cho));
const F0=.25,uMin=s=>chCool(s)?F0*NP.gh/NP.gc:F0,uVal=s=>s.flame?Math.max(0,(s.u-uMin(s))/(1-uMin(s))):0;
/* 실제로 도는가: 제어반 출력이 있어도 강제 정지한 펌프는 돌지 않는다 */
const chOn=(s,k)=>(!!s.out[k]||!!s.force[k])&&!s.kill[k];
const chFlow=s=>{const x=chIn(s);return{chw:!!(s.spare||(x.R6&&!s.kill.R2)),cw:!!(x.R7&&!s.kill.R3)}};
const KMAP={R2:'chwp',R3:'cwp',A1:'wpol',A2:'spol',RP:'rpol',burn:'burn',EF:'exf'};
let KN={R2:'냉온수펌프',R3:'냉각수펌프',A1:'희액펌프',A2:'농액펌프',RP:'냉매펌프',R4:'냉각탑 팬',burn:'버너',EF:'급배기팬'};
/* 펌프 강제 정지와 다시 돌리기 */
function chKill(s,k){const f=KMAP[k];
  if(s.kill[k]){delete s.kill[k];if(f)delete s.f[f];chLog(s,KN[k]+' 자동으로 되돌림');return}
  delete s.force[k];s.kill[k]=true;s.km='off';s.kt[k]=s.t;s.kl=k;s.k0={u:s.u,th:s.th,cho:s.cho,tg:s.tg,pg:s.pg||12,tc:s.tc,ta:s.ta,te:s.te,cwi:s.cwi,conc:s.conc,xm:s.xm,q:s.q,t:s.t};if(s.prot&&f)s.f[f]=true;chLog(s,KN[k]+' 강제 정지'+(f?s.prot?' (보호 접점 동작)':' (보호 접점이 못 잡음)':''),1)}
/* 강제 투입: MCC 수동 운전이나 마그네트를 손으로 붙인 경우. 제어반이 꺼도 계속 돈다 */
function chForce(s,k){
  if(s.force[k]){delete s.force[k];chLog(s,KN[k]+' 자동으로 되돌림');return}
  if(s.kill[k])chKill(s,k);s.force[k]=true;s.kt[k]=s.t;s.kl=k;s.km='on';s.k0={u:s.u,th:s.th,cho:s.cho,tg:s.tg,pg:s.pg||12,tc:s.tc,ta:s.ta,te:s.te,cwi:s.cwi,conc:s.conc,xm:s.xm,q:s.q,t:s.t,tw:s.tw,on:!!s.out[k]};chLog(s,KN[k]+' 강제 투입',1)}
const OUT0=()=>({R1:false,R2:false,R3:false,R4:false,burn:false,RP:false,A1:false,A2:false,EF:false});
function chGo(s,p){s.phase=p;s.pt=0}
function chOut(s,k,v,name){if(!!s.out[k]===!!v)return;s.out[k]=!!v;chLog(s,name+(v?' 기동':' 정지'))}
function chStart(s){
  if(s.phase!=='stop')return'정지 상태에서만 기동할 수 있어요.';if(s.alarm)return'알람을 리셋한 뒤 기동하세요.';if(s.frozen)return'동파된 상태예요. 처음부터 다시 시작하세요.';
  s.dl=false;s.out=OUT0();s.msg='';chLog(s,'운전 누름');if(CH_A.v4){chOut(s,'EF',1,KN.EF);chGo(s,'fan')}else{chOut(s,'R2',1,KN.R2);chGo(s,'chw')}return''}
function chStop(s){if(!['fan','chw','cw','sol','purge','ign','run'].includes(s.phase))return'';s.msg='';chLog(s,'정지 누름');
  if(s.phase==='run'&&s.flame){chGo(s,'low');chLog(s,'버너 저연소');if(CH_A.v4)chOut(s,'RP',0,KN.RP)}else{s.out.burn=false;s.flame=false;if(['fan','chw','cw'].includes(s.phase)){s.out=OUT0();chGo(s,'stop');chLog(s,'완전 정지')}else{if(CH_A.v4)chOut(s,'EF',0,KN.EF);chGo(s,'dil');chLog(s,'정지 희석운전 시작')}}return''}
function chAlarm(s,id){const F=CH_FAULT.find(f=>f.id===id);if(s.alarm)return;s.alarm=id;s.al.unshift([s.t,F.n]);s.out.R1=true;s.buz=true;s.flame=false;s.out.burn=false;s.msg='';chLog(s,'알람: '+F.n,1);if(CH_A.v4)chOut(s,'EF',0,KN.EF);
  if(F.stop==='now'){for(const[k,n]of[['A1',KN.A1],['A2',KN.A2],['RP',KN.RP],['R3',KN.R3],['R4','냉각탑 팬']])chOut(s,k,0,n);s.tw=s.cho;chGo(s,'trip');chLog(s,'즉시 정지',1)}
  else if(F.stop==='evap'){for(const[k,n]of[['A1',KN.A1],['A2',KN.A2],['RP',KN.RP],['R3',KN.R3],['R4','냉각탑 팬']])chOut(s,k,0,n);chGo(s,'edil');chLog(s,'냉온수펌프만 남기고 정지',1)}
  else{if(id==='cwp'||id==='cwf')chOut(s,'R3',0,KN.R3);if(id==='rpol')chOut(s,'RP',0,KN.RP);if(id==='spol')chOut(s,'A2',0,KN.A2);if(id==='wpol')chOut(s,'A1',0,KN.A1);chGo(s,'adil');chLog(s,'이상정지 희석운전 시작',1)}}
function chReset(s){if(!s.alarm)return'';if(s.phase!=='trip')return'희석운전이 끝난 뒤에 리셋할 수 있어요.';if(s.f[s.alarm])return'원인이 남아 있어 해제되지 않아요. 원인부터 해결하세요.';if(s.frozen)return'동파된 상태예요.';
  chLog(s,'리셋: 알람 해제');s.alarm=null;s.out=OUT0();s.spare=false;s.low20=s.c64=s.e1=s.lvt=0;chGo(s,'stop');return''}
function chFault(s,id){if(s.f[id]){delete s.f[id];for(const k in KMAP)if(KMAP[k]===id)delete s.kill[k];chLog(s,'원인 해결: '+CH_FAULT.find(f=>f.id===id).n);return}s.f[id]=true;chLog(s,'고장 발생: '+CH_FAULT.find(f=>f.id===id).n,1)}
/* 정상 운전 상태로 바로 가기: 정격 근처에서 시작해 1시간을 미리 돌려 안정시킨다 */
function chJump(s){const k=chCool(s),L=Math.min(1,s.load),n=chNew(s.mode),keep={vs:s.vs,sv:s.sv,hsv:s.hsv,hdf:s.hdf,load:s.load,wb:s.wb,amb:s.amb,prot:s.prot,t:s.t};Object.assign(s,n,keep);
  s.out={...OUT0(),R2:true,R3:k,R4:k,A1:true,A2:k,RP:k,burn:true,EF:!!CH_A.v4};s.flame=true;s.phase='run';s.pt=999;s.ahu=true;s.fan=k;s.u=s.I=Math.max(uMin(s),L*(k?.9:1));s.ign0=-9e9;s.hold=true;s.b=s.q=s.rq=L;
  if(k){s.cho=s.sv;s.chi=s.sv+NP.dc*L;s.cwi=Math.max(27,s.wb+3);s.cwo=s.cwi+NP.dw*L;s.te=s.sv-2*L;s.xw=57;s.conc=57+5.2*L;s.xm=57+3*L;s.tc=s.cwo+3.5*L;s.ta=s.cwi+5*L;s.tl=tSol(s.tc,s.conc);s.tg=tSol(s.tl,s.xm)+5*L}
  else{s.cho=s.hsv-1;s.chi=s.cho-NP.dh*L;s.th=s.cho+4*L;s.te=45;s.cwi=s.amb+1.5;s.xw=s.xm=s.conc=55;s.tg=tSol(s.th,55)+4.5*L;s.ta=s.tg-8;s.tl=s.th;s.tc=s.th-1;s.cwo=44}
  s.ex=12+.62*s.tg+20;const t=s.t;for(let i=0;i<3600;i++)chTick(s,1);s.t=t;s.vp=vpNew();s.vp.line=18;s.al=[];s.hist=[];s.log=[];chLog(s,'정상 운전 상태에서 시작')}
/* 실제 화면: 2026-12-24 17:54, 난방 운전 */
let SITE={when:'12월 24일 17:54',chi:55.3,cho:55.1,cwi:23.5,cwo:44.1,te:37.5,tc:54.1,tl:55.5,tg:89.6,ex:83,uv:4,conc:55,hz:50,vac:65};
function chSite(s,W){const V={...SITE,...W};chJump(s);Object.assign(s,{chi:V.chi,cho:V.cho,tw:V.cho,cwi:V.cwi,cwo:V.cwo,te:V.te,tc:V.tc,tl:V.tl,tg:V.tg,ex:V.ex,conc:V.conc,xw:V.conc,xm:V.conc,th:tDew(V.tg,V.conc),ta:V.tg-3,q:(V.cho-V.chi)/NP.dh,b:0,flame:true,ign0:-9e9});s.vp.nc=0;s.vp.line=V.vac;s.out.burn=true;s.hold=true;s.u=uMin(s)+V.uv/100*(1-uMin(s));s.log=[];chLog(s,V.when+' 실제 화면 값에서 시작')}
/* 정지하고 하루 지나 식은 상태 */
function chCold(s){const n=chNew(s.mode),keep={vs:s.vs,sv:s.sv,hsv:s.hsv,hdf:s.hdf,load:s.load,wb:s.wb,amb:s.amb,prot:s.prot,t:s.t},a=s.amb;Object.assign(s,n,keep);s.tg=s.tl=s.tc=s.ta=s.te=s.th=s.cho=s.chi=s.tw=s.ex=a;s.cwi=s.cwo=a;s.vp.gas=14;s.log=[];chLog(s,'정지 후 하루가 지나 식은 상태')}
/* 4호기 순서 (매뉴얼 24, 68, 76쪽): 급배기팬 → 냉온수펌프 → 냉각수펌프 → 연소 → 흡수액펌프 1과 냉매펌프 → 5분 뒤 흡수액펌프 2 */
function chSeq4(s,x,k,dil){const f=s.f,o=s.out,go=()=>{o.burn=true;s.msg='';chLog(s,'연소기 운전 신호 (2DO7), 제어밸브 저연소 위치, 프리퍼지');chGo(s,'purge')};
  if(s.phase==='fan'){if(!x.F52){if(s.pt>4)s.msg='급배기팬 인터록 확인 중'}else if(s.pt>=3){s.msg='';chLog(s,'급배기팬 인터록 확인 (52F → 2DI8)');chOut(s,'R2',1,KN.R2);chGo(s,'chw')}}
  else if(s.phase==='chw'){if(!x.m52CH){if(s.pt>4)s.msg='냉온수펌프 인터록 확인 중'}else if(!x.FS1){if(s.pt>4)s.msg='냉온수 유량 확인 중'}else if(s.pt>=5){s.msg='';chLog(s,'냉온수펌프 인터록 (1DI3), 유량 (1DI1) 확인');if(k){chOut(s,'R3',1,KN.R3);chGo(s,'cw')}else go()}}
  else if(s.phase==='cw'){if(!x.m52CO){if(s.pt>4)s.msg='냉각수펌프 인터록 확인 중'}else if(s.pt>=CH_A.wait){chLog(s,'냉각수펌프 인터록 (1DI4) 확인');go()}}
  else if(s.phase==='purge'){if(s.pt>=CH_A.purge){chLog(s,'점화');chGo(s,'ign')}}
  else if(s.phase==='ign'){const bad=f.burn||f.gas||f.blow;if(bad){if(s.pt>=4)chAlarm(s,f.gas?'gas':f.blow?'blow':'burn')}else if(f.ign||s.kill.burn){s.msg='착화 완료 확인 중';if(s.pt>=180)chAlarm(s,'ign')}
    else if(s.pt>=2){s.msg='';s.flame=true;s.I=s.u=uMin(s);s.ign0=s.t;chLog(s,'착화 완료 (CR1 → 4X3 → 2DI9), 저연소 3분 시작');chOut(s,'A1',1,KN.A1);chGo(s,'run')}}
  else if(s.phase==='run'){if(k&&!o.A2&&s.pt>=300&&!f.spol&&!s.alarm){chLog(s,'흡수액펌프 2 운전 지연 5분 지남');chOut(s,'A2',1,KN.A2)}if(!s.ahu&&s.pt>60){s.ahu=true;chLog(s,'AHU, FCU 켬 (부하 투입)')}}
  else if(s.phase==='low'){if(s.pt>=60){s.flame=false;o.burn=false;chLog(s,'버너 정지 (저연소 1분 경과)');chOut(s,'EF',0,KN.EF);chGo(s,'dil');chLog(s,'정지 희석운전 시작')}}
  else if(dil||s.phase==='edil'){if(o.RP)chOut(s,'RP',0,KN.RP);if(o.R3&&s.pt>30)chOut(s,'R3',0,KN.R3);/* 냉온수펌프는 희석이 끝날 때까지 돌린다 (26쪽) */
    if((s.pt>=300&&s.tg<=CH_A.dilEnd)||s.pt>=CH_A.dilMax){for(const q of['A1','A2','R3','R2'])chOut(s,q,0,KN[q]);s.dl=true;
      if(s.alarm){chGo(s,'trip');chLog(s,'이상 정지. 원인을 고친 뒤 리셋',1)}else{s.ahu=false;chGo(s,'stop');chLog(s,'완전 정지. AHU, FCU 끔')}}}}
const mv=(v,to,tau,dt)=>to+(v-to)*Math.exp(-dt/tau);
const c01=v=>Math.max(0,Math.min(1,v));
function chTick(s,dt){
  s.t+=dt;s.pt+=dt;const f=s.f,k=chCool(s),o=s.out,run=['run','low'].includes(s.phase),dil=['dil','adil'].includes(s.phase);let x=chIn(s);
  /* 순서 제어 */
  if(CH_A.v4)chSeq4(s,x,k,dil);
  else if(s.phase==='chw'){if(x.R6){s.msg='';if(s.pt>=CH_A.wait){chLog(s,'냉수 흐름 확인 (DI1)');if(k){chOut(s,'R3',1,KN.R3);chGo(s,'cw')}else{chOut(s,'A1',1,KN.A1);chGo(s,'sol')}}}else if(s.pt>CH_A.wait)s.msg='냉수 유량 확인'}
  else if(s.phase==='cw'){if(x.R7&&s.pt>=CH_A.wait){chLog(s,'냉각수 흐름 확인 (DI2)');chOut(s,'A1',1,KN.A1);chOut(s,'A2',1,KN.A2);chGo(s,'sol')}else if(!x.R7&&s.pt>CH_A.wait)s.msg='냉각수 흐름 확인'}
  else if(s.phase==='sol'){if(s.pt>=CH_A.sol){s.out.burn=true;chLog(s,'버너 운전 신호 (DO1), 프리퍼지 시작');chGo(s,'purge')}}
  else if(s.phase==='purge'){if(s.pt>=CH_A.purge){chLog(s,'점화');chGo(s,'ign')}}
  else if(s.phase==='ign'){if(f.ign||f.burn||f.gas||f.blow){if(s.pt>=4)chAlarm(s,f.ign?'ign':f.gas?'gas':f.blow?'blow':'burn')}else if(s.pt>=2&&!s.kill.burn){s.flame=true;s.I=s.u=uMin(s);s.ign0=s.t;chLog(s,'화염 확인 (DI7)');if(k)chOut(s,'RP',1,KN.RP);chGo(s,'run')}}
  else if(s.phase==='run'){if(!s.ahu&&s.pt>60){s.ahu=true;chLog(s,'AHU, FCU 켬 (부하 투입)')}}
  else if(s.phase==='low'){if(s.pt>=60){s.flame=false;o.burn=false;chLog(s,'버너 정지 (저연소 1분 경과)');chGo(s,'dil');chLog(s,'정지 희석운전 시작')}}
  else if(dil||s.phase==='edil'){if(o.R3&&s.pt>120&&s.tg<CH_A.cwOff)chOut(s,'R3',0,KN.R3);
    if((s.pt>=300&&s.tg<=CH_A.dilEnd)||s.pt>=CH_A.dilMax){for(const[q,n]of[['RP',KN.RP],['A2',KN.A2],['A1',KN.A1],['R3',KN.R3],['R4','냉각탑 팬'],['R2',KN.R2]])chOut(s,q,0,n);
      if(s.alarm){chGo(s,'trip');chLog(s,'이상 정지. 원인을 고친 뒤 리셋',1)}else{s.ahu=false;chGo(s,'stop');chLog(s,'완전 정지. AHU, FCU 끔')}}}
  const seq=['fan','chw','cw','sol','purge','ign','run','low','dil'].includes(s.phase);
  if(k&&o.R3){if(!s.fan&&s.cwi>=CH_A.fanOn)s.fan=true;if(s.fan&&s.cwi<=CH_A.fanOff)s.fan=false;if(f.cwt)s.fan=true;if(f.htgP)s.fan=false}else s.fan=false;
  if(!!o.R4!==s.fan)chOut(s,'R4',s.fan,'냉각탑 팬');s.fanv=o.R4?Math.max(0,Math.min(10,(s.cwi-27)*2)):0;
  /* 버너 개도 */
  if(s.phase==='run'){
    const m=uMin(s);if(s.kill.burn){}else if(s.flame&&f.htgT)s.u=1;else if(s.flame){
      /* 기동 뒤 10분은 초기 밸브 50%로 고정, 그 뒤 온도를 보고 천천히 여닫는다 (48쪽 화면 값) */
      const V=s.vs,top=m+Math.max(0,V.mx)/100*(1-m),lim=V.lim||(k?CH_A.limC:CH_A.limH);
      if(V.man>=0)s.u+=Math.max(-.01*dt,Math.min(.01*dt,m+V.man/100*(1-m)-s.u)),s.hold=true;
      else if(s.t-s.ign0<V.ih*60&&(k?s.cho>s.sv:s.cho<s.hsv-1)){const w=Math.min(top,m+V.iv/100*(1-m));s.u+=Math.max(-.002*dt,Math.min(PID[s.mode][2]*V.sp*dt,w-s.u));s.hold=true}
      else{const x=pidE(s),[Kp,Ti,up]=PID[s.mode];if(s.hold){s.hold=false;s.I=s.u-Kp*x}
        /* 온도가 목표 쪽으로 잘 가고 있으면 더 열지 않고 그대로 둔다 */
        const go=Math.abs(x)>=3&&(k?-s.rt:s.rt)*Math.sign(x)>(k?.25:.35);s.I=Math.max(m-Kp*3,Math.min(1-Kp*Math.max(0,x),s.I+(go?0:Kp*x/Ti*dt)));/* 재생기 온도가 상한에 가까우면 더 열지 않고, 넘으면 줄인다 */
        s.tr=(s.tr||0)+((s.tg-(s.tgp??s.tg))/dt-(s.tr||0))*Math.min(1,dt/40);s.tgp=s.tg;
        const room=lim-2-s.tg-s.tr*150;if(!(s.cap<top)&&room<3)s.cap=Math.min(top-.001,s.u+.01);if(s.cap<top)s.cap=Math.max(m,s.cap+Math.max(-.0012,Math.min(.0003,room*1e-4))*dt);else s.cap=top;
        let w=Math.max(m,Math.min(top,s.cap,s.I+Kp*x));if(s.I+Kp*x>s.cap)s.I=s.cap-Kp*x;
        s.u+=Math.max(-.002*dt,Math.min(up*V.sp*dt,w-s.u))}
      /* 4호기 결정 방지: 농도 65% 이상이면 그때 출력의 60%로 묶는다 (매뉴얼 78쪽) */
      if(CH_A.v4&&k&&s.c64>0&&V.man<0){s.cu??=Math.max(m,s.u*.6);s.u=Math.min(s.u,s.cu)}else s.cu=null;
      if(k?s.cho<s.sv-CH_A.bOff&&s.u<=m+.03:s.cho>=s.hsv&&!f.hwt){s.flame=false;o.burn=false;chLog(s,k?'냉수 온도가 낮아 버너 꺼짐':'온수 설정 도달, 버너 꺼짐')}}
    else if(k?s.cho>s.sv-CH_A.bOn:s.cho<=s.hsv-s.hdf){if(!o.burn)chLog(s,'버너 재점화');s.flame=true;o.burn=true;s.u=m;s.hold=true;s.ign0=-9e9}}
  else if(s.phase==='low')s.u=uMin(s);
  if(!s.flame)s.u=0;
  /* 냉매펌프: 설정 -1.5도에서 정지 */
  if(k&&run&&!f.rpol){if(o.RP&&s.cho<s.sv-CH_A.rpOff)chOut(s,'RP',0,KN.RP);else if(!o.RP&&s.cho>s.sv-CH_A.rpOn&&s.phase==='run'&&s.pt>=2)chOut(s,'RP',1,KN.RP)}
  if(s.kill.burn&&s.flame){s.flame=false;o.burn=false;s.u=0}
  chHeat(s,dt,k,run,dil);
  vpTick(s,dt);s.vac=vpBody(s);s.hz=chOn(s,'A1')?k?Math.round(CH_A.hz[0]+CH_A.hz[1]*c01((s.tg-60)/90)):CH_A.hz[2]:0;
  const H=s.hist,l=H[H.length-1];if(!l||s.t-l[0]>=10||s.t<l[0]){H.push([s.t,s.cho,s.tg,s.pg,s.conc,s.te,s.cwi,uVal(s)*100]);if(H.length>720)H.shift()}
  /* 경보 감시 */
  if(!s.alarm&&s.phase!=='stop'){x=chIn(s);
    const late=!['fan','chw'].includes(s.phase)&&(s.out.R2||!CH_A.v4);
    s.lvt=seq&&(f.level||(s.phase==='run'&&s.lv<.5))?(s.lvt||0)+dt:0;
    if(late&&!x.m52CH)chAlarm(s,'chwp');else if(late&&!x.FS1)chAlarm(s,'chwf');
    else if(k&&['sol','purge','ign','run','low'].includes(s.phase)&&!x.m52CO)chAlarm(s,'cwp');else if(k&&['sol','purge','ign','run','low'].includes(s.phase)&&!x.FS2)chAlarm(s,'cwf');
    else if(CH_A.v4&&s.out.EF&&s.phase!=='fan'&&!x.F52)chAlarm(s,'exf');
    else if(s.pg>=CH_A.pg&&!f.htgT&&k)chAlarm(s,'htgP');else if(s.tg>=(k?CH_A.tgC:CH_A.tgH))chAlarm(s,'htgT');
    else if(s.lvt>CH_A.lvT)chAlarm(s,'level');else if(seq&&f.rpol&&k)chAlarm(s,'rpol');else if(seq&&f.spol&&k)chAlarm(s,'spol');else if(seq&&f.wpol)chAlarm(s,'wpol');else if(seq&&f.sensor)chAlarm(s,'sensor');
    else if(run&&(s.flame||s.kill.burn)&&(f.burn||f.gas||f.blow||f.ign))chAlarm(s,f.gas?'gas':f.blow?'blow':f.burn?'burn':'ign');
    else if(s.ex>=CH_A.ex)chAlarm(s,'exh');else if(!k&&CH_A.hot&&run&&s.cho>=CH_A.hot)chAlarm(s,'hwt');
    else if(k&&run){s.e1=s.te<=CH_A.te&&!(CH_A.v4&&f.chwt)?s.e1+dt:0;s.low20=s.cwi<=CH_A.cwi?s.low20+dt:0;s.c64=s.conc>=CH_A.conc?s.c64+dt:0;
      if(s.e1>=30)chAlarm(s,'evapT');else if(s.cho<=CH_A.cho)chAlarm(s,'chwt');else if(s.low20>=1800)chAlarm(s,'cwt');else if(s.c64>=600)chAlarm(s,'conc')}}
}
/* 열과 물질의 흐름. 1 = 정격 (냉방 400RT) */
function chHeat(s,dt,k,run,dil){
  const f=s.f,o=s.out,F=chFlow(s),wp=chOn(s,'A1'),sp=chOn(s,'A2')||!!(CH_A.v4&&s.phase==='run'&&s.pt<310&&!s.kill.A2&&!f.spol),rp=chOn(s,'RP'),nc=Math.max(0,s.vp.nc-1),stop=!run&&!dil,am=s.amb;
  const fl=wp?Math.max(.55,Math.min(1,(30+25*c01((s.tg-60)/90))/55))*Math.min(1,s.la/.25):0,cry=f.conc||s.vp.crys;
  /* 액면: 희액펌프가 멈추면 고온재생기가 비고, 농액펌프가 멈추면 흡수기가 빈다 */
  if(s.force.A1&&fl>.3&&s.tg<85)s.lv=Math.min(1.45,s.lv+dt/900);else if(fl>.3||stop)s.lv=mv(s.lv,1,stop?900:120,dt);else if(s.tg>85)s.lv=Math.max(.12,s.lv-dt/170);
  if(k){const back=sp&&!s.vp.crys;s.dry=sp&&!wp&&s.b<.03?Math.min(1,(s.dry||0)+dt/240):Math.max(0,(s.dry||0)-dt/60);s.la=!wp?mv(s.la,1.25,300,dt):mv(s.la,back?1:.12,back?120:220,dt)}else s.la=mv(s.la,1,100,dt);
  /* 고온재생기: 버너 열 = 증발 + 희액 데우기 + 방열. 끓는 온도는 저온재생기 온도와 농도로 정해진다 */
  const pin=s.flame?s.u*(k?1.32:1.06)*(f.htgT?k?1.6:1.3:1):0,tb=tSol(k?s.tl:Math.max(-5,s.th),s.xm),b=Math.max(0,Math.min(2,(s.tg-tb)/(k?5.1:4.5)));
  s.b=b;s.tg+=k?(pin-b-(wp?.2*fl*(s.tg-s.ta)/120:0)-(s.tg-am)*8.5e-4)/(9*Math.max(.35,s.lv))*dt:(pin-b-(wp?.0095*(s.tg-s.ta):0)-(s.tg-am)*5.4e-4)/(5.7*Math.max(.35,s.lv))*dt;
  s.pg=k?satP(tDew(s.tg,s.xm)):satP(Math.max(2,s.th));if(k&&s.tg<60)s.pg=Math.max(s.pg,satP(tDew(s.tg,s.xm)));s.kg=(s.pg-760)/735.6;
  /* 물 쪽. 공조기 밸브가 여닫혀 건물 부하는 늘 조금씩 흔들린다 (±4%, 가정) */
  const c0=s.cho,L=s.ahu?(f.chwt?0:s.load*(1+s.wob*(.028*Math.sin(s.t/130)+.012*Math.sin(s.t/43+1)))):0;let q=0;
  if(k){
    /* 응축기, 저온재생기, 흡수기 온도 */
    if(F.cw)s.tc=mv(s.tc,s.cwo+3.5*b,40,dt);else s.tc=b>.03?Math.min(Math.max(s.tl-3,s.tc),s.tc+b*.15*dt):mv(s.tc,am,7200,dt);
    s.tl=b>.03?mv(s.tl,tSol(s.tc,s.conc),150,dt):mv(s.tl,wp?s.ta+(s.tg-s.ta)*.3:am,wp?700:4200,dt);
    /* 냉동 능력 */
    s.rq=mv(s.rq,b*(1+.28*(1-Math.min(1,b))),b>s.rq?60:200,dt);s.fa=mv(s.fa,!wp?.25:!sp?.2:1,!wp||!sp?90:60,dt);
    const cap=1.08*vpQ(s)*(rp?1:f.chwt?.7:.3)*s.fa*Math.max(.05,1-.03*Math.max(0,s.cwi-32)-.05*Math.max(0,s.ta-40))*(f.conc?.35:1);
    const imp=1-Math.min(1,cap/Math.max(.1,s.rq));q=Math.min(s.rq,cap*c01(((F.chw?s.chi:s.tw+3)-2)/5));if(stop)q*=s.dl?0:c01((s.tg-60)/40)*c01(1.2-s.pt/1200);s.q=mv(s.q,q,20,dt);q=s.q;
    if(F.cw)s.ta=mv(s.ta,s.cwi+5*q,60,dt);else if(q>.03)s.ta=Math.min(62,s.ta+q*.09*dt);else s.ta=mv(s.ta,am,9000,dt);
    s.rx=mv(s.rx,run?imp*Math.min(1,s.rq)*2.4:0,420,dt);
    /* 농도: 희액은 흡수기 평형, 농액은 희액 + 증발한 만큼 */
    if(run){/* 증발이 막히면 냉매가 증발기에 쌓인 채 돌아오지 않아 흡수액이 묽어지지 않는다 */
      const iw=s.phase==='low'||!s.flame?0:imp,w=Math.max(53,Math.min(60.5,xEq(s.ta,s.te-4.3-.2*nc)*(1-iw)+59.5*iw));if(wp)s.xw=mv(s.xw,w,240,dt);const d=5.2*Math.min(1.7,b/Math.max(.5,fl||.5));
      s.conc=mv(s.conc,f.conc?CH_A.conc+.8:Math.min(67,s.xw+d+s.rx+(s.vp.crys?1.6:0)),200,dt);
      if(wp)s.xm=mv(s.xm,s.xw+d*.59+s.rx*.5,150,dt)}
    else if(dil&&wp){s.xw=mv(s.xw,55,500,dt);s.xm=mv(s.xm,55.2,260,dt);if(sp)s.conc=mv(s.conc,55.5,300,dt)}
    if(!wp&&b>0)s.xm=Math.min(68,s.xm+b*.013*dt);
    /* 냉수 */
    const coil=c01((25-s.cho)/12);
    if(F.chw){s.chi=Math.min(30,s.chi+(L*coil-q)*NP.dc*dt/(f.chwt?35:300));if(stop&&!s.ahu)s.chi=mv(s.chi,am,9000,dt);s.cho=mv(s.cho,s.chi-NP.dc*q,15,dt);s.tw=s.cho}
    else if(s.phase!=='stop'||s.tg>90){if(!s.drain&&!s.frozen)s.tw=Math.max(-.5,s.tw-.19*q*dt);s.cho=mv(s.cho,s.tw,60,dt)}
    else{s.chi=mv(s.chi,am,9000,dt);s.cho=mv(s.cho,am,9000,dt);s.tw=s.cho}
    if(!F.chw&&!s.drain&&s.tw<=0&&!s.frozen){s.frozen=true;chLog(s,'동파! 증발기 관 안의 냉수가 얼었습니다',1)}
    /* 냉각수: 외기 습구온도 + 냉각탑 접근온도 */
    const h=.61*q+.39*b,fan=chOn(s,'R4'),tw=s.wb+(fan?3*h:1+15*h)+(f.htgP?16:0);
    if(F.cw){s.cwi=f.cwt?mv(s.cwi,17,120,dt):mv(s.cwi,Math.max(s.wb,tw),fan?260:420,dt);s.cwo=mv(s.cwo,s.cwi+NP.dw*h,20,dt)}else{s.cwi=mv(s.cwi,am,6000,dt);s.cwo=mv(s.cwo,b>.03?s.tc-1:am,b>.03?60:6000,dt)}
    /* 증발기 냉매 */
    const te=F.chw?s.cho-2*q+Math.min(7,nc*.09):s.tw-1.5;
    s.te=f.evapT&&run?mv(s.te,.3,60,dt):stop&&q<.03?mv(s.te,am,3600,dt):mv(s.te,Math.max(-1,te),60,dt);s.th=s.te}
  else{
    /* 난방: 고온재생기 증기가 A밸브로 본체에 들어가 온수관에서 응축한다. 뜨거운 용액은 C밸브로 내려와 섞인다.
       본체 압력은 온수관이 받는 열과 도는 용액의 수증기압이 함께 정한다 */
    const tw=F.chw?(s.chi+s.cho)/2:s.tw,ka=wp?.02:.004,ds=tDew(s.ta,s.xw),V=vpQ(s);let kq=.125*V,th=(b+kq*tw+ka*ds)/(kq+ka);if(th<tw){kq=.0023;th=(b+kq*tw+ka*ds)/(kq+ka)}
    s.th=stop&&b<.02?mv(s.th,am,5000,dt):mv(s.th,Math.min(105,th),20,dt);
    q=(s.th>tw?.125*V:.0023)*(s.th-tw);s.q=mv(s.q,q,10,dt);q=s.q;
    s.ta+=((wp?.0095*(s.tg-s.ta):0)+ka*(s.th-ds)-(s.ta-am)*3e-4-Math.max(0,q)*.04)/3*dt;
    const coil=c01((s.cho-20)/34);
    if(F.chw){s.chi=Math.max(12,s.chi+(q-L*coil)*NP.dh*dt/300);if(stop)s.chi=mv(s.chi,am,9000,dt);s.cho=mv(s.cho,s.chi+NP.dh*q,15,dt);s.tw=s.cho}
    else{s.tw=Math.max(5,s.tw+q*.3*dt);if(stop)s.tw=mv(s.tw,am,9000,dt);s.cho=mv(s.cho,s.tw,60,dt);s.chi=mv(s.chi,am,9000,dt)}
    s.conc=mv(s.conc,55,400,dt);s.xw=mv(s.xw,55,400,dt);if(wp)s.xm=mv(s.xm,55,200,dt);else if(b>0)s.xm=Math.min(68,s.xm+b*.013*dt);
    /* 멈춰 있는 쪽 센서: 실제 화면(12월 24일 17:54)에 맞춘 값 */
    const hot=Math.max(s.th,tw);s.te=mv(s.te,am+.73*(s.th-am),120,dt);s.tc=mv(s.tc,hot-1.1,900,dt);s.tl=mv(s.tl,hot+.3,900,dt);s.cwi=mv(s.cwi,am+1.5,3000,dt);s.cwo=mv(s.cwo,am+.69*(s.tc-am),900,dt)}
  if(f.hwt&&!k&&run)s.chi=Math.min(72,s.chi+.05*dt);
  s.rt=mv(s.rt,(s.cho-c0)/dt*60,90,dt);
  /* 배기가스 열교환기를 지난 온도. 실제 화면 83℃(재생기 89.6℃, 밸브 4%)에 맞춤 */
  const fire=s.flame?s.u*(k?NP.gc/NP.gh:1)*(f.htgT?k?1.6:1.3:1):0;s.ex=mv(s.ex,f.exh&&s.flame?312:s.flame?12+.62*s.tg+55*fire:Math.max(am,s.tg*.55),s.flame?70:300,dt);
  s.gas=s.flame?s.u*(k?NP.gc:NP.gh)*(f.htgT?k?1.6:1.3:1):0}
