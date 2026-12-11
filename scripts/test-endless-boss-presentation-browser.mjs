import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const file = `.qa-endless-boss-${process.pid}.tsx`;
const cache = await mkdtemp(join(tmpdir(), 'endless-boss-vite-'));
const out = process.env.QA_OUTPUT;
if (out) await mkdir(out, { recursive: true });
const fixture = `
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import './src/styles.css';
import BattleScene from './src/components/BattleScene';
import { storageService } from './src/services/storageService';
import { CARDS_LIBRARY } from './src/constants';
import { getEndlessBoss, getEndlessBossPresentation } from './src/data/endlessMode';
storageService.saveSeenBattleTutorial();
const player = {id:'WARRIOR',name:'高校生',maxHp:100,currentHp:100,maxEnergy:3,currentEnergy:3,block:0,strength:0,gold:15,deck:[],hand:[{...CARDS_LIBRARY.STRIKE,id:'STRIKE-qa'},{...CARDS_LIBRARY.DEFEND,id:'DEFEND-qa'}],drawPile:[],discardPile:[],relics:[],potions:[],powers:{},relicCounters:{},turnFlags:{},floatingText:null,echoes:0,cardsPlayedThisTurn:0,attacksPlayedThisTurn:0,typesPlayedThisTurn:[],nextTurnDraw:0,nextTurnEnergy:0,imageData:''};
const noop = () => {};
const enemy = floor => {
 const boss = floor ? getEndlessBoss('high-school', floor) : undefined;
 return {id:String(floor),name:boss?.name ?? 'スライム',enemyType:boss?'ENDLESS_BOSS':'SLIME',endlessBossId:boss?.id,phase:0,maxHp:100,currentHp:100,block:0,strength:0,nextIntent:{type:'ATTACK',value:5},vulnerable:0,weak:0,poison:0,artifact:0,corpseExplosion:false,floatingText:null};
};
window.bossTiers = () => [0,5,10,45,50,55,100].map(floor=>getEndlessBossPresentation(enemy(floor)) ?? null);
function Fixture() {
 const [floor,setFloor] = useState(0);
 const [turn,setTurn] = useState(0);
 window.setBossFloor = setFloor;
 return <div id="battle-fixture" data-turn={turn} style={{height:'100dvh',width:'100vw'}}><BattleScene player={player} enemies={[enemy(floor)]} selectedEnemyId={String(floor)} visualTheme="high-school" battleBackgroundId="classroom" languageMode="JAPANESE" onSelectEnemy={noop} onPlayCard={noop} onPlaySynthesizedCard={noop} onEndTurn={()=>setTurn(t=>t+1)} turnLog="" narrative="エンドレスモード" lastActionTime={0} lastActionType={null} actingEnemyId={null} selectionState={{active:false,type:'DISCARD',amount:0}} onHandSelection={noop} onCancelSelection={noop} onUsePotion={noop} combatLog={[]} onCodexSelect={noop} onParry={noop} activeEffects={[]}/></div>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
`;

let vite, browser;
try {
  await writeFile(file, fixture, { flag: 'wx' });
  vite = await createServer({
    cacheDir: cache, logLevel: 'error',
    optimizeDeps: { noDiscovery: true, include: ['react', 'react-dom/client', 'react/jsx-runtime', 'lucide-react'] },
    server: { host: '127.0.0.1', hmr: false, port: 0 },
    plugins: [{ name: 'boss-size-fixture', configureServer(server) {
      server.middlewares.use('/__boss-size', async (req, res) => {
        res.setHeader('Content-Type', 'text/html');
        res.end(await server.transformIndexHtml(req.url, `<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width, initial-scale=1"><div id="root"></div><script type="module" src="/${file}"></script></html>`));
      });
    } }],
  });
  await vite.listen();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox'] });
  const url = 'http://127.0.0.1:' + vite.httpServer.address().port + '/__boss-size';
  for (const [width, height, touch] of [[1366, 768, false], [390, 844, true], [320, 568, true], [844, 390, true]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch, locale: 'ja-JP', reducedMotion: 'reduce' });
    const pageErrors = [];
    page.on('pageerror', err => pageErrors.push(err.message));
    try {
      await page.goto(url);
      const sprite = page.locator('.battle-enemy-sprite');
      await sprite.waitFor();
      const turn = page.getByRole('button', { name: 'ターン終了', exact: true });
      assert.deepEqual(await page.evaluate(() => window.bossTiers()), [null, 'area', 'area', 'area', 'final', 'area', 'area']);
      const measures = [];
      for (const [floor, tier] of [[0, null], [5, 'area'], [50, 'final'], [55, 'area']]) {
        await page.evaluate(floor => window.setBossFloor(floor), floor);
        await page.waitForFunction(tier => document.querySelector('.battle-enemy-sprite')?.getAttribute('data-endless-boss-presentation') === tier, tier);
        await sprite.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished.catch(() => {}))));
        if (floor === 5 || floor === 50) {
          await page.waitForFunction(floor => {
            const img = document.querySelector('.battle-enemy-sprite img');
            return img?.naturalWidth > 0 && img.src.includes('/high-school/' + String(floor).padStart(2, '0') + '-idle.webp');
          }, floor);
        }
        const rectangles = await page.evaluate(() => {
          const read = selector => {
            const r = document.querySelector(selector).getBoundingClientRect();
            return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom };
          };
          return { art: read('.battle-enemy-sprite > div.relative:first-child'), stats: read('.battle-enemy-stats'), intent: read('.battle-enemy-intent'), hand: read('.battle-hand-area') };
        });
        const { art, stats, intent, hand } = rectangles;
        if (tier) {
          assert.ok(art.x >= 0 && art.y >= 0 && art.right <= width && art.bottom <= height, JSON.stringify({ width, height, floor, ...rectangles }));
          assert.ok(art.bottom <= hand.y + 1 && stats.bottom <= hand.y + 1, JSON.stringify({ width, height, floor, ...rectangles }));
          assert.ok(stats.y >= art.bottom - 2, JSON.stringify({ width, height, floor, ...rectangles }));
          assert.ok(intent.y >= 0 && intent.bottom <= hand.y, JSON.stringify({ width, height, floor, ...rectangles }));
        }
        const isVisible = await turn.isVisible();
        assert.ok(isVisible);
        await turn.click();
        await page.waitForFunction(value => document.querySelector('#battle-fixture').dataset.turn === String(value), measures.length + 1);
        measures.push(Math.round(art.height));
        if (out && floor !== 55) await page.screenshot({ path: join(out, `boss-${width}x${height}-${floor}.png`) });
      }
      assert.ok(measures[1] >= measures[0] * 1.18, JSON.stringify({ width, height, measures }));
      assert.ok(measures[2] >= measures[1] * 1.12, JSON.stringify({ width, height, measures }));
      assert.equal(measures[3], measures[1]);
      assert.deepEqual(pageErrors, []);
      console.log('PASS', width + 'x' + height, measures.join(' / '), '(normal / chapter 5 / final / chapter 55)');
    } finally { await page.close(); }
  }
} finally {
  await browser?.close();
  await vite?.close();
  await rm(file, { force: true });
  await rm(cache, { recursive: true, force: true });
}
