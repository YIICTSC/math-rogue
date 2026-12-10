// Original, stylized educational assets; no real accession or findspot is implied.
// Shapes guided by NPS stromatolite and Lepidodendron pages, Smithsonian
// conodont and blastoid descriptions, and Oxford's Mary Anning exhibition.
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
 'fossil-stromatolite':({rock,mesh})=>{
  rock(.79,.62,shale);
  // Contiguous banded domes: build each layer with the same lower and upper edge.
  const layers=13;
  for(let l=0;l<layers;l++){
   const row=(k)=>Array.from({length:29},(_,i)=>{
    const a=tau*i/28,t=k/layers,r=(1-t*.61)*(.92+.06*Math.cos(a*3)+.035*Math.sin(a*5));
    return [.33*r*Math.cos(a),.075+.021*k+.033*t*Math.cos(a*2)+.014*Math.cos(a),.245*r*Math.sin(a)];
   });
   strip(mesh,[row(l),row(l+1)],['#6d6258','#d1b89d','#a38772'][l%3]);
  }
  const outer=Array.from({length:28},(_,i)=>{
   const a=tau*i/28,r=.39*(.92+.06*Math.cos(a*3)+.035*Math.sin(a*5));
   return [.33*r*Math.cos(a),.075+.021*layers+.033*Math.cos(a*2)+.014*Math.cos(a),.245*r*Math.sin(a)];
  });
  mesh([[0,.393,0],...outer],outer.map((_,i)=>[0,(i+1)%28+1,i+1]),'#a48672');
 },
 'fossil-scale-tree-bark':({rock,mesh,rod})=>{
  rock(.81,.61,shale);
  // A convex strip of bark with staggered diamond-shaped leaf scars.
  const h=(x,z)=>.15+.049*Math.cos(x*6)+.011*Math.sin(z*15+x*5);
  const slab=(x,z)=>[x,h(x,z),z];
  const edges=[[-.357,-.216],[.343,-.246],[.355,.225],[-.338,.242]];
  const verts=[...edges.map(([x,z])=>[x,.071,z]),...edges.map(([x,z])=>slab(x,z)),slab(0,0)];
  mesh(verts,[[0,4,7],[0,7,3],[3,7,6],[3,6,2],[2,6,5],[2,5,1],[1,5,4],[1,4,0],[4,8,5],[5,8,6],[6,8,7],[7,8,4]],stone);
  for(let j=0;j<4;j++)for(let i=0;i<5;i++){
   const x=-.273+i*.123+(j%2?.045:0),z=-.156+j*.101, y=h(x,z);
   mesh([[x-.056,y+.003,z],[x,y+.003,z-.049],[x+.058,y+.003,z],[x,y+.003,z+.056],[x,y+.018,z]],
      [[0,4,1],[1,4,2],[2,4,3],[3,4,0]],i%2?'#ad9471':'#c3a682');
   rod(vec(x,y+.017,z-.018),vec(x,y+.02,z+.017),.005,.005,trace);
  }
 },
 'fossil-coprolite':({rock,oval,rod,mesh})=>{
  rock(.77,.56,shale);
  const path=[[.29,.129,.10],[.19,.146,.112],[.084,.16,.056],[-.035,.186,-.044],[-.147,.195,-.10],[-.254,.186,-.109]];
  for(let i=0;i<path.length-1;i++)rod(vec(...path[i]),vec(...path[i+1]),.073+i*.011,.085+i*.009,stone);
  path.slice(0,-1).forEach(([x,y,z],i)=>oval(x,y,z,.078+i*.01,.071+i*.01,.066+i*.012,stone,.3));
  // Broken end exposes angular inclusions, not a claim that they belong to a particular animal.
  const [x,y,z]=path.at(-1);
  rod(vec(x+.018,y,z),vec(x-.005,y,z-.014),.119,.106,'#a6866a');
  for(const [dy,dz] of [[-.042,-.03],[.008,.037],[.046,-.018],[.05,.026],[-.015,-.058]]){
   const a=x-.011,b=y+dy,d=z+dz;
   mesh([[a,b-.017,d],[a-.016,b+.015,d-.015],[a-.006,b+.019,d+.021],[a-.023,b+.003,d+.009]],[[0,1,3],[1,2,3],[2,0,3]],cream);
  }
 },
 'fossil-conodont':({rock,rod,mesh})=>{
  rock(.82,.46,shale);
  const P=x=>.119+.035*Math.pow(Math.abs(x)*2,1.6);
  for(let i=0;i<9;i++){
   const x=-.357+i*.081;rod(vec(x,P(x),0),vec(x+.082,P(x+.082),0),.032,.034,relief);
  }
  const peaks=[.212,.24,.27,.3,.345,.435,.33,.272,.231];
  for(let i=0;i<peaks.length;i++){
   const x=-.326+i*.081,y=P(x)-.006,z=.035,p=peaks[i];
   mesh([[x-.036,y,-z],[x+.032,y,-z],[x+.032,y,z],[x-.036,y,z],[x+.025,p,0],[x+.035,p-.04,0]],
     [[0,4,1],[1,4,5],[1,5,2],[2,5,4],[2,4,3],[3,4,0],[0,1,2],[0,2,3]],cream);
  }
 },
 'fossil-blastoid':({rock,mesh,rod,oval})=>{
  rock(.61,.59,shale);
  const profile=[[.088,.081],[.14,.132],[.198,.151],[.267,.129],[.342,.079],[.37,.026]];
  const at=(i,a,ext=0)=>{
   const [y,r]=profile[i],w=r*(.95+.055*Math.cos(a*5)) + ext;
   return vec(w*Math.cos(a),y,w*Math.sin(a));
  };
  for(let j=0;j<5;j++)for(let i=0;i<5;i++){
   const a=tau*j/5,b=a+tau/5;
   const p=[at(i,a),at(i,b),at(i+1,b),at(i+1,a)].map(v=>v.toArray());
   mesh(p,[[0,3,1],[1,3,2]],i%2?relief:'#ac815d');
   rod(at(i,a,.007),at(i+1,a,.007),.009,.007,cream);
  }
  oval(0,.369,0,.033,.012,.033,stone);
  for(let j=0;j<5;j++)for(let i=0;i<4;i++){
   const a=tau*j/5+.1*(i%2?1:-1);
   const v=at(i+1,a,.009);oval(v.x,v.y,v.z,.009,.008,.009,trace);
  }
 },
 'fossil-feather-imprint':({rock,mesh,rod})=>{
  rock(.57,.82,shale);
  const spine=z=>-.105*Math.sin((z+.35)*Math.PI*.7)+.16*z;
  const h=z=>.081+.008*Math.cos(z*6);
  const p=(x,z,k=0)=>vec(x,h(z)+k,z);
  const rows=[];
  for(let i=0;i<=18;i++){
   const t=i/18,z=-.327+t*.64,c=spine(z),w=.217*Math.pow(Math.sin(t*Math.PI),.73);
   rows.push([[c-w,h(z),z+.04],[c,h(z)+.017,z],[c+w*.7,h(z),z+.055]]);
  }
  strip(mesh,rows,stone);
  for(let i=0;i<19;i++){
   const z=-.348+i*.03,n=z+.03,c=spine(z),w=.211*Math.pow(Math.sin(Math.PI*(i+1)/21),.75);
   rod(p(c,z,.023),p(spine(n),n,.023),.011-i*.00027,.010-i*.00027,cream);
   for(const s of [-1,1]){
    const ed=s===1?w*.71:w;
    rod(p(c,z,.016),p(c+s*ed*.57,z+.074,.010),.0046,.004,relief);
    rod(p(c+s*ed*.57,z+.074,.01),p(c+s*ed,z+.141,.003),.004,.002,relief);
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
