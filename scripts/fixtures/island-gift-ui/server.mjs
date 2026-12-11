import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {createIslandGiftLab} from '../island-gift-lab-ledger.mjs';

const [directory,requestedPort='0']=process.argv.slice(2);
assert.equal(process.env.ISLAND_GIFT_BROWSER_ENABLE,'1','Browser gift lab is off unless explicitly enabled');
const keys=[process.env.ISLAND_GIFT_BROWSER_HOST,process.env.ISLAND_GIFT_BROWSER_GUEST];
assert(keys.every(x=>typeof x==='string'&&/^[A-F0-9]{32}$/.test(x))&&keys[0]!==keys[1]);
const port=Number(requestedPort);assert(Number.isInteger(port)&&port>=0&&port<=65535);
const ledger=await createIslandGiftLab({enabled:true,directory,offerTtlMs:120_000});
const assets=new Map();
for(const [file,mime] of [['index.html','text/html; charset=utf-8'],['app.mjs','text/javascript; charset=utf-8'],['style.css','text/css; charset=utf-8']]){
 const bundle=await readFile(new URL(file,import.meta.url));
 assets.set('/gift-lab/'+(file==='index.html'?'':file),{mime,bundle});
}
let lose=process.env.ISLAND_GIFT_BROWSER_LOSE_ONE_ACCEPT==='1',origin;
const server=createServer(async(req,res)=>{
 const put=(status,mime,data)=>{
  res.writeHead(status,{'Content-Type':mime,'Cache-Control':'no-store',
   'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
   'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});
  res.end(data);
 };
 const json=(status,data)=>put(status,'application/json',JSON.stringify(data));
 if(req.socket.remoteAddress!=='127.0.0.1'||req.headers.host!==new URL(origin).host||
    req.headers.origin&&req.headers.origin!==origin){json(403,{status:'not-authorized'});return;}
 const asset=assets.get(req.url);
 if(req.method==='GET'&&asset){put(200,asset.mime,asset.bundle);return;}
 if(!['/gift-lab/state','/gift-lab/command'].includes(req.url)){json(404,{status:'not-found'});return;}
 const index=keys.findIndex(k=>req.headers.authorization==='Bearer '+k);
 if(index<0){json(403,{status:'not-authorized'});return;}
 const actor=index===0?'a':'b';
 try{
  if(req.method==='GET'&&req.url==='/gift-lab/state'){
   json(200,{role:index===0?'host':'guest',...await ledger.view(actor)});return;
  }
  if(req.method!=='POST'||req.url!=='/gift-lab/command'){json(405,{status:'not-allowed'});return;}
  let raw='';
  for await(const b of req){raw+=b.toString();if(raw.length>1024){json(400,{status:'invalid-command'});return;}}
  let c;try{c=JSON.parse(raw);}catch{json(400,{status:'invalid-command'});return;}
  const result=await ledger.apply(actor,c);
  if(lose&&c.type==='accept'&&result.status==='accepted'){
   // Start the response, then interrupt its body. A reset before headers can
   // cause Chromium to transparently retry the first request.
   lose=false;
   res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store','Content-Length':64});
   res.flushHeaders();res.write('{"');
   setTimeout(()=>res.destroy(),60).unref();
   return;
  }
  json(200,result);
 }catch{json(503,{status:'storage-unavailable'});}
});
try{
 await new Promise((ok,no)=>{server.once('error',no);server.listen(port,'127.0.0.1',ok);});
}catch(e){await ledger.close();throw e;}
origin='http://127.0.0.1:'+server.address().port;
console.log(JSON.stringify({origin}));
process.once('SIGTERM',()=>{server.close(async()=>{await ledger.close();process.exitCode=0;});server.closeAllConnections();});
