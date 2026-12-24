// Independent GF(2) linear algebra for the 25-cell all-off puzzle, not shipped to players.
export const masks=Array.from({length:25},(_,i)=>[i,i%5?i-1:-1,i%5<4?i+1:-1,i>=5?i-5:-1,i<20?i+5:-1].filter(x=>x>=0).reduce((a,b)=>a|(1<<b),0));
export function pop(x){let n=0;for(;x;x&=x-1)n++;return n;}
export function flip(mask){let out=0;for(let i=0;i<25;i++)if(mask&(1<<i))out^=masks[i];return out;}
export function solveLights(board){
 const r=masks.map((m,i)=>m|(((board>>i)&1)<<25)),pivots=[],free=[];
 let rank=0;
 for(let c=0;c<25;c++){
  const match=r.findIndex((v,i)=>i>=rank&&!!(v&(1<<c)));
  if(match<0){free.push(c);continue;}
  [r[match],r[rank]]=[r[rank],r[match]];
  for(let i=0;i<25;i++)if(i!==rank&&(r[i]&(1<<c)))r[i]^=r[rank];
  pivots.push(c);rank++;
 }
 if(r.some(v=>(v&0x1ffffff)===0&&(v&(1<<25))))return null;
 let best=26,answer=0;
 for(let a=0;a<(1<<free.length);a++){
  let x=0;
  for(let i=0;i<free.length;i++)if(a&(1<<i))x|=1<<free[i];
  for(let i=0;i<rank;i++)if(((r[i]>>25)&1)^(pop(r[i]&x)%2))x|=1<<pivots[i];
  if(pop(x)<best){best=pop(x);answer=x;}
 }
 return {mask:answer,min:best};
}
export function generateLights(stage,seed){
 const wanted=stage===8?3:stage+3,fallback=[52,16777412,16782339,21041312,26280070,277577,6327652,3875091];
 let rng=(Math.imul(seed,0x9e3779b9)^Math.imul(stage+1,0x85ebca6b))>>>0;if(!rng)rng=1;
 for(let t=0;t<256;t++){
  let presses=0;
  while(pop(presses)<wanted){rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;rng>>>=0;presses|=1<<(rng%25);}
  const b=flip(presses);
  if(b&&solveLights(b)?.min===wanted)return b;
 }
 return flip(fallback[wanted-3]);
}
