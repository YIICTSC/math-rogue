import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const {LabIntroduction}=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/LabIntroduction.tsx')
const h=React.createElement
test('opening lab puts the single next action first and renders no unavailable optional area',()=>{
 const text=renderToStaticMarkup(h(LabIntroduction,{t:ja=>ja,objective:'イトマユを観察',action:h('button',null,'校庭へ'),children:false}))
 assert.ok(text.indexOf('次にやること')<text.indexOf('校庭へ'))
 assert.ok(!text.includes('<details data-story-research'))
 assert.equal((text.match(/<button/g)||[]).length,1)
})
test('report goes ahead of essentials and advanced options start folded',()=>{
 const text=renderToStaticMarkup(h(LabIntroduction,{t:(_ja,en)=>en,objective:'Report in lab',report:h('p',null,'Dew report'),essentials:h('p',null,'Handbook'),children:h('button',null,'Advanced study')}))
 assert.ok(text.indexOf('Next step')<text.indexOf('Dew report'))
 assert.ok(text.indexOf('Dew report')<text.indexOf('Handbook'))
 assert.ok(text.indexOf('Handbook')<text.indexOf('Advanced study'))
 assert.match(text,/<details data-story-research="">/)
})
