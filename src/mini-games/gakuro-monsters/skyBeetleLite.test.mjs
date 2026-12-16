import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const dir='/src/mini-games/gakuro-monsters/'
const {default:Lite}=await server.ssrLoadModule(dir+'SkyBeetleLite.tsx')
test('two beetle portraits remain self-contained and visibly different in lite battles',()=>{
 const draw=(id,variant=false)=>renderToStaticMarkup(React.createElement(Lite,{id,variant}))
 const young=draw('starroller'),adult=draw('skybeetle')
 for(const [id,markup] of [['starroller',young],['skybeetle',adult]]){
  assert.ok(markup.includes('data-sky-beetle="'+id+'"'))
  assert.match(markup,/data-moss-ball/)
  assert.doesNotMatch(markup,/<(?:image|animate|script|foreignObject)|\s(?:id|href|src)=|url\(/i)
  assert.notEqual(draw(id,true),markup)
 }
 assert.doesNotMatch(young,/data-star-fan/)
 assert.match(adult,/data-star-fan/)
})
