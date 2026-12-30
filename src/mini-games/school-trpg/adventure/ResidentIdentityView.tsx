import React from 'react';
import type {Local} from './ui';
import {residentIdentity} from './residentIdentity';
import {individualResidentArt} from './residentIndividualArt';
import type {Resident,Address} from './world';
import type {Biome,Text} from './content';
export function ResidentIdentityView({resident,home,t,background}:{resident:Resident;home:Address;t:Local;background?:Biome}){
 const p=residentIdentity(resident,home,background);
 const rows:readonly [Text,Text][]=[
  [['世代','Generation','せだい'],p.generation],[['文化圏','Cultural region','ぶんかけん'],p.culture],[['種族','Folk','しゅぞく'],p.people],[['趣味','Interest','しゅみ'],p.interest]
 ];
 return <div data-resident-identity={p.artKey} style={{display:'flex',gap:4,flexWrap:'wrap',fontSize:11,color:'#c7ddcb'}}>{rows.map(([label,value])=><small key={label[1]}>{t(label)}: {t(value)}</small>)}{!resident.id.includes('/market-guest/')&&individualResidentArt(resident.id,resident.role)?<small data-art-individual={resident.id}>{t(['専用の人物イラスト','Individual character art','せんようの じんぶつ イラスト'])}</small>:<small data-art-fallback={p.artFallback}>{t(['共通の職業肖像','Shared profession portrait','しょくぎょうの きょうつう しょうぞう'])}</small>}</div>;
}
