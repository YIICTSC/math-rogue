import * as T from 'three';
import type {IslandFieldStationId} from './islandFieldStations';

export function makeIslandFieldStationView(
 id:IslandFieldStationId,own:(geometry:T.BufferGeometry)=>T.BufferGeometry,paint:(material:T.Material)=>T.Material,
){
 const group=new T.Group();
 const box=(color:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{
   const m=new T.Mesh(own(new T.BoxGeometry(w,h,d)),paint(new T.MeshLambertMaterial({color})));
   m.position.set(x,y,z);group.add(m);return m;
 };
 if(id==='board'){
   for(const x of [-.29,.29])box('#714e36',x,.44,0,.10,.88,.12);
   box('#583b26',0,.80,0,.78,.54,.12);
   box('#a28252',0,.80,.07,.70,.46,.027);
   box('#34867c',0,1.10,0,.87,.09,.27);
   box('#fff1c7',-.14,.84,.09,.20,.26,.018).rotation.z=.06;
   box('#c8f2d4',.15,.76,.09,.22,.22,.018).rotation.z=-.09;
   for(const y of [.78,.84,.90])box('#b3a27a',-.14,y,.106,.13,.013,.008);
 }else{
   box('#304d55',0,.24,0,.14,.48,.15);
   box('#bf4745',0,.63,0,.52,.38,.30);
   box('#e96d5d',0,.84,-.005,.56,.10,.34);
   box('#782d37',0,.71,.158,.32,.06,.015);
   box('#fff1d4',0,.57,.16,.18,.10,.015);
   box('#cf7759',0,.58,.171,.11,.016,.008);
   box('#ede0bb',.30,.79,-.05,.04,.25,.06);
   box('#f4b44b',.31,.90,-.01,.06,.10,.13);
 }
 return group;
}

export function drawIslandFieldStation2d(ctx:CanvasRenderingContext2D,id:IslandFieldStationId,x:number,y:number,u:number){
 const rect=(color:string,a:number,b:number,w:number,h:number)=>{ctx.fillStyle=color;ctx.fillRect(x+a*u,y+b*u,w*u,h*u);};
 if(id==='board'){
   rect('#6b462d',-.33,-.17,.09,.50);rect('#6b462d',.24,-.17,.09,.50);
   rect('#585b49',-.41,-.39,.82,.61);rect('#49938b',-.38,-.36,.76,.54);
   rect('#fff1c7',-.28,-.23,.21,.29);rect('#c8f2d4',.05,-.19,.22,.28);
 }else{
   rect('#304d55',-.07,.00,.14,.36);
   rect('#c84745',-.29,-.32,.58,.51);rect('#e96d5d',-.32,-.35,.64,.13);
   rect('#702d36',-.18,-.13,.36,.074);rect('#fff1d4',-.10,-.02,.20,.12);
   rect('#efb348',.31,-.29,.09,.16);
 }
}
