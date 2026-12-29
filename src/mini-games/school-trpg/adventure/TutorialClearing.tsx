import React,{useId} from 'react';
import {assetUrl} from '../../../utils/assetPaths';
import {FieldPad} from './FieldPad';
import {QuarterGroundTile,QuarterMaterialDefs,QuarterConstructedPiece} from './QuarterMaterials';
import {quarterHeroFacing,quarterHeroFrame} from './quarterHeroFacing';
import {CLEARING,TUTORIAL_STAGES,tutorialCanAct,tutorialNeighbor,tutorialTarget,type TutorialStage} from './clearingTutorialModel';
import type {Adventure} from './state';
import type {Text} from './content';
import type {Local,Send} from './ui';
import './tutorialClearing.css';

const copy:Record<Exclude<TutorialStage,'complete'>,{title:Text;hint:Text;act?:Text}>={
 walk:{title:['目覚めの広場','Awakening clearing','めざめの ひろば'],hint:['目を覚ました。左下の十字キーかキーボードで一歩進もう。','You wake in a quiet clearing. Take a step with the D-pad or arrow keys.','めを さました。じゅうじキーで いっぽ すすもう。']},
 gather:{title:['枝を集める','Gather materials','えだを あつめる'],hint:['光る枝の隣まで歩き、採集しよう。木材などの材料が手に入る。','Walk beside the glowing branches and gather useful materials.','ひかる えだの となりで ざいりょうを あつめよう。'],act:['採集する','Gather','あつめる']},
 meal:{title:['食事を取る','Eat a meal','しょくじを する'],hint:['荷物のそばへ移動し、持っている弁当を食べよう。食事で疲労と体力を回復する。','Walk beside the supplies and eat one packed meal to recover.','べんとうの そばで たべて、つかれを とろう。'],act:['弁当を食べる','Eat packed meal','べんとうを たべる']},
 combat:{title:['戦闘を学ぶ','Practice combat','せんとうを まなぶ'],hint:['敵の気配へ近づき、戦闘を始めよう。攻撃・防御・交渉を試せる。練習中は失敗しても再挑戦できる。','Approach the creature and start a real battle. Attack, defend or negotiate. Training defeats are recoverable.','てきの そばで たたかおう。まけても れんしゅうは やりなおせるよ。'],act:['戦闘の練習を始める','Start combat practice','せんとうを はじめる']},
 build:{title:['床を建築する','Build a floor','ゆかを つくる'],hint:['光る区画の隣で木材1個を使い、床を建築しよう。自宅も同じ材料と建築操作で作れる。','Stand beside the marked plot and use one timber to build a floor, just as when building a home.','ひかる マスの となりで もくざい 1こを つかい、ゆかを つくろう。'],act:['木の床を張る（木材1）','Lay wooden floor (1 timber)','きの ゆかを つくる']},
 exit:{title:['町への道を進む','Follow the road to town','まちへ すすむ'],hint:['基礎の練習は完了。道の光るマスに立ち、町へ出発しよう。','Basic training is complete. Stand on the glowing road tile to enter town.','れんしゅうは おわり。ひかる みちに たって まちへ いこう。'],act:['町へ進む','Enter town','まちへ すすむ']},
};
const pos=(i:number)=>({x:(i%5-Math.floor(i/5))*40,y:(i%5+Math.floor(i/5))*20});
const diamond='M0 -20 40 0 0 20 -40 0Z';
export function TutorialClearing({s,t,send}:{s:Adventure;t:Local;send:Send}){
 const p=s.tutorial!,stage=p.stage as Exclude<TutorialStage,'complete'>,message=copy[stage],target=tutorialTarget(stage);
 const prefix='clearing-'+useId().replace(/[^a-z0-9]/gi,''),progress=TUTORIAL_STAGES.indexOf(stage);
 const cells=Array.from({length:25},(_,i)=>i).sort((a,b)=>pos(a).y-pos(b).y);
 return <section className="sa-tutorial-clearing" data-tutorial-stage={stage} data-tutorial-position={p.cell}>
  <div className="sa-tutorial-board">
   <svg viewBox="-222 -72 444 264" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(['目覚めの広場','Awakening clearing','めざめの ひろば'])}>
    <QuarterMaterialDefs prefix={prefix}/>
    <defs>
     {/* The quiet meadow continues beyond the practice grid. A five-tile
         procedural pattern covers the whole viewport, including letterboxing,
         without producing hundreds of inaccessible interactive objects. */}
     <pattern id={prefix+'outside'} width="80" height="40" patternUnits="userSpaceOnUse">
      <rect width="80" height="40" fill="#63834e"/>
      {[[0,0],[80,0],[40,20],[0,40],[80,40]].map(([x,y],i)=><g key={i} transform={`translate(${x} ${y})`}><QuarterGroundTile prefix={prefix} variation={i+29}/></g>)}
      <rect width="80" height="40" fill="#40562f" opacity=".12"/>
     </pattern>
    </defs>
    <rect x="-2000" y="-2000" width="4000" height="4000" fill={'url(#'+prefix+'outside)'}/>
    {/* A continuous dirt path leads out of the clearing, past its walkable
        border. The further tiles are scenery; the final road marker is the
        actual town transition. */}
    {Array.from({length:14},(_,i)=>i+5).map(y=><g key={y} transform={`translate(${(2-y)*40} ${(2+y)*20})`}><QuarterGroundTile prefix={prefix} material="soil" variation={y+23}/></g>)}
    {Array.from({length:36},(_,i)=>[i%9-2,Math.floor(i/9)*2-2]).filter(([x,y])=>(x<0||x>=5||y<0||y>=5)&&!(x===2&&y>=5)).map(([x,y],i)=><g key={i} transform={`translate(${(x-y)*40} ${(x+y)*20})`} stroke="#344e2d" strokeOpacity=".8" strokeLinecap="round"><path d="M-4 3Q-8 -1 -8 -5M-4 3Q0 -5 2 -7M-4 3 5 0" fill="none" strokeWidth="1.4"/></g>)}
    {cells.map(i=>{const a=pos(i);return <g key={i} transform={`translate(${a.x} ${a.y})`}><QuarterGroundTile prefix={prefix} variation={i} material={i===CLEARING.exit?'soil':'grass'}/>
     <path d={diamond} fill="none" stroke="#414f38" strokeOpacity=".25"/>
     {target===i&&<path d={diamond} fill="#fef2a123" stroke="#f8e395" strokeWidth="2.3" strokeDasharray="5 2"/>}
    </g>})}
    {cells.map(i=>{const a=pos(i);return <g key={i} transform={`translate(${a.x} ${a.y})`}>
     {i===CLEARING.wood&&progress<=1&&<g strokeLinecap="round"><path d="M-22 5 16 -8 M-17 -9 21 4 M-5 11 12 -9" stroke="#543f29" strokeWidth="7"/><path d="M-22 3 16 -10 M-17 -11 21 2" stroke="#c59c65" strokeWidth="2"/></g>}
     {i===CLEARING.food&&stage==='meal'&&<g><rect x="-13" y="-21" width="26" height="22" rx="6" fill="#855e3e" stroke="#e0b979"/><path d="M-8 -10h16 M0 -21v22" stroke="#e4cf96" strokeWidth="2"/></g>}
     {i===CLEARING.foe&&stage==='combat'&&<g><ellipse rx="20" ry="8" fill="#252d24" opacity=".6"/><text y="-8" textAnchor="middle" fontWeight="900" fontSize="27" fill="#f7d8a0">!</text></g>}
     {i===CLEARING.build&&progress>=5&&<QuarterConstructedPiece prefix={prefix} material="timber" shape={0}/>}
     {i===CLEARING.exit&&stage==='exit'&&<g transform="translate(0 -9)"><path d="M0 5V-22 M-8 -11 0 -22 8 -11" fill="none" stroke="#fbeaa6" strokeWidth="4" strokeLinecap="round"/></g>}
     {i===p.cell&&<g><ellipse rx="18" ry="9" fill="#fbe6a5" stroke="#3b593b" strokeWidth="2"/><svg x="-35" y="-65" width="70" height="70" viewBox={quarterHeroFrame(quarterHeroFacing(p.direction))} overflow="hidden"><image width="2" height="2" href={assetUrl('sprites/frontier-quarter/'+s.character.portrait+'.webp')}/></svg></g>}
    </g>})}
   </svg>
   <div className="sa-tutorial-caption"><b>{t(message.title)}</b><span>{progress+1} / 6</span><progress value={progress} max={6} aria-label={t(['練習の進捗','Training progress','れんしゅう'])}/></div>
  </div>
  <div className="sa-tutorial-hud">
   <FieldPad t={t} tag="tutorial-move" can={d=>tutorialNeighbor(p.cell,d)>=0} move={direction=>send({type:'tutorial-step',direction})}/>
   <div className="sa-tutorial-instruction">
    <p role="status">{t(message.hint)}</p>
    {message.act&&<button type="button" data-tutorial-act={stage} className="sa-primary" disabled={!tutorialCanAct(s)} onClick={()=>send({type:'tutorial-act'})}>{t(message.act)}</button>}
   </div>
  </div>
 </section>
}
