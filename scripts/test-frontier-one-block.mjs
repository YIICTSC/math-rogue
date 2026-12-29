import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const KEY='learning_rogue_frontier_one_block_v1';
const NORMAL='learning_rogue_school_trpg_adventure_v1';
const dir='./src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {startOneBlock,oneBlockTransition as step,validOneBlock,CORE,saveOneBlock,loadOneBlock,neighbors,tileLimit,stockLimit} from '${dir}/oneBlockState';
import {defaultCharacter} from '${dir}/state';
window.modelTest=()=>{
 const old=localStorage.getItem('${KEY}');
 const s=startOneBlock({...defaultCharacter(),name:'Hana'},'model');
 function ok(a){if(!validOneBlock(a))throw Error('invalid model state');return a;}
 function next(a,b){const n=step(a,b);if(a===n)throw Error('rejected valid action '+JSON.stringify(b));return ok(n);}
 let p=ok(s);
 if(step(p,{type:'move',cell:'1,0'})!==p||step(p,{type:'floor',cell:'2,0',surface:'soil'})!==p||step(p,{type:'floor',cell:'1,0',surface:'soil'})!==p)throw Error('void move or free build');
 p=next(p,{type:'gather'});
 if(p.stock.soil!==3||p.stock.wood!==3||p.gathers!==1||p.time!==9)throw Error('first gathering');
 for(const cell of ['1,0','0,1','-1,0'])p=next(p,{type:'floor',cell,surface:'soil'});
 if(p.stock.soil!==0||Object.keys(p.tiles).length!==4||tileLimit(p)!==9)throw Error('expansion');
 p=next(p,{type:'fixture',cell:'1,0',fixture:'workbench'});
 if(tileLimit(p)!==49||p.stock.wood!==0||p.stock.stone!==0)throw Error('workbench gate');
 if(step(p,{type:'move',cell:'1,0'})!==p)throw Error('fixture passable');
 p=next(p,{type:'gather'});p=next(p,{type:'make-planks'});p=next(p,{type:'fixture',cell:'0,1',fixture:'chest'});
 if(stockLimit(p)!==999)throw Error('storage');
 p=next(p,{type:'fixture',cell:'-1,0',fixture:'garden'});p=next(p,{type:'plant',cell:'-1,0'});
 if(step(p,{type:'harvest',cell:'-1,0'})!==p)throw Error('early harvest');
 p=next(p,{type:'rest'});p=next(p,{type:'rest'});p=next(p,{type:'harvest',cell:'-1,0'});
 if(p.crops!==1||p.stock.seed!==2||p.stock.grain!==5||tileLimit(p)!==289)throw Error('crop yield');
 const disconnected=structuredClone(p);disconnected.tiles['8,8']={surface:'soil'};
 if(validOneBlock(disconnected))throw Error('disconnected save accepted');
 if(!validOneBlock(JSON.parse(JSON.stringify(p))))throw Error('valid roundtrip rejected');
 const learned=next(p,{type:'lesson',correct:3}); if(learned.stock.soil!==p.stock.soil+1||step(learned,{type:'lesson',correct:3})!==learned)throw Error('daily study bonus');
 if(saveOneBlock(p,null)!=='saved'||loadOneBlock()?.revision!==p.revision)throw Error('save/load');
 const n=next(p,{type:'gather'});
 if(saveOneBlock(n,p.revision+1)!=='changed'||saveOneBlock(n,p.revision)!=='saved')throw Error('revision gate');
 if(old===null)localStorage.removeItem('${KEY}');else localStorage.setItem('${KEY}',old);
 return true;
};
window.mount=()=>createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode="JAPANESE" onBack={()=>{window.closed=true}} problemMode="ADD_1DIGIT"/>);
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}',global:'globalThis'}});
const javascript=outputFiles.find(x=>x.path.endsWith('.js')).text;
const css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
const shotDir=process.env.SHOTS;
if(shotDir)await mkdir(shotDir,{recursive:true});
async function report(name,page) {
 await page.evaluate(()=>Promise.all([...document.querySelectorAll('[data-one-block] image,[data-one-block] img')].map(node=>{
   const i=new Image();i.src=node instanceof SVGImageElement?node.href.baseVal:node.src;return i.decode();
 })));
 if(shotDir)await page.screenshot({path:`${shotDir}/one-block-${name}.jpg`,type:'jpeg',quality:86});
 if(process.env.GITHUB_ACTIONS==='true'){const jpg=await page.screenshot({type:'jpeg',quality:80});for(const chunk of jpg.toString('base64').match(/.{1,3000}/g))console.log('FrontierView-one-block-'+name+' '+chunk);}
}
try{
 const pages=[];
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true});pages.push(p);
  p.on('pageerror',e=>console.error('PAGE',e));
  await p.route('**/*',async route=>{
   const path=new URL(route.request().url()).pathname;
   const file='public'+path;
   if(path==='/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width, initial-scale=1"><main></main>'});
   if(existsSync(file)&&/\.webp$/.test(file))return route.fulfill({path:file,contentType:'image/webp'});
   return route.fulfill({status:404,body:''});
  });
  await p.goto('http://localhost/');
  await p.addStyleTag({content:css});
  await p.addScriptTag({content:javascript});
  assert(await p.evaluate(()=>window.modelTest()));
  await p.evaluate(()=>window.mount());
  await p.locator('[data-ob-entry]').waitFor();
  const titleButton=await p.locator('[data-ob-entry]').boundingBox();
  assert(titleButton.y+titleButton.height<=height,'title One Block clipped');
  await p.locator('[data-ob-entry]').tap();
  await p.getByRole('textbox',{name:'名前'}).fill('アオ');
  await p.getByRole('button',{name:'この主人公で冒険を始める'}).tap();
  await p.locator('[data-one-block]').waitFor();
  assert.equal(await p.locator('[data-one-block]').getAttribute('data-ob-count'),'1');
  assert.equal(await p.locator('[data-ob-move]:enabled').count(),0);
  const board=await p.locator('.ob-sky').boundingBox(),pad=await p.locator('[data-field-pad=ob-move]').boundingBox(),panel=await p.locator('.ob-controls').boundingBox();
  assert(board.width>=width*.94&&board.y+board.height<=pad.y,'full-width island board above controls');
  assert(pad.x<width*.08&&pad.y+pad.height>=height-14&&pad.x+pad.width<=panel.x+1,'left-bottom island pad, no overlapping action panel');

  assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),null);
  async function choose(cell){await p.locator('[data-ob-select="'+cell+'"]').tap();}
  async function action(kind){const b=p.locator('[data-ob-action="'+kind+'"]');await b.scrollIntoViewIfNeeded();assert(await b.isEnabled(),'expected enabled '+kind+' '+width+'x'+height);await b.tap();}
  if(width===390)await report('initial-portrait',p);
  await action('gather');
  for(const cell of ['1,0','0,1','-1,0']){await choose(cell);await action('expand');}
  await choose('1,0');await action('workbench');
  if(width===1200)await report('workbench-desktop',p);
  await action('gather');await action('planks');
  await choose('0,1');await action('chest');
  await choose('-1,0');await action('garden');await action('plant');
  await action('rest');await action('rest');await action('harvest');
  await p.locator('[data-ob-tab=goals]').tap();
  assert.equal(await p.locator('[data-ob-goal][data-done]').count(),5);
  await p.locator('[data-ob-tab=stock]').tap();
  assert.equal(await p.locator('[data-ob-stock=grain]').innerText(),'5');
  const saved=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
  assert.equal(saved.character.name,'アオ');
  assert.equal(Object.keys(saved.tiles).length,4);
  assert.equal(saved.crops,1);
  // More land and actual movement after the first goal chain.
  await p.locator('[data-ob-tab=actions]').tap();
  await action('gather');
  await choose('0,-1');await action('expand');
  await action('walk');
  assert.equal(await p.locator('[data-ob-player]').getAttribute('data-ob-player'),'0,-1');
  await choose('0,-2');await action('expand');
  await action('walk');
  await p.locator('[data-ob-tab=goals]').tap();
  await report(width+'x'+height,p);
  if(width===1200){
    const before=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)).stock.soil,KEY);
    await p.locator('[data-ob-tab=actions]').tap();
    await action('study');
    const question=p.locator('[data-adventure-problem] .basic-challenge-question h3');
    await question.waitFor();
    const nums=(await question.innerText()).match(/\d+/g).map(Number);
    assert.equal(nums.length,2);
    await p.locator('[data-adventure-problem] .basic-challenge-options').getByRole('button',{name:String(nums[0]+nums[1]),exact:true}).click();
    await p.locator('[data-adventure-problem]').waitFor({state:'detached'});
    assert.equal(await p.evaluate(key=>JSON.parse(localStorage.getItem(key)).stock.soil,KEY),before+1);
  }
  // Return title and resume persistent island; ordinary save remains independent.
  await p.getByRole('button',{name:'タイトルへ',exact:true}).tap();
  await p.locator('[data-ob-entry]').waitFor();
  assert.match(await p.locator('[data-ob-entry]').innerText(),/アオ.*続きから/s);
  await p.locator('[data-ob-entry]').tap();
  await p.locator('[data-one-block]').waitFor();
  assert.equal(await p.locator('[data-one-block]').getAttribute('data-ob-count'),'6');
  assert.equal(await p.locator('[data-ob-player]').getAttribute('data-ob-player'),'0,-2');
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),null);
  const box=await p.locator('.ob-workspace').boundingBox();
  assert(box.y+box.height<=height+1,'workspace overflow');
  console.log('One Block real Frontier title → create → gather → craft → crop → expand → title → resume',width,height);
  await p.close();
 }
}finally{await browser.close();}
