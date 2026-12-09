import {defineConfig} from 'vite';
import {copyFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {ISLAND_HEROES} from '../src/mini-games/gakuro-island/islandHeroes';

export default defineConfig(({mode})=>{
 if(mode!=='classroom-closed-stage')throw Error('Classroom assets require the dedicated closed-stage mode');
 return {publicDir:false,base:'./',
  plugins:[{name:'classroom-protagonist-allowlist',async writeBundle(output){
   const folder='models/protagonists';
   const src=resolve('public',folder),dest=resolve(output.dir??'build/classroom-closed-stage',folder);
   await mkdir(dest,{recursive:true});
   // The independent classroom ships only its selectable game models and fallback portraits.
   // In particular, it must not pull in the ordinary game's full public directory.
   await Promise.all(ISLAND_HEROES.flatMap(({id})=>['glb','png'].map(ext=>{
    const name=id+'.'+ext;
    return copyFile(resolve(src,name),resolve(dest,name));
   })));
  }}],
  build:{outDir:'build/classroom-closed-stage',rollupOptions:{input:resolve(process.cwd(),'classroom-trial.html')}}};
});
