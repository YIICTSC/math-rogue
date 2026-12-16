import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const dir='/src/mini-games/gakuro-monsters/'
const bio=await server.ssrLoadModule(dir+'biology.ts')
const {default:NextRegion,nextRegion}=await server.ssrLoadModule(dir+'NextRegion.tsx')
const draw=(s,english=false)=>renderToStaticMarkup(React.createElement(NextRegion,{
 s,t:(ja,en)=>english?en:ja,onTravel:()=>assert.fail('render must not travel'),
}))
function iwamine(){
 const s=bio.start('ember')
 s.observed.push('silk','leaf','glint','spore','ripple','reed')
 s.seen.push(...s.observed)
 s.wins.push('member','captain','waterMember','waterCaptain')
 s.dew=true;s.gates=true
 for(const stop of ['forest','water','mine'])bio.travel(s,stop)
 assert.equal(bio.valid(s),true)
 return s
}
const routes=[
 ['mine','geode','mole','cave','city','雷明科学学園へ','To Raimei'],
 ['city','spark','coil','circuit','volcano','紅蓮学園へ','To Guren'],
 ['volcano','spring','cinder','thermal','snow','白銀学園へ','To Shirogane'],
]
test('captain unlocks one adjacent trip without any optional study, even after reload or return',()=>{
 const s=iwamine()
 for(const [here,a,b,puzzle,dest,ja,en] of routes){
  assert.equal(s.region,here)
  assert.equal(draw(s),'')
  s.seen.push(a,b);s.observed.push(a,b);s[puzzle]=true
  s.wins.push(here+'Member')
  assert.equal(bio.valid(s),true)
  assert.equal(draw(s),'')
  assert.equal(nextRegion(s),undefined)
  s.wins.push(here+'Captain')
  assert.equal(bio.valid(s),true)
  const before=structuredClone(s)
  assert.equal(nextRegion(s),dest)
  const html=draw(s)
  assert.equal((html.match(/<button/g)||[]).length,1)
  assert.ok(html.includes('data-next-region="'+dest+'"'))
  assert.ok(html.includes(ja))
  assert.ok(draw(s,true).includes(en))
  assert.deepEqual(s,before)
  const clicks=[]
  const button=NextRegion({s,t:ja=>ja,onTravel:where=>clicks.push(where)})
  button.props.onClick()
  assert.deepEqual(clicks,[dest])
  assert.deepEqual(s,before)
  bio.travel(s,clicks[0])
  assert.deepEqual(s,{...before,region:dest,x:2,y:5})
  assert.equal(bio.valid(JSON.parse(JSON.stringify(s))),true)
 }
 assert.equal(draw(s),'')
 for(const [here,,,,dest] of [...routes].reverse()){
  bio.travel(s,here)
  const again=JSON.parse(JSON.stringify(s))
  assert.equal(bio.valid(again),true)
  assert.equal(nextRegion(again),dest)
  assert.equal((draw(again).match(/<button/g)||[]).length,1)
 }
 bio.travel(s,'water')
 assert.equal(draw(s),'')
 assert.equal(draw(bio.start('leaf')),'')
})
