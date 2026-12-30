import {dailyPracticeBonusReady} from './lifePractice';
import {CROP_SPEC,CROP_TYPES,SEED_TRAIT,SEED_TRAITS,SEED_SELECTION_COST,canSelectSeed,cropAssigned,cropCanSow,cropFacilities,cropPlan,cropStage,cropYield,type CropKind,type Crop,type SeedTrait} from './crops';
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
 const action=(mode:'sow'|'water'|'harvest',kind:CropKind,crop?:Crop,worker?:string,selection?:SeedTrait)=>send({type:'crop',mode,kind,town:addressKey(s.location),revision:s.revision,cropId:crop?.started,worker,selection});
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
 <section data-seed-bank style={{border:'1px solid #65856b',borderRadius:8,padding:8,display:'grid',gap:5}}>
  <strong>{t(['採種と品種選び','Seed selection','たねとりと ひんしゅえらび'])}</strong>
  <small>{t(['水をやった作物の収穫時、収穫物2個を使って同じ作物の選抜種を1粒残せます。早育ち（育成−4時間）か豊作（収量＋1）。選抜種はこの家で1作物1粒まで、次の種まきで使い切ります。効果は重なりません。','When you harvest a watered crop yourself, use two units of that harvest to save one selected seed of the same crop. Choose an early seed (−4h) or abundant seed (+1 harvest). Keep one per crop at this home; sowing consumes it. Effects do not stack.','みずを あげた さくもつを とるとき、ふたつを つかって おなじ さくもつの たねを ひとつ のこせるよ。はやそだち（−4じかん）か ほうさく（＋1）。この いえに それぞれ ひとつ。まくと なくなるよ。こうかは かさならないよ。'])}</small>
  {CROP_TYPES.map(kind=>{const seed=home.seedBank?.[kind];if(!seed)return null;const plan=cropPlan(s,home,kind,seed);
   return <div data-seed-lot={kind} key={kind} style={{display:'flex',gap:6,alignItems:'center',flexWrap:'wrap',minWidth:0}}>
    <CropStageArt kind={kind} stage={2} size={38}/><div style={{flex:'1 1 140px',minWidth:0}}>
      <strong>{t(CROP_SPEC[kind].name)} · {t(SEED_TRAIT[seed.trait].name)} ×1</strong><small style={{display:'block'}}>{t(SEED_TRAIT[seed.trait].effect)} · {t(['種まき','Sown','たねまき'])} {dayAt(seed.source)} → {t(['選抜日','Selected day','たねとりの ひ'])} {dayAt(seed.selected)}</small>
    </div>
    <button type="button" data-crop-selected-sow={kind} data-seed-trait={seed.trait} disabled={!cropCanSow(home,kind)}
      onClick={()=>action('sow',kind,undefined,undefined,seed.trait)} style={{flex:'1 1 135px',whiteSpace:'normal',minHeight:40,padding:6}}>{t(['選抜種をまく','Sow selected seed','えらんだ たねを まく'])} · {plan.ready-plan.started}h · ×{cropYield(plan)}+{plan.protected&&<><br/>{t(['温室 −8h','Greenhouse −8h','おんしつ −8h'])}</>}</button>
   </div>})}
 </section>
 <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,260px),1fr))',gap:7}}>{crops.map(crop=>{
 const stage=cropStage(crop,s.time),assigned=cropAssigned(home,crop),remaining=Math.max(0,crop.ready-s.time),ready=remaining===0;
 return <section data-crop-record={crop.started} key={crop.started} style={{border:'1px solid #6d8b73',borderRadius:8,padding:7,display:'grid',gap:5}}>
  <div style={{display:'flex',alignItems:'center',gap:7,minWidth:0}}><CropStageArt kind={crop.kind} stage={stage} size={58}/><div style={{flex:1,minWidth:0}}><strong>{t(CROP_SPEC[crop.kind].name)} · {t(STAGES[stage])}</strong><small style={{display:'block'}}>{t(['収穫予定','Harvest due','とれる ひ'])} {t(['日','Day','にち'])} {dayAt(crop.ready)} · {String(hourAt(crop.ready)).padStart(2,'0')}:00 {remaining?' ('+remaining+'h)':''} · ×{cropYield(crop)}</small>{crop.selection&&<small data-crop-trait={crop.selection.trait} style={{display:'block',color:'#d6eab4'}}>{t(SEED_TRAIT[crop.selection.trait].name)} · {t(SEED_TRAIT[crop.selection.trait].effect)}</small>}{crop.protected&&<small data-greenhouse-crop='true'>{t(['温室で種まき −8h','Greenhouse sowing −8h','おんしつで たねまき −8h'])}</small>}<progress max={crop.ready-crop.started} value={Math.min(crop.ready-crop.started,s.time-crop.started)} style={{width:'100%'}}/></div></div>
  {!assigned&&<small>{t(['畑の設備が外れています。設置し直せば収穫できます。','The plot is unavailable. Restore the matching planter or bush to resume.','はたけが ないよ。もとに もどせば とれるよ。'])}</small>}
  <div style={{display:'flex',gap:5,flexWrap:'wrap'}}>
   <button data-crop-water={crop.started} type="button" disabled={!assigned||!f.irrigation||crop.watered||ready} onClick={()=>action('water',crop.kind,crop)}>{t(crop.watered?['水やり済み','Watered','みずやりずみ']:['水をやる','Water','みずを あげる'])} {crop.watered?'✓':'· 1h · +1'}</button>
   <button data-crop-harvest={crop.started} type="button" disabled={!assigned||!ready} onClick={()=>action('harvest',crop.kind,crop)}>{t(['収穫','Harvest','しゅうかく'])} ×{cropYield(crop)+Number(dailyPracticeBonusReady(s,'farmer'))} · 1h · +3 XP</button>
  </div>
  {assigned&&ready&&crop.watered&&<div data-seed-harvest={crop.started} style={{borderTop:'1px solid #65856b',paddingTop:5,display:'grid',gap:4}}>
   <small>{home.seedBank?.[crop.kind]?t(['この作物の選抜種は保管済みです。','You already have a selected seed for this crop.','この さくもつの たねは もう あるよ。']):t(['2個を使って選抜すると、残りを収穫できます。','Use two units for selection and harvest the rest.','ふたつを つかい、のこりを とれるよ。'])}</small>
   {SEED_TRAITS.map(trait=><button key={trait} type="button" data-crop-select={trait} data-crop-selection-id={crop.started}
    disabled={!canSelectSeed(home,crop,s.time)} onClick={()=>action('harvest',crop.kind,crop,undefined,trait)}
    style={{whiteSpace:'normal',minHeight:40,textAlign:'left',padding:6}}><strong>{t(SEED_TRAIT[trait].name)}</strong> · {t(SEED_TRAIT[trait].effect)} · {t(['収穫','Harvest','しゅうかく'])} ×{cropYield(crop)+Number(dailyPracticeBonusReady(s,'farmer'))-SEED_SELECTION_COST} · 1h · +3 XP</button>)}
  </div>}
  {assigned&&ready&&<details><summary>{t(['収穫を頼む','Ask a friend to harvest','ともだちに たのむ'])} · 1 G · 0h</summary><small>{t(['施設の委任は1人1日1回まで。','One shared facility shift per friend per day.','ひとり いちにち いっかい。'])}</small>{courierShifts(s).map(({person,time})=><button key={person.id} type="button" data-crop-worker={person.id} disabled={s.gold<1||time!==s.time} onClick={()=>action('harvest',crop.kind,crop,person.id)}>{t(person.name)} · {time===s.time?'1 G':'+'+(time-s.time)+'h'}</button>)}</details>}
 </section>})}</div>
 <small>{t(['旅の間に育ち、熟しても消えません。収穫品は販売・薬草調合・食事に利用できます。既存の育苗トレーの収穫とは別です。','Crops grow during travel and never expire once ripe. Sell them, make tonics or cook meals. The original seedling-tray harvest remains independent.','たびの あいだも そだち、とれるように なっても きえないよ。うったり くすりや りょうりに したり できるよ。もとの なえどこは べつだよ。'])}</small>
 </div></details>;
}
const SEASON_READY:Text=['収穫可','Ready','とれる'];
