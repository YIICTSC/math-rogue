import assert from 'node:assert/strict';
export const swingSave='learning-rogue:swing-cloud-relay:v1',swingId='roof/pocket-swing-cloud-relay';
export const swingKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const PERIOD=60;
export function swingDriver({host,hold,advance,reach,tapControl}){
 const read=k=>host.getAttribute('data-swing-'+k),n=async k=>Number(await read(k)),want=(k,v)=>reach(async()=>String(await read(k))===String(v),'swing '+k+'='+v);
 const send=async k=>{if(tapControl&&k!==64)await tapControl(k);else{const release=await hold(swingKeys[k]);await release();}};
 async function press(k){await send(k);await advance(20);}
 async function step(k=0){if(await n('phase')>=2)return;const before=await n('ticks');if(k)await send(k);await reach(async()=>await n('ticks')>=before+1,'actual native swing beat');assert.equal(await n('ticks'),before+1);}
 async function release(){await want('phase',0);const before=await n('releases'),x=await n('x'),y=await n('y'),vx=await n('vx'),vy=await n('vy'),g=await n('gravity');await step(16);await want('releases',before+1);await want('phase',1);assert.equal(await n('x'),x+vx);assert.equal(await n('y'),y+vy+g);}
 async function good(){await want('phase',0);for(let i=0;i<180&&await n('ready')===0;i++)await step();await want('ready',1);}
 async function partial(){const before=await n('transfers');await good();const x=await n('anchor');await release();await reach(async()=>await n('transfers')===before+1,'actual moving-ring intersection');assert.equal(await n('anchor'),x+1);}
 async function win(){while(await n('phase')<2){await want('phase',0);await good();await release();await reach(async()=>await n('phase')!==1,'ballistic arrival');assert.notEqual(await n('phase'),3);}await want('phase',2);assert.equal(await n('transfers'),await n('goal'));assert.equal(await n('releases'),await n('goal'));}
 async function lose(){await want('phase',0);for(let i=0;i<180&&await n('vx')>=-200;i++)await step();assert(await n('vx')<-200);await release();await want('phase',3);assert(await n('reason')>0);await want('transfers',0);}
 return {read,n,want,send,press,step,release,good,partial,win,lose,advance};
}
