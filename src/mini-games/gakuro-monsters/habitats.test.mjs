import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const path='/src/mini-games/gakuro-monsters/'
const {default:Signal,habitatAppearance}=await server.ssrLoadModule(path+'HabitatSignal.tsx')
const {habitatSites}=await server.ssrLoadModule(path+'habitats.ts')
test('eighteen different silhouettes stay visible across times, with localized labels and optional discovery status',()=>{
 const shapes=new Set()
 for(const region of ['school','forest','water','mine','city','volcano','snow','stars','dragon']){
  for(const site of habitatSites(region)){
   const times=['dawn','day','dusk','night']
   assert.equal(times.filter(time=>habitatAppearance(site.kind,time).highlight).length,1)
   for(const time of times){
    const html=renderToStaticMarkup(React.createElement(Signal,{site,time,observed:true}))
    assert.match(html,/記録済み/)
    assert.match(html,/<svg[^>]*aria-hidden="true"/)
    assert.ok(html.includes('data-highlight="'+(time===habitatAppearance(site.kind,time).peak)+'"'))
    shapes.add(html.match(/<svg.*?<\/svg>/)[0])
   }
   assert.match(renderToStaticMarkup(React.createElement(Signal,{site,time:'day',observed:true,english:true})),/Recorded/)
  }
 }
 assert.equal(shapes.size,18)
})
