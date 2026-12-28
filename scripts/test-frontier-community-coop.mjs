import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {existsSync,mkdirSync} from 'node:fs'
const dir='src/mini-games/school-trpg/adventure'
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react'
import {createRoot} from 'react-dom/client'
import {PeoplePanel} from './Town'
import {startAdventure,defaultCharacter} from './state'
import {adventureTransition} from './engine'
import {saveAdventure,loadAdventures} from './save'
import {residentsAt,addressKey,dayAt,hourAt} from './world'
import {coopCredits,coopOpen,validCommunityCoops} from './communityCoop'
const root=createRoot(document.querySelector('main'))
let s,lang=1
const t=v=>v[lang]??v[0]
const render=()=>root.render(<PeoplePanel state={s} send={send} t={t}/>)
const people=()=>residentsAt(s.location)
const send=a=>{const old=s;s=adventureTransition(s,a);if(s===old)return false;if(saveAdventure(s,old.revision)!=='saved')throw Error('save');render();return true}
window.init=()=>{
 localStorage.clear();s=startAdventure({...defaultCharacter(),name:'Aoi',deathRule:'return-town'},'coop-proof')
 s.gold=150;for(const id of ['grain','timber','ration','berry'])s.goods[id]=20
 for(const person of people())s.friends[person.id]={resident:person,trust:2,visitedDay:0,offeredDay:0}
 if(saveAdventure(s,null)!=='saved')throw Error('legacy save');s=loadAdventures()[0];render()
}
window.lang=n=>{lang=n;render()}
window.role=role=>people().find(p=>p.role===role).id
window.read=()=>({day:dayAt(s.time),hour:hourAt(s.time),time:s.time,focus:s.focus,gold:s.gold,goods:s.goods,revision:s.revision,record:s.communityCoops?.[addressKey(s.location)],journal:s.journal,friends:s.friends})
window.action=(operation,id,revision=s.revision)=>send({type:'community-coop',operation,id,revision})
window.sleep=()=>{for(let i=0;i<3;i++)if(!send({type:'rest',rest:'inn'}))throw Error('rest')}
window.reload=()=>{s=loadAdventures()[0];render()}
window.valid=()=>{const r=s.communityCoops[addressKey(s.location)];const corrupted=structuredClone(s.communityCoops);corrupted[addressKey(s.location)].issued=10000;return [validCommunityCoops(undefined,s.knownTowns,s.time),validCommunityCoops(s.communityCoops,s.knownTowns,s.time),validCommunityCoops(corrupted,s.knownTowns,s.time),coopOpen(r),coopCredits(r)]}
window.init()
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}'}})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true})
try{for(const [width,height,language] of [[568,320,1],[390,844,0],[844,390,2],[1200,850,1]]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:true});page.setDefaultTimeout(30000);const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',r=>{const f='public'+new URL(r.request().url()).pathname;return f==='public/'?r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#17252b;color:#eee}main{height:100dvh;overflow:auto}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'}):existsSync(f)?r.fulfill({path:f}):r.abort()})
 await page.goto('http://local.test/');for(const css of ['adventure','frontierLayout','townPlaza','communityCoop'])await page.addStyleTag({path:dir+'/'+css+'.css'});await page.addScriptTag({content:outputFiles[0].text})
 const panel=page.locator('[data-community-coop]'),act=op=>panel.locator('[data-coop-action='+op+']')
 await panel.waitFor();const host=await page.evaluate(()=>window.role('host')),smith=await page.evaluate(()=>window.role('smith'))
 const pick=async id=>page.locator('.sa-resident-picker select').selectOption(id)
 const before=await page.evaluate(()=>window.read());assert.equal(before.record,undefined)
 await pick(host);await act('work').tap();let after=await page.evaluate(()=>window.read());assert.equal(after.time,before.time+2);assert.equal(after.focus,before.focus-2);assert.equal(after.record.days,1);assert.equal(after.record.issued,1);assert.equal(after.gold,before.gold)
 assert.equal(await act('work').isEnabled(),false);assert.equal(await page.evaluate(id=>window.action('donate',id),smith),false);assert.equal(await page.evaluate(([id,rev])=>window.action('donate',id,rev),[host,before.revision]),false)
 await page.evaluate(()=>window.sleep());await pick(smith);const day2=await page.evaluate(()=>window.read());await act('donate').tap();after=await page.evaluate(()=>window.read());assert.equal(after.goods.timber,day2.goods.timber-1);assert.equal(after.time,day2.time+1);assert.equal(after.record.members.length,2)
 await page.evaluate(()=>window.sleep());await pick(host);await act('donate').tap();await panel.locator('[data-coop-days]').getByText('3/3').waitFor();after=await page.evaluate(()=>window.read());assert.equal(after.record.days,3);assert.equal(after.hour,12)
 assert.deepEqual(await page.evaluate(()=>window.valid()),[true,true,false,true,3])
 await page.evaluate(n=>window.lang(n),language);await panel.scrollIntoViewIfNeeded();if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/coop-'+width+'.jpg',type:'jpeg',quality:85})
 await act('exchange').tap();const redeemed=await page.evaluate(()=>window.read());assert.equal(redeemed.goods.ration,after.goods.ration+1);assert.equal(redeemed.record.redeemed,1);assert.equal(redeemed.record.lastRedeem,redeemed.day);assert.equal(await act('exchange').isEnabled(),false)
 assert.equal(await page.evaluate(id=>window.action('exchange',id),smith),false)
 await page.evaluate(()=>window.reload());assert.deepEqual(await page.evaluate(()=>window.read()),redeemed)
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[])
 console.log('PASS real 3-day multi-resident cooperative contributions, timed exchange, stale/duplicate rejection, old save and roundtrip, locale',width,height);await page.close()
}}finally{await browser.close()}
