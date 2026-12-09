import {build} from 'esbuild';
// Separate artifact. The normal server build never includes this entry point.
await build({entryPoints:{'island-visit-trial':'server/islandVisitTrialLauncher.ts','island-visit-trial-issue':'server/islandVisitTrialIssue.ts','island-visit-pilot':'server/islandVisitPilotHost.ts'},outdir:'server/dist',outExtension:{'.js':'.mjs'},bundle:true,platform:'node',format:'esm',target:'node22',packages:'external'});
