import * as T from 'three';
import type {Wave13FishId} from './fishCatalog';

type XY=readonly [number,number];
export function buildWave13Fish(id:Wave13FishId,color:string,own:(g:T.BufferGeometry)=>T.BufferGeometry,paint:(c:string)=>T.Material){
 const root=new T.Group(),sphere=own(new T.SphereGeometry(1,12,8)),v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
 const mesh=(g:T.BufferGeometry,c:string,parent:T.Object3D=root)=>{const m=new T.Mesh(g,paint(c));parent.add(m);return m;};
 const body=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{
  const b=mesh(sphere,c);b.position.set(x,y,z);b.scale.set(w,h,d);return b;
 };
 const fin=(c:string,pts:readonly XY[],parent:T.Object3D=root)=>{
  const s=new T.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
  return mesh(own(new T.ExtrudeGeometry(s,{depth:.003,bevelEnabled:true,bevelThickness:.0013,bevelSize:.0013,bevelSegments:1,curveSegments:3,steps:1})),c,parent);
 };
 const tube=(c:string,pts:T.Vector3[],r:number)=>mesh(own(new T.TubeGeometry(new T.CatmullRomCurve3(pts),12,r,6,false)),c);
 const eyes=(x:number,y:number,w:number,c='#d9bf8b')=>{for(const s of [-1,1]){
  body(c,x,y,s*w,.013,.014,.007);body('#30353b',x+.004,y+.002,s*(w+.0055),.007,.007,.0034);
 }};
 const plane=(p:T.Vector3,angle:number)=>{const g=new T.Group();g.position.copy(p);g.rotation.x=angle;root.add(g);return g;};
 let tail:T.Group|undefined;
 const aft=(x:number,c:string,pts:readonly XY[])=>{const t=new T.Group();t.position.x=x;root.add(t);fin(c,pts,t);tail=t;return t;};
 const fork:readonly XY[]=[[.014,.009],[-.052,.038],[-.076,.040],[-.052,0],[-.076,-.040],[-.052,-.038],[.014,-.006]];
 switch(id){
  case 'islandCorydoras': {
   body(color,-.024,.006,0,.100,.041,.037);body('#b7a486',.042,-.006,0,.079,.039,.044);
   body('#a79e80',.096,-.014,0,.037,.025,.035);eyes(.087,.019,.035);
   for(const s of [-1,1]){
    for(let i=0;i<6;i++)body(i%2?'#77684e':'#928568',.044-i*.022,.005,s*(.037-.003*i),.008,.023-.0015*i,.0045).rotation.z=-.22;
    for(let i=0;i<3;i++)tube('#806b56',[v(.114,-.014-i*.005,s*.013),v(.133,-.017-i*.009,s*(.022+i*.002)),v(.149-i*.005,-.020-i*.006,s*(.034+i*.005))],.0024);
    fin('#9c8664',[[.007,0],[-.025,.043],[-.057,.036],[-.055,.003]],plane(v(.050,-.016,s*.028),s*1.25));
   }
   fin('#86795b',[[.040,.039],[.002,.088],[-.012,.094],[-.059,.039]]);
   aft(-.104,'#90815f',fork);break;
  }
  case 'islandRummynose': {
   body(color,-.011,.002,0,.103,.029,.027);body('#c7c9b5',.017,-.012,0,.076,.020,.021);
   body('#bd625e',.091,.004,0,.039,.028,.026);body('#d57b68',.117,.001,0,.023,.018,.019);eyes(.103,.014,.023,'#d4aa8e');
   fin('#aab4ac',[[.011,.027],[-.018,.054],[-.046,.050],[-.076,.021]]);
   const t=aft(-.106,'#d6d2bc',fork);
   fin('#465351',[[-.029,.018],[-.043,.023],[-.057,.037],[-.050,.036],[-.067,.039],[-.061,.022],[-.052,.012]],t);
   fin('#515552',[[-.017,-.004],[-.049,.005],[-.040,-.006],[-.022,-.010]],t);
   fin('#465351',[[-.028,-.016],[-.054,-.014],[-.064,-.034],[-.070,-.037],[-.049,-.032]],t);
   break;
  }
  case 'islandSilverDollar': {
   body(color,0,0,0,.108,.094,.025);body('#c2c7b9',.063,.001,0,.055,.072,.023);
   body('#adb6ac',.103,.015,0,.030,.034,.022);eyes(.097,.038,.020);
   for(const s of [-1,1]){
    fin('#89a29d',[[.015,.006],[-.021,-.003],[-.045,-.032],[-.034,-.040],[-.012,-.027]],plane(v(.055,.017,s*.022),s*.52));
    for(const [x,y] of [[-.036,.028],[.016,.052],[-.007,-.014],[-.049,-.037]])body('#8e9c9b',x,y,s*.025,.004,.004,.003);
   }
   fin('#9bb3ae',[[.048,.061],[.008,.105],[-.033,.107],[-.067,.073]]);
   fin('#ac7268',[[.023,-.080],[-.028,-.111],[-.067,-.092],[-.086,-.048]]);
   aft(-.095,'#93ada9',fork);break;
  }
  case 'islandLungfish': {
   body(color,.035,.006,0,.144,.043,.036);body('#9d9072',.128,-.004,0,.062,.032,.038);eyes(.151,.019,.032);
   body('#a2997d',-.080,-.012,0,.104,.028,.030);
   const t=aft(-.102,'#8c8168',[[.024,.024],[-.028,.049],[-.084,.041],[-.153,.002],[-.090,-.020],[-.041,-.032],[.026,-.020]]);
   const tip=mesh(sphere,'#978b73',t);tip.scale.set(.066,.018,.019);tip.position.x=-.034;
   for(const s of [-1,1]){
    tube('#9e8c71',[v(.085,-.018,s*.029),v(.054,-.040,s*.048),v(-.013,-.043,s*.066),v(-.046,-.029,s*.078)],.0036);
    tube('#948568',[v(-.070,-.018,s*.023),v(-.115,-.031,s*.035),v(-.151,-.036,s*.049)],.0034);
    for(let i=0;i<7;i++)body('#736b5a',.093-.029*i,(i%2)*.014,s*(.030-.002*Math.max(0,i-3)),.006,.004,.0037);
   }
   break;
  }
  case 'islandFourEyedFish': {
   body(color,-.025,-.010,0,.121,.030,.031);body('#a7ac91',.086,-.007,0,.075,.030,.040);
   body('#a9ad96',.140,.000,0,.037,.017,.031);
   for(const s of [-1,1]){
    body('#c6b998',.102,.031,s*.033,.024,.024,.016);
    body('#646b57',.110,.042,s*.044,.010,.010,.008);
    body('#646b57',.110,.023,s*.045,.010,.007,.007);
    body('#a7997e',.110,.033,s*.050,.013,.0023,.0024);
    fin('#a5a382',[[.011,.002],[-.049,.043],[-.060,.031],[-.047,.007]],plane(v(.048,-.012,s*.023),s*1.18));
   }
   fin('#7f8d75',[[-.053,.013],[-.069,.040],[-.102,.042],[-.129,.008]]);
   aft(-.132,'#8b9176',[[.015,.012],[-.047,.039],[-.061,.030],[-.072,.012],[-.069,-.022],[-.050,-.032],[.014,-.011]]);
   break;
  }
  case 'islandRabbitfish': {
   body(color,-.011,.006,0,.125,.066,.037);body('#a8a785',.077,.001,0,.057,.043,.030);
   body('#a5a782',.122,-.011,0,.037,.017,.016);eyes(.103,.023,.023);
   for(const s of [-1,1]){
    for(let i=0;i<12;i++)body(i%2?'#746f5a':'#c0b590',.072-.016*i,(i%3-1)*.019,s*(.036-.003*Math.abs(i-5)),.0047,.0052,.0041);
    fin('#9ca882',[[.011,.007],[-.025,.008],[-.059,-.022],[-.057,-.039],[-.028,-.021]],plane(v(.033,.005,s*.034),s*.73));
   }
   fin('#889570',[[.070,.039],[.034,.070],[.023,.091],[.013,.072],[-.002,.091],[-.012,.070],[-.029,.085],[-.035,.069],[-.051,.076],[-.060,.058],[-.078,.063],[-.104,.031]]);
   fin('#9fa582',[[.009,-.050],[-.019,-.076],[-.042,-.066],[-.069,-.060],[-.105,-.031]]);
   aft(-.114,'#939e76',fork);break;
  }
  case 'islandEelCatfish': {
   body(color,.026,.001,0,.136,.036,.035);body('#897b60',.110,.002,0,.057,.036,.039);eyes(.122,.017,.033,'#c6b591');
   const t=aft(-.106,'#80735d',[[.014,.032],[-.030,.042],[-.072,.032],[-.142,-.004],[-.101,-.017],[-.035,-.031],[.016,-.026]]);
   const tip=mesh(sphere,'#85775a',t);tip.scale.set(.085,.019,.022);tip.position.x=-.036;
   for(const s of [-1,1]){
    for(const y of [-.014,.013]){
     tube('#d2c192',[v(.151,y,s*.022),v(.094,y,s*.037),v(.020,y,s*.034),v(-.060,y,s*.032),v(-.108,y,s*.024)],.003);
     mesh(own(new T.TubeGeometry(new T.CatmullRomCurve3([v(.006,y,s*.024),v(-.050,y*.66,s*.020),v(-.108,y*.27,s*.010)]),8,.0026,5,false)),'#c6b68b',t);
    }
    for(let i=0;i<3;i++)tube('#b09b75',[v(.146,-.005-i*.008,s*.016),v(.170,-.006-i*.012,s*.030),v(.176,-.012-i*.012,s*(.041+i*.009))],.0024);
   }
   fin('#8b7d61',[[.053,.032],[.025,.066],[.005,.077],[-.026,.038]]);
   break;
  }
  case 'islandPorcupinefish': {
   body(color,-.015,.006,0,.104,.064,.063);body('#cabb98',.030,-.018,0,.079,.046,.052);
   body('#b9a57e',.078,.005,0,.043,.040,.039);body('#a88e73',.114,-.005,0,.024,.014,.023);eyes(.088,.028,.039);
   const spikes=own(new T.ConeGeometry(1,1,5));
   for(const [angle,x,r] of [[.2,-.051,.057],[1.,-.048,.056],[1.72,-.060,.049],[.81,.008,.065],[1.5,.008,.066],[2.13,.02,.055],[.3,.040,.054],[2.59,-.022,.048]]){
    for(const s of [-1,1]){
     const dir=v(-.38,Math.sin(angle),s*Math.cos(angle)).normalize();
     const spike=mesh(spikes,'#9a8365');spike.scale.set(.0056,.026,.0056);
     spike.position.set(x,r*Math.sin(angle),s*r*Math.cos(angle));spike.quaternion.setFromUnitVectors(v(0,1,0),dir);
    }
   }
   fin('#beaa80',[[-.040,.045],[-.054,.065],[-.075,.072],[-.091,.040]]);
   aft(-.106,'#a38d70',[[.019,.009],[-.048,.029],[-.056,.020],[-.056,-.020],[-.044,-.025],[.019,-.006]]);
   break;
  }
 }
 return {root,wings:[] as T.Group[],tail,fronds:[] as T.Group[]};
}
