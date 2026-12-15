import type {IslandState} from './engine';
import type {LocalCottageDraft,LocalCottageMarker} from './islandVisitCottageProposal';

const NAME='math-rogue-island-private-cottages';
const TABLE='private-markers';
const EMPTY:LocalCottageDraft=Object.freeze({revision:0,markers:Object.freeze([])});
const failed={code:'storage-error'} as const;

export function islandCottageSaveId(state:IslandState):string|null {
 // A legacy minute stamp is not unique. Reject legacy/invalid IDs rather than
 // inherit another island's markers by accident.
 const id=state.cottageSaveGeneration;
 return state.mode==='real'&&typeof id==='string'&&/^[0-9a-f]{32}$/.test(id)?JSON.stringify([2,state.mode,id]):null;
}
function parse(raw:unknown):LocalCottageDraft|null {
 if(raw===undefined)return EMPTY;
 if(raw===null||typeof raw!=='object')return null;
 const {revision,markers} = raw as LocalCottageDraft;
 if(!Number.isSafeInteger(revision)||revision<1||!Array.isArray(markers)||markers.length>3)return null;
 const result:LocalCottageMarker[]=[];
 for(const m of markers){
  if(!m||!Number.isSafeInteger(m.x)||!Number.isSafeInteger(m.z)||m.x<0||m.z<0||m.x>=64||m.z>=64||
   !['cedar','mint','navy'].includes(m.style)||result.some(p=>p.x===m.x&&p.z===m.z))return null;
  result.push(Object.freeze({x:m.x,z:m.z,style:m.style}));
 }
 return Object.freeze({revision,markers:Object.freeze(result)});
}
function connect(factory:IDBFactory):Promise<IDBDatabase>{
 return new Promise((resolve,reject)=>{
  let pending=true;
  const req=factory.open(NAME,1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(TABLE))req.result.createObjectStore(TABLE);};
  const fail=()=>{pending=false;reject(new Error('Island cottage storage unavailable'));};
  req.onerror=fail;req.onblocked=fail;
  req.onsuccess=()=>{
   if(!pending){req.result.close();return;}
   req.result.onversionchange=()=>req.result.close();
   resolve(req.result);
  };
 });
}

async function run<T>(factory:IDBFactory,key:string,mode:IDBTransactionMode,
 visit:(current:LocalCottageDraft,table:IDBObjectStore)=>T):Promise<T|typeof failed>{
 let db:IDBDatabase|undefined;
 try{
  db=await connect(factory);
  return await new Promise(resolve=>{
   const tx=db!.transaction(TABLE,mode),table=tx.objectStore(TABLE),req=table.get(key);
   let result:T|typeof failed=failed;
   tx.oncomplete=()=>resolve(result);
   tx.onabort=tx.onerror=()=>resolve(failed);
   req.onsuccess=()=>{
    const current=parse(req.result);
    if(!current){tx.abort();return;}
    try{result=visit(current,table);}catch{tx.abort();}
   };
  });
 }catch{return failed;}finally{db?.close();}
}

export function readIslandCottageStore(factory:IDBFactory,key:string){
 return run(factory,key,'readonly',draft=>({code:'loaded',draft} as const));
}
type Decision=Readonly<{code:'ready';expectedRevision:number;next:LocalCottageDraft}>|Readonly<{code:string}>;
/** The latest room/save evidence is evaluated inside this same serializable local write transaction. */
export function commitIslandCottageStore(factory:IDBFactory,key:string,prepare:(latest:LocalCottageDraft)=>Decision){
 return run(factory,key,'readwrite',(current,table)=>{
  const decision=prepare(current);
  if(decision.code!=='ready'||!('next' in decision))return {code:decision.code} as const;
  const next=parse(decision.next);
  if(!next||current.revision!==decision.expectedRevision||next.revision!==current.revision+1||
     next.markers.length!==current.markers.length+1||
     current.markers.some((m,i)=>m.x!==next.markers[i].x||m.z!==next.markers[i].z||m.style!==next.markers[i].style))
   return {code:'stale-draft'} as const;
  table.put(next,key);
  return {code:'saved',draft:next} as const;
 });
}
