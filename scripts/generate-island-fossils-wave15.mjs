// Six original teaching models, not scanned or traced accessions. References:
// NPS Mosasaur Jaw; Okuno Fine Structure of Fossil Diatoms; Tribodus limae
// dermal denticles, doi:10.1080/02724634.2016.1179200; Smithsonian fossil ground
// sloth claw and Paleocene legume pods; NHMU Archaeopteryx furcula.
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
 const oval=(x,y,z,a,b,c,paint,yaw=0,segments=9,rings=6)=>add(new T.SphereGeometry(1,segments,rings).scale(a,b,c),paint,x,y,z,new T.Quaternion().setFromAxisAngle(vec(0,1,0),yaw));
 const box=(x,y,z,a,b,c,paint,yaw=0)=>add(new T.BoxGeometry(a,b,c),paint,x,y,z,new T.Quaternion().setFromAxisAngle(vec(0,1,0),yaw));
 const rod=(a,b,r,p,color,sides=7)=>{
  const diff=b.clone().sub(a),c=a.clone().lerp(b,.5);
  add(new T.CylinderGeometry(p,r,diff.length(),sides),color,c.x,c.y,c.z,new T.Quaternion().setFromUnitVectors(vec(0,1,0),diff.normalize()));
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
 'fossil-mosasaur-jaw':({rock,rod,oval,mesh})=>{
  rock(.86,.64,'#8b8176');
  const jaw=[[-.334,.112,.016],[-.237,.123,.056],[-.122,.13,.069],[.011,.127,.044],[.114,.122,.011],[.241,.111,-.057],[.335,.107,-.086]];
  for(let i=1;i<jaw.length;i++){
   const a=vec(...jaw[i-1]),b=vec(...jaw[i]),r=.052-.0032*i;
   rod(a,b,r,r*.96,i<5?'#9b795e':'#876754',7);
   if(i<4)oval(b.x,b.y,b.z,r*.90,r*.94,r,'#a58164',0,7,4);
  }
  // Taper and rake the individual tooth crowns; the missing socket is left unfilled.
  for(const [i,x] of [-.273,-.210,-.142,-.079,.037,.101,.163].entries()){
   const t=(x+.28)/.46,z=.055-.074*t*t,y=.161-.015*t,w=.020-.005*t,h=.066-.019*t;
   const v=[[x-w,y,z-w],[x+w,y,z-w],[x+w*.7,y,z+w],[x-w*.83,y,z+w],[x+.015,y+h,z-.008],[x+.004,y+h*.55,z+.006]];
   mesh(v,[[0,4,1],[1,4,2],[2,4,5],[2,5,3],[3,5,4],[3,4,0],[0,1,2],[0,2,3]],i%2?'#d2b78f':'#e3c9a2');
  }
  oval(-.024,.170,.038,.023,.006,.023,'#625246',0,7,4);
  oval(.301,.107,-.092,.052,.037,.044,'#a7876c',.30,7,4);
 },
 'fossil-centric-diatom':({rock,rod,oval,mesh})=>{
  rock(.68,.60,'#61716f');
  const n=18,point=(r,y,i)=>vec(r*Math.cos(i*tau/n),y,r*Math.sin(i*tau/n));
  const ring=(r,y)=>Array.from({length:n+1},(_,i)=>point(r,y,i).toArray());
  strip(mesh,[ring(.222,.097),ring(.216,.161)],'#a6a584');
  strip(mesh,[ring(.216,.161),ring(.172,.167)],'#d7cba3');
  for(let i=0;i<n;i++){
   for(const r of [.071,.122,.170]){
    const p=point(r,.169,i),q=point(r,.169,i+1);rod(p,q,.006,.006,'#c7b992',4);
    rod(p,point(r-.047,.168,i),.007,.006,i%2?'#a89f80':'#d4c6a3',5);
   }
  }
  oval(0,.168,0,.032,.009,.032,'#b4ab87',0,7,4);
 },
 'fossil-shark-denticles':({rock,mesh,rod})=>{
  rock(.77,.58,'#7f6c66');
  for(let row=0;row<3;row++)for(let col=0;col<4;col++){
   const x=-.222+.135*col+(row%2?.030:0),z=-.147+.139*row+(col%2?.012:0),y=.091+(row+col)%3*.008;
   const v=[[x-.050,y,z-.038],[x+.048,y,z-.033],[x+.053,y,z+.025],[x+.014,y,z+.061],[x-.039,y,z+.034],
    [x-.023,y+.042,z-.020],[x+.024,y+.048,z-.017],[x+.006,y+.040,z+.044]];
   mesh(v,[[0,5,1],[1,5,6],[1,6,2],[2,6,7],[2,7,3],[3,7,4],[4,7,5],[4,5,0],[5,7,6]],(row+col)%2?'#d9b994':'#c7a17d');
   for(const k of [-1,0,1])rod(vec(x+k*.015,y+.044,z-.026),vec(x+k*.009,y+.035,z+.040),.0045,.0035,'#a48066',4);
  }
 },
 'fossil-legume-pod':({rock,mesh,oval,rod})=>{
  rock(.82,.66,'#947e69');
  const outline=Array.from({length:15},(_,i)=>{
   const t=i/14,x=-.281+.555*t,z=.038*Math.sin(t*4.7),w=.011+.103*(Math.sin(t*Math.PI)**.69)*(.87+.13*Math.cos(i*2.7));
   return [[x,.085,z-w],[x,.111,z],[x,.087,z+w]];
  });
  strip(mesh,outline.map(r=>r.slice().reverse()),'#b28b5d');
  for(let i=1;i<outline.length;i++)for(const c of [0,2])rod(vec(...outline[i-1][c]),vec(...outline[i][c]),.006,.005,'#7d6049',4);
  for(const i of [3,6,9,12]){
   const [x,y,z]=outline[i][1],r=(i===3||i===12)?.033:.046;
   oval(x,.109,z,r,.016,r*.72,'#876044',-.22);
   oval(x-.003,.119,z,r*.73,.015,r*.49,'#cfaa77',-.22);
  }
  rod(vec(-.277,.09,-.006),vec(-.338,.084,-.044),.013,.006,'#977353',6);
 },
 'fossil-sloth-claw':({rock,mesh,rod,oval})=>{
  rock(.75,.61,'#7b7166');
  const arch=[[-.242,.128,-.112,.093],[-.159,.188,-.103,.081],[-.072,.212,-.069,.066],[.024,.211,-.015,.053],[.102,.174,.052,.039],[.167,.126,.106,.024],[.195,.082,.152,.007]];
  const rows=arch.map(([x,y,z,r])=>Array.from({length:13},(_,i)=>{
   const a=tau*i/12;return [x,y+r*.70*Math.cos(a),z+r*Math.sin(a)];
  }).reverse());
  strip(mesh,rows,'#d7b58d');
  oval(-.243,.133,-.114,.051,.083,.094,'#ae8f71',.15,9,5);
  for(let i=1;i<arch.length;i++){
   const [x,y,z,r]=arch[i-1],[X,Y,Z,R]=arch[i];
   rod(vec(x,y+.020,z+r*.86),vec(X,Y+.014,Z+R*.88),.009-i*.001,.008-i*.001,'#b08b6c',5);
  }
 },
 'fossil-bird-furcula':({rock,oval,rod})=>{
  rock(.74,.66,'#767d78');
  for(const d of [-1,1]){
   const path=[[0,.119,.158],[d*.072,.128,.096],[d*.129,.123,.027],[d*.181,.118,-.060],[d*.217,.111,-.148],[d*.241,.106,-.215]];
   for(let i=1;i<path.length;i++){
    const width=.029-i*.003;rod(vec(...path[i-1]),vec(...path[i]),width,width*.96,'#dac19b',7);
    const [x,y,z]=path[i];oval(x,y,z,width,width*.87,width,'#d4bb97',0,7,4);
   }
  }
  oval(0,.121,.161,.040,.037,.044,'#b99776');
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
