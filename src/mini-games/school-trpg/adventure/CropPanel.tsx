import {dailyPracticeBonusReady} from './lifePractice';
import {CROP_SPEC,CROP_TYPES,cropAssigned,cropCanSow,cropFacilities,cropPlan,cropStage,cropYield,type CropKind,type Crop} from './crops';
import {greenhouseBeds} from './household';
import {CropStageArt} from './CropStageArt';
import {seasonAt} from './journeyContent';
import {courierShifts} from './life';
import {addressKey,dayAt,hourAt} from './world';
import type {Garden,Adventure} from './state';
import type {Local,Send} from './ui';
import type {Text} from './content';

const STAGES:Text[]=[['芽が出た','Sprouted','めが でた'],['成長中','Growing','せいちょうちゅう'],['収穫可','Ready','とれる']];
export function CropPanel({s,home,t,send}:{s:Adventure;home:Garden;t:Local;send:Send}){
 const f=cropFacilities(home),crops=home.crops??[],protectedBeds=greenhouseBeds(home),hasGreenhouse=Object.values(home.roomSettings??{}).some(r=>r.purpose==='greenhouse');
 const action=(mode:'sow'|'water'|'harvest',kind:CropKind,crop?:Crop,worker?:string)=>send({type:'crop',mode,kind,town:addressKey(s.location),revision:s.revision,cropId:crop?.started,worker});
 const readyCount=crops.filter(c=>c.ready<=s.time&&cropAssigned(home,c)).length;
 return <details data-crop-panel="" style={{flexBasis:'100%',minWidth:0}}>
 <summary>{t(['季節の家庭菜園','Seasonal garden','きせつの かていさいえん'])} · {crops.length}/{f.capacity} · {t(SEASON_READY)} {readyCount}</summary>
 <div style={{display:'grid',gap:9,paddingBlock:7}}>
 <div style={{border:'1px solid #65856b',borderRadius:8,padding:9,background:'#294338'}}>
  <strong>{t(seasonAt(s.time).name)}</strong>
  <div style={{display:'flex',flexWrap:'wrap',gap:'4px 12px'}}><small>{t(['プランター','Planters','うえきばこ'])} {f.beds.length} · {t(['木苺の低木','Berry bushes','きいちご'])} {f.berries.length}</small><small>{t(['水場','Water source','みずば'])} {f.irrigation?'✓':'—'} · {t(['堆肥箱','Compost bin','たいひばこ'])} {f.compost?'✓':'—'} · {t(['収穫梯子','Orchard ladder','はしご'])} {f.ladder?'✓':'—'}</small></div>
  <small>{t(['雨・芽吹きの週は早く育ち、霜の週は時間がかかります。実り市の週に植えると＋1。堆肥箱は＋1、薬草の知識と収穫梯子は対応作物に＋1。','Sprout and shower weeks grow faster; frost takes longer. Harvest market adds one to the yield. Compost adds one, with herbalism or orchard ladder bonuses for matching crops.','めぶき・あめの しゅうは はやく そだち、しもは おそいよ。みのりいちに うえると＋1。たいひばこは＋1。くすりの ちしきと はしごは あう さくもつに＋1。'])}</small>
  {hasGreenhouse&&<small data-greenhouse-beds={protectedBeds.size} style={{display:'block',marginTop:5,color:'#d6eab4'}}>{t(['温室：屋根・閉じた扉・外向き窓と、同室の水場へ歩ける植木鉢が必要。霜の週の種まきで育成8時間短縮。適格区画','Greenhouse: roof, closed door, exterior window and walkable paths to water and planters in the same room. Sow in frost week to grow 8 hours sooner. Protected beds','おんしつ：やね、しまった とびら、そとの まど、みずばと うえきばこへ あるける へや。しもの しゅうは 8じかん はやく そだつよ。つかえる はたけ'])} {protectedBeds.size}</small>}
 </div>
 {!f.beds.length&&!f.berries.length&&<strong>{t(['木製プランターか木苺の低木を庭に設置してください。育成記録は残ります。','Place a planter or berry bush. Your existing growing crops are preserved.','うえきばこか きいちごを おこう。そだてた きろくは のこるよ。'])}</strong>}
 <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,155px),1fr))',gap:6}}>
  {CROP_TYPES.map(kind=>{const plan=cropPlan(s,home,kind);return <button key={kind} type="button" data-crop-sow={kind} data-greenhouse-protected={plan.protected?'true':undefined} disabled={!cropCanSow(home,kind)||s.goods.seed<1}
  onClick={()=>action('sow',kind)} style={{display:'flex',alignItems:'center',gap:5,textAlign:'left',minHeight:60,whiteSpace:'normal',padding:6}}>
  <CropStageArt kind={kind} stage={2} size={44}/><span><strong>{t(CROP_SPEC[kind].name)}</strong><br/><small>{t(['種まき','Sow','たねまき'])} · {plan.ready-plan.started}h · ×{cropYield(plan)}+{plan.protected&&<><br/>{t(['温室 −8h','Greenhouse −8h','おんしつ −8h'])}</>}</small></span></button>})}
 </div>
 <small>{t(['種1個と1時間で開始。プランターは穀物・薬草・根菜、木苺の低木は木苺。水やりで＋1（育成中に1回）。種の所持数','One seed and one hour per crop. Planters grow grain, herbs or vegetables; berry bushes grow berries. Water once before harvest for +1. Seeds held','たね ひとつと 1じかん。うえきばこに こくもつ・やくそう・こんさい、きいちごには きいちご。そだつ あいだに みずを いっかい あげると＋1。たね'])} {s.goods.seed}</small>
 <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,260px),1fr))',gap:7}}>{crops.map(crop=>{
 const stage=cropStage(crop,s.time),assigned=cropAssigned(home,crop),remaining=Math.max(0,crop.ready-s.time),ready=remaining===0;
 return <section data-crop-record={crop.started} key={crop.started} style={{border:'1px solid #6d8b73',borderRadius:8,padding:7,display:'grid',gap:5}}>
  <div style={{display:'flex',alignItems:'center',gap:7,minWidth:0}}><CropStageArt kind={crop.kind} stage={stage} size={58}/><div style={{flex:1,minWidth:0}}><strong>{t(CROP_SPEC[crop.kind].name)} · {t(STAGES[stage])}</strong><small style={{display:'block'}}>{t(['収穫予定','Harvest due','とれる ひ'])} {t(['日','Day','にち'])} {dayAt(crop.ready)} · {String(hourAt(crop.ready)).padStart(2,'0')}:00 {remaining?' ('+remaining+'h)':''} · ×{cropYield(crop)}</small>{crop.protected&&<small data-greenhouse-crop='true'>{t(['温室で種まき −8h','Greenhouse sowing −8h','おんしつで たねまき −8h'])}</small>}<progress max={crop.ready-crop.started} value={Math.min(crop.ready-crop.started,s.time-crop.started)} style={{width:'100%'}}/></div></div>
  {!assigned&&<small>{t(['畑の設備が外れています。設置し直せば収穫できます。','The plot is unavailable. Restore the matching planter or bush to resume.','はたけが ないよ。もとに もどせば とれるよ。'])}</small>}
  <div style={{display:'flex',gap:5,flexWrap:'wrap'}}>
   <button data-crop-water={crop.started} type="button" disabled={!assigned||!f.irrigation||crop.watered||ready} onClick={()=>action('water',crop.kind,crop)}>{t(crop.watered?['水やり済み','Watered','みずやりずみ']:['水をやる','Water','みずを あげる'])} {crop.watered?'✓':'· 1h · +1'}</button>
   <button data-crop-harvest={crop.started} type="button" disabled={!assigned||!ready} onClick={()=>action('harvest',crop.kind,crop)}>{t(['収穫','Harvest','しゅうかく'])} ×{cropYield(crop)+Number(dailyPracticeBonusReady(s,'farmer'))} · 1h · +3 XP</button>
  </div>
  {assigned&&ready&&<details><summary>{t(['収穫を頼む','Ask a friend to harvest','ともだちに たのむ'])} · 1 G · 0h</summary><small>{t(['施設の委任は1人1日1回まで。','One shared facility shift per friend per day.','ひとり いちにち いっかい。'])}</small>{courierShifts(s).map(({person,time})=><button key={person.id} type="button" data-crop-worker={person.id} disabled={s.gold<1||time!==s.time} onClick={()=>action('harvest',crop.kind,crop,person.id)}>{t(person.name)} · {time===s.time?'1 G':'+'+(time-s.time)+'h'}</button>)}</details>}
 </section>})}</div>
 <small>{t(['旅の間に育ち、熟しても消えません。収穫品は販売・薬草調合・食事に利用できます。既存の育苗トレーの収穫とは別です。','Crops grow during travel and never expire once ripe. Sell them, make tonics or cook meals. The original seedling-tray harvest remains independent.','たびの あいだも そだち、とれるように なっても きえないよ。うったり くすりや りょうりに したり できるよ。もとの なえどこは べつだよ。'])}</small>
 </div></details>;
}
const SEASON_READY:Text=['収穫可','Ready','とれる'];
