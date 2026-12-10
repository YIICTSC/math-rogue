// Six original stylized educational GLBs, not accession replicas.
// Morphology cues: Smithsonian Ocean/Deep Time, U.S. National Park Service
// plant fossils and amber, Florida Museum Vertebrate Fossils glossary.
import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const assetFolder='public/models/gakuro-island/fossils';
const tau=Math.PI*2;
class ExportFileReader {
 readAsArrayBuffer(blob){
  blob.arrayBuffer().then(result=>{this.result=result;this.onloadend?.();});
 }
 readAsDataURL(blob){
  blob.arrayBuffer().then(result=>{this.result='data:'+blob.type+';base64,'+Buffer.from(result).toString('base64');this.onloadend?.();});
 }
}
globalThis.FileReader??=ExportFileReader;

const sediment='#a58e71', shale='#647877', relief='#c19672', stone='#7d6357', cream='#eed5a7', trace='#604a40';
const vec=(x,y,z)=>new T.Vector3(x,y,z);
function buildModel(id,author){
 const mats=new Map();
 function add(g,c,x,y,z,quaternion){
  if(quaternion)g.applyQuaternion(quaternion);
  g.translate(x,y,z);
  const list=mats.get(c)??[];mats.set(c,list);
  const raw=g.index?g.toNonIndexed():g;
  if(raw!==g)g.dispose();
  raw.deleteAttribute('uv');list.push(raw);
 }
 const rock=(x,z,c=sediment)=>add(new T.CylinderGeometry(.48,.43,.078,11).scale(x/.96,1,z/.96),c,0,.039,0);
 const oval=(x,y,z,a,b,c,paint,yaw=0)=>add(new T.SphereGeometry(1,9,6).scale(a,b,c),paint,x,y,z,new T.Quaternion().setFromAxisAngle(vec(0,1,0),yaw));
 const box=(x,y,z,a,b,c,paint,yaw=0)=>add(new T.BoxGeometry(a,b,c),paint,x,y,z,new T.Quaternion().setFromAxisAngle(vec(0,1,0),yaw));
 const rod=(a,b,r,p,color)=>{
  const diff=b.clone().sub(a),c=a.clone().lerp(b,.5);
  add(new T.CylinderGeometry(p,r,diff.length(),7),color,c.x,c.y,c.z,new T.Quaternion().setFromUnitVectors(vec(0,1,0),diff.normalize()));
 };
 function mesh(vertices,faces,c){
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3));
  g.setIndex(faces.flat());g.computeVertexNormals();add(g,c,0,0,0);
 }
 author({add,rock,oval,box,rod,mesh});
 const root=new T.Group();root.name=id;
 for(const [color,parts] of mats){
  const joined=mergeGeometries(parts),g=mergeVertices(joined,1e-5);joined.dispose();
  // Three's sRGB conversion uses a power function; V8 builds may round its
  // last bit differently. Fix only the linear display color before GLB JSON
  // serialization, leaving every mesh attribute and node transform untouched.
  const resin=color==='#d98834';
  const material=new T.MeshStandardMaterial({color,roughness:resin ? .29 : .83,...resin?{transparent:true,opacity:.44,depthWrite:false,side:T.DoubleSide}:{}});
  const {r,g:green,b}=material.color;
  const round=v=>Math.round(v*1e9)/1e9;
  material.color.setRGB(round(r),round(green),round(b));
  const m=new T.Mesh(g,material);
  m.name='Mineral '+color.slice(1);
  root.add(m);parts.forEach(x=>x.dispose());
 }
 root.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(root,true);
 const c=b.getCenter(vec(0,0,0));
 for(const child of root.children)child.position.set(-c.x,-b.min.y,-c.z);
 return root;
}
function strip(mesh,rows,c){
 const faces=[],cols=rows[0].length;
 for(let j=1;j<rows.length;j++)for(let i=0;i<cols-1;i++){
  const a=(j-1)*cols+i,b=j*cols+i;
  faces.push([a,b,a+1],[a+1,b,b+1]);
 }
 mesh(rows.flat(),faces,c);
}
const shapes={
 'fossil-brittle-star':({rock,oval,rod})=>{
  rock(.81,.70,shale);
  oval(0,.101,0,.087,.021,.076,stone);
  for(let arm=0;arm<5;arm++){
   const a=arm*tau/5+.28;
   const path=Array.from({length:8},(_,i)=>{
    const t=i/7,b=a+Math.sin(t*2.3+arm*.85)*t*.46;
    const l=.063+t*(.237+.012*Math.sin(arm));
    return vec(l*Math.cos(b),.084+.013*(1-t),l*Math.sin(b));
   });
   for(let i=1;i<path.length;i++){
    rod(path[i-1],path[i],.022-i*.0019,.021-i*.0018,relief);
    const p=path[i];if(i%2===1)oval(p.x,p.y+.005,p.z,.017-i*.0013,.011-i*.00055,.017-i*.0013,cream);
   }
  }
  for(let i=0;i<5;i++){const a=i*tau/5+.28;oval(.040*Math.cos(a),.119,.040*Math.sin(a),.026,.009,.020,relief);}
 },
 'fossil-fish-otolith':({rock,mesh,rod})=>{
  rock(.72,.55,stone);
  const sect=28;
  const edge=(a,t,y)=>[t*Math.cos(a)*(.259+.027*Math.cos(3*a)),y+.015*Math.cos(a),t*Math.sin(a)*(.144+.024*Math.sin(4*a))];
  const row=(t,y)=>Array.from({length:sect+1},(_,i)=>edge(i*tau/sect,t,y));
  strip(mesh,[row(1,.091),row(.98,.133),row(.8,.182),row(.45,.205),row(0,.201)],cream);
  // Deep orange-brown central groove, not the growth rings of a cut section.
  const groove=[[-.205,.168,-.008],[-.117,.198,-.028],[-.036,.208,-.024],[.027,.208,.005],[.114,.197,.018],[.19,.169,.012]];
  for(let i=1;i<groove.length;i++)rod(vec(...groove[i-1]),vec(...groove[i]),.014-i*.001,.013-i*.001,trace);
 },
 'fossil-foraminifer':({rock,oval,rod})=>{
  rock(.64,.60,shale);
  const chambers=[[-.13,.181,-.027,.103],[.023,.178,-.117,.126],[.155,.205,.029,.147],[.015,.238,.115,.136],[-.067,.274,.032,.105]];
  for(const [i,[x,y,z,r]] of chambers.entries()){
   oval(x,y,z,r,r*.93,r*.92,i%2?'#cbb89d':'#eddbc2');
   for(let j=0;j<4;j++){
    const a=j*tau/4+i*.3,k=r*.74;
    oval(x+k*Math.cos(a),y+r*.63,z+k*Math.sin(a),.012,.006,.012,relief);
   }
  }
  // The last chamber's small aperture is highlighted for close inspection.
  rod(vec(.017,.228,.233),vec(.02,.229,.244),.041,.037,relief);
  oval(.021,.229,.245,.027,.022,.010,trace);
 },
 'fossil-horsetail-node':({rock,rod,oval})=>{
  rock(.63,.81,shale);
  const a=vec(-.052,.098,-.335),b=vec(.052,.116,.329);
  rod(a,b,.082,.057,stone);
  for(let j=0;j<5;j++){
   const t=.12+j*.17,p=a.clone().lerp(b,t);
   oval(p.x,p.y,p.z,.097-t*.029,.029,.029,'#aa9c71',-.16);
   for(let r=-3;r<=3;r++){
    const k=r*.021*(1-t*.3),x=p.x+k,z=p.z;
    rod(vec(x,.127,z),vec(x+k*.6,.131+(1-Math.abs(r)/3)*.013,z+.082),.005,.004,cream);
   }
   for(const sign of [-1,1])rod(vec(p.x+sign*.059,.102,p.z),vec(p.x+sign*(.195+j*.004),.09,p.z+.084),.010,.004,'#b4a374');
  }
 },
 'fossil-ant-amber':({rock,add,oval,rod})=>{
  rock(.67,.63,stone);
  const gem=new T.IcosahedronGeometry(1,1);
  const p=gem.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);p.setXYZ(i,x*.249+.047*y,y*.144,z*.177+.041*x);}
  gem.computeVertexNormals();add(gem,'#d98834',0,.229,0);
  const ant='#4d352d';
  oval(-.092,.244,-.027,.061,.041,.047,ant);
  oval(.003,.247,.006,.038,.028,.032,ant);
  oval(.073,.249,.039,.039,.032,.034,ant);
  rod(vec(-.046,.242,-.014),vec(-.022,.242,-.006),.012,.010,ant);
  for(const s of [-1,1]){
   for(let i=0;i<3;i++){
    const x=-.015+i*.024,a=vec(x,.246,.006),c=vec(x+.021*(i-1),.255,.006+s*.071);
    rod(a,c,.007,.005,ant);rod(c,vec(x+.054*(i-1),.233,.006+s*.093),.005,.003,ant);
   }
   rod(vec(.097,.251,.042+s*.011),vec(.141,.263,.042+s*.044),.006,.004,ant);
   rod(vec(.141,.263,.042+s*.044),vec(.162,.252,.042+s*.055),.004,.002,ant);
  }
 },
 'fossil-osteoderm':({rock,mesh,rod,oval})=>{
  rock(.78,.64,shale);
  const contour=[[-.321,-.11],[-.238,-.206],[.146,-.221],[.294,-.13],[.333,.039],[.221,.186],[-.163,.224],[-.306,.129]];
  const n=contour.length;
  const v=[...contour.map(([x,z])=>[x,.067,z]),...contour.map(([x,z],i)=>[x*.90,.14+.018*Math.cos(i),z*.90]),
   [-.182,.218,0],[.04,.296,-.015],[.210,.22,-.009]];
  const fs=Array.from({length:n},(_,i)=>{const j=(i+1)%n;return [[i,n+i,j],[j,n+i,n+j]];}).flat();
  fs.push([8,16,9],[9,16,17],[9,17,10],[10,17,18],[10,18,11],[11,18,12],[12,18,13],[13,18,17],[13,17,14],[14,17,16],[14,16,15],[15,16,8]);
  mesh(v,fs,relief);
  rod(vec(...v[16]),vec(...v[17]),.018,.019,cream);rod(vec(...v[17]),vec(...v[18]),.019,.016,cream);
  for(let i=0;i<n;i++){
   const near=v[n+i],peak=v[16+Math.min(2,Math.floor((near[0]+.3)/.2))];
   for(let k=1;k<=2;k++){
    const [x,y,z]=vec(...near).lerp(vec(...peak),k*.25).toArray();
    oval(x,y+.008,z,.018,.006,.013,stone);
   }
  }
 },
};
const verify=process.argv.includes('--check-assets');
const {readFile}=await import('node:fs/promises');
if(!verify)await mkdir(assetFolder,{recursive:true});
const exporter=new GLTFExporter(),sha=b=>createHash('sha256').update(b).digest('hex');
for(const [id,author] of Object.entries(shapes)){
 const bytes=Buffer.from(await exporter.parseAsync(buildModel(id,author),{binary:true,onlyVisible:true}));
 const path=assetFolder+'/'+id+'.glb';
 if(verify){
  const previous=await readFile(path);
  if(!previous.equals(bytes))throw Error(path+' differs from the original deterministic asset');
  console.log(id,bytes.length,sha(bytes));
 }else await writeFile(path,bytes);
}
