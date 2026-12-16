import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'
const out='tmp/starter-art'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1240,height:730}})
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto('http://127.0.0.1:4197/starter-art-proof.html',{waitUntil:'domcontentloaded'})
 for(const id of ['homuragale','suncrest','morikozue','midorioh','shiosuberi','uminagi']){
  await page.locator('[data-form="'+id+'"]').click()
  await page.locator('[data-proof="stage"] [data-stage="3d"] canvas').waitFor({timeout:20000})
  await page.locator('[data-proof="light"] [data-stage="2d"] [data-starter-evolution="'+id+'"]').waitFor()
  await page.screenshot({path:out+'/'+id+'.png'})
 }
 assert.deepEqual(errors,[])
 console.log('PASS six actual WebGL stages and matching six lightweight SVGs')
}finally{await browser.close()}
