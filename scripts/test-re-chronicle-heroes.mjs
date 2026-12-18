import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createChronicle,neutralInput,stepChronicle} from '../src/mini-games/re-chronicle/simulation.ts';
import {newChronicleProgress} from '../src/mini-games/re-chronicle/save.ts';

const game=createChronicle(newChronicleProgress());
const step=changes=>stepChronicle(game,{...neutralInput,...changes});
for(let i=0;i<10;i++)step({direction:1});
assert(game.player.stride>0);
const phase=game.player.stride;
game.hitStop=2;
step({direction:1});step({direction:1});
assert.equal(game.player.stride,phase);
step({jump:true,heldJump:true});
assert(!game.player.grounded);
for(let i=0;i<90&&!game.player.grounded;i++)step({});
assert.equal(game.player.landing,8);
for(let i=0;i<8;i++)step({});
assert.equal(game.player.landing,0);

const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try {
  const page=await browser.newPage();
  const url=new URL('/heroes',process.env.RC_APP_URL??'http://127.0.0.1:5193/').href;
  await page.route(url,r=>r.fulfill({contentType:'text/html',body:'<canvas width="1440" height="9216"></canvas>'}));
  await page.goto(url);
  const png=await page.evaluate(async()=>{
    const {paintHero,loadHeroSprites}=await import('/src/mini-games/re-chronicle/renderHeroes.js');
    const art=await loadHeroSprites();
    const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
    const {DUNGEONS2_HERO_IDS,dungeons2Profile}=await import('/src/mini-games/re-chronicle/dungeons2Guests.ts');
    const heroes=['ronin','akari','ren',...DUNGEONS2_HERO_IDS];
    ctx.scale(4,4);
    for(const hero of heroes){
      const magic=hero==='akari';
      const design=hero.startsWith('dungeons2-')?dungeons2Profile(hero).design:null;
      const release=design?.ranged?design.recovery-8:magic?21:15;
      const air={grounded:false};
      const poses=[{},{dash:9},{...air,vy:0},{attack:release},
        ...Array.from({length:8},(_,i)=>({vx:3,stride:i/8})),
        {landing:8},{...air,vy:-8},{...air,vy:5},{dash:5},{hurt:8},
        {...air,wallGrace:6,wallSide:1},{...air,swimming:true},{attack:design?.recovery??(magic?29:21)}];
      const seen=new Set();
      poses.forEach((pose,i)=>{
        const x=i%5*72,y=heroes.indexOf(hero)*192+Math.floor(i/5)*48;
        const p={gravity:1,face:1,grounded:true,x:x+32,y:y+46,...pose};
        const frame=paintHero(ctx,art,p,0,false,magic,hero);
        if(i!==frame)throw Error('Wrong frame '+frame+' for '+i);
        const data=ctx.getImageData(x*4,y*4,288,192).data;
        let opaque=0,hash=0;
        for(let j=3;j<data.length;j+=4){
          if(data[j]>150)opaque++;
          hash=Math.imul(hash,31)+data[j];
        }
        if(opaque<1500||opaque>(hero==='ronin'||magic?26000:40000)||seen.has(hash))throw Error('Blank, opaque or duplicate frame '+hero+' '+i);
        seen.add(hash);
      });
    }
    // Inverted gravity mirrors around the soles and the same frame must
    // appear on the opposite side of that contact line.
    const check=document.createElement('canvas');
    check.width=384;check.height=384;
    const layer=check.getContext('2d');
    layer.scale(4,4);
    for(const hero of heroes){
      const magic=hero==='akari';
      const design=hero.startsWith('dungeons2-')?dungeons2Profile(hero).design:null;
      const release=design?.ranged?design.recovery-8:magic?21:15;
      layer.clearRect(0,0,96,96);
      for(const sign of [-1,1]){
        paintHero(layer,art,{x:48,y:48,attack:release,face:sign,gravity:sign},0,false,magic,hero);
      }
      const mask=layer.getImageData(0,0,384,384).data;
      let deviation=0;
      for(let i=3;i<mask.length/2;i+=4)deviation+=Math.abs(mask[i]-mask[mask.length+2-i]);
      if(deviation>10000)throw Error('Gravity/facing pivot drift '+deviation);
    }
    ctx.globalCompositeOperation='destination-over';
    ctx.fillStyle='#273242';
    ctx.fillRect(0,0,360,192*heroes.length);
    return canvas.toDataURL();
  });
  await writeFile(process.env.RC_POSES??'/tmp/hero-poses.png',Buffer.from(png.split(',')[1],'base64'));
  console.log('PASS gait, hit stop, landing and 240 illustrated action poses');
}finally{await browser.close();}
