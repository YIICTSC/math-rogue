import {resolve} from 'node:path';
import {build} from 'esbuild';

const output=resolve(process.argv[2]??'build/island-classroom-trial');
await build({entryPoints:{'classroom-trial':'server/islandClassroomLauncher.ts'},outdir:output,outExtension:{'.js':'.mjs'},bundle:true,
 platform:'node',format:'esm',target:'node20',packages:'external',sourcemap:false,legalComments:'none'});
