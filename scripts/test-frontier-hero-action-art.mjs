import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync} from 'node:fs';
import sharp from 'sharp';
const fixtureBytes=await sharp('public/sprites/frontier-quarter/f1_walk.webp').resize(1024,1024,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';import {createRoot} from 'react-dom/client';
import {HeroActionSprite} from './HeroActionSprite';
import {HERO_ACTIONS,HERO_ACTION_ATLASES,validHeroActionAtlas,registeredHeroAction,heroActionPlan,activeHeroAction,heroActionFrame} from './heroActionArt';
import {battleTiming} from './battleFeedback';
const hero={side:'hero',cell:1},foe={side:'foe',index:0,cell:2},other={side:'foe',index:1,cell:3};
const point=p=>p.cell===1?{x:0,y:0}:p.cell===2?{x:50,y:25}:{x:-50,y:25};
const events=[{art:'slash',from:hero,to:foe,outcome:'hit',hp:-2},{art:'slash',from:hero,to:other,outcome:'hit',hp:-2,sharedStep:true},{art:'arcane',from:foe,to:hero,outcome:'miss'},{art:'guard',from:hero,to:hero,outcome:'power'},{art:'slash',from:foe,to:hero,outcome:'block',hp:-1},{art:'slash',from:other,to:hero,outcome:'hit',hp:-2}];
const cue={revision:82,events,...battleTiming(events)};
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const assets={file:'sprites/frontier-quarter/hero-actions/f1/strike.webp',sha256:'a'.repeat(64),cell:256,frames:[40,70,120,30],feet:Array.from({length:4},()=>Array.from({length:4},()=>[.49,.9])),standingFeet:Array.from({length:4},()=>[.5,.92])};
let cases=0;
for(const action of HERO_ACTIONS){
 const a={...assets,file:assets.file.replace('strike',action)};
 check(validHeroActionAtlas('f1',action,a),'valid '+action);cases++;
 for(const broken of [{...a,file:'https://example.com/a.webp'},{...a,sha256:'not-a-hash'},{...a,frames:[0,50]},{...a,feet:a.feet.slice(0,3)},{...a,standingFeet:[[-1,1],[.5,1],[.5,1],[.5,1]]},{...a,cell:999},{...a,feet:a.feet.map(row=>row.slice(1))}]){
  check(!validHeroActionAtlas('f1',action,broken),'reject malformed');cases++;
 }
 for(let row=0;row<4;row++){
  const c={action,facing:row,start:50,end:250,event:0};
  const first=heroActionFrame(a,c,50),last=heroActionFrame(a,c,249.9);
  check(first.col===0&&last.col===3&&first.row===row&&last.row===row,'frame bounds');
  check(Math.abs(first.x-2.56)<.001&&Math.abs(first.y-5.12)<.001,'foot anchor');cases++;
 }
 check(!registeredHeroAction('f1',action,{}),'missing art fallback');cases++;
}
for(const [id,entries] of Object.entries(HERO_ACTION_ATLASES))for(const [action,atlas] of Object.entries(entries))check(validHeroActionAtlas(id,action,atlas),'invalid production registration');
const clips=heroActionPlan(cue,0,point,7);
check(clips.filter(c=>c.action==='strike').length===1,'shared step does not replay attack');
check(clips.some(c=>c.action==='evade')&&clips.some(c=>c.action==='guard')&&clips.some(c=>c.action==='hurt'),'incoming reactions');
check(clips[0].facing===1,'attack actual target facing');
const cast={revision:83,events:[{art:'arcane',from:hero,to:other,outcome:'hit',hp:-1}],delays:[0],duration:640,alliesAct:false};
check(heroActionPlan(cast,0,point,8)[0].action==='cast'&&heroActionPlan(cast,0,point,8)[0].facing===2,'cast actual direction');
const fatal={revision:84,events:[{art:'slash',from:foe,to:hero,outcome:'hit',hp:-3}],delays:[0],duration:640,alliesAct:false,ending:{hp:3}};
const loss=heroActionPlan(fatal,2,point,9);
check(loss[0].action==='down'&&loss[0].end===640,'fatal pre-defeat HP');
check(activeHeroAction(loss,640)===undefined&&activeHeroAction(loss,200)?.action==='down','clip ends with cue');
const moved={revision:85,events:[{art:'wind',from:hero,to:{...hero,cell:2},outcome:'move'}],delays:[0],duration:640,alliesAct:false};
check(heroActionPlan(moved,0,point,9)[0].action==='move','move real cue');
check(heroActionPlan({...cue,events:[{art:'slash',from:foe,to:other,outcome:'hit',hp:-5}],delays:[0]},0,point,9).length===0,'no hero animation for unrelated actor');
check(activeHeroAction([{action:'strike',facing:0,start:0,end:200,event:0},{action:'hurt',facing:0,start:80,end:250,event:1}],100)?.action==='hurt','hurt priority');
window.cases=cases+9;
const root=createRoot(document.querySelector('main'));
window.run=(mode,motion=true,revision=100)=>{
 const atlasCue={revision,events:[{art:'slash',from:hero,to:foe,outcome:'hit',hp:-2}],delays:[0],duration:640,alliesAct:false};
 const catalog=mode==='valid'?{f1:{strike:assets}}:mode==='invalid'?{f1:{strike:{...assets,cell:384}}}:{};
 root.render(<div className="sa-quarter-combat" style={{width:220,height:180,position:'relative'}}><HeroActionSprite portrait="f1" direction={0} motion={motion} cue={atlasCue} point={point} hp={9} catalog={catalog}/></div>);
};
window.run('stand');
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference'}),errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{const path=new URL(r.request().url()).pathname;
   if(path==='/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><main></main>'});
   if(path.includes('hero-actions/')){requests.push(path);return r.fulfill({body:fixtureBytes,contentType:'image/webp'});}
   const file='public'+path;return existsSync(file)?r.fulfill({path:file}):r.abort();
  });
  await page.clock.install({time:new Date(2026,0,1)});
  await page.goto('http://localhost/');await page.addScriptTag({content:outputFiles[0].text});
  const hero=page.locator('.sa-quarter-hero');await hero.waitFor();
  assert.equal(await hero.getAttribute('viewBox'),'0 0 256 256');
  assert.equal(await hero.locator('image').getAttribute('href'),'/sprites/frontier-quarter/f1.webp');
  assert.equal(requests.length,0);
  assert((await page.evaluate(()=>window.cases))>=90);
  // Test-only registration points to the existing walking atlas.  This is
  // an isolated decoder/placement fixture, never a release action asset.
  await page.evaluate(()=>window.run('valid',true,101));
  await page.waitForFunction(()=>document.querySelector('[data-hero-action="strike"]'));
  const fixture=page.locator('[data-hero-action="strike"]');
  assert.equal(await fixture.getAttribute('data-hero-action-row'),'1');
  assert(Math.abs(Number(await fixture.locator('svg').getAttribute('x'))-2.56)<.001);
  await page.clock.runFor(350);
  assert.equal(await hero.getAttribute('data-hero-action'),null);
  await page.evaluate(()=>window.run('invalid',true,102));await page.clock.runFor(50);
  assert.equal(await hero.getAttribute('data-hero-action'),null);
  assert.equal(await hero.locator('image').getAttribute('href'),'/sprites/frontier-quarter/f1.webp');
  await page.evaluate(()=>window.run('valid',false,103));await page.clock.runFor(50);
  assert.equal(await hero.getAttribute('data-hero-action'),null);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>window.run('valid',true,104));await page.clock.runFor(150);
  assert.equal(await hero.getAttribute('data-hero-action'),null);
  assert.deepEqual(errors,[]);await page.close();
  console.log('Hero action art validation, empty release fallback, fixture playback/orientation, bad dimensions and reduced-motion',width,height,'PASS');
 }
}finally{await browser.close()}
