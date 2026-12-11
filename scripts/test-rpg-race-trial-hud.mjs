import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright';

const cwd=fileURLToPath(new URL('../',import.meta.url));
const {outputFiles}=await build({
  stdin:{contents:`
    import React from 'react';
    import {createRoot} from 'react-dom/client';
    import {RaceTrialHud} from './src/rpg/createMode2/RaceTrialHud.tsx';
    const root=createRoot(document.getElementById('root'));
    window.buttons={start:0,retry:0,next:0};
    window.renderTrial=(state={})=>root.render(React.createElement(RaceTrialHud,{
      checkpoint:0,checkpoints:2,lap:1,laps:1,elapsedMs:0,status:'ready',
      onStart:()=>buttons.start++,onRetry:()=>buttons.retry++,onNext:()=>buttons.next++,
      ...state,
    }));
    window.renderTrial();
  `,resolveDir:cwd,loader:'tsx'},
  bundle:true,write:false,outfile:'hud.js',absWorkingDir:cwd,
  define:{'process.env.NODE_ENV':'"production"'},
});
const js=outputFiles.find(f=>f.path.endsWith('.js')).text;
const css=outputFiles.find(f=>f.path.endsWith('.css')).text;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??undefined,args:['--no-sandbox']});
try{
  for(const [size,language] of [
    [{width:1280,height:800},'JAPANESE'],
    [{width:390,height:844},'HIRAGANA'],
    [{width:844,height:390},'ENGLISH'],
    [{width:320,height:568},'ENGLISH'],
  ]){
    const page=await browser.newPage({viewport:size,hasTouch:size.width<1000});
    try{
      await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><div id="root"></div>');
      await page.addStyleTag({content:css});await page.addScriptTag({content:js});
      await page.getByRole('button',{name:'スタート'}).click();
      assert.equal(await page.evaluate(()=>buttons.start),1);
      await page.evaluate(languageMode=>window.renderTrial({
        languageMode,status:'running',checkpoint:1,lap:2,laps:2,elapsedMs:61700,notice:'respawn',
      }),language);
      await page.locator('[data-race-status=running]').waitFor();
      assert.match(await page.getByTestId('race-checkpoints').innerText(),/1 \/ 2/);
      assert.match(await page.getByTestId('race-laps').innerText(),/2 \/ 2/);
      assert.equal(await page.getByRole('timer').innerText(),'01:01.7');
      assert.equal(await page.getByRole('button').count(),0);
      await page.evaluate(languageMode=>window.renderTrial({
        languageMode,status:'finished',checkpoint:2,elapsedMs:74800,
      }),language);
      await page.locator('[data-race-status=finished]').waitFor();
      assert.match(await page.getByRole('status').innerText(),/ゴール|Finish/);
      assert.equal(await page.getByRole('timer').innerText(),'01:14.8');
      const buttons=page.getByRole('button');
      assert.equal(await buttons.count(),2);
      for(let i=0;i<2;i++){
        const button=buttons.nth(i);
        const rect=await button.boundingBox();
        assert.ok(rect&&rect.height>=44&&rect.x>=0&&rect.x+rect.width<=size.width);
        if(size.width<1000)await button.tap();else await button.click();
      }
      assert.deepEqual(await page.evaluate(()=>buttons),{start:1,retry:1,next:1});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
      await page.evaluate(()=>window.renderTrial({status:'finished',onNext:undefined,onRetry:undefined}));
      await page.getByRole('button').first().waitFor({state:'hidden'});
      console.log(language,size.width+'x'+size.height,'passed');
    }finally{await page.close();}
  }
}finally{await browser.close();}
