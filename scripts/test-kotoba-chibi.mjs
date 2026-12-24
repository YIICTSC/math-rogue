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
      clips[actor] = [audio.length/sampleRate/rate,audio.reduce((p,x)=>Math.max(p,Math.abs(x)),0)];
    }
    speaker.dispose();
    return clips;
  });
  console.log(results);
  assert.equal(Object.keys(results).length,8);
  for(const [seconds,peak] of Object.values(results)) assert(seconds>.4 && peak>.01 && peak<=1);
} finally {
  await browser.close();
  await server.close();
}
