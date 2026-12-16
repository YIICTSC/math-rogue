import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[js]}=await build({entryPoints:['src/mini-games/gakuro-island/islandStudioPortraitData.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(js.text).toString('base64'));
assert(m.isStudioPortraitData('data:image/png;base64,iVBORw0KGgoAAA=='));
assert(!m.isStudioPortraitData('https://example.com/image.png'));
assert(!m.isStudioPortraitData('data:image/svg+xml;base64,iVBORw0KGgoAAA=='));
assert(!m.isStudioPortraitData('data:image/png;base64,iVBORw0KGgo'+('A'.repeat(700000))));
console.log('PASS bounded inline hero PNG; reject external, SVG and oversized capture references.');
