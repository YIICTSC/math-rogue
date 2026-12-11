import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';

export async function routeCivicHero(page,hero){
 if(!process.env.ISLAND_HERO_ASSETS)return;
 await page.route('**/models/protagonists/'+hero+'.*',async route=>{
  const ext=new URL(route.request().url()).pathname.split('.').at(-1);
  if(ext!=='glb'&&ext!=='png')return route.continue();
  await route.fulfill({contentType:ext==='png'?'image/png':'model/gltf-binary',body:await readFile(join(process.env.ISLAND_HERO_ASSETS,hero+'.'+ext))});
 });
}
export async function checkCivicView(room,kind,hero,wear){
 const stage=room.locator('[data-civic-room='+kind+']');
 const fallback=process.env.CIVIC_FALLBACK==='1';
 await stage.and(room.locator('[data-store-renderer='+(fallback?'map':'webgl')+']')).waitFor();
 if(fallback){await stage.locator('svg[role=img]').waitFor();return;}
 const avatar=stage.locator('[data-room-hero='+hero+'][data-room-wear='+wear+']');
 await avatar.waitFor();
 if(process.env.ISLAND_HERO_ASSETS)await avatar.and(stage.locator('[data-room-hero-render=model]')).waitFor();
 const canvas=await stage.locator('canvas').boundingBox();assert(canvas&&canvas.width>=140&&canvas.height>=125);
}
export async function civicScreenshot(context,page,output,name){
 const c=await context.newCDPSession(page);
 try{
  const image=await c.send('Page.captureScreenshot',{format:'png',fromSurface:true});
  await writeFile(join(output,name+'.png'),Buffer.from(image.data,'base64'));
 }finally{await c.detach();}
}
export async function disableCivicWebgl(context){
 if(process.env.CIVIC_FALLBACK!=='1')return;
 await context.addInitScript(()=>{const base=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:base.call(this,type,...args);};});
}

// Stop via the normal input handlers when the room reports its first matching
// coordinate. The real browser starts the movement; this prevents a slow CDP
// poll from missing a coordinate between animation frames on software GPUs.
export async function armCivicStop(page,{attr,x,z,dx,dz,key,tolerance,axisTolerance=tolerance,touch,timeout=9500}){
 await page.evaluate(({attr,x,z,dx,dz,key,tolerance,axisTolerance,touch,timeout})=>{
  const scene=document.querySelector('['+attr+']'),stick=scene?.querySelector('.island-stick');
  if(!scene||!stick)throw Error('Room is not ready');
  let cache;
  window.__civicStop=new Promise(resolve=>{
   const finish=ok=>{observer.disconnect();clearTimeout(cache);resolve(ok);};
   const observer=new MutationObserver(()=>{
    const p=scene.getAttribute(attr)?.split(',').map(Number);
    if(!p||Math.abs(p[0]-x)>=(dx?tolerance:axisTolerance)||Math.abs(p[1]-z)>=(dz?tolerance:axisTolerance))return;
    if(touch)window.dispatchEvent(new Event('blur')); // Same reset as leaving the active screen.
    else window.dispatchEvent(new KeyboardEvent('keyup',{code:key}));
    finish(true);
   });
   observer.observe(scene,{attributes:true,attributeFilter:[attr]});
   cache=setTimeout(()=>finish(false),timeout);
  });
 },{attr,x,z,dx,dz,key,tolerance,axisTolerance,touch,timeout});
 return async()=>assert(await page.evaluate(()=>window.__civicStop),'Reached room position '+x+','+z);
}

export async function verifyCivicSeason({context,page,room,kind,act,save,time,hero,lang,output}){
 const fallback=process.env.CIVIC_FALLBACK==='1',before=await save();
 const stage=room.locator('[data-civic-room='+kind+']'),card=room.locator('[data-civic-season='+kind+']'),theme=room.locator('[data-dining-theme='+kind+']');
 const staff=state=>stage.locator(fallback?'[data-civic-staff-map='+kind+']':'[data-room-keeper='+state+']');
 await staff('present').waitFor();
 if(!fallback)await stage.locator('[data-room-hero='+hero+'][data-room-look=satchel][data-room-hair=clip-mint]').waitFor();
 assert.equal(await card.getAttribute('data-civic-season-name'),'winter');
 await act(card.locator('summary'));
 const correct={school:0,gym:0,library:1,sky:1}[kind];
 await act(card.locator('[data-civic-answer="'+((correct+1)%3)+'"]'));
 await card.locator('[data-civic-answer-result=retry]').waitFor();
 await act(card.locator('[data-civic-answer="'+correct+'"]'));
 await card.locator('[data-civic-answer-result=correct]').waitFor();
 if(lang==='ja'&&!fallback)await civicScreenshot(context,page,output,kind+'-season-ja');
 const after=await save();
 for(const field of ['coins','energy','inventory','campusLedger','library','skyLedger','wardrobe','clothesWardrobe','salonStyle'])assert.deepEqual(after[field],before[field],field);
 await act(theme);assert.equal(await theme.getAttribute('aria-pressed'),'true');
 await act(theme);assert.equal(await theme.getAttribute('aria-pressed'),'false');
 await page.clock.setFixedTime(time+12*3_600_000);
 await card.waitFor({state:'detached'});
 assert(await theme.isDisabled());
 if(fallback)assert.equal(await staff('away').count(),0);else await staff('away').waitFor();
 await page.clock.setFixedTime(time+86_400_000);
 await card.waitFor();await staff('present').waitFor();
 assert(!(await theme.isDisabled()));assert.equal(await card.locator('[data-civic-answer-result]').count(),0);
 console.log('PASS seasonal activity, NPC hours, dedicated theme, no changes to records',lang,kind,fallback?'map':'webgl');
}
