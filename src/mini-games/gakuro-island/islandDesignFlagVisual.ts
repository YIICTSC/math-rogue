import * as T from 'three';
import {DESIGN_PALETTE, DESIGN_HD_SIZE, DESIGN_SIZE, designSize, isBlankDesign, validDesignPixels} from './islandDesignCanvasData';
import type {IslandSceneProps} from './islandSceneTypes';

const BACKGROUND='#fff3cf', BINDING='#63526d', TRIM='#e7af60';

export function islandDesignFlagAnchor(world:IslandSceneProps['world']) {
  // Attach to the existing hall roof. No tile or hitbox is added.
  return world.entities.find(entity=>entity.kind==='hall');
}

function paintSource(canvas:HTMLCanvasElement,pixels:string,fixedSize?:number) {
  const size=designSize(pixels);
  const target=fixedSize??size,scale=target/size;
  if(canvas.width!==target||canvas.height!==target)canvas.width=canvas.height=target;
  const ctx=canvas.getContext('2d');
  if(!ctx)return false;
  ctx.fillStyle=BACKGROUND;
  ctx.fillRect(0,0,target,target);
  for(let i=0;i<pixels.length;i++){
    const index=Number(pixels[i]);
    if(!Number.isInteger(index))continue;
    ctx.fillStyle=DESIGN_PALETTE[index];
    ctx.fillRect((i%size)*scale,Math.floor(i/size)*scale,scale,scale);
  }
  return true;
}

const usable=(pixels:unknown):pixels is string=>validDesignPixels(pixels)&&!isBlankDesign(pixels);

export function createIslandDesignFlag3d() {
  const root=new T.Group();
  root.name='IslandDesignFlag';
  root.visible=false;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=DESIGN_HD_SIZE;
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.magFilter=T.NearestFilter;
  // Keep pixels sharp nearby and average them when the flag is small on screen.
  texture.minFilter=T.LinearMipmapLinearFilter;

  const panelGeometry=new T.PlaneGeometry(.54,.54);
  const frameGeometry=new T.BoxGeometry(.61,.61,.026);
  const mastGeometry=new T.CylinderGeometry(.015,.021,.77,8);
  const tipGeometry=new T.SphereGeometry(.029,8,6);
  const cloth=new T.MeshBasicMaterial({map:texture,toneMapped:false});
  const frame=new T.MeshLambertMaterial({color:BINDING});
  const brass=new T.MeshLambertMaterial({color:TRIM});
  const backing=new T.Mesh(frameGeometry,frame);
  backing.position.set(0,2.005,0);
  root.add(backing);
  for(const side of [-1,1]){
    const panel=new T.Mesh(panelGeometry,cloth);
    panel.position.set(0,2.005,side*.014);
    if(side<0)panel.rotation.y=Math.PI;
    root.add(panel);
  }
  for(const x of [-.326,.326]){
    const mast=new T.Mesh(mastGeometry,frame);
    mast.position.set(x,1.927,0);
    const tip=new T.Mesh(tipGeometry,brass);
    tip.position.set(x,2.317,0);
    root.add(mast,tip);
  }

  let current:string|undefined,disposed=false;
  return {
    root,
    setPixels(pixels?:string){
      if(disposed||current===pixels)return;
      current=pixels;
      root.visible=usable(pixels)&&paintSource(canvas,pixels,DESIGN_HD_SIZE);
      if(root.visible)texture.needsUpdate=true;
    },
    dispose(){
      if(disposed)return;
      disposed=true;
      root.removeFromParent();
      root.clear();
      texture.dispose();
      for(const geometry of [panelGeometry,frameGeometry,mastGeometry,tipGeometry])geometry.dispose();
      for(const material of [cloth,frame,brass])material.dispose();
      canvas.width=canvas.height=0;
    },
  };
}

const mapStamps=new WeakMap<CanvasRenderingContext2D,{canvas:HTMLCanvasElement;pixels:string}>();

/** Stamp the design onto the existing fallback render. Coordinates are the hall cell centre. */
export function drawIslandDesignFlag2d(ctx:CanvasRenderingContext2D,x:number,z:number,unit:number,pixels?:string){
  if(!usable(pixels)||!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(unit)||unit<=0)return;
  let stamp=mapStamps.get(ctx);
  if(!stamp){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=DESIGN_SIZE;
    stamp={canvas,pixels:''};
    mapStamps.set(ctx,stamp);
  }
  if(stamp.pixels!==pixels){
    if(!paintSource(stamp.canvas,pixels))return;
    stamp.pixels=pixels;
  }
  const side=Math.max(8,unit*.49), top=z-side*.76, left=x-side*.5;
  const edge=Math.max(1,side*.055), pole=Math.max(1,side*.055);
  ctx.save();
  ctx.fillStyle=BINDING;
  ctx.fillRect(left-edge-pole,top-edge*2,pole,side+edge*5);
  ctx.fillRect(left+side+edge,top-edge*2,pole,side+edge*5);
  ctx.fillRect(left-edge,top-edge,side+edge*2,side+edge*2);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(stamp.canvas,left,top,side,side);
  ctx.fillStyle=TRIM;
  ctx.fillRect(left-edge-pole,top-edge*3,pole,edge);
  ctx.fillRect(left+side+edge,top-edge*3,pole,edge);
  ctx.restore();
}
