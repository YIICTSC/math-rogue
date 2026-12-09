import {isStudioPortraitData} from './islandStudioPortraitData';
const MAX_SIDE=1280;
const MAX_AREA=1280*960;
const MAX_PNG_BYTES=8*1024*1024;
export type StudioCaptureSource='3d'|'2d';
export type StudioCapture={blob:Blob;source:StudioCaptureSource};

export function studioPhotoSize(width:number,height:number){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return null;
 const scale=Math.min(1,MAX_SIDE/Math.max(width,height),Math.sqrt(MAX_AREA/(width*height)));
 return {width:Math.max(1,Math.floor(width*scale)),height:Math.max(1,Math.floor(height*scale))};
}
function png(source:CanvasImageSource,width:number,height:number):Promise<Blob|null>{
 return new Promise(resolve=>{
  try{
   const size=studioPhotoSize(width,height);
   if(!size)return resolve(null);
   const frame=document.createElement('canvas');frame.width=size.width;frame.height=size.height;
   const context=frame.getContext('2d');if(!context)return resolve(null);
   context.drawImage(source,0,0,size.width,size.height);
   frame.toBlob(blob=>resolve(blob&&blob.type==='image/png'&&blob.size>0&&blob.size<=MAX_PNG_BYTES?blob:null),'image/png');
  }catch{resolve(null);}
 });
}
async function svgPng(svg:SVGSVGElement):Promise<Blob|null>{
 try{
  // Only the self-contained drawing is captured. Do not fetch any external references.
  if(svg.querySelector('foreignObject,script,use,style,link'))return null;
  for(const node of svg.querySelectorAll('[href],[xlink\\:href]')){
   if(node.localName!=='image'||node.hasAttribute('xlink:href')||!isStudioPortraitData(node.getAttribute('href')))return null;
  }
  for(const node of svg.querySelectorAll('image'))if(!isStudioPortraitData(node.getAttribute('href')))return null;
  const box=svg.viewBox.baseVal,shape=studioPhotoSize(box.width*4,box.height*4);
  if(!shape)return null;
  const copy=svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute('width',String(shape.width));copy.setAttribute('height',String(shape.height));
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml'}));
  return await new Promise(resolve=>{
   const image=new Image();
   const finish=(blob:Blob|null)=>{
    clearTimeout(timeout);image.onload=image.onerror=null;URL.revokeObjectURL(url);resolve(blob);
   };
   const timeout=setTimeout(()=>finish(null),5000);
   image.onload=()=>{void png(image,shape.width,shape.height).then(finish);};
   image.onerror=()=>finish(null);image.src=url;
  });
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
