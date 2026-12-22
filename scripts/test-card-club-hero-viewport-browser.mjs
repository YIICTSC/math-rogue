import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright';
import { dismissWebPlayLimitNotice } from './fixtures/web-play-limit-notice.mjs';

const engine=process.env.CARD_CLUB_BROWSER==='webkit'?'webkit':'chromium';
const origin=new URL(process.env.APP_URL||'http://127.0.0.1:4197/');
const output=process.env.QA_OUTPUT||'/tmp/card-club-hero-qa';
const prior=process.env.CARD_CLUB_HERO_BASELINE==='1';
const selectors={root:'.card-club',roster:'.cc-heroes',picker:'.cc-hero-picker'};
const baselinePortraits=[
  'high-school-warrior','high-school-caretaker','high-school-assassin','high-school-mage','high-school-dodgeball','high-school-bard','high-school-librarian','high-school-chef','high-school-gardener',
  'magic-akari','magic-shizuku','magic-hiyori','magic-tsubasa','magic-rei','magic-madoka','magic-koharu','magic-mirai','magic-sera','magic-ren','magic-soma','magic-minato','magic-riku','magic-yamato','magic-leon','magic-elliot','magic-sakuya',
];
const cases=[
  [320,568,[54,0,34,0]],
  [390,844,[54,0,34,0]],
  [710,1536,[86,0,62,0]],
  [568,320,[0,44,21,44]],
  [844,390,[0,47,21,47]],
  [1440,900,[0,0,0,0]],
];
await mkdir(output,{recursive:true});
const browser=await ({chromium,webkit}[engine]).launch(engine==='chromium'?{args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-software-rasterizer','--num-raster-threads=1']}:{});
const receipts=[];

async function openClub(width,height,language){
  const touch=width<900;
  const context=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,serviceWorkers:'block',locale:'ja-JP'});
  await context.route(/^https?:\/\//,route=>new URL(route.request().url()).origin===origin.origin?route.continue():route.abort());
  await context.addInitScript(language=>{
    localStorage.setItem('pixel_spire_language_mode_v1',language);
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
    localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
  },language);
  const page=await context.newPage();
  page.setDefaultTimeout(20_000);
  await page.goto(origin.href,{waitUntil:'domcontentloaded',timeout:90_000});
  const menu=page.getByRole('button',{name:/^(ミニゲーム|Mini-games)$/i}).first();
  await menu.waitFor({timeout:75_000});
  for(let tries=0;tries<8;tries++){
    await dismissWebPlayLimitNotice(page);
    for(const label of [/^(あとで|後で|Later)$/, /^(あとで決める|Decide Later)$/, /^(ランキングに参加しない|Do Not Join the Ranking)$/]){
      const modal=page.getByText(label,{exact:true}).filter({visible:true}).first();
      if(await modal.isVisible()) await modal.click({timeout:1200}).catch(()=>{});
    }
    if(await menu.click({timeout:2500}).then(()=>true,()=>false))break;
  }
  const tap=async locator=>touch?locator.tap():locator.click();
  await tap(page.locator('button[data-mini-game-id="CARD_CLUB"]'));
  await page.locator('.card-club.cc-page-title').waitFor();
  return {context,page,tap};
}

async function assets(page) {
  return await page.locator(selectors.roster).evaluate(async group=>{
    const faces=[...group.querySelectorAll('.cc-picker-portrait img')];
    return Promise.all(faces.map(async image=>{
      await image.decode().catch(error=>{throw Error('portrait decode failed: '+image.src+' ('+error.message+')');});
      if(!image.naturalWidth||!image.naturalHeight)throw Error('portrait decoded without natural dimensions: '+image.src);
      return [new URL(image.currentSrc||image.src,location.href).pathname.split('/').at(-1)?.replace(/\.webp$/,''),image.naturalWidth,image.naturalHeight];
    }));
  });
}

async function inspect(page,contextName,safe) {
  if(!prior)assert.equal((await assets(page)).length,26,'all 26 real portraits decoded in '+contextName);
  const metrics=await page.locator(selectors.root).evaluate((root,safe)=>{
    const box=(el)=>{const r=el?.getBoundingClientRect();return r?[r.left,r.top,r.right,r.bottom,r.width,r.height]:null;};
    const inside=(b)=>b&&b[0]>=safe[3]-.5&&b[1]>=safe[0]-.5&&b[2]<=innerWidth-safe[1]+.5&&b[3]<=innerHeight-safe[2]+.5;
    const group=root.querySelector('.cc-heroes');
    const tiles=[...group.querySelectorAll('button')];
    const visible=tiles.filter(el=>inside(box(el))).length;
    const snap=(el)=>[el.scrollWidth,el.clientWidth,el.scrollHeight,el.clientHeight,el.scrollTop];
    const other=[root.querySelector('.cc-header button'),...root.querySelectorAll('.cc-picker-fields input,.cc-picker-actions button')];
    return {
      size:[innerWidth,innerHeight], visible, root:snap(root), roster:snap(group), tiles:tiles.length,
      misses:[...tiles,...other].flatMap(el=>{
        const b=box(el);
        return inside(b)&&b[4]>=43.8&&b[5]>=43.8&&el.contains(document.elementFromPoint((b[0]+b[2])/2,(b[1]+b[3])/2))?[]:[[el.dataset.cardClubHero||el.textContent||el.outerHTML,b]];
      }),
      selected:tiles.filter(el=>el.ariaPressed==='true').map(el=>el.dataset.cardClubHero),
      portraits:tiles.map(el=>{
        const frame=el.querySelector('.cc-picker-portrait'), img=frame?.querySelector('img'), text=el.querySelector('small');
        const dims=n=>{const b=box(n);return b?[b[4],b[5]]:null;};
        const f=dims(frame), image=dims(img);
        return {card:dims(el),frame:f,image, name:dims(text),natural:img&&[img.naturalWidth,img.naturalHeight],
          fit:img&&getComputedStyle(img).objectFit, crop:frame&&getComputedStyle(frame).overflow,
          label:el.getAttribute('aria-label'), tooltip:el.getAttribute('title'), text:text?.textContent,
          inside:frame&&inside(box(frame))&&box(frame)[0]>=box(el)[0]-1&&box(frame)[2]<=box(el)[2]+1};
      }),
      fields:other.filter(el=>el.tagName==='INPUT').length,
      columns:getComputedStyle(group).gridTemplateColumns.split(' ').length,
      roles:other.map(el=>el.tagName),
    };
  },safe);
  receipts.push({contextName,...metrics});
  console.log(engine,contextName,JSON.stringify({...metrics,portraits:{count:metrics.portraits.length,first:metrics.portraits[0],last:metrics.portraits.at(-1)}}));
  if(prior)return metrics;
  assert.equal(metrics.tiles,26);
  assert.equal(metrics.visible,26,'all portraits present without scrolling');
  assert.deepEqual(metrics.misses,[],'every tile and button and name input is tappable inside safe area');
  const grid=metrics.portraits;
  if(metrics.size[0]<760&&metrics.size[0]>=360&&metrics.size[1]>620&&metrics.size[1]>metrics.size[0])assert.equal(metrics.columns,4,'traditional-style four columns on normal portrait phones');
  for(const [i,g] of grid.entries()){
    assert(g.inside&&g.frame[0]>8&&g.frame[1]>8,'painted portrait inside card '+i);
    assert.equal(g.fit,'contain');
    assert.equal(g.crop,'hidden');
    assert.deepEqual(g.natural,[1536,205],'existing six-frame sprite dimensions '+i);
    assert(Math.abs(g.frame[0]/g.frame[1]-256/205)<0.025,'first expression aspect preserved '+i);
    assert(Math.abs(g.image[0]/g.image[1]-g.natural[0]/g.natural[1])<0.03,'full sprite intrinsic aspect preserved '+i);
    assert(Math.abs(g.image[0]-6*g.frame[0])<0.15&&Math.abs(g.image[1]-g.frame[1])<0.08,'exactly the left expression frame fits '+i);
    assert.equal(g.label,g.tooltip,'assistive name is complete '+i);
    assert.equal(g.label,g.text,'clamping does not replace the original name '+i);
    for(const field of ['card','frame','name'])for(const dim of [0,1])assert(Math.abs(g[field][dim]-grid[0][field][dim])<0.75,field+' width/height uniform '+i);
  }
  for(const data of [metrics.root,metrics.roster])assert(data[0]<=data[1]+1&&data[2]<=data[3]+1&&data[4]===0,'no scroll needed');
  assert.equal(metrics.fields,contextName.startsWith('join')?2:1);
  return metrics;
}

try{
  for(const [width,height,safe] of prior?[cases[1]]:cases){
    const japanese=width!==1440;
    const {context,page,tap}=await openClub(width,height,japanese?'JAPANESE':'ENGLISH');
    const pick=page.locator(selectors.picker);
    const root=page.locator(selectors.root);
    const chooser=root.getByRole('button',{name:japanese?'CPUと遊ぶ':'Play with CPU',exact:true});
    const confirmation=root.getByRole('button',{name:japanese?/このキャラクターでゲーム選択/:/Choose a game with this character/});
    const name=root.getByLabel(japanese?'参加名':'Player name',{exact:true});
    try{
      await tap(chooser);
      await page.locator(selectors.roster+' > button').last().waitFor();
      if(prior){
        const pre=await inspect(page,'baseline',safe);
        assert(pre.visible<26||pre.root[2]>pre.root[3]+1,'old screen exhibits overflow');
        await page.screenshot({path:join(output,'before-390x844.png')});
        continue;
      }
      // Emulation has no hardware cutout. Supply insets at the same safe-area
      // seam as iOS and test actual hit targets, not just CSS declarations.
      await page.addStyleTag({content:'.card-club{'+['top','right','bottom','left'].map((key,i)=>'--cc-hero-safe-'+key+':'+safe[i]+'px').join(';')+'}'});
      await name.fill(japanese?'あおい':'Aoi');
      const ids=await page.locator(selectors.roster+' > button').evaluateAll(els=>els.map(el=>el.dataset.cardClubHero));
      assert.deepEqual(ids,baselinePortraits,'no hero lost or reordered');
      assert.deepEqual((await assets(page)).map(([id,w,h])=>{assert(w>0&&h>0,'source art for '+id);return id;}),baselinePortraits);
      assert.deepEqual((await inspect(page,'cpu-initial-'+width,safe)).selected,['high-school-warrior']);
      // Only visual stress input uses synthetic text; all selections below are actual clicks.
      await page.locator('[data-card-club-hero="magic-elliot"]').evaluate(button=>{
        const name=button.querySelector('small'); const original=name.textContent;
        const capture=()=>{const b=button.getBoundingClientRect(),p=button.querySelector('.cc-picker-portrait').getBoundingClientRect(),l=name.getBoundingClientRect();return [b.width,b.height,p.width,p.height,l.width,l.height];};
        const first=capture(), full=button.getAttribute('aria-label');
        try{
          name.textContent='非常に長い名前とLongUnbrokenCharacterName'.repeat(5);
          const changed=capture();
          if(changed.some((v,i)=>Math.abs(v-first[i])>0.05))throw Error('long caption resized card: '+changed+' vs '+first);
          if(full!==button.getAttribute('aria-label')||getComputedStyle(name).webkitLineClamp!=='2')throw Error('full accessible label or two-line clamp did not remain');
        }finally{name.textContent=original;}
      });
      if(width===390||width===844){
        for(const id of baselinePortraits){
          const card=page.locator('[data-card-club-hero='+JSON.stringify(id)+']');
          await tap(card);
          assert.equal(await card.getAttribute('aria-pressed'),'true','every hero can actually be selected: '+id);
        }
      }
      // Tap the very last portrait; no scrolling or programmatic state injection.
      await tap(page.locator('[data-card-club-hero="magic-sakuya"]'));
      assert.deepEqual((await inspect(page,'cpu-selected-'+width,safe)).selected,['magic-sakuya']);
      await page.screenshot({path:join(output,'cpu-'+width+'x'+height+'.png')});
      await tap(confirmation);
      await root.locator('.cc-games').waitFor();
      await tap(root.locator('.cc-header button').first());
      await pick.waitFor();
      assert.equal(await name.inputValue(),japanese?'あおい':'Aoi');
      assert.equal(await page.locator('[data-card-club-hero="magic-sakuya"]').getAttribute('aria-pressed'),'true');
      await tap(confirmation);
      const gameSearch=root.getByRole('searchbox');
      await gameSearch.fill(japanese?'神経衰弱':'memory');
      await tap(root.locator('.cc-games>button').first());
      await tap(chooser);
      await root.locator('.cc-lobby').waitFor();
      const member=root.locator('.cc-seat-list li').first();
      assert.match(await member.innerText(),japanese?/あおい/:/Aoi/);
      assert.match(await member.locator('.cc-face').getAttribute('style'),/magic-sakuya\.webp/);
      await tap(root.getByRole('button',{name:japanese?'このメンバーで開始':'Start this table',exact:true}));
      await page.locator('.cc-page-table[data-club-game=memory] .cc-match').waitFor();
      assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('card-club-hero'),localStorage.getItem('card-club-name')]),['magic-sakuya',japanese?'あおい':'Aoi']);
      console.log('PASS',engine,width,height,'ordinary launcher → CPU → roster → confirm/back → memory lobby → game');
      if(width===320||width===568||width===844){
        // The same genuine launcher, not a component harness, leads to both room forms.
        await page.close();
        await context.close();
        const online=await openClub(width,height,'JAPANESE');
        const p=online.page, click=online.tap, app=p.locator(selectors.root);
        const swap=app.getByRole('button',{name:'キャラクター変更',exact:true});
        const back=app.locator('.cc-header button').first();
        try{
          await p.addStyleTag({content:'.card-club{'+['top','right','bottom','left'].map((key,i)=>'--cc-hero-safe-'+key+':'+safe[i]+'px').join(';')+'}'});
          await click(app.getByRole('button',{name:'部屋を作る',exact:true}));
          await app.getByLabel('参加名',{exact:true}).fill('ホスト');
          await click(swap);
          await inspect(p,'host-'+width,safe);
          await p.keyboard.press('Escape');
          await swap.waitFor();
          await p.waitForFunction(()=>document.activeElement?.textContent?.includes('キャラクター変更'));
          await click(swap);
          await click(p.locator('[data-card-club-hero="magic-sakuya"]'));
          assert.match(await app.locator('.cc-profile-preview strong').innerText(),/朔夜/);
          assert.equal(await app.getByLabel('参加名',{exact:true}).inputValue(),'ホスト');
          await click(back);
          await click(app.getByRole('button',{name:'招待に参加する',exact:true}));
          await app.getByLabel('参加名',{exact:true}).fill('ゲスト');
          await app.getByLabel('招待コード',{exact:true}).fill('１２３４５６');
          await click(swap);
          await inspect(p,'join-'+width,safe);
          await p.screenshot({path:join(output,'join-'+width+'x'+height+'.png')});
          await click(p.locator('[data-card-club-hero="high-school-bard"]'));
          assert.match(await app.locator('.cc-profile-preview strong').innerText(),/放送部/);
          assert.equal(await app.getByLabel('参加名',{exact:true}).inputValue(),'ゲスト');
          assert.equal(await app.getByLabel('招待コード',{exact:true}).inputValue(),'123456');
          assert(await app.getByRole('button',{name:'参加する',exact:true}).isEnabled());
          console.log('PASS',engine,width,height,'host/join real forms, safe grid, Escape focus, intact name/code');
        } finally { await online.context.close(); }
      }
    }catch(error){
      if(!page.isClosed())await page.screenshot({path:join(output,'failure-'+width+'x'+height+'.png')}).catch(()=>{});
      throw error;
    }finally{if(!page.isClosed())await context.close();}
  }
}finally{
  await writeFile(join(output,'card-club-hero-'+engine+(prior?'-before':'')+'.json'),JSON.stringify(receipts,null,2));
  await browser.close();
}
