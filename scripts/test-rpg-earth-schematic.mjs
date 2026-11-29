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
