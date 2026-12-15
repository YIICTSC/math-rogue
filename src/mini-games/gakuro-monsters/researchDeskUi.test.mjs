import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const folder='/src/mini-games/gakuro-monsters/'
const {start}=await server.ssrLoadModule(folder+'biology.ts')
const {default:Desk}=await server.ssrLoadModule(folder+'ResearchDesk.tsx')
const {researchDesk}=await server.ssrLoadModule(folder+'researchDeskPlan.ts')
function view(s,t){
 const before=structuredClone(s)
 const html=renderToStaticMarkup(React.createElement(Desk,{s,t,onAction:()=>assert.fail('Navigation must be user initiated')}))
 assert.deepEqual(s,before)
 assert.equal(html.match(/data-research-row=/g)?.length,3)
 for(const row of researchDesk(s,t).rows)assert.ok(html.includes('data-research-action="'+row.action+'"'))
 return html
}
test('unpublished and partially published studies never render the symposium',()=>{
 const s=start('ember')
 assert.doesNotMatch(view(s,ja=>ja),/data-research-seminar/)
 s.echo=6
 s.redPen={forest:'signal'}
 assert.match(view(s,(_,en)=>en),/Published 1\/3/)
 assert.doesNotMatch(view(s,ja=>ja),/data-research-card/)
})
test('three verified reports open the symposium but not the conclusion',()=>{
 const s={...start('ember'),echo:6,river:2,lab:{hornet:2},redPen:{forest:'signal',river:'stones',motion:'hover'}}
 for(const t of [ja=>ja,(_,en)=>en]){
  const html=view(s,t)
  assert.match(html,/data-research-seminar/)
  assert.equal(html.match(/data-research-card=/g)?.length,3)
  assert.doesNotMatch(html,/data-research-summary/)
 }
})
