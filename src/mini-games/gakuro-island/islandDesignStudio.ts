import type {VillaIdentity} from './islandVillaLayout';
export const STUDIO_FURNITURE={
 flower:['花の鉢','Flower pot','はなの はち'],rug:['ラグ','Rug','ラグ'],telescope:['望遠鏡','Telescope','ぼうえんきょう'],bench:['ベンチ','Bench','ベンチ'],lamp:['照明','Lamp','しょうめい'],bookcase:['本棚','Bookcase','ほんだな'],desk:['学習机','Study desk','がくしゅうづくえ'],bed:['診察ベッド','Exam bed','しんさつベッド'],counter:['カウンター','Counter','カウンター'],table:['食卓','Dining table','しょくたく'],rack:['洋服ラック','Clothing rack','ようふくラック'],
} as const;
export type StudioItem=keyof typeof STUDIO_FURNITURE;
export const STUDIO_JOBS={
 yuzuha:{name:['ゆずはの花便り','Yuzuha’s flower retreat','ゆずはの はなだより'],items:['flower','rug']},
 mameta:{name:['まめたの星見小屋','Mameta’s stargazing villa','まめたの ほしみごや'],items:['telescope','bench']},
 shion:{name:['しおんの波音の家','Shion’s seaside villa','しおんの なみおとの いえ'],items:['lamp','bookcase']},
 school:{name:['風のまなび教室','Windward classroom','かぜの まなびきょうしつ'],items:['desk','bookcase']},
 clinic:{name:['木もれび診療所','Sunbeam clinic','こもれび しんりょうじょ'],items:['bed','lamp']},
 cafe:{name:['星くず喫茶','Stardust café','ほしくず きっさ'],items:['counter','bench']},
 diner:{name:['虹の食堂','Rainbow diner','にじの しょくどう'],items:['table','counter']},
 boutique:{name:['そよ風洋服店','Breeze boutique','そよかぜ ようふくてん'],items:['rack','rug']},
} as const satisfies Record<string,{name:readonly[string,string,string];items:readonly StudioItem[]}>;
export type StudioJob=keyof typeof STUDIO_JOBS;
export const STUDIO_OPTIONS={
 site:[['草原','Meadow','そうげん'],['海辺','Seaside','うみべ'],['森','Woodland','もり']],
 exterior:[['赤い切妻','Red gable','あかい きりづま'],['青い洋館','Blue house','あおい ようかん'],['緑の山小屋','Green lodge','みどりの やまごや']],
 garden:[['花壇','Flower beds','かだん'],['池','Pond','いけ'],['小道','Garden path','こみち']],
 wall:[['しっくい','Plaster','しっくい'],['若草','Sage','わかくさ'],['夜空','Midnight','よぞら']],
 floor:[['木目','Timber','もくめ'],['市松','Checkerboard','いちまつ'],['石畳','Stone','いしだたみ']],
 light:[['昼白色','Neutral light','ひるはくしょく'],['電球色','Warm light','でんきゅうしょく'],['青い光','Blue light','あおい ひかり']],
 season:[['春','Spring','はる'],['夏','Summer','なつ'],['秋','Autumn','あき'],['冬','Winter','ふゆ']],
 time:[['昼','Day','ひる'],['夕方','Sunset','ゆうがた'],['夜','Night','よる']],
 weather:[['晴れ','Clear','はれ'],['雨','Rain','あめ'],['雪','Snow','ゆき']],
 ambient:[['なし','Off','なし'],['風','Wind','かぜ'],['波','Surf','なみ'],['雨','Rain','あめ']],
} as const;
export type StudioOption=keyof typeof STUDIO_OPTIONS;
export type StudioPlan={options:Record<StudioOption,number>;pieces:Partial<Record<StudioItem,number>>;finished:boolean};
export const STUDIO_DOOR=22;
export const newStudio=():StudioPlan=>({options:{site:0,exterior:0,garden:0,wall:0,floor:0,light:0,season:0,time:0,weather:0,ambient:0},pieces:{},finished:false});
export const studioReady=(job:StudioJob,plan:StudioPlan)=>STUDIO_JOBS[job].items.every(id=>Object.hasOwn(plan.pieces,id));
const tileValid=(n:unknown):n is number=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<25&&n!==STUDIO_DOOR;
const directions=[[0,-1],[-1,0],[0,1],[1,0]] as const;
const neighbor=(tile:number,dx:number,dz:number)=>{const x=tile%5+dx,z=Math.floor(tile/5)+dz;return x>=0&&x<5&&z>=0&&z<5?z*5+x:-1;};
function walkable(pieces:StudioPlan['pieces']){
 const blocked=new Set(Object.values(pieces)),open=[STUDIO_DOOR],seen=new Set(open);
 for(let i=0;i<open.length;i++)for(const [dx,dz] of directions){
  const n=neighbor(open[i],dx,dz);
  if(n<0||blocked.has(n)||seen.has(n))continue;seen.add(n);open.push(n);
 }
 return seen.size+blocked.size===25;
}
export function studioPlace(plan:StudioPlan,item:StudioItem,at:number|null):StudioPlan {
 if(plan.finished||!Object.hasOwn(STUDIO_FURNITURE,item)||at!==null&&(!tileValid(at)||Object.entries(plan.pieces).some(([key,n])=>key!==item&&n===at)))return plan;
 const pieces={...plan.pieces};
 if(at===null)delete pieces[item];else pieces[item]=at;
 return walkable(pieces)?{...plan,pieces}:plan;
}

type DB=Pick<Storage,'getItem'|'setItem'>;
export const studioKey=(id:VillaIdentity,job:StudioJob)=>'gakuro-island:studio:v1:'+encodeURIComponent(JSON.stringify([id.mode,id.seed,id.createdAt,job]));
export function parseStudio(raw:string|null,job:StudioJob):StudioPlan|null{
 if(!raw||raw.length>1800)return null;
 try{
  const s=JSON.parse(raw),plan=newStudio();
  if(s?.v!==1||s.job!==job||typeof s.finished!=='boolean'||!s.options||!s.pieces||Array.isArray(s.pieces)||typeof s.pieces!=='object')return null;
  for(const key of Object.keys(STUDIO_OPTIONS) as StudioOption[]){
   const n=s.options[key];if(!Number.isInteger(n)||n<0||n>=STUDIO_OPTIONS[key].length)return null;plan.options[key]=n;
  }
  const used=new Set<number>();
  for(const [item,at] of Object.entries(s.pieces)){
   if(!Object.hasOwn(STUDIO_FURNITURE,item)||!tileValid(at)||used.has(at))return null;used.add(at);plan.pieces[item as StudioItem]=at;
  }
  return !walkable(plan.pieces)||s.finished&&!studioReady(job,plan)?null:{...plan,finished:s.finished};
 }catch{return null;}
}
export function readStudio(id:VillaIdentity,job:StudioJob,db?:Pick<Storage,'getItem'>){
 try{
  const raw=(db??localStorage).getItem(studioKey(id,job));return {raw,plan:parseStudio(raw,job)};
 }catch{return {raw:null,plan:null};}
}
export function publishedStudio(id:VillaIdentity,job:StudioJob,db?:Pick<Storage,'getItem'>){
 const {raw,plan}=readStudio(id,job,db);
 if(plan?.finished)return plan;
 if(!raw||!plan)return null;
 try{
  const saved=JSON.parse(raw).published;
  if(!saved||typeof saved!=='object')return null;
  const parsed=parseStudio(JSON.stringify({v:1,job,finished:true,options:saved.options,pieces:saved.pieces}),job);
  return parsed?.finished?parsed:null;
 }catch{return null;}
}
export function saveStudio(id:VillaIdentity,job:StudioJob,expected:string|null,plan:StudioPlan,db?:DB){
 try{
  const store=db??localStorage,key=studioKey(id,job);
  if(store.getItem(key)!==expected)return null;
  const last=plan.finished?null:publishedStudio(id,job,store);
  const next=JSON.stringify({v:1,job,...plan,...(last?{published:{options:last.options,pieces:last.pieces}}:{})});
  if(!parseStudio(next,job))return null;
  store.setItem(key,next);return next;
 }catch{return null;}
}
export const STUDIO_FACILITIES={school:'school',clinic:'clinic',cafe:'cafe',lunch:'diner',clothes:'boutique'} as const;
export function finishedStudioAtFacility(identity:VillaIdentity,panel:string,store?:Pick<Storage,'getItem'>){
 if(!Object.hasOwn(STUDIO_FACILITIES,panel))return;
 const job=STUDIO_FACILITIES[panel as keyof typeof STUDIO_FACILITIES];
 return publishedStudio(identity,job,store)?job:undefined;
}

export type StudioVisit={inside:boolean;tile:number;facing:number};
export const studioArrival=(plan:StudioPlan,inside=false):StudioVisit=>({inside,tile:inside?STUDIO_DOOR:plan.options.garden===1?23:STUDIO_DOOR,facing:0});
export function studioWalk(plan:StudioPlan,visit:StudioVisit,dx:number,dz:number):StudioVisit{
 if(!plan.finished||!directions.some(([x,z])=>x===dx&&z===dz))return visit;
 const facing=Math.atan2(dx,dz);
 if(visit.inside&&visit.tile===STUDIO_DOOR&&dz===1)return {inside:false,tile:17,facing};
 if(!visit.inside&&visit.tile===17&&dz===-1)return {inside:true,tile:STUDIO_DOOR,facing};
 const tile=neighbor(visit.tile,dx,dz);
 if(tile<0)return visit;
 const x=tile%5,z=Math.floor(tile/5);
 const blocked=visit.inside?Object.values(plan.pieces).includes(tile):(z<=2&&x>=1&&x<=3)||(plan.options.site===1&&x===4)||(plan.options.garden===1&&tile===STUDIO_DOOR);
 return blocked?visit:{...visit,tile,facing};
}
