import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const KEY='learning_rogue_school_trpg_adventure_v1',dir='./src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {CALLINGS,ORIGINS} from '${dir}/content';
import {startAdventure,defaultCharacter,finishDefeat} from '${dir}/state';
import {adventureTransition as transition} from '${dir}/engine';
import {validTutorial} from '${dir}/clearingTutorialModel';
window.mount=(language='JAPANESE')=>createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode={language} onBack={()=>{}} problemMode="ADD_1DIGIT"/>);
window.checkModel=()=>{
 let checked=0;
 for(const calling of Object.keys(CALLINGS))for(const origin of Object.keys(ORIGINS))for(let seed=0;seed<3;seed++){
   let s=startAdventure({...defaultCharacter(),name:'Model',calling,origin},'tutorial-'+seed,true);
   const go=a=>{const n=transition(s,a);if(n===s||!validTutorial(n))throw Error('Rejected '+JSON.stringify(a)+' '+JSON.stringify(s.tutorial));s=n;};
   const reject=a=>{if(transition(s,a)!==s)throw Error('Accepted '+JSON.stringify(a));};
   reject({type:'travel',direction:0});reject({type:'tutorial-act'});reject({type:'life',activity:'gather'});
   go({type:'tutorial-step',direction:0});go({type:'tutorial-act'});
   const ration=s.goods.ration;
   go({type:'tutorial-step',direction:2});go({type:'tutorial-act'});
   if(s.goods.ration!==ration-1)throw Error('Meal not consumed');
   go({type:'tutorial-act'});
   if(!s.delve?.encounter||!s.delve.surface)throw Error('Not actual field combat');
   if(seed===2){s.hp=0;if(!finishDefeat(s)||s.fallenAt!==null||s.hp<=0||s.tutorial.stage!=='combat')throw Error('Training defeat not recoverable');go({type:'tutorial-act'});}
   for(let i=0;i<80&&s.delve;i++)go({type:'auto-combat',target:0});
   if(s.tutorial.stage!=='build'||s.counters.combats+s.counters.pacified<1)throw Error('Battle did not finish '+calling+' '+origin);
   const wood=s.goods.timber;go({type:'tutorial-act'});
   if(s.goods.timber!==wood-1)throw Error('Build cost missing');
   reject({type:'tutorial-act'});go({type:'tutorial-step',direction:2});go({type:'tutorial-step',direction:2});go({type:'tutorial-act'});
   if(s.tutorial.stage!=='complete'||s.surfaceTrip)throw Error('Graduation not clean');
   if(transition(s,{type:'tutorial-act'})!==s)throw Error('Repeat completion');
   checked++;
 }
 const old=startAdventure({...defaultCharacter(),name:'Old'},'old');
 if(old.tutorial!==undefined||!validTutorial(old))throw Error('Old save reentered tutorial');
 const invalid=structuredClone(old);invalid.tutorial={stage:'hack',cell:-1,direction:5};if(validTutorial(invalid))throw Error('Malformed data allowed');
 return checked;
};
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}',global:'globalThis'}});
const javascript=outputFiles.find(x=>x.path.endsWith('.js')).text,css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
const screenshots=process.env.SHOTS;if(screenshots)await mkdir(screenshots,{recursive:true});
const slot=p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)).slots[0],KEY);
const stage=(p,id)=>p.locator('[data-tutorial-stage='+id+']').waitFor();
const move=(p,d)=>p.locator('[data-tutorial-move="'+d+'"]').click();
const act=async(p,id)=>{
 const action=p.locator('[data-tutorial-act='+id+']');
 const button=await action.boundingBox(),hud=await p.locator('.sa-tutorial-hud').boundingBox(),pad=await p.locator('[data-field-pad=tutorial-move]').boundingBox();
 assert(button.height>=30&&button.y>=hud.y&&button.y+button.height<=hud.y+hud.height+1&&button.x>=pad.x+pad.width-1,'fixed visible action, no crowded/overlapping control');
 await action.click();
};
async function shot(p,name){if(screenshots)await p.screenshot({path:screenshots+'/tutorial-'+name+'.jpg',type:'jpeg',quality:85});}
try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
  await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;
    if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><main></main>'});
    if(existsSync(path))return r.fulfill({path});return r.fulfill({status:404,body:''});
  });
  await p.goto('http://localhost/');await p.addStyleTag({content:css});await p.addScriptTag({content:javascript});
  if(width===568)console.log('Tutorial model: real origin/calling/defeat routes',await p.evaluate(()=>window.checkModel()));
  const language=width===1200?'ENGLISH':'JAPANESE';
  await p.evaluate(lang=>window.mount(lang),language);
  await p.getByRole('button',{name:language==='ENGLISH'?'New character':'新しい主人公',exact:true}).click();
  await p.locator('form.sa-create input').first().fill('Tutorial proof');
  await p.locator('form.sa-create button[type=submit]').click();
  await stage(p,'walk');
  const map=await p.locator('.sa-tutorial-board').boundingBox(),pad=await p.locator('[data-field-pad=tutorial-move]').boundingBox();
  assert(map.width>=width*.94&&map.y+map.height<=pad.y&&pad.x<width*.08&&pad.y+pad.height<=height+1,'full width board and lower left pad '+JSON.stringify({width,height,map,pad}));
  assert.equal(await p.locator('.sa-nav').count(),0,'Town inaccessible before graduation');
  assert.equal((await slot(p)).tutorial.cell,12);
  await shot(p,'wake-'+width);
  if(width===1200)await p.keyboard.press('ArrowUp');else await move(p,0);
  await stage(p,'gather');await act(p,'gather');await stage(p,'meal');
  const beforeMeal=await slot(p);
  // Actual title and resume restores the lesson instead of starting over.
  await p.locator('.sa-status > button').first().click();await p.locator('.sa-frontier-journeys > button.sa-primary').first().click();
  await stage(p,'meal');assert.deepEqual((await slot(p)).tutorial,beforeMeal.tutorial);
  await move(p,2);await act(p,'meal');await stage(p,'combat');
  assert.equal((await slot(p)).goods.ration,beforeMeal.goods.ration-1);
  await shot(p,'combat-guide-'+width);await act(p,'combat');
  await p.locator('[data-quarter-combat]').waitFor();
  const continueButton=p.getByRole('button',{name:language==='ENGLISH'?'Continue to battle':'戦闘を始める',exact:true});
  if(await continueButton.isVisible())await continueButton.click();
  await shot(p,'real-battle-'+width);
  await stage(p,'build');
  const beforeBuild=await slot(p);await act(p,'build');await stage(p,'exit');
  assert.equal((await slot(p)).goods.timber,beforeBuild.goods.timber-1);
  await shot(p,'built-'+width);
  assert.equal(await p.locator('[data-tutorial-act=exit]').isEnabled(),false);
  await move(p,2);await move(p,2);await act(p,'exit');
  await p.locator('[data-tutorial-stage]').waitFor({state:'detached'});
  await p.locator('[data-town-view]').waitFor();
  await p.locator('[data-city-at-gate="0"]').waitFor();
  await shot(p,'first-town-gate-'+width);
  const complete=await slot(p);assert.equal(complete.tutorial.stage,'complete');assert.equal(complete.surfaceTrip,undefined);
  await p.locator('.sa-status > button').first().click();await p.locator('.sa-frontier-journeys > button.sa-primary').first().click();
  await p.locator('[data-town-view]').waitFor();
  await p.locator('[data-city-at-gate="0"]').waitFor();
  assert.equal(await p.locator('[data-tutorial-stage]').count(),0,'completed save must not reenter tutorial');
  assert.deepEqual(errors,[]);
  console.log('PASS actual new game wake, move, gather, resume, meal, combat, build, town and resume',width,height);await p.close();
 }
}finally{await browser.close()}
