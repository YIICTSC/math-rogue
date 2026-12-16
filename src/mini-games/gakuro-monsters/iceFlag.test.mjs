import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const dir='/src/mini-games/gakuro-monsters/'
const bio=await server.ssrLoadModule(dir+'biology.ts')
const {quest}=await server.ssrLoadModule(dir+'Survey.tsx')
const {default:IceCave}=await server.ssrLoadModule(dir+'IceCave.tsx')
const ja=j=>j,en=(_,e)=>e
const draw=(s,t)=>renderToStaticMarkup(React.createElement(IceCave,{s,t,submit:()=>assert.fail('read only')}))

test('Shirogane: the bridge alone is not clearance; reach the flag before the member duel',()=>{
 // Synthetic entry at the cave; from here the real slide and completion rules apply.
 const s=bio.start('ember')
 s.observed.push('silk','leaf','glint','spore','ripple','reed','geode','mole','spark','coil','spring','cinder','fluff','floe')
 s.seen.push(...s.observed)
 s.wins.push('member','captain','waterMember','waterCaptain','mineMember','mineCaptain','cityMember','cityCaptain','volcanoMember','volcanoCaptain')
 Object.assign(s,{dew:true,gates:true,cave:true,circuit:true,thermal:true,region:'snow',x:bio.icePoint[0],y:bio.icePoint[1]})
 assert.equal(bio.valid(s),true)
 assert.match(quest(s,ja),/橋.*旗/)
 assert.match(quest(s,en),/bridge.*flag/i)
 assert.match(draw(s,ja),/奥の旗/)
 assert.match(draw(s,en),/reach the flag/i)
 const before=structuredClone(s)
 const route=[...'UURFRULUR']
 let h=bio.newSlide()
 for(const [index,key] of route.entries()){
  const next=bio.slide(h,key)
  assert.notEqual(next,h)
  h=next
  if(key==='F')assert.deepEqual(h,{at:bio.bridgeCell-1,frozen:true})
  if(index<route.length-1){
   assert.equal(bio.finishSlide(s,route.slice(0,index+1)),false)
   assert.equal(bio.canDuel(s,'snowMember'),false)
   assert.deepEqual(s,before)
  }
 }
 assert.deepEqual(h,{at:bio.iceGoal,frozen:true})
 assert.equal(bio.finishSlide(s,route),true)
 assert.equal(bio.canDuel(s,'snowMember'),true)
 assert.equal(bio.canDuel(s,'snowCaptain'),false)
 assert.deepEqual(s,{...before,ice:true})
 assert.equal(bio.valid(s),true)
 assert.match(quest(s,ja),/白銀部員/)
 assert.match(draw(s,ja),/旗に到着/)
 assert.match(draw(s,en),/reached the flag/i)
})
