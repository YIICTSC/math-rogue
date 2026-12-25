import { chromium } from 'playwright';
import { createServer } from 'vite';
import assert from 'node:assert/strict';

const server = await createServer({configFile:false, optimizeDeps:{noDiscovery:true}, server:{host:'127.0.0.1',port:0}});
await server.listen();
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try {
  const page = await browser.newPage();
  page.on('console', msg => console.log(msg.text()));
  const url = server.resolvedUrls.local[0];
  await page.route(url, route => route.fulfill({contentType:'text/html', body:'<html></html>'}));
  await page.goto(url);
  const results = await page.evaluate(async()=>{
    const {cast, KotobaSpeaker} = await import('/src/mini-games/kotoba-life/chibi.ts');
    const speaker = new KotobaSpeaker();
    const controller = new AbortController();
    const first = speaker.render('mugi','おはよう。',controller.signal);
    controller.abort();
    if(await first) throw Error('cancelled speech returned');
    const clips = {};
    for(const actor of Object.keys(cast)){
      const clip = await speaker.render(actor,'きょうは、いいてんきだね。',new AbortController().signal);
      if(!clip) throw Error(actor);
      const {audio,sampleRate,rate} = clip;
      clips[actor] = [audio.length/sampleRate/rate,audio.reduce((p,x)=>Math.max(p,Math.abs(x)),0),rate];
    }
    // Actual worker + original model: exact authored pair changes the downsteps,
    // not the actor profile. An unmatched/learned reading is the identical fallback.
    const kana='よるは、おとがちょっとやわらかいね。';
    const ja='夜は、音がちょっとやわらかいね。';
    const before=await speaker.render('mugi',kana,new AbortController().signal);
    const after=await speaker.render('mugi',kana,new AbortController().signal,ja);
    const unmatched=await speaker.render('mugi',kana,new AbortController().signal,'まったく違う文。');
    if(!before||!after||!unmatched) throw Error('accent sample unavailable');
    const eq=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
    if(eq(before.audio,after.audio)||!eq(before.audio,unmatched.audio)) throw Error('accent context or fallback incorrect');
    if(before.rate!==after.rate||before.sampleRate!==after.sampleRate||!after.audio.every(Number.isFinite)) throw Error('accent changed voice rate or returned invalid audio');
    console.log('Exact authored context changed actual PCM; unmatched context returned original PCM.');
    speaker.dispose();
    return clips;
  });
  console.log(results);
  const {mugi,momo,sora,kohaku,pico,bakery,florist,station} = results;
  assert.equal(Object.keys(results).length,8);
  // Same line and same base speaker: verify actual duration after playback.
  assert(mugi[0] > florist[0] && florist[0] > sora[0]);
  assert(station[0] > florist[0]);
  assert(kohaku[0] > bakery[0] && bakery[0] > momo[0] && bakery[0] > pico[0]);
  for (const group of [[station,florist,mugi,sora],[bakery,pico,kohaku,momo]]) {
    for(let i=1;i<group.length;i++) assert(group[i][2] / group[i-1][2] > 1.08);
  }
  for(const [seconds,peak] of Object.values(results)) assert(seconds>.4 && peak>.01 && peak<=1);
} finally {
  await browser.close();
  await server.close();
}
