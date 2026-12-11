import { activeCourseMaterials, availableCourseMaterial } from './courseMaterials';
import {fromWorldXYZ,toWorldXYZ} from './worldAxes';
import type { Adventurer, World } from '../engine';
import { activityBusy } from '../activities';
import { biomeAt } from '../biomes';
import { blueprintCost, captureBlueprint, normalizeBlueprint, transformBlueprint, type Blueprint } from '../blueprints';
import { fillCreativeStock } from '../creative';
import { energyOf } from '../energy';
import { ranchPosition } from '../farm/animalLook';
import { animalById, cropById } from '../farm/catalog';
import { plotPosition } from '../farm/land';
import { applyFarm, farmBusy, ownFarm, validFarmMachineJob, type FarmAction } from '../farm/model';
import { lifePlayer } from '../life';
import { visibleWildlife } from '../lifestyle/wildlife';
import {
  canStore, clearControllerOutputs, inspectMachine, machineCartSpeed, machineStorage, ridingCart, setControllerOutput, transferMachineStock,
  type MachineCommand,
} from '../machinery';
import { canPauseAutomation } from '../machineryParts';
import { buildingSupport, isClimbingBlock } from '../buildingPhysics';
import { inRealm, type RealmId } from '../realmTerrain';
import { commitRealm, realmView } from '../realms';
import { sandboxAllows } from '../sandboxAccess';
import { calendar } from '../town/model';
import { traveling } from '../transport';
import {
  applyVoxel, blockAt, bodyClear, EYE_HEIGHT, floorAt, miningCost, playerHeight,
  protectedVoxel, terrainHeight, voxelPlaceCost, voxelWater, voxelWorldContains, voxelWorldReady, worldMinY, worldMaxY,
} from '../voxel';
import { ALL_MATERIAL_NAMES, VOXEL_CATALOG, type CatalogBlock, type VoxelItem } from '../voxelCatalog';
import { landscapeRegion, legacyRegion } from '../worldLandscape';
import {earthGeo,earthXY,inEarthWorld} from '../earthWorld/atlas';
import {earthColumn} from '../earthWorld/atlasRuntime';
import {
  LAB_LIMITS, cellKey, cellPlus, gridCell, labDistance, labError, labPosition, sameCell,
  type LabPosition, type LabValue,
} from './program';
import { count, type LabRuntime, type LabWork } from './runtime';
import { labBox, labLine, labShape } from './shapes';
import {LAB_DIRECTIONS,type LabDirection} from './catalog';

export const AGENT_POSES = ['idle','walk','run','turn','jump','mine','build','collect','carry','press','done',
  'cheer','puzzled','error','charge','sleep'] as const;
export type AgentPose = typeof AGENT_POSES[number];
export interface CodeLabAgent {
  cell: LabPosition;
  realm?: RealmId;
  facing: number;
  lookPitch?: -1|0|1;
  pose: AgentPose;
  color: 'jade' | 'amber' | 'violet';
  tool: boolean;
  selected: CatalogBlock;
  changedAt: number;
  workGesture?: {kind:'mine'|'build'; at:number; block?:CatalogBlock};
}
export type LabGameTarget = { cell: LabPosition; name: string; collected?: true };
export type LabGameNpc = { cell:LabPosition; name:string; dialogue:string };
export type LabBuildingGoal = {origin:LabPosition;width:number;depth:number;height:number};
export interface LabGame {
  endsAt: number;
  score: number;
  outcome: '' | 'won' | 'lost';
  targets: LabGameTarget[];
  goal?: LabPosition;
  building?: LabBuildingGoal;
  duration?: number;
  requiredScore?:number;
  npcs?:LabGameNpc[];
}
export interface LabWorldOptions {
  materials?: ReadonlySet<string>;
  range?: {left:number;right:number;front:number;back:number};
  blueprints?: Blueprint[];
}
const vectors = [{x:0,y:0,z:-1},{x:1,y:0,z:0},{x:0,y:0,z:1},{x:-1,y:0,z:0}];
export const forwardCell = (cell:LabPosition,facing:number) => cellPlus(gridCell(cell),vectors[facing&3]);
const centered = (cell:LabPosition) => ({x:cell.x+.5,y:cell.y,z:cell.z+.5});
const parseCell = (key:string) => {
  const [x,y,z]=key.split(',').map(Number);
  return {x,y,z};
};
export function labPlayerPosition(world:World,p:Adventurer) {
  return {x:Math.floor(p.position3D?.x??p.x),y:playerHeight(world,p),z:Math.floor(p.position3D?.z??p.y)};
}
const relative = (direction:number,front:number,right:number,up:number) => ({
  x:front*vectors[direction&3].x+right*vectors[(direction+1)&3].x,
  y:up,z:front*vectors[direction&3].z+right*vectors[(direction+1)&3].z,
});
export function labDirectionVector(direction:unknown,pitch:CodeLabAgent['lookPitch']=0):[number,number,number]{
 if(!(LAB_DIRECTIONS as readonly unknown[]).includes(direction))labError('type','direction');
 switch(direction as LabDirection){case 'forward':return pitch?[0,0,pitch]:[1,0,0];case 'back':return pitch?[0,0,-pitch]:[-1,0,0];case 'up':return [0,0,1];case 'down':return [0,0,-1];case 'left':return [0,-1,0];case 'right':return [0,1,0];}
 return labError('type','direction');
}
const assetBlock = (id:unknown): id is CatalogBlock => typeof id==='string' && Object.hasOwn(VOXEL_CATALOG,id);
const materialItem = (id:unknown): id is VoxelItem => typeof id==='string' && Object.hasOwn(ALL_MATERIAL_NAMES,id);
export function inLabWorld(world:World,{x,y,z}:LabPosition) {
  return voxelWorldContains(world,x,z) && y>worldMinY(world) && y<=worldMaxY(world);
}
export function canUseCodeLab(world:World, player:Adventurer, allowFlight=false) {
  return world.started&&!world.ended&&world.gameMode==='COOP'&&!player.spectator&&!player.nativeScene&&
    !player.life?.indoors&&(!player.creativeFlight||(allowFlight&&!!world.creative))&&!farmBusy(world,player)&&!activityBusy(world,player)&&
    !traveling(world,player)&&!ridingCart(world,player.id)&&!world.town?.encounters?.[player.id]&&
    !world.town?.cooking[player.id]&&!(world.town?.dreams[player.id]&&!world.town.dreams[player.id].finished);
}
export function checkedAgent(raw:unknown,world:World): CodeLabAgent | undefined {
  const a=raw as CodeLabAgent|undefined;
  if(!a||!labPosition(a.cell)||!Number.isSafeInteger(a.cell.x)||!Number.isSafeInteger(a.cell.z)||
    a.cell.y<=worldMinY(world)||a.cell.y>worldMaxY(world)||!Number.isInteger(a.facing)||a.facing<0||a.facing>3||
    !['jade','amber','violet'].includes(a.color)||typeof a.tool!=='boolean'||!assetBlock(a.selected))return undefined;
  const {realm,...agent}=a;
  const resting={...agent,...(realm!=null?{realm}:{}),pose:'sleep' as const,changedAt:0};
  if(resting.lookPitch!==-1&&resting.lookPitch!==1)delete resting.lookPitch;
  delete resting.workGesture;
  return resting;
}

/** A narrow facade over the same world functions used by hands-on play. It never accepts raw RPG Actions. */
export class LabWorld {
  builder?: LabPosition;
  marked?: LabPosition;
  builderFacing = 0;
  placements = new Map<string, CatalogBlock>();
  breaks = new Set<string>();
  materials = new Map<string, number>();
  readonly blueprints = new Map<string,Blueprint>();
  readonly controllers = new Set<string>();
  game?: LabGame;

  constructor(readonly root: World, readonly owner: Adventurer, readonly realm = owner.realm?.id, private options: LabWorldOptions = {}) {
    for(const doc of options.blueprints??[])this.blueprints.set(doc.name,doc);
  }
  get world() { return realmView(this.root,this.realm); }
  get agent() { return this.owner.codeLabAgent?.realm===this.realm?this.owner.codeLabAgent:undefined; }
  get playerPosition() { return labPlayerPosition(this.world,this.owner); }
  // Flight is an observation camera: keep the work radius around the nearby ground,
  // never around unsupported air. Horizontal distance and all edit rules still apply.
  get position() {
    const world=this.world,actual=labPlayerPosition(world,this.owner);
    if(!world.creative||!this.owner.creativeFlight)return actual;
    const terrain=terrainHeight(world,actual.x,actual.z);
    return {...actual,y:floorAt(world,actual.x,actual.z,Math.min(actual.y,terrain+1))??terrain};
  }
  get builderPosition() { return this.builder??this.position; }
  setPose(pose:AgentPose,now:number,block?:CatalogBlock) {
    const agent=this.agent;
    if(!agent)return;
    agent.pose=pose;agent.changedAt=now;this.root.revision++;
    if(pose==='mine'||pose==='build')agent.workGesture={kind:pose,at:now,block};
  }
  finish(pose:AgentPose,now:number) {
    this.setPose(pose,now);
  }
  clearPorts() {
    const world=this.world;
    clearControllerOutputs(world,this.owner.id,this.controllers);
    this.controllers.clear();
    this.commit(world);
  }
  private commit(world:World) {
    if(world===this.root)return;
    if(this.realm){commitRealm(this.root,this.realm,world);return;}
    this.root.revision=world.revision;
    this.root.voxels=world.voxels;
    this.root.sandbox=world.sandbox;
    this.root.logs=world.logs;
  }
  private readable(cell:LabPosition) {
    const world=this.world,p=this.owner;
    if(!inLabWorld(world,cell)||!sandboxAllows(world,p.id,gridCell(cell),'device'))return false;
    const position=this.position, agent=this.agent?.cell;
    return labDistance(cell,position)<=LAB_LIMITS.radius || !!agent&&
      labDistance(agent,position)<=LAB_LIMITS.radius&&labDistance(cell,agent)<=4.5;
  }
  private requireCell(position:LabPosition, mutation = false) {
    const cell=gridCell(position);
    if(!inLabWorld(this.world,cell)||!sandboxAllows(this.world,this.owner.id,cell,mutation?'build':'device'))labError('protected');
    if(this.world.earthProject&&!voxelWorldReady(this.world,cell.x,cell.z))labError('notReady');
    if(mutation&&!this.inGroup(cell))labError('classroom');
    if(!this.readable(cell))labError('distance');
    return cell;
  }
  private inGroup(cell:LabPosition) {
    const rule=this.options.range;
    return !rule||cell.x>=rule.left&&cell.x<=rule.right&&cell.z>=rule.front&&cell.z<=rule.back;
  }
  private material(id:unknown) {
    if(!assetBlock(id))labError('materials',String(id));
    if(this.options.materials&&!this.options.materials.has(id))labError('classroom',id);
    return id;
  }
  private arePlayersClear(cell:LabPosition) {
    return !Object.values(this.world.players).some(p=>!p.spectator&&
      Math.floor(p.position3D?.x??p.x)===cell.x&&Math.floor(p.position3D?.z??p.y)===cell.z&&
      Math.abs(playerHeight(this.world,p)-cell.y)<1.5);
  }
  private walkFloor(cell:LabPosition,feet:number,step=1) {
    const world=this.world;
    if(!inLabWorld(world,cell)||!this.inGroup(cell)||!sandboxAllows(world,this.owner.id,cell,'device'))return null;
    const top=floorAt(world,cell.x,cell.z,feet+step,feet-2);
    if(top===null||voxelWater(world,cell.x,cell.z,top)&&!bodyClear(world,cell.x,cell.z,top,top+1.25))return null;
    const dest={...cell,y:top};
    if(!this.arePlayersClear(dest))return null;
    return dest;
  }
  private agentOrFail() {
    return this.agent??labError('notReady');
  }
  private checkAssets(world:World,cell:LabPosition,p:Adventurer,what:CatalogBlock | undefined,now:number) {
    if(protectedVoxel(world,cell.x,cell.z)||!sandboxAllows(world,p.id,cell,what?'build':'break'))labError('protected');
    if(!what&&wasMachineOwnedByOther(world,cell,p.id))labError('protected');
    const current=blockAt(world,cell.x,cell.y,cell.z);
    const bag=lifePlayer(p).bag;
    const course=activeCourseMaterials(world,p,now);
    if(what&&current)labError('blocked',current);
    if(!what&&!current)labError('empty');
    if(what&&!(availableCourseMaterial(course,p.id,what)??bag[what]??0))labError('materials',what);
    const need=what?voxelPlaceCost(world,p):current?miningCost(current,p,world):0;
    if(energyOf(p.life)+1e-8<need)labError('energy');
    const agent=this.agent;
    if(what&&agent&&gridCell(agent.cell).y===cell.y&&sameCell(gridCell(agent.cell),cell))labError('blocked');
    if(!applyVoxel(world,p,what?{type:'voxel-place',...cell,block:what,rotation:agent?.facing??this.builderFacing}:{type:'voxel-break',...cell},now,
      agent?centered(agent.cell):undefined) || blockAt(world,cell.x,cell.y,cell.z)===current)labError('blocked',cellKey(cell));
    if(what){
      this.placements.set(cellKey(cell),what);
      this.materials.set(what,(this.materials.get(what)??0)+1);
    }else{
      this.breaks.add(cellKey(cell));
      this.placements.delete(cellKey(cell));
    }
    if(world.creative&&!course)fillCreativeStock(p,Boolean(world.codeLabClassroom||world.codeLabPractice));
    this.commit(world);
    this.setPose(what?'build':'mine',now,what);
  }
  private *edit(raw:LabPosition,what:CatalogBlock|undefined,vm:LabRuntime):LabWork {
    if(this.placements.size>=LAB_LIMITS.buildCells||this.breaks.size>=LAB_LIMITS.buildCells)labError('limit');
    const world=this.world, p=this.owner, cell=this.requireCell(raw,true);
    const origin=centered(this.agent?.cell??this.position);
    if(labDistance({...origin,y:origin.y+EYE_HEIGHT},centered({...cell,y:cell.y+.5}))>4.5)labError('distance');
    const cooldown=(p.voxelAt??0)+220;
    if(vm.now<cooldown)yield {until:cooldown};
    this.checkAssets(world,cell,p,what,vm.now);
    return null;
  }
  private *build(cells:LabPosition[],id:string,vm:LabRuntime,replace?:string):LabWork {
    const block=this.material(id);
    const targets=cells.filter(cell=>replace===undefined||blockAt(this.world,cell.x,cell.y,cell.z)===replace);
    if(targets.length+this.placements.size>LAB_LIMITS.buildCells)labError('limit');
    const world=this.world,p=this.owner;
    const stock=availableCourseMaterial(activeCourseMaterials(world,p,vm.now),p.id,block);
    if((stock!==undefined||!world.creative)&&(stock??p.life?.bag[block]??0)<targets.length)labError('materials',block);
    // Check the whole target set for permissions before making any edits.
    for(const cell of targets){this.requireCell(cell,true);if(protectedVoxel(this.world,cell.x,cell.z))labError('protected');}
    let waiting=targets;
    while(waiting.length){
      const next:LabPosition[]=[];
      for(const cell of waiting){
        yield {};
        const {x,y,z}=cell;
        const supports=[[x,y-1,z],[x-1,y,z],[x+1,y,z],[x,y,z-1],[x,y,z+1]];
        if(!supports.some(([x,y,z])=>buildingSupport(blockAt(this.world,x,y,z)))){next.push(cell);continue;}
        if(replace!==undefined)yield* this.edit(cell,undefined,vm);
        yield* this.edit(cell,block,vm);
      }
      if(next.length===waiting.length)labError('blocked',cellKey(next[0]));
      waiting=next;
    }
    return null;
  }
  private step(cell:LabPosition,direction:number,pose:AgentPose,now:number) {
    const a=this.agentOrFail();
    a.cell=cell;a.facing=direction&3;
    this.setPose(pose,now);
  }
  private *move(front:number,right:number,up:number,vm:LabRuntime,jump=false):LabWork {
    const a=this.agentOrFail();
    for(const n of [front,right,up])count(n,-1,1);
    if(!jump&&Math.abs(front)+Math.abs(right)+Math.abs(up)!==1)labError('number','1');
    const dest=cellPlus(a.cell,relative(a.facing,front,right,up));
    this.requireCell(dest,true);
    if(labDistance(dest,this.position)>LAB_LIMITS.radius)labError('distance');
    if(up){
      if(!(this.world.creative||[a.cell,dest].some(c=>isClimbingBlock(blockAt(this.world,c.x,Math.floor(c.y),c.z)))))labError('floor');
      if(!bodyClear(this.world,dest.x,dest.z,dest.y,dest.y+1.30))labError('blocked');
      this.step(dest,a.facing,'jump',vm.now);
    }else{
      const next=this.walkFloor(dest,a.cell.y,jump?2:1);
      if(!next)labError('blocked');
      if(jump&&!bodyClear(this.world,a.cell.x,a.cell.z,a.cell.y,a.cell.y+2))labError('blocked');
      this.step(next,a.facing,jump?'jump':vm.speed===4?'run':'walk',vm.now);
    }
    yield {until:vm.now+(jump?430:250)};
    return null;
  }
  private *directionMove(direction:string,steps:number,vm:LabRuntime,kind:'move'|'jump'|'build'|'mine',horizontal=false):LabWork {
    const agent=this.agentOrFail();const [front,right,up]=labDirectionVector(direction,horizontal?undefined:agent.lookPitch);
    for(let i=0;i<count(steps,1,LAB_LIMITS.radius);i++){
      const next=cellPlus(agent.cell,relative(agent.facing,front,right,up));
      if(kind==='mine'&&blockAt(this.world,next.x,next.y,next.z))yield* this.edit(next,undefined,vm);
      if(kind==='build'&&up){const previous=gridCell(agent.cell);yield* this.move(front,right,up,vm);yield* this.edit(previous,agent.selected,vm);}
      else {if(kind==='build')yield* this.edit({...next,y:next.y-1},agent.selected,vm);yield* this.move(front,right,up,vm,kind==='jump');}
    }
    return null;
  }
  private *path(target:LabPosition,walk:boolean,vm:LabRuntime):LabWork {
    const a=this.agentOrFail(), destination=this.requireCell(target,true);
    if(labDistance(destination,this.position)>LAB_LIMITS.radius)labError('distance');
    const nodes=[{cell:a.cell,previous:-1,facing:a.facing}];
    const seen=new Set([cellKey(a.cell)]);
    let found=-1;
    for(let i=0;i<nodes.length&&i<384;i++){
      yield {};
      const node=nodes[i],{cell}=node;
      if(sameCell(gridCell(cell),destination)){found=i;break;}
      for(const [facing,delta] of vectors.entries()){
        const next=this.walkFloor(cellPlus(cell,delta),cell.y);
        if(!next||labDistance(next,this.position)>LAB_LIMITS.radius||seen.has(cellKey(next)))continue;
        seen.add(cellKey(next));
        nodes.push({cell:next,previous:i,facing});
      }
    }
    if(found<0)labError('floor');
    const path:typeof nodes=[];
    for(let i=found;i>0;i=nodes[i].previous)path.push(nodes[i]);
    if(path.length>LAB_LIMITS.list)labError('limit');
    path.reverse();
    if(walk)for(const next of path){
      const landing=this.walkFloor(next.cell,a.cell.y);
      if(!landing||!sameCell(landing,next.cell)||labDistance(landing,this.position)>LAB_LIMITS.radius)labError('blocked');
      this.step(next.cell,next.facing,vm.speed===4?'run':'walk',vm.now);
      yield {until:vm.now+250};
    }
    return walk?null:path.map(row=>row.cell);
  }
  private *machine(action:MachineCommand,vm:LabRuntime):LabWork {
    const world=this.world, p=this.owner, cell=this.requireCell(action,true);
    if(wasMachineOwnedByOther(world,cell,p.id))labError('protected');
    const cooldown=(p.voxelDeviceAt??0)+180;
    if(vm.now<cooldown)yield {until:cooldown};
    if(wasMachineOwnedByOther(world,cell,p.id))labError('protected');
    if(!applyVoxel(world,p,action,vm.now,this.agent?centered(this.agent.cell):undefined))labError('device');
    this.commit(world);
    this.setPose('press',vm.now);
    return null;
  }
  private *storage(cell:LabPosition,item:string,n:number,deposit:boolean,vm:LabRuntime):LabWork {
    if(!materialItem(item))labError('materials',item);
    const tile=this.requireCell(cell,true), world=this.world, p=this.owner;
    if(wasMachineOwnedByOther(world,tile,p.id))labError('protected');
    const due=(p.life?.workshopAt??0)+200;
    if(vm.now<due)yield {until:due};
    if(wasMachineOwnedByOther(world,tile,p.id))labError('protected');
    const amount=count(n,1,64), stock=p.life?.bag[item]??0;
    const action={type:'voxel-storage' as const,...tile,item,amount,direction:deposit?'deposit' as const:'withdraw' as const};
    if(!applyVoxel(world,p,action,vm.now,this.agent?centered(this.agent.cell):undefined)||
      (p.life?.bag[item]??0)===stock)labError('materials',item);
    this.commit(world);this.setPose(deposit?'carry':'collect',vm.now);
    return null;
  }
  private *transfer(from:LabPosition,to:LabPosition,item:string,amount:number,vm:LabRuntime):LabWork {
    const p=this.owner, due=(p.life?.workshopAt??0)+200;
    if(vm.now<due)yield {until:due};
    const a=this.requireCell(from,true), b=this.requireCell(to,true), at=this.agent?.cell??this.position;
    if([a,b].some(cell=>labDistance(cell,at)>3.6))labError('distance');
    if(!materialItem(item))labError('materials',item);
    const world=this.world;
    if(!transferMachineStock(world,p.id,a,b,item,count(amount,1,64)))labError('device');
    lifePlayer(p).workshopAt=vm.now;
    this.commit(world);this.setPose('carry',vm.now);
    return null;
  }
  private ownPlot(cell:LabPosition) {
    const tile=this.requireCell(cell), farm=ownFarm(this.world,this.owner.id);
    if(!farm)return undefined;
    return farm.plots.find(plot=>{
      const point=plotPosition(farm,plot);
      return point?.x===tile.x&&point.y===tile.z;
    });
  }
  private farm(action:FarmAction,vm:LabRuntime) {
    const world=this.world;
    if(!ownFarm(world,this.owner.id)||!applyFarm(world,this.owner,action))labError('garden');
    this.commit(world);this.setPose('collect',vm.now);
    return null;
  }
  private controller(cell:LabPosition,port:number,level:number,seconds:number) {
    const target=this.requireCell(cell,true), world=this.world;
    if(labDistance(target,this.agent?.cell??this.position)>3.6)labError('distance');
    if(this.controllers.size>=8&&!this.controllers.has(cellKey(target)))labError('limit');
    if(!setControllerOutput(world,this.owner,target,count(port,0,2),count(level,0,15),seconds?Math.max(1,Math.ceil(seconds*4)):0))labError('device');
    this.controllers.add(cellKey(target));this.commit(world);
    return null;
  }
  signal(cell:LabPosition) {
    if(!this.readable(cell)||wasMachineOwnedByOther(this.world,cell,this.owner.id))return 0;
    return inspectMachine(this.world,cell.x,cell.y,cell.z).device?.signal??0;
  }
  controllerInputs(cell:LabPosition) {
    if(!this.readable(cell)||wasMachineOwnedByOther(this.world,cell,this.owner.id))return [0,0,0];
    return inspectMachine(this.world,cell.x,cell.y,cell.z).device?.labInputs??[0,0,0];
  }
  ripe(cell:LabPosition) {
    if(!this.readable(cell))return false;
    const plot=this.ownPlot(cell), spec=plot?.crop?cropById(plot.crop):undefined;
    return !!spec&&plot!.growth>=spec.days;
  }
  stationCart(cell:LabPosition) {
    if(!this.readable(cell)||blockAt(this.world,cell.x,cell.y,cell.z)!=='station_rail')return '';
    const {cart,cartId}=inspectMachine(this.world,cell.x,cell.y,cell.z);
    return cart?.owner===this.owner.id?cartId??'':'';
  }
  private *waitForCart(cell:LabPosition, seconds:number, vm:LabRuntime):LabWork {
    if(blockAt(this.world,cell.x,cell.y,cell.z)!=='station_rail')labError('device');
    const until=vm.now+count(seconds,1,60)*1000;
    if(!this.stationCart(cell))yield {until,ready:()=>!!this.stationCart(cell)};
    return this.stationCart(cell);
  }
  nearbySpecies() {
    const {x,y,z}=this.agent?.cell??this.position;
    return [...new Set(visibleWildlife(this.world,x,z,6,y).filter(a=>this.readable(a)).map(a=>a.kind))];
  }
  private cart(id:string) {
    const carts=this.world.voxels?.machinery?.carts;
    const cart=carts&&Object.hasOwn(carts,id)?carts[id]:undefined;
    if(!cart||cart.owner!==this.owner.id||!this.readable(parseCell(cart.cell)))labError('device');
    return cart;
  }
  private *pause(until:number,ready?:()=>boolean):LabWork { yield {until,ready};return null; }
  private placement(pattern:Blueprint,position:LabPosition,vm:LabRuntime) {
    const origin=this.requireCell(position,true), world=this.world;
    for(const cell of pattern.cells){this.material(cell.block);this.requireCell(cellPlus(origin,cell),true);}
    if(pattern.cells.length+this.placements.size>LAB_LIMITS.buildCells)labError('limit');
    if(!applyVoxel(world,this.owner,{type:'voxel-blueprint',command:'place',...origin,pattern},vm.now))labError('blueprint',pattern.name);
    for(const cell of pattern.cells)this.placements.set(cellKey(cellPlus(origin,cell)),cell.block);
    for(const [block,n] of Object.entries(blueprintCost(pattern)))this.materials.set(block,(this.materials.get(block)??0)+n!);
    if(world.creative)fillCreativeStock(this.owner,Boolean(world.codeLabClassroom||world.codeLabPractice));
    this.commit(world);
    this.setPose('build',vm.now);
    return null;
  }
  advanceGame(vm:LabRuntime,now:number) {
    const game=this.game;
    if(!game||game.outcome)return;
    if(now>=game.endsAt){game.outcome='lost';vm.log('⏱');return;}
    const at=gridCell(this.position);
    for(const target of game.targets){
      if(target.collected||!sameCell(gridCell(target.cell),at))continue;
      target.collected=true;game.score+=1;
      vm.trigger({event:'goal',key:target.name,cell:target.cell});
      vm.note(16);
    }
    if(game.goal&&sameCell(gridCell(game.goal),at)&&game.score>=(game.requiredScore??0)){
      game.outcome='won';
      vm.trigger({event:'goal',key:'goal',cell:game.goal});
      this.setPose('cheer',now);
    }
  }

  call = (name:string,args:LabValue[],vm:LabRuntime):LabValue|LabWork => {
    const world=this.world,p=this.owner, a=this.agent;
    const pos=(index=0)=>args[index] as LabPosition;
    const n=(index=0)=>args[index] as number;
    const text=(index=0)=>args[index] as string;
    const cell=(index=0)=>this.requireCell(pos(index));
    const device=()=>inspectMachine(world,cell().x,cell().y,cell().z).device;
    const machine=(command: string, value?:number|string|boolean|null|{stops:string[];dwellSeconds:number})=>
      this.machine({type:'voxel-device',...cell(),command,value} as MachineCommand,vm);
    const workPlot=(action: 'farm-water'|'farm-fertilize'|'farm-harvest'|'farm-plant')=>{
      const tile=this.requireCell(pos(),true),plot=this.ownPlot(tile);
      if(!plot)labError('garden');
      return action==='farm-plant'?this.farm({type:action,slot:plot.slot,crop:text(1)},vm):this.farm({type:action,slot:plot.slot},vm);
    };
    switch(name){
      case 'summon': {
        const near=this.position;
        const spot=[0,1,2,3].map(d=>this.walkFloor(cellPlus(near,vectors[d]),near.y)).find(c=>c!==null);
        if(!spot)labError('floor');
        p.codeLabAgent={cell:spot,facing:0,...(this.realm?{realm:this.realm}:{}),selected:a?.selected??'plank',
          color:a?.color??'jade',tool:a?.tool??true,pose:'charge',changedAt:vm.now};
        this.root.revision++;
        return this.pause(vm.now+250);
      }
      case 'agentCell': return this.agentOrFail().cell;
      case 'direction': return this.agentOrFail().facing;
      case 'state': return a?.pose??'sleep';
      case 'faceDirection': {
        const agent=this.agentOrFail(),d=text();labDirectionVector(d);
        if(d==='up'||d==='down')agent.lookPitch=d==='up'?1:-1;
        else if(d==='forward'){}else if(d==='back'&&agent.lookPitch)agent.lookPitch=agent.lookPitch===1?-1:1;
        else {agent.facing=(agent.facing+({back:2,left:3,right:1}[d as 'back'|'left'|'right']))&3;delete agent.lookPitch;}
        this.setPose('turn',vm.now);return this.pause(vm.now+200);
      }
      case 'stepForward': return this.move(1,0,0,vm);
      case 'stepUp': return this.move(0,0,1,vm);
      case 'layForward': return this.directionMove('forward',1,vm,'build',true);
      case 'moveDirection': return this.directionMove(text(),n(1),vm,'move');
      case 'jumpDirection': return this.directionMove(text(),1,vm,'jump');
      case 'moveBuildDirection': return this.directionMove(text(),n(1),vm,'build');
      case 'moveMineDirection': return this.directionMove(text(),n(1),vm,'mine');
      case 'targetDirection': case 'placeDirection': case 'mineDirection': {
        const agent=this.agentOrFail(),[f,r,u]=labDirectionVector(text(),agent.lookPitch),target=cellPlus(agent.cell,relative(agent.facing,f,r,u));
        if(name==='targetDirection')return target;
        return this.edit(target,name==='placeDirection'?agent.selected:undefined,vm);
      }
      case 'face': delete this.agentOrFail().lookPitch;this.agentOrFail().facing=count(n(),0,3);this.setPose('turn',vm.now);return this.pause(vm.now+200);
      case 'turnRight': case 'turnLeft': case 'turn': delete this.agentOrFail().lookPitch;this.agentOrFail().facing=(this.agentOrFail().facing+(name==='turnRight'?1:name==='turnLeft'?-1:count(n(),-4,4)))&3;this.setPose('turn',vm.now);return this.pause(vm.now+200);
      case 'front': return forwardCell(this.agentOrFail().cell,this.agentOrFail().facing);
      case 'move': return this.move(n(),n(1),n(2),vm);
      case 'jump': return this.move(1,0,0,vm,true);
      case 'go': return this.path(pos(),true,vm);
      case 'path': return this.path(pos(),false,vm);
      case 'select': this.agentOrFail().selected=this.material(text());this.root.revision++;return null;
      case 'place': return this.edit(forwardCell(this.agentOrFail().cell,this.agentOrFail().facing),this.agentOrFail().selected,vm);
      case 'mine': return this.edit(forwardCell(this.agentOrFail().cell,this.agentOrFail().facing),undefined,vm);
      case 'moveBuild':
      case 'moveMine': {
        const agent=this.agentOrFail(), self=this;
        const times=count(n(),1,LAB_LIMITS.radius);
        return (function* ():LabWork {
          for(let i=0;i<times;i++){
            const front=forwardCell(agent.cell,agent.facing);
            if(name==='moveBuild')yield* self.edit({...front,y:front.y-1},agent.selected,vm);
            else if(blockAt(self.world,front.x,front.y,front.z))yield* self.edit(front,undefined,vm);
            yield* self.move(1,0,0,vm);
          }
          return null;
        })();
      }
      case 'bag': {
        const item=text();
        if(!materialItem(item))return 0;
        const stock=availableCourseMaterial(activeCourseMaterials(world,p,vm.now),p.id,item);
        return stock===Infinity?Number.MAX_SAFE_INTEGER:stock??p.life?.bag[item]??0;
      }
      case 'deposit':
      case 'withdraw': return this.storage(pos(),text(1),n(2),name==='deposit',vm);
      case 'playerCell': return gridCell(this.playerPosition);
      case 'playerFacing': return p.codeLabFacing??0;
      case 'playerFront': return forwardCell(this.playerPosition,p.codeLabFacing??0);
      case 'hp': return p.hp;
      case 'energy': return energyOf(p.life);
      case 'message': vm.log(text());return null;
      case 'sound': vm.note(count(n(),0,24));return this.pause(vm.now+125);
      case 'emote': this.setPose('cheer',vm.now);return this.pause(vm.now+500);
      case 'teleport': {
        if(!world.creative)labError('creative');
        if(p.creativeFlight)labError('busy');
        const target=this.requireCell(pos(),true);
        if(!bodyClear(world,target.x,target.z,target.y))labError('blocked');
        p.position3D={...centered(target),layered2D:true,surface2D:true};
        if(world.earthProject||legacyRegion(target.x,target.z)){p.x=target.x;p.y=target.z;}
        this.root.revision++;
        return null;
      }
      case 'broadcast':
        if(vm.event!=='message')vm.trigger({event:'message',key:text(),args:[text()]});
        return null;
      case 'wait': return this.pause(vm.now+Math.max(1,Math.min(60,n()))*1000);
      case 'pos': return {x:n(),y:n(1),z:n(2)};
      case 'worldXYZ': return fromWorldXYZ(n(),n(1),n(2));
      case 'relativeXYZ': return cellPlus(gridCell(this.position),fromWorldXYZ(n(),n(1),n(2)));
      case 'northY': return toWorldXYZ(pos()).y;
      case 'heightZ': return toWorldXYZ(pos()).z;
      case 'sizeXYZ': return {x:n(),y:n(2),z:n(1)};
      case 'geoPos': {
        const project=world.earthProject,lat=n(),lon=n(1),elevation=n(2);
        if(!project)labError('notReady');
        if(Math.abs(lat)>=85||Math.abs(lon)>180)labError('number');
        const xy=earthXY(project,{lat,lon}), target={...xy,y:elevation-project.datum};
        if(!inLabWorld(world,target))labError('protected');
        return target;
      }
      case 'geoLatitude':
      case 'geoLongitude': {
        const project=world.earthProject,target=pos();
        const geo=project&&inEarthWorld(project,target.x,target.z)?earthGeo(project,target):undefined;
        if(!geo)labError('notReady');
        return name==='geoLatitude'?geo.lat:geo.lon;
      }
      case 'geoElevation': {
        const target=cell(),column=earthColumn(world,target.x,target.z);
        if(!world.earthProject||!column)labError('notReady');
        return world.earthProject.datum+column.chunk.heights[column.index];
      }
      case 'relative': return cellPlus(gridCell(this.position),{x:n(),y:n(1),z:n(2)});
      case 'x': return pos().x;
      case 'y': return pos().y;
      case 'z': return pos().z;
      case 'offset': return cellPlus(pos(),pos(1));
      case 'distance': return labDistance(pos(),pos(1));
      case 'ground': return terrainHeight(world,cell().x,cell().z);
      case 'dimension': return this.realm??'surface';
      case 'setBuilder': this.builder=cell();return null;
      case 'mark': this.marked=this.builderPosition;return null;
      case 'moveBuilder':
        this.builder=this.requireCell(cellPlus(this.builderPosition,relative(this.builderFacing,count(n(),-24,24),count(n(1),-24,24),count(n(2),-24,24))));
        return null;
      case 'turnBuilder': this.builderFacing=(this.builderFacing+count(n(),-4,4))&3;return null;
      case 'builderCell': return gridCell(this.builderPosition);
      case 'marked': return gridCell(this.marked??this.builderPosition);
      case 'placeAt': return this.edit(pos(),this.material(text(1)),vm);
      case 'mineAt': return this.edit(pos(),undefined,vm);
      case 'block':
      case 'empty': {
        const {x,y,z}=cell(), block=blockAt(world,x,y,z);
        return name==='block'?block??'air':!block;
      }
      case 'line': return this.build(labLine(pos(),pos(1)),text(2),vm);
      case 'fill': return this.build(labBox(pos(),pos(1)),text(2),vm);
      case 'replace': return this.build(labBox(pos(),pos(1)),text(3),vm,text(2));
      case 'shape': return this.build(labShape(text(),pos(1),pos(2),args[4]===true,this.builderFacing),text(3),vm);
      case 'capture': {
        const pattern=captureBlueprint(world,p,cell(),pos(1),text(2));
        if(!pattern||this.blueprints.size>=12&&!this.blueprints.has(pattern.name))labError('blueprint');
        this.blueprints.set(pattern.name,pattern);return null;
      }
      case 'blueprint': {
        const pattern=normalizeBlueprint(this.blueprints.get(text()));
        if(!pattern)labError('blueprint',text());
        return this.placement(transformBlueprint(pattern,count(n(2),0,3),args[3]===true),pos(1),vm);
      }
      case 'signal': return this.signal(cell());
      case 'powered': return this.signal(cell())>0;
      case 'deviceOpen': return device()?.opened??false;
      case 'useDevice': return machine('use');
      case 'delay': return machine('delay',count(n(1),1,4));
      case 'portIn': return device()?.labInputs?.[count(n(1),0,2)]??0;
      case 'portOut': return this.controller(pos(),n(1),n(2),0);
      case 'pulse':
        if(n(3)<=0||n(3)>30)labError('number');
        this.controller(pos(),n(1),n(2),n(3));
        return this.pause(vm.now+n(3)*1000);
      case 'waitSignal': {
        const location=cell(), original=this.signal(location);
        return this.pause(vm.now+Math.min(60,Math.max(1,n(1)))*1000,()=>this.signal(location)!==original);
      }
      case 'cartPosition': return parseCell(this.cart(text()).cell);
      case 'cartSpeed': return machineCartSpeed(world,this.cart(text()));
      case 'cartRider': return !!this.cart(text()).rider;
      case 'cartQuantity': return materialItem(text(1))?this.cart(text()).cargo?.[text(1) as VoxelItem]??0:0;
      case 'cartStart': return machine('cart-drive');
      case 'cartStop': return machine('cart-stop');
      case 'cartRoute': return machine('cart-route',cellKey(this.requireCell(pos(1))));
      case 'cartSchedule': {
        const values=args[1] as LabValue[];
        if(values.length<2||values.length>6||!values.every(labPosition))labError('type','position');
        return machine('cart-timetable',{stops:values.map(c=>cellKey(this.requireCell(c as LabPosition))),dwellSeconds:count(n(2),1,12)});
      }
      case 'cartCargo': {
        const item=text(1);
        if(!materialItem(item))labError('materials',item);
        return this.machine({type:'voxel-device',command:'cart-cargo',...cell(),item,amount:count(n(2),1,64),
          direction:args[3]===true?'load':'unload'},vm);
      }
      case 'station': return device()?.stationSignal?'hold':this.stationCart(cell())?'arrived':'open';
      case 'waitStation': return this.waitForCart(cell(),n(1),vm);
      case 'stationSignal': return machine('station-signal');
      case 'inventory':
      case 'roomInChest':
      case 'roomForItem':
      case 'storedItems':
      case 'fuel': {
        const tile=cell(), kind=blockAt(world,tile.x,tile.y,tile.z);
        if(!kind||!machineStorage(kind)||!sandboxAllows(world,p.id,tile,'storage')||wasMachineOwnedByOther(world,tile,p.id))labError('protected');
        const items=world.voxels?.containers?.[cellKey(tile)]?.items??{};
        if(name==='roomInChest')return canStore(items,'cobble',1,kind);
        if(name==='roomForItem'){
          const item=text(1);
          const filter=kind==='item_collector'?inspectMachine(world,tile.x,tile.y,tile.z).device?.filter:undefined;
          return materialItem(item)&&(!filter||filter===item)&&canStore(items,item,count(n(2),1,64),kind);
        }
        if(name==='storedItems')return Object.keys(items).filter(item=>!!items[item as VoxelItem]).sort().slice(0,LAB_LIMITS.list);
        if(name==='fuel')return (items.coal??0)+(items.charcoal??0)+(items.wood??0);
        return materialItem(text(1))?items[text(1) as VoxelItem]??0:0;
      }
      case 'transferStock': return this.transfer(pos(),pos(1),text(2),n(3),vm);
      case 'filter': return machine('filter',text(1));
      case 'recipe': return machine('recipe',text(1));
      case 'progress': return device()?.progress??0;
      case 'automation': return machine('automation',args[1]===true);
      case 'automationEnabled': {
        const tile=cell(), kind=blockAt(world,tile.x,tile.y,tile.z);
        if(!kind||!canPauseAutomation(kind)||wasMachineOwnedByOther(world,tile,p.id))labError('device');
        return device()?.enabled!==false;
      }
      case 'rotateDevice': return machine('rotate');
      case 'farmJob':
        if(!validFarmMachineJob(text(1)))labError('garden');
        return machine('farm-job',text(1));
      case 'crop': return this.ownPlot(pos())?.crop??'';
      case 'growth': return this.ownPlot(pos())?.growth??0;
      case 'ripe': return this.ripe(pos());
      case 'moisture': return this.ownPlot(pos())?.water===calendar(world).day?1:0;
      case 'season': return ['spring','summer','fall','winter'][calendar(world).season];
      case 'weather': return ['clear','cloud','rain','wind','mist'][calendar(world).weather];
      case 'plant': return workPlot('farm-plant');
      case 'water': return workPlot('farm-water');
      case 'fertilize': return workPlot('farm-fertilize');
      case 'harvest': return workPlot('farm-harvest');
      case 'animals': return this.nearbySpecies();
      case 'myLivestock': return (ownFarm(world,p.id)?.animals??[]).map(animal=>animal.id).slice(0,LAB_LIMITS.list);
      case 'myPets': return (ownFarm(world,p.id)?.pets??[]).map(animal=>animal.id).slice(0,LAB_LIMITS.list);
      case 'namedAnimal':
      case 'companionType':
      case 'hunger': {
        const farm=ownFarm(world,p.id), animal=[...(farm?.pets??[]),...(farm?.animals??[])].find(a=>a.id===text());
        if(!animal)labError('garden');
        if(name==='namedAnimal')return animal.name;
        if(name==='companionType')return animal.kind;
        return 'hunger' in animal?animal.hunger<50:animal.feed!==calendar(world).day;
      }
      case 'produceReady':
      case 'produceType':
      case 'ranchDistance': {
        const farm=ownFarm(world,p.id), index=farm?.animals.findIndex(animal=>animal.id===text())??-1;
        if(!farm||index<0)labError('garden');
        const animal=farm.animals[index];
        if(name==='produceReady')return animal.ready;
        if(name==='produceType')return animalById(animal.kind)?.product??'';
        const at=ranchPosition(world,farm,animal,index);
        if(!at)labError('garden');
        const home={x:at.x,y:terrainHeight(world,Math.floor(at.x),Math.floor(at.z)),z:at.z};
        this.requireCell(home);
        return labDistance(this.agent?.cell??this.position,home);
      }
      case 'ranchCare': {
        const care=text(1);
        if(care!=='brush'&&care!=='clean'&&care!=='pat')labError('garden');
        return this.farm({type:'farm-animal-care',id:text(),care},vm);
      }
      case 'feed': return ownFarm(world,p.id)?.pets.some(a=>a.id===text())
        ?this.farm({type:'farm-pet-care',id:text(),care:'feed'},vm):this.farm({type:'farm-animal-care',id:text(),care:'feed'},vm);
      case 'follow':
      case 'stay': return this.farm({type:'farm-pet-care',id:text(),care:name},vm);
      case 'trick': return this.farm({type:'farm-pet-trick',id:text(),trick:text(1)},vm);
      case 'collect': return this.farm({type:'farm-animal-care',id:text(),care:'collect'},vm);
      case 'habitat': return biomeAt(cell().x,cell().z).id;
      case 'gameStart': {
        const duration=count(n(),1,3600);
        this.game={duration,endsAt:vm.now+duration*1000,score:0,outcome:'',targets:[]};return null;
      }
      case 'gameBuild': {
        if(!this.game)labError('notReady');
        const [width,depth,height]=[n(1),n(2),n(3)];
        if(![width,depth,height].every(value=>Number.isInteger(value)&&value>=2&&value<=12))labError('limit');
        const origin=this.requireCell(pos(),true);
        this.requireCell({x:origin.x+width-1,y:origin.y+height-1,z:origin.z-depth+1},true);
        this.game.building={origin,width,depth,height};return null;
      }
      case 'gameEnd':
        if(!this.game)labError('notReady');
        this.game.outcome=args[0]===true?'won':'lost';return null;
      case 'score': return this.game?.score??0;
      case 'setScore':
      case 'addScore':
        if(!this.game)labError('notReady');
        this.game.score=count((name==='addScore'?this.game.score:0)+n(),-100000,100000);return null;
      case 'remaining': return this.game&&!this.game.outcome?Math.max(0,Math.ceil((this.game.endsAt-vm.now)/1000)):0;
      case 'checkpoint':
        if(!this.game||this.game.targets.length>=24)labError('limit');
        this.game.targets.push({cell:cell(),name:text(1).slice(0,36)});return null;
      case 'gameNpc': {
        if(!this.game)labError('notReady');
        const npcs=this.game.npcs??=[];
        const at=cell();
        if(npcs.length>=8||npcs.some(npc=>sameCell(npc.cell,at)))labError('limit');
        npcs.push({cell:at,name:text(1).trim().slice(0,36),dialogue:text(2).trim()});return null;
      }
      case 'gameTargetScore':
        if(!this.game)labError('notReady');
        this.game.requiredScore=count(n(),0,24);return null;
      case 'goal':
        if(!this.game)labError('notReady');
        this.game.goal=cell();return null;
      case 'reached': return sameCell(gridCell(this.playerPosition),cell());
      case 'result': return this.game?.outcome??'';
      default: return labError('unsupported',name);
    }
  };
}

function wasMachineOwnedByOther(world:World,cell:LabPosition,actor:string) {
  const owner=world.voxels?.placedBy?.[cellKey(cell)];
  return !!owner&&owner!==actor;
}
