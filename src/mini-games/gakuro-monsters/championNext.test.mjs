import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'

const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const load=n=>server.ssrLoadModule('/src/mini-games/gakuro-monsters/'+n)
const bio=await load('biology.ts')
const {default:Next,towerLabel}=await load('ChampionNext.tsx')
const ja=j=>j,en=(_,e)=>e
function champ(){
 const s=bio.start('aqua')
 for(const id of ['leaf','silk','glint','spore','ripple','reed','mole','geode','spark','coil','spring','cinder','fluff','floe','wisp','veil','scale','fang'])bio.observe(s,id,true)
 Object.assign(s,{dew:true,gates:true,cave:true,circuit:true,thermal:true,ice:true,runes:true,relic:true,region:'dragon',cup:8,
  wins:['member','captain',...['water','mine','city','volcano','snow','stars','dragon'].flatMap(x=>[x+'Member',x+'Captain'])]})
 return bio.migrate(structuredClone(s))
}
function render(s,t=ja,relay){
 const before=structuredClone(s)
 const html=renderToStaticMarkup(React.createElement(Next,{s,t,onTower:()=>assert.fail(),relay}))
 assert.deepEqual(s,before)
 return html
}
test('no champion links without a championship or eligible certificates',()=>{
 const s=champ(),slot=React.createElement('button',null,'relay')
 assert.equal(render({...s,cup:7},ja,slot),'')
 assert.equal(render({...s,wins:[]},en,slot),'')
})
test('first win offers an independent tower and optional relay without invented records',()=>{
 const s=champ()
 assert.equal(towerLabel(s,ja),'研究塔・第一棟 · 挑戦する')
 assert.equal(render(s).match(/<button/g).length,1)
 const html=render(s,en,React.createElement('button',{'data-relay-open':''},'Relay'))
 assert.match(html,/First Research Tower · Start/)
 assert.match(html,/data-champion-tower/)
 assert.match(html,/data-relay-open/)
 assert.equal(html.match(/<button/g).length,2)
})
test('real saved party, current floor independent of record, invalid floors hidden',()=>{
 const s=champ()
 bio.openTower(s,[0],0)
 assert.match(render(s),/続きから 1階/)
 const {run}=s.tower
 run.floor=3;s.tower.best=2
 const saved=bio.migrate(JSON.parse(JSON.stringify(s)))
 assert.match(render(saved,en),/Resume on floor 3 · Best 2\/5/)
 run.floor=4
 assert.equal(render(s),'')
 run.floor=3;run.hp[0]=0
 assert.equal(render(s),'')
 delete s.tower.run;s.tower.best=5
 assert.match(render(s),/再挑戦 · 最高 5\/5/)
 bio.openTower(s,[0],s.tower.revision)
 assert.match(render(bio.migrate(structuredClone(s)),en),/Resume on floor 1 · Best 5\/5/)
})
