import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const app = new URL(process.env.RC_APP_URL ?? 'http://127.0.0.1:5193/');
const output = process.env.QA_OUTPUT ?? '/tmp/re-chronicle-render';
const room = process.env.RC_SCENE ?? 'basement';
assert(['basement','cavern','tree','library','elcion','clocktower','temple','tidalVault','furnace','kiln','furnaceWarden','permafrost','frostSpire','observatory','gravityGallery','boundaryCastle','twinGate','memoryEnd','rememberedClassroom'].includes(room), 'RC_SCENE must point to a supported lighting fixture');
const views = ['final', 'albedo', 'normal', 'depth', 'material', 'light', 'shadow', 'occlusion', 'haze', 'bloom'];
const fixture = new URL('/re-chronicle-render-check', app);
await mkdir(output, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ viewport: { width: 720, height: 450 }, reducedMotion: 'reduce' });
  await page.route(fixture.href, route => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><canvas width="640" height="360"></canvas>',
  }));
  await page.goto(fixture.href);
  const result = await page.evaluate(async ({ names, room }) => {
    const folder = '/src/mini-games/re-chronicle/';
    const [{ openSchool }, { createChronicle }, { newChronicleProgress }] = await Promise.all([
      import(folder + 'renderSchool.js'),
      import(folder + 'simulation.ts'),
      import(folder + 'save.ts'),
    ]);
    const canvas = document.querySelector('canvas');
    const start = performance.now();
    const {loadHeroSprites} = await import(folder + 'renderHeroes.js');
    const gallery = openSchool(canvas, null, false, await loadHeroSprites());
    const library=room==='library',city=room==='elcion',tower=room==='clocktower',temple=room==='temple',vault=room==='tidalVault';
    const furnace=room==='furnace',kiln=room==='kiln',warden=room==='furnaceWarden',frost=room==='permafrost';
    const ridge=room==='frostSpire', observatory=room==='observatory';
    const galleryRoom=room==='gravityGallery';
    const castle=room==='boundaryCastle',twin=room==='twinGate',end=room==='memoryEnd';
    const classroom=room==='rememberedClassroom';
    const forge=furnace||kiln||warden||frost||ridge||observatory||galleryRoom||castle||twin||end;
    const scene = createChronicle({
      ...newChronicleProgress(), room, cleared: true, leap: true,
      akariJoined: true, hero: 'akari', relays: room==='basement'?1:3, prismDefeated: room==='tree'||library||city||tower||temple||vault||forge,
      treeMemory:library||city||tower||temple||vault||forge,wallKick:library||city||tower||temple||vault||forge,archiveMemory:city||tower||temple||vault||forge,
      lanternDefeated:tower||temple||vault||forge,phaseDash:temple||vault||forge,tideBreath:vault||forge,bellDefeated:forge,
      forgeValves:warden||frost||ridge||observatory||galleryRoom||castle||twin||end?3:kiln?1:0,kilnDefeated:warden||frost||ridge||observatory||galleryRoom||castle||twin||end,
      forgeWardenDefeated:frost||ridge||observatory||galleryRoom||castle||twin||end,frostStep:ridge||observatory||galleryRoom||castle||twin||end,
      starChart:galleryRoom||castle,gravitySeal:galleryRoom||castle,balanceLens:castle||twin||end,boundaryMirrors:castle||twin||end?3:0,
      boundaryMark:twin||end,gateWardenDefeated:end,
    });
    scene.tick = 180;
    scene.camera = room==='basement'?411:room==='cavern'?743:library?498:380;
    if(library)scene.cameraY=155;
    scene.player.x = room==='basement'?583:room==='cavern'?903:library?801:641;
    scene.player.y = room==='tree'?216:library?371:225;
    if(library)scene.burst={x:818,y:355,kind:'kick',age:5};
    if(room==='basement')scene.star = { x: 614, y: 206, vx: 8, life: 13 };
    if(city){
      scene.camera=780;scene.player.x=1079;scene.player.y=240;
      Object.assign(scene.guardian,{phase:'charge',strike:'beam',timer:24});
    }
    if(tower){
      scene.camera=826;scene.cameraY=43;
      scene.player.x=1106;scene.player.y=272;
      scene.tick=241;
    }
    if(temple){
      scene.camera=692;scene.cameraY=149;
      Object.assign(scene.player,{x:994,y:362,swimming:true,grounded:false,air:168});
      Object.assign(scene.guardian,{x:1223,y:435,face:-1,phase:'charge',timer:19});
    }
    if(vault){
      scene.camera=636;scene.cameraY=141;
      Object.assign(scene.player,{x:824,y:438,swimming:true,grounded:false});
      Object.assign(scene.bell,{mode:'charge',timer:27});
    }
    if(furnace){
      scene.camera=448;scene.cameraY=40;
      Object.assign(scene.player,{x:677,y:257});
    }else if(kiln){
      scene.camera=357;scene.cameraY=60;scene.tick=98;
      Object.assign(scene.player,{x:561,y:295});
      Object.assign(scene.guardian,{phase:'charge',timer:12});
    }
    if(warden){
      scene.camera=615;scene.cameraY=59;
      Object.assign(scene.player,{x:808,y:298});
      Object.assign(scene.warden,{hp:4,phase:2,mode:'heat',wave:'catwalk',timer:19,age:106,valves:1,heat:100});
    }
    if(frost){
      scene.camera=338;scene.cameraY=99;
      Object.assign(scene.player,{x:591,y:349});
    }
    if(ridge){
      scene.camera=516;scene.cameraY=68;
      Object.assign(scene.player,{x:795,y:208});
    }
    if(observatory){
      scene.camera=407;scene.cameraY=44;
      scene.starTide=1;
      Object.assign(scene.player,{x:497,y:276,grounded:false});
    }
    if(galleryRoom){
      scene.camera=864;scene.cameraY=40;
      Object.assign(scene.player,{x:1132,y:84,gravity:-1,grounded:true,attack:19});
      Object.assign(scene.guardian,{phase:'charge',timer:19});
    }
    if(castle){
      scene.camera=540;scene.cameraY=98;
      Object.assign(scene.player,{x:932,y:230});
    }
    if(twin){
      scene.camera=605;scene.cameraY=83;
      Object.assign(scene.player,{x:887,y:380});
      Object.assign(scene.gateWarden,{phase:2,hp:4,wave:'catwalk',mode:'charge',timer:18});
    }
    if(end){
      scene.camera=457;scene.cameraY=108;
      Object.assign(scene.player,{x:728,y:255});
    }
    if(scene.prism)Object.assign(scene.prism,{hp:4,phase:2,mode:'charge',wave:'high',timer:24,age:25});
    if(classroom){
      scene.camera=178;scene.cameraY=108;
      Object.assign(scene.player,{x:636,y:392});
      scene.classroomPhase='dusk';
    }
    gallery.draw(scene);
    const renderedMs = Math.round(performance.now() - start);
    try {
      const images = names.map(name => ({ name, data: gallery.captureFrame(name) }));
      images.push({ name: 'final-4x', data: gallery.captureFrame('final', 4) });
      let bossRendered=true;
      if(scene.prism){
        scene.prism=null;
        gallery.draw(scene);
        bossRendered=gallery.captureFrame('final')!==images[0].data;
      }
      if(city||temple){
        scene.guardian=null;
        gallery.draw(scene);
        bossRendered=gallery.captureFrame('final')!==images[0].data;
      }
      if(tower){
        scene.tick=300;
        gallery.draw(scene);
        bossRendered=gallery.captureFrame('final')!==images[0].data;
      }
      if(vault){
        Object.assign(scene.bell,{mode:'charge',timer:27,phase:2,water:241,wave:'surface'});
        scene.player.y=335;
        gallery.draw(scene);
        const high=gallery.captureFrame('final');
        images.push({name:'flooded',data:high});
        bossRendered=high!==images[0].data;
        scene.bell.mode='open';
        gallery.draw(scene);
        const open=gallery.captureFrame('final');
        images.push({name:'exposed-core',data:open});
        bossRendered&&=open!==high;
      }
      if(furnace||kiln){
        if(kiln){
          scene.tick=140;
          gallery.draw(scene);
          const jet=gallery.captureFrame('final');
          images.push({name:'steam',data:jet});
          bossRendered=jet!==images[0].data;
        }
        scene.progress.forgeValves=3;
        gallery.draw(scene);
        const cooled=gallery.captureFrame('final');
        images.push({name:'cooled',data:cooled});
        bossRendered&&=cooled!==images[0].data;
      }
      if(warden){
        Object.assign(scene.warden,{mode:'sweep',age:8,valves:1});
        gallery.draw(scene);
        const sweep=gallery.captureFrame('final');
        images.push({name:'sweep',data:sweep});
        Object.assign(scene.warden,{mode:'open',age:22,valves:3,heat:0});
        gallery.draw(scene);
        const open=gallery.captureFrame('final');
        images.push({name:'exposed-core',data:open});
        bossRendered=sweep!==images[0].data&&open!==sweep;
      }
      if(frost){
        scene.progress.frostStep=true;
        gallery.draw(scene);
        const explored=gallery.captureFrame('final');
        images.push({name:'boots-collected',data:explored});
        bossRendered=explored!==images[0].data;
      }
      if(observatory){
        scene.starTide=2;
        gallery.draw(scene);
        const redirected=gallery.captureFrame('final');
        images.push({name:'redirected-current',data:redirected});
        scene.progress.starChart=true;
        gallery.draw(scene);
        const collected=gallery.captureFrame('final');
        images.push({name:'chart-collected',data:collected});
        bossRendered=redirected!==images[0].data&&collected!==redirected;
      }
      if(galleryRoom){
        scene.player.gravity=1;scene.player.y=380;
        gallery.draw(scene);
        const upright=gallery.captureFrame('final');
        images.push({name:'floor',data:upright});
        scene.progress.hero='ronin';scene.player.gravity=-1;scene.player.y=84;
        scene.guardian.phase='rest';
        gallery.draw(scene);
        const rest=gallery.captureFrame('final');
        images.push({name:'ronin-ceiling',data:rest});
        bossRendered=upright!==images[0].data&&rest!==upright&&rest!==images[0].data;
      }
      if(castle){
        scene.progress.boundaryMirrors=1;
        gallery.draw(scene);
        const west=gallery.captureFrame('final');
        images.push({name:'west',data:west});
        scene.progress.boundaryMark=true;
        gallery.draw(scene);
        const latched=gallery.captureFrame('final');
        images.push({name:'waymark',data:latched});
        bossRendered=west!==images[0].data&&latched!==west;
      }
      if(twin){
        Object.assign(scene.gateWarden,{mode:'reflect',age:14});
        gallery.draw(scene);
        const reflect=gallery.captureFrame('final');
        images.push({name:'reflection',data:reflect});
        Object.assign(scene.gateWarden,{mode:'open',age:25});
        gallery.draw(scene);
        const open=gallery.captureFrame('final');
        images.push({name:'exposed-core',data:open});
        bossRendered=reflect!==images[0].data&&open!==reflect;
      }
      if(end){
        scene.progress.endEcho=true;
        gallery.draw(scene);
        const recorded=gallery.captureFrame('final');
        images.push({name:'echo-recorded',data:recorded});
        bossRendered=recorded!==images[0].data;
      }
      if(classroom){
        scene.classroomPhase='ruin';
        gallery.draw(scene);
        const ruin=gallery.captureFrame('final');
        images.push({name:'ruined-same-camera',data:ruin});
        scene.camera=610;
        gallery.draw(scene);
        const east=gallery.captureFrame('final');
        images.push({name:'ruined-east-bank',data:east});
        scene.progress.classroomMemory=true;
        gallery.draw(scene);
        const restored=gallery.captureFrame('final');
        images.push({name:'restored',data:restored});
        const {wakeBell}=await import(folder+'lastBell.ts');
        scene.camera=900;
        scene.player.x=1260;
        scene.player.y=392;
        scene.lastBell=wakeBell();
        gallery.draw(scene);
        const warning=gallery.captureFrame('final');
        images.push({name:'last-bell',data:warning});
        Object.assign(scene.lastBell,{phase:2,mode:'pulse',target:1250,wave:'ink',hp:4});
        gallery.draw(scene);
        const pulse=gallery.captureFrame('final');
        images.push({name:'last-bell-ink',data:pulse});
        bossRendered=ruin!==images[0].data&&restored!==east&&warning!==pulse;
      }
      return { images, renderedMs, bossRendered };
    } finally {
      gallery.dispose();
    }
  }, { names:views, room });
  const keys = new Set();
  for (const { name, data } of result.images) {
    const png = Buffer.from(data.slice(data.indexOf(',') + 1), 'base64');
    assert.equal(png.toString('ascii', 12, 16), 'IHDR');
    assert.equal(png.readUInt32BE(16), name === 'final-4x' ? 2560 : 640);
    assert.equal(png.readUInt32BE(20), name === 'final-4x' ? 1440 : 360);
    await writeFile(join(output, `${room==='basement'?'undercroft':room}-${name}.png`), png);
    keys.add(data);
  }
  assert(result.bossRendered, 'Enemy, water, or moving machinery must change the rendered frame');
  assert(keys.size >= 7, 'The major G-buffer and lighting views should contain distinct image data');
  console.log(`PASS ${room} · 10 PixelCore views and 4x final. First draw CPU time: ${result.renderedMs} ms (SwiftShader).`);
} finally {
  await browser.close();
}
