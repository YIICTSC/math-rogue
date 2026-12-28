import './frontier-webp.mjs';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';

const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {FOES,RESIDENT_ROLE_IDS,creatureArt} from './content';
import {QUARTER_CREATURE_PROFILES,QUARTER_RESIDENT_PROFILES,QuarterCreature,QuarterCompanion,actorImpactRise,actorMask} from './quarterActors';
import {startAdventure,defaultCharacter} from './state';
import {fullBodyFrame} from './residentFullBody';
import {battleSoundPlan} from './BattleEffects';
import {battleTiming} from './battleFeedback';
const expected=new Set(FOES.map(creatureArt));
if(expected.size!==FOES.length||Object.keys(QUARTER_CREATURE_PROFILES).length!==expected.size)throw Error('not one profile per actual creature');
for(const key of expected){
 const profile=QUARTER_CREATURE_PROFILES[key];
 if(!profile||profile.width<70||profile.width>120||profile.foot.some(v=>v<=0||v>100)||actorImpactRise(profile)>=0)throw Error('invalid projected anchor '+key);
 if(key.startsWith('expedition/')&&actorMask(profile))throw Error('native alpha must stay intact '+key);
 if(!key.startsWith('expedition/')&&!actorMask(profile))throw Error('opaque artwork needs explicit silhouette '+key);
}
for(const role of RESIDENT_ROLE_IDS)if(!actorMask(QUARTER_RESIDENT_PROFILES[role]))throw Error('resident atlas cell lacks a profile '+role);
for(const role of RESIDENT_ROLE_IDS)for(let dir=0;dir<4;dir++){const f=fullBodyFrame(role,dir);if(!f||f.direction!==dir||f.foot.some(v=>v<=0||v>100)||actorImpactRise(f)>=0)throw Error('resident native frame or anchor '+role+':'+dir);}
const s=startAdventure({...defaultCharacter(),portrait:'f1',name:'Anchor proof'},'anchor-proof');
for(const role of RESIDENT_ROLE_IDS)s.friends[role]={resident:{role,name:[role,role]},trust:5,offeredDay:0,visitedDay:0};
const hero={side:'hero',cell:40},foe=(index)=>({side:'foe',index,cell:41+index}),party={side:'party',id:'companion',cell:39};
const events=[
 {art:'stormCircle',from:hero,to:foe(0),outcome:'hit',hp:-3},
 {art:'stormCircle',from:hero,to:foe(1),outcome:'hit',hp:-3},
 {art:'slash',from:party,to:foe(0),outcome:'hit',hp:-2},
 {art:'slash',from:foe(0),to:hero,outcome:'hit',hp:-1},
 {art:'slash',from:foe(1),to:hero,outcome:'hit',hp:-1},
 {art:'guard',from:foe(2),to:hero,outcome:'block'},
 {art:'wind',from:foe(2),to:{...foe(2),cell:42},outcome:'move'},
];
const plan=battleSoundPlan({revision:1,events,...battleTiming(events)});
if(plan.length!==5||JSON.stringify(plan.map(a=>a.sound))!==JSON.stringify(['lightning','slash','impact','impact','block']))throw Error('sound dedup per actor/art does not preserve separate foes');
window.profileProof={foes:expected.size,residents:RESIDENT_ROLE_IDS.length,plan:plan.map(a=>a.sound)};
function Token({children,label}){
 return <article style={{height:172,display:'grid',justifyItems:'center',borderBottom:'1px solid #70918840'}}>
  <div className="sa-app sa-quarter-combat sa-auto-combat-grid" style={{width:128,height:145,aspectRatio:'auto',background:'transparent'}}>
   <button type="button" data-quarter-actor data-foe style={{position:'absolute',height:110,width:100,left:'50%',top:'85%',transform:'translate(-50%,-83%)'}}>{children}</button>
  </div><small>{label}</small>
 </article>
}
const root=createRoot(document.querySelector('main'));
root.render(<>
 {FOES.map((f,i)=><Token key={'f'+i} label={creatureArt(f)}><QuarterCreature template={f}/></Token>)}
 {RESIDENT_ROLE_IDS.map(role=><Token key={role} label={'residents/'+role}><QuarterCompanion s={s} id={role}/></Token>)}
</>);
window.poseProof=()=>root.render(<>{RESIDENT_ROLE_IDS.flatMap(role=>[0,1,2,3].map(direction=><Token key={role+direction} label={role+' / '+direction}><QuarterCompanion s={{...s,delve:{direction}}} id={role}/></Token>))}</>);
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
try{
 const p=await browser.newPage({viewport:{width:1200,height:1000}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>{
   const path='public'+new URL(r.request().url()).pathname;
   if(path==='public/')return r.fulfill({contentType:'text/html',body:'<style>body{margin:0;background:#638a68;color:#fff;font:11px Arial}main{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}article:nth-child(odd){background:#23463a}article:nth-child(even){background:#b09268}</style><main></main>'});
   return existsSync(path)?r.fulfill({path}):r.abort();
 });
 await p.goto('http://localhost/');
 for(const file of ['adventure','frontierLayout','frontierCombat','frontierParameters'])await p.addStyleTag({path:dir+'/'+file+'.css'});
 await p.addScriptTag({content:outputFiles[0].text});
 const profile=await p.evaluate(()=>window.profileProof);
 assert.deepEqual(profile,{foes:31,residents:6,plan:['lightning','slash','impact','impact','block']});
 await p.locator('[data-quarter-art]').last().waitFor();
 assert.equal(await p.locator('[data-quarter-art]').count(),37);
 const results=await p.locator('[data-quarter-art]').evaluateAll(async nodes=>{
  const out=[];
  for(const node of nodes){
   const image=node.querySelector('img');
   if(image)await image.decode();
   else {
    const bg=node.querySelector('.sa-resident-portrait');
    const url=getComputedStyle(bg).backgroundImage.match(/url\("(.*)"\)/)?.[1];
    const im=new Image();im.src=url;await im.decode();
   }
   const imageNode=node.querySelector('.sa-quarter-actor-image');
   const mask=getComputedStyle(imageNode).maskImage;
   const carrier=node.closest('[data-quarter-actor]').getBoundingClientRect();
   const box=node.getBoundingClientRect();
   const anchor=node.style.getPropertyValue('--qa-y');
   const lift=node.style.getPropertyValue('--qa-lift');
   // Both native and clipped art must anchor to the actual carrier foot,
   // independent of source dimensions, size, or profile.
   const foot=box.top+box.height*parseFloat(anchor)/100;
   const expected=carrier.top+carrier.height*(83-parseFloat(lift))/100;
   out.push({key:node.dataset.quarterArt,alpha:node.dataset.quarterSourceAlpha,mask,footDelta:Math.abs(foot-expected)});
  }
  return out;
 });
 assert(results.every(r=>r.alpha==='native'?r.mask==='none':r.mask.includes('data:image/svg+xml')));
 assert.equal(results.filter(r=>r.key.startsWith('residents/')&&r.alpha==='native').length,6);
 assert.equal(await p.locator('[data-resident-full-body]').count(),6);
 assert(results.every(r=>r.footDelta<0.9),results.filter(r=>r.footDelta>=0.9));
 assert.deepEqual(errors,[]);
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.screenshot({path:process.env.SHOTS+'/actor-qa.jpg',fullPage:true,type:'jpeg',quality:84});}
 await p.evaluate(()=>window.poseProof());await p.waitForFunction(()=>document.querySelectorAll('[data-resident-full-body]').length===24);
 const rotations=await p.locator('[data-resident-full-body]').evaluateAll(async nodes=>{
  const out=[];for(const node of nodes){const img=node.querySelector('.sa-resident-portrait'),style=getComputedStyle(img),image=new Image();const url=style.backgroundImage.slice(5,-2);image.src=url;await image.decode();out.push([node.dataset.residentFullBody,node.dataset.residentDirection,style.backgroundSize,style.backgroundPosition])}return out;
 });
 assert.equal(new Set(rotations.map(r=>r[0]+r[1])).size,24);assert(rotations.every(r=>r[2]==='200% 200%'&&r[3]===(Number(r[1])%2)*100+'% '+Math.floor(Number(r[1])/2)*100+'%'));
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/resident-directions-qa.jpg',fullPage:true,type:'jpeg',quality:90});
 assert.deepEqual(errors,[]);
 console.log('PASS 31 exact creature illustrations, 6 matching full-body residents, 24 independently displayed directions, native alpha preserved, anchors aligned, sound plan dedup');
}finally{await browser.close();}
