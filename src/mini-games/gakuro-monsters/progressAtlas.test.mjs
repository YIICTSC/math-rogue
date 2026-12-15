import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const dir='/src/mini-games/gakuro-monsters/'
const bio=await server.ssrLoadModule(dir+'biology.ts')
const {routeProgress,default:Atlas}=await server.ssrLoadModule(dir+'ProgressAtlas.tsx')
const draw=s=>renderToStaticMarkup(React.createElement(Atlas,{s,t:ja=>ja,quest:d=>'goal:'+d.region}))
test('Wakaba certificate alone does not unlock the forest; the lab report is independent',()=>{
 const s=bio.start('ember')
 assert.equal(routeProgress(s).target,0)
 s.wins.push('member','captain')
 assert.equal(routeProgress(s).badges,1)
 assert.equal(routeProgress(s).target,0)
 s.observed.push('silk','leaf')
 assert.match(draw(s),/生物室で報告/)
 s.dew=true
 assert.equal(routeProgress(s).target,1)
 assert.equal(routeProgress(s).step.id,'forest')
 s.observed.push('spore')
 assert.equal(routeProgress(s).rows[1].observed,1)
 assert.equal(routeProgress(s).rows[2].available,false)
 s.observed.push('glint')
 assert.equal(routeProgress(s).target,2)
 assert.equal(routeProgress(s).step.id,'forest')
 assert.match(draw(s),/goal:water/)
})
test('Nine regions, eight certificates, no travel or award on opening, retries and endgame',()=>{
 const s=bio.start('leaf')
 s.dew=true;s.observed.push('silk','leaf','glint','spore')
 assert.deepEqual(routeProgress(s).rows.map(r=>r.captain).filter(Boolean),bio.certificates)
 for(const [i,captain] of bio.certificates.entries()){
  const before=structuredClone(s)
  const {rows,target,badges}=routeProgress(s)
  assert.equal(badges,i)
  assert.equal(rows[target].captain,captain)
  assert.equal(rows[target].available,true)
  assert.equal((draw(s).match(/aria-current="location"/g)||[]).length,1)
  assert.deepEqual(s,before)
  assert.equal(routeProgress(s).target,target)
  s.wins.push(captain)
 }
 assert.equal(routeProgress(s).target,-1)
 assert.equal(routeProgress(s).qualified,true)
 s.cup=3
 assert.match(draw(s),/勝利 3\/8/)
 s.cup=8
 assert.equal(routeProgress(s).champion,true)
 assert.match(draw(s),/全国優勝/)
 assert.doesNotMatch(draw(s),/goal:/)
})
