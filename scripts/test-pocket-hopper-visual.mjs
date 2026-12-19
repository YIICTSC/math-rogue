import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';

const modulePath=resolve('src/mini-games/after-school-rush/pocket/spire/spireVisual.ts');
const kanaPath=resolve('src/mini-games/after-school-rush/pocket/lcdKana.ts');
const visual=(await build({stdin:{contents:'import * as visual from '+JSON.stringify(modulePath)+'; import * as kana from '+JSON.stringify(kanaPath)+'; window.visual=visual; window.kana=kana;',
   resolveDir:process.cwd()},bundle:true,write:false,format:'iife'})).outputFiles[0].text;
const out=process.env.SPIRE_SCREENSHOTS, coreFrames=process.env.SPIRE_SNAPSHOTS
  ?JSON.parse(await readFile(process.env.SPIRE_SNAPSHOTS,'utf8')):undefined;
if(out)await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
try{
  const page=await browser.newPage({viewport:{width:1024,height:768},deviceScaleFactor:1,reducedMotion:'reduce'});
  await page.setContent('<style>body{margin:0;background:#191919;}canvas{display:block;image-rendering:pixelated}</style><canvas width=128 height=64>');
  await page.addScriptTag({content:visual});
  const localeResults=await page.evaluate(()=>{
    const {renderSpire}=window.visual,{hasLcdKana,lcdKanaPath,lcdKanaWidth}=window.kana;
    const c=document.querySelector('canvas'),g=c.getContext('2d');
    const targetWords=['スコア','レベル','サイクル','よーい','クリア','おしまい','いちじていし','しまる','さいちょうせん','スタート','つぎのたま','しゅうりょう','みほん','よみこみ','よみこめない','ベスト','もういちど'];
    const fit=targetWords.every(word=>hasLcdKana(word)&&lcdKanaWidth(word,2)<=128&&lcdKanaPath(word,0,0).length>0);
    const source={phase:1,score:157,level:3,x:0,y:0,spring:46,angle:0,floor:[]};
    const capture=(phase,opts)=>{renderSpire(g,{...source,phase},opts);return g.getImageData(0,0,128,64).data;};
    const same=(a,b)=>a.every((v,i)=>v===b[i]);
    const phases=[0,1,2,3,4].map(phase=>{
      const base=capture(phase),english=capture(phase,{locale:'en'}),translated=capture(phase,{locale:'kana'});
      const header=(a,x,w)=>Array.from({length:7},(_,j)=>Array.from(a.slice(((j+2)*128+x)*4,((j+2)*128+x+w)*4))).flat();
      const live=phase===1;
      const samePlayfield=!live||same(english.slice(23*128*4),translated.slice(23*128*4));
      return {phase,englishIdentical:same(base,english),localized:!same(base,translated),
        bothHud:!same(header(base,0,28),header(translated,0,28))&&!same(header(base,100,28),header(translated,100,28)),samePlayfield};
    });
    return {fit,phases};
  });
  assert(localeResults.fit,'all kana words from the three native-pixel HUDs fit and exist');
  assert(localeResults.phases.every(p=>p.englishIdentical&&p.localized&&p.bothHud&&p.samePlayfield),'kana is limited to the Hopper labels at 128×64');
  const stats=await page.evaluate(()=>{
    const {renderSpire,projectSpireFloor}=visual;
    const f={kind:1,position:1,x:0,y:0,z:0,size:8};
    const canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
    const make=(s={})=>({phase:1,score:157,level:3,x:0,y:0,spring:46,angle:0,floor:[],...s});
    const records=new Set();
    const capture=(s,opts)=>{renderSpire(g,s,opts);return g.getImageData(0,0,128,64).data;};
    const same=(a,b)=>a.every((v,i)=>v===b[i]);
    const crop=(a,x,y,w,h)=>Array.from({length:h},(_,j)=>Array.from(a.slice(((y+j)*128+x)*4,((y+j)*128+x+w)*4))).flat();
    const nofloor=capture(make()),left=capture(make({angle:128})),fall=capture(make({spring:-24}));
    const phases=[0,2,3,4].map(phase=>{
      const state=make({phase});
      return {phase,distinct:!same(capture(state),capture(state,{phaseLabel:false}))};
    });
    const state=make({floor:[{...f,x:-8192,z:0,size:23},{...f,x:8192,z:0,size:23,kind:5}]});
    const before=JSON.stringify(state), a=capture(state), b=capture(state);
    for(const k of [1,2,3,4,5]){
      const pixels=capture(make({floor:[{...f,kind:k,x:8960,y:3600,size:20}]}));
      const cells=crop(pixels,89,37,20,16);records.add(cells.join());
    }
    const points=Array.from({length:a.length/4},(_,i)=>a.slice(i*4,i*4+4));
    const shades=new Set(points.map(p=>p[0]));
    const top=crop(a,0,0,128,16), changedHud= !same(top,crop(capture({...state,score:158,level:4}),0,0,128,16));
    const near=crop(a,26,20,23,22).filter((x,i)=>i%4===0);
    const far=crop(capture(make({floor:[{...f,x:-8192*2,z:256,size:16}]})),26,20,23,22).filter((x,i)=>i%4===0);
    return {
      projectedNear:projectSpireFloor(f),projectedFar:projectSpireFloor({...f,z:256}),
      projectedOffset:projectSpireFloor({...f,x:-1024,y:512,z:256}),
      kinds:records.size,phaseLabels:phases,stable:same(a,b),unchanged:JSON.stringify(state)===before,
      grayscale:points.every(p=>p[0]===p[1]&&p[1]===p[2]&&p[3]===255), shades:shades.size,
      contrast:Math.max(...near)>Math.max(...far),changedHud,
      poseAndDirection:!same(crop(nofloor,59,26,11,13),crop(left,59,26,11,13))&&!same(crop(nofloor,59,26,11,13),crop(fall,59,26,11,13)),
    };
  });
  assert.deepEqual(stats.projectedNear,{x:60,y:28,side:8});
  assert.deepEqual(stats.projectedFar,{x:62,y:30,side:4});
  assert.deepEqual(stats.projectedOffset,{x:60,y:31,side:4});
  assert.equal(stats.kinds,5);
  assert(stats.phaseLabels.every(p=>p.distinct));
  assert(stats.stable&&stats.unchanged&&stats.grayscale&&stats.shades>=8&&stats.changedHud&&stats.poseAndDirection&&stats.contrast);
  // Low-contrast distant platforms are still distinguishable from the empty sky.
  const route=coreFrames??{
    ready:{phase:0,score:0,level:1,x:0,y:0,spring:0,angle:196,floor:[]},
    play:{phase:1,score:2,level:1,x:-1900,y:150,spring:46,angle:128,
      floor:[{kind:1,position:1,x:-1024,y:2300,z:80,size:26},{kind:2,position:2,x:5300,y:-1800,z:300,size:46},{kind:4,position:3,x:-2500,y:-2800,z:630,size:33}]},
  };
  for(const [key,s] of Object.entries(route)){
    await page.evaluate(state=>{
      const canvas=document.querySelector('canvas');visual.renderSpire(canvas.getContext('2d'),state);
    },s);
    const canvas=page.locator('canvas');
    if(out)for(const scale of [1,2]){
      await canvas.evaluate((el,s)=>{el.style.width=128*s+'px';el.style.height=64*s+'px';},scale);
      await canvas.screenshot({path:resolve(out,key+'-'+scale+'x.png')});
    }
  }
  if(out){
    await page.evaluate(state=>{
      const c=document.querySelector('canvas');c.style.width='384px';c.style.height='192px';
      window.visual.renderSpire(c.getContext('2d'),state,{locale:'kana'});
    },route.ready);
    await page.locator('canvas').screenshot({path:resolve(out,'kana-ready-3x.png')});
    await page.evaluate(state=>{
      const c=document.querySelector('canvas');window.visual.renderSpire(c.getContext('2d'),state,{locale:'kana'});
    },route.play);
    await page.locator('canvas').screenshot({path:resolve(out,'kana-play-3x.png')});
  }
  console.log('PASS Chromium pixel geometry/Hopper visual contract',JSON.stringify({...stats,localeResults}));
  if(out)await writeFile(resolve(out,'visual-test.json'),JSON.stringify({stats,nativeSourceSnapshots:Boolean(coreFrames),frames:Object.keys(route)},null,2)+'\n');
}finally{await browser.close();}
