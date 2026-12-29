import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {createReadStream,existsSync,mkdirSync,readFileSync,statSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure',shots=process.env.SHOTS;
if(shots)mkdirSync(shots,{recursive:true});
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import {createRoot} from 'react-dom/client';
import {useLayoutEffect} from 'react';
import AdventurePlay from './Play';
import {GameMode} from '../../../types';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure} from './state';
import {saveAdventure,loadAdventures,deleteAdventure} from './save';
import {cityLayout,cityRoute} from './cityLayout';
import {BIOMES,GOOD_IDS,RECIPES} from './content';
import {blueprint} from './building';
import {MATERIAL_NAMES,heldMaterial,materialGood,materialGatherReady,validQualityMaterials,materialBasePower} from './regionalMaterials';
import {gearValue} from './inventory';
import {quickSalvageOre,recoveryQuote} from './gearSalvage';
import {ACADEMY_WORLD,addressKey,townAt,residentsAt,dayAt} from './world';
const places=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]].map(([x,y])=>({world:ACADEMY_WORLD,x,y}));
const plan=[['craft','ration'],['craft','tonic'],['craft','ration'],['fabricate','sabre'],['fabricate','bow'],['fabricate','wand']];
const check=(x,m)=>{if(!x)throw Error(m)};
function base(place,id){const s=startAdventure({...defaultCharacter(),name:'Mina',deathRule:'return-town'},id);s.location=place;s.homeGate=place;s.knownTowns[addressKey(place)]=place;s.time=8;s.lastMealAt=8;s.frontier.hydration=8;s.frontier.rules.weather=false;s.gold=80;for(const g of GOOD_IDS)s.goods[g]=8;return s;}
const go=(s,a)=>{const n=play(s,a);check(n!==s,'rejected '+JSON.stringify(a));return n};
const gather=(s,separate)=>({type:'life',activity:'gather',...(separate?{separate:true,revision:s.revision}:{})});
function fixture(i,grade,stem){const p=places[i],b=townAt(p).biome;
 for(let k=0;k<2000;k++){const s=base(p,stem+'-'+k),n=play(s,gather(s,true));if((heldMaterial(n,b)?.grade??0)===grade)return s;}throw Error('No seed '+i+'/'+grade)}
const restoreModel=s=>{check(saveAdventure(s,null)==='saved','slot saved');const o=loadAdventures().find(a=>a.id===s.id);deleteAdventure(s.id);check(JSON.stringify(o)===JSON.stringify(s),'exact save');return o};
const act=(s,i,b)=>({type:plan[i][0],recipe:plan[i][1],...(b?{material:b,revision:s.revision}:{})});
window.models=()=>{let tested=0,checks=0,types=new Set();
 for(let i=0;i<6;i++)for(const grade of [1,2]){
  const a=fixture(i,grade,'model-'+i+'-'+grade),b=townAt(a.location).biome,g=materialGood(b);types.add(b);
  check(restoreModel(a).fieldwork.qualityMaterials===undefined,'old optional absent');
  for(const forged of [{activity:'fish'},{revision:a.revision-1},{separate:false}]){check(play(a,{...gather(a,true),...forged})===a,'forged gather');checks++}
  const normal=go(a,gather(a,false)),chosen=go(a,gather(a,true)),sample=heldMaterial(chosen,b);
  check(sample.grade===grade&&sample.at===a.time&&addressKey(sample.place)===addressKey(a.location),'authentic source');
  check(normal.rng===chosen.rng&&normal.time===chosen.time&&normal.experience===chosen.experience&&normal.gold===chosen.gold,'same original gather outcome');
  for(const k of GOOD_IDS)check(chosen.goods[k]===normal.goods[k]-(k===g?1:0),'exact separated unit '+k);
  check(!materialGatherReady(chosen)&&play(chosen,gather(chosen,true))===chosen,'duplicate reserve');checks++;
  let returned=go(chosen,{type:'return-material',biome:b,revision:chosen.revision});
  check(!heldMaterial(returned,b)&&JSON.stringify(returned.goods)===JSON.stringify(normal.goods)&&returned.gold===normal.gold&&returned.time===normal.time,'convert back, no value created');
  check(play(returned,{type:'return-material',biome:b,revision:returned.revision})===returned,'no duplicate conversion');checks++;
  for(let j=0;j<4;j++)returned=go(returned,{type:'town-wait-hour',revision:returned.revision});
  check(!materialGatherReady(returned)&&play(returned,gather(returned,true))===returned,'once per day despite elapsed cooldown');checks++;
  const seller=go(go(chosen,{type:'return-material',biome:b,revision:chosen.revision}),{type:'trade',good:g,sell:true});
  const oldSeller=go(normal,{type:'trade',good:g,sell:true});check(seller.gold===oldSeller.gold&&JSON.stringify(seller.goods)===JSON.stringify(oldSeller.goods),'return sells at ordinary exact price');
  let held=restoreModel(chosen);const action=act(held,i,b),plain=go(held,act(held,i)),made=go(held,action);
  check(!heldMaterial(made,b)&&heldMaterial(plain,b)&&made.rng===plain.rng&&made.time===plain.time&&made.gold===plain.gold&&made.experience===plain.experience,'same recipe, consumed once');
  check(play(made,{...action,revision:made.revision})===made,'no repeat');checks++;
  check(play(held,{...action,revision:held.revision-1})===held&&play(held,{...action,material:'invalid'})===held,'stale invalid sample');checks+=2;
  if(i<3){
   const output=plan[i][1];for(const k of GOOD_IDS)check(made.goods[k]===plain.goods[k]+(k===output?grade:0),'exact extra supply '+k);
   check(play(held,{...action,count:2})===held&&play(held,{...action,recipe:'seed'})===held,'batch and unsupported recipe');checks+=2;
  }else{
   const x=made.gear[0],y=plain.gear[0];check(x.id===y.id&&x.rarity===y.rarity&&x.affix===y.affix&&x.weapon===y.weapon&&x.power===y.power+grade&&x.material.grade===grade,'actual quality equipment');
   check(materialBasePower(x)===y.power&&gearValue(x)===gearValue(y)&&quickSalvageOre(x)===quickSalvageOre(y)&&JSON.stringify(recoveryQuote(x))===JSON.stringify(recoveryQuote(y)),'no extra sale or salvage value');
   const sold=go(made,{type:'sell-gear',id:x.id}),oldSold=go(plain,{type:'sell-gear',id:y.id});check(sold.gold===oldSold.gold&&!sold.gear.some(g=>g.id===x.id),'actual sale nonduplicating');
   const salvage=go(made,{type:'salvage',id:x.id}),oldSalvage=go(plain,{type:'salvage',id:y.id});check(salvage.goods.ore===oldSalvage.goods.ore,'actual salvage nonduplicating');
   const full=structuredClone(held);while(full.gear.length<120)full.gear.push({...full.gear[0],id:'extra-'+full.gear.length});check(play(full,action)===full,'full pack rejects quality spend');checks++;
   check(play(held,{...action,recipe:'archiveWand'})===held,'masterwork excluded');checks++;
  }
  restoreModel(made);
  for(const mutate of [q=>q.fieldwork.qualityMaterials[b].held.grade=7,q=>q.fieldwork.qualityMaterials[b].held.at=999,q=>q.fieldwork.qualityMaterials[b].held.place={...a.location,x:99},q=>q.fieldwork.qualityMaterials[b].day=0]){
   const bad=structuredClone(held);mutate(bad);check(saveAdventure(bad,null)==='unavailable','bad stored sample');checks++;
  }
  if(i>=3){const bad=structuredClone(made);bad.fieldwork.qualityMaterials[b].held=structuredClone(sample);check(saveAdventure(bad,null)==='unavailable','duplicate held and embedded');checks++;}
  tested++;
 }for(let i=0;i<6;i++){const s=fixture(i,0,'failure-'+i),n=go(s,gather(s,true)),plain=go(s,gather(s,false));check(!n.fieldwork.qualityMaterials&&JSON.stringify(n.goods)===JSON.stringify(plain.goods),'failed selection ordinary harvest only');checks++}
 return {tested,checks,regions:[...types]};
};
const host=document.querySelector('#game'),root=createRoot(host);let s,lang=0,key=0;
function Commit({generation,revision,locale,children}){useLayoutEffect(()=>{host.dataset.committed=[generation,revision,locale].join(':')},[generation,revision,locale]);return children}
function draw(){const t=v=>v[lang]??v[0];root.render(<Commit key={key} generation={key} revision={s.revision} locale={lang}><AdventurePlay state={s} t={t} language={['JAPANESE','ENGLISH','HIRAGANA'][lang]} mode={GameMode.ADDITION} send={send} onMusicScene={()=>{}} back={()=>{}} saveResult="saved" retrySave={()=>{}} /></Commit>)}
window.expected=()=>[key,s.revision,lang].join(':');
function send(a){const n=play(s,a);if(n===s)return false;check(saveAdventure(n,s.revision)==='saved','save');s=n;draw();return true}
window.start=(i,l,grade)=>{localStorage.clear();s=fixture(i,grade,'ui-'+i);lang=l;key++;check(saveAdventure(s,null)==='saved','fixture save');draw();return window.expected()};
window.restore=()=>{s=loadAdventures().find(a=>a.id===s.id);key++;draw();return window.expected()};
window.read=()=>structuredClone(s);
window.info=i=>({b:townAt(s.location).biome,good:BIOMES[townAt(s.location).biome].local,plan:plan[i],venue:'site-'+BIOMES[townAt(s.location).biome].sites.findIndex(site=>site[0]===residentsAt(s.location).find(r=>r.role==='smith').site[0]),normal:play(s,gather(s,false))});
window.expectedNormal=i=>play(s,act(s,i));
window.path=(from,id)=>{const m=cityLayout(s.location);return cityRoute(m,from,m.sites.find(v=>v.id===id).door)};
window.lang=l=>{lang=l;draw();return window.expected()};
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}','process.env.NODE_ENV':'"production"'}});
const bundle=outputFiles.find(x=>x.path.endsWith('.js'))?.text??outputFiles[0].text,css=['adventure.css','frontierLayout.css','frontierParameters.css','townPlaza.css','frontierCombat.css','cityField.css','cityInterior.css','regionExpedition.css','communityCoop.css','publicWorks.css','workshopCatalog.css'].map(x=>readFileSync(dir+'/'+x,'utf8')).join('\n');
const server=createServer((req,res)=>{const path=new URL(req.url,'http://localhost').pathname;const send=(type,body)=>{res.writeHead(200,{'Content-Type':type,'Cache-Control':'public,max-age=3600','Content-Security-Policy':"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'"});res.end(body)};
 if(path==='/')return send('text/html; charset=utf-8','<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"><div id="game" class="sa-app sa-playing" style="height:100dvh;display:flex;flex-direction:column;min-height:0"></div><script src="/proof.js"></script>');
 if(path==='/style.css')return send('text/css',css);if(path==='/proof.js')return send('application/javascript; charset=utf-8',bundle);
 const file='public'+path,mime={webp:'image/webp',png:'image/png',jpg:'image/jpeg',ogg:'audio/ogg'}[path.split('.').at(-1)];
 if(mime&&existsSync(file)&&statSync(file).isFile()){res.writeHead(200,{'Content-Type':mime,'Content-Length':statSync(file).size,'Cache-Control':'public,max-age=3600'});createReadStream(file).pipe(res);return}res.writeHead(404);res.end()
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
try{
 for(const [width,height,i,lang,grade] of [[320,568,0,0,1],[390,844,2,1,2],[568,320,3,2,1],[844,390,4,0,2],[1200,850,5,1,1]].filter(([w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
 const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200,reducedMotion:'reduce'}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});p.setDefaultTimeout(30000);await p.goto(url);await p.waitForFunction(()=>typeof window.models==='function');
 if(width===320||process.env.WIDTH){const m=await p.evaluate(()=>window.models());assert.equal(m.tested,12);assert.equal(new Set(m.regions).size,6);console.log('PASS all 12 regional quality models',m)}
 const mounted=async(expected)=>p.waitForFunction(v=>document.querySelector('#game')?.dataset.committed===(v??window.expected()),expected??null);
 await mounted(await p.evaluate(([i,l,g])=>window.start(i,l,g),[i,lang,grade]));const read=()=>p.evaluate(()=>window.read()),info=await p.evaluate(i=>window.info(i),i),b=info.b;
 const tap=async locator=>{const x=typeof locator==='string'?p.locator(locator):locator;await mounted();await x.scrollIntoViewIfNeeded();width<1200?await x.tap():await x.click();await mounted()};
 const nav=async n=>tap(p.locator('.sa-nav button').nth(n));
 const shot=async name=>{if(shots)await p.screenshot({path:shots+'/'+name+'-'+width+'.jpg',type:'jpeg',quality:84})};
 const restore=async(expected)=>{const old=await p.getAttribute('#game','data-committed'),next=await p.evaluate(()=>window.restore());assert.notEqual(old,next);await mounted(next);assert.deepEqual(await read(),expected)};
 await nav(1);await p.locator('[data-world-map]').waitFor();await tap('[data-enter-trail]');await p.locator('[data-trail]').waitFor();await tap('[data-trail-details-toggle]');await p.locator('[data-trail-details-expanded=true]').waitFor();
 const gathering=p.locator('[data-material-gather="'+b+'"]');await gathering.waitFor();assert(await gathering.isEnabled());await gathering.scrollIntoViewIfNeeded();await shot('gather-choice');await tap(gathering);
 const chosen=await read(),sample=chosen.fieldwork.qualityMaterials[b].held;assert.equal(sample.grade,grade);assert.equal(chosen.time,info.normal.time);assert.equal(chosen.gold,info.normal.gold);assert.equal(chosen.rng,info.normal.rng);
 for(const g of Object.keys(chosen.goods))assert.equal(chosen.goods[g],info.normal.goods[g]-(g===info.good?1:0));await p.locator('[data-material-carried="'+b+'"]').waitFor();assert.equal(await gathering.count(),0);await shot('gather-result');
 await restore(chosen);await nav(4);await tap(p.getByRole('button',{name:['素材と道具','Materials','そざいと どうぐ'][lang],exact:true}));await p.locator('[data-quality-held="'+b+'"]').waitFor();await shot('bag-sample');assert.deepEqual(await read(),chosen);
 // Restored real game starts at the town entry; the craft view is either a
 // physical staffed smith's workplace or the established Town-life workshop.
 if(width===1200){
  await nav(0);await p.locator('[data-city-field]').waitFor();const [x,y]=(await p.locator('[data-city-position]').getAttribute('data-city-position')).split(',').map(Number),route=await p.evaluate(([x,y,id])=>window.path({x,y},id),[x,y,info.venue]);
  await p.locator('[data-city-guide]').selectOption(info.venue);
  for(let j=1;j<route.length;j++){const a=route[j-1],n=route[j],d=n.y<a.y?0:n.x>a.x?1:n.y>a.y?2:3;await tap('[data-city-step="'+d+'"]');await p.locator('[data-city-position="'+n.x+','+n.y+'"]').waitFor()}
  await tap('[data-city-enter]');await p.locator('[data-city-interior="'+info.venue+'"]').waitFor();await tap('[data-interior-guide]');await tap('[data-interior-service]');
 }else{
  await nav(2);await tap(p.getByRole('button',{name:['工房','Workshop','こうぼう'][lang],exact:true}));
 }
 await p.locator('[data-workshop-catalog]').waitFor();await p.locator('[data-quality-held="'+b+'"]').waitFor();
 const row=p.locator('[data-recipe-id="'+(i<3?'basic-':'plan-')+info.plan[1]+'"]'),select=row.locator('[data-quality-select]');
 await row.scrollIntoViewIfNeeded();await select.selectOption(b);await row.locator('[data-quality-preview]').waitFor();
 for(let l=0;l<3;l++){await mounted(await p.evaluate(l=>window.lang(l),l));await row.locator('[data-quality-preview]').waitFor();const q=await select.evaluate(n=>{const r=n.getBoundingClientRect(),parent=n.closest('[data-recipe-id]').getBoundingClientRect();return {w:r.width,within:r.left>=parent.left-1&&r.right<=parent.right+1&&r.left>=-1&&r.right<=innerWidth+1}});assert(q.within&&q.w>=100);await select.scrollIntoViewIfNeeded();await shot('material-language-'+l)}
 await mounted(await p.evaluate(l=>window.lang(l),lang));const plain=await p.evaluate(i=>window.expectedNormal(i),i);await row.locator('[data-recipe-craft]').scrollIntoViewIfNeeded();await shot('before-craft');await tap(row.locator('[data-recipe-craft]'));const made=await read();
 assert(!made.fieldwork.qualityMaterials[b].held);assert.equal(made.time,plain.time);assert.equal(made.rng,plain.rng);assert.equal(made.gold,plain.gold);assert.equal(made.experience,plain.experience);
 if(i<3){for(const g of Object.keys(made.goods))assert.equal(made.goods[g],plain.goods[g]+(g===info.plan[1]?grade:0))}
 else{const x=made.gear[0],y=plain.gear[0];assert.equal(x.power,y.power+grade);assert.equal(x.rarity,y.rarity);assert.deepEqual(x.material,sample)}
 await restore(made);
 if(i>=3){await nav(4);await p.locator('[data-gear-quality="'+made.gear[0].id+'"]').waitFor();await p.locator('[data-gear-quality="'+made.gear[0].id+'"]').scrollIntoViewIfNeeded();await shot('quality-gear')}
 else{await nav(4);await tap(p.getByRole('button',{name:['素材と道具','Materials','そざいと どうぐ'][lang],exact:true}));assert.equal(await p.locator('[data-quality-held]').count(),0);assert((await p.locator('[data-material="'+info.plan[1]+'"]').innerText()).includes('×'+made.goods[info.plan[1]]));await shot('quality-output')}
 assert.deepEqual(errors,[]);await p.close();console.log('PASS actual gather, chosen quality, workshop, strict saved state',width,height,b,grade,made.revision,made.time)
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
