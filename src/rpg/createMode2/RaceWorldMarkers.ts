import * as THREE from 'three';

type Role = 'spawn' | 'checkpoint' | 'goal';
export type RaceWorldMarker = Readonly<{
  id: string;
  kind: Role;
  at: Readonly<{x:number;y:number;z:number}>;
}>;
export type RaceWorldMarkerLegend = RaceWorldMarker & Readonly<{
  badge: string;
  ordinal?: number;
}>;

const MAX_MARKERS = 14; // One start, up to 12 checkpoints, one goal.
const EMPTY: readonly RaceWorldMarker[] = [];
const palette = { spawn:'#7ff8ba', checkpoint:'#ffd376', goal:'#b9e9ff' } as const;
const clearedColor = '#90a7a0';
const outline = '#091923';
const checkered: [number,number,number] = [1,.96,.84];

export function describeRaceWorldMarkers(input: readonly RaceWorldMarker[]): RaceWorldMarkerLegend[] {
  const markers: RaceWorldMarkerLegend[] = [];
  let ordinal = 0;
  for (const marker of input.slice(0,MAX_MARKERS)) {
    if (!['spawn','checkpoint','goal'].includes(marker.kind) || ![marker.at.x,marker.at.y,marker.at.z].every(Number.isFinite)) continue;
    const at={x:marker.at.x,y:marker.at.y,z:marker.at.z};
    if (marker.kind==='checkpoint') {
      ordinal++;
      markers.push({...marker,at,badge:String(ordinal),ordinal});
    } else markers.push({...marker,at,badge:marker.kind==='spawn'?'S':'G'});
  }
  return markers;
}

/** A checker flag in two perpendicular planes, readable from either side without camera updates. */
function checkerGeometry() {
  const positions:number[] = [], colors:number[] = [];
  const quad = (x:number,y:number,u:number,v:number,crossed:boolean,color:readonly number[]) => {
    for (const [i,j] of [[x,y],[u,y],[u,v],[x,y],[u,v],[x,v]]) {
      positions.push(crossed?0:i,j,crossed?i:0);
      colors.push(color[0],color[1],color[2]);
    }
  };
  for (const crossed of [false,true]) {
    const dark = [.025,.066,.1] as const;
    quad(0,.04,.8,.085,crossed,dark);
    quad(0,.555,.8,.60,crossed,dark);
    quad(0,.085,.045,.555,crossed,dark);
    quad(.75,.085,.8,.555,crossed,dark);
    for (let row=0;row<2;row++) for (let col=0;col<3;col++) {
      const x=.045+col*.235,y=.085+row*.235;
      quad(x,y,x+.235,y+.235,crossed,(row+col)%2===0?checkered:dark);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  return geometry;
}

function makeBadge(marker:RaceWorldMarkerLegend):THREE.Sprite | null {
  if (typeof document==='undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width=128; canvas.height=84;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle=outline;
  ctx.strokeStyle=palette[marker.kind];
  ctx.lineWidth=5;
  ctx.beginPath();
  if(typeof ctx.roundRect==='function')ctx.roundRect(6,6,116,72,16);
  else ctx.rect(6,6,116,72);
  ctx.fill();
  ctx.stroke();
  ctx.textBaseline='middle';
  ctx.textAlign='center';
  ctx.font='700 52px system-ui,sans-serif';
  ctx.fillStyle='#fffdea';
  ctx.fillText(marker.badge,64,45);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.minFilter=THREE.LinearFilter;
  texture.generateMipmaps=false;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthWrite:false,alphaTest:.12,transparent:true,toneMapped:false}));
  sprite.position.set(marker.at.x,marker.at.y+2.03,marker.at.z);
  sprite.scale.set(.74,.485,1);
  sprite.name='RaceWorldMarkerBadge';
  sprite.userData.role=marker.kind;
  sprite.userData.badge=marker.badge;
  return sprite;
}

/** Renderer-owned presentation only. A course marker does not alter collision or scoring. */
export class RaceWorldMarkers {
  readonly group = new THREE.Group();
  private readonly rings:THREE.InstancedMesh;
  private readonly starts:THREE.InstancedMesh;
  private readonly checkpoints:THREE.InstancedMesh;
  private readonly goals:THREE.InstancedMesh;
  private readonly poles:THREE.InstancedMesh;
  private readonly color = new THREE.Color();
  private readonly transform = new THREE.Object3D();
  private sprites:(THREE.Sprite|null)[] = [];
  private source:readonly RaceWorldMarker[] = EMPTY;
  private legend:RaceWorldMarkerLegend[] = [];
  private passed = 0;
  private finished = false;
  private closed = false;

  constructor(parent:THREE.Object3D) {
    const ring = new THREE.RingGeometry(.66,.75,24);
    ring.rotateX(-Math.PI/2);
    const colorMaterial=()=>new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false});
    this.rings=new THREE.InstancedMesh(ring,colorMaterial(),MAX_MARKERS);
    this.starts=new THREE.InstancedMesh(new THREE.ConeGeometry(.29,.56,3),colorMaterial(),MAX_MARKERS);
    this.checkpoints=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.29),colorMaterial(),MAX_MARKERS);
    this.goals=new THREE.InstancedMesh(checkerGeometry(),new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,toneMapped:false}),MAX_MARKERS);
    this.poles=new THREE.InstancedMesh(new THREE.CylinderGeometry(.026,.026,1.4,6),colorMaterial(),MAX_MARKERS);
    this.group.name='RaceWorldMarkers';
    for(const mesh of this.instances()) {
      mesh.count=0;
      mesh.frustumCulled=false;
      this.group.add(mesh);
    }
    parent.add(this.group);
  }

  setCourse(markers: readonly RaceWorldMarker[] = EMPTY) {
    if (this.closed || markers===this.source) return;
    this.source=markers;
    this.legend=describeRaceWorldMarkers(markers);
    this.dropBadges();
    this.sprites=this.legend.map(marker=>{
      const badge=makeBadge(marker);
      if(badge)this.group.add(badge);
      return badge;
    });
    this.updateShapes();
  }

  setProgress(passedCheckpoints:number, finished=false) {
    if (this.closed) return;
    const passed=Number.isFinite(passedCheckpoints)?Math.max(0,Math.floor(passedCheckpoints)):0;
    if(passed===this.passed&&finished===this.finished)return;
    this.passed=passed;this.finished=finished;
    this.updateShapes();
  }

  private instances() {return [this.rings,this.starts,this.checkpoints,this.goals,this.poles];}
  private place(mesh:THREE.InstancedMesh,marker:RaceWorldMarkerLegend,y:number,scale:number,color?:string) {
    this.transform.position.set(marker.at.x,marker.at.y+y,marker.at.z);
    this.transform.scale.setScalar(scale);
    this.transform.updateMatrix();
    mesh.setMatrixAt(mesh.count,this.transform.matrix);
    if(color)mesh.setColorAt(mesh.count,this.color.set(color));
    mesh.count++;
  }

  private updateShapes() {
    const instances=this.instances();
    for(const mesh of instances)mesh.count=0;
    const last=this.legend.filter(marker=>marker.kind==='checkpoint').length;
    for(const [i,marker] of this.legend.entries()) {
      const cleared=marker.kind==='checkpoint'&&(marker.ordinal??Infinity)<=this.passed;
      const next=!this.finished&&(marker.kind==='checkpoint'&&marker.ordinal===this.passed+1||marker.kind==='goal'&&this.passed>=last);
      const tint=cleared?clearedColor:palette[marker.kind], size=next?1.20:cleared?.77:1;
      this.place(this.rings,marker,.027,next?1.15:1,tint);
      if(marker.kind==='spawn') this.place(this.starts,marker,1.43,1,tint);
      if(marker.kind==='checkpoint') this.place(this.checkpoints,marker,1.40,size,tint);
      if(marker.kind==='goal') {
        this.place(this.poles,marker,.78,1,tint);
        this.place(this.goals,marker,1.16,size);
      }
      const badge=this.sprites[i];
      if(badge){
        badge.material.opacity=cleared?.73:1;
        badge.scale.set(.74*size,.485*size,1);
      }
    }
    for(const mesh of instances){
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
  }

  private dropBadges() {
    for(const sprite of this.sprites){
      if(!sprite)continue;
      sprite.removeFromParent();
      sprite.material.map?.dispose();
      sprite.material.dispose();
    }
    this.sprites=[];
  }

  dispose() {
    if(this.closed)return;
    this.closed=true;
    this.dropBadges();
    for(const mesh of this.instances()) {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
      mesh.dispose();
    }
    this.group.clear();
    this.group.removeFromParent();
  }
}
