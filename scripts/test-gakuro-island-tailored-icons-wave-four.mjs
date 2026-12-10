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
export * from './src/mini-games/gakuro-island/islandTailoredIconWaveFour';
export * from './src/mini-games/gakuro-island/islandTailoredLooksWaveFour';
export * from './src/mini-games/gakuro-island/islandTailoredLooksWaveThree';
`,resolveDir:process.cwd()},bundle:true,packages:'external',platform:'node',format:'esm',outfile:bundle});
 const m=await import(pathToFileURL(bundle));
 const ids=m.ISLAND_TAILORED_WAVE_FOUR_IDS;
 const {islandTailoredIconWaveFour:thumbnail}=m;
 assert.equal(ids.length,50);
 const outlines=new Set(), details=new Set(),cardprints=new Set(),previews=new Set();
 globalThis.Path2D=class{constructor(d){this.d=d;}};
 for(const id of ids){
  const data=thumbnail(id);assert(data);
  outlines.add(data.body);details.add(data.detail);cardprints.add([data.body,data.seam,data.detail].join('|'));
  const dom=m.renderLook(id);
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
 assert.equal(outlines.size,10);
 assert.equal(details.size,10);
 assert.equal(cardprints.size,50);assert.equal(previews.size,50);
 const old=new Set();
 for(const id of Object.keys(m.ISLAND_TAILORED_WAVE_THREE)){
  assert.equal(thumbnail(id),undefined);
  const dom=m.renderLook(id);
  assert(!dom.includes('data-tailored-cut=')&&!dom.includes('data-tailored-detail'),id);
  old.add(dom.match(/<path d="([^"]+)"/)[1]);
 }
 assert.equal(old.size,6);
 assert(!m.renderLook('satchel').includes('data-tailored-cut='));
 console.log('PASS 50 color-independent shop/2D silhouettes with 10 cuts, 10 structural details and all six former paths preserved.');
} finally{await rm(dir,{recursive:true,force:true});}
