import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const bundled = await build({
  entryPoints:['src/rpg/createMode2/invitePreviewData.ts'], bundle:true, write:false, platform:'node', format:'esm',
});
const {parseInvitePreview:parse} = await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].contents).toString('base64'));

const open = () => ({
  version:1, name:'星渡りの渓谷', kind:'race', players:2, capacity:8, status:'open',
  rules:{materials:'gather',allowFlight:false,allowBuild:true,allowBreak:false,goal:'first',combat:'off'},
});
const full = () => ({...open(),status:'full',players:8});
const closed = () => ({...open(),status:'closed',players:0});
for (const create of [open,full,closed]) {
  const raw=create(),parsed=parse(raw);
  assert.deepEqual(parsed,raw);
  assert.notEqual(parsed,raw);
  assert.notEqual(parsed.rules,raw.rules);
  assert(Object.isFrozen(parsed)&&Object.isFrozen(parsed.rules));
}
assert.equal(parse({...open(),name:'  e\u0301toile　'}).name,'étoile');
for (const kind of ['build','survival','team','arena','cooperative','custom']) assert.equal(parse({...open(),kind}).kind,kind);
assert.equal(parse({...open(),kind:'pvp',rules:{...open().rules,combat:'pvp'}}).kind,'pvp');
assert.equal(parse({...open(),kind:'last-standing',rules:{...open().rules,combat:'last-standing'}}).kind,'last-standing');
for (const mutate of [
  x=>{x.version=2;}, x=>{x.url='https://invalid.example';}, x=>{x.thumbnailKey='an-image';},
  x=>{x.rules.image='https://invalid.example';}, x=>{x.rules.combat='external';},
  x=>{x.rules.allowBuild=1;}, x=>{delete x.rules.allowFlight;},
  x=>{x.kind='last-standing';}, x=>{x.kind='unknown';}, x=>{x.rules.goal='off';},
  x=>{x.players=8;}, x=>{x.players=0;}, x=>{x.players=NaN;}, x=>{x.players=2.1;},
  x=>{x.capacity=25;}, x=>{x.players=-1;}, x=>{x.status='full';}, x=>{x.status='unknown';},
  x=>{x.name=' ';}, x=>{x.name='名'.repeat(49);}, x=>{x.name='a\u202Eb';}, x=>{x.name='x\ny';},
  x=>{Object.defineProperty(x,'name',{enumerable:true,get(){throw new Error('do not call getter');}});},
  x=>{Object.setPrototypeOf(x,{game:'outside'});}, x=>{x[Symbol('x')]=null;},
]) {
  const raw=open(); mutate(raw); assert.equal(parse(raw),null,mutate.toString());
}
assert.equal(parse(null),null);
assert.equal(parse(new Proxy(open(),{getPrototypeOf(){throw new Error('bad object');}})),null);
console.log('PASS: version, counts, rules, shape, conservative copy, control characters and non-data properties');
if (process.env.INVITE_PREVIEW_DATA_ONLY === '1') process.exit(0);

const web = await build({
  entryPoints:{preview:'scripts/fixtures/rpg-create-invite-preview.tsx'}, bundle:true, write:false,
  outdir:'preview-test', platform:'browser', format:'esm',
  define:{'process.env.NODE_ENV':'"production"'},
});
const output = process.env.CREATE_INVITE_PREVIEW_QA || await mkdtemp(join(tmpdir(),'create-invite-preview-'));
await mkdir(output,{recursive:true});
const app = Buffer.from(web.outputFiles.find(f=>f.path.endsWith('/preview.js')).contents);
const css = Buffer.from(web.outputFiles.find(f=>f.path.endsWith('/preview.css')).contents);
const server = createServer((request,response)=>{
  if(request.url==='/preview.js'){response.setHeader('Content-Type','text/javascript');return response.end(app);}
  if(request.url==='/preview.css'){response.setHeader('Content-Type','text/css');return response.end(css);}
  if(request.url==='/')return response.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Create Mode invite</title><link rel="stylesheet" href="/preview.css"><style>
    html{min-height:100%;background:#0a2023}body{margin:0}#preview-root{min-height:100dvh;display:flex;align-items:center;justify-content:center;box-sizing:border-box;padding:12px}
    @media(max-width:560px){#preview-root{padding:8px}}
    </style><main id="preview-root"></main><script type="module" src="/preview.js"></script>`);
  response.statusCode=404;response.end();
});
let browser;
try {
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const url='http://127.0.0.1:'+server.address().port+'/';
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
  for(const [width,height] of [[1280,800],[390,844],[844,390],[320,568]]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<900});
    const errors=[],external=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/*',route=>{
      if(route.request().url().startsWith(url))return route.continue();
      external.push(route.request().url());
      return route.abort();
    });
    await page.goto(url);
    await page.waitForFunction(()=>window.renderInvitePreview);
    const render=(data,lang='JAPANESE')=>page.evaluate(([input,l])=>window.renderInvitePreview(input,l),[data,lang]);
    const region=page.locator('.cm2-invite-preview');
    const heading=region.getByRole('heading',{level:2});
    const joinButton=region.getByRole('button',{name:'この部屋に参加',exact:true});
    const back=region.getByRole('button',{name:'戻る',exact:true});
    await render(open());
    assert.equal(await heading.textContent(),'星渡りの渓谷');
    assert.match(await region.innerText(),/現地調達/);
    assert.match(await region.innerText(),/参加受付中/);
    assert.match(await region.innerText(),/2 \/ 8/);
    const bounds=await region.boundingBox();
    const actionBounds=await joinButton.boundingBox();
    assert(bounds&&bounds.x>=0&&bounds.x+bounds.width<=width+1&&bounds.y>=0&&bounds.y+bounds.height<=height+1,JSON.stringify(bounds));
    assert(actionBounds&&actionBounds.height>=44&&actionBounds.y+actionBounds.height<=height,JSON.stringify(actionBounds));
    if(width===1280){await joinButton.focus();await page.keyboard.press('Enter');}
    else await joinButton.tap();
    assert.deepEqual(await page.evaluate(()=>window.invitePreviewActions()),{joins:1,closes:0});
    await page.screenshot({path:join(output,`invite-open-${width}.png`)});
    await render(full());
    await region.locator('[role="status"]').getByText('満室',{exact:true}).waitFor();
    assert(await joinButton.isDisabled());
    if(width===390)await page.screenshot({path:join(output,'invite-full-390.png')});
    await render(closed(),'ENGLISH');
    await region.getByRole('status').getByText('Room closed',{exact:true}).waitFor();
    assert(await region.getByRole('button',{name:'Join this room'}).isDisabled());
    if(width===844)await page.screenshot({path:join(output,'invite-closed-844.png')});
    await render(open(),'HIRAGANA');
    await region.getByRole('status').getByText('さんか うけつけちゅう',{exact:true}).waitFor();
    await render({...open(),name:'<img src="never-loaded.svg">'});
    assert.equal(await heading.textContent(),'<img src="never-loaded.svg">');
    assert.equal(await region.locator('img').count(),0);
    await render({...open(),thumbnailUrl:'https://invalid.example/tracker.png'});
    await region.getByRole('heading',{name:'招待情報を確認できません'}).waitFor();
    assert.equal(await joinButton.count(),0);
    if(width===1280)await back.click();
    else await back.tap();
    assert.deepEqual(await page.evaluate(()=>window.invitePreviewActions()),{joins:1,closes:1});
    assert.deepEqual(errors,[]);
    assert.deepEqual(external,[]);
    await page.close();
    console.log(`PASS: invite open/full/closed, safe display, JA/EN/HI, keyboard or touch at ${width}×${height}`);
  }
  console.log('Screenshots:',output);
} finally {
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
}
