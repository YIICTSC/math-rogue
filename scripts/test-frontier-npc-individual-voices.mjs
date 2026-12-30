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
import {residentsAt} from './world';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {frontierResidentVoice} from './residentVoice';
const check=(b,m)=>{if(!b)throw Error(m)};
const expected={
 'coast-resident-host-v1':['yamato',0.85,0.87,-0.38],
 'coast-resident-broker-v1':['mio',0.89,0.96,-0.3],
 'coast-resident-smith-v1':['yamato',1.17,1.07,0.19],
 'coast-resident-keeper-v1':['yamato',1.01,1.03,-0.11],
 'coast-resident-reader-v1':['mio',1,0.9,-0.03],
 'coast-resident-grower-v1':['yamato',0.92,0.95,-0.24],
 'alpine-resident-host-v1':['mio',1.2,1.03,0.23],
 'alpine-resident-broker-v1':['yamato',1.13,1.11,0.17],
 'alpine-resident-smith-v1':['yamato',0.89,0.91,-0.42],
 'alpine-resident-keeper-v1':['mio',0.95,0.98,-0.15],
 'alpine-resident-reader-v1':['mio',1.16,0.9,0.15],
 'alpine-resident-grower-v1':['yamato',1.07,1.02,0.1],
 'ember-resident-host-v1':['yamato',0.93,0.99,-0.2],
 'ember-resident-broker-v1':['mio',1.02,1.08,0.03],
 'ember-resident-smith-v1':['yamato',0.82,0.93,-0.45],
 'ember-resident-keeper-v1':['mio',1.05,0.94,-0.02],
 'ember-resident-reader-v1':['yamato',0.8,0.85,-0.55],
 'ember-resident-grower-v1':['mio',1.22,1.13,0.3],
 'sky-resident-host-v1':['mio',0.86,0.9,-0.39],
 'sky-resident-broker-v1':['yamato',0.99,0.97,-0.05],
 'sky-resident-smith-v1':['mio',0.94,1,-0.17],
 'sky-resident-keeper-v1':['yamato',1.18,1.05,0.24],
 'sky-resident-reader-v1':['mio',1.17,0.93,0.19],
 'sky-resident-grower-v1':['yamato',0.83,0.88,-0.48],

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
 'bellreach-resident-host-v1':['mio',.87,.89,-.35],
 'bellreach-resident-broker-v1':['yamato',.86,.99,-.31],
 'bellreach-resident-smith-v1':['mio',.90,.94,-.27],
 'bellreach-resident-keeper-v1':['yamato',1.11,1.04,.12],
 'bellreach-resident-reader-v1':['yamato',1.02,.92,.02],
 'bellreach-resident-grower-v1':['mio',1.12,1.07,.20],
 'grove-resident-host-v1':['yamato',1.15,1.10,.22],
 'grove-resident-broker-v1':['mio',1.04,1.05,.09],
 'grove-resident-smith-v1':['yamato',.81,.86,-.52],
 'grove-resident-keeper-v1':['mio',.99,1.09,-.04],
 'grove-resident-reader-v1':['yamato',1.04,.89,-.07],
 'grove-resident-grower-v1':['mio',1.13,1.01,.21],
};
const found=new Set(),signatures=new Set();
for(const a of INDIVIDUAL_RESIDENT_ART){
 const e=expected[a.file];if(!e)continue;
 const pos=a.id.indexOf('/');check(pos>0,a.id);
 const [world,x,y]=JSON.parse(a.id.slice(0,pos));const address={world,x,y};
 const suffix=a.id.slice(pos+1),resident=suffix.startsWith('market-guest/')
   ?marketGuestAt(address,Number(suffix.slice('market-guest/'.length))).resident
   :residentsAt(address).find(r=>r.id===a.id);
 check(resident&&resident.id===a.id&&resident.role===a.role,'stable exact identity '+a.file);
 const bytes=readFileSync('public/sprites/frontier-quarter/resident-individual/'+a.file+'.webp');
 check(createHash('sha256').update(bytes).digest('hex')===a.sha256,'reviewed art hash '+a.file);
 const p=frontierResidentVoice(resident);
 if(a.file.includes('-resident-')){
   const neighbor=residentsAt({world,x:x-1,y}).find(r=>r.role===a.role);
   check(JSON.stringify(frontierResidentVoice(neighbor))!==JSON.stringify(p),'same role elsewhere not assigned exact voice');
 }
 check(JSON.stringify([p.voice,p.pitch,p.tempo,p.tone])===JSON.stringify(e),'authored voice not generic '+a.file);
 check(p.version===1&&p.enabled&&p.pitch>=.8&&p.pitch<=1.25&&p.tempo>=.8&&p.tempo<=1.25&&p.tone>=-1&&p.tone<=1&&p.volume===.92,'bounds');
 const signature=JSON.stringify(p);check(!signatures.has(signature),'distinct signature '+a.file);signatures.add(signature);found.add(a.file);
 console.log('PASS',a.file,p.voice,p.pitch,p.tempo,p.tone);
}
check(found.size===48&&signatures.size===48,'all twelve market guests and thirty-six exact permanent residents');
console.log('48 individual fictional resident signatures, 24 newly reviewed; exact art hashes and stable IDs');
`},bundle:true,write:false,platform:'node',format:'cjs',resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],define:{'import.meta.env':'{"BASE_URL":"/"}'}});
new Function('require','module','exports',outputFiles[0].text)(req,{exports:{}},{});
