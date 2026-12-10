import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Droplets,Flower2,Sprout} from 'lucide-react';
import {getConditions,type IslandPoint,type IslandState} from './engine';
import {limitMoveVector,movementCell,sweepFreeMovement} from './freeMovement';
import IslandStick from './IslandStick';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {originalBloom} from './islandFlowerBuds';
import {BASE_COLORS,FLOWER_DOOR,FLOWER_POTS,GARDEN_COLORS,GARDEN_DISCOVERY_COUNT,GARDEN_GROWTH_DAYS,GARDEN_KINDS,GARDEN_PRICE,GARDEN_SPECIES,gardenKey,type BaseColor,type GardenSpecies} from './flowerGardenData';
import {FARM_SEASON_NAMES} from './islandFarmSeasons';
import {GARDEN_SHRUB_IDS,GARDEN_SHRUB_PRICE,GARDEN_SHRUBS,SHRUB_SEASONS,shrubMature,shrubBloomed,type GardenShrubId} from './flowerGardenData';
import {flowerBloomed,gardenNearby,gardenPreview,gardenWalkable,type GardenAction,type GardenResult} from './flowerGardenActions';
import './islandOrchard.css';
import './islandFlowerGarden.css';
const keys:Record<string,readonly [number,number]>={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
const notices:Record<GardenResult,readonly [string,string,string]>={
 stamped:['花めぐりの季節印を記録しました！','Seasonal garden stamp saved!','はなめぐりの きせつの はんこを おしたよ！'],
 harvested:['花を摘み、持ち物に1つ入れました。','Picked a flower and added it to your bag.','はなを つんで、もちものに ひとつ いれたよ。'],
 full:['花をこれ以上持てません。鉢はそのままです。','Your bag cannot hold another flower. The pot is unchanged.','はなを これいじょう もてないよ。はちは そのままです。'],
 done:['花壇の記録を保存しました。','Flower garden saved.','かだんを ほぞんしたよ。'],
 far:['鉢の隣まで歩いてください。','Walk beside a pot.','はちの となりまで あるこう。'],
 money:['島コインが足りません。','Not enough Island coins.','しまコインが たりないよ。'],
 tool:['工作台でじょうろを作ってください。','Craft a watering can at the workshop.','こうさくだいで じょうろを つくろう。'],
 wait:['花の状態を確認してから、もう一度お試しください。','Check the flowers before trying again.','はなの ようすを みてから もういちど。'],
 unavailable:['日付や鉢の状態が変わりました。','The day or the pot changed.','ひづけか はちの ようすが かわったよ。'],
 stale:['島の記録が変わりました。島を開き直してください。','The save changed. Reopen the island.','きろくが かわったよ。しまを ひらきなおそう。'],
 'save-failed':['保存できませんでした。鉢・持ち物・コインはそのままです。','Could not save. Pots, items and coins are unchanged.','ほぞん できなかったよ。はち・もちもの・コインは そのままです。'],
};
type Props={state:IslandState;lowQuality:boolean;lang:0|1|2;onAction:(p:IslandPoint,a:GardenAction)=>GardenResult;onBack:()=>void};
export function IslandFlowerGarden({state,lowQuality,lang,onAction,onBack}:Props){

 const exitThroughDoor=useIslandIndoorDoor(FLOWER_DOOR,onBack); const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [p,paint]=useState<IslandPoint>(FLOWER_DOOR),pose=useRef<IslandPoint>(FLOWER_DOOR);
 const stick=useRef({x:0,z:0}),pressed=useRef(new Set<string>());
 const [review,setReview]=useState<GardenAction>();
 const [clear,setClear]=useState(false),[notice,setNotice]=useState<GardenResult>();
 const stop=()=>{pressed.current.clear();stick.current={x:0,z:0};};
 const paused=clear||Boolean(review);
 useEffect(()=>{
  if(paused)return;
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
   if(v.x||v.z){if(exitThroughDoor(pose.current,v.x*dt*3.3,v.z*dt*3.3))return;const moved=sweepFreeMovement(pose.current,v.x*dt*3.3,v.z*dt*3.3,gardenWalkable);
    if(moved.x!==pose.current.x||moved.z!==pose.current.z){pose.current=moved;paint(moved);}
   }
   frame=requestAnimationFrame(next);
  };
  window.addEventListener('keydown',down);window.addEventListener('keyup',release);window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',stop);frame=requestAnimationFrame(next);
  return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',release);window.removeEventListener('blur',stop);
   document.removeEventListener('visibilitychange',stop);cancelAnimationFrame(frame);stop();};
 },[paused]);
 const {day,season}=getConditions(state),cell=movementCell(p),near=gardenNearby(p);
 const [selected,chooseSite]=useState(7),[species,chooseSpecies]=useState<GardenSpecies>('cosmos'),[color,chooseColor]=useState<BaseColor>('red');
 const [shrubSpecies,chooseShrub]=useState<GardenShrubId>('azalea');
 const site=near.includes(selected)?selected:near[0]??-1,plant=state.flowerGarden?.plants[site];
 const shrub=state.flowerGarden?.shrubs?.[site],stamps=state.flowerGarden?.stamps??[];
 const shrubReady=Boolean(shrub&&shrubBloomed(shrub,day,season));
 const matches=gardenPreview(state.flowerGarden,site,day),discovered=new Set(state.flowerGarden?.discovered);
 for(const f of Object.values(state.flowerGarden?.plants??{})){if(flowerBloomed(f,day))discovered.add(gardenKey(f.species,f.color));}
 const act=(action:GardenAction)=>{
  const r=onAction(pose.current,action);setNotice(r);
  if(r!=='save-failed'){setClear(false);setReview(undefined);}
 };
 return <section className="island-orchard island-flower-garden" data-flower-garden data-flower-pos={cell.x+','+cell.z} data-flower-point={p.x.toFixed(3)+','+p.z.toFixed(3)}>
  <div className="orchard-map flower-map">
   <strong><Flower2 size={18}/>{L('花の交配ガーデン','Flower breeding garden','はなの こうはい ガーデン')}</strong>
   <IslandRetailRoom3d kind="garden" point={p} owner={state} avatar={state.avatar} wear={state.wardrobe?.wear} active={site} lowQuality={lowQuality}
    flowers={FLOWER_POTS.map((_,i)=>{
     const plant=state.flowerGarden?.plants[i],bush=state.flowerGarden?.shrubs?.[i];
     return {plant,shrub:bush?{ink:GARDEN_SHRUBS[bush.species].ink,mature:shrubMature(bush,day)}:undefined,
      stage:plant?flowerBloomed(plant,day)?'bloom':'bud':bush?shrubBloomed(bush,day,season)?'bloom':'bud':'empty',watered:(plant??bush)?.watered===day};
    })}
    label={L('鉢と通路のある立体の交配ガーデン','3D breeding garden with pots and paths','はちと みちが ある りったいの にわ')}
    fallback={<svg className="orchard-field" viewBox="0 0 280 280" role="img" aria-label={L('交配ガーデンの地図','Map of the breeding garden','はなの にわの ちず')}>
   <rect width="280" height="280" rx="14" fill="#cde3b2"/>
   {Array.from({length:49},(_,i)=>{const x=i%7,z=Math.floor(i/7);return <rect key={i} x={x*40+1} y={z*40+1} width="38" height="38" rx="5" fill={x%2===0||z%2===0?(x+z)%2===0?'#e8d7ad':'#ebdeb9':'#bdd599'}/>;})}
   <path d="M6 40V8H274V40M6 260V274H119M161 274H274V260" fill="none" stroke="#92a877" strokeWidth="4" strokeLinecap="round"/>
   {FLOWER_POTS.map(({x,z},i)=>{
    const f=state.flowerGarden?.plants[i],blooms=f&&flowerBloomed(f,day),b=state.flowerGarden?.shrubs?.[i];
    const detailed=f&&blooms?originalBloom(f.species):undefined;
    return <g key={i} transform={'translate('+(x*40+20)+' '+(z*40+20)+')'}>
     <ellipse cy="13" rx="16" ry="7" fill="#885b54" opacity=".24"/>
     <path d="M-14 4H14L10 16H-10Z" fill={i===site?'#f0ad86':'#c98670'} stroke="#9d6158" strokeWidth="1.3"/>
     <ellipse cy="4" rx="14" ry="5" fill={i===site?'#ffefb8':'#965c50'}/>
     {f&&!detailed&&<path d="M0 6V-13M0 2Q-5-6-11-3Q-6 3 0 2M0-2Q6-9 12-6Q8 1 0-2" stroke="#4f7c44" fill="#73ad6b" strokeWidth="2"/>}
     {detailed&&f&&<g data-flower-silhouette={f.species}>
      {detailed.map((part,j)=>{
       const px=part.x*31+part.z*12,py=4-part.y*28+part.z*10;
       return <ellipse key={j} cx={px} cy={py} rx={Math.max(.5,part.width*16)} ry={Math.max(.5,part.height*14+part.depth*5)}
        transform={`rotate(${part.zRot*-180/Math.PI} ${px} ${py})`} fill={part.ink==='petal'?GARDEN_COLORS[f.color].ink:part.ink}/>;
      })}
     </g>}
     {blooms&&f&&!detailed&&<g transform="translate(0 -15)">
      {f.color==='violet'&&<circle r="15" fill="#fff1b8" opacity=".78"/>}
      {f.species==='tulip'?<path d="M-11-9L-4-5 0-12 4-5 11-9Q12 8 0 8Q-12 8-11-9" fill={GARDEN_COLORS[f.color].ink} stroke="#80546b" strokeWidth="1.1"/>:
       Array.from({length:f.species==='cosmos'?7:5},(_,j)=>{
        const a=j*Math.PI*2/(f.species==='cosmos'?7:5);
        return <circle key={j} cx={7*Math.cos(a)} cy={7*Math.sin(a)} r={f.species==='cosmos'?4.9:6.5} fill={GARDEN_COLORS[f.color].ink} stroke="#80546b" strokeWidth=".75"/>;
       })}
      <circle r="3.5" fill={f.species==='viola'?'#683a67':'#ffca72'}/>
     </g>}
     {f&&!blooms&&<ellipse cy="-12" rx="4" ry="5" fill="#84b96a"/>}
     {b&&<g>
      {[-1,0,1].map(dx=><ellipse key={dx} cx={dx*7} cy={-8-Math.cos(dx)*4} rx={shrubMature(b,day)?8:5} ry={shrubMature(b,day)?10:6} fill={dx%2?'#649455':'#87a75c'}/>)}
      {shrubBloomed(b,day,season)&&[-1,0,1].map(dx=><circle key={dx} cx={dx*7} cy={-10-dx*2} r="3.3" fill={GARDEN_SHRUBS[b.species].ink}/>)}
     </g>}
     {(f??b)?.watered===day&&<path d="M12-9Q17-14 15-17Q9-13 12-9Z" fill="#408da0"/>}
    </g>;
   })}
   <g transform={'translate('+(p.x*40+20)+' '+(p.z*40+20)+')'} aria-hidden="true">
    <ellipse cy="9" rx="11" ry="5" fill="#526945" opacity=".4"/><circle cy="3" r="9" fill="#2b746b" stroke="#fff0d9" strokeWidth="1.5"/>
    <circle cy="-6" r="7" fill="#f3bc92"/><path d="M-7-8q7-9 14 0l-7 2z" fill="#543b31"/>
   </g>
   </svg>}/>
   <IslandStick disabled={paused} label={L('花壇を歩く','Walk in flower garden','かだんを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="orchard-controls flower-controls">
   <p>{L('成長を確認した花','Flowers seen in bloom','さいた はな')} <b>{discovered.size}/{GARDEN_DISCOVERY_COUNT}</b> · {state.coins} {L('島コイン','coins','しまコイン')}</p>
   <p className="flower-guide">{L('同じ種類の花を空の鉢の両側で咲かせ、同じ日に水をやると交配できます。島だけのルールです。','Bloom matching species on both sides of an empty pot, then water both that day. These are game rules.','からの はちの りょうがわに おなじ しゅるいの はなを さかせ、おなじ ひに みずを やろう。ゲームの ルールです。')}</p>
   <section className="island-shrub-festival" data-shrub-festival data-shrub-season={season}>
    <strong>{L('四季の花めぐり','Four Seasons Garden Walk','しきの はなめぐり')} · {FARM_SEASON_NAMES[season][lang]}</strong>
    <p>{L('低木は水をやってから2日で育ち、花の季節になると咲きます。咲いた鉢を観察すると、季節ごとに1つ、手帳に印が残ります。','Water a shrub and give it two days to grow. Observe a blooming pot to stamp that season in your journal.','ていぼくは みずを やって ふつかで そだち、きせつが くると さくよ。さいた はちを みると、きせつの はんこが おせるよ。')}</p>
    <ul>{SHRUB_SEASONS.map(s=><li key={s} data-shrub-stamp={s} data-earned={stamps.includes(s)}>{stamps.includes(s)?'✓':'○'} {FARM_SEASON_NAMES[s][lang]}</li>)}</ul>
   </section>
   <details className="flower-journal">
    <summary>{L('花色の手帳','Flower color journal','はないろの てちょう')}</summary>
    <ul>{GARDEN_KINDS.map(f=><li key={f}><strong>{GARDEN_SPECIES[f][lang]}</strong>
     <span>{Object.entries(GARDEN_COLORS).map(([id,c])=>{const known=discovered.has(gardenKey(f,id as keyof typeof GARDEN_COLORS));return <small key={id} data-flower-known={known}>{known?c.symbol+' '+c.label[lang]:'？'}</small>;})}</span>
    </li>)}</ul>
   </details>
   <div className="flower-pots">{FLOWER_POTS.map((_,i)=>{
    const f=state.flowerGarden?.plants[i],b=state.flowerGarden?.shrubs?.[i],color=f?GARDEN_COLORS[f.color]:null,bloom=f&&flowerBloomed(f,day);
    return <button type="button" key={i} aria-pressed={site===i} disabled={!near.includes(i)||paused} onClick={()=>{chooseSite(i);setNotice(undefined);}} data-flower-pot={i}>
     <b>{i+1}. {f?GARDEN_SPECIES[f.species][lang]:b?GARDEN_SHRUBS[b.species].label[lang]:L('空き','Empty','あき')}</b>
     {color&&<small><span style={{color:color.ink}} aria-hidden="true">{color.symbol}</span> {color.label[lang]} · {bloom?L('開花','Bloom','さいた'):L('つぼみ','Bud','つぼみ')}</small>}
     {b&&<small>{shrubBloomed(b,day,season)?L('開花','Bloom','さいた'):shrubMature(b,day)?L('葉が育った','Leafy','はが そだった'):L('苗木','Sapling','なえぎ')} · {FARM_SEASON_NAMES[GARDEN_SHRUBS[b.species].season][lang]}</small>}
    </button>;
   })}</div>
   {site>=0&&<div className="orchard-actions garden-actions" data-flower-actions={site}>
    <h3>{L('鉢','Pot','はち')} {site+1}</h3>
    {plant||shrub?<><div className="orchard-buttons">
     <button type="button" data-flower-water disabled={paused||(plant??shrub)?.watered===day} onClick={()=>act({kind:'water',site,day})}><Droplets size={16}/>{shrub?L('水をやる','Water shrub','みずを やる'):L('水をやる','Water flower','みずを やる')}</button>
     {shrub&&<button type="button" data-shrub-observe disabled={paused||!shrubReady||stamps.includes(season)} onClick={()=>act({kind:'observe-shrub',site,day})}>{stamps.includes(season)?L('今の季節は記録済み','Season already stamped','きせつの はんこは おしたよ'):L('花を観察して印を残す','Observe and stamp','はなを みて はんこを おす')}</button>}
     {!clear&&plant&&flowerBloomed(plant,day)&&<button type="button" data-flower-harvest disabled={paused} onClick={()=>act({kind:'harvest',site,day})}><Flower2 size={16}/>{L('咲いた花を摘む','Pick blooming flower','さいた はなを つむ')}</button>}
     {!clear&&<button type="button" disabled={paused} onClick={()=>{stop();setClear(true);}}>{L('片付けを確認','Review removal','かたづけの かくにん')}</button>}
     </div>
     {clear&&<div className="orchard-confirm">
      <p>{L('種やコインは戻りません。鉢を空にしますか？','Seeds and coins won’t be returned. Empty this pot?','たねと コインは もどらないよ。かたづける？')}</p>
      <button type="button" onClick={()=>act({kind:'remove',site,day})}>{L('片付ける','Empty pot','かたづける')}</button>
      <button type="button" onClick={()=>setClear(false)}>{L('やめる','Cancel','やめる')}</button></div>}
    </>:<>
     <div className="orchard-buttons">
      <select aria-label={L('花の種類','Flower species','はなの しゅるい')} value={species} disabled={paused} onChange={e=>chooseSpecies(e.target.value as GardenSpecies)}>{GARDEN_KINDS.map(f=><option key={f} value={f}>{GARDEN_SPECIES[f][lang]}</option>)}</select>
      <select aria-label={L('種の色','Seed color','たねの いろ')} value={color} disabled={paused} onChange={e=>chooseColor(e.target.value as BaseColor)}>{BASE_COLORS.map(c=><option key={c} value={c}>{GARDEN_COLORS[c].label[lang]}</option>)}</select>
      <button type="button" data-flower-plant disabled={paused} onClick={()=>act({kind:'plant',species,color,site,day})}><Sprout size={16}/>{L('種を植える','Plant seed','たねを うえる')} · {GARDEN_PRICE}</button>
     </div>
     <small data-flower-growth-days={GARDEN_GROWTH_DAYS[species]}>{L(
      `水やりから開花まで：${GARDEN_GROWTH_DAYS[species]}日`,
      `Days from watering to bloom: ${GARDEN_GROWTH_DAYS[species]}`,
      `みずやりから はなまで：${GARDEN_GROWTH_DAYS[species]}にち`)}</small>
     <div className="orchard-buttons">
      <select aria-label={L('低木の種類','Shrub species','ていぼくの しゅるい')} value={shrubSpecies} disabled={paused} onChange={e=>chooseShrub(e.target.value as GardenShrubId)}>
       {GARDEN_SHRUB_IDS.map(id=><option key={id} value={id}>{GARDEN_SHRUBS[id].label[lang]} · {FARM_SEASON_NAMES[GARDEN_SHRUBS[id].season][lang]}</option>)}
      </select>
      <button type="button" data-shrub-plant disabled={paused} onClick={()=>act({kind:'plant-shrub',species:shrubSpecies,site,day})}><Sprout size={16}/>{L('低木を植える','Plant shrub','ていぼくを うえる')} · {GARDEN_SHRUB_PRICE}</button>
     </div>
     {matches.map(c=><div className="flower-cross" key={c.a+'-'+c.b}>
      <strong>{L('交配結果：','Hybrid: ','こうはいの けっか：')}{GARDEN_COLORS[c.child].label[lang]} {GARDEN_SPECIES[c.species][lang]}</strong>
      <small>{L('親の鉢','Parent pots','おやの はち')} {c.a+1} + {c.b+1}</small>
      <button type="button" data-flower-cross={c.child} disabled={!c.ready||paused} onClick={()=>{stop();setReview({kind:'cross',day,site,...c});setNotice(undefined);}}>{c.ready?L('交配を確認','Review cross','こうはいの かくにん'):L('両方に水が必要','Water both parents','りょうほうに みずが ひつよう')}</button>
     </div>)}
     {review?.kind==='cross'&&<div className="orchard-confirm">
      <p>{GARDEN_COLORS[review.child].label[lang]} {GARDEN_SPECIES[review.species][lang]} · {L('鉢','Pot','はち')} {review.site+1}</p>
      <button type="button" data-flower-confirm onClick={()=>act(review)}>{L('この内容で交配','Confirm cross','この いろで こうはい')}</button>
      <button type="button" data-flower-cancel onClick={()=>setReview(undefined)}>{L('やめる','Cancel','やめる')}</button>
     </div>}
    </>}
   </div>}
   {site<0&&<p className="orchard-tip">{L('鉢の隣まで歩くと種まきや水やりができます。','Walk beside a pot to plant or water.','はちの となりまで あるくと おせわが できるよ。')}</p>}
   <p role="status" className="orchard-notice">{notice&&notices[notice][lang]}</p>
   <button type="button" data-flower-leave onClick={()=>{stop();onBack();}}><ArrowLeft size={16}/>{L('工作台へ戻る','Back to workshop','こうさくだいへ もどる')}</button>
  </div>
 </section>;
}
