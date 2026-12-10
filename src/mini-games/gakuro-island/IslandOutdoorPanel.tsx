import {isOutdoorThemeFixture,OUTDOOR_THEME_NAMES} from './islandOutdoorThemeCatalog';
import React,{useMemo,useState} from 'react';
import {ISLAND_CATALOG_QUERY_LIMIT} from './islandCatalogSearch';
import {filterIslandOutdoorProps} from './islandOutdoorFilters';
import type {IslandPoint,IslandState} from './engine';
import type {IslandOutdoorHistoryCode} from './islandOutdoorHistory';
import {ISLAND_OUTDOOR_EDIT_ENERGY} from './islandOutdoorEdit';
import {OUTDOOR_FIXTURE_COSTS,type IslandOutdoorFixture,type IslandOutdoorFixtureId} from './islandOutdoorTopology';
import './islandOutdoorPanel.css';

export const OUTDOOR_FIXTURE_NAMES={
 ...OUTDOOR_THEME_NAMES,
 'low-fence':['低い木柵','Low wooden fence','ひくい きの さく'],
 'flower-planter':['花壇','Flower planter','かだん'],
 'wayfinding-sign':['道しるべ','Wayfinding sign','みちしるべ'],
 'outdoor-bench':['屋外ベンチ','Outdoor bench','そとの ベンチ'],
 'outdoor-lantern':['屋外ランタン','Outdoor lantern','そとの ランタン'],
} as const;
export const OUTDOOR_DIRECTION_LABELS=[['北','North','きた'],['東','East','ひがし'],['南','South','みなみ'],['西','West','にし']] as const;
export const OUTDOOR_DIRECTIONS=[[0,-1],[1,0],[0,1],[-1,0]] as const;
export type OutdoorTool=IslandOutdoorFixtureId|'rotate'|'remove'|'toggle-light';
export const outdoorLightLabel=(lit:boolean,lang:0|1|2)=>
 (lit?['ランタンを消す','Turn lantern off','ランタンを けす']:['ランタンをつける','Turn lantern on','ランタンを つける'])[lang];
const outdoorLightState=(lit:boolean,lang:0|1|2)=>
 (lit?['点灯中','On','ついている']:['消灯中','Off','きえている'])[lang];
type Lang=0|1|2;
export function outdoorFailure(code:IslandOutdoorHistoryCode,lang:Lang){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 switch(code){
  case 'occupied':return L('道・池・建物・住民の通り道などがあるため置けません。','An existing feature or walking route needs this tile.','みち・いけ・たてものや、じゅうみんの みちが あるよ。');
  case 'would-block':return L('島の通り道が途切れるため置けません。','This would cut off part of the island.','しまの みちが とおれなく なるよ。');
  case 'too-far':return L('選んだマスの隣に移動してください。','Move next to the selected tile.','その マスの となりに いこう。');
  case 'need-material':return L('木材や石が足りません。','You need more wood or stone.','もくざいや いしが たりないよ。');
  case 'need-energy':return L('エネルギーが足りません。','You need more energy.','エネルギーが たりないよ。');
  case 'limit':return L('屋外設備は12個まで置けます。','Your island can hold up to 12 fixtures.','そとに おけるのは 12こまでだよ。');
  case 'not-lantern':return L('ランタンだけ点灯・消灯できます。','Only lanterns can be switched on or off.','ランタンだけ つけたり けしたり できるよ。');
  case 'not-found':return L('このマスに設備はありません。','There is no fixture on this tile.','この マスには なにも ないよ。');
  case 'invalid-layout':return L('設備の配置が変わりました。再開して確認してください。','The layout changed. Reopen the island before editing.','ばしょが かわったよ。しまを ひらきなおしてね。');
  case 'no-history':return L('このプレイ中に戻せる操作はありません。','There is no edit to replay in this session.','この プレイでは もどせる そうさが ないよ。');
  case 'history-conflict':return L('設備の状態が変わったため操作できません。','The fixture changed, so this edit cannot be replayed.','どうぐの ようすが かわったから そうさ できないよ。');
  case 'material-full':return L('返却する材料を入れる空きがありません。','Make space for the returned materials.','もどる ざいりょうが はいる あきが ないよ。');
  case 'energy-full':return L('エネルギーの上限に達しているため戻せません。','Your energy is too full for the refund.','エネルギーが いっぱいで もどせないよ。');
  case 'away':return L('本島に戻ってから編集してください。','Return to the main island to edit.','しまに もどってから つくろう。');
  default:return L('空いている草地の隣で置けます。','Choose an open grass tile next to you.','あいている くさちの となりで おけるよ。');
 }
}
export function IslandOutdoorHistoryControls({lang,canUndo,canRedo,onUndo,onRedo,blocked}:{
 lang:Lang;canUndo:boolean;canRedo:boolean;onUndo:()=>void;onRedo:()=>void;blocked:boolean;
}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 return <div className="island-path-tools island-outdoor-history" role="group" aria-label={L('屋外設備の編集履歴','Outdoor edit history','そとの どうぐの りれき')}>
  <button type="button" data-outdoor-undo disabled={blocked||!canUndo} onClick={onUndo}>{L('元に戻す','Undo','もとに もどす')}</button>
  <button type="button" data-outdoor-redo disabled={blocked||!canRedo} onClick={onRedo}>{L('やり直す','Redo','やりなおす')}</button>
  <small>{L('このプレイ中の編集のみ','This play session only','この プレイの あいだだけ')}</small>
 </div>;
}
type Props={lang:Lang;state:IslandState;direction:number|null;tool:OutdoorTool;existing?:IslandOutdoorFixture;
 code?:IslandOutdoorHistoryCode;notice:string;blocked:boolean;onTile:(direction:number)=>void;onTool:(tool:OutdoorTool)=>void;
 onConfirm:()=>void;onCancel:()=>void;onBack:()=>void;onStudy:()=>void};
export function IslandOutdoorPanel({lang,state,direction,tool,existing,code,notice,blocked,onTile,onTool,onConfirm,onCancel,onBack,onStudy}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [query,setQuery]=useState('');
 const found=useMemo(()=>filterIslandOutdoorProps(query),[query]);
 const selected=isOutdoorThemeFixture(tool)?tool:'';
 const selectedOutside=selected!==''&&!found.includes(selected)?selected:null;
 const light=tool==='toggle-light';
 const confirmed=code==='placed'||code==='rotated'||code==='removed'||code==='lit'||code==='unlit';
 const materials=tool==='rotate'||tool==='remove'||light?{wood:0,stone:0}:OUTDOOR_FIXTURE_COSTS[tool];
 const energy=light?0:ISLAND_OUTDOOR_EDIT_ENERGY;
 const facing=OUTDOOR_DIRECTION_LABELS[(6-(existing?.rotation??0)-(tool==='rotate'?1:0))%4][lang];
 const text=light?outdoorLightLabel(Boolean(existing?.lit),lang):tool==='rotate'?L('90°回す','Rotate 90°','90° まわす'):tool==='remove'?L('撤去する','Remove','とりのぞく'):L('設置する','Place','おく');
 const nearby=(id:number):IslandPoint=>({x:state.position.x+OUTDOOR_DIRECTIONS[id][0],z:state.position.z+OUTDOOR_DIRECTIONS[id][1]});
 return <div className="island-outdoor-panel">
  <p>{L('オレンジは現在地、茶色い四角は屋外設備。隣のマスを選んで確認します。','Orange marks you, brown squares mark fixtures. Preview a neighboring tile before editing.','オレンジは いまの ばしょ、ちゃいろは そとの どうぐ。となりの マスを えらんでね。')}</p>
  <div className="island-path-tools" role="group" aria-label={L('隣のマス','Adjacent tiles','となりの マス')}>
   {OUTDOOR_DIRECTION_LABELS.map((names,i)=>{const p=nearby(i),fixture=state.outdoorFixtures?.find(o=>o.x===p.x&&o.z===p.z);return <button type="button" key={i} data-outdoor-tile={i} disabled={blocked} aria-pressed={direction===i} onClick={()=>onTile(i)}>{names[lang]} ({p.x}, {p.z}){fixture?' · '+OUTDOOR_FIXTURE_NAMES[fixture.fixture][lang]:''}</button>;})}
  </div>
  {direction!==null&&<div className="island-outdoor-preview">
   <div className="island-path-tools" role="group" aria-label={L('設備を選ぶ','Choose fixture','どうぐを えらぶ')}>
    {existing?<><strong>{OUTDOOR_FIXTURE_NAMES[existing.fixture][lang]}</strong>
     {existing.fixture==='outdoor-lantern'&&<button type="button" data-outdoor-tool="toggle-light" disabled={blocked} aria-pressed={light} onClick={()=>onTool('toggle-light')}>{outdoorLightLabel(Boolean(existing.lit),lang)}</button>}
     <button type="button" data-outdoor-tool="rotate" disabled={blocked} aria-pressed={tool==='rotate'} onClick={()=>onTool('rotate')}>{L('90°回す','Rotate 90°','90° まわす')}</button>
     <button type="button" data-outdoor-tool="remove" disabled={blocked} aria-pressed={tool==='remove'} onClick={()=>onTool('remove')}>{L('撤去','Remove','とりのぞく')}</button></>:
     (Object.keys(OUTDOOR_FIXTURE_NAMES) as IslandOutdoorFixtureId[]).filter(id=>!isOutdoorThemeFixture(id)).map(id=><button type="button" key={id} data-outdoor-tool={id} disabled={blocked} aria-pressed={tool===id} onClick={()=>onTool(id)}>{OUTDOOR_FIXTURE_NAMES[id][lang]}</button>)}
   </div>
   {!existing&&<div className="island-outdoor-search">
    <label>{L('飾りの名前やテーマで探す','Search by name or theme','かざりの なまえや テーマで さがす')}
     <input type="search" data-outdoor-search value={query} onChange={e=>setQuery(e.currentTarget.value)} maxLength={ISLAND_CATALOG_QUERY_LIMIT} autoComplete="off" disabled={blocked}/></label>
    <div><span aria-live="polite" data-outdoor-search-total={found.length}>{L(`${found.length}件`,found.length===1?'1 result':`${found.length} results`,`${found.length}けん`)}</span>
     {query&&<button type="button" data-outdoor-clear-search disabled={blocked} onClick={()=>setQuery('')}>{L('検索をクリア','Clear search','けんさくを やめる')}</button>}</div>
    <label>{L('テーマ別の屋外設備','Themed outdoor props','テーマべつの そとの どうぐ')} <select data-outdoor-theme value={selected} disabled={blocked} onChange={e=>{const id=e.currentTarget.value;if(isOutdoorThemeFixture(id))onTool(id);}}>
     <option value="" disabled>{L('シリーズを選ぶ','Select from a collection','シリーズを えらぶ')}</option>
     {selectedOutside&&<optgroup label={L('いま選択中（検索対象外）','Current selection (outside results)','いま えらんでいる かざり（けんさくの そと）')}><option value={selectedOutside}>{OUTDOOR_FIXTURE_NAMES[selectedOutside][lang]}</option></optgroup>}
     {Array.from(new Set(found.map(id=>OUTDOOR_FIXTURE_NAMES[id][lang].split(' · ')[0]))).map(group=>
       <optgroup key={group} label={group}>
        {found.filter(id=>OUTDOOR_FIXTURE_NAMES[id][lang].startsWith(group+' · ')).map(id=>
         <option value={id} key={id}>{OUTDOOR_FIXTURE_NAMES[id][lang]}</option>)}
       </optgroup>)}
    </select></label>
    {!found.length&&<small>{L('該当する飾りがありません。','No matching scenery props.','ぴったりの かざりが ないよ。')}</small>}
   </div>}
   {existing?.fixture==='outdoor-lantern'&&<p data-outdoor-lantern-state={existing.lit?'on':'off'}>
    {L('ランタン','Lantern','ランタン')}: <strong>{outdoorLightState(Boolean(existing.lit),lang)}</strong>
    {light&&<> → <strong>{outdoorLightState(!existing.lit,lang)}</strong></>}
   </p>}
   {tool!=='remove'&&!light&&<p>{L('プレビューの向き','Preview facing','みほんの むき')}: <strong>{facing}</strong></p>}
   <p>{L('木材','Wood','もくざい')} {state.inventory.wood}/{materials.wood} · {L('石','Stone','いし')} {state.inventory.stone}/{materials.stone} · {L('エネルギー','Energy','エネルギー')} {state.energy}/{energy}</p>
   {code&&!confirmed&&<p data-outdoor-failure={code}>{outdoorFailure(code,lang)}</p>}
   <div className="island-path-tools">
    <button type="button" data-outdoor-confirm onClick={onConfirm} disabled={blocked||!confirmed}>{text}</button>
    <button type="button" onClick={onCancel}>{L('キャンセル','Cancel','やめる')}</button>
   </div>
  </div>}
  <div className="island-path-tools">
   {!light&&state.energy<ISLAND_OUTDOOR_EDIT_ENERGY&&<button type="button" disabled={blocked} onClick={onStudy}>{L('問題でエネルギーを回復','Study to gain energy','もんだいで エネルギーを ふやす')}</button>}
   <button type="button" onClick={onBack}>{L('島の地図に戻る','Back to island map','しまの ちずに もどる')}</button>
  </div>
  {notice&&<p className="island-path-notice" role="status">{notice}</p>}
 </div>;
}
