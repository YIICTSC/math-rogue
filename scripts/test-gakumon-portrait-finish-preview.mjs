import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {createServer} from 'vite'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {chromium} from 'playwright'
const dir='tmp/gakumon-portrait-finish'
await mkdir(dir,{recursive:true})
const vite=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
const bio=await vite.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')
const {expansionTraits}=await vite.ssrLoadModule('/src/mini-games/gakuro-monsters/expansionSpecies.ts')
const {default:Badge}=await vite.ssrLoadModule('/src/mini-games/gakuro-monsters/ExpansionBadge.tsx')
const {default:Old}=await vite.ssrLoadModule('/src/mini-games/gakuro-monsters/__qaOldLateExpansionIllustration.tsx')
const render=(Comp,id,variant=false)=>renderToStaticMarkup(React.createElement(Comp,{id,traits:expansionTraits(id),variant}))
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const rest=bio.ids[204];assert.equal(rest,'ex-thunderspine-3')
assert.equal(render(Badge,rest),render(Old,rest))
assert.equal(render(Badge,rest,true),render(Old,rest,true))
const forms=bio.ids.slice(154,204)
assert.equal(forms.length,50)
assert.equal(forms[0],'ex-cindergoat-1')
assert.equal(forms.at(-1),'ex-thunderspine-2')
const shape=new Set(),rows=[]
const template=(id,number)=>'<article><div class="art">'+renderToStaticMarkup(React.createElement(Badge,{id,traits:expansionTraits(id)}))+'</div><b>#'+number+' '+bio.name(id)+'</b></article>'
assert(!template(bio.ids[153],154).includes('data-expansion-illustration'))
for(const [index,id] of forms.entries()){
 const markup=render(Badge,id)
 assert(markup.includes('<linearGradient'),id);assert.notEqual(markup,render(Old,id),id)
 assert(markup.includes('data-expansion-illustration="authored"'),id)
 const outline=[...markup.matchAll(/<path d="([^"]+)"/g)].map(m=>m[1]).join('|')
 assert(outline.length>25&&!shape.has(outline),id+' missing or duplicate silhouette');shape.add(outline)
 const number=index+155
 rows.push({id,number,markup,cell:template(id,number)})
 await writeFile(dir+'/'+number+'-'+id+'.svg',markup.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="432" height="312" '))
}
assert.equal(new Set(forms.map(id=>expansionTraits(id).family)).size,17)
const fixture=bio.start('ex-cindergoat-1')
assert(bio.valid(fixture))
await vite.close()
const browser=await chromium.launch({args:['--disable-dev-shm-usage']})
const page=await browser.newPage({viewport:{width:980,height:920},deviceScaleFactor:1})
const css='<style>*{box-sizing:border-box}body{margin:0;background:#eef4f5;color:#182b45;font:600 15px sans-serif}main{padding:22px;display:grid;grid-template-columns:repeat(3,1fr);gap:12px}article{height:166px;display:flex;align-items:center;flex-direction:column;justify-content:center;border:1px solid #b5c6cd;border-radius:8px;background:#fff}.art{display:flex;height:131px;width:100%;justify-content:center}.cell{height:312px;width:432px;background:transparent;display:flex;justify-content:center}.cell svg{height:100%!important}</style>'
try{
 for(const [i,row] of rows.entries()){
   await page.setContent(css+'<div class="cell">'+row.markup+'</div>')
   await page.locator('.cell').screenshot({path:dir+'/'+row.number+'-'+row.id+'.png',omitBackground:true})
 }
 const untouched={ids:[rest],svg:hash(render(Badge,rest))}
 const shot=async (html,path)=>{await page.setContent(css+'<div class="cell">'+html+'</div>');return page.locator('.cell').screenshot({path,omitBackground:true})}
 for(const variant of [false,true]){
  const left=await shot(render(Old,rest,variant)),right=await shot(render(Badge,rest,variant))
  assert.equal(hash(left),hash(right));untouched[variant?'variantPNG':'normalPNG']=hash(right)
 }
 await writeFile(dir+'/untouched-205.json',JSON.stringify(untouched,null,2))
 for(const number of [155,157,160,166,169,175,178,181,184,187,190,193,196,199,202,204]){
  const row=rows[number-155]
  await page.setContent(css+'<style>main.compare{grid-template-columns:repeat(2,1fr);width:920px} main.compare article{height:360px}.compare .art{height:300px}</style><main class="compare"><article><div class="art">'+render(Old,row.id)+'</div><b>Before</b></article><article><div class="art">'+row.markup+'</div><b>After</b></article></main>')
  await page.locator('main').screenshot({path:dir+'/before-after-'+number+'.png'})
 }
 for(let i=0;i<3;i++){
   await page.setContent(css+'<main>'+rows.slice(i*18,(i+1)*18).map(r=>r.cell).join('')+'</main>')
   await page.locator('main').screenshot({path:dir+'/sheet-'+(i+1)+'.png'})
 }
 for(const phone of [false,true]){
 const context=await browser.newContext({viewport:phone?{width:390,height:844}:{width:1280,height:800},locale:'ja-JP',serviceWorkers:'block',hasTouch:phone,isMobile:phone})
 await context.addInitScript(save=>{
   localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE')
   localStorage.setItem('pixel_spire_first_adventure_started_v1','true')
   localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学3年生',name:'',schoolYear:2026}))
   localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1')
   localStorage.setItem('learning_rogue.gakuro-monsters.options','2d')
   localStorage.setItem('learning_rogue.gakuro-monsters.v1',save)
 },JSON.stringify(fixture))
 const live=await context.newPage();live.setDefaultTimeout(30000)
 const b=(name,scope=live)=>scope.getByRole('button',{name,exact:typeof name==='string'}).first()
 const errors=[];live.on('pageerror',e=>errors.push(e.message))
 await live.goto('http://127.0.0.1:4197/?adminDebug=1',{waitUntil:'domcontentloaded',timeout:90000})
 await b('ミニゲーム').waitFor({timeout:85000})
 const webNotice=live.getByRole('dialog').filter({has:live.locator('#web-play-limit-title')})
 if(await webNotice.isVisible())await b('わかった！',webNotice).click()
 for(const label of [/^あとで$/,/^あとで決める$/,/^後で$/])if(await b(label).isVisible())await b(label).click()
 await b('ミニゲーム').click()
 await live.locator('[data-mini-game-id=GAKURO_MONSTERS]').click()
 await live.getByRole('heading',{name:'モード選択',exact:true}).waitFor()
 await b('計算',live.locator('.mode-category-list')).click()
 await b(/1(?:ケタ|けた)のたし算/).click()
 if(await b('この条件で開始').isVisible())await b('この条件で開始').click()
 const title=live.locator('[data-gakuro-monsters="title"]')
 await title.waitFor()
 await b('生物図鑑',title).click()
 const dex=live.locator('[data-gakuro-monsters="dex"]')
 await dex.getByRole('searchbox',{name:'名前・番号'}).fill('オキツノ')
 await b(/^#155 オキツノ/,dex).click()
 await dex.locator('[data-expansion-badge="ex-cindergoat-1"][data-expansion-illustration="authored"]').first().waitFor()
 await live.screenshot({path:dir+'/live-guide-155-'+(phone?'mobile':'desktop')+'.png',fullPage:true})
 assert.deepEqual(errors,[])
 await context.close()
 }
 console.log('PASS 50 changed actual portraits + #205 SVG/PNG identical including alternate palette + real debug entry/guide #155 on desktop and mobile')
}finally{await browser.close()}
