import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const pins=JSON.parse(fs.readFileSync('scripts/irodori-browser-routing-pins.json','utf8'));
assert.equal(pins.length,6);
const browser=await chromium.launch({headless:true});
const sha=b=>createHash('sha256').update(b).digest('hex');
const origin='http://127.0.0.1:5173';
const mount='/math-rogue/';
const report=[];
try {
 for(const p of pins) {
  const context=await browser.newContext({serviceWorkers:'block'});
  const page=await context.newPage();
  const path=mount+p.path.replace(/^public\//,'');
  const bytes=fs.readFileSync(process.env.CANDIDATES+'/'+p.id+'.ogg');
  assert.equal(sha(bytes),p.sha);
  const all=[];
  await context.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.origin!==origin)return route.abort();
   if(/\/enemy-voices(?:-vacation)?\//.test(url.pathname)){
    all.push(url.pathname);
    if(url.pathname!==path)return route.abort();
    const range=route.request().headers().range?.match(/^bytes=(\d+)-(\d*)$/);
    const headers={'accept-ranges':'bytes','cache-control':'no-store'};
    if(range){
     const start=Number(range[1]),end=Math.min(bytes.length-1,range[2]?Number(range[2]):bytes.length-1);
     if(start>end)return route.fulfill({status:416,headers:{'content-range':'bytes */'+bytes.length}});
     return route.fulfill({status:206,contentType:'audio/ogg',headers:{...headers,'content-range':'bytes '+start+'-'+end+'/'+bytes.length},body:bytes.subarray(start,end+1)});
    }
    return route.fulfill({status:200,contentType:'audio/ogg',headers,body:bytes});
   }
   return route.continue();
  });
  const failures=[];
  page.on('pageerror',e=>failures.push(e.message));
  await page.goto(origin+mount+'voice-proof.html');
  await page.waitForFunction(()=>window.voiceProofReady===true);
  await page.evaluate(p=>window.row=p,p);
  await page.locator('#off').click();
  const off=await page.evaluate(()=>window.resultPromise);
  assert.equal(off.started,false);
  assert.equal(off.volume,0);
  assert.deepEqual(all,[]);
  await page.locator('#play').click();
  const played=await page.evaluate(()=>window.resultPromise);
  assert.equal(played.started,true,JSON.stringify({played,all,failures}));
  assert.equal(played.volume,1);
  assert(all.length>=1 && all.every(x=>x===path),JSON.stringify(all));
  const media=await page.evaluate(async base64=>{
    const bytes=Uint8Array.from(atob(base64),x=>x.charCodeAt(0));
    const c=new AudioContext();
    const b=await c.decodeAudioData(bytes.buffer);
    let peak=0,clipped=0;
    for(let ch=0;ch<b.numberOfChannels;ch++)for(const x of b.getChannelData(ch)){peak=Math.max(peak,Math.abs(x));if(Math.abs(x)>=.999)clipped++;}
    await c.close();
    return {seconds:b.duration,peak,clipped};
  },bytes.toString('base64'));
  assert(media.seconds>0 && media.seconds<=p.cap, JSON.stringify({media,cap:p.cap}));
  assert(media.clipped===0 && media.peak>0.01,JSON.stringify(media));
  assert(failures.length===0,JSON.stringify(failures));
  report.push({id:p.id,path,sha256:p.sha,cap:p.cap,...media,offNoRequest:true,requests:all,entryPoint:'audioService.playHumanoidEnemyVoice'});
  console.log(JSON.stringify(report.at(-1)));
  await context.close();
 }
} finally { await browser.close(); fs.mkdirSync('proof',{recursive:true});fs.writeFileSync('proof/browser.json',JSON.stringify({results:report,noAdoption:true,humanListening:false},null,2)); }
