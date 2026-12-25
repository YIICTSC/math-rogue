// Public UI input only; no mutation of native core.
export async function radicalDriver(page,root=page.locator('.radical-gear-workshop')){
 const attr=async k=>Number(await root.getAttribute('data-radical-'+k));
 const scene=()=>root.getAttribute('data-radical-scene');
 const key={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
 const tick=async n=>{await page.clock.runFor((n??1)*35);};
 const push=async(k,n=1)=>{await page.keyboard.down(key[k]);await tick(n);await page.keyboard.up(key[k]);await tick(1);};
 const hold=async(k,on)=>{await (on?page.keyboard.down(key[k]):page.keyboard.up(key[k]));};
 async function start(){if(await scene()==='title')await push(16);if(await scene()==='levels')await push(16);}
 async function shift(dir,good=true){await hold(16,true);await tick(1);await push(dir);if(good)await tick((await attr('shift-max'))+2);await hold(16,false);await tick();}
 async function win(){
  await start();const h=!!await attr('h-mode');await shift(h?2:4);await shift(h?2:4);
  if(await attr('shifts')<2)throw Error('Failed to select gears');
  let throttle=false;
  for(let i=0;i<190&&await attr('phase')===0;i++){
   const heat=await attr('heat');
   if((!throttle&&heat<=27)||(throttle&&heat<53)){
    if(!throttle){await hold(32,true);throttle=true;}
   }else if(throttle){await hold(32,false);throttle=false;}
   await tick(4);
  }
  if(throttle){await hold(32,false);await tick();}
  return await attr('phase');
 }
 async function loss(mode='heat'){await start();if(mode==='clutch'){for(let i=0;i<3;i++)await shift(await attr('h-mode')?2:4,false);}else if(mode==='heat'){await hold(32,true);await tick(170);await hold(32,false);}else{await tick(1000);}return await attr('phase');}
 return {attr,scene,push,hold,tick,start,shift,win,loss};
}
