import React from 'react';
import type {IslandPoint,IslandState} from './engine';
import type {IslandOutdoorEditCode} from './islandOutdoorEdit';
import {ISLAND_OUTDOOR_EDIT_ENERGY} from './islandOutdoorEdit';
import {OUTDOOR_FIXTURE_COSTS,type IslandOutdoorFixture,type IslandOutdoorFixtureId} from './islandOutdoorTopology';
import './islandOutdoorPanel.css';

const NAMES={
 'low-fence':['低い木柵','Low wooden fence','ひくい きの さく'],
 'flower-planter':['花壇','Flower planter','かだん'],
 'wayfinding-sign':['道しるべ','Wayfinding sign','みちしるべ'],
} as const;
const DIRECTIONS=[['北','North','きた'],['東','East','ひがし'],['南','South','みなみ'],['西','West','にし']] as const;
export const OUTDOOR_DIRECTIONS=[[0,-1],[1,0],[0,1],[-1,0]] as const;
export type OutdoorTool=IslandOutdoorFixtureId|'rotate'|'remove';
type Lang=0|1|2;
export function outdoorFailure(code:IslandOutdoorEditCode,lang:Lang){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 switch(code){
  case 'occupied':return L('道・池・建物・住民の通り道などがあるため置けません。','An existing feature or walking route needs this tile.','みち・いけ・たてものや、じゅうみんの みちが あるよ。');
  case 'would-block':return L('島の通り道が途切れるため置けません。','This would cut off part of the island.','しまの みちが とおれなく なるよ。');
  case 'too-far':return L('選んだマスの隣に移動してください。','Move next to the selected tile.','その マスの となりに いこう。');
  case 'need-material':return L('木材や石が足りません。','You need more wood or stone.','もくざいや いしが たりないよ。');
  case 'need-energy':return L('エネルギーが足りません。','You need more energy.','エネルギーが たりないよ。');
  case 'limit':return L('屋外設備は12個まで置けます。','Your island can hold up to 12 fixtures.','そとに おけるのは 12こまでだよ。');
  case 'not-found':return L('このマスに設備はありません。','There is no fixture on this tile.','この マスには なにも ないよ。');
  case 'invalid-layout':return L('設備の配置が変わりました。再開して確認してください。','The layout changed. Reopen the island before editing.','ばしょが かわったよ。しまを ひらきなおしてね。');
  case 'away':return L('本島に戻ってから編集してください。','Return to the main island to edit.','しまに もどってから つくろう。');
  default:return L('空いている草地の隣で置けます。','Choose an open grass tile next to you.','あいている くさちの となりで おけるよ。');
 }
}
type Props={lang:Lang;state:IslandState;direction:number|null;tool:OutdoorTool;existing?:IslandOutdoorFixture;
 code?:IslandOutdoorEditCode;notice:string;blocked:boolean;onTile:(direction:number)=>void;onTool:(tool:OutdoorTool)=>void;
 onConfirm:()=>void;onCancel:()=>void;onBack:()=>void;onStudy:()=>void};
export function IslandOutdoorPanel({lang,state,direction,tool,existing,code,notice,blocked,onTile,onTool,onConfirm,onCancel,onBack,onStudy}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const confirmed=code==='placed'||code==='rotated'||code==='removed';
 const materials=tool==='rotate'||tool==='remove'?{wood:0,stone:0}:OUTDOOR_FIXTURE_COSTS[tool];
 const facing=DIRECTIONS[(6-(existing?.rotation??0)-(tool==='rotate'?1:0))%4][lang];
 const text=tool==='rotate'?L('90°回す','Rotate 90°','90° まわす'):tool==='remove'?L('撤去する','Remove','とりのぞく'):L('設置する','Place','おく');
 const nearby=(id:number):IslandPoint=>({x:state.position.x+OUTDOOR_DIRECTIONS[id][0],z:state.position.z+OUTDOOR_DIRECTIONS[id][1]});
 return <div className="island-outdoor-panel">
  <p>{L('オレンジは現在地、茶色い四角は屋外設備。隣のマスを選んで確認します。','Orange marks you, brown squares mark fixtures. Preview a neighboring tile before editing.','オレンジは いまの ばしょ、ちゃいろは そとの どうぐ。となりの マスを えらんでね。')}</p>
  <div className="island-path-tools" role="group" aria-label={L('隣のマス','Adjacent tiles','となりの マス')}>
   {DIRECTIONS.map((names,i)=>{const p=nearby(i),fixture=state.outdoorFixtures?.find(o=>o.x===p.x&&o.z===p.z);return <button type="button" key={i} data-outdoor-tile={i} disabled={blocked} aria-pressed={direction===i} onClick={()=>onTile(i)}>{names[lang]} ({p.x}, {p.z}){fixture?' · '+NAMES[fixture.fixture][lang]:''}</button>;})}
  </div>
  {direction!==null&&<div className="island-outdoor-preview">
   <div className="island-path-tools" role="group" aria-label={L('設備を選ぶ','Choose fixture','どうぐを えらぶ')}>
    {existing?<><strong>{NAMES[existing.fixture][lang]}</strong>
     <button type="button" data-outdoor-tool="rotate" disabled={blocked} aria-pressed={tool==='rotate'} onClick={()=>onTool('rotate')}>{L('90°回す','Rotate 90°','90° まわす')}</button>
     <button type="button" data-outdoor-tool="remove" disabled={blocked} aria-pressed={tool==='remove'} onClick={()=>onTool('remove')}>{L('撤去','Remove','とりのぞく')}</button></>:
     (Object.keys(NAMES) as IslandOutdoorFixtureId[]).map(id=><button type="button" key={id} data-outdoor-tool={id} disabled={blocked} aria-pressed={tool===id} onClick={()=>onTool(id)}>{NAMES[id][lang]}</button>)}
   </div>
   {tool!=='remove'&&<p>{L('プレビューの向き','Preview facing','みほんの むき')}: <strong>{facing}</strong></p>}
   <p>{L('木材','Wood','もくざい')} {state.inventory.wood}/{materials.wood} · {L('石','Stone','いし')} {state.inventory.stone}/{materials.stone} · {L('エネルギー','Energy','エネルギー')} {state.energy}/{ISLAND_OUTDOOR_EDIT_ENERGY}</p>
   {code&&!confirmed&&<p data-outdoor-failure={code}>{outdoorFailure(code,lang)}</p>}
   <div className="island-path-tools">
    <button type="button" data-outdoor-confirm onClick={onConfirm} disabled={blocked||!confirmed}>{text}</button>
    <button type="button" onClick={onCancel}>{L('キャンセル','Cancel','やめる')}</button>
   </div>
  </div>}
  <div className="island-path-tools">
   {state.energy<ISLAND_OUTDOOR_EDIT_ENERGY&&<button type="button" disabled={blocked} onClick={onStudy}>{L('問題でエネルギーを回復','Study to gain energy','もんだいで エネルギーを ふやす')}</button>}
   <button type="button" onClick={onBack}>{L('島の地図に戻る','Back to island map','しまの ちずに もどる')}</button>
  </div>
  {notice&&<p className="island-path-notice" role="status">{notice}</p>}
 </div>;
}
