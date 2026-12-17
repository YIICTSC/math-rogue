import type {PeerOptions} from 'peerjs';

/** Build-time settings for housing/walking only. Never borrow existing games' broker or ICE configuration. */
export function islandVisitSignalOptions(env:Readonly<Record<string,unknown>>):PeerOptions|null{
 if(env.VITE_ISLAND_VISIT_PEER!=='1'||(env.VITE_APP_PLATFORM&&env.VITE_APP_PLATFORM!=='web'))return null;
 const host=env.VITE_ISLAND_VISIT_PEER_HOST;
 const port=env.VITE_ISLAND_VISIT_PEER_PORT??'443';
 const path=env.VITE_ISLAND_VISIT_PEER_PATH??'/';
 if(typeof host!=='string'||host.length>253||!host.includes('.')||
    !host.split('.').every(part=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part))||
    typeof port!=='string'||!/^[1-9][0-9]{0,4}$/.test(port)||Number(port)>65535||
    typeof path!=='string'||path.length>100||!/^\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]*$/i.test(path))return null;
 return {host,port:Number(port),path,secure:true};
}
