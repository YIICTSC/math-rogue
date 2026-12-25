import {idleSourceFacing,mirrorIdle} from './idleFacing';
import {drawD1HeroAction,loadD1HeroArt} from '../dungeons1/drawHero';
import {drawD2HeroAction,loadD2HeroActions} from '../dungeons2/heroActions';
import {assetUrl} from '../../../utils/assetPaths';
import {isProtagonistId,studentHero} from './content';
const atlases=new Map<string,HTMLImageElement>();
export function studentSpriteUrl(id:string,transformed=false){if(id.startsWith('dungeons2-'))return assetUrl(`sprites/dungeons2/${id.slice(10)}${transformed?'-transformed':''}-directions.webp`);return assetUrl(`sprites/wandering-student/${studentHero(id).id}${transformed&&(id.startsWith('magic-')||id.startsWith('dungeons2-'))?'-transformed':''}.webp`);}
export function loadStudentSprite(id:string,transformed=false){if(typeof Image==='undefined'||!isProtagonistId(id))return;loadD1HeroArt(id,transformed);loadD2HeroActions(id,transformed);if(id.startsWith('dungeons2-'))loadD2HeroActions(id,!transformed);const key=id+(transformed&&(id.startsWith('magic-')||id.startsWith('dungeons2-'))?'-transformed':'');let image=atlases.get(key);if(!image){image=new Image();const url=studentSpriteUrl(id,transformed);if(!id.startsWith('dungeons2-')){image.crossOrigin='anonymous';const fallback=image;image.onerror=()=>{fallback.onerror=null;fallback.removeAttribute('crossorigin');fallback.src=url;};}image.src=url;atlases.set(key,image);}return image;}
export function studentDirection(dir:{x:number;y:number}){const x=Math.sign(dir.x),y=Math.sign(dir.y);return y>0?(x>0?4:x<0?5:0):y<0?(x>0?6:x<0?7:1):x>0?2:x<0?3:0;}
export function drawStudentSprite(ctx:CanvasRenderingContext2D,id:string,dir:{x:number;y:number},x:number,y:number,size:number,transformed=false,smooth=false){
 const image=loadStudentSprite(id,transformed), facing=studentDirection(dir), abyss=id.startsWith('dungeons2-');
 if(abyss&&drawD2HeroAction(ctx,id,facing,x,y,size,transformed,image,smooth))return true;
 if(!image?.complete||!image.naturalWidth)return false;
 if(!abyss&&drawD1HeroAction(ctx,id,image,facing,x,y,size,transformed,smooth))return true;
 const sourceFacing=idleSourceFacing(id,facing),w=image.naturalWidth/4,h=image.naturalHeight/2;
 ctx.save();ctx.imageSmoothingEnabled=smooth;
 if(mirrorIdle(id,facing)){ctx.translate(2*x+size,0);ctx.scale(-1,1);}
 // The lower edge of these two base sheets contains a fragment of another pose.
 const trim=!transformed && sourceFacing===5 && (id==='dungeons2-lyria'||id==='dungeons2-noctia') ? 18 : 0;
 ctx.drawImage(image,sourceFacing%4*w,Math.floor(sourceFacing/4)*h,w,h-trim,x,y,size,size*(h-trim)/h);
 ctx.restore();return true;
}
