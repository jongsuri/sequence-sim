/* ===== 흡수식 냉온수기 화면 ===== */
var Chiller=(()=>{
const $=i=>document.getElementById(i),esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* 호기마다 설정(P), 상태(s), 시간표(TR)를 따로 둔다 */
const HOLD={};
function loadP(u){let P={v:3,sub:{},vs:{},mode:'cool',sv:7,hsv:u.hsv,hdf:3,tab:'op',spd:10,lay:'all',ck:{},z:0};
try{const o=JSON.parse(localStorage.getItem(u.key)||'{}');if(!(o.v>=2))o.sv=7;/* 예전에 하나였던 공조기 값은 여름과 겨울에 똑같이 나눠 준다 */
  if(o.B&&!(o.v>=3))for(const m of['cool','heat']){const c={};for(const k of['by','ahu','occ','oa','n'])if(o.B[k]!=null)c[k]=o.B[k];if(o.load!=null)c.pct=o.load;o.B[m]={...c,...o.B[m]}}o.v=3;Object.assign(P,o)}catch{}
{const b=P.B||{};P.B={use:b.use||BL0.use,py:b.py||BL0.py,fl:b.fl||BL0.fl,cool:{...BL0.cool,...b.cool},heat:{...BL0.heat,...b.heat}};for(const m of['cool','heat'])P.B[m].oa=Math.min(100,P.B[m].oa)}
P.vs={cool:{...P.vs?.cool},heat:{...P.vs?.heat}};P.sub??={};P.site={...u.SITE,...P.site};if(u.nOne)P.B.cool.n=P.B.heat.n=1;return P}
chUse('u12');let P=loadP(CU);
const save=()=>{try{localStorage.setItem(CU.key,JSON.stringify(P))}catch{}};
let s=chNew(P.mode),TR=new Map,step=0,auto=null,timer=null,last=0,paneKey='',paneT=0,down=false,openF='',proc='',q='',opt={sel:'O',go:false},isOpen=false,built='',prn=false,pan=null,ro=null;
const setVs=()=>{s.vs={...CU.vs,mx:100,sp:1,lim:0,man:-1,...P.vs[s.mode]}};setVs();
s.sv=P.sv;s.hsv=P.hsv;s.hdf=P.hdf;
const bl=()=>blCalc(P.B,s.mode);
/* 건물 부하와 외기를 운전 모형에 넣는다 */
function setLoad(){const r=bl(),b=P.B[s.mode].by==='bld';s.load=Math.min(1.8,r.one);s.wb=chCool(s)?Math.max(12,Math.min(31,b?r.wb:26.4)):0;return r}
setLoad();
const ldTxt=()=>P.B[s.mode].by==='bld'?`${Math.round(bl().rt)}RT ${Math.round(s.load*100)}%`:P.B[s.mode].pct+'%';
/* 매뉴얼 쪽 표시. pg는 그 호기 매뉴얼 쪽 그대로, pu는 함께 쓰는 설명이라 1,2호기 쪽 번호를 그 호기 쪽으로 바꿔 쓴다 */
const pgT=n=>{const L=String(n??'').split(',').map(x=>x.trim()).filter(Boolean),d=L.filter(x=>x.startsWith('도면')),m=L.filter(x=>!x.startsWith('도면'));return[m.length?`매뉴얼 ${m.join(', ')}쪽`:'',d.join(', ')].filter(Boolean).join(', ')};
const srcT=n=>!n||n==='원리'?'매뉴얼에 없어 원리로 추정':pgT(n),pu=n=>pg(UP(n));
const pg=n=>!pgT(n)?'':CU.id==='u12'&&window.desk?String(n).split(',').map((x,i)=>`<button type="button" class="pg" data-pg="${parseInt(x)}">${i?'':'매뉴얼 '}${x.trim()}쪽</button>`).join(''):`<span class="pg">${pgT(n)}</span>`;

/* ---------- 계통도 ---------- */
/* id: [유체, 경로, 층, 화살표 [x,y,각도]...] */
const PIPE={
cw1:['cw','M62 190V228H20V738H600V520H465a20 20 0 0 1 0 -40H535a20 20 0 0 0 0 -40H465a20 20 0 0 1 0 -40H572','cw',[[330,738,0],[600,600,-90]],'냉각탑에서 온 냉각수가 흡수기로 들어갑니다.'],
utube:['ref','M330 200V236H226V664a14 14 0 0 0 28 0V460H296','ref',[[226,330,90]],'U자관. 응축기와 증발기의 압력차를 물기둥으로 막으며 냉매액을 내려보냅니다.'],
cw2:['cw','M572 400H600V248H262V172H400a13 13 0 0 0 0 -26H335a13 13 0 0 1 0 -26H400a13 13 0 0 0 0 -26H300','cw',[[440,248,180]],'흡수기를 나온 냉각수가 응축기로 갑니다.'],
cw3:['cw','M300 94H180','cw',[[238,94,180]],'데워진 냉각수가 냉각탑으로 돌아갑니다.'],
chwi:['chw','M180 520H292','chw',[],'건물을 돌고 온 물이 증발기로 들어갑니다.'],
chw:['chw','M292 520H392a20 20 0 0 0 0 -40H325a20 20 0 0 1 0 -40H392a20 20 0 0 0 0 -40H292','chw',[],'증발기 관 안의 물입니다. 관 바깥의 냉매와 열을 주고받습니다.'],
chwo:['chw','M292 400H180','chw',[[212,400,180]],'증발기를 나와 건물로 가는 물입니다.'],
spray:['ref','M335 590V690H274V335H405','ref',[[274,590,-90]],'냉매펌프가 증발기 위로 올려 뿌리는 냉매입니다.'],
pb:['ref','M364 592V650H455','heat',[],'B밸브 배관. 난방 때 응축한 냉매를 흡수기로 넘깁니다.'],
weak:['weak','M480 660V690H1190V165H1040V192','sol',[[570,690,0],[1190,430,-90]],'희액이 희액펌프로 두 열교환기를 지나 고온재생기로 올라갑니다.'],
mid0:['mid','M905 545H868V590H825','sol heat',[[846,590,180]],'고온재생기에서 나온 뜨거운 용액입니다. 냉방 때는 고온열교환기로, 난방 때는 C밸브로 갑니다.'],
mid:['mid','M825 590H790V660H758V112H505V136','sol',[[758,300,-90]],'고온재생기에서 나온 중간액이 압력차로 저온재생기까지 갑니다.'],
strong:['strong','M560 178H688V660H656V335H455','sol',[[688,420,90],[656,500,-90]],'저온재생기의 농액이 농액펌프로 저온열교환기를 거쳐 흡수기에 뿌려집니다.'],
stH0:['steam','M935 78H835','ref heat',[[884,78,180]],'고온재생기에서 나온 냉매증기입니다. 냉방 때는 저온재생기로, 난방 때는 A밸브로 갑니다.'],
stH:['steam','M835 78H545V150','ref',[[700,78,180]],'냉방 때 저온재생기로 가는 냉매증기입니다.'],
stL:['steam','M545 150H460a10 10 0 0 0 0 20H535a10 10 0 0 1 0 20H478','ref',[],'저온재생기 관 안의 증기가 중간액에 열을 주고 응축합니다.'],
drain:['ref','M478 190V224H400V200','ref',[],'응축한 냉매가 오리피스를 거쳐 응축기로 갑니다.'],
pa:['steam','M835 78V372H572','heat',[[620,372,180]],'A밸브 배관. 난방 때 증기를 하부 통으로 바로 보냅니다.'],
pc:['mid','M825 590V450H572','heat',[[620,450,180]],'C밸브 배관. 난방 때 뜨거운 용액을 흡수기로 바로 보냅니다.'],
gas:['gas','M1028 650V560','gas',[[1028,622,-90]],'버너로 가는 가스(또는 기름)입니다.'],
exh:['exh','M1150 320H1214V34','gas',[[1214,120,-90]],'연소가스가 연관을 지나 연도로 나갑니다.'],
vb:['air','M556 548H620V850H776','vac',[[620,640,90]],'본체(흡수기, 응축기)의 불응축가스가 나가는 관입니다. No.3 밸브와 저실 노즐로 갈라집니다.'],
vg:['air','M668 850V937','vac',[],'노즐이 본체의 가스를 빨아들이는 관입니다.'],
vs:['weak','M723 690V937','vac',[[723,800,90]],'희액펌프가 저실 노즐로 보내는 흡수액입니다.'],
vr:['weak','M644 983H592','vac',[[604,983,180]],'저실의 흡수액이 흡수기로 되돌아갑니다.'],
v3p:['air','M834 850H900V905','vac',[],'No.3에서 나온 추기 배관입니다.'],
v2p:['air','M756 960H776M834 960H900V905','vac',[],'No.2에서 나온 추기 배관입니다.'],
v1p:['air','M900 905H936M994 905H1008V800H1112V878','vac',[[1066,800,0]],'추기펌프로 가는 배관입니다.']};
const VX={1:[965,905,'메인'],2:[805,960,'저실'],3:[805,850,'본체']};
const pump=(id,x,y,a,n,tx,ty,anc)=>`<g class="lay eq" data-e="${id}" data-l="${n[1]}"><circle class="hlb" cx="${x}" cy="${y}" r="25"/><circle cx="${x}" cy="${y}" r="19" fill="var(--paper)" stroke="var(--ink)" stroke-width="2.5"/><g class="rot"><circle cx="${x}" cy="${y}" r="13" fill="none"/><path d="M${x+11} ${y}L${x-7} ${y-10}V${y+10}Z" fill="${CH_FL[n[2]][1]}" transform="rotate(${a} ${x} ${y})"/></g><path class="kx" d="M${x-15} ${y-15}L${x+15} ${y+15}M${x+15} ${y-15}L${x-15} ${y+15}"/><g class="fx"><rect x="${x-21}" y="${y-38}" width="42" height="18" rx="9"/><text x="${x}" y="${y-24}">투입</text></g><text class="s" x="${tx}" y="${ty}"${anc?` style="text-anchor:${anc}"`:''}>${n[0]}</text></g>`;
const valve=(id,x,y,L,tx,ty,v)=>`<g class="lay eq" data-e="${id}" data-l="heat"><circle class="hlb" cx="${x}" cy="${y}" r="26"/><rect x="${x-18}" y="${y-18}" width="36" height="36" fill="var(--paper)" opacity="0"/><path id="vv${L}" d="${v?`M${x-12} ${y-16}H${x+12}L${x-12} ${y+16}H${x+12}Z`:`M${x-16} ${y-12}V${y+12}L${x+16} ${y-12}V${y+12}Z`}" stroke="var(--ink)" stroke-width="2.5"/><text id="vt${L}" class="s" x="${tx}" y="${ty}" style="text-anchor:start"></text></g>`;
const shell=(id,l,body,t='')=>`<g class="lay eq" data-e="${id}" data-l="${l}">${body}${t}</g>`;
function build(){
  const chev=(x,y0,y1)=>{let d='';for(let y=y0;y<y1;y+=16)d+=`M${x-13} ${y+9}L${x} ${y}L${x+13} ${y+9}`;return`<path d="${d}" fill="none" stroke="var(--dim)" stroke-width="2"/>`},drip=(x0,x1,y,c)=>{let d='';for(let x=x0;x<x1;x+=14)d+=`M${x} ${y+6}V${y+17}`;return`<path d="${d}" stroke="${c}" stroke-width="3" stroke-dasharray="4 4"/>`};
  let o=`<svg id="cSvg" viewBox="0 0 1240 1036" role="img" aria-label="${CU.full} 계통도">`;
  /* 통 */
  o+=shell('cond','ref cw vac','<rect class="hlb" x="292" y="42" width="138" height="171" rx="18"/><path d="M430 205H300V80Q300 50 330 50H430Z" fill="var(--paper)" stroke="var(--ink)" stroke-width="3"/><path d="M301.500 184H430V203.500H301.500Z" fill="#7288ea"/>');
  o+=shell('ltg','ref sol','<rect class="hlb" x="430" y="42" width="138" height="171" rx="18"/><path d="M430 205H560V80Q560 50 530 50H430Z" fill="var(--paper)" stroke="var(--ink)" stroke-width="3"/><path d="M430 138H558.500V203.500H430Z" fill="#0e7a34" opacity=".85"/><path d="M430 128V205" stroke="var(--ink)" stroke-width="3"/>');
  o+=shell('elim','ref',chev(430,56,120)+'<path d="M476 74H384m14 -7l-14 7l14 7" stroke="#d14bb2" stroke-width="3" fill="none" class="vap"/>');
  o+='<g class="lay" data-l="ref cw sol chw heat vac"><path d="M290 312Q290 290 312 290H550Q572 290 572 312V520Q560 598 480 612H380Q300 600 290 520Z" fill="var(--paper)" stroke="var(--ink)" stroke-width="3"/></g><path id="tint" d="M292 312Q292 292 312 292H550Q570 292 570 312V520Q558 596 480 610H380Q302 598 292 520Z" fill="#d14bb2" opacity="0"/>';
  o+=shell('evap','ref chw heat vac','<path class="hlb" d="M284 300V520Q300 606 376 618L430 535V284H300Z"/><path d="M293 536H430L378 610Q306 598 293 536Z" fill="#7288ea"/><path d="M292 300H430V536H292Z" fill="transparent"/>'+drip(312,405,335,'#7288ea'));
  o+=shell('abs','sol cw ref heat vac','<path class="hlb" d="M430 284H578V520Q566 606 480 620L430 616Z"/><path d="M406 572H549Q528 604 480 610.500H380L378 610Z" fill="#e2b500"/><path d="M430 500V536L378 611" stroke="var(--ink)" stroke-width="3" fill="none"/><path d="M430 300H570V560H430Z" fill="transparent"/><rect x="456" y="609" width="48" height="52" fill="#e2b500" stroke="var(--ink)" stroke-width="2.5"/>'+drip(462,560,335,'#0e7a34'));
  o+=shell('elim','ref',chev(430,304,496)+'<path d="M384 556H486m-14 -7l14 7l-14 7" stroke="#d14bb2" stroke-width="3" fill="none" class="vap"/>');
  o+='<g class="lay" data-l="ref cw sol chw heat vac" pointer-events="none"><path id="zBody" d="M292 312Q292 292 312 292H550Q570 292 570 312V520Q558 596 480 610H380Q302 598 292 520ZM301.5 81Q301.5 51.5 330 51.5H429V203.5H301.5Z" fill="#35b6ff" opacity="0"/></g>';
  /* 고온재생기 */
  let tb='';for(let i=0;i<7;i++)tb+=`<rect x="${938+i*27}" y="285" width="17" height="104" rx="8.5" fill="var(--paper)" stroke="var(--ink)" stroke-width="1.6"/>`;
  o+=shell('htg','ref sol heat',`<path class="hlb" d="M927 52H1128V146L1158 176V562Q1158 593 1126 593H929Q897 593 897 562V176L927 146Z"/><path d="M935 60H1120V150L1150 180V560Q1150 585 1125 585H930Q905 585 905 560V180L935 150Z" fill="var(--paper)" stroke="var(--ink)" stroke-width="3"/><path id="dome" d="M937 62H1118V151L1148 181V250H907V181L937 151Z" fill="#d14bb2" opacity=".08"/><path id="htgL" d="M907 250H1148V560Q1148 583 1125 583H930Q907 583 907 560Z" fill="#79b51c"/>${tb}<rect x="942" y="412" width="172" height="148" rx="40" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/>`);
  /* 냉각탑, 부하 */
  o+=shell('ct','cw','<rect class="hlb" x="32" y="42" width="156" height="156" rx="8"/><path d="M52 60H168L180 190H40Z" fill="var(--paper)" stroke="var(--ink)" stroke-width="3"/><path d="M44 168H176L178 188H42Z" fill="#2fb0e4"/><path d="M62 112H158M62 124H158M62 136H158" stroke="var(--dim)" stroke-width="3" stroke-dasharray="8 6"/><g class="rot"><path d="M110 82m-34 0a34 9 0 1 0 68 0a34 9 0 1 0 -68 0" fill="none" opacity="0"/><path d="M80 82H140M110 74V90" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/></g><path class="kx" d="M84 64L136 100M136 64L84 100"/>','<text x="110" y="36">냉각탑</text>');
  o+=shell('load','chw','<rect class="hlb" x="32" y="377" width="156" height="166" rx="8"/><rect x="40" y="385" width="140" height="150" rx="6" fill="var(--paper)" stroke="var(--ink)" stroke-width="3"/>','<text x="110" y="440">AHU · FCU</text><text class="s" x="110" y="466">건물 부하</text><text id="q_ld" class="v" x="110" y="494" style="font-size:16px"></text>');
  /* 배관 */
  for(const id in PIPE){const[f,d,l,a]=PIPE[id];o+=`<g class="lay pp" id="p_${id}" data-e="${id}" data-l="${l}"><path class="cs" d="${d}"/><path class="bs" d="${d}"/><path class="fl" d="${d}" stroke="${CH_FL[f][1]}"/><path class="mvg" d="${d}"/>${a.map(([x,y,r])=>`<path class="ar" d="M11 0L-7 -9V9Z" transform="translate(${x} ${y}) rotate(${r})"/>`).join('')}</g>`}
  o+=shell('lhx','sol','<rect class="hlb" x="630" y="632" width="84" height="98" rx="6"/><rect x="638" y="640" width="68" height="82" rx="4" fill="#0e7a34" stroke="var(--ink)" stroke-width="2.5"/><path d="M672 640V700" stroke="var(--ink)" stroke-width="2.5"/><path d="M638 690H706" stroke="#e2b500" stroke-width="9"/>','<text class="s" x="672" y="757">저온열교환기</text>');
  o+=shell('hhx','sol','<rect class="hlb" x="732" y="632" width="84" height="98" rx="6"/><rect x="740" y="640" width="68" height="82" rx="4" fill="#79b51c" stroke="var(--ink)" stroke-width="2.5"/><path d="M774 640V700" stroke="var(--ink)" stroke-width="2.5"/><path d="M740 690H808" stroke="#e2b500" stroke-width="9"/>','<text class="s" x="786" y="757">고온열교환기</text>');
  if(CU.ehx!==false)o+=shell('ehx','sol gas','<rect class="hlb" x="1166" y="192" width="72" height="80" rx="6"/><rect x="1174" y="200" width="56" height="64" rx="4" fill="#8d9599" stroke="var(--ink)" stroke-width="2.5"/><path d="M1190 200V264" stroke="#e2b500" stroke-width="9"/><path d="M1214 200V264" stroke="#4f575b" stroke-width="9"/><path d="M1197 216H1207M1197 232H1207M1197 248H1207" stroke="var(--ink)" stroke-width="2.5"/>','<text class="s" x="1156" y="96">배기가스</text><text class="s" x="1156" y="114">열교환기</text>');
  o+=shell('dhx','sol ref','<rect class="hlb" x="408" y="206" width="84" height="36" rx="5"/><path d="M462 219H486M462 230H486" stroke="var(--ink)" stroke-width="8"/><path d="M462 219H485M462 230H485" stroke="#e2b500" stroke-width="5"/><rect x="416" y="212" width="46" height="25" rx="3" fill="#a9bcd0" stroke="var(--ink)" stroke-width="2.5"/><path d="M424 224H454" stroke="#7288ea" stroke-width="6"/>','<text class="s" x="439" y="268.5" style="font-size:12px">드레인 열교환기</text>');
  o+=shell('burner','gas','<rect class="hlb" x="985" y="428" width="86" height="136" rx="20"/><g class="flame"><path d="M1028 432C1050 466 1066 490 1060 520C1056 540 1042 548 1028 548C1014 548 1000 540 996 520C990 490 1012 476 1028 432Z" fill="#ef3b1f"/><path d="M1028 480C1040 500 1046 512 1042 528C1040 540 1034 545 1028 545C1022 545 1016 540 1014 528C1010 512 1020 504 1028 480Z" fill="#ffc53d"/></g><rect x="1010" y="548" width="36" height="22" rx="3" fill="#4a4c48"/><path class="kx" d="M1008 484L1048 524M1048 484L1008 524"/>');
  o+=pump('rp',335,690,180,['냉매펌프','ref','ref'],335,728)+pump('wp',480,690,0,[KN.A1,'sol','weak'],480,728)+pump('sp',624,178,0,[KN.A2,'sol','strong'],628,152)+pump('chp',208,520,0,['냉온수펌프','chw','chw'],150,562)+pump('cwp',150,738,0,['냉각수펌프','cw','cw'],150,712);
  o+=valve('va',835,372,'A',860,379,1)+valve('vb',410,650,'B',388,682)+valve('vc',825,450,'C',850,457,1);
  /* 추기장치 */
  o+=shell('tank','vac','<rect class="hlb" x="636" y="917" width="128" height="86" rx="20"/><rect x="644" y="925" width="112" height="70" rx="16" fill="var(--paper)" stroke="var(--ink)" stroke-width="3"/><path d="M645.5 967H754.5V979Q754.5 993.5 740 993.5H660Q645.5 993.5 645.5 979Z" fill="#e2b500"/><rect id="zTank" x="645.5" y="926.5" width="109" height="41" rx="14" fill="#35b6ff" opacity="0"/><g class="bub">'+[676,694,712,732].map((x,i)=>`<circle cx="${x}" cy="975" r="${3+i%2}" fill="#fff" stroke="#8a7a20" style="animation-delay:${i*.35}s"/>`).join('')+'</g><path d="M716 937H730L726 949H720Z" fill="var(--ink)"/>','<text class="s" x="700" y="1017">저실(추기탱크)</text>');
  o+=shell('vsen','vac','<path d="M900 905V820" stroke="var(--ink)" stroke-width="5"/><circle class="hlb" cx="900" cy="806" r="31"/>','');
  o+=shell('trap','vac','<rect class="hlb" x="986" y="822" width="44" height="58" rx="8"/><rect x="992" y="828" width="32" height="46" rx="7" fill="#7f8b8f" stroke="var(--ink)" stroke-width="2.5"/><path d="M1008 838V862m-7 -8l7 8l7 -8" stroke="#fff" stroke-width="2.5" fill="none"/>');
  for(const n of[3,2,1]){const[x,y,l]=VX[n];o+=`<g class="lay eq vv" data-e="v${n}" data-v="${n}" data-l="vac" data-tip="누르면 열고 닫습니다. ${CH_EQ['v'+n].d}"><rect class="hlb" x="${x-40}" y="${y-48}" width="80" height="72" rx="8"/><image id="iv${n}" href="real/vvalve_0.webp" x="${x-34}" y="${y-44}" width="68" height="64"/><text class="s b" x="${n===1?974:x}" y="${n===1?y+40:y-50}">No.${n} ${l} <tspan id="vs${n}">닫힘</tspan></text></g>`}
  o+=`<g class="lay eq vv" data-e="vp" data-v="pump" data-l="vac" data-tip="누르면 켜고 끕니다. ${CH_EQ.vp.d}"><rect class="hlb" x="1024" y="866" width="212" height="144" rx="10"/><image class="vib" href="real/vpump.webp" x="1026" y="870" width="208" height="133"/><text class="s b" x="1140" y="1026">추기펌프 <tspan id="vsP">정지</tspan></text></g>`;
  o+=`<g class="lay eq vv" data-e="vp" data-v="gb" data-l="vac" data-tip="가스밸러스트 밸브를 열고 닫습니다. 추기 전에 닫고 끝나면 엽니다${CH_A.v4?'':'(93쪽)'}."><rect x="1022" y="846" width="78" height="50" fill="transparent"/><text class="s" x="1066" y="862" style="font-size:13px">밸러스트 <tspan id="vsG">열림</tspan></text></g>`;
  /* 계기 */
  const dialG=(id,cx,n,z,M)=>{const A=v=>(-120+240*Math.min(1,Math.sqrt(v/100)))*Math.PI/180,p=(v,R)=>`${(cx+Math.sin(A(v))*R).toFixed(1)} ${(905-Math.cos(A(v))*R).toFixed(1)}`,arc=(a,b,c)=>`<path d="M${p(a,51)}A51 51 0 ${A(b)-A(a)>Math.PI?1:0} 1 ${p(b,51)}" stroke="${c}" stroke-width="8" fill="none"/>`;return`<circle cx="${cx}" cy="905" r="64" fill="var(--paper)" stroke="var(--ink)" stroke-width="3"/><g id="gz_${id}">${arc(0,z[0],'#2aa64f')}${arc(z[0],z[1],'#e0a800')}${arc(z[1],100,'#d5352b')}</g>${M.map(v=>`<text x="${p(v,35).split(' ')[0]}" y="${+p(v,35).split(' ')[1]+4}" style="font-size:12px;font-weight:500">${v}</text>`).join('')}<path id="nd_${id}" d="M${cx} 911V862" stroke="var(--ink)" stroke-width="4" stroke-linecap="round" style="transform-origin:${cx}px 905px"/><circle cx="${cx}" cy="905" r="6" fill="var(--ink)"/><text id="gv_${id}" class="v" x="${cx}" y="950"></text><text x="${cx}" y="828" class="s b">${n}</text>`};
  o+='<g class="lay" data-l="vac" data-e="vsen">'+dialG('b',110,'본체 압력',[15,40],[0,15,40,100])+dialG('t',285,'저실 압력',[24,60],[0,24,60,100])+dialG('l',460,'센서 (배관)',[4,24],[0,4,24,100])+'<text id="vm1" x="28" y="998" style="text-anchor:start;font-size:17px"></text><text id="vm2" x="28" y="1021" style="text-anchor:start;font-size:17px"></text></g>';
  o+='<g pointer-events="none" class="lay" data-l="vac"><circle cx="900" cy="806" r="24" fill="var(--paper)" stroke="var(--ink)" stroke-width="3"/><text id="q_line" x="900" y="811" style="font-size:15px"></text><text class="s" x="900" y="775" style="font-size:14px">진공센서</text></g>';
  /* 이름과 값 */
  const tx=(x,y,t,c='')=>`<text class="${c}" x="${x}" y="${y}">${t}</text>`,val=(id,x,y,c='v',a)=>`<text id="q_${id}" class="${c}" x="${x}" y="${y}"${a?` style="text-anchor:${a}"`:''}></text>`;
  o+='<g pointer-events="none">'+tx(362,36,'<tspan id="nmC"></tspan>')+tx(496,36,'<tspan id="nmL"></tspan>')+tx(346,283,'증발기')+tx(518,283,'흡수기')+tx(1028,46,'고온재생기');
  o+=val('cwo',240,72)+val('cwi',110,680)+val('cho',110,372)+val('chi',110,592)+val('te',352,565,'v w')+val('tc',362,201,'v w')+val('tl',532,234)+val('tg',1028,112)+val('pg',1028,138,'s')+val('ex',1140,34)+val('conc',618,222)+val('hz',CH_A.v4?566:540,716,'s')+val('vac',430,283,'s')+val('u',1046,636,'v','start');
  o+=tx(240,50,'냉각수 출구','s')+tx(110,658,'냉각수 입구','s')+tx(110,350,'<tspan id="nmO">냉수 출구</tspan>','s')+tx(110,614,'<tspan id="nmI">냉수 입구</tspan>','s')+tx(1140,14,'배기가스','s')+'</g></svg>';
  return o}

/* 지금 어디가 흐르는가 */
function flows(){const k=chCool(s),o={R1:s.out.R1};for(const i of['A1','A2','RP','R4'])o[i]=chOn(s,i);const cf=chFlow(s),x={R6:cf.chw,R7:cf.cw,m52CH:!!(cf.chw||s.f.chwf&&chOn(s,'R2')),m52CO:!!(cf.cw||s.f.cwf&&chOn(s,'R3'))},st=s.tg>88&&(s.flame||s.tg>92),m=st||s.flame;
  const mid=k&&o.A1&&s.tg>60,pc=(!k||s.drain)&&(o.A1||s.drain);
  return{weak:o.A1,mid0:mid||pc,mid,strong:k&&o.A2&&!s.vp.crys,stH0:m,stH:k&&m,stL:k&&m,drain:k&&m,utube:k&&(m||o.RP),spray:o.RP,cw1:x.R7,cw2:x.R7,cw3:x.R7,chwi:x.R6,chw:x.R6,chwo:x.R6,pa:(!k||s.drain)&&m,pb:!k&&m,pc,gas:s.flame,exh:s.flame,
    ...vf(),rp:o.RP,wp:o.A1,sp:o.A2,chp:x.m52CH,cwp:x.m52CO,ct:o.R4,burner:s.flame}}
/* 추기 배관: 1 펌프 쪽으로, -1 거꾸로(공기 유입) */
function vf(){const p=s.vp,v=p.v,pull=s.purge&&v[1],back=!s.purge&&v[1],col=chOn(s,'A1')&&p.tank<60&&!v[2]&&s.vp.nc>.3;
  return{vs:chOn(s,'A1'),vr:chOn(s,'A1'),vg:col,vb:v[3]&&pull?1:v[3]&&back?-1:col?1:0,v3p:v[3]&&pull?1:v[3]&&back?-1:0,v2p:v[2]&&pull?1:v[2]&&back?-1:0,v1p:pull?1:back?-1:0,vp:s.purge,tank:col}}
const f1=v=>v.toFixed(1);
const IDLE=new Set('cond ltg dhx sp rp ct cwp mid stH stL drain utube spray strong cw1 cw2 cw3'.split(' '));
function paint(){
  const F=flows(),k=chCool(s),svg=$('cSvg');
  for(const g of svg.querySelectorAll('[data-e]')){const v=F[g.dataset.e];if(g.dataset.e in F){g.classList.toggle('on',!!v);g.classList.toggle('rev',v===-1)}const kk=KEQ[g.dataset.e];if(kk){g.classList.toggle('kl',!!s.kill[kk]);g.classList.toggle('frc',!!s.force[kk])}}
  const ly=(250+(1-s.lv)*250).toFixed(0);if(paint.ly!==ly){paint.ly=ly;$('htgL').setAttribute('d',`M907 ${ly}H1148V560Q1148 583 1125 583H930Q907 583 907 560Z`);$('dome').setAttribute('d',`M937 62H1118V151L1148 181V${ly}H907V181L937 151Z`)}
  const T={cwo:f1(s.cwo)+'℃',cwi:f1(s.cwi)+'℃',cho:s.f.sensor?'****':f1(s.cho)+'℃',chi:f1(s.chi)+'℃',te:f1(s.te)+'℃',tc:f1(s.tc)+'℃',tl:f1(s.tl)+'℃',tg:f1(s.tg)+'℃',pg:(s.pg?Math.round(s.pg):12)+' mmHg',ex:Math.round(s.ex)+'℃',conc:'농도 '+f1(s.conc)+'%',hz:s.out.A1?s.hz+' Hz':'',vac:Math.round(s.vac)+' mmHg',u:'버너밸브 '+Math.round(uVal(s)*100)+'%',ld:s.ahu||s.phase==='stop'?ldTxt():'꺼짐'};
  for(const i in T){const e=$('q_'+i);if(e.textContent!==T[i])e.textContent=T[i]}
  $('dome').setAttribute('opacity',F.stH0?.3:.08);$('tint').setAttribute('opacity',F.pa?.22:0);
  for(const e of svg.querySelectorAll('.vap'))e.style.visibility=F.stL?'visible':'hidden';
  const op=!k||s.drain;for(const L of'ABC'){const o=L==='B'?!k:op;$('vv'+L).setAttribute('fill',o?'#2aa64f':'var(--paper)');$('vt'+L).textContent=L+(o?' 열림':' 닫힘')}
  const p=s.vp,pb=vpBody(s),pull=s.purge&&p.v[1],back=!s.purge&&p.v[1],Z=(id,a,b,n)=>{const e=$(id);e.setAttribute('fill',b||n>8?'#ff5a3c':'#35b6ff');e.setAttribute('opacity',a?.38:b?.34:n>8?Math.min(.3,n/120+.06).toFixed(2):0);e.classList.toggle('pz',!!(a||b))};
  Z('zBody',pull&&p.v[3],back&&p.v[3],p.nc);Z('zTank',pull&&p.v[2],back&&p.v[2],0);
  for(const n of[1,2,3]){const h=`real/vvalve_${p.v[n]?1:0}.webp`,e=$('iv'+n);if(e.getAttribute('href')!==h)e.setAttribute('href',h);$('vs'+n).textContent=p.v[n]?'열림':'닫힘';$('vs'+n).style.fill=p.v[n]?'#2aa64f':''}
  $('vsP').textContent=p.dead?'고착':s.purge?'운전':'정지';$('vsP').style.fill=p.dead?'var(--hot)':s.purge?'#2aa64f':'';$('vsG').textContent=p.gb?'열림':'닫힘';
  const pm=v=>v>=100?String(Math.round(v)):f1(v);for(const[i,v]of[['b',pb],['t',p.tank],['l',p.line]]){$('nd_'+i).style.transform=`rotate(${(-120+240*Math.min(1.03,Math.sqrt(v/100))).toFixed(1)}deg)`;const e=$('gv_'+i);if(e.textContent!==pm(v))e.textContent=pm(v)}
  /* 본체 계기의 정상 범위는 그때 온도의 포화압력에 맞춘다 (27쪽 허용진공압력) */
  const al=Math.round(satP(Math.max(1,s.th))+7);if(paint.al!==al){paint.al=al;const A=v=>(-120+240*Math.min(1,Math.sqrt(v/100)))*Math.PI/180,q=v=>`${(110+Math.sin(A(v))*51).toFixed(1)} ${(905-Math.cos(A(v))*51).toFixed(1)}`,arc=(a,b,c)=>b>a?`<path d="M${q(a)}A51 51 0 ${A(b)-A(a)>Math.PI?1:0} 1 ${q(b)}" stroke="${c}" stroke-width="8" fill="none"/>`:'';const m1=Math.min(99,al),m2=Math.min(100,Math.max(40,al));$('gz_b').innerHTML=arc(0,m1,'#2aa64f')+arc(m1,m2,'#e0a800')+arc(m2,100,'#d5352b')}
  $('q_line').textContent=pm(p.line);const[lv,m]=vpNow(s),w=m.split(' ');let a='',b='';for(const x of w){if(!b&&(a+' '+x).length<=33)a+=(a?' ':'')+x;else b+=(b?' ':'')+x}if($('vm1').textContent!==a||$('vm2').textContent!==b){$('vm1').textContent=a;$('vm2').textContent=b}for(const i of['vm1','vm2'])$(i).style.fill=lv==='bad'?'var(--hot)':'';
  /* 난방 때 쓰지 않는 기기는 흐리게 */
  if(paint.k!==k){paint.k=k;for(const g of svg.querySelectorAll('[data-e]'))g.classList.toggle('idle',!k&&IDLE.has(g.dataset.e));$('nmC').textContent=k?'응축기':'응축기 (쉼)';$('nmL').textContent=k?'저온재생기':'저온재생기 (쉼)'}
  const hc=CH_FL[k?'chw':'hw'][1];for(const i of['chwi','chw','chwo'])$('p_'+i).querySelector('.fl').setAttribute('stroke',hc);
  $('nmO').textContent=k?'냉수 출구':'온수 출구';$('nmI').textContent=k?'냉수 입구':'온수 입구'}
/* 층 고르기와 따라가기 */
const LAY=[['all','전체'],['ref','냉매','#7288ea'],['sol','흡수액','#79b51c'],['cw','냉각수','#2fb0e4'],['chw','냉수','#1f49d6'],['vac','추기·진공','#93a3b8']];
function walk(){
  $('cLay').innerHTML=LAY.map(([i,n,c])=>`<button type="button" data-lay="${i}" aria-pressed="${P.lay===i}">${c?`<i style="background:${i==='chw'&&!chCool(s)?CH_FL.hw[1]:c}"></i>`:''}${i==='chw'&&!chCool(s)?'온수':n}</button>`).join('');
  const W=CH_WALK[s.mode][P.lay],svg=$('cSvg');svg.classList.toggle('pick',!!W);
  if(!W){$('cWalk').innerHTML='<p>기기나 배관을 누르면 설명이 나옵니다. 위에서 냉매나 흡수액을 고르면 흐르는 순서를 따라가며 보여 줍니다.</p>';for(const g of svg.querySelectorAll('.hot'))g.classList.remove('hot');return}
  step=(step+W.length)%W.length;const[t,h,p]=W[step];
  for(const g of svg.querySelectorAll('.lay')){const id=g.dataset.e,l=(g.dataset.l||'').split(' ');g.classList.toggle('hl',l.includes(P.lay)||W.some(w=>hx(w[1],id)));g.classList.toggle('hot',hx(h,id))}
  $('cWalk').innerHTML=`<button type="button" data-w="-1" aria-label="이전">◀</button><p><b>${step+1}/${W.length}</b>${t} ${pg(p)}</p><button type="button" data-w="auto" aria-pressed="${!!auto}">${auto?'멈춤':'자동'}</button><button type="button" data-w="1" aria-label="다음">▶</button>`;
  const e=svg.querySelector('.hot'),b=$('cScroll');if(e&&b.scrollWidth>b.clientWidth+4){const r=e.getBoundingClientRect(),c=b.getBoundingClientRect();b.scrollBy({left:r.left+r.width/2-c.left-c.width/2,top:r.top+r.height/2-c.top-c.height/2,behavior:'smooth'})}}
/* 갈라지기 전의 짧은 배관은 뒤따르는 배관과 함께 보인다 */
const ALI={mid0:['mid','pc'],stH0:['stH','pa']},hx=(h,id)=>h.includes(id)||!!ALI[id]?.some(x=>h.includes(x));
const stopAuto=()=>{clearInterval(auto);auto=null};
function size(){const b=$('cScroll'),fit=Math.min(b.clientWidth/1240,b.clientHeight/1036),k=P.z||(innerWidth<900?Math.max(fit,.56):fit);$('cSvg').style.width=1240*k+'px';$('cSvg').style.height=1036*k+'px'}

/* ---------- 설명창 ---------- */
function sheet(t,h){$('cSheet').innerHTML=`<button type="button" class="x" aria-label="닫기">×</button><h2>${t}</h2>${h}`;$('cSheet').hidden=false;$('cSheet').scrollTop=0}
function eqInfo(id){const e=CH_EQ[id];if(e)return sheet(e.n,`<p>${e.d}</p><ul>${e.l.map(x=>`<li>${x}</li>`).join('')}</ul>${pg(e.pg)}${id==='load'?'<div class="br"><button type="button" class="p" data-tb="bld">건물 부하 바꾸기</button></div>':KEQ[id]&&KPUMP(s.mode).includes(KEQ[id])?`<div class="br">${s.kill[KEQ[id]]||s.force[KEQ[id]]?`<button type="button" class="p" data-k3="${KEQ[id]}" data-v="auto">자동으로 되돌리기</button>`:`<button type="button" class="r" data-k3="${KEQ[id]}" data-v="off">강제 정지</button>${KEQ[id]==='burn'?'<button type="button" data-tb="op" data-sub="set">밸브 수동</button>':`<button type="button" class="o" data-k3="${KEQ[id]}" data-v="on">강제 투입</button>`}`}<button type="button" data-tb="kil">펌프 조작 탭</button></div>`:''}`);
  const p=PIPE[id];if(p){const f=CH_FL[p[0]==='chw'&&!chCool(s)?'hw':p[0]][0];sheet(f+' 배관',`<p>${UT(p[4])}</p><p>${flows()[id]?'지금 흐르고 있습니다.':'지금은 흐르지 않습니다.'}</p>`)}}

/* ---------- 운전 탭 ---------- */
const STG=[['chw','냉온수펌프 기동, 냉수 흐름 확인 (DI1)','30쪽 그림 3-2'],['cw','냉각수펌프 기동, 냉각수 흐름 확인 (DI2)','30쪽 그림 3-2'],['sol','희액펌프, 농액펌프 기동','시점은 매뉴얼에 없어 가정한 값'],['purge','버너 프리퍼지','87쪽. 30초는 가정한 값'],['ign','점화, 4초 안에 화염 확인 (DI7)','64쪽'],['run','운전. 냉수 온도에 맞춰 버너를 조절하고 냉매펌프가 돈다','28쪽. 처음 10분은 밸브 50%로 고정(48쪽 화면 값), 그 뒤 조금씩 조절'],['ahu','AHU, FCU를 켜서 부하를 준다','30쪽'],['low','정지를 누르면 저연소로 1분','29쪽'],['dil','버너 정지, 희석운전 5~20분','29쪽. 끝나는 온도 95℃는 가정한 값'],['end','냉각수펌프, 냉온수펌프 순서로 정지','29, 30쪽']];
const PH={stop:['정지',''],chw:['기동 중','go'],cw:['기동 중','go'],sol:['기동 중','go'],purge:['기동 중','go'],ign:['점화 중','go'],run:['운전 중','rn'],low:['저연소','go'],dil:['정지 희석운전','go'],adil:['이상 희석운전','bad'],edil:['이상 정지 중','bad'],trip:['이상 정지','bad']};
const mm=t=>{t=Math.floor(t);return`${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`};
function sigOut(){const o=s.out,x=chIn(s);return[['냉온수펌프',x.m52CH],['냉각수펌프',x.m52CO],[KN.A1,o.A1],[KN.A2,o.A2],['냉매펌프',o.RP],['버너 화염',s.flame],['냉각탑 팬',o.R4],['알람',o.R1]]}
function trace(){for(const[k,v]of sigOut()){const a=TR.get(k)||TR.set(k,[]).get(k);if(!a.length||a[a.length-1][1]!==!!v)a.push([s.t,!!v])}}
function chart(){const W0=$('cPane').clientWidth-30,w=Math.max(220,W0/FZ),L=84,rh=25,t1=Math.max(600,s.t),t0=Math.max(0,t1-3600),X=t=>L+(t-t0)/(t1-t0)*(w-L-8),stp=(t1-t0)>1800?600:(t1-t0)>900?300:120;let o='',i=0;const nr=TR.size||8;
  for(let t=Math.ceil(t0/stp)*stp;t<=t1;t+=stp)o+=`<path d="M${X(t)} 4V${nr*rh+6}" stroke="var(--line)"/><text x="${X(t)}" y="${nr*rh+21}" text-anchor="middle" font-size="12" fill="var(--dim)">${t/60}분</text>`;
  for(const[k,a]of TR){const y=i++*rh+5;for(let j=0;j<a.length;j++)if(a[j][1]){const e=a[j+1]?.[0]??s.t;if(e>=t0)o+=`<rect x="${X(Math.max(t0,a[j][0]))}" y="${y+3}" width="${Math.max(2,X(e)-X(Math.max(t0,a[j][0])))}" height="15" rx="2" fill="${k==='알람'?'var(--hot)':k==='버너 화염'?'var(--go)':'var(--neu)'}"/>`}o+=`<text x="0" y="${y+15}" font-size="13" fill="var(--ink)">${k}</text>`}
  return`<svg style="display:block;width:${w*FZ}px" viewBox="0 0 ${w} ${nr*rh+26}" role="img" aria-label="기기별 운전 시간표">${o}</svg>`}
/* ---------- 탭 안의 작은 탭: 한 번에 한 가지만 보여 준다 ---------- */
const subs=(id,L)=>{const v=L.some(x=>x[0]===P.sub[id])?P.sub[id]:L[0][0];if(prn)return L.map(x=>`<h3>${x[1]}</h3>${x[2]()}`).join('');
  return`<div class="sbs" role="tablist" aria-label="보기">${L.map(x=>`<button type="button" role="tab" data-sb="${id}" data-v="${x[0]}" aria-selected="${x[0]===v}">${x[1]}</button>`).join('')}</div>${L.find(x=>x[0]===v)[2]()}`};
const eul=w=>{const c=w.charCodeAt(w.length-1)-44032;return w+(c>=0&&c%28?'을':'를')};
const more=(t,b)=>prn?b:`<details class="mo"><summary>${t}</summary>${b}</details>`;
/* 값 하나와 최근 흐름 */
function mini(i,n,u,mn,t0,mark,sub){const H=s.hist.filter(r=>r[0]>=t0),v=H.length?H[H.length-1][i]||0:0,cw=170,h=40;let g='';
  if(H.length>2){let a=1e9,b=-1e9;for(const r of H){a=Math.min(a,r[i]||0);b=Math.max(b,r[i]||0)}if(b-a<mn){const m=(a+b)/2;a=m-mn/2;b=m+mn/2}const T0=H[0][0],T1=Math.max(T0+300,H[H.length-1][0]),X=t=>2+(t-T0)/(T1-T0)*(cw-4),Y=q=>h-3-(q-a)/(b-a)*(h-6);
    g=`<svg viewBox="0 0 ${cw} ${h}" preserveAspectRatio="none" role="img" aria-label="${n} 변화">${mark!=null&&mark>=T0?`<path d="M${X(mark)} 0V${h}" stroke="var(--hot)" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>`:''}<path d="${H.map((r,j)=>(j?'L':'M')+X(r[0]).toFixed(1)+' '+Y(r[i]||0).toFixed(1)).join('')}" fill="none" stroke="var(--neu)" stroke-width="2.2" vector-effect="non-scaling-stroke"/></svg>`}
  return`<div class="kv"><span>${n}</span><b>${i===3||i===7?Math.round(v):f1(v)}<i>${u}</i></b>${g}${sub?`<small>${sub}</small>`:''}</div>`}
function tOp(){const k=chCool(s);return subs('op',[['now','상태',opNow],['set','설정',opSet],['seq','순서',opSeq],['log','기록',opLog],...k?[]:[['site','실제 비교',opSite]]])}
function opNow(){
  const k=chCool(s),t0=s.t-1800,al=k?CH_A.tgC:CH_A.tgH,V=[[k?'냉수 입구':'온수 입구',f1(s.chi)+'℃'],['냉각수 입구',f1(s.cwi)+'℃'],['냉각수 출구',f1(s.cwo)+'℃'],['증발기 냉매',f1(s.te)+'℃'],['응축기 냉매',f1(s.tc)+'℃'],['저온재생기',f1(s.tl)+'℃'],['배기가스',Math.round(s.ex)+'℃'],['고온재생기 압력',Math.round(s.pg||12)+'mmHg'],['가스 사용량',f1(s.gas||0)+'Nm³/h'],[k?'냉방 능력':'난방 능력',k?Math.round(s.q*NP.rt)+'RT':Math.round(s.q*NP.heat/1000)+'Mcal/h'],['건물 부하',ldTxt()],['인버터',s.hz+' Hz']];
  return`${(CU.note?.(s)||[]).map(x=>`<div class="vnow warn">${x}</div>`).join('')}<div class="kvs">${mini(1,k?'냉수 출구':'온수 출구','℃',2,t0,null,`설정 ${k?s.sv:s.hsv}℃`)}${mini(2,'고온재생기','℃',10,t0,null,`경보 ${al}℃`)}${mini(7,'버너 밸브','%',20,t0,null,s.vs.man>=0?'수동 '+s.vs.man+'%':s.flame?'자동 조절':'버너 꺼짐')}${mini(4,'농액 농도','%',1.5,t0,null,'경보 '+CH_A.conc+'%')}</div>
  <div class="br"><button type="button" class="p" data-a="jump">정상 운전 상태로 바로 가기</button><button type="button" data-a="new">처음으로</button></div>${tgBar()}
  <div class="vg">${V.map(([a,b])=>`<div>${a}<b>${b}</b></div>`).join('')}</div>${more('계산 방법',`<p class="nt">${CU.calc||'순서와 경보 값은 매뉴얼을 따랐습니다. 능력, 유량, 연료량은 우리 장비 명판 값이고, 온도와 압력은 흡수액 평형식으로 계산합니다. 오르내리는 빠르기는 가정이라 실제 기기와 다릅니다.'}</p>`)}`}
const sld=(id,n,v,a,b,u,st=1,tx)=>`<div class="sl"><span>${n}</span><input type="range" data-s="${id}" min="${a}" max="${b}" step="${st}" value="${v}" aria-label="${n}"><output data-u="${u}">${tx??v+u}</output></div>`;
function opSet(){
  const k=chCool(s),v=s.vs,B=P.B[s.mode],man=v.man>=0;
  return`<h3>온도</h3>${k?sld('sv','냉수 출구 설정',s.sv,5,15,'℃'):sld('hsv','온수 출구 설정',s.hsv,45,CU.hsvMax,'℃')+sld('hdf','버너켜짐 차이',s.hdf,1,10,'℃')+`<p class="nt">${s.hsv}℃에서 버너가 꺼지고 ${s.hsv-s.hdf}℃에서 다시 켜집니다. ${CU.hNote||''} ${pg(CU.hP||43)}</p>`}
  <div class="rf"><span>건물 부하 <span class="nt">${B.by==='pct'?'% 직접 정함':`${nfm(P.B.py)}평 ${P.B.fl}층, 외기 ${B.to}℃`}</span></span><b>${ldTxt()}</b><button type="button" class="lk" data-tb="bld">바꾸기</button></div>
  <h3>버너 밸브</h3><div class="sg wide" role="group" aria-label="버너 밸브 방식"><button type="button" data-vm="auto" aria-pressed="${!man}">자동 조절</button><button type="button" data-vm="man" aria-pressed="${man}">수동 개도</button></div>
  ${man?sld('vs.man','밸브 개도',v.man,0,100,'%')+'<p class="nt">온도와 상관없이 이 개도로 탑니다. 설정 온도에 닿으면 버너는 꺼집니다.</p>'
   :sld('vs.iv','처음 개도',v.iv,0,50,'%',5)+sld('vs.ih','처음 개도 유지',v.ih,0,30,'분')+sld('vs.mx','최대 개도',v.mx,10,100,'%',5)+sld('vs.sp','여는 빠르기',v.sp,.25,3,'배',.25)}
  ${sld('vs.lim','재생기 온도 상한',v.lim||(k?CH_A.limC:CH_A.limH),k?120:90,k?164:128,'℃')}
  <p class="nt">재생기가 상한 3℃ 앞에 오면 밸브를 더 열지 않고, 넘으면 줄입니다. 수동 개도에서는 적용되지 않습니다.</p>
  <div class="br"><button type="button" data-a="vs0">밸브 설정 처음 값으로</button></div>
  ${more(CU.vsNote?'처음 값을 정한 근거':'매뉴얼과 다른 점',CU.vsNote?`<p class="nt">${CU.vsNote} ${pg(CU.vsNoteP)}</p>`:`<p class="nt">매뉴얼 밸브 화면의 처음 개도는 50%입니다. 그대로 쓰면 재생기가 한꺼번에 뜨거워져 10%에서 시작하도록 바꿨습니다. 현장 화면 값이 있으면 그 값으로 맞추세요. ${pg(48)}</p>`)}`}
function opSeq(){if(CU.STG){const k=chCool(s),L=CU.STG.filter(g=>k||!g[3]),ci=L.findIndex(g=>g[0]===CU.cur(s)),h=x=>k?x:x.replace('냉각수펌프 정지, 희석','희석').replace('. 냉각수펌프 정지 지연은 예시 화면 값 30초(68쪽)','').replace('흡수액펌프 1, 냉매펌프 기동','흡수액펌프 1 기동').replace('냉매펌프 정지, ','').replace('냉수 온도','온수 온도').replace('흡수액펌프 1, 2 정지','흡수액펌프 1 정지').replace('냉수는 희석이','냉온수는 희석이');
  return`<ol class="stg">${L.map((g,i)=>`<li class="${ci<0?'':i<ci?'dn':i===ci?'nw':''}">${h(g[1])}${i===ci&&['run','a2','low','dil'].includes(g[0])?` (${mm(s.pt)})`:''}<small>${/^\d/.test(g[2])?'매뉴얼 ':''}${h(g[2])}</small></li>`).join('')}</ol>`}
  const k=chCool(s),seq=STG.filter(g=>k||!(g[0]==='cw'||g[0]==='ahu')),cur=s.phase==='run'?(s.ahu&&k?'ahu':'run'):s.phase==='adil'||s.phase==='edil'?'dil':s.phase,ci=seq.findIndex(g=>g[0]===cur);
  return`<ol class="stg">${seq.map((g,i)=>`<li class="${ci<0?'':i<ci?'dn':i===ci?'nw':''}">${k?g[1]:g[1].replace('희액펌프, 농액펌프','희액펌프').replace('냉수','온수').replace(' 조절하고 냉매펌프가 돈다',' 조절한다').replace('냉각수펌프, ','')}${i===ci&&['low','dil'].includes(cur)?` (${mm(s.pt)})`:''}<small>${g[2]}</small></li>`).join('')}</ol>`}
function opLog(){return`<h3>기기별 시간표</h3>${chart()}<h3>일어난 일</h3>${s.log.length?`<table class="iot">${s.log.slice(0,40).map(l=>`<tr><td>${mm(l[0])}</td><td${l[2]?' style="color:var(--hot);font-weight:700"':''}>${esc(l[1])}</td></tr>`).join('')}</table>`:'<p class="nt">운전을 누르면 순서대로 기록됩니다.</p>'}`}
/* 고온재생기 온도가 정상 범위인지 */
function tgBar(){const k=chCool(s),a=k?60:50,b=k?175:140,rf=CU.tgR,X=v=>Math.max(0,Math.min(100,(v-a)/(b-a)*100)).toFixed(1),al=k?CH_A.tgC:CH_A.tgH,rt=rf[k?0:1],st=s.tg>=al?'경보 온도입니다.':k&&s.tg>rt+2?'평소보다 높습니다. 냉각수 온도, 진공, 연료량을 보세요.':'정상 범위입니다.';
  return`<div class="tgb"><p><b>고온재생기 ${f1(s.tg)}℃</b> ${st}</p><div class="tgr"><i style="width:${X(s.tg)}%;background:${s.tg>=al-5?'var(--hot)':'var(--go)'}"></i><u style="left:${X(rt)}%"></u><u class="h" style="left:${X(al)}%"></u></div><div class="tgl"><span style="left:${X(rt)}%">${k&&!CH_A.v4?'정격':'보통'} ${rt}</span><span style="left:${X(al)}%">경보 ${al}</span></div></div>`}
/* 실제 화면과 비교 (난방) */
const SITER=[['chi','온수 입구','℃'],['cho','온수 출구','℃'],['tg','고온재생기','℃'],['ex','배기가스 출구','℃'],['uv','버너밸브','%'],['vac','진공압력','mmHg'],['conc','농도','%'],['hz','인버터','Hz'],['tl','저온재생기','℃'],['tc','응축기 냉매','℃'],['te','증발기 냉매','℃'],['cwi','냉각수 입구','℃'],['cwo','냉각수 출구','℃']];
function opSite(){const V=P.site,now={...s,uv:uVal(s)*100,vac:s.vp.line};
  return`<p class="nt">${CU.siteNote||`처음 값은 ${SITE.when} 화면입니다. 지금 화면 숫자로 고친 뒤 시작을 누르면 그 상태에서 이어서 계산합니다.`}</p><div class="br"><button type="button" class="p" data-a="site">실제 값에서 시작</button><button type="button" data-a="site0">처음 값으로</button></div><table class="iot stb"><tr><th>항목</th><th>실제</th><th>계산</th><th>차이</th></tr>${SITER.map(([k,n,u])=>{const i=k==='uv'||k==='vac'||k==='conc'||k==='hz',z=i?1:10,d=Math.round((now[k]-V[k])*z)/z;return`<tr><td>${n}<small>${u}</small></td><td><input type="text" inputmode="decimal" data-bn="site.${k}" value="${V[k]}" aria-label="실제 ${n}"></td><td>${i?Math.round(now[k]):f1(now[k])}</td><td>${d>0?'+':d<0?'−':''}${i?Math.abs(Math.round(d)):f1(Math.abs(d))}</td></tr>`}).join('')}</table>${CU.siteNote?'':more('이 화면을 어떻게 읽었는지','<p class="nt">버너가 막 켜져 재생기가 데워지는 순간으로 보입니다. 온수 출구가 입구보다 0.2℃ 낮아 아직 열이 온수로 넘어가지 않았습니다. 추기밸브가 모두 닫혀 있으면 진공압력은 본체가 아니라 배관에 남은 압력일 수 있습니다.</p>')}`}

/* ---------- 건물 부하 탭 ---------- */
const nfm=v=>Number(v).toLocaleString();
const SEA={cool:'여름 냉방',heat:'겨울 난방'};
let bmSel='';const bm=()=>bmSel||s.mode;
function sea(){return`<div class="sea" role="tablist" aria-label="계절">${['cool','heat'].map(m=>{const r=blCalc(P.B,m),w=P.B[m];return`<button type="button" role="tab" data-bm="${m}" aria-selected="${m===bm()}"><span>${SEA[m]}${m===s.mode?'<em>지금 운전</em>':''}</span><b>${w.by==='pct'?w.pct+'%':nfm(Math.round(r.rt))+'RT'}</b><small class="${r.one>1?'ov':''}">${w.by==='pct'?'한 대당 직접 정함':`${CU.nOne?'':'한 대당 '}${Math.round(r.one*100)}%, ${w.n}대, 외기 ${w.to}℃`}</small></button>`}).join('')}</div>`}
const bSg=(id,L,v)=>`<div class="br">${L.map(([a,b])=>`<button type="button" data-bv="${id}" data-v="${a}" class="${a===v?'p':''}" aria-pressed="${a===v}">${b}</button>`).join('')}</div>`,
  bSl=(id,l,u,a,b,v)=>`<div class="sl"><span>${l}</span><input type="range" data-bs="${id}" min="${a}" max="${b}" value="${v}" aria-label="${l}"><output>${v}${u}</output></div>`,
  bNum=(id,l,u,st)=>`<div class="bn"><span>${l}</span><button type="button" data-bd="${id}" data-dv="${-st}" aria-label="${l} 줄이기">−</button><input type="text" inputmode="decimal" data-bn="${id}" value="${nfm(P.B[id])}" aria-label="${l}"><em>${u}</em><button type="button" data-bd="${id}" data-dv="${st}" aria-label="${l} 늘리기">+</button></div>`;
function tBld(){const m=bm(),k=m==='cool',w=P.B[m],r=blCalc(P.B,m);
  let o=sea()+`<div class="sg wide" role="group" aria-label="부하 정하는 방법"><button type="button" data-bv="${m}.by" data-v="bld" aria-pressed="${w.by==='bld'}">건물로 계산</button><button type="button" data-bv="${m}.by" data-v="pct" aria-pressed="${w.by==='pct'}">% 직접 정하기</button></div>`;
  if(w.by==='pct')return o+bSl(m+'.pct','한 대당 부하율','%',0,120,w.pct)+`<p class="nt">${SEA[m]}에서 명판 능력(${k?NP.rt+'RT':nfm(NP.heat)+'kcal/h'})에 대한 비율입니다.</p>`;
  if(r.kw<=0)o+=`<p class="nt">이 날씨에는 ${k?'냉방':'난방'} 부하가 없습니다.</p>`;else if(r.one>1)o+=`<div class="warn"><p>${w.n}대로는 모자랍니다. ${k?'냉수':'온수'} 온도가 설정까지 ${k?'내려가지':'올라가지'} 않습니다. ${r.need}대가 필요합니다.</p></div>`;
  return o+subs('bld',[['a','공조기',()=>bSl(m+'.ahu','공조기 가동','%',0,100,w.ahu)+bSl(m+'.oa','외기 댐퍼','%',0,100,w.oa)+bSl(m+'.occ','사람 수','%',0,150,w.occ)+bSl(m+'.ti','실내 설정','℃',k?22:16,k?30:26,w.ti)+`<p class="nt">외기 댐퍼 100%는 설계 환기량을 다 들이는 것이고, 사람 수 100%는 설계 인원입니다.</p>${CU.nOne?`<p class="nt">${CU.nOne}</p>`:'<h3>운전 대수</h3>'}`+(CU.nOne?'':bSg(m+'.n',[[1,'1대'],[2,'2대']],w.n)+'<p class="nt">2대면 부하를 똑같이 나누고, 계통도는 그중 한 대를 보여 줍니다. 1호기와 2호기 능력이 같다고 보았습니다.</p>')],
  ['w',k?'여름 날씨':'겨울 날씨',()=>`<div class="br">${(k?BL_WX:BL_WH).map((x,i)=>`<button type="button" data-bw="${i}" class="${Object.keys(x[1]).every(j=>w[j]===x[1][j])?'p':''}">${x[0]}</button>`).join('')}</div>`+bSl(m+'.to','외기 온도','℃',k?15:-20,k?40:18,w.to)+bSl(m+'.rh','외기 습도','%',20,100,w.rh)+bSg(m+'.sky',Object.entries(BL_SKY).map(([a,b])=>[a,b[0]]),w.sky)+(k?`<p class="nt">습구온도 ${f1(r.wb)}℃. 냉각탑은 이 온도 근처까지만 물을 식힐 수 있어 냉각수 온도도 같이 바뀝니다.</p>`:'')],
  ['b','건물',()=>`<p class="nt">여름과 겨울이 함께 쓰는 값입니다.</p>`+bSg('use',Object.entries(BL_USE).map(([a,b])=>[a,b[0]]),P.B.use)+bNum('py','한 층 넓이','평',50)+bNum('fl','층수','층',1)+`<p class="nt">연면적 ${nfm(Math.round(P.B.py*P.B.fl))}평 (${nfm(Math.round(r.A))}㎡), 냉난방 하는 넓이 ${nfm(Math.round(r.Ac))}㎡, 사람 약 ${nfm(r.men)}명</p>`],
  ['d','내역',()=>{const mx=Math.max(1,...r.P.map(p=>Math.abs(p[1])));return`<p>${nfm(Math.round(r.kw))}kW, ${nfm(Math.round(r.kcal/1000))}천 kcal/h, 연면적 1㎡에 ${Math.round(r.wm)}W</p>`+r.P.map(p=>`<div class="bb"><span>${p[0]}</span><b>${p[1]<0?'−':''}${nfm(Math.abs(Math.round(p[1])))}kW</b><i style="width:${(Math.abs(p[1])/mx*100).toFixed(1)}%;${p[1]<0?'opacity:.4':''}"></i></div>`).join('')+'<p class="nt">단열, 창 면적(벽의 40%), 층고 4m, 조명·기기와 외기량은 일반적인 설계 어림값입니다. 실제 건물과 20~30% 차이가 날 수 있으니 기기 선정에는 쓰지 마세요.</p>'}]])}

/* ---------- 펌프 조작 탭 ---------- */
let kv='';
function tKil(){return subs('kil',[['ctl','조작',kCtl],['off','정지하면',kOffT],['on','투입하면',kOnT]])}
const kRun=k=>k==='burn'?s.flame:chOn(s,k)&&(k!=='R2'||chFlow(s).chw||s.f.chwf);
function kCtl(){const L=KPUMP(s.mode),off=s.km!=='on',kk=s.kl&&s.k0&&L.includes(s.kl)?s.kl:'';if(kv!==kk+s.k0?.t+s.km){kv=kk+s.k0?.t+s.km;s.kh=[]}
  let o='';if(s.phase!=='run')o+=`<div class="vnow warn">${s.alarm?'이상으로 멈춘 상태입니다.':'지금은 운전 중이 아닙니다.'} 강제 정지는 운전 중에만 됩니다. <button type="button" class="p" data-a="jump">정상 운전으로</button></div>`;
  o+=`<div class="prs">${L.map(k=>{const r=kRun(k),v=s.kill[k]?'off':s.force[k]?'on':'auto',b=(x,t,d)=>`<button type="button" data-k3="${k}" data-v="${x}" aria-pressed="${v===x}"${d?' disabled':''}>${t}</button>`;return`<div class="prw ${v}"><i class="${r?'r':''}"></i><div><b>${KN[k]}</b><small>${v==='off'?'강제 정지됨':v==='on'?(r?'강제로 돌고 있음':'강제 투입했지만 멈춤'):r?'돌고 있음':'멈춤'}</small></div><div class="sg">${b('auto','자동')}${b('off','정지',v!=='off'&&s.phase!=='run')}${k==='burn'?'<button type="button" data-tb="op" data-sub="set">밸브 수동</button>':b('on','투입')}</div></div>`}).join('')}</div>
  <div class="prw"><div><b>보호 접점</b><small>${s.prot?'과부하와 인터록 접점이 떨어져 제어반이 바로 압니다':'접점이 붙은 채라 제어반이 모릅니다 (커플링 파손, 접점 고장)'}</small></div><div class="sg"><button type="button" data-kp="1" aria-pressed="${s.prot}">정상</button><button type="button" data-kp="0" aria-pressed="${!s.prot}">고장</button></div></div>`;
  if(!kk)return o+'<p class="nt" style="margin-top:12px">정지나 투입을 누르면 무슨 일이 이어지는지 여기에 나옵니다. 계통도에서 펌프를 눌러도 됩니다.</p>';
  const S=off?kSteps(s,kk):fSteps(s,kk),live=off?s.kill[kk]:s.force[kk];s.kh??=[];S.forEach((c,i)=>{if(c[1])s.kh[i]=true});
  if(s.alarm)o+=`<div class="alm"><h3>${CH_FAULT.find(f=>f.id===s.alarm).n}</h3><div class="br">${s.alarm==='chwp'&&!s.spare&&!s.frozen?'<button type="button" class="o" data-a="spare">예비 냉수펌프 기동</button>':''}${s.kill[kk]?`<button type="button" class="p" data-k3="${kk}" data-v="auto">${KN[kk]} 다시 돌리기</button>`:''}<button type="button" data-a="reset">리셋</button><button type="button" data-tb="flt">원인과 조치 보기</button></div></div>`;
  return o+`<h3>${off?`${eul(KN[kk])} 끄면`:`${eul(KN[kk])} 강제로 돌리면`}</h3><p class="nt">${mm(Math.max(0,s.t-s.k0.t))} 지남.${live?'':' 지금은 자동으로 되돌린 뒤입니다.'} 60배로 두면 1초에 1분씩 지나갑니다.</p><ol class="stg chn">${S.map((c,i)=>`<li class="${c[1]?'nw':s.kh[i]?'hd':''}">${c[0]}<small>${c[2]}${c[2]?' · ':''}${srcT(c[3])}</small></li>`).join('')}</ol>${kilChart()}<p class="nt">액면이 줄고 물이 어는 빠르기는 가정입니다. 실제 기기에서 일부러 해 보지 마세요.</p>`}
const acc=(id,h,tag,b)=>{const op=prn||openF===id;return`<div class="fl0${op?' op':''}"><button type="button" data-f="${id}" aria-expanded="${op}"><b>${h}</b>${tag}</button>${op?`<div>${b}</div>`:''}</div>`};
function kOffT(){return KPUMP(s.mode).map(k=>{const t=KTAB[k],h=s.mode==='heat';return acc('k'+k,KN[k],`<span class="tagx ${t[3]==='가장 위험'?'now':t[3]==='높음'?'dil':''}">${t[3]}</span>`,`<dl><dt>제어반</dt><dd>${t[0]}</dd><dt>놔두면</dt><dd>${h?{R2:'본체에 열이 쌓이고 건물은 데워지지 않는다',A1:t[1],burn:'온수가 식는다'}[k]||t[1]:t[1]}</dd><dt>할 일</dt><dd>${h&&k==='R2'?'온수를 다시 흘린다':t[2]}</dd></dl>${pg(t[4])}`)}).join('')+'<div class="rf" style="margin-top:8px"><span>추기펌프는 밸브를 연 채 끄면 공기가 들어갑니다.</span><button type="button" class="lk" data-tb="vac">추기·진공</button></div>'}
function kOnT(){return'<p class="nt">강제 투입은 제어반 명령과 상관없이 전자접촉기를 손으로 붙인 상태입니다. 과부하와 액면 보호를 건너뛰므로 점검할 때만 잠깐 씁니다.</p>'+KPUMP(s.mode).filter(k=>FTAB[k]).map(k=>{const t=FTAB[k];return acc('w'+k,KN[k],'',`<dl><dt>쓰는 때</dt><dd>${t[0]}</dd><dt>주의</dt><dd>${t[1]}</dd></dl>${pg(t[2])}`)}).join('')}
function kilChart(){const z=s.k0,t0=z.t-300;if(s.hist.filter(r=>r[0]>=t0).length<3)return'';return`<div class="kvs">${mini(1,chCool(s)?'냉수 출구':'온수 출구','℃',2,t0,z.t)}${mini(2,'고온재생기','℃',10,t0,z.t)}${mini(3,'고온재생기 압력','mmHg',60,t0,z.t)}${mini(4,'농액 농도','%',1.5,t0,z.t)}</div>`}

/* ---------- 제어회로 탭 ---------- */
const RI={R1:['알람 릴레이','DO12 → 201번',['R1 a접점: 부저 회로 211번','R1 b접점: 버너 개도 신호 403A-403을 끊음','R1 a접점: 외부 단자 303-304로 이상 신호']],R2:['냉수펌프·운전 릴레이','DO7 → 202번',['R2 접점: 305-306으로 냉수펌프 기동','R2 접점: 301-302로 운전/정지 상태 신호','운전램프 GL2와 나란히 켜집니다']],R3:['냉각수펌프 릴레이','DO6 → 203번',['R3 접점: 307-308로 냉각수펌프 기동']],R4:['냉각탑 팬 릴레이','DO5 → 204번',['R4 접점: 309-310으로 냉각탑 팬 기동']],R5:['버너 운전 릴레이','DO1 → 208번',['R5 접점 221-222: 버너 배선박스로 운전 신호']],R6:['냉수흐름 릴레이','R2 → 52CH → 331 → FS1 → 212A',['R6 a접점: 161번으로 DI1에 냉수흐름 신호','펌프 접점과 유량스위치가 둘 다 붙어야 붙습니다','91쪽에는 299-300 전열관 누설 신호에도 R6으로 적혀 있어 현장 확인이 필요합니다']],R7:['냉각수흐름 릴레이','R2 → 52CO → 332 → FS2 → 213A',['R7 a접점: 162번으로 DI2에 냉각수흐름 신호']],R8:['원격운전 릴레이','R2 → 5Y1 → 330',['R8 a접점: 163번으로 DI3에 원격운전 신호']],R9:['경유버너 고/저 연소 릴레이','DO2 → 207번',['R9 접점 223-224: 경유버너 HIGH/LOW','91쪽에는 311-312 현지/원격 상태에도 R9로 적혀 있어 현장 확인이 필요합니다']],
'88A1':['희액펌프 전자접촉기','DO8 → 200번',['코일과 나란히 서지킬러가 붙어 있습니다']],'88A2':['농액펌프 전자접촉기','DO4 → 205번',['과부하 51A2는 166번으로 DI6에 들어갑니다']],'88R':['냉매펌프 전자접촉기','DO3 → 206번',['과부하 51R1은 164번으로 DI4에 들어갑니다']],'88P':['추기펌프 전자접촉기','43P1 → 210 → 51V1 → 210A',['판넬 PURGE PUMP 스위치로 직접 켭니다','88P a접점: 추기펌프 운전램프 GL3(209번)']],
GL1:['전원램프','215번',['제어전원 DC24V가 살아 있으면 켜집니다']],GL2:['운전램프','202번',['냉수펌프 릴레이 R2와 한 선에 물려 있습니다. 그래서 정지를 눌러도 희석운전이 끝나 냉수펌프가 멈출 때까지 켜져 있습니다']],GL3:['추기펌프 운전램프','88P → 209번',[]],RL4:['알람램프','201번',['R1과 나란히 켜집니다. 도면 글자가 흐려 이름은 RL4로 읽었습니다']],BZ:['알람 부저','R1 → 211 → 43P2 → 211A',['BUZZER STOP 스위치(43P2)로 소리만 끕니다. 알람은 그대로 남습니다']],
'43P1':['추기펌프 스위치','판넬 PURGE PUMP STOP/START',['여기를 눌러 켜고 끌 수 있습니다']],'43P2':['부저 정지 스위치','판넬 BUZZER STOP',['눌러서 부저를 끄거나 켤 수 있습니다']],'51V1':['추기펌프 써멀릴레이','b접점',['과부하면 떨어져 88P를 끕니다']],'52CH':['냉수펌프 확인 접점','외부 단자 R2-331',['냉수펌프 전자접촉기의 보조접점입니다. 무전압 접점으로 꼭 연결해야 합니다(36, 91쪽)']],'52CO':['냉각수펌프 확인 접점','외부 단자 R2-332',['냉각수펌프 전자접촉기의 보조접점입니다. 꼭 연결해야 합니다(91쪽)']],'5Y1':['원격 운전 접점','외부 단자 R2-330',['눌러서 원격 신호를 넣어 볼 수 있습니다']],FS1:['냉수 유량스위치','331 → 212A',['물이 흐르면 붙습니다. 동파와 직접 관계되므로 임의로 조정하지 않습니다(60쪽)']],FS2:['냉각수 유량스위치','332 → 213A',['선택사양입니다(63쪽)']],
'51R1':['냉매펌프 써멀릴레이','164번 → DI4',['도면에 b접점 기호로 그려져 있습니다']],'51A2':['농액펌프 써멀릴레이','166번 → DI6',['도면에 b접점 기호로 그려져 있습니다']],'LS2(H)':['고온재생기 액면릴레이 (고)','165번 → DI5',['전극봉으로 액면을 봅니다. 단자 10-1']],'LS1(L)':['고온재생기 액면릴레이 (저)','168번 → DI10',['전극봉으로 액면을 봅니다. 단자 10-11']],PS:['고온재생기 압력스위치','167번 → DI8',['압력이 0kg/㎠(게이지) 이상이면 동작합니다']],'1rc':['버너 착화 접점','버너 213-416 → 401번 → DI7',['화염이 확인되면 붙습니다']],'1rb':['버너 이상 접점','버너 134-COM → 402번 → DI9',['착화 실패, 가스압력, 송풍기 과열 같은 버너 쪽 이상을 한꺼번에 알립니다']],
R10:['자동추기 운전 릴레이','DO10 → 230번',['옵션']],R11:['추기밸브 릴레이','DO11 → 231번',['옵션']],R12:['추기 자동 릴레이','235번',['R12 접점: 169번으로 DI11에 자동추기 신호']],R13:['추기 수동 릴레이','236번',['R13 a접점 2개: 추기펌프(232)와 전동밸브(238)를 함께 켭니다']],R14:['추기 정지 릴레이','237번',['R14 b접점 2개가 추기펌프와 전동밸브를 끊습니다']],R15:['전동밸브 릴레이','239번',['a접점: 솔레노이드(240)와 전동밸브 열림','b접점: 전동밸브 닫힘']],SOL:['추기펌프 솔레노이드밸브','240번',[]],SEL:['추기 선택스위치','AUTO / MANUAL / OFF',['아래 버튼으로 바꿔 보세요']]};
const C=(n,k,on)=>({n,k,on:!!on}),LD=(n,k='R')=>({n,k});
function rungs(){const o=s.out,x=chIn(s),f=s.f,R5=o.burn,P88=s.purge;
  const G=[['DC24V 출력','P24','N24',[
    ['전원램프',[],['215'],[LD('GL1','L')]],['알람',[C('DO12','DO',o.R1)],['201'],[LD('R1'),LD('RL4','L')]],['냉수펌프 운전',[C('DO7','DO',o.R2)],['202'],[LD('R2'),LD('GL2','L')]],['냉각수펌프 운전',[C('DO6','DO',o.R3)],['203'],[LD('R3')]],['냉각탑 팬',[C('DO5','DO',o.R4)],['204'],[LD('R4')]],['버너 운전',[C('DO1','DO',R5)],['208'],[LD('R5')]],['추기펌프 램프',[C('88P','a',P88)],['209'],[LD('GL3','L')]]]],
  ['AC220V 회로','R2','T2',[
    ['희액펌프',[C('DO8','DO',o.A1)],['200'],[LD('88A1')]],['농액펌프',[C('DO4','DO',o.A2)],['205'],[LD('88A2')]],['냉매펌프',[C('DO3','DO',o.RP)],['206'],[LD('88R')]],['경유버너 고/저',[C('DO2','DO',false)],['207'],[LD('R9')]],
    ['추기펌프',[C('43P1','s',s.purge||s.vp.dead),C('51V1','b',!s.vp.dead)],['210','210A'],[LD('88P')]],['알람 부저',[C('R1','a',o.R1),C('43P2','s',s.buz)],['211','211A'],[LD('BZ','B')]],['냉수흐름 감지',[C('52CH','e',x.m52CH),C('FS1','f',x.FS1)],['331','212A'],[LD('R6')]],['냉각수흐름 감지',[C('52CO','e',x.m52CO),C('FS2','f',x.FS2)],['332','213A'],[LD('R7')]],['원격운전',[C('5Y1','e',s.remote)],['330'],[LD('R8')]]]],
  ['컨트롤러 입력','P24','DI',[
    ['냉수흐름',[C('R6','a',x.R6)],['161'],[LD('DI1','D')]],['냉각수흐름',[C('R7','a',x.R7)],['162'],[LD('DI2','D')]],['원격운전',[C('R8','a',x.R8)],['163'],[LD('DI3','D')]],['냉매펌프 이상',[C('51R1','b',!f.rpol)],['164'],[LD('DI4','D')]],['액면 고',[C('LS2(H)','a',s.lv>1.3)],['165'],[LD('DI5','D')]],['농액펌프 이상',[C('51A2','b',!f.spol)],['166'],[LD('DI6','D')]],['버너 착화',[C('1rc','e',s.flame)],['401'],[LD('DI7','D')]],['압력스위치',[C('PS','b',!(s.pg>=760))],['167'],[LD('DI8','D')]],['버너 이상',[C('1rb','e',!!(f.burn||f.gas||f.blow||f.ign&&s.alarm==='ign'))],['402'],[LD('DI9','D')]],['액면 저',[C('LS1(L)','b',!f.level)],['168'],[LD('DI10','D')]]]]];
  const M=opt.sel==='M',O=opt.sel==='O',A=opt.sel==='A',g=A&&opt.go,p=(M||g)&&!O,v=p;
  G.push(['자동추기 (옵션)','R2','T2',[['추기펌프',[{par:[C('R13','a',M),C('R10','a',g)]},C('R14','b',!O),C('51V1','b',true)],['232','233','234'],[LD('88P')]],['자동',[C('SEL','s',A)],['235'],[LD('R12')]],['수동',[C('SEL','s',M)],['236'],[LD('R13')]],['정지',[C('SEL','s',O)],['237'],[LD('R14')]],['전동밸브',[{par:[C('R13','a',M),C('R11','a',g)]},C('R14','b',!O)],['238','239'],[LD('R15')]],['추기 SOL',[C('R15','a',v)],['240'],[LD('SOL','V')]]]]);
  return G}
function lad([name,T,B,rs]){
  const n=Math.max(...rs.map(r=>r[1].length)),H0=34,EH=62,yL=H0+n*EH+34,yB=yL+62;let x=30,o='';const hot='var(--hot)',neu='var(--neu)',ink='var(--ink)',DI=B==='DI';
  const con=(c,cx,y,live)=>{const col=live&&c.on?hot:live?hot:ink,c2=live&&c.on?hot:ink,y1=y+18,y2=y+44;let sh='';
    if(c.k==='a')sh=`<path d="M${cx+(c.on?0:9)} ${y1-4}V${y2+4}" stroke="${c.on?hot:ink}" stroke-width="3.5"/>`;
    else if(c.k==='b')sh=`<path d="M${cx-(c.on?0:12)} ${y1-4}V${y2+4}" stroke="${c.on?(live?hot:ink):ink}" stroke-width="3.5"/><path d="M${cx-6} ${(y1+y2)/2+6}L${cx+6} ${(y1+y2)/2-6}" stroke="${ink}" stroke-width="2"/>`;
    else if(c.k==='DO')sh=`<rect x="${cx-22}" y="${y1-8}" width="44" height="42" rx="4" fill="${c.on?'light-dark(#fff0d6,#40300c)':'var(--soft)'}" stroke="${ink}" stroke-width="1.6"/><path d="M${cx} ${y1+2}V${y1+6}M${cx} ${y1+6}L${cx+(c.on?0:9)} ${y2-6}M${cx} ${y2-6}V${y2+2}" stroke="${c.on?hot:ink}" stroke-width="3"/>`;
    else sh=`<path d="M${cx} ${y2}L${c.on?cx:cx+12} ${c.on?y1:y1+2}" stroke="${c.on?hot:ink}" stroke-width="3.5"/>${c.k==='f'?`<path d="M${cx+8} ${y1+18}l10 5v-10z" fill="none" stroke="${ink}" stroke-width="1.6"/>`:''}${c.k==='e'?`<rect x="${cx-9}" y="${y1-9}" width="18" height="${y2-y1+18}" fill="none" stroke="var(--dim)" stroke-dasharray="3 3"/>`:''}`;
    return`<g data-r="${esc(c.n)}"><rect x="${cx-34}" y="${y}" width="68" height="${EH}" fill="transparent"/><path d="M${cx} ${y}V${y1}" stroke="${live?hot:ink}" stroke-width="${live?3.5:1.8}"/><path d="M${cx} ${y2}V${y+EH}" stroke="${live&&c.on?hot:ink}" stroke-width="${live&&c.on?3.5:1.8}"/>${sh}${c.k==='DO'?'':`<circle cx="${cx}" cy="${y1}" r="3.4" fill="var(--paper)" stroke="${ink}" stroke-width="1.6"/><circle cx="${cx}" cy="${y2}" r="3.4" fill="var(--paper)" stroke="${ink}" stroke-width="1.6"/>`}<text x="${cx-(c.k==='DO'?27:12)}" y="${(y1+y2)/2+(c.k==='DO'?0:4)}" style="text-anchor:end">${esc(c.n)}</text></g>`};
  for(const[lab,ser,w,ld]of rs){const two=ld.length>1,par=ser.some(e=>e.par),cx=x+44;let y=H0,live=true;const wd=par||two?128:90;
    o+=`<circle cx="${cx}" cy="${H0}" r="3.6" fill="${ink}"/>`;
    ser.forEach((e,i)=>{if(e.par){const on=e.par.some(c=>c.on);o+=e.par.map((c,j)=>con(c,cx+j*58,y,live)).join('')+`<circle cx="${cx+58}" cy="${H0}" r="3.6" fill="${ink}"/><path d="M${cx+58} ${y+EH}H${cx}" stroke="${live&&on?hot:ink}" stroke-width="${live&&on?3.5:1.8}"/>`;live=live&&on}else{o+=con(e,cx,y,live);live=live&&e.on}y+=EH;
      o+=`<text class="n" x="${cx+5}" y="${y+(e.par?15:i<ser.length-1?4:13)}" style="text-anchor:start">${w[i]||''}</text>`});
    if(!ser.length)o+=`<text class="n" x="${cx+5}" y="${yL-12}" style="text-anchor:start">${w[0]}</text>`;
    const col=live?hot:ink,sw=live?3.5:1.8;o+=`<path d="M${cx} ${y}V${yL-15}" stroke="${col}" stroke-width="${sw}"/>`;
    ld.forEach((l,j)=>{const lx=cx+j*52;if(j)o+=`<path d="M${cx} ${yL-28}H${lx}V${yL-15}" stroke="${col}" stroke-width="${sw}" fill="none"/>`;
      const lit=live,fill=l.k==='L'?(lit?(l.n==='RL4'?'#ff4b3e':'#3ccf63'):'var(--paper)'):l.k==='D'?(lit?'light-dark(#d7f2de,#123b20)':'var(--soft)'):lit?'light-dark(#ffd9b8,#5a2c0c)':'var(--paper)';
      o+=`<g data-r="${esc(l.n)}">${l.k==='D'?`<rect x="${lx-25}" y="${yL-15}" width="50" height="32" rx="4" fill="${fill}" stroke="${ink}" stroke-width="2"/>`:`${l.k==='L'?`<path d="M${lx-15} ${yL-14}l30 30m0 -30l-30 30" stroke="${ink}" stroke-width="2"/>`:''}<circle cx="${lx}" cy="${yL+1}" r="17" fill="${fill}" stroke="${ink}" stroke-width="2"/>`}<text x="${lx}" y="${yL+5}" style="font-size:${l.n.length>3?11.5:13}px;fill:${l.k==='L'&&lit?'#111':ink}">${esc(l.n)}</text></g>`;
      if(!DI)o+=`<path d="M${lx} ${yL+18}V${yB}" stroke="${lit?neu:ink}" stroke-width="${lit?3.5:1.8}"/><circle cx="${lx}" cy="${yB}" r="3.6" fill="${ink}"/>`});
    o+=`<text class="n" x="${cx+(two?26:0)}" y="${(DI?yL:yB)+(DI?36:20)}">${lab}</text>`;x+=wd}
  const W=x+8;o=`<path d="M22 ${H0}H${W-8}" stroke="${hot}" stroke-width="3"/><text x="8" y="${H0-10}" style="text-anchor:start">${T}</text>${DI?'':`<path d="M22 ${yB}H${W-8}" stroke="${neu}" stroke-width="3"/><text x="4" y="${yB-8}" style="text-anchor:start">${B}</text>`}`+o;
  const h=(DI?yL+46:yB+28);return`<div class="lad"><svg width="${W*FZ}" height="${h*FZ}" viewBox="0 0 ${W} ${h}" role="img" aria-label="${name} 회로도">${o}</svg></div>`}
function tCir(){if(CU.rungs)return subs('cir',CU.rungs(s,opt,C,LD).map((g,i)=>['g'+i,CU.cirT[i],()=>lad(g)+`<p class="nt">붉은 선은 전기가 가는 곳, 숫자는 도면의 선번호입니다. 부품을 누르면 접점이 어디에 쓰이는지 나옵니다. ${CU.cirN[i]} ${pu(90)}</p>`]));const G=rungs(),w=x=>`<div class="warn"><p>${x}</p></div>`;return subs('cir',G.map((g,i)=>['g'+i,['출력 (DC24V)','AC220V','입력 (DI)','자동추기'][i],()=>lad(g)+(i===3?`<div class="br"><button type="button" data-o="A" class="${opt.sel==='A'?'p':''}">AUTO</button><button type="button" data-o="M" class="${opt.sel==='M'?'p':''}">MANUAL</button><button type="button" data-o="O" class="${opt.sel==='O'?'p':''}">OFF</button>${opt.sel==='A'?`<button type="button" data-o="go">${opt.go?'컨트롤러 추기 신호 끄기':'컨트롤러 추기 신호 넣기'}</button>`:''}</div>`:'')+`<p class="nt">붉은 선은 전기가 가는 곳, 숫자는 선번호입니다. 부품을 누르면 접점이 어디에 쓰이는지 나옵니다. ${pg(90)}</p>`+(i===2?w('51R1, 51A2는 도면에 b접점으로 그려져 있는데, 42쪽 화면 설명은 정상일 때 표시가 꺼진 것으로 나옵니다. 컨트롤러가 뒤집어 표시하는 것으로 보입니다.')+w('PS, LS1, LS2, 1rb가 평상시 붙는지 떨어지는지는 도면만으로 확정할 수 없어, 고장 때 상태가 바뀌는 것만 나타냈습니다. 실측이 우선입니다.'):'')]))}

/* ---------- 이상 탭 ---------- */
const FGs=()=>[...new Set(CH_FAULT.map(f=>f.g))];
const okF=f=>s.mode===(f.m||'cool');
const ST={now:'즉시 정지',dil:'희석 후 정지',evap:'냉수펌프만 남김',warn:'표시'};
function tFlt(){
  let o='';const A=s.alarm&&CH_FAULT.find(f=>f.id===s.alarm);
  if(A){o+=`<div class="alm"><h3>${A.n}</h3><p>${s.frozen?'증발기 관이 얼어 동파했습니다. 작업 순서 탭의 "동파가 났을 때"를 보세요.':s.phase==='trip'?(s.f[s.alarm]?'정지했습니다. 원인을 해결한 뒤 리셋하세요.':'원인이 없어졌습니다. 리셋할 수 있습니다.'):`희석운전 중 (${mm(s.pt)}). 끝나야 리셋됩니다.`}</p>`;
    if(A.stop==='now'&&!chIn(s).R6&&!s.frozen&&!s.drain)o+=`<p><b>지금 할 일: 냉수를 다시 흐르게 하세요.</b> 관 안의 냉수 ${f1(Math.max(0,s.tw))}℃, 고온재생기 ${f1(s.tg)}℃</p><div class="gau"><i style="width:${Math.max(0,Math.min(100,s.tw/12*100))}%"></i></div><p class="nt">막대가 다 줄면 동파입니다. 줄어드는 빠르기는 가정한 값입니다.</p>`;
    o+=`<div class="br">${A.stop==='now'&&!s.spare&&!s.frozen?'<button type="button" class="o" data-a="spare">예비 냉수펌프 기동</button><button type="button" data-a="drain">A, C밸브 열고 냉수 드레인</button>':''}${s.f[s.alarm]?'<button type="button" class="p" data-a="fix">원인 해결</button>':''}<button type="button" data-a="reset">리셋</button><button type="button" data-a="buz">${s.buz?'부저 정지':'부저 켜기'}</button>${s.frozen?'<button type="button" class="p" data-a="new">처음으로</button>':''}</div></div>`}
  return o+subs('flt',[...FGs().map((g,i)=>['f'+i,g,()=>CH_FAULT.filter(f=>f.g===g).map(f=>acc(f.id,f.n,`<span class="tagx ${f.stop}">${ST[f.stop]}</span>`,`<div class="br"><button type="button" class="r" data-t="${f.id}"${okF(f)?'':' disabled'}>운전 중에 이 고장 내기</button>${pg(f.pg)}</div>${okF(f)?'':`<p class="nt">이 고장 실습은 ${f.m==='heat'?'난방':'냉방'} 모드에서 할 수 있습니다.</p>`}<dl><dt>조건</dt><dd>${f.cond}</dd><dt>신호</dt><dd>${f.sig}</dd><dt>원인</dt><dd><ul>${f.cause.map(x=>`<li>${x}</li>`).join('')}</ul></dd><dt>조치</dt><dd><ul>${f.fix.map(x=>`<li>${x}</li>`).join('')}</ul></dd></dl>${f.danger?`<div class="warn"><p>${f.danger}</p></div>`:''}`)).join('')+'<p class="nt" style="margin-top:10px">하나를 고르면 원인과 조치가 나오고, 고장을 내면 어느 기기가 어떤 순서로 멈추는지 볼 수 있습니다.</p>'+(CU.fltNote?`<p class="nt">${CU.fltNote}</p>`:'')]),
    ['etc','경보 없는 증상',()=>CH_ETC.map((e,i)=>acc('e'+i,e[0],'',`<dl><dt>원인</dt><dd><ul>${e[2].map(x=>`<li>${x}</li>`).join('')}</ul></dd><dt>조치</dt><dd><ul>${e[3].map(x=>`<li>${x}</li>`).join('')}</ul></dd></dl>${pg(e[1])}`)).join('')]])}

/* ---------- 작업 순서 탭 ---------- */
function tProc(){
  const p=CH_PROC.find(p=>p.id===proc);
  if(!p)return subs('proc',[...new Set(CH_PROC.map(p=>p.g))].map((g,i)=>['p'+i,g,()=>CH_PROC.filter(p=>p.g===g).map(p=>{const n=(P.ck[p.id]||[]).filter(Boolean).length;return`<div class="fl0"><button type="button" data-p="${p.id}"><b>${p.n}</b><span class="nt">${n?`${n}/${p.s.length} 확인`:p.s.length+'단계'}</span></button></div>`}).join('')]));
  const c=P.ck[p.id]||[];let o=`<div class="br"><button type="button" data-p="">◀ 목록</button><button type="button" data-a="ck0">확인 표시 지우기</button></div><h3 style="font-size:19px">${p.n}</h3>`;
  if(p.w)o+=`<div class="warn">${p.w.map(w=>`<p>${w}</p>`).join('')}</div>`;
  o+=`<ul class="ck">${p.s.map((t,i)=>`<li><button type="button" class="${c[i]?'on':''}" data-c="${i}" aria-pressed="${!!c[i]}"><i>${c[i]?'✓':i+1}</i><span>${t}</span></button></li>`).join('')}</ul><p style="margin-top:10px">${pg(p.pg)}</p>`;
  if(p.purge)o+=`<div class="br"><button type="button" class="p" data-pr="${p.purge}">계통도에서 밸브를 직접 눌러 해 보기</button></div>`;
  return o}
/* ---------- 추기·진공 탭 ---------- */
const SCN=[['off','밸브를 연 채 펌프를 끄면','본체 추기를 하다가 밸브를 닫지 않고 펌프부터 끈 경우'],['forget','No.3만 닫고 No.1을 잊으면','No.1이 열린 채 펌프를 끄고, 다음에 No.3을 연 경우'],['v2hi','본체 45mmHg인데 No.2를 열면','본체 추기를 먼저 하지 않은 경우'],['heat','난방 운전 중에 추기하면','본체가 뜨거운 증기로 차 있는 경우'],['skip','추기를 며칠 거르면','저실이 꽉 차고 본체에 가스가 쌓인 경우']];
let scT=[];
function scene(id){for(const x of scT)clearTimeout(x);scT=[];if(id==='heat'){P.mode='heat'}else P.mode='cool';reset();chJump(s);TR=new Map;trace();P.spd=60;const p=s.vp,at=(ms,f)=>scT.push(setTimeout(()=>{if(isOpen){f();paint();pane(true)}},ms));walk();P.tab='vac';P.sub.vac='ch';p.gb=false;
  const D=a=>vpDo(s,a);
  if(id==='skip'){p.gas=59;p.tank=64;p.nc=17;vpEv(s,'skip','bad','추기를 며칠 거른 상태입니다. 저실이 꽉 차 더 모이지 않고 본체에 가스가 쌓였습니다.',74)}
  else if(id==='v2hi'){p.nc=39;at(400,()=>D('pump'));at(1200,()=>D(1));at(3200,()=>D(2))}
  else if(id==='heat'){at(400,()=>D('pump'));at(1200,()=>D(1));at(3200,()=>D(3))}
  else if(id==='off'){at(400,()=>D('pump'));at(1200,()=>D(1));at(3000,()=>D(3));at(6000,()=>D('pump'))}
  else{at(400,()=>D('pump'));at(1200,()=>D(1));at(3000,()=>D(3));at(5000,()=>D(3));at(5800,()=>D('pump'));at(9500,()=>D(3))}
  save();bar()}
function tVac(){const p=s.vp,[lv,m]=vpNow(s),pb=vpBody(s),g=p.g,ctl=(a,n,on,x)=>`<button type="button" data-d="${a}" aria-pressed="${on}" class="${on?'o':''}">${n} <b>${x}</b></button>`,pm=v=>v>=100?Math.round(v):f1(v);
  p.hit??=[];const C=vpChain(s);C.forEach((c,i)=>{if(c[1])p.hit[i]=true});if(p.nc<3&&!p.crys&&s.phase==='stop'&&!s.alarm)p.hit=[];
  const top=`<div class="vnow ${lv}">${m}</div>`,btn=`<div class="br">${ctl('pump','추기펌프',s.purge,p.dead?'고착':s.purge?'운전':'정지')}${ctl(1,'No.1 메인',p.v[1],p.v[1]?'열림':'닫힘')}${ctl(2,'No.2 저실',p.v[2],p.v[2]?'열림':'닫힘')}${ctl(3,'No.3 본체',p.v[3],p.v[3]?'열림':'닫힘')}${ctl('gb','가스밸러스트',p.gb,p.gb?'열림':'닫힘')}</div>`,
    act=(p.dead||p.water>.1||p.sol>.1||p.crys||s.phase==='stop'?`<div class="br">${p.dead||p.water>.1||p.sol>.1?'<button type="button" class="p" data-a="oil">트랩 물 빼고 오일 교환</button>':''}${p.crys?'<button type="button" class="p" data-a="melt">결정 녹이기 (저연소, 블로우다운)</button>':''}${s.phase==='stop'&&!s.alarm?'<button type="button" data-a="jump">정상 운전 상태로 바로 가기</button>':''}</div>`:'')+(s.phase==='stop'||s.phase==='run'?'<div class="br"><button type="button" data-a="cold">정지 후 식은 상태로 바꾸기</button></div>':''),
    vals=`<div class="vg"><div>본체 압력<b>${pm(pb)}</b></div><div>온도로 정해진 압력<b>${pm(pb-p.nc)}</b></div><div>들어간 공기<b>${f1(p.nc)}</b></div><div>저실 압력<b>${pm(p.tank)}</b></div><div>센서 (배관)<b>${pm(p.line)}</b></div><div>펌프 오일<b style="${p.sol>.1||p.water>.2?'color:var(--hot)':''}">${p.sol>.1?'흡수액 섞임':p.water>.2?'물 섞임':'정상'}</b></div><div>기내 냉매<b>${Math.round(p.ref)}%</b></div></div>`;
  return subs('vac',[['ctl','조작',()=>top+btn+vals+act+more('압력을 어떻게 읽나요',`<p class="nt">본체 압력은 냉매(물)의 포화증기압에 공기 압력을 더한 값입니다. 지금 ${chCool(s)?'냉매가':'본체 증기가'} ${f1(s.th)}℃라 공기가 없어도 ${pm(pb-p.nc)}mmHg입니다. 그래서 냉온수 온도가 오르면 압력도 같이 오르고, 공기가 들었는지는 이 값과 비교해 봅니다. ${pu('25, 27')}</p><p class="nt">No.2, No.3을 닫고 No.1만 연 채 돌리면 센서가 거의 0까지 내려가야 펌프가 정상입니다. 저실은 흡수액 온도로 바닥이 정해져, 기계가 식어 있으면 거의 0까지 내려갑니다.</p>`)+more('어디까지가 매뉴얼 값인가요','<p class="nt">'+(CU.vacNote||'순서, 4mmHg, 40mmHg, 30분, 밸브 조합은 매뉴얼 값입니다. 공기가 새어 드는 빠르기와 오일이 상하는 빠르기는 이해를 돕기 위한 가정입니다. 현장 작업표(93쪽)는 24mmHg 이하 확인, 저실 15~30분, 본체 30분~1시간으로 적혀 있습니다.')+'</p>')],
  ['gd','순서 따라 하기',()=>{let o=`<div class="br"><button type="button" data-g="3" class="${g&&g.k===3?'p':''}">본체 추기</button><button type="button" data-g="2" class="${g&&g.k===2?'p':''}">저실 추기</button>${CU.vpgX?`<button type="button" data-g="4" class="${g&&g.k===4?'p':''}">난방철 추기</button>`:''}${g?'<button type="button" data-g="0">그만하기</button>':''}</div>`;if(!g)return o+'<p class="nt">하나를 고르면 다음에 만질 밸브를 차례로 알려 주고, 순서가 틀리면 이유를 말해 줍니다. 60배로 두면 30분 추기가 30초에 지나갑니다.</p>';
    const L=VPG(g.k);if(g.msg)o+=`<div class="vnow bad">${g.msg}</div>`;if(g.end)o+=`<div class="vnow ok">끝났습니다. ${g.err?`순서가 틀린 횟수 ${g.err}회. `:'순서를 한 번도 틀리지 않았습니다. '}본체 ${pm(g.b0)} → ${pm(pb)}mmHg, 저실 ${pm(g.t0)} → ${pm(p.tank)}mmHg</div>`;else o+=btn;return o+`<ol class="stg">${L.map((x,i)=>`<li class="${i<g.n?'dn':i===g.n&&!g.end?'nw':''}">${x[0]}${i===g.n&&!g.end&&x[2]&&g.t>5?` (${mm(g.t)})`:''}</li>`).join('')}</ol><p class="nt">${pg(CU.vpgP?.[g.k]||(g.k===3?'73, 93':'74, 93'))}</p>`}],
  ['sc','잘못하면',()=>`<p class="nt">누르면 그 상황을 만들고 어떻게 번지는지 보여 줍니다.</p>${SCN.map(x=>`<div class="fl0"><button type="button" data-sc="${x[0]}"><b>${x[1]}<br><span class="nt">${x[2]}</span></b><span class="tagx">보기</span></button></div>`).join('')}`],
  ['ch','번지는 과정',()=>`${top}${vacChart()}<ol class="stg chn">${C.map((c,i)=>`<li class="${c[1]?'nw':p.hit[i]?'hd':''}">${c[0]}<small>${c[2]}${c[2]?' · ':''}${srcT(c[3])}</small></li>`).join('')}</ol>${act}`],
  ['ev','일어난 일',()=>p.ev.length?p.ev.slice(0,12).map(e=>`<div class="rf"><span${e[1]==='bad'?' style="color:var(--hot);font-weight:700"':''}>${e[2]}</span><span class="nt" style="flex:none">${mm(e[0])}</span>${e[3]?pg(e[3]):''}</div>`).join(''):'<p class="nt">아직 잘못된 조작이 없습니다.</p>']])}
function vacChart(){const T=s.vp.tr;if(T.length<4)return'';const w=Math.max(220,($('cPane').clientWidth-30)/FZ),h=120,sm=w<290,t0=T[0][0],t1=T[T.length-1][0],mx=Math.max(50,...T.map(r=>Math.max(r[1],Math.min(200,r[2])))),X=t=>30+(t-t0)/Math.max(1,t1-t0)*(w-40),Y=v=>h-18-Math.min(mx,v)/mx*(h-34),L=(i,c)=>`<path d="${T.map((r,j)=>(j?'L':'M')+X(r[0]).toFixed(1)+' '+Y(r[i]).toFixed(1)).join('')}" stroke="${c}" stroke-width="2.4" fill="none"/>`;
  return`<svg style="display:block;width:${w*FZ}px;margin:10px 0" viewBox="0 0 ${w} ${h}" role="img" aria-label="압력 변화"><path d="M30 ${Y(0)}H${w-8}M30 ${Y(40)}H${w-8}" stroke="var(--line)"/><text x="24" y="${Y(0)+4}" text-anchor="end" font-size="12" fill="var(--dim)">0</text><text x="24" y="${Y(40)+4}" text-anchor="end" font-size="12" fill="var(--dim)">40</text>${L(1,'var(--hot)')}${L(2,'#e0a800')}${chCool(s)?L(3,'var(--neu)'):''}<text x="30" y="12" font-size="${sm?11:13}" fill="var(--hot)" font-weight="700">본체 mmHg</text><text x="${sm?96:112}" y="12" font-size="${sm?11:13}" fill="light-dark(#8a6500,#f0c000)" font-weight="700">저실 mmHg</text>${chCool(s)?'<text x="${sm?160:196}" y="12" font-size="${sm?11:13}" fill="var(--neu)" font-weight="700">냉수 출구 ℃</text>':''}<text x="${w-8}" y="${h-3}" text-anchor="end" font-size="12" fill="var(--dim)">최근 ${Math.round((t1-t0)/60)}분</text></svg>`}

/* ---------- 입출력, 기준값 탭 ---------- */
function live(k){const x=chIn(s),o=s.out;if(!k)return'';if(k==='on')return['켜짐','on'];if(k[1]===':'){const v=k.slice(2);if(k[0]==='f'){const id=v,b=id==='htgP'?s.pg>=CH_A.pg||!!s.f.htgP:id==='burn'?(s.f.burn||s.f.gas||s.f.blow||s.alarm==='ign'):s.f[id];return b?['이상','bad']:['정상','']}
    return[{chi:f1(s.chi)+'℃',cho:s.f.sensor?'****':f1(s.cho)+'℃',cwi:f1(s.cwi)+'℃',cwo:f1(s.cwo)+'℃',te:f1(s.te)+'℃',tc:f1(s.tc)+'℃',tl:f1(s.tl)+'℃',tg:f1(s.tg)+'℃',ex:Math.round(s.ex)+'℃',vac:Math.round(s.vac)+'mmHg',u:Math.round(uVal(s)*100)+'%',fan:f1(s.fanv)+'V',chi:f1(s.chi)+'℃',line:(s.vp.line>=100?Math.round(s.vp.line):f1(s.vp.line))+'mmHg',hz:s.hz+'Hz'}[v],'']}
  const v={R6:x.R6,R7:x.R7,R8:x.R8,m52CH:x.m52CH,m52CO:x.m52CO,flame:s.flame,LSH:s.lv>1.3,burn:o.burn,P:s.purge,BZ:o.R1&&s.buz,x69:x.FS1,m4X1:!(s.pg>=CH_A.pg)&&!s.f.htgP,LVok:!s.f.level&&s.lv>=.5,A1m:chOn(s,'A1'),A2m:chOn(s,'A2'),RPm:chOn(s,'RP'),V51:s.vp.dead,RUN:chRun(s),COOL:chCool(s),A1h:o.A1&&!chCool(s)}[k]??o[k];return v?['켜짐','on']:['꺼짐','']}
function tIO(){const Q=q.trim().toLowerCase();let o=`<input class="fld" id="cQ" type="search" placeholder="선번호, 단자, 이름으로 찾기 (예: ${CU.ioEx||'202, DI8, 농액'})" value="${esc(q)}" aria-label="입출력 찾기">`,n=0;
  const tb=([g,p,L],h)=>{const R=L.filter(r=>!Q||r.slice(0,5).join(' ').toLowerCase().includes(Q));if(!R.length)return'';n+=R.length;return`${h?`<h3>${g}</h3>`:''}<table class="iot"><tr><th>단자</th><th>신호</th><th>선번호</th><th>지금</th></tr>${R.map(r=>{const v=live(r[5]);return`<tr><td>${r[0]}</td><td>${r[1]}<small>${[r[3],r[4]].filter(Boolean).join(', ')}</small></td><td>${r[2]}</td><td>${v?`<em class="${v[1]}">${v[0]}</em>`:'<span class="nt">옵션</span>'}</td></tr>`}).join('')}</table><p class="nt">${pg(p)}</p>`};
  if(Q){o+=CH_IO.map(x=>tb(x,1)).join('');return o+(n?'':'<p class="nt">찾는 항목이 없어요.</p>')}
  return o+subs('io',CH_IO.map((x,i)=>['i'+i,(CU.ioT||['DI','DO','AI','AO','외부 단자','추기·부저'])[i],()=>tb(x,1)]))}
const NPL=[['모델','WDAH040-2 (직화식, LNG)'],['냉방능력','400usRT'],['난방능력','1,227,000kcal/h'],['COP / IPLV','1.374 / 1.556'],['냉온수 유량','172.8㎥/h'],['냉수 입구 → 출구','14.0 → 7.0℃'],['온수 입구 → 출구','52.9 → 60.0℃'],['냉각수 유량','284.0㎥/h'],['냉각수 입구 → 출구','30.0 → 37.0℃'],['연료 소비량 (냉방 / 난방)','86.8 / 138.8Nm³/h'],['가스 고위발열량','10,400kcal/Nm³'],['연료 공급압력','4,000mmAq'],['최고사용압력','1.0MPa'],['전원','3상 380V 60Hz'],['제조','2025년 5월, 현대공조']];
function tRef(){return subs('ref',[['np','명판',()=>CU.NPL?`${CU.NPL.map(r=>`<div class="rf"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}<p class="nt" style="margin-top:8px">현장 명판 사진에서 옮긴 값입니다. 제어기와 도면은 받은 매뉴얼과 제어 도면에서 옮겼습니다.</p>`:`${NPL.map(r=>`<div class="rf"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}<p class="nt" style="margin-top:8px">난방 연료량이 냉방의 1.6배입니다. 냉방 때 난방 연료량 그대로 태우면 고온재생기 온도 고, 농도 고 이상이 나므로 냉방 때는 86.8Nm³/h로 줄여야 합니다. ${pg(31)}</p>`],
  ...CH_REF.map(([g,L],i)=>['r'+i,g,()=>L.map(r=>`<div class="rf"><span>${r[0]}</span><b>${r[1]}</b>${pg(r[2])}</div>`).join('')]),
  ['w','수질',()=>`<div style="overflow-x:auto"><table class="iot" style="min-width:430px"><tr><th>항목</th><th>순환 냉각수</th><th>냉각수 보급수</th><th>순환 냉온수</th><th>냉온수 보급수</th></tr>${CH_WATER.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table></div><p class="nt">${pu(82)}</p>`],
  ['m','화면 메뉴',()=>CH_HMI.map(r=>`<div class="rf"><span><b>${r[0]}</b><br>${r[2]}</span>${pg(r[1])}</div>`).join('')]])}

/* ---------- 그리기 ---------- */
/* 조작판넬 (panel.js) */
const PX=()=>({k:CU.id,s,P,prn,pg,phase:()=>PH[s.phase][0]+(s.alarm?' - '+CH_FAULT.find(f=>f.id===s.alarm).n:''),get:k=>k.startsWith('vs.')?s.vs[k.slice(3)]:s[k],set:(k,v)=>{if(k.startsWith('vs.')){P.vs[s.mode][k.slice(3)]=v;setVs();if(k==='vs.man')s.hold=true}else s[k]=P[k]=v}});
const tPan=()=>Panel.html(PX());
const TAB=[['op','운전',tOp],['pan','조작판넬',tPan],['cir','제어회로',tCir],['bld','건물 부하',tBld],['kil','펌프 조작',tKil],['flt','이상·경보',tFlt],['vac','추기·진공',tVac],['proc','작업 순서',tProc],['io','입출력',tIO],['ref','기준값',tRef]];
function bar(){const[t,c]=PH[s.phase],A=s.alarm&&CH_FAULT.find(f=>f.id===s.alarm).n;$('cSt').className=c;$('cSt').innerHTML=`<i></i>${t}`;
  $('cMsg').innerHTML=s.frozen?'<b>동파 발생</b>':A?`<b>${A}</b> ${s.msg}`:s.msg?`<b>${s.msg}</b>`:s.phase==='stop'?'운전을 누르면 순서대로 기동합니다.':s.phase==='dil'?`${mm(s.pt)} 경과. ${CH_A.v4?'희석운전은 5~15분 걸립니다.':'냉온수펌프가 멈추면 끝납니다.'}`:s.phase==='run'?`${chCool(s)?'냉수':'온수'} 출구 ${f1(s.cho)}℃`:'';
  $('cGo').disabled=s.phase!=='stop'||!!s.alarm;$('cNo').disabled=!['chw','cw','sol','purge','ign','run'].includes(s.phase);$('cRe').disabled=!s.alarm;
  for(const b of $('cBar').querySelectorAll('[data-m]'))b.setAttribute('aria-pressed',b.dataset.m===s.mode);for(const b of $('cBar').querySelectorAll('[data-x]'))b.setAttribute('aria-pressed',+b.dataset.x===P.spd)}
function pane(force){const now=performance.now();if(!force&&(down||now-paneT<300||document.activeElement?.dataset?.bn))return;paneT=now;const T=TAB.find(t=>t[0]===P.tab)||TAB[0],h=T[2](),box=$('cPane');if(h===paneKey)return;
  const same=box.dataset.cur===P.tab+proc+(P.sub[P.tab]||'')+bmSel,y=box.scrollTop,xs=[...box.querySelectorAll('.lad')].map(e=>e.scrollLeft),fo=document.activeElement?.id==='cQ'?document.activeElement.selectionStart:null;const ae=document.activeElement?.dataset,fs=ae?.s?`[data-s="${ae.s}"]`:ae?.bs?`[data-bs="${ae.bs}"]`:'';box.innerHTML=h;paneKey=h;if(fs)box.querySelector(fs)?.focus();box.dataset.cur=P.tab+proc+(P.sub[P.tab]||'')+bmSel;box.scrollTop=same?y:0;if(same)box.querySelectorAll('.lad').forEach((e,i)=>e.scrollLeft=xs[i]||0);if(fo!=null){const e=$('cQ');e?.focus();e?.setSelectionRange(fo,fo)}
  for(const b of $('cTabs').children)b.setAttribute('aria-selected',b.dataset.b===P.tab)}
function tick(){const now=performance.now();let dt=Math.min(.5,(now-last)/1000);last=now;let d=dt*P.spd;while(d>1e-6){const h=Math.min(.5,d);chTick(s,h);d-=h;trace()}
  if(s.alarm&&s.alarm!==tick.al&&P.tab!=='vac'&&P.tab!=='kil'){P.tab='flt';fltTo(s.alarm);paneKey='';pane(true);$('cPane').scrollTop=0}tick.al=s.alarm;paint();bar();pane()}
const fltTo=id=>{const f=CH_FAULT.find(f=>f.id===id);if(f){P.sub.flt='f'+FGs().indexOf(f.g);openF=id}};
const reset=()=>{const{sv,prot}=s;s=chNew(P.mode);setVs();s.sv=sv;s.hsv=P.hsv;s.hdf=P.hdf;s.prot=prot;setLoad();TR=new Map;trace();tick.al=null};
function toast(t){if(t){s.msg=t;bar();setTimeout(()=>{if(s.msg===t){s.msg='';bar()}},3500)}}
const goTab=(v,sb)=>{if(sb)P.sub[v]=sb;if(v==='flt'&&s.alarm)fltTo(s.alarm);P.tab=v;proc='';paneKey='';$('cSheet').hidden=true;if($('chill').classList.contains('full'))$('cBig').click();pane(true);$('cPane').scrollTop=0;$('cTabs').querySelector(`[data-b=${v}]`)?.scrollIntoView({block:'nearest',inline:'nearest'});save()};
/* 자동, 강제 정지, 강제 투입 */
function setK(k,v){const now=s.kill[k]?'off':s.force[k]?'on':'auto';if(v===now)return;
  if(v==='off'){if(s.phase!=='run')return toast('운전 중에만 끌 수 있어요. 정상 운전 상태로 바로 가기를 누르세요.');chKill(s,k)}else if(v==='on')chForce(s,k);else if(now==='off')chKill(s,k);else chForce(s,k);
  paint();bar();if(P.tab!=='kil'&&v!=='auto')goTab('kil','ctl');else pane(true)}
function init(){
  const first=!init.done;init.done=true;built=CU.id;paint.ly=paint.al=paint.k=null;paneKey='';$('chill').setAttribute('aria-label',CU.full);$('chill').innerHTML=`<div id="cBar"><b id="cUnit" data-tip="${CU.sub}">${CU.name}</b><div class="sg" role="group" aria-label="냉난방"><button type="button" data-m="cool" data-tip="냉방 운전입니다. 전환밸브 A, B, C가 모두 닫힙니다.">냉방</button><button type="button" data-m="heat" data-tip="난방 운전입니다. 전환밸브 A, B, C가 모두 열립니다.">난방</button></div><span id="cSt"></span><span id="cMsg" role="status" aria-live="polite"></span><button type="button" class="run" id="cGo" data-tip="터치스크린의 운전 버튼과 같습니다. 펌프부터 버너까지 순서대로 켜집니다.">운전</button><button type="button" class="stp" id="cNo" data-tip="저연소 1분, 희석운전을 거쳐 멈춥니다.">정지</button><button type="button" id="cRe" data-tip="희석운전이 끝나고 원인이 없어진 뒤에만 알람이 풀립니다.">리셋</button><div class="sg" role="group" aria-label="시간 빠르기"><button type="button" data-x="1" data-tip="실제 시간과 같은 빠르기입니다.">1배</button><button type="button" data-x="10" data-tip="10배 빠르게 봅니다.">10배</button><button type="button" data-x="60" data-tip="1초에 1분씩 지나갑니다.">60배</button></div></div>
  <div id="cMain"><div class="cRow"><div class="chips" id="cLay" role="group" aria-label="흐름 고르기"></div><div id="cz"><button type="button" data-z="1.25" aria-label="확대">+</button><button type="button" data-z="0.8" aria-label="축소">−</button><button type="button" data-z="0">맞춤</button></div><button type="button" id="cBig">크게 보기</button></div><div id="cScroll">${build()}</div><div id="cWalk"></div></div>
  <section id="cPanel"><div id="cTabs" role="tablist">${TAB.map(t=>`<button type="button" role="tab" data-b="${t[0]}">${t[1]}</button>`).join('')}</div><div id="cPane"></div></section><aside id="cSheet" aria-label="기기 설명" hidden></aside>`;
  $('cBar').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.m&&b.dataset.m!==P.mode){if(s.phase!=='stop')return toast('완전히 멈춘 뒤 전환하세요.');P.mode=b.dataset.m;bmSel='';reset();step=0;walk();save()}if(b.dataset.x)P.spd=+b.dataset.x;if(b.id==='cGo')toast(chStart(s));if(b.id==='cNo')toast(chStop(s));if(b.id==='cRe')toast(chReset(s));save();bar();pane(true)};
  $('cLay').onclick=e=>{const l=e.target.closest('[data-lay]')?.dataset.lay;if(l){P.lay=l;step=0;stopAuto();walk();save()}};
  $('cWalk').onclick=e=>{const b=e.target.closest('[data-w]');if(!b)return;if(b.dataset.w==='auto'){if(auto)stopAuto();else auto=setInterval(()=>{step++;walk()},4500)}else{stopAuto();step+=+b.dataset.w}walk()};
  $('cSvg').onclick=e=>{const v=e.target.closest('[data-v]')?.dataset.v;if(v){vpDo(s,/^\d$/.test(v)?+v:v);paint();return pane(true)}const g=e.target.closest('[data-e]');if(g)eqInfo(g.dataset.e);else $('cSheet').hidden=true};
  $('cBig').onclick=e=>{const b=$('chill').classList.toggle('full');e.target.textContent=b?'작게 보기':'크게 보기';size()};
  $('cz').onclick=e=>{const z=e.target.closest('[data-z]')?.dataset.z;if(z==='0'){P.z=0;return size()}if(z){const k=parseFloat($('cSvg').style.width)/1240*z;P.z=Math.max(.3,Math.min(2.2,k));size()}};
  $('cScroll').addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();P.z=Math.max(.3,Math.min(2.2,parseFloat($('cSvg').style.width)/1240*(e.deltaY<0?1.1:.9)));size()},{passive:false});
  $('cScroll').addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0)pan=[e.clientX,e.clientY,$('cScroll').scrollLeft,$('cScroll').scrollTop]});if(first)addEventListener('pointermove',e=>{if(pan){$('cScroll').scrollLeft=pan[2]-(e.clientX-pan[0]);$('cScroll').scrollTop=pan[3]-(e.clientY-pan[1])}});if(first)addEventListener('pointerup',()=>pan=null);
  $('cSheet').onclick=e=>{if(e.target.closest('.x'))$('cSheet').hidden=true;const p=e.target.closest('[data-pg]');if(p)window.desk?.page(+p.dataset.pg);const k=e.target.closest('[data-k3]')?.dataset,tb=e.target.closest('[data-tb]')?.dataset;if(k){setK(k.k3,k.v);$('cSheet').hidden=true}if(tb)goTab(tb.tb,tb.sub)};
  $('cWalk').addEventListener('click',e=>{const p=e.target.closest('[data-pg]');if(p)window.desk?.page(+p.dataset.pg)});
  $('cTabs').onclick=e=>{const b=e.target.closest('[data-b]')?.dataset.b;if(b){P.tab=b;paneKey='';if($('chill').classList.contains('full'))$('cBig').click();pane(true);save()}};
  let pin=null;const td=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);$('cScroll').addEventListener('touchstart',e=>{if(e.touches.length===2)pin=[td(e),parseFloat($('cSvg').style.width)/1240]},{passive:true});
  $('cScroll').addEventListener('touchmove',e=>{if(!pin||e.touches.length!==2)return;e.preventDefault();const B=$('cScroll'),r=B.getBoundingClientRect(),mx=(e.touches[0].clientX+e.touches[1].clientX)/2-r.left,my=(e.touches[0].clientY+e.touches[1].clientY)/2-r.top,k0=parseFloat($('cSvg').style.width)/1240,k=Math.max(.25,Math.min(2.2,pin[1]*td(e)/pin[0])),x=(B.scrollLeft+mx)/k0,y=(B.scrollTop+my)/k0;P.z=k;size();B.scrollLeft=x*k-mx;B.scrollTop=y*k-my},{passive:false});$('cScroll').addEventListener('touchend',()=>{if(pin){pin=null;save()}})
  const box=$('cPane');box.addEventListener('pointerdown',()=>down=true);if(first)for(const n of['pointerup','pointercancel'])addEventListener(n,()=>setTimeout(()=>down=false,60));
  const bnV=id=>id.startsWith('site')?P.site[id.slice(5)]:nfm(P.B[id]);
  const setB=(id,v)=>{const[a,b]=id.split('.');if(a==='site'){P.site[b]=v;return save()}if(b)P.B[a][b]=v;else P.B[a]=v;setLoad();save()};
  box.addEventListener('change',e=>{const id=e.target.dataset?.bn;if(!id)return;const v=parseFloat(String(e.target.value).replace(/,/g,''));if(isFinite(v)&&(v>0||id==='site.uv'&&v===0))setB(id,id.startsWith('site')?v:id==='fl'?Math.max(1,Math.round(v)):Math.max(1,Math.round(v*10)/10));else toast('숫자로 적어 주세요.');e.target.value=bnV(id);e.target.blur();paint();pane(true)});
  box.addEventListener('keydown',e=>{const id=e.target.dataset?.bn;if(!id)return;if(e.key==='Enter')e.target.blur();if(e.key==='Escape'){e.target.value=bnV(id);e.target.blur()}});
  box.addEventListener('input',e=>{const t=e.target;if(t.dataset.bs){setB(t.dataset.bs,+t.value);t.nextElementSibling.textContent=t.value+t.nextElementSibling.textContent.replace(/^-?[\d.]+/,'');const n=box.querySelector('.sea'),d=document.createElement('div');d.innerHTML=sea();if(n)n.replaceWith(d.firstChild);paint();return}if(t.id==='cQ'){q=t.value;pane(true);return}const k=t.dataset.s;if(!k)return;if(k.startsWith('vs.')){P.vs[s.mode][k.slice(3)]=+t.value;setVs()}else{s[k]=+t.value;P[k]=s[k]}const u=t.nextElementSibling;u.textContent=t.value+u.dataset.u;save()});
  box.onclick=e=>{const t=e.target,g=a=>t.closest(`[data-${a}]`)?.dataset[a];let v;
    if((v=g('pg'))!=null)return window.desk?.page(+v);
    if((v=g('pn'))!=null){Panel.act(PX(),v);paint();bar();save();return pane(true)}
    if((v=g('sb'))!=null){P.sub[v]=t.closest('[data-sb]').dataset.v;save();return pane(true)}
    if((v=g('tb'))!=null)return goTab(v,g('sub'));
    if((v=g('k3'))!=null)return setK(v,t.closest('[data-k3]').dataset.v);
    if((v=g('bm'))!=null){bmSel=v===s.mode?'':v;return pane(true)}
    if((v=g('vm'))!=null){P.vs[s.mode].man=v==='man'?Math.round(uVal(s)*100):-1;setVs();s.hold=true;save();return pane(true)}
    if((v=g('kp'))!=null){s.prot=v==='1';for(const k in KMAP)if(s.kill[k]){if(s.prot)s.f[KMAP[k]]=true;else if(!s.alarm)delete s.f[KMAP[k]]}return pane(true)}
    if((v=g('bd'))!=null){const d=+t.closest('[data-dv]').dataset.dv,x=P.B[v];setB(v,Math.max(1,+(x+d).toFixed(1)));paint();return pane(true)}
    if((v=g('bv'))!=null){const x=t.closest('[data-v]').dataset.v;setB(v,v.endsWith('.n')?+x:x);paint();return pane(true)}
    if((v=g('bw'))!=null){Object.assign(P.B[bm()],(bm()==='cool'?BL_WX:BL_WH)[+v][1]);setLoad();save();paint();return pane(true)}
    if((v=g('d'))!=null){vpDo(s,/^\d$/.test(v)?+v:v);paint();return pane(true)}
    if((v=g('g'))!=null){if(+v)vpStart(s,+v);else s.vp.g=null;paint();return pane(true)}
    if((v=g('sc'))!=null){scene(v);$('cPane').scrollTop=0;return pane(true)}
    if((v=g('pr'))!=null){vpStart(s,+v);P.tab='vac';P.sub.vac='gd';proc='';paint();pane(true);$('cPane').scrollTop=0;return save()}
    if((v=g('r'))!=null){const ck=CU.CLK?.[v];if(ck){if(ck==='pump')vpDo(s,'pump');else if(ck==='buz')s.buz=!s.buz;else s.remote=!s.remote;paint();return pane(true)}if(v==='43P1'){vpDo(s,'pump');paint();return pane(true)}if(v==='43P2'){s.buz=!s.buz;return pane(true)}if(v==='5Y1'){s.remote=!s.remote;return pane(true)}const r=(CU.RI||RI)[v];if(r)sheet(`${esc(v)} ${r[0]}`,`<p>${r[1]}</p>${r[2].length?`<ul>${r[2].map(x=>`<li>${x}</li>`).join('')}</ul>`:''}${pu(90)}`);else{const d=CH_IO.flatMap(x=>x[2]).find(x=>x[0]===v);if(d)sheet(`${d[0]} ${d[1]}`,`<p>${d[2]}번 선, ${[d[3],d[4]].filter(Boolean).join('. ')}</p>${pu(90)}`)}return}
    if((v=g('o'))!=null){if(v==='go')opt.go=!opt.go;else opt.sel=v;return pane(true)}
    if((v=g('f'))!=null){openF=openF===v?'':v;return pane(true)}
    if((v=g('t'))!=null){reset();chJump(s);TR=new Map;trace();chFault(s,v);s.msg='';P.tab='flt';fltTo(v);return pane(true)}
    if((v=g('c'))!=null){const c=P.ck[proc]||=[];c[+v]=!c[+v];save();return pane(true)}
    if((v=g('p'))!=null){proc=v;const p=CH_PROC.find(p=>p.id===v);for(const x of $('cSvg').querySelectorAll('.eq,.pp'))x.classList.toggle('hot',!!p?.hl?.includes(x.dataset.e));return pane(true)}
    if((v=g('a'))!=null){if(v==='jump'){TR=new Map;chJump(s);tick.al=null;trace()}if(v==='vs0'){P.vs[s.mode]={};setVs();s.hold=true;save()}if(v==='site0'){P.site={...SITE};save()}if(v==='site'){TR=new Map;chSite(s,P.site);tick.al=null;trace()}if(v==='cold'){TR=new Map;chCold(s);tick.al=null;trace()}if(v==='new'){for(const x of scT)clearTimeout(x);reset()}if(v==='oil'){if(s.purge)return toast('추기펌프를 끄고 하세요.');const p=s.vp;p.sol=p.water=0;p.dead=false;chLog(s,'트랩 물 빼고 추기펌프 오일 교환')}if(v==='melt'){const p=s.vp;p.crys=false;p.cr=0;chLog(s,'저연소와 블로우다운으로 결정을 녹임');if(p.nc>8)vpEv(s,'mel'+s.t,'warn','결정은 풀렸지만 본체에 공기가 남아 있으면 다시 생깁니다. 본체 추기를 하세요.',77)}if(v==='fix'){chFault(s,s.alarm)}if(v==='reset')toast(chReset(s));if(v==='buz')s.buz=!s.buz;if(v==='spare'){s.spare=true;chLog(s,'예비 냉수펌프 기동')}if(v==='drain'){s.drain=true;chLog(s,'A, C밸브 열고 냉수 드레인. 냉방 작용이 멈춤')}if(v==='ck0'){P.ck[proc]=[];save()}bar();return pane(true)}};
  ro?.disconnect();ro=new ResizeObserver(()=>{if(isOpen)size()});ro.observe($('cScroll'));trace()}
/* 호기 바꾸기: 지금 호기는 멈춘 채 두고, 그 호기의 값과 설정을 꺼내 화면을 새로 그린다 */
function unit(id){if(id===CU.id)return;for(const x of scT)clearTimeout(x);scT=[];stopAuto();save();HOLD[CU.id]={P,s,TR,opt,openF,proc};chUse(id);const h=HOLD[id];
  if(h)({P,s,TR,opt,openF,proc}=h);else{P=loadP(CU);chUse(id);opt={sel:'O',go:false};openF=proc='';s=chNew(P.mode);setVs();s.sv=P.sv;s.hsv=P.hsv;s.hdf=P.hdf;TR=new Map}
  step=0;bmSel='';q='';kv='';pan=null;down=false;tick.al=s.alarm;setLoad()}
return{
  /* 터보냉동기 화면이 같은 자리를 쓰고 나면 다시 그리게 한다 */
  unbuild(){built=''},get title(){return CU.full+' 계통도'},
  open(id){clearInterval(timer);if(id)unit(id);if(built!==CU.id){$('chill').classList.remove('full');init()}isOpen=true;$('chill').hidden=false;$('app').classList.add('ch');size();walk();bar();pane(true);last=performance.now();clearInterval(timer);timer=setInterval(tick,100);tick()},
  close(){if(!isOpen)return;isOpen=false;clearInterval(timer);stopAuto();$('chill').hidden=true;$('app').classList.remove('ch')},
  fz(){paneKey='';if(isOpen){size();pane(true)}},get on(){return isOpen},get buz(){return isOpen&&!!s.out.R1&&!!s.buz},get unit(){return CU.id},tab(t){P.tab=t;proc='';paneKey='';if(isOpen)pane(true)},sheet(){const t=TAB.find(t=>t[0]===P.tab);prn=true;const H=t[2]().split('<h3>밸브를 직접')[0];prn=false;return{unit:CU.full,name:t[1]+(P.tab==='proc'&&proc?' '+CH_PROC.find(p=>p.id===proc).n:''),html:H.replace(/<button[^>]*class="pg"[^>]*>(.*?)<\/button>/g,'<span class="pg">$1</span>'),css:'.br button,.sl,input{display:none}button{all:unset}.lad text{text-anchor:middle;font-weight:700}.stg,.ck{padding-left:0;list-style:none}.stg li,.ck li,.rf,.fl0{border-bottom:1px solid #ccc;padding:5px 0;font-size:12px}.stg small,.nt{color:#666;font-size:11px;display:block}.ck i{font-style:normal;display:inline-block;width:22px;font-weight:700}.rf{display:flex;gap:10px}.rf span{flex:1}.pg{color:#555;font-size:11px;margin-left:6px}.warn{background:#fff3d6;padding:6px 10px;font-size:12px;margin:8px 0}dl{display:grid;grid-template-columns:60px 1fr;font-size:12px;margin:4px 0}dd{margin:0}small{display:block;color:#666}em{font-style:normal}.vg{display:grid;grid-template-columns:repeat(4,1fr);font-size:12px}.tagx{float:right;font-size:11px}'}},key(k){if(k==='esc'){$('cSheet').hidden=true;return}if(k==='run'){if(s.phase==='stop')toast(chStart(s));else toast(chStop(s));bar()}},
  _s:()=>s}
})();
