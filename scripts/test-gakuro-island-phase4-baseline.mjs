// Baseline of already implemented systems. Passing this gate does not satisfy
// the remaining facility, terrain editing or review requirements of Phase 4.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const names=['museum','farm','greenhouse','home-dining','home','home-bed','food-expansion','orchard','flower-garden','lodge-move','consultation','bakery','geology','history-gallery','deep-sea-gallery','meal-families','lunch-room','coastal-meals','meals','bank','post-office','cafe','resident-mail','produce-shipping','aquarium','museum-habitats','museum-observation','paths','path-history','path-geometry',
 'bridge-preview','bridge-topology','bridge-save','bridge-history','pond-save','pond-topology','pond-history','channel',
 'outdoor','outdoor-furniture','outdoor-history','highland','highland-ramp','highland-history','checkup','civic-district','shop-layout','engine','library-art'];
let failed=0;
for(const name of names){
  const file=fileURLToPath(new URL(`./test-gakuro-island-${name}.mjs`,import.meta.url));
  const result=spawnSync(process.execPath,[file],{cwd:fileURLToPath(new URL('../',import.meta.url)),stdio:'inherit',timeout:180_000});
  if(result.error||result.status!==0){failed++;console.error('FAIL island Phase 4 baseline:',name,result.error??result.signal??result.status);}
}
console.log(`Island Phase 4 baseline: ${names.length-failed}/${names.length} existing-system suites passed; roadmap completion not inferred.`);
process.exitCode=failed?1:0;
