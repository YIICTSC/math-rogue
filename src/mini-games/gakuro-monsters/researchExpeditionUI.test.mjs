import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'

const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const load=n=>server.ssrLoadModule('/src/mini-games/gakuro-monsters/'+n)
const bio=await load('biology.ts')
const {default:Expedition}=await load('ResearchExpedition.tsx')
const ja=j=>j,en=(_,e)=>e
function champ(){
 const s=bio.start('aqua')
 for(const id of ['leaf','silk','glint','spore','ripple','reed','mole','geode','spark','coil','spring','cinder','fluff','floe','wisp','veil','scale','fang'])bio.observe(s,id,true)
 Object.assign(s,{dew:true,gates:true,cave:true,circuit:true,thermal:true,ice:true,runes:true,relic:true,region:'dragon',cup:8,
  wins:['member','captain',...['water','mine','city','volcano','snow','stars','dragon'].flatMap(x=>[x+'Member',x+'Captain'])]})
 return bio.migrate(structuredClone(s))
}
const render=(s,t)=>renderToStaticMarkup(React.createElement(Expedition,{s,t,onTravel:()=>assert.fail('no departure while rendering')}))
test('only the champion can open the expedition',()=>{
 assert.equal(render(bio.start('aqua'),ja),'')
 assert.equal(render({...champ(),cup:7},en),'')
})
test('eight explicit destinations, none current; confirmation starts disabled and collapsed',()=>{
 const s=champ(),before=structuredClone(s)
 const html=render(s,ja)
 assert.match(html,/調査遠征/)
 assert.match(html,/aria-expanded="false"/)
 assert.equal((html.match(/<option/g)||[]).length,9)
 assert.doesNotMatch(html,/<option value="dragon"/)
 assert.match(html,/<button[^>]+data-expedition-go=""[^>]+disabled=""[^>]*>出発する/)
 assert.match(html,/キャンセル/)
 assert.doesNotMatch(html,/マクヒラ|ソラオウギ/)
 assert.match(render(s,en),/>Destination</)
 assert.deepEqual(s,before)
})
