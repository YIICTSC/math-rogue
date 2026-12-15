import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createElement as h} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'

const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const {default:SkyTrace,Trail,tracks}=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/SkyTrace.tsx')
const bio=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')
const t=ja=>ja

test('equal rolls on a common grid, with different headings',()=>{
 for(const sky of ['band','masked']){
  const path=tracks(sky)
  assert.equal(path.length,9)
  assert.deepEqual(path[0],[17,59])
  path.slice(1).forEach(([x,y],i)=>{
   assert.equal(Math.hypot(x-path[i][0],y-path[i][1]),20)
   assert.ok(x>=8&&x<=192&&y>=27&&y<=94)
  })
  assert.equal(new Set(path.map(p=>p[1])).size===1,sky==='band')
  const render=visible=>renderToStaticMarkup(h(Trail,{sky,visible,t}))
  assert.doesNotMatch(render(false),/polyline|まっすぐ進んだ|何度も曲がった/)
  assert.match(render(true),sky==='band'?/まっすぐ進んだ/:/何度も曲がった/)
  assert.doesNotMatch(render(true),/<animate|ホシコロ|テンキュウコガネ/)
 }
})
test('optional ruins entry: not in journal or before runes; no names before discovery',()=>{
 const s=bio.start('leaf')
 const draw=()=>renderToStaticMarkup(h(SkyTrace,{s,t,save:assert.fail,fight:assert.fail}))
 assert.equal(draw(),'')
 Object.assign(s,{region:'stars',wins:['snowCaptain'],observed:['wisp','veil'],x:7,y:4})
 assert.equal(draw(),'')
 s.runes=true
 assert.match(draw(),/星空の道しるべ/)
 assert.doesNotMatch(draw(),/ホシコロ|テンキュウコガネ|data-sky-fight/)
 s.x=1
 assert.equal(draw(),'')
})
