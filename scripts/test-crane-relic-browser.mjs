import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { chromium, webkit } from 'playwright';

const output = process.env.CRANE_SHOTS;
const cacheDir = await mkdtemp(join(tmpdir(), 'learning-rogue-crane-vite-'));
const marker = '\n    return (\n        <div key={`app-shell-';
const fixture = `
    (window as any).__craneQA = {
        prepare({unowned, gold=225, act=1}) {
            setShowStudentGradeSurvey(false);
            setStudentProfile({grade:'小学5年生',schoolYear:'2026',dailyAssignmentLanguageMode:'JAPANESE'});
            setShowAssignmentLetter(false);
            setCurrentAssignment(null);
            setGameState(prev => ({
               ...prev, screen: GameScreen.MAP, mode: GameMode.MULTIPLICATION,
               act, floor: 0, challengeMode: undefined, isEndless: false, rpgOnline: false,
               currentMapNodeId: null, craneGameContext: undefined, currentEventTitle: undefined,
               map: [{id:'crane-test-event', x:3, y:0, type:NodeType.EVENT, nextNodes:[], completed:false}],
               player: {...prev.player, deck:createDeck(), gold, maxHp:50, currentHp:20, maxEnergy:3,
                   relics:[RELIC_LIBRARY.FIELD_TRIP_BADGE, ...(unowned===null?[]:qaCraneRelics.filter(relic=>!unowned.some(id=>relic.id===craneRelicId(id))))],
                   relicCounters:{CRANE_PRIZE_BATTLE_STRENGTH:2, CRANE_PRIZE_BATTLE_BLOCK:3, CRANE_PRIZE_BATTLE_DRAW:1}},
            }));
            let index=0;
            Math.random = () => (17 + index++*83 % 176) / 1000;
        },
        state(){return { screen:gameState.screen, player:gameState.player, map:gameState.map, narrative:gameState.narrativeLog.at(-1), context:gameState.craneGameContext, saved:storageService.loadGame()?.player, unlocked:storageService.getUnlockedRelics() }},
        openCompendium(){setGameState(prev=>({...prev,screen:GameScreen.COMPENDIUM}));},
        practice(){handleMiniGameSelect(GameScreen.MINI_GAME_CRANE);},
        battle(extra?: string){
            const known = new Set([...qaCraneRelics.slice(0,18).map(relic=>relic.id), extra && craneRelicId(extra as any)]);
            const p=preparePlayerForBattle({...gameState.player,
              relics:gameState.player.relics.filter(relic=>!relic.id.startsWith('CRANE_PRIZE:') || known.has(relic.id))},NodeType.BOSS);
            return [p.block,p.strength,p.currentHp,p.currentEnergy,p.hand.length];
        },
    };
`;
const server = await createServer({
  cacheDir, logLevel: 'error',
  optimizeDeps: { noDiscovery: true, include: ['react', 'react-dom/client', 'react/jsx-runtime', 'peerjs', 'lucide-react'] },
  server: { host: '127.0.0.1', port: 0, hmr: false },
  plugins: [{
    name: 'real-crane-adventure-fixture',
    enforce: 'pre',
    transform(code, id) {
      if (id.replaceAll('\\', '/').endsWith('/src/mini-games/crane-game/CraneGame.tsx')) {
        const anchor = '  const isHoldingPrize = Boolean(';
        assert(code.includes(anchor), 'Crane result fixture insertion point changed');
        return code.replace(anchor, `
          // Test-only large cumulative replay result, rendered by the real game component.
          (window as any).__craneLayoutQA = (count: number, win: boolean) => {
            const keep = activePrizes[0]?.id;
            const all = CRANE_PRIZES.map(prize => prize.id);
            const ids = count === all.length ? all : all.filter(id => id !== keep).slice(0,count);
            const prior = win ? ids.slice(0,-1) : ids;
            const delivered = win ? ids.slice(-1) : [];
            securedInEventRef.current = new Set(ids);
            deliveredPrizeIdsRef.current = new Set(delivered);
            bonusPrizeIdsRef.current = new Set();
            setBonusPrizeIds([]);
            setEarlierPrizeIds(prior);
            setDeliveredPrizeIds(delivered);
            setCaught(null);
            setDropReason('MISSED');
            setPhase('RESULT');
          };
        ` + anchor);
      }
      if (!id.replaceAll('\\', '/').endsWith('/src/App.tsx')) return;
      assert(code.includes(marker), 'App render insertion point has not changed');
      return 'import { CRANE_RELICS as qaCraneRelics } from "./mini-games/crane-game/craneRelics";\n'
        + code.replace(marker, fixture + marker);
    },
  }],
});
let browser;
let page;
const errors = [];
try {
  if (output) await mkdir(output, { recursive: true });
  await server.listen();
  const runner = process.env.CRANE_BROWSER === 'webkit' ? webkit : chromium;
  browser = await runner.launch(runner === webkit ? {} : {
    executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox'],
  });
  page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  page.setDefaultTimeout(45000);
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
    localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',schoolYear:'2026',dailyAssignmentLanguageMode:'JAPANESE'}));
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
  });
  const base = `http://127.0.0.1:${server.httpServer.address().port}/`;
  await page.goto(base, { waitUntil:'domcontentloaded', timeout:180000 });
  await page.locator('.start-menu-title').waitFor({timeout:120000});
  await page.waitForFunction(() => Boolean(window.__craneQA), undefined, {timeout:120000});
  const notice = page.getByRole('button',{name:'わかった！',exact:true});
  if (await notice.isVisible()) await notice.click();
  const state = () => page.evaluate(() => window.__craneQA.state());
  const start = async (unowned, gold=225, act=1) => {
    await page.evaluate((args) => window.__craneQA.prepare(args), { unowned, gold, act });
    await page.waitForFunction(() => window.__craneQA.state().screen==='MAP', undefined, {timeout:8000});
    console.log('Prepared event path',unowned?.join(', ')??'new adventure');
    const eventNode = page.locator('.main-map-screen [data-gamepad-initial-choice][role="button"]');
    await eventNode.click();
    await page.locator('.crane-game-machine').waitFor();
    assert.equal((await state()).context, 'EVENT');
    assert.equal((await state()).player.gold, gold, 'first play is free');
    const floor=await page.locator('[data-crane-prize-id]').evaluateAll(items=>items.map(item=>item.dataset.cranePrizeId));
    assert.equal(floor.length,Math.min(6,unowned?.length??90));
    assert.equal(new Set(floor).size,floor.length);
    if(unowned) assert(floor.every(id=>unowned.includes(id)));
  };
  const result = page.locator('dialog.crane-relic-result[open]');
  const controls = page.locator('.crane-game-controls button');
  const aimX = () => page.locator('.crane-game-aim-line').evaluate(el => parseFloat(el.style.left));
  const aim = async (x) => {
    for(let i=0;i<20;i++){
      const current=await aimX();
      if (Math.abs(current-x)<=2.55) return;
      await controls.nth(current>x?0:1).evaluate(el=>el.click());
    }
    assert.fail('could not aim at '+x);
  };
  const shoot = async (id, expectHeld = true) => {
    const target = page.locator(`[data-crane-prize-id="${id}"]`);
    const x = await target.evaluate(el=>parseFloat(el.style.left));
    await aim(x);
    await page.evaluate(()=>{Math.random = () => .99;});
    await controls.nth(2).click();
    if (expectHeld) {
      const held=page.locator(`.crane-game-held-prize[style*="${id}-held.webp"]`);
      await held.waitFor();
      if (id==='dungeons2-celis') {
        await held.evaluate(async el=>{
          const url=el.style.backgroundImage.slice(4,-1).replace(/^["']|["']$/g,'');
          const sprite=new Image();
          sprite.src=url;
          await sprite.decode();
          if (sprite.naturalWidth!==512 || sprite.naturalHeight!==512) throw new Error('Wrong held sprite dimensions.');
        });
        if (output) await page.screenshot({path:join(output,'celis-held.png')});
      }
    }
    await result.waitFor();
    assert.equal(await result.getAttribute('data-outcome'),'win');
    assert.equal(await result.locator(`[data-crane-result-prize="${id}"]`).count(),1);
  };
  const checkModal = async (outcome, expectedArt) => {
    for (const [width, height] of [[320,568],[390,844],[568,320],[844,390],[1280,800]]) {
      await page.setViewportSize({ width,height });
      const actual = await result.evaluate((el)=> {
        const box=el.getBoundingClientRect();
        const images=[...el.querySelectorAll('img')];
        const action=el.querySelector('.crane-relic-result-claim').getBoundingClientRect();
        return { left:box.left, top:box.top, right:box.right, bottom:box.bottom, action:action.bottom,
          clipped:box.top<0||box.left<0||box.bottom>innerHeight||box.right>innerWidth,
          filter:getComputedStyle(el).filter, backdrop:getComputedStyle(el).backdropFilter,
          transform:getComputedStyle(el).transform, insideCabinet:Boolean(el.closest('.crane-game-machine')),
          img:images.map(i=>[i.complete,i.naturalWidth, i.naturalHeight]), minButtonHeight:action.height };
      });
      assert.equal(actual.clipped,false,`${outcome} fits ${width}x${height}`);
      assert(actual.action<=height && actual.minButtonHeight>=44);
      assert.deepEqual([actual.filter,actual.backdrop,actual.transform,actual.insideCabinet],['none','none','none',false]);
      if(expectedArt) assert(actual.img.some(([loaded, w,h])=>loaded&&w>=256&&h>=256),'result reads full standalone art');
      assert(!(/参加賞|\+[0-9]+G|獲得\s*[:：]?\s*[0-9]+G/).test(await result.innerText()));
      if (output) await page.screenshot({path:join(output,`${outcome}-${width}x${height}.png`)});
    }
    await page.setViewportSize({width:390,height:844});
  };
  await start(null);
  assert.equal((await state()).player.relics.filter(r=>r.id.startsWith('CRANE_PRIZE:')).length,0,'legacy aggregates do not populate the shelf exclusions');
  await page.locator('.crane-game-back').click();
  await page.locator('[data-map-relic-button]').waitFor();
  await start(['aster']);
  await shoot('aster');
  await result.locator('img[src*="/aster.webp"]').evaluate(el=>el.decode());
  await checkModal('win', true);
  assert.match(await result.innerText(),/アステル.*ぬいぐるみ/s);
  assert.match(await result.innerText(),/エリート戦・ボス戦.*ブロック\+8/);
  assert.match(await result.innerText(),/90\/90/);
  assert.equal(await result.getByRole('button',{name:/リプレイ/}).count(),0,'all 90 owned: no paid replay');

  await result.getByRole('button',{name:'受け取って進む',exact:true}).click();
  await page.locator('[data-map-relic-button]').waitFor();
  const win = await state();
  assert.equal(win.player.gold,225,'winning grants no G, even with Field Trip Badge');
  assert.equal(win.player.relics.filter(r=>r.id==='CRANE_PRIZE:aster').length,1);
  assert(win.saved.relics.some(r=>r.id==='CRANE_PRIZE:aster'));
  assert(win.unlocked.includes('CRANE_PRIZE:aster'));
  assert(win.map[0].completed);
  const battle=await page.evaluate(()=>window.__craneQA.battle());
  assert.equal(battle[0],15,'elite/boss bonus applies in actual battle preparation plus dragon and old counters');
  assert.equal(battle[1],5,'old saved benefit is preserved alongside new relics');

  const mapRelics = page.locator('[data-map-relic-button]');
  const mapDeck = page.locator('[data-map-deck-button]');
  assert((await mapRelics.boundingBox()).x < (await mapDeck.boundingBox()).x);
  await mapRelics.click();
  const owned = page.locator('[data-map-relic-inventory][open]');
  await owned.waitFor();
  const aster = owned.locator('[data-owned-relic-id="CRANE_PRIZE:aster"]');
  assert.match(await aster.innerText(), /アステル.*ブロック\+8/s);
  assert.match(await owned.locator('[data-crane-legacy-bonuses]').innerText(), /筋力 \+2/);
  if (output) await page.screenshot({path:join(output,'owned-relics.png')});
  await page.keyboard.press('Escape');
  await owned.waitFor({state:'detached'});
  await mapRelics.and(page.locator(':focus')).waitFor({timeout:6000});
  await mapRelics.click();
  await owned.getByRole('button',{name:'閉じる',exact:true}).click();
  await owned.waitFor({state:'detached'});
  await mapRelics.and(page.locator(':focus')).waitFor({timeout:6000});

  // Failure with no reward, and no fake collection entry.
  await start(['lyra'],177);
  await aim(8);
  await controls.nth(2).click();
  await result.waitFor();
  assert.equal(await result.getAttribute('data-outcome'),'lose');
  await checkModal('miss',false);
  // A missed single remaining prize stays on the same shelf at the paid retry.
  await result.getByRole('button',{name:/リプレイ/}).click();
  await result.waitFor({state:'detached'});
  assert.equal((await state()).player.gold,77);
  assert.equal(await page.locator('[data-crane-prize-id="lyra"]').count(),1);
  await aim(8);
  await controls.nth(2).click();
  await result.waitFor();
  await result.getByRole('button',{name:'マップへ戻る',exact:true}).click();
  await mapRelics.waitFor();
  assert.equal((await state()).player.gold,77,'failure grants no G');
  assert.equal((await state()).unlocked.includes('CRANE_PRIZE:lyra'),false);

  // A real win, including any physics-chained additional prize, survives a paid retry and Back.
  const replayShelf=['lyra','lyria','gakumon-chalk','gakumon-golem','gakumon-schoolwyrm','noctia'];
  await start(replayShelf,225);
  await shoot('lyra');
  const wonInFirst=await result.locator('[data-crane-result-prize]')
    .evaluateAll(elements=>elements.map(element=>element.dataset.craneResultPrize));
  assert.equal(new Set(wonInFirst).size,wonInFirst.length);
  assert(wonInFirst.length>=1 && wonInFirst.length<replayShelf.length);
  await result.getByRole('button',{name:/リプレイ/}).click();
  await result.waitFor({state:'detached'});
  assert.equal((await state()).player.gold,125);
  const retained=await page.locator('[data-crane-prize-id]')
    .evaluateAll(elements=>elements.map(element=>element.dataset.cranePrizeId));
  assert.deepEqual(retained.sort(),replayShelf.filter(id=>!wonInFirst.includes(id)).sort());
  await page.locator('.crane-game-back').click();
  await mapRelics.waitFor();
  const replay = await state();
  assert.equal(replay.player.gold,125);
  for(const id of wonInFirst) {
    assert.equal(replay.player.relics.filter(r=>r.id==='CRANE_PRIZE:'+id).length,1);
    assert(replay.unlocked.includes('CRANE_PRIZE:'+id));
  }
  for(const id of retained) assert(!replay.unlocked.includes('CRANE_PRIZE:'+id));

  // A later chapter keeps earlier run ownership but may find another new prize.
  await start(['lyria'],125,2);
  assert.equal(await page.locator('[data-crane-prize-id="lyra"]').count(),0);
  await page.locator('.crane-game-back').click();
  await mapRelics.waitFor();

  // Fully collected adventures fall back to the regular map event, not an empty crane.
  await page.evaluate(()=>window.__craneQA.prepare({unowned:[]}));
  await page.locator('.main-map-screen [data-gamepad-initial-choice][role="button"]').click();
  await page.waitForFunction(()=>window.__craneQA.state().screen!=='MAP');
  assert.notEqual((await state()).screen,'MINI_GAME_CRANE');
  assert.equal(await page.locator('.crane-game-machine').count(),0);

  // Exiting before the first drop also grants no G.
  await start(['noctia'],145);
  const before=(await state()).unlocked;
  await page.locator('.crane-game-back').click();
  await mapRelics.waitFor();
  assert.equal((await state()).player.gold,145);
  assert.deepEqual((await state()).unlocked,before);

  // Catch the newly generated Celis real held sprite and confirm the new text is visible.
  const canCheckNew=existsSync('public/sprites/mini-games/crane-game/prizes/dungeons2-celis.webp');
  assert(canCheckNew || !process.env.CI, 'CI must include new Celis prize art');
  if(canCheckNew) {
    await start(['dungeons2-celis'],145);
    await shoot('dungeons2-celis');
    await result.locator('img[src*="/dungeons2-celis.webp"]').evaluate(el=>el.decode());
    assert.match(await result.innerText(), /セリス.*ブロック\+3/s);
    if(output) await page.screenshot({path:join(output,'celis-win.png')});
    await result.getByRole('button',{name:'受け取って進む',exact:true}).click();
    await mapRelics.waitFor();
    assert.equal((await state()).player.gold,145);
    const blocks=await page.evaluate(()=>[window.__craneQA.battle()[0],window.__craneQA.battle('dungeons2-celis')[0]]);
    assert.equal(blocks[1]-blocks[0],3,'new Celis prize adds actual Block at battle preparation');
  }
  const beforePractice = await state();
  await page.evaluate(()=>window.__craneQA.practice());
  await page.getByRole('button',{name:/^はじめる/}).click();
  await page.locator('.crane-game-machine').waitFor();
  console.log('Practice title start');
  assert.equal((await state()).context,'TITLE');
  const practiceId=await page.locator('[data-crane-prize-id]').first().getAttribute('data-crane-prize-id');
  assert.equal(await page.locator('[data-crane-prize-id]').count(),6);
  assert((await state()).player.relics.some(r=>r.id==='CRANE_PRIZE:'+practiceId));
  await shoot(practiceId,false);
  assert.match(await result.innerText(), /練習プレイ/);
  await result.locator('.crane-relic-result-claim').click();
  await page.waitForFunction(()=>window.__craneQA.state().screen!=='MINI_GAME_CRANE');
  const afterPractice = await state();
  assert.equal(afterPractice.player.gold,beforePractice.player.gold);
  assert.deepEqual(afterPractice.player.relics,beforePractice.player.relics);
  assert.deepEqual(afterPractice.unlocked,beforePractice.unlocked);

  // Load the persisted adventure through the standard continue button.
  console.log('Reloading after practice');
  await page.reload({waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/続きから|つづきから/}).click();
  const resumePicker=page.locator('[class*="z-[1200]"]').filter({has:page.getByText('モード選択',{exact:true})});
  // The current title offers a fresh problem choice on resume; backing out
  // keeps the already-loaded adventure and its saved problem selection.
  await resumePicker.getByRole('button',{name:'戻る',exact:true}).click();
  await resumePicker.waitFor({state:'detached'});
  await mapRelics.waitFor();
  const continued=await state();
  assert.equal(continued.player.gold,beforePractice.player.gold);
  assert.deepEqual(continued.player.relics,beforePractice.player.relics);
  assert.deepEqual(continued.player.relicCounters,beforePractice.player.relicCounters);

  // Display the real saved discoveries through the actual encyclopedia screen.
  await page.evaluate(()=>window.__craneQA.openCompendium());
  await page.getByRole('button',{name:'レリック',exact:true}).click();
  await page.getByRole('button',{name:'クレーン景品',exact:true}).click();
  const archived = page.locator('[data-compendium-relic="CRANE_PRIZE:aster"]');
  await archived.getByText('アステルのぬいぐるみ').click();
  await page.getByRole('heading',{name:'アステルのぬいぐるみ'}).waitFor();
  assert.match(await page.locator('body').innerText(), /エリート戦・ボス戦の開始時、ブロック\+8/);
  assert.equal(await page.locator('[data-compendium-relic="CRANE_PRIZE:rescue-frost"]').count(),0);
  if (output) await page.screenshot({path:join(output,'compendium-detail.png')});
  // Cumulative 1, 2, 10 and 90-prize scenarios: use the same real result view
  // as actual physics attempts above, without waiting through 90 manual captures.
  await start(null);
  for (const count of [1,2,10,90]) {
    for (const win of [true,false]) {
      await page.evaluate(({count,win})=>window.__craneLayoutQA(count,win),{count,win});
      await result.waitFor();
      await page.waitForFunction(({count,win})=>{
        const d=document.querySelector('dialog.crane-relic-result[open]');
        return d?.dataset.outcome===(win?'win':'lose') && d.querySelectorAll('[data-crane-result-prize]').length===count;
      },{count,win});
      for (const [width,height] of [[320,568],[390,844],[568,320],[844,390],[1280,800]]) {
        await page.setViewportSize({width,height});
        const geometry=await result.evaluate((d)=>{
          const content=d.querySelector('.crane-relic-result-content');
          content.scrollTop=0;
          const before=content.getBoundingClientRect();
          const box=d.getBoundingClientRect();
          const header=d.querySelector('.crane-relic-result-header').getBoundingClientRect();
          const info=d.querySelector('.crane-relic-result-replay-info').getBoundingClientRect();
          const buttons=[...d.querySelectorAll('.crane-relic-result-actions button')].map(b=>{
            const r=b.getBoundingClientRect();
            return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,height:r.height};
          });
          const overflow=content.scrollHeight-content.clientHeight;
          content.scrollTop=content.scrollHeight;
          const last=d.querySelector('.crane-relic-result-list li:last-child').getBoundingClientRect();
          const buttonsAfter=[...d.querySelectorAll('.crane-relic-result-actions button')].map(b=>b.getBoundingClientRect().top);
          return {top:box.top,bottom:box.bottom,left:box.left,right:box.right,header:header.top,
            infoBottom:info.bottom,contentHeight:before.height,contentTop:before.top,contentBottom:before.bottom,
            overflow,scrolled:content.scrollTop,lastBottom:last.bottom,buttons,buttonsAfter,
            horizontal:content.scrollWidth-content.clientWidth,dialogScroll:d.scrollHeight-d.clientHeight};
        });
        const label=`${count}/${win?'win':'miss'} ${width}x${height}`;
        assert(geometry.top>=-1 && geometry.bottom<=height+1 && geometry.left>=-1 && geometry.right<=width+1,label+': dialog fits');
        assert(geometry.header>=geometry.top-1 && geometry.contentHeight>0 && geometry.infoBottom<=geometry.bottom+1,label+': header, body and info visible');
        assert(geometry.horizontal<=1 && geometry.dialogScroll<=1,label+': only result content scrolls vertically');
        assert(geometry.buttons.every(b=>b.height>=44 && b.top>=geometry.top && b.bottom<=geometry.bottom+1 && b.left>=geometry.left && b.right<=geometry.right+1),label+': actions remain inside');
        assert.deepEqual(geometry.buttonsAfter,geometry.buttons.map(b=>b.top),label+': footer is fixed while scrolling');
        if(count<90) assert.equal(geometry.buttons.length,2,label+': replay and claim');
        else {
          assert.equal(geometry.buttons.length,1,label+': all prizes secured');
          assert(geometry.overflow>0 && geometry.scrolled>0 && geometry.lastBottom<=geometry.contentBottom+1,label+': last prize reachable');
        }
        if(output && count===90) await page.screenshot({path:join(output,`cumulative-${win?'win':'miss'}-${width}x${height}.png`)});
      }
    }
  }
  console.log('Cumulative 1/2/10/90 result fixtures: both outcomes, five viewports, real scroll and fixed actions.');
  assert.deepEqual(errors,[]);
  console.log('Crane real browser run: 0/89/90 owned, paid win/miss retries, chapter rotation, real new held sprite, reload and Continue, legacy isolation, practice, map relics and encyclopedia, mobile and desktop modal proof.');
} catch(error) {
  if(page){
    if(output) await page.screenshot({path:join(output,'failure.png')}).catch(()=>{});
    console.error('Page errors:',errors, await page.evaluate(()=>({screen:window.__craneQA?.state().screen,attribute:document.documentElement.dataset.translationAuditScreen})).catch(()=>null));
    console.error((await page.locator('body').innerText().catch(()=>'' )).slice(0,2400));
  }
  throw error;
} finally {
  await browser?.close();
  await server.close();
  await rm(cacheDir,{recursive:true,force:true});
}
