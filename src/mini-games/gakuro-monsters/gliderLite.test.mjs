import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const dir='/src/mini-games/gakuro-monsters/'
const {default:Lite}=await server.ssrLoadModule(dir+'GliderLite.tsx')
test('two glider portraits remain self-contained and visibly different in lite battles',()=>{
 const draw=(id,variant=false)=>renderToStaticMarkup(React.createElement(Lite,{id,variant}))
 const young=draw('glidlet'),adult=draw('skysail')
 for(const [id,markup] of [['glidlet',young],['skysail',adult]]){
  assert.ok(markup.includes('data-glider-badge="'+id+'"'))
  assert.equal((markup.match(/data-rib-fan/g)||[]).length,2)
  assert.equal((markup.match(/data-glider-leg/g)||[]).length,4)
  assert.doesNotMatch(markup,/<(?:image|animate|script|foreignObject)|\s(?:id|href|src)=|url\(/i)
  assert.notEqual(draw(id,true),markup)
 }
 assert.notEqual(young.replace('glidlet','skysail'),adult)
})
