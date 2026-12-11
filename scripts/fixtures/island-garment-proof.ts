import * as T from 'three';
import {ProtagonistModel} from '../../src/three/protagonistModel';
import {ISLAND_GARMENT_LOOKS} from '../../src/mini-games/gakuro-island/islandGarmentLook';
import {LOOKS} from '../../src/mini-games/gakuro-island/islandClothesData';
import {ISLAND_HEROES} from '../../src/mini-games/gakuro-island/islandHeroes';
import parts from '../../src/three/wardrobeParts.json';
const id=new URL(location.href).searchParams.get('id')||'magic-minato';
const props=new URL(location.href).searchParams;
const candidate=props.get('look');
const look=ISLAND_GARMENT_LOOKS.find(k=>k===candidate)??(id==='magic-minato'?'keeperPeacoat':'planetariumTunic');
document.querySelector('#title')!.textContent=(id==='magic-minato'?'白石 湊':'反逆の高校生')+'の着替え';
document.querySelector('#label')!.textContent='変更後｜'+LOOKS[look].names[0];
const width=460,height=470,render=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
render.setSize(width*2+10,height);render.outputColorSpace=T.SRGBColorSpace;
document.querySelector('#views')!.append(render.domElement);
const scene=new T.Scene();scene.background=new T.Color('#e1efe5');
scene.add(new T.HemisphereLight(0xffffff,0xb4c8b4,2.15));
const sun=new T.DirectionalLight(0xffffff,2.65);sun.position.set(-2,4,3);scene.add(sun);
const fill=new T.DirectionalLight(0xdfe8fd,.65);fill.position.set(3,2,-3);scene.add(fill);
const base=new T.Mesh(new T.CircleGeometry(.72,64),new T.MeshStandardMaterial({color:'#a3bca4',roughness:1}));
base.rotation.x=-Math.PI/2;base.position.y=.004;scene.add(base);
const hero=new ProtagonistModel();hero.enableIslandStyling();scene.add(hero.root);
await hero.set(id);if(!hero.ready)throw Error('No actual hero model');
const get=(pred:(o:T.SkinnedMesh)=>boolean)=>{let hit:T.SkinnedMesh|undefined;hero.root.traverse(o=>{if(o instanceof T.SkinnedMesh&&pred(o))hit=o;});return hit;};
const body=get(o=>!!o.geometry.getAttribute('_part'));if(!body)throw Error('No authored part tags');
const named=()=>new Set(Array.from(body.geometry.index!.array).map(i=>(parts as Record<string,string>)[String(Math.round(body.geometry.getAttribute('_part').getX(i)))]));
const visibleBefore=named();
if(!visibleBefore.has('shirt')||!visibleBefore.has('tie')||!visibleBefore.has('sleeves')||visibleBefore.has('golf_top'))throw Error('Old uniform not preserved');
const distinctMesh=new Set<string>();
const cut=new Set(['shirt','shirt_front','sleeves','tie','lapels','coat_tails','cuffs','waist']);
for(const item of ISLAND_GARMENT_LOOKS){
 hero.setIslandGarment(item);const what=named(),worn=get(o=>o.userData.islandGarment===true);
 if(!worn||worn.skeleton!==body.skeleton||[...cut].some(k=>what.has(k))||!['face','hands','hair_cap'].every(x=>what.has(x)))throw Error('Garment not fully swapped: '+item);
 const coords=worn.geometry.getAttribute('position');
 const geometry=Array.from(coords.array).map(v=>Number(v.toFixed(4))).join(',');
 if(distinctMesh.has(geometry))throw Error('Two outfits have identical uncolored geometry: '+item);
 distinctMesh.add(geometry);
 const box=new T.Box3().setFromBufferAttribute(coords as T.BufferAttribute);
 const sz=box.getSize(new T.Vector3());
 if(![sz.x,sz.y,sz.z].every(v=>Number.isFinite(v)&&v>0))throw Error('Broken original rig geometry: '+item);
 const weights=worn.geometry.getAttribute('skinWeight');for(let i=0;i<weights.count;i++)if(Math.abs(weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i)-1)>1e-3)throw Error('Weights lost');
}
if(distinctMesh.size!==ISLAND_GARMENT_LOOKS.length||distinctMesh.size<489)throw Error(`Unexpected skinned catalogue count: ${distinctMesh.size}`);
document.body.dataset.garmentCount=String(distinctMesh.size);
hero.setIslandGarment(look,'4'.repeat(1024));
if(!get(o=>o.userData.islandGarmentMark===true))throw Error('No rigged design print');
hero.setIslandGarment(look);
if(get(o=>o.userData.islandGarmentMark===true))throw Error('Old design print not removed');
hero.setIslandGarment();if([...visibleBefore].some(x=>!named().has(x))||get(o=>o.userData.islandGarment))throw Error('Uniform restore');
hero.root.updateMatrixWorld(true);
const bounds=new T.Box3().setFromObject(hero.root,true),H=bounds.max.y-bounds.min.y;
const camera=new T.OrthographicCamera(-H*.62,H*.62,H*.63,-H*.63,.1,20);
camera.position.set(1.02,H*.93,3.9);camera.lookAt(0,bounds.min.y+H*.49,0);camera.updateProjectionMatrix();
hero.update(0,'Idle',true);
const paint=(k:number)=>{render.setViewport(k*(width+10),0,width,height);render.setScissor(k*(width+10),0,width,height);render.setScissorTest(true);render.render(scene,camera);};
paint(0);
hero.setIslandGarment(look);paint(1);
(document.body as HTMLElement).dataset.ready='model';
const worn=get(o=>o.userData.islandGarment);
const foot=body.skeleton.bones.find(o=>o.name.includes('forearmL'));if(!foot)throw Error('No walking forearm joint');
const before=foot.quaternion.clone();
for(let k=0;k<8;k++)hero.update(.09,'Walk');
if(foot.quaternion.angleTo(before)<.001||!worn||worn.skeleton!==body.skeleton)throw Error('Look lost walking rig');
document.body.dataset.walk='pass';

if(new URL(location.href).searchParams.has('roster')){
 for(const {id:rosterId} of ISLAND_HEROES){
  await hero.set(rosterId);
  if(!get(o=>!!o.geometry.getAttribute('_part')))throw Error('No shipping wardrobe: '+rosterId);
  for(const item of ISLAND_GARMENT_LOOKS){
   hero.setIslandGarment(item);
   const clothes=get(o=>o.userData.islandGarment===true),original=get(o=>!!o.geometry.getAttribute('_part'));
   if(!clothes||!original||clothes.skeleton!==original.skeleton)throw Error('Cannot dress '+rosterId+': '+item);
  }
 }
 document.body.dataset.roster=String(ISLAND_HEROES.length);
}
