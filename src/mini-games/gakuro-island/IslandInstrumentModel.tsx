import {useEffect,useRef} from 'react';
import {AmbientLight,BoxGeometry,CapsuleGeometry,CatmullRomCurve3,CylinderGeometry,DirectionalLight,Group,Mesh,MeshStandardMaterial,OrthographicCamera,Scene,SphereGeometry,TorusGeometry,TubeGeometry,Vector3,WebGLRenderer,type BufferGeometry} from 'three';
import type {InstrumentId} from './islandInstruments';

export function buildInstrument(id:InstrumentId,color:string) {
 const model=new Group();
 const hue=(hex:string)=>new MeshStandardMaterial({color:hex,roughness:.6});
 const m=hue(color),wood=hue('#bc7d49'),dark=hue('#46313b'),gold=hue('#f5be61'),metal=hue('#b9ced3'),cream=hue('#fbdfa7'),white=hue('#fff4dc');
 const materials=[m,wood,dark,gold,metal,cream,white],geometries:BufferGeometry[]=[];
 const part=(geometry:BufferGeometry,material:MeshStandardMaterial,x=0,y=0,z=0)=>{geometries.push(geometry);const mesh=new Mesh(geometry,material);mesh.position.set(x,y,z);model.add(mesh);return mesh;};
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,mat=m)=>part(new BoxGeometry(w,h,d),mat,x,y,z);
 const ball=(x:number,y:number,z:number,a:number,b:number,c:number,mat=m)=>{const mesh=part(new SphereGeometry(1,24,12),mat,x,y,z);mesh.scale.set(a,b,c);return mesh;};
 const drum=(x:number,y:number,z:number,r:number,h:number,mat=m,r2=r)=>part(new CylinderGeometry(r,r2,h,28),mat,x,y,z);
 const bar=(a:[number,number,number],b:[number,number,number],width:number,mat=m)=>{
  const [x,y,z]=a,[u,v,w]=b;
  const mesh=box((x+u)/2,(y+v)/2,(z+w)/2,Math.hypot(u-x,v-y,w-z),width,width,mat);
  mesh.rotation.z=Math.atan2(v-y,u-x);
 };
 if(id==='kalimba'){
  const body=box(0,.24,0,1.25,.36,1.6);body.rotation.z=.03;
  drum(0,.43,.29,.22,.017,dark);
  box(0,.43,-.51,1.04,.1,.13,wood);
  for(let i=0;i<8;i++)box((i-3.5)*.128,.497,-.11+Math.abs(3-i)*-.04,.077,.043,.92-Math.abs(3-i)*.1,metal);
 }else if(id==='marimba'||id==='glockenspiel'){
  const steel=id==='glockenspiel';
  box(0,.18,0,2.2,.24,1.32,steel?dark:m);
  for(let i=0;i<8;i++){
   const x=(i-3.5)*.256;
   if(!steel)drum(x,.1,.04,.104,.51-i*.036,metal);
   box(x,.4,0,.212,.14,1.3-i*.091,steel?metal:(i%2?wood:m));
   drum(x,.482,.18,.024,.027,dark);
  }
  for(const z of [.71,.83]){box(0,.54,z,1.08,.03,.032,wood);ball(.58,.56,z,.105,.085,.085,steel?cream:gold);}
 }else if(id==='ocarina'){
  ball(-.12,.45,0,.96,.39,.63);
  const tip=part(new CapsuleGeometry(.22,.64,8,12),m,.42,.39,.46);tip.rotation.z=-1.03;tip.rotation.x=.6;
  for(let i=0;i<6;i++){
   const x=(i%3-1)*.34,z=i<3?-.18:.18;
   drum(x-.24,.82-Math.abs(x)*.2,z,.078,.035,dark);
  }
 }else if(id==='handpan'){
  ball(0,.47,0,1.14,.38,1.05);
  const rim=part(new TorusGeometry(1.04,.033,10,34),dark,0,.43,0);rim.rotation.x=Math.PI/2;
  drum(0,.86,0,.235,.03,metal);
  for(let i=0;i<7;i++){const a=i*Math.PI*2/7;ball(Math.sin(a)*.7,.745,Math.cos(a)*.65,.165,.048,.15,metal);}
 }else if(id==='harp'){
  box(0,.11,0,1.56,.13,.56,dark);
  bar([-.77,.19,0],[-.77,1.73,0],.19,m);
  bar([-.79,1.73,0],[-.13,1.7,0],.17,m);
  bar([-.15,1.7,0],[.79,1.17,0],.17,m);
  bar([.79,1.17,0],[.46,.19,0],.19,m);
  for(let i=0;i<9;i++){const x=(i-4)*.128;bar([x,.21,0],[x,1.63-Math.max(0,x+.08)*.58,0],.012,i%3===0?m:gold);}
 }else if(id==='accordion'){
  box(0,.62,0,1.03,1.14,.59,dark);
  for(let i=0;i<9;i++)box((i-4)*.114,.62,0,.048,1.18,.64,m);
  box(-.82,.62,0,.55,1.24,.69,m);box(.83,.62,0,.57,1.24,.69,m);
  box(-.8,.63,.35,.33,.99,.11,white);
  for(let i=0;i<8;i++)box(-.8,.21+i*.117,.418,.32,.016,.016,dark);
  for(let i=0;i<5;i++)if(i!==2)box(-.88,.31+i*.166,.433,.19,.063,.042,dark);
  for(let i=0;i<4;i++)for(let j=0;j<2;j++)ball(.75+j*.16,.35+i*.17,.364,.04,.04,.04,cream);
 }else if(id==='pluck'){
  ball(-.54,.48,0,.52,.14,.61);ball(-.08,.48,0,.44,.13,.44);box(.56,.55,0,1.28,.135,.21,wood);
  drum(-.17,.615,0,.135,.021,dark);box(-.67,.64,0,.114,.052,.3,dark);
  box(1.16,.55,0,.39,.18,.24,dark);
  for(let i=0;i<4;i++)box(.19,.659,(i-1.5)*.048,1.7,.011,.012,cream);
  for(let i=0;i<6;i++)box(.19+i*.132,.645,0,.014,.009,.205,metal);
 }else if(id==='shamisen'){
  box(-.68,.29,0,.79,.30,.78,wood);box(-.68,.455,0,.72,.045,.71,white);
  box(.29,.361,0,1.32,.106,.115,dark);box(1.04,.403,0,.27,.149,.145,dark).rotation.z=.19;
  for(const [x,z] of [[.90,-.16],[1.04,.16],[1.16,-.16]])box(x,.414,z,.19,.057,.069,wood);
  box(-.623,.500,0,.058,.103,.41,wood);
  for(let j=-1;j<=1;j++)box(.15,.559,j*.051,1.62,.012,.012,gold);
  const bachi=part(new CylinderGeometry(.14,.058,.43,3),cream,-.59,.28,.63);bachi.rotation.x=Math.PI/2;bachi.rotation.z=.52;
 }else if(id==='panFlute'){
  for(let j=0;j<8;j++){
   const x=(j-3.5)*.21,h=.43+j*.15,r=.087+j*.002;
   drum(x,h/2+.12,.02,r,h,j%3===0?wood:m);
   drum(x,h+.12,.02,r*1.13,.071,gold);drum(x,h+.16,.02,r*.69,.012,dark);drum(x,.14,.02,r*1.08,.058,wood);
  }
  box(0,.53,.017,1.77,.095,.229,wood).rotation.z=.18;box(0,.58,.144,1.77,.037,.028,dark).rotation.z=.18;
 }else if(id==='clarinet'){
  const tube=drum(0,.61,0,.128,1.58,dark,.108);tube.rotation.z=-1.5;
  const bell=drum(-.88,.56,0,.267,.34,dark,.12);bell.rotation.z=Math.PI/2;
  const lip=part(new TorusGeometry(.221,.032,8,24),m,-1.04,.56,0);lip.rotation.y=Math.PI/2;
  box(.946,.682,0,.299,.107,.131,wood).rotation.z=.1;
  for(let j=0;j<7;j++){const x=(j-3)*.19,y=.746+x*.066;drum(x,y,.001,.049,.035,metal);box(x,y-.022,.102,.031,.037,.153,metal);}
  for(const x of [-.69,.55,.8]){const c=drum(x,.61+x*.07,0,.129,.044,metal);c.rotation.z=-1.5;}
 }else if(id==='glassHarp'){
  box(0,.1,0,2.23,.2,1.15,wood);
  const cups=[[-.81,-.25,.71],[-.27,-.25,.83],[.29,-.25,.91],[.82,-.25,1.03],[-.81,.3,.45],[-.27,.3,.53],[.29,.3,.64],[.82,.3,.73]];
  for(let i=0;i<cups.length;i++){
   const [x,z,h]=cups[i],r=.149+h*.118;
   drum(x,.219,z,r*.72,.047,metal);drum(x,.249+h*.34,z,.028,h*.68,metal);
   drum(x,.259+h*.67,z,r*.94,h*.43,i%2?m:metal,r*.55);
   const rim=part(new TorusGeometry(r*.935,.012,7,22),white,x,.259+h*.887,z);rim.rotation.x=Math.PI/2;
   drum(x,.259+h*.882,z,r*.807,.012,m);
  }
 }else if(id==='cajon'){
  box(0,.61,0,1.12,1.21,.94,wood);box(0,.62,.486,1.07,1.13,.074,m);box(0,1.219,0,1.14,.07,.949,dark);
  for(const x of [-.502,.502])for(const y of [.159,1.09])ball(x,y,.533,.026,.026,.015,metal);
  for(const x of [-.43,.43])for(const z of [-.33,.33])drum(x,.05,z,.077,.082,dark);
  const sound=drum(.568,.67,-.044,.175,.013,dark);sound.rotation.z=Math.PI/2;
  for(let j=-1;j<=1;j++)box(j*.17,.94,.533,.108,.012,.018,wood);
 }else if(id==='tubularBells'){
  for(const x of [-.97,.97]){box(x,.09,0,.12,.13,.93,dark);box(x,.972,0,.075,1.79,.075,wood);}
  box(0,1.85,0,2.11,.09,.14,wood);box(0,.16,0,1.92,.069,.09,wood);
  for(let j=0;j<8;j++){const x=(j-3.5)*.216,h=1.41-j*.111;box(x,1.658,0,.021,.25,.024,cream);drum(x,1.536-h/2,0,.065,h,j%2?gold:m);drum(x,1.536-h,0,.059,.021,dark);}
  box(.42,.21,.35,.78,.035,.031,wood).rotation.y=-.185;ball(.795,.21,.434,.076,.077,.073,cream);
 }else if(id==='saxophone'){
  const bore=([[.62,1.62,0],[.20,1.53,0],[.04,1.32,0],[-.01,.47,0],[-.18,.24,0],[-.43,.29,0],[-.57,.61,0]] as const)
   .map(([x,y,z])=>new Vector3(x,y,z));
  part(new TubeGeometry(new CatmullRomCurve3(bore),32,.091,9,false),gold);
  box(.684,1.667,0,.28,.102,.13,dark).rotation.z=.40;
  drum(-.565,.673,0,.229,.25,gold,.107).rotation.z=.2;
  const rim=part(new TorusGeometry(.226,.025,8,26),m,-.59,.789,0);rim.rotation.x=Math.PI/2;rim.rotateY(.2);
  drum(-.585,.781,0,.204,.012,dark);
  for(let j=0;j<6;j++){
   const y=.473+j*.126;box(.07,y,.079,.13,.032,.13,metal);
   ball(.095,y,.16,.066,.032,.044,white);
  }
  box(.175,.89,.096,.025,.82,.041,m).rotation.z=-.09;
 }else if(id==='koto'){
  ball(0,.264,0,1.21,.218,.37,wood);
  box(0,.249,0,2.24,.33,.62,m);
  box(-1.08,.26,0,.145,.38,.69,dark);box(1.08,.26,0,.145,.38,.69,dark);
  for(const x of [-.94,.94]){box(x,.18,0,.16,.31,.72,wood);box(x,.452,0,.095,.08,.65,dark);}
  for(let i=0;i<13;i++){
   const z=(i-6)*.043,x=-.325+(i%5)*.112+(i/13)*.119;
   const bridge=part(new CylinderGeometry(.058,.079,.11,3),white,x,.488,z);
   bridge.scale.set(.65,1,.27);bridge.rotation.y=Math.PI/2;
   box(0,.546,z,2.17,.012,.009,i%3===0?gold:cream);
  }
  for(const x of [-.78,.78])drum(x,.157,0,.081,.023,dark);
 }else if(id==='sitar'){
  const body=ball(-.68,.415,0,.543,.30,.65,m);body.rotation.z=-.09;
  ball(-.658,.601,0,.499,.143,.569,wood);
  box(.32,.615,0,1.37,.142,.244,dark).rotation.z=.1;
  box(.98,.705,0,.37,.181,.35,m).rotation.z=.1;
  box(-.65,.742,0,.206,.092,.327,cream);
  for(let i=0;i<9;i++){
   const x=-.197+i*.119,y=.696+(x+.197)*.10;
   drum(x,y,0,.123,.019,gold).rotation.x=Math.PI/2;
   box(x,y,.001,.019,.036,.25,gold);
  }
  for(let i=0;i<5;i++){
   const j=i%2?1:-1,x=.65+i*.104;
   box(x,.768,j*.15,.057,.064,.194,m);
   ball(x,.765,j*.25,.047,.048,.039,wood);
  }
  for(let i=0;i<6;i++){const string=box(.244,.8,(i-2.5)*.035,1.67,.009,.01,cream);string.rotation.z=.06;}
 }else if(id==='bodhran'){
  const frame=part(new TorusGeometry(.79,.102,9,38),m,0,.93,0);frame.rotation.x=-.32;
  const skin=drum(0,.956,.038,.756,.048,cream);skin.rotation.x=Math.PI/2-.32;
  const back=part(new TorusGeometry(.79,.062,8,32),wood,0,.89,-.151);back.rotation.x=-.32;
  box(0,.859,-.18,1.47,.055,.074,wood).rotation.z=.62;
  box(0,.859,-.18,1.47,.055,.074,wood).rotation.z=-.62;
  for(let i=0;i<14;i++){const a=i*Math.PI*2/14;ball(Math.cos(a)*.786,.93+Math.sin(a)*.747,Math.sin(a)*-.24+.074,.03,.026,.03,gold);}
  const tipper=drum(.66,.114,.48,.033,.98,dark);tipper.rotation.z=-1.18;tipper.rotation.y=.2;
  for(const [x,y] of [[.24,.29],[1.09,.096]])ball(x,y,.49,.071,.051,.059,wood);
 }else if(id==='cabasa'){
  box(0,.1,0,1.11,.1,.46,dark);
  const core=drum(-.24,.51,0,.395,.66,metal);core.rotation.z=Math.PI/2;
  for(const x of [-.588,.106])drum(x,.51,0,.426,.081,m).rotation.z=Math.PI/2;
  drum(.45,.51,0,.109,.69,wood,.146).rotation.z=Math.PI/2;
  ball(.806,.51,0,.11,.113,.112,wood);
  // Staggered beads are real meshes, rather than a painted texture.
  for(let row=0;row<6;row++)for(let j=0;j<17;j++){
   const a=(j+(row%2)*.5)*Math.PI*2/17,r=.403;
   const bead=part(new SphereGeometry(1,10,6),(row+j)%4===0?cream:metal,-.50+row*.108,.51+Math.sin(a)*r,Math.cos(a)*r);
   bead.scale.set(.032,.034,.034);
  }
 }else if(id==='didgeridoo'){
  const p=[new Vector3(-1.06,.3,.16),new Vector3(-.6,.441,.046),new Vector3(-.09,.433,-.013),new Vector3(.43,.515,-.08),new Vector3(1.06,.70,-.19)];
  part(new TubeGeometry(new CatmullRomCurve3(p),36,.128,9,false),m);
  const mouth=drum(1.024,.687,-.18,.159,.158,wood,.134);mouth.rotation.z=-1.30;
  const flare=drum(-1.09,.291,.167,.138,.34,wood,.212);flare.rotation.z=-1.27;
  const open=drum(-1.251,.246,.193,.176,.016,dark);open.rotation.z=-1.27;
  for(const [x,y,z,r] of [[-.78,.383,.086,.143],[-.49,.435,.03,.137],[-.12,.434,-.012,.136],[.21,.465,-.052,.137],[.51,.537,-.090,.137],[.78,.615,-.143,.145]]){
   const ring=drum(x,y,z,r,.052,(Math.round(x*100)%2)?gold:cream);ring.rotation.z=-1.34;
  }
 }else if(id==='violin'){
  ball(-.54,.36,0,.44,.21,.60,m);ball(-.08,.366,0,.39,.18,.43,m);
  ball(-.86,.36,0,.27,.15,.50,m);ball(-.37,.46,0,.39,.157,.47,wood);
  box(.4,.482,0,1.07,.08,.16,dark);box(.97,.491,0,.26,.14,.18,wood);
  ball(1.10,.55,0,.13,.12,.135,m);
  box(-.45,.614,0,.071,.09,.25,cream);box(-.81,.573,0,.263,.04,.13,dark);
  for(const z of [-.092,-.03,.03,.092])box(.106,.671,z,1.73,.009,.009,cream);
  for(const z of [-.30,.30]){
   box(-.46,.59,z,.261,.018,.029,dark).rotation.y=.2;
   drum(-.566,.593,z+.042,.034,.014,dark);drum(-.35,.59,z-.043,.036,.014,dark);
  }
  box(.025,.227,.68,1.96,.044,.048,wood).rotation.y=-.26;
  box(.025,.183,.708,1.93,.014,.016,white).rotation.y=-.26;
  box(-.895,.205,.423,.14,.092,.072,dark).rotation.y=-.26;
 }else if(id==='trumpet'){
  const points=[[-.97,.71,0],[-.45,.7,0],[.8,.7,0],[.94,.38,0],[.73,.25,0],[-.63,.25,0],[-.78,.45,0],[-.61,.53,0],[.74,.54,0]];
  part(new TubeGeometry(new CatmullRomCurve3(points.map(([x,y,z])=>new Vector3(x,y,z))),42,.068,8,false),gold);
  drum(-1.08,.71,0,.098,.23,metal,.058).rotation.z=Math.PI/2;
  drum(1,.542,0,.28,.47,gold,.082).rotation.z=-Math.PI/2;
  part(new TorusGeometry(.276,.027,9,31),m,1.238,.542,0).rotation.y=Math.PI/2;
  drum(1.214,.542,0,.243,.012,dark).rotation.z=Math.PI/2;
  for(let i=0;i<3;i++){const x=-.27+i*.22;drum(x,.58,0,.091,.49,m);drum(x,.87,0,.029,.13,metal);drum(x,.935,0,.078,.04,white);}
 }else if(id==='banjo'){
  drum(-.56,.245,0,.65,.32,wood);
  drum(-.56,.425,0,.595,.055,white);
  part(new TorusGeometry(.621,.043,8,35),metal,-.56,.44,0).rotation.x=Math.PI/2;
  for(let i=0;i<12;i++){const a=i*Math.PI/6;drum(-.56+.637*Math.cos(a),.28,.637*Math.sin(a),.025,.23,metal);}
  box(.46,.37,0,1.14,.16,.22,dark);box(1.071,.387,0,.34,.16,.31,wood);
  box(-.63,.493,0,.076,.09,.31,m);
  for(let i=0;i<5;i++){box(.138,.57,(i-2)*.049,1.84,.006,.008,metal);drum(.91+(i%3)*.087,.47,(i%2?1:-1)*.19,.038,.057,cream);}
  for(let i=0;i<8;i++)box(.08+i*.104,.457,0,.013,.018,.22,metal);
 }else if(id==='rainstick'){
  const slant=.27,centerAt=(x:number)=>.56+Math.tan(slant)*x;
  const axial=(x:number,r:number,depth:number,mat=m)=>drum(x,centerAt(x),0,r,depth,mat).rotation.z=Math.PI/2+slant;
  axial(0,.196,2.29,wood);axial(-1.06,.231,.16,dark);axial(1.06,.231,.16,dark);
  for(let i=0;i<9;i++)axial((i-4)*.206,.202,.036,i%2?gold:cream);
  for(let i=0;i<17;i++){
   const x=-.79+i*.097,a=i*Math.PI/3;
   ball(x,centerAt(x)+.185*Math.sin(a),.184*Math.cos(a),.033,.030,.030,metal);
  }
 }else if(id==='gong'){
  for(const x of [-1,1]){box(x,.11,0,.17,.19,.92,dark);box(x,1.07,0,.13,1.89,.15,wood);}
  box(0,2.03,0,2.26,.13,.22,dark);
  for(const x of [-.32,.32])box(x,1.88,.06,.032,.30,.032,cream);
  drum(0,1.06,.08,.799,.117,m).rotation.x=Math.PI/2;
  part(new TorusGeometry(.782,.039,10,40),dark,0,1.06,.15);
  drum(0,1.06,.162,.375,.084,gold).rotation.x=Math.PI/2;
  ball(0,1.06,.232,.249,.249,.102,m);
  box(.54,.36,.31,1.01,.051,.048,wood).rotation.z=.56;
  ball(.109,.102,.31,.115,.11,.104,cream);
 }else if(id==='concertina'){
  for(let i=0;i<11;i++){
   const x=(i-5)*.104,fold=part(new CylinderGeometry(.599,.599,.05,6),i%2?m:dark,x,.62,0);fold.rotation.z=Math.PI/2;
  }
  for(const s of [-1,1]){
   const panel=part(new CylinderGeometry(.665,.665,.24,6),wood,s*.692,.62,0);panel.rotation.z=Math.PI/2;
   for(let r=0;r<3;r++)for(let c=0;c<3;c++){
    const z=(c-1)*.154,y=.47+r*.15;
    ball(s*.825,y,z,.036,.039,.038,(r+c)%3?cream:dark);
   }
   box(s*.728,.623,.476,.296,.124,.08,dark);
  }
 }else if(id==='steelpan'){
  drum(0,.68,0,.93,.29,m,.74);
  part(new TorusGeometry(.904,.033,9,36),metal,0,.823,0).rotation.x=Math.PI/2;
  ball(0,.79,0,.88,.048,.88,dark);
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,r=i%2?.64:.49;
   const note=ball(Math.cos(a)*r,.819,Math.sin(a)*r,.235,.035,.16,i%2?metal:m);note.rotation.y=-a;
  }
  ball(0,.815,0,.236,.036,.199,gold);
  for(let i=0;i<3;i++){
   const a=(i*2/3+.23)*Math.PI,x=Math.sin(a),z=Math.cos(a);
   const leg=drum(x*.579,.354,z*.579,.038,.691,metal);leg.rotation.z=-x*.25;leg.rotation.x=z*.25;
   ball(x*.65,.051,z*.65,.064,.055,.064,dark);
  }
  for(const x of [-.23,.05]){box(x,.883,.365,.035,.033,.67,wood);ball(x,.89,.027,.06,.05,.063,m);}
 }else if(id==='shakuhachi'){
  const p=[[.99,.78,0],[.74,.722,0],[.24,.632,-.041],[-.19,.472,-.05],[-.66,.377,.02],[-1.14,.287,.19]];
  part(new TubeGeometry(new CatmullRomCurve3(p.map(([x,y,z])=>new Vector3(x,y,z))),29,.104,9,false),wood);
  for(const [x,y,z,r] of [[-.97,.324,.139,.158],[-.79,.356,.066,.136],[-.5,.405,-.003,.113],[-.16,.487,-.049,.109],[.49,.678,-.024,.111]]){
   drum(x,y,z,r,.052,m).rotation.z=1.79;
  }
  drum(-1.13,.288,.19,.137,.067,m).rotation.z=1.78;
  drum(-1.15,.281,.198,.105,.029,dark).rotation.z=1.78;
  drum(.933,.764,0,.109,.129,cream).rotation.z=1.78;
  box(1.008,.837,0,.145,.042,.111,dark).rotation.z=-.47;
  for(const [x,y,z] of [[-.55,.514,0],[-.3,.574,-.04],[-.02,.615,-.052],[.27,.721,-.04],[.55,.767,-.018]])drum(x,y,z,.044,.017,dark).rotation.z=.24;
 }else{
  const taiko=id==='taiko';
  drum(0,taiko?.54:.31,0,taiko?.77:.86,taiko?.78:.24,m);
  drum(0,taiko?.96:.465,0,taiko?.79:.88,.09,cream);
  for(let i=0;i<14;i++){
   const a=i*Math.PI*2/14,x=Math.sin(a),z=Math.cos(a);
   if(taiko)ball(x*.773,.75,z*.773,.05,.054,.05,dark);
   else{const j=drum(x*.86,.31,z*.86,.12,.026,gold);j.rotation.x=Math.PI/2;j.rotation.y=-a;}
  }
  if(taiko)for(const z of [-.78,.78]){
   const stick=box(-.05,1.04,z,.77,.045,.05,wood);stick.rotation.y=.32;
  }
 }
 return {model,dispose:()=>{geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}};
}

const lineIcons:Partial<Record<InstrumentId,string>>={
 shamisen:'M5 28h12v13H5zM15 30L40 8l4 4-25 22M8 32l27-23M10 37l29-25M38 7l2-2m3 5 2-2',
 panFlute:'M6 30h6v15H6zM15 26h6v19h-6zM24 19h6v26h-6zM33 10h6v35h-6zM4 35h37',
 clarinet:'M5 38l6 6 6-9L41 11l-4-4-24 24-8 7zM37 7l4-2 3 3-3 3M18 29l4 4m1-9 4 4m1-9 4 4m1-9 4 4',
 glassHarp:'M5 11h10l-1 9-4 5-4-5zM10 25v11m-4 0h8m5-25h10l-1 13-4 5-4-5zm5 18v11m-4 0h8m5-29h10l-1 17-4 5-4-5zm5 22v11m-4 0h8M3 45h42',
 cajon:'M8 13l22-6 11 6v28l-11 4-22-4zm0 0 22 5 11-5M30 18v27M35 25a2 4 0 1 0 0 8 2 4 0 1 0 0-8M15 20v2m7-1v2',
 tubularBells:'M7 43V7h34v36M3 43h8m26 0h8M12 12h4v24h-4zM19 12h4v20h-4zM26 12h4v16h-4zM33 12h4v12h-4z',
 saxophone:'M39 7l-9 3c-7 2-8 8-8 13v10c0 5-4 6-6 3l-1-10 4-1-2-5-11 3 1 5 4-1 1 9c1 10 18 11 18-3V22c0-5 2-7 6-8l6-2zM23 23h7m-7 5h7',
 koto:'M3 17l4-5 34 6 4 15-5 4L7 32zM7 17l33 6M7 22l34 6M8 27l34 6M20 20v9m7-8v9m6-8v9',
 sitar:'M17 27 37 6l5 4-20 22m16-22 5 4m-9 1 5 4M9 26a9 9 0 1 0 8 16 9 9 0 1 0-8-16Zm3 8 26-25M8 36l7 3',
 bodhran:'M24 6a17 17 0 1 0 0 34 17 17 0 1 0 0-34Zm0 4a13 13 0 1 0 0 26 13 13 0 1 0 0-26Zm7 28 11 5m-13-3 11 5',
 cabasa:'M6 15h24v18H6zm-2 0v18m28-16v14m0-9 12-1v6l-12-1M8 19h20m-20 5h20m-20 5h20M12 17v14m6-14v14m6-14v14',
 didgeridoo:'M4 27c9-1 18-7 25-10l13-4 3 3-13 6c-7 4-16 10-27 15Zm6-1 2 8m6-12 2 8m6-13 2 7m6-11 2 5',

 violin:'M11 39c-3-4-1-7 3-10l4 1 5-7-1-5 4-3 12-12 3 3-12 13 2 5-4 4-5-1-4 5c3 5-2 10-7 7Zm1-4 23-26M14 44 44 15',
 trumpet:'M4 15h7m-3 0v6l28 1 8-6v20l-8-5h-9c-8 0-15-2-15-9m5-6v7m5-12v12m5-8v8',
 banjo:'M10 29a10 10 0 1 0 13 13 10 10 0 1 0-13-13Zm10 1L38 9l5 4-17 22m-9 2L39 12',
 rainstick:'M6 32 36 8l6 8-30 24Zm8-4 5 7m1-12 5 7m1-12 5 7m1-12 5 7',
 gong:'M5 43V6h38v37M16 7v6m16-6v6M24 12a13 13 0 1 0 0 26 13 13 0 1 0 0-26Zm0 9a4 4 0 1 0 0 8 4 4 0 1 0 0-8',
 concertina:'M8 12h9l4 12-4 12H8L3 24zm23 0h9l5 12-5 12h-9l-4-12zM18 15h12m-10 8h8m-9 8h10M8 21h6m21 0h5m-32 7h6m21 0h5',
 steelpan:'M6 20c0-9 36-9 36 0 0 9-36 9-36 0Zm0 0v7c0 8 36 8 36 0v-7M12 43l5-11m19 11-5-11M12 21h6m4-5h6m1 8h7',
 shakuhachi:'M8 33 38 7l5 6-30 27Zm8-7 5 6m2-12 5 6m2-13 5 6m-21 12 1 1m9-10 1 1m8-9 1 1',

};

export function IslandInstrumentModel({id,color,lang,title}:{id:InstrumentId;color:string;lang:0|1|2;title:string}){
 const canvas=useRef<HTMLCanvasElement>(null);
 const shell=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const target=canvas.current,container=shell.current;if(!target||!container)return;
  container.dataset.instrument3d="fallback";
  let renderer:WebGLRenderer;
  try{renderer=new WebGLRenderer({canvas:target,alpha:true,antialias:true,powerPreference:'low-power'});}catch{return;}
  const {model,dispose}=buildInstrument(id,color),scene=new Scene();
  const camera=new OrthographicCamera(-1.65,1.65,1.3,-1.3,.1,25);
  camera.position.set(2.8,2.9,4.7);camera.lookAt(0,id==='gong'?.95:id==='tubularBells'?.83:.65,0);
  const key=new DirectionalLight('#fff0ce',2.8);key.position.set(3,5,3);
  const fill=new DirectionalLight('#a2d7ff',1.3);fill.position.set(-3,2,-2);
  scene.add(model,key,fill,new AmbientLight('#f5e6fb',1.65));
  const draw=()=>{const width=container.clientWidth,height=container.clientHeight;if(!width||!height)return;
   const size=Math.max(1,width/height),vertical=(size>1.7?1.22:1.45)*(id==='gong'?1.14:1);
   camera.left=-vertical*size;camera.right=vertical*size;camera.top=vertical;camera.bottom=-vertical;camera.updateProjectionMatrix();
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.setSize(width,height,false);renderer.render(scene,camera);container.dataset.instrument3d='true';
  };
  const lost=()=>{container.dataset.instrument3d="fallback";};target.addEventListener("webglcontextlost",lost);
  draw();const observer=typeof ResizeObserver==='function'?new ResizeObserver(draw):undefined;observer?.observe(container);
  return()=>{observer?.disconnect();target.removeEventListener("webglcontextlost",lost);dispose();renderer.forceContextLoss();renderer.dispose();};
 },[id,color]);
 const icon=lineIcons[id];
 return <div className="island-instrument-stage" ref={shell} data-instrument3d="fallback" data-instrument-model={id}>
  <canvas key={id} ref={canvas} role="img" aria-label={title+['の3Dモデル',' 3D model','の 3Dモデル'][lang]}/>
  <span aria-hidden="true">{icon?<svg viewBox="0 0 48 48" width="55" height="55" aria-hidden="true"><path d={icon} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/></svg>:"♪"}</span>
 </div>;
}
