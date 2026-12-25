import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {createServer} from 'vite';import {chromium} from 'playwright';
const entry=`.dungeons-revision-${process.pid}.tsx`,out='tmp/facing-runtime';let server,browser;
try{
 await fs.mkdir(out,{recursive:true});await fs.writeFile(entry,`import React from'react';import{createRoot}from'react-dom/client';import D1 from'./src/components/SchoolDungeonRPG';import D2 from'./src/components/SchoolDungeonRPG2';import'./src/styles.css';import{audioService as audio}from'./src/services/audioService';audio.playBGM=async()=>{};audio.playDungeonChronicleVoiceFile=async()=>false;audio.canPlayConversationVoice=()=>false;for(const m of ['playSound','playBattleSound','playAttackEffectSound','playStatusEffectSound','playDungeonsAbilitySound'])audio[m]=()=>{};createRoot(document.getElementById('root')).render(new URLSearchParams(location.search).get('game')==='2'?<D2 languageMode="ENGLISH" onBack={()=>{}}/>:<D1 languageMode="ENGLISH" onBack={()=>{}}/>);`);
 server=await createServer({logLevel:'error',cacheDir:'node_modules/.vite-dungeons-map-materials',optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react-dom','react/jsx-runtime','three']},server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'revision',enforce:'pre',transform(code,id){if(/\/components\/SchoolDungeonRPG2?\.tsx$/.test(id))return code.replace(/^  const \{ C0, C1, C2, C3 \} = currentTheme.colors;$/m,` (window as any).__game={facingOnly,fireRangedWeapon,handleThrowItem,player,enemies,inventory,map,menuOpen,shopState,setShopState,setGameOver,setMenuOpen,setPlayer,setEnemies,setInventory,setFloorItems,setTraps,setMap,setFloor,handleActionBtn,handleMoveInput,handleItemAction,handleShopAction,renderGame,visualEffects};\n  const { C0, C1, C2, C3 } = currentTheme.colors;`);if(id.endsWith('/school-dungeon/useSchoolAdventure.ts'))return code.replace(' return {known:', ' const api={known:').replace('\n };\n}\nexport type','\n };\n(window as any).__adventure=api;(window as any).__bridge=b.current;return api;\n}\nexport type');},configureServer(s){s.middlewares.use('/__revision',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(req.url,`<meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><div id="root" style="height:100dvh;width:100vw"></div><script type="module" src="/${entry}"></script>`));});}}]});await server.listen();browser=await chromium.launch({headless:true,args:['--no-sandbox']});const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true}),errors=[];page.setDefaultTimeout(60000);page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});page.on('dialog',d=>d.accept());
 const url=`http://127.0.0.1:${server.httpServer.address().port}/__revision`;
 const directions=[[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1]],report=[];
 for(const game of (process.argv.includes('--game2')?[2]:[1,2])){
  await page.goto(url+'?game='+game,{timeout:240000});await page.getByRole('button',{name:'New game',exact:true}).click();await page.getByRole('button',{name:'Begin this journey',exact:true}).click();await page.locator('.d2-pixel-town').waitFor();
  const forms=JSON.parse(await fs.readFile(`assets/dungeons${game}/hero-actions-build.json`,'utf8')).assets;
  for(const form of forms){
   await page.evaluate(async({game,hero,transformed})=>{const a=window.__adventure,g=window.__game,size=game===1?26:40;a.base.dungeons2Clears=8;a.restore({...a.snapshot(),mode:'BARE',floor:2,heroId:hero,transformed,place:'DUNGEON',scene:undefined,town:false,returned:false,pendingStory:undefined,storySeen:[1,5,10,15,20,21],events:{},terrain:{},companion:null,chronicle:{version:1,mode:'BARE',heroId:hero,seen:[0,1,2],choices:{}}},2);g.setFloor(2);g.setMap(Array.from({length:size},(_,y)=>Array.from({length:size},(_,x)=>x>0&&y>0&&x<size-1&&y<size-1?'FLOOR':'WALL')));g.setPlayer(p=>({...p,x:10,y:10,hp:100,maxHp:100,equipment:{weapon:null,armor:null,ranged:null,accessory:null},status:{},dir:{x:0,y:1}}));g.setEnemies([]);g.setFloorItems([]);g.setTraps([]);const motion=await import('/src/components/school-dungeon/dungeons1/heroActions.ts');motion.clearStudentAction(hero);const sprites=await import('/src/components/school-dungeon/student/sprites.ts');await sprites.loadStudentSprite(hero,transformed).decode();},{game,hero:form.heroId,transformed:form.transformed});
   await page.waitForFunction(id=>window.__adventure.hero.id===id&&!window.__adventure.blocksInput(),form.heroId);
   await page.getByRole('button',{name:'Face only',exact:true}).filter({visible:true}).click();const before=await page.evaluate(()=>window.__adventure.state.floorTurns);
   const tiles=[];
   for(let i=0;i<8;i++){
    await page.evaluate(([x,y])=>window.__game.handleMoveInput(x,y),directions[i]);await page.waitForFunction(([x,y])=>window.__game.player.dir.x===x&&window.__game.player.dir.y===y,directions[i]);
    assert.deepEqual(await page.evaluate(()=>[window.__game.player.x,window.__game.player.y,window.__adventure.state.floorTurns]),[10,10,before]);
    const sample=await page.evaluate(async({hero,transformed,i,direction})=>{const s=await import('/src/components/school-dungeon/student/sprites.ts');const c=document.createElement('canvas');c.width=128;c.height=128;const ctx=c.getContext('2d'),calls=[],draw=ctx.drawImage.bind(ctx);ctx.drawImage=(img,...args)=>{calls.push(args);args.mirrored=ctx.getTransform().a<0;draw(img,...args);};s.drawStudentSprite(ctx,hero,{x:direction[0],y:direction[1]},16,16,96,transformed);const a=calls.at(-1);return {mirrored:a.mirrored,sourceIndex:a[0]/a[2]+a[1]/a[2]*4,png:c.toDataURL()};},{hero:form.heroId,transformed:form.transformed,i,direction:directions[i]});
    const mirrored=game===2&&['dungeons2-lyria','dungeons2-noctia','dungeons2-orion'].includes(form.heroId)&&i===4;
    assert.equal(sample.mirrored,mirrored);
    const expected=mirrored?5:i;assert.equal(sample.sourceIndex,expected,form.key+' direction '+i);tiles.push(sample.png);if(game===2&&form.heroId==='dungeons2-lyria'&&i===4)await page.screenshot({path:`${out}/${form.key}-southeast.png`});
   }
   await fs.writeFile(`${out}/${game}-${form.key}.json`,JSON.stringify(tiles));
   if(form.key==='lyria')await page.screenshot({path:`${out}/lyria-directions.png`});
   await page.evaluate(()=>window.__game.handleActionBtn());await page.waitForFunction(()=>!window.__game.facingOnly);await page.waitForTimeout(420);await page.evaluate(()=>window.__game.handleMoveInput(0,1));await page.waitForFunction(()=>window.__game.player.y===11);
   report.push({game,key:form.key,logicalToSource:game===2&&['dungeons2-lyria','dungeons2-noctia','dungeons2-orion'].includes(form.heroId)?[0,1,2,3,5,5,6,7]:[0,1,2,3,4,5,6,7],directions:8,freeFacing:true,attackCleared:true});
  }
  // Successful item use and throwing also leave direction-only mode.
  for(const action of ['use','throw']){await page.evaluate(()=>{const g=window.__game,b=window.__bridge;g.setInventory([{...b.catalog.FOOD_ONIGIRI,id:'facing-food'}]);});await page.getByRole('button',{name:'Face only',exact:true}).filter({visible:true}).click();await page.evaluate(action=>{if(action==='use')window.__game.handleItemAction(0);else window.__game.handleThrowItem(0);},action);await page.waitForFunction(()=>!window.__game.facingOnly);}
  // One open diagonal at the mouth of a corridor. Walking around this corner
  // remains illegal, but either side can strike across it.
  await page.evaluate(()=>{
   const g=window.__game,a=window.__adventure;
   a.state.companion=null;a.state.terrain={};a.state.events={};
   g.setMap(g.map.map((row,y)=>row.map((t,x)=>x===11&&y===10?'WALL':t)));
   g.setPlayer(p=>({...p,x:10,y:10,hp:100,maxHp:100,status:{},dir:{x:1,y:1}}));
   g.setEnemies([{id:77,x:11,y:11,type:'ENEMY',name:'Slime',enemyType:'SLIME',hp:500,maxHp:500,attack:30,defense:0,xp:5,status:{},dir:{x:0,y:1}}]);
  });
  await page.waitForFunction(()=>window.__game.enemies[0]?.id===77);
  await page.evaluate(()=>window.__game.handleActionBtn());
  await page.waitForTimeout(400);
  assert.ok(await page.evaluate(()=>window.__game.player.hp<100&&window.__game.enemies[0].hp<500),'both sides strike');
  await page.evaluate(()=>{
   const g=window.__game;
   window.__adventure.state.companion={name:'Guard',heroId:'dungeons2-lyria',role:'GUARD',x:11,y:11,hp:45,level:1,xp:9,order:'FOLLOW'};
   g.setEnemies(es=>[{...es[0],x:12,y:11,hp:100}]);
  });
  await page.waitForFunction(()=>window.__game.enemies[0]?.hp===100);
  await page.evaluate(()=>window.__bridge.turn());
  await page.waitForTimeout(400);
  assert.deepEqual(await page.evaluate(()=>{
   const f=window.__adventure.state.companion,e=window.__game.enemies[0];
   return [f.level,f.hp,e.x,e.y,e.hp,!!f.attackVisualAt];
  }),[2,40,12,11,93,true]);
  await page.evaluate(()=>window.__game.setEnemies(es=>[{...es[0],hp:1}]));
  await page.waitForFunction(()=>window.__game.enemies[0]?.hp===1);
  await page.evaluate(()=>window.__bridge.turn());
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(()=>window.__game.enemies.some(e=>e.id===77)),false);
  console.log('PASS corner melee, ally blocking, retaliation, leveling and finishing',game);
  console.log('PASS Dungeons '+game+': '+forms.length+' forms, all 8 free facings, reviewed idle source images, automatic reset after attack/use/throw, and subsequent movement.');
 }
 assert.equal(report.length,process.argv.includes('--game2')?18:70);assert.deepEqual(errors,[]);await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2));
}finally{await browser?.close();await server?.close();await fs.rm(entry,{force:true});}
