import {defineConfig} from 'vite';
import {resolve} from 'node:path';
export default defineConfig(({mode})=>{
 if(mode!=='classroom-closed-stage')throw Error('Classroom assets require the dedicated closed-stage mode');
 return {publicDir:false,base:'./',
  build:{outDir:'build/classroom-closed-stage',rollupOptions:{input:resolve(process.cwd(),'classroom-trial.html')}}};
});
