/* ===== 부저 소리 =====
   녹음한 소리가 아니라 만들어 낸 소리다. 화면이 가려지면 멈춘다 */
const Snd=(()=>{
let ctx=null,out=null,os=[],cur='',lv=0,quiet=0;
/* 화면마다 높이를 조금 달리한다 [높이 Hz] */
const HZ={seq:620,ch:520,tb:760};
const gain=v=>Math.pow(Math.max(0,Math.min(100,v))/100,1.6)*.4;
function start(k,v){const A=self.AudioContext||self.webkitAudioContext;if(!A)return;
  if(!ctx){ctx=new A;out=ctx.createGain();out.gain.value=0;const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=3200;out.connect(f);f.connect(ctx.destination)}
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
  const h=HZ[k]||620;os=[[h,'square',.8],[h*2.01,'square',.2]].map(([f,t,a])=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=t;o.frequency.value=f;g.gain.value=a;o.connect(g);g.connect(out);o.start();return o});
  out.gain.cancelScheduledValues(ctx.currentTime);out.gain.setTargetAtTime(gain(v),ctx.currentTime,.006)}
function end(){if(!ctx)return;const t=ctx.currentTime;out.gain.cancelScheduledValues(t);out.gain.setTargetAtTime(0,t,.006);for(const o of os)o.stop(t+.05);os=[];quiet=performance.now()}
/* k: 지금 울려야 할 부저('' 이면 없음), v: 음량 0~100 */
function set(k,v){if(!(v>0)||document.hidden)k='';
  if(k!==cur){if(cur)end();cur=k;lv=v;if(k)start(k,v)}
  else if(k&&v!==lv){lv=v;out?.gain.setTargetAtTime(gain(v),ctx.currentTime,.02)}
  /* 조용하면 소리 장치를 놓아 준다 */
  else if(!k&&ctx?.state==='running'&&performance.now()-quiet>2000)ctx.suspend().catch(()=>{})}
/* 브라우저는 한 번 누르기 전에는 소리를 막는다 */
for(const n of['pointerdown','keydown'])addEventListener(n,()=>{if(cur&&ctx&&ctx.state!=='running')ctx.resume().catch(()=>{})},true);
return{set,get on(){return cur},get ctx(){return ctx},get out(){return out}}
})();
