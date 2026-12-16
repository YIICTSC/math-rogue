import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const {prepareStudy,topics,subjects}=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/studyTopics.ts')
test('All five subjects use playable text-only units without changing their source',async()=>{
 assert.deepEqual(new Set(topics.map(t=>t.subject)),new Set(Object.keys(subjects)))
 assert.deepEqual(new Set(topics.map(t=>t.grade)),new Set([1,2,3,4,5,6]))
 for(const topic of topics){
  const pool=await topic.load(),snapshot=JSON.stringify(pool)
  const deck=prepareStudy(pool)
  assert.ok(deck.length>=4,topic.title[0])
  assert.equal(JSON.stringify(pool),snapshot)
  for(const q of deck){
   assert.equal(new Set(q.options).size,4)
   assert.ok(q.options.includes(q.answer))
   if(topic.title[0]==='物語を読む')assert.ok(q.passage?.trim()&&q.passageTitle)
  }
  assert.equal(prepareStudy(deck).length,deck.length)
 }
})
test('Missing, repeated or unsupported questions never create dead ends',()=>{
 const row={question:'Q',answer:'a',options:['a','b','c','d']}
 assert.deepEqual(prepareStudy(undefined),[])
 assert.deepEqual(prepareStudy([null,{...row,answer:'e'},{...row,options:['a','b','b','d']},...['visual','audioPrompt','speechPrompt'].map(k=>({...row,[k]:{}}))]),[])
 assert.equal(prepareStudy([row,row]).length,1)
 assert.equal(prepareStudy([row,{...row,question:'Next'}],'Q')[0].question,'Next')
})
