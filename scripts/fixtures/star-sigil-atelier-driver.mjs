// Original independent target constructions. Test-only solution coordinates; never imported by game runtime.
export const plans=[
 [[0,2,0,5,6],[2,2,0,8,6]],
 [[1,2,2,6,4],[3,3,0,6,7]],
 [[0,3,0,6,6],[3,3,1,6,6],[2,1,0,6,6]],
 [[4,2,1,4,5],[1,2,3,8,7],[3,3,0,6,6]],
 [[1,3,0,6,6],[1,3,2,6,6],[2,1,0,6,6]],
 [[4,1,0,4,4],[4,2,2,8,4],[2,2,0,6,8],[3,3,1,6,6]],
 [[0,3,0,6,6],[1,2,1,6,5],[3,1,0,6,8],[4,1,2,7,7]],
 [[0,2,0,4,6],[0,2,0,8,6],[2,3,0,6,6],[3,3,0,6,6]],
 [[0,2,0,5,6],[1,3,1,9,6]]
];
// All operations use the actual cabinet keyboard input, not state injection.
export async function sigilDriver(page,root=page.locator('.star-sigil-atelier')){
 const attr=async k=>Number(await root.getAttribute('data-sigil-'+k));
 const scene=()=>root.getAttribute('data-sigil-scene');
 const key={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
 const tick=async(n=1)=>page.clock.runFor(n*35);
 const push=async k=>{await page.keyboard.down(key[k]);await tick();await page.keyboard.up(key[k]);await tick();};
 async function start(){if(await scene()==='title')await push(16);if(await scene()==='levels')await push(16);}
 async function mode(n){for(let i=0;i<6&&await attr('mode')!==n;i++)await push(32);if(await attr('mode')!==n)throw Error('Mode unavailable '+n);}
 async function delta(k,to,inc,dec){for(let i=0;i<10&&await attr(k)!==to;i++)await push(await attr(k)<to?inc:dec);if(await attr(k)!==to)throw Error('Cannot set '+k);}
 async function draft([shape,size,rot,x,y]){
  await mode(0);await delta('x',x,2,1);await delta('y',y,8,4);
  if(await attr('shape')!==shape){await mode(1);await delta('shape',shape,2,1);}
  if(await attr('size')!==size){await mode(2);await delta('size',size,4,8);}
  if(await attr('rot')!==rot){await mode(3);await delta('rot',rot,2,1);}
 }
 const stamp=async p=>{await draft(p);await push(16);};
 const undo=async()=>{await mode(4);await push(16);};
 async function win(reverse=false){await start();const stage=await attr('stage');let p=[...plans[stage]];if(reverse)p.reverse();for(let i=0;i<p.length;i++){if(await attr('phase'))throw Error('Unexpected early finish '+stage+'/'+i);await stamp(p[i]);}return await attr('phase');}
 async function loss(){await start();while(!await attr('phase'))await push(16);return await attr('phase');}
 return {attr,scene,tick,push,start,mode,draft,stamp,undo,win,loss};
}
