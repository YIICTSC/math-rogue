import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync,existsSync,readdirSync,mkdirSync} from 'node:fs';
import {resolve,dirname,basename,extname} from 'node:path';
const req=createRequire(resolve('package.json')), {build}=req('esbuild');
const dir=resolve('src/mini-games/school-trpg/adventure'),root=process.cwd();
const overlays=(process.env.FRONTIER_W99_OVERLAY??'').split(':').filter(Boolean);
const map=new Map();
for(const folder of overlays)for(const f of readdirSync(folder)){if(/\.(?:ts|tsx|css)$/.test(f))map.set(resolve(dir,f),resolve(folder,f));}
const plugin={name:'w99-independent-source',setup(b){
 b.onResolve({filter:/^\./},args=>{for(const p of [resolve(args.resolveDir,args.path),...['.ts','.tsx','.css'].map(ext=>resolve(args.resolveDir,args.path+ext))])if(map.has(p))return {path:p};});
 b.onLoad({filter:/\.(?:ts|tsx|css)$/},args=>{const p=map.get(args.path);if(p)return {contents:readFileSync(p,'utf8'),loader:extname(p).slice(1),resolveDir:dirname(args.path)};});
}};
const fixture=String.raw`
import {startOneBlock,oneBlockTransition as step,validOneBlock,CORE,saveOneBlock,loadOneBlock,neighbors,near,frontierCells,walkRoute,islandDay,residentRoutine,residentPortrait} from './oneBlockState';
import {defaultCharacter} from './state';
import {islandResidentVoice,islandResidentLines,islandResidentReading,islandResidentSubject,isIslandResidentVoiceAction} from './islandResidentVoice';
import {validFrontierHeroVoice} from './heroVoiceSettings';
const assert=(pass,msg)=>{if(!pass)throw Error(msg)};
const go=(s,a)=>{const n=step(s,a);assert(n!==s&&validOneBlock(n),'rejected or invalid '+JSON.stringify(a));return n};
const move=(s,cell)=>s.player===cell?s:go(s,{type:'walk',cell});
const approach=(s,cell)=>near(s.player,cell)?s:go(s,{type:'approach',cell});
const gather=s=>{s=approach(s,CORE);if(!s.energy)s=go(s,{type:'rest'});return go(s,{type:'gather'})};
const waitFor=(s,test)=>{for(let i=0;i<60&&!test(s);i++)s=go(s,{type:'rest'});assert(test(s),'time gate impossible');return s};
function prep(){
 let s=startOneBlock({...defaultCharacter(),name:'アオ'},'life-proof');
 s=gather(s);
 for(const cell of ['1,0','0,1','-1,0'])s=go(s,{type:'floor',cell,surface:'soil'});
 s=go(s,{type:'fixture',cell:'1,0',fixture:'workbench'});
 s=gather(s);s=go(s,{type:'make-planks'});
 s=go(s,{type:'fixture',cell:'0,1',fixture:'chest'});s=go(s,{type:'fixture',cell:'-1,0',fixture:'garden'});
 s=go(s,{type:'plant',cell:'-1,0'});s=go(s,{type:'rest'});s=go(s,{type:'rest'});s=go(s,{type:'harvest',cell:'-1,0'});
 s=gather(s);s=gather(s);s=go(s,{type:'make-planks'});
 s=go(s,{type:'floor',cell:'0,-1',surface:'soil'});s=move(s,'0,-1');
 for(const cell of ['1,-1','-1,-1'])s=go(s,{type:'floor',cell,surface:'soil'});
 s=waitFor(s,p=>[7,8].includes(p.time%24));
 assert(Object.keys(s.tiles).length===7&&s.stock.plank===2&&s.stock.wood===1,'fixture prep');
 return s;
}
function firstResident(s){
 assert(step(s,{type:'fixture',cell:'1,-1',fixture:'bed'})===s,'bed before eight tiles');
 s=go(s,{type:'floor',cell:'0,-2',surface:'soil'});s=go(s,{type:'fixture',cell:'1,-1',fixture:'bed'});
 assert(s.residents.koharu?.joinedAt===undefined&&s.residents.koharu?.bed==='1,-1','visitor arrival');
 assert(step(s,{type:'commission',id:'koharu',job:'plant',cell:'-1,0'})===s,'visitor cannot work');
 s=go(s,{type:'invite',id:'koharu'});assert(s.residents.koharu.trust===1,'invite trust');
 assert(step(s,{type:'commission',id:'koharu',job:'plant',cell:'-1,0'})===s,'untrusted cannot work');
 s=go(s,{type:'talk',id:'koharu'});assert(step(s,{type:'talk',id:'koharu'})===s,'daily talk');
 s=go(s,{type:'gift',id:'koharu'});assert(s.residents.koharu.trust===4,'gift trust');
 const seed=s.stock.seed,grain=s.stock.grain,time=s.time,energy=s.energy;
 s=go(s,{type:'commission',id:'koharu',job:'plant',cell:'-1,0'});
 assert(s.stock.seed===seed-1&&s.stock.grain===grain-1&&s.time===time&&s.energy===energy,'real commissioned planting');
 s=go(s,{type:'rest'});s=go(s,{type:'rest'});
 assert(step(s,{type:'commission',id:'koharu',job:'harvest',cell:'-1,0'})===s,'daily quota even when mature');
 const worked=islandDay(s);s=waitFor(s,p=>islandDay(p)>worked&&residentRoutine(p,'koharu')?.working);
 const before=s.stock.grain,harvests=s.crops;
 s=go(s,{type:'commission',id:'koharu',job:'harvest',cell:'-1,0'});
 assert(s.stock.grain===before+2&&s.crops===harvests+1&&s.residents.koharu.workCount===2,'commission harvest yields minus fee');
 return s;
}
function grow(s,count){
 for(let i=0;Object.keys(s.tiles).length<count&&i<200;i++){
   if(!s.stock.soil)s=gather(s);
   const target=frontierCells(s).find(c=>walkRoute(s,c,true)!==null);
   assert(target,'reachable edge');
   s=approach(s,target);s=go(s,{type:'floor',cell:target,surface:'soil'});
 }
 assert(Object.keys(s.tiles).length===count,'growth count');return s;
}
function secondVisitor(s){
 s=grow(s,16);
 for(let i=0;i<16&&(s.stock.wood<2||s.stock.stone<1);i++)s=gather(s);
 s=approach(s,'1,0');s=go(s,{type:'make-planks'});
 const candidates=Object.keys(s.tiles).filter(c=>c!==CORE&&!s.tiles[c].fixture&&walkRoute(s,c,true)!==null);
 let placed=false;
 for(const c of candidates){let n=approach(s,c);const r=step(n,{type:'fixture',cell:c,fixture:'bed'});if(r!==n){s=r;placed=true;break;}}
 assert(placed&&s.residents.sora?.bed,'second residence');
 s=waitFor(s,p=>residentRoutine(p,'sora')?.present);
 return move(s,residentRoutine(s,'sora').position);
}
function firstVisitor(){
 let s=prep();s=go(s,{type:'floor',cell:'0,-2',surface:'soil'});s=go(s,{type:'fixture',cell:'1,-1',fixture:'bed'});
 assert(s.residents.koharu&&s.residents.koharu.joinedAt===undefined,'first resident visitor');
 return s;
}

function proof(){
 const first=firstVisitor(),sora=secondVisitor(firstResident(prep()));
 let count=0,copyCount=0,signatures=new Set(),text=new Set();
 for(const [id,stage] of [['koharu',first],['sora',sora]]){
   const alternate=id==='koharu'?'f3':'m4';
   const a=islandResidentVoice(stage,id),b=islandResidentVoice({...stage,character:{...stage.character,portrait:alternate}},id);
   assert(validFrontierHeroVoice(a)&&validFrontierHeroVoice(b),'valid NPC profiles');
   assert(a.voice===(id==='koharu'?'mio':'yamato')&&b.voice===a.voice&&a.pitch!==b.pitch,'art-specific alternate voice');
   assert(islandResidentSubject(id).id==='one-block-resident/'+id,'NPC ID not protagonist');
   signatures.add(JSON.stringify(a));signatures.add(JSON.stringify(b));
   const actions=[{type:'invite',id},{type:'talk',id},{type:'gift',id},{type:'commission',id,job:id==='koharu'?'plant':'boards'},{type:'commission',id,job:'bake'},{type:'work-plan',id,payment:'grain'},{type:'work-plan',id,payment:'off'},{type:'market-request',id}];
   assert(actions.every(isIslandResidentVoiceAction)&&!isIslandResidentVoiceAction({type:'gather'}),'only resident action namespace');
   for(const hour of [8,12,18])for(const trust of [1,3])for(const day of [2,3]){
     const s={...stage,time:day*24+hour,residents:{...stage.residents,[id]:{...stage.residents[id],joinedAt:1,trust}}};
     const before=JSON.stringify(s);
     for(const action of actions){
      const lines=islandResidentLines(s,action);assert(lines.length===3&&lines.every(v=>v[0]&&v[1]&&v[2]),'three localized pages');
      assert(lines.every(v=>islandResidentReading(v).length>0&&!islandResidentReading(v).includes('星核')),'authored astronomical resource reading');
      lines.forEach(v=>text.add(v[0]));copyCount++;
     }
     assert(JSON.stringify(s)===before,'voice model never edits island');count++;
   }
   let s=stage;
   for(const action of actions.slice(0,3)){
    const before=JSON.stringify(s),next=step(s,action);assert(next!==s&&validOneBlock(next),'actual accepted social '+id+' '+action.type);
    const raw=JSON.stringify(next);islandResidentLines(s,action);islandResidentVoice(s,id);
    assert(JSON.stringify(s)===before&&JSON.stringify(step(s,action))===raw,'unchanged reducer + save semantics');
    s=next;
   }
 }
 assert(signatures.size===4&&text.size>=30,'distinct portraits and diverse NPC scripts');
 return {count,copyCount,lines:text.size,profiles:signatures.size};
}
`;
const buildOptions={plugins:overlays.length?[plugin]:[],bundle:true,write:false,resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}',global:'globalThis'}};
const model=(await build({...buildOptions,stdin:{resolveDir:dir,loader:'ts',contents:fixture+'\nconsole.log("W99 MODEL",JSON.stringify(proof()));'},platform:'node',format:'cjs'})).outputFiles[0].text;
new Function('require','module','exports',model)(req,{exports:{}},{});
if(process.env.FRONTIER_MODEL_ONLY==='1')process.exit(0);
const {chromium}=req('playwright');
const entry=fixture+String.raw`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from '../SchoolTrpgEntry';
import {audioService} from '../../../services/audioService';
const key='learning_rogue_frontier_one_block_v1';
let root;
window.setup=(id)=>{
 const stage=id==='koharu'?firstVisitor():secondVisitor(firstResident(prep()));
 localStorage.removeItem(key);assert(saveOneBlock(stage,null)==='saved','valid real fixture persisted');
};
window.mount=()=>{root=createRoot(document.querySelector('main'));root.render(<SchoolTrpgEntry languageMode="JAPANESE" onBack={()=>{}} problemMode="ADD_1DIGIT"/>)};
window.saved=()=>loadOneBlock();
window.expected=(action)=>step(loadOneBlock(),action);
window.mute=()=>audioService.setVoiceVolume(0);
`;
const output=(await build({...buildOptions,stdin:{resolveDir:dir,loader:'tsx',contents:entry},jsx:'automatic',outfile:'/tmp/w99-entry.js',format:'iife',loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'}})).outputFiles;
const javascript=output.find(f=>f.path.endsWith('.js')).text,css=output.find(f=>f.path.endsWith('.css'))?.text??'';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const shots=process.env.FRONTIER_W99_SHOTS;if(shots)mkdirSync(shots,{recursive:true});
try{
 for(const [w,h,id] of [[390,844,'koharu'],[844,390,'sora'],[1200,850,'koharu']].filter(([w])=>!process.env.FRONTIER_W99_WIDTH||Number(process.env.FRONTIER_W99_WIDTH)===w)){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:w<1000,isMobile:w<1000}),errors=[];
  const hit=locator=>w<1000?locator.tap():locator.click();
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   window.npcProof=[];window.terminations=0;window.npcVoiceStarts=0;
   const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){if(this.buffer?.sampleRate===24000&&this.buffer.numberOfChannels===1&&this.buffer.length===2400)window.npcVoiceStarts++;return start.apply(this,args);};
   window.Worker=class{constructor(url){this.url=String(url);}postMessage(data){if(this.url.includes('kotoba-chibi'))window.npcProof.push({...data});setTimeout(()=>{if(!this.stopped)this.onmessage?.({data:{id:data.id,audio:new Float32Array(2400),sampleRate:24000}})},25);}terminate(){this.stopped=true;window.terminations++;}};
  });
  await page.route('**/*',r=>{const path=new URL(r.request().url()).pathname;if(path==='/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><main></main>'});const file=resolve(root,'public','.'+path);return existsSync(file)?r.fulfill({path:file}):r.abort();});
  await page.goto('http://localhost/');await page.addStyleTag({content:css});await page.addScriptTag({content:javascript});
  await page.evaluate(id=>{window.setup(id);window.mount()},id);await hit(page.locator('[data-ob-entry]'));await page.locator('[data-one-block]').waitFor();await hit(page.locator('[data-ob-tab=residents]'));
  const card=page.locator('[data-ob-resident-card="'+id+'"]'),panel=card.locator('[data-frontier-npc-conversation]');
  await card.waitFor();
  async function accept(action,selector){
   const expected=await page.evaluate(a=>window.expected(a),action);const button=card.locator(selector);await button.scrollIntoViewIfNeeded();assert(await button.isEnabled(),selector+' enabled');
   await hit(button);await panel.waitFor();assert.equal(await panel.getAttribute('data-frontier-npc-event'),'island-'+action.type);assert.deepEqual(await page.evaluate(()=>window.saved()),expected);return expected;
  }
  // W100 may silently prepare six authored battle cries before the player
  // enters defense. Preparation is not a conversation or audible playback.
  const warm=['はっ!','せいっ!','いけっ!','ひびけ!','まだだ!','くっ!'];
  assert(await page.evaluate(warm=>window.npcProof.every(r=>warm.includes(r.text)),warm),'no automatic NPC speech request on open: '+JSON.stringify(await page.evaluate(()=>window.npcProof.map(r=>r.text))));
  assert.equal(await page.evaluate(()=>window.npcVoiceStarts),0,'no audible speech on open');
  const joined=await accept({type:'invite',id},'[data-ob-invite='+id+']');await page.waitForFunction(warm=>window.npcProof.some(r=>!warm.includes(r.text)),warm);
  await page.waitForFunction(()=>window.npcVoiceStarts>=1);
  assert.equal(await panel.getAttribute('data-frontier-npc-voice'),id==='koharu'?'mio':'yamato');assert.equal(await panel.getAttribute('data-frontier-npc-line'),'0');
  await page.waitForFunction(()=>{
   const panel=document.querySelector('[data-frontier-npc-conversation]'),rail=panel?.closest('.ob-control-body'),text=panel?.querySelector('p');
   if(!panel||!rail||!text)return false;
   const r=rail.getBoundingClientRect(),p=panel.getBoundingClientRect(),v=text.getBoundingClientRect();
   const buttons=[...panel.querySelectorAll('button')].map(x=>x.getBoundingClientRect());
   return p.top>=r.top-3&&p.top<r.bottom&&v.top<r.bottom&&v.bottom>r.top&&buttons.length===4&&buttons.every(b=>b.top>=r.top-1&&b.bottom<=r.bottom+1&&b.width>=35&&b.height>=30);
  });
  if(shots)await page.screenshot({path:resolve(shots,'island-auto-reveal-'+id+'-'+w+'x'+h+'.jpg'),type:'jpeg',quality:85});
  await hit(panel.locator('[data-frontier-npc-next]'));await hit(panel.locator('[data-frontier-npc-repeat]'));await hit(panel.locator('[data-frontier-npc-stop]'));
  assert.deepEqual(await page.evaluate(()=>window.saved()),joined,'pages/repeat/stop no state write');
  if(shots){await panel.scrollIntoViewIfNeeded();await page.screenshot({path:resolve(shots,'island-'+id+'-'+w+'x'+h+'.jpg'),type:'jpeg',quality:85});}
  await hit(panel.locator('[data-frontier-npc-close]'));assert.equal(await panel.count(),0);
  await accept({type:'talk',id},'[data-ob-talk='+id+']');
  await hit(panel.locator('[data-frontier-npc-close]'));
  await accept({type:'gift',id},'[data-ob-gift='+id+']');await hit(panel.locator('[data-frontier-npc-close]'));
  const job=id==='koharu'?'plant':'boards';
  const button=card.locator('[data-ob-job='+id+'-'+job+']');
  if(await button.count()&&await button.isEnabled()){
   const cell=id==='koharu'?(await page.evaluate(()=>Object.entries(window.saved().tiles).find(([k,v])=>v.fixture==='garden'&&v.readyAt===undefined)?.[0])):undefined;
   await accept({type:'commission',id,job,...(cell?{cell}:{})},'[data-ob-job='+id+'-'+job+']');
   await page.evaluate(()=>window.mute());await hit(panel.locator('[data-frontier-npc-next]'));await page.waitForFunction(()=>document.querySelector('[data-frontier-npc-conversation]')?.dataset.frontierNpcStatus==='cancelled');
  }
  await hit(page.locator('[data-ob-tab=actions]'));assert.equal(await panel.count(),0,'leaving residents stops session');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);
  console.log('W99 actual OneBlock entry',w,h,id,'worker requests',await page.evaluate(()=>window.npcProof.length));await page.close();
 }
}finally{await browser.close();}
