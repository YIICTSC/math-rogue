import {strict as assert} from 'node:assert';
import {spawn} from 'node:child_process';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from 'playwright';

const port = process.env.TEST_PORT || '5302';
const url = 'http://127.0.0.1:' + port;
const fixture = await mkdtemp(path.resolve('.hero-builder-fixture-'));
const vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', port, '--host', '127.0.0.1', '--strictPort'], {stdio: 'ignore'});
let browser;
try {
  await writeFile(path.join(fixture, 'index.html'), '<meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><div id="root"></div><script type=module src="./fixture.tsx"></script>');
  await writeFile(path.join(fixture, 'fixture.tsx'), `
import React from 'react';
import {createRoot} from 'react-dom/client';
import HeroBuilder from '/src/rpg/HeroBuilder';
import '/src/styles.css';
import '/src/rpg/rpg.css';
import '/src/rpg/life.css';
import '/src/rpg/social.css';
function App(){
  const [open,setOpen]=React.useState(true);
  const initial=JSON.parse(localStorage.getItem('fixture-saved') || 'null');
  return open ? <HeroBuilder initial={initial} onClose={()=>setOpen(false)} onSave={h=>localStorage.setItem('fixture-saved',JSON.stringify(h))}/> : <button onClick={()=>setOpen(true)}>再編集</button>;
}
createRoot(document.getElementById('root')!).render(<App/>);
`);
  const target=url+'/'+path.basename(fixture)+'/index.html';
  let ready=false;
  for(let i=0;i<80&&!ready;i++){
    try{ready=(await fetch(target)).ok;}catch{}
    if(!ready) await new Promise(r=>setTimeout(r,250));
  }
  assert(ready,'Vite failed to serve the fixture');
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-gpu']});
  for(const [width,height] of [[1280,800],[390,844],[844,390]]){
    const page=await browser.newPage({viewport:{width,height}});
    try {
      await page.goto(target,{waitUntil:'domcontentloaded',timeout:45000});
      const dialog=page.getByRole('dialog');
      const button=(name)=>dialog.getByRole('button',{name,exact:true});
      const name=dialog.getByText('主人公の名前',{exact:true}).locator('input');
      await button('見た目').waitFor();
      assert.equal(await button('見た目').getAttribute('aria-pressed'),'true');
      await name.fill('試験ヒーロー');
      await button('動き').click();
      assert(await button('攻撃 0/4').isVisible());
      await button('ボイス').click();
      assert(await button('ボイスを試聴').isVisible());
      await button('見た目').click();
      assert.equal(await name.inputValue(),'試験ヒーロー');

      const png=await page.evaluate(()=>{
        const canvas=document.createElement('canvas');
        canvas.width=32;canvas.height=64;
        canvas.getContext('2d').fillRect(4,4,24,56);
        return canvas.toDataURL('image/png').split(',')[1];
      });
      await dialog.getByText('立ち絵を選ぶ',{exact:true}).locator('input').setInputFiles({name:'demo.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
      await button('この画像を登録').click();
      await dialog.locator('.rpg-hero-preview img').waitFor();
      await button('保存してこの主人公を使う').click();
      const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('fixture-saved')));
      assert.equal(saved.name,'試験ヒーロー');
      assert.equal(saved.version,1);
      assert.equal(Object.keys(saved.frames).length,6);
      for(const images of Object.values(saved.frames)) assert.deepEqual(images,[saved.portrait]);
      await page.getByRole('button',{name:'再編集',exact:true}).click();
      assert.equal(await name.inputValue(),'試験ヒーロー');
      assert.equal(await dialog.locator('.rpg-hero-preview img').getAttribute('src'),saved.portrait);
      console.log('Hero Builder saved v1 and reopened:',width,height);
    } finally {await page.close();}
  }
} finally {
  await browser?.close();
  vite.kill();
  await rm(fixture,{recursive:true,force:true});
}
