import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const s=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>s.close())
const {createFieldHeading,turnDifference}=await s.ssrLoadModule('/src/mini-games/gakuro-monsters/fieldHeading.ts')
test('new east heading follows smoothly and cannot feed back into a held movement input',()=>{
 const h=createFieldHeading();let yaw=0
 assert.deepEqual(h.input(1,0,yaw),{x:1,y:0})
 for(let i=0;i<34;i++){yaw=h.follow(yaw,1,0,16,i*16);assert.deepEqual(h.input(1,0,yaw),{x:1,y:0})}
 assert.ok(yaw<-1.3&&yaw>-Math.PI/2)
 h.release();assert.ok(h.input(0,-1,yaw).x>.9)
})
test('short reverse, dead zone, stops and manual priority',()=>{
 const h=createFieldHeading()
 for(let i=0;i<19;i++)assert.equal(h.follow(0,0,1,16,i*16),0)
 assert.notEqual(h.follow(0,0,1,32,340),0)
 h.manual(500)
 assert.equal(h.follow(.4,1,0,40,900),.4)
 assert.notEqual(h.follow(.4,1,0,40,1401),.4)
 assert.equal(h.follow(.4,0,0,40,2200),.4)
 assert.equal(h.follow(0,.001,-1,40,2200),0)
 assert.ok(Math.abs(turnDifference(-Math.PI+.1,Math.PI-.1)-.2)<1e-6)
})
