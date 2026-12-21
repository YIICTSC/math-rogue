import assert from 'node:assert/strict';
export const wingId='yard/pocket-paperwing-formation';
export const wingKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
const nkey={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function wingDriver(p,{advance, touch=false}={}){
 const shell=p.locator('.paperwing-formation');
 let context,scroll=null,keys=new Set(),touches=[];
 async function step(ms){if(advance)await advance(ms);else await new Promise(r=>setTimeout(r,ms));}
 async function change(mask){
  const bits=Object.keys(nkey).map(Number).filter(i=>mask&i);
  if(!touch){
   const next=new Set(bits);
   for(const i of keys)if(!next.has(i))await p.keyboard.up(nkey[i]);
   for(const i of next)if(!keys.has(i))await p.keyboard.down(nkey[i]);
   keys=next;return;
  }
  if((bits.join('/')===touches.join('/')))return;
  context??=await p.context().newCDPSession(p);
  if(touches.length)await context.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  if(bits.length){
   const points=[];
   for(const id of bits){
    if(!scroll)scroll=true;
    const r=await shell.locator('[data-wing-control="'+id+'"]').boundingBox();assert(r,'visible cabinet control '+id);
    points.push({id,x:r.x+r.width/2,y:r.y+r.height/2,radiusX:2,radiusY:2});
   }
   await context.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
  }
  touches=bits;
 }
 async function press(mask){await change(mask);await step(58);await change(0);await step(47);}
 async function attributes(){
  return shell.evaluate(e=>Object.fromEntries(Object.entries(e.dataset).filter(([k])=>k.startsWith('wing')).map(([k,v])=>[k.slice(4,5).toLowerCase()+k.slice(5),k==='wingScene'?v:Number(v)])));
 }
 async function reach(fn,tries=175){
  for(let j=0;j<tries;j++){const f=await attributes();if(fn(f))return f;await step(30);}
  throw Error('Paperwing did not reach expected state: '+JSON.stringify(await attributes()));
 }
 async function aim({phase=0}={}){
  // Read visible simulation witnesses; control only with actual key/touch events.
  for(let i=0;i<140;i++){
   const f=await attributes();assert.equal(f.phase,phase);
   const delta=f.archX-f.x;
   if(Math.abs(delta)<35&&Math.abs(f.vx)<2){await change(0);return;}
   await change(Math.abs(delta)<=23?0:delta<0?1:2);await step(31);
  }
  throw Error('Could not approach moving arch');
 }
 async function guideBoth(){await press(16);await press(32);return reach(f=>f.guides===3&&f.steady===16);}
 async function cross(expect){
  const f=await attributes(),stock=f.stock,way=f.dir===-1?4:8;
  await change(way);const result=await reach(x=>x.progress===expect&&x.stock===stock||x.stock<stock||x.phase!==0,74);await change(0);return result;
 }
 async function clear(arches){
  await guideBoth();
  for(let i=1;i<=arches;i++){
   await aim();await reach(f=>f.steady===16);
   const w=await cross(i);
   assert.equal(w.progress,i,JSON.stringify(w));assert.equal(w.lastLock,16);assert.equal(w.lastFit,3);assert.equal(w.lastFlags,3);
  }
  return reach(f=>f.phase===1);
 }
 return {shell,attrs:attributes,press,step,change,reach,aim,cross,guideBoth,clear,n:async k=>(await attributes())[k]};
}
export const wingThumbRecipe={id:wingId,mode:'short',initialMs:90,shell:'.paperwing-formation',
 ready:{attr:'data-wing-scene',equals:'field'},
 input:[
  {keys:['z'],ms:68},{keys:['x'],ms:68},
  {keys:['ArrowRight'],ms:950,after:28},
  {keys:[],ms:360,until:{attr:'data-wing-steady',equals:'16'},after:1},
  {keys:['ArrowUp'],ms:245,after:0},
 ],
 phase:{attr:'data-wing-phase',values:['0']},witness:{attr:'data-wing-steady',values:['16']},
 evidence:'Two actual paper birds hold the V while the lead climbs toward a live moving photo arch; no result overlay'};
