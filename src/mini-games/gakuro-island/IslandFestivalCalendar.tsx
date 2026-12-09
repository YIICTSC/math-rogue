import {IslandFestivalDaily} from './IslandFestivalDaily';
import {isDailyFestival} from './islandFestivalDailyRules';
import {IslandFestivalNature} from './IslandFestivalNature';
import {isNatureFestival} from './islandFestivalNatureRules';
import {HarborSummerBackdrop,IslandFestivalHarbor} from './IslandFestivalHarbor';
import {isHarborChallenge,isSummerHarborEvent} from './islandFestivalHarborRules';
import {FESTIVAL_FURNITURE,festivalFurnitureFor} from './islandFestivalFurniture';
import {useEffect,useRef,useState} from 'react';
import {FESTIVALS,festivalDate,festivalIsLive,festivalPattern,type Festival,type FestivalDateSource,type FestivalLedger,FESTIVAL_RIBBONS,type FestivalRibbon} from './islandFestivalEvents';
import {FESTIVAL_MUSIC,scheduleFestivalMusic,type FestivalMusicId} from './islandFestivalMusic';
import './islandFestivalCalendar.css';
export type Result='recorded'|'replayed'|'retry'|'stale'|'save-failed';
type Props={state:FestivalDateSource&{festivalJournal?:FestivalLedger};lang:0|1|2;sound:boolean;
 onFinish:(id:string,variant:number,moves:readonly number[])=>Result;initial?:string;onLocate?:(id:string)=>void;onWear?:(value:FestivalRibbon|undefined)=>'done'|'stale'|'save-failed'};
export function IslandFestivalCalendar({state,lang,sound,onFinish,initial,onLocate,onWear}:Props){
 const L=(a:string,b:string,c:string)=>[a,b,c][lang],now=festivalDate(state);
 const [harborTrial,nextHarborTrial]=useState(0);
 const [tab,setTab]=useState('today'),[month,setMonth]=useState(now.month);
 const [pick,select]=useState<Festival>(),[variant,setVariant]=useState(now.day);
 const [shown,show]=useState(true),[moves,setMoves]=useState<number[]>([]),[result,report]=useState<Result>(),[greet,setGreet]=useState(false);
 const [song,setSong]=useState<string>(),audio=useRef<AudioContext>(undefined),stop=useRef<()=>void>(undefined);
 useEffect(()=>()=>{stop.current?.();void audio.current?.close().catch(()=>{});},[]);
 useEffect(()=>{if(!sound){stop.current?.();setSong(undefined);}},[sound]);
 const [wearResult,setWearResult]=useState<'done'|'stale'|'save-failed'>();
 const stamps=state.festivalJournal?.stamps??[];
 const begin=(e:Festival,met=false)=>{
  nextHarborTrial(n=>n+1);select(e);setVariant(now.day);show(true);setMoves([]);report(undefined);setGreet(met);
 };
 useEffect(()=>{if(initial==='harbor-summer-venue'){setTab('harbor');return;}const e=FESTIVALS.find(row=>row.id===initial);if(e)begin(e,true);},[initial]);
 const monthName=(n:number)=>lang===1?new Intl.DateTimeFormat('en',{month:'short',timeZone:'UTC'}).format(new Date(Date.UTC(2026,n-1))):n+'月';
 const list=FESTIVALS.filter(e=>tab==='harbor'?isSummerHarborEvent(e.id):tab==='visitors'?!!e.visitor:tab==='year'?e.month===month:tab==='daily'?!e.visitor&&!e.month:festivalIsLive(e,now));
 const pattern=pick?festivalPattern(pick,variant):[],gift=pick?festivalFurnitureFor(pick.id):undefined;
 const confirm=(candidate:readonly number[])=>{if(pick)report(onFinish(pick.id,variant,candidate));};
 const context=()=>{
  if(!sound||!window.AudioContext)return;
  const ctx=audio.current??(audio.current=new AudioContext());
  void ctx.resume().catch(()=>{});return ctx;
 };
 function play(id:FestivalMusicId){
  stop.current?.();setSong(undefined);
  if(song===id)return;
  const ctx=context();if(!ctx)return;
  stop.current=scheduleFestivalMusic(ctx,id,()=>setSong(undefined));setSong(id);
 }
 function note(n:number){
  const ctx=context();if(!ctx)return;
  const osc=ctx.createOscillator(),gain=ctx.createGain(),at=ctx.currentTime;
  osc.frequency.value=[261.63,329.63,392][n];gain.gain.setValueAtTime(.10,at);
  gain.gain.exponentialRampToValueAtTime(.001,at+.19);osc.connect(gain);gain.connect(ctx.destination);
  osc.start(at);osc.stop(at+.20);osc.onended=()=>{osc.disconnect();gain.disconnect();};
 }
 return <section className="island-festival" data-island-festival data-festival-tab={tab}>
  {!pick?<><div className="gf-festival-hero"><span>✦</span><div><small>{monthName(now.month)} · {L('島の催し','Island events','しまの もよおし')}</small>
   <strong>{L('島の一年、今日から遊ぼう','A year on the island','しまの いちねん、きょうから あそぼう')}</strong>
   <p>{L('時期を逃しても再体験できます。島の時計は変わりません。','Replay events any time without changing the island clock.','いつでも あそべるよ。しまの とけいは かわらないよ。')}</p></div>
   <span aria-label={L('記念スタンプ','Stamps','スタンプ')}>{stamps.length}/{FESTIVALS.length}</span></div>
   <div className="gf-festival-tabs" role="group" aria-label={L('表示切替','Calendar view','ひょうじ')}>
    {([['today','今日','Today','きょう'],['year','年間','Year','いちねん'],['daily','日常','Daily','にちじょう'],['visitors','来訪者','Visitors','らいほうしゃ'],['music','記念品','Keepsakes','きねんひん']] as const).map(([id,a,b,c])=>
     <button type="button" key={id} aria-pressed={tab===id} data-festival-view={id} onClick={()=>setTab(id)}>{L(a,b,c)}</button>)}
   </div>
   {tab==='harbor'&&<div className="gf-harbor-banner"><HarborSummerBackdrop/><span>{L('港の夏便り','Summer on the harbor','みなとの なつだより')}</span></div>}
   {tab==='year'&&<div className="gf-festival-months" role="group" aria-label={L('月','Month','つき')}>
    {Array.from({length:12},(_,i)=><button type="button" key={i} data-festival-month={i+1} aria-pressed={month===i+1} onClick={()=>setMonth(i+1)}>{monthName(i+1)}</button>)}
   </div>}
   {tab==='music'?<ul className="gf-festival-list">{Object.keys(FESTIVAL_MUSIC).map(k=>{
    const id=k as FestivalMusicId,e=FESTIVALS.find(x=>x.id===id)!;
    return <li key={id}><button type="button" data-festival-theme={id} disabled={!stamps.includes(id)||!sound} aria-pressed={song===id} onClick={()=>play(id)}>
     <span aria-hidden="true">{e.icon}</span><span>{e.name[lang]}<small>{song===id?L('停止','Stop','とめる'):stamps.includes(id)?L('曲を聴く','Play theme','きょくを きく'):L('行事をクリアで解放','Clear event to unlock','もよおしで ひらく')}</small></span>
    </button><button type="button" data-festival-ribbon={id} disabled={!stamps.includes(id)||!onWear} aria-pressed={state.festivalJournal?.wear===id} onClick={()=>onWear&&setWearResult(onWear(state.festivalJournal?.wear===id?undefined:id))}>{FESTIVAL_RIBBONS[id].name[lang]} · {state.festivalJournal?.wear===id?L('外す','Take off','はずす'):L('つける','Wear','つける')}</button></li>;
   })}</ul>:<ul className="gf-festival-list">{list.map(e=><li key={e.id}><button type="button" data-festival-event={e.id} onClick={()=>begin(e)}>
    <span aria-hidden="true">{e.icon}</span><span>{e.name[lang]}<small>{isSummerHarborEvent(e.id)?L('港の夏便り','Summer on the harbor','みなとの なつだより')+' · ':isNatureFestival(e.id)?L('三季の観察会','Three-season nature fair','さんきの かんさつかい')+' · ':''}{festivalIsLive(e,now)?L('開催中','Live now','かいさいちゅう'):L('再体験','Replay','もういちど')}{e.visitor?' · '+e.visitor[lang]:''}</small></span>
    {stamps.includes(e.id)&&<span aria-label={L('スタンプ獲得済み','Stamp earned','スタンプ あり')}>✓</span>}</button></li>)}</ul>}
   {tab==='music'&&wearResult&&<p role="status" data-festival-wear-result={wearResult}>{wearResult==='done'?L('リボンの設定を保存しました。','Ribbon choice saved.','リボンを きろく したよ。'):L('保存できませんでした。','Could not save.','ほぞん できなかったよ。')}</p>}
   {tab!=='music'&&!list.length&&<p>{L('今日の催しはありません。「年間」や「日常」から遊べます。','Nothing is live today. Try Year or Daily.','きょうは おやすみ。「いちねん」や「にちじょう」で あそべるよ。')}</p>}
  </>:<article className="gf-festival-game" data-festival-playing={pick.id}>
   <button type="button" data-festival-back onClick={()=>select(undefined)}>‹ {L('カレンダーへ','Back to calendar','カレンダーへ')}</button>
   <div className="gf-festival-scene" data-festival-kind={pick.kind}><span aria-hidden="true">{pick.icon}</span><div><h3>{pick.name[lang]}</h3>
    {pick.visitor&&<strong>{pick.visitor[lang]}</strong>}</div></div>
   {isHarborChallenge(pick.id)?<IslandFestivalHarbor key={pick.id+':'+harborTrial} event={pick.id} day={variant} lang={lang}
     locked={!!result} onAnswer={answer=>{setMoves([...answer]);confirm(answer);}}/>:isNatureFestival(pick.id)?
     <IslandFestivalNature key={pick.id+':'+harborTrial} event={pick.id} day={variant} lang={lang} locked={!!result}
      complete={result==='recorded'||result==='replayed'} onAnswer={answer=>{setMoves([...answer]);confirm(answer);}}/>:
    isDailyFestival(pick.id)&&(!pick.visitor||greet)?<IslandFestivalDaily key={pick.id+':'+harborTrial} event={pick.id} day={variant}
     lang={lang} locked={!!result} guestIndex={now.birthday?now.birthdayIndex:undefined} isLive={festivalIsLive(pick,now)} onTone={sound?note:undefined}
     onAnswer={answer=>{setMoves([...answer]);confirm(answer);}}/>:pick.visitor&&!greet?<button type="button" data-festival-visitor-talk onClick={()=>setGreet(true)}>{L('話しかける','Say hello','はなしかける')}</button>:<>
    <p>{pick.visitor?L('「目印を覚えるのを手伝ってくれる？」','“Could you help me remember this order?”','「じゅんばんを おぼえるのを てつだってね。」'):
      pick.kind==='order'?L('最初にすることから、順番に選ぼう。','Choose the actions from first to last.','はじめに することから えらぼう。'):
      L('見本を覚え、同じ順番を選ぼう。','Remember and repeat the pattern.','おてほんを おぼえ、おなじ じゅんばんに えらぼう。')}</p>
    {pick.id==='fireworks'&&<div className="gf-harbor-banner"><HarborSummerBackdrop show={moves}/><span>{L('港の打ち上げ台','Harbor launch display','みなとの はなびだい')}</span></div>}
    {shown&&pick.kind!=='order'?<><ol className="gf-festival-pattern" aria-label={L('覚える順番','Pattern','おぼえる じゅんばん')}>{pattern.map((n,i)=><li key={i}>{pick.steps[n][lang]}</li>)}</ol>
     <button type="button" data-festival-start onClick={()=>show(false)}>{L('覚えた！','Ready!','おぼえた！')}</button></>:
     <div className="gf-festival-choices">{[2,0,1].map(n=><button type="button" key={n} data-festival-input={n} disabled={!!result||moves.length>=pattern.length} onClick={()=>{
      const next=[...moves,n];setMoves(next);if(pick.kind==='music')note(n);if(next.length===pattern.length)confirm(next);
     }}>{pick.steps[n][lang]}</button>)}</div>}
    <p aria-live="polite">{L('入力','Moves','えらんだ かず')} {moves.length}/{pattern.length}</p>
   </>}
   {['winter-stars','spring-flowers','culture','fishing','sea-opening','watermelon','fireworks','cooking','outfit','sports-day','ensemble'].includes(pick.id)&&onLocate&&
    <button type="button" data-festival-find-venue onClick={()=>onLocate(pick.id)}>{L('会場の場所','Find the venue','かいじょうの ばしょ')}</button>}
   <p>{stamps.includes(pick.id)?L('スタンプ獲得済み','Stamp earned','スタンプ あり'):L('初回クリアで記念スタンプと島コイン','First clear earns a stamp and island coins','はじめて できたら スタンプと コイン')}</p>
   {gift&&<p data-festival-furniture-reward={gift}>{FESTIVAL_FURNITURE[gift].icon} {FESTIVAL_FURNITURE[gift].name[lang]} · {L('マイテント・マイハウスで飾れます。','Place it in your tent or cottage.','おうちに かざれるよ。')}</p>}
   {result&&<div className="gf-festival-result" data-festival-result={result} role="status">
    {result==='recorded'?L('クリア！スタンプを保存しました。','Clear! Stamp saved.','できた！スタンプを おしたよ。'):
    result==='replayed'?L('再体験クリア！','Replay complete!','もういちど できた！'):
    result==='retry'?((isHarborChallenge(pick.id)||isNatureFestival(pick.id)||isDailyFestival(pick.id))?L('条件を見直して、もう一度。','Check the condition and try again.','じょうけんを みて、もういちど。'):L('順番が違います。','That wasn’t the order.','じゅんばんが ちがうよ。')):
    result==='stale'?L('島を開き直してください。','Reopen the island.','しまを ひらきなおしてね。'):
    L('保存できませんでした。報酬はまだ受け取っていません。','Could not save. No reward was granted.','ほぞん できなかったよ。ごほうびは まだだよ。')}
    {result==='save-failed'?<button type="button" data-festival-save-retry onClick={()=>confirm(moves)}>{L('再保存','Retry saving','もういちど ほぞん')}</button>:
     result!=='stale'&&<button type="button" data-festival-again onClick={()=>begin(pick,greet)}>{L('もう一度遊ぶ','Play again','もういちど あそぶ')}</button>}
   </div>}
  </article>}
 </section>;
}
