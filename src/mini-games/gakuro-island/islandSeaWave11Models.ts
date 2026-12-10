import * as T from 'three';
import type {SeaWave11Id} from './seaCatalog';

type P=readonly [number,number,number];
const TAU=Math.PI*2;
export function buildSeaWave11Specimen(id:SeaWave11Id,color:string,own:(g:T.BufferGeometry)=>T.BufferGeometry,paint:(c:string)=>T.Material){
 const root=new T.Group(),wings:T.Group[]=[],fronds:T.Group[]=[];
 const mesh=(geo:T.BufferGeometry,c:string,p:P=[0,0,0],s:P=[1,1,1])=>{const m=new T.Mesh(geo,paint(c));m.position.set(...p);m.scale.set(...s);root.add(m);return m;};
 const sphere=own(new T.SphereGeometry(1,10,7));
 const ball=(c:string,p:P,s:P)=>mesh(sphere,c,p,s);
 const curve=(c:string,r:number,points:readonly P[],n=Math.max(6,points.length*2))=>
  mesh(own(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),n,r,5,false)),c);
 const cone=(c:string,a:P,b:P,bot:number,top:number)=>{
  const p=new T.Vector3(...a),q=new T.Vector3(...b),mid=p.clone().lerp(q,.5);
  const m=mesh(own(new T.CylinderGeometry(top,bot,p.distanceTo(q),7)),c,[mid.x,mid.y,mid.z]);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.sub(p).normalize());return m;
 };
 const ring=(c:string,p:P,r:number,tube:number)=>{
  const m=mesh(own(new T.TorusGeometry(r,tube,5,14)),c,p);m.rotation.x=Math.PI/2;return m;
 };
 switch(id){
  case 'islandHorseshoeCrab':
   ball('#9c8c70',[.028,.047,0],[.108,.055,.097]);
   ball(color,[.052,.061,0],[.099,.068,.103]);
   ball('#746b57',[-.054,.038,0],[.069,.042,.070]);
   cone('#746953',[-.098,.038,0],[-.220,.046,0],.016,.0015);
   for(const s of [-1,1]){
    curve('#c0aa8c',.004,[[.133,.068,s*.028],[.106,.059,s*.074],[.033,.040,s*.102],[-.022,.036,s*.083],[-.065,.025,s*.068]]);
    ball('#554e44',[.054,.100,s*.043],[.008,.006,.006]);
    for(let i=0;i<3;i++){
     cone('#796d55',[-.029-.018*i,.029,s*(.060-.009*i)],[-.045-.021*i,.020,s*(.087-.008*i)],.008,.001);
     curve('#887a61',.004,[[-.013-.017*i,.018,s*.038],[-.019-.015*i,.009,s*.066],[-.009-.016*i,.010,s*.077]]);
    }
   }
   break;
  case 'islandPacificOyster':
   ball('#9c8f7c',[0,.038,0],[.112,.036,.064]).rotation.y=.27;
   ball(color,[-.009,.077,.002],[.121,.039,.071]).rotation.z=.16;
   for(let i=0;i<7;i++){
    const t=i/6,x=-.097+.032*i,y=.057+.031*Math.sin(t*Math.PI)+.004*(i%2);
    curve(i%2?'#e0d0b9':'#a79b86',.006,[[x-.014,.031,.060],[x,.052,.070],[x+.003,y,.056],[x+.010,y+.011,-.023],[x-.009,.031,-.061]]);
   }
   curve('#7d7567',.005,[[-.110,.049,.019],[-.066,.037,.065],[0,.034,.076],[.065,.037,.058],[.103,.044,.028]]);
   break;
  case 'islandGooseBarnacle':
   ball('#b5a48b',[0,.024,0],[.092,.026,.058]);
   for(const [x,z,y,s] of [[-.066,-.023,.165,-1],[-.020,.033,.201,1],[.028,-.033,.183,-1],[.073,.015,.146,1]]){
    curve('#7b6260',.014,[[x*.66,.025,z*.77],[x*.96,.089,z-.009],[x+.014*s,y-.035,z]]);
    const mantle=ball(color,[x+.018*s,y,z],[.036,.058,.028]);mantle.rotation.z=-s*.25;
    for(const v of [-1,1]){
     const shell=ball('#e1cbb5',[x+.018*s,y+.015,z+.020*v],[.026,.038,.013]);shell.rotation.z=-s*.31;
    }
   }
   break;
  case 'islandChristmasTreeWorm':
   ball('#ad9480',[0,.038,0],[.125,.039,.078]);
   for(const [sign,x,z,h] of [[-1,-.059,-.008,.221],[1,.060,.013,.261]]){
    cone('#a4856c',[x,.049,z],[x,.126,z],.021,.018);
    const points:P[]=[];
    for(let i=0;i<=16;i++){
     const f=i/16,a=i*.94*sign,r=.050*(1-f*.89);
     points.push([x+Math.cos(a)*r,.111+f*(h-.111),z+Math.sin(a)*r]);
    }
    curve(sign<0?color:'#d8ad75',.0055,points,28);
    for(let i=1;i<16;i+=2){
     const [X,Y,Z]=points[i],r=Math.hypot(X-x,Z-z);
     const n=ball(sign<0?'#e4a88a':'#ebc183',[X,Y,Z],[.020-r*.1,.009,.014]);n.rotation.y=i*.94*sign;
    }
   }
   break;
  case 'islandSkeletonShrimp':
   ball('#a19176',[0,.025,0],[.066,.026,.051]);
   const p:P[]=[[-.033,.043,0],[-.047,.086,0],[-.029,.140,-.013],[.007,.190,-.017],[.027,.228,-.006],[.065,.242,.004],[.102,.224,.015]];
   curve(color,.009,p,18);
   for(let i=1;i<6;i++)ball('#ae8a63',p[i],[.012,.010,.011]);
   for(const s of [-1,1]){
    curve('#a68463',.004,[p[1],[-.061,.065,s*.034],[-.042,.037,s*.040]]);
    curve('#be986d',.004,[p[2],[-.066,.124,s*.047],[-.090,.066,s*.053]]);
    curve('#c49c76',.005,[p[4],[.059,.159,s*.042],[.117,.173,s*.054],[.137,.208,s*.048]]);
    ball('#c8976a',[.129,.188,s*.051],[.026,.011,.012]).rotation.z=.44;
    curve('#b59676',.003,[p[6],[.144,.250,s*.018],[.184,.251,s*.032]]);
   }
   ball('#69574e',[.105,.228,.028],[.006,.006,.006]);
   break;
  case 'islandSeaPineapple':
   ball('#917557',[0,.022,0],[.081,.024,.064]);
   ball(color,[0,.116,0],[.066,.109,.056]);
   for(let j=0;j<4;j++)for(let i=0;i<7;i++){
    const a=i*TAU/7+j*.41,r=.054-Math.abs(j-1.5)*.006,y=.055+.038*j;
    cone(i%2?'#bd8562':'#c18b69',[r*Math.cos(a),y,r*Math.sin(a)],[1.29*r*Math.cos(a),y+.014,1.29*r*Math.sin(a)],.013,.003);
   }
   for(const [x,y,z] of [[-.026,.217,.011],[.032,.188,-.034]]){
    cone('#ba8264',[x,y-.024,z],[x+.005,y+.035,z-.004],.021,.016);
    ring('#dfaa8a',[x+.005,y+.034,z-.004],.013,.0045);
    ball('#72535a',[x+.005,y+.028,z-.004],[.011,.005,.011]);
   }
   break;
  case 'islandGlassSponge':{
   ball('#9da6a1',[0,.018,0],[.058,.020,.049]);
   const h=.320,r=(t:number)=>.041+.020*t+.010*Math.sin(t*Math.PI);
   for(let j=0;j<6;j++){
    const y=.031+j*(h-.031)/5;ring(j%2?color:'#bfd2cc',[0,y,0],r(j/5),.0032);
   }
   for(let i=0;i<8;i++){
    const a=i*TAU/8;
    curve('#cbd8d0',.0030,[[r(0)*Math.cos(a),.031,r(0)*Math.sin(a)],[r(.5)*Math.cos(a),.173,r(.5)*Math.sin(a)],[r(1)*Math.cos(a),h,r(1)*Math.sin(a)]],7);
    for(const sign of [-1,1]){
     const spiral:P[]=[];
     for(let j=0;j<=9;j++){
      const t=j/9,a1=a+sign*t*2.6;
      spiral.push([r(t)*Math.cos(a1),.031+t*(h-.031),r(t)*Math.sin(a1)]);
     }
     curve(i%2?'#afc5be':'#bbcfc7',.0019,spiral,13);
    }
   }
   break;
  }
  case 'islandCombJelly':
   ball(color,[0,.136,0],[.076,.111,.058]);
   ball('#b5c4cb',[0,.098,0],[.061,.073,.059]);
   for(let i=0;i<8;i++){
    const a=i*TAU/8,c=Math.cos(a),s=Math.sin(a);
    curve(['#d3a7b1','#91c9c5','#c6c698','#a8abc9'][i%4],.0034,[[.017*c,.039,.015*s],[.060*c,.072,.051*s],[.077*c,.135,.060*s],[.059*c,.198,.046*s],[.025*c,.230,.021*s]]);
    for(let j=0;j<4;j++){
     const y=.067+j*.047,f=Math.sin((j+.6)*Math.PI/4.3);
     ball(i%2?'#d5c5b0':'#add6d9',[c*(.05+.027*f),y,s*(.038+.022*f)],[.006,.006,.006]);
    }
   }
   ring('#8aa8ae',[0,.235,0],.023,.003);
   break;
  case 'islandSeaSpider':
   ball('#a99182',[.027,.054,0],[.049,.021,.026]);
   ball(color,[-.019,.044,0],[.039,.017,.021]);
   curve('#766d6b',.004,[[.074,.056,0],[.098,.060,0],[.120,.047,0]]);
   for(const s of [-1,1])for(let i=0;i<4;i++){
    const x=.051-.031*i,dx=(1.5-i)*.042,z=s*(.081+.009*(i%2));
    curve(i%2?'#947971':'#aa8c7d',.005,[[x,.053,s*.016],[x+.006,.067,s*.050],[x+dx,.057,z],[x+dx*1.51,.013,z+s*.028]],11);
    ball('#c0a997',[x+dx,.057,z],[.008,.007,.007]);
   }
   break;
  case 'islandBubbleCoral':
   ball('#7f9f87',[0,.023,0],[.117,.026,.074]);
   for(const [x,y,z,w,h,d] of [[-.079,.077,-.032,.055,.059,.044],[.018,.093,-.038,.071,.075,.048],[.083,.073,.010,.047,.056,.043],[-.049,.071,.032,.058,.059,.041],[.033,.129,-.018,.043,.062,.046],[.030,.059,.040,.048,.048,.042],[-.030,.132,-.008,.044,.070,.042]]){
    const b=ball(color,[x,y,z],[w,h,d]);b.rotation.z=x*3.6;
    ball('#bfccb0',[x-.008,y+.025,z-.010],[w*.38,h*.31,d*.37]);
   }
   break;
  case 'islandTuskShell':{
   const spine=new T.CatmullRomCurve3([new T.Vector3(-.138,.016,-.032),new T.Vector3(-.074,.028,-.044),new T.Vector3(-.007,.041,-.034),new T.Vector3(.067,.049,-.005),new T.Vector3(.121,.053,.036)]);
   const pos:number[]=[],idx:number[]=[];
   for(let i=0;i<=16;i++){
    const t=i/16,p=spine.getPointAt(t),tangent=spine.getTangentAt(t),u=new T.Vector3(0,1,0),w=new T.Vector3().crossVectors(tangent,u).normalize();
    const r=.009+.024*t;
    for(let j=0;j<=10;j++){const n=j*TAU/10,q=p.clone().addScaledVector(u,r*Math.cos(n)).addScaledVector(w,r*Math.sin(n));pos.push(q.x,q.y,q.z);}
   }
   for(let i=0;i<16;i++)for(let j=0;j<10;j++){const a=i*11+j;idx.push(a,a+11,a+1,a+1,a+11,a+12,a,a+1,a+11,a+1,a+12,a+11);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);const two=g.toNonIndexed();g.dispose();two.computeVertexNormals();mesh(own(two),color);
   for(const t of [.43,.59,.73,.90,1]){
    const q=spine.getPointAt(t),v=spine.getTangentAt(t),m=mesh(own(new T.TorusGeometry(.009+.024*t,.0026,6,13)),t===1?'#e8d5b4':'#b7a081',[q.x,q.y,q.z]);m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),v.normalize());
   }
   break;
  }
  case 'islandBlueButton':
   ball('#80a7b4',[0,.048,0],[.080,.022,.080]);
   ball('#7395a2',[0,.066,0],[.051,.016,.051]);ring('#d1c48b',[0,.064,0],.054,.0035);
   for(let i=0;i<12;i++){
    const a=i*TAU/12,c=Math.cos(a),s=Math.sin(a);
    curve(i%2?color:'#92c0c7',.004,[[.050*c,.049,.050*s],[.085*c,.043,.085*s],[.128*c,.032,.128*s],[.141*c-.012*s,.043,.141*s+.012*c]],9);
    if(i%2===0)ball('#b7d0ca',[.119*c,.036,.119*s],[.007,.008,.007]);
   }
   break;
 }
 return {root,wings,fronds};
}
