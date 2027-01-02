// Browser exercise using only real UI reads, control events and result buttons.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
export async function skipPair(page,expected='opening',proof,name){
 const pair=page.locator('[data-pair-scene="'+expected+'"]');
 await pair.waitFor({timeout:90000});
 await page.waitForFunction(kind=>document.querySelector('[data-pair-scene="'+kind+'"]')?.dataset.pairImage!=='loading'&&!!document.querySelector('[data-pair-scene="'+kind+'"]'),expected,{timeout:90000});
 assert.equal(await pair.getAttribute('data-pair-image'),'ready');
 const info=await pair.evaluate(el=>({lead:+el.dataset.pairLead,ally:+el.dataset.pairAlly,img:el.querySelector('img').currentSrc,w:el.querySelector('img').naturalWidth,h:el.querySelector('img').naturalHeight,dialogue:el.querySelector('.clash-pair-dialogue').innerText}));
 assert.ok(info.w>=600&&info.h>=300&&info.lead!==info.ally&&info.dialogue.length>10);
 if(proof&&name){const shot=await pair.evaluate(el=>{const img=el.querySelector('img'),c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;c.getContext('2d').drawImage(img,0,0);return {png:c.toDataURL('image/png'),hud:el.innerText,pairLine:el.dataset.pairLine};});await writeFile(proof+'/'+name+'-'+expected+'.png',Buffer.from(shot.png.split(',')[1],'base64'));delete shot.png;await writeFile(proof+'/'+name+'-'+expected+'.json',JSON.stringify({info,...shot},null,2));}
 if(process.env.CLASH_EXPANDED_CAMPAIGN_BROWSER==='1'){
  // New character campaign is not considered complete until its actual
  // opening/ending A and B audio have progressed and ended, with no preset
  // localStorage shortcuts. The old muted campaign tests remain unchanged.
  const receipt=await page.waitForFunction(scene=>{const files=(window.expandedStoryVoiceProof??[]).filter(a=>a.src.includes('school-clash-pair-stories/')&&a.src.includes('-'+scene+'-'));return [1,2].every(i=>files.some(a=>a.src.includes('-'+i+'.ogg')&&a.progress>.08&&a.ended));},expected,{timeout:45000}).catch(async error=>{console.error('Actual pair voice completion',JSON.stringify(await page.evaluate(()=>({rows:window.expandedStoryVoiceProof??[],scene:document.querySelector('[data-pair-scene]')?.dataset,visible:!document.hidden}))));throw error;});
  assert.ok(receipt);
  const played=await page.evaluate(scene=>(window.expandedStoryVoiceProof??[]).filter(a=>a.src.includes('school-clash-pair-stories/')&&a.src.includes('-'+scene+'-')),expected);
  if(proof&&name)await writeFile(proof+'/'+name+'-'+expected+'-actual-audio.json',JSON.stringify(played,null,2));
 }
 await pair.locator('[data-pair-skip]').click();
 return info;
}
export async function captureDuelCanvas(page){
 return page.evaluate(()=>new Promise(resolve=>{
  let attempts=0;const capture=()=>{const c=document.querySelector('canvas[data-model-revision]'),fx=document.querySelector('.clash-super-fx');if(!c||!c.width){if(++attempts<120)requestAnimationFrame(capture);else resolve(null);return;}
   const out=document.createElement('canvas');out.width=c.width;out.height=c.height;const x=out.getContext('2d');x.drawImage(c,0,0);const data=x.getImageData(Math.floor(c.width*.2),Math.floor(c.height*.2),Math.max(1,Math.floor(c.width*.6)),Math.max(1,Math.floor(c.height*.6))).data;let nonblack=0;for(let n=0;n<data.length;n+=64)if(data[n]+data[n+1]+data[n+2]>35)nonblack++;if(nonblack<40&&++attempts<120){requestAnimationFrame(capture);return;}if(nonblack<40){resolve(null);return;}if(fx)x.drawImage(fx,0,0,c.width,c.height);resolve({img:out.toDataURL('image/png'),hud:c.closest('main')?.innerText});
  };requestAnimationFrame(capture);
 }));
}
export async function playRival(page,story,stage,proof,name,mobile=false){
 const rival=+(await story.getAttribute('data-story-rival')),winsBefore=+(await story.getAttribute('data-rival-wins')),match=page.locator('[data-school-clash="match"][data-solo-rival="'+rival+'"]');
 assert.equal(winsBefore,stage);const portraits=await story.locator('.clash-rival-preview .rival-face').evaluateAll(async faces=>Promise.all(faces.map(async face=>{const url=getComputedStyle(face).backgroundImage.match(/^url\(["']?(.*?)["']?\)$/)?.[1];if(!url)throw Error('Missing rival portrait');const im=new Image();im.src=url;await im.decode();return {path:url,width:im.naturalWidth,height:im.naturalHeight,single:face.dataset.portraitSingle==='true'};})));assert.equal(portraits.length,2);assert.ok(portraits.every(p=>p.width>=100&&p.height>=100));assert.equal(portraits[1].single,rival>=6);
 const storageKey=await story.getAttribute('data-story-rogue')==='true'?'school-clash-rogue-run:v1':'school-clash-classic-run:v1';
 const saved=await page.evaluate(k=>localStorage.getItem(k),storageKey);const cp=JSON.parse(saved);assert.equal(portraits[0].single,cp.hero>=6);assert.equal(cp.phase,'rival');assert.equal(cp.stage,stage);assert.equal(cp.narrative.won,stage);
 await writeFile(proof+'/'+name+'-'+stage+'-checkpoint.json',saved);
 await story.locator('[data-rival-start]').click();
 await match.waitFor({timeout:90000});
 assert.equal(await match.getAttribute('data-solo-chapter'),String(stage));
 assert.equal(await match.locator('[data-input="assist"]').count(),0);
 assert.equal(await match.locator('.clash-partner').count(),0);
 await page.waitForFunction(()=>document.querySelector('[data-model-ready=true]')?.dataset.matchPhase==='fight',null,{timeout:90000});
 const get=()=>match.evaluate(el=>{const d=el.dataset;return {p:+d.playerHp,hp:+d.cpuHp,meter:+d.playerMeter,x:+d.playerX,enemy:+d.cpuX,dep:+d.playerDepth,cdep:+d.cpuDepth,reach:+d.playerReach,move:d.playerMove,stun:+d.playerStun,chain:d.playerChainWindow==='true',guard:d.cpuGuard==='true',cpuMove:d.cpuMove,cpuAge:+d.cpuAge,phase:d.matchPhase,ticks:+d.ticks};});
 // No page-state writes; this player strategy is the same approach used in deterministic model QA.
 const keys=new Set(),controls={KeyA:'left',KeyD:'right',KeyS:'guard',KeyJ:'light',KeyK:'heavy',KeyL:'skill',KeyU:'throw'},cdp=mobile?await page.context().newCDPSession(page):null;
 const point=async key=>{const b=await match.locator('[data-input="'+controls[key]+'"]').boundingBox();assert.ok(b&&b.width>30);return{x:b.x+b.width/2,y:b.y+b.height/2,id:Object.keys(controls).indexOf(key)+1};};
 const send=async (type,k)=>{await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:await Promise.all(k.map(point))});};
 const set=async k=>{
  if(cdp){if(k.join(',')===[...keys].join(','))return;if(keys.size)await send('touchEnd',[]);keys.clear();if(k.length){await send('touchStart',k);k.forEach(key=>keys.add(key));}return;}
  for(const old of [...keys])if(!k.includes(old)){await page.keyboard.up(old);keys.delete(old);}for(const key of k)if(!keys.has(key)){await page.keyboard.down(key);keys.add(key);}
 };
 const press=async key=>{if(cdp){await send('touchStart',[key]);await page.waitForTimeout(30);await send('touchEnd',[]);}else await page.keyboard.press(key);};
 let lastShot=false,result=2,seen=new Set();
 for(let i=0;i<3000;i++){
  const s=await get();if(s.phase==='result'){await set([]);result=+(await match.locator('[data-rival-result]').getAttribute('data-rival-result'));break;}
  const cv=match.locator('canvas[data-model-revision]');const frames=await cv.getAttribute('data-sprite-frames');if(frames)frames.split(',').forEach(x=>seen.add(+x));
  if(!lastShot&&s.hp<90){lastShot=true;const capture=await captureDuelCanvas(page);assert.ok(capture,'real rendered duel canvas');await writeFile(proof+'/'+name+'-'+stage+'-battle.png',Buffer.from(capture.img.split(',')[1],'base64'));await writeFile(proof+'/'+name+'-'+stage+'-battle.json',JSON.stringify({hud:capture.hud,rival,stage,s},null,2));}
  if(s.phase!=='fight'){await set([]);await page.waitForTimeout(50);continue;}
  const d=Math.abs(s.enemy-s.x),dir=s.enemy<s.x?'KeyA':'KeyD';
  if(s.stun>0)await set([]);
  else if(s.move!=='none'){if(s.chain){const k=s.move==='light'?'KeyJ':'KeyK';await set([]);await press(k);}else await set([]);}
  else if(s.guard&&d<=.75){await set([]);await press('KeyU');}
  else if(s.cpuMove!=='none'&&s.cpuMove!=='throw'&&d<s.reach*1.3&&s.cpuAge<12&&s.p<45)await set(['KeyS']);
  else if(s.meter>=40&&d<1.5&&Math.abs(s.cdep)<.4){await set([]);await press('KeyL');}
  else if(d>s.reach*.89||Math.abs(s.cdep-s.dep)>.4)await set([dir]);
  else{await set([]);await press('KeyJ');}
  await page.waitForTimeout(35);
 }
 const end=await get();assert.equal(end.phase,'result',JSON.stringify(end));await set([]);assert.ok(end.ticks>40&&end.hp<100,JSON.stringify(end));
 if(result===0){const settledRaw=await page.evaluate(k=>localStorage.getItem(k),storageKey),settled=JSON.parse(settledRaw);assert.equal(settled.narrative.won,stage+1);assert.equal(settled.phase,stage===2?'ending':'intro');await writeFile(proof+'/'+name+'-'+stage+'-settled.json',settledRaw);}
 if(cdp)await cdp.detach();await match.locator('[data-rival-result]').click();await story.waitFor({timeout:90000});if(stage!==2||result!==0)await page.waitForFunction(()=>document.querySelector('[data-story-ready=true]'),null,{timeout:90000});
 console.log('Rival duel actual',name,stage,'rival',rival,'winner',result,'HP',end.p,end.hp,'frames',[...seen]);
 return {rival,result,end,frames:[...seen]};
}
