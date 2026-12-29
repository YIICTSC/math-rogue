import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {mkdirSync,existsSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import {createRoot} from 'react-dom/client';
import {workshopRows,workshopMatch} from './WorkshopCatalog';
import {LifePanel} from './Town';
import {startAdventure,defaultCharacter} from './state';
import {adventureTransition as play} from './engine';
import {saveAdventure,loadAdventures} from './save';
import {addressKey} from './world';
const root=createRoot(document.querySelector('main'));
let s,lang=1;
const render=()=>root.render(<LifePanel state={s} send={send} t={v=>v[lang]??v[0]} destination='craft' lesson={()=>{}}/>);
const send=a=>{const prev=s;s=play(s,a);if(s!==prev){if(saveAdventure(s,prev.revision)!=='saved')throw Error('save');render()}return prev!==s};
const fresh=()=>{const a=startAdventure({...defaultCharacter(),calling:'scout',name:'Aoi',deathRule:'return-town'},'recipe-proof');Object.keys(a.goods).forEach(g=>a.goods[g]=0);a.goods.herb=6;a.goods.grain=3;a.goods.fish=3;a.goods.thread=1;a.goods.timber=3;a.goods.ore=4;return a};
window.reset=()=>{localStorage.clear();s=fresh();if(saveAdventure(s,null)!=='saved')throw Error('initial save');render()};
window.setLang=n=>{lang=n;render()};
window.state=()=>({revision:s.revision,hp:s.hp,time:s.time,goods:s.goods,gear:s.gear,counters:s.counters});
window.reload=()=>{s=loadAdventures()[0];render()};
window.model=()=>{const a=fresh(),rows=workshopRows(a);if(rows.length!==31||!workshopMatch(rows[0],'ヤクソウ')||!workshopMatch(rows[0],'HERBS'))throw Error('catalog');
 const invalid=[0,11,-2,2.5,NaN,99].every(count=>play(a,{type:'craft',recipe:'tonic',count})===a);
 if(!invalid||play(a,{type:'craft',recipe:'tonic',count:4})!==a||play(a,{type:'craft',recipe:'weapon',count:2})!==a||play(a,{type:'craft',recipe:'tonic',worker:'fake',count:2})!==a)throw Error('batch guard');
 const b=play(a,{type:'craft',recipe:'tonic',count:3}),single=Array.from({length:3}).reduce(x=>play(x,{type:'craft',recipe:'tonic'}),a);
 for(const key of ['time','goods','counters','experience','hp','focus','fatigue'])if(JSON.stringify(b[key])!==JSON.stringify(single[key]))throw Error('batch mismatch '+key);
 const locked=play(a,{type:'fabricate',recipe:'stew'});if(locked!==a)throw Error('locked');
 const hungry=fresh();hungry.hp=1;hungry.lastMealAt=hungry.time-23;hungry.goods.herb=20;const after=play(hungry,{type:'craft',recipe:'tonic',count:10});if(after.counters.crafted>=10||after.goods.herb>=20||after.defeats!==hungry.defeats+1)throw Error('defeat not stopped '+JSON.stringify({crafted:after.counters.crafted, herb:after.goods.herb, defeats:after.defeats, prior:hungry.defeats, hp:after.hp}));
 return true};
window.reset();
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true});
try{for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1200,850]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.route('**/*',r=>{const f='public'+new URL(r.request().url()).pathname;return f==='public/'?r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}main{height:100dvh;overflow:auto;padding:8px;box-sizing:border-box}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'}):existsSync(f)?r.fulfill({path:f}):r.abort()});
 await p.goto('http://local.test/');for(const css of ['adventure','frontierLayout','workshopCatalog'])await p.addStyleTag({path:dir+'/'+css+'.css'});await p.addScriptTag({content:outputFiles[0].text});
 await p.locator('[data-recipe-search]').waitFor();assert(await p.evaluate(()=>window.model()));
 const rows=p.locator('[data-recipe-id]');assert.equal(await rows.count(),31);
 const tonic=p.locator('[data-recipe-id=basic-tonic]');
 await p.locator('[data-recipe-search]').fill('ヤクソウ');await tonic.waitFor();
 await tonic.locator('[data-recipe-batch]').selectOption('4');assert.equal(await tonic.getAttribute('data-craftable'),'false');
 assert.equal(await tonic.locator('[data-recipe-material=herb] b').textContent(),'6/8');
 await p.locator('[data-recipe-ready]').check();assert.equal(await tonic.count(),0);
 await p.locator('[data-recipe-ready]').uncheck();await tonic.locator('[data-recipe-batch]').selectOption('3');
 await p.locator('[data-recipe-search]').fill('Brew tonic');assert.equal(await rows.count(),1);
 if(process.env.SHOTS){await p.evaluate(()=>window.setLang(0));await p.locator('[data-recipe-search]').fill('');await p.locator('[data-recipe-category]').selectOption('supply');await p.screenshot({path:process.env.SHOTS+'/workshop-'+width+'.jpg',type:'jpeg',quality:85});await p.evaluate(()=>window.setLang(1));await p.locator('[data-recipe-search]').fill('Brew tonic');}
 const before=await p.evaluate(()=>window.state());await tonic.locator('[data-recipe-craft]').tap();await p.waitForFunction(()=>window.state().goods.tonic===3);
 const after=await p.evaluate(()=>window.state());assert.equal(after.time-before.time,3);assert.equal(after.goods.herb,0);assert.equal(after.counters.crafted-before.counters.crafted,3);
 await tonic.getByRole('button',{name:'Add favorite'}).tap();await p.locator('[data-recipe-favorites]').check();assert.equal(await rows.count(),1);
 await p.locator('[data-recipe-favorites]').uncheck();await p.locator('[data-recipe-category]').selectOption('all');await p.locator('[data-recipe-search]').fill('Beast stew');
 assert.equal(await rows.count(),1);assert.equal(await rows.first().getAttribute('data-craftable'),'false');assert(await rows.first().getByText('Requires · Kitchen hearth').count());
 await p.locator('[data-recipe-category]').selectOption('weapon');await p.locator('[data-recipe-search]').fill('Wind Knife');
 await p.locator('[data-recipe-id=plan-knife] [data-recipe-craft]').tap();await p.waitForFunction(()=>window.state().gear.some(g=>g.weapon==='knife'));
 const saved=await p.evaluate(()=>window.state());await p.evaluate(()=>window.reload());assert.deepEqual(await p.evaluate(()=>window.state()),saved);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);console.log('PASS actual recipe catalog, kana search, costs, batch, locks, weapon and save',width,height);await p.close()
}}finally{await browser.close()}
