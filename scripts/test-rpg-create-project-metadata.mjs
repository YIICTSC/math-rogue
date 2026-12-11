import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',server:{middlewareMode:true},logLevel:'error'});
try {
 const {parseCreateProjectMetadata:parse}=await server.ssrLoadModule('/src/rpg/createMode2/projectMetadata.ts');
 const example={version:1,title:'  天空アスレチック  ',description:'空のコースを走ろう',thumbnailKey:'sky-race',genre:'race',minPlayers:2,maxPlayers:40,timeLimitSeconds:300};
 const good=parse(example);assert.equal(good?.title,'天空アスレチック');assert.equal(good?.maxPlayers,40);assert(Object.isFrozen(good));
 assert.equal(parse({...example,timeLimitSeconds:null,minPlayers:1}).timeLimitSeconds,null);
 for(const bad of [{version:2},{maxPlayers:41},{maxPlayers:1},{timeLimitSeconds:9},{minPlayers:NaN},{thumbnailKey:'../test'},{thumbnailKey:'https://example.com/a'},{title:' '},{title:'a\u202eb'},{description:'x'.repeat(161)},{genre:'unknown'},{privateSave:{}}])assert.equal(parse({...example,...bad}),null);
 assert.notEqual(parse(example),example);
 console.log('PASS versioned Create 2.0 project metadata, canonical labels, bounded roster and local image identifiers');
} finally { await server.close(); }
