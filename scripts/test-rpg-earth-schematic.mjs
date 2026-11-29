import assert from 'node:assert/strict';
import {parseNbt,schematicToBlueprint,javaStructureToBlueprint,bedrockStructureToBlueprint} from '../src/rpg/earthWorld/importers/schematic.mjs';
const s={Version:2,Width:2,Height:1,Length:2,Palette:{'minecraft:air':0,'minecraft:stone':1,'minecraft:command_block':2},BlockData:Uint8Array.of(1,0,2,1)};
const a=schematicToBlueprint(s);assert.equal(a.blueprint.cells.length,2);assert.deepEqual(a.unsupported,['minecraft:command_block']);assert.deepEqual(a.blueprint.cells[1],{x:1,y:0,z:1,block:'stone',rotation:0});
assert.throws(()=>schematicToBlueprint({...s,Width:9}));assert.throws(()=>schematicToBlueprint({...s,BlockData:Uint8Array.of(127)}));assert.throws(()=>schematicToBlueprint({...s,Version:3}));assert.throws(()=>parseNbt(Uint8Array.of(10,0,0,3)));assert.equal(Object.keys(parseNbt(Uint8Array.of(10,0,0,0))).length,0);
assert.deepEqual(schematicToBlueprint({Schematic:{Version:3,Width:2,Height:1,Length:2,Blocks:{Palette:s.Palette,Data:s.BlockData}}}).blueprint,a.blueprint);
console.log('PASS: restricted schematic v2/v3 import');

const java={size:[2,1,2],palette:[{Name:'minecraft:stone'}],blocks:[{pos:[1,0,1],state:0}]};assert.deepEqual(javaStructureToBlueprint(java).blueprint.cells,[{x:1,y:0,z:1,block:'stone',rotation:0}]);assert.throws(()=>javaStructureToBlueprint({...java,blocks:[java.blocks[0],java.blocks[0]]}));const bedrock={format_version:1,size:[2,1,2],structure:{block_indices:[[-1,-1,0,-1],[-1,-1,-1,-1]],palette:{default:{block_palette:[{name:'minecraft:stone'}]}}}};assert.deepEqual(bedrockStructureToBlueprint(bedrock).blueprint.cells,[{x:1,y:0,z:0,block:'stone',rotation:0}]);assert.throws(()=>bedrockStructureToBlueprint({...bedrock,size:[9,1,2]}));assert.equal(parseNbt(Uint8Array.of(10,0,0,3,1,0,97,1,0,0,0,0),true).a,1);
console.log('PASS: Java NBT and Bedrock structure conversion');
