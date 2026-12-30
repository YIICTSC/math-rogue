import {createRequire} from 'node:module';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname,basename} from 'node:path';
const req=createRequire(resolve('package.json'));
const {build}=req('esbuild'),dir=resolve('src/mini-games/school-trpg/adventure');
const overlay=process.env.FRONTIER_NPC_VOICE_OVERLAY;
const plugin={name:'frontier-profile-overlay',setup(b){
 b.onResolve({filter:/^\.\/residentVoice$/},a=>{if(overlay&&existsSync(overlay))return {path:resolve(dir,'residentVoice.ts'),namespace:'frontier-profile-overlay'}});
 b.onLoad({filter:/./,namespace:'frontier-profile-overlay'},()=>({contents:readFileSync(overlay,'utf8'),loader:'ts',resolveDir:dir}));
}};
const {outputFiles}=await build({plugins:overlay?[plugin]:[],stdin:{resolveDir:dir,loader:'ts',contents:`
import {INDIVIDUAL_RESIDENT_ART} from './residentIndividualArt';
import {marketGuestAt} from './marketGuests';
import {frontierResidentVoice} from './residentVoice';
const check=(b,m)=>{if(!b)throw Error(m)};
const expected={
 'bellreach-market-guest-0-v1':['mio',.91,1.02,-.18],
 'bellreach-market-guest-1-v1':['yamato',.95,.96,-.14],
 'bellreach-market-guest-2-v1':['mio',.87,.83,-.34],
 'grove-market-guest-0-v1':['yamato',1.09,1.08,.15],
 'grove-market-guest-1-v1':['mio',1.19,1.12,.26],
 'grove-market-guest-2-v1':['yamato',.83,.90,-.43],
 'alpine-market-guest-0-v1':['mio',.88,.88,-.29],
 'alpine-market-guest-1-v1':['yamato',.84,.85,-.49],
 'alpine-market-guest-2-v1':['yamato',.97,.93,-.10],
 'coast-market-guest-0-v1':['mio',.98,1.02,.04],
 'coast-market-guest-1-v1':['mio',1.06,1.10,.13],
 'coast-market-guest-2-v1':['yamato',1.03,.98,-.06],
};
const found=new Set(),signatures=new Set();
for(const a of INDIVIDUAL_RESIDENT_ART){
 const e=expected[a.file];if(!e)continue;
 const pos=a.id.lastIndexOf('/market-guest/');check(pos>0,a.id);
 const [world,x,y]=JSON.parse(a.id.slice(0,pos));const g=marketGuestAt({world,x,y},Number(a.id.slice(pos+14)));
 check(g.resident.id===a.id&&g.resident.role===a.role,'stable exact guest identity '+a.file);
 const p=frontierResidentVoice(g.resident);
 check(JSON.stringify([p.voice,p.pitch,p.tempo,p.tone])===JSON.stringify(e),'authored voice not generic '+a.file);
 check(p.version===1&&p.enabled&&p.pitch>=.8&&p.pitch<=1.25&&p.tempo>=.8&&p.tempo<=1.25&&p.tone>=-1&&p.tone<=1&&p.volume===.92,'bounds');
 const signature=JSON.stringify(p);check(!signatures.has(signature),'distinct signature '+a.file);signatures.add(signature);found.add(a.file);
 console.log('PASS',a.file,p.voice,p.pitch,p.tempo,p.tone);
}
check(found.size===12&&signatures.size===12,'all twelve exact fictional market guests');
console.log('12 individual market guest signatures, 6 newly reviewed Coast/Alpine; no browser required');
`},bundle:true,write:false,platform:'node',format:'cjs',resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],define:{'import.meta.env':'{"BASE_URL":"/"}'}});
new Function('require','module','exports',outputFiles[0].text)(req,{exports:{}},{});
