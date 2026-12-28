import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {mkdirSync,existsSync} from 'node:fs'
const dir='src/mini-games/school-trpg/adventure'
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react'
import {createRoot} from 'react-dom/client'
import {JournalLog,useJournalNotifications} from './JournalLog'
import AdventurePlay from './Play'
import {defaultCharacter,startAdventure} from './state'
import {adventureTransition} from './engine'
import {loadAdventures,saveAdventure} from './save'
const root=createRoot(document.querySelector('main'))
let full=false
const noop=()=>{}
let s=startAdventure({...defaultCharacter(),name:'Aoi'},'journal-proof'),lang=1
const t=v=>v[lang]??v[0]
const Panel=({s})=>{const notifications=useJournalNotifications(s);return <JournalLog {...notifications} t={t}/>}
const render=()=>root.render(full?<AdventurePlay state={s} onMusicScene={noop} send={a=>{window.act(a);return true}} t={t} language='ENGLISH' mode='MATH' back={noop} saveResult='saved' retrySave={noop}/>:<Panel s={s}/>)
window.full=()=>{full=true;render()}
window.lang=n=>{lang=n;render()}
window.act=a=>{const previous=s;s=adventureTransition(s,a);if(s===previous)throw Error('Rejected action '+a.type);if(saveAdventure(s,previous.revision)!=='saved')throw Error('save');render()}
window.read=()=>s.journal
window.goal=()=>s.goals[0].id
window.reload=()=>{s=loadAdventures()[0];render()}
window.empty=()=>{s={...s,id:'empty-proof',journal:[]};render()}
localStorage.clear();saveAdventure(s,null);render()
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}'}})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true})
try{for(const [width,height,language] of [[568,320,1],[390,844,0],[844,390,2],[1200,850,1]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true});const errors=[]
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(30000)
 await p.route('**/*',r=>{const f='public'+new URL(r.request().url()).pathname;return f!=='public/'?(existsSync(f)?r.fulfill({path:f}):r.abort()):r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#17252b;color:#f0e6cc}main{height:100dvh;padding:8px;box-sizing:border-box;display:flex;flex-direction:column}</style><div class="sa-app sa-playing"><main class="sa-panel"></main></div>'})})
 await p.goto('http://local.test/');for(const css of ['adventure','frontierLayout','journalLog'])await p.addStyleTag({path:dir+'/'+css+'.css'});await p.addScriptTag({content:outputFiles[0].text})
 await p.locator('[data-journal-category]').waitFor()
 const legacy=await p.evaluate(()=>window.read());assert(legacy.length);assert(!legacy[0].eventId)
 for(const action of [{type:'lesson',correct:2},{type:'rest',rest:'bench'},{type:'travel',direction:0},{type:'goal',text:'Read the stars'}])await p.evaluate(a=>window.act(a),action)
 await p.evaluate(()=>window.act({type:'complete-goal',id:window.goal()}));
 const rows=await p.evaluate(()=>window.read());assert(rows.some(r=>r.category==='requests'));assert(rows.some(r=>r.category==='study'));assert(rows.some(r=>r.category==='life'));assert(rows.some(r=>r.category==='exploration'));assert(rows.some(r=>r.eventId));assert(rows.some(r=>JSON.stringify(r)===JSON.stringify(legacy[0])))
 await p.locator('[data-journal-entry][data-new=true]').first().waitFor()
 await p.locator('[data-journal-category]').selectOption('study');assert(await p.locator('[data-journal-entry]').count()>0);assert.equal(await p.locator('[data-journal-entry]:not([data-journal-entry=study])').count(),0)
 await p.locator('[data-journal-category]').selectOption('all');await p.locator('[data-journal-search]').fill('ＩＮＳＰＩＲＡＴＩＯＮ');await p.locator('[data-journal-entry=study]').first().waitFor()
 await p.locator('[data-journal-search]').fill('no-match-xyz');await p.getByText('No matching events.').waitFor();await p.getByRole('button',{name:'Reset filters'}).tap()
 await p.locator('[data-journal-new]').check();assert.equal(await p.locator('[data-new=false]').count(),0)
 await p.evaluate(n=>window.lang(n),language);await p.locator('[data-journal-category]').waitFor();await p.locator('[data-journal-entry]').first().waitFor()
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/journal-log-'+width+'.jpg',type:'jpeg',quality:85})
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false)
 await p.evaluate(()=>window.lang(1));await p.getByRole('button',{name:'Mark all read'}).tap()
 await p.locator('[data-journal-new]').check();await p.getByText('No matching events.').waitFor();await p.getByRole('button',{name:'Reset filters'}).tap()
 await p.evaluate(()=>window.reload());assert.deepEqual(await p.evaluate(()=>window.read()),rows)
 await p.evaluate(()=>window.empty());await p.getByText('No journey events yet.').waitFor();
 await p.evaluate(()=>{window.reload();window.full()});await p.getByRole('button',{name:'Journal',exact:true}).tap();await p.locator('[data-journal-category]').waitFor();
 await p.getByRole('button',{name:'Explore',exact:true}).tap();await p.getByRole('button',{name:'Adventure log'}).tap();await p.locator('[data-journal-category]').waitFor();
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/journal-modal-'+width+'.jpg',type:'jpeg',quality:85})
 assert.deepEqual(errors,[]);console.log('PASS old save and actual study/life/travel records, filters/search, unread, locale, screenshot',width,height);await p.close()
}}finally{await browser.close()}
