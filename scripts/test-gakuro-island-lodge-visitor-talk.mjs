import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[file]}=await build({stdin:{contents:"export * from './src/mini-games/gakuro-island/islandLodgeVisitorTalk'",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {islandVisitorTalkTarget:target,ISLAND_VISITOR_CHATS}=await import('data:text/javascript;base64,'+Buffer.from(file.text).toString('base64'));
const keys=['haru','komore','minamo'];
for(const id of keys){
 const pose={id,position:{x:4,z:2},heading:0,moving:true},s={pose,key:'verified-route',shownAt:100};
 const close={x:4,z:3};
 assert.equal(target(s,close,s.key,110,false),id);
 assert.equal(target(s,close,s.key,260,false),id);
 assert.equal(target(s,close,s.key,261,false),null,'stale renderer sample');
 assert.equal(target(s,close,'new-route',110,false),null);
 assert.equal(target(s,close,s.key,90,false),null);
 assert.equal(target(s,close,s.key,110,true),null,'contextual priority');
 assert.equal(target(s,{x:4,z:3.6},s.key,110,false),null,'visitor walked away');
 assert.equal(target(s,{x:5,z:3},s.key,110,false),null,'diagonal cells cannot show a talk prompt');
 assert.equal(target(s,{x:4.25,z:3},s.key,110,false),id,'analog neighboring movement can still approach');
 assert.equal(target(s,{x:Infinity,z:0},s.key,110,false),null);
 assert.equal(target(s,null,s.key,110,false),null);
 assert.equal(target(null,close,s.key,110,false),null,'not actually presented');
 assert(ISLAND_VISITOR_CHATS[id].every(text=>text.trim().length>10));
}
console.log('Visitor conversation target: 3 guests, rendered-only/stale/priority and all localized lines passed');
