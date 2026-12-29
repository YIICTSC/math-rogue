import {BIOMES} from './content';
import {bulletinOffers,bulletinUsedToday} from './weatherBulletin';
import {WEATHER_STUDY_NAMES} from './weatherStudy';
import {dayAt,townAt,weatherAt,type Resident} from './world';
import type {Adventure} from './state';
import type {Local,Send} from './ui';

export function WeatherBulletinPanel({s,reader,t,send}:{s:Adventure;reader:Resident;t:Local;send:Send}){
 const local=s.fieldwork.weatherStudies?.[townAt(s.location).biome];
 const offers=bulletinOffers(s,reader),done=bulletinUsedToday(s),filed=Object.values(s.fieldwork.weatherBulletins??{}).filter(Boolean);
 return <section className="sa-memory" data-weather-bulletin style={{display:'grid',gap:8}}>
 <h3>{t(['地方気象通信','Regional weather bulletin','ちほう きしょう つうしん'])}</h3>
 <small>{t(['町はずれで観測した2つの地域の天候を比較し、地元の読師に届ける。異なる天候なら地域の役に立つ詳しい報告になる。','Compare field readings from two different regions and deliver them to a local reader. Contrasting conditions make a more useful bulletin.','まちはずれで しらべた ふたつの ちいきの てんきを くらべ、まちの ひとに とどけよう。'])}</small>
 {local&&<p>{t(townAt(local.place).name)} · {t(weatherAt(local.place,local.time))} · {t(WEATHER_STUDY_NAMES[local.method])}</p>}
 {!offers.length&&<p data-weather-bulletin-empty>{t(['この町の観測と、まだ届けていない他の地域の観測が必要です。','A reading from this town and a not-yet-filed reading from another region are needed.','この まちと べつの ちいきの きろくが ひつよう。'])}</p>}
 {offers.map(o=><article key={o.biome} data-weather-bulletin-source={o.biome} style={{display:'grid',gap:5,padding:8,border:'1px solid #8bb8ac',borderRadius:8}}>
  <strong>{t(BIOMES[o.biome].name)} · {t(townAt(o.source.place).name)}</strong>
  <small>{t(weatherAt(o.source.place,o.source.time))} · {t(WEATHER_STUDY_NAMES[o.source.method])} · {t(['第','Day ','だい'])}{dayAt(o.source.time)}</small>
  <span>{t(o.contrast?['対照的な天候','Contrasting conditions','ちがう てんき']:['近い天候','Similar conditions','にた てんき'])}</span>
  <button type="button" data-weather-bulletin-file={o.biome} disabled={!o.ready} onClick={()=>send({type:'weather-bulletin',source:o.biome,sourceTime:o.source.time,localTime:o.local.time,time:s.time,reader:reader.id})}>{t(['報告を届ける','Deliver bulletin','ほうこくを とどける'])} · +{o.gold} G · {t(['信用','Standing','しんよう'])} +{o.standing} · XP +{o.xp} · 1h</button>
 </article>)}
 {done&&<small data-weather-bulletin-done>{t(['本日の報告済み。明日また届けられます。','Today’s bulletin delivered. Available tomorrow.','きょうの ほうこくは おわり。あした また とどけよう。'])}</small>}
 {filed.length>0&&<small>{t(['報告済み地域数','Regions reported','ほうこくした ちいき'])} {filed.length}/6</small>}
 </section>;
}
