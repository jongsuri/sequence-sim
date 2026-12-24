/* ===== 건물 부하 계산 =====
   명판(NP)의 능력으로 나눠 한 대당 부하율을 낸다. 단위 부하와 단열은 일반적인 설계 어림값(가정)이다. */
/* 용도: [이름, 공조면적 비율, 조명·기기 W/㎡, 인원 명/㎡, 외기 ㎥/h·인] */
const BL_USE={office:['사무실',.72,20,.12,29],retail:['매장·시장',.7,28,.25,29],hospital:['병원',.7,18,.12,36],hotel:['숙박',.6,12,.06,36],school:['학교',.65,14,.25,25]};
const BL_SKY={sun:['맑음',1],cloud:['구름',.5],night:['밤·비',.08]};
const BL_WX=[['한여름 낮',{to:33,rh:60,sky:'sun'}],['폭염',{to:37,rh:50,sky:'sun'}],['장마',{to:27,rh:88,sky:'night'}],['초여름',{to:27,rh:50,sky:'sun'}],['열대야',{to:27,rh:75,sky:'night'}]];
const BL_WH=[['초겨울',{to:5,rh:55,sky:'cloud'}],['한겨울 낮',{to:-3,rh:45,sky:'sun'}],['한파 아침',{to:-11,rh:60,sky:'night'}]];
/* 건물(용도, 넓이, 층수)은 함께 쓰고, 공조기와 날씨와 대수는 여름 냉방과 겨울 난방에 따로 둔다 */
const BL0={use:'office',py:500,fl:10,cool:{by:'bld',pct:70,ahu:80,occ:100,oa:100,n:1,to:33,rh:60,sky:'sun',ti:26},heat:{by:'bld',pct:30,ahu:80,occ:100,oa:60,n:1,to:-3,rh:45,sky:'sun',ti:22}};
const BL_PV=t=>.61078*Math.exp(17.27*t/(t+237.3));
const BL_H=(t,rh)=>{const p=BL_PV(t)*rh/100,w=.622*p/(101.325-p);return 1.006*t+w*(2501+1.86*t)};
/* 습구온도 (Stull 식) */
const BL_WB=(t,r)=>t*Math.atan(.151977*Math.sqrt(r+8.313659))+Math.atan(t+r)-Math.atan(r-1.676331)+.00391838*r**1.5*Math.atan(.023101*r)-4.686035;
function blCalc(B,mode){
  const k=mode==='cool',w=B[mode],u=BL_USE[B.use],Af=B.py*3.3058,A=Af*B.fl,Ac=A*u[1],per=4*Math.sqrt(Af),wall=per*4*B.fl,win=wall*.4,sky=BL_SKY[w.sky][1],on=w.ahu/100,occ=w.occ/100,dT=w.to-w.ti,men=Ac*u[3]*occ;
  const dh=BL_H(w.to,w.rh)-BL_H(w.ti,k?50:35),g=men*u[4]*1.2/3600,inf=Ac*2.7*.15*1.2/3600;
  /* 부하 항목 (kW). 냉방은 들어오는 열, 난방은 나가는 열 */
  const P=k?[['벽·창·지붕으로 드는 열',((wall-win)*.45*dT+win*2.4*dT+Af*.25*(dT+10*sky))/1000],['창으로 드는 햇빛',win*.45*180*sky/1000],['조명·기기',Ac*u[2]*(.3+.7*occ)/1000],['사람',men*.12],['외기 (환기, 틈새바람)',(g*w.oa/100+inf)*dh]]
    :[['벽·창·지붕으로 나가는 열',-(((wall-win)*.45+win*2.4+Af*.25)*dT)/1000],['외기 (환기, 틈새바람)',-(g*w.oa/100+inf)*dh],['햇빛으로 얻는 열',-win*.45*60*sky/1000],['사람·조명·기기에서 얻는 열',-(Ac*u[2]*(.3+.7*occ)*.5+men*70)/1000]];
  const sum=P.reduce((a,p)=>a+p[1],0)*1.08*on,kw=Math.max(0,sum),cap=k?NP.kc:NP.kh,one=w.by==='pct'?w.pct/100:kw/cap/w.n;
  return{P:P.map(p=>[p[0],p[1]*1.08*on]),kw,rt:kw/3.517,kcal:kw*859.845,A,Ac,wm:kw*1000/A,one,need:Math.max(1,Math.ceil(kw/cap-.02)),wb:BL_WB(w.to,w.rh),men:Math.round(men)}}
