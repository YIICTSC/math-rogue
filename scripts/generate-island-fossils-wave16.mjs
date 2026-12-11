// Seven original teaching models, not accession replicas. Morphology cues:
// Smithsonian crinoid crowns; BGS Belemnites; whale bulla doi:10.1002/ar.20528;
// fossil flower PMC6233203; Sabalites PMC4230940; Florida Museum Mesohippus;
// and Yale Peabody stout-legged moa tarsometatarsus YPM 4830 (Aves 3D).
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
  const amber=color==='#ed9f49';
  const material=new T.MeshStandardMaterial({color,roughness:amber?.33:.83,...amber?{transparent:true,opacity:.40,depthWrite:false,side:T.DoubleSide}:{}});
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
 'fossil-crinoid-crown':({rock,rod,oval})=>{
  rock(.72,.62,'#736e65');
  oval(0,.111,0,.117,.038,.111,'#a18162');
  for(let a=0;a<5;a++){
   const q=tau*a/5;
   for(const d of [-1,1]){
    const path=Array.from({length:6},(_,i)=>{
     const t=i/5,r=.039+t*.172,k=q+d*(.033+.21*t*t);
     return vec(r*Math.cos(k),.126+.037*t-.026*t*t,.91*r*Math.sin(k));
    });
    for(let i=1;i<path.length;i++){
     const v=path[i],k=q+d*.8,w=.027-i*.003;
     rod(path[i-1],v,.020-i*.002,.018-i*.002,'#cba77e',5);
     rod(v,vec(v.x+w*Math.cos(k),v.y-.008,v.z+w*Math.sin(k)),.008-i*.0007,.004,'#dcc19a',4);
     if(i===1||i===3)oval(v.x,v.y+.006,v.z,.016,.008,.012,'#a48464',q,5,3);
    }
   }
  }
 },
 'fossil-belemnite-ink-sac':({rock,mesh,rod,oval})=>{
  rock(.79,.60,'#a29176');
  const rows=Array.from({length:11},(_,i)=>{
   const t=i/10,x=-.219+.444*t,z=-.022+.070*t*t,w=.012+.112*Math.sin(Math.PI*t)**1.25;
   return [[x,.084,z-w],[x,.097+.025*Math.sin(Math.PI*t),z],[x,.084,z+w]];
  });
  strip(mesh,rows.map(r=>r.slice().reverse()),'#393737');
  oval(-.023,.092,-.023,.109,.027,.065,'#4f4540',-.2,9,5);
  rod(vec(.173,.092,.039),vec(.297,.083,.109),.018,.005,'#51463d',6);
  for(const [x,z] of [[-.17,-.094],[-.138,.078],[-.068,-.104],[.025,.093],[.11,-.063]])oval(x,.087,z,.029,.007,.013,'#5a4d42',x*4,6,3);
 },
 'fossil-whale-ear-bone':({rock,mesh,rod,oval})=>{
  rock(.71,.61,'#827369');
  const n=24,ring=(r,y)=>Array.from({length:n+1},(_,i)=>{
   const a=tau*i/n,c=Math.cos(a),s=Math.sin(a),d=.028*Math.cos(3*a);
   return [r*(.215+d)*c,y+r*.023*Math.sin(a),r*(.146+d*.6)*s];
  });
  strip(mesh,[ring(.7,.087),ring(1,.14),ring(.90,.219),ring(.82,.253).map(([x,y,z])=>[x,y+(z<0?.029:0),z])],'#be9977');
  strip(mesh,[ring(.82,.253).map(([x,y,z])=>[x,y+(z<0?.029:0),z]),ring(.61,.236),ring(.33,.173),ring(.12,.153)],'#a27f63');
  oval(.018,.157,0,.072,.014,.043,'#705c4e');
  for(let i=0;i<7;i++){
   const [x,y,z]=ring(.84,.269)[i+13];
   rod(vec(x,y,z),vec(x*.77,y-.024,z*.65),.012,.006,'#d5b38d',5);
  }
 },
 'fossil-amber-flower':({rock,add,oval,rod})=>{
  rock(.71,.59,'#7e6c5d');
  const amber=new T.IcosahedronGeometry(.27,1).scale(1,.69,.86).rotateY(.22).rotateZ(.13);
  add(amber,'#ed9f49',0,.267,0);
  const dark='#a26138',pollen='#d9a251',petal='#e0bd83';
  rod(vec(-.094,.172,.097),vec(.008,.251,.016),.011,.013,dark,6);
  for(let i=0;i<5;i++){
   const a=tau*i/5+.23,c=Math.cos(a),s=Math.sin(a);
   oval(.098*c,.264,.086*s,.082,.023,.043,petal,-a,8,5);
   rod(vec(.020*c,.258,.020*s),vec(.066*c,.293,.065*s),.005,.005,dark,5);
   oval(.070*c,.297,.068*s,.015,.010,.013,pollen,-a,6,4);
  }
  oval(0,.277,0,.036,.030,.034,'#8e613a',0,7,4);
 },
 'fossil-palm-segment':({rock,mesh,rod})=>{
  rock(.85,.65,'#8b8068');
  const root=vec(-.255,.091,.162);
  rod(vec(-.327,.085,.221),root,.019,.016,'#89653f',6);
  for(let blade=0;blade<6;blade++){
   const a=-.98+blade*.25,length=.41+(1-Math.abs(blade-2)/4)*.164;
   const row=Array.from({length:7},(_,i)=>{
    const t=i/6,b=a-t*.13,x=root.x+length*t*Math.cos(b),z=root.z+length*t*Math.sin(b),w=.038*Math.sin(Math.PI*t)**.7+.004;
    return [[x-w*Math.sin(a),.089,z+w*Math.cos(a)],[x,.111+.006*Math.sin(t*3),z],[x+w*Math.sin(a),.084,z-w*Math.cos(a)]];
   });
   strip(mesh,row,blade%2?'#ad935c':'#bca269');
   for(let i=1;i<row.length;i++){
    rod(vec(...row[i-1][1]),vec(...row[i][1]),.007-i*.0007,.006-i*.0007,'#7f6643',5);
    if(i>1)for(const edge of [0,2])rod(vec(...row[i-1][1]),vec(...row[i][edge]),.003,.002,'#c4ab72',4);
   }
  }
 },
 'fossil-three-toed-horse':({rock,rod,oval})=>{
  rock(.68,.70,'#83746a');
  for(const d of [-1,0,1]){
   const x=d*.108,side=Boolean(d),base=side?.141:.196,end=side?-.069:-.158,r=side?.025:.040;
   rod(vec(x*.62,.119,base),vec(x,.134,end),r,r*.92,'#c2a07b',7);
   oval(x,.136,end,r*1.20,r,r,'#d4b88f',d*.18,7,4);
   rod(vec(x,.116,end-.018),vec(x+d*.026,.099,end-(side?.077:.089)),r*.81,r*.67,'#bd9a75',6);
   oval(x+d*.025,.099,end-(side?.080:.094),r*.86,r*.48,r*.64,'#987a63',d*.15,7,4);
  }
 },
 'fossil-moa-foot-bone':({rock,rod,oval,mesh})=>{
  rock(.81,.61,'#859087');
  const n=13,section=[[-.256,.142,.067,.079],[-.171,.150,.052,.060],[-.071,.136,.042,.054],[.069,.128,.051,.067],[.175,.128,.069,.089],[.220,.126,.065,.083]];
  const rows=section.map(([x,y,h,w])=>Array.from({length:n},(_,i)=>{
   const a=i*tau/(n-1);return [x,y+h*Math.cos(a),w*Math.sin(a)];
  }).reverse());
  strip(mesh,rows,'#c6ad88');
  oval(-.270,.145,0,.061,.064,.085,'#d8bb93',0,8,5);
  for(const d of [-1,0,1]){
   rod(vec(.184,.127,d*.048),vec(.250+(d===0?.020:0),.113,d*.076),.034,.032,'#b79b7b',6);
   oval(.253+(d===0?.024:0),.113,d*.084,.048,.038,.037,'#d8bc98',d*.34,8,5);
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
