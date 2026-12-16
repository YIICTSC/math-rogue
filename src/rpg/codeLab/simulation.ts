import { openCreativeWorld } from '../creative';
import { addPlayer, advanceWorld, applyAction, createWorld, WIDTH, type World } from '../engine';
import { cropById } from '../farm/catalog';
import { farmOf } from '../farm/model';
import { recordMachineEdit } from '../machinery';
import type { CatalogBlock } from '../voxelCatalog';
import { blueprintPoint } from '../blueprints';
import { blockAt } from '../voxel';
import {activeEarthChunks,attachEarthChunks,EarthChunks} from '../earthWorld/atlasRuntime';
import { codeLabReport, restoreCodeLab, type LabAction, type LabClassRules } from './authority';
import { CLASSROOM_MAX, CLASSROOM_MIN, type PracticeLayout } from './coursework';
import type { LessonFixture } from './lessons';

/** A small, consistent field station used by all of the local practice scenarios. */
export function createLabLessonWorld(id:string, name:string, fixture:LessonFixture,now=Date.now(),layout?:PracticeLayout) {
  const world=createWorld(41040,undefined,0,now);
  addPlayer(world,id,name);
  world.hostId=id;
  world.started=true;
  world.sites=[];
  world.terrainStyle=undefined;
  world.caverns=undefined;
  world.terrainPeaks=undefined;
  world.life.houses=[];
  const p=world.players[id];
  p.x=p.y=30;
  p.position3D={x:30.5,y:0,z:30.5,surface2D:true,layered2D:true};
  openCreativeWorld(world,p);
  const voxels=world.voxels={edits:{},revision:0,terrainVersion:2,legacyFlat:[],placedBy:{},rotations:{},containers:{}};
  for(let z=CLASSROOM_MIN;z<=CLASSROOM_MAX;z++)for(let x=CLASSROOM_MIN;x<=CLASSROOM_MAX;x++){
    world.tiles[z*WIDTH+x]='grass';
    voxels.legacyFlat.push(`${x},${z}`);
    voxels.edits[`${x},0,${z}`]=null;
    voxels.edits[`${x},1,${z}`]=null;
  }
  function fixtureBlock(x:number,z:number,kind:CatalogBlock,rotation=0,y=0){
    const key=`${x},${y},${z}`;
    voxels.edits[key]=kind;voxels.placedBy[key]=id;voxels.rotations[key]=rotation;
    recordMachineEdit(world,x,y,z,null,kind);
  }
  if(fixture==='trench'){
    for(let z=19;z<=28;z++)voxels.edits[`30,-1,${z}`]=null;
  }
  if(fixture==='stone')fixtureBlock(30,28,'stone');
  if(fixture==='circuit'){
    fixtureBlock(31,27,'crystal_controller');
    fixtureBlock(31,26,'crystal_lamp');
    fixtureBlock(32,27,'crystal_lamp');
    fixtureBlock(30,27,'crystal_lamp');
    fixtureBlock(29,27,'crystal_lever');
    fixtureBlock(29,26,'signal_gate');
    fixtureBlock(31,28,'signal_gate');
  }
  if(fixture==='rail'){
    fixtureBlock(30,27,'station_rail',1);
    for(let x=31;x<34;x++)fixtureBlock(x,27,'rail',1);
    fixtureBlock(34,27,'station_rail',1);
    const machine=world.voxels!.machinery!;
    machine.carts['lab-cart']={owner:id,kind:'minecart_chest',moving:false,cell:'30,0,27',next:machine.tick};
  }
  if(fixture==='store'){
    fixtureBlock(31,27,'warehouse_chest');
    fixtureBlock(32,27,'item_sorter',1);
    fixtureBlock(33,27,'warehouse_chest');
    fixtureBlock(31,28,'auto_furnace',0);
    voxels.containers['31,0,27']={items:{cobble:6,plank:3}};
    voxels.containers['32,0,27']={items:{cobble:2,plank:2}};
    voxels.containers['31,0,28']={items:{ore:2,coal:4}};
  }
  if(fixture==='garden'||fixture==='pets'){
    const farm=farmOf(world,p);
    farm.x=29;farm.y=31;
    Object.assign(farm.plots[0],{slot:0,x:31,y:29,crop:'wheat',growth:cropById('wheat')!.days,water:-1});
    if(fixture==='pets')farm.pets.push({id:'pet-lab',kind:'shiba',name:'Mugi',bond:38,hunger:25,
      trained:0,cares:{},walkBase:0,walkDay:-1,awayUntil:0,trips:0});
  }
  for(const cell of layout?.pattern.cells??[]){
    const {x,y,z,block,rotation}=blueprintPoint(layout!.origin,cell), key=`${x},${y},${z}`;
    const before=blockAt(world,x,y,z);
    delete voxels.containers[key];
    voxels.edits[key]=block;voxels.placedBy[key]=id;voxels.rotations[key]=rotation;
    recordMachineEdit(world,x,y,z,before,block);
  }
  advanceWorld(world,now);
  return world;
}

export class LabSimulation {
  world: World;
  private baseline: World;
  constructor(root:World,readonly selfId:string,fixture?:LessonFixture,layout?:PracticeLayout,
    policy?:Pick<LabClassRules,'materials'|'operations'>) {
    this.baseline=fixture?createLabLessonWorld(selfId,root.players[selfId].name,fixture,Date.now(),layout):structuredClone(root);
    if(fixture&&policy)this.baseline.codeLabClass={paused:false,materials:policy.materials,operations:policy.operations};
    if(!fixture&&root.earthProject){
      const live=activeEarthChunks(root);
      if(live){
        const frozen=new EarthChunks(live.project);
        for(const chunk of live.values())frozen.put(chunk);
        attachEarthChunks(this.baseline,frozen);
      }
    }
    this.world=this.copy(this.baseline);
    restoreCodeLab(this.world);
  }
  reset() {
    this.world=this.copy(this.baseline);
    restoreCodeLab(this.world);
  }
  private copy(world:World){
    const snapshot=structuredClone(world),chunks=activeEarthChunks(world);
    if(chunks)attachEarthChunks(snapshot,chunks);
    return snapshot;
  }
  snapshot() {return this.copy(this.world);}
  send(action:LabAction,now=Date.now()) {return applyAction(this.world,this.selfId,action,now);}
  tick(now=Date.now()) {advanceWorld(this.world,now);}
  get report() {return codeLabReport(this.world,this.selfId);}
}
