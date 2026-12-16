import type {FantasiaSnapshot} from './fantasiaEngine';
import {DISCOVERY_IDS,type FantasiaDiscovery} from './fantasiaDiscoveryIds';
import {canReadWaterDivider,waterDividerWords} from './fantasiaWaterDivider';
import {canReadRuinCourtRelief,ruinCourtWords} from './fantasiaRuinCourt';
import {canReadNorthOverlook,northOverlookCopy} from './fantasiaNorthOverlook';
import {canReadRidgeLookout,ridgeLookoutCopy} from './fantasiaRidgeLookout';
import {canReadRuinInscription,ruinInscriptionCopy} from './fantasiaRuinInscription';

const points={
 inscription:{canRead:canReadRuinInscription,copy:ruinInscriptionCopy},
 lookout:{canRead:canReadRidgeLookout,copy:ridgeLookoutCopy},
 northOverlook:{canRead:canReadNorthOverlook,copy:northOverlookCopy},
 courtRelief:{canRead:canReadRuinCourtRelief,copy:ruinCourtWords},
 waterDivider:{canRead:canReadWaterDivider,copy:waterDividerWords},
} as const;
export function discoveryCopy(id:FantasiaDiscovery){return points[id].copy;}
export function nearbyDiscovery(pose:FantasiaSnapshot|null,allowCourt=false,allowDivider=false):FantasiaDiscovery|null{
 return DISCOVERY_IDS.find(id=>(id!=='courtRelief'||allowCourt)&&(id!=='waterDivider'||allowCourt&&allowDivider)&&points[id].canRead(pose))??null;
}
