import {chromium} from 'playwright';
import {createServer} from 'vite';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const look=new URLSearchParams(process.env.ISLAND_GARMENT_SCREENSHOT_LOOK?{look:process.env.ISLAND_GARMENT_SCREENSHOT_LOOK}:{}).toString();
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-garment-'));
await mkdir(output,{recursive:true});
const s=await createServer({configFile:false,logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});
await s.listen();let b;
let verifiedCount;
try{
 b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 for(const id of ['magic-minato','high-school-warrior']){
 const p=await b.newPage({viewport:{width:1000,height:589},locale:'ja-JP'});
 p.on('pageerror',e=>console.error(e));p.on('response',r=>{if(/\.glb/.test(r.url()))console.log(r.status(),r.url());});
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/fixtures/island-garment-proof.html?id='+id+(look?'&'+look:''),{waitUntil:'domcontentloaded',timeout:75000});
 await p.locator('body[data-ready=model][data-walk=pass]').waitFor({timeout:75000});
 const count=Number(await p.locator('body').getAttribute('data-garment-count'));
 if(!Number.isInteger(count)||count<489||(verifiedCount!==undefined&&count!==verifiedCount))throw Error(`Catalogue count mismatch for ${id}: ${count}`);
 verifiedCount=count;
 await p.screenshot({path:join(output,'before-after-'+id+'.png'),timeout:30000});await p.close();
 }
 if(process.env.ISLAND_GARMENT_ROSTER==='1'){
  const p=await b.newPage({viewport:{width:1000,height:589}});p.on('pageerror',e=>console.error(e));
  await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/fixtures/island-garment-proof.html?roster=1',{waitUntil:'domcontentloaded',timeout:75000});
  await p.locator('body[data-roster="26"]').waitFor({timeout:100000});
  console.log(`PASS all 26 selectable shipped protagonists × ${verifiedCount} complete garment replacements.`);
  await p.close();
 }
 console.log(`PASS 2 shipped protagonists, all ${verifiedCount} garments, repeat toggle/restore, same skeleton, hidden authored uniform and walking`);
}finally{await b?.close();await s.close();}
