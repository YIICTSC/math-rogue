import {IslandFacilityMenu,IslandFacilityNotes} from './IslandFacilityMenu';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {IslandRecipeLearning} from './IslandRecipeLearning';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Cookie,Flame,Timer,ShoppingBasket} from 'lucide-react';
import {getConditions,ISLAND_ITEMS,type IslandPoint,type IslandState} from './engine';
import {limitMoveVector,movementCell,sweepFreeMovement} from './freeMovement';
import IslandStick from './IslandStick';
import {Preview} from './IslandKitchenVisual';
import {BAKERY_DISH_IDS,DISH_CATALOG,CROP_CATALOG,type DishId} from './farmCatalog';
import {PANTRY_STOCK,isPantryItem} from './islandKitchenFamilies';
import {FRUIT,isFruit} from './orchardData';
import {BAKERY_HOURS,BAKERY_SHOP,BAKING_SUPPLIES,PROOF_MINUTES,PROOF_OUTPUT,type BakingSupply} from './islandBakeryData';
import {BAKERY_DOOR,BAKERY_STATIONS,atBakeryStation,bakeryWalkable,bakeryView,type BakeryAction,type BakeryCode} from './islandBakeryActions';
import {FARM_SEASON_NAMES} from './islandFarmSeasons';
import {BAKERY_KEEPER,BAKERY_SEASON_ORDER,BAKERY_SHOWCASE,BAKERY_SHOWCASE_SEASONS,matchesBakerySeason} from './islandBakerySeason';
import './islandBakery.css';
import './islandDiningRoom.css';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandDiningTheme} from './IslandDiningTheme';
const keys:Record<string,readonly [number,number]>={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
const notices:Record<BakeryCode,readonly [string,string,string]>={
 bought:['材料を受け取りました。','Ingredients purchased.','ざいりょうを うけとったよ。'],
 mixed:['生地を仕込みました。工房を出ても発酵は続きます。','Dough mixed. It will proof even if you leave.','きじを つくったよ。こうぼうを でても はっこうするよ。'],
 collected:['発酵した生地を3つ受け取りました。','Collected 3 portions of proofed dough.','はっこうした きじを 3つ うけとったよ。'],
 baked:['焼き上がりました。焼いたパンは持ち物に入りました。','Baked and added to your bag.','やきあがったよ。もちものに はいったよ。'],
 unavailable:['今はこの操作ができません。','That action is unavailable.','いまは この そうさが できないよ。'],
 closed:['営業時間外です。仕込んだ生地は残ります。','The bakery is closed. Dough in progress is kept.','いまは しまっています。きじは そのままだよ。'],
 far:['作業台の隣まで歩いてください。','Walk beside the station first.','つくえの となりまで あるこう。'],
 space:['持ち物に空きがありません。','Your bag has no space.','もちものに あきが ないよ。'],
 money:['島コインが足りません。','Not enough Island coins.','しまコインが たりないよ。'],
 stock:['材料が足りません。','You’re missing ingredients.','ざいりょうが たりないよ。'],
 waiting:['まだ生地を受け取れません。','The dough isn’t ready to collect.','まだ きじを うけとれないよ。'],
 energy:['焼くためのエネルギーが1必要です。','Baking needs one energy.','やくには エネルギーが 1 いるよ。'],
 stale:['島の記録か時間が変わりました。','The island save or time changed.','しまの きろくか じかんが かわったよ。'],
 'save-failed':['保存できなかったため、材料も生地もそのままです。','Could not save. Ingredients and dough are unchanged.','ほぞん できなかったので、ざいりょうも きじも そのままです。'],
};
type Props={state:IslandState;lang:0|1|2;lowQuality:boolean;sound:boolean;paused:boolean;onAction:(p:IslandPoint,a:BakeryAction)=>BakeryCode;onBack:()=>void};
export function IslandBakery({state,lang,lowQuality,sound,paused,onAction,onBack}:Props){

 const exitThroughDoor=useIslandIndoorDoor(BAKERY_DOOR); const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [p,paint]=useState<IslandPoint>(BAKERY_DOOR),pose=useRef<IslandPoint>(BAKERY_DOOR);
 const stick=useRef({x:0,z:0}),pressed=useRef(new Set<string>());
 const [notice,setNotice]=useState<BakeryCode>();
 const stop=()=>{pressed.current.clear();stick.current={x:0,z:0};};

 useEffect(()=>{
  if(paused){stop();return;}
  let frame=0,last=performance.now();
  const release=(e:KeyboardEvent)=>{pressed.current.delete(e.code);};
  const down=(e:KeyboardEvent)=>{
   if(!Object.hasOwn(keys,e.code)||e.ctrlKey||e.metaKey||e.altKey||
      (e.target instanceof HTMLElement&&e.target.closest('select,input,textarea')))return;
   e.preventDefault();pressed.current.add(e.code);
  };
  const next=(now:number)=>{
   const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
   let x=0,z=0;
   for(const code of pressed.current){x+=keys[code][0];z+=keys[code][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z);
   if(v.x||v.z){if(exitThroughDoor(pose.current,v.x*dt*3.3,v.z*dt*3.3))return;const moved=sweepFreeMovement(pose.current,v.x*dt*3.3,v.z*dt*3.3,bakeryWalkable);
    if(moved.x!==pose.current.x||moved.z!==pose.current.z){pose.current=moved;paint(moved);}
   }
   frame=requestAnimationFrame(next);
  };
  window.addEventListener('keydown',down);window.addEventListener('keyup',release);window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',stop);frame=requestAnimationFrame(next);
  return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',release);window.removeEventListener('blur',stop);
   document.removeEventListener('visibilitychange',stop);cancelAnimationFrame(frame);stop();};
 },[paused]);
 const view=bakeryView(state),cell=movementCell(p);
 const station=(Object.keys(BAKERY_STATIONS) as Array<keyof typeof BAKERY_STATIONS>).find(key=>atBakeryStation(p,key));
 const [chosen,choose]=useState<DishId>('milkRoll'),[baked,setBaked]=useState<DishId>();
 const names={pantry:L('材料棚','Pantry','ざいりょうだな'),mixer:L('仕込み台','Mixing bench','しこみだい'),oven:L('石窯','Brick oven','いしがま')};
 const [breadType,setBreadType]=useState<'all'|'savory'|'sweet'>('all');
 const breadNames={all:L('すべて','All breads','すべて'),savory:L('食事パン','Savory breads','しょくじパン'),sweet:L('甘いパン','Sweet breads','あまいパン')};
 const optionsFor=(t:typeof breadType)=>BAKERY_DISH_IDS.filter(id=>t==='all'||(DISH_CATALOG[id].group==='sweet')===(t==='sweet'));
 const recipe=DISH_CATALOG[chosen],enough=recipe.ingredients.every(([id,n])=>state.inventory[id]>=n);
 const ingredient=(v:typeof recipe.ingredients[number][0])=>isFruit(v)?FRUIT[v].names[lang]:isPantryItem(v)?PANTRY_STOCK[v].names[lang]:Object.hasOwn(BAKING_SUPPLIES,v)?BAKING_SUPPLIES[v as BakingSupply].names[lang]:CROP_CATALOG[v as keyof typeof CROP_CATALOG]?.names[lang]??ISLAND_ITEMS[v].name;
 const act=(a:BakeryAction)=>{const result=onAction(pose.current,a);setNotice(result);if(result==='baked'&&a.kind==='bake')setBaked(a.dish);};
 const serial=state.bakery?.serial??0;
 const season=getConditions(state).season,order=BAKERY_SEASON_ORDER[season];
 const [seasonChoice,setSeasonChoice]=useState<{season:typeof season;dish:DishId}>();
 const currentChoice=seasonChoice?.season===season?seasonChoice.dish:undefined;
 const showcases=view.open&&currentChoice!==undefined&&matchesBakerySeason(season,currentChoice);
 useEffect(()=>{if(!view.open)setSeasonChoice(undefined);},[view.open]);
 const rollColor=['#d96567','#efbf55','#d88949','#76a66a'][BAKERY_SHOWCASE_SEASONS.indexOf(season)];
 const seasonalLabel=L('四季のパン便り','Seasonal bakehouse board','しきの パンだより');
 return <section className="island-bakery" data-island-bakery data-bakery-pos={cell.x+','+cell.z} data-bakery-pose={p.x.toFixed(3)+','+p.z.toFixed(3)} data-bakery-station={station??''} data-bakery-showcase={showcases?season:undefined}>
  <div className="island-bakery-map">
   <b><Cookie size={18}/> {L('朝やけパン工房','Sunrise Bakehouse','あさやけ パンこうぼう')}</b>
   <IslandRetailRoom3d kind="bakery" point={p} owner={state} avatar={state.avatar} wear={state.wardrobe?.wear} look={state.clothesWardrobe?.wear} hair={state.salonStyle?.look} active={station?['pantry','mixer','oven'].indexOf(station):-1}
    progress={Number(view.open)+(view.remaining===undefined?0:view.remaining===0?4:2)+(baked?8:0)+(showcases?16*(BAKERY_SHOWCASE_SEASONS.indexOf(season)+1):0)} lowQuality={lowQuality}
    label={L('材料棚、仕込み台、石窯のある3Dパン工房','3D bakehouse with pantry, mixing bench and oven','ざいりょうだな、しこみだい、いしがまの ある 3D こうぼう')}
    fallback={<svg viewBox="0 0 280 240" role="img" aria-label={L('材料棚、仕込み台、石窯のあるパン工房','Bakehouse with pantry, mixing bench and oven','ざいりょうだな、しこみだい、いしがまの ある こうぼう')}>
    <rect width="280" height="240" rx="13" fill="#f2cca5"/>
    {Array.from({length:42},(_,i)=><rect key={i} x={i%7*40+1} y={Math.floor(i/7)*40+1} width="38" height="38" rx="5" fill={i%2?'#ddb88f':'#edc79c'}/>)}
    <path d="M10 8h260v8H10z" fill="#aa7461"/><rect x="121" y="201" width="38" height="38" rx="6" fill="#b36f58"/>
    <g transform="translate(60 60)"><rect x="-19" y="-22" width="38" height="42" rx="5" fill="#855749"/><path d="M-16 -7h32m-32 13h32" stroke="#dbb07c" strokeWidth="2"/><path d="M-12-10v-8h9v8m7 0v-8h7v8" fill="#f6dfbc"/><circle cx="3" cy="0" r="5" fill="#ecb95e"/><rect x="-12" y="11" width="21" height="5" rx="2" fill="#cedca0"/></g>
    <g transform="translate(140 60)"><rect x="-19" y="-12" width="38" height="29" rx="5" fill="#72584e"/><rect x="-19" y="-15" width="38" height="12" rx="4" fill="#fae6bf"/><path d="M-11-5q11 17 22 0Z" fill="#6d9b91"/><ellipse cx="0" cy="-5" rx="10" ry="4" fill="#ebc883"/>{view.remaining===0&&<path d="M0-13v-7m8 9l5-5m-21 5l-5-5" stroke="#f2f4bf" strokeWidth="2" strokeLinecap="round"/>}</g>
    <g transform="translate(220 60)"><path d="M-18 16V-5A18 18 0 0 1 18-5v21z" fill="#a56558" stroke="#784b40" strokeWidth="2"/><path d="M-12 11V0a12 12 0 0 1 24 0v11" fill="#634738"/><path d="M-8 6q3-2 4-8q6 3 5 8q3-2 5-5q4 7-1 8H-7z" fill="#e8a348"/><path d="M-19 14h38" stroke="#edceae" strokeWidth="3"/></g>
    {view.open&&<g data-bakery-keeper-map aria-hidden="true" transform={`translate(${(BAKERY_KEEPER.x+.5)*40} ${(BAKERY_KEEPER.z+.5)*40})`}><ellipse cy="8" rx="9" ry="3" fill="#6b4d3c" opacity=".3"/><rect x="-7" y="0" width="14" height="11" rx="5" fill="#86675b"/><circle cy="-4" r="7" fill="#edbf9f"/><path d="M-8-9a8 7 0 0 1 16 0v2h-16Z" fill="#fff1d3"/></g>}
    <g aria-hidden="true" transform={`translate(${(BAKERY_SHOWCASE.x+.5)*40} ${(BAKERY_SHOWCASE.z+.5)*40})`}>
     <rect x="-16" y="-7" width="32" height="17" rx="4" fill="#b78862"/>
     {showcases&&<><ellipse cy="1" rx="13" ry="6" fill="#fff1d0"/><ellipse cy="-2" rx="9" ry="5" fill={rollColor}/><path d="M-4-5l3 4m3-5 3 4" stroke="#ffe3a6" strokeWidth="2"/></>}
    </g>
    <g transform={'translate('+(p.x*40+20)+' '+(p.z*40+20)+')'} aria-hidden="true"><IslandIndoorMarker avatar={state.avatar} lang={lang} x={0} z={0}/></g>
   </svg>}/>
   <IslandDiningTheme kind="bakery" lang={lang} enabled={sound&&view.open&&!paused}/>
   <IslandStick disabled={paused} label={L('工房を歩く','Walk in bakehouse','こうぼうを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-bakery-content">
   <IslandFacilityNotes><p><Timer size={16}/> {BAKERY_HOURS.open}:00–{BAKERY_HOURS.close}:00 · {view.open?L('営業中','Open','あいています'):L('営業時間外','Closed','しまっています')}</p>
   {view.open&&<p data-bakery-keeper>{L('パン職人のこむぎ：今の季節に合うパンを、仕込み台の横で一緒に探そう。','Komugi the baker: Come to the mixing bench and find a bread for this island season.','パンやの こむぎ：しこみだいの よこで、きせつに あう パンを さがそう。')}</p>}
   <p>{L('材料棚 → 仕込み台 → 石窯。生地は工房を出ても発酵します。','Pantry → mixing bench → oven. Dough proofs while you are away.','ざいりょうだな → しこみだい → いしがま。こうぼうを でても はっこうするよ。')}</p>
   <p data-bakery-made-count={BAKERY_DISH_IDS.filter(id=>state.recipeJournal?.made.includes(id)).length}>{L('作ったパンの記録：','Breads baked: ','やいた パンの きろく：')}{BAKERY_DISH_IDS.filter(id=>state.recipeJournal?.made.includes(id)).length} / {BAKERY_DISH_IDS.length}</p>
   <p className="island-bakery-inventory">{BAKERY_SHOP.map(i=><span key={i}>{BAKING_SUPPLIES[i].names[lang]} {state.inventory[i]}</span>)}<span>{BAKING_SUPPLIES.proofedDough.names[lang]} {state.inventory.proofedDough}</span></p></IslandFacilityNotes>
   <p data-bakery-dough={view.remaining===undefined?'empty':view.remaining?'rising':'ready'}>{view.remaining===undefined?L('仕込みなし','No dough in progress','しこみ なし'):view.remaining?L('発酵中 · あと '+view.remaining+'分','Proofing · '+view.remaining+' min left','はっこうちゅう · あと '+view.remaining+'ふん'):L('生地がふくらみました','Dough is ready','きじが ふくらんだよ')}</p>
   {!station&&<p>{L('使いたい作業台の下側か隣まで歩こう。','Walk to the station you want to use.','つかいたい つくえの となりまで あるこう。')}</p>}
   <IslandFacilityMenu status={<p role="status" className="bakery-notice">{notice&&notices[notice][lang]}</p>} lang={lang} rows={[...(["pantry","mixer","oven"] as const).map(id=>({id,label:names[id]})),{id:"season",label:seasonalLabel,independent:true}]} nearby={station?["pantry","mixer","oven"].indexOf(station):-1} closed={!view.open}>{(selection)=>selection===3?<div className="island-bakery-actions" data-bakery-season={season}>
    {!view.open?<p>{L('パン便りは営業時間中に見られます。','The board is available during opening hours.','パンだよりは おみせが あいている ときに みられるよ。')}</p>:station!=='mixer'?<p>{L('工房に戻り、仕込み台の隣まで歩くと、こむぎとパンを選べます。','Return to the room and walk beside the mixing bench to choose a bread with Komugi.','こうぼうに もどり、しこみだいの となりまで あるこう。')}</p>:<>
     <p><strong>{FARM_SEASON_NAMES[season][lang]}</strong> · {L('今日のおすすめ食材：','Featured ingredient: ','きょうの おすすめ：')}<b>{CROP_CATALOG[order.crop].names[lang]}</b></p>
     <p>{L('材料を見比べて、おすすめ食材が入るパンを選ぼう。','Compare the ingredients and choose a recipe using the featured crop.','ざいりょうを くらべて、この やさいや くだものが はいる パンを えらぼう。')}</p>
     <div className="island-bakery-season-choices">{order.choices.map(dish=><button type="button" key={dish} data-bakery-season-choice={dish} aria-pressed={currentChoice===dish} disabled={paused} onClick={()=>setSeasonChoice({season,dish})}>
      <strong>{DISH_CATALOG[dish].names[lang]}</strong><small>{DISH_CATALOG[dish].ingredients.map(([id,n])=>ingredient(id)+' ×'+n).join(' ＋ ')}</small>
     </button>)}</div>
     {currentChoice&&<p role="status" data-bakery-season-result={showcases?'match':'retry'}>{showcases?L('ぴったり！工房の試食台に見本を並べました。','That matches! A sample is now on the bakery display.','ぴったり！ こうぼうの だいに みほんを ならべたよ。'):L('材料の欄におすすめ食材があるか、もう一度見てみよう。','Look for the featured crop in the ingredient lists and try again.','ざいりょうの なかに おすすめが あるか、もういちど みてみよう。')}</p>}
     {showcases&&currentChoice&&<button type="button" data-bakery-season-select disabled={paused} onClick={()=>{setBreadType('all');choose(currentChoice);}}>{chosen===currentChoice?L('石窯の献立にセット済み','Selected at the oven','いしがまに セットずみ'):L('石窯の献立にセット','Select this recipe at the oven','いしがまに セット')}</button>}
     <small>{L('見本だけなので、材料・コイン・エネルギーは使いません。焼くときだけ通常の材料が必要です。','The display is free and uses no ingredients, coins, or energy. Baking still needs the usual ingredients.','みほんは むりょう。ざいりょう・コイン・エネルギーは つかわないよ。やく ときは いつもの ざいりょうが いるよ。')}</small>
    </>}
   </div>:<>{station&&<div className="island-bakery-actions">
    <h3>{station==='pantry'?<ShoppingBasket size={17}/>:station==='oven'?<Flame size={17}/>:<Cookie size={17}/>} {names[station]}</h3>
    {station==='pantry'&&BAKERY_SHOP.map(i=><button type="button" key={i} data-bakery-buy={i} disabled={!view.open} onClick={()=>act({kind:'buy',item:i,serial})}>{BAKING_SUPPLIES[i].names[lang]} · {BAKING_SUPPLIES[i].price} {L('島コイン','coins','しまコイン')}</button>)}
    {station==='mixer'&&<>
     <p>{L('小麦粉2＋ミルク1 → 生地'+PROOF_OUTPUT+'つ（島の時間で'+PROOF_MINUTES+'分）','2 flour + 1 milk → '+PROOF_OUTPUT+' dough portions ('+PROOF_MINUTES+' island minutes)','こむぎこ 2＋ミルク 1 → きじ '+PROOF_OUTPUT+'つ（しまの じかんで '+PROOF_MINUTES+'ふん）')}</p>
     <button type="button" data-bakery-mix disabled={!view.open||view.remaining!==undefined} onClick={()=>act({kind:'mix',serial})}>{L('生地を仕込む','Mix dough','きじを しこむ')}</button>
     <button type="button" data-bakery-collect disabled={!view.open||view.remaining!==0} onClick={()=>act({kind:'collect',serial})}>{L('生地を受け取る','Collect dough','きじを うけとる')}</button>
    </>}
    {station==='oven'&&<>
     <div className="island-path-tools" role="group" aria-label={L('パンの種類','Bread categories','パンの しゅるい')}>
      {(['all','savory','sweet'] as const).map(t=><button type="button" key={t} data-bakery-category={t} aria-pressed={breadType===t} onClick={()=>{const shown=optionsFor(t);setBreadType(t);if(!shown.includes(chosen))choose(shown[0]);}}>{breadNames[t]}</button>)}
     </div>
     <label>{L('焼くパン','Bake a recipe','やく パン')} <select data-bakery-dish value={chosen} onChange={e=>choose(e.target.value as DishId)}>{optionsFor(breadType).map(id=><option key={id} value={id}>{DISH_CATALOG[id].names[lang]}</option>)}</select></label>
     <small>{recipe.ingredients.map(([id,n])=>ingredient(id)+' ×'+n).join(' ＋ ')} · {L('エネルギー1','1 energy','エネルギー 1')}</small>
     <IslandRecipeLearning dish={chosen} servings={1} lang={lang} itemName={ingredient}/>
     <button type="button" data-bakery-bake disabled={!view.open||!enough||!state.energy} onClick={()=>act({kind:'bake',dish:chosen,serial})}>{L('石窯で焼く','Bake in the oven','いしがまで やく')}</button>
    </>}
   </div>}</>}</IslandFacilityMenu>
   {baked&&<div className="island-bakery-finished" data-bakery-finished={baked}><Preview dish={baked} label={DISH_CATALOG[baked].names[lang]} lang={lang} lowQuality={lowQuality}/></div>}

   <button type="button" data-bakery-leave onClick={()=>{stop();onBack();}}><ArrowLeft size={16}/>{L('建物の外へ','Go outside','たてものの そとへ')}</button>
  </div>
 </section>;
}
