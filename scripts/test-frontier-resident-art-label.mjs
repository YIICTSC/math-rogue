import {createRequire} from 'node:module';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
const req=createRequire(resolve('package.json')),dir=resolve('src/mini-games/school-trpg/adventure');
const {build}=req('esbuild'),overlay=process.env.FRONTIER_ART_LABEL_OVERLAY;
const plugin={name:'resident-art-label-overlay',setup(b){
 b.onResolve({filter:/^\.\/ResidentIdentityView$/},()=>overlay&&existsSync(overlay)?{path:resolve(dir,'ResidentIdentityView.tsx'),namespace:'resident-art-label-overlay'}:undefined);
 b.onLoad({filter:/./,namespace:'resident-art-label-overlay'},()=>({contents:readFileSync(overlay,'utf8'),loader:'tsx',resolveDir:dir}));
}};
const {outputFiles}=await build({plugins:overlay?[plugin]:[],stdin:{resolveDir:dir,loader:'tsx',contents:`
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ResidentIdentityView} from './ResidentIdentityView';
import {MarketGuestPanel} from './MarketGuestPanel';
import {PeoplePanel} from './Town';
import {ResidentPortrait} from './ui';
import {INDIVIDUAL_RESIDENT_ART,individualResidentArt} from './residentIndividualArt';
import {startAdventure,defaultCharacter} from './state';
import {ACADEMY_WORLD,addressKey,residentsAt,atOffset} from './world';
import {marketGuestAt,marketGuest} from './marketGuests';
const check=(v,m)=>{if(!v)throw Error(m)};
const individual=['専用の人物イラスト','Individual character art','せんようの じんぶつ イラスト'];
const fallback=['共通の職業肖像','Shared profession portrait','しょくぎょうの きょうつう しょうぞう'];
const make=()=>startAdventure({...defaultCharacter(),name:'Label QA'},'w107-label');
const canonical={world:ACADEMY_WORLD,x:0,y:0};
const locationState=(location,slot)=>{
 const s=make();s.location=location;s.knownTowns={...s.knownTowns,[addressKey(location)]:location};
 const near=atOffset(location,0);s.knownTowns[addressKey(near)]=near;
 s.gold=100;
 if(slot!==undefined){for(let day=2;day<=4;day++){s.time=(day-1)*24+9;s.lastMealAt=s.time;if(marketGuest(s)?.slot===slot)break;}check(marketGuest(s)?.slot===slot,'actual market cycle');}
 return s;
};
const verify=(markup,known,lang)=>{
 check(markup.includes(known?individual[lang]:fallback[lang]),'correct localized art label');
 check(!markup.includes(known?fallback[lang]:individual[lang]),'no misleading art label');
 check(markup.includes(known?'data-art-individual=':'data-art-fallback=')&&!markup.includes(known?'data-art-fallback=':'data-art-individual='),'only exact art or fallback marker');
};
let registered=0,guestPanels=0,localPortraits=0,fallbackCases=0,peoplePanels=0;
for(const a of INDIVIDUAL_RESIDENT_ART){
 const slash=a.id.indexOf('/'),[world,x,y]=JSON.parse(a.id.slice(0,slash)),location={world,x,y};
 const suffix=a.id.slice(slash+1),guest=suffix.startsWith('market-guest/');
 const g=guest?marketGuestAt(location,Number(suffix.slice('market-guest/'.length))):undefined;
 const resident=g?.resident??residentsAt(location).find(r=>r.id===a.id);
 check(resident?.role===a.role&&resident.id===a.id&&individualResidentArt(resident.id,resident.role)?.file===a.file,'exact registered identity');
 for(let lang=0;lang<3;lang++){
  const t=v=>v[lang]??v[0];
  const direct=renderToStaticMarkup(<ResidentIdentityView resident={resident} home={location} background={g?.origin} t={t}/>);
  verify(direct,true,lang);registered++;
  if(guest){
   const s=locationState(location,g.slot);const markup=renderToStaticMarkup(<MarketGuestPanel s={s} id={resident.id} send={()=>false} t={t}/>);
   verify(markup,true,lang);check(markup.includes('data-market-guest-preview')&&markup.includes(a.file+'.webp'),'actual market guest preview matches label');guestPanels++;
  }else{
   const markup=renderToStaticMarkup(<ResidentPortrait residentId={resident.id} role={resident.role}/>);
   check(markup.includes('data-resident-portrait=')&&markup.includes(a.file+'.webp'),'actual normal resident portrait matches label');localPortraits++;
  }
 }
}
// Both paths also have real unregistered people. Match exact id + role only;
// a new name or a reused role must never qualify for an individual badge.
const generated=make().location;
for(let lang=0;lang<3;lang++){
 const t=v=>v[lang]??v[0];
 const host=residentsAt(generated).find(r=>r.role==='host');
 check(!individualResidentArt(host.id,host.role),'unregistered host');
 verify(renderToStaticMarkup(<ResidentIdentityView resident={host} home={generated} t={t}/>),false,lang);
 const guestState=locationState(generated,0),g=marketGuest(guestState);
 check(!individualResidentArt(g.id,g.resident.role),'unregistered visitor');
 const market=renderToStaticMarkup(<MarketGuestPanel s={guestState} id={g.id} send={()=>false} t={t}/>);
 verify(market,false,lang);check(!market.includes('data-market-guest-preview'),'shared guest does not gain unrelated portrait');fallbackCases+=2;
 const registeredPeople=renderToStaticMarkup(<PeoplePanel state={locationState(canonical)} send={()=>false} t={t}/>);
 verify(registeredPeople,true,lang);check(registeredPeople.includes('data-resident-portrait='),'actual registered PeoplePanel preview');
 const sharedPeople=renderToStaticMarkup(<PeoplePanel state={locationState(generated)} send={()=>false} t={t}/>);
 verify(sharedPeople,false,lang);peoplePanels+=2;
 const exact=residentsAt(canonical).find(r=>r.role==='host');
 const wrongRole={...exact,role:'smith'};
 verify(renderToStaticMarkup(<ResidentIdentityView resident={wrongRole} home={canonical} t={t}/>),false,lang);fallbackCases++;
}
check(registered===INDIVIDUAL_RESIDENT_ART.length*3&&guestPanels>0&&localPortraits>0&&fallbackCases===9&&peoplePanels===6,'all registered profiles and unregistered cases');
console.log('PASS exact art labels',registered,'registered locale cases,',guestPanels,'actual market panels,',localPortraits,'actual resident portraits,',peoplePanels,'actual PeoplePanels,',fallbackCases,'fallback locale cases');
`},bundle:true,write:false,platform:'node',format:'cjs',jsx:'automatic',loader:{'.css':'text'},resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],define:{'import.meta.env':'{"BASE_URL":"/"}'}});
new Function('require','module','exports',outputFiles[0].text)(req,{exports:{}},{});
