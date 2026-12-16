import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'

const address=process.env.APP_URL||'http://127.0.0.1:4197/'
const url=new URL(address)
assert(['localhost','127.0.0.1'].includes(url.hostname),'Disposable QA only')
const key='learning_rogue.gakuro-monsters.v1'
const out=process.env.QA_OUTPUT||'tmp/monsters-postbattle-quiz'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({args:['--disable-dev-shm-usage','--disable-webgl']})
try{
 for(const kind of ['perfect','wrong','reload']){
  const phone=kind==='perfect', viewport=phone?{width:390,height:844}:{width:1280,height:800}
  const context=await browser.newContext({viewport,hasTouch:phone,isMobile:phone,locale:'ja-JP',serviceWorkers:'block'})
  const page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(11000)
  const b=(name,scope=page)=>scope.getByRole('button',{name,exact:typeof name==='string'}).first()
  const act=btn=>phone?btn.tap():btn.click()
  const screen=name=>page.locator('[data-gakuro-monsters="'+name+'"]')
  const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
  await context.addInitScript(()=>{
   localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE')
   localStorage.setItem('pixel_spire_first_adventure_started_v1','true')
   localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学3年生',name:'',schoolYear:2026}))
   localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1')
   localStorage.setItem('learning_rogue.gakuro-monsters.options','2d')
  })
  const debug=new URL(url);debug.searchParams.set('adminDebug','1')
  async function launch(){
   await page.goto(debug.href,{waitUntil:'domcontentloaded',timeout:90000})
   await b('ミニゲーム').waitFor({timeout:85000})
   const webNotice=page.getByRole('dialog').filter({has:page.locator('#web-play-limit-title')});
   if(await webNotice.isVisible())await act(b('わかった！',webNotice))
   for(const label of [/^あとで$/,/^あとで決める$/,/^後で$/])if(await b(label).isVisible())await act(b(label))
   await act(b('ミニゲーム'))
   await act(page.locator('[data-mini-game-id=GAKURO_MONSTERS]'))
   await page.getByRole('heading',{name:'モード選択',exact:true}).waitFor()
   assert.equal(await screen('title').count(),0)
   if(kind==='perfect')await page.screenshot({path:out+'/problem-selection.png'})
   await act(b('計算',page.locator('.mode-category-list')))
   await act(b(/1(?:ケタ|けた)のたし算/))
   const start=b('この条件で開始')
   if(await start.isVisible())await act(start)
   try{await screen('title').waitFor({timeout:25000})}
   catch(err){await page.screenshot({path:out+'/entry-failure.png'});console.log(await page.locator('body').innerText(),errors);throw err}
  }
  await launch()
  if(await b('つづきから').isVisible())await act(b('つづきから'))
  else {await act(b('はじめから'));await act(b('この子と出発'))}
  await screen('field').waitFor()
  assert.equal(await b('学習').count(),0)
  const original=await save()
  // First inspect reveals a hidden creature; inspect again to begin real combat.
  for(let attempt=0;attempt<3&&await screen('field').count();attempt++)await act(b('調べる',screen('field')))
  try{await screen('battle').waitFor()}
  catch(err){await page.screenshot({path:out+'/field-failure.png'});console.log(await page.locator('body').innerText(),errors);throw err}
  assert.equal(await b('学習').count(),0)
  for(let i=0;i<90&&!await screen('quiz').count()&&!await screen('result').count();i++){
   const attack=page.locator('.gm-hand button:enabled').filter({has:page.locator('strong[data-factor]')})
   if(await attack.count())await act(attack.first())
   else await act(b('ターン終了'))
  }
  const quiz=screen('quiz');await quiz.waitFor()
  assert.equal(await quiz.locator('[data-gm-post-battle-quiz] > header').count(),0,'no extra banner above the questions')
  assert.equal(await quiz.getByRole('button',{name:/スキップ|Skip to results/}).count(),0,'no in-quiz skip button')
  const settled=await save(),earned=settled.roster[0].xp-original.roster[0].xp
  assert.equal(earned,10)
  if(kind==='perfect'||kind==='wrong'){
   for(let i=0;i<3;i++){
    const question=quiz.locator('[data-gamepad-initial-scope="math-challenge-'+i+'"] .basic-challenge-question h3')
    await question.waitFor()
    const board=quiz.locator('[data-gamepad-initial-scope^="unit-board-"]')
    if(i===0)await board.waitFor({state:'visible',timeout:1200}).catch(()=>{})
    if(await board.isVisible())await act(board.locator('[data-gamepad-zone=unit-board-return]'))
    const note=quiz.locator('.reward-hint-banner')
    assert.equal(await note.count(),1,'one standard mini-game reward banner')
    assert.equal(await note.innerText(),'3問全問正解で経験値1.2倍')
    const questionBox=await question.boundingBox(), noteBox=await note.boundingBox()
    assert(noteBox && questionBox && noteBox.y+noteBox.height<=questionBox.y,'standard hint sits above the question')
    const [lhs,rhs]=((await question.innerText()).match(/\d+/g)||[]).map(Number)
    assert.match(await question.innerText(),/\+/)
    const target=String(lhs+rhs)
    const options=quiz.locator('[data-gamepad-zone=challenge-options]')
    if(kind==='perfect'&&i===0)await page.screenshot({path:out+'/post-battle-three-questions.png'})
    const choose=kind==='wrong'&&i===0?options.filter({hasNotText:new RegExp('^'+target+'$')}).first():b(target,quiz)
    await act(choose)
   }
  }else{
   await launch();await act(b('つづきから'));await screen('field').waitFor()
   assert.deepEqual(await save(),settled,'reload preserves the saved base reward, not a second settlement')
   await context.close();continue
  }
  await screen('result').waitFor()
  const after=await save(),bonus=kind==='perfect'?2:0
  assert.equal(after.roster[0].xp,settled.roster[0].xp+bonus)
  assert.equal(after.coins,settled.coins);assert.equal(after.study,original.study)
  assert.equal(await page.locator('[data-gm-battle-xp]').getAttribute('data-gm-battle-xp'),String(earned+bonus))
  if(kind==='perfect'){
   await page.screenshot({path:out+'/battle-xp-bonus.png'})
   await launch();await act(b('つづきから'));await screen('field').waitFor()
   assert.deepEqual(await save(),after,'reload cannot pay the same bonus twice')
  }
  assert.deepEqual(errors,[])
  console.log('PASS',kind,'selected addition ×3; battle XP',earned,'bonus',bonus)
  await context.close()
 }
}finally{await browser.close()}
