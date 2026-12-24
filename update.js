/* ===== 업데이트 =====
   설치한 프로그램(desk)은 GitHub Releases의 설치 파일을 받아 스스로 바꾼다.
   실행.bat(launcher.py)으로 켰을 때는 launcher가 git으로 새 버전을 받아 오고 화면을 다시 연다.
   저장한 회로와 설정은 브라우저에 따로 있어 업데이트해도 그대로 남는다 */
const Upd=(()=>{
  const e=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),V=self.SEQ_VER||{version:'?',date:'',notes:[]};
  let info=null,on=false,busy=false;const nat=window.desk?.check&&window.desk;
  const api=async(p,post)=>{if(nat)return p==='check'?nat.check():nat.update();const r=await fetch('/api/'+p,{method:post?'POST':'GET',headers:{'X-Seqsim':'1'},cache:'no-store'});if(!r.ok||!/json/.test(r.headers.get('content-type')||''))throw 0;return r.json()};
  const ul=n=>n?.length?`<ul>${n.map(x=>`<li>${e(x)}</li>`).join('')}</ul>`:'';
  /* 화면 쪽(app.js)이 깨져 창을 못 띄워도 새 버전은 받을 수 있게 한다 */
  const show=b=>self.seqModal?.(`<h2>업데이트</h2><p>지금 버전 <b>${e(V.version)}</b> (${e(V.date)})</p>${b}`,ev=>{const a=ev.target.closest('[data-up]')?.dataset.up;if(a==='get')get();if(a==='chk')open()});
  const btn=(a,t,m)=>`<div class="sgo"><button type="button" data-up="${a}"${m?' style="background:var(--go);color:var(--on);font-weight:700"':''}>${t}</button></div>`;
  function draw(){const i=info;
    if(!on)return show('<p>지금은 업데이트를 받을 수 없습니다. 설치한 프로그램이나 프로그램 폴더의 <b>실행.bat</b>으로 켜면 받을 수 있습니다.</p>'+btn('chk','다시 확인'));
    if(i.error)return show(`<p>${e(i.error)}</p>`+btn('chk','다시 확인'));
    if(!i.new)return show('<p>최신 버전입니다.</p>'+btn('chk','다시 확인'));
    show(`<p>새 버전 <b>${e(i.version)}</b> (${e(i.date)})이 있습니다.</p>${ul(i.notes)}<p>저장한 회로와 설정은 그대로 남습니다.</p>`+btn('get','업데이트 받기',1))}
  async function check(){try{info=await api('check');on=true}catch{on=false;info=null}bar()}
  async function open(){show('<p>새 버전을 확인하고 있습니다.</p>');await check();draw()}
  async function get(){if(busy)return;busy=true;show('<p>받고 있습니다.</p><p id="upP"></p>');if(nat)nat.onprogress=v=>{const p=document.getElementById('upP');if(p)p.textContent=v<100?`${v}%`:'다 받았습니다. 설치하는 동안 프로그램이 잠깐 닫혔다가 다시 켜집니다.'};let r;try{r=await api('update',true)}catch{r={error:'업데이트를 받지 못했습니다. 프로그램을 껐다 켠 뒤 다시 해 보세요.'}}busy=false;
    if(r.error){info={error:r.error};return draw()}
    if(nat)return show('<p>설치하고 있습니다. 프로그램이 잠깐 닫혔다가 새 버전으로 다시 켜집니다.</p>');
    if(r.restart)return show('<p>업데이트를 받았습니다. 프로그램 창을 닫고 1분 뒤 <b>실행.bat</b>으로 다시 켜세요.</p>');
    location.reload()}
  function bar(){let b=document.getElementById('upBar');if(!(on&&info?.new)){b?.remove();return}
    if(!b){b=document.createElement('div');b.id='upBar';b.setAttribute('role','status');document.body.append(b);b.onclick=ev=>{const a=ev.target.closest('button')?.dataset.a;if(a==='o')self.seqModal?draw():get();if(a==='x'||a==='o')b.remove()}}
    b.innerHTML=`<span>새 버전 ${e(info.version)}이 있습니다.</span><button type="button" class="p" data-a="o">보기</button><button type="button" data-a="x">나중에</button>`}
  if(nat){setTimeout(check,2500);setInterval(check,6*36e5)}
  else if(/^http/.test(location.protocol)&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname)){setTimeout(check,1500);setInterval(check,6*36e5);const p=()=>api('ping').catch(()=>{});p();setInterval(p,2e4)}
  return{open,check,get info(){return info}}})();
