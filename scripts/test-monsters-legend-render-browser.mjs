import assert from 'node:assert/strict'
import {mkdir,writeFile,unlink} from 'node:fs/promises'
import {chromium} from 'playwright'

const root=process.env.QA_BASE??'http://127.0.0.1:4197'
const out=process.env.QA_OUTPUT??'tmp/legend-visual'
const fixture='legend-proof.html'
const picks=['dawnkite','tidewhale','rootcolossus','aurorastag','stardragon']
const names=['アケボノヒオウ','ウミナギクジラ','ネノミヤ','ユキノミカヅノ','ホシワタリ']
await mkdir(out,{recursive:true})
await writeFile(fixture,`<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><div id="root"></div>
<style>body{margin:0;background:#132239;color:#f1f6f0;font-family:system-ui}h1{text-align:center;font-size:23px}main{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:10px}section{min-width:0;height:calc(100vh - 116px);max-height:460px;border:1px solid #8394a4;border-radius:18px;overflow:hidden;background:#152c49}h2{margin:0;text-align:center;font:600 15px system-ui;padding:8px}.frame{height:calc(100% - 38px)}</style>
<script type="module">
import React from '/node_modules/.vite/deps/react.js'
</script>
<script type="module" src="/legend-proof.jsx"></script></html>`.replace(/<script type="module">[\s\S]*?<\/script>/,''))
await writeFile('legend-proof.jsx',`
import React from 'react'
import {createRoot} from 'react-dom/client'
import MonstersStage3D from '/src/mini-games/gakuro-monsters/MonstersStage3D.tsx'
const i=Number(new URL(location.href).searchParams.get('id')),picks=${JSON.stringify(picks)},names=${JSON.stringify(names)}
const mode=['volcano','water','forest','snow','stars'][i]
const props={monsterId:'legend-'+picks[i],name:names[i],mode:'dex',[mode]:true}
createRoot(document.getElementById('root')).render(<><h1>{names[i]}</h1><main><section><h2>3D</h2><div className="frame"><MonstersStage3D {...props}/></div></section><section><h2>軽量2D</h2><div className="frame"><MonstersStage3D {...props} lowPower/></div></section></main></>)
`)
let browser
try{
 browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
 const desktop=await browser.newPage({viewport:{width:1100,height:570}})
 const errors=[]
 desktop.on('pageerror',e=>errors.push(e.message))
 for(let i=0;i<picks.length;i++){
  await desktop.goto(root+'/'+fixture+'?id='+i)
  await desktop.locator('[data-stage="3d"] canvas').waitFor({timeout:45_000})
  const badge=desktop.locator('[data-stage="2d"] [data-legend-badge]')
  await badge.waitFor({timeout:10_000})
  assert.equal(await badge.getAttribute('data-legend-badge'),'legend-'+picks[i])
  assert((await badge.locator('polygon').count())>24)
  const pixels=await desktop.locator('[data-stage="3d"] canvas').screenshot()
  assert(pixels.length>4000,'renderer capture is not empty')
  await desktop.screenshot({path:out+'/'+picks[i]+'-3d-2d.png'})
 }
 assert.deepEqual(errors,[])
}finally{
 await browser?.close()
 await Promise.all([unlink(fixture),unlink('legend-proof.jsx')])
}
