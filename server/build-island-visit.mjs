import { build } from 'esbuild';
await build({entryPoints:['server/islandVisitPublicServer.ts'],outfile:'server/dist/island-visit.mjs',bundle:true,platform:'node',format:'esm',target:'node22',packages:'external',define:{'import.meta.env':'{}'}});
