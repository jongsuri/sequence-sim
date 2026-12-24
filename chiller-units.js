/* ===== 호기 고르기 =====
   u12 = 1,2호기 (현대공조 WDAH040-2), u4 = 4호기 (LG전자). 두 화면은 한 번에 하나만 돌고 값과 설정은 따로 저장한다 */
const UNIT={
 u12:{id:'u12',name:'1,2호기',full:'흡수식 냉온수기 1,2호기',sub:'현대공조 WDAH040-2, 400RT',key:'seqsim-ch',man:'1,2호기 매뉴얼',hsv:58,hsvMax:65,vs:{iv:10,ih:10},A:CH_A,KN,UT:x=>x,UP:p=>p,NP,SITE,EQ:CH_EQ,WALK:CH_WALK,FAULT:CH_FAULT,ETC:CH_ETC,PROC:CH_PROC,IO:CH_IO,REF:CH_REF,WATER:CH_WATER,HMI:CH_HMI,KTAB,FTAB,VPG,KPUMP,tgR:[155,100]},
 u4:U4};
function chUse(id){const u=UNIT[id];CU=u;CH_A=u.A;KN=u.KN;UT=u.UT;UP=u.UP;NP=u.NP;SITE=u.SITE;CH_EQ=u.EQ;CH_WALK=u.WALK;CH_FAULT=u.FAULT;CH_ETC=u.ETC;CH_PROC=u.PROC;CH_IO=u.IO;CH_REF=u.REF;CH_WATER=u.WATER;CH_HMI=u.HMI;KTAB=u.KTAB;FTAB=u.FTAB;VPG=u.VPG;KPUMP=u.KPUMP}
