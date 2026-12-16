import type {CartItem} from '../voxelCatalog';

export type RailVehiclePart={x:number;y:number;z:number;width:number;height:number;depth:number;color:string};
const part=(x:number,y:number,z:number,width:number,height:number,depth:number,color:string):RailVehiclePart=>({x,y,z,width,height,depth,color});
export function earthRailVehicleColor(kind?:CartItem){
 switch(kind){
  case 'minecart_engine':return '#247b77';
  case 'minecart_chest':return '#ac663a';
  case 'minecart_hopper':return '#738691';
  case 'minecart_work':return '#b59a4b';
  default:return '#b9d2da';
 }
}

/** One track cell per vehicle; original compact carts, no real operator branding.
 * Open top and central space preserve the existing rider and camera geometry. */
export function earthRailVehicleParts(kind?:CartItem):RailVehiclePart[]{
 const body=earthRailVehicleColor(kind),dark='#30383f',silver='#dce3df';
 const parts=[part(0,.16,0,.82,.18,.94,dark),part(0,.29,0,.83,.10,.92,body)];
 for(const x of [-.33,.33])for(const z of [-.30,.30])parts.push(part(x,.11,z,.14,.17,.22,'#171f26'));
 for(const x of [-.39,.39])parts.push(part(x,.46,0,.08,.26,.90,body),part(x,.62,0,.08,.05,.90,silver));
 for(const z of [-.43,.43])parts.push(part(0,.46,z,.72,.26,.08,body));
 if(kind==='minecart_engine'){
  parts.push(part(0,.56,-.27,.58,.36,.33,'#345e65'),part(0,.76,-.27,.62,.06,.37,silver));
  for(const x of [-.22,.22])parts.push(part(x,.47,-.48,.12,.09,.025,'#ffe8af'));
  parts.push(part(0,.47,.47,.22,.07,.025,'#b54c4a'));
 }else if(kind==='minecart_chest'){
  parts.push(part(0,.49,.13,.61,.29,.46,'#694b32'),part(0,.65,.13,.65,.06,.49,'#a57c48'),part(0,.53,-.11,.10,.10,.035,'#dac591'));
 }else if(kind==='minecart_hopper'){
  parts.push(part(0,.41,0,.5,.18,.60,dark),part(0,.54,0,.54,.05,.65,'#97a6a9'));
 }else if(kind==='minecart_work'){
  parts.push(part(0,.49,.17,.62,.26,.36,'#77583b'),part(0,.64,.17,.68,.05,.40,'#d4bd84'));
 }else{
  for(const z of [-.24,.24])parts.push(part(0,.39,z,.55,.12,.20,'#526a7e'));
 }
 return parts;
}
