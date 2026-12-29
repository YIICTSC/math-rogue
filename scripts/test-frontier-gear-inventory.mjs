import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {mkdirSync,existsSync} from 'node:fs'
const dir='src/mini-games/school-trpg/adventure'
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import {createRoot} from 'react-dom/client'
import {GearPanel} from './Play'
import {startAdventure,defaultCharacter,armor,maxHp,maxFocus,scoreFor} from './state'
import {adventureTransition as play} from './engine'
import {saveAdventure,loadAdventures} from './save'
import {gearPreview,selectGear} from './GearInventoryControls'
import {gearValue} from './inventory'
import {residentsAt} from './world'
const root=createRoot(document.querySelector('main'))
let s,lang=1
const t=v=>v[lang]??v[0]
const render=()=>root.render(<GearPanel s={s} send={send} t={t}/>)
const send=a=>{const prev=s;s=play(s,a);if(s!==prev){if(saveAdventure(s,prev.revision)!=='saved')throw Error('save');render()}return prev!==s}
const fresh=()=>{let a=startAdventure({...defaultCharacter(),calling:'scout',name:'Aoi',deathRule:'return-town'},'inventory-proof');a.gear.push({id:'coat-old',slot:'coat',power:2,rarity:'fine',affix:'vigor',masterwork:'groveVest',found:1},{id:'coat-new',slot:'coat',power:5,rarity:'rare',affix:'sturdy',found:1},{id:'charm-new',slot:'charm',power:4,rarity:'fine',affix:'focus',found:1},{id:'staff-new',slot:'weapon',power:7,rarity:'relic',weapon:'staff',affix:'bright',found:1},{id:'wand-off',slot:'weapon',weapon:'wand',power:3,rarity:'fine',found:1},{id:'loaned',slot:'charm',power:1,rarity:'common',found:1});a.equipment.coat='coat-old';a.frontier.offhand='wand-off';const person=residentsAt(a.location)[0];a.friends[person.id]={resident:person,trust:8,visitedDay:1,offeredDay:0};a.followers.push(person.id);a.frontier.lent[person.id]='loaned';a.goods.tonic=4;a.goods.ore=9;a.hp=1;return a}
window.reset=()=>{localStorage.clear();s=fresh();if(saveAdventure(s,null)!=='saved')throw Error('initial save');render()}
window.setLang=n=>{lang=n;render()}
window.state=()=>({revision:s.revision,hp:s.hp,maxHp:maxHp(s),armor:armor(s),focus:maxFocus(s),gold:s.gold,goods:s.goods,equipment:s.equipment,gear:s.gear,offhand:s.frontier.offhand})
window.reload=()=>{s=loadAdventures()[0];render()}
window.model=()=>{let a=fresh(),original=JSON.stringify(a);for(const g of a.gear.filter(g=>g.id!=='loaned')){const report=gearPreview(a,g),b=play(a,{type:'equip',id:g.id});const expect={weapon:b.gear.find(x=>x.id===b.equipment.weapon)?.power??0,armor:armor(b),hp:maxHp(b),focus:maxFocus(b),might:scoreFor(b,'might'),finesse:scoreFor(b,'finesse'),insight:scoreFor(b,'insight'),presence:scoreFor(b,'presence')};for(const row of report.rows)if(row.after!==expect[row.key])throw Error('preview discrepancy '+row.key);if(report.clearsOffhand!==Boolean(a.frontier.offhand&&!b.frontier.offhand))throw Error('offhand discrepancy');}if(JSON.stringify(a)!==original)throw Error('preview mutated input');if(selectGear(a,'coat','希少','recent').length!==1||selectGear(a,'all','ＮＥＷ','recent').length!==3)throw Error('filter');const sorts=selectGear(a,'all','','value').map(gearValue);if(sorts.some((x,i)=>i&&x>sorts[i-1]))throw Error('sort');return true}
window.reset()
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}'}})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true})
try{for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1200,850]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});const errors=[];p.setDefaultTimeout(60000);p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 await p.route('**/*',r=>{const f='public'+new URL(r.request().url()).pathname;return f==='public/'?r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}main{height:100dvh}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'}):existsSync(f)?r.fulfill({path:f}):r.abort()})
 await p.goto('http://local.test/');for(const css of ['adventure','frontierLayout','frontierParameters','gearTempering','gearInventory','gearSalvage'])await p.addStyleTag({path:dir+'/'+css+'.css'});await p.addScriptTag({content:outputFiles[0].text})
 await p.locator('[data-gear-search]').waitFor();assert(await p.evaluate(()=>window.model()))
 await p.locator('[data-gear-filter]').selectOption('coat')
 await p.locator('[data-gear-sort]').selectOption('rarity')
 await p.locator('[data-gear-layout=grid]').tap()
 const g=p.locator('[data-id=coat-new]');await g.waitFor()
 assert.equal(await p.locator('.sa-gear').first().getAttribute('data-id'),'coat-new')
 assert.equal(await g.locator('[data-stat=armor]').getAttribute('data-delta'),'4')
 assert.equal(await g.locator('[data-stat=hp]').getAttribute('data-delta'),'-4')
 await p.locator('[data-id=coat-old] img').evaluate(async el=>{await el.decode();if(el.naturalWidth<1)throw Error('original masterwork art missing')})
 assert.equal(await g.getByText(/Lost unique effect/).count(),1)
 if(process.env.SHOTS){await p.evaluate(()=>window.setLang(0));await p.waitForFunction(()=>document.querySelector('[data-gear-comparison]')?.textContent.includes('現在との比較'));await p.locator('[data-gear-toolbar],.sa-gear-toolbar').first().scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOTS+'/gear-inventory-'+width+'.jpg',type:'jpeg',quality:85});await p.evaluate(()=>window.setLang(1))}
 const before=await p.evaluate(()=>window.state())
 await g.getByRole('button',{name:'Equip',exact:true}).tap()
 await p.waitForFunction(()=>window.state().equipment.coat==='coat-new')
 const after=await p.evaluate(()=>window.state());assert.equal(after.armor,before.armor+4);assert.equal(after.maxHp,before.maxHp-4)
 await p.locator('[data-gear-filter]').selectOption('all');await p.locator('[data-gear-search]').fill('Moonreader')
 const staff=p.locator('[data-id=staff-new]');await staff.waitFor();assert.equal(await staff.locator('.sa-gear-warning').count(),1)
 await staff.getByRole('button',{name:'Equip',exact:true}).tap();await p.waitForFunction(()=>window.state().equipment.weapon==='staff-new')
 assert.equal((await p.evaluate(()=>window.state())).offhand,null)
 await p.locator('[data-gear-search]').fill('loaned');assert.equal(await p.locator('[data-id=loaned]').getByRole('button').count(),0)
 await p.locator('[data-gear-search]').fill('no-match');await p.getByText('No matching gear').waitFor()
 await p.locator('[data-gear-search]').fill('coat-old');await p.locator('[data-id=coat-old]').getByRole('button',{name:/Sell/}).tap()
 await p.waitForFunction(()=>!window.state().gear.some(g=>g.id==='coat-old'));assert((await p.evaluate(()=>window.state())).gold>before.gold)
 const beforeOre=(await p.evaluate(()=>window.state())).goods.ore;await p.locator('[data-gear-search]').fill('wand-off');await p.locator('[data-id=wand-off]').getByRole('button',{name:'Salvage',exact:true}).tap();await p.waitForFunction(()=>!window.state().gear.some(g=>g.id==='wand-off'));assert.equal((await p.evaluate(()=>window.state())).goods.ore,beforeOre+2)
 await p.getByRole('button',{name:'Materials',exact:true}).tap();await p.locator('[data-material-search]').fill('ore');await p.locator('[data-material=ore]').waitFor();assert.equal(await p.locator('[data-material]').count(),1)
 const prior=await p.evaluate(()=>window.state());await p.getByRole('button',{name:/Tonic ×/}).tap();await p.waitForFunction(()=>window.state().goods.tonic===3)
 assert((await p.evaluate(()=>window.state())).hp>prior.hp)
 const saved=await p.evaluate(()=>window.state());await p.evaluate(()=>window.reload());assert.deepEqual(await p.evaluate(()=>window.state()),saved)
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);console.log('PASS real inventory compare, sort, search, equip, offhand, loan guard, sell, consume and save',width,height);await p.close()
}}finally{await browser.close()}
