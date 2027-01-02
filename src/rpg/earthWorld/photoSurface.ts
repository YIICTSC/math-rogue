import * as THREE from 'three';
import {earthGeo,type EarthProject} from './atlas';
import {pixelAt} from './providers/gsi.mjs';
import {readBoundedBytes} from './rasterAtlas';

const tileSize=256, side=3, span=tileSize*side;

// A local linearization of the project's projection keeps tile coordinates
// precise even far from spawn. Re-anchor when crossing into another tile.
export function photoFrame(project:EarthProject,x:number,z:number,zoom:number){
  const projectPixel=(east:number,south:number)=>{
    const p=earthGeo(project,{x:east,z:south});
    if(p&&p.lat>=24&&p.lat<=47&&p.lon>=122&&p.lon<=154)return pixelAt(p.lat,p.lon,zoom);
  };
  const p=projectPixel(x,z),east=projectPixel(x+1,z),south=projectPixel(x,z+1);
  if(!p||!east||!south)return;
  const left=Math.floor(p.x/tileSize)-1,top=Math.floor(p.y/tileSize)-1;
  return {left,top,origin:new THREE.Vector4(x,z,(p.x-left*tileSize)/span,(p.y-top*tileSize)/span),
    basis:new THREE.Vector4(east.x-p.x,east.y-p.y,south.x-p.x,south.y-p.y).multiplyScalar(1/span)};
}

type Cell={x:number;y:number;key:string};
class PhotoLayer {
  private canvas=document.createElement('canvas');
  private context=this.canvas.getContext('2d');
  readonly texture=new THREE.CanvasTexture(this.canvas);
  readonly origin=new THREE.Vector4();
  readonly basis=new THREE.Vector4();
  private view='';
  private active=new Map<string,AbortController>();
  private images=new Map<string,ImageBitmap>();
  private queue:Cell[]=[];
  private cells=new Map<string,Cell>();
  private dirty=false;
  constructor(private zoom:number){
    this.canvas.width=this.canvas.height=span;
    this.texture.flipY=false;
    this.texture.colorSpace=THREE.SRGBColorSpace;
    this.texture.anisotropy=4;
  }
  get count(){return this.images.size;}
  update(project:EarthProject,x:number,z:number,offline:boolean){
    const frame=offline||!this.context?undefined:photoFrame(project,x,z,this.zoom);
    const view=frame?[frame.left,frame.top].join(','):'';
    if(view!==this.view){
      this.view=view;
      this.cells.clear();
      if(frame){
        this.origin.copy(frame.origin);
        this.basis.copy(frame.basis);
        for(let row=0;row<side;row++)for(let col=0;col<side;col++){
          const key=(frame.left+col)+'/'+(frame.top+row);
          this.cells.set(key,{key,x:col,y:row});
        }
      }
      for(const [key,run] of this.active)if(!this.cells.has(key))run.abort();
      this.context?.clearRect(0,0,span,span);
      for(const [key,image] of this.images){
        const cell=this.cells.get(key);
        if(cell)this.draw(cell,image);
        else{image.close();this.images.delete(key);}
      }
      const distance=(c:Cell)=>Math.abs(c.x-1)+Math.abs(c.y-1);
      this.queue=[...this.cells.values()].filter(c=>!this.images.has(c.key)&&!this.active.has(c.key))
        .sort((a,b)=>distance(a)-distance(b));
      this.dirty=true;
      this.pump();
    }
    if(this.dirty){this.texture.needsUpdate=true;this.dirty=false;}
  }
  private draw(cell:Cell,image:ImageBitmap){
    this.context?.drawImage(image,cell.x*tileSize,cell.y*tileSize);
    this.dirty=true;
  }
  private pump(){
    while(this.queue.length&&this.active.size<2){
      const {key}=this.queue.shift()!;
      const run=new AbortController();
      this.active.set(key,run);
      void this.request(key,run).catch(()=>{/* Transparent holes use mapped ground. */}).finally(()=>{
        this.active.delete(key);
        const cell=this.cells.get(key);
        if(run.signal.aborted&&cell)this.queue.push(cell);
        this.pump();
      });
    }
  }
  private async request(key:string,run:AbortController){
    const signal=AbortSignal.any([run.signal,AbortSignal.timeout(10000)]);
    const response=await fetch('https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/'+this.zoom+'/'+key+'.jpg',
      {signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
    if(!response.ok||!response.body)return;
    const bytes=await readBoundedBytes(response.body,512*1024);
    signal.throwIfAborted();
    const image=await createImageBitmap(new Blob([bytes],{type:'image/jpeg'}));
    const cell=this.cells.get(key);
    if(signal.aborted||!cell||image.width!==tileSize||image.height!==tileSize){image.close();return;}
    this.images.set(key,image);
    this.draw(cell,image);
  }
  dispose(){
    this.cells.clear();this.queue=[];
    for(const run of this.active.values())run.abort();
    for(const image of this.images.values())image.close();
    this.images.clear();this.texture.dispose();
  }
}

// Values are attached per quad. Ground imagery must never cover doors,
// excavations, rail heads, edited blocks, interiors or bridge undersides.
export const PhotoFace={plain:0,ground:1,road:2,roof:3,marking:4,wall:10} as const;
export class PhotoSurface {
  private near=new PhotoLayer(18);
  private far=new PhotoLayer(15);
  private daylight={value:1};
  constructor(private project:EarthProject){}
  update(x:number,z:number,offline:boolean,brightness:number){
    this.daylight.value=brightness;
    this.near.update(this.project,x,z,offline);
    this.far.update(this.project,x,z,offline);
    return this.near.count+this.far.count;
  }
  apply(material:THREE.MeshLambertMaterial,relief=false){
    material.customProgramCacheKey=()=>relief?'earth-photo-relief':'earth-photo-surface';
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{
        closePhoto:{value:this.near.texture},widePhoto:{value:this.far.texture},
        closeOrigin:{value:this.near.origin},wideOrigin:{value:this.far.origin},
        closeBasis:{value:this.near.basis},wideBasis:{value:this.far.basis},
        storeyHeight:{value:this.project.scale==='real'?3:4},daylight:this.daylight
      });
      const shared='varying vec3 earthPosition; varying vec2 surfaceInfo;\n';
      shader.vertexShader=shared+(relief?'':'attribute vec2 photoInfo;\n')+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nearthPosition=(modelMatrix*vec4(position,1.)).xyz; surfaceInfo='+(relief?'vec2(1.,0.);':'photoInfo;'));
      shader.fragmentShader=shared+functions+shader.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb=earthMaterial(diffuseColor.rgb);');
    };
  }
  dispose(){this.near.dispose();this.far.dispose();}
}

const functions=`
uniform sampler2D closePhoto,widePhoto;
uniform vec4 closeOrigin,wideOrigin;
uniform vec4 closeBasis,wideBasis;
uniform float storeyHeight,daylight;
float grain(vec2 p){
  vec3 a=fract(vec3(p.xyx)*.1031);
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
vec4 aerial(sampler2D tiles,vec4 anchor,vec4 basis){
  vec2 uv=anchor.zw+mat2(basis.xy,basis.zw)*(earthPosition.xz-anchor.xy);
  float edge=max(abs(uv.x-.5),abs(uv.y-.5));
  vec4 photo=texture2D(tiles,uv);
  photo.a*=1.-smoothstep(.41,.499,edge);
  return photo;
}
vec3 earthMaterial(vec3 paint){
  float kind=surfaceInfo.x;
  if(kind<.5)return paint;
  vec3 p=earthPosition;
  float dist=distance(cameraPosition,p);
  float fine=1.-smoothstep(10.,52.,dist);
  if(kind<4.5){
    vec4 nearTile=aerial(closePhoto,closeOrigin,closeBasis);
    vec4 farTile=aerial(widePhoto,wideOrigin,wideBasis);
    float road=1.-step(.5,abs(kind-2.));
    float roof=1.-step(.5,abs(kind-3.));
    vec3 tint=mix(paint,vec3(.102,.109,.117),.64*road);
    // When surveyed photography is available it must be continuous across
    // raster road/park/marking boundaries, rather than exposing a voxel mask.
    vec3 c=mix(tint,farTile.rgb*.95,farTile.a*(.98-.50*roof));
    c=mix(c,nearTile.rgb*.95,nearTile.a*(.995-.22*roof));
    float detail=grain(floor(p.xz*71.))*.10+grain(floor(p.xz*19.))*.10;
    // Small aggregate is visible from walking height without blurring the surveyed aerial texture.
    float roofRib=1.-smoothstep(.02,.055,abs(fract(p.x*2.8)-.5));
    return c*(1.+fine*(detail-.10-roof*roofRib*.08));
  }
  // Facade bays in metres, with deep reveals, sills and sky reflections.
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  vec2 tangent=normalize(vec2(-n.z,n.x));
  float along=dot(p.xz,tangent);
  float up=surfaceInfo.y;
  float style=kind-10.;
  bool house=style<1.5;
  bool civic=abs(style-2.)<.5;
  bool apartments=abs(style-3.)<.5;
  bool industrial=abs(style-4.)<.5;
  bool glass=abs(style-5.)<.5;
  bool traditional=style>5.5;
  float spacing=industrial?3.8:glass?1.7:house?2.5:civic?2.8:2.2;
  vec2 bay=vec2(along/spacing,up/storeyHeight);
  vec2 uv=fract(bay);
  float seed=grain(floor(bay));
  vec2 margin=glass?vec2(.055,.09):industrial?vec2(.17,.35):house?vec2(.22,.27):traditional?vec2(.18,.33):civic?vec2(.15,.22):vec2(.13,.23);
  vec2 inset=min(uv,1.-uv)-margin;
  float rim=min(inset.x,inset.y);
  float aa=clamp(fwidth(bay.x)+fwidth(bay.y),.002,.08);
  float windowMask=smoothstep(-aa,aa,rim);
  vec3 wall=mix(paint,vec3(.54,.51,.46),.26);
  if(house)wall=mix(vec3(.58,.54,.48),vec3(.23,.29,.34),.28*grain(floor(p.xz/24.)));
  if(apartments)wall=mix(wall,vec3(.43,.25,.17),.7);
  if(traditional)wall*=vec3(.62,.45,.32);
  // Painted siding, brick courses, or metallic panels instead of one repeated facade.
  float seam=1.-smoothstep(.006,.025,abs(fract(up*5.)-.5));
  float vertical=1.-smoothstep(.01,.028,abs(fract(along*3.+floor(up*5.)*.5)-.5));
  wall*=1.-fine*(house||traditional?seam*.12:apartments?(seam+vertical)*.055:industrial?vertical*.08:seam*.035);
  wall*=.95+.08*grain(floor(vec2(along*2.,up*3.)));
  wall*=mix(.6,1.,smoothstep(.0,.065,uv.y));
  wall*=mix(.36,1.,smoothstep(.0,1.1,up));
  wall*=1.-.22*(1.-smoothstep(.0,.025,abs(rim+.025)));
  vec3 eye=normalize(cameraPosition-p);
  float fresnel=pow(1.-abs(dot(n,eye)),3.);
  float sky=smoothstep(-.05,.65,-eye.y+uv.y*.34+seed*.12);
  vec3 pane=mix(vec3(.024,.044,.058),vec3(.24,.43,.58),sky);
  pane+=vec3(.22,.28,.33)*fresnel;
  pane*=.64+.55*seed;
  if(seed>.64)pane+=vec3(.22,.18,.13)*(1.-smoothstep(.4,.45,uv.y));
  if(daylight<.7&&seed>.58)pane=vec3(2.8,1.25,.42);
  pane*=.4+.6*smoothstep(.0,.055,rim);
  float bar=min(abs(uv.x-.5),abs(uv.y-.68));
  pane=mix(pane,vec3(.046,.057,.06),fine*(1.-smoothstep(.008,.018+aa,bar)));
  return mix(wall,pane,windowMask);
}
`;

// Match the horizon to the scene fog, including the RPG dusk and night phases.
export const photoSky=`
varying vec3 v;
uniform vec3 tone;
uniform float dark;
float skyHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float cloudNoise(vec2 p){
  vec2 i=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(skyHash(i),skyHash(i+vec2(1,0)),u.x),
    mix(skyHash(i+vec2(0,1)),skyHash(i+1.),u.x),u.y);
}
void main(){
  vec3 ray=normalize(v);
  float h=max(0.,ray.y);
  float day=smoothstep(.45,.95,dark);
  vec3 zenith=mix(vec3(.005,.014,.042),vec3(.045,.24,.57),day);
  vec3 sky=mix(tone,zenith,1.-exp(-h*4.));
  vec2 p=ray.xz/(h+.12)*1.9;
  float clouds=.54*cloudNoise(p)+.26*cloudNoise(2.1*p+5.)+.13*cloudNoise(4.5*p)+.07*cloudNoise(9.3*p);
  float cover=smoothstep(.49,.74,clouds)*smoothstep(.01,.22,h);
  sky=mix(sky,mix(tone,vec3(1.32,1.3,1.26),day*.84),cover*.85);
  float sun=max(0.,dot(ray,normalize(vec3(-.55,.7,.52))));
  sky+=vec3(1.,.81,.56)*(pow(sun,14.)*.26+pow(sun,120.)*.4+pow(sun,2800.)*4.)*day;
  sky+=vec3(.7,.8,1.)*step(.999,skyHash(floor(ray.xz*630.)))*(1.-day)*smoothstep(.08,.4,h);
  gl_FragColor=vec4(sky,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
