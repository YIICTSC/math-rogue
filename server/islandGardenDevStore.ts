import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
import {closeSync,fsyncSync,lstatSync,mkdirSync,openSync,readFileSync,readdirSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {emptyGarden,GARDEN_ID,GARDEN_PROOF,readGardenState,type GardenState} from '../src/mini-games/gakuro-island/islandSharedGarden';
import {emptySupper,readSupperState,type SupperState} from '../src/mini-games/gakuro-island/islandSharedSupper';
import {emptySurvey,type SurveyState} from '../src/mini-games/gakuro-island/islandSharedSurvey';
import {readStoredSurvey} from './islandVisitSurvey';
import {emptyAlbum,readAlbumState,type AlbumState} from '../src/mini-games/gakuro-island/islandVisitAlbumState';
import {emptyBuild,readBuildState,type BuildState} from '../src/mini-games/gakuro-island/islandVisitBuildState';
import {emptyExchange,readExchangeState,type ExchangeState} from './islandVisitExchange';
import {readIslandVisitWire,visitRecord} from '../src/mini-games/gakuro-island/islandVisitWire';
import type {IslandVisitPreview} from '../src/mini-games/gakuro-island/islandVisitPreview';

type Saved={v:1;proofHash:string;ownerHash?:string;map:IslandVisitPreview;state:GardenState;supper?:SupperState;survey?:SurveyState;album?:AlbumState;build?:BuildState;exchange?:ExchangeState};
const digest=(secret:string)=>createHash('sha256').update(secret).digest('hex');
const ownerDigest=(s:string|undefined)=>s===undefined?undefined:digest('learning-rogue:island-test-owner:'+s);
export type IslandGardenDevStore=ReturnType<typeof createIslandGardenDevStore>;

/** Single-process, isolated development store. Not the player's save, nor school persistence. */
export function createIslandGardenDevStore(directory:string){
 const dir=resolve(directory);mkdirSync(dir,{recursive:true,mode:0o700});
 if(!lstatSync(dir).isDirectory())throw Error('Garden store must be a regular directory');
 const file=(id:string)=>join(dir,id+'.json');
 function read(id:string):Saved|null{
  if(!GARDEN_ID.test(id))return null;
  try{
   const stat=lstatSync(file(id));if(!stat.isFile()||stat.size>100_000)return null;
   const raw=visitRecord(JSON.parse(readFileSync(file(id),'utf8')));
   if(!raw||raw.v!==1||typeof raw.proofHash!=='string'||!/^[a-f0-9]{64}$/.test(raw.proofHash))return null;
   if(raw.ownerHash!==undefined&&(typeof raw.ownerHash!=='string'||!/^[a-f0-9]{64}$/.test(raw.ownerHash)))return null;
   const map=readIslandVisitWire(raw.map),state=readGardenState(raw.state);
   const supper=raw.supper===undefined?emptySupper():readSupperState(raw.supper);
   const survey=raw.survey===undefined?emptySurvey():readStoredSurvey(raw.survey);
   const album=raw.album===undefined?emptyAlbum():map&&readAlbumState(raw.album,map);
   const build=raw.build===undefined?emptyBuild():readBuildState(raw.build);
   const exchange=raw.exchange===undefined?emptyExchange():readExchangeState(raw.exchange);
   return map&&state&&supper&&survey&&album&&build&&exchange?{v:1,proofHash:raw.proofHash,ownerHash:raw.ownerHash as string|undefined,map,state,supper,survey,album,build,exchange}:null;
  }catch{return null;}
 }
 function write(id:string,value:Saved){
  const temp=join(dir,'.'+id+'.'+randomBytes(8).toString('hex')+'.tmp');
  let fd:number|undefined;
  try{
   fd=openSync(temp,'wx',0o600);writeFileSync(fd,JSON.stringify(value));fsyncSync(fd);
   closeSync(fd);fd=undefined;renameSync(temp,file(id));return true;
  }catch{
   try{if(fd!==undefined)closeSync(fd);rmSync(temp,{force:true});}catch{}
   return false;
  }
 }
 return {
  create(map:IslandVisitPreview,owner?:string){
   try{
    if(readdirSync(dir).filter(f=>/^[a-f0-9]{32}\.json$/.test(f)).length>=48)return null;
    let id:string;do{id=randomBytes(16).toString('hex');}while(lstatSync(file(id),{throwIfNoEntry:false}));
    const secret=randomBytes(32).toString('base64url'),state=emptyGarden();
    if(!write(id,{v:1,proofHash:digest(secret),ownerHash:ownerDigest(owner),map,state}))return null;
    return {id,state,supper:emptySupper(),survey:emptySurvey(),album:emptyAlbum(),build:emptyBuild(),exchange:emptyExchange(),proof:id+'.'+secret};
   }catch{return null;}
  },
  recover(proof:string,owner?:string){
   if(!GARDEN_PROOF.test(proof))return null;
   const [id,secret]=proof.split('.'),saved=read(id);
   if(!saved||saved.ownerHash!==ownerDigest(owner)||!timingSafeEqual(Buffer.from(saved.proofHash,'hex'),Buffer.from(digest(secret),'hex')))return null;
   return {id,state:saved.state,map:saved.map,supper:saved.supper??emptySupper(),survey:saved.survey??emptySurvey(),album:saved.album??emptyAlbum(),build:saved.build??emptyBuild(),exchange:saved.exchange??emptyExchange()};
  },
  commit(id:string,expected:number,state:GardenState){
   const saved=read(id);
   if(!saved||saved.state.rev!==expected||state.rev!==expected+1||!readGardenState(state))return false;
   return write(id,{...saved,state});
  },
  commitSupper(id:string,expected:number,supper:SupperState){
   const saved=read(id);
   if(!saved||(saved.supper?.rev??0)!==expected||supper.rev!==expected+1||!readSupperState(supper))return false;
   return write(id,{...saved,supper});
  },
  commitSurvey(id:string,expected:number,survey:SurveyState){
   const saved=read(id);
   if(!saved||(saved.survey?.rev??0)!==expected||survey.rev!==expected+1||!readStoredSurvey(survey))return false;
   return write(id,{...saved,survey});
  },
  commitAlbum(id:string,expected:number,album:AlbumState){
   const saved=read(id);
   if(!saved||(saved.album?.rev??0)!==expected||album.rev!==expected+1||!readAlbumState(album,saved.map))return false;
   return write(id,{...saved,album});
  },
  commitBuild(id:string,expected:number,build:BuildState){
   const saved=read(id);
   if(!saved||(saved.build?.rev??0)!==expected||build.rev!==expected+1||!readBuildState(build))return false;
   return write(id,{...saved,build});
  },
  commitExchange(id:string,expected:number,exchange:ExchangeState){
   const saved=read(id);
   if(!saved||(saved.exchange?.rev??0)!==expected||exchange.rev!==expected+1||!readExchangeState(exchange))return false;
   return write(id,{...saved,exchange});
  }
 };
}
