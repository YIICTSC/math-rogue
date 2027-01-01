import {resumeLegacyFrontierFixture} from './frontier-legacy-save-fixture.mjs';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const out = await mkdtemp(tmpdir() + '/school-playtest-');
const fixture = `.school-qa-fixture-${process.pid}.tsx`;
await writeFile(
  fixture,
  `
  import React from 'react';
  import { createRoot } from 'react-dom/client';
  import MiniGameSelectScreen from './src/components/MiniGameSelectScreen';
  import MiniGameRouter from './src/components/MiniGameRouter';
  import { GameMode } from './src/types';
  import { audioService } from './src/services/audioService';
  import { saveAdventure, loadAdventures } from './src/mini-games/school-trpg/adventure/save';
  import './src/styles.css';
  window.frontierSaveFixture = (slot, revision) => ({
    result: saveAdventure(slot, revision),
    restored: loadAdventures()[0],
  });
  audioService.playBGM = async () => {};
  window.frontierBattleSounds = [];
  for (const name of ['playAttackEffectSound', 'playStatusEffectSound']) {
    const play = audioService[name].bind(audioService);
    audioService[name] = (sound, ...args) => {
      window.frontierBattleSounds.push(sound);
      return play(sound, ...args);
    };
  }
  const languageMode = new URLSearchParams(location.search).get('jp') ? 'JAPANESE' : 'ENGLISH';
  function Menu() {
    const [screen, select] = React.useState(null);
    return screen ? <MiniGameRouter screen={screen} problemMode={GameMode.ADDITION}
      onBack={() => select(null)} languageMode={languageMode} /> :
      <MiniGameSelectScreen onSelect={select} onBack={() => {}}
        totalMathCorrect={0} mainClearCount={6} isDebug={false} languageMode={languageMode} />;
  }
  createRoot(document.getElementById('root'), { onCaughtError: (error) => console.error('CAUGHT', error.stack) }).render(<Menu />);
`,
);
const vite = await createServer({
  cacheDir: out + '/vite',
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: { ignored: () => true } },
  logLevel: 'error',
  optimizeDeps: {
    noDiscovery: true,
    include: [
      'react',
      'react-dom/client',
      'react/jsx-runtime',
      'lucide-react',
      'katex',
      '@capacitor/core',
    ],
  },
  plugins: [
    {
      name: 'school-adventure-playtest',
      configureServer(server) {
        server.middlewares.use('/school-qa', async (req, res) => {
          res.setHeader('Content-Type', 'text/html');
          res.end(
            await server.transformIndexHtml(
              req.url,
              `<html><head><meta name="viewport" content="width=device-width,initial-scale=1"/><link rel="icon" href="data:,"/></head><body style="margin:0"><div id="root" style="height:100dvh;position:relative;overflow:hidden"></div><script type="module" src="/${fixture}"></script></body></html>`,
            ),
          );
        });
      },
    },
  ],
});
let browser;
try {
  await vite.listen();
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || '/usr/bin/chromium',
    args: ['--no-sandbox'],
  });
  const url = 'http://127.0.0.1:' + vite.httpServer.address().port + '/school-qa';
  const view = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  view.setDefaultTimeout(45000);
  const errors = [];
  view.on('console', (message) => {
    if (message.type() === 'error') console.error(message.text().slice(0, 1800));
  });
  view.on('pageerror', (error) => {
    errors.push(error.message);
    console.error('PAGE ERROR', error.message);
  });
  view.on('response', (response) => {
    if (response.status() >= 400) console.error('HTTP', response.status(), response.url());
    if (response.url().includes('/school-adventure/') && response.status() >= 400)
      errors.push(response.status() + ' ' + response.url());
  });
  const click = (name) => view.getByRole('button', { name, exact: true }).click();
  const snap = (name) => view.screenshot({ path: out + '/' + name + '.png' });
  const slot = () =>
    view.evaluate(
      () => JSON.parse(localStorage.getItem('learning_rogue_school_trpg_adventure_v1')).slots[0],
    );
  async function open() {
    const card = view.getByRole('button', { name: 'Learning Rogue Frontier', exact: true });
    await card.waitFor();
    await card.click();
    await view.getByRole('heading', { name: 'Learning Rogue Frontier', exact: true }).waitFor();
    assert.equal(await view.locator('.illustrated-mini-entry').count(), 0, 'The game opens directly on the Frontier title');
  }
  async function checkViewport() {
    const overflows = await view.evaluate(() => {
      const root = document.querySelector('.sa-app'),
        main = root?.querySelector('.sa-main');
      return Boolean(
        !root ||
          root.scrollWidth > innerWidth + 1 ||
          (main && main.scrollWidth > main.clientWidth + 1),
      );
    });
    assert(!overflows, 'main play controls must not cause horizontal overflow');
  }
  async function checkOnScreen(locator, label) {
    assert(await locator.count(), label + ' is rendered');
    const hidden = await locator.evaluateAll((elements) => elements
      .map((element) => ({ label: element.getAttribute('aria-label') || element.textContent.trim(), box: element.getBoundingClientRect() }))
      .filter(({ box }) => box.left < -1 || box.top < -1 || box.right > innerWidth + 1 || box.bottom > innerHeight + 1 || !box.width || !box.height)
      .map((element) => element.label));
    assert.deepEqual(hidden, [], label + ' must be on screen without scrolling');
  }
  const smallScreens = [{ width: 320, height: 568 }, { width: 568, height: 320 }];
  async function openExploreOptions() {
    if (!await view.getByRole('dialog').count()) await click('Explore options');
  }
  async function closePanel() {
    if (await view.getByRole('dialog').count()) await click('Close');
  }
  await view.addInitScript(() => {
    crypto.randomUUID = () => '8feb957a-c6f6-4b4b-87f2-1c47b85a7941';
  });
  await view.goto(url);
  await open();
  for (const viewport of smallScreens) {
    await view.setViewportSize(viewport);
    await view.waitForFunction(() => {
      const image = document.querySelector('.sa-frontier-art img');
      const expected = innerWidth > innerHeight ? 'wide' : 'portrait';
      return image?.naturalWidth > 0 && image.currentSrc.includes('frontier-title-' + expected);
    });
    await checkOnScreen(view.locator('.sa-frontier-title button'), 'Frontier title');
    await snap('frontier-title-' + viewport.width);
  }
  await view.setViewportSize({ width: 390, height: 844 });
  await snap('title-phone');
  await click('New character');
  const portraits = view.getByRole('group', { name: 'Character portraits' }).getByRole('button');
  await portraits.first().waitFor();
  assert.equal(await portraits.count(), 10);
  await click('Men');
  await view.getByRole('button', { name: 'Man portrait 1', exact: true }).waitFor();
  assert.equal(await portraits.count(), 10);
  await click('Next portraits');
  await click('Man portrait 20');
  for (const viewport of smallScreens) {
    await view.setViewportSize(viewport);
    await checkOnScreen(view.getByRole('button', { name: 'Begin the adventure' }), 'Create action');
    await checkOnScreen(portraits, 'Portrait choices');
  }
  await view.setViewportSize({ width: 390, height: 844 });
  await view.getByLabel('Name', { exact: true }).fill('Aoi of Bellwick');
  await click('Background');
  await click('Lantern Envoy');
  await click('Attributes');
  await click('Might −');
  await click('Presence ＋');
  await snap('creator-phone');
  await view.setViewportSize({ width: 1300, height: 850 });
  await view.locator('.sa-app').evaluate((element) => (element.scrollTop = 0));
  await snap('creator-desktop');
  await click('Journey rules');
  await view.getByRole('radio', { name: /^Return to town/ }).check();
  await click('Begin the adventure');
  await resumeLegacyFrontierFixture(view);
  const model = await vite.ssrLoadModule('/src/mini-games/school-trpg/adventure/world.ts');
  const systems = await vite.ssrLoadModule('/src/mini-games/school-trpg/adventure/ruinSystems.ts');
  async function walkInRuin(floor, destination) {
    if (await view.getByRole('button', { name: 'First person', exact: true }).isVisible()) await click('First person');
    const saved = await slot(),current=saved.delve;
    const cleared=saved.floors[model.floorKey(saved.location,current.floor)].cleared;
    const came = new Map([[current.cell, null]]);
    const queue = [current.cell];
    for (const cell of queue) {
      for (let direction = 0; direction < 4; direction++) {
        const next = model.neighbor(cell, direction);
        if (!floor.open.has(next) || came.has(next) || (next!==destination&&['pack','guardian'].includes(floor.features[next])&&!cleared.includes(next))) continue;
        came.set(next, { cell, direction });
        queue.push(next);
      }
    }
    assert(came.has(destination), 'Destination exists in the native ruin layout');
    const directions = [];
    for (let cell = destination; cell !== current.cell;) {
      const path = came.get(cell);
      directions.unshift(path.direction);
      cell = path.cell;
    }
    for (const direction of directions) {
      const state = await slot();
      const { cell, light, floor: depth } = state.delve;
      const record = state.floors[model.floorKey(state.location, depth)];
      if (light < 5 && state.goods.lantern) await view.getByRole('button', { name: /^Lamp oil ×/ }).click();
      if (!record.cleared.includes(cell)) {
        if (floor.features[cell] === 'runes') {
          const inspect = view.getByRole('button', { name: 'Inspect', exact: true });
          if (!record.inspected.includes(cell)) {
            if (!await inspect.isVisible()) await openExploreOptions();
            await inspect.click();
          }
          await openExploreOptions();
          await click(['Moon', 'Star', 'Flame'][floor.answer]);
          await closePanel();
        } else if (floor.features[cell] === 'trap') {
          await openExploreOptions();
          await click('Disarm mechanism');
          await closePanel();
        }
      }
      while ((await slot()).delve.direction !== direction) await click('Turn right');
      await click('Step forward');
    }
    assert.equal((await slot()).delve.cell, destination);
  }
  const startTown = await slot();
  await view.getByRole('heading', { name: model.townAt(startTown.location).name[1] }).waitFor();
  assert.match(startTown.location.world, /^road-/);
  assert.equal(startTown.character.deathRule, 'return-town');
  assert.equal((await slot()).character.portrait, 'm20');
  assert.equal((await slot()).character.stats.presence, 4);
  await click('Abilities and techniques');
  const abilities = view.getByRole('dialog', { name: 'Abilities and techniques' });
  await abilities.getByRole('rowheader', { name: 'Presence' }).waitFor();
  await abilities.getByRole('button', { name: 'Learn techniques' }).tap();
  const riposte = abilities.locator('[data-technique-entry="riposte"]');
  assert.equal(await riposte.getAttribute('data-learned'), 'false');
  assert.match(await riposte.textContent(), /Battle victories 0\/2/);
  assert.equal(await abilities.locator('.sa-mastery > div').count(), 7);
  await closePanel();
  await view.locator('[data-city-at-gate]').waitFor();assert.equal(await view.locator('.sa-town-hub').count(),0);await snap('town-entrance-desktop');
  await click('Town activities');
  await snap('town-desktop');
  for (const viewport of smallScreens) {
    await view.setViewportSize(viewport);
    await checkOnScreen(view.locator('.sa-town-hub-actions button'), 'Town activities');
    await checkOnScreen(view.locator('.sa-town-utility button'), 'Hydration and life guide');
    await checkViewport();
    await snap('frontier-town-' + viewport.width);
    await click('Site guide');
    const siteGuide=view.getByRole('dialog',{name:'Site guide'});
    await siteGuide.waitFor();
    assert.equal(await siteGuide.locator('[data-town-route]').count(),3);
    await checkOnScreen(siteGuide.locator('[data-town-route], header button'), 'Town site guide');
    await snap('frontier-town-site-guide-' + viewport.width);
    if(viewport.width===320)await siteGuide.getByRole('button',{name:'Close',exact:true}).click();
    else await view.keyboard.press('Escape');
    await siteGuide.waitFor({state:'hidden'});
    await checkOnScreen(view.locator('.sa-town-hub-actions button'), 'Town activities after closing the guide');
  }
  await view.setViewportSize({ width: 1300, height: 850 });
  for(const destination of ['well','ruins','landmark']){
    await click('Site guide');
    await view.getByRole('dialog',{name:'Site guide'}).locator('[data-town-route="'+destination+'"]').click();
    await view.locator('[data-city-guide]').waitFor();
    assert.equal(await view.locator('[data-city-guide]').inputValue(),destination,'guide selects the actual city destination');
    await click('Town activities');
    await view.locator('.sa-town-hub-actions').waitFor();
  }
  await click('Commissions');
  await view.getByRole('dialog').waitFor();
  await closePanel();
  await click('How to live in the Frontier');
  const living = view.getByRole('dialog', { name: 'How to live in the Frontier' });
  await living.getByRole('heading', { name: 'Water and travel' }).waitFor();
  await living.getByRole('heading', { name: 'Meals and rest' }).waitFor();
  await living.getByText('After 24 hours', { exact: false }).waitFor();
  await closePanel();

  assert.equal(await view.getByRole('button', {name:/^Declare(?: an action)?$/}).count(),0);
  assert.equal(await view.locator('#sa-declare-title').count(),0);
  const beforeTownWork=await slot();
  await click('Town life');
  await view.getByRole('button', { name: /^Work a shift/ }).click();
  await view.getByRole('button', { name: /^Review a lesson/ }).click();
  const challenge = view.locator('[data-adventure-problem] .main-challenge-screen');
  await challenge.locator('.basic-challenge-question h3').waitFor();
  const lessonBoard = challenge.locator('[data-gamepad-initial-scope^="unit-board-"]');
  if (await lessonBoard.isVisible()) await lessonBoard.locator('button[data-gamepad-back]').first().click();
  const prompt = await challenge.locator('.basic-challenge-question h3').innerText();
  const sum = prompt.match(/(\d+)\s*[+＋]\s*(\d+)/u);
  assert(sum, prompt);
  assert.equal(await challenge.getByRole('button', { name: 'Listen' }).count(), 0);
  const progress = () => view.evaluate(async () => {
    const { storageService } = await import('/src/services/storageService.ts');
    return storageService.getModeCorrectCounts().ADDITION ?? 0;
  });
  const learnedBefore = await progress();
  await challenge.locator('.basic-challenge-options').getByRole('button', { name: String(Number(sum[1])+Number(sum[2])), exact: true }).click();
  await challenge.waitFor({ state: 'hidden' });
  assert.equal(await progress(), learnedBefore + 1, 'Frontier records one shared unit answer');
  assert((await slot()).inspiration > 0);
  await view.getByRole('button', { name: /^Work a shift/ }).click();
  await view.getByRole('button', { name: /^Work a shift/ }).click();
  assert((await slot()).gold>beforeTownWork.gold, 'Concrete town jobs still pay wages');
  await click('Home');
  await view.getByRole('button', { name: /^Buy a house/ }).click();
  await click('Market');
  await view
    .getByRole('button', { name: /^Buy.* G$/ })
    .first()
    .waitFor();
  const seed = view.locator('.sa-market > div').filter({ hasText: 'Seeds' });
  await seed.getByRole('button', { name: /^Buy/ }).click();
  await click('Home');
  await view.getByRole('button', { name: /^Plant seeds/ }).click();
  for (let i = 0; i < 3; i++) await click('Wait eight hours');
  await click('Harvest');
  assert.equal((await slot()).counters.harvests, 1);
  assert((await slot()).time - (await slot()).lastMealAt >= 24, 'Waiting creates hunger');
  await click('Meals');
  await view.getByRole('button', { name: /^Get a hot meal/ }).click();
  const fed = await slot();
  assert(fed.time - fed.lastMealAt < 24);
  const innkeeper = model.residentsAt(fed.location).find((person) => person.role === 'host');
  await click('Home');
  for (let i = 0; i < 5 && !model.residentPresent(innkeeper, (await slot()).time); i++)
    await view.getByRole('button', { name: /^Rest on a bench/ }).click();
  await click('People');
  await click('Residents');
  await view.locator('.sa-npc-head .sa-resident-portrait').waitFor();
  await click('View abilities');
  await view.getByRole('dialog', { name: 'Resident abilities' }).getByText('Base attack', { exact: true }).waitFor();
  await closePanel();
  await click('Talk');
  await view.getByRole('button', { name: /^Give a gift/ }).click();
  await view.getByRole('button', { name: /^Invite to travel/ }).click();
  assert.equal((await slot()).followers.length, 1);
  await click('Map');
  await click('Atlas');
  for (const viewport of smallScreens) {
    await view.setViewportSize(viewport);
    await checkOnScreen(view.locator('.sa-map-tile'), 'Full world map');
    await checkOnScreen(view.locator('.sa-travel-actions button'), 'Map actions');
    await snap('frontier-map-' + viewport.width);
  }
  await view.setViewportSize({ width: 1300, height: 850 });
  await click('Roads and notes');
  await view.getByRole('button', { name: /^East · / }).click();
  await view.locator('[data-city-field],[data-trail]').first().waitFor();
  if(await view.locator('[data-trail]').isVisible())await view.locator('[data-leave-trail]').click();
  await view.locator('[data-city-at-gate="1"]').waitFor();await click('Map');
  await click('Cross into another realm');
  await view.getByLabel('World code', { exact: true }).fill('moon-tide');
  await click('Cross');
  assert.equal((await slot()).location.world, 'moon-tide');
  await view.locator('[data-city-at-gate="0"]').waitFor();await click('Map');await click('Cross into another realm');
  await view.getByRole('button', { name: /^Return to your home base/ }).click();
  assert.deepEqual((await slot()).location, startTown.location);
  await view.locator('[data-city-at-gate="0"]').waitFor();
  await click('Journal');
  await view.getByLabel('Personal goal').fill('Open a village kitchen');
  await click('Add goal');
  await click('Mark complete');
  assert.equal((await slot()).goals[0].complete, true);

  await click('Explore');await click('Town activities');
  await view.getByRole('button', { name: /^Enter the ruins/ }).click();
  await view.locator('.sa-delve-head h1').waitFor();
  // The quarter-view dungeon is now the default; prove it before opting into
  // the retained directional corridor, which the later legacy path exercises.
  await view.getByRole('img', { name: 'Survey route' }).waitFor();
  await checkOnScreen(view.locator('.sa-delve-movement button'), 'Default quarter-view movement');
  await view.getByRole('button', { name: 'Move east', exact: true }).waitFor();
  await snap('dungeon-quarter-default');
  await click('First person');
  await view.locator('.sa-corridor-plane[data-surface=wall]').first().waitFor();
  for (const kind of ['floor', 'wall', 'ceiling']) {
    const face = view.locator('.sa-corridor-plane[data-surface=' + kind + ']').first();
    assert(await face.evaluate((el) => getComputedStyle(el).backgroundImage.includes('-atlas.png')));
  }
  assert.equal(await view.locator('.sa-dungeon-art').count(), 0);
  await view.setViewportSize({ width: 390, height: 844 });
  await checkViewport();
  for (const viewport of [...smallScreens, { width: 844, height: 390 }]) {
    await view.setViewportSize(viewport);
    const dpad = view.locator('.sa-delve-movement');
    const actions = view.locator('.sa-delve-actions');
    await checkOnScreen(dpad.locator('button'), 'Exploration D-pad');
    await checkOnScreen(actions.locator('button'), 'Exploration actions');
    const [left, right, feed] = await Promise.all([dpad.boundingBox(), actions.boundingBox(), view.locator('.sa-feed').boundingBox()]);
    assert(left.x + left.width <= right.x + 2, 'Movement is in the bottom-left and actions are in the bottom-right');
    assert(Math.abs(left.y + left.height - (right.y + right.height)) < 12);
    assert(left.y + left.height <= feed.y + 1 && right.y + right.height <= feed.y + 1);
    await snap('frontier-dungeon-' + viewport.width);
  }
  await view.setViewportSize({ width: 390, height: 844 });
  await click('Automap');
  await view.getByRole('dialog').getByRole('img', { name: /^Mapped tiles/ }).waitFor();
  const savedDir = (await slot()).delve.direction;
  await view.keyboard.press('ArrowRight');
  assert.equal((await slot()).delve.direction, savedDir, 'An open map blocks movement shortcuts');
  await closePanel();
  await view.getByRole('button', { name: 'Turn right', exact: true }).tap();
  assert.equal((await slot()).delve.direction, (savedDir + 1) % 4);
  await click('Supplies and powers');
  await view.getByRole('dialog').getByText('Flasks and liquids', { exact: false }).waitFor();
  await closePanel();
  await click('Adventure log');
  await view.getByRole('dialog').waitFor();
  await closePanel();
  await snap('dungeon-phone');
  const initial = await slot();
  const stairUp = view.locator('.sa-scene-encounter[data-encounter-art*="stairs-up-"]');
  await stairUp.evaluate((image) => image.decode());
  const floor = model.generateFloor(initial.location, 1,initial.floors[model.floorKey(initial.location,1)]?.layoutVersion);
  const reachablePack = (floor, state) => {
    const cleared=state.floors[model.floorKey(state.location,state.delve.floor)].cleared,queue=[state.delve.cell],seen=new Set(queue);
    for(const cell of queue){if(floor.features[cell]==='pack'&&!cleared.includes(cell))return cell;for(let d=0;d<4;d++){const next=model.neighbor(cell,d);if(!floor.open.has(next)||seen.has(next)||floor.features[next]==='guardian'&&!cleared.includes(next))continue;queue.push(next);seen.add(next);}}
  };
  const target = reachablePack(floor,initial);assert(Number.isInteger(target));
  await walkInRuin(floor,target);
  await click('Confront');
  const tutorial = view.getByRole('dialog', { name: 'Your first Frontier battle' });
  await tutorial.waitFor();
  const firstTurn = (await slot()).delve.encounter.turn;
  await view.waitForTimeout(925);
  assert.equal((await slot()).delve.encounter.turn, firstTurn, 'The first battle waits for the tutorial');
  await tutorial.getByRole('button', { name: 'Continue to battle' }).tap();
  await view.getByRole('group', { name: 'Combat targets' }).waitFor();
  await click('Pause');
  const autoBoard = view.locator('[data-quarter-combat=automatic]');
  await autoBoard.waitFor();
  const allyPortrait = view.locator('[data-quarter-combat=automatic] [data-tactical-ally], .sa-battle-allies button').first();
  await allyPortrait.tap();
  await abilities.getByText('Attack range', { exact: true }).waitFor();
  await closePanel();
  const pausedTurn = (await slot()).delve.encounter.turn;
  await view.waitForTimeout(1000);
  assert.equal((await slot()).delve.encounter.turn, pausedTurn);
  await click('Battle options');
  assert.equal(await view.locator('.sa-combat-party article').count(), 2);
  assert.equal(await view.getByRole('dialog').getByRole('button',{name:/^Declare(?: an action)?$/}).count(),0);
  await view.locator('[data-encounter-bypass]').getByText('Slip past the foe',{exact:true}).waitFor();
  await click('Combat tutorial');
  await tutorial.waitFor();
  await closePanel();
  await click('Combat techniques');
  const techniques = view.getByRole('dialog', { name: 'Combat techniques' });
  await techniques.getByRole('heading', { name: 'Star-ash pulse' }).waitFor();
  await techniques.getByRole('heading', { name: 'Disarming question' }).waitFor();
  await snap('battle-phone');
  await closePanel();
  for (const viewport of [
    { width: 844, height: 390 },
    { width: 568, height: 320 },
  ]) {
    await view.setViewportSize(viewport);
    await view.locator('.sa-main').evaluate((element) => {
      element.scrollTop = 0;
    });
    await checkViewport();
    await checkOnScreen(view.locator('.sa-delve-quick button'), 'Automatic battle actions');
    await click('Battle options');
    await checkOnScreen(view.getByRole('button', { name: 'Try to retreat', exact: true }), 'Retreat');
    await closePanel();
    await view.locator('.sa-scene-line').scrollIntoViewIfNeeded();
    const round = await view.locator('.sa-scene-line').boundingBox();
    const enemy = await autoBoard.locator('[data-foe]').first().boundingBox();
    const portrait = await autoBoard.locator('[data-foe] img').first().boundingBox();
    await snap('battle-landscape-' + viewport.width);
    assert(round.y + round.height <= enemy.y, 'Turn and combo stay above the combat targets');
    assert(portrait && portrait.height >= 20, 'The portrait stays visible alongside the companion strip');
  }
  await click('Resume combat');
  await view.waitForFunction(() =>
    window.frontierBattleSounds.some((cue) => ['slash', 'flash', 'projectile', 'lightning', 'wind', 'impact'].includes(cue)),
  );
  await view.getByRole('group', { name: 'Combat targets' }).waitFor({ state: 'detached', timeout: 25000 });
  assert((await slot()).counters.combats >= 1);
  await click('Return to town');
  await click('Title');
  await view.reload();
  await open();
  for (const viewport of smallScreens) {
    await view.setViewportSize(viewport);
    await snap('frontier-saved-title-' + viewport.width);
    const back = await view.locator('.sa-frontier-back').boundingBox();
    const quality = await view.locator('.sa-frontier-quality').boundingBox();
    assert(back.x + back.width <= quality.x, 'Title navigation and quality settings must not overlap');
    await checkOnScreen(view.locator('.sa-frontier-quality select'), 'Graphics quality control');
    await checkOnScreen(view.locator('.sa-frontier-title button'), 'Saved-game title actions');
  }
  await click(/^Adventure saves/);
  await view.getByRole('dialog').getByRole('button', { name: /^Aoi of Bellwick/ }).waitFor();
  await closePanel();
  await click(/^Continue/);
  assert.equal((await slot()).character.name, 'Aoi of Bellwick');
  assert.equal((await slot()).counters.harvests, 1);

  await view.setViewportSize({ width: 390, height: 844 });
  await click('Town activities');await view.locator('.sa-town-expedition').click();
  const cards = view.getByRole('group', { name: 'Local expeditions' }).getByRole('button');
  assert.equal(await cards.count(), 4);
  await view.waitForFunction(() => [...document.querySelectorAll('.sa-expedition-card img')].every((image) => image.complete && image.naturalWidth > 0));
  await checkViewport();
  await snap('expeditions-phone');
  await view.setViewportSize({ width: 844, height: 390 });
  await checkViewport();
  await snap('expeditions-landscape');
  await click(/^The silent graduation bell/);
  await click('Accept expedition');
  const roadClue = (await slot()).journey.expedition;
  async function expeditionTravel(destination) {
    const origin = (await slot()).location;
    const direction = Array.from({length: 4}, (_, i) => i).find(i => {
      const next = model.atOffset(origin, i);
      return next.x === destination.x && next.y === destination.y && next.world === destination.world;
    });
    assert(Number.isInteger(direction), 'The expedition destination is a neighbouring town');
    await click('Find it on the map');
    await view.getByRole('button', { name: /^Travel here/ }).or(view.locator('button[data-follow-pin]')).click();
    await view.locator('[data-city-field],[data-trail]').first().waitFor();
    if (await view.locator('[data-trail]').isVisible()) await view.locator('[data-leave-trail]').click();
    await view.locator('[data-city-at-gate="' + direction + '"]').waitFor();
    assert.deepEqual((await slot()).location, destination);
  }
  await expeditionTravel(roadClue.station);
  await click('Journal');
  await click(/^Investigate the clue/);
  await expeditionTravel(roadClue.source);
  const returning = await slot();
  await click('Town life');
  await click('Market');
  if (!returning.goods.grain) {
    await view.locator('.sa-market > div').filter({ hasText: 'Grain' }).getByRole('button', { name: /^Buy/ }).click();
  }
  if (!returning.goods.meat) {
    await view.locator('.sa-market > div').filter({ hasText: 'Beast meat' }).getByRole('button', { name: /^Buy/ }).click();
  }
  await click('Meals');
  await view.locator('.sa-kitchen summary').click();
  const dish = view.locator('.sa-dish').filter({ hasText: 'Bellkeeper’s bento' });
  await dish.getByRole('button', { name: /^Cook/ }).click();
  await dish.getByRole('button', { name: 'Eat', exact: true }).click();
  assert.equal((await slot()).journey.meal.id, 'bell-bento');
  await click('Journal');
  await click('Report expedition');
  await click('Collections');
  const relic = view.locator('.sa-collection-card').filter({ hasText: 'Vellum medallion' });
  await relic.getByRole('button', { name: 'Unequip', exact: true }).click();
  assert.equal((await slot()).journey.relic, null);
  await relic.getByRole('button', { name: 'Equip', exact: true }).click();
  assert.equal((await slot()).journey.relic, 'academy');
  await view.setViewportSize({ width: 320, height: 568 });
  await checkViewport();
  await snap('collection-small');
  await click('People');
  await click('Party and formation');
  await view.getByLabel('Combat formation').selectOption('envoy');
  assert.equal((await slot()).journey.formation, 'envoy');
  await click('Title');
  await view.reload();
  await open();
  await click(/^Continue/);
  assert.equal((await slot()).journey.expeditions['academy-clocktower'].clears, 1);
  assert.equal((await slot()).journey.relic, 'academy');
  assert.deepEqual((await slot()).journey.tasted, ['bell-bento']);

  await view.setViewportSize({ width: 390, height: 844 });
  await click('Town life');
  await click('Market');
  const oil = view.locator('.sa-market > div').filter({ hasText: 'Lamp oil' });
  if ((await slot()).goods.lantern < 2) await oil.getByRole('button', { name: /^Buy/ }).click();
  await click('Explore');await click('Town activities');
  await click(/^Enter the ruins/);
  const survey = await slot();
  const site = model.addressKey(survey.location);
  const levelKey = model.floorKey(survey.location, 1);
  const native = model.generateFloor(survey.location, 1,survey.floors[model.floorKey(survey.location,1)]?.layoutVersion);
  const fixture = systems.ruinLayout(survey.location, 1,native);
  await walkInRuin(native, fixture.inscription);
  await click('Examine inscription');
  await click(/^Read inscription/);
  await closePanel();
  assert.equal((await slot()).fieldwork.histories[site].chapters, 1);
  await walkInRuin(native, fixture.device);
  await click('Examine mechanism');
  await click('Inspect connections');
  await click('Use local history');
  assert.equal((await slot()).fieldwork.circuits[levelKey].mode, 'channel');
  assert.equal(await view.locator('.sa-maze [data-fixture="shortcut"]').count(), Number(fixture.shortcut >= 0));
  await checkViewport();
  await snap('mechanism-phone');
  await view.setViewportSize({ width: 844, height: 390 });
  await checkViewport();
  await click('Silence the bells');
  await click(/^Change setting/);
  assert.equal((await slot()).fieldwork.circuits[levelKey].mode, 'isolate');
  assert.equal(await view.locator('.sa-maze [data-fixture="shortcut"]').count(), 0);
  await closePanel();
  await click('Return to town');
  await click('Journal');
  await click('Survey');
  assert.equal(await view.locator('.sa-faction-card').count(), 6);
  await view.getByText('The first bell warned of floods long before it announced classes.', { exact: true }).first().waitFor();
  await checkViewport();
  await snap('survey-landscape');

  await view.setViewportSize({ width: 390, height: 844 });
  await click('Explore');await click('Town activities');
  await click(/^Explore historic sites/);
  await view.waitForFunction(() => {
    const image = document.querySelector('.sa-site-photo');
    return image?.complete && image.naturalWidth > 0;
  });
  await click(/^Visit historic site/);
  await click('Read travel book');
  assert.equal((await slot()).frontier.sites[site].read, true);
  await click('Use the book or local goodwill');
  assert.equal((await slot()).frontier.sites[site].resolved, true);
  await click('Donate to the archive');
  assert.equal((await slot()).frontier.sites[site].donated, true);
  await click('Map');
  await click('Roads and notes');
  assert(await view.getByLabel('Historic site leads').locator('option').count() >= 2);
  await closePanel();
  await checkViewport();
  await click('Town life');
  await click('Market');
  for (const [id, name] of [['grain', 'Grain'], ['herb', 'Herbs']]) {
    if (!(await slot()).goods[id]) await view.locator('.sa-market > div').filter({ hasText: name }).first().getByRole('button', { name: /^Buy/ }).click();
  }
  await click('Journal');
  await click('Field guide');
  await click('Camp and rules');
  await view.getByLabel('Manual tactical combat').check();
  assert.equal((await slot()).frontier.rules.tactical, true);
  await view.getByText('Cook a combination meal', { exact: true }).click();
  await view.getByLabel('Main ingredient').selectOption('grain');
  await view.getByLabel('Seasoning').selectOption('herb');
  await click('Cook your blend');
  assert.equal((await slot()).frontier.recipe.base, 'grain');
  await snap('field-guide-phone');
  await view.getByLabel('Thirst and terrain effects').check();
  await click('Town life');
  await click('Home');
  await click('Wait eight hours');
  await click('Wait eight hours');
  await click('Explore');await click('Town activities');
  const beforeWellGuide=await slot();
  await click('Hydration');
  const cityGuide=view.locator('[data-city-guide]');
  await cityGuide.waitFor();
  assert.equal(await cityGuide.inputValue(),'well','hydration guides the player to the physical well');
  assert.equal(await view.locator('[data-city-well-drink]').count(),0,'a remote guide cannot drink water');
  const cityModel=await vite.ssrLoadModule('/src/mini-games/school-trpg/adventure/cityLayout.ts');
  const [cityX,cityY]=(await view.locator('[data-city-position]').getAttribute('data-city-position')).split(',').map(Number);
  const wellPath=cityModel.cityRoute(cityModel.cityLayout(beforeWellGuide.location),{x:cityX,y:cityY},cityModel.CITY_UTILITIES.well.door);
  assert(wellPath.length>0,'physical well is reachable');
  for(let i=1;i<wellPath.length;i++){
    const from=wellPath[i-1],to=wellPath[i],direction=to.y<from.y?0:to.x>from.x?1:to.y>from.y?2:3;
    await view.locator('[data-city-step="'+direction+'"]').click();
    await view.locator('[data-city-position="'+to.x+','+to.y+'"]').waitFor();
  }
  assert.deepEqual(await slot(),beforeWellGuide,'guidance and walking do not change time, gold, or hydration');
  await view.locator('[data-city-utility-open="well"]').click();
  const hydration = view.getByRole('dialog', { name: cityModel.CITY_UTILITIES.well.title[1] });
  await hydration.getByText(/Dehydrated|Thirsty/).waitFor();
  const beforeWater = await slot();
  assert(await hydration.getByRole('button', { name: /^Drink from the well/ }).isEnabled());
  await click(/^Drink from the well/);
  assert.equal((await slot()).frontier.hydration, beforeWater.time);
  assert.equal((await slot()).gold, beforeWater.gold);
  await hydration.getByText('Hydrated', { exact: true }).waitFor();
  const refill = hydration.getByRole('button', { name: /^Refill flask with water/ });
  if (await refill.isEnabled()) {
    await refill.tap();
    assert.equal((await slot()).frontier.liquids.water, beforeWater.frontier.liquids.water + 1);
    assert.equal((await slot()).gold, beforeWater.gold - 2);
  }
  await snap('frontier-hydration');
  await closePanel();
  await click('Journal');
  await view.getByLabel('Thirst and terrain effects').uncheck();
  await click('Town life');
  await click('Market');
  if ((await slot()).goods.lantern < 2) await oil.getByRole('button', { name: /^Buy/ }).click();
  await click('Explore');await click('Town activities');
  await click(/^Enter the ruins/);
  const nextPack = reachablePack(native,await slot());
  assert(Number.isInteger(nextPack), 'The playtest ruin offers an unbeaten pack');
  await walkInRuin(native, nextPack);
  await click('Confront');
  const board = view.getByRole('group', { name: 'Combat positions' });
  await board.waitFor();
  const allyTile = board.locator('button[data-tactical-ally]').first();
  await allyTile.waitFor();
  assert(await allyTile.locator('.sa-quarter-actor-art .sa-portrait').count(), 'The companion has character artwork on its own tile');
  const allyId = await allyTile.getAttribute('data-tactical-ally');
  assert.equal(Number(await allyTile.getAttribute('data-tile')), (await slot()).delve.encounter.tactics.party[allyId]);
  const turn = (await slot()).delve.encounter.turn;
  await view.waitForTimeout(1100);
  assert.equal((await slot()).delve.encounter.turn, turn, 'Manual battles wait for the player');
  const step = board.locator('button[data-step]').first();
  const tile = Number(await step.getAttribute('data-tile'));
  const movementBefore=(await slot()).delve.encounter.tactics.movement;
  const movementCost=Number(await step.getAttribute('data-step-cost'));
  await step.tap();
  const stepped=await slot();
  assert.equal(stepped.delve.cell, tile);
  // Expanded dungeons use W143's separate movement budget. A step itself no
  // longer runs an enemy/companion turn: prove the budget and then deliberately
  // finish the player's action through a real Guard. Legacy boards still use
  // the old step-and-turn rule.
  if(movementBefore!==undefined){
    assert(movementCost>0&&movementCost<=movementBefore,'advertised movement cost is usable');
    assert.equal(stepped.delve.encounter.turn,turn,'movement preserves the current turn');
    assert.equal(stepped.delve.encounter.tactics.movement,movementBefore-movementCost);
    await view.getByRole('button',{name:'Guard and counter',exact:true}).tap();
    assert.equal((await slot()).delve.encounter.tactics.movement,3,'main action restores the movement budget next turn');
  }
  assert.equal((await slot()).delve.encounter.turn, turn + 1);
  const allyAction = board.locator('[data-acting-ally]:not([data-outcome="move"])').first();
  await board.locator('[data-acting-ally]').first().waitFor({ state: 'attached' });
  if (await allyAction.count())
    assert(await allyAction.evaluate((element) => parseFloat(element.style.getPropertyValue('--delay'))) > 0);
  await checkViewport();
  const strike = await view.locator('.sa-tactical-moves button').first().boundingBox();
  const feed = await view.locator('.sa-feed').boundingBox();
  assert(strike.y + strike.height <= feed.y, 'Primary battle actions fit above the travel log on phones');
  await snap('tactics-phone');
  for (const viewport of smallScreens) {
    await view.setViewportSize(viewport);
    await checkViewport();
    await checkOnScreen(board, 'Tactical board');
    const [battleDimensions, stageDimensions] = await Promise.all([board.boundingBox(), view.locator('.sa-delve-view').boundingBox()]);
    console.log('TACTICAL BOARD', viewport.width, viewport.height, battleDimensions, 'STAGE', stageDimensions);
    assert(battleDimensions.y >= stageDimensions.y - 1 && battleDimensions.y + battleDimensions.height <= stageDimensions.y + stageDimensions.height + 1, 'The board stays wholly within its real battle stage');
    assert(battleDimensions.height >= 100 && battleDimensions.width >= 130, 'The tactical playfield remains large enough to act');
    await checkOnScreen(board.locator('button[data-foe]:not([disabled])').first(), 'Tactical foe target');
    const pad = view.locator('[data-field-pad="tactical-move"] button');
    const portrait=viewport.height>=viewport.width;
    const host=portrait?'.sa-tactical-portrait-pad':'.sa-quarter-combat-caption';
    await view.locator(host+' [data-field-pad="tactical-move"]').waitFor();
    assert.equal(await pad.count(), 4, 'Only one set of four direction buttons remains');
    await checkOnScreen(pad, 'Tactical direction pad');
    const clipped = await pad.evaluateAll((buttons,host) => buttons.some(button => {
      const control=button.closest(host).getBoundingClientRect();
      const box=button.getBoundingClientRect();
      const hit=document.elementFromPoint(box.left+box.width/2,box.top+box.height/2);
      return box.left < control.left - 1 || box.right > control.right + 1 || box.top < control.top - 1 || box.bottom > control.bottom + 1 || (hit!==button&&!button.contains(hit));
    }),host);
    assert(!clipped, 'No tactical direction button is clipped or obscured');
    if(portrait){
      const [direction,dock,moves,quick,log]=await Promise.all([view.locator('[data-field-pad="tactical-move"]').boundingBox(),view.locator('.sa-delve-actions').boundingBox(),view.locator('.sa-tactical-moves').boundingBox(),view.locator('.sa-delve-quick').boundingBox(),view.locator('.sa-feed').boundingBox()]);
      assert(direction.x<=dock.x+2 && direction.y+direction.height>=dock.y+dock.height-2 && direction.y>=stageDimensions.y+stageDimensions.height-1,'Portrait pad is at the bottom left of the action dock, not inside the battlefield');
      assert(direction.x+direction.width<=Math.min(moves.x,quick.x)+1&&direction.y+direction.height<=log.y+1,'Portrait pad does not obscure actions or the travel log');
      console.log('PORTRAIT DIRECTION DOCK',viewport.width,viewport.height,direction,dock);
    }
    await checkOnScreen(view.locator('.sa-tactical-moves button'), 'Tactical moves');
    await checkOnScreen(view.locator('.sa-delve-tools button'), 'Tactical shortcuts');
    const header = await view.locator('.sa-delve-head').boundingBox();
    const controls = await view.locator('.sa-delve-actions').boundingBox();
    assert(header.y + header.height <= controls.y + 1, 'Tactical moves leave the dungeon header unobstructed');
    await snap('frontier-tactics-' + viewport.width);
  }
  await view.setViewportSize({ width: 844, height: 390 });
  await checkViewport();
  await snap('tactics-landscape');
  await click('Title');
  await view.reload();
  await open();
  await click(/^Continue/);
  await board.waitFor();
  assert.equal((await slot()).delve.cell, tile);
  assert.equal((await slot()).delve.encounter.turn, turn + 1);
  const picturedFoe = board.locator('button[data-foe] img').first();
  await picturedFoe.waitFor();
  await view.waitForFunction(() => {
    const sprite = document.querySelector('.sa-tactical-unit img');
    return sprite?.naturalWidth > 0;
  });
  assert(await picturedFoe.getAttribute('src'), 'A creature sprite occupies its tactical tile');
  assert.equal(await tutorial.count(), 0, 'The tutorial stays dismissed after a reload');
  const firstFoe = board.locator('button[data-foe]').first();
  // Isometric actor bodies are depth-sorted and their rectangular DOM bounds
  // may overlap an adjacent ally. Tap a genuinely visible hit point on the foe
  // rather than the arbitrary center of its rectangle (which can be the ally).
  const foePoint=await firstFoe.evaluate(button=>{
    const art=button.querySelector('.sa-quarter-actor-art img')??button.querySelector('img');
    const box=(art??button).getBoundingClientRect();
    const samples=[.5,.35,.65,.2,.8,.1,.9];
    for(const y of samples)for(const x of samples){
      const px=box.left+box.width*x,py=box.top+box.height*y,hit=document.elementFromPoint(px,py);
      if(hit&&(hit===button||button.contains(hit)))return {x:px,y:py};
    }
    return null;
  });
  assert(foePoint,'a visible point on the foe artwork is directly touchable despite isometric overlap');
  await view.touchscreen.tap(foePoint.x,foePoint.y);
  assert.equal(await firstFoe.getAttribute('aria-pressed'),'true','touch selects the foe, never the adjacent ally');
  const foeCell = await firstFoe.getAttribute('data-tile');
  await click('Combat techniques');
  const newMove = techniques.locator('button[data-technique="secondWind"]').locator('..');
  assert.match(await newMove.locator('img').getAttribute('src'), /techniques\/secondWind\.webp/);
  const pulse = techniques.getByRole('button', { name: 'Use · Star-ash pulse', exact: true });
  assert(await pulse.isEnabled(), 'The selected tactical foe is within casting range');
  const priorSounds = await view.evaluate(() => window.frontierBattleSounds.length);
  await pulse.tap();
  const impact = view.locator(`.sa-tactical-grid [data-battle-art="arcane"][data-hit-cell="${foeCell}"]`).first();
  await impact.waitFor({ state: 'attached', timeout: 3000 });
  const aim = await impact.evaluate((event) => {
    const stage=event.closest('[data-quarter-combat]');
    const tile=stage.querySelector('[data-tile="'+event.dataset.hitCell+'"]');
    return [parseFloat(event.style.getPropertyValue('--to-x')),parseFloat(tile.style.left),
      parseFloat(event.style.getPropertyValue('--to-y')),parseFloat(tile.style.top)];
  });
  assert(Math.abs(aim[0]-aim[1])<0.001, 'The hit uses its foe tile’s projected horizontal coordinate');
  assert(aim[2]<aim[3], 'The effect is anchored to its foe body above the tile');

  await impact.locator('.sa-strike-landing > img').evaluate((image) => image.decode(), null, { timeout: 3000 });
  await view.waitForFunction((count) => window.frontierBattleSounds.slice(count).includes('flash'), priorSounds);
  await view.waitForTimeout(135);
  await snap('tactics-directed-impact');

  async function resumeRuinsAt(cell) {
    const fixture = await slot();
    fixture.delve = { floor: 1, cell, light: 12, direction: 1, previous: null, threat: 0, encounter: null };
    const record = fixture.floors[model.floorKey(fixture.location, 1)];
    assert(native.open.has(cell)&&native.features[native.seal]==='guardian','fixture targets real floor cells');
    // W140 expanded floor records require explored coordinates for every
    // cleared feature. Preserve all existing exploration and add only the
    // prepared target/guardian, never relax the product save validator.
    record.seen = [...new Set([...record.seen, cell, native.seal])];
    record.cleared = [...new Set([...record.cleared.filter((point) => point !== cell), native.seal])];
    // A real guardian victory records the cleared depth as well as the seal.
    // Retain that existing invariant in this prepared fixture so descending
    // to the next generated floor is valid and durable, not merely visible.
    const dungeonSite=model.addressKey(fixture.location);
    fixture.deepest[dungeonSite]=Math.max(fixture.deepest[dungeonSite]??0,1);
    await click('Title');
    const prepared=await view.evaluate(fixture=>window.frontierSaveFixture(fixture,fixture.revision),fixture);
    assert.equal(prepared.result,'saved','the prepared real-floor fixture passes the production save validator');
    assert.deepEqual(prepared.restored,fixture,'fixture is decoded by the real save loader before reload');
    await view.reload();
    await open();
    await click(/^Continue/);
    assert.deepEqual(await slot(),fixture,'prepared floor coordinates survive an actual title reload');
    await click('First person');
  }
  const cache = Number(Object.keys(native.features).find((cell) => native.features[cell] === 'cache'));
  assert(Number.isInteger(cache));
  await resumeRuinsAt(cache);
  await view.locator('.sa-scene-encounter[data-encounter-art*="cache-"]').evaluate((image) => image.decode());
  await snap('dungeon-treasure');
  await click('Open chest');
  assert.equal(await view.locator('.sa-scene-encounter[data-encounter-art*="cache-"]:not([data-ahead])').count(), 0);
  await resumeRuinsAt(native.stairs);
  await view.locator('.sa-scene-encounter[data-encounter-art*="stairs-down-"]').evaluate((image) => image.decode());
  await snap('dungeon-down');
  await click('Descend');
  assert.equal((await slot()).delve.floor, 2);
  await view.locator('.sa-scene-encounter[data-encounter-art*="stairs-up-"]').evaluate((image) => image.decode());
  await snap('dungeon-up');
  await click('Ascend');
  assert.equal((await slot()).delve.floor, 1);
  assert.deepEqual(errors, []);

  const jp = await browser.newPage({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  await jp.goto(url + '?jp=1');
  await jp.locator('button[data-mini-game-id=SCHOOL_TRPG]').click();
  await jp.getByRole('heading', { name: '学習ローグフロンティア', exact: true }).waitFor();
  await jp.screenshot({ path: out + '/title-ja-small.png' });
  await jp.getByRole('button', { name: /^物語キャンペーン/ }).click();
  await jp.getByText('放課後スクールTRPG', { exact: true }).waitFor();
  await jp.getByRole('button', { name: '戻る', exact: true }).click();
  await jp.getByRole('heading', { name: '学習ローグフロンティア', exact: true }).waitFor();
  await jp.setViewportSize({ width: 568, height: 320 });
  await checkOnScreen(jp.locator('.sa-frontier-title button'), 'Japanese landscape title');
  await jp.getByRole('button', { name: '新しい主人公', exact: true }).tap();
  await jp.getByLabel('名前', { exact: true }).fill('灯里');
  await jp.getByRole('button', { name: 'この主人公で冒険を始める', exact: true }).tap();
  await resumeLegacyFrontierFixture(jp);
  await jp.getByRole('button', { name: '町の案内', exact: true }).tap();
  const jpBeforeWell=await jp.evaluate(()=>JSON.parse(localStorage.getItem('learning_rogue_school_trpg_adventure_v1')).slots[0]);
  await jp.getByRole('button', { name: '水分補給', exact: true }).tap();
  await jp.locator('[data-city-guide]').waitFor();
  assert.equal(await jp.locator('[data-city-guide]').inputValue(),'well');
  assert.equal(await jp.locator('[data-city-well-drink]').count(),0);
  const [jx,jy]=(await jp.locator('[data-city-position]').getAttribute('data-city-position')).split(',').map(Number);
  const jpWellPath=cityModel.cityRoute(cityModel.cityLayout(jpBeforeWell.location),{x:jx,y:jy},cityModel.CITY_UTILITIES.well.door);
  assert(jpWellPath.length>0);
  for(let i=1;i<jpWellPath.length;i++){
    const from=jpWellPath[i-1],to=jpWellPath[i],dir=to.y<from.y?0:to.x>from.x?1:to.y>from.y?2:3;
    await jp.locator('[data-city-step="'+dir+'"]').tap();
    await jp.locator('[data-city-position="'+to.x+','+to.y+'"]').waitFor();
  }
  assert.deepEqual(await jp.evaluate(()=>JSON.parse(localStorage.getItem('learning_rogue_school_trpg_adventure_v1')).slots[0]),jpBeforeWell);
  await jp.locator('[data-city-utility-open="well"]').tap();
  const jpWell=jp.getByRole('dialog',{name:cityModel.CITY_UTILITIES.well.title[0]});
  await jpWell.getByText('井戸で水を飲む', { exact: true }).waitFor();
  await jpWell.getByRole('button', { name: 'フロンティアの世界での生き方', exact: true }).tap();
  await jpWell.getByRole('heading',{name:'食事と休息',exact:true}).waitFor();
  await jpWell.getByRole('button', { name: '閉じる', exact: true }).tap();
  await jp.getByRole('button',{name:'町の案内',exact:true}).tap();
  await jp.getByRole('button', { name: '遺跡へ入る', exact: true }).tap();
  await checkOnScreen(jp.locator('.sa-delve-movement button, .sa-delve-actions button'), 'Japanese exploration controls');
  await jp.getByRole('img', { name: '探索経路', exact: true }).waitFor();
  await jp.getByRole('button', { name: '一人称', exact: true }).tap();
  await jp.getByRole('button', { name: '右を向く', exact: true }).tap();
  await jp.getByRole('button', { name: '探索メニュー', exact: true }).tap();
  assert.equal(await jp.getByRole('dialog').getByRole('button', { name: '自由宣言', exact: true }).count(),0);
  await jp.getByRole('dialog').getByRole('button',{name:'未踏の道を探す',exact:true}).waitFor();
  console.log(
    'PASS Frontier routing, JP/EN phone sizes, survival, character stats, technique progression, companion positions and actions, combat art, chest, stairs and save reload',
    out,
  );
} catch(error) {
  console.error('Screenshots from run:', out);
  if(browser) for(const [index, context] of browser.contexts().entries()) for(const [pageIndex, page] of context.pages().entries()) await page.screenshot({path: out+'/failed-'+index+'-'+pageIndex+'.png'}).catch(()=>{});
  throw error;
} finally {
  await browser?.close();
  await vite.close();
  await rm(fixture, { force: true });
}
