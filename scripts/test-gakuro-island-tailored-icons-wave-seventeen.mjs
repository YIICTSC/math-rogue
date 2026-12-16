import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';

const dir=await mkdtemp(join(process.cwd(),'.island-tailored-icon-qa-'));
try{
 const bundle=join(dir,'proof.mjs');
 await build({stdin:{contents:`
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {IslandCraftLookIcon,drawIslandCraftLook} from './src/mini-games/gakuro-island/IslandCraftLookIcon';
export const renderLook=id=>renderToStaticMarkup(createElement(IslandCraftLookIcon,{id}));
export {drawIslandCraftLook};
export * from './src/mini-games/gakuro-island/islandTailoredIconWaveSeventeen';
export * from './src/mini-games/gakuro-island/islandTailoredLooksWaveSeventeen';
`,resolveDir:process.cwd()},bundle:true,jsx:'automatic',packages:'external',platform:'node',format:'esm',outfile:bundle});
 const m=await import(pathToFileURL(bundle));
 const waves=[[m.ISLAND_TAILORED_WAVE_SEVENTEEN_IDS,m.islandTailoredIconWaveSeventeen,20,5,4,'17']];
 for(const [ids,thumbnail,total,cuts,features,wave] of waves){
 assert.equal(ids.length,total);
 const outlines=new Set(), details=new Set(),cardprints=new Set(),previews=new Set();
 globalThis.Path2D=class{constructor(d){this.d=d;}};
 for(const id of ids){
  const data=thumbnail(id);assert(data);
  outlines.add(data.body);details.add(data.detail);cardprints.add([data.body,data.seam,data.detail].join('|'));
  const dom=m.renderLook(id);
  assert(dom.includes(`data-tailored-wave="${wave}"`),id);
  assert(dom.includes(`data-tailored-cut="${data.cut}"`)&&dom.includes(`data-tailored-feature="${data.feature}"`),id);
  assert(dom.includes(`d="${data.body}"`)&&dom.includes(`d="${data.detail}"`),id);
  assert(dom.includes('aria-hidden="true"')&&dom.includes('viewBox="0 0 50 50"'),id);
  const calls=[];
  const canvas={save:()=>calls.push('save'),restore:()=>calls.push('restore'),translate:()=>{},scale:()=>{},
   fill(p){calls.push(p.d);assert.equal(this.fillStyle,data.tone);},
   stroke(p){calls.push(p.d);assert([data.lining,data.trim].includes(this.strokeStyle));}};
  assert(m.drawIslandCraftLook(canvas,id,25,12,32),id);
  assert.deepEqual(calls,['save',data.body,data.seam,data.detail,'restore'],id);
  previews.add(calls.join('|'));
 }
 assert.equal(outlines.size,cuts);
 assert.equal(details.size,features);
 assert.equal(cardprints.size,total);assert.equal(previews.size,total);
 }
 for(const id of ['satchel','festivalHappi','followspotHalfCoatGafferRoll']){
  assert.equal(m.islandTailoredIconWaveSeventeen(id),undefined);
  assert(!m.renderLook(id).includes('data-tailored-wave="17"'));
 }
 console.log('PASS 20 wave 17 shop-card and 2D canvas icons; 5 cuts and 4 modeled details.');
} finally{await rm(dir,{recursive:true,force:true});}
