import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';import {createRoot} from 'react-dom/client';
import {FieldNotes,RuinFixture} from './FieldworkPanel';import {WorldMap} from './Town';
import {adventureTransition as play} from './engine';import {defaultCharacter,startAdventure} from './state';
import {historyLink} from './historyLinks';import {ruinLayout} from './ruinSystems';
import {addressKey,townAt,atOffset,dayAt} from './world';
import {validFieldwork} from './fieldworkState';
import {saveAdventure, loadAdventures,deleteAdventure} from './save';
const root=createRoot(document.querySelector('main'));
const check=(v,m)=>{if(!v)throw Error(m)};
let s,view='notes',target,source,locale=0,epoch=0;
function fresh(id){return startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1',deathRule:'return-town'},id)}
function prepare(p){const key=addressKey(p.location);for(let floor=1;floor<=3;floor++){p.deepest[key]=floor-1;p=play(p,{type:'enter',floor});check(p.delve,'enter');p.delve.cell=ruinLayout(p.location,floor).inscription;p=play(p,{type:'read-inscription'});p=play(p,{type:'leave-delve'});}return p}
for(let n=0;n<144;n++){
 const place={world:n%2?'bellreach':'study',x:n%12-6,y:Math.floor(n/12)-6};
 const link=historyLink(place);check(link,'link exists');
 const a=link.destination,d=Math.abs(a.x-place.x)+Math.abs(a.y-place.y);
 check(a.world===place.world&&d>=2&&d<=4&&townAt(a).biome!==townAt(place).biome,'different actual town within two to four steps');
 check(addressKey(historyLink(place).destination)===addressKey(a),'deterministic');
}
// Old completed saves can reveal the same linked place without changing their
// original archive reward. A forged completed flag without target inscription is invalid.
let legacy=prepare(fresh('legacy-link')),legacyKey=addressKey(legacy.location);
legacy=play(legacy,{type:'file-history',key:legacyKey,choice:'return'});
const legacyTarget=addressKey(historyLink(legacy.location).destination);
delete legacy.frontier.rumors[legacyTarget];
const beforeLegacy=legacy;
legacy=play(legacy,{type:'trace-history',key:legacyKey,operation:'reveal'});
check(legacy!==beforeLegacy&&legacy.frontier.rumors[legacyTarget]&&legacy.goods.relic===beforeLegacy.goods.relic&&legacy.xp===beforeLegacy.xp,'old save can reveal, not re-claim');
check(play(legacy,{type:'trace-history',key:legacyKey,operation:'reveal'})===legacy,'single reveal');
const validAddress=a=>typeof a?.world==='string'&&Number.isSafeInteger(a.x)&&Number.isSafeInteger(a.y);
check(validFieldwork(legacy.fieldwork,dayAt(legacy.time),validAddress),'legacy valid');
const forged=structuredClone(legacy.fieldwork);forged.histories[legacyKey].corroborated=true;
check(!validFieldwork(forged,dayAt(legacy.time),validAddress),'forged missing second inscription rejected');
function render(){
 const t=v=>v[locale]??v[0];
 root.render(<><span hidden data-proof-epoch={epoch} data-proof-view={view}/><button data-notes="" onClick={()=>{view='notes';render()}}>Notes</button><button data-inscription="" onClick={()=>{const old=s;s=play(s,{type:'enter',floor:1});check(s!==old&&s.delve,'enter actual ruin');s.delve.cell=ruinLayout(s.location,1).inscription;view='inscription';render()}}>Enter B1 at inscription fixture</button><button data-exit="" onClick={()=>{send({type:'leave-delve'});view='notes';render()}}>Leave ruins</button>
 {view==='notes'?<FieldNotes key={epoch} s={s} send={send} t={t} guideMap={a=>{target=a;view='map';render()}} />:view==='map'?<WorldMap key={epoch} state={s} send={send} t={t} destination={target}/>:<RuinFixture s={s} send={send} t={t} fixture='inscription' shortcut={false} declare={()=>{}}/>}</>);
}
function send(a){const old=s;s=play(s,a);render();return old!==s}
window.setup=()=>{deleteAdventure('linked-proof');s=prepare(fresh('linked-proof'));source=addressKey(s.location);target=historyLink(s.location).destination;view='notes';epoch++;render()};
window.data=()=>({source,target:addressKey(target),position:addressKey(s.location),record:s.fieldwork.histories[source],known:s.knownTowns,address:s.frontier.rumors[addressKey(target)],found:s.fieldwork.histories[addressKey(target)],time:s.time,revision:s.revision,inspiration:s.inspiration});
window.reload=()=>{const old=loadAdventures().find(x=>x.id===s.id);check(saveAdventure(s,old?.revision??null)==='saved','save');s=loadAdventures().find(x=>x.id===s.id);check(s,'reload');epoch++;render();return epoch};
window.locale=n=>{locale=n;render()};
window.early=()=>play(s,{type:'trace-history',key:source,operation:'compare'})===s;
window.repeat=()=>play(s,{type:'trace-history',key:source,operation:'compare'})===s;
window.setup();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;return path==='public/'?r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div>'}):existsSync(path)?r.fulfill({path}):r.abort()});
 await p.goto('http://localhost/');for(const css of ['adventure.css','frontierLayout.css','frontierParameters.css'])await p.addStyleTag({path:dir+'/'+css});
 await p.addScriptTag({content:outputFiles[0].text});await p.getByRole('button',{name:/記録院で公開する/}).tap();
 await p.locator('[data-history-link]').waitFor();assert.equal(await p.evaluate(()=>window.early()),true);
 let d=await p.evaluate(()=>window.data());assert.equal(d.record.filed,'publish');assert.ok(d.address);const start=d.position,time=d.time;
 const reopened=await p.evaluate(()=>window.reload());await p.locator('[data-proof-epoch="'+reopened+'"]').waitFor({state:'attached'});await p.locator('[data-history-guide]').waitFor();assert.equal((await p.evaluate(()=>window.data())).position,start);
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-history-link]').scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOTS+'/history-link-'+width+'.jpg',type:'jpeg'});}
 await p.locator('[data-history-guide]').tap();await p.locator('[data-follow-pin]').waitFor();
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/history-route-'+width+'.jpg',type:'jpeg'});
 let count=0;while((d=await p.evaluate(()=>window.data())).position!==d.target){if(await p.locator('[data-leave-trail]').count())await p.locator('[data-leave-trail]').tap();await p.locator('[data-follow-pin]').tap();if(++count>5)throw Error('route');}
 assert.ok(count>=2&&count<=4);assert.ok(d.time>time);assert.equal(await p.evaluate(()=>window.early()),true);
 await p.locator('[data-inscription]').tap();await p.getByRole('button',{name:/刻印を読む/}).tap();await p.getByRole('button',{name:/記録済み/}).waitFor();
 await p.locator('[data-exit]').tap();await p.locator('[data-proof-view="notes"]').waitFor({state:'attached'});await p.locator('.sa-field-notes select').first().selectOption(d.source);
 await p.locator('[data-history-compare]').tap();await p.locator('[data-history-compared]').waitFor();
 assert.equal((await p.evaluate(()=>window.data())).record.corroborated,true);assert.equal(await p.evaluate(()=>window.repeat()),true);
 const restoredEpoch=await p.evaluate(()=>window.reload());await p.locator('[data-proof-epoch="'+restoredEpoch+'"]').waitFor({state:'attached'});assert.equal((await p.evaluate(()=>window.data())).record.corroborated,true);await p.locator('.sa-field-notes select').first().selectOption(d.source);await p.locator('[data-history-compared]').waitFor();
 for(const n of [1,2,0]){await p.evaluate(v=>window.locale(v),n);await p.locator('[data-history-compared]').waitFor()}
 assert.equal((await p.evaluate(()=>window.data())).record.corroborated,true);assert.deepEqual(errors,[]);
 if(process.env.SHOTS)await p.locator('[data-history-link]').screenshot({path:process.env.SHOTS+'/history-compared-'+width+'.jpg',type:'jpeg'});
 await p.close();console.log('PASS actual history filing, route, travel, inscription, compare & reload',width,height,count);
}}finally{await browser.close()}
