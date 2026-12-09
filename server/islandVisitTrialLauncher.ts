import {isAbsolute} from 'node:path';
import {createIslandVisitStagingService} from './islandVisitDevelopment';
import {readVisitTrialSize} from '../src/mini-games/gakuro-island/islandVisitWire';
import {createIslandGardenDevStore} from './islandGardenDevStore';

async function launch(){
 const {ISLAND_TRIAL_ENABLE:enable,ISLAND_TRIAL_ORIGIN:origin,ISLAND_TRIAL_STORE:dir,ISLAND_TRIAL_SIGNING_KEY:key,ISLAND_TRIAL_PORT:portText,ISLAND_TRIAL_PARTICIPANTS:players}=process.env;
 if(enable!=='1'||!origin||!dir||!isAbsolute(dir)||!key||!/^[A-Za-z0-9_-]{43}$/.test(key))throw Error('Closed trial configuration is incomplete');
 const parsed=new URL(origin);
 if(parsed.origin!==origin||parsed.protocol!=='https:')throw Error('Specify one exact HTTPS trial origin');
 const bytes=Buffer.from(key,'base64url');
 if(bytes.length!==32||bytes.toString('base64url')!==key)throw Error('Invalid trial signing key');
 const port=portText===undefined?4198:Number(portText);
 if(!Number.isInteger(port)||port<1024||port>65535||portText!==undefined&&!/^\d{4,5}$/.test(portText))throw Error('Invalid trial port');
 const maxPlayers=players===undefined?4:readVisitTrialSize(Number(players));
 if(maxPlayers===null||players!==undefined&&String(maxPlayers)!==players)throw Error('Invalid closed trial room size');
 const service=createIslandVisitStagingService(origin,bytes,{gardenStore:createIslandGardenDevStore(dir),maxPlayers});
 const listening=await service.listen(port);
 console.log('Closed Island trial listening on loopback port '+listening);
 let stopping=false;function stop(){
  if(stopping)return;stopping=true;void service.close().catch(()=>{process.exitCode=1;});
 }
 process.on('SIGTERM',stop);process.on('SIGINT',stop);
}
void launch().catch(()=>{
 console.error('Closed Island trial did not start. Check explicit opt-in, HTTPS origin, signing configuration, private store path and loopback port.');
 process.exitCode=1;
});
