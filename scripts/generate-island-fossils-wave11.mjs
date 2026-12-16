// New original models, not casts or traced accessions. Morphology cues:
// Hyoliths (Nature 541:394, doi:10.1038/nature20804), Natural History Museum
// fossil Ventriculites, Ohio Geological Survey's Dunkleosteus head shield,
// University of Cardiff Cooksonia descriptions, AMNH Unearthing Pterosaurs,
// and Smithsonian's Illustrated Guide to Latest Cretaceous Vertebrates.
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
 'fossil-hyolith':({rock,oval,rod,mesh})=>{
  rock(.78,.61,'#887869');
  const rows=Array.from({length:10},(_,i)=>{
   const t=i/9,r=.015+t*.117;
   return Array.from({length:17},(_,j)=>{
    const a=j*tau/16;
    return [-.265+t*.453,.126+.021*t+(.043+r*.54)*Math.cos(a),r*Math.sin(a)*(1+.12*Math.cos(3*a))];
   }).reverse();
  });
  strip(mesh,rows,'#b49171');
  // Dark face around the preserved oval operculum.
  mesh([[.19,.138,0],[.183,.208,0],[.183,.142,-.124],[.183,.099,0],[.183,.142,.124]],[[0,1,2],[0,2,3],[0,3,4],[0,4,1]],'#675142');
  oval(.204,.141,0,.035,.077,.113,'#d8b98f');
  for(const side of [-1,1]){
   const path=[[.166,.100,side*.083],[.224,.096,side*.132],[.196,.09,side*.206],[.131,.084,side*.256],[.071,.084,side*.267]];
   for(let i=1;i<path.length;i++)rod(vec(...path[i-1]),vec(...path[i]),.018-i*.0028,.016-i*.0028,'#d4a77d');
  }
 },
 'fossil-glass-sponge':({rock,oval,rod,mesh})=>{
  rock(.63,.57,'#716a63');
  const point=(t,i)=>{const a=tau*i/12,r=.082+t*.123;return vec(r*Math.cos(a),.086+t*.27,r*Math.sin(a));};
  // The solid dark mold sits inside a separated mineralized reticulum.
  strip(mesh,Array.from({length:7},(_,i)=>Array.from({length:13},(_,j)=>{
   const v=point(i/6,j);v.x*=.86;v.z*=.86;return v.toArray();
  })),'#776451');
  for(let j=0;j<12;j++)for(let i=0;i<6;i++){
   const a=point(i/6,j),b=point((i+1)/6,j+(i%2?0:1));
   const c=point(i/6,j+1),d=point((i+1)/6,j+1);
   rod(a,b,.0075,.008,'#c8a879',4);if(i%2)rod(c,d,.007,.0065,'#b69a6f',4);
   if(i%2===0||i===5)rod(a,c,.0065,.007,'#cfbb98',4);
  }
  const v=vec(0,.357,0);
  const ring=Array.from({length:12},(_,i)=>point(1,i));
  for(let i=0;i<ring.length;i++)rod(ring[i],ring[(i+1)%12],.014,.014,'#d3b68b',5);
  oval(v.x,.315,v.z,.145,.013,.145,'#665951');
 },
 'fossil-placoderm-shield':({rock,mesh,rod,oval})=>{
  rock(.80,.64,'#80736c');
  const v=[[-.284,.102,-.234],[-.275,.105,.142],[-.174,.104,.245],[.172,.104,.245],[.280,.105,.132],[.289,.108,-.234],
    [-.221,.203,-.183],[-.218,.212,.105],[-.126,.222,.173],[.126,.222,.173],[.218,.212,.105],[.220,.203,-.183],
    [-.112,.245,-.112],[.106,.247,-.112],[0,.276,.115],[0,.224,-.202]];
  mesh(v,[[6,7,12],[7,8,12],[8,14,12],[8,9,14],[9,10,13],[9,13,14],[10,11,13],[6,12,15],[6,15,11],[11,15,13],[15,12,13],[12,14,13]],'#bf9b7f');
  for(let i=0;i<6;i++){
   const j=i+1<6?i+1:0;
   mesh([v[i],v[j],v[j+6],v[i+6]],[[0,1,2],[0,2,3]],'#967862');
  }
  for(const [a,b] of [[6,12],[12,14],[14,13],[13,11],[12,15],[15,13],[8,14],[9,14]])rod(vec(...v[a]).add(vec(0,.006,0)),vec(...v[b]).add(vec(0,.006,0)),.010,.008,'#77584b');
  for(const d of [-1,1])oval(d*.203,.203,.153,.047,.027,.037,'#655450',d*.18);
 },
 'fossil-cooksonia':({rock,oval,rod})=>{
  rock(.76,.66,'#89938a');
  const p=[[-.045,.092,.253],[-.054,.103,.109],[-.132,.111,.032],[-.222,.118,-.032],[-.170,.119,-.126],[-.059,.115,-.051],
    [.052,.105,.016],[.049,.112,-.126],[.133,.116,-.188],[.203,.117,-.059],[.246,.105,.004]];
  for(const [a,b] of [[0,1],[1,2],[2,3],[2,4],[1,5],[1,6],[6,7],[7,8],[6,9],[9,10]])
   rod(vec(...p[a]),vec(...p[b]),a===0?.019:.012,b===1?.016:.008,'#504c3b');
  for(const i of [3,4,5,8,10]){
   const [x,y,z]=p[i];
   oval(x,y+.009,z-.017,.035,.014,.022,'#8b714b');
   oval(x,y+.016,z-.018,.028,.007,.015,'#624a35');
  }
 },
 'fossil-turtle-shell-seam':({rock,mesh,rod,oval})=>{
  rock(.68,.62,'#8f7969');
  const v=[[-.257,.120,-.138],[-.166,.154,-.233],[.044,.177,-.234],[.225,.169,-.124],[.247,.146,.078],
    [.130,.133,.182],[-.082,.116,.250],[-.235,.103,.165],[-.20,.142,.029],[-.106,.206,-.077],
    [.048,.239,-.039],[.166,.204,.007],[.103,.182,.119],[-.039,.189,.117]];
  mesh(v,[[0,1,9],[1,2,9],[2,10,9],[2,3,10],[3,11,10],[3,4,11],[4,12,11],[4,5,12],[5,6,12],
    [6,13,12],[6,7,13],[7,8,13],[7,0,8],[0,9,8],[8,9,13],[9,10,13],[10,12,13],[10,11,12]].map(face=>face.reverse()),'#b69b74');
  for(const [a,b] of [[0,9],[9,10],[10,12],[12,5],[1,9],[9,13],[13,6],[10,3],[12,13]]){
   const A=vec(...v[a]).add(vec(0,.012,0)),B=vec(...v[b]).add(vec(0,.011,0)),m=A.clone().lerp(B,.49).add(vec(.013,.004,-.007));
   rod(A,m,.010,.007,'#76573f');rod(m,B,.007,.009,'#76573f');
  }
  for(const [x,y,z] of [[-.146,.194,-.05],[-.095,.219,-.04],[.036,.222,.053],[.117,.193,.058],[-.064,.155,.174]])oval(x,y,z,.014,.007,.012,'#d4b88d');
 },
 'fossil-pterosaur-wing-digit':({rock,oval,rod})=>{
  rock(.84,.62,'#928875');
  const bones=[
   [[-.255,.120,.168],[-.08,.14,.024],.036,.025],
   [[-.06,.134,.006],[.109,.127,-.098],.023,.018],
   [[.121,.124,-.109],[.227,.114,-.166],.018,.012],
   [[.237,.110,-.171],[.300,.097,-.201],.011,.006],
  ];
  for(const [a,b,wide,tip] of bones){
   rod(vec(...a),vec(...b),wide*.70,tip*.72,'#d2b68a');
   oval(a[0],a[1],a[2],wide*1.25,wide*.89,wide,'#ead6ae');
   oval(b[0],b[1],b[2],tip*1.25,tip*.84,tip,'#ead6ae');
  }
  for(const d of [-1,1])rod(vec(-.244,.11,.169),vec(-.30,.094,.186+d*.072),.012,.006,'#b69a71');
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
