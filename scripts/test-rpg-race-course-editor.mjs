import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright';

const {outputFiles}=await build({
  stdin:{contents:`
    import React from 'react';
    import {createRoot} from 'react-dom/client';
    import {RaceCourseEditor} from './src/rpg/createMode2/RaceCourseEditor.tsx';
    const root=createRoot(document.querySelector('#root'));
    window.setup=(languageMode)=>{
      window.course={start:null,goal:null,checkpoints:[]};
      window.config={languageMode,currentPosition:{x:3.5,y:8,z:-1.5},maxCheckpoints:2};
      draw();
    };
    window.draw=()=>root.render(React.createElement(RaceCourseEditor,{
      ...config,value:course,onChange:(next)=>{window.course=next;draw();}
    }));
  `,resolveDir:fileURLToPath(new URL('../',import.meta.url)),loader:'tsx'},
  bundle:true,write:false,outfile:'course.js',define:{'process.env.NODE_ENV':'"production"'},
});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??undefined,args:['--no-sandbox']});
try{
  for(const [viewport,language] of [[{width:1280,height:800},'JAPANESE'],[{width:390,height:844},'HIRAGANA'],[{width:844,height:390},'ENGLISH'],[{width:320,height:568},'ENGLISH']]){
    const page=await browser.newPage({viewport,hasTouch:viewport.width<1000});
    try{
      await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><div id="root"></div>');
      await page.addStyleTag({content:outputFiles.find(f=>f.path.endsWith('.css')).text});
      await page.addScriptTag({content:outputFiles.find(f=>f.path.endsWith('.js')).text});
      await page.evaluate(lang=>setup(lang),language);
      const action=(name)=>page.getByRole('button',{name,exact:typeof name==='string'});
      async function hit(name){
        const locator=action(name);
        if(viewport.width<1000)await locator.tap();else await locator.click();
      }
      async function enter(x,y,z){
        for(const [axis,v] of Object.entries({X:x,Y:y,Z:z}))await page.getByRole('textbox',{name:axis,exact:true}).fill(String(v));
        await hit(/^(座標で置く|ざひょうで おく|Set coordinates)$/);
      }
      await hit(/^(現在地に置く|いまいる ばしょに おく|Use current position)$/);
      assert.deepEqual(await page.evaluate(()=>course.start),{x:3.5,y:8,z:-1.5});
      const add=/^＋ /;
      await hit(add);
      await enter(4,8,1.5);
      await page.getByRole('alert').waitFor();
      assert.equal(await page.evaluate(()=>course.checkpoints.length),0);
      await enter(4.5,8.2,1.5);
      await page.getByRole('alert').waitFor();
      assert.equal(await page.evaluate(()=>course.checkpoints.length),0);
      await enter(4.5,8,1.5);
      await hit(add);
      await enter(5.5,8,1.5);
      assert.equal(await action(add).isDisabled(),true);
      await hit(/^↑ /);
      assert.deepEqual(await page.evaluate(()=>course.checkpoints.map(p=>p.x)),[5.5,4.5]);
      await hit(/^(削除|けす|Remove)$/);
      assert.deepEqual(await page.evaluate(()=>course.checkpoints.map(p=>p.x)),[4.5]);
      await hit(/^(ゴール|Finish) ·/);
      await enter(3.5,8,-1.5);
      await page.getByRole('alert').waitFor();
      assert.equal(await page.evaluate(()=>course.goal),null);
      await enter(7.5,9,1.5);
      assert.deepEqual(await page.evaluate(()=>course.goal),{x:7.5,y:9,z:1.5});
      await page.evaluate(()=>{config={...config,disabled:true,errors:['Outside course']};draw();});
      await page.getByRole('alert').getByText('Outside course').waitFor();
      assert.equal(await action(/^(座標で置く|ざひょうで おく|Set coordinates)$/).isDisabled(),true);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
      console.log(language,viewport.width+'x'+viewport.height,'passed');
    }finally{await page.close();}
  }
}finally{await browser.close();}
