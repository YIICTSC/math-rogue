import * as T from 'three';
import type {OriginalSeaId} from './seaCatalog';
type P=readonly [number,number,number];

export function buildOriginalSeaSpecimen(id:OriginalSeaId,color:string,own:(g:T.BufferGeometry)=>T.BufferGeometry,paint:(c:string)=>T.Material){
 const root=new T.Group(),wings:T.Group[]=[],fronds:T.Group[]=[];
 const sphere=own(new T.SphereGeometry(1,12,8)),ink='#39394a',cream='#f6d9ad';
 const mesh=(geo:T.BufferGeometry,c:string,p:P,s:P=[1,1,1])=>{
  const m=new T.Mesh(geo,paint(c));m.position.set(...p);m.scale.set(...s);root.add(m);return m;
 };
 const ball=(c:string,p:P,s:P)=>mesh(sphere,c,p,s);
 const tube=(c:string,r:number,points:P[],segments=8)=>mesh(own(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),segments,r,5,false)),c,[0,0,0]);
 if(id==='islandGhostCrab'||id==='islandHermitCrab'){
  const hermit=id==='islandHermitCrab',offset=hermit?-.045:0;
  ball(color,[0,.066,offset],[hermit?.052:.083,.041,.057]);
  for(const side of [-1,1]){
   for(let i=0;i<(hermit?2:4);i++){
    const z=offset+(i-1.4)*.029;
    tube(hermit?'#df8f65':'#b98164',.008,[[side*.032,.056,z],[side*(.082+i*.006),.062,z+.012],[side*(.116+i*.003),.016,z+.035]],5);
   }
   tube(color,.012,[[side*.038,.061,offset-.016],[side*.070,.066,offset-.050],[side*.098,.053,offset-.080]],5);
   for(const a of [-1,1])ball(color,[side*.101+a*.013,.056,offset-.096],[.012,.016,.032]).rotation.y=a*.29;
   tube(color,.006,[[side*.023,.088,offset-.028],[side*.034,.119,offset-.045],[side*.038,.132,offset-.050]],5);
   ball(ink,[side*.039,.132,offset-.052],[.012,.012,.012]);
  }
 }
 if(id==='islandHermitCrab'){
  // Tapered spire stacked along a single shell axis; not a crab recolor.
  for(let i=0;i<5;i++){
   const s=.083-i*.013;ball(i%2?'#e2a97e':'#b87860',[.005+i*.019,.094+i*.014,.046+i*.014],[s,s*.96,s*.85]);
  }
  ball('#815850',[.008,.075,-.004],[.051,.047,.019]);
 }else if(id==='islandMantisShrimp'){
  for(let i=0;i<6;i++)ball(i%2?'#a5b784':color,[0,.046,i*.025],[.047-i*.0035,.034-i*.0025,.031]);
  for(const s of [-1,1]){
   ball('#d5ab66',[s*.027,.043,.159],[.026,.012,.041]).rotation.y=s*.49;
   ball('#5b8199',[s*.031,.085,-.033],[.015,.016,.021]);
   tube('#905d63',.009,[[s*.022,.05,-.043],[s*.064,.078,-.075],[s*.055,.097,-.111],[s*.038,.094,-.119]]);
   for(let i=0;i<3;i++)tube('#a87972',.004,[[s*.025,.036,i*.024],[s*.059,.036,i*.027],[s*.070,.009,i*.041]],4);
  }
 }else if(id==='islandCuttlefish'){
  const mantle=ball(color,[0,.078,.017],[.075,.052,.119]);mantle.rotation.x=-.16;
  for(const s of [-1,1]){
   const curve=Array.from({length:9},(_,i)=>[s*(.045+Math.sin(i*Math.PI/8)*.046),.056+Math.sin(i*1.8)*.006,-.058+i*.024] as const);
   tube('#ceaa94',.012,curve,15);
   ball(cream,[s*.040,.087,-.071],[.018,.016,.012]);ball(ink,[s*.045,.090,-.078],[.011,.005,.007]);
   for(let i=0;i<4;i++)tube(i%2?color:'#d3a887',.006,[[s*(.012+i*.009),.064,-.08],[s*(.019+i*.012),.05,-.119],[s*(.019+i*.014),.054+i*.004,-.145-i*.010]],6);
   tube('#e3bba0',.005,[[s*.013,.055,-.088],[s*.028,.031,-.14],[s*.042,.034,-.197]],8);
  }
 }else if(id==='islandMoonJelly'){
  const bell=own(new T.SphereGeometry(1,24,12,0,Math.PI*2,0,Math.PI*.56));
  mesh(bell,color,[0,.139,0],[.126,.070,.118]);
  const ring=mesh(own(new T.TorusGeometry(.111,.008,7,24)),'#d3d0ee',[0,.129,0],[1,.927,1]);ring.rotation.x=Math.PI/2;
  for(let i=0;i<4;i++){
   const theta=i*Math.PI/2,x=Math.cos(theta)*.039,z=Math.sin(theta)*.039;
   const loop=mesh(own(new T.TorusGeometry(.017,.005,6,16)),'#ab85b7',[x,.200,z],[1,.81,1]);loop.rotation.x=Math.PI/2;
  }
  for(let i=0;i<9;i++){
   const a=i*Math.PI*2/9,x=Math.cos(a)*.088,z=Math.sin(a)*.088;
   tube(i%2?'#c8b1d6':'#9baed6',.0035,[[x,.130,z],[x*1.06,.091,z*.90],[x*.70,.055+.008*(i%3),z*.72],[x*.75,.024+i%2*.012,z*.61]],10);
  }
 }else if(id==='islandSeaAnemone'){
  mesh(own(new T.CylinderGeometry(.058,.087,.071,14)),'#ae6d81',[0,.040,0]);
  ball('#db977f',[0,.077,0],[.084,.023,.084]);
  ball('#894f75',[0,.094,0],[.039,.012,.039]);
  for(let i=0;i<14;i++){
   const a=i*Math.PI*2/14,x=Math.cos(a),z=Math.sin(a),h=.128+i%3*.012;
   tube(i%2?color:'#d67796',.010,[[x*.048,.083,z*.048],[x*.071,.114,z*.071],[x*.108,h,z*.108],[x*.125,h+.024,z*.125]],8);
  }
 }else if(id==='islandConch'){
  // Spiral ribs follow the taper to the long siphonal tip.
  for(let i=0;i<5;i++){
   const scale=.084-i*.012;
   ball(i%2?'#e5bc84':color,[-.023+i*.034,.083+i*.004,0],[.062,scale,scale*.83]);
  }
  ball('#b27156',[-.038,.075,.061],[.071,.035,.011]).rotation.z=-.29;
  ball('#fff0c3',[-.039,.092,.061],[.063,.015,.023]).rotation.z=-.23;
  tube(color,.017,[[-.047,.064,.012],[-.103,.044,.015],[-.156,.021,.014]],10);
  for(let j=0;j<4;j++){const x=-.018+j*.032,r=.080-j*.011;
   tube('#996348',.0045,Array.from({length:11},(_,i)=>{const a=i*Math.PI/5;return [x+Math.sin(a)*.008,.085+j*.004+Math.cos(a)*r,Math.sin(a)*r*.82] as const;}),12);
  }
 }else if(id==='islandBlueMussel'){
  // Two asymmetric, mirrored valves meeting along a diagonal hinge.
  const shell=new T.Shape();shell.moveTo(-.133,-.023);shell.bezierCurveTo(-.058,-.077,.09,-.117,.141,-.017);
  shell.bezierCurveTo(.129,.062,.025,.091,-.051,.049);shell.quadraticCurveTo(-.097,.017,-.133,-.023);
  const geo=own(new T.ExtrudeGeometry(shell,{depth:.014,bevelEnabled:true,bevelThickness:.016,bevelSize:.015,bevelSegments:2,curveSegments:10}));
  mesh(geo,color,[0,.049,0],[1,1,1]).rotation.x=-Math.PI/2+.21;
  mesh(geo,'#383d65',[0,.031,0],[1,1,1]).rotation.x=-Math.PI/2-.12;
  for(let i=0;i<3;i++){const x=.021+i*.028;
   tube('#7479a2',.004,[[x-.024,.070,-.038],[x+.014,.082,-.005],[x+.024,.077,.031],[x+.005,.065,.062]],8);
  }
 }
 return {root,wings,tail:undefined,fronds};
}
