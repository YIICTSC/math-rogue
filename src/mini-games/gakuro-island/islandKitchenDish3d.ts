import {BAKING_SUPPLIES,type BakingSupply} from './islandBakeryData';
import {FRUIT,isFruit} from './orchardData';
import * as T from 'three';
import {CROP_CATALOG,DISH_CATALOG,isBakeryDish,type DishId} from './farmCatalog';

/** Light-weight servings for the expanded cookbook. All are generated from
 * local shapes and recipe colors; no per-recipe asset download. */
export function makeIslandKitchenDish(id:DishId){
 const meal=DISH_CATALOG[id],root=new T.Group(),group=meal.group;
 const materials=new Map<string,T.Material>();
 const material=(color:string)=>{
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.8}));
  return materials.get(color)!;
 };
 const place=(geometry:T.BufferGeometry,color:string,x:number,y:number,z:number,rotation=0)=>{
  const piece=new T.Mesh(geometry,material(color));piece.position.set(x,y,z);piece.rotation.y=rotation;root.add(piece);
 };
 const plate=group==='soup'?'#88bdb7':group==='hot'?'#d49b6e':group==='fresh'?'#abd0a2':'#d6acd0';
 const colors=meal.ingredients.flatMap(([crop,count])=>Array.from({length:count},()=>(isFruit(crop)?FRUIT[crop]:Object.hasOwn(BAKING_SUPPLIES,crop)?BAKING_SUPPLIES[crop as BakingSupply]:CROP_CATALOG[crop as keyof typeof CROP_CATALOG]).color));
 place(new T.CylinderGeometry(.36,.31,.06,24),plate,0,.035,0);
 if(isBakeryDish(id)){
  const crust='#b26e38',top='#ddb170';
  const oval=(x:number,y:number,z:number,w:number,h:number,d:number,color:string)=>place(new T.SphereGeometry(1,14,10).scale(w,h,d),color,x,y,z);
  if(id==='mandarinRingBread'){
   place(new T.TorusGeometry(.165,.072,10,23).rotateX(-Math.PI/2),crust,0,.134,0);
   for(let i=0;i<9;i++){const a=i*Math.PI*2/9;oval(Math.cos(a)*.165,.188,Math.sin(a)*.165,.026,.014,.022,colors[1]);}
  }else if(id==='pearBraidedBread'){
   for(let i=0;i<5;i++){oval(i*.082-.16,.126,i%2===0?-.045:.045,.082,.064,.12,i%2?crust:top);}
   oval(.02,.173,0,.045,.021,.06,colors[1]);
  }else if(id==='eggplantTomatoPizza'||id==='potatoFlatbread'||id==='tomatoFocaccia'||id==='gardenOpenBread'){
   place(new T.CylinderGeometry(.286,.265,.067,20),crust,0,.105,0);
   place(new T.CylinderGeometry(.248,.252,.034,20),top,0,.146,0);
   for(let i=0;i<7;i++){
    const a=i*2.39996,r=.08+(i%4)*.037;
    oval(Math.cos(a)*r,.17,Math.sin(a)*r,.043,.014,.030,colors[1+i%(colors.length-1)]);
   }
  }else{
   for(let i=0;i<3;i++){
    const angle=i*Math.PI*2/3+.13,x=Math.cos(angle)*.123,z=Math.sin(angle)*.123;
    oval(x,.129,z,.101,.069,.093,crust);
    oval(x,.157,z,.095,.054,.086,top);
    oval(x+.015,.203,z,.040,.013,.022,colors[1]);
   }
  }
  return root;
 }

 if(group==='soup'){
  place(new T.CylinderGeometry(.32,.24,.13,24),plate,0,.104,0);
  place(new T.CylinderGeometry(.279,.279,.014,24),colors[0],0,.174,0);
  const lip=new T.TorusGeometry(.30,.022,8,24).rotateX(-Math.PI/2);
  place(lip,'#e6f1db',0,.175,0);
 }else{
  place(new T.CylinderGeometry(.281,.29,.023,24),'#fff0d3',0,.072,0);
 }
 for(let i=0;i<6;i++){
  const angle=i*Math.PI/3+.17,dis=group==='soup'?.13:group==='sweet'?.123:.156,c=colors[i%colors.length];
  const y=group==='soup'?.186:group==='sweet'?.14:.124;
  const g=group==='hot'?new T.CylinderGeometry(.089,.113,.06,9):
   new T.SphereGeometry(group==='sweet'?.092:.074,10,8).scale(1,group==='soup'?.28:group==='fresh'?.51:1,.76);
  place(g,c,Math.cos(angle)*dis,y,Math.sin(angle)*dis,angle);
 }
 if(group==='sweet')place(new T.SphereGeometry(.077,10,8),'#fff4df',0,.215,0);
 else for(let i=-1;i<=1;i++)place(new T.SphereGeometry(.048,9,6).scale(1,.27,.56),'#669b60',i*.050,group==='soup'?.203:.176,i*.027,i*.6);
 return root;
}
