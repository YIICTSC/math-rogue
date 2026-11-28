import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { assetUrl } from '../../utils/assetPaths';
import type { World } from '../engine';
import { agentPose } from './agentSprite';
import type { CodeLabAgent } from './worldApi';

const colorways = {jade:'#328f8a',amber:'#b26d31',violet:'#8261af'};
type Model = {
  root: THREE.Object3D;
  mixer: THREE.AnimationMixer;
  tint: THREE.MeshStandardMaterial;
  state?: string;
  action?: THREE.AnimationAction;
  at: THREE.Vector3;
};
export class GakuroidModels {
  private source?: GLTF;
  private loading=false;
  private closed=false;
  private models=new Map<string,Model>();
  private group=new THREE.Group();
  constructor(scene:THREE.Object3D,private low:boolean) {
    this.group.name='Gakuroids';
    scene.add(this.group);
  }
  get count(){return this.models.size;}
  private create(agent:CodeLabAgent) {
    const root=this.source!.scene.clone(true), tint=new THREE.MeshStandardMaterial({color:colorways[agent.color],metalness:.38,roughness:.42});
    root.traverse(node=>{
      if(node instanceof THREE.Mesh&&node.material?.name==='Panel')node.material=tint;
    });
    const at=new THREE.Vector3(agent.cell.x+.5,agent.cell.y,agent.cell.z+.5);
    root.position.copy(at);root.scale.setScalar(.85);
    this.group.add(root);
    return {root,tint,at,mixer:new THREE.AnimationMixer(root)};
  }
  private delete(id:string, model:Model) {
    model.mixer.stopAllAction();
    model.mixer.uncacheRoot(model.root);
    model.root.removeFromParent();
    model.tint.dispose();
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
      model.root.rotation.y=(2-agent.facing)*Math.PI/2;
      model.tint.color.set(colorways[agent.color]);
      const tool=model.root.getObjectByName('Wrench');
      if(tool)tool.visible=agent.tool;
      const pose=agentPose(agent,reduced);
      if(pose!==model.state){
        const clip=this.source.animations.find(animation=>animation.name===pose);
        if(clip){
          model.action?.fadeOut(.08);
          model.action=model.mixer.clipAction(clip).reset().setEffectiveTimeScale(pose==='run'?1.7:1).fadeIn(.08).play();
        }
        model.state=pose;
      }
      model.mixer.update(reduced?0:dt);
    }
  }
  dispose() {
    this.closed=true;
    for(const [id,model] of this.models)this.delete(id,model);
    this.group.removeFromParent();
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
