import type {IslandVisitFarmAction,IslandVisitFarmView} from './islandVisitWire';
import type {VisitFarmBed,VisitFarmBedIndex} from './islandVisitFarm';
import './islandVisitFarm.css';
type Lang=0|1|2;
const crops=[['はつか大根','Radish','はつかだいこん'],['さや豆','Peas','さやまめ']] as const;
const status={empty:['種を待つ','Needs seeds','たねを まつ'],seeded:['水を待つ','Needs water','みずを まつ'],growing:['育っています','Growing','そだっています'],ready:['収穫できます','Ready to pick','しゅうかく できるよ'],picked:['収穫済み','Harvested','しゅうかくずみ']} as const;
const moves={seed:['種をまく','Sow seeds','たねを まく'],water:['水をあげる','Water','みずを あげる'],pick:['収穫する','Harvest','しゅうかく する']} as const;
function Crop({bed,index}:{bed:VisitFarmBed;index:VisitFarmBedIndex}){
 const green=index===0?'#599341':'#4e8a66';
 return <svg aria-hidden="true" viewBox="0 0 140 68" className="island-farm-bed-picture">
  <path d="M0 0H140V68H0z" fill="#e7e8b9"/>
  <path d="M10 46l24-16h78l19 16-13 15H27z" fill={bed.stage==='growing'?'#654e45':'#916c4d'}/>
  <path d="M28 45h86m-80 7h69" fill="none" stroke="#d4a470" strokeWidth="2" opacity=".74"/>
  {bed.stage==='seeded'&&<g fill="#fff0a7"><ellipse cx="49" cy="41" rx="4" ry="2"/><ellipse cx="71" cy="41" rx="4" ry="2"/><ellipse cx="94" cy="41" rx="4" ry="2"/></g>}
  {(bed.stage==='growing'||bed.stage==='ready')&&<g fill={green} stroke="#2d5231" strokeWidth="1.7">
    <path d="M47 43V28Q30 26 36 15q12-1 12 13 3-15 13-13 3 12-12 14v14z"/>
    <path d="M71 43V22Q54 20 58 9q12-1 13 12 2-15 13-13 4 13-11 15v20z"/>
    <path d="M94 43V28Q77 26 82 15q12-1 12 12 2-14 13-12 3 12-12 14v14z"/>
   </g>}
  {bed.stage==='ready'&&<g fill={index===0?'#e86b74':'#bbd36f'} stroke={index===0?'#8a4252':'#456747'} strokeWidth="1.2">
   <ellipse cx="48" cy="43" rx="7" ry="5"/><ellipse cx="72" cy="42" rx="8" ry="6"/><ellipse cx="95" cy="43" rx="7" ry="5"/>
  </g>}
  {bed.stage==='picked'&&<><path d="M47 36h47l-7 22H55z" fill="#d5a159" stroke="#78562c" strokeWidth="2"/>
    <path d="M58 37q12-26 24 0M57 45h29m-25 7h23" fill="none" stroke="#78562c" strokeWidth="2"/>
   </>}
 </svg>;
}
export function IslandVisitFarmExercise({lang,role,game,act}:{lang:Lang;role:'host'|'guest';game?:IslandVisitFarmView;act:(msg:IslandVisitFarmAction)=>void}){
 const t=(j:string,e:string,k:string)=>[j,e,k][lang];
 const board=game?.type==='farm-board'?game:null,offer=game?.type==='farm-offer'?game:null;
 if(role==='guest'&&!board&&!offer)return null;
 const count=board?.beds.filter(b=>b.stage==='picked').length??0;
 return <fieldset className="island-visit-farm" data-island-visit-farm={board?count===2?'complete':'board':offer?'offered':'idle'}>
  <legend>{t('いっしょに菜園','Shared kitchen garden','いっしょに さいえん')}</legend>
  {!board&&role==='host'&&<>
   <p>{t('2人で種まきと水やりを交代し、2区画を収穫します。','Two visitors trade jobs to grow and harvest both beds.','ふたりで やくわりを こうたいし、ふたつの はたけを そだてよう。')}</p>
   <button onClick={()=>act({type:'farm-start'})}>{t('共同菜園を始める','Start shared garden','いっしょに さいえんを はじめる')}</button>
  </>}
  {offer&&<>
   <p>{t('訪問中だけの菜園です。通常の作物や記録は変わりません。','This garden lasts only for the visit. It does not change your crops or records.','この ほうもんだけの はたけです。いつもの さくもつや きろくは かわりません。')}</p>
   <button disabled={offer.full} onClick={()=>act({type:'farm-join',round:offer.round,attempt:offer.attempt})}>{t('共同菜園に参加する','Join shared garden','いっしょに さいえんに さんか')}</button>
   {offer.full&&<p>{t('2人が参加中です。','The two garden spots are taken.','ふたりが さんかちゅうです。')}</p>}
  </>}
  {board&&<>
   <p className="island-farm-progress" role="status" aria-live="polite">{count===2?t('2人で収穫できた！','You harvested both beds together!','ふたりで しゅうかく できた！'):
    board.people<2?t('2人の参加を待っています。','Waiting for two gardeners.','ふたりの さんかを まっています。'):
    t('種まきと水やりは別の人が担当します。','One sows while the other waters.','たねまきと みずやりは べつの ひとが やります。')} <strong data-island-farm-total={count}>{count}/2</strong></p>
   <div className="island-farm-beds">{([0,1] as const).map(index=>{
    const bed=board.beds[index];
    return <section className="island-farm-bed" key={index} data-island-farm-bed={index} data-island-farm-stage={bed.stage}>
     <h4>{crops[index][lang]}</h4><Crop bed={bed} index={index}/><p>{status[bed.stage][lang]}</p>
     {role==='guest'&&bed.move&&<button type="button" data-island-farm-action={bed.move} aria-label={moves[bed.move][lang]+' '+crops[index][lang]}
      onClick={()=>{if(bed.move)act({type:'farm-tend',round:board.round,attempt:board.attempt,bed:index,turn:bed.turn,move:bed.move});}}>{moves[bed.move][lang]}</button>}
    </section>;
   })}</div>
   <button onClick={()=>role==='host'?act({type:'farm-stop'}):act({type:'farm-leave',round:board.round,attempt:board.attempt})}>
    {role==='host'?t('共同菜園を終了','End shared garden','いっしょの さいえんを おわる'):t('菜園だけをやめる','Leave only the garden','さいえんだけを やめる')}</button>
  </>}
 </fieldset>;
}
