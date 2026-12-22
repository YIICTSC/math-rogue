import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createServer} from 'vite';
import {chromium,webkit} from 'playwright';
import {openRushLauncher,chooseRushProblems} from './fixtures/rush-title-navigation.mjs';
import {waitForConversationArt} from './helpers/dialogue.mjs';

const output=process.env.DUNGEONS_FRAMING_OUTPUT??'tmp/dungeons-landscape-entry-proof';
const tool=process.env.DUNGEONS_FRAMING_BROWSER??'chromium';
const runner={chromium,webkit}[tool];assert(runner);
const title=[
 {series:1, id:'high-school-warrior', chapter:'高校生編', hero:'反逆の高校生', act:'終業ベルの向こう'},
 {series:1, id:'elementary-warrior', chapter:'小学生編', hero:'わんぱく小学生', act:'消えた帰り道'},
 {series:1, id:'magic-akari', chapter:'魔法学園編', hero:'星宮あかり', act:'星図の頁を追って'},
 {series:2, id:'dungeons2-lyria', act:'星図の頁を追って'},
 {series:2, id:'dungeons2-ignis', act:'星図の頁を追って'},
];
const sizes=[
 {w:1536,h:710,safe:[0,0,0,0],name:'reported-desktop'},
 {w:844,h:390,safe:[9,0,21,47],name:'phone-left-notch'},
 {w:932,h:430,safe:[0,59,21,0],name:'phone-right-notch'},
 {w:568,h:320,safe:[6,0,15,27],name:'short-landscape'},
 {w:390,h:844,safe:[54,0,34,0],name:'portrait-unchanged'},
];
const all=[];
await mkdir(output,{recursive:true});
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false},optimizeDeps:{include:['react','react-dom/client','react-dom','react/jsx-runtime','three','lucide-react']}});
let browser;
try {
 await server.listen();
 const base='http://127.0.0.1:'+server.httpServer.address().port+'/';
 browser=await runner.launch(tool==='chromium'?{args:['--no-sandbox','--disable-dev-shm-usage']}:undefined);
 for(const caseData of title){
  const {series,id,hero,chapter,act}=caseData;
  const page=await browser.newPage({viewport:{width:1280,height:800},locale:'ja-JP',reducedMotion:'reduce',hasTouch:tool==='webkit',serviceWorkers:'block'});
  page.setDefaultTimeout(45000);const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.dismiss());
  try {
   await page.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
   await page.addInitScript(()=>{
    for(const [key,value] of Object.entries({pixel_spire_first_adventure_started_v1:'true',pixel_spire_student_profile_v1:JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}),learning_rogue_online_ranking_initial_prompt_declined_v1:'1',pixel_spire_language_mode_v1:'JAPANESE',pixel_spire_math_correct_count_v1:'5000'}))localStorage.setItem(key,value);
    localStorage.setItem('learning-rogue:school-base:2',JSON.stringify({version:1,warehouse:[],bank:0,visits:0,clears:{},rescue:null,story:0,dungeons2Clears:8,selectedHero:'dungeons2-lyria'}));
   });
   const click=locator=>tool==='webkit'?locator.tap():locator.click();
   await page.goto(base,{waitUntil:'domcontentloaded',timeout:120000});
   await page.locator('#startup-status').waitFor({state:'hidden',timeout:90000});
   await openRushLauncher(page,click);
   const card=page.locator('button[data-mini-game-id='+ (series===2?'DUNGEON_2':'DUNGEON')+']');
   if(!await card.isVisible()){
    const browse=page.getByRole('button',{name:/^(すべて|全て|すべてのゲーム)$/}).first();
    if(await browse.isVisible())await click(browse);
   }
   await click(card);
   const picker=page.locator('[data-gamepad-initial-scope^=mode-selection-]').first();
   const newGame=page.locator('.wanderer-title').getByRole('button',{name:'ニューゲーム',exact:true});
   await newGame.or(picker).first().waitFor();
   if(await picker.isVisible()) await chooseRushProblems(page,click);
   await click(newGame);
   if(series===1){
    await click(page.locator('.wanderer-chapters').getByRole('button',{name:chapter,exact:true}));
    await click(page.locator('.wanderer-hero-grid').getByRole('button',{name:hero,exact:true}));
   }else await click(page.locator('.abyss-roster [data-hero="'+id+'"]'));
   await click(page.getByRole('button',{name:'この主人公で旅立つ',exact:true}));
   const town=page.locator('.wanderer-town');
   await town.waitFor();

   if(id==='high-school-warrior'){
    // A real town conversation is not affected by the entry-only styling.
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowUp');
    const npc=page.locator('[data-conversation-stage]');
    await npc.waitFor();
    assert.equal(await npc.locator('.conversation-actor').count(),2,'town still shows both participants');
    assert.equal(await page.locator('.dialogue-dungeon-entry').count(),0);
    await click(npc.locator('[data-gamepad-back]'));
    await npc.waitFor({state:'detached'});
   }
   // Walk to the gate normally; no game state is forced into the introduction.
   for(let step=0;step<47;step++)await page.keyboard.press('ArrowRight');
   await page.keyboard.press('ArrowUp');
   const storyRoute=page.locator('.route-list').getByRole('button',{name:/放課後の大冒険/});
   await storyRoute.waitFor({timeout:12000});
   await click(storyRoute);

   const entry=page.locator('.conversation-stage.dialogue-student');
   await entry.waitFor();
   assert(await entry.evaluate(e=>e.classList.contains('dialogue-dungeon-entry')));
   assert.equal(await entry.locator('h2').innerText(),act);
   assert.equal(await entry.locator('.conversation-portrait').getAttribute('data-portrait'),id);
   await waitForConversationArt(page);
   const read=()=>entry.evaluate(root=>{
    const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,r:r.right,b:r.bottom};};
    const q=s=>root.querySelector(s);
    const svg=q('.conversation-portrait > svg'),view=svg.viewBox.baseVal, m=svg.getCTM(),scale=Math.hypot(m.a,m.b);
    const art=rect(svg);
    return {art, view:[view.width,view.height], scale, visibleY:Math.min(1,art.h/(scale*view.height)), head:rect(q('.conversation-header')), name:rect(q('.conversation-actor figcaption')), dialogue:rect(q('.conversation-script')), next:rect(q('.conversation-primary')), close:rect(q('[data-gamepad-back]')), frame:rect(q('.conversation-cast')), background: getComputedStyle(q('.conversation-landscape')).backgroundImage, line:q('.conversation-text').innerText};
   });
   for(const viewport of sizes){
    const {w,h,safe,name}=viewport;
    await page.setViewportSize({width:w,height:h});
    await page.evaluate((insets)=>insets.forEach((value,n)=>document.documentElement.style.setProperty('--ios-ui-safe-'+['top','right','bottom','left'][n],value+'px')),safe);
    await page.evaluate(()=>document.fonts.ready);
    const after=await read();
    if(w>h){
     const inSafe=r=>r.x>=safe[3]-1&&r.r<=w-safe[1]+1&&r.y>=safe[0]-1&&r.b<=h-safe[2]+1;
     for(const r of [after.art,after.head,after.name,after.dialogue,after.next,after.close])assert(inSafe(r),id+' '+name+' unsafe '+JSON.stringify(r));
     assert(after.art.h>=90&&after.art.h<=Math.min(400,.57*h)+1,JSON.stringify(after.art));
     assert(after.visibleY>.99,id+' '+name+' native portrait not contained '+JSON.stringify(after));
     assert(Math.abs(after.art.w/after.art.h-after.view[0]/after.view[1])<.025,JSON.stringify(after));
     assert(after.head.b<after.art.y&&after.art.b<=after.name.y+1&&after.name.b<after.dialogue.y,JSON.stringify(after));
     assert(after.next.h>=44&&after.close.h>=44,JSON.stringify(after));
     for(const selector of ['.conversation-primary','[data-gamepad-back]'])assert(await entry.locator(selector).evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),id+' '+name+' '+selector);
    }
    await page.screenshot({path:join(output,id+'-'+name+'-after.png'),timeout:15000});
    // Drop only the entry-layout opt-in on the actual same frame. This restores
    // the previous production CSS and unchanged atlas viewBox, without mocks.
    await entry.evaluate(e=>e.classList.remove('dialogue-dungeon-entry'));
    const before=await read();
    if(name==='reported-desktop'&&id==='high-school-warrior'){
     assert(before.visibleY<.86&&after.scale<before.scale*.85,JSON.stringify({before,after}));
     assert(before.art.b>before.dialogue.y&&after.art.b<after.dialogue.y,JSON.stringify({before,after}));
     await page.screenshot({path:join(output,id+'-'+name+'-before.png'),timeout:15000});
    }
    if(name==='phone-left-notch'&&(id==='high-school-warrior'||id==='dungeons2-lyria'))await page.screenshot({path:join(output,id+'-'+name+'-before.png'),timeout:15000});
    if(w<h)assert.deepEqual(after,before,'same portrait layout and artwork as before');
    else assert.equal(after.background,before.background,'the real dungeon scenery is unchanged');
    await entry.evaluate(e=>e.classList.add('dialogue-dungeon-entry'));
    all.push({id,series,viewport,after,before});
   }
   await page.setViewportSize({width:568,height:320});
   await page.evaluate(()=>{document.documentElement.style.setProperty('--ios-ui-safe-top','6px');document.documentElement.style.setProperty('--ios-ui-safe-left','27px');document.documentElement.style.setProperty('--ios-ui-safe-bottom','15px');});
   const progress=entry.locator('.conversation-speaker small');
   const total=Number((await progress.innerText()).split('/')[1]);
   assert(total>=2);
   for(let i=1;i<=total;i++){
    assert.equal((await progress.innerText()).replace(/\s+/g,''),i+'/'+total);
    const b=await entry.locator('.conversation-primary').boundingBox();
    assert(b&&b.height>=44&&b.y+b.height<=305+1,JSON.stringify(b));
    await click(entry.locator('.conversation-primary'));
   }
   await entry.waitFor({state:'detached'});
   await page.waitForFunction(key=>{try{return JSON.parse(localStorage.getItem(key)||'null')?.adventure?.storySeen?.includes(1);}catch{return false;}},series===1?'pixel_spire_dungeon_state_v1':'pixel_spire_dungeon_state_2_v1',{timeout:12000});
   assert.deepEqual(errors,[]);
   console.log('PASS '+tool+' Dungeons '+series+' '+id+': official menu, walk, gate, true first story, 5 responsive captures, complete dialogue and saved progress');
  }catch(e){
   await page.screenshot({path:join(output,id+'-failure.png'),timeout:6000}).catch(()=>{});
   console.error('CURRENT',id,page.url(),(await page.locator('h1,h2').allInnerTexts()).slice(0,8),errors);
   throw e;
  }finally{await page.close();}
 }
}finally{
 await writeFile(join(output,'geometry.json'),JSON.stringify(all,null,2));
 await browser?.close();
 await server.close();
}
assert.equal(all.length,title.length*sizes.length);
