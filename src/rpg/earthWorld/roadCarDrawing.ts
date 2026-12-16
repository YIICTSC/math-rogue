import {roadVehicleKind} from './roadVehicle';
import type {World} from '../engine';
import {earthRoadCarParts,roadCarAngle,visibleRoadCar} from './roadCarModel';

type Bounds={minX:number;minY:number;maxX:number;maxY:number};
const topParts=earthRoadCarParts().sort((a,b)=>(a.y+a.height/2)-(b.y+b.height/2));

/** Draw the top projection of the same car geometry as WebGL. */
export function drawRoadCar(c:CanvasRenderingContext2D,w:World,tile:number,bounds:Bounds,height?:number,overview=false){
 const car=visibleRoadCar(w);
 if(!car||car.x<bounds.minX||car.x>=bounds.maxX||car.z<bounds.minY||car.z>=bounds.maxY||
    height!==undefined&&Math.abs(car.y-height)>.55)return false;
 const buggy=roadVehicleKind(car)==='buggy';
 c.save();c.translate(car.x*tile,car.z*tile);c.rotate(roadCarAngle(car.heading));
 if(overview){
  c.fillStyle=buggy?'#72dfca':'#ffcb80';c.strokeStyle='#28333c';c.lineWidth=tile*.08;
  c.beginPath();c.moveTo(0,-tile*1.2);c.lineTo(tile*.7,tile*.8);c.lineTo(-tile*.7,tile*.8);c.closePath();c.fill();c.stroke();
 }else if(buggy){
  c.scale(tile,tile);
  c.fillStyle='#202623';
  for(const x of [-.48,.25])for(const z of [-.46,.15])c.fillRect(x,z,.23,.31);
  c.fillStyle='#202c31';c.fillRect(-.265,-.41,.53,.82);
  c.fillStyle='#f2b64b';c.fillRect(-.26,-.435,.52,.26);c.fillRect(-.24,.28,.48,.16);
  c.strokeStyle='#49d8c0';c.lineWidth=.053;c.strokeRect(-.26,-.14,.52,.37);
  c.fillStyle='#8e9b92';for(const x of [-.19,.025])c.fillRect(x,.03,.165,.14);
 }else{
  c.scale(tile,tile);
  for(const p of topParts){c.fillStyle=p.color;c.fillRect(p.x-p.width/2,p.z-p.depth/2,p.width,p.depth);}
  // Keep windows recognizable even from directly above.
  c.fillStyle='#85bdce';c.fillRect(-.27,-.25,.54,.09);c.fillRect(-.27,.33,.54,.07);
  c.fillStyle='#fff1b4';for(const x of [-.31,.17])c.fillRect(x,-.49,.14,.06);
  c.fillStyle='#8d2229';for(const x of [-.31,.17])c.fillRect(x,.43,.14,.06);
 }
 c.restore();return true;
}
