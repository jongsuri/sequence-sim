/* ===== 부품 모습: 실물(3D 그림)과 기호(납작한 그림). 둘 다 요즘 제품 모양이고 단자 위치는 같다 ===== */
const RIMG=(n,w,h,x=0,y=0,a='')=>`<image href="real/${n}.webp" x="${x}" y="${y}" width="${w}" height="${h}"${a}/>`;
const RX=(x,y,t,z=10,f='#1d2226',a='middle',w=700)=>`<text x="${x}" y="${y}" font-size="${z}" font-weight="${w}" text-anchor="${a}" fill="${f}">${t}</text>`;
const RLED=(x,y,c,r=3)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r*2.4}" fill="${c}" opacity=".32"/>`;
const RBAR=(x,y,w,h,f,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h/2}" fill="#2a3238"/><rect x="${x}" y="${y}" width="${(w*Math.max(0,Math.min(1,f))).toFixed(1)}" height="${h}" rx="${h/2}" fill="${c}"/>`;
const fitZ=(t,z,n)=>String(t).length>n?+(z*n/String(t).length).toFixed(1):z;
const amps=v=>v>=1000?String(Math.round(v)):v.toFixed(1);
const RID=(p,x=32,y=13.5,f='#f4f6f7')=>RX(x,y,esc(p.id),10,f);
/* 화면에 뜨는 값: 실물과 기호가 함께 쓴다 */
const OV={
line:(p,n,w,a)=>opt(p,'src')==='off'?(a?RX(w/2,-5,a,12,'var(--ink)'):''):typ(p).poles.map((_,i)=>`<path d="M${16+32*i} 5V-7" stroke-width="4" stroke="#1d2226"/>`).join('')+RX(w/2,-11,(n===2?'220V':'380/220V')+(a?' '+a:''),12,'var(--ink)'),
eocr:(p,s)=>{const set=opt(p,'amp'),I=s.I||0,t=s.trip?(s.trip==='결상'?'PF':'OL'):amps(I);return RX(14,48,esc(p.id),10,'#9fb0ba','start')+RX(88,71,t,fitZ(t,27,5),s.trip?'#ff5545':'#f2f8fb','end')+RX(92,71,s.trip?'':'A',12,'#9fb0ba','start')+RBAR(14,76.5,74,3,I/set,I>set?'#ff5545':'#00c98a')+RX(14,95,`설정 ${set}A`,10,'#7fc4ff','start')+(s.trip?RLED(143,46,'#ff3b2c'):RLED(143,46,'#00c96a',2.4))+RX(120,78,'RESET',9,s.trip?'#ff9b90':'#8b979e')},
tm:lab=>(p,s)=>{const flk=p.type==='flk',left=p.type==='toff'?(!s.on&&s.done):(s.on&&!s.done),set=opt(p,'t'),t=flk?(s.on?(s.done?'ON':'OFF'):set+'/'+opt(p,'t2')):(p.type==='ton'&&s.on&&s.done?'0.0':(left?Math.max(0,set-s.t):set).toFixed(1));
  return RX(14,54,`${esc(p.id)}  ${lab}`,9,'#7fc4ff','start')+RX(flk?112:104,72,t,fitZ(t,22,6),'#f2f8fb','end')+(flk?'':RX(107,72,'s',11,'#9fb0ba','start'))+RX(14,72,'OUT',10,s.done?'#ff5545':'#4a555c','start')+(flk?'':RBAR(14,76,98,2.4,left?1-s.t/set:s.done?1:0,'#00c98a'))},
tc:(p,s,e)=>(s.on?RX(104,42,(e?.temp??22).toFixed(1),fitZ((e?.temp??22).toFixed(1),33,5),'#f2f8fb','end')+RX(108,42,'℃',12,'#9fb0ba','start')+RX(104,70,opt(p,'sv'),20,'#3fe08a','end'):'')+RX(12,18,'PV',9,'#8b979e','start')+RX(12,70,'SV',9,'#8b979e','start')+RX(149,19,esc(p.id),11,'#dfe6ea','end')+RX(149,42,'OUT',10,s.done?'#ff5545':'#4a555c','end'),
ps:(p,s)=>RX(73,48,(s.v??.8).toFixed(2),fitZ((s.v??.8).toFixed(2),20,5),s.on?'#ff5545':'#3fe08a','end')+RX(73,57,'MPa',7.5,'#8b979e','end')+RX(23,57,s.on?'OUT':'',7.5,'#ff5545','start'),
meter:(p,v,u,m,c)=>RX(11,17,esc(p.id),10,'#9fb0ba','start')+RX(74,44,v,fitZ(v,25,4),'#f2f8fb','end')+RX(77,44,u,12,'#9fb0ba','start')+RBAR(11,52,74,3.4,m,c),
float:(p,s,l)=>RX(79,42,'상',9,'#8b979e')+RX(79,68,'하',9,s.on?'#ffb23a':'#8b979e')+RLED(79,s.on?56:30.5,s.on?'#ffb23a':'#00c96a',2)+RX(37,74,Math.round(l)+'%',10,'#fff')};
const vmO=(p,r)=>{const v=lv(r,p);return OV.meter(p,String(Math.round(v)),'V',v/500,'#ff9d2e')},amO=(p,r)=>{const v=r?.I?.[p.id]?.['1']||0;return OV.meter(p,amps(v),'A',v/AMAX(v),'#2ea3ff')};
const mLab=(p,m,y)=>RX(m,y,`${esc(p.id)} ${opt(p,'kw')!=null?opt(p,'kw')+'kW':opt(p,'w')+'W'}`,12,'var(--ink)');
const spin=(s,m,cy,g)=>`<g class="${s.spd>0?(s.dir<0?'ccw':'cw')+(s.spd<.6?' slow':''):''}" style="transform-origin:${m}px ${cy}px">${g}</g>`;
const phLoss=(s,m,cy,r)=>s.state==='결상'?`<circle cx="${m}" cy="${cy}" r="${r}" fill="none" stroke="#ffb000" stroke-width="4" class="pulse"/>`:'';
const bzW='<path class="pulse" d="M6 27q-6 11 0 22M58 27q6 11 0 22" stroke="#ff8a00" stroke-width="3" fill="none"/>';

/* ---------- 실물 ---------- */
const rcb=n=>(p,s)=>{const w=32*n,h=n===2?120:136,a=opt(p,'amp')+'A',st=s.trip?'trip':s.on?'on':'off';return[RIMG(`${n===2?'cb':'cb'+n}_${st}`,w,h),(n===2?'':RX(n===3?20:28,64,a,fitZ(a,10,4))+RX(n===3?20:28,75,n+'P',8,'#5d676e'))+OV.line(p,n,w,n===2?a:'')]};
const rst=f=>(p,s)=>[RIMG(f(s),64,88),RID(p)];
const rmot=(img,sp,w,cy,d,ly)=>(p,s)=>{const m=w/2;return[RIMG(img,w,typ(p).h)+spin(s,m,cy,RIMG(sp,d,d,m-d/2,cy-d/2)),phLoss(s,m,cy,d/2+16)+mLab(p,m,ly)]};
const REAL={cb:rcb(2),cb3:rcb(3),cb4:rcb(4),
fuse:(p,s)=>[RIMG(s.trip?'fuse_bad':'fuse_ok',64,104),RX(16,64.5,esc(p.id),9,'#f4f6f7')+RX(48,64.5,opt(p,'amp')+'A',fitZ(opt(p,'amp')+'A',9,4),'#f4f6f7')],
tb:p=>{const n=opt(p,'n');return[Array.from({length:n},(_,i)=>RIMG('tb',32.3,72,32*i)).join(''),Array.from({length:n},(_,i)=>RX(16+32*i,40,i+1,11)).join('')+RX(16*n,83,esc(p.id),11,'var(--ink)')]},
mc:(p,s)=>[RIMG(s.on?'mc_on':'mc_off',192,152),RX(140,60.5,esc(p.id),12)+RX(140,87,`${opt(p,'volt')}V  1a1b`,10,'#5d676e')],
eocr:(p,s)=>[RIMG('eocr',160,136),OV.eocr(p,s)],
ry:(p,s)=>[RIMG(s.on?'ry_on':'ry_off',128,136),RX(74,52,esc(p.id),fitZ(p.id,9.5,3),'#f4f6f7')],
ry14:(p,s)=>[RIMG(s.on?'ry14_on':'ry14_off',144,176),RX(92,131,esc(p.id),12.5)],
...Object.fromEntries([['ton','ON 지연'],['toff','OFF 지연'],['flk','플리커']].map(([k,l])=>[k,(p,s)=>[RIMG('timer',128,136),OV.tm(l)(p,s)+(s.on?RLED(112,88,'#00d25c',2.2):'')]])),
pba:rst(s=>s.on?'pba_dn':'pba_up'),pbb:rst(s=>s.on?'pbb_dn':'pbb_up'),ems:(p,s)=>[RIMG(s.on?'ems_dn':'ems_up',64,88),RX(32,11.5,esc(p.id),9,'#f4f6f7')],ss:rst(s=>s.on?'ss_1':'ss_0'),
ss3:(p,s)=>[RIMG('ss3_'+(s.pos||0),128,88),RID(p,64)+RX(24,42,'수동',11,s.pos===-1?'#5cc0ff':'#9aa6ad')+RX(104,42,'자동',11,s.pos===1?'#5cc0ff':'#9aa6ad')],
lim:(p,s)=>[RIMG(s.on?'lim_1':'lim_0',96,112),RID(p,48,15)+(s.on?RX(31,31,'감지',10.5,'#ffb23a'):'')],
float:(p,s,r,e)=>{const l=e?.level??60,y=76-l*.48;return[RIMG('float',96,112)+`<rect x="15.5" y="${y.toFixed(1)}" width="43" height="${(77-y).toFixed(1)}" rx="4" fill="#1f8fe6" opacity=".62"/>${RIMG('ball',22,14,26,(y-7).toFixed(1))}`,RID(p,48,15)+OV.float(p,s,l)]},
ps:(p,s)=>[RIMG('ps',96,112),RID(p,48,15)+OV.ps(p,s)],
tc:(p,s,r,e)=>[RIMG('tc',160,112),OV.tc(p,s,e)],
lamp:(p,s,r)=>{const c=p.color||opt(p,'color'),v=s.demo?1:lv(r,p)/rated(p),a=Math.max(0,Math.min(1,v*v));return[RIMG('lamp_'+c+'0',64,88)+(v>.25?RIMG('lamp_'+c+'1',64,88,0,0,` opacity="${a.toFixed(2)}"`)+`<circle cx="32" cy="38" r="31" fill="${LC[c][1]}" opacity="${(.26*a).toFixed(2)}"/>`:''),RID(p)]},
bz:(p,s,r)=>[RIMG('bz',64,88),RID(p)+(s.demo||lv(r,p)>rated(p)*.7?bzW:'')],
motor3:rmot('motor3','pulley',128,80,42,140),motor6:rmot('motor6','pulley',192,80,42,140),motor1:rmot('motor1','blade',96,68,62,117),
heater:(p,s)=>[RIMG(s.hot?'heater_1':'heater_0',96,104),RX(48,103,esc(p.id),11,'var(--ink)')],
vm:(p,s,r)=>[RIMG('meter',96,96),vmO(p,r)],am:(p,s,r)=>[RIMG('meter',96,96),amO(p,r)]};
const RTERM=(p,n,[x,y,d],hot)=>`${hot?`<circle cx="${x}" cy="${y}" r="12" fill="#ff8a3c" fill-opacity=".45" stroke="#ff6a13" stroke-width="3"/>`:''}${p.type==='tb'?'':`<text class="RT" x="${x}" y="${d<0?y+19.5:y-11.5}">${n}</text>`}`;
const REALN=['cb','cb3','cb4'].flatMap(k=>['on','off','trip'].map(s=>k+'_'+s)).concat('fuse_ok fuse_bad tb mc_off mc_on eocr ry_off ry_on ry14_off ry14_on timer pba_up pba_dn pbb_up pbb_dn ems_up ems_dn ss_0 ss_1 ss3_-1 ss3_0 ss3_1 lim_0 lim_1 float ball ps tc meter bz motor3 motor6 motor1 pulley blade heater_0 heater_1 vvalve_0 vvalve_1 vpump'.split(' '),['g','r','y','w','b'].flatMap(c=>['lamp_'+c+'0','lamp_'+c+'1']));

/* ---------- 기호 ---------- */
const Q={s:'#f3f5f6',s2:'#dfe4e7',l:'#aeb7bd',a:'#2c3238',a2:'#20262b',g:'#0d1114',o:'#f07a00',t:'#5d676e'};
const R_=(x,y,w,h,f,r=6,st='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"${st?` stroke="${st}" stroke-width="1.2"`:''}/>`;
const roleT=(m,t)=>Object.entries(t).map(([n,[x,y]])=>m[n]?RX(x,y<60?39.5:105.5,m[n],10.5,Q.t,'middle',500):'').join('');
const bands=(w,h)=>R_(0,0,w,h,Q.s,7,Q.l)+`<path d="M7 0H${w-7}Q${w} 0 ${w} 7V31H0V7Q0 0 7 0Z" fill="${Q.a}"/><path d="M0 ${h-31}H${w}V${h-7}Q${w} ${h} ${w-7} ${h}H7Q0 ${h} 0 ${h-7}Z" fill="${Q.a}"/>`;
const tileF=(w,h,p,x=w/2)=>R_(0,0,w,h,Q.a,9)+RX(x,14,esc(p.id),12,'#f4f6f7');
const ringF=(cx,on,c)=>`<circle cx="${cx}" cy="38" r="20" fill="${Q.a2}"/><circle cx="${cx}" cy="38" r="18.6" fill="none" stroke="${on?c:'#59636b'}" stroke-width="2"/>`+(on?`<circle cx="${cx}" cy="38" r="23" fill="none" stroke="${c}" stroke-width="5" opacity=".3"/>`:'');
const fcb=n=>(p,s)=>{const w=32*n,h=n===2?120:136,m=n===2?25:w/2,a=opt(p,'amp')+'A',v=s.trip?'TRIP':s.on?'ON':'OFF',c=s.trip?'#f0a500':s.on?'#e0342b':'#7d888f',o=(h-120)/2,y=(s.trip?51:s.on?41:61)+o;
  return(n===2?R_(0,0,64,120,Q.s,7,Q.l)+R_(4,32,56,56,'#fff',6,Q.s2):bands(w,h))+R_(m-17,37+o,34,46,Q.a2,7)+R_(m-14,y,28,18,c,5)+RX(m,y+12.5,v,s.trip?9.5:11,'#fff')+(n===2?RX(51,58,a,fitZ(a,9,3))+RX(51,70,'2P',8,Q.t):RX((m-17)/2+1,h/2+4,a,fitZ(a,11,4))+RX(w-(m-17)/2-1,h/2+4,n+'P',11))+OV.line(p,n,w)};
const relF=(p,s,x,y,w,h)=>{return R_(x,y,w,h,Q.a,8)+R_(x+8,y+9,20,h-18,'#f2b600',3)+[0,1,2,3,4].map(i=>`<path d="M${x+8} ${y+14+i*(h-28)/4}h20" stroke="#b78600" stroke-width="1.4"/>`).join('')+`<path d="M${x+33} ${y+9}V${y+h-9}" stroke="#c9d0d4" stroke-width="3"/>`+[.32,.68].map(k=>`<circle cx="${x+42}" cy="${y+h*k}" r="2.4" fill="#e9edef"/><circle cx="${x+62}" cy="${y+h*k}" r="2.4" fill="#e9edef"/><path d="M${x+42} ${y+h*k}L${x+(s.on?62:60)} ${y+h*k-(s.on?0:8)}" stroke="${s.on?'#ff9d2e':'#e9edef'}" stroke-width="2.6" stroke-linecap="round"/>`).join('')+(s.on?RLED(x+w-9,y+10,'#00d25c',3):`<circle cx="${x+w-9}" cy="${y+10}" r="3" fill="#4a555c"/>`)};
const motF=(w,lab)=>(p,s)=>{const m=w/2,cy=80,R=34;let f='';for(let i=0;i<9;i++)f+=`M${m-R-6} ${cy-R+9+i*6.3}h${2*R+12}`;return R_(0,0,w,31,Q.a,7)+R_(m-15,28,30,20,Q.a,3)+`<path d="${f}" stroke="#8a9aa4" stroke-width="2.6"/>`+R_(m-R-3,cy+R-8,16,14,Q.a,3)+R_(m+R-13,cy+R-8,16,14,Q.a,3)+R_(m-R,cy-R,2*R,2*R,'#aebcc5',12,'#8a9aa4')+`<circle cx="${m}" cy="${cy}" r="26" fill="#8fa0ab"/><circle cx="${m}" cy="${cy}" r="22" fill="${Q.a}"/>`+spin(s,m,cy,`<circle cx="${m}" cy="${cy}" r="18" fill="#e84a2a"/>${[0,60,120,180,240,300].map(a=>`<rect x="${m-4.5}" y="${cy-19}" width="9" height="12" rx="2" fill="${a?'#e9edef':'#fff'}" transform="rotate(${a} ${m} ${cy})"/>`).join('')}<circle cx="${m}" cy="${cy}" r="9" fill="#e9edef"/><rect x="${m-1.6}" y="${cy-9}" width="3.2" height="5" fill="${Q.a}"/>`)+phLoss(s,m,cy,R+8)+mLab(p,m,140)};
const FLAT={cb:fcb(2),cb3:fcb(3),cb4:fcb(4),
fuse:(p,s)=>R_(0,0,64,104,Q.s,7,Q.l)+[16,48].map((x,i)=>R_(x-12,30,24,44,Q.a,6)+R_(x-8,35,16,20,Q.g,3)+`<path d="M${x-6} 45h12" stroke="${s.trip?'#4a555c':'#dfe6ea'}" stroke-width="3.4"${s.trip?' stroke-dasharray="3 5"':''}/>`+(s.trip?RLED(x,39,'#ff3b2c',1.8):'')+RX(x,68,i?opt(p,'amp')+'A':esc(p.id),i?fitZ(opt(p,'amp')+'A',10,4):10,'#f4f6f7')).join(''),
tb:p=>{const n=opt(p,'n');return R_(0,0,32*n,72,Q.s2,5,Q.l)+Array.from({length:n},(_,i)=>(i?`<path d="M${32*i} 1V71" stroke="${Q.l}"/>`:'')+R_(32*i+5,29.5,22,13,'#fff',2)+RX(16+32*i,40,i+1,11)).join('')+RX(16*n,83,esc(p.id),11,'var(--ink)')},
mc:(p,s)=>bands(192,152)+R_(14,46,5,60,s.on?'#00c96a':Q.l,2.5)+R_(28,42,70,68,Q.a,8)+R_(38,s.on?66:62,50,20,s.on?'#ff8a1f':'#59636b',5)+RX(63,s.on?80:76,s.on?'ON':'OFF',12,'#fff')+R_(108,44,70,24,'#fff',4,Q.s2)+RX(143,61,esc(p.id),14)+RX(143,88,'1a1b',11,Q.t)+RX(143,104,opt(p,'volt')+'V',11,Q.t),
eocr:(p,s)=>bands(160,136)+R_(6,35,148,67,Q.g,7)+OV.eocr(p,s)+[96,112,128,144].map(x=>`<circle cx="${x}" cy="90" r="4.4" fill="none" stroke="#59636b"/>`).join(''),
ry:(p,s)=>R_(0,0,128,136,Q.s,7,Q.l)+roleT({6:'a2',5:'b2',4:'b1',3:'a1',7:'코일',8:'c2',1:'c1',2:'코일'},R8)+relF(p,s,22,45,84,47)+RX(95,73.5,esc(p.id),fitZ(p.id,12,2),'#f4f6f7'),
ry14:(p,s)=>R_(0,0,144,176,Q.s,7,Q.l)+relF(p,s,24,62,96,54)+RX(108,106,esc(p.id),12,'#f4f6f7'),
...Object.fromEntries([['ton','ON 지연'],['toff','OFF 지연'],['flk','플리커']].map(([k,l])=>[k,(p,s)=>R_(0,0,128,136,Q.s,7,Q.l)+roleT({6:'한시a',5:'한시b',4:'순시b',3:'순시a',7:'코일',8:'c한시',1:'c순시',2:'코일'},R8)+R_(5,43,118,52,Q.a,8)+R_(9,45,110,36,Q.g,5)+OV.tm(l)(p,s)+[22,46,70].map(x=>R_(x-8,85,16,6,'#59636b',3)).join('')+(s.on?RLED(110,88,'#00d25c',2.6):`<circle cx="110" cy="88" r="2.6" fill="#4a555c"/>`)])),
pba:(p,s)=>tileF(64,88,p)+ringF(32,s.on,'#19e07a')+`<circle cx="32" cy="38" r="${s.on?13.5:15}" fill="${s.on?'#0c8a42':'#12a852'}"/>`,
pbb:(p,s)=>tileF(64,88,p)+ringF(32,s.on,'#ff5a4a')+`<circle cx="32" cy="38" r="${s.on?13.5:15}" fill="${s.on?'#b01c16':'#e0342b'}"/>`,
ems:(p,s)=>R_(0,0,64,88,Q.a,9)+RX(32,12,esc(p.id),11,'#f4f6f7')+`<circle cx="32" cy="38" r="22" fill="#ffc400"/><circle cx="32" cy="38" r="${s.on?15.5:17.5}" fill="${s.on?'#b01c16':'#e0342b'}"/>${[0,120,240].map(a=>`<path d="M32 27.500a10.5 10.5 0 0 1 8.5 4.500l1.8-2.400v7h-6.400l2.2-2.400a7.6 7.6 0 0 0-6.1-3.400z" fill="#fff" transform="rotate(${a} 32 38)"/>`).join('')}`+(s.on?`<circle cx="32" cy="38" r="23" fill="none" stroke="#ff5a4a" stroke-width="4" opacity=".5"/>`:''),
ss:(p,s)=>tileF(64,88,p)+ringF(32,s.on,'#4db8ff')+`<g transform="rotate(${s.on?45:-45} 32 38)">${R_(27.5,22.5,9,31,Q.s,4.5)}${R_(31,25,2,9,'#2384ff',1)}</g>`,
ss3:(p,s)=>tileF(128,88,p)+RX(24,42,'수동',12,s.pos===-1?'#5cc0ff':'#9aa6ad')+RX(104,42,'자동',12,s.pos===1?'#5cc0ff':'#9aa6ad')+ringF(64,s.pos,'#4db8ff')+`<g transform="rotate(${(s.pos||0)*45} 64 38)">${R_(59.5,22.5,9,31,Q.s,4.5)}${R_(63,25,2,9,'#2384ff',1)}</g>`,
lim:(p,s)=>tileF(96,112,p)+R_(8,38,8,18,Q.a2,3,'#59636b')+R_(15,36,34,22,'#d3dade',3)+`<path d="M20 36v22m5-22v22m5-22v22m5-22v22m5-22v22" stroke="#98a4ab" stroke-width="1.6"/>`+R_(48,36,8,22,'#2384ff',3)+R_(s.on?62:80,30,9,34,'#b8c2c8',2)+(s.on?`<path d="M58 41q3 6 0 12" stroke="#ffb23a" stroke-width="2.2" fill="none"/>`+RLED(12,47,'#ffb23a',2.2):`<circle cx="12" cy="47" r="2.2" fill="#59636b"/>`)+RX(50,78,s.on?'감지':'감지 없음',11,s.on?'#ffb23a':'#9aa6ad'),
float:(p,s,r,e)=>{const l=e?.level??60,y=78-l*.5;return tileF(96,112,p)+R_(12,23,50,58,'#eaf2f6',7,'#c6d2d9')+`<path d="M15 ${y}H59V74Q59 78 55 78H19Q15 78 15 74Z" fill="#2a93e8"/>`+R_(27,y-5,20,9,Q.o,4.5)+R_(68,24,22,56,Q.g,5)+OV.float(p,s,l)},
ps:(p,s)=>tileF(96,112,p)+R_(14,21,68,56,Q.s,7)+R_(18,25,60,36,Q.g,4)+OV.ps(p,s)+[28,48,68].map(x=>R_(x-7,65.5,14,6,Q.l,3)).join(''),
tc:(p,s,r,e)=>R_(0,0,160,112,Q.s,8,Q.l)+R_(4,4,152,77,Q.g,7)+OV.tc(p,s,e)+[[123,58],[143,58],[123,71],[143,71]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4.2" fill="none" stroke="#59636b"/>`).join(''),
lamp:(p,s,r)=>{const c=LC[p.color||opt(p,'color')],v=s.demo?1:lv(r,p)/rated(p);return tileF(64,88,p)+`<circle cx="32" cy="38" r="20" fill="${Q.a2}" stroke="#59636b"/><circle cx="32" cy="38" r="16.5" fill="${c[0]}"/>`+(v>.3?`<circle cx="32" cy="38" r="30" fill="${c[1]}" opacity="${Math.min(.4,.36*v*v).toFixed(2)}"/><circle cx="32" cy="38" r="16.5" fill="${c[1]}" opacity="${Math.min(1,v*v).toFixed(2)}"/>`:'')},
bz:(p,s,r)=>tileF(64,88,p)+`<circle cx="32" cy="38" r="20" fill="${Q.a2}" stroke="#59636b"/>`+[[0,1],[5.5,6],[10.5,12],[15.2,18]].map(([R,n])=>Array.from({length:n},(_,i)=>`<circle cx="${(32+Math.sin(i/n*6.283)*R).toFixed(1)}" cy="${(38-Math.cos(i/n*6.283)*R).toFixed(1)}" r="1.2" fill="#8b979e"/>`).join('')).join('')+(s.demo||lv(r,p)>rated(p)*.7?bzW:''),
motor3:motF(128),motor6:motF(192),
motor1:(p,s)=>R_(0,0,96,30,Q.a,7)+R_(12,32,72,72,Q.a,10)+`<circle cx="48" cy="68" r="32" fill="#151a1e"/>`+spin(s,48,68,[0,1,2,3,4,5,6].map(i=>`<path d="M46 62C38 54 38 44 47 37.500C55 39 60 43 62 47C54 50 51 56 51 61Z" fill="${i?'#dfe6ea':'#00a88f'}" transform="rotate(${i*51.43} 48 68)"/>`).join('')+`<circle cx="48" cy="68" r="10" fill="${Q.a}" stroke="#8b979e" stroke-width="1.5"/>`)+phLoss(s,48,68,38)+mLab(p,48,117),
heater:(p,s)=>R_(0,0,96,31,Q.a,7)+R_(28,30,8,6,Q.a2,1)+R_(60,30,8,6,Q.a2,1)+R_(8,34,80,56,s.hot?'#ff6a2a':'#59636b',6,Q.l)+Array.from({length:13},(_,i)=>`<path d="M${14+i*5.7} 37V87" stroke="${s.hot?'#ffd9b8':'#c9d0d4'}" stroke-width="2"/>`).join('')+RX(48,103,esc(p.id),12,'var(--ink)'),
vm:(p,s,r)=>R_(0,0,96,96,Q.s,8,Q.l)+R_(4,4,88,58,Q.g,6)+vmO(p,r),am:(p,s,r)=>R_(0,0,96,96,Q.s,8,Q.l)+R_(4,4,88,58,Q.g,6)+amO(p,r)};
for(const k in FLAT)TYPES[k].draw=FLAT[k];
LC.g[0]='#0f5a30';LC.g[1]='#1fdc66';LC.r[0]='#7e1815';LC.r[1]='#ff4636';LC.y[0]='#8f6500';LC.y[1]='#ffc21f';LC.w[0]='#9ba0a2';LC.b[0]='#143f80';LC.b[1]='#4a9dff';
