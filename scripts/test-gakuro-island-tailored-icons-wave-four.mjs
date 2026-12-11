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
export * from './src/mini-games/gakuro-island/islandTailoredIconWaveFive';
export * from './src/mini-games/gakuro-island/islandTailoredIconWaveSix';
export * from './src/mini-games/gakuro-island/islandTailoredLooksWaveSix';
export * from './src/mini-games/gakuro-island/islandTailoredIconWaveSeven';
export * from './src/mini-games/gakuro-island/islandTailoredLooksWaveSeven';
export * from './src/mini-games/gakuro-island/islandTailoredIconWaveEight';
export * from './src/mini-games/gakuro-island/islandTailoredLooksWaveEight';
export * from './src/mini-games/gakuro-island/islandTailoredIconWaveNine';
export * from './src/mini-games/gakuro-island/islandTailoredLooksWaveNine';
export * from './src/mini-games/gakuro-island/islandTailoredIconWaveTen';
export * from './src/mini-games/gakuro-island/islandTailoredLooksWaveTen';
export * from './src/mini-games/gakuro-island/islandTailoredIconWaveEleven';
export * from './src/mini-games/gakuro-island/islandTailoredLooksWaveEleven';
export * from './src/mini-games/gakuro-island/islandTailoredIconWaveTwelve';
export * from './src/mini-games/gakuro-island/islandTailoredLooksWaveTwelve';
export * from './src/mini-games/gakuro-island/islandTailoredIconWaveThirteen';
export * from './src/mini-games/gakuro-island/islandTailoredLooksWaveThirteen';
export * from './src/mini-games/gakuro-island/islandTailoredLooksWaveFourteen';
export * from './src/mini-games/gakuro-island/islandTailoredIconWaveFourteen';
export * from './src/mini-games/gakuro-island/islandTailoredLooksWaveFive';
export * from './src/mini-games/gakuro-island/islandTailoredLooksWaveFour';
export * from './src/mini-games/gakuro-island/islandTailoredLooksWaveThree';
`,resolveDir:process.cwd()},bundle:true,packages:'external',platform:'node',format:'esm',outfile:bundle});
 const m=await import(pathToFileURL(bundle));
 const waves=[[m.ISLAND_TAILORED_WAVE_FOUR_IDS,m.islandTailoredIconWaveFour,50,10,10,'4'],[m.ISLAND_TAILORED_WAVE_FIVE_IDS,m.islandTailoredIconWaveFive,32,8,4,'5'],[m.ISLAND_TAILORED_WAVE_SIX_IDS,m.islandTailoredIconWaveSix,24,6,4,'6'],[m.ISLAND_TAILORED_WAVE_SEVEN_IDS,m.islandTailoredIconWaveSeven,24,8,3,'7'],[m.ISLAND_TAILORED_WAVE_EIGHT_IDS,m.islandTailoredIconWaveEight,24,6,4,'8'],[m.ISLAND_TAILORED_WAVE_NINE_IDS,m.islandTailoredIconWaveNine,24,6,4,'9'],[m.ISLAND_TAILORED_WAVE_TEN_IDS,m.islandTailoredIconWaveTen,24,6,4,'10'],[m.ISLAND_TAILORED_WAVE_ELEVEN_IDS,m.islandTailoredIconWaveEleven,32,8,4,'11'],[m.ISLAND_TAILORED_WAVE_TWELVE_IDS,m.islandTailoredIconWaveTwelve,32,8,4,'12'],[m.ISLAND_TAILORED_WAVE_THIRTEEN_IDS,m.islandTailoredIconWaveThirteen,32,8,4,'13'],[m.ISLAND_TAILORED_WAVE_FOURTEEN_IDS,m.islandTailoredIconWaveFourteen,32,8,4,'14']];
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
 const old=new Set();
 for(const id of Object.keys(m.ISLAND_TAILORED_WAVE_THREE)){
  assert.equal(m.islandTailoredIconWaveFour(id),undefined);
  assert.equal(m.islandTailoredIconWaveFive(id),undefined);
  assert.equal(m.islandTailoredIconWaveSix(id),undefined);
  assert.equal(m.islandTailoredIconWaveSeven(id),undefined);
  assert.equal(m.islandTailoredIconWaveEight(id),undefined);
  assert.equal(m.islandTailoredIconWaveNine(id),undefined);
  assert.equal(m.islandTailoredIconWaveTen(id),undefined);
  assert.equal(m.islandTailoredIconWaveEleven(id),undefined);
  assert.equal(m.islandTailoredIconWaveTwelve(id),undefined);
  assert.equal(m.islandTailoredIconWaveThirteen(id),undefined);
  assert.equal(m.islandTailoredIconWaveFourteen(id),undefined);
  const dom=m.renderLook(id);
  assert(!dom.includes('data-tailored-cut=')&&!dom.includes('data-tailored-detail'),id);
  old.add(dom.match(/<path d="([^"]+)"/)[1]);
 }
 assert.equal(old.size,6);
 assert(!m.renderLook('satchel').includes('data-tailored-cut='));
 console.log('PASS 330 color-independent shop/2D silhouettes with 82 cuts, 49 structural details and all six former paths preserved.');
} finally{await rm(dir,{recursive:true,force:true});}
