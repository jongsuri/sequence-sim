/* ===== 추기장치와 진공 모형 =====
   매뉴얼에 있는 값: 도달압력 4mmHg, 저실밸브 금지 40mmHg, 추기 30분, 측정 때 밸브 조합, 저실 포집 원리(70~75쪽), 현장 작업표(93~94쪽)
   물성: 저실 압력의 바닥은 흡수액 수증기압(온도와 농도), 펌프의 도달압력은 0.1mmHg
   가정한 값: 압력이 오르내리는 빠르기, 공기가 새어 드는 양, 오일이 상하는 빠르기 */
const VPN={1:'No.1(메인)',2:'No.2(저실)',3:'No.3(본체)'};
const vpNew=()=>({v:[0,false,false,false],gb:true,line:18,gas:20,tv:5,tank:25,nc:.6,water:0,sol:0,dead:false,ref:100,air:0,cr:0,crys:false,ev:[],seen:{},tr:[],g:null});
/* 도달압력: 정상 펌프는 거의 0까지 내려간다. 가스밸러스트가 열려 있거나 오일이 상하면 덜 내려간다 */
const vpUlt=p=>.1+(p.gb?1.4:0)+p.water*14+p.sol*22;
/* 저실 흡수액이 내는 수증기압: 온도와 농도로 정해진다 */
const vpSol=s=>satP(tDew(Math.max(5,s.ta),Math.max(50,Math.min(62,s.xw))));
const vpBody=s=>satP(Math.max(1,s.th))+s.vp.nc;
function vpEv(s,k,lv,t,pg){t=UT(t);pg=UP(pg);const p=s.vp;if(p.seen[k]&&s.t-p.seen[k]<120&&s.t>=p.seen[k])return;p.seen[k]=s.t||.001;p.ev.unshift([s.t,lv,t,pg]);if(p.ev.length>30)p.ev.pop();if(lv!=='ok')chLog(s,t,lv==='bad')}
/* 조작: 'pump', 'gb', 1, 2, 3 */
function vpDo(s,a){const p=s.vp,pb=vpBody(s);
  if(a==='gb'){p.gb=!p.gb;chLog(s,'가스밸러스트 '+(p.gb?'열림':'닫힘'));return}
  if(a==='pump'){
    if(!s.purge&&p.dead)return vpEv(s,'dead'+s.t,'bad','추기펌프가 고착되어 써멀릴레이 51V1이 떨어져 있습니다. 오일을 바꾸고 정비해야 돕니다.',75);
    s.purge=!s.purge;chLog(s,'추기펌프 '+(s.purge?'기동':'정지'));
    if(!s.purge&&p.v[1]){if(p.v[3])vpEv(s,'off3'+s.t,'bad','밸브를 연 채 펌프를 껐습니다. 멈춘 펌프를 거꾸로 지나 공기가 본체로 들어갑니다.',30);else if(p.v[2])vpEv(s,'off2'+s.t,'bad','밸브를 연 채 펌프를 껐습니다. 공기가 저실로 들어갑니다.',30);else vpEv(s,'off1'+s.t,'warn','No.1이 열린 채 펌프를 껐습니다. 추기 배관에 공기가 찹니다.',30)}}
  else{const o=p.v[a]=!p.v[a];chLog(s,VPN[a]+' 밸브 '+(o?'열림':'닫힘'));
    if(o&&a===1&&!s.purge)vpEv(s,'v1'+s.t,'warn','펌프가 멈춘 채 No.1을 열었습니다. 펌프 쪽 공기가 추기 배관으로 들어옵니다.',30);
    if(o&&a===3){if(p.line>pb+3){const d=(p.line-pb)*.012;p.nc+=d;vpEv(s,'slug'+s.t,d>2?'bad':'warn',`배관에 남은 공기(${Math.round(p.line)}mmHg)가 본체로 들어갔습니다. 도달압력 4mmHg 이하를 확인한 뒤에 열어야 합니다.`,73)}
      if(p.v[2])vpEv(s,'both'+s.t,'warn','No.2와 No.3이 함께 열려 저실에 모아 둔 가스가 본체로 되돌아갈 수 있습니다.','')}
    if(o&&a===2){if(pb>=40)vpEv(s,'v2hi'+s.t,'bad',`본체 압력이 ${Math.round(pb)}mmHg인데 No.2를 열었습니다. 저실의 흡수액이 추기펌프로 넘어옵니다.`,74);else if(p.line>p.tank+20){p.gas+=(p.line-p.tank)*.15;p.tank=p.gas+p.tv;vpEv(s,'slug2'+s.t,'warn','배관에 남은 공기가 저실로 들어갔습니다.',74)}
      if(p.v[3])vpEv(s,'both'+s.t,'warn','No.2와 No.3이 함께 열려 저실에 모아 둔 가스가 본체로 되돌아갈 수 있습니다.','')}
    if(!o&&a===1&&(p.v[2]||p.v[3]))vpEv(s,'c1'+s.t,'warn',`${p.v[3]?'No.3':'No.2'}보다 No.1을 먼저 닫았습니다. 공기는 들어오지 않지만 안쪽 밸브가 열린 채이니 마저 닫으세요.`,73)}
  vpGuide(s,true)}
/* 순서 안내: 단계마다 [표시, 기대 상태(펌프,1,2,3), 기다림 조건] */
let VPG=k=>{const a=k===3?[1,1,0,1]:[1,1,1,0],n=k===3?'No.3(본체)':'No.2(저실)';return[['추기펌프를 켭니다. 켜기 전에 오일과 벨트를 봅니다.',[1,0,0,0]],['No.1(메인) 밸브를 엽니다.',[1,1,0,0]],['도달압력이 4mmHg 이하인지 봅니다. 정상 펌프면 0 가까이 내려갑니다. 안 떨어지면 가스밸러스트를 닫습니다.',null,s=>s.vp.line<=4],[n+' 밸브를 엽니다.',a],k===3?['30분 이상 추기합니다.',null,(s,t)=>t>=1800]:['저실압력이 40mmHg 이하로 내려갈 때까지 기다립니다. 현장 작업표는 24mmHg 이하 확인 후 15~30분입니다.',null,(s,t)=>s.vp.tank<=24&&t>=900],[n+' 밸브를 닫습니다.',[1,1,0,0]],['30분 그대로 돌립니다.',null,(s,t)=>t>=1800],['No.1(메인) 밸브를 닫습니다.',[1,0,0,0]],['추기펌프를 끄고 가스밸러스트를 엽니다.',[0,0,0,0]]]};
function vpGuide(s,act){const p=s.vp,g=p.g;if(!g||g.end)return;const L=VPG(g.k),cur=[+s.purge,+p.v[1],+p.v[2],+p.v[3]].join(),want=g.st.join(),step=L[g.n];
  if(act){if(step[1]&&cur===step[1].join()){g.st=step[1];g.n++;g.t=0;g.msg='';g.off=false}
    else if(cur===want){g.msg='';g.off=false}
    else{g.err+=g.off?0:1;g.off=true;g.msg='순서가 다릅니다. 지금 할 일: '+step[0]}}
  else if(step[2]&&!g.off&&step[2](s,g.t)){g.n++;g.t=0}
  if(g.n>=L.length){g.end=true;g.msg=''}}
const vpStart=(s,k)=>{const p=s.vp;p.v=[0,false,false,false];s.purge=false;p.g={k,n:0,t:0,st:[0,0,0,0],err:0,msg:'',off:false,end:false,b0:vpBody(s),t0:p.tank}};
function vpTick(s,dt){const p=s.vp,v=p.v,k=chCool(s),run=s.phase==='run'||s.phase==='low',vap=satP(Math.max(1,s.th)),pb=vap+p.nc,m=(x,to,tau)=>to+(x-to)*Math.exp(-dt/tau);
  if(p.g&&!p.g.end)p.g.t+=dt;
  if(s.purge&&p.dead){s.purge=false}
  const pull=s.purge&&v[1],ult=vpUlt(p),hot=(!k&&(run||s.tg>70))||['dil','adil','edil'].includes(s.phase)||(!run&&s.tg>90);
  /* 배관 압력: 측정 때 밸브 조합과 같은 값이 나온다 (71쪽 표) */
  if(pull)p.line=m(p.line,v[3]?Math.max(ult,pb*.92):v[2]?Math.max(ult,p.tank*.92):ult,24);
  else if(v[1])p.line=m(p.line,760,45);
  else if(v[3]&&v[2])p.line=m(p.line,(pb*3+p.tank)/4,10);else if(v[3])p.line=m(p.line,pb,10);else if(v[2])p.line=m(p.line,p.tank,10);
  if(pull){
    if(v[3]){p.nc=m(p.nc,Math.max(0,ult-1.5)*.12,520);
      if(hot&&vap>12||vap>40){p.water=Math.min(1,p.water+dt/900*Math.min(2,vap/60)*(p.gb?.6:1));p.ref=Math.max(40,p.ref-dt/600*Math.min(4,vap/50));vpEv(s,'hot','bad',!k&&run?'난방 운전 중에 본체를 추기하고 있습니다. 본체에 가득 찬 냉매증기가 빠져나가 추기펌프에 물이 찹니다.':'본체가 뜨거운데 추기하고 있습니다. 냉매증기가 빠져나가 추기펌프에 물이 찹니다.',s.mode==='heat'?75:73)}
      else p.ref=Math.max(40,p.ref-dt/36000)}
    if(v[2]){p.gas=m(p.gas,ult*.5,230);p.tv=m(p.tv,vpSol(s)*.25,150);if(pb>=40){p.sol=Math.min(1,p.sol+dt/90);vpEv(s,'sol','bad','저실의 흡수액이 추기펌프로 넘어오고 있습니다. 바로 No.2를 닫으세요.',75)}}}
  else if(v[1]){if(v[3]){p.nc+=Math.max(0,p.line-pb)/760*.1*dt;vpEv(s,'in','bad','공기가 본체로 들어가고 있습니다. 바로 No.3과 No.1을 닫으세요.',30)}if(v[2])p.gas=m(p.gas,Math.max(p.gas,p.line-p.tv),420)}
  if(!(pull&&v[2]))p.tv=m(p.tv,vpSol(s),240);p.tank=p.gas+p.tv;
  if(v[2]&&v[3]&&p.tank>pb+2){const d=Math.min(p.gas,(p.tank-pb)*(1-Math.exp(-dt/60)));p.gas-=d;p.nc+=d*.12}
  if(p.gas>115){const d=Math.min(p.gas-115,dt*.9);p.gas-=d*.6;p.nc+=d*.05;vpEv(s,'push','bad','저실 압력이 너무 높아 공기가 흡수기 쪽으로 밀려 들어갑니다.',74)}
  /* 저실 포집: 희액펌프가 돌 때만, 저실이 차면 멈춤 */
  if(run)p.nc+=dt*.00018;if(chOn(s,'A1')&&p.tank<60&&p.nc>.3&&!v[2]&&!hot){const d=(p.nc-.3)*(1-Math.exp(-dt/5200));p.nc-=d;p.gas+=d*4+dt*.0006}p.tank=p.gas+p.tv;
  if(p.sol>=1&&!p.dead){p.dead=true;s.purge=false;vpEv(s,'seize','bad','흡수액이 섞여 추기펌프가 고착되었습니다. 써멀릴레이 51V1이 떨어져 펌프가 멈춥니다.',75)}
  if(p.nc>15){p.air+=dt/60;if(p.air>30)vpEv(s,'cor','bad','공기가 든 채 30분이 넘었습니다. 내부가 부식되고 수소가스가 생기기 쉽습니다.','67, 69')}else p.air=Math.max(0,p.air-dt/60);
  /* 결정: 진공 불량으로 농도가 오른 채 이어질 때 */
  const tq=run?s.ta+18:s.tl;if(k&&!p.crys&&15+(s.conc-60.3)*7.4>tq){p.cr+=dt;if(p.cr>420){p.crys=true;vpEv(s,'crys','bad',run?'결정이 생겼습니다. 저온열교환기에서 농액이 막혀 흡수기로 돌아오지 못합니다.':'진한 흡수액이 희석되지 못한 채 식어 결정이 생겼습니다.',77)}}else if(!p.crys)p.cr=Math.max(0,p.cr-dt);
  const l=p.tr[p.tr.length-1];if(!l||s.t-l[0]>=15||s.t<l[0]){p.tr.push([s.t,pb,p.tank,s.cho]);if(p.tr.length>240)p.tr.shift()}
  vpGuide(s,false)}
/* 냉동 능력에 주는 영향 */
const vpQ=s=>(1/(1+Math.max(0,s.vp.nc-1.5)/9))*(s.vp.crys?.3:1)*(s.vp.ref<85?s.vp.ref/85:1);
/* 지금 어떤 일이 일어나는가 */
const vpNow=s=>{const r=vpNow0(s);return[r[0],UT(r[1])]},vpChain=s=>vpChain0(s).map(c=>[UT(c[0]),c[1],UT(c[2]),UP(c[3])]);
function vpNow0(s){const p=s.vp,v=p.v,pb=vpBody(s),pull=s.purge&&v[1],f=x=>x>=100?Math.round(x):x.toFixed(1);
  if(p.dead)return['bad','추기펌프가 고착되었습니다. 오일을 바꾸고 정비하세요.'];
  if(!s.purge&&v[1]&&v[3])return['bad','공기가 멈춘 펌프를 거꾸로 지나 본체로 들어가고 있습니다.'];
  if(!s.purge&&v[1]&&v[2])return['bad','공기가 저실로 들어가고 있습니다.'];
  if(!s.purge&&v[1])return['warn','추기 배관에 공기가 차고 있습니다. No.1을 닫으세요.'];
  if(pull&&v[2]&&pb>=40)return['bad','저실의 흡수액이 추기펌프로 빨려 넘어오고 있습니다.'];
  if(pull&&v[2]&&v[3])return['warn','본체와 저실을 함께 빨고 있습니다. 저실 가스가 본체로 되돌아갈 수 있어 하나씩 엽니다.'];
  if(pull&&v[3]&&satP(Math.max(1,s.th))>40)return['bad',`본체가 뜨거운 냉매증기로 차 있어 증기가 추기펌프로 빠져나갑니다. 바로 No.3을 닫으세요. 본체 ${f(pb)}mmHg`];
  if(pull&&v[3])return['ok',`본체가 빨립니다. 증발기, 흡수기, 응축기에 있던 불응축가스가 No.3으로 나갑니다. 본체 ${f(pb)}mmHg`];
  if(pull&&v[2])return['ok',`저실만 빨립니다. 모아 둔 가스가 No.2로 나가고 본체 압력은 거의 그대로입니다. 저실 ${f(p.tank)}mmHg`];
  if(pull)return p.line<=.6?['ok',`도달압력 ${f(p.line)}mmHg. 거의 0까지 내려가 펌프가 정상입니다. 이제 No.2나 No.3을 열 수 있습니다.`]:p.line<=4&&p.gb?['ok',`도달압력 ${f(p.line)}mmHg. 가스밸러스트가 열려 있어 0까지는 안 내려갑니다. 닫으면 0에 가까워집니다.`]:p.line<=4&&(p.water>.05||p.sol>.05)?['warn',`도달압력 ${f(p.line)}mmHg. 오일이 상해 0까지 안 내려갑니다. 트랩 물을 빼고 오일을 바꾸세요.`]:p.line<=4?['ok',`도달압력 ${f(p.line)}mmHg. 0 가까이 내려갈 때까지 조금 더 기다리세요.`]:['warn',`추기 배관만 빨고 있습니다. 도달압력 ${f(p.line)}mmHg, 4 이하가 되어야 하고, 정상 펌프면 0 가까이 내려갑니다.${p.water>.1||p.sol>.1?' 오일이 상해 덜 떨어집니다.':''}`];
  if(s.purge)return['ok','추기펌프만 돌고 있습니다. No.1이 닫혀 기내에는 영향이 없습니다.'];
  if(v[3]&&v[2])return['warn','No.2와 No.3이 열려 저실과 본체가 이어져 있습니다.'];
  if(v[3])return['warn',`No.3만 열려 센서가 본체 압력을 가리킵니다(71쪽). 재고 나면 닫으세요. ${f(p.line)}mmHg`];
  if(v[2])return['warn',`No.2만 열려 센서가 저실 압력을 가리킵니다(71쪽). 재고 나면 닫으세요. ${f(p.line)}mmHg`];
  return pb-satP(Math.max(1,s.th))>8?['bad',`밸브는 모두 닫혔지만 본체에 공기가 들어 있습니다. 본체 추기가 필요합니다. 본체 ${f(pb)}mmHg`]:['ok','밸브가 모두 닫혀 진공이 유지되고 있습니다.']}
/* 진공이 깨졌을 때 번지는 순서 */
function vpChain0(s){const p=s.vp,n=p.nc,k=chCool(s),r=['run','low'].includes(s.phase);return[
  ['불응축가스가 쌓여 본체 압력이 오른다',n>6,`본체 ${vpBody(s).toFixed(0)}mmHg (지금 온도에서 정상은 약 ${satP(Math.max(1,s.th)).toFixed(0)})`,'25, 73'],
  ['증발이 잘 안 되고 흡수력이 떨어진다',n>6&&r,k?`증발기 냉매 ${s.te.toFixed(1)}℃`:`능력 ${Math.round(vpQ(s)*100)}%`,'67, 77'],
  [k?'냉수 온도가 떨어지지 않는다':'온수 온도가 오르지 않는다',r&&n>6&&(k?s.cho>s.sv+1.5:s.cho<s.hsv-6),`${k?'냉수':'온수'} 출구 ${s.cho.toFixed(1)}℃ (설정 ${k?s.sv:s.hsv}℃)`,67],
  ['버너가 세게 타고 고온재생기 온도와 압력이 오른다',r&&n>6&&s.flame&&s.u>.95,`${s.tg.toFixed(0)}℃, ${Math.round(s.pg||0)}mmHg`,73],
  ['흡수액 농도가 올라 결정이 생기기 쉽다',p.crys||(k&&n>6&&s.conc>CH_A.conc-1),p.crys?'결정 발생':`농도 ${s.conc.toFixed(1)}%`,'73, 77'],
  ['고온재생기 압력 고, 온도 고, 농도 고 이상으로 정지한다',['htgP','htgT','conc'].includes(s.alarm)&&(n>6||p.crys),s.alarm?CH_FAULT.find(f=>f.id===s.alarm).n:'아직 정지 안 함','56, 73'],
  ['오래 두면 내부가 부식되고 수소가스가 생긴다',p.air>30,p.air>1?`공기가 든 지 ${Math.round(p.air)}분`:'','67, 69']]}
