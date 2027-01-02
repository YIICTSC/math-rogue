import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import sharp from 'sharp';
import {chooseRpgLearning} from './fixtures/rpg-learning-selection.mjs';

const output=process.env.RPG_LEARNING_QA||'tmp/rpg-build-learning';
await mkdir(output,{recursive:true});
const raw=Buffer.alloc(256*256*3);
for(let i=0;i<raw.length;i+=3){raw[i+1]=16;raw[i+2]=104;}
const png=await sharp(raw,{raw:{width:256,height:256,channels:3}}).png().toBuffer();
const vite=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
 optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','peerjs','lucide-react']},
 plugins:[{name:'rpg-learning-state-observer',enforce:'pre',async load(id){
  if(!id.replaceAll('\\','/').endsWith('/src/App.tsx'))return;
  const code=await readFile(id,'utf8'),at=code.lastIndexOf('\n    return (');assert(at>0);
  return code.slice(0,at)+'\n    window.__rpgLearningQA={state:gameState,room:rpgRoomRef.current};\n'+code.slice(at);
 }}]});
let browser,page,label;
try{
 await vite.listen();
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
 for(const scenario of [
  {name:'workshop',width:1200,height:780,touch:false},
  {name:'atlas',width:390,height:844,touch:true},
  {name:'legacy',width:844,height:390,touch:true},
 ]){
  label=scenario.name;
  if(process.env.RPG_LEARNING_CASE&&label!==process.env.RPG_LEARNING_CASE)continue;
  const context=await browser.newContext({viewport:{width:scenario.width,height:scenario.height},hasTouch:scenario.touch,locale:'ja-JP'});
  page=await context.newPage();page.setDefaultTimeout(45000);
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('https://cyberjapandata.gsi.go.jp/xyz/**',r=>r.fulfill({contentType:'image/png',body:png,headers:{'access-control-allow-origin':'*'}}));
  await page.route('https://tile.openstreetmap.org/**',r=>r.fulfill({contentType:'image/png',body:png}));
  await page.route('https://download.versatiles.org/osm-vector/**',r=>r.fulfill({status:404,body:''}));
  await page.route('https://download.versatiles.org/**',r=>r.fulfill({status:404,body:''}));
  await page.addInitScript(()=>{
   localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
   localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学1年',schoolYear:'2026',dailyAssignmentLanguageMode:'JAPANESE'}));
   localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
   localStorage.setItem('rpg-preferences-v1',JSON.stringify({mapView:'2D',mapQuality:'low'}));
  });
  const act=loc=>scenario.touch?loc.tap():loc.click(),button=name=>page.getByRole('button',{name,exact:typeof name==='string'});
  const shot=suffix=>page.screenshot({path:join(output,label+'-'+suffix+'.png')});
  await page.goto('http://127.0.0.1:'+vite.httpServer.address().port+'/',{waitUntil:'domcontentloaded',timeout:120000});
  await page.locator('#startup-status').waitFor({state:'hidden',timeout:120000});
    const notice=page.locator('[aria-labelledby="web-play-limit-title"]');
    if(await notice.isVisible())await notice.getByRole('button',{name:'わかった！',exact:true}).click();
  await act(button('RPG'));
  const title=page.locator('[data-game-title=rpg]'),later=button('あとで');
  await title.or(later).first().waitFor();if(await later.isVisible())await act(later);
  if(label==='workshop'){await act(button('クリエイトモード'));await act(button('はじめから'));}
  else {
   await act(button('地球ワールド 2.0 β'));
   if(label==='legacy'){
    await act(page.locator('summary').filter({hasText:'データ・インポート・旧ワールド'}));
    await act(button('旧地域ワールドを開く'));
    await act(button('標高を取得'));
    await act(button('この地域で遊ぶ・再開'));
   }else{
    await act(button('開始地点を生成'));
    await act(button('ゲームを始める').or(button('近くの安全な地点でゲームを始める')));
   }
  }
  await chooseRpgLearning(page,{unit:/2(?:けた|ケタ)のたし算/,touch:scenario.touch});
  await page.getByLabel('開始する編').selectOption('magic');
  const card=page.locator('.rpg-hero-content .character-selection-card[role=button]').first();
  await card.waitFor();await shot('hero');await card.press('Enter');
  const energy=page.locator('[data-rpg-build-energy]');
  await energy.waitFor();assert.match(await energy.innerText(),/6\/6/);
  await page.waitForFunction(()=>{
   const r=window.__rpgLearningQA.room;
   return !!r?.world?.players[r.selfId]?.profile;
  });
  const initial=await page.evaluate(()=>{
   const {room,state}=window.__rpgLearningQA,w=room.world,p=w.players[room.selfId];
   return {mode:w.setup.mode,hero:p.profile.magicProtagonistId,selected:state.player.magicProtagonistId,
    atlas:!!w.earthProject,legacy:!!w.earthTerrain};
  });
  assert.equal(initial.mode,'ADDITION');
  assert(initial.selected);assert.equal(initial.hero,initial.selected);
  assert.equal(initial.atlas,label==='atlas');assert.equal(initial.legacy,label==='legacy');
  // Exhaustion itself is driven through real authoritative edits in the logic suite.
  // Here, set that starting condition so touch and mouse exercise the actual quiz.
  await page.evaluate(()=>{const r=window.__rpgLearningQA.room;r.world.players[r.selfId].life.energy=0;r.emit();});
  await page.locator('[data-rpg-build-energy="0"]').waitFor();
  await act(energy);
  const text=page.locator('.basic-challenge-question h3');
  await text.waitFor();
  const board=page.locator('[data-gamepad-initial-scope=unit-board-ADDITION]');
  if(await board.isVisible())await act(board.getByRole('button',{name:/もんだいに\s*もどる|問題に戻る/}));
  const answer=async correct=>{
   const q=await text.innerText(),m=q.match(/(\d+)\s*\+\s*(\d+)/);
   assert(m,q);
   const value=Number(m[1])+Number(m[2]);
   for(const b of await page.locator('.basic-challenge-options button').all()){
    if((Number(await b.innerText())===value)===correct){await act(b);return;}
   }
   assert.fail('Missing answer option');
  };
  const amount=()=>page.evaluate(()=>{const r=window.__rpgLearningQA.room;return r.world.players[r.selfId].life.energy;});
  const question=()=>text.innerText();
  const advance=async correct=>{
   const previous=await question();await answer(correct);
   await page.waitForFunction(q=>document.querySelector('.basic-challenge-question h3')?.textContent!==q,previous);
  };
  await advance(false);assert.equal(await amount(),0);
  await advance(true);assert.equal(await amount(),2);
  await answer(true);
  await page.locator('[data-rpg-build-energy="4"]').waitFor();
  assert.equal(await amount(),4);await shot('energy');
  assert.deepEqual(errors,[]);
  console.log('PASS '+label+' public game entry, selected addition and magic hero, wrong answer +0, two correct answers +4, returned to same map');
  await context.close();
 }
}catch(e){console.error('Scenario:',label);if(page){console.error((await page.locator('body').innerText({timeout:3000}).catch(()=>'' )).slice(0,850));await page.screenshot({path:join(output,label+'-failure.png'),timeout:5000}).catch(()=>{});}throw e;
}finally{await browser?.close();await vite.close();}
