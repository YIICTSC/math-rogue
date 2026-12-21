export const authored=[[[56,47,0],[71,83,1],[61,69,0]],[[69,83,1],[57,47,0],[74,66,0]],[[54,62,0],[72,56,1],[65,75,0],[58,73,1]],[[74,64,0],[58,74,1],[68,57,0],[56,44,1]],[[49,62,1],[73,62,0],[66,82,1],[58,49,0]],[[70,61,0],[56,72,1],[71,82,0],[59,46,1]],[[55,42,1],[73,85,0],[49,58,0],[76,60,1],[64,78,1]],[[72,56,1],[54,64,0],[75,63,0],[50,66,1],[66,78,1]],[[56,47,0],[69,82,1]]];
export function optimum(start,hoop,high){
 const frames=high?10:5;
 return Array.from({length:19},(_,i)=>start-9+i).map(player=>{
  const vx=Math.max(-14,Math.min(14,Math.trunc(8*(start-player)/5)));
  return {player,gap:Math.abs(start*8+frames*vx-hoop*8)};
 }).sort((a,b)=>a.gap-b.gap||Math.abs(a.player-64)-Math.abs(b.player-64))[0];
}
export function toward(p,t){return p<t?2:p>t?1:0;}
