import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import ts from 'typescript';
import {chromium} from 'playwright';
const OUT=path.resolve('public-guide-proof');await fs.mkdir(OUT,{recursive:true});
const origins={github:'https://yiictsc.github.io/math-rogue/',custom:'https://learning-rogue.yishigeict.chatgpt.site/'};
const chunks=JSON.parse(process.env.GUIDE_PUBLIC_CHUNKS||'{}');for(const x of ['card','traditional','rush'])assert(chunks[x],x);
const H=b=>createHash('sha256').update(b).digest('hex');
const G=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const save=async(p,b)=>{await fs.mkdir(path.dirname(p),{recursive:true});await fs.writeFile(p,b)};
const walk=async root=>{const out=[];for(const d of await fs.readdir(root,{withFileTypes:true})){const p=path.join(root,d.name);if(d.isDirectory())out.push(...await walk(p));else if(d.isFile())out.push(p)}return out};
const ff=await build({stdin:{resolveDir:process.cwd(),contents:[
"export {allTutorialStories,allTutorialVisuals,allTutorialPairs} from './src/mini-games/card-club/tutorialAll';",
"export {tutorialCurriculum} from './src/mini-games/card-club/tutorialCurriculum';",
"export {tutorialHosts} from './src/mini-games/card-club/tutorialHosts';",
"export {traditionalGuideStories} from './src/mini-games/traditional-games/guideContent';",
"export {CLUB_GAMES} from './src/mini-games/card-club/catalog';"].join('\n')},bundle:true,format:'esm',write:false,platform:'node',logLevel:'error'});
const m=await import('data:text/javascript;base64,'+Buffer.from(ff.outputFiles[0].text).toString('base64'));
const c=m.allTutorialStories,v=m.allTutorialVisuals,t=m.traditionalGuideStories,cu=m.tutorialCurriculum,keys=['intro','goal','turn','example','tip','trivia'];
const all=xs=>[...new Set(xs.flat(Infinity).filter(x=>typeof x==='string'&&x.length>0))];
const cardLines=[...Object.values(c).flatMap(s=>keys.map(k=>s[k])),...Object.values(cu).flatMap(s=>s.lines)];
const cardQuiz=Object.values(c).flatMap(s=>[s.quiz.prompt,s.quiz.success,s.quiz.retry,...s.quiz.options]);
const cardDiagrams=[...Object.values(c).flatMap(s=>[s.diagram.label,...s.diagram.rows.map(r=>r.label)]),...Object.values(v).flatMap(map=>Object.values(map).flatMap(scene=>[scene.title,...scene.rows.flatMap(r=>[r.label,...r.items.filter(i=>i.type==='chip').map(i=>i.text)])]))];
const tradLines=Object.values(t).flatMap(s=>s.steps.flatMap(x=>[x.name,x.line])),tradQuiz=Object.values(t).flatMap(s=>[s.quiz.prompt,s.quiz.success,s.quiz.retry,...s.quiz.options]);
const tradDiagrams=Object.values(t).flatMap(s=>[...s.steps.flatMap(x=>x.rows),...s.quiz.rows].flatMap(x=>[x.label,...x.tokens.filter(token=>token.includes('|')).map(token=>token.replace(/^[+\-]?@/,'').split('|'))]));
const terms=all(Object.values(cu).map(x=>x.introduced)),hostCount=Object.keys(m.tutorialHosts).length;
assert.deepEqual([Object.keys(c).length,m.CLUB_GAMES.length,cardLines.length,Object.values(v).reduce((n,x)=>n+Object.keys(x).length,0),terms.length,Object.keys(t).length,Object.values(t).reduce((n,x)=>n+x.steps.length+1,0),hostCount],[104,104,707,668,155,37,222,10]);
const goalText=await fs.readFile('src/mini-games/after-school-rush/pocket/rushObjectives.ts','utf8'),goals={};
for(const l of goalText.split('\n')){const z=l.match(/^\s*"([^"]+)":\s*(\[.*\]),\s*$/);if(z)goals[z[1]]=JSON.parse(z[2])}
const thumbs=JSON.parse(await fs.readFile('src/mini-games/after-school-rush/pocket/gameplayThumbs.json','utf8'));
assert.equal(Object.keys(goals).length,201);assert.equal(Object.values(goals).flat().length,603);assert.equal(Object.keys(thumbs).length,201);
const expectedRuntime={'accent-context.mjs':'c07f3e7771852cda80762f404b9448f17bae69eb','card-club-all-accent-data.mjs':'6cbd9961d5deb81e616754ddd8afb10ec1886275','traditional-guide-accent-data.mjs':'3e052f7dbfc6f284204469e88c10b254d844f5d7','accent-data.mjs':'e8738fa0e90f4f1ca6a0ffd1fd2dbc2f2c11bc43','curriculum-accent-data.mjs':'b570bb71cfd0b115fbd94e0b37c2e1e6d57d92dd','island-resident-accent-data.mjs':'ef697aefb0f9badd042cd6d14c111d750c109486','rpg-resident-accent-data.mjs':'2101d7f14bf97c77970aa63d1f60832d77fbef0d','worker.js':'7e584fc310a5df5b8287a17afba675cb2039a58b'};
let targets=[];
for(const p of await walk('public/kotoba-chibi')){const b=await fs.readFile(p),rel=p.replace(/^public\//,'');targets.push({p:rel,kind:'runtime',bytes:b.length,sha256:H(b),git:G(b)});if(expectedRuntime[path.basename(p)])assert.equal(G(b),expectedRuntime[path.basename(p)],p)}
assert.equal(targets.length,28);
const previousManifests={'web-asset-manifest.json':{bytes:4853210,sha256:'8509c8860de50e383e525d49c7d12d35948807824ec2419daae2ceecabd1bbd2',git:'5acd6e37c10dc7eef2ec0eca498193827092a972',rows:31945,contentVersion:'79f07f90fa74e394'},'android-asset-pack-manifest.json':{bytes:4242139,sha256:'d6739b2ed2ad3f53060b23bed24f504e2a9472601f401d398a2cb78edc67eaf3',git:'1991a17726c18bba153cecc88905bcd24f62ae7f',rows:28187,contentVersion:'788980a6b3e4d668'}};
const rows=j=>{const a=Object.values(j.packs).flatMap(p=>p.files),map=new Map(a.map(r=>[r.path,r]));assert.equal(a.length,map.size);return map};
const prefix={oldDeclaration:'sfx/table-declarations/',newDeclaration:'sfx/card-club-recommended-declarations/',bgmFallback:'bgm-new/',bgmWeb:'web-audio/bgm-new/',sfx:'sfx/',sfxWeb:'web-audio/sfx/',portraits:'sprites/card-club/tutorial/',rushThumbs:'sprites/after-school-rush/gameplay-thumbs/'};
const expectedCounts={oldDeclaration:2314,newDeclaration:2626,bgmFallback:242,bgmWeb:217,sfx:19054,sfxWeb:142,portraits:10,rushThumbs:201};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function request(origin,p,method='GET'){
 let err;for(let n=0;n<3;n++)try{const r=await fetch(new URL(p,origins[origin]),{method,redirect:'follow',signal:AbortSignal.timeout(60000),headers:{'user-agent':'LearningRogue-public-verification','accept-encoding':'identity'}});if(r.status!==200)throw new Error('HTTP '+r.status+' '+p);return r}catch(e){err=e;if(n!==2)await sleep(1100)}throw err;
}
function verifyManifest(p,b){const expected=previousManifests[p];assert.equal(b.length,expected.bytes,p);assert.equal(H(b),expected.sha256,p);assert.equal(G(b),expected.git,p);const j=JSON.parse(b.toString()),map=rows(j);assert.equal(map.size,expected.rows);assert.equal(j.contentVersion,expected.contentVersion);if(p.startsWith('web')){const counts=Object.fromEntries(Object.entries(prefix).map(([k,pre])=>[k,[...map.keys()].filter(x=>x.startsWith(pre)).length]));assert.deepEqual(counts,expectedCounts);return {map,counts}}return {map}}
const officialEntries=JSON.parse(process.env.GUIDE_OFFICIAL_ENTRIES||'[]'),htmlEntries=[];
for(const origin of Object.keys(origins)){
 const html=await (await request(origin,'index.html')).text();
 // Production's normal startup reads the actual embedded startup-config JSON.
 const tags=[...html.matchAll(/<script\b(?=[^>]*\bid\s*=\s*(?:"startup-config"|'startup-config'|startup-config(?=\s|>)))[^>]*>([\s\S]*?)<\/script>/gi)];assert.equal(tags.length,1,origin+' exactly one official startup-config');
 const config=JSON.parse(tags[0][1]);assert(typeof config.entry==='string'&&Array.isArray(config.resources)&&config.resources.length>0,'actual startup resource plan');
 const u=new URL(config.entry,origins[origin]);assert.equal(u.origin,new URL(origins[origin]).origin);const entry='assets/'+u.pathname.split('/').at(-1);assert(officialEntries.includes(entry),'entry not from exact successful official Pages build: '+entry);htmlEntries.push(entry)
}
assert.equal(htmlEntries[0],htmlEntries[1]);chunks.entry=htmlEntries[0];console.log('Actual both HTML entry from successful Pages:',chunks.entry);
const receipt=[],mapByOrigin={};
for(const origin of Object.keys(origins))for(const p of Object.keys(previousManifests)){
 const r=await request(origin,p),b=Buffer.from(await r.arrayBuffer()),checked=verifyManifest(p,b);receipt.push({origin,path:p,kind:'manifest',bytes:b.length,sha256:H(b),git:G(b),rows:checked.map.size,counts:checked.counts,contentVersion:previousManifests[p].contentVersion});if(p.startsWith('web'))mapByOrigin[origin]=checked.map;else assert.deepEqual(b,await fs.readFile('public/android-asset-pack-manifest.json'));await save(path.join(OUT,origin,p),b)
}
const wm=mapByOrigin.github;for(const row of wm.values())if(row.path.startsWith(prefix.portraits))targets.push({p:row.path,kind:'portrait',bytes:row.size,sha256:row.revision});
const newSlugs=['soil-link-survey','restoring-floor-courier','foliage-observation-album','trolley-brake-trial'];
const latestThumbs=Object.entries(thumbs).filter(([k])=>newSlugs.some(s=>k.endsWith(s)));assert.equal(latestThumbs.length,4);
for(const [,v] of latestThumbs){const p=prefix.rushThumbs+v.file,row=wm.get(p);assert(row);assert.equal(row.revision,v.digest);targets.push({p,kind:'rushThumb',bytes:row.size,sha256:row.revision})}
for(const key of ['oldDeclaration','newDeclaration','bgmFallback','bgmWeb']){const r=[...wm.values()].find(r=>r.path.startsWith(prefix[key]));assert(r);targets.push({p:r.path,kind:'audioHEAD',bytes:r.size})}
for(const [label,p] of Object.entries(chunks))targets.push({p,kind:'chunk',label});
targets.push({p:'index.html',kind:'entry'});
assert.equal(targets.length,new Set(targets.map(t=>t.p)).size,'deduplicated public target list');
async function verify(origin,row){
 const {p,kind}=row,method=kind==='audioHEAD'?'HEAD':'GET',r=await request(origin,p,method),mime=(r.headers.get('content-type')||'').split(';')[0],item={origin,path:p,kind,method,mime,status:r.status};
 if(kind==='audioHEAD'){assert(mime.startsWith('audio/'),[p,mime]);assert.equal(Number(r.headers.get('content-length')),row.bytes,p);return {...item,bytes:row.bytes}}
 const b=Buffer.from(await r.arrayBuffer());Object.assign(item,{bytes:b.length,sha256:H(b),git:G(b)});for(const k of ['bytes','sha256','git'])if(row[k]!==undefined)assert.equal(item[k],row[k],origin+' '+p+' '+k);if(kind==='portrait'||kind==='rushThumb')assert(mime==='image/webp'&&b.subarray(0,4).toString()==='RIFF'&&b.subarray(8,12).toString()==='WEBP');if(/\.(m?js)$/.test(p))assert(['application/javascript','text/javascript'].includes(mime),p+' '+mime);if(p.endsWith('.wasm'))assert(mime==='application/wasm'&&b.subarray(0,8).equals(Buffer.from([0,97,115,109,1,0,0,0])));if(p.endsWith('.css'))assert.equal(mime,'text/css');if(kind==='entry'){assert.equal(mime,'text/html');assert(b.toString().includes(chunks.entry.split('/').at(-1)),origin+' wrong deployment entry')}
 if(kind==='runtime'||kind==='chunk'||kind==='entry')await save(path.join(OUT,origin,p),b);return item
}
const tasks=Object.keys(origins).flatMap(o=>targets.map(r=>[o,r]));
let next=0;await Promise.all(Array.from({length:8},async()=>{while(next<tasks.length){const [o,r]=tasks[next++];try{const item=await verify(o,r);receipt.push(item);console.log('HTTP PASS',o,r.kind,r.p,item.bytes,item.sha256||'HEAD only')}catch(e){receipt.push({origin:o,path:r.p,error:String(e)});console.error('HTTP FAIL',o,r.p,e)}}}));
await save(path.join(OUT,'http-receipt.json'),JSON.stringify(receipt,null,2));assert(receipt.every(r=>!r.error),JSON.stringify(receipt.filter(r=>r.error)));assert.equal(receipt.length,tasks.length+4);
for(const t of targets){const r=receipt.filter(x=>x.path===t.p);assert.equal(r.length,2);if(t.kind!=='entry'&&t.kind!=='audioHEAD')assert.equal(r[0].sha256,r[1].sha256,t.p)}
function decoded(source,file){const ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);assert(!ast.parseDiagnostics.length,file);const strs=[];function visit(n){if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)||ts.isTemplateHead(n)||ts.isTemplateMiddle(n)||ts.isTemplateTail(n))strs.push(n.text);ts.forEachChild(n,visit)}visit(ast);return source+'\n'+strs.join('\n')}
function check(hay,values,label){const vs=all(values),miss=vs.filter(s=>!hay.includes(s));assert.equal(miss.length,0,label+' absent '+miss.length+'/'+vs.length+' '+JSON.stringify(miss.slice(0,10)));return vs.length}
const compiled=[];
for(const origin of Object.keys(origins)){
 const get=async label=>decoded(await fs.readFile(path.join(OUT,origin,chunks[label]),'utf8'),chunks[label]);const card=await get('card'),trad=await get('traditional'),rush=await get('rush');
 const shared=(await Promise.all(Object.keys(chunks).filter(k=>k==='hosts'||k==='chibi'||k.startsWith('guideShared')).map(get))).join('\n');
 const related=card+'\n'+trad+'\n'+shared;let r={origin,card104:104,cardDialogue707:707,cardQuiz104:104,individualDynamicMaps668:668,traditional37:37,traditionalScenes222:222,hosts10:10,terms155:155};
 r.cardStrings=check(card+'\n'+shared,cardLines,'Card actual dialogue');r.cardQuizStrings=check(card+'\n'+shared,cardQuiz,'Card quiz');r.cardDiagramStrings=check(card+'\n'+shared,cardDiagrams,'Card diagram');r.terms=check(card+'\n'+shared,terms,'Card curriculum');
 r.tradStrings=check(trad+'\n'+shared,tradLines,'Traditional dialogue');r.tradQuizStrings=check(trad+'\n'+shared,tradQuiz,'Traditional quiz');r.tradDiagramStrings=check(trad+'\n'+shared,tradDiagrams,'Traditional diagram');
 r.hostStrings=check(related,Object.values(m.tutorialHosts).flatMap(x=>[x.name,x.role]),'all host name and role');r.cardIDs=check(card,Object.keys(c),'Card IDs');r.tradIDs=check(trad,Object.keys(t),'Traditional IDs');
 r.rush201And603=check(rush,[...Object.keys(goals),...Object.values(goals).flat()],'Rush201 IDs/603 purposes');
 check(related,['card-club-all','traditional-table-guide','data-tutorial-game','data-tutorial-visual','data-visual-motion-state','data-guide-game','data-guide-motion'],'actual UI routes and motion');
 compiled.push(r);console.log('COMPILED PASS',JSON.stringify(r));
}
assert.deepEqual({...compiled[0],origin:null},{...compiled[1],origin:null});await save(path.join(OUT,'compiled-receipt.json'),JSON.stringify(compiled,null,2));
const parse=x=>typeof x==='string'?JSON.parse(x):x,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),pcmHash=a=>H(Buffer.from(a.buffer,a.byteOffset,a.byteLength));
const runtime=[];
for(const origin of Object.keys(origins)){
 const base=pathToFileURL(path.join(OUT,origin,'kotoba-chibi')+'/'),imp=p=>import(new URL(p,base).href);
 const {finished,sentences}=await imp('js/frontend.js'),{contextualReader}=await imp('accent-context.mjs'),{load}=await imp('js/tts.mjs');
 const {accentRows}=await imp('accent-data.mjs'),{curriculumAccentRows}=await imp('curriculum-accent-data.mjs'),{islandResidentAccentRows}=await imp('island-resident-accent-data.mjs'),{rpgResidentAccentRows}=await imp('rpg-resident-accent-data.mjs');
 const {cardClubAllAccentRows,cardClubAllAccentUtterances}=await imp('card-club-all-accent-data.mjs'),{traditionalGuideAccentData,traditionalGuideAccentUtterances}=await imp('traditional-guide-accent-data.mjs');
 assert.deepEqual([accentRows.length,curriculumAccentRows.length,islandResidentAccentRows.length,rpgResidentAccentRows.length,cardClubAllAccentRows.length,cardClubAllAccentUtterances.length,traditionalGuideAccentData.length,traditionalGuideAccentUtterances.length],[559,75,329,446,457,364,243,199]);
 const engine=await load('chibi-tts',{base:base.href}),original=engine.reader;assert.deepEqual([...engine.voices].sort(),['mio','yamato']);
 const pieces=text=>sentences(finished(text)).map(s=>s.normalize('NFKC').trim()),key=(a,b)=>JSON.stringify([a,b]);const samples=[];
 for(const [scope,rs,wholes] of [['card-club-all',cardClubAllAccentRows,cardClubAllAccentUtterances],['traditional-table-guide',traditionalGuideAccentData,traditionalGuideAccentUtterances]]){
  const pairs=new Map();for(const w of wholes){const ja=pieces(w[0]),ka=pieces(w[1]);assert.equal(ja.length,ka.length);ja.forEach((a,i)=>{const k=key(a,ka[i]);if(!pairs.has(k))pairs.set(k,[]);pairs.get(k).push(w)})}
  let known=0,choice;for(const [ja,kana,symbols,pitch] of rs){const want={symbols:symbols.split(' '),pitch:Array.from(pitch,Number)};const w=(pairs.get(key(ja,kana))??[]).find(([a,b])=>eq(parse(contextualReader(original,b,a,scope).read_layer1(kana)),want));assert(w,scope+' exact row '+ja);known++;
   const uj=w[0]+' 未知の追加発話です。',uk=w[1]+' みちの ついかはつわです。';assert(eq(parse(contextualReader(original,uk,uj,scope).read_layer1(kana)),parse(contextualReader(original,uk,uj).read_layer1(kana))),'unknown whole fallback');
   if(!choice&&!eq(parse(contextualReader(original,w[1],w[0]).read_layer1(kana)),want))choice=w;
  }
  assert(choice&&known===rs.length);
  for(const voice of engine.voices){const [ja,kana]=choice,opts={voice,speed:.85};engine.reader=contextualReader(original,kana,ja);const a=engine.speak(kana,opts);engine.reader=contextualReader(original,kana,ja,scope);const b=engine.speak(kana,opts);engine.reader=original;assert(a.sampleRate===24000&&b.sampleRate===24000);assert(a.audio.every(Number.isFinite)&&b.audio.every(Number.isFinite));let peak=0;for(const x of b.audio)peak=Math.max(peak,Math.abs(x));assert(peak>.01);const sha=pcmHash(b.audio),before=pcmHash(a.audio);assert.notEqual(sha,before);samples.push({scope,voice,context:ja,reading:kana,matchedRows:known,wholePairs:wholes.length,samples:b.audio.length,sampleRate:b.sampleRate,peak,sha256:sha,noScopeSha256:before})}
 }
 runtime.push({origin,priorCommon634:634,priorResident775:775,card457:457,trad243:243,samples});console.log('ACTUAL PUBLIC RUNTIME',JSON.stringify(runtime.at(-1)));
}
assert.deepEqual({...runtime[0],origin:null},{...runtime[1],origin:null});await save(path.join(OUT,'runtime-receipt.json'),JSON.stringify(runtime,null,2));
console.log('PASS both actual origin 700 scoped rows and exact whole guards, 8 actual model PCM witnesses with both existing base voices.');
// Normal user entrance from a fresh, isolated profile. Do not set localStorage,
// unlock anything, override quotas, or enter real user credentials. Stop if the
// actual normal onboarding/usage limit blocks the entry. Audio bodies are not
// fetched; the requested synthesized voice remains real.
const live=[];
const browser=await chromium.launch({args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
for(const [origin,url] of Object.entries(origins))for(const game of ['card','traditional']){
 const ctx=await browser.newContext({viewport:{width:1280,height:800},locale:'ja-JP',serviceWorkers:'block'});const pg=await ctx.newPage();
 const r={origin,game,normalEntrance:false,voice:false,stage:'title',noSaveOverride:true};
 try{
  await ctx.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin!==new URL(url).origin||/\.(?:mp3|ogg|wav|m4a|flac|opus)(?:$|\?)/i.test(u.pathname)||/(?:\/bgm(?:-new)?\/|\/web-audio\/bgm)/.test(u.pathname))return route.abort();return route.continue()});
  await ctx.addInitScript(()=>{const Native=Worker;window.guideLive={requests:[],samples:[],starts:0};window.Worker=class extends Native{constructor(u,o){super(u,o);this.isGuide=String(u).includes('kotoba-chibi/worker.js');if(this.isGuide)this.addEventListener('message',e=>{const d=e.data;if(d?.audio?.length){let peak=0;for(let i=0;i<d.audio.length;i+=11)peak=Math.max(peak,Math.abs(d.audio[i]));window.guideLive.samples.push({length:d.audio.length,rate:d.sampleRate,peak})}})}postMessage(d,...a){if(this.isGuide)window.guideLive.requests.push({scope:d.accentScope,context:d.context,reading:d.text});return super.postMessage(d,...a)}};const st=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){if(this.buffer&&window.guideLive.samples.some(s=>s.length===this.buffer.length))window.guideLive.starts++;return st.apply(this,a)}});
  await pg.goto(url,{waitUntil:'domcontentloaded',timeout:90000});pg.setDefaultTimeout(15000);
  const notice=pg.locator('[role=dialog][aria-labelledby=web-play-limit-title]');
  if(await notice.isVisible())await notice.getByRole('button',{name:'わかった！',exact:true}).click();
  const menu=pg.getByRole('button',{name:'ミニゲーム',exact:true});await menu.waitFor({timeout:30000});await menu.click();r.stage='launcher';await pg.locator('.mini-launch-grid').waitFor();
  await pg.locator('button[data-mini-game-id='+ (game==='card'?'CARD_CLUB':'TRADITIONAL')+']').click();r.stage='game entry';
  if(game==='card'){
   await pg.locator('.cc-title-modes .cc-primary').click();await pg.locator('.cc-picker-actions .cc-primary').click();await pg.locator('.cc-games [data-game-id=yaniv]').click();await pg.locator('.cc-tutorial-open').click();
  }else{
   await pg.getByRole('button',{name:'ひとりで遊ぶ',exact:true}).click();await pg.locator('.tt-families button').first().click();if(await pg.locator('.tt-variants button').count())await pg.locator('.tt-variants button').first().click();await pg.locator('[data-traditional-guide-open]').click()
  }
  const d=pg.locator(game==='card'?'dialog.cc-tutorial[open]':'dialog.tt-guide-dialog[open]');await d.waitFor();r.normalEntrance=true;r.stage='guide';r.visibleTitle=await d.getAttribute(game==='card'?'data-tutorial-game':'data-guide-game');
  const next=d.locator(game==='card'?'[data-tutorial-next]':'[data-guide-next]');const diagram=d.locator(game==='card'?'[data-tutorial-diagram]':'[data-guide-diagram]');const stepName=game==='card'?'data-tutorial-visual':'data-guide-diagram';const first=await diagram.getAttribute(stepName);
  await pg.waitForFunction(()=>window.guideLive.starts>0,undefined,{timeout:20000});const firstVoice=await pg.evaluate(()=>window.guideLive);
  assert(firstVoice.samples.some(s=>s.rate===24000&&s.peak>.01));assert(firstVoice.requests.some(s=>s.scope===(game==='card'?'card-club-all':'traditional-table-guide')));r.voice=true;
  await next.click();assert.notEqual(await diagram.getAttribute(stepName),first);await pg.waitForFunction(n=>window.guideLive.starts>n,firstVoice.starts,{timeout:20000});r.actualTwoPages=await pg.evaluate(()=>window.guideLive);
  await d.locator(game==='card'?'[data-tutorial-voice]':'[data-guide-voice]').click();await d.locator(game==='card'?'[data-tutorial-close]':'[data-guide-close]').click();await d.waitFor({state:'detached'});r.closed=true;r.stage='complete';
 }catch(e){r.error=String(e);r.visibleTitle=await pg.title().catch(()=>null);r.normalScreen=(await pg.locator('body').innerText({timeout:3000}).catch(()=>'' )).slice(0,1200);console.log('NORMAL ENTRY limitation (no bypass):',origin,game,r.stage,r.error,r.normalScreen)}
 finally{live.push(r);await pg.screenshot({path:path.join(OUT,origin+'-'+game+'.png')}).catch(()=>{});await ctx.close()}
}
await browser.close();await save(path.join(OUT,'normal-entry-receipt.json'),JSON.stringify(live,null,2));console.log('Normal entry result, no saved user data or usage restriction changed:',JSON.stringify(live));
console.log('PUBLIC CORE PASS: dual origin exact manifest and existing assets, compiled 141 guide proof, actual downloaded scope runtime. Normal UI cases are recorded independently.');
