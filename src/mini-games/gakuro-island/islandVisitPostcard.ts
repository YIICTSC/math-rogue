import type {Terrain} from './engine';
import type {IslandVisitPreview} from './islandVisitPreview';
import type {AlbumFrame} from './islandVisitAlbumState';

const soil:Record<Terrain,string>={grass:'#7cac63',sand:'#e8ca87',sea:'#478ba7',river:'#73c9dc',bridge:'#a9784b',plaza:'#cfad85',path:'#c39f72'};
const themes={
 day:{sky:['#8bcbe2','#e8f6db'],cast:'rgba(238,249,199,.11)',sun:'#fff4bb',edge:'#527d69'},
 sunset:{sky:['#97639c','#ffd2a0'],cast:'rgba(225,114,79,.22)',sun:'#ffe0a1',edge:'#8b637e'},
 moon:{sky:['#24375d','#5778a1'],cast:'rgba(30,52,105,.42)',sun:'#d6f0ff',edge:'#394c70'},
} as const;

export function scenicIslandFrame(map:IslandVisitPreview):AlbumFrame{
 const cx=(map.width-1)>>1,cz=(map.height-1)>>1;
 let frame={x:cx,z:cz,tone:'day' as const},best=-Infinity;
 for(let z=0;z<map.height;z++)for(let x=0;x<map.width;x++){
  let water=0,land=0,shore=0,feature=0;
  for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++){
   const sx=x+dx,sz=z+dz;
   if(sx<0||sx>=map.width||sz<0||sz>=map.height)continue;
   const tile=map.terrain[sz*map.width+sx];
   if(tile==='sea'||tile==='river')water++;
   else if(tile==='bridge')feature+=5;
   else {land++;if(tile==='sand')shore++;if(tile==='path'||tile==='plaza')feature++;}
  }
  const score=Math.min(land,water)*4+Math.min(shore,8)*2+Math.min(feature,12)
   - (Math.abs(cx-x)+Math.abs(cz-z))*.28;
  // Prefer a composition with room for the left/right framing controls.
  if(score>best&&x<Math.max(1,map.width-1)){frame={x,z,tone:'day'};best=score;}
 }
 return frame;
}
export function drawIslandPostcard(canvas:HTMLCanvasElement,map:IslandVisitPreview,frame:AlbumFrame){
 const c=canvas.getContext('2d');if(!c)return;
 const {width:w,height:h}=canvas,t=themes[frame.tone];
 c.clearRect(0,0,w,h);
 const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,t.sky[0]);sky.addColorStop(1,t.sky[1]);
 c.fillStyle=sky;c.fillRect(0,0,w,h);
 c.fillStyle=t.sun;c.beginPath();c.arc(w*.76,h*.28,w*.069,0,Math.PI*2);c.fill();
 if(frame.tone==='moon'){
  c.fillStyle='#dbefff';
  for(const [x,y] of [[.1,.18],[.17,.28],[.29,.12],[.46,.22],[.6,.19],[.87,.09]])c.fillRect(w*x,h*y,2,2);
 }
 const wide=9,halfx=w/20,halfy=h/33;
 const poly=(points:[number,number][],color:string)=>{
  c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();
 };
 c.save();
 c.beginPath();c.rect(0,0,w,h);c.clip();
 for(let z=0;z<wide;z++)for(let x=0;x<wide;x++){
  const sx=frame.x+x-4,sz=frame.z+z-4;
  const tile=(sx>=0&&sz>=0&&sx<map.width&&sz<map.height)?map.terrain[sz*map.width+sx]:'sea';
  const dx=w/2+(x-z)*halfx,dy=h*.30+(x+z)*halfy;
  const level=tile==='sea'||tile==='river'?0:tile==='bridge'?h*.022:h*.013,y=dy-level;
  const detail=Math.abs(Math.imul(sx+17,19349663)^Math.imul(sz+11,83492791));
  if(level)poly([[dx-halfx,y],[dx,y+halfy],[dx+halfx,y],[dx+halfx,y+level],[dx,y+halfy+level],[dx-halfx,y+level]],t.edge);
  poly([[dx,y-halfy],[dx+halfx+.5,y],[dx,y+halfy+.5],[dx-halfx-.5,y]],tile==='grass'?['#7cac63','#86ad69','#77a861','#85aa6c'][detail%4]:soil[tile]);
  if(tile==='sea'||tile==='river'){
   if((sx+sz*3)%3===0)poly([[dx-halfx*.3,y],[dx,y+halfy*.32],[dx+halfx*.27,y],[dx,y+halfy*.47]],'#96d5e0');
  }else if(tile==='grass'&&detail%13<2){
   const shade=frame.tone==='moon'?'#61978d':'#3e845b';
   c.fillStyle='#8e654b';c.fillRect(dx-w*.002,y-h*.039,w*.006,h*.041);
   c.fillStyle=shade;c.beginPath();c.ellipse(dx,y-h*.05,w*(.014+detail%4*.001),h*(.022+detail%5*.001),0,0,Math.PI*2);c.fill();
  }
 }
 c.fillStyle=t.cast;c.globalCompositeOperation='source-atop';c.fillRect(0,0,w,h);
 c.restore();
 c.strokeStyle='rgba(255,255,255,.84)';c.lineWidth=Math.max(2,w/140);c.strokeRect(w*.028,h*.041,w*.944,h*.918);
}
