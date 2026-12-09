import {isStudioPortraitData} from './islandStudioPortraitData';
const MAX_SIDE=1280;
const MAX_AREA=1280*960;
const MAX_PNG_BYTES=8*1024*1024;
export type StudioCaptureSource='3d'|'2d';
export type StudioCapture={blob:Blob;source:StudioCaptureSource};
type Rect={x:number;y:number;width:number;height:number};

export function studioPhotoSize(width:number,height:number){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return null;
 const scale=Math.min(1,MAX_SIDE/Math.max(width,height),Math.sqrt(MAX_AREA/(width*height)));
 return {width:Math.max(1,Math.floor(width*scale)),height:Math.max(1,Math.floor(height*scale))};
}
export function fitStudioPortrait(box:Rect,width:number,height:number,alignment:string|null):Rect|null{
 if(![box.x,box.y,box.width,box.height,width,height].every(Number.isFinite)||Math.min(box.width,box.height,width,height)<=0)return null;
 if(alignment==='none')return box;
 // The selected-hero SVG uses xMidYMax meet. A plain SVG image uses xMidYMid meet.
 if(alignment!==null&&alignment!==''&&alignment!=='xMidYMax meet'&&alignment!=='xMidYMid meet'&&alignment!=='xMidYMid')return null;
 const scale=Math.min(box.width/width,box.height/height),w=width*scale,h=height*scale;
 return {x:box.x+(box.width-w)/2,y:box.y+(box.height-h)*(alignment==='xMidYMax meet'?1:.5),width:w,height:h};
}
function exportPng(frame:HTMLCanvasElement):Promise<Blob|null>{
 return new Promise(resolve=>{
  try{
   frame.toBlob(blob=>resolve(blob&&blob.type==='image/png'&&blob.size>0&&blob.size<=MAX_PNG_BYTES?blob:null),'image/png');
  }catch{resolve(null);}
 });
}
function canvasFrame(width:number,height:number){
 const size=studioPhotoSize(width,height);if(!size)return null;
 const frame=document.createElement('canvas');frame.width=size.width;frame.height=size.height;
 const context=frame.getContext('2d');
 return context?{frame,context}:null;
}
async function png(source:CanvasImageSource,width:number,height:number):Promise<Blob|null>{
 try{
  const target=canvasFrame(width,height);if(!target)return null;
  target.context.drawImage(source,0,0,target.frame.width,target.frame.height);return exportPng(target.frame);
 }catch{return null;}
}
function decodeImage(src:string):Promise<HTMLImageElement|null>{
 return new Promise(resolve=>{
  const image=new Image();
  const finish=(decoded:HTMLImageElement|null)=>{
   clearTimeout(timeout);image.onload=image.onerror=null;resolve(decoded);
  };
  const timeout=setTimeout(()=>finish(null),5000);
  image.onload=()=>finish(image.naturalWidth>0&&image.naturalHeight>0?image:null);
  image.onerror=()=>finish(null);image.src=src;
 });
}
function allowedSvg(svg:SVGSVGElement){
 if(svg.querySelector('foreignObject,script,use,style,link,iframe,object,embed'))return false;
 for(const node of [svg,...svg.querySelectorAll('*')]){
  for(const attr of Array.from(node.attributes)){
   if(/^on/i.test(attr.name)||/\burl\s*\(/i.test(attr.value))return false;
   if(attr.localName.toLowerCase()==='href'&&(node.localName!=='image'||attr.namespaceURI!==null||!isStudioPortraitData(attr.value)))return false;
  }
 }
 return true;
}
function marker(context:CanvasRenderingContext2D,box:Rect,caption:string){
 if(!caption)return;
 const x=box.x+box.width/2,y=box.y+box.height-4;
 context.beginPath();context.arc(x,y,6,0,Math.PI*2);context.fillStyle='#246759';context.fill();
 context.font='bold 5px sans-serif';context.fillStyle='white';context.textAlign='center';
 context.fillText(Array.from(caption).slice(0,2).join(''),x,y+1.6);
}
async function svgPng(svg:SVGSVGElement):Promise<Blob|null>{
 try{
  if(!allowedSvg(svg))return null;
  const {x,y,width,height}=svg.viewBox.baseVal;
  const target=canvasFrame(width*4,height*4);
  if(!target||!Number.isFinite(x)||!Number.isFinite(y))return null;
  const nodes=Array.from(svg.querySelectorAll<SVGImageElement>('image'));
  if(nodes.length>4)return null;
  const sceneTransform=svg.getCTM();
  const layers=nodes.map(node=>{
   const source=node.getAttribute('href'),alignment=node.getAttribute('preserveAspectRatio');
   const box={x:node.x.baseVal.value,y:node.y.baseVal.value,width:node.width.baseVal.value,height:node.height.baseVal.value};
   const offset=node.getCTM(),space=sceneTransform&&offset?sceneTransform.inverse().multiply(offset):undefined;
   const name=node.parentElement?.querySelector('title')?.textContent?.trim()??'';
   return {source,alignment,box,space,name};
  });
  if(layers.some(layer=>!isStudioPortraitData(layer.source)||!fitStudioPortrait(layer.box,1,1,layer.alignment)))return null;
  // Some Chromium releases reject exporting a canvas that originated in an SVG
  // which contained even an inline PNG. Draw the two trusted layers separately.
  const copy=svg.cloneNode(true) as SVGSVGElement;
  copy.querySelectorAll('image').forEach(image=>image.remove());
  copy.setAttribute('width',String(target.frame.width));copy.setAttribute('height',String(target.frame.height));
  copy.setAttribute('preserveAspectRatio','xMidYMid meet');
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml'}));
  try{
   const [vector,...portraits]=await Promise.all([decodeImage(url),...layers.map(layer=>decodeImage(layer.source!))]);
   if(!vector)return null;
   const {frame,context}=target;
   context.drawImage(vector,0,0,frame.width,frame.height);
   const scale=Math.min(frame.width/width,frame.height/height);
   for(let index=0;index<layers.length;index++){
    const layer=layers[index],picture=portraits[index];
    context.save();
    context.translate((frame.width-width*scale)/2,(frame.height-height*scale)/2);
    context.scale(scale,scale);context.translate(-x,-y);
    if(layer.space)context.transform(layer.space.a,layer.space.b,layer.space.c,layer.space.d,layer.space.e,layer.space.f);
    const fit=picture&&fitStudioPortrait(layer.box,picture.naturalWidth,picture.naturalHeight,layer.alignment);
    if(picture&&fit)context.drawImage(picture,fit.x,fit.y,fit.width,fit.height);
    else marker(context,layer.box,layer.name);
    context.restore();
   }
   return await exportPng(frame);
  }finally{URL.revokeObjectURL(url);}
 }catch{return null;}
}
export async function captureStudioScene(root:HTMLElement|null):Promise<StudioCapture|null>{
 const active=root?.querySelector<HTMLElement>('[data-studio-render]');
 if(!active)return null;
 if(active.dataset.studioRender==='3d'){
  const canvas=active.querySelector('canvas');
  const blob=canvas&&await png(canvas,canvas.width,canvas.height);
  if(blob)return {blob,source:'3d'};
 }
 const svg=active.querySelector<SVGSVGElement>('svg.island-studio-flat');
 const blob=svg&&await svgPng(svg);
 return blob?{blob,source:'2d'}:null;
}
