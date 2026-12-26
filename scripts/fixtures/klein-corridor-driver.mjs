// Public key/button/clock driver only; never mutates game state.
export const routes=[[[2,3],[4,2],[2,5]],[[1,3],[8,3],[1,4]],[[2,4],[8,3],[8,2],[2,6]],[[1,4],[4,3],[1,5],[8,2]],[[2,5],[8,2],[2,8],[4,3],[2,6]],[[1,5],[8,3],[1,9],[4,3],[1,5]],[[2,3],[4,4],[2,7],[8,3],[2,7]],[[1,2],[8,4],[1,6],[4,4],[1,8]],[[2,3],[4,2],[2,4]]];
export async function kleinDriver(page,root=page.locator('.klein-corridor-trail')){
 const attr=async k=>Number(await root.getAttribute('data-klein-'+k));
 const scene=()=>root.getAttribute('data-klein-scene');
 const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
 const tick=async(n=1)=>page.clock.runFor(34*n);
 const hold=async(k,on)=>{await (on?page.keyboard.down(keys[k]):page.keyboard.up(keys[k]));};
 const push=async(k,n=1)=>{await hold(k,true);await tick(n);await hold(k,false);await tick();};
 async function start(){if(await scene()==='title')await push(16);if(await scene()==='levels')await push(16);if(await attr('mode')===0&&!await attr('phase'))await push(16);}
 async function advanceTo(to){for(let n=0;n<1200&&await attr('steps')<to&&!await attr('phase');n++)await tick();if(await attr('steps')!==to&&!await attr('phase'))throw Error('Step target not reached: '+to);return attr('phase');}
 async function leg(dir,n){const target=await attr('steps')+n;await push(dir);return advanceTo(target);}
 async function through(count){const stage=await attr('stage'),route=routes[stage];for(let i=0;i<count;i++){await leg(...route[i]);if(i+1<route.length&&await attr('phase'))throw Error('Route ended prematurely '+stage+'/'+i);if(await attr('collected')!==i+1)throw Error('Real star not collected '+stage+'/'+i);}return attr('phase');}
 async function win(){await start();return through(routes[await attr('stage')].length);}
 async function loss(kind='post'){await start();if(kind==='post'){await leg(4,1);await leg(1,1);}else if(kind==='self'){await through(2);await leg(2,1);await leg(8,1);await leg(1,1);}else throw Error('Unknown real counterexample');return attr('phase');}
 return {attr,scene,tick,hold,push,start,advanceTo,leg,through,win,loss};
}
