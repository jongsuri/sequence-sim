/* ===== 터보냉동기 화면 =====
   흡수식 화면(chiller.js)과 같은 자리(#chill)와 같은 모양을 쓴다. 한 번에 하나만 열린다 */
var Turbo=(()=>{
const $=i=>document.getElementById(i),esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),f1=v=>v.toFixed(1),f2=v=>v.toFixed(2);
const KEY='seqsim-tb',NAME='터보냉동기',FULL='터보냉동기 (LG전자 RCWFHBMBABB.AL1C)',KEEP=['sv','load','wb','cl','vmax','hgOn','dAuto','dStop'];
let P={tab:'op',sub:{},spd:10,lay:'all',ck:{},set:{},tm:{}};try{const o=JSON.parse(localStorage.getItem(KEY)||'{}');P={...P,...o,sub:{...o.sub},ck:{...o.ck},set:{...o.set},tm:{...o.tm}}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(P))}catch{}};
const mk=()=>{const n=tbNew();for(const k of KEEP)if(typeof P.set[k]===typeof n[k])n[k]=P.set[k];for(const k in TB_TM0)if(P.tm[k]>0)n.tm[k]=P.tm[k];return n};
let s=mk(),TR=new Map,step=0,auto=null,timer=null,last=0,paneKey='',paneT=0,down=false,openF='',proc='',chap=0,q='',isOpen=false,prn=false,pan=null,ro=null,seen=null,once=false;
const mm=t=>{t=Math.max(0,Math.floor(t));return`${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`};
/* 원문 쪽 표시. 누르면 원문 PDF의 그 쪽이 열린다 */
const pg=p=>!p?'':`<span class="pg">원문 ${String(p).split(',').map(x=>x.trim()).map(x=>/^\d/.test(x)?`<a href="${TB_PDF}#page=${parseInt(x)}" target="_blank" rel="noopener noreferrer">${x}쪽</a>`:esc(x)).join(', ')}</span>`;
const PH={stop:['정지',''],chw:['냉수펌프 기동','go'],cw:['냉각수펌프 기동','go'],oil:['오일 순환','go'],wait:['기동 조건 확인','go'],cr:['압축기 기동','go'],vdel:['베인 열림 대기','go'],run:['운전 중','rn'],vclose:['베인 닫는 중','go'],coast:['후순환','go'],idle:['자동 대기','go']};
const flt=id=>TB_FAULT.find(f=>f.id===id);

/* ---------- 계통도 ---------- */
const PIPE={
suc:['gl','M380 562V141H404','ref',[[380,360,-90]]],
ecog:['gm','M574 412V160','ref',[[574,330,-90]]],
dis:['gh','M640 206V340H900V562','ref',[[770,340,0],[900,470,90]]],
liq1:['lq','M770 718V772H672V488','ref',[[720,772,180]]],
liq2:['lq','M608 488V772H440V718','ref',[[520,772,180]]],
hg:['gh','M730 562V524H548V562','ref',[[640,524,180]]],
mc:['lq','M1000 718V760H1076V110H986','cool',[[1076,350,-90],[1034,110,180]]],
oc:['lq','M1076 287H980','cool',[]],
mr:['gl','M986 178H1022V384H452V562','cool',[[700,384,180]]],
or:['gl','M947 314V384','cool',[]],
o1:['oil','M790 285H806','oil',[]],
o2:['oil','M846 285H918M947 262V240H776V202','oil',[[860,240,180]]],
od:['oil','M734 202V250','oil',[]],
chwi:['chw','M170 690H262','chw',[]],
chw:['chw','M262 690H530a50 50 0 0 0 0 -100H262','chw',[[400,690,0],[400,590,180]]],
chwo:['chw','M262 590H170','chw',[[214,590,180]]],
cwi:['cw','M1184 566V690H1050','cw',[[1184,620,90]]],
cw:['cw','M1050 690H780a50 50 0 0 1 0 -100H1050','cw',[[900,690,180],[900,590,0]]],
cwo:['cw','M1050 590H1118V424H1184V444','cw',[[1118,510,-90]]]};
const pump=(id,x,y,a,n,l,fl,tx,ty)=>`<g class="lay eq" data-e="${id}" data-l="${l}"><circle class="hlb" cx="${x}" cy="${y}" r="25"/><circle cx="${x}" cy="${y}" r="19" fill="var(--paper)" stroke="var(--ink)" stroke-width="2.5"/><g class="rot"><circle cx="${x}" cy="${y}" r="13" fill="none"/><path d="M${x+11} ${y}L${x-7} ${y-10}V${y+10}Z" fill="${TB_FL[fl][1]}" transform="rotate(${a} ${x} ${y})"/></g><text class="s" x="${tx}" y="${ty}">${n}</text></g>`;
const eq=(id,l,b,t='')=>`<g class="lay eq" data-e="${id}" data-l="${l}">${b}${t}</g>`;
const box=(x,y,w,h,r,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill||'var(--paper)'}" stroke="var(--ink)" stroke-width="3"/>`,hl=(x,y,w,h,r)=>`<rect class="hlb" x="${x-7}" y="${y-7}" width="${w+14}" height="${h+14}" rx="${r+6}"/>`;
/* 임펠러 한 단: 달팽이 모양 케이싱(볼류트) 안에서 날개바퀴가 돈다 */
const stage=(cx,cy,tint,col,out)=>{const pt=(r,a)=>`${(cx+r*Math.cos(a)).toFixed(1)} ${(cy+r*Math.sin(a)).toFixed(1)}`,D=Math.PI/180;let sp='';for(let a=0;a<=360;a+=12)sp+=(a?'L':'M')+pt(50+12*a/360,(out-a+360)*D);
  let bl='';for(let i=0;i<9;i++){const a=i*40*D;bl+=`<path d="M${pt(13,a)}Q${pt(30,a-.12)} ${pt(43,a-.85)}" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>`}
  return`<path d="${sp}Z" fill="${tint}" stroke="var(--ink)" stroke-width="3.5" stroke-linejoin="round"/><g class="rot"><circle cx="${cx}" cy="${cy}" r="45" fill="${col}" stroke="var(--ink)" stroke-width="2.5"/>${bl}<circle cx="${cx}" cy="${cy}" r="13" fill="#2b2f31"/><circle cx="${cx}" cy="${cy}" r="5" fill="#cfd6da"/></g>`};
const cog=(cx,cy,r,c,st)=>{const n=Math.round(r*2*Math.PI/9);let d='';for(let i=0;i<n;i++){const a=i*2*Math.PI/n,w=Math.PI/n*.55;d+=[[r,a-w],[r+5,a-w*.7],[r+5,a+w*.7],[r,a+w]].map(([q,b],j)=>`${i||j?'L':'M'}${(cx+q*Math.cos(b)).toFixed(1)} ${(cy+q*Math.sin(b)).toFixed(1)}`).join('')}return`<g class="rot"${st?` style="${st}"`:''}><path d="${d}Z" fill="${c}" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/><path d="M${cx-r+5} ${cy}H${cx+r-5}M${cx} ${cy-r+5}V${cy+r-5}" stroke="var(--ink)" stroke-width="2.5"/><circle cx="${cx}" cy="${cy}" r="4" fill="var(--ink)"/></g>`};
const DG=[['pe',110,'증발압력','kg/㎠',5,[[0,1.95,'#d5352b'],[1.95,2.05,'#e0a800'],[2.05,5,'#2aa64f']],[0,1,2,3,4,5]],['pc',290,'응축압력','kg/㎠',12,[[0,5,'#8d9599'],[5,9.5,'#2aa64f'],[9.5,10,'#e0a800'],[10,12,'#d5352b']],[0,2,4,6,8,10,12]],['dp',470,'유차압','kg/㎠',3,[[0,.8,'#d5352b'],[.8,1.3,'#e0a800'],[1.3,3,'#2aa64f']],[0,1,2,3]],['ip',650,'모터 전류','A',35,[[0,26.9,'#2aa64f'],[26.9,28.2,'#e0a800'],[28.2,35,'#d5352b']],[0,10,20,30]]];
const ANG=(v,m)=>-120+240*Math.max(0,Math.min(1.03,v/m));
function dial([id,cx,n,u,m,Z,M]){const cy=896,p=(v,R)=>{const a=ANG(v,m)*Math.PI/180;return`${(cx+Math.sin(a)*R).toFixed(1)} ${(cy-Math.cos(a)*R).toFixed(1)}`};
  return`<g class="lay" data-l="ref cool oil pow"><circle cx="${cx}" cy="${cy}" r="66" fill="var(--paper)" stroke="var(--ink)" stroke-width="3"/>${Z.map(([a,b,c])=>`<path d="M${p(a,53)}A53 53 0 ${ANG(b,m)-ANG(a,m)>180?1:0} 1 ${p(b,53)}" stroke="${c}" stroke-width="8" fill="none"/>`).join('')}${M.map(v=>{const[x,y]=p(v,37).split(' ');return`<text x="${x}" y="${+y+4}" style="font-size:12px;font-weight:500">${v}</text>`}).join('')}<path id="nd_${id}" d="M${cx} ${cy+8}V${cy-42}" stroke="var(--ink)" stroke-width="3.5" stroke-linecap="round" style="transform-origin:${cx}px ${cy}px"/><circle cx="${cx}" cy="${cy}" r="5" fill="var(--ink)"/><text id="gv_${id}" x="${cx}" y="${cy+42}" style="font-size:18px"></text><text class="s b" x="${cx}" y="${cy-76}">${n}</text><text class="s" x="${cx}" y="${cy+86}" style="font-size:14px">${u}</text></g>`}
function build(){let o=`<svg id="cSvg" viewBox="0 0 1240 1036" role="img" aria-label="${FULL} 계통도">`;
  /* 기동반 */
  o+=eq('panel','pow',hl(24,60,300,196,8)+box(24,60,300,196,8)+'<path id="pwA" d="M50 158H112" class="pw"/><path id="pwB" d="M160 158H188" class="pw"/><path id="pwC" d="M188 158V128H204M252 128H276V158" class="pw"/><path id="pwD" d="M188 158V196H204M252 196H276V158" class="pw"/><path id="pwE" d="M276 158H300V24H892V66" class="pw"/><rect x="68" y="150" width="28" height="16" rx="3" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/><rect id="k1" x="112" y="138" width="48" height="40" rx="4" stroke="var(--ink)" stroke-width="2.5"/><rect id="kr" x="204" y="114" width="48" height="28" rx="4" fill="#b4553a" stroke="var(--ink)" stroke-width="2.5"/><path d="M210 128q4 -12 8 0q4 -12 8 0q4 -12 8 0q4 -12 8 0" stroke="#fff" stroke-width="2" fill="none"/><rect id="k2" x="204" y="176" width="48" height="40" rx="4" stroke="var(--ink)" stroke-width="2.5"/>','<text x="174" y="88" style="font-size:18px">6600V 기동반</text><text class="s" x="136" y="164" style="font-size:14px;fill:var(--ink)">MC1</text><text class="s" x="228" y="202" style="font-size:14px;fill:var(--ink)">MC2</text><text class="s" x="82" y="186" style="font-size:13px">퓨즈</text><text class="s" x="228" y="108" style="font-size:13px">리액터</text><text class="s" id="kt" x="174" y="242" style="font-size:15px"></text>');
  o+=`<g class="lay eq" data-e="cab" data-l="pow"><path d="M300 24H892V66" stroke="transparent" stroke-width="16" fill="none"/></g>`;
  /* 배관 (기기보다 먼저) */
  const pipes=()=>{let r='';for(const id in PIPE){const[f,d,l,a]=PIPE[id];r+=`<g class="lay pp" id="p_${id}" data-e="${id}" data-l="${l}"><path class="cs" d="${d}"/><path class="bs" d="${d}"/><path class="fl" d="${d}" stroke="${TB_FL[f][1]}"/><path class="mvg" d="${d}"/>${a.map(([x,y,r])=>`<path class="ar" d="M11 0L-7 -9V9Z" transform="translate(${x} ${y}) rotate(${r})"/>`).join('')}</g>`}return r};
  /* 증발기, 응축기 통은 관보다 먼저 그려 관이 통 안에 보이게 한다 */
  o+=eq('evap','ref chw cool',hl(260,560,330,160,30)+box(260,560,330,160,30)+'<path id="lvE" fill="#3f62d8" opacity=".35"/><g class="bub">'+[300,350,410,470,530].map((x,i)=>`<circle cx="${x}" cy="${655-i%2*8}" r="${3+i%3}" fill="#fff" stroke="#3f62d8" style="animation-delay:${i*.3}s"/>`).join('')+'</g>');
  o+=eq('cond','ref cw cool',hl(690,560,360,160,30)+box(690,560,360,160,30)+'<path id="lvC" fill="#3f62d8" opacity=".5"/>');
  o+=pipes();
  o+=eq('eco','ref',hl(552,412,180,78,24)+box(552,412,180,78,24)+'<path d="M554 462H730V466Q730 488 706 488H578Q554 488 554 466Z" fill="#3f62d8" opacity=".5"/>','<text class="s b" x="642" y="446">중간냉각기</text>');
  o+=eq('or1','ref','<circle class="hlb" cx="720" cy="772" r="24"/><path d="M704 758L736 786V758L704 786Z" fill="var(--paper)" stroke="var(--ink)" stroke-width="2.5"/>','<text class="s" x="790" y="800">1차 오리피스</text>');
  o+=eq('or2','ref','<circle class="hlb" cx="520" cy="772" r="24"/><path d="M504 758L536 786V758L504 786Z" fill="var(--paper)" stroke="var(--ink)" stroke-width="2.5"/>','<text class="s" x="590" y="800">2차 오리피스</text>');
  o+=eq('hgv','ref','<circle class="hlb" cx="700" cy="524" r="24"/><path id="hgV" d="M684 510L716 538V510L684 538Z" stroke="var(--ink)" stroke-width="2.5"/>','<text class="s" x="790" y="512">핫가스 <tspan id="q_hg"></tspan></text>');
  /* 압축기 */
  /* 축과 이음 통로를 먼저 그려 기기 뒤로 지나가게 한다 */
  o+='<g class="lay" data-l="ref oil pow cool"><path d="M640 141H820" stroke="var(--ink)" stroke-width="15"/><path d="M640 141H820" stroke="#b9c2c7" stroke-width="10"/><path d="M438 141H470M552 141H600" stroke="var(--ink)" stroke-width="37"/><path d="M438 141H470" stroke="#a884e8" stroke-width="31"/><path d="M552 141H600" stroke="#cf6fc0" stroke-width="31"/><path d="M640 192V212" stroke="var(--ink)" stroke-width="29"/><path d="M640 192V212" stroke="#e0457b" stroke-width="23"/></g>';
  o+=eq('igv','ref',hl(404,92,38,98,6)+box(404,92,38,98,6)+'<g id="ivs" stroke="#e08a00" stroke-width="6" stroke-linecap="round">'+[106,123,141,159,176].map(y=>`<path d="M413 ${y}H433" style="transform-origin:423px ${y}px"/>`).join('')+'</g>','<text class="s b" x="396" y="64">가이드베인 <tspan id="q_u"></tspan></text>');
  o+=eq('c1','ref','<circle class="hlb" cx="508" cy="141" r="69"/>'+stage(508,141,'color-mix(in srgb,#a884e8 45%,var(--paper))','#6a3fd0',0),'<text class="s b" x="510" y="64" style="font-size:18px">1단 임펠러</text>');
  o+=eq('c2','ref','<circle class="hlb" cx="640" cy="141" r="69"/>'+stage(640,141,'color-mix(in srgb,#e0457b 40%,var(--paper))','#c4215d',90),'<text class="s b" x="640" y="64" style="font-size:18px">2단 임펠러</text>');
  o+=eq('gear','oil',hl(706,84,86,116,8)+box(706,84,86,116,8)+cog(724,150,8,'#8fa0a8','animation-direction:reverse;animation-duration:.4s')+cog(762,150,20,'#f0b429')+'','<text class="s" x="749" y="64">기어</text>');
  o+=eq('motor','cool pow',hl(806,66,178,134,14)+'<g class="vib2"><rect x="872" y="64" width="40" height="22" rx="3" fill="#8f989c" stroke="var(--ink)" stroke-width="2.5"/>'+box(806,84,178,116,14,'color-mix(in srgb,#2f9e53 26%,var(--paper))')+[822,836,850,942,956,970].map(x=>`<path d="M${x} 94V190" stroke="#2f7d49" stroke-width="4"/>`).join('')+'</g><circle cx="896" cy="132" r="35" fill="var(--paper)" stroke="var(--ink)" stroke-width="3"/><g class="rot"><circle cx="896" cy="132" r="28" fill="#2f9e53" stroke="var(--ink)" stroke-width="2"/><path d="M896 106V158M870 132H922M878 114L914 150M914 114L878 150" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="896" cy="132" r="8" fill="#2b2f31"/></g>','<text class="s b hb" x="896" y="190">모터 260kW</text>');
  /* 오일 */
  o+=eq('tank','oil',hl(704,250,86,62,10)+box(704,250,86,62,10)+'<path d="M706 276H788V302Q788 310 780 310H714Q706 310 706 302Z" fill="#d9a400" opacity=".75"/><path id="htr" d="M716 299l7 -9l7 14l7 -14l7 14l7 -14l7 14l7 -9" fill="none" stroke="var(--dim)" stroke-width="3"/>','<text class="s" x="747" y="329" style="font-size:14px">오일탱크</text>');
  o+=pump('op',826,285,0,'유압펌프','oil','oil',820,329).replace('class="s"','class="s" style="font-size:14px"');
  o+=eq('filt','oil',hl(866,262,28,46,8)+box(866,262,28,46,8,'#e6d28a')+'<path d="M872 272H888M872 282H888M872 292H888" stroke="var(--ink)" stroke-width="2"/>','<text class="s" x="876" y="329" style="font-size:14px">필터</text>');
  o+=eq('ocl','oil cool',hl(916,262,62,50,6)+box(916,262,62,50,6,'#c9d6e2')+'<path d="M926 270V304M938 270V304M950 270V304M962 270V304" stroke="#3f62d8" stroke-width="3"/>','<text class="s" x="960" y="330" style="font-size:14px;text-anchor:start">오일</text><text class="s" x="960" y="347" style="font-size:14px;text-anchor:start">냉각기</text>');
  o+=eq('drier','cool',hl(1062,400,28,54,12)+box(1062,400,28,54,12,'#aab5bb')+'<circle cx="1076" cy="482" r="11" fill="#2aa64f" stroke="var(--ink)" stroke-width="2.5"/>','<text class="s" x="1052" y="424" style="font-size:13px;text-anchor:end">필터드라이어</text><text class="s" x="1052" y="487" style="font-size:13px;text-anchor:end">수분지시계</text>');
  /* 물 */
  o+=eq('load','chw',hl(24,566,146,150,8)+box(24,566,146,150,8),'<text x="97" y="632">AHU · FCU</text><text class="s" x="97" y="658">건물 부하</text><text id="q_ld" class="v" x="97" y="686" style="font-size:17px"></text>');
  o+=pump('chp',214,690,0,'냉수펌프','chw','chw',214,734)+pump('cwp',1122,690,180,'냉각수펌프','cw','cw',1130,734);
  o+=eq('ct','cw','<rect class="hlb" x="1130" y="436" width="108" height="138" rx="8"/><path d="M1146 450H1222L1230 564H1138Z" fill="var(--paper)" stroke="var(--ink)" stroke-width="3"/><path d="M1140 542H1228L1229.500 562.500H1138.500Z" fill="#2fb0e4"/><path d="M1152 496H1216M1151 508H1217M1150 520H1218" stroke="var(--dim)" stroke-width="3" stroke-dasharray="8 6"/><g class="rot"><circle cx="1184" cy="472" r="24" fill="none"/><path d="M1162 472H1206M1184 464V480" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/></g>','<text class="s b" x="1190" y="410">냉각탑</text>');
  o+=eq('rv','ref','<path d="M960 560V540M960 540L950 526H970Z" stroke="var(--ink)" stroke-width="3" fill="var(--paper)"/><path d="M300 560V540M300 540L290 526H310Z" stroke="var(--ink)" stroke-width="3" fill="var(--paper)"/>','<text class="s" x="978" y="534" style="font-size:13px;text-anchor:start">안전밸브</text><text class="s" x="316" y="534" style="font-size:13px;text-anchor:start">안전밸브</text>');
  /* 계기와 개도 */
  o+=DG.map(dial).join('');
  o+='<g class="lay" data-l="ref cool oil pow cw chw">'+[['u','가이드베인',846],['dif','디퓨저',890],['hg','핫가스',934]].map(([i,n,y])=>`<text class="s" x="770" y="${y+15}" style="text-anchor:start">${n}</text><rect x="866" y="${y}" width="280" height="20" rx="4" fill="var(--line)"/><rect id="b_${i}" x="866" y="${y}" width="0" height="20" rx="4" fill="${i==='hg'?'#e0457b':'#e08a00'}"/><text id="t_${i}" x="1204" y="${y+16}" style="font-size:17px"></text>`).join('')+'<text id="vm1" x="770" y="992" style="text-anchor:start;font-size:17px"></text></g>';
  /* 이름과 값 */
  const v=(id,x,y,c='v',a='')=>`<text id="q_${id}" class="${c}" x="${x}" y="${y}"${a?` style="text-anchor:${a}"`:''}></text>`,t=(x,y,n)=>`<text class="s" x="${x}" y="${y}">${n}</text>`;
  o+='<g pointer-events="none"><text x="470" y="644" class="hb">증발기</text><text x="850" y="644" class="hb">응축기</text>'+v('te',360,646,'v hb')+v('tc',960,646,'v hb')+t(214,540,'냉수 출구')+v('cho',214,564)+t(214,756,'냉수 입구')+v('chi',214,780)+t(1130,756,'냉각수 입구')+v('cwi',1130,780)+v('td',770,364,'s')+v('to',747,270,'s')+v('tb',749,108,'s')+v('tw',896,222,'s')+v('cwo',1160,372)+t(1160,350,'냉각수 출구')+'</g></svg>';
  return o}
/* 지금 흐르는 곳 */
function flows(){const c=tbComp(s),r=c&&s.phase!=='cr',o=s.out,h=s.flowCh>0,w=s.flowCw>0,cool=c&&s.pc-s.pe>.5;return{suc:c,ecog:r,dis:c,liq1:r,liq2:r,hg:o.HGV,mc:cool,oc:cool&&o.OP,mr:cool,or:cool&&o.OP,o1:o.OP,o2:o.OP,od:o.OP,chwi:h,chw:h,chwo:h,cwi:w,cw:w,cwo:w,op:o.OP&&!s.f.opol,chp:s.ilC>0,cwp:s.ilW>0,ct:o.FAN,c1:c,c2:c,gear:c,motor:c,evap:c,cond:c,cab:c}}
const ldRT=()=>`${Math.round(s.load*(s.f.chwLow?.02:1)*TB_NP.rt)}RT ${Math.round(s.load*(s.f.chwLow?2:100))}%`;
function paint(){const F=flows(),svg=$('cSvg'),o=s.out,c=tbComp(s);for(const g of svg.querySelectorAll('[data-e]'))if(g.dataset.e in F)g.classList.toggle('on',!!F[g.dataset.e]);
  const T={cho:f1(s.cho)+'℃',chi:f1(s.chi)+'℃',cwi:f1(s.cwi)+'℃',cwo:f1(s.cwo)+'℃',te:f1(s.te)+'℃',tc:f1(s.tc)+'℃',td:'토출 '+f1(s.td)+'℃',to:f1(s.to)+'℃',tb:f1(s.tb)+'℃',tw:'권선 '+f1(s.tw)+'℃',u:Math.round(s.u)+'%',hg:!s.hgOn?'사용 안 함':o.HGV?'열림':'닫힘',ld:ldRT()};
  for(const i in T){const e=$('q_'+i);if(e.textContent!==T[i])e.textContent=T[i]}
  for(const[id,,,,m]of DG){const v=id==='ip'?s.I:s[id];$('nd_'+id).style.transform=`rotate(${ANG(v,m).toFixed(1)}deg)`;const t=id==='ip'?f1(v):f2(v),e=$('gv_'+id);if(e.textContent!==t)e.textContent=t}
  for(const i of['u','dif','hg']){$('b_'+i).setAttribute('width',(s[i]*2.8).toFixed(1));$('t_'+i).textContent=Math.round(s[i])+'%'}
  for(const e of $('ivs').children)e.style.transform=`rotate(${(90-s.u*.9).toFixed(0)}deg)`;
  $('hgV').setAttribute('fill',o.HGV?'#2aa64f':'var(--paper)');$('htr').setAttribute('stroke',o.HT?'#ef3b1f':'var(--dim)');
  const pw=!s.f.power,m1=o.M1&&pw,m2=o.M2&&pw&&!s.f.d2m;for(const[i,on]of[['pwA',pw],['pwB',m1],['pwC',m1&&!m2],['pwD',m2],['pwE',m1]])$(i).classList.toggle('lv',!!on);
  $('k1').setAttribute('fill',m1?'#2aa64f':'var(--paper)');$('k2').setAttribute('fill',m2?'#2aa64f':'var(--paper)');$('kt').textContent=!pw?'주전원 없음':m2?`운전 ${Math.round(s.kw)}kW`:m1?'리액터 기동 중':'꺼짐';
  const lv=(x,y,w,h,k,r)=>{const t=y+h*(1-k);return`M${x+2} ${t}H${x+w-2}V${y+h-r}Q${x+w-2} ${y+h-2} ${x+w-r} ${y+h-2}H${x+r}Q${x+2} ${y+h-2} ${x+2} ${y+h-r}Z`};
  $('lvE').setAttribute('d',lv(260,560,330,160,s.f.leak?.34:.62,30));$('lvC').setAttribute('d',lv(690,560,360,160,c?.2+.08*s.q:.24,30));
  svg.classList.toggle('surg',!!s.sur);const m=s.alarm?flt(s.alarm).n:s.sur?'서징! 가스가 거꾸로 밀립니다.':c?`${Math.round(s.qn*TB_NP.rt)}RT, ${s.qn>.05?(s.kw/(s.qn*TB_NP.rt)).toFixed(2)+'kW/RT':''}`:'';$('vm1').textContent=m;$('vm1').style.fill=s.alarm||s.sur?'var(--hot)':''}
const LAY=[['all','전체'],['ref','냉매','#a884e8'],['cool','모터·오일 냉각','#3f62d8'],['oil','오일','#d9a400'],['chw','냉수','#1f49d6'],['cw','냉각수','#2fb0e4'],['pow','6600V','#e05a2b']];
function walk(){$('cLay').innerHTML=LAY.map(([i,n,c])=>`<button type="button" data-lay="${i}" aria-pressed="${P.lay===i}">${c?`<i style="background:${c}"></i>`:''}${n}</button>`).join('');
  const W=TB_WALK[P.lay],svg=$('cSvg');svg.classList.toggle('pick',!!W);if(!W){$('cWalk').innerHTML='<p>기기나 배관을 누르면 설명이 나옵니다. 위에서 냉매나 오일을 고르면 흐르는 순서를 따라가며 보여 줍니다.</p>';for(const g of svg.querySelectorAll('.hot'))g.classList.remove('hot');return}
  step=(step+W.length)%W.length;const[t,h,p]=W[step];for(const g of svg.querySelectorAll('.lay')){const id=g.dataset.e,l=(g.dataset.l||'').split(' ');g.classList.toggle('hl',l.includes(P.lay)||W.some(w=>w[1].includes(id)));g.classList.toggle('hot',h.includes(id))}
  $('cWalk').innerHTML=`<button type="button" data-w="-1" aria-label="이전">◀</button><p><b>${step+1}/${W.length}</b>${t} ${pg(p)}</p><button type="button" data-w="auto" aria-pressed="${!!auto}">${auto?'멈춤':'자동'}</button><button type="button" data-w="1" aria-label="다음">▶</button>`;
  const e=svg.querySelector('.hot'),b=$('cScroll');if(e&&b.scrollWidth>b.clientWidth+4){const r=e.getBoundingClientRect(),c=b.getBoundingClientRect();b.scrollBy({left:r.left+r.width/2-c.left-c.width/2,top:r.top+r.height/2-c.top-c.height/2,behavior:'smooth'})}}
const stopAuto=()=>{clearInterval(auto);auto=null};
let zm=0;function size(){const b=$('cScroll'),fit=Math.min(b.clientWidth/1240,b.clientHeight/1036),k=zm||(innerWidth<900?Math.max(fit,.56):fit);$('cSvg').style.width=1240*k+'px';$('cSvg').style.height=1036*k+'px'}
function sheet(t,h){$('cSheet').innerHTML=`<button type="button" class="x" aria-label="닫기">×</button><h2>${t}</h2>${h}`;$('cSheet').hidden=false;$('cSheet').scrollTop=0}
function eqInfo(id){const e=TB_EQ[id];if(!e)return TB_PP[id]&&sheet('배관',`<p>${TB_PP[id]}</p>`);
  const now={evap:[['증발압력',f2(s.pe)+'kg/㎠'],['증발온도',f1(s.te)+'℃'],['냉수 출구와의 차이',f1(s.cho-s.te)+'℃']],cond:[['응축압력',f2(s.pc)+'kg/㎠'],['응축온도',f1(s.tc)+'℃'],['냉각수 출구와의 차이',f1(s.tc-s.cwo)+'℃']],motor:[['전류',f1(s.I)+'A'],['권선 온도',f1(s.tw)+'℃'],['소비전력',Math.round(s.kw)+'kW']],tank:[['오일 온도',f1(s.to)+'℃'],['히터',s.out.HT?'켜짐':'꺼짐']],op:[['유차압',f2(s.dp)+'kg/㎠'],['상태',s.out.OP?'운전':'정지']],igv:[['개도',Math.round(s.u)+'%'],['닫힘 스위치',s.inn.VCS?'붙음':'떨어짐']],gear:[['베어링 온도',f1(s.tb)+'℃']],eco:[['중간 압력 (계산)',f2(s.pi)+'kg/㎠']],hgv:[['개도',Math.round(s.hg)+'%']],panel:[['MC1',s.out.M1?'붙음':'떨어짐'],['MC2',s.out.M2?'붙음':'떨어짐']]}[id]||[];
  sheet(e.n,`<p>${e.d}</p>${now.length?`<div class="vg">${now.map(([a,b])=>`<div>${a}<b>${b}</b></div>`).join('')}</div>`:''}${e.l.length?`<ul>${e.l.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}${pg(e.p)}`)}

/* ---------- 신호 기록 ---------- */
const SIG=()=>[['냉수펌프',s.out.CHP],['냉수 유량',s.inn.CHF],['냉각수펌프',s.out.CWP],['냉각수 유량',s.inn.CWF],['유압펌프',s.out.OP],['베인 닫힘',s.inn.VCS],['CR',s.out.CR],['MC1',s.out.M1],['2M 완료',s.inn.M2],['냉각탑 팬',s.out.FAN],['오일히터',s.out.HT],['알람',!!s.alarm]];
function trace(){for(const[k,v]of SIG()){const a=TR.get(k)||TR.set(k,[]).get(k);if(!a.length||a[a.length-1][1]!==!!v)a.push([s.t,!!v])}}
function chart(){const w=Math.max(220,($('cPane').clientWidth-30)/FZ),L=88,rh=25,t1=Math.max(600,s.t),t0=Math.max(0,t1-3600),X=t=>L+(t-t0)/(t1-t0)*(w-L-8),stp=(t1-t0)>1800?600:(t1-t0)>900?300:120,nr=TR.size;let o='',i=0;
  for(let t=Math.ceil(t0/stp)*stp;t<=t1;t+=stp)o+=`<path d="M${X(t)} 0V${nr*rh+6}" stroke="var(--line)"/><text x="${X(t)}" y="${nr*rh+21}" text-anchor="middle" font-size="12" fill="var(--dim)">${Math.round(t/60)}분</text>`;
  for(const[k,a]of TR){const y=i++*rh+5;for(let j=0;j<a.length;j++)if(a[j][1]){const e=a[j+1]?.[0]??s.t;if(e>=t0)o+=`<rect x="${X(Math.max(t0,a[j][0]))}" y="${y+3}" width="${Math.max(2,X(e)-X(Math.max(t0,a[j][0])))}" height="15" rx="2" fill="${k==='알람'?'var(--hot)':/^(CR|MC1|2M)/.test(k)?'var(--go)':'var(--neu)'}"/>`}o+=`<text x="0" y="${y+15}" font-size="13" fill="var(--ink)">${k}</text>`}
  return`<svg style="display:block;width:${w*FZ}px" viewBox="0 0 ${w} ${nr*rh+26}" role="img" aria-label="기기별 운전 시간표">${o}</svg>`}

/* ---------- 탭 공통 ---------- */
const subs=(id,L)=>{const v=L.some(x=>x[0]===P.sub[id])?P.sub[id]:L[0][0];if(prn)return L.map(x=>`<h3>${x[1]}</h3>${x[2]()}`).join('');return`<div class="sbs" role="tablist" aria-label="보기">${L.map(x=>`<button type="button" role="tab" data-sb="${id}" data-v="${x[0]}" aria-selected="${x[0]===v}">${x[1]}</button>`).join('')}</div>${L.find(x=>x[0]===v)[2]()}`};
const more=(t,b)=>prn?b:`<details class="mo"><summary>${t}</summary>${b}</details>`,ul=L=>`<ul>${L.map(x=>`<li>${x}</li>`).join('')}</ul>`,vg=L=>`<div class="vg">${L.map(([a,b])=>`<div>${a}<b>${b}</b></div>`).join('')}</div>`,rf=L=>L.map(r=>`<div class="rf"><span>${r[0]}</span><b>${r[1]}</b>${r[2]?pg(r[2]):''}</div>`).join('');
const sld=(id,n,v,a,b,u,st=1,tx)=>`<div class="sl"><span>${n}</span><input type="range" data-s="${id}" min="${a}" max="${b}" step="${st}" value="${v}" aria-label="${n}"><output data-u="${u}">${tx??v+u}</output></div>`;
function trend(){const H=s.hist;if(H.length<4)return'';const w=Math.max(220,($('cPane').clientWidth-30)/FZ),h=130,t0=H[0][0],t1=H[H.length-1][0],X=t=>30+(t-t0)/Math.max(1,t1-t0)*(w-40),mx=Math.max(20,...H.map(r=>r[1])),Y=(v,m)=>h-20-Math.max(0,Math.min(1,v/m))*(h-38),L=(i,m,c)=>`<path d="${H.map((r,j)=>(j?'L':'M')+X(r[0]).toFixed(1)+' '+Y(r[i],m).toFixed(1)).join('')}" stroke="${c}" stroke-width="2.2" fill="none"/>`;
  return`<h3>최근 ${Math.max(1,Math.round((t1-t0)/60))}분</h3><svg style="display:block;width:${w*FZ}px" viewBox="0 0 ${w} ${h}" role="img" aria-label="냉수 출구 온도, 베인 개도, 전류 변화"><path d="M30 ${Y(0,1)}H${w-8}M30 ${Y(s.sv,mx)}H${w-8}" stroke="var(--line)"/><text x="26" y="${Y(s.sv,mx)+4}" text-anchor="end" font-size="12" fill="var(--dim)">${s.sv}</text>${L(2,110,'#e08a00')}${L(3,110,'var(--dim)')}${L(1,mx,'var(--neu)')}<text x="30" y="12" font-size="13" font-weight="700" fill="var(--neu)">냉수 출구 ℃</text><text x="118" y="12" font-size="13" font-weight="700" fill="light-dark(#a35f00,#f0a030)">베인 %</text><text x="176" y="12" font-size="13" font-weight="700" fill="var(--dim)">전류 %</text></svg>`}

/* ---------- 운전 ---------- */
function opNow(){const c=tbComp(s),r=tbReady(s);let o='';
  if(s.alarm)o+=`<div class="alm"><h3>${flt(s.alarm).n}</h3><p>${flt(s.alarm).c}</p><div class="br"><button type="button" class="p" data-tb="flt">원인과 조치 보기</button></div></div>`;
  if(s.warn)o+=`<div class="vnow warn">${s.warn}</div>`;
  if(!c&&s.phase!=='stop'||s.phase==='stop'&&!s.alarm)o+=`<h3>기동 조건</h3><table class="iot">${r.map(x=>`<tr><td>${x[0]}</td><td>${x[3]}</td><td><em class="${x[1]?'on':'bad'}">${x[1]?'맞음':'기다림'}</em></td></tr>`).join('')}</table><p class="nt">네 가지가 모두 맞아야 압축기가 켜집니다. ${pg('68')}</p>`;
  if(s.phase==='oil')o+=`<p><b>오일 순환 ${mm(s.oilT)} / ${mm(s.tm.oilOn)}</b></p><div class="gau"><i style="width:${Math.min(100,s.oilT/s.tm.oilOn*100)}%"></i></div>`;
  if(s.phase==='coast')o+=`<p><b>후순환 ${mm(s.pt)} / ${mm(s.tm.oilOff)}</b></p><div class="gau"><i style="width:${Math.min(100,s.pt/s.tm.oilOff*100)}%"></i></div>`;
  if(s.phase==='stop')o+='<div class="br"><button type="button" data-a="jump">정상 운전 상태로 바로 가기</button><button type="button" data-a="new">처음 상태로</button></div>';
  o+=vg([['냉수 출구',f1(s.cho)+'℃'],['냉수 입구',f1(s.chi)+'℃'],['냉방 능력',Math.round(s.qn*TB_NP.rt)+'RT'],['소비전력',Math.round(s.kw)+'kW'],['효율',c&&s.qn>.05?(s.kw/(s.qn*TB_NP.rt)).toFixed(2)+'kW/RT':'-'],['모터 전류',f1(s.I)+'A'],['정격 대비',Math.round(s.I/TB_NP.ir*100)+'%'],['가이드베인',Math.round(s.u)+'%'],['증발압력',f2(s.pe)],['응축압력',f2(s.pc)],['유차압',f2(s.dp)],['오일 온도',f1(s.to)+'℃'],['베어링',f1(s.tb)+'℃'],['권선',f1(s.tw)+'℃'],['토출가스',f1(s.td)+'℃'],['냉각수 입구',f1(s.cwi)+'℃'],['냉각수 출구',f1(s.cwo)+'℃'],['기동 / 운전시간',`${s.n}회 / ${f1(s.rh)}h`]]);
  return o+'<p class="nt">압력 단위는 kg/㎠ 게이지입니다.</p>'+trend()+more('계산 방법','<p class="nt">순서, 타이머, 경보 값은 매뉴얼 표준값이고 능력, 전력, 전류, 유량은 명판 값입니다. 압력은 매뉴얼의 R134a 온도·압력표로 구합니다. 부하에 따라 온도가 오르내리는 빠르기, 부분부하 전력, 서징이 시작되는 지점, 냉각탑 팬 온도, 오일히터 켜짐 온도(40~45℃)는 가정입니다. 실제 운전 판단은 제어반 표시와 현장 기준을 따르세요.</p>')}
const TMN={cwOn:'냉각수펌프 기동 지연',oilOn:'기동 전 오일 순환',oilChk:'유압 확인',s2m:'압축기 기동 확인 (2M)',vOpen:'베인 열림 지연',anti:'재기동 방지',vcOff:'정지 때 베인 닫기',cwOff:'냉각수펌프 정지 지연',oilOff:'정지 뒤 오일 순환',chOff:'냉수펌프 정지 지연',flow:'유량 채터링 무시'},TMR={cwOn:[1,60],oilOn:[30,600],oilChk:[1,60],s2m:[10,60],vOpen:[1,600],anti:[10,3600],vcOff:[30,600],cwOff:[1,1800],oilOff:[30,600],chOff:[1,1800],flow:[1,60]};
function opSet(){const man=s.vm!=null;return`<h3>냉수와 부하</h3>${sld('sv','냉수 출구 설정',s.sv,4,15,'℃',.5)}${sld('load','건물 부하',Math.round(s.load*100),0,120,'%',5)}${sld('wb','바깥 습구온도',s.wb,5,31,'℃')}
  <p class="nt">부하 100%는 명판 능력 400RT입니다. 습구온도가 낮을수록 냉각수가 차가워집니다. ${pg('41')}</p>
  <h3>베인</h3><div class="sg wide" role="group" aria-label="베인 방식"><button type="button" data-vm="auto" aria-pressed="${!man}">자동</button><button type="button" data-vm="man" aria-pressed="${man}">수동 개도</button></div>${man?sld('vm','수동 개도',Math.round(s.vm),0,100,'%'):''}${sld('vmax','베인 상한',s.vmax,10,100,'%',5)}${sld('cl','모터 전류 제한',s.cl,40,100,'%',5)}
  <p class="nt">전류 제한 ${s.cl}%는 ${f1(TB_NP.ir*s.cl/100)}A입니다. 여기에 닿으면 더 열지 않고 ${f1(TB_NP.ir*s.cl*.0105)}A에서 닫습니다. ${pg('43')}</p>
  <h3>핫가스 바이패스</h3><div class="sg wide" role="group" aria-label="핫가스 바이패스"><button type="button" data-hg="1" aria-pressed="${s.hgOn}">있음</button><button type="button" data-hg="0" aria-pressed="${!s.hgOn}">없음</button></div><p class="nt">선택 사양입니다. 우리 장비에 달려 있는지 확인하고 맞추세요. ${pg('20, 44')}</p>
  <h3>자동 운전과 정지</h3>${sld('dAuto','자동 운전 (설정 +)',s.dAuto,.5,10,'℃',.5)}${sld('dStop','자동 정지 (설정 −)',s.dStop,.5,4,'℃',.5)}
  <h3>타이머 (초)</h3>${Object.keys(TMN).map(k=>`<div class="bn"><span>${TMN[k]}</span><input type="text" inputmode="numeric" data-bn="${k}" value="${s.tm[k]}" aria-label="${TMN[k]}"><em>초</em></div>`).join('')}<p class="nt">처음 값은 매뉴얼 표준값입니다. 현장 제어반의 타이머 값으로 바꿀 수 있습니다. ${pg('50, 55')}</p><div class="br"><button type="button" data-a="set0">설정을 표준값으로</button></div>`}
function opSeq(){const ci=TB_STG.findIndex(g=>g[0]===s.phase);return`<ol class="stg">${TB_STG.map((g,i)=>`<li class="${ci<0?'':i<ci&&!(s.phase==='idle'&&i>6)?'dn':i===ci?'nw':''}">${g[1]}${i===ci&&g[0]!=='run'&&g[0]!=='idle'?` (${mm(g[0]==='oil'?s.oilT:s.pt)})`:''}<small>${g[2]?g[2]+'. ':''}${pg(g[3])}</small></li>`).join('')}</ol>`}
function opLog(){return`<h3>기기별 시간표</h3>${chart()}<h3>일어난 일</h3>${s.log.length?`<table class="iot">${s.log.slice(0,40).map(l=>`<tr><td>${mm(l[0])}</td><td${l[2]?' style="color:var(--hot);font-weight:700"':''}>${esc(l[1])}</td></tr>`).join('')}</table>`:'<p class="nt">운전을 누르면 순서대로 기록됩니다.</p>'}`}
const tOp=()=>subs('op',[['now','상태',opNow],['seq','순서',opSeq],['set','설정',opSet],['log','기록',opLog]]);

/* ---------- 시퀀스 회로 ---------- */
/* 한 줄: [접점들, 코일 이름, 코일 켜짐, 설명, 병렬(자기유지) 접점 [이름, 이어짐, 건너뛰는 접점 수]]. 접점 = [이름, 이어짐, 종류 a/b/t] */
function RUNG(){const o=s.out,x=s.inn,r=tbReady(s),A=!s.alarm,ph=s.phase,cmd=!['stop','vclose','coast'].includes(ph)&&A,post=['vclose','coast'].includes(ph),fw=x.CHF&&x.CWF,after=['cw','oil','wait','cr','vdel','run'].includes(ph);
  return[
  ['냉수펌프',[['운전 지령',cmd||ph==='idle'&&A]],'냉수펌프 출력',o.CHP,'가장 먼저 켜지고 가장 늦게 꺼집니다. 정지할 때는 300초 타이머가 살려 둡니다.',['T 300초',post]],
  ['냉각수펌프',[['운전 지령',cmd],['냉수 인터록',x.CHI],[`T ${s.tm.cwOn}초`,after||ph==='chw'&&s.pt>=s.tm.cwOn,'t']],'냉각수펌프 출력',o.CWP,'냉수펌프가 도는 것을 확인하고 5초 뒤에 켭니다.',['T 30초',ph==='vclose'||ph==='coast'&&s.pt<s.tm.cwOff]],
  ['유압펌프',[['운전 지령',cmd],['냉각수 인터록',x.CWI],['과전류',!x.OPOL,'b']],'유압펌프 출력',o.OP,'압축기보다 먼저 켜서 베어링에 오일을 보냅니다.',['T 300초',post,2]],
  ['오일 순환 타이머',[['운전 지령',cmd],['유압펌프',!!o.OP],['냉수 유량',x.CHF],['냉각수 유량',x.CWF],['유차압',s.dp>=TB_LIM.dp]],`T ${s.tm.oilOn}초`,s.oilT>0&&o.OP&&fw,'도중에 유량이 끊기면 처음부터 다시 셉니다.'],
  ['압축기 투입 (CR)',[[`T ${s.tm.oilOn}초`,s.oilT>=s.tm.oilOn,'t'],['오일 30℃',r[0][1]],['베인 닫힘',x.VCS],['냉수 온도',r[2][1]],['재기동 방지',r[3][1],'b'],['정지 완료',ph!=='coast','b'],['이상',A,'b']],'CR',o.CR,'기동 조건 네 가지가 모두 이어져야 붙고, 붙은 뒤에는 자기유지로 버팁니다. 정지할 때는 베인이 닫힌 뒤 풀립니다.',['CR 자기유지',o.CR,5]],
  ['주 접촉기 MC1',[['CR',!!o.CR],['주전원',x.PWR],['보호계전기',!x.STA,'b']],'MC1',o.M1&&x.PWR,'붙으면 6600V가 리액터를 거쳐 모터로 갑니다.'],
  ['리액터 단락 MC2',[['MC1',!!o.M1&&x.PWR],['T 가속',!!o.M2,'t']],'MC2 (2M)',o.M2,`속도가 오르면 리액터를 건너뜁니다. 여기서는 8초로 가정했고, ${s.tm.s2m}초 안에 오지 않으면 기동 실패입니다.`],
  ['베인 열림',[['2M 입력',x.M2],[`T ${s.tm.vOpen}초`,ph==='run','t']],'베인 자동 제어',ph==='run','2M이 들어오고 지연 시간이 지나면 베인이 천천히 열립니다.'],
  ['이상 정지',[['보호 접점·센서',!A]],'이상 출력, 버저',!A,'하나라도 걸리면 CR을 풀어 압축기를 바로 끕니다. 오일과 냉수는 후순환을 마칩니다.']]}
function ladder(R,i){const[n,C,coil,on,d,par]=R,W=Math.max(($('cPane').clientWidth-48)/FZ,C.length*84+165),cw=(W-170)/C.length,y=34;let o='',live=true;const g='#2aa64f',l=v=>v?g:'var(--ink)',pn=par?par[2]||C.length:0,pm=8+cw/2;o+=`<path d="M8 8V${par?98:66}" stroke="${g}" stroke-width="3"/><path d="M${W-8} 8V${par?98:66}" stroke="var(--ink)" stroke-width="3"/>`;
  C.forEach((c,j)=>{const x=8+j*cw,m=x+cw/2,w=live?2.6:1.8;o+=`<path d="M${x} ${y}H${m-9}M${m-9} ${y-11}V${y+11}" stroke="${l(live)}" stroke-width="${w}" fill="none"/>`;const p=live;live=live&&!!c[1];o+=`<path d="M${m+9} ${y-11}V${y+11}M${m+9} ${y}H${x+cw}" stroke="${l(live)}" stroke-width="${live?2.6:1.8}" fill="none"/>`;if(c[2]==='b')o+=`<path d="M${m-13} ${y+12}L${m+13} ${y-12}" stroke="var(--ink)" stroke-width="2"/>`;if(c[1])o+=`<rect x="${m-7}" y="${y-9}" width="14" height="18" fill="${g}" opacity=".35"/>`;if(c[2]==='t')o+=`<path d="M${m-8} ${y-14}q8 -8 16 0" stroke="var(--ink)" stroke-width="1.8" fill="none"/>`;o+=`<text x="${m}" y="${y+28}">${c[0]}</text>`;if(par&&j+1===pn){live=live||!!par[1];o+=`<path d="M8 78H${pm-9}M${pm-9} 67V89" stroke="${g}" stroke-width="2.2" fill="none"/><path d="M${pm+9} 67V89M${pm+9} 78H${x+cw}V${y}" stroke="${l(par[1])}" stroke-width="2.2" fill="none"/>${par[1]?`<rect x="${pm-7}" y="69" width="14" height="18" fill="${g}" opacity=".35"/>`:''}<text x="${pm+20}" y="96" style="text-anchor:start">${par[0]}</text>`}});
  const e=8+C.length*cw;o+=`<path d="M${e} ${y}H${W-92}" stroke="${l(on)}" stroke-width="2.4"/><circle cx="${W-78}" cy="${y}" r="14" fill="${on?g:'var(--paper)'}" stroke="var(--ink)" stroke-width="2.4"/><path d="M${W-64} ${y}H${W-8}" stroke="var(--ink)" stroke-width="2"/><text x="${W-78}" y="${y+28}">${coil}</text>`;
  return`<h3>${i+1}. ${n}</h3><div class="lad"><svg viewBox="0 0 ${W} ${par?104:72}" style="width:${W*FZ}px" role="img" aria-label="${n} 회로, 지금 ${on?'켜짐':'꺼짐'}">${o}</svg></div><p class="nt">${d}</p>`}
function cirMain(){const pw=!s.f.power,m1=s.out.M1&&pw,m2=s.out.M2&&pw&&!s.f.d2m,g='#2aa64f',c=v=>v?g:'var(--ink)',L=(d,v)=>`<path d="${d}" stroke="${c(v)}" stroke-width="${v?3.4:2.2}" fill="none"/>`,B=(x,y,w,h,t,v,sub)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${v?'color-mix(in srgb,#2aa64f 32%,var(--paper))':'var(--paper)'}" stroke="var(--ink)" stroke-width="2.2"/><text x="${x+w/2}" y="${y+h/2+5}">${t}</text>${sub?`<text class="n" x="${x+w+8}" y="${y+h/2+5}" style="text-anchor:start">${sub}</text>`:''}`;
  return`<div class="lad"><svg viewBox="0 0 430 520" style="width:${430*FZ}px;max-width:100%" role="img" aria-label="6600V 주회로. 지금 ${m2?'운전':m1?'리액터 기동':'꺼짐'}"><text x="150" y="18">3상 6600V 60Hz</text>${L('M150 26V52',pw)}${B(120,52,60,34,'PF',pw,'전력퓨즈')}${L('M150 86V112',pw)}${L('M150 100H70V118',pw)}${B(40,118,60,30,'PT',pw)}<text class="n" x="70" y="166">전압 측정</text>${L('M150 112V142',pw)}${B(110,142,80,40,'MC1',m1,'주 진공접촉기')}${L('M150 182V212H100V236',m1)}${L('M150 212H220V236',m1)}${B(60,236,80,44,'리액터',m1&&!m2)}${B(180,236,80,44,'MC2',m2,'리액터 단락 (2M)')}${L('M100 280V306H150V330',m1)}${L('M220 280V306H150',m2)}${B(120,330,60,30,'CT',m1,'전류 측정, 모터보호계전기')}${L('M150 360V392',m1)}<circle cx="150" cy="430" r="38" fill="${m1?'color-mix(in srgb,#2aa64f 32%,var(--paper))':'var(--paper)'}" stroke="var(--ink)" stroke-width="2.6"/><text x="150" y="427">M</text><text x="150" y="444">3~</text><text class="n" x="198" y="426" style="text-anchor:start">260kW, 26.9A</text><text class="n" x="198" y="446" style="text-anchor:start">지금 ${f1(s.I)}A</text><text x="150" y="496">${!pw?'주전원 없음':m2?'정격 전압으로 운전':m1?'리액터로 전류를 줄여 기동 중':'꺼짐'}</text></svg></div>
  <ol class="stg"><li class="${m1?'dn':''}">CR이 붙으면 MC1이 붙어 리액터를 거쳐 모터에 전기가 갑니다.<small>전류를 정격의 약 4배로 줄입니다. 바로 걸면 약 6배입니다. ${pg('95')}</small></li><li class="${m2?'dn':m1?'nw':''}">속도가 오르면 MC2가 붙어 리액터를 건너뜁니다.<small>가속 시간 8초는 가정</small></li><li class="${s.inn.M2?'dn':''}">2M 접점이 제어반에 기동 완료를 알립니다.<small>20초 안에 와야 합니다. ${pg('68')}</small></li></ol><p class="nt">매뉴얼의 6600V 리액터 기동반 사진(26쪽)과 순서도(68쪽)를 바탕으로 그렸습니다. MC1, MC2는 이 화면에서 붙인 이름입니다. 실제 기동 방식, 기기 번호, 선번호는 우리 장비의 승인도면으로 확인하세요.</p>`}
/* 표준 타임차트: 구간마다 폭은 같게, 걸리는 시간은 글자로 */
function tc(T,seg,rows,cur){const w=Math.max(330,($('cPane').clientWidth-30)/FZ),L=96,cw=(w-L-4)/seg.length,rh=26,H=rows.length*rh;let o='';
  if(cur>=0)o+=`<rect x="${L+cur*cw}" y="0" width="${cw}" height="${H+52}" fill="var(--go)" opacity=".16"/>`;
  seg.forEach((g,i)=>{o+=`<path d="M${L+i*cw} 0V${H+4}" stroke="var(--line)" stroke-dasharray="3 3"/>${g[0].split(' ').map((x,j)=>`<text x="${L+i*cw+cw/2}" y="${H+17+j*14}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ink)">${x}</text>`).join('')}<text x="${L+i*cw+cw/2}" y="${H+46}" text-anchor="middle" font-size="11" fill="var(--dim)">${g[1]}</text>`});
  rows.forEach(([n,v],i)=>{const y=i*rh+20,h=y-12;let d='';v.forEach((k,j)=>{const x=L+j*cw,yy=k?h:y;d+=(j?`H${x}V${yy}`:`M${x} ${yy}`)});d+=`H${w-4}`;o+=`<text x="0" y="${y-1}" font-size="13" fill="var(--ink)">${n}</text><path d="${d}" fill="none" stroke="var(--neu)" stroke-width="2.4"/>`});
  return`<h3>${T}</h3><svg style="display:block;width:${w*FZ}px" viewBox="0 0 ${w} ${H+54}" role="img" aria-label="${T}">${o}</svg>`}
function cirTc(){const t=s.tm,p=s.phase;
  return tc('운전 버튼을 눌렀을 때',[['버튼','1.5초'],['냉각수 대기',t.cwOn+'초'],['유압 확인',t.oilChk+'초'],['오일 순환',t.oilOn+'초'],['기동 확인',t.s2m+'초 안'],['베인 대기',t.vOpen+'초'],['운전','']],[['냉수펌프',[0,1,1,1,1,1,1]],['냉수 유량',[0,1,1,1,1,1,1]],['냉각수펌프',[0,0,1,1,1,1,1]],['냉각수 유량',[0,0,1,1,1,1,1]],['유압펌프',[0,0,1,1,1,1,1]],['압축기 (CR)',[0,0,0,0,1,1,1]],['2M 완료',[0,0,0,0,0,1,1]],['베인 열림',[0,0,0,0,0,0,1]]],p==='chw'?1:p==='cw'||p==='oil'&&s.pt<t.oilChk?2:p==='oil'||p==='wait'?3:p==='cr'?4:p==='vdel'?5:p==='run'?6:-1)
  +`<p class="nt">유압 확인 10초는 오일 순환 180초 안에 들어 있습니다. 압축기가 켜지기 전에 인터록이나 유량이 빠지면 경고, 켜진 뒤에 빠지면 이상 정지입니다. ${pg('69')}</p>`
  +tc('정지 버튼을 눌렀을 때',[['버튼','1.5초'],['베인 닫기',t.vcOff+'초 안'],['냉각수 후순환',t.cwOff+'초'],['오일 후순환',Math.max(t.oilOff,t.chOff)+'초까지'],['정지','']],[['냉수펌프',[1,1,1,1,0]],['냉각수펌프',[1,1,1,0,0]],['유압펌프',[1,1,1,1,0]],['압축기 (CR)',[1,1,0,0,0]],['2M 완료',[1,1,0,0,0]],['베인 열림',[1,0,0,0,0]]],p==='vclose'?1:p==='coast'?(s.pt<t.cwOff?2:3):-1)
  +`<p class="nt">냉각수펌프와 유압펌프의 시간은 둘 다 압축기가 꺼진 때부터 셉니다. ${pg('70')}</p><h3>지금 운전의 실제 기록</h3>${chart()}`}
const tCir=()=>subs('cir',[['lad','제어 시퀀스',()=>`<p class="nt">매뉴얼의 순서도와 타이밍 그림(68~70쪽)을 릴레이 회로로 풀어 그린 것입니다. 초록이 지금 이어진 곳입니다. 실제로는 제어반 보드의 프로그램이 처리하므로 이 그림에는 실제 선번호가 없습니다. 승인도면을 주시면 선번호를 넣을 수 있습니다.</p>${RUNG().map(ladder).join('')}`],['main','6600V 주회로',cirMain],['tc','타임차트',cirTc]]);

/* ---------- 이상 ---------- */
const FG=()=>[...new Set(TB_FAULT.map(f=>f.g))];
function fCard(f){const op=openF===f.id,on=s.f[f.id],now=s.alarm===f.id;return`<div class="fl0 ${op?'op':''}"><button type="button" data-f="${f.id}" aria-expanded="${op}"><b>${f.n}</b>${now?'<span class="tagx now">지금 발생</span>':on?'<span class="tagx evap">만들어 둠</span>':`<span class="tagx">${f.id==='oillo'?'기동 대기':'바로 정지'}</span>`}</button>${op||prn?`<div><dl><dt>조건</dt><dd>${f.c}</dd><dt>신호</dt><dd>${f.sig}</dd><dt>원인</dt><dd>${ul(f.why)}</dd><dt>조치</dt><dd>${ul(f.fix)}</dd></dl>${pg(f.p)}${prn?'':`<div class="br">${on?`<button type="button" class="p" data-fx="${f.id}">고치기</button>`:`<button type="button" class="r" data-t="${f.id}">이 이상 만들어 보기</button>`}</div>`}</div>`:''}</div>`}
function tFlt(){const A=s.alarm&&flt(s.alarm);let o='';
  if(A){const st=s.phase==='stop',bad=tbBad(s,A.id);o+=`<div class="alm"><h3>${A.n}</h3><p>${A.c}</p><p>${!st?`압축기를 껐고 후순환 중입니다 (${mm(s.pt)} / ${mm(s.tm.oilOff)}).`:bad?'원인이 아직 남아 있습니다. 고친 뒤 리셋하세요.':'원인이 없어졌습니다. 리셋할 수 있습니다.'}</p><div class="br">${s.f[A.id]?`<button type="button" class="p" data-fx="${A.id}">원인 고치기</button>`:''}<button type="button" data-a="reset">리셋</button><button type="button" data-a="buz">버저 ${s.buz?'끄기':'꺼짐'}</button></div></div>`}
  else if(s.warn)o+=`<div class="vnow warn">${s.warn}</div>`;
  return o+subs('flt',[...FG().map((g,i)=>['g'+i,g,()=>TB_FAULT.filter(f=>f.g===g).map(fCard).join('')]),
    ['sc','상황 만들기',()=>`<p class="nt">경보가 아니라 원인을 넣어 봅니다. 압력과 온도가 어떻게 번지는지, 제어반이 어떻게 버티는지 볼 수 있습니다. 60배로 두면 빨리 지나갑니다.</p>${TB_CAUSE.map(([k,n,d])=>`<div class="fl0"><button type="button" data-cs="${k}"><b>${n}<br><span class="nt">${d}</span></b><span class="tagx${s.f[k]?' evap':''}">${s.f[k]?'고치기':'만들기'}</span></button></div>`).join('')}`],
    ['etc','증상으로 찾기',()=>TB_ETC.map(([n,L,p])=>`<h3>${n}</h3>${ul(L)}${pg(p)}`).join('')]])}

/* ---------- 작업 순서, 입출력, 안내서, 기준값 ---------- */
function pBody(p){const c=P.ck[p.id]||[];return`${p.warn?`<div class="warn"><p>${p.warn}</p></div>`:''}<ul class="ck">${p.s.map((x,i)=>`<li class="${c[i]?'on':''}"><button type="button" data-c="${i}" aria-pressed="${!!c[i]}"><i>${c[i]?'✓':i+1}</i><span>${x}</span></button></li>`).join('')}</ul><p>${pg(p.p)}</p>`}
function tProc(){const p=TB_PROC.find(p=>p.id===proc);if(p)return`<div class="br"><button type="button" data-p="">◀ 목록</button>${(P.ck[p.id]||[]).some(Boolean)?'<button type="button" data-a="ck0">체크 지우기</button>':''}</div><h3>${p.n}</h3>${pBody(p)}`;
  if(prn)return TB_PROC.map(p=>`<h3>${p.n}</h3>${pBody(p)}`).join('');return[...new Set(TB_PROC.map(p=>p.g))].map(g=>`<h3>${g}</h3>${TB_PROC.filter(p=>p.g===g).map(p=>`<div class="fl0"><button type="button" data-p="${p.id}"><b>${p.n}</b><span class="tagx">${(P.ck[p.id]||[]).filter(Boolean).length}/${p.s.length}</span></button></div>`).join('')}`).join('')}
function live(k){if(k.startsWith('a:')){const i=k.slice(2),v=s[i];return[/^(pe|pc|dp)$/.test(i)?f2(v)+'kg/㎠':i==='I'?f1(v)+'A':/^(u|dif|hg)$/.test(i)?Math.round(v)+'%':f1(v)+'℃','']}
  const v={...s.out,RUN:tbComp(s),WARN:!!s.warn,ALM:!!s.alarm,BZ:s.buz,...s.inn,M2:s.inn.M2}[k];return v?['닫힘',/^(TES|PCS|BRG|WND|OPOL|STA|ALM|WARN|BZ)$/.test(k)?'bad':'on']:['열림','']}
function tIO(){const Q=q.trim().toLowerCase(),tb=([g,p,L],h)=>{const R=L.filter(r=>!Q||r.join(' ').toLowerCase().includes(Q));return R.length?`${h?`<h3>${g}</h3>`:''}<table class="iot"><tr><th>신호</th><th>상대편</th><th>지금</th></tr>${R.map(r=>{const v=live(r[2]);return`<tr><td style="white-space:normal">${r[0]}<small style="font-weight:400">${r[1]}</small></td><td>${r[3]}</td><td><em class="${v[1]}">${v[0]}</em></td></tr>`}).join('')}</table><p class="nt">${pg(p)}</p>`:''};
  let o=`<input class="fld" id="cQ" type="search" placeholder="신호 이름으로 찾기 (예: 유량, 인터록, 2M)" value="${esc(q)}" aria-label="입출력 찾기">`;if(Q){const r=TB_IO.map(x=>tb(x,1)).join('');return o+(r||'<p class="nt">찾는 신호가 없어요.</p>')}
  return o+subs('io',TB_IO.map((x,i)=>['i'+i,x[0],()=>tb(x)]))+'<p class="nt">매뉴얼에는 단자 번호가 없습니다. 단자 번호와 선번호는 제어반 승인도면에 있습니다.</p>'}
const bk=x=>typeof x==='string'?`<p>${x}</p>`:x.u?ul(x.u):`<div style="overflow-x:auto"><table class="iot"><tr>${x.t.map(h=>`<th>${h}</th>`).join('')}</tr>${x.r.map(r=>`<tr>${r.map(c=>`<td style="white-space:normal">${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
const secT=([n,p,L])=>[n,...L.flatMap(x=>typeof x==='string'?[x]:x.u||x.r.flat())].join(' ').toLowerCase(),sec=([n,p,L])=>`<h3>${n}</h3>${L.map(bk).join('')}<p>${pg(p)}</p>`;
function tMan(){const Q=q.trim().toLowerCase();let o=`<input class="fld" id="cQ" type="search" placeholder="안내서에서 찾기 (예: 오일, 서징, 절연)" value="${esc(q)}" aria-label="안내서 찾기">`;if(prn)return TB_BOOK.map(([n,S])=>`<h2>${n}</h2>${S.map(sec).join('')}`).join('');
  if(Q){const R=TB_BOOK.flatMap(([n,S])=>S.filter(x=>secT(x).includes(Q)));return o+(R.length?R.map(sec).join(''):'<p class="nt">안내서에 없는 말이에요. 이상·경보, 작업 순서, 기준값 탭에도 내용이 있습니다.</p>')}
  chap=Math.min(chap,TB_BOOK.length-1);return o+`<div class="sbs" role="tablist" aria-label="장">${TB_BOOK.map(([n],i)=>`<button type="button" role="tab" data-ch="${i}" aria-selected="${i===chap}">${n}</button>`).join('')}</div>${TB_BOOK[chap][1].map(sec).join('')}<p class="nt">LG전자 RCWFH 영문 매뉴얼(121쪽)의 내용을 간추려 우리말로 새로 쓴 안내서입니다. 전체 번역본이 아니므로 자세한 내용은 쪽 번호를 눌러 원문을 보세요. 원문은 인터넷에 연결되어 있어야 열립니다.</p><p><a href="${TB_PDF}" target="_blank" rel="noopener noreferrer">영문 매뉴얼 전체 열기</a></p>`}
function tRef(){return subs('ref',[['np','명판',()=>TB_NPL.map(([n,L])=>`<h3>${n}</h3>${rf(L)}`).join('')+'<p class="nt" style="margin-top:8px">현장 명판 사진 다섯 장에서 옮긴 값입니다. 제조번호와 용기번호는 넣지 않았습니다.</p>'],...TB_REF.map(([g,L],i)=>['r'+i,g,()=>rf(L)]),
  ['w','수질',()=>`<table class="iot"><tr><th>항목</th><th>순환 냉각수</th><th>순환 냉수</th></tr>${TB_WATER.map(r=>`<tr>${r.map(c=>`<td style="white-space:normal">${c}</td>`).join('')}</tr>`).join('')}</table><p class="nt">${pg('97')}</p>`],
  ['r134','R134a 압력',()=>`<table class="iot"><tr><th>온도</th><th>kg/㎠ (게이지)</th><th>MPa (게이지)</th></tr>${[-10,-5,0,3,5,7,10,15,20,25,30,32,35,37,40,42,43,45,50].map(t=>`<tr><td>${t}℃</td><td>${f2(tbP(t))}</td><td>${(tbP(t)*.0980665).toFixed(3)}</td></tr>`).join('')}</table><p class="nt">매뉴얼 표의 점 사이를 이어 계산했습니다. 압축기 명판의 설계온도 43℃에서 응축기 최고사용압력 1.00MPa가 되고, 이상 정지 10.00kg/㎠(0.98MPa)는 그 바로 아래입니다. ${pg('78')}</p>`]])}

/* ---------- 그리기 ---------- */
/* 조작판넬 (panel.js) */
const PX=()=>({k:'tb',s,P,prn,pg,phase:()=>PH[s.phase][0]+(s.alarm?' - '+flt(s.alarm).n:''),get:k=>k.startsWith('tm.')?s.tm[k.slice(3)]:s[k],set:(k,v)=>{if(k.startsWith('tm.'))s.tm[k.slice(3)]=P.tm[k.slice(3)]=v;else{s[k]=v;if(KEEP.includes(k))P.set[k]=v}}});
const tPan=()=>Panel.html(PX());
const TAB=[['op','운전',tOp],['pan','조작판넬',tPan],['cir','시퀀스 회로',tCir],['flt','이상·경보',tFlt],['proc','작업 순서',tProc],['io','입출력',tIO],['man','한글 안내서',tMan],['ref','기준값',tRef]];
function bar(){const[t,c]=PH[s.phase];$('cSt').className=s.alarm?'bad':c;$('cSt').innerHTML=`<i></i>${s.alarm&&s.phase==='stop'?'이상 정지':t}`;
  $('cMsg').innerHTML=s.alarm?`<b>${flt(s.alarm).n}</b> ${s.msg}`:s.msg?`<b>${s.msg}</b>`:s.warn?s.warn:s.phase==='stop'?'운전을 누르면 순서대로 기동합니다.':s.phase==='oil'?`오일 순환 ${mm(s.oilT)} / ${mm(s.tm.oilOn)}`:s.phase==='run'?`냉수 출구 ${f1(s.cho)}℃`:s.phase==='coast'?`${mm(s.pt)} / ${mm(s.tm.oilOff)}`:s.phase==='idle'?`냉수가 ${f1(s.sv+s.dAuto)}℃가 되면 다시 켜집니다.`:'';
  $('cGo').disabled=s.phase!=='stop'||!!s.alarm;$('cNo').disabled=s.phase==='stop'||s.phase==='vclose'||s.phase==='coast'&&!s.auto;$('cRe').disabled=!s.alarm;for(const b of $('cBar').querySelectorAll('[data-x]'))b.setAttribute('aria-pressed',+b.dataset.x===P.spd)}
const curK=()=>P.tab+proc+(P.sub[P.tab]||'')+(P.tab==='man'?chap:'');
function pane(force){const now=performance.now();if(!force&&(down||now-paneT<300||document.activeElement?.dataset?.bn||P.tab==='man'||P.tab==='proc'))return;paneT=now;const T=TAB.find(t=>t[0]===P.tab)||TAB[0],h=T[2](),box=$('cPane');if(h===paneKey)return;
  const same=box.dataset.cur===curK(),y=box.scrollTop,sx=box.querySelector('.sbs')?.scrollLeft||0,xs=[...box.querySelectorAll('.lad')].map(e=>e.scrollLeft),fo=document.activeElement?.id==='cQ'?document.activeElement.selectionStart:null,ae=document.activeElement?.dataset,fs=ae?.s?`[data-s="${ae.s}"]`:'',mo=[...box.querySelectorAll('details')].map(d=>d.open);
  box.innerHTML=h;paneKey=h;if(fs)box.querySelector(fs)?.focus();const same2=box.dataset.tab===P.tab;box.dataset.tab=P.tab;box.dataset.cur=curK();box.scrollTop=same?y:0;if(same2&&box.querySelector('.sbs'))box.querySelector('.sbs').scrollLeft=sx;if(same){box.querySelectorAll('.lad').forEach((e,i)=>e.scrollLeft=xs[i]||0);box.querySelectorAll('details').forEach((d,i)=>d.open=!!mo[i])}
  if(fo!=null){const e=$('cQ');e?.focus();e?.setSelectionRange(fo,fo)}for(const b of $('cTabs').children)b.setAttribute('aria-selected',b.dataset.b===P.tab)}
const fltTo=id=>{const f=flt(id);if(f){P.sub.flt='g'+FG().indexOf(f.g);openF=id}};
function tick(){const now=performance.now(),dt=Math.min(.5,(now-last)/1000);last=now;let d=dt*P.spd;while(d>1e-6){const h=Math.min(.25,d);tbTick(s,h);d-=h;trace()}
  if(s.alarm&&s.alarm!==seen){P.tab='flt';proc='';fltTo(s.alarm);paneKey='';pane(true);$('cPane').scrollTop=0}seen=s.alarm;paint();bar();pane()}
const reset=()=>{s=mk();TR=new Map;s.inn=tbIn(s);trace();seen=null};
function toast(t){if(t){s.msg=t;bar();const x=s;setTimeout(()=>{if(x.msg===t){x.msg='';if(isOpen)bar()}},3500)}}
const goTab=v=>{if(v==='flt'&&s.alarm)fltTo(s.alarm);P.tab=v;proc='';q='';paneKey='';$('cSheet').hidden=true;if($('chill').classList.contains('full'))$('cBig').click();pane(true);$('cPane').scrollTop=0;save()};
/* 이상을 만들어 본다. 기동을 막는 이상은 멈춘 상태에서, 나머지는 운전 중에 넣는다 */
function make(id){reset();if(id==='oillo'){s.to=25;tbFault(s,id);tbStart(s)}else if(id==='vane'){tbFault(s,id);tbStart(s)}else if(id==='start'){Object.assign(s.out,{CHP:1,CWP:1,OP:1});Object.assign(s,{ilC:1,ilW:1,flowCh:1,flowCw:1,dp:1.9,oilT:165});s.inn=tbIn(s);s.phase='oil';s.pt=165;tbLog(s,'오일 순환 끝나기 15초 전부터 시작');tbFault(s,id)}else{tbJump(s);tbFault(s,id)}s.msg='';trace()}
function init(){Chiller.unbuild();paneKey='';const C=$('chill');C.classList.remove('full');C.setAttribute('aria-label',NAME);
  C.innerHTML=`<div id="cBar"><b id="cUnit" data-tip="LG전자 RCWFHBMBABB.AL1C, 400RT, 6600V">${NAME}</b><span id="cSt"></span><span id="cMsg" role="status" aria-live="polite"></span><button type="button" class="run" id="cGo" data-tip="제어반의 운전 버튼과 같습니다. 냉수펌프부터 압축기까지 순서대로 켜집니다.">운전</button><button type="button" class="stp" id="cNo" data-tip="베인을 닫고 압축기를 끈 뒤 오일과 냉수를 더 돌리고 멈춥니다.">정지</button><button type="button" id="cRe" data-tip="멈춘 뒤 원인이 없어져야 알람이 풀립니다.">리셋</button><div class="sg" role="group" aria-label="시간 빠르기"><button type="button" data-x="1" data-tip="실제 시간과 같은 빠르기입니다.">1배</button><button type="button" data-x="10" data-tip="10배 빠르게 봅니다.">10배</button><button type="button" data-x="60" data-tip="1초에 1분씩 지나갑니다.">60배</button></div></div>
  <div id="cMain"><div class="cRow"><div class="chips" id="cLay" role="group" aria-label="흐름 고르기"></div><div id="cz"><button type="button" data-z="1.25" aria-label="확대">+</button><button type="button" data-z="0.8" aria-label="축소">−</button><button type="button" data-z="0">맞춤</button></div><button type="button" id="cBig">크게 보기</button></div><div id="cScroll">${build()}</div><div id="cWalk"></div></div>
  <section id="cPanel"><div id="cTabs" role="tablist">${TAB.map(t=>`<button type="button" role="tab" data-b="${t[0]}">${t[1]}</button>`).join('')}</div><div id="cPane"></div></section><aside id="cSheet" aria-label="기기 설명" hidden></aside>`;
  $('cBar').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.x)P.spd=+b.dataset.x;if(b.id==='cGo')toast(tbStart(s));if(b.id==='cNo')toast(tbStop(s));if(b.id==='cRe')toast(tbReset(s));save();bar();pane(true)};
  $('cLay').onclick=e=>{const l=e.target.closest('[data-lay]')?.dataset.lay;if(l){P.lay=l;step=0;stopAuto();walk();save()}};
  $('cWalk').onclick=e=>{const b=e.target.closest('[data-w]');if(!b)return;if(b.dataset.w==='auto'){if(auto)stopAuto();else auto=setInterval(()=>{step++;walk()},4500)}else{stopAuto();step+=+b.dataset.w}walk()};
  $('cSvg').onclick=e=>{const g=e.target.closest('[data-e]');if(g)eqInfo(g.dataset.e);else $('cSheet').hidden=true};
  $('cSheet').onclick=e=>{if(e.target.closest('.x'))$('cSheet').hidden=true};
  $('cBig').onclick=e=>{const b=C.classList.toggle('full');e.target.textContent=b?'작게 보기':'크게 보기';size()};
  const zs=()=>parseFloat($('cSvg').style.width)/1240,Z=k=>{zm=Math.max(.25,Math.min(2.2,k));size()};
  $('cz').onclick=e=>{const z=e.target.closest('[data-z]')?.dataset.z;if(z==='0'){zm=0;return size()}if(z)Z(zs()*z)};
  const B=$('cScroll');B.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();Z(zs()*(e.deltaY<0?1.1:.9))},{passive:false});
  B.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0)pan=[e.clientX,e.clientY,B.scrollLeft,B.scrollTop]});
  let pin=null;const td=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);B.addEventListener('touchstart',e=>{if(e.touches.length===2)pin=[td(e),zs()]},{passive:true});
  B.addEventListener('touchmove',e=>{if(!pin||e.touches.length!==2)return;e.preventDefault();const r=B.getBoundingClientRect(),mx=(e.touches[0].clientX+e.touches[1].clientX)/2-r.left,my=(e.touches[0].clientY+e.touches[1].clientY)/2-r.top,k0=zs(),x=(B.scrollLeft+mx)/k0,y=(B.scrollTop+my)/k0;Z(pin[1]*td(e)/pin[0]);const k=zs();B.scrollLeft=x*k-mx;B.scrollTop=y*k-my},{passive:false});B.addEventListener('touchend',()=>pin=null);
  if(!once){once=true;addEventListener('pointermove',e=>{if(pan&&isOpen){const b=$('cScroll');b.scrollLeft=pan[2]-(e.clientX-pan[0]);b.scrollTop=pan[3]-(e.clientY-pan[1])}});for(const n of['pointerup','pointercancel'])addEventListener(n,()=>{pan=null;setTimeout(()=>down=false,60)})}
  $('cTabs').onclick=e=>{const b=e.target.closest('[data-b]')?.dataset.b;if(b)goTab(b)};
  const box=$('cPane');box.addEventListener('pointerdown',()=>down=true);
  box.addEventListener('change',e=>{const k=e.target.dataset?.bn;if(!k)return;const v=Math.round(parseFloat(e.target.value)),[a,b]=TMR[k];if(isFinite(v)&&v>=a&&v<=b){s.tm[k]=P.tm[k]=v;save()}else toast(`${a}~${b}초 사이로 적어 주세요.`);e.target.value=s.tm[k];e.target.blur();pane(true)});
  box.addEventListener('keydown',e=>{if(e.target.dataset?.bn&&e.key==='Enter')e.target.blur()});
  box.addEventListener('input',e=>{const t=e.target;if(t.id==='cQ'){q=t.value;return pane(true)}const k=t.dataset.s;if(!k)return;const v=k==='load'?+t.value/100:+t.value;s[k]=v;if(KEEP.includes(k))P.set[k]=v;t.nextElementSibling.textContent=t.value+t.nextElementSibling.dataset.u;save()});
  box.onclick=e=>{const t=e.target,g=a=>t.closest(`[data-${a}]`)?.dataset[a];let v;
    if((v=g('pn'))!=null){Panel.act(PX(),v);s.inn=tbIn(s);paint();bar();save();return pane(true)}
    if((v=g('sb'))!=null){P.sub[v]=t.closest('[data-sb]').dataset.v;save();return pane(true)}
    if((v=g('tb'))!=null)return goTab(v);
    if((v=g('ch'))!=null){chap=+v;return pane(true)}
    if((v=g('vm'))!=null){s.vm=v==='man'?Math.round(s.u):null;return pane(true)}
    if((v=g('hg'))!=null){s.hgOn=P.set.hgOn=v==='1';save();return pane(true)}
    if((v=g('fx'))!=null){tbFault(s,v);return pane(true)}
    if((v=g('t'))!=null){make(v);P.tab='flt';fltTo(v);seen=null;return pane(true)}
    if((v=g('cs'))!=null){if(!s.f[v]){if(v==='vane')make(v);else{if(s.phase!=='run'&&v!=='htr'){reset();tbJump(s)}tbFault(s,v)}}else tbFault(s,v);return pane(true)}
    if((v=g('f'))!=null){openF=openF===v?'':v;return pane(true)}
    if((v=g('c'))!=null){const c=P.ck[proc]||=[];c[+v]=!c[+v];save();return pane(true)}
    if((v=g('p'))!=null){proc=v;const p=TB_PROC.find(p=>p.id===v);for(const x of $('cSvg').querySelectorAll('.eq,.pp'))x.classList.toggle('hot',!!p?.hl?.includes(x.dataset.e));return pane(true)}
    if((v=g('a'))!=null){if(v==='jump'){TR=new Map;tbJump(s);seen=null;trace()}if(v==='new')reset();if(v==='reset')toast(tbReset(s));if(v==='buz')s.buz=!s.buz;if(v==='ck0'){P.ck[proc]=[];save()}if(v==='set0'){P.set={};P.tm={};const n=tbNew();for(const k of KEEP)s[k]=n[k];s.tm=n.tm;s.vm=null;save()}paint();bar();return pane(true)}};
  ro?.disconnect();ro=new ResizeObserver(()=>{if(isOpen)size()});ro.observe(B);s.inn=tbIn(s);trace()}
return{
  open(){if(isOpen)return;init();isOpen=true;$('chill').hidden=false;$('app').classList.add('ch');size();walk();paint();bar();pane(true);last=performance.now();clearInterval(timer);timer=setInterval(tick,100);tick()},
  close(){if(!isOpen)return;isOpen=false;clearInterval(timer);stopAuto();ro?.disconnect();$('chill').hidden=true;$('app').classList.remove('ch')},
  fz(){paneKey='';if(isOpen){size();pane(true)}},get on(){return isOpen},get unit(){return'tb'},get title(){return NAME+' 계통도'},
  tab(t){t=TAB.some(x=>x[0]===t)?t:'op';if(isOpen)goTab(t);else P.tab=t},
  key(k){if(k==='esc'){$('cSheet').hidden=true;return}if(k==='run'){toast(s.phase==='stop'?tbStart(s):tbStop(s));bar()}},
  sheet(){const t=TAB.find(t=>t[0]===P.tab);prn=true;let H;try{H=t[2]()}finally{prn=false}return{unit:NAME,name:t[1]+(P.tab==='proc'&&proc?' '+TB_PROC.find(p=>p.id===proc).n:''),html:H,css:'.br,.sl,.bn,.sg,input,button.x{display:none}button{all:unset}.lad text{text-anchor:middle;font-weight:700}.stg,.ck{padding-left:0;list-style:none}.stg li,.ck li,.rf,.fl0{border-bottom:1px solid #ccc;padding:5px 0;font-size:12px}.stg small,.nt{color:#666;font-size:11px;display:block}.ck i{font-style:normal;display:inline-block;width:22px;font-weight:700}.rf{display:flex;gap:10px}.rf span{flex:1}.pg,.pg a{color:#555;font-size:11px;margin-left:6px;text-decoration:none}.warn{background:#fff3d6;padding:6px 10px;font-size:12px;margin:8px 0}dl{display:grid;grid-template-columns:60px 1fr;font-size:12px;margin:4px 0}dd{margin:0}ul{font-size:12px;margin:2px 0;padding-left:18px}small{display:block;color:#666}em{font-style:normal}.vg{display:grid;grid-template-columns:repeat(4,1fr);font-size:12px}.tagx{display:none}'}},
  _s:()=>s,_r:RUNG,_make:make,_reset:reset}
})();
