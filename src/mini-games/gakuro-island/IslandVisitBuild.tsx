import React,{lazy,Suspense,useMemo,useState} from 'react';
import {BUILD_EDGE,BUILD_KIT,buildPreview,buildTasks,groundAt,type BuildKit,type BuildView} from './islandVisitBuildState';
import {plazaNearbyFacilities} from './islandPlazaRoomState';
import type {IslandAvatar} from './islandHeroes';
import type {PlazaPresence} from './islandPlazaPresence';
import './islandCreativeStudio.css';

const Preview=lazy(()=>import('./IslandCreativeStudioPreview'));
const Interior=lazy(()=>import('./IslandPlazaRoom'));
const labels:Record<BuildKit,readonly [string,string,string,string]>={
 grass:['草地','Grass','くさち','🌿'],path:['レンガ道','Brick path','レンガみち','🟫'],
 hill:['小高い丘','Hill','おか','⛰️'],pond:['池','Pond','いけ','💧'],clear:['家具を片付ける','Remove object','ものを かたづける','↶'],
 bench:['ベンチ','Bench','ベンチ','🪑'],lamp:['街灯','Lamp','がいとう','💡'],museum:['博物館','Museum','はくぶつかん','🏛️'],
 shop:['商店','Shop','しょうてん','🏪'],flowers:['花','Flowers','はな','🌷'],
};
type Props={selfAvatar?:IslandAvatar;board:BuildView;editable:boolean;host:boolean;lang:0|1|2;pending:boolean;result:string;presence:PlazaPresence|null;enter:()=>void;exit:()=>void;step:(x:number,z:number)=>void;enterDoor:(i:number)=>void;exitDoor:()=>void;
 act:(command:{action:'place';i:number;kit:BuildKit}|{action:'open'|'reopen'})=>void};

export function IslandVisitBuild({selfAvatar,board,editable,host,lang,pending,result,presence,enter,exit,step,enterDoor,exitDoor,act}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [kit,setKit]=useState<BuildKit>('path'),[preview,setPreview]=useState(false);
 const tasks=buildTasks(board),ready=Object.values(tasks).every(Boolean),island=useMemo(()=>buildPreview(board),[board]);
 const point=presence?.walkers.find(p=>p.seat===presence.self);
 const doors=point&&presence?.facility===null?plazaNearbyFacilities(board,point):[];
 const title=L('みんなで広場づくり','Build a plaza together','みんなで ひろばづくり');
 return <section className="island-visit-build" data-visit-build={board.rev} data-build-editable={editable} data-build-opened={board.opened} aria-label={title}>
  <header><h3>{title}</h3>
   <strong>{board.opened?L('広場オープン！','Plaza open!','ひろば オープン！'):
    L('広場オープンの準備','Preparing for opening day','オープンの じゅんび')}</strong></header>
  <p>{L('入口と会場を道でつなぎ、通り道の隣に建物、街灯、ベンチを置こう。編集はホストと許可された人だけ。','Connect the entrance to the event site. Put a building, lamp and bench next to the path. Only people with edit access can build.','いりぐちと かいじょうを みちで つなごう。みちの となりに たてもの、がいとう、ベンチを おこう。')}</p>
  <div className="island-visit-build-status" aria-label={L('開場の条件','Opening checklist','オープンの じょうけん')}>
   {Object.entries(tasks).map(([key,done])=><span key={key} data-build-task={key} data-task-done={done}>{done?'✓':'○'} {{
    path:L('道','Path','みち'),facility:L('建物','Building','たてもの'),lamp:L('街灯','Lamp','がいとう'),bench:L('ベンチ','Bench','ベンチ'),
   }[key]}</span>)}</div>
  {preview?<div data-visit-build-preview>
   {presence&&<p data-visit-plaza-count={presence.walkers.length}>{L('いっしょに散策','Walking together','いっしょに さんさく')} <b>{presence.walkers.length}</b></p>}
   <Suspense fallback={<p role="status">{L('3D表示を準備中…','Loading 3D…','3Dを じゅんびちゅう…')}</p>}>
   {presence?.facility?<Interior avatar={selfAvatar} facility={presence.facility} presence={presence} lang={lang} step={step} exit={exitDoor}/>:
    <><Preview avatar={selfAvatar} island={island} lang={lang} onBack={()=>{exit();setPreview(false);}}
     party={{position:point??null,walkers:presence?.walkers.filter(p=>p.seat!==presence.self)??[],step}}/>
     {doors.map(f=><button type="button" data-plaza-door={f.kind} key={f.i} onClick={()=>enterDoor(f.i)}>
       {f.kind==='museum'?L('博物館に入る','Enter museum','はくぶつかんに はいる'):L('商店に入る','Enter shop','しょうてんに はいる')}
     </button>)}
    </>}
  </Suspense></div>:<>
   {editable&&!board.opened&&<label className="island-visit-build-pick">{L('配置する素材','Build tool','おく もの')}
    <select value={kit} data-visit-build-kit onChange={e=>{const k=BUILD_KIT.find(k=>k===e.target.value);if(k)setKit(k);}}>
     {BUILD_KIT.map(k=><option key={k} value={k}>{labels[k][3]} {labels[k][lang]}</option>)}
    </select></label>}
   {!editable&&<p>{L('見学中です。ホストから編集許可を受けると作業できます。','View only. The host can grant you edit access.','みるだけです。ホストの きょかが あると へんしゅうできます。')}</p>}
   <div className="island-visit-build-grid" aria-label={L('広場の設計図','Plaza plan','ひろばの せっけいず')}>
    {Array.from({length:BUILD_EDGE**2},(_,i)=>{
     const t=groundAt(board,i),entry=i===BUILD_EDGE*(BUILD_EDGE-1),event=i===BUILD_EDGE-1;
     const k=t.prop==='none'?(t.ground==='water'?'pond':t.ground as BuildKit):t.prop as BuildKit;
     const name=labels[k]?.[lang]??labels.grass[lang];
     return <button key={i} type="button" data-visit-build-cell={i} data-ground={t.ground} data-prop={t.prop}
      aria-label={((i%BUILD_EDGE)+1)+', '+(Math.floor(i/BUILD_EDGE)+1)+' '+name+(entry?' · '+L('入口','Entrance','いりぐち'):event?' · '+L('会場','Event site','かいじょう'):'')}
      disabled={!editable||pending||board.opened} onClick={()=>act({action:'place',i,kit})}>
      <span aria-hidden="true">{t.prop!=='none'?labels[k]?.[3]:t.ground==='grass'?'':labels[k]?.[3]}</span>
      {(entry||event)&&<b aria-hidden="true">{entry?'↗':'★'}</b>}
     </button>;
    })}
   </div>
   <div className="island-visit-build-toolbar">
    <button type="button" data-visit-build-show3d onClick={()=>{setPreview(true);enter();}}>{L('3Dで広場を見る','Walk around in 3D','3Dで ひろばを みる')}</button>
    {host&&(board.opened?<button type="button" data-visit-build-reopen disabled={pending} onClick={()=>act({action:'reopen'})}>{L('工事に戻る','Resume construction','こうじに もどる')}</button>:
     <button type="button" data-visit-build-open disabled={!ready||pending} onClick={()=>act({action:'open'})}>{L('広場をオープン','Open the plaza','ひろばを オープン')}</button>)}
   </div>
  </>}
  {result==='storage'&&<p role="status">{L('保存に失敗したため、配置は変えていません。','Could not save. The plan stayed the same.','セーブできず、はいちは かわっていません。')}</p>}
  {result==='stale'&&<p role="status">{L('仲間が先に編集しました。最新の配置を確認してください。','Someone edited first. Check the latest plan.','なかまが さきに へんしゅうしました。')}</p>}
  {result==='forbidden'&&<p role="status">{L('編集許可が必要です。','Edit access is required.','へんしゅうの きょかが ひつようです。')}</p>}
  {result==='invalid'&&<p role="status">{L('そこには配置できません。別のマスか素材を選んでください。','This cannot go here. Choose another tile or tool.','ここには おけません。べつの マスか そざいを えらぼう。')}</p>}
 </section>;
}
