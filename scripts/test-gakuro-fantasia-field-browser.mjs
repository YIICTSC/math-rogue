import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const saveKey='gakuro-fantasia:save:v1';
const out=process.env.FANTASIA_SHOTS;
const server=await createServer({
  configFile:false,appType:'custom',logLevel:'error',
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'field-combat-fixture',configureServer(s){
    s.middlewares.use('/field-test',async(_req,res)=>{
      res.setHeader('Content-Type','text/html; charset=utf-8');
      res.end(await s.transformIndexHtml('/field-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-fantasia-ui.tsx"></script>'));
    });
  }}],
});

async function exercise(browser,url,touch){
  const viewport=touch?{width:390,height:844}:{width:1280,height:800};
  const page=await browser.newPage({viewport,hasTouch:touch,isMobile:touch});
  page.setDefaultTimeout(15000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const shot=async name=>{if(out)await page.screenshot({path:out+'/gakurodia-field-'+name+'.png'});};
  const press=loc=>touch?loc.tap():loc.click();
  const hud=page.locator('[data-field-combat]');
  const encounter=page.getByTestId('fantasia-field-encounter');
  const result=page.getByTestId('fantasia-field-result');
  const action=id=>page.locator('[data-field-action="'+id+'"]');
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);
  async function checkControls(){
    for(const id of ['strike','guard','spell','heal','sneak','flee','ward']){
      const loc=action(id);
      await loc.waitFor();
      const r=await loc.boundingBox(), size=page.viewportSize();
      assert(r&&r.width>0&&r.height>0&&r.x>=-1&&r.y>=-1&&
        r.x+r.width<=size.width+1&&r.y+r.height<=size.height+1,id+' clipped');
      assert(await loc.evaluate(el=>{
        const b=el.getBoundingClientRect();
        const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
        return el.contains(hit)||el.matches(':disabled');
      }),id+' blocked');
    }
  }
  // Only the initial pose is seeded. All expedition data must be earned and restored by the game.
  await page.addInitScript(k=>{
    if(!sessionStorage.getItem('seed-field')){
      sessionStorage.setItem('seed-field','1');
      localStorage.setItem(k,JSON.stringify({version:1,position:{x:-30,z:2,yaw:0,pitch:-.1},view:'third',worldMinute:600}));
    }
  },saveKey);
  const resume=async()=>{
    await press(page.locator('[data-fantasia-continue]'));
    await page.locator('[data-fantasia-field] canvas').first().waitFor();
    await page.locator('[data-fantasia-open-journal]').waitFor();
  };
  try{
    await page.goto(url);
    assert.equal((await saved()).campaign,undefined);
    await resume();
    await press(encounter);
    await hud.waitFor();
    await checkControls();
    await shot(touch?'portrait':'desktop');
    if(touch){
      await page.setViewportSize({width:844,height:390});
      await checkControls();
      await shot('landscape');
    }
    const stat=async name=>{
      const value=await hud.getAttribute('data-'+name);
      assert(value!==null&&Number.isFinite(+value),name+' missing');
      return Number(value);
    };
    async function act(id,key){
      const before=await stat('turn');
      if(touch)await action(id).tap();
      else await page.keyboard.press(key);
      await page.waitForFunction(turn=>{
        const el=document.querySelector('[data-field-combat]');
        return document.querySelector('[data-testid="fantasia-field-result"]') || (el && Number(el.dataset.turn)>turn);
      },before);
    }
    if(touch)await action('pause').tap();
    else await page.keyboard.press('p');
    await hud.waitFor({state:'hidden'});
    await page.keyboard.press('1');
    if(touch)await page.locator('[data-field-resume]').tap();
    else await page.keyboard.press('Escape');
    await hud.waitFor();
    assert.equal(await stat('turn'),0,'the pause did not block combat input');
    const hp=await stat('enemy-hp'),mp=await stat('mp');
    await act('sneak','5');
    const afterSneak=await stat('enemy-hp');
    assert(afterSneak<hp,'ambush failed to deal damage');
    await act('spell','3');
    assert(await stat('enemy-hp')<afterSneak);
    assert(await stat('mp')<mp);
    await act('strike','1');
    await result.waitFor();
    assert.equal(await result.getAttribute('data-result'),'won');
    await shot(touch?'victory-touch':'victory');
    await press(result.getByRole('button').first());
    await result.waitFor({state:'hidden'});
    const won=await saved();
    assert.equal(won.campaign.inventory.coins,30);
    assert.deepEqual(won.campaign.field.defeated,['briar']);
    assert(won.campaign.field.health>0);
    const skills=won.campaign.progression.skills;
    for(const id of ['arcana','blade','shadow'])assert.equal(skills[id].xp,1,id+' XP');
    await page.reload();
    await resume();
    const restored=await saved();
    assert.equal(restored.campaign.inventory.coins,30);
    assert.deepEqual(restored.campaign.field,won.campaign.field);
    assert.deepEqual(restored.campaign.progression,won.campaign.progression);
    assert.equal(await encounter.count(),0,'defeated enemy returned on reload');
    assert.deepEqual(errors,[]);
  }catch(error){
    await shot(touch?'failure-touch':'failure');
    console.error(errors,await page.locator('body').innerText());
    throw error;
  }finally{await page.close();}
}

let browser;
try{
  await server.listen();
  if(out)await mkdir(out,{recursive:true});
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const url='http://127.0.0.1:'+server.httpServer.address().port+'/field-test';
  for(const touch of [false,true])await exercise(browser,url,touch);
  console.log('PASS field combat: legacy entry, desktop keys, portrait + landscape touch, victory and reload');
}finally{await browser?.close();await server.close();}

