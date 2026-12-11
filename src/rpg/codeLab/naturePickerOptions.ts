import type {World} from '../engine';
import {animalById,CROPS,petById,PRODUCTS,LIVESTOCK,PET_SPECIES} from '../farm/catalog';
import {WILDLIFE} from '../lifestyle/wildlife';
import {PET_TRICKS} from '../lifestyle/catalog';
import {labText,type LabLanguage,type LabWords} from './catalog';

export const labNatureKinds=['seed','species','pet','livestock','companion','care','trick','farm_job'] as const;
export type LabNatureKind=typeof labNatureKinds[number];
export type LabNatureChoice={id:string; label:string; detail?:string; group?:LabWords};
export const natureSocket:Readonly<Record<string,Readonly<Record<number,LabNatureKind>>>>=Object.freeze(Object.assign(Object.create(null),{
  plant:{1:'seed'},farmJob:{1:'farm_job'},
  companionType:{0:'companion'},namedAnimal:{0:'companion'},hunger:{0:'companion'},feed:{0:'companion'},
  follow:{0:'pet'},stay:{0:'pet'},trick:{0:'pet',1:'trick'},
  produceReady:{0:'livestock'},produceType:{0:'livestock'},ranchDistance:{0:'livestock'},
  ranchCare:{0:'livestock',1:'care'},collect:{0:'livestock'},
}));
export const labNatureTitle:Record<LabNatureKind,LabWords>={
  seed:['種を選ぶ','Choose seeds','たねを えらぶ'],
  species:['生き物の種類を選ぶ','Choose an animal species','いきものの しゅるいを えらぶ'],
  pet:['ペットを選ぶ','Choose a pet','ペットを えらぶ'],
  livestock:['家畜を選ぶ','Choose livestock','かちくを えらぶ'],
  companion:['生き物を選ぶ','Choose a companion','いきものを えらぶ'],
  care:['お世話を選ぶ','Choose a care action','おせわを えらぶ'],
  trick:['芸を選ぶ','Choose a trick','げいを えらぶ'],
  farm_job:['農園作業を選ぶ','Choose a farm job','のうえんの しごとを えらぶ'],
};
const care=[
  ['brush','ブラシをかける','Brush','ブラシを かける'],
  ['clean','掃除する','Clean','そうじする'],
  ['pat','なでる','Pet','なでる'],
] as const;
const jobs=[
  ['harvest','収穫する','Harvest','しゅうかくする'],
  ['water','水をまく','Water','みずを まく'],
  ['fertilize','肥料をまく','Fertilize','ひりょうを まく'],
  ['ranch','家畜の世話','Care for livestock','かちくの せわ'],
] as const;
const pets:LabWords=['ペット','Pets','ペット'],livestock:LabWords=['家畜','Livestock','かちく'];
const simple=(row:readonly [string,string,string,string],language:LabLanguage)=>({id:row[0],label:labText([row[1],row[2],row[3]],language)});
const name=(label:{ja:string;en:string;hi:string},lang:LabLanguage)=>labText([label.ja,label.en,label.hi],lang);

export function labNatureChoices(kind:LabNatureKind,language:LabLanguage,world?:World,selfId?:string):LabNatureChoice[]{
  if(kind==='seed')return CROPS.map(crop=>({id:crop.id,label:name(crop.name,language)}));
  if(kind==='species'){
    const all=new Map<string,LabNatureChoice>();
    for(const item of LIVESTOCK)all.set(item.id,{id:item.id,label:name(item.name,language),group:livestock});
    for(const item of PET_SPECIES)all.set(item.id,{id:item.id,label:name(item.name,language),group:pets});
    for(const [id,item] of Object.entries(WILDLIFE))if(!all.has(id))all.set(id,{id,label:name(item.name,language),group:['野生','Wildlife','やせい']});
    return [...all.values()];
  }

  if(kind==='trick')return PET_TRICKS.map(trick=>simple([trick[0],trick[1],trick[2],trick[3]],language));
  if(kind==='care')return care.map(row=>simple(row,language));
  if(kind==='farm_job')return [
    ...jobs.map(row=>simple(row,language)),
    ...CROPS.map(crop=>({id:'plant:'+crop.id,label:labText(['種まき：'+crop.name.ja,'Sow: '+crop.name.en,'たねまき：'+crop.name.hi],language),
      group:['種まき','Sow','たねまき'] as LabWords})),
    ...[...CROPS,...PRODUCTS].map(item=>({id:'ship:'+item.id,label:labText(['出荷：'+item.name.ja,'Ship: '+item.name.en,'しゅっか：'+item.name.hi],language),
      group:['出荷','Ship','しゅっか'] as LabWords})),
  ];
  if(!selfId||!world?.players[selfId])return [];
  const farm=world.farm?.people[selfId];
  const result:LabNatureChoice[]=[];
  if(kind!=='livestock')for(const pet of farm?.pets??[]){
    if(!pet.id||pet.awayUntil>world.life.time)continue;
    const species=petById(pet.kind)?.name;
    result.push({id:pet.id,label:pet.name||labText(pets,language),detail:species?name(species,language):undefined,group:pets});
  }
  if(kind!=='pet')for(const animal of farm?.animals??[]){
    if(!animal.id)continue;
    const species=animalById(animal.kind)?.name;
    result.push({id:animal.id,label:animal.name||labText(livestock,language),detail:species?name(species,language):undefined,group:livestock});
  }
  return result;
}
