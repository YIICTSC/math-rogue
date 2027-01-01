import { createServer } from 'vite';
import { chromium, webkit } from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const file = '.viewport-browser-fixture.tsx';
const scratch = await fs.mkdtemp((await import('node:os')).tmpdir() + '/traditional-viewport-');
const screenshots = process.env.TRADITIONAL_SCREENSHOT_DIR || scratch;
await fs.mkdir(screenshots, { recursive: true });
await fs.writeFile(
  file,
  `
import React from 'react';
import {createRoot} from 'react-dom/client';
import MiniGameSelectScreen from './src/components/MiniGameSelectScreen';
import MiniGameRouter from './src/components/MiniGameRouter';
import {GameMode} from './src/types';
import {TraditionalRoom, TraditionalSession} from './src/mini-games/traditional-games/session';
TraditionalRoom.prototype.create = async function(profile) {
  this.code = '246810';
  this.practice(profile);
};
const startTable = TraditionalSession.prototype.start;
TraditionalSession.prototype.start = function(seed) {
  // Seed 14 gives a Goita five-pawn vote with both event banners visible.
  // This is the short-landscape layout regression, not a random normal deal.
  return startTable.call(this, document.querySelector('.tt-theme-domino') ? 1995
    : document.querySelector('.tt-theme-goita') ? 14 : seed);
};
import './src/styles.css';
import {audioService} from './src/services/audioService';
audioService.playBGM=async()=>{};
function Menu(){const [screen,select]=React.useState(null);return screen?<MiniGameRouter screen={screen} onBack={()=>select(null)} problemMode={GameMode.MIXED} languageMode="ENGLISH"/>:<MiniGameSelectScreen onSelect={select} onBack={()=>{}} totalMathCorrect={0} mainClearCount={0} isDebug={false} languageMode="ENGLISH"/>}
createRoot(document.getElementById('root')!).render(<Menu/>);
`,
);
const vite = await createServer({
  cacheDir: scratch + '/vite',
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: { ignored: () => true } },
  optimizeDeps: {
    noDiscovery: true,
    include: [
      'react',
      'react-dom/client',
      'react/jsx-runtime',
      'peerjs',
      'three',
      'lucide-react',
      '@capacitor/core',
    ],
  },
  plugins: [
    {
      name: 'pull-fixture',
      configureServer(s) {
        s.middlewares.use('/viewport-qa', async (req, res) => {
          res.setHeader('Content-Type', 'text/html');
          res.end(
            await s.transformIndexHtml(
              '/viewport-qa',
              `<html><head><meta name="viewport" content="width=device-width,initial-scale=1"/></head><body style="margin:0"><div id="root" style="height:100dvh;position:relative"></div><script type="module" src="/${file}"></script></body></html>`,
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
  browser = process.env.PLAYWRIGHT_WEBKIT_EXECUTABLE
    ? await webkit.launch({
        executablePath: process.env.PLAYWRIGHT_WEBKIT_EXECUTABLE,
      })
    : await chromium.launch({
        executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || '/usr/bin/chromium',
        args: ['--no-sandbox'],
      });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const catalog = await vite.ssrLoadModule('/src/mini-games/traditional-games/catalog.ts');
  const games = Object.keys(catalog.TABLE_GAMES).filter(
    (game) =>
      !process.env.TABLE_VIEWPORT_GAMES ||
      process.env.TABLE_VIEWPORT_GAMES.split(',').includes(game),
  );
  const sizes = [
    { width: 390, height: 844 },
    { width: 844, height: 390 },
    { width: 320, height: 568 },
    { width: 568, height: 320 },
    { width: 1440, height: 900 },
  ];
  const model = await vite.ssrLoadModule('/src/mini-games/traditional-games/model.ts');
  let checked = 0;
  await page.goto('http://127.0.0.1:' + vite.httpServer.address().port + '/viewport-qa');
  const miniGameCards = page.locator('.mini-game-select-card');
  assert.deepEqual(
    await miniGameCards.evaluateAll((cards) =>
      cards.slice(0, 4).map((card) => [
        card.getAttribute('data-mini-game-id'),
        card.getAttribute('aria-label'),
      ]),
    ),
    [
      ['MUSIC_CREATOR', 'Learning Rogue Music Creator'],
      ['QUIZ_SHOW', 'Everyone’s Quiz'],
      ['CARD_CLUB', 'Card Club'],
      ['TRADITIONAL', 'Traditional Games of the World'],
    ],
  );
  await miniGameCards.filter({ has: page.locator('.mini-game-title[aria-label="Card Club"]') }).click();
  await page.locator('.card-club.cc-page-title').getByRole('button', { name: 'Play with CPU' }).waitFor();
  await page.locator('.card-club').getByRole('button', { name: 'Back', exact: true }).click();

  await page.locator('button[data-mini-game-id=TRADITIONAL]').click();
  const families = page.getByRole('group', { name: 'Game families' });
  const list = page.getByRole('group', { name: 'Domino rulesets' });
  const dominoHeading = page.getByRole('heading', { name: 'Choose domino rules' });
  const dominoButton = families.getByRole('button', { name: 'Dominoes', exact: true });
  const back = page.locator('.traditional-tables .tt-nav').getByRole('button', { name: 'Back', exact: true });

  await page.getByRole('button', { name: 'Play solo', exact: true }).click();
  assert.equal(await list.count(), 0);
  assert.equal(await page.getByRole('button', { name: 'Play against CPU', exact: true }).count(), 0);
  await dominoButton.click();
  await dominoHeading.waitFor();
  assert.equal(await families.count(), 0);
  await back.click();
  await families.waitFor();
  assert.equal(await list.count(), 0);
  await back.click();

  await page.getByRole('button', { name: 'Create online room', exact: true }).click();
  await page.getByRole('button', { name: 'Create room', exact: true }).click();
  const lobby = page.locator('.cc-lobby');
  const invite = lobby.getByRole('textbox', { name: 'Invite URL' });
  await invite.waitFor();
  const inviteUrl = await invite.inputValue();
  const startMatch = lobby.getByRole('button', { name: 'Start match', exact: true });
  assert(await startMatch.isDisabled());
  await dominoButton.click();
  await dominoHeading.waitFor();
  assert.equal(await lobby.count(), 0);
  await back.click();
  assert.equal(await invite.inputValue(), inviteUrl);
  await dominoButton.click();
  await list.getByRole('button', { name: 'Cyprus', exact: true }).click();
  assert.equal(await invite.inputValue(), inviteUrl);
  await lobby.getByRole('heading', { name: 'Cyprus' }).waitFor();
  assert(await startMatch.isEnabled());
  await back.click();

  for (const game of games) {
    await page.setViewportSize(sizes[0]);
    await page.getByRole('button', { name: 'Play solo', exact: true }).click();
    const family =
      game === 'crokinole'
        ? 'Crokinole'
        : game === 'goita'
          ? 'Goita'
          : game === 'peeper'
            ? 'Peeper'
            : 'Dominoes';
    await page.locator('.tt-families').getByRole('button', { name: family, exact: true }).click();
    if (game === 'competitive') {
      assert.equal(await list.getByRole('button').count(), model.DOMINO_GAMES.length);
      for (const viewport of [sizes[0], sizes[1], sizes[3]]) {
        await page.setViewportSize(viewport);
        const last = list.getByRole('button').last();
        await last.scrollIntoViewIfNeeded();
        assert(await last.isVisible());
        const bounds = await list.boundingBox();
        assert(bounds.height >= 150 && bounds.y + bounds.height <= viewport.height);
        assert(await back.isVisible());
        assert(await list.getByRole('button').evaluateAll((buttons) => buttons.every((button) => {
          const text = button.lastElementChild;
          return text.getBoundingClientRect().bottom <= button.getBoundingClientRect().bottom - 3;
        })), 'Every player-count label fits its ruleset card');
        await list.evaluate((container) => { container.scrollTop = 0; });
        await page.screenshot({ path: screenshots + '/domino-picker-' + viewport.width + '.png' });
      }
      await page.setViewportSize(sizes[0]);
      await page.getByRole('combobox', { name: 'Type', exact: true }).selectOption('tricks');
      assert.equal(await list.getByRole('button').count(), 4);
      await page.getByRole('checkbox', { name: 'Beginner', exact: true }).check();
      await list.getByRole('status').waitFor();
      await page.getByRole('combobox', { name: 'Type', exact: true }).selectOption('all');
      assert((await list.getByRole('button').count()) < model.DOMINO_GAMES.length);
      await page.getByRole('checkbox', { name: 'Beginner', exact: true }).uncheck();
      await page.getByRole('combobox', { name: 'Sort', exact: true }).selectOption('name');
      const titles = await list
        .getByRole('button')
        .evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-label')));
      assert.deepEqual(
        titles,
        [...titles].sort((a, b) => a.localeCompare(b, 'en')),
      );
      await page.getByRole('combobox', { name: 'Sort', exact: true }).selectOption('level');
    }
    if (family === 'Dominoes')
      await page
        .locator('.tt-variants')
        .getByRole('button', {
          name: catalog.TABLE_GAMES[game].title[1],
          exact: true,
        })
        .click();
    assert.equal(await list.count(), 0);
    const seats = page.locator('.tt-detail select');
    await seats.selectOption(
      (await seats.locator('option').last().getAttribute('value')) ??
        (await seats.locator('option').last().textContent()),
    );
    await page.getByRole('button', { name: 'Play against CPU', exact: true }).click();
    await page.locator('.tt-playing .tt-table-area').waitFor();
    if (game === 'goita') {
      await page.locator('.tt-goita-five').waitFor();
      await page.locator('.tt-last-play[data-event="five-shi"]').waitFor();
      await page.getByRole('button', { name: 'Play this deal', exact: true }).waitFor();
    }
    if (model.CLASSIC_DOMINO_GAMES.includes(game) && game !== 'forty-two') {
      for (let n = 0; n < 150 && (await page.locator('.tt-domino-map-tile').count()) < 3; n++) {
        const move = page.locator('.tt-hand [data-playable="true"]:enabled').first();
        if (await move.count()) await move.click();
        const end = page.locator('.tt-domino-ends button:enabled').first();
        if (await end.count()) await end.click();
        const draw = page.locator('.tt-play-actions button:enabled').first();
        if (await draw.count()) await draw.click();
        await page.waitForTimeout(160);
      }
      assert(
        (await page.locator('svg.tt-domino-map g.tt-domino-map-tile').count()) >= 3,
        game + ' should paint the played chain',
      );
    }
    for (const viewport of sizes) {
      if (
        !['competitive', 'mexican', 'peeper', 'goita', 'crokinole', 'forty-two'].includes(game) &&
        viewport.width !== 390 &&
        viewport.width !== 844
      )
        continue;
      await page.setViewportSize(viewport);
      await page.waitForFunction(() => {
        const main = document.querySelector('.tt-playing');
        return main && main.scrollHeight <= main.clientHeight + 1;
      });
      const seatCounts = await page.locator('.tt-seat').evaluateAll((seats) =>
        seats.map((seat) => {
          const badge = seat.querySelector('.table-hand-count');
          if (!badge || !/^\d+/.test(badge.textContent)) return false;
          const bounds = seat.getBoundingClientRect();
          const count = badge.getBoundingClientRect();
          return (
            count.width > 0 &&
            count.left >= bounds.left &&
            count.right <= bounds.right &&
            count.right <= innerWidth &&
            count.top >= bounds.top &&
            count.bottom <= bounds.bottom
          );
        }),
      );
      assert(seatCounts.length > 1 && seatCounts.every(Boolean), game + ': hand count clipped');
      const metrics = await page.evaluate(() => {
        const rect = (el) => {
          const r = el.getBoundingClientRect();
          return {
            x: r.x,
            y: r.y,
            right: r.right,
            bottom: r.bottom,
            width: r.width,
            height: r.height,
          };
        };
        const main = document.querySelector('.tt-playing');
        return {
          main: rect(main),
          area: rect(main.querySelector('.tt-table-area')),
          field: rect(main.querySelector('.tt-playfield, .tt-croki-board')),
          hand: main.querySelector('.tt-hand') ? rect(main.querySelector('.tt-hand')) : null,
          rows: [...main.querySelectorAll('.tt-goita-row')].map(rect),
        };
      });
      for (const [key, r] of Object.entries(metrics).filter(([k, v]) => k !== 'rows' && v)) {
        assert(
          r.x >= -1 &&
            r.y >= -1 &&
            r.right <= viewport.width + 1 &&
            r.bottom <= viewport.height + 1,
          game + ' ' + JSON.stringify(viewport) + ' ' + key + ': ' + JSON.stringify(r),
        );
      }
      assert(
        metrics.field.height >= 110,
        game + ' ' + JSON.stringify(viewport) + ': table too small ' + JSON.stringify(metrics),
      );
      if (metrics.hand && (await page.locator('.tt-hand > *').count()))
        assert(metrics.hand.height >= 35, game + ': hand clipped');
      for (const r of metrics.rows)
        assert(
          r.y >= metrics.field.y - 1 && r.bottom <= metrics.field.bottom + 1,
          'goita row clipped ' + JSON.stringify(metrics),
        );
      if (['competitive', 'mexican', 'peeper', 'goita', 'crokinole', 'forty-two'].includes(game))
        await page.screenshot({
          path: screenshots + '/' + game + '-' + viewport.width + '.png',
        });
      checked++;
    }
    await page.locator('.tt-playing .tt-nav').getByRole('button', { name: 'Back', exact: true }).click();
  }
  assert.deepEqual(errors, []);
  console.log(
    'PASS ' +
      checked +
      ' real match viewports across ' +
      games.length +
      ' rulesets; table, hands and controls stay on screen. Screenshots: ' +
      screenshots,
  );
} finally {
  await browser?.close();
  await vite.close();
  await fs.unlink(file).catch(() => {});
}
