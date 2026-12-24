// Ordinary input controller for proof only. Reads actual board cells,
// prefers the nearest uncollected individual and estimates one head step.
export const fields=['status','stage','trial','started','target','remaining','collected','player','lives','score','age','clock','splits','heads','turns','pots','shots','hits','penalties','reason','serial','event','period','pulses','lasthit','moveticks','cleared','potsactive','lastcol','lastrow'];
export function steerSeed(get){
 if(!get(3))return 16;
 const player=get(7),candidates=[],ticks=get(22)-get(10)%get(22);
 for(let i=0;i<get(4);i++){
  const k=30+i*5;if(!get(k))continue;
  const col=get(k+1),parent=get(k+3),dir=get(k+4);let row=get(k+2);
  if(parent<0&&col>ticks){
   const nr=row+dir;if(nr>=0&&nr<6&&!get(100+nr*14+col))row=nr;
  }
  candidates.push([col*6+Math.abs(row-player)*3,col,row,i]);
 }
 candidates.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]||a[3]-b[3]);
 if(!candidates.length)return 0;const row=candidates[0][2];return 16|(player>row?4:player<row?8:0);
}
