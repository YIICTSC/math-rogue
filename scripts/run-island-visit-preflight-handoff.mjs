import {readFile} from 'node:fs/promises';
import {startIslandVisitPreflightEdge} from './island-visit-preflight-edge.mjs';
const env=process.env;
const inputs=['TLS_KEY','TLS_CERT','ADMISSION_KEY','OPERATOR_KEY','EDGE_KEY'].map(s=>env['ISLAND_PILOT_'+s+'_FILE']);
if(env.ISLAND_PILOT_MOCK_EDGE!=='1'||!env.ISLAND_PILOT_EXPECTED_ORIGIN||!env.ISLAND_PILOT_PORT||!inputs.every(Boolean))
 throw new Error('Pilot stays off unless the isolated mock, files, port and exact expected HTTPS origin are explicitly supplied.');
const [key,cert,admissionKey,operatorKey,edgeKey]=await Promise.all(inputs.map(path=>readFile(path)));
const pilot=await startIslandVisitPreflightEdge({enabled:true,key,cert,admissionKey:admissionKey.toString('utf8').trim(),
 operatorKey:operatorKey.toString('utf8').trim(),edgeKey:edgeKey.toString('utf8').trim(),port:Number(env.ISLAND_PILOT_PORT),expectedOrigin:env.ISLAND_PILOT_EXPECTED_ORIGIN});
console.log('Visitor page:',pilot.url);console.log('Host management page:',pilot.operatorUrl);
process.once('SIGINT',()=>pilot.close());process.once('SIGTERM',()=>pilot.close());
