import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const dir='./src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import QuarterSurvey from '${dir}/QuarterSurvey';
import {project,unproject,survey} from '${dir}/quarter';
const seen=[20,21,22,29,31,32,38,39,40,41,42,49,51,58,59,60];
const floor={open:new Set([...seen,19,23]),features:{21:'cache',32:'pack',38:'sanctum',59:'vein',60:'stairs',49:'trap'}};
window.test=()=>({
 valid:[-1,0,1,2].every(h=>Array.from({length:81},(_,i)=>project(i,h)).every(({x,y},i)=>unproject(x,y,h)===i)),
 path:survey(floor,seen,[],40).routes.get(58),
 cleared:survey(floor,seen,[49],40).routes.get(58),
 hidden:survey(floor,seen,[],40).cells.includes(0)
});
createRoot(document.querySelector('main')).render(<QuarterSurvey floor={floor} cell={40} seen={seen} cleared={[]} t={v=>v[0]}/>);
`},bundle:true,write:false,define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try {
const p=await browser.newPage({hasTouch:true,isMobile:true});
await p.route('**/*',r=>r.request().url().endsWith('ruins.webp')?r.fulfill({path:'public/sprites/frontier-quarter/ruins.webp',contentType:'image/webp'}):r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width"><main style="max-width:720px;margin:auto"></main>'}));
await p.goto('http://localhost/');
await p.addScriptTag({content:outputFiles[0].text});
const v=await p.evaluate(()=>window.test());
assert(v.valid&&!v.hidden);
assert.deepEqual(v.path,[41,42,51,60,59,58]);
assert.deepEqual(v.cleared,[49,58]);
for(const [width,height] of [[390,844],[844,390],[1200,850]]){
 await p.setViewportSize({width,height});
 const svg=p.getByRole('img',{name:'探索経路'});
 await svg.waitFor();
 await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
 const point=await svg.evaluate(el=>{const p=new DOMPoint(48,216).matrixTransform(el.getScreenCTM());return [p.x,p.y]});
 await p.touchscreen.tap(...point);
 await p.getByText(/1歩/).waitFor({timeout:2500});
 await p.getByRole('button',{name:'拡大'}).tap();
 await p.getByRole('button',{name:'現在地'}).tap();
 await p.getByText(/現在地。/).waitFor();
 if(process.env.SHOTS)await p.waitForTimeout(350);
 if(process.env.SHOTS)await svg.screenshot({path:process.env.SHOTS+'/quarter-'+width+'.png'});
}
console.log('Projection, fog, trap routing, touch selection, zoom/reset passed');
}finally{await browser.close()}
