import {readFile} from 'node:fs/promises';
import {startIslandVisitPreflight} from './island-visit-preflight.mjs';
const env=process.env;
if(env.ISLAND_PREFLIGHT_LOOPBACK!=='1'||!env.ISLAND_PREFLIGHT_TLS_KEY||!env.ISLAND_PREFLIGHT_TLS_CERT||!env.ISLAND_PREFLIGHT_ADMISSION_KEY_FILE)
 throw new Error('Trial is off. Explicit flags and TLS/admission files are required.');
const [key,cert,admissionKey]=await Promise.all([readFile(env.ISLAND_PREFLIGHT_TLS_KEY),readFile(env.ISLAND_PREFLIGHT_TLS_CERT),readFile(env.ISLAND_PREFLIGHT_ADMISSION_KEY_FILE,'utf8')]);
const rig=await startIslandVisitPreflight({enabled:true,key,cert,admissionKey:admissionKey.trim(),port:Number(env.ISLAND_PREFLIGHT_PORT??0)});
console.log(rig.url);
process.once('SIGINT',()=>rig.close());
process.once('SIGTERM',()=>rig.close());
