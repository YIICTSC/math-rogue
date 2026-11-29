import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const dir='tmp/compact-workshop-qa';await fs.mkdir(dir,{recursive:true});
await fs.writeFile(dir+'/index.html','<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/compact-workshop.tsx"></script>');
let server,browser;
try{
 server=await createServer({cacheDir:'node_modules/.vite-compact-workshop',server:{port:4257,host:'127.0.0.1',strictPort:true,hmr:false},logLevel:'error'});
 await server.listen();browser=await chromium.launch();
 const page=await browser.newPage({viewport:{width:844,height:390}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4257/'+dir+'/index.html');
 const dialog=page.getByRole('dialog',{name:'建築工房'});await dialog.waitFor();
 const counts=await page.evaluate(()=>({materials:window.workshopQA.materials,recipes:window.workshopQA.recipes}));
 assert.equal(await dialog.locator('.voxel-material-grid .voxel-slot').count(),counts.materials);
 await dialog.locator('[data-material="birch_stairs"]').click();
 assert.match(await dialog.locator('.voxel-selection h3').innerText(),/白樺/);
 await dialog.getByRole('button',{name:'詳細を閉じる'}).click();
 await dialog.getByRole('button',{name:'クラフト',exact:true}).click();
 assert.equal(await dialog.locator('.voxel-recipe-grid article').count(),counts.recipes);
 assert.equal(await dialog.getByRole('combobox',{name:'作成回数'}).count(),0);
 const recipe=dialog.locator('[data-recipe="plank"] .voxel-slot');
 await recipe.click();
 assert.match(await dialog.locator('.voxel-selection h3').innerText(),/木の板/);
 const before=await page.evaluate(()=>window.workshopQA.world.players.local.life.bag.plank);
 await dialog.getByRole('button',{name:'作る',exact:true}).click();
 await page.waitForFunction(n=>window.workshopQA.world.players.local.life.bag.plank===n+4,before);
 for(const [width,height] of [[320,568],[390,844],[667,375],[844,390],[1024,768],[1366,768]]){
  await page.setViewportSize({width,height});
  const metrics=await dialog.evaluate(el=>{const nav=el.querySelector('nav'),list=el.querySelector('.voxel-inventory-list'),slot=el.querySelector('.voxel-slot');return {navRows:new Set([...nav.children].map(c=>Math.round(c.getBoundingClientRect().top))).size,listHeight:list.clientHeight,slotHeight:slot.getBoundingClientRect().height,dialogWidth:el.clientWidth,scrollWidth:el.scrollWidth}});
  assert.equal(metrics.navRows,1,JSON.stringify(metrics));
  assert(metrics.listHeight>=metrics.slotHeight*2,JSON.stringify(metrics));
  assert(metrics.scrollWidth<=metrics.dialogWidth+1,JSON.stringify(metrics));
  await page.screenshot({path:dir+'/'+width+'x'+height+'.png'});
 }
 await dialog.getByRole('textbox',{name:'素材を検索'}).fill('滑空翼');
 assert.equal(await dialog.locator('[data-recipe="glider_wing"]').count(),1);
 assert.equal(await dialog.locator('[data-recipe="glider_wing"] svg').getAttribute('data-item-art'),'resource');
 await dialog.getByRole('button',{name:'建材',exact:true}).click();
 await dialog.locator('[data-material="birch_stairs"]').click();
 await dialog.getByRole('button',{name:'登録',exact:true}).click();
 assert.equal(await page.evaluate(()=>window.workshopQA.chosen),'birch_stairs');
 assert.deepEqual(errors,[]);
 console.log('PASS: compact inventory, selection, crafting, search, responsive layout and assign');
}finally{await browser?.close();await server?.close();}
