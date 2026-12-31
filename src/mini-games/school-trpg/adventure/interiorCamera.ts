/** The established landscape room is kept exactly as-is. On a tall screen,
 * fit the room in the upper usable area rather than centering it vertically
 * behind the bottom controls. The extra field space remains game canvas. */
export const INTERIOR_VIEW_BOX='5 0 660 430';
const ROOM_LEFT=5,ROOM_WIDTH=660,ROOM_HEIGHT=430,TOP_PX=12,SAFE_GAP=8;
export function portraitInteriorViewBox(width:number,height:number,safeHeight:number,heroX:number,selectedX?:number){
 if(![width,height,safeHeight,heroX].every(Number.isFinite)||width<=0||height<=0||safeHeight<=TOP_PX+SAFE_GAP)return INTERIOR_VIEW_BOX;
 // A selected neighbour brings the player and that actor a little closer,
 // provided the whole room still fits vertically above the measured HUD.
 // No focus means all horizontal room edges remain visible.
 const focus=selectedX!==undefined&&Number.isFinite(selectedX);
 const contrast=focus?1.16:1,center=focus?(heroX+selectedX!)/2:heroX;
 const focusSpan=focus?Math.abs(heroX-selectedX!)+100:100;
 const scale=Math.min(width/ROOM_WIDTH*contrast,(safeHeight-TOP_PX-SAFE_GAP)/ROOM_HEIGHT,width/focusSpan);
 if(!Number.isFinite(scale)||scale<=0)return INTERIOR_VIEW_BOX;
 const worldWidth=width/scale,worldHeight=height/scale;
 const left=worldWidth>=ROOM_WIDTH?ROOM_LEFT+(ROOM_WIDTH-worldWidth)/2:Math.max(ROOM_LEFT,Math.min(ROOM_LEFT+ROOM_WIDTH-worldWidth,center-worldWidth/2));
 // The SVG continues to fill the actual field. Maintaining the ratio of
 // its viewBox to its viewport preserves uniform projection and hit tests.
 return [left,-TOP_PX/scale,worldWidth,worldHeight].map(v=>Number(v.toFixed(5))).join(' ');
}

/** The compact landscape room is fitted to whichever clear rectangle beside
 * the action rail and movement pad gives the largest unobstructed view. */
export function shortLandscapeInteriorViewBox(width:number,height:number,hudLeft:number,padTop:number,padRight:number,headerBottom=0){
 if(![width,height,hudLeft,padTop,padRight].every(Number.isFinite)||width<=0||height<=0)return INTERIOR_VIEW_BOX;
 const gap=7, right=Math.min(width-gap,hudLeft-gap), bottom=height-gap, top=Math.max(gap,headerBottom+gap);
 const candidates=[{left:gap,top,right,bottom:Math.min(bottom,padTop-gap)},{left:Math.max(gap,padRight+gap),top,right,bottom}];
 const fit=candidates.map(r=>({...r,scale:Math.min((r.right-r.left)/ROOM_WIDTH,(r.bottom-r.top)/ROOM_HEIGHT)})).sort((a,b)=>b.scale-a.scale)[0];
 if(fit.scale<=0)return INTERIOR_VIEW_BOX;
 const scale=fit.scale,w=width/scale,h=height/scale;
 const x=fit.left+(fit.right-fit.left-ROOM_WIDTH*scale)/2,y=fit.top+(fit.bottom-fit.top-ROOM_HEIGHT*scale)/2;
 return [ROOM_LEFT-x/scale,-y/scale,w,h].map(v=>Number(v.toFixed(5))).join(' ');
}

export type RoomBounds = {left:number;top:number;right:number;bottom:number};
type RoomPoint={x:number;y:number};
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const intersects=(a:RoomBounds,b:RoomBounds)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
const area=(r:RoomBounds)=>(r.right-r.left)*(r.bottom-r.top);
const valid=(r:RoomBounds)=>[r.left,r.top,r.right,r.bottom].every(Number.isFinite)&&r.right>r.left&&r.bottom>r.top;
const view=(width:number,height:number,scale:number,x:number,y:number)=>[-x/scale,-y/scale,width/scale,height/scale].map(v=>Number(v.toFixed(5))).join(' ');

/** Quarter-view room camera: keep the actor(s) clear of the real screen-space
 * HUD, not the entire room shrunk to fit an unobstructed postage stamp. */
export function focusedInteriorViewBox(width:number,height:number,hero:RoomPoint,selected:RoomPoint|undefined,obstacles:readonly RoomBounds[],headerBottom=0,overview=false,actualFocus?:RoomBounds){
 if(![width,height,hero.x,hero.y,headerBottom].every(Number.isFinite)||width<=0||height<=0)return INTERIOR_VIEW_BOX;
 const gap=6,field={left:gap,top:clamp(headerBottom+gap,gap,height-gap),right:width-gap,bottom:height-gap};
 const blocks=obstacles.filter(valid).map(b=>({left:Math.max(field.left,b.left-gap),right:Math.min(field.right,b.right+gap),top:Math.max(field.top,b.top-gap),bottom:Math.min(field.bottom,b.bottom+gap)})).filter(valid);
 // Nested SVG source sheets have a larger browser bounding rectangle than
 // their clipped artwork. Reserve that conservative footprint as well.
 const fallback:RoomBounds=selected
  ?{left:Math.min(hero.x-39,selected.x-44),right:Math.max(hero.x+117,selected.x+112),top:Math.min(hero.y-75,selected.y-90),bottom:Math.max(hero.y+81,selected.y+80)}
  :{left:hero.x-39,right:hero.x+117,top:hero.y-75,bottom:hero.y+81};
 const focus=actualFocus&&valid(actualFocus)?actualFocus:fallback;
 const wanted=overview?{left:ROOM_LEFT,right:ROOM_LEFT+ROOM_WIDTH,top:0,bottom:ROOM_HEIGHT}:focus;
 const xs=[field.left,field.right,...blocks.flatMap(b=>[b.left,b.right])].sort((a,b)=>a-b);
 const ys=[field.top,field.bottom,...blocks.flatMap(b=>[b.top,b.bottom])].sort((a,b)=>a-b);
 const target=overview?Infinity:Math.max(1.06,Math.min(2.12,width/510));
 let best:{r:RoomBounds;scale:number;score:number}|undefined;
 for(let a=0;a<xs.length;a++)for(let b=a+1;b<xs.length;b++)for(let c=0;c<ys.length;c++)for(let d=c+1;d<ys.length;d++){
  const r={left:xs[a],right:xs[b],top:ys[c],bottom:ys[d]};
  if(!valid(r)||blocks.some(o=>intersects(o,r)))continue;
  const scale=Math.min(target,(r.right-r.left)/(wanted.right-wanted.left+(overview?0:14)),(r.bottom-r.top)/(wanted.bottom-wanted.top+(overview?0:10)));
  if(scale<=0)continue;
  const score=scale*(1+Math.min(1,area(r)/(width*height))*.025);
  if(!best||score>best.score)best={r,scale,score};
 }
 if(!best)return INTERIOR_VIEW_BOX;
 const {r,scale}=best;
 // Keep the room centred where possible; pan only enough to make the
 // current player and nearby resident fully visible.
 const x=clamp(width/2-(ROOM_LEFT+ROOM_WIDTH/2)*scale,r.left-wanted.left*scale,r.right-wanted.right*scale);
 const y=clamp(height/2-ROOM_HEIGHT/2*scale,r.top-wanted.top*scale,r.bottom-wanted.bottom*scale);
 return view(width,height,scale,x,y);
}

/** Building editor remains an overview; its test-walk gets a close view of
 * the selected floor/height. No camera state is serialized. */
export function yardWalkingViewBox(width:number,height:number,point:RoomPoint,bounds?:RoomBounds){
 if(!(width>0&&height>0&&Number.isFinite(point.x)&&Number.isFinite(point.y)))return undefined;
 const box=bounds&&valid(bounds)?bounds:{left:point.x-60,right:point.x+60,top:point.y-80,bottom:point.y+40};
 const scale=Math.min(Math.max(1.15,Math.min(2.0,width/420)),width/(box.right-box.left+18),height/(box.bottom-box.top+16));
 const x=clamp(width/2-point.x*scale,5-box.left*scale,width-5-box.right*scale),y=clamp(height/2-(point.y-28)*scale,5-box.top*scale,height-5-box.bottom*scale);
 return view(width,height,scale,x,y);
}
