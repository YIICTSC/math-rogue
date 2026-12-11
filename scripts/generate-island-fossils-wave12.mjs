// Original learning models, not specimen casts. Morphology cues: chiton plates
// (Nature doi:10.1038/nature02548); Zuhl Museum Mesolimulus; Smithsonian fossil
// leaf mines; PRI Digital Atlas edrioasteroids; Hints et al. on Ordovician jaws
// (doi:10.1111/pala.12303); Geological Survey of Canada fossil charophytes.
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
 'fossil-chiton-valves':({rock,oval,rod,mesh})=>{
  rock(.80,.64,'#88766d');
  oval(0,.088,.005,.27,.027,.184,'#916b4e',-.12);
  for(let i=0;i<8;i++){
   const x=-.205+i*.059,w=.112+(1-Math.abs(i-3.5)/3.5)*.051;
   const rows=Array.from({length:4},(_,j)=>Array.from({length:11},(_,k)=>{
    const u=k/10*2-1,s=Math.sqrt(Math.max(.0,1-u*u));
    return [x+(j-1.5)*.014+.013*s,.094+(.046-.009*Math.abs(j-1.5))*s,u*w+x*.09];
   }).reverse());
   strip(mesh,rows,i%2?'#c69b6c':'#b98b5b');
   for(const sign of [-1,1]){
    const p=vec(x-.016,.104,w*.91*sign+x*.09),q=vec(x+.022,.109,w*.83*sign+x*.09);
    rod(p,q,.004,.004,'#79543c',5);
   }
  }
 },
 'fossil-horseshoe-crab':({rock,oval,rod,mesh})=>{
  rock(.83,.70,'#b3a086');
  const q=Array.from({length:19},(_,i)=>{
   const a=Math.PI*.10+Math.PI*.80*i/18;
   return [-.099-.176*Math.sin(a),.115+.033*Math.sin(a),.237*Math.cos(a)];
  });
  const rows=[q.map(([x,y,z])=>[x,y-.051,z]),q,q.map(([x,y,z])=>[x+.127,y+.035,z*.46])];
  strip(mesh,rows,'#a17e60');
  // Complete the visible shield patch across its back edge.
  const back=rows.at(-1),base=back.length;
  mesh([...back,[-.086,.164,0]],back.slice(1).map((_,i)=>[i+1,i,base]),'#b08c69');
  oval(.031,.123,0,.112,.043,.106,'#b18e6e');
  for(const side of [-1,1]){
   oval(-.132,.175,side*.10,.032,.022,.023,'#695445');
   for(let i=0;i<4;i++)rod(vec(.026+i*.020,.104,side*(.094-i*.004)),vec(.046+i*.020,.093,side*(.15-i*.012)),.010,.0055,'#a28163',5);
  }
  rod(vec(.114,.12,0),vec(.335,.089,-.028),.021,.006,'#8e694f',6);
 },
 'fossil-leaf-mine':({rock,mesh,rod,oval})=>{
  rock(.83,.70,'#918473');
  const r=Array.from({length:13},(_,i)=>{
   const t=i/12,w=.013+.147*Math.sin(Math.PI*t)**.72,x=-.261+t*.53,z=.033*Math.sin(t*4.1);
   return [[x,.088,z-w],[x,.100+.007*Math.sin(Math.PI*t),z],[x,.087,z+w]];
  });
  strip(mesh,r.map(row=>row.slice().reverse()),'#b38e5c');
  for(let i=1;i<r.length;i++){
   rod(vec(...r[i-1][1]),vec(...r[i][1]),.006,.004,'#7e603f',5);
   if(i%2)for(const edge of [0,2])rod(vec(...r[i-1][1]),vec(...r[i][edge]),.004,.003,'#977647',5);
  }
  const tunnel=[[-.20,-.038],[-.174,-.071],[-.124,-.069],[-.108,-.035],[-.127,-.008],[-.098,.018],
   [-.039,.047],[.005,.054],[.022,.032],[.015,.010],[.053,.001],[.090,.030],[.119,.054],[.165,.043],[.198,.019]];
  for(let i=1;i<tunnel.length;i++){
   const [x,z]=tunnel[i-1],[u,v]=tunnel[i],w=.003+i*.00058;
   rod(vec(x,.112,z),vec(u,.112,v),w,w+.0005,'#e3c68c',6);
   if(i%2===0)oval(u,.119,v,.004,.002,.004,'#74563a');
  }
 },
 'fossil-edrioasteroid':({rock,oval,rod})=>{
  rock(.66,.63,'#687572');
  oval(0,.113,0,.230,.062,.207,'#c5a181');
  for(let i=0;i<24;i++){
   const a=tau*i/24;
   oval(.214*Math.cos(a),.12,.193*Math.sin(a),.029,.016,.025,'#a57d62',a,5,3);
  }
  for(let ray=0;ray<5;ray++){
   const a=tau*ray/5;
   const points=Array.from({length:7},(_,i)=>{
    const t=i/6,r=.027+t*.168,b=a+t*.48;
    return vec(r*Math.cos(b),.178-.041*t*t,r*.92*Math.sin(b));
   });
   for(let i=1;i<points.length;i++){
    rod(points[i-1],points[i],.009,.008,'#695955',5);
    const p=points[i];oval(p.x,p.y-.004,p.z,.016,.009,.011,'#e0ba92',a+i*.06,5,3);
   }
  }
  oval(0,.177,0,.032,.009,.030,'#816652');
 },
 'fossil-scolecodont':({rock,mesh,rod})=>{
  rock(.76,.62,'#8f827a');
  const path=[[-.221,.086,.081],[-.164,.112,.011],[-.096,.125,-.033],[-.015,.135,-.039],[.055,.126,-.022],[.142,.121,.034],[.224,.116,.087]];
  for(const side of [-1,1]){
   const connect=path.map(([x,y,z])=>vec(x,y,side*(.091+z*.60)));
   for(let i=1;i<connect.length;i++){
    rod(connect[i-1],connect[i],.037-i*.003,.037-i*.003,'#503c35');
    const p=connect[i],w=.024+(i===6?.021:0),z=p.z;
    mesh([[p.x-.019,p.y,z],[p.x+.017,p.y,z],[p.x+.032,p.y+.01,z-side*w],[p.x+.004,p.y+.032,z-side*.012]],
     [[0,1,3],[1,2,3],[2,0,3],[0,2,1]],i===6?'#7e5b47':'#664735');
   }
  }
 },
 'fossil-charophyte-gyrogonite':({rock,oval,rod})=>{
  rock(.65,.57,'#807c72');
  oval(0,.223,0,.141,.142,.128,'#b6ae92');
  for(let cell=0;cell<5;cell++){
   const pts=Array.from({length:18},(_,i)=>{
    const t=i/17,y=.105+t*.241,a=tau*(cell/5+t*.96),v=Math.sqrt(Math.max(.1,1-((y-.223)/.149)**2));
    return vec(.144*v*Math.cos(a),y,.133*v*Math.sin(a));
   });
   for(let j=1;j<pts.length;j++)rod(pts[j-1],pts[j],.010,.009,cell%2?'#e1cea3':'#c7b78e',5);
  }
  oval(0,.35,0,.071,.022,.066,'#8c7e64');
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
