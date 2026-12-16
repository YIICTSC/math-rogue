import {useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Building2,MapPin,Redo2,Undo2} from 'lucide-react';
import {getIslandForState,islandFacilityDoor,ISLAND_FACILITY_NAMES,type IslandPoint,type IslandState} from './engine';
import {availableDistrictLots,districtChoice,districtDestination,prepareDistrictMove,type DistrictCode,type DistrictHistory,type DistrictMoveChoice} from './islandDistrictActions';
import {districtLotOrigin,ISLAND_DISTRICT_LOTS,ISLAND_LEGACY_FACILITY_IDS,type DistrictDestination,type IslandFacilityId} from './islandDistrictLayout';
import './islandDistrictPlanner.css';

const places={
 original:['元の場所','Original site','もとの ばしょ'],
 harbor:['桟橋通り','Boardwalk Lane','さんばし どおり'],
 garden:['花の広場','Flower Square','はなの ひろば'],
 lookout:['東の見晴らし台','East Lookout','ひがしの みはらしだい'],
} as const;
const messages={
 moved:['移設しました。新しい入口から入れます。','Building moved. Use its new entrance.','いせつしたよ。あたらしい いりぐちから はいれるよ。'],
 undone:['ひとつ前の配置に戻しました。','Previous layout restored.','ひとつ まえの ばしょに もどしたよ。'],
 redone:['移設をやり直しました。','Move redone.','いせつを やりなおしたよ。'],
 occupied:['その区画に別の建物や整備済みの道があります。','This site is occupied by another building or a custom path.','その ばしょには たてものか つくった みちが あるよ。'],
 disconnected:['入口まで安全に歩ける道がありません。','There is no safe route to the entrance.','いりぐちまで あんぜんに あるける みちが ないよ。'],
 'would-block':['移設すると今ある通り道が使えなくなります。','The move would block an existing route.','いせつすると いまの みちが つかえなくなるよ。'],
 stale:['別の変更が入りました。島を開き直してから選んでください。','The layout changed. Reopen your island before trying again.','ばしょが かわったよ。しまを ひらきなおしてね。'],
 'save-failed':['保存できなかったため、配置は変更していません。','Save failed. The layout has not changed.','ほぞんできなかったので、ばしょは かわっていないよ。'],
 unavailable:['今は移設できません。','Relocation is unavailable right now.','いまは いせつできないよ。'],
} as const satisfies Record<DistrictCode,readonly [string,string,string]>;

export function IslandDistrictPlanner({state,lang,history,onMove,onBack}:{state:IslandState;lang:0|1|2;history:DistrictHistory;onMove:(choice:DistrictMoveChoice)=>DistrictCode;onBack:()=>void}){
 const L=(ja:string,en:string,hira:string)=>[ja,en,hira][lang];
 const [facility,setFacility]=useState<IslandFacilityId>('facility-library');
 const [draft,setDraft]=useState<{choice:DistrictMoveChoice;oldDoor:IslandPoint;newDoor:IslandPoint;route:readonly IslandPoint[]}>();
 const [status,setStatus]=useState<DistrictCode>();
 const confirm=useRef<HTMLButtonElement>(null),focusReturn=useRef<HTMLButtonElement|null>(null);
 const world=getIslandForState(state),axis=world.civicCauseway?.at(-1)?.z;
 if(axis===undefined)return null;
 const start=world.width-19,top=axis-6;
 const rx=(p:IslandPoint)=>p.x-start,rz=(p:IslandPoint)=>p.z-top;
 const installed=ISLAND_LEGACY_FACILITY_IDS.filter(id=>state.facilityConstruction?.lots[id]===undefined&&!!islandFacilityDoor(world,id));
 const selected=islandFacilityDoor(world,facility)!;
 const preview=(choice:DistrictMoveChoice,trigger:HTMLButtonElement)=>{
  const check=prepareDistrictMove(state,history,choice);setStatus(undefined);
  if(!('next'in check)){setStatus(check.code);setDraft(undefined);return;}
  focusReturn.current=trigger;
  setDraft({choice,oldDoor:check.oldDoor,newDoor:check.newDoor,route:check.route});
  requestAnimationFrame(()=>confirm.current?.focus());
 };
 function change(id:IslandFacilityId){setFacility(id);setDraft(undefined);setStatus(undefined);}
 function closeDraft(){
  setDraft(undefined);
  requestAnimationFrame(()=>{if(focusReturn.current?.isConnected)focusReturn.current.focus();});
 }
 const currentPlace=districtDestination(state,facility);
 const operated=draft?.choice.step;
 const proposed=operated?(draft.choice.kind==='undo'?operated.from:operated.to):undefined;
 return <section className="island-district-planner" data-island-district-planner>
  <p className="island-district-tag"><MapPin aria-hidden size={16}/>{L('東地区 • 区画案内','EAST DISTRICT · SITE PLAN','ひがし ちく・くかく あんない')}</p>
  <p>{L('建物と移設先を選ぶと、新しい入口を地図で確認できます。建物の中や島の記録はそのままです。','Choose a building and a site to preview the new entrance. Interiors and island records stay as they are.','たてものと あたらしい ばしょを えらぶと、いりぐちを ちずで みられるよ。なかや きろくは そのままだよ。')}</p>
  <div className="island-district-body">
   <div className="island-district-visual">
    <svg viewBox="-0.5 -0.55 19 13.45" role="img" aria-label={L('東地区の区画と建物、入口を示す地図','Map showing the east district, site lots and entrances','ひがし ちくの たてものと いりぐちの ちず')}>
     <rect x="-.5" y="-.55" width="19" height="13.45" fill="#082b42"/>
     {world.tiles.filter(t=>t.x>=start&&t.z>=top&&t.z<=top+12&&t.terrain!=='sea'&&t.terrain!=='river').map(t=>
       <rect key={t.x+','+t.z} x={rx(t)-.5} y={rz(t)-.5} width="1" height="1" fill={t.terrain==='path'||t.terrain==='bridge'?'#d7be86':'#285950'} stroke="#51746b" strokeWidth=".025"/>)}
     {ISLAND_DISTRICT_LOTS.map((lot,i)=>{
      const p=districtLotOrigin(lot,world.width,axis);
      return <g key={lot}><rect x={rx(p)-.43} y={rz(p)-.42} width=".86" height="1.87" rx=".12" fill="#092e35" fillOpacity=".36" stroke="#a3edc1" strokeWidth=".09" strokeDasharray=".16 .09"/>
       <text x={rx(p)} y={rz(p)+.17} textAnchor="middle" fontSize=".52" fontWeight="700" fill="#dcffe9">{i+1}</text></g>;
     })}
     {draft&&<polyline data-district-route={draft.route.length-1} points={draft.route.map(p=>rx(p)+','+rz(p)).join(' ')} fill="none" stroke="#98eec3" strokeWidth=".14" strokeLinejoin="round" strokeLinecap="round"/>}
     {world.entities.filter(e=>e.kind==='facility').map(f=>{
      const target=f.id===facility;
      return <g key={f.id}><rect x={rx(f)-.39} y={rz(f)-.39} width=".78" height=".78" rx=".15" fill={target?'#fff0bd':'#31536c'} stroke={target?'#ffcb6b':'#abd2e5'} strokeWidth=".12"/>
       <circle cx={rx(f)} cy={rz(f)+1} r={target ? .20 : .12} fill={target?'#ffe2a5':'#bae8dc'} stroke="#132b38" strokeWidth=".065"/></g>;
     })}
     {draft&&<g><rect x={rx(draft.newDoor)-.42} y={rz(draft.newDoor)-1.42} width=".84" height=".84" rx=".12" fill="#fff1b6" stroke="#083536" strokeWidth=".08"/>
       <circle cx={rx(draft.oldDoor)} cy={rz(draft.oldDoor)} r=".28" fill="none" stroke="#fca99c" strokeWidth=".13"/>
       <path d={`M${rx(draft.oldDoor)},${rz(draft.oldDoor)} Q${(rx(draft.oldDoor)+rx(draft.newDoor))/2},${Math.min(rz(draft.oldDoor),rz(draft.newDoor))-1} ${rx(draft.newDoor)},${rz(draft.newDoor)}`} fill="none" stroke="#fff0a5" strokeWidth=".10" strokeDasharray=".22 .13"/>
       <circle cx={rx(draft.newDoor)} cy={rz(draft.newDoor)} r=".28" fill="#fff0a5" stroke="#083536" strokeWidth=".08"/></g>}
    </svg>
    <div className="island-district-map-caption"><span>{L('■ 建物　● 入口','■ Building   ● Entrance','■ たてもの　● いりぐち')}{draft&&L('　点線：移設先　実線：歩ける道',' · Dotted: move · Solid: walkable route','　てんせん：うつす ばしょ　じっせん：あるける みち')}</span><small>{L('入口', 'Entrance','いりぐち')} {selected.x+1}, {selected.z+1}</small></div>
   </div>
   <div className="island-district-controls">
    <label>{L('移設する建物','Building to move','いせつする たてもの')}
     <select value={facility} onChange={e=>change(e.currentTarget.value as IslandFacilityId)} data-district-facility>
      {installed.map(id=><option key={id} value={id}>{ISLAND_FACILITY_NAMES[id][lang]}</option>)}
     </select>
    </label>
    <p><Building2 aria-hidden size={15}/>{L('現在：','Now: ','いま：')}{places[currentPlace][lang]}</p>
    <div className="island-district-lots">{availableDistrictLots(state,facility).map(lot=><button type="button" key={lot} data-district-lot={lot} aria-pressed={proposed===lot&&operated?.id===facility}
      onClick={e=>preview(districtChoice(state,'move',{id:facility,from:currentPlace,to:lot}),e.currentTarget)}>
      {lot!=='original'&&<b>{ISLAND_DISTRICT_LOTS.indexOf(lot)+1}</b>}{places[lot][lang]}<ArrowRight aria-hidden size={15}/>
    </button>)}</div>
    <div className="island-district-history">
     <button type="button" data-district-undo disabled={!history.past.length} onClick={e=>preview(districtChoice(state,'undo',history.past.at(-1)!),e.currentTarget)}><Undo2 aria-hidden size={15}/>{L('元に戻す','Undo','もとに もどす')}</button>
     <button type="button" data-district-redo disabled={!history.future.length} onClick={e=>preview(districtChoice(state,'redo',history.future.at(-1)!),e.currentTarget)}><Redo2 aria-hidden size={15}/>{L('やり直す','Redo','やりなおす')}</button>
    </div>
   </div>
  </div>
  {draft&&operated&&proposed&&<section className="island-district-confirm" data-district-preview aria-label={L('移設の確認','Confirm relocation','いせつの かくにん')}>
    <p><strong>{ISLAND_FACILITY_NAMES[operated.id][lang]}</strong> → {places[proposed][lang]}<small>{L('新しい入口','New entrance','あたらしい いりぐち')} {draft.newDoor.x+1}, {draft.newDoor.z+1}</small>
    <small data-district-route-length>{L(`出発地点から安全に歩ける道：${draft.route.length-1}マス`,`Walkable from the island start: ${draft.route.length-1} tiles`,`はじまりの ばしょから あるける みち：${draft.route.length-1}マス`)}</small></p>
    <button className="island-primary" type="button" data-district-confirm ref={confirm} onClick={()=>{
     const result=onMove(draft.choice);setStatus(result);
     if(result!=='save-failed')closeDraft();
    }}>{L('この配置にする','Apply this layout','この ばしょに する')}</button>
    <button type="button" data-district-cancel onClick={closeDraft}>{L('やめる','Cancel','やめる')}</button>
   </section>}
  {status&&<p role="status" data-district-result={status}>{messages[status][lang]}</p>}
  <button type="button" data-district-back onClick={onBack}><ArrowLeft aria-hidden size={16}/>{L('工作台へ戻る','Back to the workshop','こうさくだいへ もどる')}</button>
 </section>;
}
