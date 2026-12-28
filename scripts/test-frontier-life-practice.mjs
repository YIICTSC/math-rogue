import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {CharacterParameters} from './CharacterParameters';
import {LifePanel} from './Town';
import {adventureTransition as play} from './engine';
import {startAdventure,defaultCharacter} from './state';
import {LIFE_PRACTICE,lifePracticeCount,validLifePractice} from './lifePractice';
import {addressKey,dayAt,townAt} from './world';
import {BIOMES} from './content';
import {saveAdventure,loadAdventures,deleteAdventure} from './save';
const check=(v,m)=>{if(!v)throw Error(m)};
const fresh=id=>startAdventure({...defaultCharacter(),name:'Hana'},id);
const yieldFor=(s,id)=>id==='work'||id==='performance'?s.gold:id==='practice'?s.inspiration:s.goods[id==='survey'?'relic':id==='fish'?'fish':id==='gather'?BIOMES[townAt(s.location).biome].local:BIOMES[townAt(s.location).biome].local==='fish'?'fish':'grain'];
function candidate(s,id,want){
 for(let seed=1;seed<2000;seed++){
  const a=structuredClone(s);a.rng=seed;a.lifePractice=undefined;
  const b=play(a,{type:'life',activity:id});
  if(b!==a&&((lifePracticeCount(b,id)>0)===want))return seed;
 }
 throw Error('no check seed '+id+' '+want);
}
let modelCases=0;
for(const id of Object.keys(LIFE_PRACTICE)){
 let s=fresh('proof-'+id);
 check(validLifePractice(undefined,s.time),'old slot accepted');
 for(let n=0;n<3;n++){
  s.time=24*n+9;s.lastMealAt=s.time;s.fatigue=0;s.lastGather=null;s.inspiration=0;
  if(id==='survey'){s.location={...s.location,x:n};s.knownTowns[addressKey(s.location)]=s.location}
  s.rng=candidate(s,id,false);const loss=play(s,{type:'life',activity:id});check(lifePracticeCount(loss,id)===n,'failure no credit');
  s.rng=candidate(s,id,true);const control=structuredClone(s);control.lifePractice=undefined;
  const a=play(s,{type:'life',activity:id}),b=play(control,{type:'life',activity:id});
  check(lifePracticeCount(a,id)===n+1,'success one credit');check(yieldFor(a,id)===yieldFor(b,id),'threshold action unchanged');
  s=a;modelCases++;
  if(id==='work'||id==='performance'||id==='practice'){s.rng=candidate(s,id,true);const same=play(s,{type:'life',activity:id});check(lifePracticeCount(same,id)===n+1,'same day not double counted');s=same;}
 }
 s.time=81;s.lastMealAt=s.time;s.lastGather=null;s.fatigue=0;s.inspiration=0;
 if(id==='survey'){s.location={...s.location,x:3};s.knownTowns[addressKey(s.location)]=s.location}
 s.rng=candidate(s,id,true);const plain=structuredClone(s);plain.lifePractice=undefined;
 const a=play(s,{type:'life',activity:id}),b=play(plain,{type:'life',activity:id});
 check(yieldFor(a,id)-yieldFor(b,id)===(id==='work'||id==='performance'?2:1),'mastered actual bonus '+id);
 check(lifePracticeCount(a,id)===3,'cap mastered');check(saveAdventure(a,null)==='saved','practice save');
 const back=loadAdventures().find(x=>x.id===a.id);check(back&&lifePracticeCount(back,id)===3,'practice load');
 check(!validLifePractice({[id]:{days:4,lastDay:4}},s.time)&&!validLifePractice({[id]:{days:3,lastDay:999}},s.time)&&!validLifePractice({invalid:{days:1,lastDay:1}},s.time),'forged mastery denied');
 deleteAdventure(a.id);modelCases++;
}
const root=createRoot(document.querySelector('main'));
let s=fresh('life-practice-ui'),lang=0,inspect=false;
function draw(){root.render(<><button id="params" onClick={()=>{inspect=!inspect;draw()}}>Parameters</button><button id="reload" onClick={()=>{const expected=loadAdventures().find(x=>x.id===s.id)?.revision??null;check(saveAdventure(s,expected)==='saved','actual save');s=loadAdventures().find(x=>x.id===s.id);draw()}}>Save/reload</button><LifePanel state={s} t={v=>v[lang]??v[0]} send={send} lesson={()=>{}}/>{inspect&&<CharacterParameters s={s} initial="hero" t={v=>v[lang]??v[0]} close={()=>{inspect=false;draw()}}/>}</>)}
function send(action){const next=play(s,action);if(next===s)return false;s=next;draw();return true}
window.snapshot=()=>({days:lifePracticeCount(s,'work'),day:dayAt(s.time),gold:s.gold,revision:s.revision,cases:modelCases});
window.lang=n=>{lang=n;draw()};draw();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#172d30;color:white}main{padding:8px;max-width:970px;margin:auto}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});return existsSync(path)?r.fulfill({path}):r.abort()});
  await p.goto('http://localhost/');for(const css of ['adventure.css','frontierLayout.css','frontierParameters.css'])await p.addStyleTag({path:dir+'/'+css});await p.addScriptTag({content:outputFiles[0].text});
  await p.locator('#params').waitFor();assert.equal((await p.evaluate(()=>window.snapshot())).cases,28);
  const click=async(label)=>{const before=(await p.evaluate(()=>window.snapshot())).revision;await p.getByRole('button',{name:label,exact:false}).first().tap();await p.waitForFunction(v=>window.snapshot().revision>v,before)};
  for(let target=1;target<=3;target++){
   let count=(await p.evaluate(()=>window.snapshot())).days;
   if(target>1){const day=(await p.evaluate(()=>window.snapshot())).day;await p.getByRole('button',{name:'住まい',exact:true}).tap();while((await p.evaluate(()=>window.snapshot())).day===day)await click('8時間、時間を進める');await p.getByRole('button',{name:'仕事',exact:true}).tap()}
   for(let i=0;i<12&&count<target;i++){await click('町で働く');count=(await p.evaluate(()=>window.snapshot())).days}
   assert.equal(count,target);
  }
  await p.locator('#reload').tap();assert.equal((await p.evaluate(()=>window.snapshot())).days,3);
  await p.locator('#params').tap();await p.getByRole('button',{name:'暮らしの実践',exact:true}).tap();const panel=p.locator('[data-life-practice]');await panel.waitFor();assert.equal(await panel.locator('[data-life-practice-row]').count(),7);assert.equal(await panel.locator('[data-life-practice-row="work"]').getAttribute('data-mastered'),'true');
  assert.match(await panel.locator('[data-life-practice-row="work"]').textContent(),/3\/3/);
  if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.screenshot({path:process.env.SHOTS+'/life-practice-'+width+'.jpg',type:'jpeg'});}
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  await p.evaluate(()=>window.lang(1));await p.getByText('Life practice',{exact:true}).last().waitFor();assert.match(await panel.locator('[data-life-practice-row="work"]').textContent(),/Successful shifts pay \+2 G/);
  await p.evaluate(()=>window.lang(2));await p.getByText('くらしの じっせん',{exact:true}).last().waitFor();assert.deepEqual(errors,[]);await p.close();
  console.log('PASS 28 models and real life practice / 3 distinct days / save / localized UI',width,height);
 }
}finally{await browser.close()}
