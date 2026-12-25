import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {runContractChecks} from './fixtures/recommended-contract-checks.mjs';
const server=await createServer({optimizeDeps:{noDiscovery:true},server:{middlewareMode:true},appType:'custom'});
try {
 const load=name=>server.ssrLoadModule('/src/mini-games/card-club/'+name+'.ts');
 const engine=await load('engine'),defs=await load('recommendedContractGames'),model=await load('model');
 const {ClubSession,CARD_CLUB_HEROES}=await load('session');
 await runContractChecks({...engine,...defs,...model,ClubSession,CARD_CLUB_HEROES});
} finally {await server.close();}
