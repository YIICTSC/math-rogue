import {OUTDOOR_FIXTURE_NAMES} from './IslandOutdoorPanel';
import type {IslandOutdoorFixtureId} from './islandOutdoorTopology';
import {useMemo,useState} from 'react';
import {getIslandForState,getTile,type IslandState} from './engine';
import {isIslandHighlandTile} from './islandHighlandTopology';
import {isIslandPondTile} from './islandPondTopology';
import {isIslandChannelTile} from './islandChannel';
import {PATH_STYLES,PATH_STYLE_IDS,type PathStyle} from './islandPathCatalog';
import {stageTerrainPlan,type TerrainPlanHistory,type TerrainPlanOp} from './terrainPlanActions';
import './islandPathPanel.css';

type Tool='pave'|'unpath'|'dig'|'fill'|'raise'|'lower'|'channel'|'unchannel'|'place'|'rotate'|'remove';
type Cell={point:{x:number;z:number};tool:Tool;style:PathStyle;fixture:IslandOutdoorFixtureId};
const key=({x,z}:Cell['point'])=>x+','+z;
const offsets=[-1,0,1].flatMap(z=>[-1,0,1].map(x=>({x,z})));
const tools:Record<Tool,readonly [string,string,string]>={
 pave:['道を敷く','Lay a path','みちを おく'],unpath:['道をはがす','Remove path','みちを はがす'],
 dig:['池を掘る','Dig a pond','いけを ほる'],fill:['池を埋める','Fill a pond','いけを うめる'],
 raise:['高台にする','Raise ground','たかく する'],lower:['平らに戻す','Level ground','たいらに する'],
 place:['屋外設備を置く','Place outdoor fixture','そとの どうぐを おく'],rotate:['屋外設備を回す','Rotate outdoor fixture','そとの どうぐを まわす'],remove:['屋外設備を撤去','Remove outdoor fixture','そとの どうぐを とりのぞく'],
 channel:['水路を掘る','Dig a channel','すいろを ほる'],unchannel:['水路を埋める','Fill the channel','すいろを うめる'],
};
export function islandTerrainPlanMessage(code:string,lang:0|1|2){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 if(code==='need-energy')return L('エネルギーが足りません。','Not enough energy.','エネルギーが たりないよ。');
 if(code==='no-material'||code==='need-material')return L('材料が足りません。','Not enough materials.','ざいりょうが たりないよ。');
 if(code==='energy-full'||code==='material-full')return L('返却するエネルギー・材料の空きがありません。','No room for the refund.','もどす エネルギーや ざいりょうの あきが ないよ。');
 if(code==='locked-style')return L('この舗装は暮らし相談で解放できます。','Unlock this paving at the guide hall.','この みちは くらしそうだんで つかえるよ。');
 if(code==='would-block')return L('通り道をふさぐため、この工事はできません。','This edit would block a route.','とおりみちが ふさがるから、ここでは こうじ できないよ。');
 if(code==='occupied')return L('このマスには建物や設備があります。','A building or fixture already occupies this tile.','この マスには たてものか どうぐが あるよ。');
 if(code==='too-far')return L('工事するマスの近くへ移動してください。','Move closer to the tile.','こうじする マスの そばに いこう。');
 if(code==='history-conflict')return L('この場所が変わったため工事履歴を使えません。','The site has changed; this edit cannot be replayed.','ばしょが かわったから、きろくを つかえないよ。');
 if(code==='remove-fall-first')return L('先に水路の滝を撤去してください。','Remove the waterfall first.','さきに たきを とりのぞこう。');
 return L('この工事は安全にできません。場所と順番を見直してください。','This edit is not safe. Check the tiles and order.','あんぜんに こうじ できないよ。ばしょや じゅんばんを かえよう。');
}
type Props={state:IslandState;lang:0|1|2;history:TerrainPlanHistory;blocked:boolean;notice:string;
 onApply:(ops:readonly TerrainPlanOp[]|'undo'|'redo')=>boolean;onStudy:()=>void;onBack:()=>void};
export function IslandTerrainPlan({state,lang,history,blocked,notice,onApply,onStudy,onBack}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [fixture,setFixture]=useState<IslandOutdoorFixtureId>('outdoor-bench');
 const [tool,setTool]=useState<Tool>('pave'),[style,setStyle]=useState<PathStyle>('dirt'),[cells,setCells]=useState<Cell[]>([]),[fill,setFill]=useState(false);
 const ops=useMemo(()=>{
  const result:TerrainPlanOp[]=[],channel=cells.filter(c=>c.tool==='channel');
  for(const {point,tool,style,fixture} of cells){
   if(tool==='channel'){if(key(channel[0].point)===key(point))result.push({kind:'channel',mode:'dig',cells:channel.map(c=>c.point)});}
   else if(tool==='pave'||tool==='unpath')result.push({kind:'path',point,style:tool==='pave'?style:null});
   else if(tool==='dig'||tool==='fill')result.push({kind:'pond',point,mode:tool});
   else if(tool==='place')result.push({kind:'outdoor',mode:tool,point,fixture});
   else if(tool==='rotate'||tool==='remove')result.push({kind:'outdoor',mode:tool,point});
   else if(tool==='raise'||tool==='lower')result.push({kind:'highland',point,mode:tool});
  }
  if(fill&&state.customChannel)result.unshift({kind:'channel',mode:'fill',cells:state.customChannel});
  return result;
 },[cells,fill,state.customChannel]);
 const preview=useMemo(()=>ops.length?stageTerrainPlan(state,history,ops):null,[state,ops,history]);
 const blockedStep=preview?.failedStep!==undefined?ops[preview.failedStep]:undefined;
 const blockedTiles=new Set(blockedStep?(blockedStep.kind==='channel'?blockedStep.cells:[blockedStep.point]).map(key):[]);
 const ready=preview?.code==='ready',next=ready?preview.state:state;
 const tileWorld=getIslandForState(state);
 const describe=(s:IslandState,p:Cell['point'])=>{
  const fixture=s.outdoorFixtures?.find(f=>f.x===p.x&&f.z===p.z);
  if(fixture)return OUTDOOR_FIXTURE_NAMES[fixture.fixture][lang]+(fixture.rotation?' · '+fixture.rotation*90+'°':'');
  const path=s.customPaths[key(p)];
  if(path)return PATH_STYLES[path].names[lang];
  if(isIslandChannelTile(s,p))return L('水路','Channel','すいろ');
  if(isIslandPondTile(s,p))return L('池','Pond','いけ');
  if(isIslandHighlandTile(s,p))return L('高台','Highland','たかだい');
  const tile=getTile(tileWorld,p.x,p.z);
  if(tile?.terrain==='grass')return L('草地','Grass','くさち');
  if(tile?.terrain==='river'||tile?.terrain==='sea')return L('水辺','Water','みずべ');
  return L('地面・設備','Ground or fixtures','じめん・どうぐ');
 };
 const charge=[{label:L('エネルギー','Energy','エネルギー'),count:state.energy-next.energy},
  {label:L('木材','Wood','もくざい'),count:state.inventory.wood-next.inventory.wood},
  {label:L('石','Stone','いし'),count:state.inventory.stone-next.inventory.stone}].filter(c=>c.count!==0);
 const reset=()=>{setCells([]);setFill(false);};
 return <section className="island-path-stencil" data-island-terrain-plan>
  <p>{L('道・水・高台・屋外設備の工事を並べ、まとめて確認できます。確定するまでは島も持ち物も変わりません。',
   'Plan paths, water, highlands and outdoor fixtures together. Nothing changes until you confirm.',
   'みち・みず・たかだい・そとの どうぐの こうじを えらぼう。きめるまで しまも もちものも そのままだよ。')}</p>
  <div className="island-path-tools" role="group" aria-label={L('工事の種類','Edit tools','こうじの しゅるい')}>
   {(Object.keys(tools) as Tool[]).map(t=><button key={t} type="button" data-terrain-tool={t} aria-pressed={t==='unchannel'?fill:tool===t} disabled={blocked||t==='unchannel'&&!state.customChannel} onClick={()=>{setTool(t);if(t==='unchannel')setFill(v=>!v);}}>{tools[t][lang]}</button>)}
   {tool==='pave'&&<label>{L('舗装の素材','Paving style','みちの ざいりょう')} <select value={style} onChange={e=>setStyle(e.target.value as PathStyle)} data-terrain-paving>
    {PATH_STYLE_IDS.map(p=><option value={p} key={p}>{PATH_STYLES[p].names[lang]}</option>)}</select></label>}
   {tool==='place'&&<label>{L('屋外設備','Outdoor fixture','そとの どうぐ')} <select value={fixture} onChange={e=>setFixture(e.target.value as IslandOutdoorFixtureId)} data-terrain-fixture>
    {(Object.keys(OUTDOOR_FIXTURE_NAMES) as IslandOutdoorFixtureId[]).map(id=><option value={id} key={id}>{OUTDOOR_FIXTURE_NAMES[id][lang]}</option>)}</select></label>}
  </div>
  {tool==='channel'&&<small>{L('水路は、隣接するマスを端から順に選んでください。','Select neighboring channel tiles in order from one end.','すいろは はしから となりの マスを じゅんに えらぼう。')}</small>}
  <div className="island-path-stencil-body">
   <div className="island-path-stencil-tiles" role="group" aria-label={L('近くの9マス','Nine nearby tiles','ちかくの 9マス')}>
    {offsets.map(({x,z})=>{
     const p={x:state.position.x+x,z:state.position.z+z},id=key(p),here=!x&&!z,c=cells.find(t=>key(t.point)===id);
     const before=describe(state,p),after=describe(next,p),pendingFill=fill&&isIslandChannelTile(state,p),edited=!!c||pendingFill;
     const change=ready&&before!==after?L('変更後：','After: ','こうじの あと：')+after:c?tools[c.tool][lang]:pendingFill?tools.unchannel[lang]:'';
     const hasFixture=next.outdoorFixtures?.some(f=>key(f)===id);
     const color=hasFixture?'#c58b56':after===PATH_STYLES[next.customPaths[id]]?.names[lang]?PATH_STYLES[next.customPaths[id]].color:
      isIslandPondTile(next,p)||isIslandChannelTile(next,p)?'#7acbe9':isIslandHighlandTile(next,p)?'#79a15c':here?'#f0bd6d':'#dce9c9';
     return <button key={id} type="button" data-path-stencil-cell={id} data-path-stencil-selected={edited} data-path-stencil-blocked={blockedTiles.has(id)} data-terrain-cell={`${x},${z}`} aria-pressed={edited} disabled={blocked||here||tool==='unchannel'}
      aria-label={`${x}, ${z} · ${here?L('足元','You','あしもと'):before}${change?' · '+change:''}`}
      onClick={()=>setCells(old=>c?old.filter(t=>key(t.point)!==id):[...old,{point:p,tool,style,fixture}])}>
      <span className="island-path-stencil-swatch" style={{background:color}}/>
      <small>{here?L('足元','You','あしもと'):before}</small>
      {change&&<small>{ready&&before!==after?'→ '+after:change}</small>}
     </button>;
    })}
   </div>
   <div className="island-path-detail">
    <p role="status" data-terrain-state={preview?.code??'empty'}>{ready?
     L('通り道の確認済み。すべての工事を確定できます。','Access checked. The full plan can be applied.','とおりみちを かくにんしたよ。まとめて こうじ できるよ。'):
     preview?(preview.failedStep!==undefined?`${preview.failedStep+1}. `:'')+islandTerrainPlanMessage(preview.code,lang):
     L('工事の種類を選び、マスを押してください。','Pick a tool and a tile.','こうじと マスを えらぼう。')}</p>
    <ol>{ops.map((op,i)=><li key={i}>{tools[op.kind==='path'?(op.style?'pave':'unpath'):op.kind==='channel'?(op.mode==='dig'?'channel':'unchannel'):op.mode][lang]}{
     op.kind==='channel'?` ×${op.cells.length}`:` · ${op.point.x+1}, ${op.point.z+1}`}{op.kind==='outdoor'&&op.mode==='place'?' · '+OUTDOOR_FIXTURE_NAMES[op.fixture][lang]:''}</li>)}</ol>
    {ready&&<small data-terrain-cost>{charge.map(({label,count})=>label+' '+(count>0?'−':'+')+Math.abs(count)).join(' · ')}</small>}
    <button type="button" data-terrain-apply disabled={blocked||!ready} onClick={()=>{if(onApply(ops))reset();}}>{L('工事をまとめて確定','Apply full plan','まとめて こうじする')}</button>
    <button type="button" data-terrain-clear disabled={blocked||!ops.length} onClick={reset}>{L('下書きを消す','Clear plan','したがきを けす')}</button>
    {preview?.code==='need-energy'&&<button type="button" onClick={onStudy}>{L('問題','Study','もんだい')}</button>}
   </div>
  </div>
  <div className="island-path-tools">
   <button type="button" data-terrain-undo disabled={blocked||!history.past.length} onClick={()=>{if(onApply('undo'))reset();}}>{L('工事一式を元に戻す','Undo full plan','こうじを まとめて もどす')}</button>
   <button type="button" data-terrain-redo disabled={blocked||!history.future.length} onClick={()=>{if(onApply('redo'))reset();}}>{L('工事一式をやり直す','Redo full plan','こうじを まとめて やりなおす')}</button>
   <button type="button" onClick={onBack}>{L('地図へ','Back to map','ちずへ')}</button>
  </div>
  {notice&&<p role="status" data-terrain-notice>{notice}</p>}
 </section>;
}
