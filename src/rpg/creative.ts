import { createWorld, type Action, type Adventurer, type World } from './engine';
import { GATHER_ENERGY_MAX } from './energy';
import { lifePlayer } from './life';
import { canAddMachinePart, recordMachineEdit, ridingCart } from './machinery';
import { isMachinePart } from './machineryParts';
import { cavernStructure } from './subsurface';
import { creativeScenarioVoxelSnapshot, parseCreativeScenario, type ScenarioPosition, type ScenarioRules } from './creativeScenario';
import type { RpgAdventureSetup } from './setup';
import { traveling } from './transport';
import { bodyClear, floorAt, playerHeight, protectedVoxel, voxelWater, worldMaxY, worldMinY, voxelWorldReady } from './voxel';
import { ALL_MATERIAL_NAMES, type VoxelItem } from './voxelCatalog';
import { inRealm } from './realmTerrain';
import { legacyRegion, WORLD_SCALE } from './worldLandscape';

export type RpgStartIntent='solo'|'online'|'join'|'creative'|'creative-online'|'creative-custom';
export type CreativeAction={type:'voxel-creative-flight'};
const materials=Object.keys(ALL_MATERIAL_NAMES) as VoxelItem[];
const availableStock=512;

export function fillCreativeStock(p:Adventurer,refillEnergy=false) {
  const lp=lifePlayer(p);
  for(const item of materials)if((lp.bag[item]??0)<availableStock)lp.bag[item]=availableStock;
  if(refillEnergy)lp.energy=GATHER_ENERGY_MAX;
}

export type CreativeScenarioPublic = Readonly<{
  start:Readonly<ScenarioPosition>;
  rules:Readonly<Pick<ScenarioRules,'materials'|'allowFlight'|'combat'>&{
    allowBuild:boolean;
    allowBreak:boolean;
    startingItems:ReadonlyArray<Readonly<{item:VoxelItem;quantity:number}>>;
  }>;
}>;

export const hasInfiniteCreativeStock=(w:World)=>w.creative===true&&(!w.creativeScenario||w.creativeScenario.rules.materials==='infinite');
export const allowsCreativeFlight=(w:World)=>w.creative===true&&w.creativeScenario?.rules.allowFlight!==false;
/** Mixed/indirect edit systems (pistons, fluid reactions etc.) aren't permitted to
 * bypass either switch, even where the initiating action is not a direct block edit. */
export const allowsCreativeEditSystems=(w:World)=>!w.creativeScenario||
  (w.creativeScenario.rules.allowBuild&&w.creativeScenario.rules.allowBreak);

const unambiguousNonEditActions=new Set<Action['type']>([
  'rpg-start','rpg-setup','native-profile','native-learning','team','hero-set',
  'move','voxel-move','voxel-jump','voxel-dive','voxel-snap','voxel-climb','voxel-creative-flight',
  'life-cast','life-reel','life-cancel','life-craft','voxel-craft','voxel-storage','voxel-tools','voxel-potion',
  'life-enter','life-leave','life-room-move','voxel-room-music','life-home-music',
]);
export function creativeScenarioActionAllowed(w:World,a:Action) {
  const rules=w.creativeScenario?.rules;
  if(!rules)return true;
  if(a.type==='code-lab'||a.type==='voxel-admin')return false;
  if(!rules.allowFlight&&(a.type==='voxel-creative-flight'||
    a.type==='voxel-transport'&&(a.command==='glide'||a.command==='boost')))return false;
  if(allowsCreativeEditSystems(w))return true;
  // In restricted rooms, unknown and indirect edits fail closed.
  switch(a.type){
    case 'voxel-place': case 'voxel-sign': case 'life-build': case 'life-place':
    case 'life-rotate': case 'voxel-room-register': case 'voxel-room-place':
      return rules.allowBuild;
    case 'voxel-break': case 'life-work': case 'life-hit': case 'life-pack':
    case 'voxel-room-pack':
      return rules.allowBreak;
    case 'voxel-blueprint':
      return a.command==='place'?rules.allowBuild:
        (a.command==='demolish'||a.command==='undo')&&rules.allowBreak;
    default: return unambiguousNonEditActions.has(a.type);
  }
}

export function initializeCreativeScenarioInventory(w:World,p:Adventurer) {
  const rules=w.creativeScenario?.rules;
  if(!rules)return;
  const lp=lifePlayer(p);
  if(rules.materials==='infinite')fillCreativeStock(p);
  else lp.bag=rules.materials==='starter'?Object.fromEntries(rules.startingItems.map(({item,quantity})=>[item,quantity])):{};
}

function configureCreativeWorld(w:World) {
  w.creative=true;
  w.sites=w.sites.filter(site=>site.kind==='town');
  w.activities.event.finished=true;
}

export function openCreativeWorld(w:World,p:Adventurer) {
  configureCreativeWorld(w);
  if(hasInfiniteCreativeStock(w))fillCreativeStock(p);
}

/** Start a room with map edits, never with the source save's bags or private state. */
export function buildCreativeScenarioWorld(input:unknown,setup?:RpgAdventureSetup,now=Date.now()):World {
  const scenario=parseCreativeScenario(input);
  if(!scenario)throw new Error('ワールドまたはルールの形式が正しくありません。');
  if(scenario.rules.goal!==null||scenario.rules.combat!=='off')throw new Error('ゴール競争・対戦ルールはまだ開始できません。');
  const w=createWorld(scenario.world.seed,setup,0,now,'COOP');
  configureCreativeWorld(w);
  w.started=false;
  w.logs=['ホストが用意したワールドで、設定されたルールで遊びます。'];
  for(const {x,y,z} of scenario.world.edits){
    if(protectedVoxel(w,x,z)||cavernStructure(w,x,y,z))throw new Error('保護された場所にブロック編集があるため開始できません。');
  }
  const template=creativeScenarioVoxelSnapshot(scenario);
  w.voxels=template;
  for(const {x,y,z,block} of scenario.world.edits){
    if(isMachinePart(block)&&!canAddMachinePart(w))throw new Error('ワールドの装置数が上限を超えています。');
    recordMachineEdit(w,x,y,z,null,block);
  }
  const {materials,allowFlight,combat,allowBuild=true,allowBreak=true,startingItems=[]}=scenario.rules;
  const at=scenario.world.start;
  // Play at the center of the selected cell, not at a potentially obstructed edge.
  const start={x:Math.floor(at.x)+.5,y:at.y,z:Math.floor(at.z)+.5};
  if(!safeScenarioSpawn(w,start))throw new Error('開始地点は水に浸かっていない、足場のある場所を選んでください。');
  w.creativeScenario=Object.freeze({start:Object.freeze(start),rules:Object.freeze({
    materials,allowFlight,allowBuild,allowBreak,combat,startingItems:Object.freeze(startingItems.map(item=>Object.freeze({...item}))),
  })});
  return w;
}

function safeScenarioSpawn(w:World,at:Readonly<ScenarioPosition>):boolean {
  const x=Math.floor(at.x),z=Math.floor(at.z);
  const floor=floorAt(w,x,z,at.y+.001,at.y-.001);
  const water=voxelWater(w,x,z,at.y);
  return floor!==null&&Math.abs(floor-at.y)<.001&&(!water||water.surface<=at.y)&&bodyClear(w,x,z,at.y);
}

/** An authored spawn is shared by both host and guests. Find a nearby safe floor if
 * building after launch has obstructed it; never clip a new player into blocks. */
export function creativeScenarioSpawn(w:World):ScenarioPosition|null {
  const start=w.creativeScenario?.start;
  if(!start)return null;
  if(safeScenarioSpawn(w,start))return {...start};
  for(let r=1;r<=5;r++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){
    if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;
    const x=start.x+dx,z=start.z+dz;
    const y=floorAt(w,Math.floor(x),Math.floor(z),start.y+2,start.y-4);
    if(y!==null&&safeScenarioSpawn(w,{x,y,z}))return {x,y,z};
  }
  return null;
}

export function toggleCreativeFlight(w:World,p:Adventurer) {
  if(!allowsCreativeFlight(w)||!w.started||w.ended||p.spectator||p.life?.indoors||traveling(w,p)||ridingCart(w,p.id))return false;
  const current=p.position3D;
  const x=current?.x??p.x+.5,z=current?.z??p.y+.5,y=playerHeight(w,p);
  if(p.creativeFlight){
    const tx=Math.floor(x),tz=Math.floor(z);
    const floor=floorAt(w,tx,tz,y+.03),pool=voxelWater(w,tx,tz,y);
    const landing=pool&&pool.surface<y&&(floor===null||pool.surface>floor)?pool.surface-1.3:floor;
    if(landing===null||!bodyClear(w,tx,tz,landing))return false;
    delete p.creativeFlight;
    p.position3D={x,y:landing,z,surface2D:true,layered2D:true};
  } else {
    if(!bodyClear(w,Math.floor(x),Math.floor(z),y))return false;
    p.creativeFlight=true;
    p.position3D={x,y,z,surface2D:current?.surface2D??true,layered2D:true};
  }
  w.revision++;
  return true;
}

export function steerCreativeFlight(w:World,p:Adventurer,dx:number,dy:number,dz:number,step2D:boolean,now:number,dash=false) {
  const pos=p.position3D;
  const displacement=Math.hypot(dx,dy,dz);
  const cooldown=dy?45:step2D?110:45;
  if(!pos||!allowsCreativeFlight(w)||!p.creativeFlight||p.spectator||
    !w.started||w.ended||p.life?.indoors||p.nativeScene||
    !Number.isFinite(displacement)||displacement<=0||displacement>(dy?.24:step2D?(dash?2:1):(dash?.9:.45))||now-p.lastMove<cooldown)return false;
  const y=(pos.y??0)+dy;
  const x=pos.x+dx,z=pos.z+dz;
  if(y<=worldMinY(w)||y>worldMaxY(w)+1||!voxelWorldReady(w,x,z)||
    (w.dimensionId&&!inRealm(x,z)))return false;
  const radius=WORLD_SCALE.radius;
  // Sample the entire swept path; a dash cannot skip a thin wall or an unloaded chunk.
  const samples=Math.ceil(displacement/.24);
  for(let i=1;i<=samples;i++){
    const t=i/samples,px=pos.x+dx*t,pz=pos.z+dz*t,py=(pos.y??0)+dy*t;
    if(!voxelWorldReady(w,px,pz))return false;
    for(const [ox,oz] of [[-radius,-radius],[-radius,radius],[radius,-radius],[radius,radius]]){
      if(!bodyClear(w,Math.floor(px+ox),Math.floor(pz+oz),Math.min(py,pos.y??0),Math.max(py,pos.y??0)+WORLD_SCALE.playerHeight))return false;
    }
  }
  p.position3D={x,y,z,surface2D:step2D,layered2D:true};
  if(w.earthProject||legacyRegion(x,z)){p.x=Math.floor(x);p.y=Math.floor(z);}
  p.lastMove=now;p.moveCount++;w.revision++;
  return true;
}
