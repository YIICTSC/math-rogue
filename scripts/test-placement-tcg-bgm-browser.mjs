/** TCG soundtrack check from the normal, unlocked minigame entry. */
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
const runKey = 'learning_rogue_placement_tcg_run_v2';
const dedicated = '/bgm-new/placement-tcg/ace/';
const episode = (p, cue) => p.waitForFunction(
  ({name, prefix}) => window.__tcgMedia.some(record => record.source.includes(prefix + name)
    && record.media.currentSrc === record.source && !record.media.paused && !record.media.muted
    && record.media.currentTime > 0 && record.media.readyState >= 2),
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
async function toCover(p) {
  await p.goto(origin, {waitUntil: 'domcontentloaded', timeout: 90_000});
  const menu = p.getByRole('button', {name: 'ミニゲーム', exact: true});
  await menu.waitFor({timeout: 80_000});
  const game = p.locator('button[data-mini-game-id=LEARNING_TCG]');
  for (let i = 0; i < 8; i++) {
    await welcome(p);
    if (await game.isVisible()) break;
    await menu.click({timeout: 2400}).catch(() => {});
    if (await game.waitFor({timeout: 1700}).then(() => true, () => false)) break;
  }
  assert(await game.isVisible(), 'TCG not found in the real selector: ' + (await p.locator('body').innerText()).slice(0, 1200));
  assert.equal(await game.getAttribute('data-mini-game-locked'), null, 'seven-clear fixture must unlock the actual game');
  await game.click();
  const launch = p.getByRole('button', {name: 'この条件で開始', exact: true});
  for (let i = 0; i < 8; i++) {
    await welcome(p);
    if (await launch.isVisible()) break;
    await p.waitForTimeout(160);
  }
  if (!await launch.isEnabled()) await p.getByRole('button', {name: /1ケタのたし算/}).first().click();
  await launch.click();
  await p.locator('.illustrated-mini-entry').waitFor();
}
async function startFromCover(p) {
  await p.locator('.illustrated-mini-entry button').filter({hasText: /はじめる|開始|START/i}).first().click();
  await p.locator('.placement-tcg-shell.is-start').waitFor();
}
async function resume(p, save) {
  if (save) await p.evaluate(({key, value}) => localStorage.setItem(key, JSON.stringify(value)), {key: runKey, value: save});
  await toCover(p);
  await startFromCover(p);
  await p.getByRole('button', {name: /^CONTINUE \/\/ /}).click();
  await p.locator('.placement-tcg-board').waitFor();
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
const saveRead = p => p.evaluate(key => JSON.parse(localStorage.getItem(key)), runKey);

// Plan a winning duel using the same deterministic rules the UI uses, then
// replay the legal button inputs. The browser receives only a valid saved run,
// never a fake board or a modified winner state.
function solveBoss(eng, templates) {
  const stateValue = battle => {
    if (battle.winner) return battle.winner === 'player' ? 1e6 : -1e6;
    const lanes = (key) => battle[key].lanes.reduce((sum, lane, i) => sum
      + (lane.unit ? lane.unit.health * 1.4 + eng.getUnitAttack(lane, i) * 3 + 4 + lane.unit.shield * 1.2 : 0)
      + (lane.support ? lane.support.durability * 1.3 + 2 : 0), 0);
    return (battle.player.life - battle.cpu.life) * 14 + lanes('player') - lanes('cpu') * 1.15
      + battle.player.sp * .25 + battle.player.hand.length * .55 - battle.cpu.hand.length * .4;
  };
  for (const template of templates) {
    const run = {...template, battleIndex: 9, wins: 9, pendingRewardCardIds: undefined, pendingRewardStage: undefined};
    let battle = eng.createPlacementBattle(run.deck, run.battleIndex, run.seed + run.battleIndex * 313);
    const inputs = [];
    for (let turn = 0; !battle.winner && turn < 20; turn++) {
      for (let step = 0; !battle.winner && step < 14; step++) {
        let best;
        const cur = stateValue(battle);
        const offer = (out, action, bias = 0) => {
          if (!out.ok) return;
          const value = stateValue(out.battle) + bias;
          if (value > cur + .05 && (!best || value > best.value)) best = {battle: out.battle, action, value};
        };
        for (let lane = 0; lane < 3; lane++) {
          offer(eng.attackPlacementLane(battle, 'player', lane), {attack: lane}, .01);
          for (let card = 0; card < battle.player.hand.length; card++) {
            offer(eng.playPlacementCard(battle, 'player', card, lane), {card, lane});
          }
        }
        if (!best) break;
        battle = best.battle;
        inputs.push(best.action);
      }
      if (!battle.winner) {
        const turnNumber = battle.turnNumber + 1;
        inputs.push({turnNumber});
        battle = eng.runCpuTurn(eng.endPlayerTurn(battle));
      }
    }
    if (battle.winner === 'player') return {run, inputs};
  }
  throw new Error('No legal principal-win sequence among the deterministic fixture runs');
}
async function runBossInputs(p, inputs) {
  for (const input of inputs) {
    if ('turnNumber' in input) {
      await p.locator('[data-tcg-end-turn]:visible').click();
      await p.waitForFunction(turn => document.querySelector('.placement-tcg-field-status b')?.textContent === 'PLAYER PHASE'
        && document.querySelector('.placement-tcg-field-status span')?.textContent === 'TURN ' + String(turn).padStart(2, '0'), input.turnNumber);
    } else if ('attack' in input) {
      await p.locator('.placement-tcg-board-half.player .placement-tcg-lane').nth(input.attack).locator('button.placement-tcg-unit-chip').click();
    } else {
      await p.locator('.placement-tcg-hand [data-tcg-hand-card]').nth(input.card).click();
      await p.locator('[data-tcg-placement-lane="' + input.lane + '"]').click();
    }
  }
}

try {
  const context = await browser.newContext({viewport: {width: 1280, height: 800}, locale: 'ja-JP', serviceWorkers: 'block'});
  const paths = [];
  let rejectOgg = false;
  await context.route(/^https?:\/\//, route => {
    const url = new URL(route.request().url());
    if (url.origin !== new URL(origin).origin) return route.abort();
    if (url.pathname.includes(dedicated)) {
      paths.push(url.pathname);
      if (rejectOgg && url.pathname.endsWith('.ogg')) return route.fulfill({status: 404});
    }
    return route.continue();
  });
  await context.addInitScript(() => {
    localStorage.setItem('pixel_spire_clear_count_v1', '7');
    localStorage.setItem('pixel_spire_student_profile_v1', JSON.stringify({grade: '小学5年生', name: '', schoolYear: 2026}));
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1', '1');
    localStorage.setItem('pixel_spire_language_mode_v1', 'JAPANESE');
    window.__tcgMedia = [];
    window.__tcgPlaying = () => window.__tcgMedia.some(record => record.source.includes('/bgm-new/placement-tcg/ace/')
      && record.media.currentSrc === record.source && !record.media.paused && !record.media.muted && record.media.currentTime > 0);
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) {
      const source = this.currentSrc || this.src;
      if (source) window.__tcgMedia.push({media: this, source});
      return play.apply(this, args);
    };
  });
  const p = await context.newPage();
  p.setDefaultTimeout(25_000);
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-03T05:30:06Z'));
  await toCover(p);
  await episode(p, '01-title.ogg');
  const titlePlays = await p.evaluate(() => window.__tcgMedia.filter(record => record.source.includes('placement-tcg/ace/01-title.')).length);
  await startFromCover(p);
  await episode(p, '01-title.ogg');
  assert.equal(await p.evaluate(() => window.__tcgMedia.filter(record => record.source.includes('placement-tcg/ace/01-title.')).length), titlePlays,
    'the illustrated cover and Tactical Classroom continue the same title track');
  await p.getByRole('button', {name: 'CARD COLLECTION', exact: true}).click();
  await episode(p, '01-title.ogg');
  await p.getByRole('button', {name: '← TITLE', exact: true}).click();
  await p.getByRole('button', {name: 'DECK EDITOR', exact: true}).click();
  await episode(p, '02-deck.ogg');

  await audioSetting(p, {volume: 0});
  await p.waitForFunction(() => window.__tcgMedia.some(entry => entry.source.includes('/02-deck.ogg') && !entry.media.paused && entry.media.muted));
  await audioSetting(p, {volume: .6});
  await episode(p, '02-deck.ogg');
  await audioSetting(p, {mute: true});
  await p.waitForFunction(() => window.__tcgMedia.some(entry => entry.source.includes('/02-deck.ogg') && !entry.media.paused && entry.media.muted));
  await audioSetting(p, {mute: true});
  await audioSetting(p, {lifecycle: 'background'});
  await p.waitForFunction(() => !window.__tcgPlaying());
  await audioSetting(p, {lifecycle: 'foreground'});
  await episode(p, '02-deck.ogg');

  for (const mode of ['STUDY', 'OLD', 'OSCILLATOR']) {
    await audioSetting(p, {mode});
    await p.waitForFunction(() => !window.__tcgPlaying());
    await p.waitForFunction(async base => {
      const {audioService} = await import(new URL('src/services/audioService.ts', base).href);
      return !audioService.getCurrentBgmPlayback()?.options?.newModeAsset;
    }, origin);
  }
  await audioSetting(p, {mode: 'NEW'});
  await episode(p, '02-deck.ogg');
  await p.getByRole('button', {name: '← TITLE', exact: true}).click();
  await episode(p, '01-title.ogg');

  await p.getByRole('button', {name: /^NEW RUN/}).click();
  await p.locator('.placement-tcg-board').waitFor();
  await episode(p, '03-battle.ogg');
  const seedSave = await saveRead(p);
  assert(seedSave?.deck.length >= 20);
  assert.equal(seedSave.battleIndex, 0);
  await p.getByRole('button', {name: '← EXIT', exact: true}).click();
  await p.getByRole('button', {name: 'ミニゲーム', exact: true}).waitFor();
  await p.waitForFunction(() => !window.__tcgPlaying());
  assert.equal((await sourceOf(p))?.type, 'menu');
  assert.equal((await sourceOf(p))?.options?.newModeAsset, undefined);
  console.log('PASS normal entry, cover continuity, deck/normal battle, mute/volume/foreground, legacy modes, exit restore');

  const eng = await server.ssrLoadModule('/src/mini-games/placement-tcg/placementTcgEngine.ts');
  await resume(p, {...seedSave, pendingRewardCardIds: eng.createRewardPack(seedSave), pendingRewardStage: 'PACK'});
  await p.locator('.placement-tcg-booster-pack').waitFor();
  await episode(p, '05-reward.ogg');
  await p.locator('.placement-tcg-booster-pack').click();
  await p.locator('.placement-tcg-pack-next').click();
  await episode(p, '02-deck.ogg');
  assert.equal((await saveRead(p)).pendingRewardStage, 'DECK');
  await resume(p);
  await p.locator('.placement-tcg-pack-deck-builder').waitFor();
  await episode(p, '02-deck.ogg');
  await p.getByRole('button', {name: '保存して次の対戦へ'}).click();
  await episode(p, '03-battle.ogg');
  console.log('PASS actual pack open, deck rebuild, reload at saved DECK, next battle');

  const editions = ['ELEMENTARY', 'HIGH_SCHOOL', 'MAGIC'];
  const candidates = Array.from({length: 72}, (_, i) => eng.createNewPlacementRun(editions[i % 3], 18000 + i));
  const plan = solveBoss(eng, candidates);
  await resume(p, plan.run);
  await episode(p, '04-boss.ogg');
  await runBossInputs(p, plan.inputs);
  await p.locator('.placement-tcg-completion-panel').waitFor({state: 'attached'});
  await episode(p, '06-victory.ogg');
  console.log('PASS actual principal duel and victory transition: ' + plan.inputs.length + ' inputs');

  rejectOgg = true;
  await toCover(p);
  await episode(p, '01-title.mp3');
  assert(paths.some(path => path.endsWith('/01-title.ogg')));
  assert(paths.some(path => path.endsWith('/01-title.mp3')));
  assert.deepEqual(errors, []);
  await context.close();
  console.log('PASS OGG request failure selects matching MP3 fallback');
} finally {
  await browser.close();
  await server.close();
}
