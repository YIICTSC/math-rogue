import {henFacilities,henComfort,henPlan,HEN_PRICE} from './livestock';
import {seasonAt} from './journeyContent';
import {courierShifts} from './life';
import {addressKey} from './world';
import type {Garden,Adventure} from './state';
import type {Local,Send} from './ui';

function HenIcon({i}:{i:number}){
 return <svg width="43" height="43" viewBox="0 0 52 52" aria-hidden="true" style={{flex:'0 0 auto'}}>
  <ellipse cx="26" cy="44" rx="19" ry="3" fill="#000" opacity=".24"/>
  <path d="M17 36v7m12-7v7m-15 0h7m5 0h7" stroke="#cf9a50" strokeWidth="2.2" strokeLinecap="round"/>
  <path d="M11 26 4 15q10 0 17 10" fill={i?'#ac7645':'#bd8855'} stroke="#6e4932" strokeWidth="1.4"/>
  <path d="M10 29q1-10 13-11l8 1q-4-9 3-13 11-3 13 8l-4 13q-2 17-18 14-12 0-15-12Z" fill={i?'#d69459':'#e7c18b'} stroke="#76583e" strokeWidth="1.5"/>
  <path d="M35 7q-4-7 1-6 4 1 4 6 4-7 6-2 0 4-4 6" fill="#c66552"/>
  <path d="m46 16 6 3-6 3Z" fill="#e4a34c"/>
  <circle cx="42" cy="15" r="1.6" fill="#47382c"/>
  <path d="M15 28q9-6 20 1-3 8-13 7-5-1-7-8Z" fill={i?'#a66d45':'#c89c66'} stroke="#906949" strokeWidth="1"/>
 </svg>;
}
export function LivestockPanel({s,home,t,send}:{s:Adventure;home:Garden;t:Local;send:Send}){
 const {rack,nests,capacity}=henFacilities(home),h=home.hens;
 const town=addressKey(s.location),count=h?.count??0;
 const remaining=h?.cycle?Math.max(0,h.cycle.ready-s.time):0;
 const comfort=h?henComfort(h,s.time):0,plan=h?henPlan(h,s.time):null;
 const ready=!!h?.cycle&&remaining===0;
 const enabled=capacity>0;
 const action=(mode:'adopt'|'feed'|'collect',worker?:string)=>send({type:'livestock',mode,town,revision:s.revision,worker});
 return <details data-livestock="" style={{flexBasis:'100%',minWidth:0}}>
 <summary>{t(['庭の養鶏','Garden hens','にわの ようけい'])} · {t(['鶏','Hens','にわとり'])} {count} · {t(['卵','Eggs','たまご'])} {s.goods.egg} {ready?' · ✓':remaining?' · '+remaining+'h':''}</summary>
 <div style={{display:'grid',gap:8,paddingBlock:7}}>
 <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',background:'#263e37',border:'1px solid #63836b',borderRadius:8,padding:10}}>
  <div style={{display:'flex',gap:2}}>{Array.from({length:count},(_,i)=><HenIcon key={i} i={i}/>)}</div>
  <div style={{flex:'1 1 125px',minWidth:0}}>
  <strong>{t(['鶏の数','Flock','にわとりの かず'])} {count}/{capacity}</strong>
  <small style={{display:'block'}}>{t(['巣箱','Nests','すばこ'])} {nests} · {t(['エサ台','Feed rack','えさだい'])} {rack?'✓':'—'}</small>
  {h&&<div className="sa-inline" data-hen-comfort={comfort}><small>{t(['元気','Comfort','げんき'])}</small>
  <span aria-label={comfort+'/3'}>{['●','●','●'].map((dot,i)=><span key={i} style={{color:i<comfort?'#d8d795':'#72877d',marginRight:3}}>{dot}</span>)}</span></div>}
  </div>
 </div>
 {!enabled&&<strong>{t(['巣箱とエサ台を庭に置いてください。鶏と卵の記録は消えません。','Place a nest box and feed rack. Your flock and any eggs are preserved.','すばこと えさだいを おこう。にわとりと たまごは きえないよ。'])}</strong>}
 {count>capacity&&enabled&&<small>{t(['今の巣箱でも世話できますが、追加で飼うには巣箱と庭の拡張が必要です。','You can care for the existing flock; add nests and expand the yard to adopt more.','いまの にわとりの せわは できるよ。ふやすには すばこと にわが ひつよう。'])}</small>}
 <button type="button" data-hen-adopt="" disabled={!enabled||!!h?.cycle||count>=capacity||s.gold<HEN_PRICE} onClick={()=>action('adopt')}>{t(['鶏を1羽迎える','Adopt one hen','にわとりを いちわ むかえる'])} · {HEN_PRICE} G · 1h</button>
 {h&&plan&&<>
 <small>{t(seasonAt(s.time).name)} · {t(['世話後の次回産卵','Next laying cycle after care','せわの あとの つぎの たまご'])} {plan.hours}h · ×{plan.eggs}</small>
 {h.cycle?<><div data-hen-progress="" style={{display:'grid',gap:4}}><strong>{t(['今回の卵','Current clutch','いまの たまご'])} ×{h.cycle.eggs} · {ready?t(['集められます','Ready','とれるよ']):remaining+'h'}</strong><progress max={h.cycle.ready-h.cared} value={Math.min(h.cycle.ready-h.cared,s.time-h.cared)} style={{width:'100%'}}/></div>
 <button type="button" data-hen-collect="" disabled={!enabled||!ready} onClick={()=>action('collect')}>{t(['卵を集める','Collect eggs','たまごを あつめる'])} ×{h.cycle.eggs} · 1h · +3 XP</button>
 {ready&&enabled&&<details><summary>{t(['卵集めを頼む','Ask a friend to collect','ともだちに たのむ'])} · 1 G · 0h</summary><small>{t(['勤務中の友達は全施設の委任を合わせて1日1回。経験値は得ません。','Each on-duty friend can take one shared facility job per day. No XP from delegation.','ともだちひとり せわを たのめるのは いちにち いっかい。けいけんちは ふえないよ。'])}</small>
 {courierShifts(s).map(({person,time})=><button key={person.id} type="button" data-hen-worker={person.id} disabled={time!==s.time||s.gold<1} onClick={()=>action('collect',person.id)}>{t(person.name)} · {time===s.time?'1 G':'+'+(time-s.time)+'h'}</button>)}</details>}</>:
 <button type="button" data-hen-feed="" disabled={!enabled||s.goods.grain<count} onClick={()=>action('feed')}>{t(['エサを与えて巣を整える','Feed and tidy nests','えさを あげて すを ととのえる'])} · {t(['穀物','Grain','こくもつ'])} ×{count} ({s.goods.grain}) · 1h</button>}
 </>}
 <small>{t(['最大2羽。世話を続けると元気が戻り卵が1個多く採れます。季節で時間が変わり、旅をしても鶏がいなくなったり卵が消えたりしません。卵は販売するか食事メニューで卵スープに。','Up to two hens. Care restores comfort and earns one extra egg at full comfort. Seasons change timing; hens and laid eggs never disappear while travelling. Sell eggs or cook egg soup in Meals.','さいだい にわ。せわを つづけると げんきに なって たまごが ひとつ ふえるよ。たびを しても にわとりと たまごは きえないよ。たまごは うったり スープに したり できるよ。'])}</small>
 </div></details>;
}
