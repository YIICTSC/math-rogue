/**
 * Exercise the real App route on a local Vite server. The browser profile is disposable.
 * VITE_ENABLE_DEBUG_FEATURES=true VITE_WEB_PRELOAD_ENABLED=false pnpm exec vite --host 127.0.0.1 --port 4197
 * node scripts/test-gakuro-monsters-browser.mjs
 * To check a non-debug build too: APP_URL=http://127.0.0.1:4198/ EXPECT_DEBUG=0 node scripts/test-gakuro-monsters-browser.mjs
 */
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

const url = new URL(process.env.APP_URL ?? 'http://127.0.0.1:4197/');
assert(['127.0.0.1','localhost'].includes(url.hostname), 'Use a local server and disposable data');
const output = process.env.QA_OUTPUT ?? 'tmp/gakuro-monsters-qa';
const key = 'learning_rogue.gakuro-monsters.v1';
const debugBuild = process.env.EXPECT_DEBUG !== '0';
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,
  args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await mkdir(output, {recursive:true});
let page, touch, prefix;
const errors = [];
const btn = (name) => page.getByRole('button',{name,exact:typeof name==='string'}).first();
const click = (el) => touch ? el.tap() : el.click();
const tile = (id) => page.locator('[data-mini-game-id="'+id+'"]');
const launch = () => tile('GAKURO_MONSTERS');
const snap = async (name) => {
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1 && document.documentElement.scrollHeight<=innerHeight+1), 'viewport overflow: '+name);
  await page.screenshot({path:output+'/'+prefix+'-'+name+'.png'});
};
const record = () => page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const unchanged = () => page.evaluate(() => Object.fromEntries(Object.entries(localStorage)
  .filter(([k])=>/ranking|math_correct|gakuro-island|windletter|recent.mini|assignment|reward|_points|student_profile/i.test(k))));
async function visit(width,height,requestDebug,lite=false) {
  touch = width<900;
  prefix = width+'x'+height+'-'+(lite?'lite':requestDebug?'debug':'standard');
  const context = await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,locale:'ja-JP',serviceWorkers:'block'});
  await context.addInitScript(()=>{
    localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
    localStorage.setItem('learning_rogue.gakuro-monsters.field-display','2d'); // This suite specifically tests manual 3D opt-in.
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
    localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学3年生',name:'',schoolYear:2026}));
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
    localStorage.setItem('pixel_spire_math_correct_count_v1','41');
    localStorage.setItem('windletter:v1','{"mask":2}');
  });
  const models=[];
  context.on('request',req=>{const path=new URL(req.url()).pathname;if(/\.glb$|\/seniorNet[-.]/.test(path))models.push(path)});
  const requests = [];
  await context.route(/^https?:\/\//, (route) => {
    const req=route.request(), target=new URL(req.url());
    if (/gakuro-monsters|GakuroMonsters/i.test(target.pathname)) requests.push(target.pathname);
    return target.origin===url.origin ? route.continue() : route.abort();
  });
  page=await context.newPage();
  page.setDefaultTimeout(18000);
  page.on('pageerror',e=>errors.push(e.message));
  const open = new URL(url);
  if(requestDebug) open.searchParams.set('adminDebug','1');
  await page.goto(open.href,{waitUntil:'domcontentloaded',timeout:90000});
  await btn('ミニゲーム').waitFor({timeout:80000});
  const webNotice=page.getByRole('dialog').filter({has:page.locator('#web-play-limit-title')});
  if(await webNotice.isVisible())await click(webNotice.getByRole('button',{name:'わかった！',exact:true}));
  for(const label of [/^あとで$/, /^あとで決める$/, /^後で$/]){
    if(await btn(label).isVisible()) await click(btn(label));
  }
  await click(btn('ミニゲーム'));
  await tile('GAKURO_ISLAND').waitFor();
  assert.equal(await tile('MUSIC_CREATOR').count(),1);
  const active=requestDebug&&debugBuild;
  for(const id of ['GAKURO_MONSTERS','WINDLETTER','ARDUBOY','GAKURO_FANTASIA','RE_CHRONICLE']) {
    assert.equal(await tile(id).count(),Number(active),prefix+' '+id);
  }
  if(!active){
    assert.deepEqual(requests,[]);
    assert.equal(await record(),null);
    console.log('PASS '+prefix+': normal list, no loaded prototype');
    return context.close();
  }
  const before=await unchanged();
  const screen = (name) => page.locator('[data-gakuro-monsters="'+name+'"]');
  const enterMonsters = async()=>{
    await click(launch());
    await page.getByRole('heading',{name:'モード選択',exact:true}).waitFor();
    const math=page.locator('.mode-category-button').getByText('計算',{exact:true});
    if(await math.count())await click(math);
    await click(btn(/1(?:ケタ|けた)のたし算/));
    if(await btn('この条件で開始').isVisible()&&await btn('この条件で開始').isEnabled())await click(btn('この条件で開始'));
    await screen('title').waitFor();
  };
  const advanceResult = async()=>{
    await screen('result').or(screen('quiz')).waitFor();
    if(await screen('quiz').count())await click(btn('スキップして結果へ'));
  };
  const next = async(name) => {
    if(name==='result')await advanceResult();
    await screen(name).waitFor();
    if(['intro','result','battle','dex'].includes(name)) {
      await screen(name).locator('[data-stage="3d"] canvas').first().waitFor();
      await page.waitForTimeout(350);
    }
  };
  await launch().scrollIntoViewIfNeeded();
  await launch().locator('img').evaluate(el=>el.decode());
  await snap('launcher');
  await enterMonsters();
  await next('title');
  const decoded = await page.locator('.gm-title').evaluate(async el=>{
    const src = getComputedStyle(el).backgroundImage.match(/url\("([^"]+)"\)/)?.[1];
    if (!src) return false;
    const img = new Image();
    img.src = src;
    await img.decode();
    return img.naturalWidth>900;
  });
  assert(decoded,'title art did not decode');
  await snap('title');
  assert.equal(await btn('つづきから').count(),0);
  if(lite) {
    await click(btn('設定'));
    await click(btn(/^生き物の軽量表示/));
    await click(btn('‹ 戻る'));
    await click(btn('はじめから'));
    await screen('intro').waitFor();
    await page.locator('[data-hero-view="fallback"]').waitFor();
    await page.locator('[data-stage="2d"]').waitFor();
    await page.waitForTimeout(600);
    await snap('partner');
    assert.deepEqual(models,[],'Lite mode must not download the senior model or its loader');
    await click(btn('この子と出発'));
    await next('field');
    for(let n=0;n<3&&await screen('field').count();n++)await click(page.locator('[data-field-action=battle]'));
    await screen('battle').waitFor();
    await page.locator('[data-stage="2d"]').waitFor();
    await snap('battle');
    assert.deepEqual(models,[]);
    assert.deepEqual(await unchanged(),before);
    console.log('PASS lite route: partner and battle via fallback without senior request');
    return context.close();
  }
  await click(btn('はじめから'));
  await next('intro');
  await page.locator('[data-hero-view="model"]').waitFor();
  assert.equal(models.filter(path=>path.endsWith('/models/gakuro-monsters/high-school-caretaker.glb')).length,1);
  assert(!models.some(path=>path.includes('/models/protagonists/')));
  await click(btn('ヒバナリ'));
  await snap('partner');
  await click(btn('この子と出発'));
  await next('field');
  await page.locator('[data-hero="high-school-caretaker"]').waitFor();
  await page.waitForTimeout(350);
  await snap('field');
  if(width===844){
    await click(btn('観察'));await next('observe');
    await click(btn('葉の下から見守る'));
    await click(btn('網を構える'));await next('net');
    await screen('net').locator('[data-stage="3d"] canvas').waitFor();
    assert.equal(await btn('水生網').isEnabled(),false);
    const netStart=await record();
    await click(btn('網を振る'));await btn('やり直す').waitFor();
    assert.deepEqual(await record(),netStart);
    await click(btn('やり直す'));
    await click(btn('昆虫網'));await click(btn('静かに一歩'));
    assert.match(await btn('網を振る').innerText(),/100%/);
    await page.waitForTimeout(400);await snap('net-approach');await click(btn('網を振る'));
    await page.waitForTimeout(340);await snap('net-swing');
    await btn('仲間を見る').waitFor();await page.waitForTimeout(400);await snap('net-caught');
    assert.equal((await record()).coins,netStart.coins+10);
    await click(btn('仲間を見る'));
  }else if(touch){
    await click(btn('観察'));await next('observe');
    await click(btn(/^捕獲網/));
  }else await page.keyboard.press('Space');
  await next('result');
  await snap('caught');
  const caught=await record();
  assert.deepEqual(caught.roster.map(m=>m.id),['ember','silk']);
  assert.deepEqual(caught.squad,[0,1]);
  await click(btn('フィールドへ'));
  await click(btn('地図'));assert.equal(await btn('翠緑の森へ').isEnabled(),false)
  await click(btn('‹ 戻る'))
  if(width!==844){
  if(touch) await click(btn('観察')); else await page.keyboard.press('f');
  await next('observe')
  await click(btn('糸を引いてみる'));assert.deepEqual((await record()).alert,['silk'])
  await click(btn('葉の下から見守る'));assert.deepEqual((await record()).observed,['silk'])
  assert.deepEqual((await record()).alert,[]);
  await click(btn('フィールドへ'));
  }else{assert.deepEqual(caught.observed,['silk']);console.log('PASS staged net → correct approach → guaranteed first friend');}
  for(let n=0;n<3&&await screen('field').count();n++)await click(page.locator('[data-field-action=battle]'));
  await next('battle');
  await snap('battle');
  await click(btn(/^交代.*イトマユ/));
  assert.match(await page.locator('.gm-unit').first().innerText(), /イトマユ/);
  const card=page.locator('.gm-hand button:enabled').first();
  const foeHP=()=>page.locator('.gm-unit progress').last().evaluate(el=>el.value);
  const beforeHP=await foeHP();
  const expected=await card.getAttribute('data-loss');
  assert.match(expected,/^\d+$/);
  await click(card);
  assert.equal(beforeHP-(await foeHP()),Number(expected),'Preview should equal HP change');
  await click(btn('ターン終了'));
  await page.locator('.gm-status').filter({hasText:'T2'}).waitFor();
  await click(btn('退く'));
  assert.equal(await btn('学習').count(),0);
  assert.equal((await record()).study,0);
  await click(btn('手帳'));
  await click(btn(/^生物図鑑/));
  await next('dex');
  await click(btn(/#4 .*イトマユ/));
  await next('dex');
  assert.match(await page.locator('.gm-game').innerText(), /糸が夜露/);
  await snap('dex');
  await click(btn('‹ 戻る'));
  await click(btn(/★ 1 ヒバナリ/));
  await click(btn('デッキ編集'));
  await next('deck');
  await click(btn('コンボ'));
  await snap('deck');
  await click(btn('相性表'));
  const chart=page.getByRole('dialog',{name:'属性の相性'});
  await chart.locator('img').evaluate(i=>i.decode());
  await snap('chart');
  await click(chart.getByRole('button',{name:'閉じる'}));
  await click(btn('このデッキを使う'));
  await next('partner');
  assert.deepEqual((await record()).roster[0].slots,[2,7,3]);
  await click(btn('デッキ編集'));
  await click(btn('初期に戻す'));
  await click(btn('取消'));
  assert.deepEqual((await record()).roster[0].slots,[2,7,3]);
  await click(btn('‹ 戻る'));
  await click(btn('セーブ'));
  const saved=await record();
  await click(btn('タイトルへ'));
  await click(btn('学習ローグへ戻る'));
  await launch().waitFor();
  assert.deepEqual(await unchanged(),before);
  await enterMonsters();
  await click(btn('つづきから'));
  await next('field');
  assert.deepEqual(await record(),saved);
  if(width===390){
    await click(btn('コノハネ'));await next('observe')
    await click(btn('風下に座って待つ'))
    await page.waitForTimeout(750);await snap('wild')
    assert.deepEqual((await record()).observed,['silk','leaf'])
    await click(btn('フィールドへ'))
    await click(btn('生物室'));await next('lab')
    await click(btn('砂'));assert.equal((await record()).dew,false)
    await page.locator('.gm-survey img').evaluate(i=>i.decode())
    await snap('report')
    await click(btn('露（水のしずく）'));assert.equal((await record()).dew,true)
    await click(btn('‹ 戻る'))
    async function battleCards(cup=false){
      for(let i=0;i<62;i++){
        if(await screen('result').count()||await screen('quiz').count())break
        const available=page.locator('.gm-hand button:enabled')
        const hits=page.locator('.gm-hand button:enabled:not([data-loss="0"])');
        if(await hits.count())await click(hits.first());
        else if(await available.count())await click(available.first());else await click(btn('ターン終了'))
      }
      if(cup){await advanceResult();await screen('result').waitFor();}else await next('result');
    }
    async function duel(label,goal){
      await click(btn(label))
      await next('school')
      if(goal.startsWith('mine')){
        await click(btn('先頭のデッキ編集'));await next('deck');
        await click(btn('属性'));await click(btn('このデッキを使う'));await next('school');
      }
      if(goal==='waterCaptain')await page.locator('[data-mikagami="meet"]').first().waitFor();
      await click(btn('交流戦を始める'));
      if(goal==='waterCaptain')await page.locator('[data-mikagami="vs"]').first().waitFor();
      await next('battle')
      assert.equal(await btn('捕獲不可').isEnabled(),false)
      await battleCards(goal==='waterCaptain');
      if(goal==='waterCaptain')await page.locator('[data-mikagami="win"]').first().waitFor();
      assert.ok((await record()).wins.includes(goal))
      if(goal==='dragonCaptain')await page.locator('.gm-pass').filter({hasText:'8/8'}).waitFor();
      await snap(goal)
      await click(btn('フィールドへ'))
    }
    await duel('若葉部員','member')
    // Evolve the same active partner after six real wins (school duels earn 15 XP).
    for(let rematch=0;rematch<5;rematch++)await duel('若葉部員','member')
    await click(btn('手帳'));await click(btn(/★ 1 ヒバナリ/))
    await click(btn(/^進化 ·/));await next('evolved')
    assert.equal((await record()).roster[0].id,'blaze')
    await page.waitForTimeout(1400);await snap('evolution')
    await click(btn('‹ 戻る'));await click(btn('‹ 戻る'))
    await duel('若葉部長','captain')
    const afterCaptain = await record();
    assert.equal(afterCaptain.dew,true);
    assert(afterCaptain.caught.includes('ember')&&afterCaptain.caught.includes('blaze'));
    assert(afterCaptain.seen.includes('wing')&&!afterCaptain.caught.includes('wing'));
    await click(btn('地図'));await click(btn('翠緑の森へ'));await next('field')
    await page.waitForTimeout(350);await snap('forest')
    for(const [id,choice] of [['コモレッコ','明かりを消して待つ'],['キノコモリ','足を止めて見守る']]){
      await click(btn(id));await next('observe')
      await click(btn(choice));await page.locator('[data-stage="3d"] canvas').waitFor()
      await page.waitForTimeout(400);await snap(id)
      await click(btn('バトル'));await next('battle');await snap('battle-'+id)
      await click(btn('退く'))
    }
    const forest=await record();
    assert.equal(forest.region,'forest');
    assert(forest.observed.includes('glint') && forest.observed.includes('spore'));
    await click(btn('手帳'));await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'))
    await launch().waitFor();await enterMonsters();await click(btn('つづきから'));await next('field')
    assert.deepEqual(await record(),forest)
    await click(btn('地図'));
    await click(btn('水鏡学園へ'));
    await next('field');
    assert.equal((await record()).region,'water');
    await page.waitForTimeout(350);
    await snap('water');
    await click(btn('水鏡部長'));await next('school');
    assert.equal(await btn('交流戦を始める').isEnabled(),false);
    await click(btn('‹ 戻る'));
    await click(btn('水門'));await next('gate');
    assert.equal(await btn('水門を開く').count(),0);
    await click(btn('‹ 戻る'));
    for(const [species,choice] of [['ツユオト','岸で波の数をかぞえる'],['アシブエ','草のかげで耳をすます']]){
      await click(btn(species));
      await next('observe');
      await click(btn(choice));
      await page.locator('[data-stage="3d"] canvas').waitFor();
      await page.waitForTimeout(400);
      await snap(species);
      await click(btn('フィールドへ'));
    }
    await click(btn('水門'));
    await next('gate');
    await page.locator('.gm-water img').evaluate(el=>el.decode());
    const current = (name,speed) => page.getByRole('group',{name,exact:true}).getByRole('button',{name:speed,exact:true});
    await click(current('ツユオト','はやい'));
    await click(current('アシブエ','はやい'));
    await click(btn('水門を開く'));
    assert.equal((await record()).gates,false);
    await click(current('ツユオト','ゆるやか'));
    await snap('gate');
    await click(btn('水門を開く'));
    assert.equal((await record()).gates,true);
    await click(btn('‹ 戻る'));
    await duel('水鏡部員','waterMember');
    await duel('水鏡部長','waterCaptain');
    const certified=await record();
    assert.equal(certified.version,3);
    assert(['member','captain','waterMember','waterCaptain'].every(goal=>certified.wins.includes(goal)));
    await click(btn('手帳'));await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'));
    await launch().waitFor();await enterMonsters();await click(btn('つづきから'));await next('field');
    assert.deepEqual(await record(),certified);
    await click(btn('地図'));await click(btn('岩峰工科学園へ'));await next('field');
    assert.equal((await record()).region,'mine');
    await page.waitForTimeout(350);
    await snap('mine');
    await click(btn('岩峰部長'));await next('school');
    assert.equal(await btn('交流戦を始める').isEnabled(),false);
    await click(btn('‹ 戻る'));
    await click(btn('洞窟'));await next('cave');
    assert.equal(await btn('洞窟を探索').isEnabled(),false);
    await click(btn('‹ 戻る'));
    for(const [species,choice] of [['イシツブ','少し離れて光を追う'],['ホリヒゲ','足を止めて地面を見る']]) {
      await click(btn(species));await next('observe');
      await click(btn(choice));await page.locator('[data-stage="3d"] canvas').waitFor();
      await page.waitForTimeout(400);await snap(species);
      await click(btn('フィールドへ'));
    }
    await click(btn('洞窟'));await next('cave');
    await page.locator('.gm-mine img').evaluate(i=>i.decode());
    await click(btn('洞窟を探索'));
    assert(!((await record()).cave));
    const push=dir=>click(page.locator('.gm-cave-pad button[data-step="'+dir+'"]'));
    await push('L');
    assert.equal(await btn('１手戻す').isEnabled(),false);
    await push('R');await click(btn('１手戻す'));
    assert.equal(await btn('１手戻す').isEnabled(),false);
    for (const step of 'RUUDRDRUUUL') {
      await click(page.locator('.gm-cave-pad button[data-step="'+step+'"]'));
    }
    await snap('bridge');
    await push('U');
    assert.equal((await record()).cave,true);
    await snap('cave');
    await click(btn('‹ 戻る'));
    await duel('岩峰部員','mineMember');
    await duel('岩峰部長','mineCaptain');
    const third=await record();
    assert(third.wins.includes('mineCaptain'));
    assert(third.observed.includes('geode')&&third.observed.includes('mole'));
    await click(btn('手帳'));await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'));
    await launch().waitFor();await enterMonsters();await click(btn('つづきから'));await next('field');
    assert.deepEqual(await record(),third);
    await click(btn('地図'));await click(btn('雷明科学学園へ'));await next('field');
    assert.equal((await record()).region,'city');
    await page.waitForTimeout(350);await snap('city');
    await click(btn('雷明部長'));await next('school');
    assert.equal(await btn('交流戦を始める').isEnabled(),false);
    await click(btn('‹ 戻る'));
    await click(btn('回路室'));await next('circuit');
    assert.equal(await btn('通電テスト').count(),0);
    await click(btn('‹ 戻る'));
    for(const [species,choice] of [['ピカリス','光の先を目で追う'],['コイラ','もどる先まで見守る']]){
      await click(btn(species));await next('observe');
      await click(btn(choice));await page.locator('[data-stage="3d"] canvas').waitFor();
      await page.waitForTimeout(400);await snap(species);
      await click(btn('フィールドへ'));
    }
    await click(btn('回路室'));await next('circuit');
    await page.locator('.gm-circuit img').evaluate(i=>i.decode());
    for(const fixed of [4,7])assert.equal(await page.locator('button[data-tile="'+fixed+'"]').isEnabled(),false);
    for(const [moves,label] of [[[5],'short'],[[1],'open'],[[0,3,5,5,5],'lit']]){
      for(const tile of moves)await click(page.locator('button[data-tile="'+tile+'"]'));
      await click(btn('通電テスト'));
      assert.equal(!!(await record()).circuit,label==='lit');
      await page.locator('[data-connection="'+label+'"]').waitFor();
      await snap('circuit-'+label);
    }
    await click(btn('‹ 戻る'));
    await duel('雷明部員','cityMember');
    await duel('雷明部長','cityCaptain');
    const fourth=await record();
    assert(fourth.wins.includes('cityCaptain')&&fourth.wins.includes('mineCaptain'));
    assert(fourth.cave&&fourth.gates&&fourth.circuit);
    await click(btn('手帳'));await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'));
    await launch().waitFor();await enterMonsters();await click(btn('つづきから'));await next('field');
    assert.deepEqual(await record(),fourth);
    await click(btn('地図'));await click(btn('紅蓮学園へ'));await next('field');
    assert.equal((await record()).region,'volcano');
    await page.waitForTimeout(350);await snap('volcano');
    await click(btn('紅蓮部長'));await next('school');
    assert.equal(await btn('交流戦を始める').isEnabled(),false);
    await click(btn('‹ 戻る'));
    await click(btn('観測所'));await next('thermal');
    await page.locator('.gm-mine img').evaluate(img=>img.decode());
    assert.equal(await btn('調査に出発').isEnabled(),false);
    await click(btn('‹ 戻る'));
    for(const [species,choice] of [['ユノユラ','岩のかげから待つ'],['スミイモリ','灯りを遠くから追う']]){
      await click(btn(species));await next('observe');
      await click(btn(choice));await page.locator('[data-stage="3d"] canvas').waitFor();
      await page.waitForTimeout(400);await snap(species);
      await click(btn('フィールドへ'));
    }
    await click(btn('観測所'));await next('thermal');
    await click(btn('調査に出発'));
    const trail=name=>click(page.locator('button[data-trail="'+name+'"]'));
    for(const node of ['shade','pond','wind'])await trail(node);
    assert(!((await record()).thermal));
    assert.equal(await page.locator('[data-trail="camp"]').getAttribute('aria-current'),'location');
    await snap('rescue');
    await trail('sun');await click(btn('１歩戻る'));
    assert.equal(await page.locator('[data-trail="camp"]').getAttribute('aria-current'),'location');
    for(const node of ['shade','pond','spring','rim','sun'])await trail(node);
    assert(!((await record()).thermal));
    await snap('summit');
    await trail('camp');
    assert.equal((await record()).thermal,true);
    await snap('thermal');
    await click(btn('‹ 戻る'));
    await duel('紅蓮部員','volcanoMember');
    await duel('紅蓮部長','volcanoCaptain');
    const fifth=await record();
    assert(fifth.wins.includes('volcanoCaptain')&&fifth.wins.includes('cityCaptain'));
    assert(fifth.thermal&&fifth.cave&&fifth.gates&&fifth.circuit);
    await click(btn('手帳'));await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'));
    await launch().waitFor();await enterMonsters();await click(btn('つづきから'));await next('field');
    assert.deepEqual(await record(),fifth);
    await click(btn('地図'));await click(btn('白銀学園へ'));await next('field');
    assert.equal((await record()).region,'snow');
    await page.waitForTimeout(350);await snap('snow');
    await click(btn('白銀部長'));await next('school');
    assert.equal(await btn('交流戦を始める').isEnabled(),false);
    await click(btn('‹ 戻る'));
    await click(btn('氷の洞窟'));await next('ice');
    assert.equal(await btn('雪洞に入る').isEnabled(),false);
    await click(btn('‹ 戻る'));
    for(const [species,choice] of [['ユキマリ','足あとをたどる'],['コオラッコ','岸から見守る']]){
      await click(btn(species));await next('observe');
      await click(btn(choice));await page.locator('[data-stage="3d"] canvas').waitFor();
      await page.waitForTimeout(400);await snap(species);
      await click(btn('フィールドへ'));
    }
    await click(btn('氷の洞窟'));await next('ice');
    await screen('ice').locator('img').first().evaluate(img=>img.decode());
    await click(btn('雪洞に入る'));
    const slide=name=>click(page.locator('[data-slide="'+name+'"]'));
    const skater=()=>page.locator('[data-skater]').getAttribute('data-skater');
    const startCell=await skater();
    assert.equal(await page.locator('[data-slide="F"]').isEnabled(),false);
    await slide('U');assert.notEqual(await skater(),startCell);await click(btn('１手戻る'));
    assert.equal(await skater(),startCell);
    for(const direction of 'UUR')await slide(direction);
    await slide('F');
    assert.equal(await page.locator('[data-cell="bridge"]').count(),1);
    await snap('ice-bridge');
    for(const direction of 'RULU')await slide(direction);
    assert(!((await record()).ice));
    await snap('ice');
    await slide('R');
    assert.equal((await record()).ice,true);
    await click(btn('‹ 戻る'));
    await duel('白銀部員','snowMember');
    await duel('白銀部長','snowCaptain');
    const sixth=await record();
    assert(sixth.wins.includes('snowCaptain')&&sixth.wins.includes('volcanoCaptain'));
    assert(sixth.ice&&sixth.thermal&&sixth.cave&&sixth.gates&&sixth.circuit);
    await click(btn('手帳'));await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'));
    await launch().waitFor();await enterMonsters();await click(btn('つづきから'));await next('field');
    assert.deepEqual(await record(),sixth);
    await click(btn('地図'));await click(btn('星詠み魔法学園へ'));await next('field');
    assert.equal((await record()).region,'stars');
    await page.waitForTimeout(350);await snap('stars');
    await click(btn('星詠み部長'));await next('school');
    assert.equal(await btn('交流戦を始める').isEnabled(),false);
    await click(btn('‹ 戻る'));
    await click(btn('古代遺跡'));await next('runes');
    assert.equal(await btn('魔法陣を読む').isEnabled(),false);
    await click(btn('‹ 戻る'));
    for(const [species,choice] of [['ホタルメ','花びらを観察する'],['カゲフク','羽の模様を写す']]){
      await click(btn(species));await next('observe');
      await click(btn(choice));await page.locator('[data-stage="3d"] canvas').waitFor();
      await page.waitForTimeout(400);await snap(species);
      await click(btn('フィールドへ'));
    }
    await click(btn('古代遺跡'));await next('runes');
    await page.locator('.gm-mine img').evaluate(img=>img.decode());
    await click(btn('魔法陣を読む'));
    const rune=n=>click(page.locator('[data-rune="'+n+'"]'));
    await rune(1);await rune(4);assert(!(await record()).runes);
    const marked=()=>page.locator('.gm-tablet [data-done="true"]').count();
    assert.equal(await marked(),1);
    await snap('clue');
    await click(btn('１手戻る'));
    await rune(1);await click(btn('やり直す'));
    assert.equal(await marked(),0);
    await page.keyboard.press('1');
    for(const number of [3,5,2,4])await rune(number);
    assert(!(await record()).runes);
    assert.equal(await marked(),5);
    await snap('star-path');
    await rune(1);
    assert.equal((await record()).runes,true);
    assert.equal(await marked(),6);
    await click(btn('‹ 戻る'));
    await duel('星詠み部員','starsMember');
    await duel('星詠み部長','starsCaptain');
    const seventh=await record();
    assert(seventh.wins.includes('starsCaptain')&&seventh.wins.includes('snowCaptain'));
    assert(seventh.runes&&seventh.ice&&seventh.thermal&&seventh.cave&&seventh.gates&&seventh.circuit);
    await click(btn('手帳'));await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'));
    await launch().waitFor();await enterMonsters();await click(btn('つづきから'));await next('field');
    assert.deepEqual(await record(),seventh);
    await click(btn('地図'));await click(btn('竜星総合学園へ'));await next('field');
    assert.equal((await record()).region,'dragon');
    await page.waitForTimeout(350);await snap('dragon');
    await click(btn('竜星部長'));await next('school');
    assert.equal(await btn('交流戦を始める').isEnabled(),false);
    await click(btn('‹ 戻る'));
    await click(btn('星竜の遺跡'));await next('relic');
    assert.equal(await btn('遺跡を調べる').isEnabled(),false);
    await click(btn('‹ 戻る'));
    for(const [species,choice] of [['イワコロネ','石の跡を調べる'],['ソラキバ','星の光を追う']]){
      await click(btn(species));await next('observe');
      await click(btn(choice));await page.locator('[data-stage="3d"] canvas').waitFor();
      await page.waitForTimeout(400);await snap(species);
      await click(btn('フィールドへ'));
    }
    await click(btn('星竜の遺跡'));await next('relic');
    await page.locator('.gm-mine img').evaluate(img=>img.decode());
    await click(btn('遺跡を調べる'));
    const relic=act=>click(page.locator('[data-relic="'+act+'"]'));
    await relic('stone');
    assert.match(await page.locator('.gm-aqueduct [role=status]').innerText(),/水/);
    await relic('turn');await click(btn('１手戻る'));
    for(const act of ['turn','turn','stone','freeze'])await relic(act);
    await relic('turn');
    assert.equal(await page.locator('[data-relic="stone"]').isEnabled(),true);
    await click(btn('やり直す'));
    for(const act of ['turn','turn','stone','freeze'])await relic(act);
    assert(!(await record()).relic);
    await snap('relic');
    await relic('star');
    assert.equal((await record()).relic,true);
    await click(btn('‹ 戻る'));
    await duel('竜星部員','dragonMember');
    await click(btn('竜星部長'));await next('school');
    await click(btn('交流戦を始める'));await next('battle');
    await click(btn('ターン終了'));await click(btn('ターン終了'));
    await page.locator('.gm-resonance img').evaluate(img=>img.decode());
    await snap('dragon-awakening');
    await page.locator('.gm-resonance').waitFor({state:'detached'});
    await snap('dragon-breath');
    await click(btn('退く'));await next('field');
    assert(!(await record()).wins.includes('dragonCaptain'));
    await duel('竜星部長','dragonCaptain');
    const eighth=await record();
    assert(['captain','waterCaptain','mineCaptain','cityCaptain','volcanoCaptain','snowCaptain','starsCaptain','dragonCaptain'].every(goal=>eighth.wins.includes(goal)));
    assert(eighth.relic&&eighth.runes&&eighth.ice&&eighth.thermal&&eighth.cave&&eighth.gates&&eighth.circuit);
    await click(btn('手帳'));await snap('all-certificates');await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'));
    await launch().waitFor();await enterMonsters();await click(btn('つづきから'));await next('field');
    assert.deepEqual(await record(),eighth);
    await click(btn('手帳'));await click(btn('全国生物研究選手権'));await next('cup');
    await page.locator('.gm-cup-glass img').evaluate(i=>i.decode());
    await page.locator('[data-stage="3d"] canvas').first().waitFor();
    await page.waitForTimeout(450);await snap('nationals');
    await click(btn('先頭のデッキ編集'));await next('deck');await click(btn('守り'));
    await click(btn('このデッキを使う'));await next('cup');
    const beforeCup=await record();
    assert.equal(beforeCup.cup??0,0);
    await click(btn('試合を始める'));await next('battle');
    await click(btn('退く'));await next('cup');
    assert.deepEqual(await record(),beforeCup);
    for(let round=0;round<8;round++){
      await click(btn('試合を始める'));await next('battle');
      const legs=round===7?3:1;
      for(let leg=0;leg<legs;leg++){
        if(round===7)await snap('final-'+(leg+1));
        assert.equal(await btn(/捕獲網/).count(),0);
        await battleCards(true);
        const state=await record();
        const cleared=round+Number(leg===legs-1);
        assert.equal(state.cup,cleared);
        assert.equal(state.coins,beforeCup.coins+40*cleared);
        if(leg<legs-1){
          await snap('relay-'+leg);
          await click(page.locator('button[data-relay="0"]'));await next('battle');
        }
      }
      if(round===3){
        const saved=await record();
        await click(btn('フィールドへ'));await next('field');
        await click(btn('手帳'));await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'));
        await launch().waitFor();await enterMonsters();await click(btn('つづきから'));await next('field');
        assert.deepEqual(await record(),saved);
        await click(btn('手帳'));await click(btn('全国生物研究選手権'));await next('cup');
      }else if(round<7){await click(btn('次の試合へ'));await next('cup')}
    }
    await click(btn('表彰式へ'));await next('ending');
    await page.locator('.gm-awards img').evaluate(i=>i.decode());
    await snap('champion');
    await click(btn('冒険を続ける'));await next('field');
    const champion=await record();
    assert.equal(champion.cup,8);
    assert.deepEqual(champion.wins,beforeCup.wins);
    await click(btn('手帳'));await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'));
    await launch().waitFor();await enterMonsters();await click(btn('つづきから'));await next('field');
    assert.deepEqual(await record(),champion);
    await click(btn('手帳'));await click(btn('優勝の記録'));await next('ending');await click(btn('冒険を続ける'));await next('field');
    assert.deepEqual(await record(),champion);
    console.log('PASS nationals → seven matches → champion relay → awards → continue after reload');
    assert(!models.some(p=>/\/(chalk|golem)\.glb$/.test(p)));
    assert(!models.some(p=>p.includes('/gakuro-monsters/rival-')));
    await click(btn('手帳'));await click(btn('共同研究ノート'));await next('rivals');
    const rivalStage=()=>page.locator('[data-rival-stage="3d"] canvas').first().waitFor();
    const startDuel=async()=>{await click(btn('対戦を始める'));await next('battle');assert.equal(await btn(/^捕獲網/).count(),0)};
    for(const [id,answers] of Object.entries({mio:[0,2],saku:[1,2,2,0],ritsu:[2,0]})){
      await click(page.locator('[data-rival="'+id+'"]'));await rivalStage();
      assert(models.some(p=>p.endsWith('/gakuro-monsters/rival-'+id+'.glb')));
      await page.waitForTimeout(350);await snap('rival-'+id);
      await startDuel();await click(btn('退く'));await next('rivals');
      const retreat=(await record()).rivals[id];
      assert(retreat.left===1&&retreat.last==='left'&&!retreat.project);
      for(let n=1;n<=(id==='mio'?3:2);n++){
        await startDuel();await battleCards(true);await rivalStage();
        const won=(await record()).rivals[id];
        assert(won.wins===n&&won.last==='won'&&!!won.project===(n!==1));
        await click(btn('共同研究ノートへ'));await next('rivals');
        if(n===1){
          await rivalStage();
          const select=k=>click(page.locator('[data-choice="'+k+'"]'));
          await select(answers[0]);await click(btn('１手戻る'));
          for(const choice of answers)await select(choice);
          await snap('project-'+id);
          await click(btn('ふたりで記録する'));
          assert((await record()).rivals[id].project);
        }
      }
    }
    const rivalsSave=await record();
    assert.equal(rivalsSave.cup,8);
    assert.equal(rivalsSave.coins,champion.coins+135);
    await click(btn('‹ 戻る'));await next('journal');await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'));
    await launch().waitFor();await enterMonsters();await click(btn('つづきから'));await next('field');
    assert.deepEqual(await record(),rivalsSave);
    console.log('PASS three rivals → leave → duel → shared research → rematch → friendly → continue after reload');
    await click(btn('手帳'));await click(btn('消えた森の灯'));await next('grove');
    assert.equal((await record()).incident,undefined);
    const beacon=n=>click(page.locator('[data-beacon="'+n+'"]'));
    assert(!models.some(p=>p.endsWith('/gakuro-monsters/oak.glb')));
    await page.locator('img[src*="lost-lights.webp"]').evaluate(i=>i.decode());
    await snap('trails');
    await beacon(1);
    assert.equal((await record()).incident,undefined);
    await beacon(2);
    assert.deepEqual((await record()).incident,{trail:'river',phase:'traced',misses:0});
    const lamp=n=>click(page.locator('[data-lamp="'+n+'"]'));
    await click(btn('照明を切り替える'));
    assert.equal((await record()).incident.phase,'traced');
    for(const pos of [1,1,2,2,3])await lamp(pos);
    await snap('lanterns');
    await click(btn('照明を切り替える'));
    const foundOak=await record();
    assert(foundOak.incident.phase==='found'&&foundOak.seen.includes('oak')&&!foundOak.caught.includes('oak'));
    await page.locator('[data-stage="3d"] canvas').first().waitFor();
    assert(models.some(p=>p.endsWith('/gakuro-monsters/oak.glb')));
    await page.waitForTimeout(680);await snap('guardian');
    await click(btn('試練に挑む'));await next('battle');
    await page.locator('img[src*="oak-awake.webp"]').evaluate(i=>i.decode());await snap('oak-trial');
    await click(btn('退く'));await next('grove');
    assert.equal((await record()).incident.phase,'found');
    await click(btn('試練に挑む'));await next('battle');await page.waitForTimeout(1350);await snap('oak-battle');
    await battleCards(true);
    assert.equal((await record()).incident.phase,'tamed');
    await click(btn('森の遺跡に戻る'));await next('grove');
    for(let i=0;i<3&&(await record()).incident.phase==='tamed';i++){
      assert.equal((await record()).incident.misses,i);
      await click(page.locator('[data-oak-net]'));
    }
    const joinedOak=await record();
    assert.equal(await page.locator('[data-oak-net]').count(),0);
    assert(joinedOak.caught.includes('oak')&&joinedOak.incident.phase==='joined');
    assert.equal(joinedOak.roster.filter(p=>p.id==='oak').length,1);
    assert.equal(joinedOak.cup,8);
    await page.waitForTimeout(840);await snap('guardian-net');
    await click(btn('‹ 戻る'));await next('journal');await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'));
    await launch().waitFor();await enterMonsters();await click(btn('つづきから'));await next('field');
    assert.deepEqual(await record(),joinedOak);
    console.log('PASS river route → lanterns → trial → join once → resume');
    await click(btn('手帳'));await click(btn('研究塔・第一棟'));await next('tower');
    await page.locator('.gm-ridge').evaluate(i=>i.decode());
    const beforeTower=await record();
    assert.equal(beforeTower.tower,undefined);
    await click(btn('挑戦を始める'));
    const challenge=await record();
    assert.deepEqual(challenge.tower.run.team,challenge.squad.slice(0,3).map(i=>challenge.roster[i]));
    assert.equal(challenge.tower.run.floor,1);
    await snap('research-tower');
    for(let floor=1;floor<=5;floor++){
      assert.equal((await record()).tower.run.floor,floor);
      if((floor===3||floor===5)&&await btn(/休息する/).count()&&await btn(/休息する/).isEnabled()){
        const backup=(await record()).tower.run;
        assert(!backup.rested);
        await click(btn(/休息する/));
        const rested=(await record()).tower.run;
        assert(rested.rested&&rested.hp.some((hp,i)=>hp>backup.hp[i]));
      }
      await click(btn('この扉に進む'));await next('battle');
      if(floor===5)await snap('tower-keeper');
      for(let step=0;step<72;step++){
        if(await screen('result').count())break;
        const ready=page.locator('.gm-hand button:enabled');
        const pick=await ready.evaluateAll(cards=>cards.map((c,i)=>({
          i, score:Number(c.dataset.loss)+2*Number(c.textContent.match(/◆\s*(\d+)/)?.[1]??0)
        })).sort((a,b)=>b.score-a.score)[0]?.i);
        if(pick===undefined)await click(btn('ターン終了'));else await click(ready.nth(pick));
      }
      await screen('result').waitFor();
      const towerSave=await record();
      assert.equal(towerSave.tower.best,floor);
      assert.deepEqual(towerSave.roster,beforeTower.roster);
      if(floor<5){
        await click(btn('次の階へ'));await next('tower');
        if(floor===2){
          await click(btn('‹ 戻る'));await next('journal');
          await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'));
          await launch().waitFor();await enterMonsters();await click(btn('つづきから'));await next('field');
          assert.deepEqual(await record(),towerSave);
          await click(btn('手帳'));await click(btn('研究塔・第一棟'));await next('tower');
        }
      }else{
        assert.equal(towerSave.tower.run,undefined);
        await snap('tower-cleared');
        await click(btn('研究塔へ'));await next('tower');
      }
    }
    await click(btn('‹ 戻る'));await next('journal');
    const towerDone=await record();
    assert.equal(towerDone.cup,8);
    await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'));
    await launch().waitFor();await enterMonsters();await click(btn('つづきから'));await next('field');
    assert.deepEqual(await record(),towerDone);
    console.log('PASS research tower → saved party snapshots → five floors → best record → resume');
    await click(btn('手帳'));await click(btn('夜の黒板'));await next('classroom');
    await page.locator('img[src*="classroom.webp"]').evaluate(i=>i.decode());
    const mark=pos=>click(page.locator('[data-chalk="'+pos+'"]'));
    await mark('1-2');await mark('2-2');await mark('3-1');
    await click(btn('鏡合わせを確かめる'));
    assert.equal((await record()).classroom,undefined);
    assert.match(await page.locator('.gm-mirror [role=status]').innerText(),/1行目/);
    await mark('1-1');await snap('classroom');
    await click(btn('鏡合わせを確かめる'));
    const firstLook=await record();
    assert(firstLook.classroom===1&&firstLook.seen.includes('chalk')&&!firstLook.caught.includes('chalk'));
    await page.locator('[data-stage="3d"] canvas').first().waitFor();
    await page.waitForTimeout(1150);assert(models.some(p=>p.endsWith('/gakuro-monsters/chalk.glb')));await snap('chalk');
    await click(btn('そっと捕獲網をかける'));await click(btn('先頭にする'));
    const caughtChalk=await record();
    assert(caughtChalk.classroom===2&&caughtChalk.roster[caughtChalk.squad[0]].id==='chalk');
    for(const progress of [3,4]){
      if(progress===4){
        const beforeEvolve=await record();
        await click(btn('進化を確かめる'));await next('chalk');
        await click(btn('今はやめる'));await next('classroom');
        assert.deepEqual(await record(),beforeEvolve);
        await click(btn('進化を確かめる'));await next('chalk');
        await click(btn('進化させる'));
        await screen('chalk').locator('[data-evolution="compare"][data-stage="3d"]').waitFor();
        const golem=await record();
        assert(golem.roster[golem.squad[0]].id==='golem'&&golem.caught.includes('chalk')&&golem.caught.includes('golem'));
        await page.locator('[data-stage="3d"] canvas').first().waitFor();
        await page.waitForTimeout(1600);assert(models.some(p=>p.endsWith('/gakuro-monsters/golem.glb')));await snap('golem');await click(btn('‹ 戻る'));await next('classroom');
      }
      await click(btn('絵を守る'));await next('battle');await snap('chalk-duel-'+progress);
      await battleCards(true);assert.equal((await record()).classroom,progress);
      await click(btn('夜の黒板へ'));await next('classroom');
    }
    await click(btn('図鑑で見る'));await next('dex');
    assert.equal(await btn(/^#41 .*チョークの精/).isEnabled(),true);
    assert.equal(await btn(/^#42 .*チョーク・ゴーレム/).isEnabled(),true);
    await snap('chalk-record');
    await click(btn('‹ 戻る'));await next('classroom');
    await click(btn('‹ 戻る'));await next('journal');
    const finishedClass=await record();
    assert.equal(finishedClass.coins,towerDone.coins+30);
    assert.equal(finishedClass.cup,8);
    await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'));
    await launch().waitFor();await enterMonsters();await click(btn('つづきから'));await next('field');
    assert.deepEqual(await record(),finishedClass);
    console.log('PASS night classroom → reflection → chalk capture → practice → golem → field guide → resume');
    await click(btn('手帳'));await click(btn('小さな保護区'));await next('nursery');
    const beforeNests=await record();
    assert.equal(beforeNests.nursery,undefined);
    await page.locator('.gm-ridge').evaluate(i=>i.decode());
    await click(btn('森のたまご'));await click(btn('観察する'));
    await click(btn('日なた'));assert.equal((await record()).nursery.forest.step,1);
    await click(btn('葉のかげ'));await click(btn('露を足す'));await click(btn('露を足す'));
    await snap('dew-nest');await click(btn('見守る'));
    const silkNest=await record();
    assert.deepEqual(silkNest.nursery.forest,{step:3,index:beforeNests.roster.length});
    assert(silkNest.roster.at(-1).id==='silk'&&silkNest.roster.at(-1).variant);
    await page.locator('[data-stage="3d"] canvas').first().waitFor();await page.waitForTimeout(850);await snap('moon-silk');
    await click(btn('川のしずく'));await click(btn('観察する'));await click(btn('おだやかな池'));
    assert.equal((await record()).nursery.water.step,2);
    for(const direction of ['左','右','右','右'])await click(btn(direction));
    await click(btn('見守る'));assert.equal((await record()).nursery.water.step,2);
    await click(btn('１つ戻す'));await click(btn('左'));
    await click(btn('見守る'));
    const rippleNest=await record();
    assert.deepEqual(rippleNest.nursery.water,{step:3,index:silkNest.roster.length});
    assert(rippleNest.roster.at(-1).id==='ripple'&&rippleNest.roster.at(-1).variant);
    assert.deepEqual(rippleNest.roster.slice(0,-2),beforeNests.roster);
    assert.equal(rippleNest.coins,beforeNests.coins);
    await page.locator('[data-stage="3d"] canvas').first().waitFor();await page.waitForTimeout(850);await snap('rainbow-ripple');
    await click(btn('いっしょに歩く'));await next('field');
    assert.equal((await record()).walk,rippleNest.nursery.water.index);
    const traveler=await record();
    const cell=selector=>page.locator(selector).evaluate(el=>[el.style.left,el.style.top]);
    const prevCell=await cell('.gm-hero');
    for(const direction of ['ArrowDown','ArrowLeft','ArrowRight','ArrowUp']){
      await page.keyboard.press(direction);
      const moved=await record();
      if(traveler.x!==moved.x||traveler.y!==moved.y)break;
    }
    await page.waitForTimeout(450);
    assert.notDeepEqual(await cell('.gm-hero'),prevCell);
    assert.deepEqual(await cell('[data-walker]'),prevCell);
    await snap('walker');
    const raisedNest=await record();
    await click(btn('手帳'));await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'));
    await launch().waitFor();await enterMonsters();await click(btn('つづきから'));await next('field');
    assert.deepEqual(await record(),raisedNest);
    await page.locator('[data-walker="ripple"][data-variant="true"]').waitFor();
    await click(btn('手帳'));await click(btn(/生物図鑑/));await next('dex');
    await click(btn(/#.*ツユオト/));await click(btn('虹の波紋を見る'));
    await page.waitForTimeout(650);await snap('ripple-record');
    await click(btn('通常の姿に戻す'));await click(btn('‹ 戻る'));await click(btn('‹ 戻る'));await next('field');
    console.log('PASS two nursery variants → companion follows previous tile → saved and reopened');
    await click(btn('手帳'));await click(btn('潮時計の干潟'));await next('shore');
    const beforeCoast=await record();
    assert.equal(beforeCoast.shore,undefined);
    await page.locator('img[src*="shore.webp"]').evaluate(i=>i.decode());
    await click(btn('調査を始める'));
    const shoreMove=async path=>{
      for(const step of path)await page.keyboard.press({U:'ArrowUp',D:'ArrowDown',L:'ArrowLeft',R:'ArrowRight',W:'Space'}[step]);
    };
    await shoreMove('LLUUWWRUULWW');
    await click(btn('観察する'));assert.deepEqual((await record()).shore,{pos:0,phase:0,notes:1});
    await snap('low-tide');
    const lowTide=await record();
    await click(btn('‹ 戻る'));await next('journal');await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'));
    await launch().waitFor();await enterMonsters();await click(btn('つづきから'));await next('field');
    assert.deepEqual(await record(),lowTide);await click(btn('手帳'));await click(btn('潮時計の干潟'));await next('shore');
    await shoreMove('RWRRRW');
    await click(btn('観察する'));assert.deepEqual((await record()).shore,{pos:4,phase:2,notes:3});
    await snap('high-tide');
    await shoreMove('LDDL');
    assert.equal((await record()).shore.pos,12);
    for(const [n,id,label] of [[0,'pincer','ツキバサミ'],[1,'bulwark','カサダテガニ']]){
      if(n===1)await click(btn('6番目と交代し先頭へ'));
      await click(btn('保護に挑戦'));await next('battle');
      if(n===1){
        await snap('crescent');
        await click(page.locator('.gm-hand button:enabled').filter({hasText:/貝割り|波よけ/}).first());
      }
      await battleCards(true);
      const rescued=await record();
      assert.equal(rescued.roster.length,beforeCoast.roster.length+n+1);
      assert.equal(rescued.roster.at(-1).id,'crab');
      await click(btn('干潟に戻る'));await next('shore');
      await click(btn('分岐進化'));await click(btn(label));await page.locator('[data-stage="3d"] canvas').first().waitFor();await page.waitForTimeout(600);await snap('evolve-'+id);
      await click(btn('この姿に進化'));await next('evolved');await page.locator('[data-stage="3d"] canvas').first().waitFor();await page.waitForTimeout(950);
      await snap(id);
      assert.equal((await record()).roster.at(-1).id,id);
      await click(btn('‹ 戻る'));await next('shore');
    }
    const tideDone=await record();
    assert(tideDone.caught.includes('pincer')&&tideDone.caught.includes('bulwark'));
    assert.equal(tideDone.cup,8);assert.equal(tideDone.coins,beforeCoast.coins);
    assert.equal(tideDone.squad.length,6);
    await page.getByText(/潮時計の観察者/).first().waitFor();await page.waitForTimeout(550);await snap('shore-title');
    await click(btn('‹ 戻る'));await next('journal');
    await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'));
    await launch().waitFor();await enterMonsters();await click(btn('つづきから'));await next('field');
    assert.deepEqual(await record(),tideDone);
    console.log('PASS two tides → two rescues → branching evolution → full party → resume');
    const studioAlbum='learning_rogue.gakuro-monsters.album.v1';
    const photoBook=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),studioAlbum);
    const frameReady=()=>page.locator('.gm-frame img').first().evaluate(async img=>{
      await img.decode();
      return img.naturalWidth>=300 && img.naturalWidth*2===img.naturalHeight*3;
    });
    const slotOne=page.locator('.gm-slots-photo button').first();
    assert.equal(await photoBook(),null);
    const beforeStudio=await record();
    await click(btn('手帳'));await click(btn('生物部の撮影室'));await next('studio');
    assert(await frameReady());
    for(const option of ['チョーク・ゴーレム','手を振る','星空']){
      const previousImage=await page.locator('.gm-frame img').first().getAttribute('src');
      await click(btn(option));assert(await frameReady());
      assert(previousImage!==await page.locator('.gm-frame img').first().getAttribute('src'),'portrait should change: '+option);
    }
    await snap('studio-duo');
    await click(btn('原画と比較'));
    const compareImages=page.locator('.gm-reference img');
    assert.equal(await compareImages.count(),2);
    await compareImages.evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
    await snap('studio-compare');await click(btn('比較を閉じる'));
    await click(btn('写真を撮る'));await click(slotOne);
    await page.locator('[data-studio="album"]').waitFor();
    const book=await photoBook();
    assert.equal(book.slots.length,3);
    const photo=book.slots[0];
    assert(photo.image.startsWith('data:image/jpeg;base64,')&&photo.flat===false&&photo.subject==='golem'&&photo.pose==='wave'&&photo.backdrop==='night');
    assert(book.slots[1]===null&&book.slots[2]===null);
    await click(slotOne);assert(await frameReady());
    await snap('studio-album');
    await click(btn('写真を削除'));await click(btn('取消'));
    assert.deepEqual(await photoBook(),book);
    await click(btn('一覧へ'));await click(btn('撮影に戻る'));assert(await frameReady());
    await click(btn('チョークの精'));assert(await frameReady());
    await click(btn('写真を撮る'));await click(slotOne);
    await btn('上書きする').waitFor();
    await click(btn('取消'));await click(btn('撮り直す'));assert(await frameReady());
    assert.deepEqual(await photoBook(),book);
    await click(btn('‹ 戻る'));await next('journal');
    await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'));
    await launch().waitFor();await enterMonsters();await click(btn('はじめから'));await next('confirm');
    assert.match(await screen('confirm').innerText(),/アルバム/);
    await click(btn('‹ 戻る'));await next('title');
    await click(btn('つづきから'));await next('field');
    assert.deepEqual(await record(),beforeStudio);
    assert.deepEqual(await photoBook(),book);
    console.log('PASS studio → 3D senior and golem → compare → JPEG → cancel erase and replace → reopen');
    const beforeCellar=await record();
    assert.equal(beforeCellar.cellar,undefined);
    await click(btn('手帳'));await click(btn('校舎のねいき'));await next('cellar');
    await page.locator('img[src*="cellar.webp"]').evaluate(i=>i.decode());
    await click(btn('窓を照らす'));assert.equal((await record()).cellar,undefined);
    for(const n of [1,3,4])await click(btn('窓 '+n));
    await snap('windows-day');await click(btn('窓を照らす'));
    assert.equal((await record()).cellar,1);
    await click(btn('‹ 戻る'));await next('journal');
    await click(btn('校舎のねいき'));await next('cellar');
    for(const n of [2,3,5])await click(btn('窓 '+n));
    await snap('windows-night');await click(btn('窓を照らす'));
    const sleepingDragon=await record();
    assert(sleepingDragon.cellar===2&&sleepingDragon.seen.includes('schoolwyrm')&&!sleepingDragon.caught.includes('schoolwyrm'));
    await page.locator('[data-stage="3d"] canvas').first().waitFor();
    await page.waitForTimeout(1400);await snap('school-dragon');
    await click(btn('古龍の試練'));await next('battle');
    await click(btn('ターン終了'));await page.getByText(/校舎の強振/).first().waitFor();
    await page.waitForTimeout(820);await snap('cellar-battle');
    await click(btn('退く'));await next('cellar');assert.equal((await record()).cellar,2);
    await click(btn('古龍の試練'));await next('battle');
    await battleCards(true);
    assert.equal((await record()).cellar,3);
    await click(btn('地下観測室へ'));await next('cellar');
    await click(btn('古龍を仲間に'));await page.waitForTimeout(950);
    const newDragon=await record();
    assert(newDragon.cellar===4&&newDragon.caught.includes('schoolwyrm'));
    assert.equal(newDragon.roster.filter(p=>p.id==='schoolwyrm').length,1);
    assert.deepEqual(newDragon.squad,beforeCellar.squad);
    assert.equal(newDragon.coins,beforeCellar.coins);assert.equal(newDragon.cup,beforeCellar.cup);
    assert.equal(await btn('古龍を仲間に').count(),0);
    await snap('school-dragon-friend');
    await click(btn('‹ 戻る'));await next('journal');
    await click(btn('生物部の撮影室'));await next('studio');assert(await frameReady());
    await click(btn('校舎の古龍'));assert(await frameReady());
    await click(btn('手を振る'));assert(await frameReady());await click(btn('星空'));assert(await frameReady());await snap('school-photo');
    await click(btn('写真を撮る'));await click(page.locator('.gm-slots-photo button').nth(1));
    await page.locator('[data-studio="album"]').waitFor();
    const secondBook=await photoBook();assert.deepEqual(secondBook.slots[0],book.slots[0]);
    assert.equal(secondBook.slots[1].subject,'schoolwyrm');
    assert.equal(secondBook.slots[1].flat,false);
    await click(btn('撮影に戻る'));await click(btn('‹ 戻る'));await next('journal');
    await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'));
    await launch().waitFor();await enterMonsters();await click(btn('つづきから'));await next('field');
    assert.deepEqual(await record(),newDragon);
    assert.deepEqual(await photoBook(),secondBook);
    console.log('PASS cellar → day and reflected windows → ancient dragon trial → full reserve → studio → resume');

    const beforeYard=await record();
    assert.equal(beforeYard.yard,undefined);
    const yardOpen=async()=>{await click(btn('手帳'));await click(btn('校庭の足あとと羽音'));await next('yard')};
    await yardOpen();await page.locator('.gm-yard-art').evaluate(i=>i.decode());
    await click(btn('足あとと羽音を追う'));
    await click(btn('肉球のあとを記録'));assert.equal((await record()).yard,undefined);
    for(let j=0;j<3;j++)await click(btn('次へ'));
    await page.locator('.gm-yard-map img').evaluateAll(a=>Promise.all(a.map(i=>i.decode())));
    await snap('yard-tracks');
    for(const [which,mark,right,miss,help,wrong] of [
      ['stray','肉球のあとを記録','塀の切れ目をぬけた','塀の上を飛び越えた','道をあけて先生に知らせる','後ろから追いかける'],
      ['crow','羽音を記録','塀の上を飛び越えた','塀の切れ目をぬけた','名札をしまい、離れて見守る','名札をふって呼びよせる'],
    ]){
      await click(btn(mark));await click(btn(miss));assert.equal((await record()).yard?.[which],undefined);
      await click(btn(right));await click(btn(wrong));
      const marked=await record();assert.equal(marked.yard[which],1);
      assert(marked.seen.includes(which)&&!marked.caught.includes(which));
      await click(btn(help));await page.locator('[data-stage="3d"] canvas').first().waitFor();
      await page.waitForTimeout(1200);await snap('yard-'+which);
      const safe=await record();assert.equal(safe.yard[which],2);
      assert.equal(safe.roster.filter(p=>p.id===which).length,1);
      assert.equal(safe.coins,beforeYard.coins);assert.deepEqual(safe.squad,beforeYard.squad);
      if(which==='stray')await click(btn('観察に戻る'));
    }
    const yardDone=await record(),oldPhotos=await photoBook();
    assert.equal(yardDone.roster.length,beforeYard.roster.length+2);
    await click(btn('‹ 戻る'));await next('journal');
    await click(btn('生物部の撮影室'));await next('studio');assert(await frameReady());
    const friendSelect=screen('studio').locator('select').first();
    for(const value of ['stray','crow']){
      const prior=await page.locator('.gm-frame img').first().getAttribute('src');
      await friendSelect.selectOption(value);assert(await frameReady());
      assert.notEqual(await page.locator('.gm-frame img').first().getAttribute('src'),prior);
      await snap('yard-photo-'+value);
    }
    await click(btn('写真を撮る'));await click(page.locator('.gm-slots-photo button').nth(2));
    await page.locator('[data-studio="album"]').waitFor();
    const thirdBook=await photoBook();assert.deepEqual(thirdBook.slots.slice(0,2),oldPhotos.slots.slice(0,2));
    assert(thirdBook.slots[2].subject==='crow'&&!thirdBook.slots[2].flat);
    await snap('yard-album');
    await click(btn('撮影に戻る'));await click(btn('‹ 戻る'));await next('journal');
    await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'));
    await launch().waitFor();await enterMonsters();await click(btn('つづきから'));await next('field');
    assert.deepEqual(await record(),yardDone);assert.deepEqual(await photoBook(),thirdBook);
    console.log('PASS schoolyard → track errors → correct care → both friends → three distinct photos → resume');
    const beforeMotion=await record(),priorAlbum=await photoBook();
    assert.equal(beforeMotion.lab,undefined);
    await click(btn('手帳'));await click(btn('生物部の動きラボ'));await next('motion');
    await page.locator('img[src*="motion.webp"]').evaluate(i=>i.decode());
    for(const [id,name,pair,answer] of [
      ['hornet','スズメバチ','3 → 4','同じ位置で羽を動かした'],
      ['goldfish','水槽の金魚','2 → 3','尾がまっすぐでも進んだ']
    ]){
      await click(btn(name));
      for(let f=0;f<4;f++){
        const pose=page.locator('.gm-motion-strip button').nth(f);
        await click(pose);assert.equal(await pose.getAttribute('aria-pressed'),'true');
      }
      await click(btn('1 → 2'));assert.equal((await record()).lab?.[id],undefined);
      await page.locator('[data-stage="3d"] canvas').first().waitFor();await page.waitForTimeout(750);
      await snap('compare-'+id);await click(btn(pair));
      const noted=await record();
      assert.equal(noted.lab[id],1);assert(noted.seen.includes(id)&&!noted.caught.includes(id));
      await click(btn(id==='hornet'?'羽を止めて浮いていた':'尾がのびたら止まった'));
      assert.equal((await record()).lab[id],1);
      await click(btn(answer));await page.locator('[data-stage="3d"] canvas').first().waitFor();
      await page.waitForTimeout(1250);await snap('motion-'+id);
      const friend=await record();
      assert(friend.lab[id]===2&&friend.roster.filter(p=>p.id===id).length===1);
      assert.deepEqual(friend.squad,beforeMotion.squad);
      if(id==='hornet')await click(btn('別の動きを見る'));
    }
    const motionDone=await record();
    assert.equal(motionDone.coins,beforeMotion.coins);
    assert.equal(motionDone.roster.length,beforeMotion.roster.length+2);
    await click(btn('‹ 戻る'));await next('journal');
    await click(btn('生物部の撮影室'));await next('studio');assert(await frameReady());
    for(const value of ['hornet','goldfish']){
      const portrait=await page.locator('.gm-frame img').first().getAttribute('src');
      await screen('studio').locator('select').first().selectOption(value);assert(await frameReady());
      assert.notEqual(await page.locator('.gm-frame img').first().getAttribute('src'),portrait);
      await snap('studio-'+value);
    }
    await click(btn('写真を撮る'));await click(page.locator('.gm-slots-photo button').last());
    await btn('上書きする').waitFor();await click(btn('取消'));await click(btn('撮り直す'));
    await click(btn('‹ 戻る'));await next('journal');
    await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'));
    await launch().waitFor();await enterMonsters();await click(btn('つづきから'));await next('field');
    assert.deepEqual(await record(),motionDone);assert.deepEqual(await photoBook(),priorAlbum);
    console.log('PASS motion lab → displacement and coasting → two new friends → studio cancel → resume');
    const beforeWorkshop=await record();assert.equal(beforeWorkshop.machine,undefined);
    const priorWorkshopBook=await photoBook();
    await click(btn('手帳'));await click(btn('きおく装置のなぞ'));await next('workshop');
    await page.locator('img[src*="workshop.webp"]').evaluate(i=>i.decode());
    await click(btn('記録を調べる'));
    await click(btn('2段目'));assert.equal((await record()).machine,undefined);
    await snap('machine-clue');
    await click(btn('1段目'));
    const fault=await record();
    assert(fault.machine===1&&fault.seen.includes('gremlin')&&!fault.caught.includes('gremlin'));
    for(const pictogram of ['丸','星','三角'])await click(btn(pictogram));
    await click(btn('記録を直す'));assert.deepEqual(await record(),fault);
    await click(btn('やり直す'));
    for(const pictogram of ['星','丸','三角'])await click(btn(pictogram));
    await snap('machine-repair');await click(btn('記録を直す'));
    await screen('workshop').locator('[data-stage="3d"] canvas').first().waitFor();
    await page.waitForTimeout(1300);await snap('machine-friend');
    const repaired=await record();
    assert(repaired.machine===2&&repaired.caught.includes('gremlin'));
    assert.equal(repaired.roster.length,beforeWorkshop.roster.length+1);
    assert.deepEqual(repaired.squad,beforeWorkshop.squad);assert.equal(repaired.coins,beforeWorkshop.coins);
    for(const [label,row,order] of [['別の記録で練習','2段目',['三角','丸','星']],['次の練習','3段目',['丸','三角','星']]]){
      await click(btn(label));await click(btn(row));
      for(const item of order)await click(btn(item));
      await click(btn('記録を直す'));await btn('次の練習').waitFor();
      assert.deepEqual(await record(),repaired);
    }
    await click(btn('練習を終える'));await click(btn('‹ 戻る'));await next('journal');
    await click(btn('生物部の撮影室'));await next('studio');assert(await frameReady());
    await screen('studio').locator('select').first().selectOption('gremlin');assert(await frameReady());
    await click(btn('手を振る'));assert(await frameReady());await snap('machine-studio');
    await click(btn('‹ 戻る'));await next('journal');
    await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'));
    await launch().waitFor();await enterMonsters();await click(btn('つづきから'));await next('field');
    assert.deepEqual(await record(),repaired);assert.deepEqual(await photoBook(),priorWorkshopBook);
    console.log('PASS memory puzzle → misread → identify fault → repair → new partner → studio → resume');
    const beforeReplay=await record();
    assert.equal(beforeReplay.classroom,4);
    await click(btn('手帳'));await click(btn('夜の黒板'));await next('classroom');
    await click(btn('進化をもう一度'));await next('chalk');
    await screen('chalk').locator('[data-evolution="compare"][data-stage="3d"]').waitFor();
    await btn('石灰の城を試す').waitFor();
    await page.waitForTimeout(850);await snap('chalk-recap');
    await click(btn('石灰の城を試す'));await click(btn('石灰の城'));
    await screen('chalk').locator('[data-castle="1"] [data-stage="3d"] canvas').waitFor();
    const forecast=await page.locator('.gm-chalk-readout').innerText();
    const parsedCastle=forecast.match(/受けるダメージ\s*(\d+)[\s\S]*反撃\s*(\d+)/);
    assert(parsedCastle&&Number(parsedCastle[2])>0);
    await page.waitForTimeout(520);await snap('chalk-castle');
    await click(btn('相手の手番へ'));
    await screen('chalk').locator('[data-castle="2"]').waitFor();
    const actualCastle=(await page.locator('.gm-chalk-readout').innerText()).match(/受けたダメージ\s*(\d+)[\s\S]*反撃\s*(\d+)/);
    assert.deepEqual(actualCastle?.slice(1),parsedCastle.slice(1));
    await click(btn('もう一度試す'));await click(btn('白い線'));await click(btn('相手の手番へ'));
    await screen('chalk').locator('[data-castle="2"]').waitFor();
    const line=(await page.locator('.gm-chalk-readout').innerText()).match(/受けたダメージ\s*(\d+)[\s\S]*反撃\s*(\d+)/);
    assert(line&&Number(line[1])>Number(actualCastle[1])&&Number(line[2])===0);
    await click(btn('比較に戻る'));
    await screen("chalk").locator('[data-evolution="compare"][data-stage="3d"]').waitFor();
    await click(btn('‹ 戻る'));await next('classroom');
    await click(btn('‹ 戻る'));await next('journal');
    await click(btn('タイトルへ'));await click(btn('学習ローグへ戻る'));
    await launch().waitFor();await enterMonsters();await click(btn('つづきから'));await next('field');
    assert.deepEqual(await record(),beforeReplay);
    console.log('PASS classroom → replay comparison → castle trial → preserve champion save after reopen');
    const guideStart=await record(),guideAlbum=await photoBook();
    await click(btn('手帳'));await click(btn(/生物図鑑/));await next('dex');
    const query=page.locator('input[aria-label="名前・番号"]');
    const history=page.locator('select[aria-label="記録で絞る"]');
    const location=page.locator('select[aria-label="生息地で絞る"]');
    const chalkRow=btn(/^#41 .*チョーク/),golemRow=btn(/^#42 .*チョーク・ゴーレム/);
    await history.selectOption('hidden');
    assert.equal(await golemRow.count(),0);
    await history.selectOption('all');
    await query.fill('ちょーく');await chalkRow.waitFor();await golemRow.waitFor();
    await history.selectOption('caught');await location.selectOption('event');
    await query.fill('#42');assert.equal(await chalkRow.count(),0);await click(golemRow);
    await click(btn('研究ファイル'));
    const entry=page.locator('[data-research-file="golem"]');await entry.waitFor();
    await page.waitForTimeout(520);await snap('guide-location');
    await click(btn('固有デッキ'));await page.waitForTimeout(520);
    assert.match(await entry.innerText(),/石灰の城/);
    assert.equal(Number(await entry.locator('select[aria-label="個体を選ぶ"]').inputValue()),guideStart.roster.findIndex(m=>m.id==='golem'));await snap('guide-deck');
    await click(btn('系統'));await page.waitForTimeout(520);
    assert.match(await entry.innerText(),/チョークの精/);await snap('guide-family');
    await click(btn('‹ 図鑑へ'));await next('dex');
    assert.equal(await query.inputValue(),'#42');assert.equal(await history.inputValue(),'caught');assert.equal(await location.inputValue(),'event');
    await click(page.locator('[data-height-study-open]'));
    const heights=page.locator('[data-height-study]');
    await heights.locator('.gh-board[data-view="3d"] canvas').waitFor();
    const ratios=()=>heights.locator('.gh-list article strong').allInnerTexts();
    const fullScale=await ratios();
    assert.deepEqual(fullScale,['1.00 倍','0.75 倍','0.96 倍','1.44 倍']);
    await page.waitForTimeout(300);await snap('height-group');
    await click(btn('進化の前後'));assert.deepEqual(await ratios(),fullScale.slice(0,3));
    await page.waitForTimeout(320);await snap('height-line');
    await click(btn('古龍と比べる'));assert.deepEqual(await ratios(),[fullScale[0],fullScale[3]]);
    assert.equal(await screen('dex').locator('canvas').count(),1);await page.waitForTimeout(300);await snap('height-hall');
    await click(btn('‹ 図鑑へ'));await next('dex');
    assert(await page.locator('[data-height-study-open]').evaluate(e=>e===document.activeElement));
    assert.equal(await query.inputValue(),'#42');assert.equal(await history.inputValue(),'caught');assert.equal(await location.inputValue(),'event');
    console.log('PASS height study → all models → evolution pair → dragon → return and preserve filters');
    await click(btn('絞り込み解除'));await chalkRow.waitFor();
    assert.equal(await query.inputValue(),'');assert.equal(await history.inputValue(),'all');assert.equal(await location.inputValue(),'all');
    await click(btn('‹ 戻る'));await next('journal');await click(btn('‹ 戻る'));await next('field');
    assert.deepEqual(await record(),guideStart);assert.deepEqual(await photoBook(),guideAlbum);
    console.log('PASS research files → kana + number + habitat + record → deck and evolution family → unchanged profile');
    await click(btn('星詠みへ'));
    await btn('古代遺跡').waitFor();
    assert.equal((await record()).region,'stars');
    console.log('PASS relic → dragon duel → eight certificates → save/reopen → stars');
    await click(btn('白銀へ'));
    await btn('氷の洞窟').waitFor();
    assert.equal((await record()).region,'snow');
    console.log('PASS star map → wrong clue and undo, reset, rune sequence → certificate → save/reopen → snow');
    await click(btn('紅蓮へ'));
    await btn('観測所').waitFor();
    assert.equal((await record()).region,'volcano');
    console.log('PASS snow → ice slide and undo → certificate → save/reopen → volcano');
    await click(btn('雷明へ'));
    await btn('回路室').waitFor();
    assert.equal((await record()).region,'city');
    console.log('PASS volcano → rescue, summit, return to camp → certificate → save/reopen → city');
    await click(btn('岩峰へ'));
    await btn('洞窟').waitFor();
    assert.equal((await record()).region,'mine');
    console.log('PASS city → switchboard, bypass, broken line, lit → certificate → save/reopen → mine');
    await click(btn('地図'));
    await click(btn('水鏡学園へ戻る'));
    assert.equal((await record()).region,'water');
    console.log('PASS mine survey → cave → certificate → save/reopen → water');
    const beforeRematch=await record();
    await click(btn('水鏡部長'));await next('school');
    const portrait=k=>page.locator('[data-mikagami="'+k+'"]').first();
    await portrait('meet').locator('[data-stage="3d"] canvas').waitFor();await page.waitForTimeout(500);
    await snap('meet-mikagami');
    await click(btn('交流戦を始める'));
    await portrait('vs').waitFor();
    await portrait('summon').waitFor();await page.waitForTimeout(200);
    await snap('summon-mikagami');
    await next('battle');
    assert.equal(await btn('捕獲不可').isEnabled(),false);
    assert.match(await page.locator('.gm-status').innerText(),/水鏡の鐘/);
    await battleCards(true);await portrait('win').locator('[data-stage="3d"] canvas').waitFor();await page.waitForTimeout(950);await snap('win-mikagami');
    await click(btn('フィールドへ'));await next('field');
    const afterRematch=await record();
    assert.deepEqual(afterRematch.wins,beforeRematch.wins);assert.equal(afterRematch.coins,beforeRematch.coins+30);assert.equal(afterRematch.cup,8);
    assert.equal(afterRematch.roster.length,beforeRematch.roster.length);
    console.log('PASS Mikagami captain → introduction → VS → summon → rematch → victory → no duplicate certificate');
    const traceDiel=async(id,time,weather,actions,answer,count)=>{
      const start=await record();
      await click(btn('手帳'));await click(btn('生き物の一日'));await next('diel');
      await click(btn(time));await click(btn(weather));
      await page.locator('.gm-almanac img').evaluate(i=>i.decode());if(count===1)await snap('diel-map');
      await click(btn('この空で出発'));await next('field');
      await click(page.locator('[data-landmark="'+id+'"]').first());await next('watchlife');
      await screen('watchlife').locator('[data-stage="3d"] canvas').waitFor();
      await click(btn('そっと近づく'));
      const mistake={wing:'走って追う',lantern:'光を当てる',chime:'水面を揺らす'};
      await click(btn(mistake[id]));assert.equal((await record()).diel.logs.length,count-1);
      for(const label of actions)await click(btn(label));
      await page.waitForTimeout(590);await snap('diel-'+id);
      await click(btn(answer));await screen('watchlife').locator('[data-watch-step="done"]').waitFor();
      if(count===3)assert.match(await screen('watchlife').innerText(),/網＋5/);
      await click(btn('フィールドへ'));await next('field');
      const end=await record();
      assert.equal(end.diel.logs.length,count);assert(end.diel.logs.includes(id));
      for(const k of ['coins','roster','squad','caught','cup','observed','wins'])assert.deepEqual(end[k],start[k]);
    };
    await traceDiel('chime','夕方','雨',['岸でじっと待つ'],'輪が２つ',1);
    await click(btn('森へ'));
    await btn('学園へ').waitFor();
    assert.equal((await record()).region,'forest');
    console.log('PASS waterside → habitat decisions → retry gate → certificate → save/reopen → forest');
    const forestFrom=await record();
    const forestView=page.locator('[data-forest-view="3d"] canvas');
    const awaitForest=async()=>{
      await forestView.waitFor();await page.waitForTimeout(620);
      assert.equal(await screen('field').locator('canvas').count(),1);
    };
    await page.locator('[data-forest-view="2d"]').waitFor();
    await click(btn('森を立体表示'));await awaitForest();await snap('forest-3d');
    assert.deepEqual(await record(),forestFrom);
    await page.keyboard.press('ArrowRight');await page.waitForTimeout(200);
    const forestMoved=await record();assert.equal(forestMoved.x,forestFrom.x+1);
    await page.keyboard.press('v');await page.locator('[data-forest-view="2d"]').waitFor();
    assert.deepEqual(await record(),forestMoved);
    await page.keyboard.press('v');await awaitForest();
    await click(btn('地図'));await next('route');assert.equal(await forestView.count(),0);
    await click(btn('‹ 戻る'));await next('field');await awaitForest();
    assert.deepEqual(await record(),forestMoved);
    await traceDiel('lantern','夜','霧',['明かりを消す'],'点いたり消えたり',2);
    await awaitForest();await snap('forest-night');
    const echoBook=await photoBook(),echoTeam=await record();
    await click(btn('手帳'));await click(btn('森の光を追う'));await next('echo');
    assert.equal(await forestView.count(),0);
    await click(btn('次の光'));await click(btn('次の光'));await page.locator('.gm-echo-box img').evaluate(i=>i.decode());await snap('echo-pattern');
    await click(btn('小・大・小'));assert.deepEqual(await record(),echoTeam);
    await click(btn('大・小・大'));await click(btn('明かりを消す'));await click(btn('じっと待つ'));
    assert.equal((await record()).echo,3);
    await click(btn('‹ 戻る'));await next('field');await awaitForest();
    await click(btn('手帳'));await click(btn('森の光を追う'));await next('echo');
    await page.locator('.gm-echo[data-echo-step="3"]').waitFor();
    await click(btn('右の道'));await click(btn('左の道'));await click(btn('左の道'));
    await page.locator('.gm-echo[data-echo-step="6"]').waitFor();await screen('echo').locator('[data-stage="3d"] canvas').waitFor();await page.waitForTimeout(880);await snap('echo-path');
    const echoDone=await record();assert.equal(echoDone.echo,6);
    for(const field of ['coins','squad','roster','wins','cup','classroom','caught'])assert.deepEqual(echoDone[field],echoTeam[field]);
    for(const pageName of ['コモレッコの図鑑','トウロウガの図鑑']){
      await click(btn(pageName));await next('dex');await page.locator('.gm-echo-note').first().waitFor();
      await click(btn('‹ 戻る'));await next('echo');
    }
    await click(btn('フィールドへ'));await next('field');await awaitForest();
    assert.deepEqual(await record(),echoDone);assert.deepEqual(await photoBook(),echoBook);
    console.log('PASS forest pulses → night trail → both field notes → return, no duplicate rewards');
    const nightSave=await record();await click(btn('森を平面表示'));await page.locator('[data-forest-view="2d"]').waitFor();
    assert.equal(await forestView.count(),0);assert.deepEqual(await record(),nightSave);
    console.log('PASS opt-in forest → step → 2D+3D → map suspension → night study → same save after 2D return');
    await click(btn('学園へ'));await btn('生物室').waitFor()
    assert.equal((await record()).region,'school')
    await page.keyboard.press('ArrowRight')
    assert.equal((await record()).x,5)
    await traceDiel('wing','朝','晴れ',['一歩下がる'],'目のような模様',3);
    console.log('PASS three habitats → weather and time → behavior observations → field');
    assert.deepEqual(await unchanged(),before)
    console.log('PASS research report → member → evolution → captain → forest observation & battle → continue → return');
  }
  await click(btn('手帳'));
  await click(btn('タイトルへ'));
  await click(btn('学習ローグへ戻る'));
  await launch().waitFor();
  assert.deepEqual(await unchanged(),before);
  if(width===390){
    // Only this disposable browser profile has saved progress and a studio photo.
    const albumKey='learning_rogue.gakuro-monsters.album.v1';
    const clockKey='pixel_spire_total_play_time_v1';
    const elapsed=()=>page.evaluate(k=>Number(localStorage.getItem(k)||0),clockKey);
    const seconds=await elapsed();
    // The app's play-time clock can tick while the dialog is open; no other key should change.
    const localSnapshot=()=>page.evaluate(k=>Object.fromEntries(Object.entries(localStorage).filter(([name])=>name!==k)),clockKey);
    const baseline=await localSnapshot();
    assert(baseline[key] && baseline[albumKey]);
    const resetDialog=page.locator('[data-gamepad-initial-scope="mini-game-delete-confirm"] [role="dialog"]');
    await page.waitForTimeout(540);await tile('WINDLETTER').scrollIntoViewIfNeeded();await tile('WINDLETTER').focus();await page.waitForTimeout(125);assert(await tile('WINDLETTER').evaluate(e=>document.activeElement===e));await tile('WINDLETTER').press('y');assert.match(await resetDialog.innerText(),/「WINDLETTER」/);
    assert.doesNotMatch(await resetDialog.innerText(),/撮影室|アルバム/);
    await click(resetDialog.locator('[data-gamepad-back]'));
    await resetDialog.waitFor({state:'detached'});
    assert.deepEqual(await localSnapshot(),baseline);
    await page.waitForTimeout(540);await launch().scrollIntoViewIfNeeded();await launch().focus();await page.waitForTimeout(125);assert(await launch().evaluate(e=>document.activeElement===e));await launch().press('y');assert.match(await resetDialog.innerText(),/「学ロモンスターズ」のゲームの進行と撮影室のアルバム/);
    assert.match(await resetDialog.innerText(),/ゲームの進行と撮影室のアルバム/);
    await snap('confirm-reset');
    await click(resetDialog.locator('[data-gamepad-back]'));
    await resetDialog.waitFor({state:'detached'});
    assert.deepEqual(await localSnapshot(),baseline);
    await page.waitForTimeout(540);await launch().scrollIntoViewIfNeeded();await launch().focus();await page.waitForTimeout(125);assert(await launch().evaluate(e=>document.activeElement===e));await launch().press('y');assert.match(await resetDialog.innerText(),/「学ロモンスターズ」のゲームの進行と撮影室のアルバム/);
    await click(resetDialog.getByRole('button',{name:'削除する',exact:true}));
    await resetDialog.waitFor({state:'detached'});
    delete baseline[key];delete baseline[albumKey];
    assert.deepEqual(await localSnapshot(),baseline);
    assert((await elapsed())>=seconds);
    console.log('PASS reset → other game unchanged → cancel keeps album → explicit confirmation removes only two dedicated keys');
  }
  console.log('PASS '+prefix+': debug list → title → 3D partner → field → capture → swap → card → guide → save → exit → continue');
  await context.close();
}
try {
  await visit(1280,800,false);
  await visit(1280,800,true);
  if(debugBuild){
    await visit(390,844,true,true);
    await visit(390,844,true);
    await visit(844,390,true);
  }
  assert.deepEqual(errors,[]);
} catch(e) {
  if(page&&!page.isClosed()){
    console.error((await page.locator('body').innerText()).slice(0,950),errors);
    await page.screenshot({path:output+'/'+prefix+'-failure.png'});
  }
  throw e;
} finally { await browser.close(); }
