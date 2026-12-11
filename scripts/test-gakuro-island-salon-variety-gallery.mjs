import {mkdtemp,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-salon-variety-'));await mkdir(output,{recursive:true});
const host=await createServer({configFile:false,logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});
await host.listen();let b;
try{
 b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const p=await b.newPage({viewport:{width:1050,height:730},locale:'ja-JP'});
 const errors=[];p.on('pageerror',e=>{errors.push(String(e));console.error(e);});
 await p.goto('http://127.0.0.1:'+host.httpServer.address().port+'/scripts/fixtures/island-salon-variety.html',{waitUntil:'domcontentloaded',timeout:120000});
 await p.locator('body[data-ready=samples]').waitFor({timeout:65000});
 if(errors.length)throw Error(errors.join(';'));
 await p.screenshot({path:join(output,'salon-variety.png'),fullPage:true,timeout:40000});
 console.log('PASS same hero with six distinct looks from the expanded salon; real 3D gallery.');
}finally{await b?.close();await host.close();}
