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
