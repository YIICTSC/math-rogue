import fs from 'node:fs/promises';import assert from 'node:assert/strict';import{createServer}from'vite';import{chromium}from'playwright';
let server,browser;const out='tmp/assignment-later';
try{await fs.mkdir(out,{recursive:true});server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'assignment-later-fixture',enforce:'pre',transform(code,id){if(id.endsWith('/src/App.tsx'))return code.replace('    return (\n        <div key={`app-shell-',`    (window as any).__assignmentQA={gameState,assignmentLetter,showAssignmentLetter,pendingMiniGameScreen,pendingAssignmentResumeState,activeAssignment,handleMiniGameSelect,handleMiniGameModeSelect,startGame,continueGame,openManagedAssignment,deferAssignmentAndContinue,MINI_GAMES,GameScreen,GameMode,prepare:(screen=GameScreen.START_MENU,assignment=null)=>{setShowStudentGradeSurvey(false);setStudentProfile({grade:'小学1年生',schoolYear:'2026',dailyAssignmentLanguageMode:'JAPANESE'});setCurrentAssignment(assignment);setPendingManagedAssignmentLetter(null);setStartedDailyAssignmentId(null);setPendingMiniGameScreen(null);setPendingAssignmentResumeState(null);assignmentResumeRequestedRef.current=false;setShowAssignmentLetter(false);setGameState(prev=>({...prev,screen,challengeMode:undefined}));},letter:(assignment,mini=null)=>{setCurrentAssignment(assignment);setPendingMiniGameScreen(mini);setShowAssignmentLetter(true);}};\n    return (\n        <div key={\`app-shell-`);}}]});await server.listen();browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});const page=await browser.newPage(process.env.DAILY_TITLE_PORTRAIT==='1'?{viewport:{width:390,height:844},hasTouch:true}:{viewport:{width:1100,height:850}}),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE',e.message);});page.setDefaultTimeout(20000);await page.addInitScript(()=>{localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学1年',schoolYear:'2026',dailyAssignmentLanguageMode:'JAPANESE'}));localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');});await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);await page.locator('.start-menu-title').waitFor({timeout:90000});await page.waitForTimeout(300);await page.waitForFunction(()=>window.__assignmentQA);
 const prepare=async(screen='START_MENU',assignment=null)=>{await page.evaluate(({screen,assignment})=>window.__assignmentQA.prepare(screen,assignment),{screen,assignment});await page.waitForFunction(screen=>window.__assignmentQA.gameState.screen===screen&&!window.__assignmentQA.showAssignmentLetter,screen).catch(async e=>{console.log('PREPARE FAILED',await page.evaluate(()=>({screen:window.__assignmentQA.gameState.screen,letter:window.__assignmentQA.showAssignmentLetter,pending:window.__assignmentQA.pendingMiniGameScreen,body:document.body.innerText.slice(0,700)})));throw e;});};
 const later=async()=>{await page.locator('.assignment-letter-overlay').getByRole('button',{name:'あとで',exact:true}).click();await page.waitForFunction(()=>!window.__assignmentQA.showAssignmentLetter);};
 const minis=await page.evaluate(()=>window.__assignmentQA.MINI_GAMES.map(g=>g.screen));
 const modal=page.locator('.assignment-letter-overlay');
 const noLetter=async()=>{assert.equal(await modal.count(),0);assert.equal(await page.evaluate(()=>window.__assignmentQA.activeAssignment),null);};
 const act=locator=>process.env.DAILY_TITLE_PORTRAIT==='1'?locator.tap():locator.click();
 const direct=new Set(['MINI_GAME_GAKUROGEAR','MINI_GAME_CARD_CLUB','MINI_GAME_TRADITIONAL','MINI_GAME_GAKURO_ISLAND','MINI_GAME_GAKURO_FANTASIA']);
 for(const screen of minis){
   await prepare('MINI_GAME_SELECT');await page.evaluate(s=>window.__assignmentQA.handleMiniGameSelect(s),screen);
   const expected=screen==='MINI_GAME_CRANE'||direct.has(screen)?screen:'MINI_GAME_MODE_SELECTION';
   await page.waitForFunction(s=>window.__assignmentQA.gameState.screen===s,expected);await noLetter();
   if(screen==='MINI_GAME_CRANE')assert.equal(await page.evaluate(()=>window.__assignmentQA.gameState.craneGameContext),'TITLE');
   else if(expected==='MINI_GAME_MODE_SELECTION'){assert.equal(await page.evaluate(()=>window.__assignmentQA.pendingMiniGameScreen),screen);await page.evaluate(()=>window.__assignmentQA.handleMiniGameModeSelect(window.__assignmentQA.GameMode.MULTIPLICATION));await page.waitForFunction(s=>window.__assignmentQA.gameState.screen===s,screen);}
 }
 // The real title controls, not the handlers used by the old recommendation.
 const isPortrait=process.env.DAILY_TITLE_PORTRAIT==='1';
 const entries=[
   ['RPG','.game-launch-title.rpg'], ['VR','.game-launch-title.vr'],
   ['GAKURO GP','GAKURO_KART'], ['スポーツ','GAKURO_GOLF'],
   ['問題','PROBLEM_CHALLENGE'], ['協力','COOP_SETUP'],
   ['レース','RACE_SETUP'], ...(!isPortrait?[['タイピングモード','TYPING_MODE_SELECTION']]:[]),
 ];
 for(const [label,destination] of entries){
   await prepare();await act(page.getByRole('button',{name:label,exact:true}).first());
   if(destination.startsWith('.')){
     await page.locator(destination).waitFor();await noLetter();
     if(destination.endsWith('.rpg')){await act(page.locator(destination+' .game-launch-menu button').first());await page.waitForFunction(()=>window.__assignmentQA.gameState.screen==='MODE_SELECTION');}
     else await act(page.locator(destination+' .game-launch-back'));
   }else await page.waitForFunction(s=>window.__assignmentQA.gameState.screen===s,destination);
   await noLetter();console.log('No daily prompt:',destination);
 }
 await prepare();await page.evaluate(()=>window.__assignmentQA.startGame());await page.waitForFunction(()=>window.__assignmentQA.gameState.screen==='MODE_SELECTION');await noLetter();
 await prepare();await act(page.getByRole('button',{name:'今日の課題',exact:true}));await modal.waitFor();
 assert.match(await modal.innerText(),/DAILY LETTER/);assert.equal(await page.evaluate(()=>window.__assignmentQA.activeAssignment),null);
 await later();await noLetter();
 await act(page.getByRole('button',{name:'今日の課題',exact:true}));await act(modal.getByRole('button',{name:'課題を始める',exact:true}));
 await modal.waitFor({state:'detached'});
 await page.waitForFunction(()=>window.__assignmentQA.gameState.screen==='START_MENU'&&window.__assignmentQA.activeAssignment?.id.startsWith('daily-'));
 await act(page.getByRole('button',{name:'問題',exact:true}).first());await page.waitForFunction(()=>window.__assignmentQA.gameState.screen==='PROBLEM_CHALLENGE'&&window.__assignmentQA.activeAssignment?.id.startsWith('daily-'));
 const assignment={id:'later-free-test',version:1,title:'Free task',units:[{id:'MATH_G1_U01',name:'Addition',modes:['MULTIPLICATION'],targetCorrect:5}],customProblems:[],gameMode:'FREE',answerMode:'CHOICE',dueAt:null,enforcementLevel:'optional',requirementType:'optional',managementPortal:{assignmentId:'later-free-test'}};
 await prepare();await page.evaluate(a=>window.__assignmentQA.letter(a,'MINI_GAME_DUNGEON_2'),assignment);await page.waitForFunction(()=>window.__assignmentQA.activeAssignment?.id==='later-free-test');await later();assert.equal(await page.evaluate(()=>window.__assignmentQA.gameState.screen),'MINI_GAME_DUNGEON_2');assert.equal(await page.evaluate(()=>window.__assignmentQA.activeAssignment.id),assignment.id);
 await prepare();await page.evaluate(a=>window.__assignmentQA.letter(a,'MINI_GAME_STAR_TIDE'),assignment);await page.waitForFunction(()=>window.__assignmentQA.activeAssignment?.id==='later-free-test');await later();assert.equal(await page.evaluate(()=>window.__assignmentQA.gameState.screen),'MINI_GAME_MODE_SELECTION');assert.equal(await page.evaluate(()=>window.__assignmentQA.pendingMiniGameScreen),'MINI_GAME_STAR_TIDE');
 // Merely reading an inbox letter must not resume a saved game.
 await prepare();await page.evaluate(a=>window.__assignmentQA.openManagedAssignment(a),assignment);await page.waitForFunction(()=>window.__assignmentQA.showAssignmentLetter);await later();assert.equal(await page.evaluate(()=>window.__assignmentQA.gameState.screen),'START_MENU');
 const old=await fs.readFile('scripts/test-assignment-resume-browser.mjs','utf8'),saved=Function(old.slice(old.indexOf('const player ='),old.indexOf('const assignment ='))+';return savedMainState;')();
 await prepare('START_MENU',assignment);await page.evaluate(saved=>{localStorage.setItem('pixel_spire_save_state_v1',JSON.stringify(saved));window.__assignmentQA.continueGame();},saved);await page.waitForFunction(()=>window.__assignmentQA.showAssignmentLetter&&window.__assignmentQA.pendingAssignmentResumeState);await later();await page.waitForFunction(()=>window.__assignmentQA.gameState.screen==='MAP');assert.equal(await page.evaluate(()=>window.__assignmentQA.gameState.player.gold),saved.player.gold);
 // Enforcement has no Later action and the shared handler cannot bypass it.
 for(const level of ['required','launch_lock']){await prepare();await page.evaluate(a=>window.__assignmentQA.letter(a),{...assignment,enforcementLevel:level,requirementType:'required'});await page.waitForFunction(()=>window.__assignmentQA.showAssignmentLetter);assert.equal(await page.locator('.assignment-letter-overlay').getByRole('button',{name:'あとで',exact:true}).count(),0);await page.evaluate(()=>window.__assignmentQA.deferAssignmentAndContinue());assert.equal(await page.evaluate(()=>window.__assignmentQA.showAssignmentLetter),true);}
 await page.screenshot({path:out+'/enforced-letter.png'});assert.deepEqual(errors,[]);console.log(`PASS: ${minis.length} mini-game routes, normal mode-selection handoff, crane context, main adventure, title routes without recommendations, explicit daily opt-in, optional FREE configuration, saved-run Continue, inbox-only close and enforcement guards in actual App.`);
}finally{await browser?.close();await server?.close();}
