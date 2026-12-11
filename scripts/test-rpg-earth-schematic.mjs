import assert from 'node:assert/strict';
import {parseNbt,schematicToBlueprint,javaStructureToBlueprint,bedrockStructureToBlueprint} from '../src/rpg/earthWorld/importers/schematic.mjs';
const s={Version:2,Width:2,Height:1,Length:2,Palette:{'minecraft:air':0,'minecraft:stone':1,'minecraft:command_block':2},BlockData:Uint8Array.of(1,0,2,1)};
const a=schematicToBlueprint(s);assert.equal(a.blueprint.cells.length,2);assert.deepEqual(a.unsupported,['minecraft:command_block']);assert.deepEqual(a.blueprint.cells[1],{x:1,y:0,z:1,block:'stone',rotation:0});
assert.throws(()=>schematicToBlueprint({...s,Width:9}));assert.throws(()=>schematicToBlueprint({...s,BlockData:Uint8Array.of(127)}));assert.throws(()=>schematicToBlueprint({...s,Version:3}));assert.throws(()=>parseNbt(Uint8Array.of(10,0,0,3)));assert.equal(Object.keys(parseNbt(Uint8Array.of(10,0,0,0))).length,0);
assert.deepEqual(schematicToBlueprint({Schematic:{Version:3,Width:2,Height:1,Length:2,Blocks:{Palette:s.Palette,Data:s.BlockData}}}).blueprint,a.blueprint);
console.log('PASS: restricted schematic v2/v3 import');

const java={size:[2,1,2],palette:[{Name:'minecraft:stone'}],blocks:[{pos:[1,0,1],state:0}]};assert.deepEqual(javaStructureToBlueprint(java).blueprint.cells,[{x:1,y:0,z:1,block:'stone',rotation:0}]);assert.throws(()=>javaStructureToBlueprint({...java,blocks:[java.blocks[0],java.blocks[0]]}));const bedrock={format_version:1,size:[2,1,2],structure:{block_indices:[[-1,-1,0,-1],[-1,-1,-1,-1]],palette:{default:{block_palette:[{name:'minecraft:stone'}]}}}};assert.deepEqual(bedrockStructureToBlueprint(bedrock).blueprint.cells,[{x:1,y:0,z:0,block:'stone',rotation:0}]);assert.throws(()=>bedrockStructureToBlueprint({...bedrock,size:[9,1,2]}));assert.equal(parseNbt(Uint8Array.of(10,0,0,3,1,0,97,1,0,0,0,0),true).a,1);
console.log('PASS: Java NBT and Bedrock structure conversion');

import {anvilLocation,sectionToCells} from '../src/rpg/earthWorld/importers/anvil.mjs';
const header=new Uint8Array(4096);header.set([0,0,2,1]);assert.deepEqual(anvilLocation(header,0,0,12288),{offset:8192,bytes:4096});assert.throws(()=>anvilLocation(header,0,0,9000));
const section=sectionToCells({DataVersion:3000,sections:[{Y:0,block_states:{palette:[{Name:'minecraft:stone'}]}}]},0);assert.equal(section.blueprint.cells.length,4096);assert.deepEqual(section.blueprint.cells[4095],{x:15,y:15,z:15,block:'stone',rotation:0});assert.throws(()=>sectionToCells({DataVersion:2000,sections:[]},0));const big={Version:2,Width:16,Height:1,Length:16,Palette:{'minecraft:stone':0},BlockData:new Uint8Array(256)};assert.equal(schematicToBlueprint(big,'big',true).blueprint.cells.length,256);assert.throws(()=>schematicToBlueprint(big));console.log('PASS: bounded MCA section and large schematic');

import {validateAnvilSelection,readAnvilArea} from '../src/rpg/earthWorld/importers/anvil.mjs';
assert.doesNotThrow(()=>validateAnvilSelection(0,0,-4,4,2,4));
assert.throws(()=>validateAnvilSelection(31,0,0,2,1,1));assert.throws(()=>validateAnvilSelection(0,0,0,4,4,4));assert.throws(()=>validateAnvilSelection(0,0,19,1,1,2));
assert.equal(sectionToCells({DataVersion:3000,sections:[]},0,true).nonAir,0);
const largeBedrock={format_version:1,size:[16,1,16],structure:{block_indices:[Array(256).fill(0),Array(256).fill(-1)],palette:{default:{block_palette:[{name:'minecraft:stone'}]}}}};
assert.throws(()=>bedrockStructureToBlueprint(largeBedrock));assert.equal(bedrockStructureToBlueprint(largeBedrock,'large',true).blueprint.cells.length,256);
const largeJava={size:[16,1,16],palette:[{Name:'minecraft:stone'}],blocks:[{pos:[15,0,15],state:0}]};
assert.throws(()=>javaStructureToBlueprint(largeJava));assert.deepEqual(javaStructureToBlueprint(largeJava,'large',true).blueprint.cells[0],{x:15,y:0,z:15,block:'stone',rotation:0});
// Construct a real small uncompressed Anvil region with two chunks and multiple section palettes.
const bytes=(...parts)=>Buffer.concat(parts.map(v=>Buffer.from(v)));
const int=n=>{const b=Buffer.alloc(4);b.writeInt32BE(n);return b;};const str=v=>{const b=Buffer.from(v),h=Buffer.alloc(2);h.writeUInt16BE(b.length);return bytes(h,b);};
const tag=(type,name,value)=>bytes([type],str(name),value);
const compound=(...tags)=>bytes(...tags,[0]);
const sectionNBT=y=>compound(tag(1,'Y',[y]),tag(10,'block_states',compound(tag(9,'palette',bytes([10],int(1),compound(tag(8,'Name',str('minecraft:stone'))))))));
const nbt=bytes([10],str(''),compound(tag(3,'DataVersion',int(3000)),tag(9,'sections',bytes([10],int(2),sectionNBT(0),sectionNBT(1)))));
const region=Buffer.alloc(4*4096);region.set([0,0,2,1,0,0,3,1]);for(const off of [8192,12288]){region.writeUInt32BE(nbt.length+1,off);region[off+4]=3;nbt.copy(region,off+5);}
const multi=await readAnvilArea(new Blob([region]),0,0,0,2,1,2);assert.equal(multi.blueprint.cells.length,16384);assert(multi.blueprint.cells.some(c=>c.x===31&&c.y===31&&c.z===15));assert.equal(multi.nonAir,16384);
await assert.rejects(()=>readAnvilArea(new Blob([region]),0,0,0,3,1,2));
console.log('PASS: multi-chunk Anvil file slices and expanded Java/Bedrock structures');

import {litematicToBlueprint,readSchematic} from '../src/rpg/earthWorld/importers/schematic.mjs';
import {gzipSync} from 'node:zlib';
const packed=(ids,bits)=>{
 const data=Array(Math.ceil(ids.length*bits/64)).fill(0n);
 for(let i=0;i<ids.length;i++){
  const at=i*bits,j=Math.floor(at/64),shift=at%64,value=BigInt(ids[i]);
  data[j]=BigInt.asUintN(64,data[j]|value<<BigInt(shift));
  if(shift+bits>64)data[j+1]|=value>>BigInt(64-shift);
 }
 return data;
};
const palette=['air','stone','bricks','glass','command_block'].map(n=>({Name:'minecraft:'+n}));
const r=(position,size,ids)=>({Position:{x:position[0],y:position[1],z:position[2]},Size:{x:size[0],y:size[1],z:size[2]},BlockStatePalette:palette,BlockStates:packed(ids,3)});
const ids=Array(32).fill(0);ids[0]=1;ids[21]=2;ids[31]=4;
const aRegion=r([7,2,-3],[-8,2,2],ids),bRegion=r([8,2,-3],[1,1,1],[3]);
const lm={Version:6,Regions:{main:aRegion,annex:bRegion}};
const result=litematicToBlueprint(lm,'Campus',true);
assert.equal(result.nonAir,4);assert.deepEqual(result.unsupported,['minecraft:command_block']);
assert.deepEqual(result.blueprint.cells,[{x:0,y:0,z:0,block:'stone',rotation:0},{x:5,y:1,z:0,block:'brick',rotation:0},{x:8,y:0,z:0,block:'glass',rotation:0}]);
assert.throws(()=>litematicToBlueprint(lm));assert.throws(()=>litematicToBlueprint({...lm,Version:99},'x',true));
assert.throws(()=>litematicToBlueprint({...lm,Regions:{...lm.Regions,overlap:r([0,2,-3],[1,1,1],[1])}},'x',true));
assert.throws(()=>litematicToBlueprint({...lm,Regions:{main:{...aRegion,BlockStates:[0n]}}},'x',true));
assert.throws(()=>litematicToBlueprint({...lm,Regions:{main:{...aRegion,BlockStates:packed(Array(32).fill(7),3)}}},'x',true));
assert.throws(()=>litematicToBlueprint({...lm,Regions:{...lm.Regions,remote:r([200,0,0],[1,1,1],[1])}},'x',true));
// Real gzip NBT fixture with signed coordinates and a cross-word palette index.
const triple=(name,obj)=>tag(10,name,compound(...Object.entries(obj).map(([k,v])=>tag(3,k,int(v)))));
const longs=values=>bytes(int(values.length),...values.map(v=>{const b=Buffer.alloc(8);b.writeBigUInt64BE(v);return b;}));
const regionTag=(name,row)=>tag(10,name,compound(triple('Position',row.Position),triple('Size',row.Size),
 tag(9,'BlockStatePalette',bytes([10],int(row.BlockStatePalette.length),...row.BlockStatePalette.map(v=>compound(tag(8,'Name',str(v.Name)))))),
 tag(12,'BlockStates',longs(row.BlockStates))));
const litematicNbt=bytes([10],str(''),compound(tag(3,'Version',int(6)),tag(10,'Regions',compound(regionTag('main',aRegion),regionTag('annex',bRegion)))));
const file=new Blob([gzipSync(litematicNbt)]);Object.defineProperty(file,'name',{value:'Campus.litematic'});
assert.deepEqual(await readSchematic(file,true),result);
console.log('PASS: Litematica signed multi-region positions, cross-word palette, limits and real gzip NBT');

// Expanded selection: sparse or dense real builds beyond the previous 64/18k cap.
const campus={Version:2,Width:128,Height:4,Length:100,Palette:{'minecraft:stone':0},BlockData:new Uint8Array(51200)};
assert.equal(schematicToBlueprint(campus,'Campus',true).blueprint.cells.length,51200);
assert.throws(()=>schematicToBlueprint(campus));
assert.throws(()=>schematicToBlueprint({...campus,Width:129},'Campus',true));
assert.throws(()=>schematicToBlueprint({...campus,Height:5,BlockData:new Uint8Array(64000)},'Campus',true));
assert.doesNotThrow(()=>validateAnvilSelection(0,0,-4,8,8,2,true));
assert.throws(()=>validateAnvilSelection(0,0,-4,8,8,3,true));
assert.throws(()=>validateAnvilSelection(0,0,-4,8,8,2));
assert.equal(litematicToBlueprint({...lm,Regions:{...lm.Regions,remote:r([100,0,0],[1,1,1],[1])}},'Campus',true).blueprint.cells.length,4);
const expandedNBT=bytes([10],str(''),compound(tag(7,'Blob',bytes(int(2*1024*1024),Buffer.alloc(2*1024*1024)))));
assert.throws(()=>parseNbt(expandedNBT));assert.equal(parseNbt(expandedNBT,false,true).Blob.length,2*1024*1024);
console.log('PASS: expanded Atlas import limits and preserved small import restrictions');
