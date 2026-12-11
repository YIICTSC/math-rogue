// Original learning models, not casts or traced drawings. Morphology cues:
// Burrow & Elliott (PaleoBios 40) acanthodian fin spines; IU Paleontology
// conulariids; Oichnus studies (doi:10.1111/let.12399); Liu/Basinger fossil
// Cathaya pollen; ROM Burgessomedusa (doi:10.1098/rspb.2022.2490);
// and the geological microfossil atlas record of spiny radiolarian tests.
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
 'fossil-acanthodian-spine':({rock,mesh,rod})=>{
  rock(.83,.63,'#7d746c');
  const section=[[-.31,.066,.13,.069],[-.21,.064,.104,.080],[-.093,.052,.079,.088],[.034,.023,.054,.084],[.15,-.03,.033,.076],[.261,-.092,.016,.068],[.321,-.143,.005,.066]];
  const rows=section.map(([x,z,w,y])=>[[x,y,z-w],[x,y+.060*(w/.13),z-w*.32],[x,y+.051*(w/.13),z+w*.28],[x,y+.005,z+w]]);
  strip(mesh,rows.map(r=>r.slice().reverse()),'#c7a87b');
  for(let k=1;k<4;k++)for(let i=1;i<rows.length;i++){
   const a=vec(...rows[i-1][k]),b=vec(...rows[i][k]);a.y+=.006;b.y+=.006;
   rod(a,b,.008-i*.0007,.007-i*.0007,k===1?'#8e6e52':'#e1c79d',5);
  }
  for(let i=0;i<4;i++){
   const [x,y,z]=rows[i+1][3];rod(vec(x,y,z),vec(x-.016,y+.012,z+.029-i*.005),.007,.003,'#a78660',5);
  }
 },
 'fossil-conulariid':({rock,mesh,rod})=>{
  rock(.71,.56,'#918286');
  const v=(t,i)=>{const a=Math.PI*.25+i*Math.PI*.5,r=.026+.134*t;return [-.192+.17*t*t+r*Math.cos(a),.079+.343*t,.025+r*Math.sin(a)];};
  for(let side=0;side<4;side++){
   const surface=Array.from({length:7},(_,j)=>{
    const t=j/6,a=vec(...v(t,side)),b=vec(...v(t,(side+1)%4));
    return [a.toArray(),a.clone().lerp(b,.5).toArray(),b.toArray()];
   });
   strip(mesh,surface,side%2?'#b99c82':'#a58976');
   for(let j=1;j<10;j++){
    const t=j/10,a=vec(...v(t,side)),b=vec(...v(t,(side+1)%4));
    const m=a.clone().lerp(b,.5),c=vec(-.192+.17*t*t,m.y,.025);
    m.add(m.clone().sub(c).normalize().multiplyScalar(.008));m.y-=.011;
    rod(a,m,.005,.005,'#d9b797',5);rod(m,b,.005,.005,'#d9b797',5);
   }
  }
  const lip=Array.from({length:4},(_,i)=>vec(...v(1,i)));
  for(let i=0;i<4;i++)rod(lip[i],lip[(i+1)%4],.010,.010,'#ddbc9e',5);
  mesh(lip.map(p=>p.clone().setY(.391).toArray()),[[0,2,1],[0,3,2]],'#705a51');
 },
 'fossil-shell-drill-hole':({rock,mesh,rod,oval})=>{
  rock(.79,.64,'#a28b76');
  const z0=.035,x0=-.060,n=24;
  // Offset annulus: no plate triangles or decoration cross the real central perforation.
  const row=(t,y)=>Array.from({length:n+1},(_,i)=>{
   const a=tau*i/n,s=Math.cos(a),p=Math.sin(a),ir=.044;
   return [(1-t)*x0+(ir+(.235-ir)*t)*s,y,z0*(1-t)+(ir+(.178-ir)*t)*p];
  });
  const rows=[row(0,.158),row(.10,.181),row(.30,.177),row(.55,.151),row(.77,.119),row(1,.084)];
  strip(mesh,rows.map(r=>r.slice().reverse()),'#c89972');
  strip(mesh,[row(0,.127),row(0,.158)].map(r=>r.slice().reverse()),'#775144');
  oval(x0,.082,z0,.063,.004,.062,'#5a524a');
  for(let i=1;i<rows.length-1;i++){
   const r=rows[i];for(let k=1;k<r.length;k++)rod(vec(...r[k-1]).add(vec(0,.004,0)),vec(...r[k]).add(vec(0,.004,0)),.004,.004,i%2?'#e1b98b':'#ae815e',4);
  }
 },
 'fossil-bisaccate-pollen':({rock,oval,rod})=>{
  rock(.73,.57,'#6d7673');
  oval(0,.210,0,.108,.128,.093,'#a99364');
  for(const side of [-1,1]){
   const x=side*.16,y=.195,z=-side*.009;
   oval(x,y,z,.107,.102,.130,'#d4bb83',side*.20);
   for(let k=0;k<6;k++){
    const a=k*tau/6;
    for(let j=0;j<3;j++){
     const r=.034+j*.023;
     oval(x+r*Math.cos(a),y+.094-j*.011,z+r*Math.sin(a),.012,.004,.010,'#a28b64',a,5,3);
    }
   }
   rod(vec(side*.055,.292,-.041),vec(side*.101,.263,.062),.009,.007,'#786549',5);
  }
 },
 'fossil-jellyfish-imprint':({rock,mesh,rod,oval})=>{
  rock(.83,.69,'#76817b');
  const n=24,section=(r,y)=>Array.from({length:n+1},(_,i)=>{
   const a=tau*i/n,d=r*(1-.11*Math.sin(a*3)+.025*Math.cos(a*7));
   return [d*Math.cos(a),y+.004*Math.sin(3*a),.82*d*Math.sin(a)];
  });
  const edges=[section(.241,.085),section(.219,.103),section(.179,.123),section(.123,.138),section(.041,.148)];
  strip(mesh,edges,'#aa927c');
  oval(0,.146,0,.046,.014,.039,'#a78b76');
  const rim=edges[1];for(let i=1;i<rim.length;i++){
   rod(vec(...rim[i-1]),vec(...rim[i]),.007,.007,'#d4b298',4);
   if(i%2===0){
    const p=vec(...rim[i]),out=p.clone().multiplyScalar(1.14);out.y=.086;
    rod(p,out,.010,.004,'#b69b82',5);
   }
  }
  for(const a of [.37,1.5,2.71,3.74,4.91,5.72]){
   const p=vec(.04*Math.cos(a),.150,.033*Math.sin(a)),q=vec(.154*Math.cos(a+.19),.128,.13*Math.sin(a+.19));
   rod(p,q,.006,.004,'#7f736a',5);
  }
 },
 'fossil-radiolarian-test':({rock,oval,rod})=>{
  rock(.66,.58,'#81705f');
  oval(0,.089,0,.070,.031,.071,'#a19072');
  const center=vec(0,.207,0),g=new T.IcosahedronGeometry(.123,0),positions=g.getAttribute('position');
  const seen=new Set(),corners=new Map(),key=p=>p.toArray().map(x=>x.toFixed(5)).join(',');
  for(let i=0;i<positions.count;i+=3){
   const face=[0,1,2].map(j=>vec(0,0,0).fromBufferAttribute(positions,i+j));
   for(let j=0;j<3;j++){
    const p=face[j],q=face[(j+1)%3],k=[key(p),key(q)].sort().join('|');corners.set(key(p),p);
    if(seen.has(k))continue;seen.add(k);
    rod(p.clone().add(center),q.clone().add(center),.010,.010,'#d8c4a2',5);
   }
  }
  for(const [i,p] of [...corners.values()].entries())if(i%2===0){
   const tip=p.clone().multiplyScalar(p.y<-.08?1.05:1.48).add(center);
   rod(p.clone().add(center),tip,.014,.005,'#ead8b7',5);
  }
  oval(0,.20,0,.056,.061,.052,'#8f795d',0,7,4);
  g.dispose();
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
