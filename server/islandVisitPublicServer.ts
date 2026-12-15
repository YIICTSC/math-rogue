import {createServer} from 'node:http';
import {createIslandVisitPublic} from './islandVisitPublic';

const visit=createIslandVisitPublic(process.env.ISLAND_VISIT_PUBLIC,process.env.ISLAND_VISIT_ALLOWED_ORIGINS,process.env.ISLAND_VISIT_COTTAGES_TRIAL);
const server=createServer((req,res)=>{
 if(visit.status(req,res))return;
 const health=req.method==='GET'&&req.url==='/health';
 res.writeHead(health?200:404,{'Content-Type':'application/json','Cache-Control':'no-store'});
 res.end(JSON.stringify(health?{ok:true,service:'learning-rogue-island-visit'}:{error:'not found'}));
});
server.headersTimeout=8_000;
server.requestTimeout=10_000;
server.on('upgrade',(req,socket,head)=>{if(!visit.upgrade(req,socket,head))socket.destroy();});
server.listen(Number(process.env.PORT||10000),'0.0.0.0',()=>console.log('Island visit server ready'));
process.once('SIGTERM',()=>{
 visit.close();server.close(()=>process.exit(0));
 setTimeout(()=>process.exit(0),5_000).unref();
});

