// Shape references: Smithsonian Q?rius (Orthoceras and brachiopod symmetry),
// Royal Ontario Museum (radiodont appendages and flaps), National Park Service
// (cone scales and trace burrows), Florida Museum (ray tooth plates).
// All six models below are original stylized reconstructions, not replicas of
// a museum accession or a claim about a species, age, or findspot.
import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {deflateSync} from 'node:zlib';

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
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.83}));
  m.name='Mineral '+color.slice(1);
  root.add(m);parts.forEach(x=>x.dispose());
 }
 root.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(root,true);
 const c=b.getCenter(vec(0,0,0));
 for(const child of root.children)child.position.set(-c.x,-b.min.y,-c.z);
 return root;
}
const shapes={
 'fossil-straight-nautiloid':({rock,rod,box,mesh})=>{
  rock(.83,.40,shale);
  const radii=t=>.036+.123*t;
  const sectors=13,slices=14,verts=[],faces=[];
  for(let j=0;j<=slices;j++)for(let i=0;i<=sectors;i++){
   const t=j/slices,a=Math.PI*i/sectors,r=radii(t);
   verts.push([-.365+t*.72,.132-r*Math.sin(a)*.61,r*Math.cos(a)]);
  }
  for(let j=0;j<slices;j++)for(let i=0;i<sectors;i++){
   const n=j*(sectors+1)+i;faces.push([n,n+sectors+1,n+1],[n+1,n+sectors+1,n+sectors+2]);
  }
  mesh(verts,faces,relief);
  box(-.006,.075,0,.72,.044,.038,trace);
  for(let j=1;j<8;j++){
   const t=j/8,x=-.365+t*.72,r=radii(t);
   box(x,.113,0,.019,.042,r*1.93,cream);
  }
  rod(vec(-.337,.13,0),vec(.34,.13,0),.011,.011,stone);
 },
 'fossil-brachiopod':({rock,mesh,rod,oval})=>{
  rock(.71,.56,sediment);
  const N=24,verts=[],faces=[];
  function shell(t,a){
   const c=Math.cos(a),u=Math.sin(a);
   return [t*u*.243,.082+.136*Math.sin(t*Math.PI)*c,-.15+t*.353*(.38+.62*c)];
  }
  for(let j=0;j<=10;j++)for(let i=0;i<=N;i++)verts.push(shell(.01+j*.099,(i/N-.5)*Math.PI));
  for(let j=0;j<10;j++)for(let i=0;i<N;i++){
   const n=j*(N+1)+i;faces.push([n,n+N+1,n+1],[n+1,n+N+1,n+N+2]);
  }
  mesh(verts,faces,relief);
  for(let i=-7;i<=7;i++){
   const a=i*Math.PI/17;
   const path=[.21,.44,.67,.89,1].map(t=>{const [x,y,z]=shell(t,a);return vec(x,y+.007,z);});
   for(let j=1;j<path.length;j++)rod(path[j-1],path[j],.006,.005,cream);
  }
  oval(0,.112,-.15,.037,.035,.037,stone);
 },
 'fossil-radiodont':({rock,oval,rod})=>{
  rock(.84,.61,shale);
  oval(-.218,.089,0,.102,.025,.115,relief);
  for(let i=0;i<8;i++){
   const x=-.127+i*.052,w=.069-i*.0035;
   oval(x,.094,0,.047,.019,w,relief);
   for(const sign of [-1,1])oval(x+.018,.085,sign*(w+.049),.073,.011,.077-i*.004,cream,sign*-.63);
  }
  for(const s of [-1,1]){
   oval(-.259,.112,s*.082,.028,.020,.025,trace);
   const p=[vec(-.223,.105,s*.057),vec(-.321,.109,s*.125),vec(-.373,.103,s*.090),vec(-.385,.099,s*.026)];
   for(let i=1;i<p.length;i++)rod(p[i-1],p[i],.022-i*.004,.020-i*.004,relief);
   rod(vec(-.348,.108,s*.111),vec(-.35,.107,s*.064),.007,.004,cream);
  }
 },
 'fossil-cone-imprint':({rock,oval,mesh,rod})=>{
  rock(.64,.67,shale);
  oval(0,.09,.012,.174,.017,.268,trace);
  const diamond=(x,z,r,t,k)=>{
   mesh([[x-r,.089,z],[x,.10,z-t],[x+r,.091,z],[x,.122,z+t],[x,.138,z]],[[0,4,1],[1,4,2],[2,4,3],[3,4,0]],k);
  };
  for(let j=0;j<6;j++){
   const r=.024+.024*Math.sin((j+1)*Math.PI/8);
   for(let k=-1;k<=1;k++)diamond(k*r*1.8+(j%2?.013:-.013),-.199+j*.083,r,.043,j%2?cream:relief);
  }
  rod(vec(-.016,.089,.239),vec(-.027,.084,.292),.021,.009,relief);
 },
 'fossil-burrow-cast':({rock,rod,oval})=>{
  rock(.79,.60,sediment);
  const paths=[
   [[-.31,.095,.201],[-.176,.104,.121],[-.06,.124,.012],[.053,.182,-.057],[.20,.291,-.114]],
   [[-.06,.124,.012],[.034,.145,.078],[.163,.195,.142],[.28,.236,.19]],
   [[-.176,.104,.121],[-.20,.121,-.018],[-.255,.186,-.173]],
  ];
  for(const p of paths){
   for(let i=1;i<p.length;i++)rod(vec(...p[i-1]),vec(...p[i]),.059-i*.005,.055-i*.005,relief);
   for(const [x,y,z] of p.slice(1,-1))oval(x,y,z,.044,.046,.044,relief);
  }
  for(const p of paths){
   const [x,y,z]=p.at(-1);oval(x,y+.003,z,.028,.029,.029,trace);
  }
 },
 'fossil-ray-tooth-plate':({rock,oval,mesh})=>{
  rock(.73,.54,shale);
  oval(0,.092,0,.281,.043,.177,trace);
  for(let row=0;row<5;row++)for(let col=-2;col<=2;col++){
   const x=col*.099+(row%2?.025:0),z=(row-2)*.059;
   if(Math.abs(x)>.247)continue;
   const r=col===0?.057:.051;
   const uv=[[-r*.52,-.026],[r*.56,-.026],[r,0],[r*.51,.026],[-r*.56,.026],[-r,0]];
   const verts=[...uv.map(([a,b])=>[x+a,.105,z+b]),...uv.map(([a,b])=>[x+a*.87,.147-.008*Math.abs(col),z+b*.83])];
   const fs=[];for(let j=0;j<6;j++){const k=(j+1)%6;fs.push([j,k,j+6],[k,k+6,j+6]);}
   fs.push([6,8,7],[6,9,8],[6,10,9],[6,11,10]);
   mesh(verts,fs,col===0?cream:relief);
  }
 },
};
const hash=buffer=>createHash('sha1').update('blob '+buffer.length+String.fromCharCode(0)).update(buffer).digest('hex');
const alphabet='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+-;<=>?@^_`{|}~';
function literal(buffer){
 const packed=deflateSync(buffer);const out=['literal '+buffer.length];
 for(let i=0;i<packed.length;i+=52){
  const bytes=packed.subarray(i,i+52);let line=String.fromCharCode(bytes.length<=26?64+bytes.length:70+bytes.length);
  for(let j=0;j<bytes.length;j+=4){
   let n=0;
   for(let k=0;k<4;k++)n=n*256+(bytes[j+k]??0);
   let chunk='';for(let k=0;k<5;k++){chunk=alphabet[n%85]+chunk;n=Math.floor(n/85);}line+=chunk;
  }
  out.push(line);
 }
 return out.join('\n')+'\n\n';
}
const patch=process.argv.includes('--git-patch'),check=process.argv.includes('--check-assets');
const exporter=new GLTFExporter();
if(!patch&&!check)await mkdir(assetFolder,{recursive:true});
for(const [id,author] of Object.entries(shapes)){
 const scene=buildModel(id,author);
 const bytes=Buffer.from(await exporter.parseAsync(scene,{binary:true,onlyVisible:true}));
 const rel=assetFolder+'/'+id+'.glb';
 if(patch)process.stdout.write('diff --git a/'+rel+' b/'+rel+'\nnew file mode 100644\nindex '+'0'.repeat(40)+'..'+hash(bytes)+'\nGIT binary patch\n'+literal(bytes)+literal(Buffer.alloc(0)));
 else if(check)console.log(id,bytes.length,hash(bytes));
 else await writeFile(rel,bytes);
}
