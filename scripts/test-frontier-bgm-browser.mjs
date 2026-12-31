import {resumeLegacyFrontierFixture} from './frontier-legacy-save-fixture.mjs';
/** Frontier soundtrack check from the normal, unlocked minigame entry. */
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { dismissWebPlayLimitNotice } from './fixtures/web-play-limit-notice.mjs';

const server = await createServer({
  configFile: './vite.config.ts',
  server: { host: '127.0.0.1', port: 0, strictPort: true },
  logLevel: 'error',
});
await server.listen();
const origin = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required', '--mute-audio'],
});
const adventureKey = 'learning_rogue_school_trpg_adventure_v1';
const dedicated = '/bgm-new/frontier/ace/';
const episode = (p, cue) => p.waitForFunction(
  ({name, prefix}) => {
    const active = [...new Set(window.__frontierMedia
      .filter(({media, source}) => /\/bgm(?:-new)?\//.test(source) && media.currentSrc === source
        && !media.paused && !media.muted && media.readyState >= 2)
      .map(({media}) => media))];
    return active.length === 1 && active[0].currentSrc.includes(prefix + name) && active[0].currentTime > 0;
  },
  {name: cue, prefix: dedicated},
  {timeout: 20_000},
);
async function welcome(p) {
  await dismissWebPlayLimitNotice(p);
  for (const name of ['あとで', '後で', 'ランキングに参加しない', 'あとで決める']) {
    const b = p.getByText(name, {exact: true}).filter({visible: true}).first();
    if (await b.isVisible()) await b.click({timeout: 1200}).catch(() => {});
  }
}
async function openFrontier(p) {
  await p.goto(origin, {waitUntil: 'domcontentloaded', timeout: 90_000});
  const menu = p.getByRole('button', {name: 'ミニゲーム', exact: true});
  await menu.waitFor({timeout: 80_000});
  const game = p.locator('button[data-mini-game-id=SCHOOL_TRPG]');
  for (let i = 0; i < 8; i++) {
    await welcome(p);
    if (await game.isVisible()) break;
    await menu.click({timeout: 2400}).catch(() => {});
    if (await game.waitFor({timeout: 1700}).then(() => true, () => false)) break;
  }
  assert(await game.isVisible(), 'Frontier not found in the real selector: ' + (await p.locator('body').innerText()).slice(0, 1200));
  assert.equal(await game.getAttribute('data-mini-game-locked'), null, 'six-clear Frontier gate must be open');
  await game.click();
  const launch = p.getByRole('button', {name: 'この条件で開始', exact: true});
  for (let i = 0; i < 8; i++) {
    await welcome(p);
    if (await launch.isVisible()) break;
    await p.waitForTimeout(160);
  }
  if (!await launch.isEnabled()) await p.getByRole('button', {name: /1ケタのたし算/}).first().click();
  await launch.click();
  await p.locator('.sa-frontier-title').waitFor();
}
const sourceOf = (p) => p.evaluate(async base => {
  const {audioService} = await import(new URL('src/services/audioService.ts', base).href);
  return audioService.getCurrentBgmPlayback();
}, origin);
const audioSetting = (p, {mode, volume, mute = false, lifecycle} = {}) => p.evaluate(async ({base, mode, volume, mute, lifecycle}) => {
  const {audioService} = await import(new URL('src/services/audioService.ts', base).href);
  if (mode) audioService.setBgmMode(mode);
  if (volume !== undefined) audioService.setBgmVolume(volume);
  if (mute) audioService.toggleMute();
  if (lifecycle === 'background') audioService.handleAppBackground();
  if (lifecycle === 'foreground') await audioService.handleAppForeground();
}, {base: origin, mode, volume, mute, lifecycle});
const slot = p => p.evaluate(key => JSON.parse(localStorage.getItem(key)).slots[0], adventureKey);


const button = (p,name) => p.getByRole('button',{name, exact:typeof name === 'string'});
const click = (p,name) => button(p,name).click();
const nav = (p,name) => p.locator('.sa-nav').getByRole('button',{name,exact:true}).click();
const closeDialog = p => p.getByRole('dialog').getByRole('button',{name:'閉じる',exact:true}).click();

function routeToPack(model, s) {
  const floor = model.generateFloor(s.location, s.delve.floor,s.floors[model.floorKey(s.location,s.delve.floor)]?.layoutVersion);
  const prev = new Map([[s.delve.cell, null]]);
  const queue = [s.delve.cell];
  let target;
  for (const cell of queue) {
    if (floor.features[cell] === 'pack') {target = cell;break;}
    for (let direction = 0; direction < 4; direction++) {
      const next = model.neighbor(cell, direction);
      if (!floor.open.has(next) || prev.has(next) || floor.features[next] === 'guardian') continue;
      prev.set(next, {cell,direction});queue.push(next);
    }
  }
  assert(Number.isInteger(target), 'The generated ruin must have a reachable pack');
  const directions = [];
  for(let c = target; c !== s.delve.cell;) {
    const step = prev.get(c);directions.unshift(step.direction);c = step.cell;
  }
  return {floor, target, directions};
}
async function walkToPack(p, model) {
  const {floor, target, directions} = routeToPack(model, await slot(p));
  for (const direction of directions) {
    let s = await slot(p);
    const {cell} = s.delve;
    const record = s.floors[model.floorKey(s.location,s.delve.floor)];
    if (s.delve.light < 5 && s.goods.lantern)
      await click(p,/^灯油/);
    if (!record.cleared.includes(cell)) {
      if (floor.features[cell] === 'runes') {
        if (!record.inspected.includes(cell)) {
          if (!await button(p,'調べる').isVisible()) await click(p,'探索メニュー');
          await click(p,'調べる');
          if (await p.getByRole('dialog').isVisible()) await closeDialog(p);
        }
        await click(p,'探索メニュー');
        const rune = ['月','星','炎'][floor.answer];
        await click(p,rune);
        if (await p.getByRole('dialog').isVisible()) await closeDialog(p);
      } else if (floor.features[cell] === 'trap') {
        await click(p,'探索メニュー');
        await click(p,'仕掛けを解除');
        if (await p.getByRole('dialog').isVisible()) await closeDialog(p);
      }
    }
    for(let i=0;i<4 && (await slot(p)).delve.direction!==direction;i++) await click(p,'右を向く');
    assert.equal((await slot(p)).delve.direction,direction);
    await click(p,'前進');
  }
  assert.equal((await slot(p)).delve.cell,target);
}
async function stageStoryResult(p, fallen) {
  return p.evaluate(async ({base, fallen}) => {
    const [state,save,content] = await Promise.all([
      import(new URL('src/mini-games/school-trpg/adventure/state.ts',base).href),
      import(new URL('src/mini-games/school-trpg/adventure/save.ts',base).href),
      import(new URL('src/mini-games/school-trpg/adventure/content.ts',base).href),
    ]);
    const draft = {...state.defaultCharacter(),name:fallen?'Retired test':'Six Lights test'};
    const fixture = state.startAdventure(draft,fallen?'music-fallen':'music-six-lights');
    if (fallen) {
      fixture.hp=0;
      state.finishDefeat(fixture);
    } else {
      // A valid six-region achievement save isolates the actual final-choice UI.
      for (const biome of content.BIOME_IDS) fixture.frontier.chapters[biome]=true;
    }
    return save.saveAdventure(fixture,null);
  },{base:origin,fallen});
}
try {
  const context = await browser.newContext({viewport:{width:1280,height:800},locale:'ja-JP',serviceWorkers:'block'});
  const errors=[], paths=[];
  let rejectOgg=false;
  await context.route(/^https?:\/\//, route => {
    const url=new URL(route.request().url());
    if (url.origin !== new URL(origin).origin) return route.abort();
    if (url.pathname.includes(dedicated)) {
      paths.push(url.pathname);
      if (rejectOgg && url.pathname.endsWith('.ogg')) return route.fulfill({status:404});
    }
    return route.continue();
  });
  await context.addInitScript(() => {
    localStorage.setItem('pixel_spire_clear_count_v1','7');
    localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
    localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
    crypto.randomUUID=()=> '8feb957a-c6f6-4b4b-87f2-1c47b85a7941';
    window.__frontierMedia=[];
    window.__frontierPlaying=()=>window.__frontierMedia.some(record =>
      record.source.includes('/bgm-new/frontier/ace/') && record.media.currentSrc===record.source
      && !record.media.paused && !record.media.muted && record.media.currentTime>0);
    const play=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function (...args) {
      const source=this.currentSrc || this.src;
      if (source) window.__frontierMedia.push({media:this,source});
      return play.apply(this,args);
    };
  });
  const p=await context.newPage();
  p.setDefaultTimeout(25_000);
  p.on('pageerror',error=>errors.push(error.message));
  await p.clock.setFixedTime(new Date('2026-12-03T05:30:06Z'));
  await openFrontier(p);
  await episode(p,'01-title.ogg');
  const titlePlays=await p.evaluate(()=>window.__frontierMedia.filter(r=>r.source.includes('frontier/ace/01-title.')).length);
  await click(p,'新しい主人公');
  await p.locator('[data-frontier-screen=create]').waitFor();
  await episode(p,'01-title.ogg');
  assert.equal(await p.evaluate(()=>window.__frontierMedia.filter(r=>r.source.includes('frontier/ace/01-title.')).length),titlePlays);
  await p.getByLabel('名前',{exact:true}).fill('Music proof');
  await click(p,'この主人公で冒険を始める');
  await resumeLegacyFrontierFixture(p);
  await p.locator('[data-frontier-screen=play]').waitFor();
  await episode(p,'02-explore.ogg');
  await nav(p,'暮らし');
  await episode(p,'04-camp.ogg');

  await audioSetting(p,{volume:0});
  await p.waitForFunction(()=>window.__frontierMedia.some(r=>r.source.includes('/04-camp.ogg')&&!r.media.paused&&r.media.muted));
  await audioSetting(p,{volume:.6});
  await episode(p,'04-camp.ogg');
  await audioSetting(p,{mute:true});
  await p.waitForFunction(()=>window.__frontierMedia.some(r=>r.source.includes('/04-camp.ogg')&&!r.media.paused&&r.media.muted));
  await audioSetting(p,{mute:true});
  await audioSetting(p,{lifecycle:'background'});
  await p.waitForFunction(()=>!window.__frontierPlaying());
  await audioSetting(p,{lifecycle:'foreground'});
  await episode(p,'04-camp.ogg');
  for (const mode of ['STUDY','OLD','OSCILLATOR']) {
    await audioSetting(p,{mode});
    await p.waitForFunction(()=>!window.__frontierPlaying());
    await p.waitForFunction(async base=>{
      const {audioService}=await import(new URL('src/services/audioService.ts',base).href);
      return !audioService.getCurrentBgmPlayback()?.options?.newModeAsset;
    },origin);
  }
  await audioSetting(p,{mode:'NEW'});
  await episode(p,'04-camp.ogg');

  await click(p,/^学園の復習/);
  await p.locator('[data-adventure-problem]').waitFor();
  await p.waitForFunction(()=>!window.__frontierPlaying());
  assert.equal((await sourceOf(p))?.type,'math');
  await p.locator('[data-adventure-problem] button[data-gamepad-back]').first().click();
  await episode(p,'04-camp.ogg');
  await nav(p,'旅日誌');
  await click(p,'野外手帳');
  await click(p,'補給と設定');
  await episode(p,'04-camp.ogg');
  await nav(p,'探索');
  await episode(p,'02-explore.ogg');
  await click(p,'町の案内');await click(p,/^遺跡へ入る/);
  await p.locator('.sa-delve[data-mode=explore]').waitFor();
  await episode(p,'02-explore.ogg');
  await click(p,'道具と能力');
  await episode(p,'04-camp.ogg');
  await closeDialog(p);
  await episode(p,'02-explore.ogg');

  const model=await server.ssrLoadModule('/src/mini-games/school-trpg/adventure/world.ts');
  await walkToPack(p,model);
  await click(p,'対峙する');
  await p.locator('.sa-dungeon-scene[data-combat=true]').waitFor();
  await episode(p,'03-battle.ogg');
  console.log('PASS normal entry, title/creator, explore, town/rest/field camp, global modes and real ruin encounter');
  if (await button(p,'戦闘を始める').isVisible()) await click(p,'戦闘を始める');
  if (await button(p,'一時停止').isVisible()) await click(p,'一時停止');
  await p.locator('.sa-top.sa-status button').first().click();
  await p.locator('.sa-frontier-title').waitFor();
  await episode(p,'01-title.ogg');
  await p.locator('.sa-frontier-back').click();
  await button(p,'ミニゲーム').waitFor();
  await p.waitForFunction(()=>!window.__frontierPlaying());
  assert.equal((await sourceOf(p))?.options?.newModeAsset,undefined);
  assert.equal((await sourceOf(p))?.type,'menu');

  assert.equal(await stageStoryResult(p,false),'saved');
  await openFrontier(p);
  await click(p,/^続きから/);
  await nav(p,'旅日誌');
  await click(p,'野外手帳');
  await click(p,'六つの灯りをつなぐ');
  await p.getByText('六地方に共通の合図を広めた。',{exact:true}).waitFor();
  await episode(p,'05-results.ogg');
  await nav(p,'探索');
  await episode(p,'02-explore.ogg');

  assert.equal(await stageStoryResult(p,true),'saved');
  await openFrontier(p);
  await click(p,/^最後の冒険を見る/);
  await p.locator('.sa-fallen').waitFor();
  await episode(p,'05-results.ogg');
  await p.locator('.sa-fallen button').click();
  await p.locator('.sa-frontier-title').waitFor();
  await episode(p,'01-title.ogg');
  await p.locator('.sa-frontier-campaign').click();
  await p.locator('.school-trpg-campaign-shell.is-start').waitFor();
  await episode(p,'01-title.ogg');
  await p.locator('.school-trpg-start-actions button').last().click();
  await p.locator('.school-trpg-campaign-shell:not(.is-start)').waitFor();
  await episode(p,'02-explore.ogg');
  console.log('PASS actual six-light ending action, fallen-save result, legacy campaign start, exit restore');

  rejectOgg=true;
  await openFrontier(p);
  await episode(p,'01-title.mp3');
  assert(paths.some(path=>path.endsWith('/01-title.ogg')));
  assert(paths.some(path=>path.endsWith('/01-title.mp3')));
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('PASS matching MP3 fallback after OGG request failure');
} finally {
  await browser.close();
  await server.close();
}
