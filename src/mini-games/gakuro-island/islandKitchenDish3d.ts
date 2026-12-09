import {FISH_CATALOG,type FishId} from './fishCatalog';
import {SEA_CATALOG,type SeaId} from './seaCatalog';
import {PANTRY_STOCK,isPantryItem} from './islandKitchenFamilies';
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
 const servingColor=(crop:(typeof meal.ingredients)[number][0])=>
  isFruit(crop)?FRUIT[crop].color:isPantryItem(crop)?PANTRY_STOCK[crop].color:Object.hasOwn(FISH_CATALOG,crop)?FISH_CATALOG[crop as FishId].color:
  Object.hasOwn(SEA_CATALOG,crop)?SEA_CATALOG[crop as SeaId].color:Object.hasOwn(BAKING_SUPPLIES,crop)?BAKING_SUPPLIES[crop as BakingSupply].color:
  Object.hasOwn(CROP_CATALOG,crop)?CROP_CATALOG[crop as keyof typeof CROP_CATALOG].color:'#d5b981';
 const colors=meal.ingredients.flatMap(([crop,count])=>Array.from({length:count},()=>servingColor(crop)));
 const ingredientColors=meal.ingredients.map(([crop])=>servingColor(crop));
 const garnishColor=(index:number)=>ingredientColors[index%ingredientColors.length]??'#d5b981';
 if('vessel'in meal){
  const orb=(x:number,y:number,z:number,w:number,h:number,d:number,color:string)=>place(new T.SphereGeometry(1,12,8).scale(w,h,d),color,x,y,z);
  const oval=(w:number,d:number,h:number,y:number,c:string)=>place(new T.CylinderGeometry(w,w*.88,h,24).scale(1,1,d/w),c,0,y,0);
  if(id==='freshWatermelonSlice'){
   oval(.35,.30,.055,.041,'#d4daa8');
   const segment=new T.Shape().moveTo(-.22,-.035).quadraticCurveTo(0,-.145,.22,-.035).lineTo(.03,.14).closePath();
   const rind=new T.ExtrudeGeometry(segment,{depth:.072,bevelEnabled:false}).rotateX(-Math.PI/2);
   place(rind,'#76a765',0,.079,0);
   const flesh=new T.ExtrudeGeometry(segment,{depth:.009,bevelEnabled:false}).rotateX(-Math.PI/2).scale(.91,1,.91);
   place(flesh,'#e46670',0,.154,.012);
   for(const [x,z] of [[-.12,.023],[-.07,-.022],[.015,.063],[.066,-.008],[.121,.035]])
    orb(x,.168,z,.011,.008,.016,'#50373b');
  }else if(id==='milkFriedKinakoRoll'){
   oval(.33,.28,.053,.044,'#e4d1ad');
   orb(0,.127,0,.223,.095,.100,'#b4773f');
   orb(0,.174,0,.192,.064,.084,'#dcaf68');
   for(let i=0;i<11;i++){
    const x=-.16+i*.032;orb(x,.218-Math.abs(x)*.12,Math.sin(i*2)*.055,.010,.006,.012,'#fff0b7');
   }
  }else if(meal.vessel==='tray'){
   place(new T.BoxGeometry(.70,.045,.62),'#aa7956',0,.045,0);
   place(new T.BoxGeometry(.66,.02,.58),'#e6c298',0,.075,0);
   const spots=[[-.177,-.12],[.174,-.12],[.012,.152]];
   for(let i=0;i<meal.ingredients.length;i++){
    const key=meal.ingredients[i][0];
    const [x,z]=spots[i]??[0,0];
    if(!Object.hasOwn(DISH_CATALOG,key)||key===id){
     if('chapter'in meal){
      place(new T.CylinderGeometry(.115,.096,.028,18),'#ddc5a0',x,.100,z);
      for(let i=0;i<3;i++)orb(x+Math.cos(i*2.1)*.047,.132,z+Math.sin(i*2.1)*.043,.049,.027,.036,colors[meal.ingredients.findIndex(([ingredient])=>ingredient===key)]??'#d5b981');
     }
     continue;
    }
    const dish=makeIslandKitchenDish(key as DishId);dish.scale.setScalar(.39);
    dish.position.set(x,.081,z);root.add(dish);
   }
  }else if(meal.vessel==='glass'||meal.vessel==='mug'){
   oval(.27,.27,.055,.035,'#d4ad83');oval(.128,.128,.226,.165,meal.vessel==='glass'?'#d9e8df':'#82a69a');
   const liquid=id==='watermelonJuice'?'#e57668':id==='peachMilkDrink'?'#fed7b2':id==='islandGreenTea'?'#8ea75b':
    id==='applePearJuice'?'#d6b66c':id==='mandarinGingerTea'?'#ddac60':
     new T.Color(garnishColor(0)).lerp(new T.Color(garnishColor(1)),.44).lerp(new T.Color('#e4ba83'),.28).getStyle();
   oval(.111,.111,.008,.281,liquid);
   // Reading a recipe in 3D should distinguish the fruit, leaves, or grains used in the drink.
   for(const [i,[ingredient,count]] of meal.ingredients.slice(0,3).entries()){
    const t=(i-1)*1.1,x=.074*Math.sin(t),z=.063*Math.cos(t);
    if(ingredient==='greenTeaLeaves')orb(x,.291,z,.037,.008,.071,garnishColor(i));
    else if(ingredient==='islandMilk')for(let n=0;n<count;n++)orb(x+(n-1)*.02,.292,z,.027,.008,.015,'#fff0d3');
    else for(let n=0;n<count;n++)orb(x+(n-1)*.026,.291,z,.024,.012,.031,garnishColor(i));
   }
   place(new T.TorusGeometry(.119,.013,6,20).rotateX(-Math.PI/2),'#e9f2dd',0,.282,0);
   if(meal.vessel==='mug')place(new T.TorusGeometry(.061,.017,8,16),'#82a69a',.135,.174,0);
   else{
    place(new T.BoxGeometry(.012,.15,.012),'#fbe9d6',-.042,.338,-.019);
    orb(.044,.28,.015,.025,.014,.022,'#eedab2');
   }
  }else if(meal.vessel==='triangle'){
   oval(.35,.32,.052,.04,'#a8bc95');
   const tri=new T.Shape().moveTo(-.18,-.081).quadraticCurveTo(-.17,.02,-.045,.15).quadraticCurveTo(0,.207,.052,.155).quadraticCurveTo(.17,.02,.181,-.081).quadraticCurveTo(.16,-.14,-.145,-.145).closePath();
   const piece=new T.ExtrudeGeometry(tri,{steps:1,depth:.083,bevelEnabled:true,bevelThickness:.018,bevelSize:.015,bevelSegments:1}).rotateX(-Math.PI/2);
   place(piece,'#f6eacb',0,.065,0);
   place(new T.BoxGeometry(.114,.016,.110),'#44685c',0,.162,.064);
   for(let i=0;i<7;i++)orb(-.076+i*.025,.162,.015-(i%2)*.05,.016,.012,.012,garnishColor(i));
  }else if(meal.vessel==='fish'){
   oval(.35,.29,.056,.044,'#a9bdac');
   const fillet=new T.Shape().moveTo(-.27,0).lineTo(-.34,-.12).lineTo(-.31,.12).lineTo(-.25,.04).quadraticCurveTo(-.12,.17,.25,.066).quadraticCurveTo(.34,0,.24,-.07).quadraticCurveTo(-.10,-.16,-.27,0).closePath();
   place(new T.ExtrudeGeometry(fillet,{depth:.043,steps:1,bevelEnabled:true,bevelThickness:.012,bevelSize:.006,bevelSegments:1}).rotateX(-Math.PI/2),colors[0],0,.087,0,.18);
   for(let i=0;i<6;i++)orb(-.17+i*.061,.151,i%2===0 ? .026 : -.032,.023,.015,.014,i%2===0?'#edd59a':colors[1]);
   orb(.273,.139,-.016,.017,.014,.012,'#52443a');
  }else if(meal.vessel==='roll'){
   oval(.35,.30,.052,.042,'#cfb98f');
   for(const [i,x] of [-.18,0,.18].entries()){
    place(new T.CylinderGeometry(.082,.08,.078,18),'#3f725d',x,.115,0);
    place(new T.CylinderGeometry(.067,.067,.010,18),'#efe4c5',x,.157,0);
    orb(x,.164,0,.036,.012,.032,garnishColor(i));
   }
  }else if(meal.vessel==='noodle'||meal.vessel==='noodlePan'){
   const pan=meal.vessel==='noodlePan';
   oval(.315,.28,.118,.096,pan?'#997856':'#8d9eab');
   oval(.267,.24,.018,.161,pan?'#d5a66a':'#b98b59');
   for(let row=0;row<7;row++){
    const pts=[];
    for(let i=0;i<9;i++)pts.push(new T.Vector3(-.186+i*.046,.177,(-.143+row*.046)+Math.sin(i*.9+row)*.018));
    place(new T.TubeGeometry(new T.CatmullRomCurve3(pts),12,.009,5,false),'#f4db9f',0,0,0);
   }
   for(let i=1;i<8;i++)orb(Math.cos(i*2.4)*.154,.199,Math.sin(i*2.4)*.115,.026,.016,.022,colors[1+i%(colors.length-1)]);
  }else if(meal.vessel==='riceCake'||meal.vessel==='skewer'||meal.vessel==='dessertCup'){
   oval(.35,.31,.052,.041,'#d6aed0');
   if(meal.vessel==='dessertCup'){
    if(id==='watermelonPearIce'){
     oval(.236,.220,.166,.149,'#f0e3d5');oval(.211,.194,.020,.238,'#f8dbca');
     orb(-.052,.258,-.024,.128,.089,.115,'#ff887d');orb(.074,.255,.041,.088,.075,.079,'#faf0cb');
     for(const [x,z,y] of [[-.11,-.06,.324],[-.06,-.08,.343],[-.12,0,.330],[-.03,.024,.324]]){
      orb(x,y,z,.011,.008,.019,'#75414a');
     }
     for(let i=0;i<3;i++)place(new T.BoxGeometry(.087,.032,.044),'#ffcf86',.110-i*.042,.290,-.093+i*.028,.28-i*.14);
     const wedge=new T.Shape().moveTo(-.082,0).quadraticCurveTo(0,-.045,.087,0).lineTo(.002,.112).closePath();
     const part=new T.ExtrudeGeometry(wedge,{steps:1,depth:.019,bevelEnabled:false});
     place(part,'#e75968',-.168,.258,.040,.17);
     place(new T.BoxGeometry(.167,.019,.032),'#6fbb79',-.168,.258,.041,.17);
    }else{
     oval(.172,.172,.164,.151,'#d1cbc4');oval(.156,.156,.025,.246,colors[0]);orb(.042,.269,.015,.065,.043,.055,colors[1]);
     orb(-.052,.261,-.055,.039,.028,.029,'#fff0cd');
    }
   }else{
    if(meal.vessel==='skewer')place(new T.BoxGeometry(.55,.012,.020),'#b58e64',0,.113,0);
    for(const [i,x]of [-.172,0,.172].entries()){
     orb(x,.123,0,.080,.074,.086,i===1?colors[1]:'#f8e9cc');
     orb(x,.185,-.014,.028,.016,.024,garnishColor(i));
    }
   }
  }else if(meal.vessel==='rice'||meal.vessel==='ricePan'||meal.vessel==='broth'){
   const broth=meal.vessel==='broth',pan=meal.vessel==='ricePan',bowl=broth?'#7b5a52':pan?'#c58d5d':'#7da69a';
   oval(.313,.30,.126,.095,bowl);oval(.288,.275,.016,.159,'#f3e6c9');
   oval(.257,.245,.02,.174,broth?colors.at(-1)??'#9e6f48':id==='pumpkinRicePorridge'?'#dca46d':'#f2e4bd');
   for(let i=0;i<12;i++){
    const t=i*2.4,r=.209*Math.sqrt((i+1)/12);
    const tint=ingredientColors.length>1&&i%3!==0?garnishColor(i-Math.floor(i/3)):'#faf0d4';
    orb(Math.cos(t)*r,.181,Math.sin(t)*r,broth ? .029 : .026,.014,.020,tint);
   }
  }else{
   oval(.35,.28,.050,.039,'#b7c3a3');oval(.267,.205,.021,.070,'#fcecd2');
   for(let i=0;i<8;i++){
    const t=i*2.4,r=.168*Math.sqrt((i+1)/8);
    orb(Math.cos(t)*r,.112,Math.sin(t)*r,.066,.057,.048,garnishColor(i));
    if(i<meal.ingredients.length){
     const [,count]=meal.ingredients[i];for(let j=0;j<count;j++)orb(Math.cos(t)*r+(j-1)*.036,.148,Math.sin(t)*r,.021,.015,.016,garnishColor(i+1));
    }
   }
  }
  return root;
 }
 place(new T.CylinderGeometry(.36,.31,.06,24),plate,0,.035,0);
 if(isBakeryDish(id)){
  const crust='#b26e38',top='#ddb170';
  const oval=(x:number,y:number,z:number,w:number,h:number,d:number,color:string)=>place(new T.SphereGeometry(1,14,10).scale(w,h,d),color,x,y,z);
  if('breadForm' in meal){
   const form=meal.breadForm;
   if(form==='twist'){
    for(let sign of [-1,1]){
     const curve=new T.CatmullRomCurve3(Array.from({length:20},(_,i)=>{
      const t=i/19,a=t*Math.PI*3.3;
      return new T.Vector3(-.225+t*.45,.13+Math.cos(a)*.025*sign,Math.sin(a)*.055*sign);
     }));
     place(new T.TubeGeometry(curve,24,.058,9,false),sign>0?crust:top,0,0,0);
     for(let i=0;i<6;i++){const p=curve.getPoint(.08+i*.165);oval(p.x,p.y+.047,p.z,.018,.007,.018,colors[1+i%(colors.length-1)]);}
    }
   }else if(form==='ring'){
    place(new T.TorusGeometry(.17,.066,9,24).rotateX(-Math.PI/2),top,0,.139,0);
    for(let i=0;i<11;i++){const a=i*Math.PI*2/11;oval(Math.cos(a)*.17,.193,Math.sin(a)*.17,.025,.014,.023,colors[1+i%(colors.length-1)]);}
   }else if(form==='flat'||form==='scone'){
    const flat=form==='flat';
    place(new T.CylinderGeometry(flat?.264:.184,flat?.275:.156,flat?.073:.12,flat?19:6),crust,0,.138,0);
    place(new T.CylinderGeometry(flat?.248:.163,flat?.261:.171,.021,flat?19:6),top,0,flat?.182:.203,0);
    for(let i=0;i<7;i++){const a=i*2.39,r=.05+(i%4)*(flat?.044:.026);oval(Math.cos(a)*r,flat?.196:.219,Math.sin(a)*r,.041,.011,.024,colors[1+i%(colors.length-1)]);}
   }else if(form==='half'||form==='pocket'){
    const p=new T.Shape().moveTo(-.233,0).quadraticCurveTo(0,.243,.233,0).quadraticCurveTo(.04,-.109,-.233,0).closePath();
    place(new T.ExtrudeGeometry(p,{depth:.07,bevelEnabled:true,bevelSegments:2,bevelSize:.016,bevelThickness:.014}).rotateX(-Math.PI/2),top,0,.096,0);
    for(let i=0;i<8;i++){const x=-.184+i*.052;oval(x,.168,.008+(1-Math.abs(x)*4)*.038,.025,.010,.023,i%2?crust:colors[1]);}
    if(form==='pocket')for(let i=0;i<4;i++)oval(-.075+i*.05,.179,-.083,.034,.016,.028,colors[1+i%(colors.length-1)]);
   }else if(form==='pull'){
    for(let i=0;i<6;i++){const x=(i%3-1)*.10,z=(Math.floor(i/3)-.5)*.105;oval(x,.146,z,.095,.085,.082,i%2?crust:top);oval(x,.217,z,.024,.01,.018,garnishColor(i));}
   }else{
    oval(0,.15,0,.247,.101,.092,crust);oval(0,.178,0,.229,.075,.087,top);
    for(let i=0;i<5;i++)oval(-.156+i*.078,.224,.014,.037,.010,.039,colors[1+i%(colors.length-1)]);
   }
  }else if(id==='mandarinRingBread'){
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

 if(id==='strawberryJam'){
  place(new T.CylinderGeometry(.175,.207,.235,22),'#ad4a62',0,.179,0);
  place(new T.CylinderGeometry(.199,.199,.059,22),'#f7cca1',0,.324,0);
  place(new T.CylinderGeometry(.206,.206,.061,16),'#be697b',0,.371,0);
  place(new T.TorusGeometry(.166,.012,8,22).rotateX(-Math.PI/2),'#ffd8b6',0,.407,0);
  for(let i=0;i<6;i++){const theta=i*2.40;place(new T.SphereGeometry(.023,8,6).scale(1,.25,1),i%2?'#fde3ca':'#8e4658',.107*Math.cos(theta),.406,.107*Math.sin(theta));}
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
