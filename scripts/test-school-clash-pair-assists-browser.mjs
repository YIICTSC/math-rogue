import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {PAIR_ASSISTS,pairSubtitle} from '../src/mini-games/school-clash/pairAssist.ts';
import {enterSchoolChapter} from './school-clash-rpg-driver.mjs';
import {skipPair} from './school-clash-rival-driver.mjs';
const base=process.env.CLASH_QA_BASE||'http://127.0.0.1:5189/',proof=process.env.CLASH_QA_PROOF||'/tmp/clash-duo-proof';await mkdir(proof,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const chosen=process.env.CLASH_DUO_ID?.split(',')??null;
const checks=[];
async function open(width,height,lang='JAPANESE'){
 const opened=Date.now(),page=await browser.newPage({viewport:{width,height},locale:'ja-JP',hasTouch:width<1000,isMobile:width<1000,serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(({lang})=>{
  localStorage.setItem('pixel_spire_language_mode_v1',lang);localStorage.setItem('pixel_spire_clear_count_v1','6');localStorage.setItem('pixel_spire_app_settings_v1',JSON.stringify({bgmMode:'NEW',bgmVolume:0,seVolume:0,voiceVolume:.8}));
  const state=window.duoProof={audio:[],frames:[],cutin:false,wave:false,cover:[],captions:[],alive:false};const original=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(...args){const src=this.currentSrc||this.src;if(src.includes('school-clash-pair-assists/')){const record={src,called:performance.now(),started:0,progress:0,ended:0};state.audio.push(record);this.addEventListener('playing',()=>{record.started=performance.now();},{once:true});this.addEventListener('timeupdate',()=>{record.progress=Math.max(record.progress,this.currentTime);});this.addEventListener('ended',()=>{record.ended=performance.now();record.progress=Math.max(record.progress,this.currentTime);},{once:true});}return original.apply(this,args);};
  function sample(){const q=window.duoProof;if(q.alive){const canvas=document.querySelector('canvas[data-pair-rendered]');if(canvas){const d=canvas.dataset,actual=(d.pairRendered||'').split(',')[0],frame=+(d.pairFrame||'').split(',')[0];if(actual!=='none'&&frame>=0&&frame<8&&!q.frames.includes(frame))q.frames.push(frame);if((d.pairWave||'').split(',')[0]==='1')q.wave=true;}if(document.querySelector('[data-pair-cutin] img')?.naturalWidth>0)q.cutin=true;const story=document.querySelector('[data-story-pair-age]');if(story&&+story.dataset.storyPairAge>=0){const n=+story.dataset.storyPairCover;if(!q.cover.includes(n))q.cover.push(n);}const subtitle=document.querySelector('[data-pair-speaker]');if(subtitle){const s=subtitle.dataset.pairSpeaker+':'+subtitle.dataset.pairLine+':'+subtitle.innerText;if(!q.captions.includes(s))q.captions.push(s);}}requestAnimationFrame(sample);}requestAnimationFrame(sample);
 },{lang});
 await page.goto(base+'?adminDebug=1',{waitUntil:'domcontentloaded',timeout:180000});await page.locator('#startup-status').waitFor({state:'hidden',timeout:150000});
 const notice=page.locator('[aria-labelledby="web-play-limit-title"]');await notice.waitFor({timeout:7000}).catch(()=>{});if(await notice.isVisible())await notice.getByRole('button',{name:/わかった！|Got it!|わかった/}).click();
 const grade=page.locator('[data-gamepad-initial-scope=student-grade]');await grade.waitFor({timeout:7000}).catch(()=>{});if(await grade.isVisible())await grade.locator('[data-gamepad-zone=student-grade-options]').first().click();
 for(let k=0;k<3;k++){const modal=page.locator('.app-modal-overlay').first();if(!await modal.isVisible())break;const b=modal.getByRole('button',{name:/わかった！|Got it!|OK|閉じる|とじる/}).first();if(!await b.count())break;await b.click();}
 const entry=page.locator('[data-mini-game-id=SCHOOL_CLASH]');if(!await entry.isVisible())await page.getByRole('button',{name:/^(?:ミニゲーム|みにげーむ|Mini[ -]?Games?)$/i}).click();await entry.waitFor({timeout:120000});await entry.click();
 return{page,errors,setup:page.locator('[data-school-clash=setup]'),touch:width<1000,opened};
}
async function selectTeam(c,hero,ally){for(const [i,h]of [hero,ally,hero,ally].entries()){await c.setup.locator('[data-team-slot="'+i+'"]').click();await c.setup.locator('[data-roster="'+h+'"]').click();}}
async function press(c,root,keys,ms=100,story=false){const {page,touch}=c,lookup={left:'KeyA',right:'KeyD',up:'KeyW',down:'KeyS',assist:'KeyI'};if(touch){const session=await page.context().newCDPSession(page);const points=await Promise.all(keys.map(async(k,i)=>{const r=await root.locator('['+(story?'data-story-input':'data-input')+'='+k+']').boundingBox();assert.ok(r&&r.width>20);return{x:r.x+r.width/2,y:r.y+r.height/2,id:i+1};}));await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});await page.waitForTimeout(ms);await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();}else{for(const k of keys)await page.keyboard.down(lookup[k]);await page.waitForTimeout(ms);for(const k of keys)await page.keyboard.up(lookup[k]);}}
async function videoStart(page,name){
 if(!process.env.CLASH_DUO_VIDEO)return null;const dir=proof+'/capture-'+name;await mkdir(dir,{recursive:true});const c=await page.context().newCDPSession(page),frames=[],writes=[];let i=0,firstReady;const first=new Promise(resolve=>{firstReady=resolve});
 c.on('Page.screencastFrame',e=>{const file='frame-'+String(i++).padStart(5,'0')+'.jpg';frames.push({file,ts:e.metadata.timestamp??Date.now()/1000,wall:Date.now()/1000});if(i===1)firstReady();writes.push(writeFile(dir+'/'+file,Buffer.from(e.data,'base64')));void c.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{});});
 await c.send('Page.enable');await c.send('Page.startScreencast',{format:'jpeg',quality:82,maxWidth:960,maxHeight:576,everyNthFrame:1});await Promise.race([first,new Promise((_,reject)=>setTimeout(()=>reject(Error('Screencast first frame timeout')),12000))]);await page.waitForTimeout(250);return{dir,c,frames,writes};
}
async function videoEnd(page,rec,p){if(!rec)return;await page.waitForFunction(id=>window.duoProof.audio.some(a=>a.src.includes('/'+id+'-b.ogg')&&a.ended>0),p.id,{timeout:10000});await page.waitForTimeout(350);await rec.c.send('Page.stopScreencast');await rec.c.detach();await Promise.all(rec.writes);assert.ok(rec.frames.length>10);await writeFile(rec.dir+'/frames.json',JSON.stringify(rec.frames,null,2));}
async function initCapture(page){await page.evaluate(()=>{Object.assign(window.duoProof,{audio:[],frames:[],cutin:false,wave:false,cover:[],captions:[],alive:true});});}
async function finishCapture(page,p,mode,width,lang=0){await page.waitForFunction(({id})=>{const a=window.duoProof.audio.filter(v=>v.src.includes('/'+id+'-'));return a.some(v=>v.src.includes('-a.ogg')&&v.progress>.06)&&a.some(v=>v.src.includes('-b.ogg')&&v.progress>.06&&v.ended>0);},{id:p.id},{timeout:16000});
 const r=await page.evaluate(()=>{const q=window.duoProof;q.alive=false;return{audio:q.audio,frames:q.frames,cutin:q.cutin,wave:q.wave,cover:q.cover,captions:q.captions,timeOrigin:performance.timeOrigin};});
 assert.ok(r.cutin,p.id+' cutin');assert.ok(r.captions.some(c=>c.startsWith(p.members[0]+':0:')&&c.split('\n').at(-1)===pairSubtitle(p,0,lang))&&r.captions.some(c=>c.startsWith(p.members[1]+':1:')&&c.split('\n').at(-1)===pairSubtitle(p,1,lang)),JSON.stringify({id:p.id,captions:r.captions}));assert.equal(new Set(r.frames).size,8,JSON.stringify({id:p.id,frames:r.frames}));
 if(p.strikes.some(s=>s.travel))assert.ok(r.wave,p.id+' active wave animation');
 const a=r.audio.filter(v=>v.src.includes('/'+p.id+'-a.ogg')),b=r.audio.filter(v=>v.src.includes('/'+p.id+'-b.ogg'));assert.equal(a.length,1,p.id+' A duplicated');assert.equal(b.length,1,p.id+' B duplicated');assert.ok(a[0].started>0&&a[0].ended>0&&b[0].ended>0&&b[0].started>=a[0].ended-40,JSON.stringify({id:p.id,a,b}));
 await writeFile(proof+'/'+mode+'-'+width+'-'+p.id+'.json',JSON.stringify(r,null,2));return r;
}
try{
 if(process.env.CLASH_DUO_BELT_ONLY!=='1')for(const [width,height,offset,lang]of [[1200,720,0,'JAPANESE'],[390,844,1,'HIRAGANA'],[844,390,2,'ENGLISH']]){
  if(process.env.CLASH_DUO_WIDTH&&+process.env.CLASH_DUO_WIDTH!==width)continue;
  const pairs=PAIR_ASSISTS.filter((p,i)=>chosen?chosen.includes(p.id):i%3===offset);if(!pairs.length)continue;
  for(const [index,p]of pairs.entries()){const c=await open(width,height,lang),{page,setup,errors}=c;const [hero,ally]=index%2?p.members.slice().reverse():p.members;await selectTeam(c,hero,ally);console.log('DUO SETUP',width,p.id,hero,ally);await setup.getByRole('button',{name:/^(練習|Training|れんしゅう)$/}).click();
   const m=page.locator('[data-school-clash=match]');await page.waitForFunction(()=>document.querySelector('[data-model-ready=true]')?.dataset.matchPhase==='fight',null,{timeout:120000});console.log('DUO READY',width,p.id);
   // Approach the training dummy through real inputs; no position or meter injection.
   for(let j=0;j<25&&+(await m.getAttribute('data-player-x'))<.45;j++)await press(c,m,['right'],130);
   assert.ok(+(await m.getAttribute('data-player-x'))>.1);const rec=await videoStart(page,'training-'+width+'-'+p.id);await initCapture(page);
   await press(c,m,['assist'],90);await page.waitForFunction(id=>document.querySelector('[data-pair-cutin="'+id+'"] img')?.naturalWidth>0,p.id,{timeout:8000});
   assert.equal(await m.getAttribute('data-player-pair'),p.id);
   if(index===0)await page.screenshot({path:proof+'/training-'+width+'-'+p.id+'-cutin.png'});
   await page.waitForFunction(()=>window.duoProof.frames.length>=5,null,{timeout:18000});if(index===0){if(p.strikes.some(v=>v.travel))await page.waitForFunction(()=>{const c=document.querySelector('canvas[data-pair-rendered]');return c?.dataset.pairWave?.split(',')[0]==='1'&&+c.dataset.pairFrame.split(',')[0]>=5;},null,{timeout:15000});await page.screenshot({path:proof+'/training-'+width+'-'+p.id+'-action.png'});}
   await page.waitForFunction(()=>document.querySelector('[data-player-pair-age]')?.dataset.playerPairAge==='-1',null,{timeout:16000});
   const hp=+await m.getAttribute('data-cpu-hp');assert.ok(hp<100,p.id+' no real damage');
   const r=await finishCapture(page,p,'training',width,lang==='ENGLISH'?1:lang==='HIRAGANA'?2:0);checks.push({mode:'training',width,id:p.id,hero,ally,hp,frames:r.frames});await videoEnd(page,rec,p);assert.deepEqual(errors,[]);
   await m.getByRole('button',{name:/一時停止|Pause|いちじていし/}).click();await m.getByRole('button',{name:/キャラ選択へ|Character select|キャラせんたくへ/}).click();await setup.waitFor();
   console.log('REAL DUO',width,p.id,hp,r.frames);await page.close();
  }
 }
 // Representative actual belt-scroll story and roguelike games, via the normal v15 district/RPG entry.
 if((!chosen||process.env.CLASH_DUO_BELT_ONLY==='1')&&process.env.CLASH_DUO_TRAIN_ONLY!=='1')for(const [width,height,mode,pairIdx]of [[1200,720,'story',1],[844,390,'rogue',11]]){
  if(process.env.CLASH_DUO_BELT_MODE&&mode!==process.env.CLASH_DUO_BELT_MODE)continue;const p=PAIR_ASSISTS[pairIdx],c=await open(width,height),{page,setup,errors}=c;await selectTeam(c,...p.members);await setup.locator(mode==='rogue'?'[data-clash-rogue-start]':'[data-clash-story-start]').click();const m=page.locator('[data-school-clash=story]');await m.waitFor();if(mode==='rogue'){await m.locator('[data-rogue-seed]').fill('12831');await m.locator('[data-rogue-start]').click();}await skipPair(page);await enterSchoolChapter(page,m);if(mode==='rogue')await m.locator('[data-rogue-route]').first().click();await page.waitForFunction(()=>document.querySelector('[data-story-ready=true]')?.dataset.storyPhase==='play',null,{timeout:120000});
  for(let j=0;j<40&&+(await m.getAttribute('data-story-enemies'))===0;j++)await press(c,m,['right'],175,true);
  let hpBefore=0;for(let j=0;j<60;j++){const x=+await m.getAttribute('data-story-x'),z=+await m.getAttribute('data-story-z'),targets=JSON.parse(await m.getAttribute('data-story-rivals'));const f=targets.sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0];if(!f)break;const dx=f.x-x,dz=f.z-z;
   if(Math.abs(dx)<195&&Math.abs(dx)>65&&Math.abs(dz)<.22){const face=+await m.getAttribute('data-story-face');if(Math.sign(dx)!==face){await press(c,m,[dx>0?'right':'left'],65,true);continue;}hpBefore=targets.reduce((v,e)=>v+e.hp,0);break;}
   const dirs=[];if(dx>170)dirs.push('right');if(dx<-170)dirs.push('left');if(Math.abs(dx)<65)dirs.push(dx>=0?'left':'right');if(dz>.1)dirs.push('down');if(dz<-.1)dirs.push('up');if(dirs.length)await press(c,m,dirs,100,true);else await page.waitForTimeout(100);
  }assert.ok(hpBefore>0,mode+' no target');const rec=await videoStart(page,mode+'-'+width+'-'+p.id);await initCapture(page);await press(c,m,['assist'],100,true);await page.waitForFunction(id=>document.querySelector('[data-pair-cutin="'+id+'"] img')?.naturalWidth>0,p.id,{timeout:8000});await page.screenshot({path:proof+'/'+mode+'-'+width+'-cutin.png'});await page.waitForFunction(()=>window.duoProof.frames.length>=5,null,{timeout:20000});if(p.strikes.some(v=>v.travel))await page.waitForFunction(()=>{const c=document.querySelector('canvas[data-pair-rendered]');return c?.dataset.pairWave==='1'&&+c.dataset.pairFrame>=5;},null,{timeout:15000});await page.screenshot({path:proof+'/'+mode+'-'+width+'-action.png'});await page.waitForFunction(()=>document.querySelector('[data-story-pair-age]')?.dataset.storyPairAge==='-1',null,{timeout:20000});
  const hp=JSON.parse(await m.getAttribute('data-story-rivals')).reduce((v,e)=>v+e.hp,0);assert.ok(hp<hpBefore);const r=await finishCapture(page,p,mode,width);checks.push({mode,width,id:p.id,hpBefore,hp,frames:r.frames});await videoEnd(page,rec,p);assert.deepEqual(errors,[]);await page.close();console.log('REAL BELT DUO',mode,p.id,hpBefore,hp);
 }
 await writeFile(proof+'/pair-assists-all.json',JSON.stringify(checks,null,2));console.log(JSON.stringify({checks}));
}catch(e){for(const c of browser.contexts())for(const page of c.pages()){try{const d=await page.evaluate(()=>({proof:window.duoProof,main:[...document.querySelectorAll('[data-school-clash]')].map(el=>Object.assign({},el.dataset)),canvas:[...document.querySelectorAll('canvas[data-pair-rendered]')].map(el=>Object.assign({},el.dataset))}));console.error('DUO QA FAILURE STATE',JSON.stringify(d));await page.screenshot({path:proof+'/failure.png'});}catch{} }throw e;}finally{await browser.close();}
