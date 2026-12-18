import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const server=await createServer({configFile:false,cacheDir:'/tmp/rc-fx-vite',server:{host:'127.0.0.1',hmr:false},optimizeDeps:{noDiscovery:true}});
await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
  const p=await browser.newPage();
  await p.route('**/fx-test',r=>r.fulfill({contentType:'text/html',body:'<canvas></canvas>'}));
  await p.goto(server.resolvedUrls.local[0]+'fx-test');
  const result=await p.evaluate(async()=>{
    const {loadHeroSprites,heroLayer}=await import('/src/mini-games/re-chronicle/renderHeroes.js');
    const art=await loadHeroSprites();
    const layer=heroLayer(document.querySelector('canvas'),art,240,100);
    const canvas=document.querySelector('.rc-illustrations');
    const ctx=canvas.getContext('2d');
    const count=(x=0,w=960)=>ctx.getImageData(x,0,w,400).data.reduce((n,v,i)=>n+Number(i%4===3&&v>60),0);
    const frames=[];
    for(const face of [-1,1]){
      for(const attack of [19,16,13,8]){
        layer.begin(0,0);
        layer.actor({addLight(){}},{x:120,y:65,gravity:1,attack,face},0,true,false,'ronin');
        frames.push(count(face===1?540:0,420));
      }
    }
    for(const hero of ["dungeons2-ignis","dungeons2-orion","ren"]){
      for(const attack of [19,16,13,8]){
        layer.begin(0,0);
        layer.actor({addLight(){}},{x:120,y:65,gravity:1,attack,face:1},0,true,false,hero);
        frames.push(count(540,420));
      }
    }
    for(const age of [0,3,6,10]){
      layer.begin(0,0);
      layer.bolt({x:120,y:50,vx:8,age,life:13-age,guestColor:1},"dungeons2-flora");
      frames.push(count());
    }
    for(const id of ['paperMoon','dawnSigil','meridianBloom','echoLance']){
      for(const phase of [0,.3,.55,.85]){
        layer.begin(0,0);
        const {life}= (await import('/src/mini-games/re-chronicle/chronicleCombat.ts')).CHRONICLE_TECHNIQUES[id];
        layer.technique({cast:{id,x:120,y:50,age:Math.floor(life*phase),face:1,gravity:1},finisher:['echoLance','meridianBloom'].includes(id)?id:null});
        frames.push(count());
      }
    }
    layer.begin(0,0);
    const remaining=count();
    layer.dispose();
    return {frames,remaining};
  });
  assert.equal(result.remaining,0);
  for(let i=0;i<result.frames.length;i+=4){
    const frames=result.frames.slice(i,i+4);
    assert(frames.every(n=>n>0)&&new Set(frames).size===4,JSON.stringify(result));
  }
  console.log('PASS',result);
}finally{await browser.close();await server.close();}
