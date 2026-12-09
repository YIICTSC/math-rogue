import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {resolve} from 'node:path';

export default defineConfig(({mode})=>{
 const raw=process.env.VITE_ISLAND_VISIT_TRIAL_ORIGIN||process.env.RENDER_EXTERNAL_URL;
 if(mode!=='island-closed-trial'||process.env.VITE_ISLAND_VISIT_TRIAL!=='1'||!raw)throw Error('The isolated Island social trial requires explicit opt-in and its exact HTTPS origin.');
 const u=new URL(raw);
 if(u.protocol!=='https:'||u.origin!==raw)throw Error('Specify one exact HTTPS trial origin.');
 return {plugins:[react(),{name:'island-social-pilot-origin',generateBundle(){this.emitFile({type:'asset',fileName:'trial-build.json',source:JSON.stringify({origin:raw,kind:'island-social-pilot'})});}}],publicDir:false,base:'./',define:{'import.meta.env.VITE_ISLAND_VISIT_TRIAL_ORIGIN':JSON.stringify(raw),__APP_ASSET_VERSION__:JSON.stringify('island-social-pilot')},
  build:{outDir:'dist-island-social-trial',emptyOutDir:false,rollupOptions:{input:resolve('island-social-trial.html')}}};
});
