import * as T from 'three';
import {islandHash} from './islandSceneModels';
import type {IslandSceneTerrain,IslandSceneWorld} from './islandSceneTypes';

export const tileHeight=(terrain:IslandSceneTerrain|undefined)=>terrain==='sea'||terrain==='river'||!terrain?-.16:terrain==='sand'?.055:terrain==='bridge'?.055:.115;
export const isWater=(t:IslandSceneTerrain|undefined)=>t===undefined||t==='river'||t==='sea';
export const tileLookup=(world:IslandSceneWorld)=>(x:number,z:number)=>x>=0&&z>=0&&x<world.width&&z<world.height?world.tiles[z*world.width+x]?.terrain:undefined;

type Pair=[number,number];
export function createIslandTerrain(world:IslandSceneWorld,season:string,low:boolean) {
  const autumn=/autumn|fall|秋/.test(season),winter=/winter|冬/.test(season),spring=/spring|春/.test(season);
  const palettes:Record<Exclude<IslandSceneTerrain,'sea'|'river'|'bridge'>,string>={
    grass:winter?'#b9d7b4':autumn?'#b0be74':spring?'#91c584':'#85bd79',sand:'#efcd9c',plaza:'#e3bb90',path:'#d4ae7e',
  };
  const get=tileLookup(world), p:number[]=[], c:number[]=[], f:number[]=[], color=new T.Color();
  const tri=(a:T.Vector3,b:T.Vector3,d:T.Vector3,shade:T.Color,positions=p)=>{
    positions.push(a.x,a.y,a.z,b.x,b.y,b.z,d.x,d.y,d.z);
    if(positions===p)for(let i=0;i<3;i++)c.push(shade.r,shade.g,shade.b);
  };
  const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
  const corners:Pair[]=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];
  const angles=[Math.PI,Math.PI*1.5,0,Math.PI*.5];
  const shore='#bf9772'; const shaded='#a8836e'; const fog='#fff'; const white=new T.Color(fog);
  for(const tile of world.tiles){
    const {x,z,terrain}=tile;
    if(terrain==='sea'||terrain==='river'||terrain==='bridge')continue;
    const exposed=[isWater(get(x,z-1)),isWater(get(x+1,z)),isWater(get(x,z+1)),isWater(get(x-1,z))];
    const y=tileHeight(terrain), landColor=new T.Color(palettes[terrain]);
    const fieldVariation=(islandHash(x+':'+z)-.47)*.06;
    landColor.offsetHSL(fieldVariation/3,fieldVariation/3,fieldVariation);
    const outline:{x:number;z:number;side:number;arc:boolean}[]=[];
    for(let i=0;i<4;i++){
      const [cx,cz]=corners[i], previous=(i+3)%4, round=exposed[previous]&&exposed[i], steps=round?(low?2:4):0;
      if(!round){outline.push({x:cx,z:cz,side:i,arc:false});continue;}
      const r=terrain==='sand'?.33:.29, centerX=Math.sign(cx)*(.5-r),centerZ=Math.sign(cz)*(.5-r);
      for(let seg=0;seg<=steps;seg++){
        const theta=angles[i]+Math.PI*.5*seg/steps;
        outline.push({x:centerX+Math.cos(theta)*r,z:centerZ+Math.sin(theta)*r,side:i,arc:seg<steps});
      }
    }
    for(let idx=0;idx<outline.length;idx++){
      const a=outline[idx], b=outline[(idx+1)%outline.length];
      const topA=v(x+a.x,y,z+a.z),topB=v(x+b.x,y,z+b.z);
      tri(v(x,y,z),topB,topA,landColor);
      if(!a.arc&&!exposed[a.side])continue;
      const lowA=v(x+a.x,-.15,z+a.z),lowB=v(x+b.x,-.15,z+b.z);
      color.set(a.side===0||a.side===3?shaded:shore);
      tri(topA,topB,lowB,color);tri(topA,lowB,lowA,color);
      const rand=islandHash('foam:'+x+':'+z+':'+idx);
      if(rand<.26)continue;
      const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
      if(len<.04)continue;
      const nx=dz?dz/len:0,nz=-dx/len, shift=.044+rand*.04;
      const start=v(x+a.x+dx*.09+nx*shift,-.123,z+a.z+dz*.09+nz*shift);
      const end=v(x+b.x-dx*.08+nx*shift,-.123,z+b.z-dz*.08+nz*shift);
      const extendedA=start.clone().add(v(nx*.038,0,nz*.038)),extendedB=end.clone().add(v(nx*.038,0,nz*.038));
      tri(start,extendedA,end,white,f);tri(end,extendedA,extendedB,white,f);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(c,3));
  geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const foam=new T.BufferGeometry();
  foam.setAttribute('position',new T.Float32BufferAttribute(f,3));foam.computeBoundingSphere();
  return {geometry,foam};
}

export function makeIslandWater(low:boolean) {
  return new T.ShaderMaterial({
    uniforms:{clock:{value:0},sea:{value:new T.Color('#78cad0')},deep:{value:new T.Color('#4fa6bb')},glint:{value:new T.Color('#cbf1df')}},
    vertexShader:`
      varying vec2 at;
      void main(){
        vec4 point=modelMatrix*vec4(position,1.0);
        at=point.xz;
        gl_Position=projectionMatrix*viewMatrix*point;
      }`,
    fragmentShader:`
      varying vec2 at;
      uniform float clock;
      uniform vec3 sea;
      uniform vec3 deep;
      uniform vec3 glint;
      void main(){
        float wave=0.5+0.5*sin(at.x*.68+at.y*.27+clock*.8);
        float broad=0.5+0.5*sin(at.y*.173-at.x*.124+clock*.32);
        float fleck=0.0;
        ${low?'fleck=pow(max(0.0,sin(at.x*2.8+at.y*1.6-clock)),24.0)*.035;':
          'float rip=sin(at.x*2.5+at.y*1.7-clock*1.1+2.0*sin(at.y*.67)); fleck=pow(max(rip,0.0),22.0)*.075*(.3+wave*.7);'}
        vec3 paint=mix(deep,sea,.28+.42*broad+wave*.18);
        gl_FragColor=vec4(mix(paint,glint,fleck),1.0);
        #include <colorspace_fragment>
      }`,
  });
}
