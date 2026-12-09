import {DESIGN_PALETTE,designSize,validDesignPixels} from './islandDesignCanvasData';
const cache=new Map<string,string>();
export function wearableSwatch(pixels:string|undefined){
 if(!validDesignPixels(pixels))return;
 if(cache.has(pixels))return cache.get(pixels);
 const size=designSize(pixels),colors=Array.from({length:8},()=> '');
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const p=pixels[y*size+x];if(p==='.')continue;
  const start=x;while(x+1<size&&pixels[y*size+x+1]===p)x++;
  colors[Number(p)]+=`M${start} ${y}h${x+1-start}v1H${start}z`;
 }
 const paths=colors.map((d,i)=>d?`<path fill="${DESIGN_PALETTE[i]}" d="${d}"/>`:'').join('');
 const src='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">${paths}</svg>`);
 if(cache.size>=8)cache.delete(cache.keys().next().value!);
 cache.set(pixels,src);return src;
}