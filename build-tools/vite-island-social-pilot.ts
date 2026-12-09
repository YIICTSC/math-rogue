import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {resolve} from 'node:path';

export default defineConfig(({mode})=>{
 const raw=process.env.VITE_ISLAND_VISIT_TRIAL_ORIGIN;
 if(mode!=='island-closed-trial'||process.env.VITE_ISLAND_VISIT_TRIAL!=='1'||!raw)throw Error('The isolated Island social trial requires explicit opt-in and its exact HTTPS origin.');
 const u=new URL(raw);
 if(u.protocol!=='https:'||u.origin!==raw)throw Error('Specify one exact HTTPS trial origin.');
 return {plugins:[react()],publicDir:false,base:'./',define:{__APP_ASSET_VERSION__:JSON.stringify('island-social-pilot')},
  build:{outDir:'dist-island-social-trial',emptyOutDir:false,rollupOptions:{input:resolve('island-social-trial.html')}}};
});
