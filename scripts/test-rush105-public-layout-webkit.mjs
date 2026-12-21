import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright';
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { openRushLauncher, chooseRushProblems, startRushMix } from './fixtures/rush-title-navigation.mjs';

const output=process.env.QA_OUTPUT??'tmp/rush-ios-safe-area';
await mkdir(output,{recursive:true});
const only=process.env.QA_BROWSER??'webkit';
const storageKey='learning-rogue:licensed-pocket-wave:v1';
const oldSave=JSON.stringify({v:1,entries:{'gym/pocket-breakout-v':{best:7}}});
const hollow='lab/pocket-hollow-seeker', book='lab/pocket-library-book-relay';
const cases=[
  {name:'portrait',width:390,height:844,insets:[54,0,34,0],id:book},
  {name:'landscape-left',width:844,height:390,insets:[0,0,21,47],id:book},
];
const raw=process.env.QA_PUBLIC_URLS?.split(',').filter(Boolean)??[];
assert.equal(raw.length,2,'exactly two approved production URLs are required; no defaults or probing');
const signedIndexCandidates=(process.env.QA_EXPECTED_INDEX_ENTRY??'').split(',').filter(Boolean);
assert(signedIndexCandidates.length>0&&signedIndexCandidates.every(asset=>/^index-[\w-]+\.js$/.test(asset)),'require official production Vite index candidates');
const release=process.env.QA_PUBLIC_PRODUCT_SHA;
const receipt=JSON.parse(await readFile(process.env.QA_OFFICIAL_MANIFEST,'utf8'));
assert.equal(receipt.release,release);
const official=new Map(receipt.requests.map(row=>[row.file,row]));
const expectedRushBuild=(process.env.QA_EXPECTED_RUSH_BUILD??'').split(',').filter(Boolean);
assert(expectedRushBuild.length===2&&expectedRushBuild.every(asset=>/^AfterSchoolRush-[\w-]+\.(js|css)$/.test(asset)),'require two official production Rush bundle basenames');
assert(release&&/^[0-9a-f]{40}$/.test(release),'require promoted commit SHA approved by the parent');
const proof=await build({stdin:{contents:"export { pocketRound, pocketList } from './src/mini-games/after-school-rush/pocket/genreCatalog';",resolveDir:process.cwd()},write:false,bundle:true,platform:'node',format:'esm'});
const {pocketRound,pocketList}=await import('data:text/javascript;base64,'+Buffer.from(proof.outputFiles[0].text).toString('base64'));
const expectedRoster=pocketList().length;assert.equal(expectedRoster,105,'exact deployed catalog is 101 retained plus 4 new titles');
const seedFor=id=>{for(let n=0;n<180000;n++)if(pocketRound(n,1).key===id)return n;throw Error('No real opening seed '+id);};
const origins=raw.map((input,i)=>{const root=new URL(input);assert.equal(root.protocol,'https:');assert(!root.search&&!root.hash);return {site:i===0?'pages':'branded',root};});
const report=[],fingerprints=new Map();
const sha256=body=>createHash('sha256').update(body).digest('hex');
const fingerprintOne=async ({site,root})=>{
 const req={cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)};
 const pageDoc=await fetch(root,req);
 assert(pageDoc.ok,'unable to read initialized production index on '+site);
 const html=await pageDoc.text();
 const config=html.match(/<script\b[^>]*\bid=["']startup-config["'][^>]*>([\s\S]*?)<\/script>/i);
 assert(config,site+' is missing its production startup manifest');
 const startup=JSON.parse(config[1]);
 assert(typeof startup.entry==='string'&&typeof startup.worker==='boolean',site+' contains an invalid production startup manifest');
 const moduleUrl=new URL(startup.entry,root);
 assert.equal(moduleUrl.origin,root.origin,site+' boot entry left the approved origin');
 const basename=moduleUrl.pathname.split('/').at(-1);
 assert(signedIndexCandidates.includes(basename),site+' does not yet serve a module entry emitted by the approved production build: '+basename);
 const res=await fetch(moduleUrl,req);
  assert(res.ok,site+' exact approved entry missing');
 const script=Buffer.from(await res.arrayBuffer());
 assert.equal(sha256(script),official.get('assets/'+basename)?.sha256,'public startup bytes equal the official artifact');
 console.log('APPROVED PUBLIC ENTRY',site,basename,sha256(script));
 const rushAssets={};
 for(const name of expectedRushBuild){
  const url=new URL(name,moduleUrl);
  const response=await fetch(url,req);
  assert(response.ok,site+' is not serving '+name+' from the approved official build');
  const bytes=Buffer.from(await response.arrayBuffer());
  const marker=name.endsWith('.js')?'data-asr-clock':'--rush-safe-top';
  assert(bytes.includes(Buffer.from(marker)),site+' asset '+name+' is missing expected layout marker '+marker);
  rushAssets[name]=sha256(bytes);
  assert.equal(rushAssets[name],official.get('assets/'+name)?.sha256,'public Rush bytes match the official artifact');
 }
 const parcelAssets={};
 for(const [file,details] of official){
  if(!file.startsWith('arcade/'))continue;
  const response=await fetch(new URL(file,root),req);
  assert(response.ok,site+' cannot read official artifact '+file);
  const bytes=Buffer.from(await response.arrayBuffer());
  assert.equal(bytes.length,details.bytes,file+' byte count');
  assert.equal(sha256(bytes),details.sha256,file+' official exact SHA-256');
  parcelAssets[file]=details.sha256;
 }
 return {index:basename,indexSha:sha256(script),rushAssets,parcelAssets};
};
for(const origin of origins){
 let result,last;
 for(let attempt=1;attempt<=12;attempt++){
  try{result=await fingerprintOne(origin);break;}
  catch(error){last=error;console.log('Bounded rollout wait',origin.site,attempt,error.message);if(attempt<12)await new Promise(resolve=>setTimeout(resolve,6500));}
 }
 if(!result)throw last;
 fingerprints.set(origin.site,result);
}
assert.deepEqual(fingerprints.get('pages'),fingerprints.get('branded'),'identical current entry JS basename and bytes on both approved origins');
const active='.asr-native-cabinet';
const rectString=(s)=>JSON.stringify(s);
try {
 for(const [engine,type] of Object.entries({chromium,webkit})){
  if(only&&only!==engine)continue;
  const launch=engine==='chromium'?{executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']}:{};
  const browser=await type.launch(launch);
  try {
   for(const {root,site} of origins)for(const c of cases){
    const {name,width,height,id,native,insets:[top,right,bottom,left]}=c;
    const landscape=width>height, compact=width===568;
    const safe={left,top,right:width-right,bottom:height-bottom};
    const label=site+'-'+engine+'-'+name;
    const row={label,viewport:[width,height],insets:c.insets,checks:[],realQuizAnswers:0}; report.push(row);
    const check=(passed,message,evidence)=>{row.checks.push({passed:Boolean(passed),message,...(evidence===undefined?{}:{evidence})}); if(!passed)console.warn('FAIL',label,message,rectString(evidence));};
    const context=await browser.newContext({viewport:{width,height},screen:{width,height},locale:'ja-JP',hasTouch:true,isMobile:true,serviceWorkers:'block'});
    try {
     await context.route(/^https?:\/\//,route=>new URL(route.request().url()).origin===root.origin?route.continue():route.abort());
     await context.addInitScript(({storageKey,oldSave})=>{
      localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
      localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
      localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
      localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
      if(!localStorage.getItem(storageKey))localStorage.setItem(storageKey,oldSave);
     },{storageKey,oldSave});
     const page=await context.newPage();
     const errors=[];page.on('pageerror',err=>errors.push(err.message));
     page.setDefaultTimeout(22000);
     const liveAssets=new Map();
     const expectedSeen=[fingerprints.get(site).index,...expectedRushBuild];
     page.on('response',resp=>{
      const u=new URL(resp.url()),name=u.pathname.split('/').at(-1);
      if(u.origin===root.origin&&resp.ok()&&expectedSeen.includes(name)&&!liveAssets.has(name))
       liveAssets.set(name,resp.body().then(body=>sha256(body),()=>null));
     });
     const target=new URL(root);target.searchParams.set('_proof',release.slice(0,12));
     await page.goto(target.href,{waitUntil:'domcontentloaded',timeout:90000});
     if(!native)await page.addStyleTag({content:':root{'+Object.entries({top,right,bottom,left}).map(([side,value])=>'--asr-safe-'+side+':'+value+'px !important;--app-safe-'+side+':'+value+'px !important;').join('')+'}'});
     const tap=locator=>locator.tap();
     await page.locator('#startup-status').waitFor({state:'hidden',timeout:90000});
     await openRushLauncher(page,tap);
     const tile=page.locator('button[data-mini-game-id=AFTER_SCHOOL_RUSH]');
     check(await tile.count()===1,'ordinary (non-debug) launcher is retained');
     await tap(tile);
     await chooseRushProblems(page,tap);
     await page.getByRole('heading',{name:'ミニゲームラッシュ',exact:true}).waitFor();
     // Enable only the real bootstrap platform class; retain the project's real 62/34px fallback variables.
     if(native)await page.evaluate(()=>document.documentElement.classList.add('app-platform-ios'));
     const titleLibrary=page.getByRole('button',{name:'図鑑',exact:true});
     await tap(titleLibrary);
     const visibleRoster=await page.locator('[data-asr-library-entry]').count();
     check(visibleRoster===expectedRoster,'ordinary issued catalog matches exact checked-out roster '+expectedRoster,visibleRoster);
     const actualKeys=await page.locator('[data-asr-library-entry]').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('data-asr-library-entry')));
     check(new Set(actualKeys).size===expectedRoster,'every roster key occurs once');
     for(const [key,title] of Object.entries({"yard/pocket-mosslight-breath-survey":"ひかり苔の息つぎ","yard/pocket-sunbeam-crossing-guide":"ひだまり横断サポート","lab/pocket-kana-trail-tickets":"ことばの探検きっぷ","yard/pocket-windowlight-photo-run":"放課後 車窓カメラ"})){
      const entry=page.locator('[data-asr-library-entry="'+key+'"]');
      check(await entry.count()===1&&(await entry.innerText()).includes(title),'new native cabinet and title: '+title);
     }
     const new85=page.locator('[data-asr-library-entry="yard/pocket-starlit-parcel-deck"]');
     check(await new85.count()===1&&/星便デッキ/.test(await new85.innerText()),'verified public #85 is Starlit Parcel Deck');
     const previous83=page.locator('[data-asr-library-entry="lab/pocket-word-window-archive"]');
     check(await previous83.count()===1&&/ことばの標本窓/.test(await previous83.innerText()),'verified #83 Word Window Archive is still registered');
     const new84=page.locator('[data-asr-library-entry="lab/pocket-lantern-bracket-lab"]');
     check(await new84.count()===1&&/ひかりのはさみ盤/.test(await new84.innerText()),'verified #84 Lantern Bracket Lab is still registered');
     check(await page.locator('[data-asr-library-entry="yard/pocket-dusk-span-relay"]').count()===0,'held Dusk candidate remains excluded');
     const original82=page.locator('[data-asr-library-entry="yard/pocket-cloud-notebook"]');
     check(await original82.count()===1&&/雲の観測ノート/.test(await original82.innerText()),'verified #82 Cloud Notebook still appears unchanged');
     const oldCard=page.locator('[data-asr-library-entry="gym/pocket-breakout-v"]');
     check(!(await oldCard.isDisabled()),'seeded legacy unlock remains playable');
     await tap(oldCard);
     const full=page.locator('.asr-library-player-body');
     await full.locator('.arduboy-display').waitFor();
     const fullGeometry=await geometry(full);
     const fullBody=await full.boundingBox();
     const inFull=rect=>rect&&fullBody&&
       rect[0]>=Math.max(fullBody.x,safe.left)-1&&rect[1]>=Math.max(fullBody.y,safe.top)-1&&
       rect[0]+rect[2]<=Math.min(fullBody.x+fullBody.width,safe.right)+1&&
       rect[1]+rect[3]<=Math.min(fullBody.y+fullBody.height,safe.bottom)+1;
     const bezel=fullGeometry.shell;
     check(bezel&&bezel[0]>=-.5&&bezel[1]>=-.5&&bezel[0]+bezel[2]<=width+.5&&bezel[1]+bezel[3]<=height+.5,'decorative archive shell fits the visible viewport',bezel);
     check(inFull(fullGeometry.canvas),'real archive LCD is within the safe play area even under simulated cutout',{fullGeometry,fullBody});
     check(fullGeometry.keys.every(key=>inFull(key.rect)&&key.hit&&key.rect[2]>=43.95&&key.rect[3]>=43.95),'real archive controls remain fully hittable in the public full game',fullGeometry.keys);
     await page.screenshot({path:join(output,label+'-full-game.png'),timeout:8000});
     check(fullGeometry.canvas&&Math.abs(fullGeometry.canvas[2]-2*fullGeometry.canvas[3])<=1.1,'standalone full-game LCD retains 2:1',fullGeometry);
     check(!(await page.locator('.asr-time meter').count()),'standalone full-game does not receive a Rush countdown');
     const back=page.getByRole('button',{name:'図鑑にもどる',exact:true});
     const br=await back.boundingBox();
     const backHit=await back.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));});
     check(br&&br.width>=44&&br.height>=44&&br.x>=safe.left-.5&&br.y>=safe.top-.5&&br.x+br.width<=safe.right+.5&&br.y+br.height<=safe.bottom+.5&&backHit,'common 44px Back is fully within safe bounds and hittable',br);
     await tap(back);
     await oldCard.waitFor();
     check(await page.evaluate(key=>localStorage.getItem(key),storageKey)===oldSave,'old save untouched by launch and Back');
     await tap(page.getByRole('button',{name:/タイトルへ/}));
     // Seed only the genuine launcher; never inject a round, move, score or timer state.
     const seed=seedFor(id);
     await page.evaluate(n=>{window.rushQaRestoreRng=Math.random; Math.random=()=>n/2**32;},seed);
     row.seed=seed;
     await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});
     await page.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
     await startRushMix(page,tap);
     const cabinet=page.locator(active);
     await cabinet.waitFor();
     await page.evaluate(()=>{Math.random=window.rushQaRestoreRng;delete window.rushQaRestoreRng;});
     assert.equal(await cabinet.getAttribute('data-asr-entry'),id,'exact genuine opening title');
     const reach=async (condition,max=100)=>{for(let i=0;i<max;i++){if(await condition())return;await page.clock.runFor(50);}throw Error('Could not reach next real round/quiz state: '+await page.locator('.asr-root').getAttribute('data-asr-screen'));};
     const meter=cabinet.locator('.asr-time meter'), meterRead=()=>meter.evaluate(e=>({value:e.value,max:e.max}));
     const nativeCanvas=cabinet.locator('.arduboy-display canvas').first();
     // A mounted canvas can still be blank while its real cartridge loads.
     await reach(async()=>{
      if(!await nativeCanvas.count())return false;
      return await nativeCanvas.evaluate(canvas=>{
       const ctx=canvas.getContext('2d');if(!ctx)return false;
       const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data;
       for(let i=0;i<rgba.length;i+=4)if(rgba[i+3]&&
        (rgba[i]!==rgba[0]||rgba[i+1]!==rgba[1]||rgba[i+2]!==rgba[2]))return true;
       return false;
      });
     },120);
     const first=await geometry(cabinet);
     await page.screenshot({path:join(output,label+'-play.png'),timeout:8000});
     const usable=safe.right-safe.left;
     row.geometry={usable,shell:first.shell,lcd:first.canvas};
     const boxOK=rect=>rect&&rect[0]>=safe.left-1&&rect[1]>=safe.top-1&&rect[0]+rect[2]<=safe.right+1&&rect[1]+rect[3]<=safe.bottom+1;
     check(first.canvas&&Math.abs(first.canvas[2]-2*first.canvas[3])<=1.1,'real canvas preserves 2:1',first);
     check(first.canvas&&Math.abs((first.canvas[0]+first.canvas[2]/2)-(safe.left+safe.right)/2)<=2,'LCD centered in the usable screen, not under the notch',first);
     check(first.viewportWidth===width&&first.documentWidth<=width+1&&first.rootWidth<=first.rootClient+1,'no horizontal overflow',first);
     check(boxOK(first.shell)&&boxOK(first.canvas),'case and display stay within usable bounds',first);
     check(first.keys.filter(k=>k.ab).length===2&&first.keys.length>=4&&first.keys.every(k=>boxOK(k.rect)&&k.hit&&k.rect[2]>=43.95&&k.rect[3]>=43.95),'all active D-pad and A/B targets fit in safe area and remain hittable at 44px',first.keys);
     if(landscape){
      check(first.shell?.[2]>=usable*.88,'horizontal enclosure uses ≥88% of usable width',first.shell);
      check(first.canvas?.[2]>=usable*(compact?.34:.46),'landscape LCD is enlarged, not just the enclosure',first.canvas);
     }else{
      check(first.canvas?.[2]>=width*.73,'portrait game display does not shrink to a thumbnail',first.canvas);
      const before=await meterRead();
      const meterGeo=await cabinet.locator('.asr-time').evaluate(e=>{
       const bounds=e.getBoundingClientRect(),m=e.querySelector('meter'),number=e.querySelector('b');
       return {box:[bounds.x,bounds.y,bounds.width,bounds.height],visibility:getComputedStyle(e).visibility,display:getComputedStyle(e).display,number:number?.textContent,meter:m?.getBoundingClientRect().width};
      });
      await page.clock.runFor(420);
      const after=await meterRead();
      check(boxOK(meterGeo.box)&&meterGeo.box[3]>=8&&meterGeo.visibility==='visible'&&meterGeo.display!=='none'&&meterGeo.meter>70&&Math.abs(parseFloat(meterGeo.number)-before.value/1000)<=.11,'portrait timer and decimal seconds visibly reflect genuine host meter',meterGeo);
      check(before.max>0&&before.value>after.value&&before.value-after.value>=350&&before.value-after.value<=500,'genuine counter follows elapsed time without artificial clamp',{before,after});
      // Stress the actual caption slot, independently of which localization is selected.
      const caption=cabinet.locator('figcaption').first();
      await caption.evaluate(node=>{const more=document.createElement('span');more.dataset.qaLongCaption='';more.textContent=' テスト用の長い説明。'.repeat(24);node.append(more);});
      const afterCaption=await geometry(cabinet);
      row.geometry.captionDelta=Math.max(...afterCaption.canvas.map((v,i)=>Math.abs(v-first.canvas[i])));
      check(still(first.shell,afterCaption.shell)&&still(first.canvas,afterCaption.canvas),'caption growth must not reflow portrait cabinet/LCD by more than 1px',{before:first,afterCaption});
      await caption.locator('[data-qa-long-caption]').evaluate(node=>node.remove());
     }
     const expire=async()=>{
      const status=await cabinet.getAttribute('data-asr-phase');
      if(status==='play'){
       const {value}=await meterRead();
       await page.clock.fastForward(Math.ceil(value)+20);
       await reach(async()=>await cabinet.getAttribute('data-asr-phase')==='feedback');
      }
      await cabinet.locator('.asr-verdict').waitFor();
     };
     await expire();
     const feedback=await geometry(cabinet);
     row.geometry.feedbackDelta=Math.max(...feedback.canvas.map((v,i)=>Math.abs(v-first.canvas[i])));
     check(still(first.shell,feedback.shell)&&still(first.canvas,feedback.canvas),'real first timeout/feedback does not move the device',feedback);
     await page.screenshot({path:join(output,label+'-feedback.png'),timeout:8000});
     for(let next=2;next<=3;next++){
      await reach(async()=>Number(await cabinet.getAttribute('data-asr-round'))===next&&await cabinet.getAttribute('data-asr-phase')==='play');
      await expire();
     }
     const quiz=page.locator('.asr-quiz[data-asr-quiz]');
     await reach(()=>quiz.count());
     const question=quiz.locator('.basic-challenge-question h3,.general-challenge-question h3,.basic-challenge-question [role=heading]').first();
     const answers=quiz.locator('button[data-gamepad-zone=challenge-options]');
     // React lazy lesson/board modules use the paused fake clock too.
     for(let wait=0;wait<600&&!(await answers.first().isVisible());wait++){
      await page.clock.runFor(25);if(wait%10===0)await new Promise(resolve=>setTimeout(resolve,20));
     }
     await question.waitFor({timeout:30000});
     await answers.first().waitFor();
     const board=quiz.locator('[data-gamepad-initial-scope^="unit-board-"]');
     const closeBoard=async()=>{if(await board.isVisible()){
      const x=board.locator('button[data-gamepad-zone=unit-board-close]');
      const box=await x.evaluate(el=>{const b=el.getBoundingClientRect();return {rect:[b.x,b.y,b.width,b.height],hit:el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))};});
      check(boxOK(box.rect)&&box.hit&&box.rect[2]>=43.95&&box.rect[3]>=43.95,'first-visit lesson board close is inside the safe zone and physically 44px',box);
      await page.screenshot({path:join(output,label+'-board.png'),timeout:8000});
      await tap(x);
      await board.waitFor({state:'hidden'});
     }};
     const challenge=quiz.locator('[data-gamepad-question-screen]');
     const quizScope=()=>challenge.getAttribute('data-gamepad-initial-scope',{timeout:3000});
     const firstQuestionScope=await quizScope();
     await closeBoard();
     check(await answers.evaluateAll(buttons=>buttons.length>=4&&buttons.every(el=>!el.disabled)),'X leaves every answer enabled immediately after dismissing the board');
     await page.clock.runFor(1250);
     check(firstQuestionScope.endsWith('-0')&&await quizScope()===firstQuestionScope,'closing the first-visit board with X does not submit an answer under it');
     await tap(challenge.locator('button.unit-board-open-button'));
     await board.waitFor();
     const footer=board.locator('button[data-gamepad-zone=unit-board-return]');
     const footerRect=await footer.boundingBox();
     check(footerRect&&boxOK([footerRect.x,footerRect.y,footerRect.width,footerRect.height]),'the board footer also stays inside safe bounds',footerRect);
     await tap(footer);
     await board.waitFor({state:'hidden'});
     check(await answers.evaluateAll(buttons=>buttons.length>=4&&buttons.every(el=>!el.disabled)),'footer close leaves every answer enabled immediately after dismissing the board');
     await page.clock.runFor(1250);
     check(await quizScope()===firstQuestionScope,'closing the board with its footer does not submit an answer underneath');
     const qb=await question.boundingBox();
     const qtop=await quiz.evaluate(el=>{
      const candidates=[...el.querySelectorAll('button,.reward-hint-banner,.mini-game-reward-hint,[data-gamepad-question-screen] [role=status],.basic-challenge-question h3,.general-challenge-question h3')];
      return candidates.map(e=>{const r=e.getBoundingClientRect();return {name:e.textContent?.trim().slice(0,50),rect:[r.x,r.y,r.width,r.height]};}).filter(p=>p.rect[2]>0&&p.rect[3]>0);
     });
     row.geometry.quizMinY=Math.min(...qtop.map(n=>n.rect[1]));
     const toolbar=await challenge.locator('button.unit-board-open-button').boundingBox();
     row.geometry.quizToolbar=toolbar;
     check(toolbar&&Math.abs(toolbar.x-(safe.left+8))<=2&&Math.abs(toolbar.y-(safe.top+8))<=2,'quiz toolbar consumes each safe inset exactly once',toolbar);
     check(qb&&qb.y>=safe.top+2&&qb.x>=safe.left&&qb.x+qb.width<=safe.right,'actual problem text is clear of the top/side cutout',qb);
     check(qtop.length>=4&&qtop.every(({rect})=>boxOK(rect)),'all visible quiz controls and hint sit inside safe bounds',qtop);
     await page.screenshot({path:join(output,label+'-quiz.png'),timeout:8000});
     for(let i=0;i<3;i++){
      const actual=await quizScope();
      assert(actual.endsWith('-'+i),'real quiz index is sequential before answer '+(i+1)+': '+actual);
      const shown=await question.innerText();
      const terms=shown.match(/([0-9]+)\s*\+\s*([0-9]+)/);
      assert(terms,'ordinary menu selected the real one-digit addition lesson: '+shown);
      const correct=String(Number(terms[1])+Number(terms[2]));
      const answer=answers.getByText(correct,{exact:true});
      await answer.waitFor();
      await tap(answer);
      row.realQuizAnswers++;
      await page.clock.runFor(1280);
      if(i<2)await reach(async()=>await challenge.count()&&(await quizScope())!==actual,120);
     }
     await page.locator('.asr-results').waitFor();
     const signature=fingerprints.get(site);
     const browserChecked=[];
     for(const name of expectedSeen){
      assert(liveAssets.has(name),'live browser did not load official production asset '+name);
      const digest=await liveAssets.get(name);
      if(digest){
       assert.equal(digest,name===signature.index?signature.indexSha:signature.rushAssets[name],'live browser used a different byte stream for '+name);
       browserChecked.push(name);
      }
     }
     row.rushAssets=signature.rushAssets;
     row.browserByteCaptured=browserChecked;
     const correctReport=await page.locator('.asr-quiz-score').innerText();
     check(row.realQuizAnswers===3&&/3問中3問正解/.test(correctReport),'three genuine correct answers accepted and reported',correctReport);
     check(await page.evaluate(key=>localStorage.getItem(key),storageKey)===oldSave,'timeouts and lesson do not corrupt prior save');
     check(errors.length===0,'no browser page errors',errors);
     console.log('SAFE AREA MEASURED',label,JSON.stringify({...row.geometry,rushAssets:row.rushAssets,browserByteCaptured:row.browserByteCaptured,quizTop:qtop,answered:row.realQuizAnswers,failed:row.checks.filter(x=>!x.passed).map(x=>x.message)}));
    }catch(error){
     row.error=String(error.stack??error);
     await page.screenshot({path:join(output,label+'-error.png'),timeout:8000}).catch(()=>{});
     console.warn('ERROR',label,'answered',row.realQuizAnswers,JSON.stringify(row.geometry),row.error);
    }finally{await context.close();}
   }
  }finally{await browser.close();}
 }
}finally{
 await writeFile(join(output,'report.json'),JSON.stringify(report,null,2)+'\n');
 await writeFile(join(output,'verified-entry.json'),JSON.stringify({product:release,sites:Object.fromEntries(fingerprints)},null,2)+'\n');
}
const failures=report.flatMap(row=>[(row.error&&row.label+' '+row.error),...row.checks.filter(r=>!r.passed).map(r=>row.label+': '+r.message)].filter(Boolean));
assert.equal(report.length,4,'two approved hosts × two representative viewports');
const compared=report.filter(r=>r.rushAssets);
if(compared.length)assert(compared.every(row=>JSON.stringify(row.rushAssets)===JSON.stringify(compared[0].rushAssets)),'identical loaded Rush JS/CSS bytes on both approved hosts');
console.log('Public Rush layout:',report.length,'cases;',failures.length,'failures; product',release,'entry',fingerprints.get('pages').index);
assert.equal(failures.length,0,failures.join('\n'));

function still(a,b){return a&&b&&a.every((value,i)=>Math.abs(value-b[i])<=1.1);}
function geometry(host){return host.evaluate(el=>{
 const bounds=node=>{if(!node)return null;const r=node.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
 const shell=el.querySelector('.arduboy-console');
 const canvas=el.querySelector('.arduboy-display canvas,.arduboy-display svg');
 const root=el.closest('.asr-root')??el;
 const keys=[...el.querySelectorAll('.arduboy-ab button,.arduboy-dpad button')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility==='visible'&&e.getAttribute('aria-hidden')!=='true').map(e=>{
  const r=e.getBoundingClientRect();return {rect:bounds(e),hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),ab:Boolean(e.closest('.arduboy-ab')),name:e.getAttribute('aria-label')};
 });
 return {shell:bounds(shell),canvas:bounds(canvas),keys,rootClient:root.clientWidth,rootWidth:root.scrollWidth,documentWidth:document.documentElement.scrollWidth,viewportWidth:window.innerWidth};
});}
