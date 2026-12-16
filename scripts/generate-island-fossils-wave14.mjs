// Stylized original models, not accession replicas. Morphology cues:
// Paleo-Electronica 2022.3608 fenestrate bryozoans; Schweigert 2011 Solnhofen
// Decapoda; Idaho Museum of Natural History Helicoprion CT (PMC3639784);
// Plant Physiology 174:650 leaf stomata; Smithsonian fossil-insect damage;
// and Middle Devonian vernal pool root traces (PMC8409631).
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
 'fossil-fenestrate-bryozoan':({rock,rod,oval})=>{
  rock(.73,.59,'#7a7068');
  const p=(i,t)=>{const a=(i-3)/3;return vec(a*(.021+t*.247),.093+t*.27,.076-.077*t+t*.080*a*a);};
  for(let i=0;i<7;i++)for(let j=1;j<=7;j++){
   const t=j/7,a=p(i,(j-1)/7),b=p(i,t);
   rod(a,b,.012,.010,'#cba77b',5);
   if(i&&j>1){
    const c=p(i-1,Math.max(0,t+.023*(i%2?1:-1))),mid=b.clone().lerp(c,.5);
    mid.z+=.013;rod(b,mid,.007,.006,'#b79469',4);rod(mid,c,.006,.007,'#b79469',4);
   }
   if(j%2===0)oval(b.x,b.y,b.z+.012,.013,.012,.007,'#8a6c52',0,5,3);
  }
 },
 'fossil-aeger-shrimp':({rock,oval,rod,mesh})=>{
  rock(.86,.62,'#a8947f');
  oval(-.092,.123,.019,.138,.049,.071,'#90705c',-.13);
  oval(-.184,.143,.033,.033,.035,.041,'#a88064');
  oval(-.206,.159,.058,.015,.014,.015,'#574b44');
  const segments=[[.015,.119,.024,.075],[.084,.116,.020,.067],[.141,.105,.002,.057],[.188,.105,-.024,.047],[.226,.099,-.056,.037]];
  for(const [i,[x,y,z,r]] of segments.entries())oval(x,y,z,r*.75,r*.49,r,i%2?'#c99b75':'#ad8468',i*.11);
  const pivot=[.224,.105,-.056];
  for(const [x,z] of [[.291,-.124],[.33,-.084],[.314,-.031]])mesh([pivot,[x,.081,z],[x-.023,.087,z+.044],[x-.022,.107,z+.018]],[[0,1,3],[1,2,3],[2,0,3],[0,2,1]],'#b58e70');
  for(let i=0;i<5;i++){
   const x=-.145+i*.042,y=.098;
   rod(vec(x,.112,.054),vec(x-.017,y,.116),.009,.007,'#7e614f',5);
   rod(vec(x-.017,y,.116),vec(x-.037,.086,.169+i*.009),.007,.004,'#7e614f',5);
  }
  for(const sign of [-1,1]){
   const path=[[-.197,.131,.039],[-.264,.100,sign*.033],[-.302,.089,sign*.080],[-.367,.085,sign*.132]];
   for(let i=1;i<path.length;i++)rod(vec(...path[i-1]),vec(...path[i]),.009-i*.0015,.008-i*.0015,'#866751',5);
  }
 },
 'fossil-helicoprion-whorl':({rock,rod,mesh})=>{
  rock(.74,.69,'#897d73');
  const path=Array.from({length:29},(_,i)=>{
   const t=i/28,a=.33+t*tau*1.10,r=.035+.202*t;
   return {p:vec(r*Math.cos(a),.098+.036*t,r*Math.sin(a)),a,r,t};
  });
  for(let i=1;i<path.length;i++){
   const {p,a,r,t}=path[i],u=path[i-1].p,w=.011+.022*t;
   rod(u,p,w,w,'#8e6a56',6);
   const amp=.010+t*.041,k=vec((r+amp)*Math.cos(a-.093),p.y+.019+t*.008,(r+amp)*Math.sin(a-.093)),q=p.clone().lerp(u,.63);
   mesh([p.toArray(),q.toArray(),k.toArray(),p.clone().lerp(q,.4).add(vec(0,.018+t*.008,0)).toArray()],
    [[0,1,3],[1,2,3],[2,0,3],[0,2,1]],i%2?'#e2c599':'#d4ae84');
  }
 },
 'fossil-leaf-stomata':({add,oval,rod})=>{
  add(new T.BoxGeometry(.70,.080,.53),'#7c8070',0,.040,0);
  for(let row=0;row<4;row++)for(let col=0;col<5;col++){
   const x=-.264+.120*col+(row%2?.042:0),z=-.199+.124*row,a=(row*3+col)%5*.14;
   oval(x,.092,z,.066,.014,.067,(row+col)%2?'#b39d73':'#a99468',a,7,4);
  }
  for(const [x,z,turn] of [[-.166,-.059,.35],[.096,-.125,-.3],[.156,.11,.5]]){
   oval(x,.113,z,.055,.007,.083,'#645b48',turn);
   for(const d of [-1,1]){
    const arc=Array.from({length:7},(_,i)=>{
     const t=i/6,q=d*(.012+.026*Math.sin(t*Math.PI)),w=(t-.5)*.126;
     return vec(x+q*Math.cos(turn)-w*Math.sin(turn),.131,z+w*Math.cos(turn)+q*Math.sin(turn));
    });
    for(let i=1;i<arc.length;i++)rod(arc[i-1],arc[i],.014,.014,'#d7bc89',5);
   }
  }
 },
 'fossil-insect-gall':({rock,mesh,oval,rod})=>{
  rock(.80,.66,'#9e896d');
  const rows=Array.from({length:12},(_,i)=>{
   const t=i/11,x=-.271+t*.53,w=.013+.172*Math.sin(Math.PI*t)**.82,z=.027*Math.sin(t*3.4);
   return [[x,.085,z-w],[x,.104,z],[x,.087,z+w]];
  });
  strip(mesh,rows.map(r=>r.slice().reverse()),'#a98753');
  for(let i=1;i<rows.length;i++){
   rod(vec(...rows[i-1][1]),vec(...rows[i][1]),.007,.005,'#755e3f',5);
   if(i%2)for(const edge of [0,2])rod(vec(...rows[i-1][1]),vec(...rows[i][edge]),.004,.003,'#caa777',5);
  }
  for(const [x,z,r] of [[-.132,-.051,.054],[-.008,.091,.067],[.126,-.079,.040]]){
   oval(x,.109,z,r*1.17,.018,r*1.16,'#c49a64');
   oval(x,.126,z,r,.034,r*.87,'#946744');
   oval(x+.006,.152,z,r*.47,.013,r*.40,'#b88c58',.4,7,4);
  }
 },
 'fossil-root-cast':({rock,rod,oval})=>{
  rock(.83,.68,'#8d7e69');
  const limbs=[
   [[-.255,.124,-.233],[-.120,.142,-.131],.059,.044],[[-.120,.142,-.131],[.012,.115,-.027],.045,.035],
   [[.012,.115,-.027],[.135,.098,.081],.036,.024],[[.135,.098,.081],[.277,.085,.171],.024,.009],
   [[-.120,.143,-.131],[-.224,.110,.012],.030,.022],[[-.224,.110,.012],[-.295,.086,.140],.022,.011],
   [[.013,.112,-.026],[.119,.098,-.126],.028,.018],[[.119,.098,-.126],[.266,.085,-.191],.018,.007],
   [[.132,.100,.079],[.105,.086,.226],.018,.007],[[-.225,.109,.014],[-.105,.092,.172],.014,.008],
  ];
  for(const [i,[a,b,p,q]] of limbs.entries()){
   rod(vec(...a),vec(...b),p,q,i%2?'#b79b77':'#c3a47a',7);
   if(i<7)joint(a,p);
  }
  function joint([x,y,z],r){oval(x,y,z,r,r*.86,r,'#b39771',0,7,4);}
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
