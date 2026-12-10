import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {build} from 'esbuild';
const dir=await mkdtemp(join(process.cwd(),'.earth-buggy-test-')),file=join(dir,'test.mjs');
try{
 await build({stdin:{contents:`
  export * from './src/rpg/earthWorld/roadVehicleDimensions';
  export * from './src/rpg/earthWorld/roadBuggyGeometry';
  export * from './src/rpg/earthWorld/roadCarGeometry';
 `,resolveDir:process.cwd()},outfile:file,bundle:true,format:'esm',platform:'node',packages:'external'});
 const m=await import(file);
 const b=m.createRoadBuggyGeometry(), c=m.createRoadCarGeometry(),box=b?.boundingBox;
 assert(box&&c?.boundingBox);
 const {width,length,height,wheelbase}=m.EARTH_BUGGY_DIMENSIONS;
 const close=(a,b,eps=.014)=>assert(Math.abs(a-b)<eps,`expected ${a} to represent ${b}`);
 close(box.max.x-box.min.x,width);close(box.max.z-box.min.z,length);close(box.max.y-box.min.y,height);close(box.min.y,0);
 assert(box.max.y>c.boundingBox.max.y&&box.max.z-box.min.z<c.boundingBox.max.z-c.boundingBox.min.z);
 const wheels=m.roadBuggyWheelPositions();
 assert.equal(wheels.length,4);close(wheels[2][2]-wheels[0][2],wheelbase,.001);close(wheels[0][1],.368,.001);
 const seat=m.EARTH_BUGGY_DRIVER_SEAT,lamp=m.earthVehicleLampPosition('buggy');
 assert(seat.x>0&&seat.x<width/2&&seat.y>.60&&seat.y<height/2&&seat.z>0);
 assert(lamp.front>1.4&&lamp.front<length/2&&lamp.height>.6);
 for(const geo of [b,c]){
  assert(geo.attributes.position.count<25000);
  assert.equal(geo.attributes.position.count,geo.attributes.color.count);
  assert(geo.attributes.position.array.every(Number.isFinite));geo.dispose();
 }
 console.log('PASS metric buggy envelope, actual axle spacing and on-ground wheels; driver-seat/headlamp coordinates; coupe kept');
}finally{await rm(dir,{force:true,recursive:true});}
