import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const game=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')
const {lesson}=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/affinityLesson.ts')
test('all partners, including fungi and light: four unambiguous real battle ratios',()=>{
 const ratios=new Set()
 for(const partner of game.elements)for(let seed=0;seed<128;seed++){
  const tasks=lesson(partner,seed)
  assert.equal(tasks.length,4)
  assert.ok(tasks[1].fixed===partner||tasks[0].answer===partner)
  for(const [i,q] of tasks.entries()){
   assert.equal(q.defend,i%2===1)
   assert.equal(q.choices.length,3)
   assert.equal(new Set(q.choices).size,3)
   assert.ok(q.choices.includes(q.answer))
   for(const choice of q.choices){
    assert.ok(game.elements.includes(choice))
    const actual=q.defend?game.affinity(q.fixed,choice):game.affinity(choice,q.fixed)
    assert.equal(q.ratio(choice),actual)
    ratios.add(actual)
    if(choice!==q.answer)assert.ok(q.defend?actual>q.ratio(q.answer):actual<q.ratio(q.answer))
   }
  }
 }
 assert.deepEqual(ratios,new Set([0,.8,1,1.25]))
})
