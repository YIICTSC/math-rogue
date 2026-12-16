import assert from'node:assert/strict';import fs from'node:fs/promises';import{createServer}from'vite';import{chromium}from'playwright';
const out='tmp/after-school-rush-qa';await fs.mkdir(out,{recursive:true});let server,browser;const errors=[],missing=[];
try{
 server=await createServer({configFile:false,cacheDir:'node_modules/.vite-rush-qa',optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},server:{host:'127.0.0.1',port:0,hmr:false,watch:null},logLevel:'error',plugins:[{name:'rush-qa',enforce:'pre',transform(code,id){if(!id.endsWith('/after-school-rush/AfterSchoolRush.tsx'))return;return ("import { CATALOG } from './catalog';\n"+code).replaceAll('performance.now()','(window.__rushClock ?? performance.now())').replace('show(step(stageRef.current, now));','if(window.__rushClock===undefined)show(step(stageRef.current, now));').replace('  const game = active ?',`  Object.assign(window,{__rush:{get stage(){return stageRef.current;},S,catalog:CATALOG,practice:key=>launch({kind:'practice',entry:CATALOG.find(e=>e.key===key)}),put:s=>show(s),advance:ms=>{window.__rushClock+=ms;show(step(stageRef.current,window.__rushClock));}}});\n  const game = active ?`);},configureServer(s){s.middlewares.use('/rush-test',async(_,res)=>{res.setHeader('content-type','text/html');res.end(await s.transformIndexHtml('/rush-test','<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/after-school-rush.tsx"></script>'));});}}]});await server.listen();browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});p.setDefaultTimeout(45000);p.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message);});p.on('response',r=>{if(r.status()>=400&&/\.(png|webp|svg)(\?|$)/.test(r.url())&&!r.url().includes('cardart'))missing.push(r.url());});
 await p.addInitScript(()=>{window.__rushClock=1000;window.__answers=[];window.__pad=null;Object.defineProperty(navigator,'getGamepads',{value:()=>window.__pad?[window.__pad]:[]});});const base='http://127.0.0.1:'+server.httpServer.address().port+'/rush-test';
 const advance=ms=>p.evaluate(ms=>__rush.advance(ms),ms),state=()=>p.evaluate(()=>__rush.stage);
 const play=async()=>{await advance(1800);await p.waitForFunction(()=>__rush.stage.tag==='play');assert.equal(await p.locator('.asr-action-stage').count(),1,'Exactly one live stage');};
 const practice=async (key,level=0)=>{await p.evaluate(key=>{window.__driverKeys=[];__rush.practice(key);},key);await play();if(level)await p.evaluate(async level=>{const{challengeEntry}=await import('/src/mini-games/after-school-rush/action/challenge.ts');const s=__rush.stage,entry=challengeEntry(__rush.catalog.find(e=>e.key===s.round.entry.key),level,1);__rush.put({...s,round:{...s.round,entry,state:entry.game.mechanic.initialFor(1,level),duration:entry.game.seconds*1000,speed:1.4}});},level);};
 const shot=name=>p.screenshot({path:out+'/'+name+'.png'});
 async function actorVisible(){await p.evaluate(()=>new Promise(requestAnimationFrame));const result=await p.evaluate(async()=>{
  const stage=document.querySelector('.asr-action-stage'),integrated=stage.querySelector('.asr-kart-vehicle[data-integrated-driver="true"]');
  if(integrated){await integrated.decode();const box=integrated.getBoundingClientRect(),bounds=stage.getBoundingClientRect(),canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;const ctx=canvas.getContext('2d');ctx.drawImage(integrated,0,0,64,64);const pixels=ctx.getImageData(0,0,64,64).data;let count=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i]>16)count++;return{width:box.width,height:box.height,pixels:count,overlap:Math.max(0,Math.min(box.right,bounds.right)-Math.max(box.left,bounds.left))*Math.max(0,Math.min(box.bottom,bounds.bottom)-Math.max(box.top,bounds.top)),sized:true,id:'integrated-high-school-warrior',atlas:'vehicle',path:new URL(integrated.src).pathname,integrated:true};}
  const actor=stage.querySelector('.asr-cast-actor,.asr-paper-plane'),img=actor?.querySelector('img');
  if(!actor||!img)return {error:'Missing character image'};await img.decode();
  const frame=actor.querySelector('.asr-actor-frame')||actor,box=frame.getBoundingClientRect(),bounds=stage.getBoundingClientRect();
  const cols=parseFloat(img.style.width)/100,rows=parseFloat(img.style.height)/100,x=-parseFloat(img.style.left)/100||0,y=-parseFloat(img.style.top)/100||0;
  const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;const ctx=canvas.getContext('2d');ctx.drawImage(img,x*img.naturalWidth/cols,y*img.naturalHeight/rows,img.naturalWidth/cols,img.naturalHeight/rows,0,0,64,64);
  const pixels=ctx.getImageData(0,0,64,64).data;let count=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i]>16)count++;
  return {width:box.width,height:box.height,pixels:count,overlap:Math.max(0,Math.min(box.right,bounds.right)-Math.max(box.left,bounds.left))*Math.max(0,Math.min(box.bottom,bounds.bottom)-Math.max(box.top,bounds.top)),sized:actor.classList.contains('asr-paper-plane')||actor.style.height.endsWith('px'),id:actor.dataset.actor,pose:actor.dataset.pose,atlas:actor.dataset.atlas,path:new URL(img.src).pathname,row:y,column:x,rows,cols};
 });assert(!result.error&&result.width>16&&result.height>16&&result.overlap>120&&result.pixels>100&&result.sized,'Visible, loaded, nonempty actor: '+JSON.stringify(result));return result;}

 async function bounds(selector){const b=await p.locator(selector).first().boundingBox(),v=p.viewportSize();assert(b&&b.x>=-1&&b.y>=-1&&b.x+b.width<=v.width+1&&b.y+b.height<=v.height+1,selector+' '+JSON.stringify(b)+' '+JSON.stringify(v));return b;}
 async function layouts(name){for(const[width,height]of[[390,844],[844,390],[320,568],[1280,720]]){await p.setViewportSize({width,height});await bounds('.asr-cabinet');const field=await bounds('.asr-action-stage');assert(field.height>=height*.33,'Generous playfield at '+width);await bounds('.asr-controller');await bounds('[data-asr-button=a]');await bounds('[data-asr-button=b]');await actorVisible();assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await shot(name+'-'+width);}}
 async function drive(limit=18000){return p.evaluate(async limit=>{const{actionDriver}=await import('/scripts/fixtures/rush-action-driver.ts');const held=new Set(window.__driverKeys||[]);const root=document.querySelector('.asr-root');let elapsed=0,n=0;
  const fire=(type,key)=>root.dispatchEvent(new KeyboardEvent(type,{key,bubbles:true,cancelable:true}));
  while(__rush.stage.tag==='play'&&elapsed<limit&&n++<1000){const s=__rush.stage,d=actionDriver(s),want=new Set();if(d.x<-.12)want.add('ArrowLeft');if(d.x>.12)want.add('ArrowRight');if(d.y<-.12)want.add('ArrowUp');if(d.y>.12)want.add('ArrowDown');for(const key of held)if(!want.has(key)){fire('keyup',key);held.delete(key);}for(const key of want)if(!held.has(key)){fire('keydown',key);held.add(key);}if(d.a){fire('keydown','z');fire('keyup','z');}if(d.b){fire('keydown','x');fire('keyup','x');}const dt=24/s.round.speed;__rush.advance(dt);elapsed+=24;if(n%4===0)await new Promise(r=>setTimeout(r,0));}
  window.__driverKeys=[...held];if(__rush.stage.tag!=='play'){for(const key of held)fire('keyup',key);window.__driverKeys=[];}return{outcome:__rush.stage.outcome,family:__rush.stage.round.entry.game.action.family,t:__rush.stage.round.state[0],hp:__rush.stage.round.state[7]};
 },limit);}
 // Hit the visible near edge rather than overlapping enemy centers, at real viewport sizes.
 await p.goto(base,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__rush);
 for(const viewport of [{width:390,height:844},{width:844,height:390}]){
  await p.setViewportSize(viewport);
  for(const family of ['duel','parry'])for(const facing of family==='duel'?[1,-1]:[1]){
   const key=await p.evaluate(({family,facing})=>__rush.catalog.find(e=>!e.game.boss&&e.game.action.family===family&&(family==='parry'||e.game.action.variant%2===(facing===1?0:1))).key,{family,facing});
   await practice(key);
   await p.evaluate(async({family,facing})=>{
    const{actionWorld,meleeReach}=await import('/src/mini-games/after-school-rush/action/physics.ts');
    const cur=__rush.stage,S=__rush.S,entry=cur.round.entry;
    const v=[...cur.round.state];v[S.T]=family==='parry'?600:100;v[S.FACING]=facing;v[S.INVULN]=10000;
    const enemy=actionWorld(entry.game.action,v).enemy;v[S.X]=enemy.x-facing*(meleeReach(v)-10);v[S.Y]=enemy.y;
    window.__rushClock=cur.since+v[S.T]/cur.round.speed;__rush.put({...cur,now:__rushClock,round:{...cur.round,entry,state:v}});
   },{family,facing});
   const stageAspect=await p.locator('.asr-action-stage').evaluate(el=>el.clientWidth/el.clientHeight);
   assert(Math.abs((await state()).round.state[45]-stageAspect)<.02,'Physics follows the measured playfield');
   await p.keyboard.press(family==='parry'?'x':'z');
   await p.locator('.asr-combat-impact').waitFor();
   assert.equal(await p.locator('.asr-combat-impact').getAttribute('data-kind'),family==='parry'?'2':'1');
   if(family==='parry'){
    assert.equal((await state()).round.state[8],0,'Parry spark appears before a scoring counter');
    await p.keyboard.press('z');assert.equal(await p.locator('.asr-combat-impact').getAttribute('data-kind'),'1');
   }
   assert.equal((await state()).round.state[8],1,'A hits from the enemy near edge');
   const reaction=p.locator('.asr-enemy-hit');assert.equal(await reaction.count(),1);
   assert.equal(await reaction.locator(':scope > .asr-sprite').evaluate(el=>getComputedStyle(el).animationName),'asr-enemy-recoil');
   const sprite=await actorVisible();assert.equal(sprite.atlas,'battle');
   const facingData=await p.locator('.asr-action-player').evaluate(el=>{
    const actor=el.querySelector('.asr-cast-actor');return{facing:Number(el.dataset.facing),native:Number(actor.dataset.nativeFacing),scale:getComputedStyle(actor).scale};
   });assert.equal(facingData.facing,facing);assert.equal(Number(facingData.scale.split(' ')[0]),facingData.native);
   await shot(`combat-${family}-${facing}-${viewport.width}`);
   await advance(450);assert.equal(await p.locator('.asr-combat-impact').count(),0,'Impact expires and play resumes');assert.equal(await p.locator('.asr-enemy-hit').count(),0);
  }
 }
 console.log('PASS portrait/landscape edge hits, both attack directions, actual sprite normalization, parry/counter sparks, enemy recoil and effect cleanup');
 if(process.argv.includes('--combat-only')){assert.deepEqual(errors,[]);assert.deepEqual([...new Set(missing)],[]);await browser.close();await server.close();process.exit(0);}
 for(const[width,height]of[[390,844],[844,390],[320,568],[1280,720]]){await p.setViewportSize({width,height});await p.goto(base,{waitUntil:'domcontentloaded'});await bounds('.asr-title-card');for(const button of await p.locator('.asr-menu button').all()){const b=await button.boundingBox();assert(b.y+b.height<=height,'Title choices visible at '+width);}await shot('compact-title-'+width);await p.getByRole('button',{name:'ストーリー',exact:true}).click();await bounds('.asr-chapter-menu');await bounds('.asr-chapter-story .asr-primary');await shot('compact-story-'+width);assert.equal(await p.evaluate(()=>document.documentElement.scrollHeight>innerHeight),false);}
 await p.setViewportSize({width:390,height:844});
 await p.goto(base,{waitUntil:'domcontentloaded'});
 // A library entry becomes playable only after actually entering its story round.
 await p.getByRole('button',{name:'お題図鑑',exact:true}).click();
 assert.equal(await p.locator('[data-asr-library-entry]').count(),24);
 assert.equal(await p.locator('[data-asr-library-entry][data-asr-locked=true]:disabled').count(),24,'Fresh story library is locked');
 assert.equal(await p.getByRole('button',{name:/閉門ダッシュ/}).count(),0,'Unseen names are not revealed');
 await p.getByRole('button',{name:'← タイトルへ',exact:true}).click();await p.getByRole('button',{name:'ストーリー',exact:true}).click();await p.getByRole('button',{name:'章を始める ▶',exact:true}).click();
 const firstStoryKey=(await state()).round.entry.key;
 const discovery=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('learning-rogue-mini-rush-story-encounters-v1')||'[]'));
 assert.deepEqual(await discovery(),[],'READY is not a story encounter');await play();assert.deepEqual(await discovery(),[firstStoryKey]);
 await p.goto(base,{waitUntil:'domcontentloaded'});await p.getByRole('button',{name:'お題図鑑',exact:true}).click();
 assert.equal(await p.locator('[data-asr-library-entry][data-asr-locked=false]').count(),1,'Encounter is preserved after reload');assert.equal(await p.locator('[data-asr-library-entry][data-asr-locked=true]:disabled').count(),23);
 await p.getByLabel('遊ぶモード',{exact:true}).selectOption('endless');await p.locator('[data-asr-library-entry][data-asr-locked=false]').click();await play();assert.equal((await state()).run.mode.endless,true);assert.equal((await drive()).outcome,'clear');await advance(1300);assert.equal((await state()).tag,'ready');assert.equal((await state()).run.number,2);assert((await state()).round.speed>1);await play();await advance(25000);await advance(1300);assert.equal((await state()).tag,'results');console.log('PASS library endless mode repeats after clear and stops after a failed wave');
 await practice('gate/action-1');assert.deepEqual(await discovery(),[firstStoryKey],'Practice does not reveal another story game');await shot('action-intro');await p.keyboard.down('ArrowRight');await advance(200);assert((await state()).round.state[1]>120);await p.keyboard.up('ArrowRight');const released=(await state()).round.state[1];await advance(200);assert.equal((await state()).round.state[1],released,'Keyboard release stops motion');
 const all=await p.evaluate(()=>__rush.catalog.map(e=>({key:e.key,family:e.game.action.family,boss:!!e.game.boss,title:e.game.title[0]})));
 // Portraits must clip the scaled character inside their square, above the title.
 for(const[width,height]of[[390,844],[844,390],[320,568],[1280,720]]){
  await p.setViewportSize({width,height});
  for(const entry of [...all].sort((a,b)=>b.title.length-a.title.length).slice(0,3)){
   await p.evaluate(key=>__rush.practice(key),entry.key);await p.locator('.asr-round-intro').waitFor();
   const layout=await p.locator('.asr-round-intro').evaluate(async el=>{const portrait=el.querySelector('.asr-cast-portrait'),img=portrait.querySelector('img');await img.decode();const square=portrait.getBoundingClientRect(),title=el.querySelector('h2').getBoundingClientRect(),intro=el.getBoundingClientRect();return{clip:getComputedStyle(portrait).overflow,titleTop:title.top,portraitBottom:square.bottom,titleBottom:title.bottom,introBottom:intro.bottom,fits:[...el.children].filter(x=>!x.classList.contains('asr-intro-rays')).every(x=>{const r=x.getBoundingClientRect();return r.top>=intro.top&&r.bottom<=intro.bottom;})};});
   assert.equal(layout.clip,'hidden');assert(layout.portraitBottom<=layout.titleTop&&layout.titleBottom<=layout.introBottom,JSON.stringify({width,entry:entry.key,layout}));assert(layout.fits,'Instruction card fits without clipping at '+width);
  }
  await shot('intro-clipped-'+width);
 }
 console.log('PASS portrait clipping and command/title separation in four viewport sizes');
 await p.setViewportSize({width:390,height:844});
 await practice(all.find(e=>e.family==='flap').key);assert.equal(await p.locator('.asr-action-player .asr-cast-actor').count(),0);await p.locator('.asr-paper-plane img').evaluate(img=>img.decode());await shot('paper-plane-flight');
 await practice(all.find(e=>e.family==='rhythm').key);const drums=await p.locator('.asr-action-drum').evaluateAll(nodes=>nodes.map(n=>({label:n.innerText,x:n.getBoundingClientRect().x})));assert(drums.find(d=>d.label==='B').x<drums.find(d=>d.label==='A').x);await shot('drums-left-b-right-a');
 const kartEntry=all.find(e=>e.family==='kart');assert.equal(kartEntry.key,'gate/cross-5');await practice(kartEntry.key);const kartSprite=p.locator('.asr-kart-vehicle');await kartSprite.evaluate(img=>img.decode());assert.deepEqual(await kartSprite.evaluate(img=>({width:img.naturalWidth,height:img.naturalHeight,integrated:img.dataset.integratedDriver==='true'})),{width:582,height:820,integrated:true},'Gate start uses the integrated protagonist-and-kart illustration');assert.equal(await p.locator('.asr-action-player .asr-cast-actor').count(),0,'The embedded driver is not double-rendered as a separate sprite');
 const kartGoal=await p.evaluate(()=>__rush.stage.round.entry.game.action.goal),finishPositions=[];for(const progress of[0,750*kartGoal,1500*kartGoal]){await p.evaluate(progress=>{const s=__rush.stage,state=[...s.round.state];state[__rush.S.PROGRESS]=progress;__rush.put({...s,round:{...s.round,state}});},progress);await p.waitForTimeout(40);finishPositions.push(await p.locator('.asr-kart-finish').evaluate(el=>el.style.top));}
 assert.deepEqual(finishPositions,['-8%','38%','84%'],'Finish line descends from above the road toward the player');await layouts('kart-vehicle');
 const crossoverScenery={bat:'.asr-sport-hit-zone',rally:'.asr-sport-hit-zone',soccer:'.asr-soccer-goal',golf:'.asr-crossover-meter',kart:'.asr-kart-road',parry:'.asr-parry-warning',grapple:'.asr-grapple-anchor',fishing:'.asr-fishing-water',mining:'.asr-mining-rock',volley:'.asr-volley-combo'};
 for(const entry of all){await practice(entry.key);if(crossoverScenery[entry.family])assert(await p.locator(crossoverScenery[entry.family]).count()>0,entry.family+' has its own playable scene');assert.equal(await p.locator('[data-asr-button]').count(),2);assert.equal(await p.locator('[data-asr-button=a] span').innerText(),await p.evaluate(()=>__rush.stage.round.entry.game.action.a[0]));assert.equal(await p.locator('.asr-world-targets,.asr-original-controls').count(),0,'No question/choice panel remains');await bounds('.asr-action-stage');await bounds('.asr-controller');await actorVisible();}
 console.log('PASS all 240 games render loaded, nonempty character frames (including drivers), physical stages and stick + A/B; no choice cards remain');
 // Every jumping game keeps the Dash airborne row at ascent, apex and descent.
 for(const entry of all.filter(e=>['run','climb','hurdles'].includes(e.family))){
  await practice(entry.key);
  await p.evaluate(async()=>{const{actionWorld}=await import('/src/mini-games/after-school-rush/action/physics.ts');const s=__rush.stage,v=[...s.round.state],S=__rush.S,w=actionWorld(s.round.entry.game.action,v),g=w.platforms[0];v[S.X]=g.x+g.w/2;v[S.Y]=g.y;v[S.VY]=0;v[S.AX]=0;v[S.LAST_GROUND]=v[S.T];__rush.put({...s,round:{...s.round,state:v}});});
  await p.keyboard.press('z');await advance(120);
  const rising=await actorVisible();assert.equal(rising.pose,'jump');assert.equal(rising.atlas,'dash');assert.equal(rising.row,1);assert.equal(rising.column,0);assert(rising.path.endsWith('/heroes/'+rising.id+'.webp'));
  await advance(264);const apex=await actorVisible();assert.equal(apex.pose,'jump','No standing pose at jump apex: '+entry.key);assert.equal(apex.column,1);
  await advance(180);const falling=await actorVisible();assert.equal(falling.pose,'jump');assert.equal(falling.column,2);
  await advance(100);assert.equal((await actorVisible()).column,3);if(entry.family==='run')await shot('dash-jump-'+rising.id);
  await advance(180);const landed=await actorVisible();assert.equal(landed.pose,'idle');assert.equal(landed.atlas,'dash');assert.equal(landed.row,0);
 }
 for(const entry of all.filter(e=>['hurdles','collect','dodge'].includes(e.family))){
  await practice(entry.key);const duration=entry.family==='hurdles'?650:260;
  await p.keyboard.press(entry.family==='hurdles'?'x':'z');const enter=await actorVisible();assert.equal(enter.pose,'duck');assert.equal(enter.column,0);assert(enter.path.endsWith('/slides/'+enter.id+'.webp'));assert.equal(enter.rows,1);assert.equal(enter.cols,2);
  await advance(80);const first=(await actorVisible()).column;await advance(70);const second=(await actorVisible()).column;assert([0,1].includes(first)&&[0,1].includes(second)&&first!==second,'Slide hold is animated: '+entry.key);
  if(entry.family==='hurdles')await shot('dash-crouch-'+enter.id);
  await advance(duration-200);assert((await actorVisible()).column<=1);await advance(100);assert.notEqual((await actorVisible()).pose,'duck');
 }
 console.log('PASS every jumping and crouching game uses Dash sheets: 4 flight phases, apex continuity, landing, complete 2-frame slide hold and recovery');
 // Audit every character/facing/frame, including guest sprites, for real image content.
 const audit=await p.evaluate(async()=>{const{rushActorSprite}=await import('/src/mini-games/after-school-rush/actorSprite.ts');const ids=['high-school-warrior','high-school-caretaker','high-school-assassin','high-school-chef','high-school-gardener','high-school-librarian','high-school-mage','high-school-dodgeball','high-school-bard','magic-shizuku','magic-koharu','magic-akari'];let checked=0;const cache=new Map();for(const id of ids)for(const facing of ['side','rear'])for(const pose of ['idle','walk','jump','duck'])for(const age of [0,100,200,300]){const f=rushActorSprite({id,pose,age,facing,dashMovement:true});let img=cache.get(f.path);if(!img){img=new Image();img.src='/'+f.path;await img.decode();cache.set(f.path,img);}const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;const ctx=canvas.getContext('2d');ctx.drawImage(img,f.column*img.naturalWidth/f.columns,f.row*img.naturalHeight/f.rows,img.naturalWidth/f.columns,img.naturalHeight/f.rows,0,0,64,64);const a=ctx.getImageData(0,0,64,64).data;let count=0;for(let i=3;i<a.length;i+=4)if(a[i]>16)count++;for(let y=0;y<64;y++)if(a[(y*64)*4+3]>16||a[(y*64+63)*4+3]>16)throw Error('Clipped Dash frame '+JSON.stringify({id,pose,facing,f}));if(count<100)throw Error('Empty Dash frame '+JSON.stringify({id,pose,facing,f}));checked++;}return checked;});assert.equal(audit,384);console.log('PASS all 12 characters × side/rear × idle/run/jump/slide × 4 frame samples have complete, nonempty Dash artwork');
 // Main-game attack/skill/hit sheets replace every Dungeons battle pose.
 const battleAudit=await p.evaluate(async()=>{const{rushActorSprite,battleSpritePaths}=await import('/src/mini-games/after-school-rush/actorSprite.ts');const{default:metrics}=await import('/src/mini-games/after-school-rush/battleSpriteMetrics.json');const ids=Object.keys(metrics);let checked=0;const cache=new Map();for(const id of ids)for(const pose of ['strike','use','miss'])for(const age of [0,100,200,300]){const f=rushActorSprite({id,pose,age});if(f.atlas!=='battle'||!f.path.includes('/characters-')||f.path.includes('/dungeons'))throw Error('Wrong attack artwork '+f.path);let img=cache.get(f.path);if(!img){img=new Image();img.src='/'+f.path;await img.decode();cache.set(f.path,img);}const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;const ctx=canvas.getContext('2d');ctx.drawImage(img,f.column*img.naturalWidth/2,f.row*img.naturalHeight/2,img.naturalWidth/2,img.naturalHeight/2,0,0,128,128);const px=ctx.getImageData(0,0,128,128).data;let top=128,bottom=0,count=0;for(let y=0;y<128;y++)for(let x=0;x<128;x++)if(px[(y*128+x)*4+3]>48){top=Math.min(top,y);bottom=Math.max(bottom,y);count++;}if(count<300||Math.abs((1-bottom/128)*100-f.feet)>2.5)throw Error('Empty/misaligned main-game frame '+JSON.stringify({id,pose,age,bottom,f}));if((bottom-top)/128*f.heightScale<.58)throw Error('Undersized main-game actor '+id);checked++;}return{checked,actors:ids.length};});assert.equal(battleAudit.checked,144);assert.equal(battleAudit.actors,12);console.log('PASS all 144 main battle frames load and preserve measured feet/body size');
 const representatives=all.filter((e,i)=>!e.boss&&all.findIndex(x=>x.family===e.family&&!x.boss)===i);
 for(const entry of representatives){await p.setViewportSize({width:390,height:844});await practice(entry.key);await drive(700);if(['run','flap','aim','throw','rhythm','climb','collect','carry','brake','bat','rally','soccer','golf','kart','parry','grapple','fishing','mining','volley'].includes(entry.family))await layouts('action-'+entry.family);await p.setViewportSize({width:390,height:844});const result=await drive();assert.equal(result.outcome,'clear',entry.family+' '+JSON.stringify(result));await shot('action-'+entry.family+'-clear');console.log('PASS real keyboard controls and clear:',entry.family);}
 // Late-game layouts remain playable using the actual keyboard/controller path.
 for(const entry of representatives){await practice(entry.key,4);assert.equal(await p.locator('.asr-action-stage').getAttribute('data-tier'),'4');const result=await drive();assert.equal(result.outcome,'clear','Late tier '+entry.family+' '+JSON.stringify(result));}
 await practice(representatives.find(e=>e.family==='duel').key,4);await p.keyboard.press('z');const attacking=await actorVisible();assert.equal(attacking.atlas,'battle');await shot('main-battle-attack');
 console.log('PASS all 28 late-tier action families clear through real keyboard controls');
 for(const entry of representatives.filter(e=>['duel','parry','soccer','bat','rally','volley','mining','throw'].includes(e.family))){for(const key of ['bat','rally','volley','mining'].includes(entry.family)?['z','x']:['z']){await practice(entry.key);await p.keyboard.press(key);const sprite=await actorVisible();assert.equal(sprite.atlas,'battle',entry.family+' '+key+' uses main attack illustrations');assert(sprite.path.includes('/characters-attack-sheets/'));await advance(110);const next=await actorVisible();assert.notEqual(next.column,sprite.column,'Attack illustration advances between frames');}}
 console.log('PASS attacks, bunts, lobs and spikes animate with main battle illustration sheets');
 await practice(representatives.find(e=>e.family==='duel').key);await p.evaluate(()=>{const s=__rush.stage,v=[...s.round.state];v[__rush.S.FACING]=-1;__rush.put({...s,round:{...s.round,state:v}});});await p.keyboard.press('z');assert.equal(await p.locator('.asr-strike-direction').evaluate(el=>getComputedStyle(el).rotate),'180deg');console.log('PASS left-facing strike arc mirrors with the actor');
 // Two simultaneous touch contacts: steer with one thumb, jump with the other.
 await practice('gate/action-1');const cdp=await p.context().newCDPSession(p),r=await bounds('[data-asr-direction=right]'),a=await bounds('[data-asr-button=a]');const finger={id:1,x:r.x+r.width/2,y:r.y+r.height/2,radiusX:2,radiusY:2,force:1},jump={id:2,x:a.x+a.width/2,y:a.y+a.height/2,radiusX:2,radiusY:2,force:1};
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});await advance(220);const x=(await state()).round.state[1];assert(x>150&&x<250,'A short stick hold does not teleport to an edge');await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger,jump]});await advance(120);assert((await state()).round.state[2]<500,'A jumps while a second finger keeps steering');await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});const x0=(await state()).round.state[1];await advance(120);assert.equal((await state()).round.state[1],x0);await shot('two-thumb-jump');
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});await advance(50);await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});assert.equal((await state()).round.state[5],0,'Touch cancel releases the stick');
 console.log('PASS two-thumb move + jump, bounded movement, release and touch cancel');
 // Inputs made as the command card leaves must reach the first live frame.
 await p.evaluate(()=>__rush.practice('gate/action-1'));await advance(1350);await p.keyboard.press('z');await advance(170);await advance(100);assert((await state()).round.state[2]<500,'Late READY keyboard jump is buffered');
 await p.evaluate(()=>__rush.practice('gate/action-1'));await advance(1350);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger,jump]});await advance(170);await advance(100);
 assert((await state()).round.state[1]>130,'A stick held at READY continues into PLAY');assert((await state()).round.state[2]<500,'Late READY touch jump is buffered');
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.equal((await state()).round.state[5],0);
 console.log('PASS late READY keyboard/touch jump buffering and held-stick handoff');

 // Physical pad buttons held during READY do not become new presses in PLAY.
 await p.evaluate(()=>{__rush.practice('gate/action-1');window.__pad={connected:true,mapping:'standard',axes:[1,0,0,0],buttons:Array.from({length:17},(_,i)=>({pressed:i===0,value:i===0?1:0}))};});await p.waitForTimeout(80);await play();await p.waitForTimeout(80);assert.equal((await state()).round.state[5],0);assert.equal((await state()).round.state[37],0);await p.evaluate(()=>{__pad.axes[0]=0;__pad.buttons[0]={pressed:false,value:0};});await p.waitForTimeout(80);await p.evaluate(()=>__pad.axes[0]=1);await p.waitForFunction(()=>__rush.stage.round.state[5]>.9);await advance(100);await p.getByRole('button',{name:'一時停止',exact:true}).click();assert.equal((await state()).round.state[5],0);const frozen=(await state()).since;await advance(50000);assert.equal((await state()).since,frozen);await p.locator('[data-asr-resume]').click();await p.waitForTimeout(80);assert.equal((await state()).round.state[5],0,'Held stick is ignored until neutral after pause');await p.evaluate(()=>window.__pad=null);console.log('PASS gamepad press edges, held-stick neutral latch and pause');
 await p.evaluate(()=>{__rush.practice('gate/action-1');window.__pad={connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};});await p.waitForTimeout(80);await advance(1350);
 await p.evaluate(()=>__pad.buttons[0]={pressed:true,value:1});await p.waitForTimeout(80);await advance(170);await advance(100);assert((await state()).round.state[2]<500,'A fresh gamepad A during late READY is buffered');await p.evaluate(()=>window.__pad=null);
 console.log('PASS late READY physical-gamepad action buffer');

 // Real three-question block break: cumulative correct answers and the run resume together.
 const before=await p.evaluate(async()=>{const{storageService}=await import('/src/services/storageService.ts');return storageService.getModeCorrectCounts().ADDITION||0;});
 await p.evaluate(()=>{const entry=__rush.catalog.find(e=>e.game.boss),s=__rush.stage;__rush.put({...s,tag:'feedback',outcome:'clear',since:__rushClock,now:__rushClock,round:{entry,state:entry.game.mechanic.initial,duration:12000,speed:1},run:{...s.run,mode:{kind:'rush'},number:8,misses:1,score:600,wins:7,bosses:1}});});await advance(1300);await p.locator('[data-asr-quiz]').waitFor();await advance(10000);assert.equal((await state()).tag,'study');await p.locator('.unit-board-close').click();
 for(let i=0;i<3;i++){const board=p.getByRole('button',{name:'板書を閉じる',exact:true});if(await board.count())await board.click();await p.locator('.basic-challenge-question h3').waitFor();const q=await p.locator('.basic-challenge-question h3').innerText(),n=q.match(/\d+/g).map(Number);await p.locator('.basic-challenge-options').getByRole('button',{name:String(n[0]+n[1]),exact:true}).click();await p.waitForFunction(n=>__answers.length>=n,i+1);}
 await p.waitForFunction(()=>__rush.stage.tag==='ready');assert.equal((await state()).run.number,9);assert.equal((await state()).run.score,600);assert.equal((await state()).run.misses,1);await p.locator('[data-announcement=speed]').waitFor();const after=await p.evaluate(async()=>{const{storageService}=await import('/src/services/storageService.ts');return storageService.getModeCorrectCounts().ADDITION||0;});assert.equal(after,before+3);await shot('action-study-resume');await p.emulateMedia({reducedMotion:'reduce'});assert.equal(await p.locator('.asr-round-intro').evaluate(el=>getComputedStyle(el).animationName),'none');console.log('PASS three real questions, unit progress, retained score/lives and speed-up');
 // Both terminal paths must accept all three answers, even without an audio backend.
 for(const completed of [true,false]){
  await p.evaluate(async completed=>{__rush.practice('gate/action-1');const s=__rush.stage;__rush.put({...s,tag:'results',run:{...s.run,mode:{kind:'story',chapter:0},completed}});const{audioService}=await import('/src/services/audioService.ts');window.__quizSound=audioService.playSound;audioService.playSound=function(cue,...args){if(cue==='correct'||cue==='wrong')throw Error('QA unavailable answer audio');return __quizSound.call(this,cue,...args);};window.__answers=[];},completed);
  await p.locator('[data-asr-quiz]').waitFor();const close=p.getByRole('button',{name:'板書を閉じる',exact:true});if(await close.count())await close.click();
  for(let i=0;i<3;i++){await p.locator('.basic-challenge-question h3').waitFor();const board=p.getByRole('button',{name:'板書を閉じる',exact:true});if(await board.count())await board.click();const q=await p.locator('.basic-challenge-question h3').innerText(),n=q.match(/\d+/g).map(Number);await p.locator('.basic-challenge-options').getByRole('button',{name:String(n[0]+n[1]),exact:true}).click();await p.waitForFunction(n=>__answers.length>=n,i+1);}
  await p.locator('.asr-results').waitFor();assert.equal(await p.locator('[data-asr-quiz]').count(),0);await p.evaluate(async()=>{const{audioService}=await import('/src/services/audioService.ts');audioService.playSound=__quizSound;});
 }
 console.log('PASS chapter-clear and game-over quizzes accept all answers despite failed sound playback');
 for(const lang of['ENGLISH','HIRAGANA']){await p.goto(base+'?lang='+lang);await practice('gate/action-1');await shot('action-'+lang);const text=await p.locator('.asr-cabinet').innerText();if(lang==='ENGLISH')assert.equal(/[ぁ-んァ-ン一-龯]/.test(text),false);else assert.equal(/[一-龯]/.test(text),false,'Hiragana play controls stay readable');}
 await p.goto(base);await p.getByRole('button',{name:/^ミックスラッシュ/}).click();await p.evaluate(()=>{const entry=__rush.catalog.find(e=>e.game.boss),s=__rush.stage;__rush.put({...s,tag:'feedback',outcome:'clear',since:__rushClock,now:__rushClock,round:{entry,state:entry.game.mechanic.initial,duration:12000,speed:1},run:{...s.run,mode:{kind:'rush'},number:8,misses:0,score:600,wins:8}});});await advance(1300);await p.locator('.main-challenge-screen').waitFor();
 for(let i=0;i<3;i++){await p.locator('.basic-challenge-options button:not(:disabled)').first().waitFor();const q=await p.locator('.basic-challenge-question h3').innerText(),n=q.match(/\d+/g).map(Number);await p.locator('.basic-challenge-options').getByRole('button',{name:String(n[0]+n[1]),exact:true}).click();if(i<2)await p.waitForFunction(n=>__answers.length>=n,i+1);}
 await p.evaluate(async()=>{const{audioService}=await import('/src/services/audioService.ts');window.__afterExitCues=[];const raw=audioService.playMiniRushCue.bind(audioService);audioService.playMiniRushCue=cue=>{__afterExitCues.push(cue);raw(cue);};__closeRush();});await p.waitForTimeout(1300);assert.deepEqual(await p.evaluate(()=>__afterExitCues),[]);assert.equal(await p.locator('.asr-root').count(),0);

 // Use real requestAnimationFrame rather than the synthetic engine clock. An
 // unavailable sound backend must not strand a round at CLEAR/MISS/TIME.
 const live=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});live.setDefaultTimeout(10000);
 await live.goto(base,{waitUntil:'domcontentloaded'});await live.waitForFunction(()=>window.__rush);
 const liveErrors=[];live.on('pageerror',e=>liveErrors.push(e.message));
 for(const result of ['time','clear','mistake']) {
  await live.evaluate(async result=>{
   delete window.__rushClock;__rush.practice('gate/action-1');
   const {audioService}=await import('/src/services/audioService.ts');
   audioService.playMiniRushCue=cue=>{if(cue==='time'||cue==='clear'||cue==='miss')throw Error('QA unavailable audio backend');};
   const s=__rush.stage,v=[...s.round.state];if(result==='clear')v[__rush.S.RESULT]=1;if(result==='mistake')v[__rush.S.RESULT]=-1;
   __rush.put({...s,tag:'play',since:performance.now(),now:performance.now(),round:{...s.round,state:v,duration:result==='time'?160:2000}});
  },result);
  await live.waitForFunction(()=>__rush.stage.tag==='results');
 }
 assert.deepEqual(liveErrors,[],'Media failures are isolated from the live frame loop');await live.close();
 console.log('PASS real RAF survives clear, mistake and timeout feedback even when audio throws');
 // Result actions stay in view for every mode and both orientations.
 for(const[width,height]of[[844,390],[667,375],[1280,590],[390,844],[320,568]]){
  await p.setViewportSize({width,height});await p.goto(base);await practice('gate/action-1');
  if(width>height){const field=await bounds('.asr-action-stage');assert(field.height>=height*.6,'Landscape playfield uses at least 60% of screen height');const stick=await bounds('.asr-stick');assert(stick.y<field.y+field.height,'Stick overlays the field');}
  for(const kind of ['story','rush','practice'])for(const completed of [false,true]){
   await p.evaluate(({kind,completed})=>{__rush.practice('gate/action-1');const s=__rush.stage;__rush.put({...s,tag:'results',run:{...s.run,mode:kind==='story'?{kind,chapter:0}:kind==='practice'?s.run.mode:{kind},completed}});},{kind,completed});
   const quiz=p.locator('[data-asr-quiz]');if(await quiz.count()){
    const board=p.getByRole('button',{name:'板書を閉じる',exact:true});if(await board.count())await board.click();
    const answers=await p.evaluate(()=>__answers.length);
    for(let i=0;i<3;i++){const q=await p.locator('.basic-challenge-question h3').innerText(),n=q.match(/\d+/g).map(Number);await p.locator('.basic-challenge-options').getByRole('button',{name:String(n[0]+n[1]),exact:true}).click();await p.waitForFunction(n=>__answers.length>=n,answers+i+1);}
   }
   await p.locator('.asr-results').waitFor();await bounds('.asr-results');await bounds('.asr-results>.asr-menu');
   for(const button of await p.locator('.asr-results>.asr-menu button').all()){const hit=await button.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));});assert(hit,'Result action receives touch');}
   await shot('results-'+kind+'-'+completed+'-'+width);await p.locator('.asr-results>.asr-menu button').last().click();await p.locator('.asr-lobby').waitFor();
  }
 }
 console.log('PASS all result variants fit and accept touches in five mobile viewports; landscape controls overlay a larger field');
 assert.deepEqual(errors,[]);assert.deepEqual([...new Set(missing)],[]);console.log('PASS translations, reduced motion, media and silent teardown');
}catch(e){console.error(e);if(browser)for(const c of browser.contexts())for(const p of c.pages()){console.log('DIAGNOSTIC',await p.evaluate(()=>({text:document.body.innerText.slice(-2500),stage:window.__rush?.stage})).catch(String));await p.screenshot({path:out+'/action-failure.png'}).catch(()=>{});}throw e;}finally{await browser?.close();await server?.close();}
