
import assert from 'node:assert/strict';
const R=2,D=4,A=5;
const design=[[[0,3,3]],[[0,4,2]],[[1,4,4]],[[2,1,4]],[[1,2,2]],[[0,2,2]],[[0,1,6],[1,6,6]],[[0,1,4],[1,3,3]]];
export function tileRoute(c,room=0,trial=false){
 const tape=[];
 c.ti_begin(room,trial?1:0,trial?28:41+room*17);
 const input=m=>{tape.push(m);return c.ti_input(m);};
 for(const [selected,x,y] of trial?[[1,2,2]]:design[room]){
  for(let i=0;i<3&&c.ti_get(3)!==selected;i++)input(R);
  assert.equal(c.ti_get(3),selected);
  input(A);for(let i=0;i<x;i++)input(R);for(let j=0;j<y;j++)input(D);input(A);
 }
 assert.equal(c.ti_get(0),2,r(room,trial));
 return {tape,score:c.ti_get(7),lines:c.ti_get(8),mask:c.ti_get(14)};
}
function r(room,trial){return trial?'trial cross':'course '+(room+1);}
export const mosaicSnapshots=c=>[...Array.from({length:22},(_,i)=>c.ti_get(i)),...Array.from({length:64},(_,i)=>c.ti_cell(i%8,Math.floor(i/8)))];
