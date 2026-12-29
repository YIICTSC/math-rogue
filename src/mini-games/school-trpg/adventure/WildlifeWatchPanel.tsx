import {BIOMES,FOES,creatureArt,type Biome} from './content';
import {wildlifeRecord,wildlifeReport,WILDLIFE_NAME,WILDLIFE_ATLAS,wildlifeAtlas,wildlifeQuote} from './wildlifeWatch';
import {townAt,hourAt,type Resident} from './world';
import {art,type Local,type Send} from './ui';
import type {Adventure} from './state';
export function WildlifeWatchPanel({s,keeper,t,send}:{s:Adventure;keeper:Resident;t:Local;send:Send}){
 const r=wildlifeRecord(s),report=wildlifeReport(s,keeper);
 return <section className="sa-memory" data-wildlife-report style={{display:'grid',gap:8}}>
  <h3>{t(WILDLIFE_NAME)}</h3>
  {!r?<p>{t(['町はずれで痕跡をたどり、野生の魔物を攻撃せずに観察しよう。','Follow traces outside town and watch a wild creature without fighting it.','まちはずれで あとを たどり、たたかわずに まものを かんさつしよう。'])}</p>:<>
   <div style={{display:'flex',alignItems:'center',gap:6}}><img src={art(creatureArt(FOES[r.template]))} alt="" style={{width:64,height:64,objectFit:'contain'}}/><strong>{t(FOES[r.template].name)} · {t(townAt(r.place).name)}</strong></div>
   {report?<><button data-wildlife-file="" disabled={!report.ready} type="button" onClick={()=>send({type:'wildlife-file',time:s.time,reporter:keeper.id,observedAt:r.observedAt!})}>{t(['観察結果を報告する','File wildlife observation','かんさつの ほうこく'])} · +{report.gold} G · {t(['信用','Standing','しんよう'])} +{report.standing} · XP +{report.xp+report.discovery.xp} · 1h</button>{report.discovery.xp>0&&<small data-wildlife-discovery>{t(report.discovery.kind==='new'?['図鑑の新種','New atlas discovery','ずかんの しんしゅ']:['精密観察に更新','Detailed observation upgrade','くわしい かんさつに こうしん'])} · XP +{report.discovery.xp}</small>}</>:r.filedAt!==undefined?<small data-wildlife-filed>{t(['観察報告済み','Observation filed','ほうこくずみ'])} · +{r.gold} G</small>:<p>{t(r.observedAt!==undefined?['観察した町の守り手に報告しよう。','Report to the keeper in the town where you watched.','かんさつした まちの ひとに ほうこく。']:['痕跡の先にある観察地点へ。','Follow the traces to the lookout.','あしあとを たどって かんさつちてんへ。'])}</p>}
  </>}
  <WildlifeAtlasPanel s={s} t={t} compact/>
 </section>
}


export function WildlifeAtlasPanel({s,t,compact=false}:{s:Adventure;t:Local;compact?:boolean}){
 const atlas=wildlifeAtlas(s),discovered=WILDLIFE_ATLAS.filter(v=>atlas[v.template]),patient=discovered.filter(v=>atlas[v.template].mode==='patient');
 const body=<><p className="sa-hint">{t(['報告した魔物をずっと記録。同じ種類をじっくり観察すると精密記録になります。各地域では週ごとに種類が入れ替わります。','Filed creatures remain in your atlas. Patient observation upgrades an entry. Species rotate weekly in each region.','ほうこくした まものを ずっと きろく。じっくり みると くわしく なります。まいしゅう しゅるいが かわります。'])}</p>
 <p data-wildlife-atlas-count={discovered.length}>{t(['発見','Discovered','はっけん'])} {discovered.length}/{WILDLIFE_ATLAS.length} · {t(['精密記録','Detailed records','くわしい きろく'])} {patient.length}/{WILDLIFE_ATLAS.length}</p>
 <progress aria-label={t(['発見した種類','Species discovered','はっけんした しゅるい'])} value={discovered.length} max={WILDLIFE_ATLAS.length} style={{width:'100%'}}/>
 <div style={{display:'grid',gap:8}}>{(Object.keys(BIOMES) as Biome[]).map(biome=><div key={biome}><strong>{t(BIOMES[biome].name)}</strong><div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:6}}>{WILDLIFE_ATLAS.filter(v=>v.biome===biome).map(({template})=>{
 const r=atlas[template];return <article key={template} data-wildlife-atlas-entry={template} data-wildlife-known={Boolean(r)} style={{border:'1px solid #52776b',borderRadius:7,padding:6,display:'grid',gap:4,minWidth:0,overflowWrap:'anywhere'}}>
 {r?<><img src={art(creatureArt(FOES[template]))} alt="" loading="lazy" style={{width:'100%',height:72,objectFit:'contain'}}/><strong>{t(FOES[template].name)}</strong><small>{t(r.mode==='patient'?['精密記録','Detailed','くわしい きろく']:['基本記録','Basic record','きほん きろく'])} · {r.day}{t(['日目','d','にちめ'])} · {hourAt(r.observedAt!)}:00</small><small>{t(wildlifeQuote(r.place,r.day,r.observedAt!,r.mode!).behavior)}</small></>:<><div aria-hidden style={{height:72,display:'grid',placeItems:'center',background:'#17312c',borderRadius:4,fontSize:24}}>?</div><small>{t(['未発見','Undiscovered','みはっけん'])}</small></>}
 </article>
 })}</div></div>)}</div></>;
 return compact?<details data-wildlife-atlas><summary>{t(['野生観察図鑑','Wildlife atlas','やせい かんさつずかん'])} · {discovered.length}/{WILDLIFE_ATLAS.length}</summary>{body}</details>:<section className="sa-panel" data-wildlife-atlas><h2>{t(['野生観察図鑑','Wildlife atlas','やせい かんさつずかん'])}</h2>{body}</section>;
}
