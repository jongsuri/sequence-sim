/* ===== 더한 부품 =====  자료, 실물 모습, 기호를 한곳에 둔다. free: 안 이어도 되는 단자, pwr: 코일이 아니라 동작 전원, act: 동작 중인지 */
const B2=breaker(2,['R','N']);
Object.assign(TYPES,{
elb:{...B2,tst:.52,name:'누전차단기 2P (ELB)',pre:'ELB',kn:'누전차단기',
  adv:(p,s,r,dt,e)=>{if(!s.on){s.lk=0;return false}if(e?.leak){s.lk=(s.lk||0)+dt;if(s.lk>.1){s.on=false;s.trip='누전';s.lk=0;return true}}else s.lk=0;return B2.adv(p,s,r,dt)},
  pv:[['OFF',{}],['ON',{on:true}],['누전 트립',{trip:'누전'}]],
  info:{d:'과전류에 더해, 땅으로 새는 전류까지 잡아 끊는 차단기입니다.',how:['나가는 전류와 돌아오는 전류를 비교합니다. 둘이 다르면 그 차이가 땅으로 새고 있다는 뜻입니다.','차이가 30mA쯤 되면 0.03초 안에 떨어집니다. 사람이 감전됐을 때를 기준으로 한 값입니다.','여기서는 히터나 모터의 "절연 상태"를 누전으로 바꾸고 전원을 넣으면 떨어집니다. 켜진 상태에서 오른쪽 TEST를 누르면 시험할 수 있습니다.'],use:'물을 쓰는 기기, 이동식 기기, 히터, 콘센트 회로.',chk:'한 달에 한 번 TEST를 눌러 떨어지는지 봅니다. 자꾸 떨어지면 부하를 하나씩 떼어 가며 절연저항이 낮은 것을 찾으세요.'}},
th:{...TYPES.eocr,name:'열동형 과부하계전기 (써멀)',pre:'TH',kn:'써멀',
  ct:TYPES.eocr.ct.map(c=>c.k==='main'?{...c,n:c.n.replace('전류 감지','히터')}:c),
  set:[num('amp','눈금 (설정 전류)',6,.1,1/0,.5,'A')],
  adv:(p,s,r,dt)=>{const I=Math.max(...['1','3','5'].map(k=>r.I[p.id]?.[k]||0));s.I=I;if(s.trip)return false;const x=I/opt(p,'amp');s.h=Math.max(0,(s.h||0)+(x*x-1.05)*dt);if(s.h>26){s.trip='과부하';return true}return false},
  info:{d:'과전류로 뜨거워진 바이메탈이 휘면서 접점을 떨어뜨리는 모터 보호기입니다.',how:['전류가 지나가는 히터가 바이메탈을 데웁니다. 설정 전류를 넘으면 휘어져 95-96이 떨어지고 97-98이 붙습니다.','많이 넘을수록 빨리 떨어집니다. 여기서는 보기 쉽게 줄여 1.5배에서 약 20초, 2배에서 약 9초입니다. 실제는 분 단위로 걸립니다.','기동 전류처럼 짧은 과전류에는 떨어지지 않습니다.','떨어지면 식기를 기다렸다가 RESET을 누릅니다. 여기서는 전원을 넣은 상태에서 누르면 복귀합니다.'],use:'마그네트 바로 아래에 붙여 모터 과부하를 막습니다. 95-96은 코일 회로에 직렬로 넣습니다.',chk:'EOCR과 달리 결상을 따로 잡지 못하는 제품이 많습니다. 눈금은 모터 정격 전류에 맞추고, 자주 떨어지면 전류를 상마다 재서 비교하세요.'}},
pb2:{cat:'조작 스위치',name:'푸시버튼 1a1b',pre:'PB',kn:'버튼',w:128,h:88,terms:row(['11','12','13','14'],72,1),tr:{11:'b접점. 누르면 떨어짐',12:'b접점',13:'a접점. 누르면 붙음',14:'a접점'},
  ct:[{a:'11',b:'12',k:'b',pb:1,n:'b접점(NC)',on:s=>!s.on},{a:'13',b:'14',k:'a',pb:1,n:'a접점(NO)',on:s=>s.on}],mom:1,alts:p=>[{n:'',f:s=>s.on=false},{n:p.id+' 누름',f:s=>s.on=true}],pv:[['뗌',{}],['누름',{on:true}]],
  info:{d:'버튼 하나로 a접점과 b접점을 함께 움직이는 스위치입니다.',how:['누르면 b접점 11-12가 먼저 떨어지고, 조금 더 들어가면 a접점 13-14가 붙습니다.','두 접점은 서로 떨어져 있어 다른 회로에 나눠 쓸 수 있습니다.'],use:'누르는 순간 상대쪽을 끊고 내 쪽을 넣는 버튼 인터록, 촌동 회로.',chk:'뗄 때 b접점이 되돌아오는 순간과 릴레이가 떨어지는 순간이 겹치면 자기유지가 남을 수 있습니다. 촌동에는 접점을 따로 쓰는 편이 안전합니다.'}},
pbl:{cat:'조작 스위치',name:'조광형 푸시버튼 (램프 내장)',pre:'PB',kn:'조광버튼',w:128,h:88,terms:row(['13','14','X1','X2'],72,1),tr:{13:'a접점',14:'a접점',X1:'램프 전원',X2:'램프 전원 (보통 N쪽)'},free:['X1','X2'],
  ct:[{a:'13',b:'14',k:'a',pb:1,n:'a접점(NO)',on:s=>s.on}],mom:1,loads:()=>[['X1','X2',1/15000]],volt:220,set:[{k:'color',l:'색',v:'g',o:[['g','녹색'],['r','적색'],['y','황색']]}],
  alts:p=>[{n:'',f:s=>s.on=false},{n:p.id+' 누름',f:s=>s.on=true}],pv:[['꺼짐',{}],['누름',{on:true}],['켜짐',{demo:1}]],
  info:{d:'버튼 안에 램프가 들어 있어, 누르는 자리에서 운전 상태까지 보입니다.',how:['버튼 접점(13-14)과 램프(X1-X2)는 안에서 이어져 있지 않습니다. 램프는 따로 배선해야 켜집니다.'],use:'기동 버튼에 운전등을, 알람 해제 버튼에 경보등을 합칠 때.',chk:'누를 때만 불이 켜지면 램프가 버튼 접점 뒤에 바로 물려 있는 것입니다. 자기유지 접점 뒤로 옮기세요.'}},
sw3:{cat:'조작 스위치',name:'3로 스위치',pre:'SW',kn:'3로스위치',w:96,h:112,terms:{0:[16,96,1],1:[48,96,1],3:[80,96,1]},tr:{0:'공통. 전원이나 등 쪽',1:'1번 전환 단자',3:'3번 전환 단자'},
  ct:[{a:'0',b:'1',k:'b',sel:1,n:'1쪽 접점',on:s=>!s.on},{a:'0',b:'3',k:'a',sel:1,n:'3쪽 접점',on:s=>!!s.on}],latch:s=>s.on=!s.on,lt:s=>s.on?'3쪽':'1쪽',alts:p=>[{n:'',f:s=>s.on=false},{n:p.id+' 3쪽',f:s=>s.on=true}],pv:[['1쪽',{}],['3쪽',{on:true}]],
  info:{d:'공통 단자가 두 단자 가운데 한쪽에 늘 붙어 있는 전환 스위치입니다.',how:['누를 때마다 0-1과 0-3이 번갈아 붙습니다. 둘 다 떨어지는 때는 없습니다.','두 개를 1끼리, 3끼리 이으면 어느 쪽에서 눌러도 등이 켜지고 꺼집니다.'],use:'계단, 복도, 방 양쪽 문에서 등을 켜고 끌 때.',chk:'공통(0)에 이을 선을 1이나 3에 물리면 한쪽 스위치 상태에 따라 안 켜지는 증상이 나옵니다.'}},
foot:co({cat:'조작 스위치',name:'풋스위치',pre:'FT',kn:'풋스위치',tr:{C:'공통(COM)',A:'a접점. 밟으면 붙음',B:'b접점. 밟으면 떨어짐'},mom:1,alts:p=>[{n:'',f:s=>s.on=false},{n:p.id+' 밟음',f:s=>s.on=true}],pv:[['뗌',{}],['밟음',{on:true}]],
  info:{d:'발로 밟는 동안에만 접점이 바뀌는 스위치입니다.',how:['밟으면 C-A가 붙고 C-B가 떨어집니다. 발을 떼면 바로 돌아옵니다.'],use:'두 손으로 물건을 잡고 하는 작업의 촌동 운전, 프레스와 벤딩기.',chk:'바닥에 놓여 물과 절삭유가 들어가기 쉽습니다. 단자 부식과 전선 꺾임을 먼저 보세요.'}}),
photo:{cat:'센서·제어',name:'광전센서 (투과형, 릴레이 출력)',pre:'PH',kn:'광전센서',w:160,h:112,pwr:1,terms:row(['P1','P2','C','A','B'],96,1),coil:['P1','P2'],volt:220,tr:{P1:'동작 전원 220V',P2:'동작 전원 220V',C:'출력 공통(COM)',A:'출력 a접점',B:'출력 b접점'},
  ct:[{a:'C',b:'A',k:'a',n:'출력 a접점',on:s=>!!s.done},{a:'C',b:'B',k:'b',n:'출력 b접점',on:s=>!s.done}],loads:()=>[['P1','P2',1/30000]],set:[{k:'md',l:'동작 방식',v:'d',o:[['d','가리면 ON'],['l','빛 받으면 ON']]}],
  flip:(p,s,r)=>{if(coilFlip(p,s,r))return true;const n=!!s.on&&(opt(p,'md')==='d')===!!s.obj;if(n===!!s.done)return false;s.done=n;return true},latch:s=>s.obj=!s.obj,lt:s=>s.obj?'물체 있음':'물체 없음',act:(p,s)=>s.done,
  alts:p=>[{n:'',f:s=>s.obj=false},{n:p.id+' 물체',f:s=>s.obj=true}],pv:[['전원 OFF',{}],['물체 없음',{on:true}],['물체 있음',{on:true,obj:true,done:true}]],
  info:{d:'빛을 쏘고 받아서, 사이로 물체가 지나가면 접점을 바꾸는 센서입니다.',how:['왼쪽이 빛을 쏘고 오른쪽이 받습니다. 물체가 가리면 출력이 바뀝니다.','"가리면 ON"은 차광 동작, "빛 받으면 ON"은 입광 동작이라고 부릅니다.','여기서는 전원을 넣은 상태에서 누를 때마다 물체가 들어왔다 나갑니다.'],use:'컨베이어 위 물건 세기, 문 안전, 넘침 감시.',chk:'전원등은 켜지는데 출력이 안 바뀌면 렌즈 먼지와 광축 틀어짐을 먼저 보세요.'}},
flr:{cat:'센서·제어',name:'플로트레스 스위치 (액면릴레이)',pre:'FLS',kn:'액면릴레이',w:128,h:136,pwr:1,terms:{E1:[16,16,-1],E2:[48,16,-1],E3:[80,16,-1],Tc:[112,16,-1],S1:[16,120,1],S2:[48,120,1],Ta:[80,120,1],Tb:[112,120,1]},coil:['S1','S2'],volt:220,
  tr:{E1:'위 전극. 물이 여기 닿으면 만수',E2:'중간 전극. 물이 여기 아래로 내려가면 감수',E3:'공통 전극. 가장 긴 봉',Tc:'출력 공통',S1:'동작 전원 220V',S2:'동작 전원 220V',Ta:'만수에서 붙음 (배수용)',Tb:'감수에서 붙음 (급수용)'},
  ct:[{a:'Tc',b:'Ta',k:'a',n:'만수 접점 (배수용)',on:s=>!!s.done},{a:'Tc',b:'Tb',k:'b',n:'감수 접점 (급수용)',on:s=>!s.done}],loads:()=>[['S1','S2',1/30000]],env:['level','지금 수위',0,100,'%'],act:(p,s)=>s.done,
  flip:(p,s,r,e)=>{if(coilFlip(p,s,r,(s,n)=>{if(!n)s.done=false}))return true;if(!s.on)return false;
    const w=(n,l)=>e.level>=l&&(r.parts||[]).some(q=>q.type==='rod'&&r.root(p.id+'.'+n)===r.root(q.id+'.'+n)&&r.root(p.id+'.E3')===r.root(q.id+'.E3')),n=s.done?w('E2',30):w('E1',80);if(n===!!s.done)return false;s.done=n;return true},
  alts:p=>[{n:'',f:(s,e)=>e.level=95},{n:p.id+' 저수위',f:(s,e)=>e.level=10}],pv:[['감수',{on:true}],['만수',{on:true,done:true}]],
  info:{d:'물에 전기가 통하는 성질로 수위를 알아내는 릴레이입니다. 전극봉과 짝으로 씁니다.',how:['전극봉 E1, E2, E3에 낮은 전압을 걸어 두고, 물이 닿아 전류가 흐르는지 봅니다.','E1까지 차면 릴레이가 붙고, E2 아래로 내려가야 떨어집니다. 그 사이에서는 그대로 있어 펌프가 자주 켜졌다 꺼지지 않습니다.','급수는 Tc-Tb, 배수는 Tc-Ta를 씁니다.'],use:'고가수조 급수, 집수정 배수, 냉온수기 고온재생기의 액면 감시(LS1, LS2)도 같은 원리입니다.',chk:'전극선이 끊기면 릴레이가 계속 떨어져 있어 급수 펌프가 멈추지 않습니다. 물이 넘치면 전극선과 봉의 스케일부터 보세요.'}},
rod:{cat:'센서·제어',name:'전극봉 (3극)',pre:'ER',kn:'전극봉',w:96,h:112,terms:{E1:[16,96,1],E2:[48,96,1],E3:[80,96,1]},tr:{E1:'위 전극 (80% 높이)',E2:'중간 전극 (30% 높이)',E3:'공통 전극 (바닥)'},env:['level','지금 수위',0,100,'%'],
  info:{d:'물탱크에 꽂는 길이가 다른 봉 세 개입니다. 플로트레스 스위치에 물려 씁니다.',how:['물이 봉에 닿으면 E3과 그 봉 사이에 전기가 통합니다.'],use:'플로트레스 스위치의 같은 번호 단자끼리 잇습니다.',chk:'봉에 스케일이나 기름이 끼면 물이 닿아도 못 알아챕니다. 봉끼리 닿으면 늘 만수로 봅니다.'}},
cnt:{cat:'릴레이·타이머',name:'카운터 (전압 입력형)',pre:'CNT',kn:'카운터',w:224,h:112,pwr:1,terms:row(['P1','P2','CP','RS','C','A','B'],96,1),coil:['P1','P2'],volt:220,free:['CP','RS'],init:()=>({n:0}),
  tr:{P1:'동작 전원 220V',P2:'동작 전원 220V (공통)',CP:'세는 신호. 전압이 들어올 때마다 1씩 올라감',RS:'리셋 신호. 들어오면 0으로',C:'출력 공통(COM)',A:'설정 수에 닿으면 붙음',B:'설정 수에 닿으면 떨어짐'},
  ct:[{a:'C',b:'A',k:'a',n:'출력 a접점',on:s=>!!s.done},{a:'C',b:'B',k:'b',n:'출력 b접점',on:s=>!s.done}],loads:()=>[['P1','P2',1/30000],['CP','P2',1/1e5],['RS','P2',1/1e5]],set:[num('n','설정 수',5,1,1/0,1,'회')],act:(p,s)=>s.done,
  flip:(p,s,r)=>{if(coilFlip(p,s,r,(s,n)=>{if(!n){s.n=0;s.done=s.cp=false}}))return true;if(!s.on)return false;const a=lv(r,p,1)>150,b=lv(r,p,2)>150;if(b&&(s.n||s.done)){s.n=0;s.done=false;s.cp=a;return true}
    if(a!==!!s.cp){s.cp=a;if(a&&!b){s.n++;if(s.n>=opt(p,'n'))s.done=true}return true}return false},
  alts:p=>[{n:'',f:()=>{}},{n:p.id+' 설정 수',f:s=>{s.n=opt(p,'n');s.done=true}}],
  pv:[['세는 중',{on:true,n:2}],['설정 수 도달',{on:true,n:5,done:true}]],
  info:{d:'신호가 들어온 횟수를 세어, 설정한 수가 되면 접점을 바꿉니다.',how:['CP에 전압이 들어오는 순간마다 1씩 올라갑니다. 계속 들어와 있어도 한 번으로 셉니다.','설정 수에 닿으면 C-A가 붙고, RS에 신호를 넣어야 0으로 돌아갑니다.'],use:'물건 개수 세기, 정해진 횟수 뒤 멈춤, 기동 횟수 관리.',chk:'입력이 전압형인지 무전압형인지 꼭 확인하세요. 무전압형에 220V를 넣으면 바로 타 버립니다. 접점이 튀어 여러 번 세면 입력 필터를 늘립니다.'}},
keep:{cat:'릴레이·타이머',name:'키프 릴레이 (래칭)',pre:'KR',kn:'키프릴레이',w:128,h:136,terms:{C1:[16,16,-1],A1:[48,16,-1],B1:[80,16,-1],C2:[112,16,-1],SE:[16,120,1],RE:[48,120,1],CM:[80,120,1],A2:[112,120,1]},coil:['SE','CM'],volt:220,act:(p,s)=>s.on,
  tr:{SE:'세트 코일',RE:'리셋 코일',CM:'코일 공통 (보통 N쪽)',C1:'1회로 공통',A1:'1회로 a접점. 세트되면 붙음',B1:'1회로 b접점. 세트되면 떨어짐',C2:'2회로 공통',A2:'2회로 a접점'},
  ct:[{a:'C1',b:'A1',k:'a',n:'1회로 a접점',on:s=>!!s.on},{a:'C1',b:'B1',k:'b',n:'1회로 b접점',on:s=>!s.on},{a:'C2',b:'A2',k:'a',n:'2회로 a접점',on:s=>!!s.on}],loads:()=>[['SE','CM',1/20000],['RE','CM',1/20000]],
  flip:(p,s,r)=>{const a=lv(r,p,0)>150,b=lv(r,p,1)>150;if(a&&!b&&!s.on){s.on=true;return true}if(b&&!a&&s.on){s.on=false;return true}return false},pv:[['리셋',{}],['세트',{on:true}]],
  info:{d:'한 번 신호를 주면 전기가 끊겨도 접점 위치를 기억하는 릴레이입니다.',how:['세트 코일에 잠깐 전기를 주면 붙고, 리셋 코일에 잠깐 주어야 떨어집니다.','자석이나 걸쇠로 붙잡고 있어서 코일에 전기를 계속 주지 않습니다. 차단기를 내렸다 올려도 그대로입니다.'],use:'정전 뒤에도 전 상태를 이어 가야 하는 회로, 등 켜고 끄기, 펌프 교대 순서 기억.',chk:'정전 복구 뒤 저절로 도는 것이 위험한 기계에는 쓰지 마세요. 두 코일에 동시에 전기를 주면 안 됩니다.'}},
sol:{cat:'표시·부하',name:'전자밸브 (솔레노이드밸브)',pre:'SV',kn:'전자밸브',flat:1,w:96,h:104,terms:{1:[32,16,-1],2:[64,16,-1]},volt:220,tr:{1:'코일 220V',2:'코일 220V'},set:[{k:'use',l:'흐르는 것',v:'cold',o:[['cold','냉수'],['fill','급수'],['gas','가스']]},vSet()],
  loads:p=>[['1','2',cg(p,48400/12)]],adv:(p,s,r)=>{const h=lv(r,p)>rated(p)*.77;if(h===!!s.open)return false;s.open=h;return true},act:(p,s)=>s.open,pv:[['닫힘',{}],['열림',{open:1}]],
  info:{d:'코일에 전기를 넣으면 밸브가 열리고, 끊으면 스프링으로 닫히는 밸브입니다.',how:['코일이 쇠심을 끌어올려 물이나 냉매, 증기의 길을 엽니다.','여기서는 "냉수"면 온도가 내려가고, "급수"면 수위가 올라갑니다.'],use:'냉매 액관 차단(펌프다운), 급수, 냉각수 바이패스.',chk:'"딸깍" 소리가 나는데 안 흐르면 이물질이나 다이어프램, 소리도 안 나면 코일 저항과 전압을 보세요. 관 없이 코일에만 오래 전기를 주면 탑니다.'}},
inv:{vfd:1,cat:'마그네트·보호',name:'인버터 (3상 380V)',pre:'INV',kn:'인버터',w:192,h:152,volt:380,terms:{...row(['R','S','T','CM','FX','RX'],16,-1),...row(['U','V','W','C','A','B'],136,1)},main:['R','S','T','U','V','W'],
  tr:{R:'전원 R상 입력',S:'전원 S상 입력',T:'전원 T상 입력',U:'모터 U',V:'모터 V',W:'모터 W',CM:'조작 단자 공통',FX:'정회전 지령. CM과 붙이면 정회전',RX:'역회전 지령. CM과 붙이면 역회전',C:'이상 접점 공통',A:'이상 a접점. 트립되면 붙음',B:'이상 b접점. 트립되면 떨어짐'},
  ct:[{a:'R',b:'U',k:'main',m:1,n:'정회전 출력 U',on:s=>s.run===1},{a:'S',b:'V',k:'main',m:1,n:'출력 V',on:s=>!!s.run},{a:'T',b:'W',k:'main',m:1,n:'정회전 출력 W',on:s=>s.run===1},{a:'R',b:'W',k:'main',m:1,n:'역회전 출력 W',on:s=>s.run===-1},{a:'T',b:'U',k:'main',m:1,n:'역회전 출력 U',on:s=>s.run===-1},{a:'C',b:'A',k:'a',n:'이상 a접점',on:s=>!!s.trip},{a:'C',b:'B',k:'b',n:'이상 b접점',on:s=>!s.trip}],
  loads:()=>[['R','S',1/1e5]],dry:[['CM','FX'],['CM','RX']],set:[num('hz','주파수',60,1,120,5,'Hz'),num('acc','가속 시간',5,.1,1/0,1,'초'),num('amp','정격 전류',6,.1,1/0,.5,'A')],
  flip:(p,s,r)=>{const q=n=>r.root(p.id+'.'+n)===r.root(p.id+'.CM'),pw=r.dv(p.id+'.R',p.id+'.S')>300&&r.dv(p.id+'.S',p.id+'.T')>300,f=q('FX'),b=q('RX'),n=pw&&!s.trip&&f!==b?(f?1:-1):0;s.on=pw;if(n===(s.run||0))return false;s.run=n;s.hz=0;s.ov=0;return true},
  adv:(p,s,r,dt)=>{const t=opt(p,'hz');s.hz=s.run?Math.min(t,(s.hz||0)+60/opt(p,'acc')*dt):0;s.I=Math.max(0,...Object.values(r.I[p.id]||{}));s.ov=s.run&&s.I>opt(p,'amp')*1.4?(s.ov||0)+dt:0;if(s.ov>3&&!s.trip){s.trip='과부하';return true}return false},act:(p,s)=>!!s.run,
  alts:p=>[{n:'',f:s=>s.trip=0},{n:p.id+' 트립',f:s=>s.trip='과부하'}],
  pv:[['대기',{on:true}],['정회전',{on:true,run:1,hz:60}],['역회전',{on:true,run:-1,hz:30}],['트립',{on:true,trip:'과부하'}]],
  info:{d:'전원의 주파수를 바꿔 모터 속도를 조절하고, 부드럽게 기동시키는 장치입니다.',how:['FX를 CM과 붙이면 정회전, RX를 CM과 붙이면 역회전합니다. 전선을 바꿔 물릴 필요가 없습니다.','주파수를 0에서 천천히 올려 기동하므로 기동 전류가 거의 튀지 않습니다. 직입 기동은 정격의 6배입니다.','FX와 RX를 같이 붙이면 돌지 않습니다.','과부하로 트립하면 전원을 넣은 상태에서 눌러 RESET 합니다.'],use:'펌프와 팬의 유량 조절(냉온수기 희액펌프도 인버터), 컨베이어 속도 조절.',chk:'조작 단자(FX, RX, CM)는 무전압 접점입니다. 220V를 넣으면 고장 납니다. 인버터와 모터 사이에는 마그네트를 넣어 운전 중에 끊지 마세요. 전원을 꺼도 안의 콘덴서에 전기가 남으니 10분쯤 기다렸다 만집니다.'}},
tower:{cat:'표시·부하',name:'타워램프 (3색)',pre:'TL',kn:'타워램프',w:128,h:120,terms:row(['R','Y','G','CM'],104,1),volt:220,tr:{R:'적색등',Y:'황색등',G:'녹색등',CM:'공통 (보통 N쪽)'},free:['R','Y','G'],loads:()=>[['R','CM',1/15000],['Y','CM',1/15000],['G','CM',1/15000]],
  pv:[['꺼짐',{}],['운전',{demo:'G'}],['대기',{demo:'Y'}],['이상',{demo:'R'}]],
  info:{d:'멀리서도 기계 상태를 알 수 있게 세 가지 색을 쌓은 등입니다.',how:['색마다 단자가 따로 있고 공통은 하나입니다. 켜고 싶은 색 단자에 전기를 줍니다.'],use:'적색은 이상, 황색은 대기나 주의, 녹색은 운전으로 많이 씁니다.',chk:'세 색이 모두 어둡게 켜지면 공통선이 빠져 전기가 다른 등을 거쳐 도는 것입니다.'}}});
for(const k of['heater','motor1','motor3'])TYPES[k].set.push({k:'leak',l:'절연 상태',v:'ok',o:[['ok','정상'],['on','누전']]});
TYPES.motor1.set.push({k:'wt',l:'펌프 쓰임',v:'in',o:[['in','급수'],['out','배수']]});
for(const[k,v]of Object.entries({elb:0,th:0}))TYPES[k].flat=0;

/* ---------- 화면에 뜨는 값 ---------- */
const TWC={R:['#7e1815','#ff4636',24],Y:['#8f6500','#ffc21f',43],G:['#0f5a30','#1fdc66',62]};
Object.assign(OV,{
th:(p,s)=>RX(110,97,`${esc(p.id)} ${opt(p,'amp')}A`,10,s.trip?'#c01712':'#1d2226')+(s.trip?`<rect x="82" y="50" width="24" height="24" rx="4" fill="none" stroke="#ff3b2c" stroke-width="3" class="pulse"/>`:''),
photo:(p,s)=>RX(80,16,esc(p.id),11,'#f4f6f7')+(s.on?`<path d="M44 50H${s.obj?62:116}" stroke="#ff4a3d" stroke-width="2.4" stroke-dasharray="5 4"/>`:'')+(s.obj?`<g><rect x="62" y="34" width="36" height="34" rx="3" fill="#c98b4a" stroke="#7a4c1c"/><path d="M80 34V68M62 46H98" stroke="#7a4c1c" stroke-width="1.4" opacity=".55"/></g>`:'')+(s.on?RLED(24,29,'#00d25c',2.2):'')+(s.done?RLED(136,29,'#ff9d2e',2.6):'')+RX(80,71,s.on?(s.done?'출력 ON':'출력 OFF'):'전원 없음',9.5,s.done?'#ffb23a':'#8b979e'),
flr:(p,s)=>RX(88,62,esc(p.id),fitZ(p.id,12,5))+RX(88,82,s.on?(s.done?'만수':'감수'):'',11,s.done?'#c01712':'#1763b0')+(s.on?RLED(110,51,'#00b354',2.6):`<circle cx="110" cy="51" r="2.6" fill="#8b979e"/>`),
cnt:(p,s)=>RX(16,22,esc(p.id),11,'#9fb0ba','start')+(s.on?RX(140,54,s.n||0,fitZ(s.n||0,40,5),s.done?'#ff5545':'#f2f8fb','end'):'')+RX(16,68,`설정 ${opt(p,'n')}`,11,'#3fe08a','start')+(s.on?RLED(206,20,s.done?'#ff5545':'#00c96a',3):'')+RX(196,46,s.done?'도달':s.cp?'입력':'',12,s.done?'#ff5545':'#ffb23a','end'),
inv:(p,s)=>RX(22,55,esc(p.id),10,'#9fb0ba','start')+(s.on||s.trip?RX(96,78,s.trip?'OLt':(s.hz||0).toFixed(1),24,s.trip?'#ff5545':'#f2f8fb','end')+RX(99,78,s.trip?'':'Hz',9,'#9fb0ba','start'):'')+(s.run?RX(110,55,s.run>0?'정 ▶':'◀ 역',10,'#3fe08a','end'):s.trip?RX(110,55,'트립',10,'#ff5545','end'):s.on?RX(110,55,'대기',10,'#9fb0ba','end'):''),
rod:(p,s,l)=>RID(p,48,13)+RX(20,74,Math.round(l)+'%',10,'#08324f','start'),
tower:(p,s,r)=>RX(24,18,esc(p.id),11,'#f4f6f7')+['R','Y','G'].map((k,i)=>{const v=s.demo===k?1:lv(r,p,i)/220;return v>.3?`<rect x="34" y="${TWC[k][2]-6}" width="60" height="29" rx="10" fill="${TWC[k][1]}" opacity="${(.3*v*v).toFixed(2)}"/><rect x="42" y="${TWC[k][2]}" width="44" height="17" rx="4" fill="${TWC[k][1]}" opacity="${Math.min(1,v*v).toFixed(2)}"/>`:''}).join('')});
const solF=(s,y)=>s.open?`<path class="flow" d="M4 ${y}H92" stroke="#2a93e8" stroke-width="5" fill="none"/>`:'';
/* ---------- 실물 ---------- */
Object.assign(REAL,{
elb:(p,s)=>{const a=opt(p,'amp')+'A';return[RIMG('elb_'+(s.trip?'trip':s.on?'on':'off'),64,120),OV.line(p,2,64,a)]},
th:(p,s)=>[RIMG('th',160,136),OV.th(p,s)],
pb2:(p,s)=>[RIMG(s.on?'pb2_dn':'pb2_up',128,88),RID(p,64,12)+RX(32,48,'b',11,'#8b979e')+RX(96,48,'a',11,'#8b979e')],
pbl:(p,s,r)=>{const c=opt(p,'color'),v=s.demo?1:lv(r,p)/220,a=Math.max(0,Math.min(1,v*v));return[RIMG('pbl_'+c+'0',128,88)+(v>.25?RIMG('pbl_'+c+'1',128,88,0,0,` opacity="${a.toFixed(2)}"`):''),RID(p,64,12)+(s.on?`<circle cx="64" cy="38" r="22" fill="none" stroke="#fff" stroke-width="2" opacity=".6"/>`:'')]},
sw3:(p,s)=>[RIMG(s.on?'sw3_1':'sw3_0',96,112),RID(p,48,14)+RX(22,52,'1',11,s.on?'#b8c0c5':'#d94f04')+RX(74,52,'3',11,s.on?'#d94f04':'#b8c0c5')],
foot:(p,s)=>[RIMG(s.on?'foot_1':'foot_0',96,112),RID(p,48,14)],
photo:(p,s)=>[RIMG('photo',160,112),OV.photo(p,s)],
flr:(p,s)=>[RIMG('flr',128,136),OV.flr(p,s)],
rod:(p,s,r,e)=>{const l=e?.level??60,y=78-l*.5;return[RIMG('rod',96,112)+`<rect x="15" y="${y.toFixed(1)}" width="66" height="${(78-y).toFixed(1)}" rx="3" fill="#1f8fe6" opacity=".5"/>`,OV.rod(p,s,l)]},
cnt:(p,s)=>[RIMG('cnt',224,112),OV.cnt(p,s)],
keep:(p,s)=>[RIMG(s.on?'ry_on':'ry_off',128,136),RX(74,52,esc(p.id),fitZ(p.id,9.5,3),'#f4f6f7')+RX(64,103,s.on?'세트':'리셋',10,s.on?'#c01712':'#5d676e')],
sol:(p,s)=>[RIMG('sol',96,104),solF(s,84)+(s.open?RLED(66,37,'#ff9d2e',2.4):'')+RX(48,54,esc(p.id),11,'#f4f6f7')],
inv:(p,s)=>[RIMG('inv',192,152),OV.inv(p,s)],
tower:(p,s,r)=>[RIMG('tower',128,120),OV.tower(p,s,r)]});
REALN.push(...'elb_on elb_off elb_trip th pb2_up pb2_dn sw3_0 sw3_1 foot_0 foot_1 photo flr rod cnt sol inv tower'.split(' '),...['g','r','y'].flatMap(c=>['pbl_'+c+'0','pbl_'+c+'1']));
/* ---------- 기호 ---------- */
const F2={
elb:(p,s)=>{const v=s.trip?'TRIP':s.on?'ON':'OFF',c=s.trip?'#f0a500':s.on?'#e0342b':'#7d888f',y=s.trip?51:s.on?41:61;return R_(0,0,64,120,Q.s,7,Q.l)+R_(4,32,56,56,'#fff',6,Q.s2)+R_(8,37,30,46,Q.a2,7)+R_(10,y,26,18,c,5)+RX(23,y+12.5,v,9.5,'#fff')+`<circle cx="49" cy="46" r="6.500" fill="#ffc400"/>`+RX(49,60,'TEST',7,Q.t)+RX(49,72,opt(p,'amp')+'A',fitZ(opt(p,'amp')+'A',9,3))+RX(49,82,'30mA',7,Q.t)+OV.line(p,2,64)},
th:(p,s)=>bands(160,136)+R_(6,35,148,67,Q.s2,7)+`<circle cx="42" cy="68" r="23" fill="#fff" stroke="${Q.l}"/><circle cx="42" cy="68" r="14" fill="${Q.a}"/><path d="M42 68V56" stroke="${Q.o}" stroke-width="3"/>`+R_(84,52,20,20,'#e0342b',3)+R_(116,52,20,20,'#2384ff',3)+RX(94,83,'RESET',7,Q.t)+RX(126,83,'TEST',7,Q.t)+OV.th(p,s),
pb2:(p,s)=>tileF(128,88,p)+ringF(64,s.on,'#19e07a')+`<circle cx="64" cy="38" r="${s.on?13.5:15}" fill="${s.on?'#0c8a42':'#12a852'}"/>`+RX(24,48,'b접점',10,'#9aa6ad')+RX(104,48,'a접점',10,'#9aa6ad'),
pbl:(p,s,r)=>{const c=LC[opt(p,'color')],v=s.demo?1:lv(r,p)/220;return tileF(128,88,p)+ringF(64,s.on,'#fff')+`<circle cx="64" cy="38" r="${s.on?13.5:15.5}" fill="${c[0]}"/>`+(v>.3?`<circle cx="64" cy="38" r="29" fill="${c[1]}" opacity="${Math.min(.4,.36*v*v).toFixed(2)}"/><circle cx="64" cy="38" r="15.5" fill="${c[1]}" opacity="${Math.min(1,v*v).toFixed(2)}"/>`:'')+RX(24,48,'버튼',10,'#9aa6ad')+RX(104,48,'램프',10,'#9aa6ad')},
sw3:(p,s)=>tileF(96,112,p)+R_(16,22,64,54,'#fff',7)+R_(30,27,36,44,Q.s2,5)+R_(30,s.on?27:49,36,22,'#fff',5,Q.l)+RX(23,53,'1',12,s.on?Q.l:Q.o)+RX(73,53,'3',12,s.on?Q.o:Q.l),
foot:(p,s)=>tileF(96,112,p)+R_(16,58,64,20,Q.a2,5,'#59636b')+`<path d="M20 ${s.on?56:42}L76 ${s.on?54:26}V${s.on?62:36}L20 ${s.on?64:52}Z" fill="${Q.o}"/>`,
photo:(p,s)=>R_(0,0,160,112,Q.a,9)+R_(8,24,32,50,Q.s,5)+R_(13,29,22,40,Q.g,3)+R_(120,24,32,50,Q.s,5)+R_(125,29,22,40,Q.g,3)+OV.photo(p,s),
flr:(p,s)=>R_(0,0,128,136,Q.s,7,Q.l)+roleT({E1:'위',E2:'중간',E3:'공통',Tc:'c',S1:'전원',S2:'전원',Ta:'만수',Tb:'감수'},TYPES.flr.terms)+R_(5,43,118,52,Q.a,8)+R_(10,47,108,44,Q.s,4)+`<path d="M22 54v12M34 54v20M46 54v30" stroke="${Q.a}" stroke-width="2.4"/><path d="M16 ${s.done?60:80}h36" stroke="#2a93e8" stroke-width="3"/>`+OV.flr(p,s),
rod:(p,s,r,e)=>{const l=e?.level??60,y=78-l*.5;return tileF(96,112,p)+R_(14,23,68,57,'#eaf2f6',7,'#c6d2d9')+`<path d="M17 ${y}H79V74Q79 78 75 78H21Q17 78 17 74Z" fill="#2a93e8" opacity=".85"/>`+R_(24,18,48,10,Q.a2,3,'#59636b')+[[33,40],[48,62],[63,76]].map(([x,y2],i)=>`<path d="M${x} 28V${y2}" stroke="#5d676e" stroke-width="3" stroke-linecap="round"/>`+RX(x+7,y2,'E'+(i+1),7.5,'#1d2226','start')).join('')+OV.rod(p,s,l)},
cnt:(p,s)=>R_(0,0,224,112,Q.s,8,Q.l)+R_(4,4,216,77,Q.g,7)+OV.cnt(p,s)+[0,1,2,3].map(i=>R_(150+i*17,60,12,10,'#59636b',2)).join(''),
keep:(p,s)=>R_(0,0,128,136,Q.s,7,Q.l)+roleT({C1:'c1',A1:'a1',B1:'b1',C2:'c2',SE:'세트',RE:'리셋',CM:'공통',A2:'a2'},TYPES.keep.terms)+relF(p,s,22,45,84,47)+RX(95,73.5,esc(p.id),fitZ(p.id,12,2),'#f4f6f7'),
sol:(p,s)=>R_(0,0,96,30,Q.a,7)+R_(24,34,48,32,'#8a9aa4',6)+R_(29,39,38,22,s.open?Q.o:Q.a,4)+R_(43,66,10,12,Q.l,2)+R_(4,77,88,15,Q.l,6)+R_(30,73,36,23,'#8a9aa4',5)+solF(s,84.5)+RX(48,54,esc(p.id),11,'#fff'),
inv:(p,s)=>bands(192,152)+R_(8,36,176,80,Q.s2,8)+R_(14,42,104,46,Q.g,5)+OV.inv(p,s)+`<circle cx="152" cy="66" r="17" fill="${Q.a}"/><path d="M152 66V53" stroke="${Q.o}" stroke-width="3"/>`+['#12a852','#e0342b',Q.l,Q.l].map((c,i)=>R_(16+i*27,95,22,13,c,3)).join('')+RX(152,107,s.trip?'RESET':'',9,'#c01712'),
tower:(p,s,r)=>R_(0,0,128,120,Q.a,9)+R_(46,79,36,10,Q.l,2)+['R','Y','G'].map(k=>R_(42,TWC[k][2],44,17,TWC[k][0],4)).join('')+OV.tower(p,s,r)};
for(const k in F2)TYPES[k].draw=F2[k];
