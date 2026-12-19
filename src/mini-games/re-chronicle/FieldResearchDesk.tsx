import {FieldSpeciesGuide} from './FieldSpeciesGuide';
import {useEffect,useRef,useState} from 'react';
import {audioService} from '../../services/audioService';
import type {Game} from './simulation';import {ROOM_IDS,type ChronicleProgress} from './save';
import {ECHO_TRAIL_ROOMS,isEchoRoom} from './echoTrail';
import {FIELD_ITEMS} from './fieldEquipment';import {FIELD_SPECIES} from './fieldEncounter';
import {FOLIO_PRICES,folioStats,knownRecords,type FolioGood,type FolioMusic} from './chronicleFieldJournal';
import {INK_PRESS,nearInkPress,purchaseFolioGood,sellRubbing,takeFolioSupply} from './chroniclePress';
import './chronicleFieldJournal.css';
const words={press:['灯版屋・ミオ','とうはんや・みお','Mio’s Ink Press'],journal:['探索の研究帳','たんさくの けんきゅうちょう','Field journal'],ink:['インク貨','インクか','Ink'],rub:['写し紙','うつしがみ','Rubbings'],trade:['写し紙を1枚売る ＋2','うつしがみを うる ＋2','Sell one rubbing +2'],salve:['若葉の軟膏','わかばの なんこう','Leaf salve'],dewdrop:['澄み露','すみつゆ','Clear dew'],routeNote:['封板のヒント','ふうばんの ヒント','A survey hint'],hint:['地下の床をよく調べて。測量は下からでも届くけれど、封板を開くには同じ段へ。','ちかでは したからも はんのうします。ふうばんは おなじだんに のぼって ひらこう。','In the undercroft the survey reaches up from below; go up onto the shelf to open a seal.'],need:['野外の敵を倒すとインク貨と写し紙が手に入るよ。','のはらの てきに かつと インクかと うつしがみが もらえるよ。','Defeat field creatures to earn ink and rubbings.'],items:['見つけた装備','みつけた そうび','Recovered gear'],seen:['観察／撃破','かんさつ／げきは','Observed / defeated'],music:['音の記録','おとの きろく','Sound archive'],furnace:['炉のひびき','ろの ひびき','Furnace motif'],observatory:['星読みのテーマ','ほしよみの テーマ','Stargazing theme'],afterglow:['帰還のファンファーレ','きかんの ファンファーレ','Homecoming fanfare'],stop:['試聴を止める','しちょうを とめる','Stop preview'],muted:['BGMなし設定中','BGMなし せっていちゅう','Music muted in settings'],empty:['まだ記録なし','まだ きろくなし','No records yet'],region:['踏破率','とうはりつ','Mapped'],reflections:['裏写し探索','うらうつし たんさく','Reflected chambers'],rank:['野外習熟','やがい しゅうじゅく','Field mastery'],chance:['写し紙','うつしがみ','Rubbing yield'],atk:['野外攻撃','やがいこうげき','Field attack'],use:['使う','つかう','Use'],done:['交換完了','こうかん かんりょう','Updated'],unavailable:['残高・所持数または体調を確認','ざんだか・もちもの・たいりょくを かくにん','Check funds, inventory and condition'],have:['所持','しょじ','Held']
} as const;
const kana={nibkin:'ぺんさきこびと',foldhare:'おりほんうさぎ',wisp:'ともしわたくらげ',bellback:'なるいしやどかり',skimmer:'あしふでとびうお',kilnrook:'えつけよろいどり'};
type W=keyof typeof words;const tr=(language:string|undefined,key:W)=>words[key][language==='ENGLISH'?2:language==='HIRAGANA'?1:0];
const tracks={furnace:'dungeon_science',observatory:'star_tide_sky',afterglow:'victory'} as const;
export function FieldResearchDesk({progress:p,language}:{progress:ChronicleProgress;language?:string}){
 const [active,select]=useState<FolioMusic|null>(null),stop=useRef<null|(()=>void)>(null);const t=(k:W)=>tr(language,k);
 const release=()=>{stop.current?.();stop.current=null;select(null)};useEffect(()=>()=>{stop.current?.();stop.current=null},[]);
 const mapped=ROOM_IDS.filter(id=>p.visited.includes(id)).length;
 const reflected=p.visited.filter(isEchoRoom).length;
 const f=p.folio,stat=folioStats(p),list=knownRecords(p);const owned=FIELD_ITEMS.filter(i=>p.fieldGear?.owned.includes(i.id));
 const play=(id:FolioMusic)=>{release();if(!list.includes(id)||audioService.getBgmMode()==='STUDY')return;stop.current=audioService.acquireBgmScene(tracks[id],id==='observatory'?{mode:'NEW',theme:'star-tide'}:{mode:'NEW'},36);select(id)};
 return <details className="rc-research-desk" onToggle={e=>{if(!e.currentTarget.open)release()}}><summary>{t('journal')}</summary>
 <p>{t('region')}: {Math.floor(100*mapped/ROOM_IDS.length)}% · {mapped}/{ROOM_IDS.length}</p>
 {reflected>0&&<p>{t('reflections')}: {reflected}/{ECHO_TRAIL_ROOMS.length}</p>}
 <p>{t('rank')} Lv{stat.level} · {stat.xp}/{stat.next} · HP +{stat.health} · {t('atk')} +{stat.fieldPower} · {t('chance')} {stat.findChance}%</p>
 <b>{t('seen')}</b>{f?.seen.length?<ul>{f.seen.map(k=><li key={k}>{language==='ENGLISH'?FIELD_SPECIES[k].en:language==='HIRAGANA'?kana[k]:FIELD_SPECIES[k].ja} ×{f.wins[k]??0}</li>)}</ul>:<small>{t('empty')}</small>}
 <FieldSpeciesGuide progress={p} language={language}/>
 <b>{t('items')}</b><p>{owned.map(i=>language==='ENGLISH'?i.nameEn:i.nameJa).join(' / ')||t('empty')}</p>
 <b>{t('music')}</b><div>{list.length?list.map(id=><button type="button" key={id} aria-pressed={active===id} disabled={audioService.getBgmMode()==='STUDY'} onClick={()=>play(id)}>{t(id)}</button>):<small>{t('empty')}</small>}
 {audioService.getBgmMode()==='STUDY'&&<small>{t('muted')}</small>}{active&&<button type="button" onClick={release}>{t('stop')}</button>}</div>
 {f?.routeNote&&<p>{t('hint')}</p>}</details>;
}
export function InkPress({getGame,language}:{getGame:()=>Game|undefined;language?:string}){
 const get=useRef(getGame);get.current=getGame;const [,force]=useState(0),[response,set]=useState<boolean|null>(null);
 const mark=useRef<SVGGElement>(null);useEffect(()=>{let last=false;const id=setInterval(()=>{const g=get.current();if(!g||document.hidden)return;
 mark.current?.setAttribute('transform','translate('+(INK_PRESS.x-g.camera)+' '+(INK_PRESS.y-g.cameraY)+')');
 const now=nearInkPress(g);if(now!==last){last=now;force(n=>n+1);set(null)}},100);return()=>clearInterval(id)},[]);
 const g=getGame();if(!g||g.progress.room!=='hall'||!g.progress.cleared)return null;const t=(k:W)=>tr(language,k),f=g.progress.folio;
 const act=(fn:()=>boolean)=>{set(fn());force(n=>n+1)};
 return <><svg className="rc-inkpress-art" aria-hidden="true" viewBox={'0 0 '+g.viewWidth+' 360'} preserveAspectRatio="xMidYMid meet"><g ref={mark} transform={'translate('+(INK_PRESS.x-g.camera)+' '+(INK_PRESS.y-g.cameraY)+')'}>
 <path d="M-17-2v-14l-6-1 3-11 6-2h19l7 4-2 9-5 2v14Z" fill="#4e7978" stroke="#162830"/><path d="M-8-34q0-9 8-9 8 1 8 10l-3 7h-8Z" fill="#dba17c" stroke="#273840"/><path d="m-10-36 3-9 12 1 6 8Z" fill="#8e704f"/><path d="m-7-25 5 4 6-5 3 18-18 2Z" fill="#b8995c"/><path d="M-23-13h46v4h-46zm3 4v10m37-10v10" fill="#c2a37c" stroke="#4b3b39"/><path d="M13-13v-8h5v8" fill="#96c6bc"/></g></svg>
 {nearInkPress(g)&&<details className="rc-inkpress-ui"><summary>{t('press')}</summary><aside><small>{t('ink')} {f?.ink??0} · {t('rub')} {f?.rubbings??0}</small>{!f&&<p>{t('need')}</p>}
 <button type="button" disabled={!f?.rubbings} onClick={()=>act(()=>sellRubbing(g))}>{t('trade')}</button>
 {(Object.keys(FOLIO_PRICES) as FolioGood[]).map(id=><div key={id}><button type="button" disabled={!f||f.ink<FOLIO_PRICES[id]||(id==='routeNote'?f.routeNote:f[id]>=3)} onClick={()=>act(()=>purchaseFolioGood(g,id))}>{t(id)} −{FOLIO_PRICES[id]}</button>
 {id!=='routeNote'&&<><small>{t('have')} {f?.[id]??0}/3</small><button type="button" disabled={!f?.[id]} onClick={()=>act(()=>takeFolioSupply(g,id))}>{t('use')}</button></>}</div>)}
 {f?.routeNote&&<p>{t('hint')}</p>}{response!==null&&<output aria-live="polite">{t(response?'done':'unavailable')}</output>}</aside></details>}</>
}
