import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createElement as h} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'

const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const {default:GlideStudy,GlideFrame}=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/GlideStudy.tsx')
const bio=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')
const t=ja=>ja

test('two views show the late release, anonymous predictions hide both forefeet',()=>{
 for(const phase of ['glide','land'])for(const view of ['above','side']){
  const render=question=>renderToStaticMarkup(h(GlideFrame,{phase,view,question,t}))
  const shown=render(false),hidden=render(true)
  assert.equal(shown.match(/data-forefoot=/g)?.length,view==='above'?2:1)
  assert.match(shown,phase==='glide'?/ろっ骨/:/木に着く直前/)
  assert.doesNotMatch(hidden,/data-forefoot|膜の前|マクヒラ|ソラオウギ/)
  assert.match(hidden,/別の崖/)
  assert.doesNotMatch(shown+hidden,/<animate|<video|<image/)
 }
})
test('only at solved ruins, no discovery via rendering',()=>{
 const s=bio.start('leaf')
 const draw=()=>renderToStaticMarkup(h(GlideStudy,{s,t,save:assert.fail,fight:assert.fail}))
 assert.equal(draw(),'')
 Object.assign(s,{region:'dragon',wins:['starsCaptain'],observed:['scale','fang'],x:7,y:5})
 assert.equal(draw(),'')
 s.relic=true
 assert.match(draw(),/風をつかむ前あし/)
 assert.doesNotMatch(draw(),/マクヒラ|ソラオウギ|data-glide-fight/)
 s.x=1
 assert.equal(draw(),'')
})
