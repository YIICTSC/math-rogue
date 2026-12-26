// Independent calculation: digits by arithmetic, not the C++ bitwise code.
export function bitAnswer(op,a,b){
 const digit=(n,k)=>Math.floor(n/2**k)%2;
 if(op===3)return (a*2**b)%32;
 if(op===4)return Math.floor(a/2**b);
 let value=0;for(let k=0;k<5;k++){const x=digit(a,k),y=digit(b,k);
  value+=(op===0?x*y:op===1?Math.max(x,y):(x+y)%2)*2**k;
 }return value;
}
export const bitDigit=(n,k)=>Math.floor(n/2**k)%2;
export const bitRoot='.bit-signal-survey';
export const bitKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'p'};
export async function bitReader(root,name){return Number(await root.getAttribute('data-bit-'+name));}
// Adapter calls real input and real animation ticks; never writes rule state.
export async function bitSolve({read,tap,advance},limit=12){
 let n=0,passes=0;
 while(await read('phase')===0&&n<limit&&passes++<limit*4){
  let count=0;while((!(await read('ready'))||await read('x')>84)&&count++<100)await advance();
  if(count>100)throw Error('no reader window');
  const truth=bitDigit(bitAnswer(await read('op'),await read('lhs'),await read('rhs')),await read('pos'));
  const lane=(await read('top'))===truth?0:1;
  // Select a row early in the physical window, then read in the same window.
  if(await read('lane')!==lane){await tap(lane?8:4);}
  if(!(await read('ready'))||await read('x')>90)continue;
  const prior=await read('reads');await tap(16);
  // React can publish the committed native state on the following frame (WebKit).
  // Wait for that publication; never repeat the read input or manufacture a result.
  for(let frame=0;frame<4&&await read('reads')===prior&&await read('phase')===0;frame++)await advance();
  if(await read('reads')!==prior+1)throw Error('no real digit accepted: '+JSON.stringify({prior,reads:await read('reads'),x:await read('x'),phase:await read('phase'),reason:await read('reason'),lane:await read('lane'),top:await read('top')}));
  n++;
 }
 if(await read('phase')!==1)throw Error('expected genuine win');
 return n;
}
