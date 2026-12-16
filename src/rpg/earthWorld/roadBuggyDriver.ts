import * as T from 'three';
import type {World} from '../engine';
import {ProtagonistModel} from '../../three/protagonistModel';
import {rpgProtagonist} from '../../three/protagonistCatalog';
import {EARTH_BUGGY_DRIVER_SEAT} from './roadVehicleDimensions';

/** Until the selected GLB is ready, use a seated 3D placeholder, not a
 * standing character or an empty car. The existing kart rig supplies the
 * bent knees/arms, but the pelvis is aligned to this vehicle's own seat. */
export class RoadBuggyDriver {
 readonly root=new T.Group();
 private readonly driver=new ProtagonistModel(true);
 private readonly placeholder=new T.Group();
 private readonly cube=new T.BoxGeometry(1,1,1);
 private readonly shades=new Map<string,T.MeshStandardMaterial>();
 private fitted=false;
 private identity:ReturnType<typeof rpgProtagonist>;
 constructor(){
  const {x,y,z}=EARTH_BUGGY_DRIVER_SEAT;
  this.root.name='buggy-driver-seat';this.root.position.set(x,y,z);this.root.visible=false;
  this.driver.root.rotation.y=Math.PI;this.driver.root.scale.setScalar(.71);
  this.root.add(this.driver.root,this.placeholder);
  const box=(c:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,rx=0)=>{
   if(!this.shades.has(c))this.shades.set(c,new T.MeshStandardMaterial({color:c,roughness:.82}));
   const part=new T.Mesh(this.cube,this.shades.get(c));
   part.position.set(x,y,z);part.scale.set(sx,sy,sz);part.rotation.x=rx;part.castShadow=true;this.placeholder.add(part);
  };
  box('#2e6577',0,.251,-.032,.354,.436,.248,-.08);
  box('#edbe93',0,.602,-.072,.308,.285,.272);
  box('#4b3736',0,.746,-.050,.324,.107,.298);
  box('#4b3736',0,.621,.055,.305,.223,.071);
  for(const side of [-1,1]){
   box('#312b2a',side*.068,.635,-.212,.035,.043,.014);
   box('#3c4a61',side*.097,.015,-.176,.159,.155,.32);
   box('#334353',side*.102,-.156,-.331,.137,.329,.145,-.22);
   box('#262e30',side*.102,-.303,-.383,.143,.096,.230);
   box('#2e6577',side*.213,.257,-.136,.12,.249,.133,.64);
   box('#edbe93',side*.126,.285,-.389,.118,.108,.277,.04);
  }
 }
 update(rider:World['players'][string]|undefined,show:boolean){
  const id=rpgProtagonist(rider?.profile,!!rider?.hero);
  if(rider&&id!==this.identity){
   this.identity=id;this.fitted=false;this.driver.root.position.set(0,0,0);void this.driver.set(id);
  }
  this.root.visible=!!rider&&show;
  if(!this.root.visible)return 'hidden' as const;
  if(this.driver.ready&&!this.fitted){
   this.driver.update(0,'Idle',true);
   // A higher bucket-seat bend keeps the driver's shoes in the footwell.
   for(const side of ['L','R']){this.driver.pose('thigh.'+side,-1.24);this.driver.pose('shin.'+side,1.7);}
   const pelvis=this.driver.root.getObjectByName('pelvis');
   if(pelvis){
    this.root.updateWorldMatrix(true,false);
    const point=this.root.worldToLocal(pelvis.getWorldPosition(new T.Vector3()));
    this.driver.root.position.sub(point);
    this.fitted=true;
   }
  }
  this.driver.root.visible=this.fitted;this.placeholder.visible=!this.fitted;
  return this.fitted?'protagonist' as const:'fallback' as const;
 }
 get protagonist(){return this.identity;}
 dispose(){
  this.driver.dispose();this.cube.dispose();this.shades.forEach(m=>m.dispose());this.root.removeFromParent();
 }
}
