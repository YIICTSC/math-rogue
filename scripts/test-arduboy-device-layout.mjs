import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';

const simCss=await readFile(new URL('../src/mini-games/arduboy/arduboySimulator.css',import.meta.url),'utf8');
const caseCss=await readFile(new URL('../src/mini-games/arduboy/arduboyDevice.css',import.meta.url),'utf8');
const keys='<div class="arduboy-controls-row"><div class="arduboy-dpad">'+
 ['▲','◀','▼','▶'].map(x=>'<button class="arduboy-control">'+x+'</button>').join('')+
 '</div><div class="arduboy-ab"><button class="arduboy-control">B</button><button class="arduboy-control">A</button></div></div>';
function fixture(touch,device){
 const screen='<div class="arduboy-display"><iframe title="Fixture display" srcdoc="<style>body{margin:0;background:#0b2228;color:#a5efc5;text-align:center;font:800 16px monospace;padding-top:24px}p{margin:0}</style><p>▲ GAME DISPLAY ▲</p>"></iframe></div>';
 const play=screen+(touch?'':keys);
 return '<style>*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%}'+simCss+(device?caseCss:'')+'</style>'+
 '<main class="arduboy-app"'+(touch?' data-arduboy-touch="true"':'')+'><header class="arduboy-header"><button>← Mini-games</button><div><p>DEBUG / 8-BIT LAB</p><h1>Arduboy Simulator</h1></div></header>'+
 '<div class="arduboy-columns"><aside class="arduboy-library"><div class="arduboy-panel-head"><h2>Catalog</h2></div><input class="arduboy-search" aria-label="Search" value="Hopper"><ol class="arduboy-list"><li><button class="arduboy-game">Hopper</button></li><li><button class="arduboy-game">Lasers</button></li></ol></aside>'+
 '<section class="arduboy-player'+(device?' arduboy-device':'')+'"><div class="arduboy-panel-head"><h2>Hopper</h2></div><div class="arduboy-actions"><button>Play</button><button>Save .bin</button><button>Open files</button></div>'+
 (device?'<div class="arduboy-console">'+play+'</div>':play)+'<p class="arduboy-hint">Game action selected.</p><div class="arduboy-footer"><span>Connected</span><button>Reset</button></div></section></div></main>';
}
const out=process.env.QA_OUTPUT;
if(out)await mkdir(out,{recursive:true});
const cases=[[1280,800,false],[568,320,false],[320,568,false],[390,844,true],[568,320,true],[320,568,true]];
const browser=await chromium.launch({headless:true});
try{
 for(const [width,height,hasTouch] of cases){
  const page=await browser.newPage({viewport:{width,height},hasTouch});
  try{
   await page.setContent(fixture(hasTouch,false));
   const iframe=page.locator('iframe');
   const first=await iframe.boundingBox();
   await page.setContent(fixture(hasTouch,true));
   const deck=page.locator('.arduboy-console');
   const board=await deck.boundingBox(), display=await page.locator('.arduboy-display').boundingBox();
   assert.ok(board.width<=width&&board.height<height, 'The complete cabinet fits inside the viewport dimensions');
   assert.ok(await page.locator('main').evaluate(el=>el.scrollWidth<=el.clientWidth),'No horizontal overflow');
   assert.ok(Math.abs(display.width/display.height-(hasTouch?1:2))<.04,'Preserve display aspect ratio');
   if(hasTouch){
    await iframe.scrollIntoViewIfNeeded();
    const next=await iframe.boundingBox();
    assert.deepEqual([first.width,first.height],[next.width,next.height], 'The native touch iframe must not resize');
    assert.equal(await deck.locator('button.arduboy-control').count(),0, 'No duplicate touch controls');
    for(const u of [.25,.72]){
     const x=next.x+next.width*u,y=next.y+next.height*.75;
     assert.ok(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.tagName==='IFRAME',[x,y]),'Pointer reaches the native touch iframe, not a casing overlay');
    }
   }else{
    const controls=await deck.locator('.arduboy-control').all();
    assert.equal(controls.length,6);
    for(const control of controls){
     await control.scrollIntoViewIfNeeded();
     const key=await control.boundingBox();
     assert.ok(key.width>=44&&key.height>=44,'Keep 44px keyboard/pointer buttons');
     assert.ok(await control.evaluate(el=>{const b=el.getBoundingClientRect();return document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)===el;}),'No overlay or sibling blocks a button');
    }
   }
   console.log('PASS',width,height,hasTouch?'touch':'desktop', 'cabinet',Math.round(board.width),Math.round(board.height), 'display',Math.round(display.width),Math.round(display.height));
   if(out&&(width===1280||hasTouch&&width===390))await deck.screenshot({path:join(out,hasTouch?'cabinet-layout-fixture-touch.png':'cabinet-layout-fixture-desktop.png')});
  }finally{await page.close();}
 }
}finally{await browser.close();}
