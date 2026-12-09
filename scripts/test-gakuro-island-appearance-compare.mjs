import {chromium} from 'playwright';
import {createServer} from 'vite';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-appearance-compare-'));await mkdir(output,{recursive:true});
const s=await createServer({configFile:false,logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});
await s.listen();
let b;
try{
 b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const p=await b.newPage({viewport:{width:1000,height:600},locale:'ja-JP'});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e);});p.on('response',r=>{if(/\.glb/.test(r.url()))console.log(r.status(),r.url());});
 for(const mode of process.argv.slice(2).length?process.argv.slice(2):['garment','salon']){
  await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/fixtures/island-appearance-compare.html?mode='+mode,{waitUntil:'domcontentloaded'});
  await p.locator('body[data-ready=model]').waitFor({timeout:65000});
  await p.screenshot({path:join(output,'compare-'+mode+'.png'),timeout:45000});
 }
 if(errors.length)throw Error(errors.join(';'));
 console.log('PASS actual avatar models and shared indoor appearance (wardrobe and salon comparison): '+output);
}finally{await b?.close();await s.close();}
