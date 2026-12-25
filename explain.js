/* ===== 동작 설명 =====
   DEMO  조작을 글자로 적어 시험 회로에 그대로 실행한다
     on/off 차단기, +PB1 누름, -PB1 뗌, !PB1 눌렀다 뗌, ~5 다섯 초 기다림, SS=1 위치 바꿈, @level=95 환경 값, PS:2.5 막대 값, M.lf=150 설정 값
   condOf  부하와 코일마다 어떤 접점이 붙어야 켜지는지 전원부터 길을 찾는다 */
function demoAct(doc,st,cmd){let wait=0;const rel=[];
  for(const c of cmd.split(' ').filter(Boolean)){let m;const P=id=>doc.parts.find(p=>p.id===id);
    if(c==='on'||c==='off'){for(const p of doc.parts)if(typ(p).poles){st[p.id].on=c==='on';st[p.id].trip=0;st[p.id].h=0}}
    else if(m=c.match(/^~([\d.]+)$/))wait+=+m[1];
    else if(m=c.match(/^@(\w+)=(-?[\d.]+)$/))st._env[m[1]]=+m[2];
    else if(m=c.match(/^([+\-!])(.+)$/)){st[m[2]].on=m[1]!=='-';if(m[1]==='!')rel.push(m[2])}
    else if(m=c.match(/^(.+)\.(\w+)=(.+)$/))(P(m[1]).o??={})[m[2]]=isNaN(m[3])?m[3]:+m[3];
    else if(m=c.match(/^(.+)=(-?\d)$/)){const p=P(m[1]),s=st[p.id];if(p.type==='ss3'||typ(p).posn)s.pos=+m[2];else if(p.type==='photo'||typ(p).obj)s.obj=!!+m[2];else{s.on=!!+m[2];if(s.trip){s.trip=0;s.h=0}}}
    else if(m=c.match(/^(.+):([\d.]+)$/))st[m[1]].v=+m[2];
    else if(m=c.match(/^#(.+)$/)){st[m[1]].trip=0;st[m[1]].h=st[m[1]].ov=st[m[1]].pl=0}}
  return{wait,rel}}
/* 조작한 부품 이름만 뽑는다 */
const demoIds=cmd=>cmd.split(' ').map(c=>(c.match(/^[+\-!#]?([^.:=@~]+)/)||[])[1]).filter(x=>x&&x!=='on'&&x!=='off');
/* 기대 상태: "X1 GL !RL" 처럼 적고, 부하는 전압이 걸렸는지, 코일은 붙었는지로 본다 */
function litOf(p,st,r,i){const s=st[p.id]||{},t=typ(p);if(i!=null)return(r?.load?.[p.id]?.[i]?.v||0)>=rated(p)*.8;if(t.act)return!!t.act(p,s,r);if(t.coil)return!!s.on;if(p.type.startsWith('motor'))return s.spd>.05;return!!(r?.load?.[p.id]?.some(l=>l.v>=rated(p)*.8))}
function demoOk(doc,st,r,exp){const bad=[];for(const e of(exp||'').split(' ').filter(Boolean)){const n=e[0]==='!',[id,sub]=e.replace('!','').split('.'),p=doc.parts.find(p=>p.id===id);let v;
    if(sub==='t')v=!!st[id].trip;else if(sub==='d')v=!!st[id].done;else if(sub==='+')v=st[id].dir>0&&st[id].spd>.05;else if(sub==='-')v=st[id].dir<0&&st[id].spd>.05;else if(sub){const i=typ(p).loads(p,{}).findIndex(l=>l[0]===sub);v=litOf(p,st,r,i)}else v=litOf(p,st,r);if(v===n)bad.push(e)}return bad}

function cSay(p,c){const n=p.id,k=c.k,t=p.type,b=k==='b';if(c.say)return n+' '+c.say;
  if(c.tm)return b?`${n} 설정시간이 되기 전`:t==='toff'?`${n} 켜진 뒤, 꺼져도 설정시간 동안`:t==='flk'?`${n} ON 구간`:`${n} 설정시간이 지난 뒤`;
  if(c.pb||t==='foot')return t==='ems'?`${n} 풀려 있음`:b?`${n} 안 누름`:`${n} 누름`;
  if(t==='ss')return`${n} 오른쪽`;if(t==='ss3')return`${n} ${c.a==='13'?'수동':'자동'}`;if(t==='sw3')return`${n} ${b?'1쪽':'3쪽'}`;
  if(t==='eocr'||t==='th'||t==='inv')return b?`${n} 정상`:`${n} 트립`;
  if(t==='float')return b?`${n} 수위 높음`:`${n} 수위 낮음`;if(t==='flr')return b?`${n} 감수`:`${n} 만수`;if(t==='ps')return b?`${n} 압력 정상`:`${n} 압력 높음`;
  if(t==='tc'||t==='photo')return b?`${n} 출력 꺼짐`:`${n} 출력 켜짐`;if(t==='lim')return b?`${n} 감지 없음`:`${n} 감지`;if(t==='cnt')return b?`${n} 설정 수 전`:`${n} 설정 수 도달`;if(t==='keep')return b?`${n} 리셋 상태`:`${n} 세트 상태`;
  return b?`${n} 떨어져 있음`:`${n} 붙어 있음`}
function condOf(parts,nets){
  const nt={},U=uf();for(const n in nets){U.f(n);for(const t of nets[n])nt[t]=n}
  for(const p of parts)for(const c of ctOf(p))if(thru(p,c)){const a=nt[p.id+'.'+c.a],b=nt[p.id+'.'+c.b];if(a&&b)U.u(b,a)}
  const ph={};for(const p of parts)if(typ(p).poles&&opt(p,'src')!=='off')for(const h of typ(p).poles)for(const s of'12'){const n=nt[`${p.id}.${s}${h}`];if(n)ph[U.f(n)]=h}
  const lo=new Set(['N']);for(const[p,t,l,z]of rails2(parts)){const n=nt[p.id+'.'+t];if(n)ph[U.f(n)]??=l;if(z)lo.add(l)}
  const E=[],out=[];for(const p of parts)if(!typ(p).poles)for(const c of ctOf(p))if(c.k==='a'||c.k==='b'){const a=nt[p.id+'.'+c.a],b=nt[p.id+'.'+c.b];if(a&&b&&U.f(a)!==U.f(b))E.push({p,c,a:U.f(a),b:U.f(b)})}
  /* 한쪽 끝에서 전원까지 접점만 지나는 길 */
  const paths=(from,stop)=>{const R=[];const go=(n,way,seen)=>{if(R.length>=8||way.length>9)return;if(way.length&&ph[n]||!way.length&&stop(n)){if(stop(n))R.push(way);return}
      for(const e of E){if(e.a!==n&&e.b!==n||way.includes(e))continue;const m=e.a===n?e.b:e.a;if(seen.has(m))continue;go(m,[e,...way],new Set([...seen,m]))}};go(from,[],new Set([from]));
    return R.filter(w=>!R.some(q=>q!==w&&q.every(e=>w.includes(e))&&q.length<w.length)).sort((a,b)=>a.length-b.length)};
  const isN=n=>lo.has(ph[n]),isL=n=>ph[n]&&!lo.has(ph[n]);
  for(const p of parts){const t=typ(p);if(!t.loads||t.meter||t.main?.includes('U'))continue;
    t.loads(p,{}).forEach((l,i)=>{const a0=nt[p.id+'.'+l[0]],b0=nt[p.id+'.'+l[1]];if(!a0||!b0)return;let a=U.f(a0),b=U.f(b0);if(isN(a)||(!isN(b)&&isL(b)))[a,b]=[b,a];
      const hot=paths(a,isL),neu=isN(b)?[[]]:paths(b,n=>ph[n]);if(!hot.length||!neu.length)return out.push({p,i,term:l[0],paths:[]});
      out.push({p,i,term:l[0],paths:hot.flatMap(h=>neu.map(n=>[...h,...n])).slice(0,8).map(w=>w.map(e=>({p:e.p,c:e.c})))})})}
  for(const p of parts)for(const[c,x]of typ(p).dry||[]){const a=nt[p.id+'.'+c],b=nt[p.id+'.'+x];if(!a||!b)continue;const f=U.f(b),g=U.f(a),R=[];for(const e of E)if(e.a===f&&e.b===g||e.b===f&&e.a===g)R.push([{p:e.p,c:e.c}]);if(R.length)out.push({p,i:0,term:x,dry:x,paths:R})}
  return out}
