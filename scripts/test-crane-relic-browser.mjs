import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { chromium, webkit } from 'playwright';

const output = process.env.CRANE_SHOTS;
const cacheDir = await mkdtemp(join(tmpdir(), 'learning-rogue-crane-vite-'));
const marker = '\n    return (\n        <div key={`app-shell-';
const fixture = `
    (window as any).__craneQA = {
        prepare({unowned, gold=225}) {
            setShowStudentGradeSurvey(false);
            setStudentProfile({grade:'小学5年生',schoolYear:'2026',dailyAssignmentLanguageMode:'JAPANESE'});
            setShowAssignmentLetter(false);
            setCurrentAssignment(null);
            setGameState(prev => ({
               ...prev, screen: GameScreen.MAP, mode: GameMode.MULTIPLICATION,
               act: 1, floor: 0, challengeMode: undefined, isEndless: false, rpgOnline: false,
               currentMapNodeId: null, craneGameContext: undefined, currentEventTitle: undefined,
               map: [{id:'crane-test-event', x:3, y:0, type:NodeType.EVENT, nextNodes:[], completed:false}],
               player: {...prev.player, deck:createDeck(), gold, maxHp:50, currentHp:20, maxEnergy:3,
                   relics:[RELIC_LIBRARY.FIELD_TRIP_BADGE, ...qaCraneRelics.filter(relic=>!unowned.some(id=>relic.id===craneRelicId(id)))],
                   relicCounters:{CRANE_PRIZE_BATTLE_STRENGTH:2, CRANE_PRIZE_BATTLE_BLOCK:3, CRANE_PRIZE_BATTLE_DRAW:1}},
            }));
            let index=0;
            Math.random = () => (17 + index++*83 % 176) / 1000;
        },
        state(){return { screen:gameState.screen, player:gameState.player, map:gameState.map, narrative:gameState.narrativeLog.at(-1), context:gameState.craneGameContext, saved:storageService.loadGame()?.player, unlocked:storageService.getUnlockedRelics() }},
        openCompendium(){setGameState(prev=>({...prev,screen:GameScreen.COMPENDIUM}));},
        practice(){handleMiniGameSelect(GameScreen.MINI_GAME_CRANE);},
        battle(){const p=preparePlayerForBattle(gameState.player,NodeType.BOSS);return [p.block,p.strength,p.currentHp,p.currentEnergy,p.hand.length];},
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
  const start = async (unowned, gold=225) => {
    await page.evaluate((args) => window.__craneQA.prepare(args), { unowned, gold });
    await page.waitForFunction(() => window.__craneQA.state().screen==='MAP', undefined, {timeout:8000});
    console.log('Prepared event path',unowned.join(', '));
    const eventNode = page.locator('.main-map-screen [data-gamepad-initial-choice][role="button"]');
    await eventNode.click();
    await page.locator('.crane-game-machine').waitFor();
    assert.equal((await state()).context, 'EVENT');
    assert.equal((await state()).player.gold, gold, 'first play is free');
  };
  const result = page.locator('dialog.crane-relic-result[open]');
  const controls = page.locator('.crane-game-controls button');
  const aimX = () => page.locator('.crane-game-aim-line').evaluate(el => parseFloat(el.style.left));
  const aim = async (x) => {
    for(let i=0;i<20;i++){
      const current=await aimX();
      if (Math.abs(current-x)<4) return;
      await controls.nth(current>x?0:1).click();
    }
    assert.fail('could not aim at '+x);
  };
  const shoot = async (id, expectHeld = true) => {
    const target = page.locator(`.crane-game-prize[style*="${id}.webp"]`);
    const x = await target.evaluate(el=>parseFloat(el.style.left));
    await aim(x);
    await page.evaluate(()=>{Math.random = () => .99;});
    await controls.nth(2).click();
    if (expectHeld) await page.locator(`.crane-game-held-prize[style*="${id}-held.webp"]`).waitFor();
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
  await start(['aster']);
  await shoot('aster');
  await result.locator('img[src*="/aster.webp"]').evaluate(el=>el.decode());
  await checkModal('win', true);
  assert.match(await result.innerText(),/アステル.*ぬいぐるみ/s);
  assert.match(await result.innerText(),/エリート戦・ボス戦.*ブロック\+8/);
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
  await result.getByRole('button',{name:'マップへ戻る',exact:true}).click();
  await mapRelics.waitFor();
  assert.equal((await state()).player.gold,177,'failure grants no G');
  assert.equal((await state()).unlocked.includes('CRANE_PRIZE:lyra'),false);

  // An earlier physical win survives an interrupted paid replay; the fee is not reimbursed.
  await start(['lyra','lyria'],225);
  await shoot('lyra');
  await result.getByRole('button',{name:/リプレイ/}).click();
  await result.waitFor({state:'detached'});
  assert.equal((await state()).player.gold,125);
  await page.locator('.crane-game-back').click();
  await mapRelics.waitFor();
  const replay = await state();
  assert.equal(replay.player.gold,125);
  assert.equal(replay.player.relics.filter(r=>r.id==='CRANE_PRIZE:lyra').length,1);
  assert(replay.unlocked.includes('CRANE_PRIZE:lyra'));
  assert(!replay.unlocked.includes('CRANE_PRIZE:lyria'));

  // Exiting before the first drop also grants no G.
  await start(['noctia'],145);
  const before=(await state()).unlocked;
  await page.locator('.crane-game-back').click();
  await mapRelics.waitFor();
  assert.equal((await state()).player.gold,145);
  assert.deepEqual((await state()).unlocked,before);

  // Display the real saved discoveries through the actual encyclopedia screen.
  await page.evaluate(()=>window.__craneQA.openCompendium());
  await page.getByRole('button',{name:'レリック',exact:true}).click();
  await page.getByRole('button',{name:'クレーン景品',exact:true}).click();
  const archived = page.locator('[data-compendium-relic="CRANE_PRIZE:aster"]');
  await archived.getByText('アステルのぬいぐるみ').click();
  await page.getByRole('heading',{name:'アステルのぬいぐるみ'}).waitFor();
  assert.match(await page.locator('body').innerText(), /エリート戦・ボス戦の開始時、ブロック\+8/);
  assert.equal(await page.locator('[data-compendium-relic="CRANE_PRIZE:lyria"]').count(),0);
  if (output) await page.screenshot({path:join(output,'compendium-detail.png')});
  assert.deepEqual(errors,[]);
  console.log('Crane real browser run: map event, physical held image, win/miss ×5 viewport sizes, no G, paid replay and Back, save, owned relics and title encyclopedia all passed.');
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
