import {Eye,Flame} from 'lucide-react';
import {RECON_LIGHT,reconChoices,reconHere,type DungeonRecon} from './dungeonRecon';
import {fieldFloor} from './frontierWorld';
import {FEATURES,cellPoint,floorKey,type Feature} from './world';
import {TERRAIN} from './frontierContent';
import type {Text} from './content';
import type {Adventure} from './state';
import type {Local,Send} from './ui';

const featureKana:Record<Feature,string>={pack:'うろつく まもの',cache:'ふるびた たからばこ',runes:'もんしょうの とびら',trap:'ゆかの しかけ',sanctum:'しずかな さいだん',vein:'そざいの さいしゅば',guardian:'つうろの しゅごしゃ',stairs:'ちかへの かいだん'};
const dirs:Text[]=[['北','North','きた'],['東','East','ひがし'],['南','South','みなみ'],['西','West','にし']];
export const reconFeature=(f:Feature|undefined):Text=>f?[FEATURES[f][0],FEATURES[f][1],featureKana[f]]:['普通の通路','Open passage','ふつうの みち'];
export function reconDescription(s:Adventure,q:DungeonRecon,t:Local){
 const f=fieldFloor(s).features[q.cell];
 return t(reconFeature(f))+' · '+t(TERRAIN[q.terrain].name);
}
export function DungeonReconPanel({s,t,send,compact=false}:{s:Adventure;t:Local;send:Send;compact?:boolean}){
 const d=s.delve;
 if(!d||d.surface||d.encounter||s.floors[floorKey(s.location,d.floor)]?.layoutVersion!==2)return null;
 const choices=reconChoices(s),reports=reconHere(s);
 if(compact&&!reports.length)return null;
 return <section className="sa-find sa-dungeon-recon" data-recon-count={reports.length}>
  <h3><Eye size={17}/> {t(['灯りの先行偵察','Lamp scouting','あかりの さきゆき ていさつ'])}</h3>
  {!compact&&<>
   <p className="sa-hint">{t(['灯り2を使い、隣の未踏通路の地物と床を先に確認。歩いたことにはならず、移動時の危険も残ります。','Spend 2 lamp light to glimpse the neighboring unvisited passage. It is not a visit, and travel hazards remain.','あかり2で となりの まだ あるいていない みちを しらべる。あるいた ことには ならず、きけんも のこる。'])}</p>
   <div className="sa-recon-choices">{choices.map(q=><button type="button" key={q.cell} data-recon-scout={q.cell} disabled={d.light<RECON_LIGHT} onClick={()=>send({type:'dungeon-recon',cell:q.cell,depth:d.floor,from:d.cell,revision:s.revision})}>{t(dirs[q.direction])} · <Flame size={14}/> −{RECON_LIGHT}</button>)}</div>
   {!choices.length&&<small>{t(['新しく偵察できる隣接通路はありません。','No new adjacent passage to scout.','あたらしく ていさつできる となりの みちは ない。'])}</small>}
   {choices.length>0&&d.light<RECON_LIGHT&&<small>{t(['灯り不足','Not enough lamp light','あかりが たりない'])}</small>}
  </>}
  {reports.length>0&&<>
   <small>{t(['偵察済・未踏（床は偵察時）','Scouted, not visited (floor as observed)','ていさつずみ・まだ あるいていない（ゆかは ていさつした とき）'])}</small>
   <div className="sa-recon-reports">{reports.map(q=>{const p=cellPoint(q.cell);return <div key={q.cell} data-recon-report={q.cell}><Eye size={16}/><span><b>({p.x+1},{p.y+1}) {t(reconFeature(fieldFloor(s).features[q.cell]))}</b><small style={{color:q.terrain==='floor'?'#a7e9d0':'#ffd38a'}}>{t(TERRAIN[q.terrain].name)}</small></span></div>})}</div>
   <small>{t(['床の状態は変化することがあります。入った時点で見取り図を更新します。','Floor conditions may change. The automap updates when you enter.','ゆかの じょうたいは かわる ことが ある。はいった ときに みとりずを こうしんする。'])}</small>
  </>}
 </section>;
}
