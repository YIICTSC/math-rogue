// Original educational models, not reproductions of museum specimens.
// Shape references (no images copied): NPS Fossil Graptolites; Indiana University
// Paleontology Collection Corals; UT Austin Bureau of Economic Geology GB0002D p.35;
// Tanai, Revisions of Tertiary Acer from East Asia; Fossil Insects of Denmark
// doi:10.3390/biology11030395; Atlas of Ordovician Life, Diplichnites.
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
  const material=new T.MeshStandardMaterial({color,roughness:.83});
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
 'fossil-graptolite':({rock,oval,rod})=>{
  rock(.81,.63,'#748889');
  for(const side of [-1,1]){
   const pts=Array.from({length:7},(_,i)=>vec(side*(i*.050),.085,-.185+i*.055+i*i*.0015));
   for(let i=1;i<pts.length;i++){
    const p=pts[i],tip=p.clone().add(vec(side*(.036-.002*i),.002,-.030));
    rod(pts[i-1],p,.017,.015,'#333e42');
    rod(p,tip,.013,.006,'#333e42');
    oval(p.x,p.y+.006,p.z,.025,.007,.020,'#465658');
   }
  }
 },
 'fossil-scaphopod':({rock,mesh})=>{
  rock(.78,.54,stone);
  const n=18;
  const row=(t,inside=false)=>Array.from({length:n+1},(_,i)=>{
   const a=tau*i/n,r=(.049+.050*t)*(inside?.72:1);
   return [-.27+.54*t,.16+.060*t*t+r*Math.cos(a),-.055+.168*(t-.48)**2+r*Math.sin(a)];
  });
  const rows=Array.from({length:12},(_,i)=>row(i/11));
  strip(mesh,rows.map(r=>r.slice().reverse()),cream);
  strip(mesh,Array.from({length:12},(_,i)=>row(i/11,true)),'#957456');
  strip(mesh,[row(0),row(0,true)],relief);
  strip(mesh,[row(1,true),row(1)],relief);
 },
 'fossil-horn-coral':({rock,mesh,rod,oval})=>{
  rock(.62,.57,shale);
  const n=24;
  const row=(t,r=1,y=t)=>Array.from({length:n+1},(_,i)=>{
   const a=i*tau/n,extent=(.043+.171*t)*r*(1+.036*Math.cos(a*8));
   return [-.12+.16*t*t+extent*Math.cos(a),.082+.345*y,.065*(1-t)+extent*Math.sin(a)];
  });
  strip(mesh,Array.from({length:12},(_,i)=>row(i/11,i%2?.96:1)),'#b5876f');
  strip(mesh,[row(1),row(1,.87),row(1,.59,.87),row(1,.29,.79),row(1,.06,.76)],'#d7b28c');
  oval(.04,.344,0,.018,.008,.018,'#d7b28c');
  for(let i=0;i<16;i++){
   const a=tau*i/16;
   rod(vec(.04+.065*Math.cos(a),.369,.065*Math.sin(a)),vec(.04+.174*Math.cos(a),.417,.174*Math.sin(a)),.006,.009,cream);
  }
 },
 'fossil-maple-samara':({rock,oval,mesh,rod})=>{
  rock(.82,.65,'#a99a77');
  oval(-.194,.103,.059,.101,.032,.074,'#795c41',-.47);
  const edges=[
   [-.165,.056,.043,.087],[-.096,.035,.055,.101],[-.024,.001,.070,.107],
   [.054,-.037,.078,.107],[.139,-.096,.079,.104],[.207,-.140,.060,.098],[.244,-.159,.017,.083],
  ];
  const rows=edges.map(([x,z,r,y])=>[[x,y-.012,z-r],[x,y+.013,z],[x,y-.013,z+r]]);
  strip(mesh,rows.map(r=>r.slice().reverse()),'#a57648');
  for(let i=1;i<rows.length;i++){
   rod(vec(...rows[i-1][1]),vec(...rows[i][1]),.011,.009,'#845d3d');
   if(i>=2)rod(vec(...rows[i-1][1]),vec(...rows[i][2]),.005,.003,'#845d3d');
  }
 },
 'fossil-beetle-elytra':({rock,oval,rod})=>{
  rock(.81,.73,'#a38b71');
  for(const d of [-1,1]){
   const x=d*.09,z=d*.025;
   oval(x,.102,z,.079,.031,.232,'#604a40',d*.10);
   for(let i=-2;i<=2;i++)for(let j=0;j<3;j++){
    const dx=i*.018,l=.182*Math.sqrt(1-(dx/.064)**2),a=-l+j*(2*l/3),b=a+(2*l/3);
    rod(vec(x+dx+d*a*.08,.132-Math.abs(dx)*.28,z+a),vec(x+dx+d*b*.08,.132-Math.abs(dx)*.28,z+b),.005,.004,'#927358');
   }
  }
 },
 'fossil-arthropod-trackway':({add,oval})=>{
  add(new T.BoxGeometry(.84,.083,.45),'#b29576',0,.0415,0);
  for(const d of [-1,1])for(let i=0;i<8;i++){
   const x=-.306+i*.086+d*.014,z=d*.13+.019*Math.sin(i*.58);
   // Print color sits nearly on the bedding plane, not above it as a body part.
   oval(x,.084,z,.027,.007,.017,'#775b48',d*.67);
  }
  for(let i=0;i<3;i++)add(new T.BoxGeometry(.81-i*.009,.009,.012),'#96785d',0,.021+i*.017,.223);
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
