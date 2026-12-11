import React,{lazy,Suspense,useCallback,useEffect,useRef,useState} from 'react';
import type {LanguageMode} from '../../types';
import {sandboxItemName} from '../MachineryInspector';
import {relativeMove} from '../worldViewMath';
import {blockAt,playerHeight,VOXEL_COLORS,miningCost,type Block} from '../voxel';
import {CATALOG_BLOCKS} from '../voxelCatalog';
import type {ProjectTrial} from './projectTrial';
import type {RaceTrialMarker} from './raceTrial';
import './projectTrialPanel.css';

const WorldScene=lazy(()=>import('../WorldScene3D'));
type TrialPanelProps={trial:ProjectTrial;languageMode?:LanguageMode;title:string;onBack:()=>void;
  race?:Readonly<{active:boolean;tick:()=>boolean;markers:readonly RaceTrialMarker[];readProgress:()=>Readonly<{passedCheckpoints:number;finished:boolean}>;hud:React.ReactNode}>;
};
type Direction=[number,number];
const keys:Record<string,Direction>={w:[0,-1],ArrowUp:[0,-1],s:[0,1],ArrowDown:[0,1],a:[-1,0],ArrowLeft:[-1,0],d:[1,0],ArrowRight:[1,0]};
const favorites:Block[]=['plank','stone','wood','dirt'];
const aimDirections:Direction[]=[[0,-1],[1,0],[0,1],[-1,0]];
const neighborhood=Array.from({length:81},(_,i)=>({dx:i%9-4,dz:Math.floor(i/9)-4}));

function raceStartFacing(markers:readonly RaceTrialMarker[]|undefined):number{
  const start=markers?.find(marker=>marker.kind==='spawn')?.at;
  const next=markers?.find(marker=>marker.kind==='checkpoint')?.at;
  return start&&next?Math.atan2(next.x-start.x,start.z-next.z)/(Math.PI/2):0;
}

class SceneBoundary extends React.Component<{onFailure:()=>void;children:React.ReactNode},{failed:boolean}>{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  componentDidCatch(){this.props.onFailure();}
  render(){return this.state.failed?null:this.props.children;}
}

export function ProjectTrialPanel({trial,languageMode,title,onBack,race}:TrialPanelProps){
  const text=(ja:string,en:string,hi:string)=>languageMode==='ENGLISH'?en:languageMode==='HIRAGANA'?hi:ja;
  const world=trial.world, id=world.hostId??'', player=world.players[id];
  const [view,setView]=useState<'3d'|'2d'>('3d');
  const [webglFailed,setWebglFailed]=useState(false);
  const [facing,setFacing]=useState(()=>raceStartFacing(race?.markers));
  useEffect(()=>{if(race?.markers)setFacing(raceStartFacing(race.markers));},[race?.markers]);
  const [direction,setDirection]=useState<Direction>([0,-1]);
  const [chosen,setChosen]=useState<Block>('plank');
  const [status,setStatus]=useState<'idle'|'gathered'|'placed'|'blocked'>('idle');
  const [,render]=useState(0);
  const [editCooling,setEditCooling]=useState(false);
  const editTimer=useRef<number|undefined>(undefined);
  useEffect(()=>()=>window.clearTimeout(editTimer.current),[]);
  const keysDown=useRef(new Map<string,Direction>());
  const pointer=useRef<Direction|null>(null);
  const tickCallback=useRef<()=>void>(()=>{});
  const failed3d=useCallback(()=>{setWebglFailed(true);setView('2d');},[]);
  const move=(dx:number,dz:number)=>{
    if(!player||!(dx||dz)||(race&&!race.active))return;
    const step=view==='3d'?relativeMove(dx,dz,facing):{dx,dy:dz};
    const magnitude=Math.hypot(step.dx,step.dy);
    const axis:Direction=Math.abs(step.dx)>Math.abs(step.dy)?[Math.sign(step.dx),0]:[0,Math.sign(step.dy)];
    setDirection(prev=>prev[0]===axis[0]&&prev[1]===axis[1]?prev:axis);
    const stride=race?.active ? .45 : .32;
    if(trial.submit({type:'voxel-move',dx:stride*step.dx/magnitude,dy:stride*step.dy/magnitude}))render(v=>v+1);
  };
  const jump=()=>{if(race?.active&&trial.submit({type:'voxel-jump'}))render(v=>v+1);};
  const raceRef=useRef(race);
  raceRef.current=race;
  const jumpRef=useRef(jump);
  jumpRef.current=jump;
  tickCallback.current=()=>{
    if(pointer.current){move(...pointer.current);}
    else {
    const held=[...keysDown.current.values()];
    if(held.length)move(Math.sign(held.reduce((sum,dir)=>sum+dir[0],0)),Math.sign(held.reduce((sum,dir)=>sum+dir[1],0)));
    }
    if(race?.active&&race.tick())render(v=>v+1);
  };
  useEffect(()=>{
    const reset=()=>{keysDown.current.clear();pointer.current=null;};
    const keyDown=(e:KeyboardEvent)=>{
      const target=e.target;
      if(e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented||
        (target instanceof HTMLElement&&(target.isContentEditable||target.closest('input,select,textarea,[role="combobox"]'))))return;
      if(raceRef.current?.active&&e.code==='Space'&&!(target instanceof HTMLElement&&target.closest('button,a[href],[contenteditable=true]'))){e.preventDefault();if(!e.repeat)jumpRef.current();return;}
      const key=e.key.length===1?e.key.toLowerCase():e.key;
      if(!Object.hasOwn(keys,key))return;
      e.preventDefault();
      if(!e.repeat){keysDown.current.set(key,keys[key]);tickCallback.current();}
    };
    const keyUp=(e:KeyboardEvent)=>keysDown.current.delete(e.key.length===1?e.key.toLowerCase():e.key);
    const step=window.setInterval(()=>tickCallback.current(),raceRef.current?50:75);
    window.addEventListener('keydown',keyDown);window.addEventListener('keyup',keyUp);
    window.addEventListener('blur',reset);document.addEventListener('visibilitychange',reset);
    return ()=>{window.clearInterval(step);window.removeEventListener('keydown',keyDown);window.removeEventListener('keyup',keyUp);window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',reset);reset();};
  },[trial]);

  if(!player)return <section className="rpg-project-trial"><p>{text('試運転を開始できません。','The test run could not start.','しうんてんを はじめられません。')}</p><button type="button" onClick={onBack}>{text('戻る','Back','もどる')}</button></section>;
  const x=Math.floor(player.position3D?.x??player.x),z=Math.floor(player.position3D?.z??player.y);
  const y=Math.floor(playerHeight(world,player)+.05);
  const target={x:x+direction[0],z:z+direction[1]};
  const occupied=blockAt(world,target.x,y,target.z);
  const lower=occupied?y:y-1;
  const mine=blockAt(world,target.x,lower,target.z);
  const rules=world.creativeScenario?.rules;
  const infinite=rules?.materials==='infinite';
  const bag=player.life?.bag??{};
  const available=infinite?favorites:CATALOG_BLOCKS.filter(block=>(bag[block]??0)>0);
  const selected=available.includes(chosen)?chosen:available[0];
  const allowPlace=trial.canPlace;
  const allowBreak=trial.canGather;
  function edit(type:'voxel-break'|'voxel-place'){
    if(editCooling)return;
    if(type==='voxel-place'&&(!selected||occupied||!allowPlace))return;
    if(type==='voxel-break'&&(!mine||!allowBreak))return;
    const from=world.voxels?.revision;
    const accepted=trial.submit(type==='voxel-break'?
      {type,x:target.x,y:lower,z:target.z}:
      {type,x:target.x,y,z:target.z,block:selected});
    const changed=accepted&&from!==world.voxels?.revision;
    if(changed){
      setEditCooling(true);
      window.clearTimeout(editTimer.current);
      editTimer.current=window.setTimeout(()=>setEditCooling(false),250);
    }
    setStatus(changed?(type==='voxel-break'?'gathered':'placed'):'blocked');
    render(v=>v+1);
  }
  const directionLabel=(d:Direction)=>d[0]<0?text('左','Left','ひだり'):d[0]>0?text('右','Right','みぎ'):d[1]<0?text('前','Forward','まえ'):text('後ろ','Back','うしろ');
  const map=(
    <div className="trial-grid" aria-label={text('近くのマップ','Nearby map','ちかくの マップ')}>
      {neighborhood.map(({dx,dz})=>{
        const me=dx===0&&dz===0,active=dx===direction[0]&&dz===direction[1],adjacent=Math.abs(dx)+Math.abs(dz)===1;
        const block=blockAt(world,x+dx,y,z+dz)??blockAt(world,x+dx,y-1,z+dz);
        const color=block?VOXEL_COLORS[block]??'#829775':'#233d54';
        const marker=race?.markers.find(m=>Math.floor(m.at.x)===x+dx&&Math.floor(m.at.z)===z+dz);
        return <button key={dx+':'+dz} type="button" disabled={!adjacent} aria-label={me?text('自分','Player','じぶん'):adjacent?directionLabel([dx,dz]):undefined}
          aria-pressed={adjacent?active:undefined} data-player={me} data-target={active} onClick={()=>setDirection([dx,dz])}
          style={{backgroundColor:color}}>{me?'◆':marker?(marker.kind==='goal'?'🏁':marker.kind==='checkpoint'?'●':'▲'):active&&!race?'＋':''}</button>;
      })}
    </div>
  );

  return <section className="rpg-project-trial" data-trial-view={view} data-player-x={player.position3D?.x} data-player-y={player.position3D?.y} data-player-z={player.position3D?.z} aria-label={text('ローカル試運転','Local test play','ローカル しうんてん')}>
    <header className="trial-header"><div><small>{text('ローカル試運転','Local test play','ローカル しうんてん')}</small><h2>{title}</h2></div><button type="button" onClick={onBack}>{text('制作へ戻る','Back to editor','せいさくへ もどる')}</button></header>
    {race?.hud}
    <p className="trial-lede">{text('試しに遊んだ変更は制作データに保存されません。','Changes during this test are not saved to your project.','ためしに あそんだ へんこうは せいさく データに ほぞんされません。')}</p>
    <div className="trial-view-options" role="group" aria-label={text('表示','View','ひょうじ')}>
      <button type="button" aria-pressed={view==='3d'} disabled={webglFailed} onClick={()=>setView('3d')}>3D</button>
      <button type="button" aria-pressed={view==='2d'} onClick={()=>setView('2d')}>2D</button>
      <span data-testid="trial-position">X {x} · Y {y} · Z {z}</span>
    </div>
    <div className="trial-map" data-testid="trial-map">
      {view==='3d'?<SceneBoundary onFailure={failed3d}>
        <Suspense fallback={map}><WorldScene world={{...world}} selfId={id} facing={facing} onFacing={setFacing} languageMode={languageMode} onTile={()=>{}} onUnavailable={failed3d} raceOverlay={race}/></Suspense>
      </SceneBoundary>:map}
    </div>
    <div className="trial-console">
      <div className="trial-directions" role="group" aria-label={text('移動（WASD・矢印キー）','Move (WASD or arrow keys)','いどう')}>
        {([[0,-1,'↑'],[-1,0,'←'],[0,1,'↓'],[1,0,'→']] as const).map(([dx,dz,arrow])=><button key={arrow} type="button"
          data-arrow={arrow} aria-label={text('移動','Move','いどう')+' '+directionLabel([dx,dz])}
          onPointerDown={e=>{if(e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);pointer.current=[dx,dz];tickCallback.current();}}
          onPointerUp={()=>{pointer.current=null;}} onPointerCancel={()=>{pointer.current=null;}} onLostPointerCapture={()=>{pointer.current=null;}}
          onClick={e=>{if(e.detail===0)move(dx,dz);}}>{arrow}</button>)}
      </div>
      {race?<div className="trial-race-controls"><button type="button" disabled={!race.active} onClick={jump}>{text('ジャンプ','Jump','ジャンプ')}</button><p>{text('Spaceでもジャンプ。足場を順に渡ろう。','Space also jumps. Cross the platforms in order.','Spaceでも ジャンプ。じゅんばんに わたろう。')}</p></div>:<div className="trial-edit">
        <div className="trial-target"><label>{text('対象','Target','たいしょう')} <select aria-label={text('対象','Target','たいしょう')} value={direction.join(',')} onChange={e=>{
          const value=aimDirections.find(dir=>dir.join(',')===e.target.value);
          if(value)setDirection(value);
        }}>
          {aimDirections.map((dir,i)=><option key={dir.join(',')} value={dir.join(',')}>{[
            text('北','North','きた'),text('東','East','ひがし'),text('南','South','みなみ'),text('西','West','にし'),
          ][i]}</option>)}
        </select></label> <span>X {target.x} · Y {lower} · Z {target.z} {mine?(' · '+sandboxItemName(mine,languageMode)):''}</span></div>
        <div className="trial-edit-controls">
          <label>{text('材料','Material','ざいりょう')} <select aria-label={text('材料','Material','ざいりょう')} value={selected??''} onChange={e=>setChosen(e.target.value as Block)} disabled={!available.length}>
            {!available.length?<option value="">{text('材料なし','No materials','ざいりょうなし')}</option>:available.map(block=><option key={block} value={block}>{sandboxItemName(block,languageMode)}{infinite?' · ∞':' · '+bag[block]}</option>)}
          </select></label>
          <button type="button" onClick={()=>edit('voxel-break')} disabled={editCooling||!allowBreak||!mine||!Number.isFinite(miningCost(mine,player,world))}>{text('採る','Gather','とる')}</button>
          <button type="button" onClick={()=>edit('voxel-place')} disabled={editCooling||!allowPlace||!selected||!!occupied}>{text('置く','Place','おく')}</button>
        </div>
        <p role="status">{status==='gathered'?text('ブロックを採りました。','Block gathered.','ブロックを とりました。'):status==='placed'?text('ブロックを置きました。','Block placed.','ブロックを おきました。'):status==='blocked'?text('ここではできません。場所か材料を変えてください。','That action is blocked. Try another spot or material.','ここでは できません。ばしょか ざいりょうを かえてください。'):text('隣のマスが操作対象です。','Edits target an adjacent tile.','となりの マスを そうさできます。')}</p>
      </div>}
    </div>
  </section>;
}
export default ProjectTrialPanel;
