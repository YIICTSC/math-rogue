// Run from the repository root with Playwright Chromium or CHROMIUM_PATH.
import { build } from 'esbuild';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const { outputFiles } = await build({
  stdin: { loader:'tsx', resolveDir:process.cwd(), contents:`
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import UnitBoardModal from './src/components/UnitBoardModal';
    import { AtlasSearch } from './src/components/AtlasSearch';
    import { atlasSummary } from './src/data/subjects/atlas';
    function Demo() {
      const [mode, select] = React.useState('');
      return <>
        <AtlasSearch language="JAPANESE" onPick={(_, unit) => select(unit.mode)} />
        <UnitBoardModal open={!!mode} summary={atlasSummary(mode)}
          languageMode="JAPANESE" onClose={() => select('')} />
      </>;
    }
    createRoot(document.querySelector('main')).render(<Demo/>);
  ` },
  bundle:true, write:false, define:{'import.meta.env':'{"BASE_URL":"/"}','process.env.NODE_ENV':'"production"'},
});
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const p = await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  p.setDefaultTimeout(7000);
  await p.route('**/*', route => route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><main></main>'}));
  await p.goto('http://localhost/');
  if (process.env.BOARD_CSS) await p.addStyleTag({path:process.env.BOARD_CSS});
  await p.addScriptTag({content:outputFiles[0].text});
  await p.getByRole('button',{name:'百科を検索'}).tap();
  const search = p.getByRole('searchbox');
  await search.fill('動物と行動');
  await p.getByText('4 単元',{exact:true}).waitFor();
  await search.fill('らっこ');
  await p.getByRole('button',{name:/哺乳類の名人芸/}).tap();
  const buttons = p.locator('[data-gamepad-zone="unit-board-pages"]');
  const check = async index => {
    const label = await p.locator('[data-gamepad-modal]').innerText();
    assert(label.includes(index+' / 3'),label.slice(-170));
  };
  await check(1);
  for (const [width,height] of [[390,844],[844,390]]) {
    await p.setViewportSize({width,height});
    for (const [button,index] of [[1,2],[1,3],[0,2],[0,1]]) {
      await buttons.nth(button).tap();
      await check(index);
    }
  }
  await buttons.nth(1).click();
  await check(2);
  await buttons.first().press('Enter');
  await check(1);
  console.log('Atlas search and unit board touch, click and Enter passed');
} finally { await browser.close(); }
