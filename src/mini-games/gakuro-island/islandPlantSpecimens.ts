import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {CropId} from './farmCatalog';

type P=readonly [number,number,number];
type Builder=ReturnType<typeof shapes>;
const turn=Math.PI*2;
const greens=['#437940','#689d46','#356944','#80ad55'];
const v=(p:P)=>new T.Vector3(...p);

function shapes(low:boolean){
 const parts:T.BufferGeometry[]=[];
 const add=(g:T.BufferGeometry,color:string,apply?:(g:T.BufferGeometry)=>void)=>{
  const nonIndexed=g.index?g.toNonIndexed():g;
  if(nonIndexed!==g)g.dispose();
  nonIndexed.deleteAttribute('uv');apply?.(nonIndexed);
  const c=new T.Color(color),count=nonIndexed.getAttribute('position').count,colors=new Float32Array(count*3);
  for(let i=0;i<count;i++)c.toArray(colors,i*3);
  nonIndexed.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(nonIndexed);
 };
 const oval=(p:P,s:P,color:string,bend=0,tiny=false)=>{
  add(new T.SphereGeometry(1,tiny?6:low?8:12,tiny?4:low?5:8),color,g=>{g.scale(...s);g.rotateZ(bend);g.translate(...p);});
 };
 const stem=(a:P,b:P,r:number,color='#527747',tip=r*.68)=>{
  const delta=v(b).sub(v(a)),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize());
  const mid=v(a).addScaledVector(delta,.5);
  add(new T.CylinderGeometry(tip,r,delta.length(),low?5:7),color,g=>{g.applyQuaternion(q);g.translate(mid.x,mid.y,mid.z);});
 };
 // A folded, cupped blade with a tapered silhouette and a center rib. Coordinates
 // are plant-local; y=0 is the soil cutaway, never the bottom of a root.
 const leaf=(p:P,degrees:number,length:number,width:number,rise:number,color:string,curve=.17)=>{
  const a=turn*degrees/360,dx=Math.cos(a),dz=Math.sin(a),coords:number[]=[];
  const sample=(t:number,s:number):P=>{
   const spread=width*.5*Math.pow(Math.sin(Math.PI*t),.82)*(1+.1*Math.sin(t*21));
   return [p[0]+dx*t*length-dz*s*spread,p[1]+rise*t+curve*Math.sin(Math.PI*t)-Math.abs(s)*spread*.27,p[2]+dz*t*length+dx*s*spread];
  };
  const n=low?4:6;
  for(let j=0;j<n;j++)for(const s of [-1,0]){
   const a=sample(j/n,s),b=sample(j/n,s+1),c=sample((j+1)/n,s),d=sample((j+1)/n,s+1);
   if(j>0)coords.push(...a,...b,...c);
   if(j<n-1)coords.push(...b,...d,...c);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.computeVertexNormals();add(g,color);
  const rib=(t:number):P=>{const [x,y,z]=sample(t,0);return [x,y+.008,z];};
  stem(rib(.025),rib(.44),.011,'#adc27c',.008);stem(rib(.44),rib(.78),.008,'#adc27c',.0035);
 };
 const base=()=>add(new T.CylinderGeometry(.34,.31,.11,low?8:14), '#6c4b35',g=>g.translate(0,-.025,0));
 const root=(x=0,z=0)=>{
  stem([x,.015,z],[x+.025,-.27,z+.02],.028,'#b48657',.012);
  for(let i=0;i<4;i++){const a=i*2.35,b:P=[x+.12*Math.cos(a),-.17-i*.032,z+.1*Math.sin(a)];stem([x,-.035-i*.04,z],b,.014,'#c59a6d',.006);}
 };
 const ring=(p:P,count:number,length:number,width:number,rise:number,offset=0)=>{
  for(let i=0;i<count;i++)leaf(p,offset+i*360/count,length*(1+(i%3-1)*.12),width,rise,greens[i%4]);
 };
 const finish=()=>{
  const g=mergeGeometries(parts);
  for(const p of parts)p.dispose();
  if(!g)throw new Error('Unable to assemble original plant specimen');
  g.computeBoundingBox();g.computeBoundingSphere();return g;
 };
 return {add,oval,stem,leaf,root,ring,base,finish};
}

const specimens:Record<CropId,(b:Builder)=>void>={
 tomato(b){
  b.base();b.stem([0,0,0],[.10,.97,-.04],.034);
  for(let i=0;i<3;i++){
   const x=i%2?.29:-.26,y=.28+i*.22,p:P=[x,y+.12,.06];
   b.stem([.03,y,0],p,.021);
   for(const d of [-36,15,50])b.leaf(p,(x<0?180:0)+d,.20,.105,.055,greens[(i+1)%4],.033);
  }
  for(const [x,y,z] of [[-.19,.53,.21],[.025,.62,.27],[.22,.71,.19]]){
   b.stem([.06,y+.17,0],[x,y+.09,z],.014);
   b.oval([x,y,z],[.12,.103,.115],x<0?'#c94230':x>.1?'#e76932':'#e44d36');
   for(let i=0;i<5;i++)b.leaf([x,y+.092,z],i*72,.080,.041,-.01,'#477839',.012);
  }
 },
 carrot(b){
  b.add(new T.LatheGeometry([[.005,-.59],[.04,-.51],[.101,-.34],[.143,-.16],[.15,-.015],[.10,.035],[0,.037]].map(([x,y])=>new T.Vector2(x,y)),12),'#e97a32');
  b.stem([0,-.56,0],[.045,-.70,.014],.013,'#bc6737',.003);
  for(let i=0;i<5;i++){
   const d=i*72,a=d*turn/360,x=.14*Math.cos(a),z=.14*Math.sin(a);
   const p:P=[x,.44+i%2*.06,z];
   b.stem([0,.026,0],p,.017,'#59913e');
   for(let j=0;j<3;j++){
    const t=.38+j*.24,q:P=[x*t,p[1]*t,z*t];
    b.leaf(q,d-58,.157-j*.027,.087,.085,greens[i%4],.031);
    b.leaf(q,d+61,.16-j*.025,.082,.074,greens[(i+1)%4],.035);
   }
   b.leaf(p,d,.13,.076,.10,'#78a74d',.028);
  }
 },
 tomisatoWatermelon(b){
  b.add(new T.SphereGeometry(1,40,18),'#6fa04e',g=>{g.scale(.285,.235,.254);g.translate(.11,.231,.09);});
  // Hand-authored irregular rind stripes, not a texture or a decal.
  // Surface strips have a slightly lifted radius to avoid depth flicker.
  for(let i=0;i<9;i++){
   const a=i*turn/9,positions:number[]=[];
   const at=(j:number,s:number):P=>{
    const lat=-1.52+3.04*j/14,lon=a+s*(.12+.025*Math.cos(j*2+i))+.05*Math.sin(j*.74+i);
    return [.11+.288*Math.cos(lat)*Math.cos(lon),.231+.238*Math.sin(lat),.09+.257*Math.cos(lat)*Math.sin(lon)];
   };
   for(let j=0;j<14;j++){const A=at(j,-1),B=at(j,1),C=at(j+1,-1),D=at(j+1,1);positions.push(...A,...C,...B,...B,...C,...D);}
   const strip=new T.BufferGeometry();strip.setAttribute('position',new T.Float32BufferAttribute(positions,3));strip.computeVertexNormals();b.add(strip,'#2c623b');
  }
  b.stem([.08,.455,.06],[-.09,.25,-.17],.024);
  b.stem([-.09,.25,-.17],[-.28,.1,-.17],.022);
  b.leaf([-.12,.17,-.13],205,.28,.26,.02,'#5b9258',.083);
  b.leaf([-.25,.10,-.16],157,.27,.21,.02,'#457849',.085);
 },
 potato(b){
  b.base();b.root();
  for(const [x,y,z,k] of [[-.22,-.21,.10,1],[.18,-.27,.10,.90],[.08,-.39,-.12,.76]]){
   b.stem([0,-.08,0],[x,y,z],.017,'#b38760');
   b.oval([x,y,z],[.131*k,.091*k,.102*k],'#c09353',.24);
   for(let i=0;i<3;i++)b.oval([x+(.046*i-.04)*k,y+.021*k,z+.087*k],[.014,.011,.009],'#875c3d');
  }
  b.stem([0,0,0],[-.05,.64,0],.032);
  b.ring([0,.34,0],4,.25,.14,.10,26);b.ring([-.05,.58,0],5,.21,.13,.075,0);
  for(let i=0;i<5;i++){const a=i*turn/5;b.oval([-.06+.053*Math.cos(a),.746,.053*Math.sin(a)],[.038,.022,.036],'#c4a6d8');}
  b.oval([-.06,.757,0],[.025,.019,.025],'#efc660');
 },
 pumpkin(b){
  for(let i=0;i<9;i++){const a=i*turn/9;b.oval([.09+.125*Math.cos(a),.204,.06+.117*Math.sin(a)],[.163,.193,.151],i%3===0?'#dd842e':'#e9943d');}
  b.stem([.09,.389,.06],[.038,.524,.022],.045,'#6c743b');
  b.stem([.038,.509,.022],[-.205,.24,-.12],.028);
  b.leaf([-.17,.277,-.113],212,.27,.29,.04,'#548543',.092);
  b.leaf([-.13,.32,-.08],126,.235,.253,.068,'#6b9948',.076);
 },
 sweetCorn(b){
  b.base();b.stem([0,0,0],[.025,1.15,0],.038,'#659441');
  b.leaf([0,.24,0],198,.35,.111,.14,'#3e7841',.19);
  b.leaf([0,.54,0],32,.36,.127,.19,'#629646',.19);
  b.leaf([0,.84,0],192,.29,.107,.145,'#75a34c',.154);
  b.oval([.12,.62,.055],[.094,.225,.093],'#e1aa41',-.21);
  for(let i=0;i<8;i++)for(let j=0;j<5;j++){
   const a=(j-2)*.55,y=.458+i*.045;
   b.oval([.12+(y-.62)*.19+.086*Math.sin(a),y,.052+.087*Math.cos(a)],[.024,.024,.018],i%3===0?'#f5d76a':'#f3c756',0,true);
  }
  b.leaf([.05,.45,.032],15,.17,.17,.36,'#6b9b50',.048);
  for(let i=0;i<5;i++)b.stem([.025,1.06,0],[(i-2)*.045,1.29-.035*Math.abs(i-2),Math.sin(i)*.043],.01,'#bd9654',.0035);
 },
 cabbage(b){
  b.base();
  b.ring([0,.04,0],7,.39,.32,.12,0);
  b.oval([0,.245,0],[.254,.256,.246],'#9ebc70');
  for(let i=0;i<7;i++){const a=i*turn/7;b.leaf([.08*Math.cos(a),.11,.08*Math.sin(a)],i*360/7,.176,.224,.33,greens[(i+1)%4],.038);}
  b.ring([0,.395,0],4,.15,.16,.085,30);
 },
 strawberry(b){
  b.base();
  for(let i=0;i<3;i++){
   const a=(48+i*120)*turn/360,p:P=[.165*Math.cos(a),.30+i*.052,.165*Math.sin(a)];
   b.stem([0,0,0],p,.018);
   for(const d of [-52,0,52])b.leaf(p,48+i*120+d,.17,.112,.09,greens[(i+1)%4],.058);
  }
  for(const [x,y,z] of [[-.20,.19,.18],[.21,.245,.165]]){
   b.stem([0,.18,-.01],[x,y+.107,z],.016);
   b.add(new T.LatheGeometry([[0,-.11],[.04,-.096],[.079,-.04],[.093,.032],[.067,.077],[0,.087]].map(([r,h])=>new T.Vector2(r,h)),12),'#d94848',g=>g.translate(x,y,z));
   for(let i=0;i<4;i++)for(let j=0;j<5;j++){
    const a=j*turn/5+i*.37,r=[.065,.086,.093,.075][i];
    b.oval([x+r*Math.cos(a),y-.057+i*.035,z+r*Math.sin(a)],[.010,.013,.010],'#f4cc6d',0,true);
   }
   for(let i=0;i<5;i++)b.leaf([x,y+.076,z],i*72,.08,.046,-.028,'#447843',.019);
  }
 },
 eggplant(b){
  b.base();b.stem([0,0,0],[.095,.85,0],.031,'#556948');
  b.leaf([.07,.61,0],165,.34,.22,.12,'#537d49',.09);
  b.leaf([.077,.76,0],15,.29,.19,.06,'#639555',.065);
  for(const [x,y,z] of [[-.126,.41,.13],[.15,.48,.18]]){
   b.stem([.067,y+.31,0],[x,y+.19,z],.022,'#5a6743');
   b.oval([x-.024,y-.043,z],[.123,.175,.113],'#613b77',-.22);
   b.oval([x+.014,y+.048,z],[.095,.134,.097],'#69437d',-.23);
   for(let i=0;i<5;i++)b.leaf([x,y+.165,z],i*72,.09,.065,-.082,'#547346',.022);
  }
 },
};

// One draw call per visible specimen; no texture requests or external models.
export function createPlantSpecimen(id:CropId,low:boolean){
 const b=shapes(low); specimens[id](b);
 const geometry=b.finish(), box=geometry.boundingBox!, center=box.getCenter(new T.Vector3()), size=box.getSize(new T.Vector3());
 geometry.translate(-center.x,-box.min.y,-center.z);
 const scale=Math.min(.76/Math.max(size.x,size.z),.89/size.y);
 geometry.scale(scale,scale,scale);
 geometry.computeBoundingBox();geometry.computeBoundingSphere();
 return geometry;
}
