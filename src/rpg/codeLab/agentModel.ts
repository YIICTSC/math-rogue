import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { assetUrl } from '../../utils/assetPaths';
import type { World } from '../engine';
import { VOXEL_CATALOG } from '../voxelCatalog';
import { agentPose } from './agentSprite';
import type { AgentPose, CodeLabAgent } from './worldApi';

const colorways = {jade:'#328f8a',amber:'#b26d31',violet:'#8261af'};
type Model = {
  root: THREE.Object3D;
  mixer: THREE.AnimationMixer;
  tint: THREE.MeshStandardMaterial;
  state?: AgentPose;
  gestureAt?: number;
  lookPitch?:number;
  action?: THREE.AnimationAction;
  at: THREE.Vector3;
  wrench?: THREE.Object3D;
  heldTool?: THREE.Object3D;
  heldBlock: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial>;
};
export class GakuroidModels {
  private source?: GLTF;
  private loading=false;
  private closed=false;
  private models=new Map<string,Model>();
  private group=new THREE.Group();
  private blockGeometry=new THREE.BoxGeometry(.21,.21,.21);
  constructor(scene:THREE.Object3D,private low:boolean) {
    this.group.name='Gakuroids';
    scene.add(this.group);
  }
  get count(){return this.models.size;}
  pose(id:string){return this.models.get(id)?.state;}
  private create(agent:CodeLabAgent) {
    const root=this.source!.scene.clone(true), tint=new THREE.MeshStandardMaterial({color:colorways[agent.color],metalness:.38,roughness:.42});
    root.traverse(node=>{
      if(node instanceof THREE.Mesh&&node.material?.name==='Panel')node.material=tint;
    });
    const at=new THREE.Vector3(agent.cell.x+.5,agent.cell.y,agent.cell.z+.5);
    root.position.copy(at);root.scale.setScalar(.85);
    const arm=root.getObjectByName('ArmR');
    const wrench=root.getObjectByName('Wrench');
    const heldTool=arm&&wrench?.clone(true);
    if(heldTool){
      heldTool.position.set(.04,-.30,.09);
      heldTool.rotation.set(Math.PI/2,0,0);
      heldTool.scale.setScalar(.9);
      arm?.add(heldTool);
    }
    const heldBlock=new THREE.Mesh(this.blockGeometry,new THREE.MeshStandardMaterial({roughness:.85}));
    heldBlock.position.set(.04,-.30,.13);
    arm?.add(heldBlock);
    root.rotation.y=(2-agent.facing)*Math.PI/2;
    this.group.add(root);
    return {root,tint,at,wrench,heldTool,heldBlock,mixer:new THREE.AnimationMixer(root)};
  }
  private delete(id:string, model:Model) {
    model.mixer.stopAllAction();
    model.mixer.uncacheRoot(model.root);
    model.root.removeFromParent();
    model.tint.dispose();
    model.heldBlock.material.dispose();
    this.models.delete(id);
  }
  update(world:World,focus:THREE.Vector3,dt:number,reduced:boolean) {
    const visible=Object.entries(world.players).flatMap(([id,p])=>{
      const agent=p.codeLabAgent;
      if(!agent||agent.realm!==world.dimensionId||p.spectator)return [];
      const distance=Math.hypot(focus.x-agent.cell.x,focus.y-agent.cell.y,focus.z-agent.cell.z);
      return distance>(this.low?16:29)?[]:[{id,agent,distance}];
    }).sort((a,b)=>a.distance-b.distance).slice(0,this.low?10:20);
    if(!this.source&&visible.length&&!this.loading){
      this.loading=true;
      new GLTFLoader().load(assetUrl('models/storybook/code-lab/gakuroid.glb'),gltf=>{
        this.source=gltf;
        if(this.closed)this.dispose();
      },undefined,()=>{});
    }
    if(!this.source)return;
    for(const [id,model] of this.models)if(!visible.some(row=>row.id===id))this.delete(id,model);
    for(const {id,agent} of visible){
      let model=this.models.get(id);
      if(!model){model=this.create(agent);this.models.set(id,model);}
      model.at.set(agent.cell.x+.5,agent.cell.y,agent.cell.z+.5);
      if(reduced||model.root.position.distanceToSquared(model.at)>9)model.root.position.copy(model.at);
      else model.root.position.lerp(model.at,Math.min(1,dt*15));
      const turn=(2-agent.facing)*Math.PI/2-model.root.rotation.y;
      model.root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(reduced?1:Math.min(1,dt*18));
      model.tint.color.set(colorways[agent.color]);
      const pose=agentPose(agent,reduced);
      if(model.wrench)model.wrench.visible=agent.tool&&pose!=='mine';
      if(model.heldTool)model.heldTool.visible=agent.tool&&pose==='mine';
      model.heldBlock.visible=pose==='build';
      if(pose==='build')model.heldBlock.material.color.set(VOXEL_CATALOG[agent.workGesture?.block??agent.selected]?.color??'#f3cb77');
      const working=pose==='mine'||pose==='build';
      const gestureAt=working?agent.workGesture?.at??agent.changedAt:undefined;
      if(pose!==model.state||gestureAt!==model.gestureAt){
        const clip=this.source.animations.find(animation=>animation.name===pose);
        if(clip){
          const next=model.mixer.clipAction(clip);
          const loop=pose==='walk'||pose==='run'||pose==='idle'||pose==='carry'||pose==='sleep';
          next.reset().setLoop(loop?THREE.LoopRepeat:THREE.LoopOnce,loop?Infinity:1);
          next.clampWhenFinished=!loop;
          const duration=working?.44:pose==='walk'?.50:pose==='run'?.36:pose==='jump'?.43:clip.duration;
          next.setEffectiveTimeScale(clip.duration/duration).play();
          if(model.action&&model.action!==next)model.action.crossFadeTo(next,.065,false);
          model.action=next;
        }
        model.state=pose;
        model.gestureAt=gestureAt;
      }
      model.mixer.update(reduced?0:dt);
      const head=model.root.getObjectByName('Head');if(head&&(agent.lookPitch||model.lookPitch))head.rotation.x=-(agent.lookPitch??0)*Math.PI/5;model.lookPitch=agent.lookPitch;
    }
  }
  dispose() {
    this.closed=true;
    for(const [id,model] of this.models)this.delete(id,model);
    this.group.removeFromParent();
    this.blockGeometry.dispose();
    const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();
    this.source?.scene.traverse(node=>{
      if(!(node instanceof THREE.Mesh))return;
      geometries.add(node.geometry);
      (Array.isArray(node.material)?node.material:[node.material]).forEach(m=>materials.add(m));
    });
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
    this.source=undefined;
  }
}
