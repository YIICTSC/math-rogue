import {useEffect,useRef,useState} from 'react';
import {Archive,Camera,Check,Gift,MapPin,Recycle,RotateCcw,ShoppingBasket} from 'lucide-react';
import {anniversaryAlbum,birthdayGift,canStepWay,cleanupKinds,ensembleScore,exerciseMoves,harborWay,merchantShelf,type DailyFestival} from './islandFestivalDailyRules';

type Words=readonly [string,string,string];
type Props={event:DailyFestival;day:number;lang:0|1|2;locked:boolean;onAnswer:(moves:readonly number[])=>void;
 guestIndex?:number;isLive:boolean;onTone?:(tone:number)=>void};
const w=(ja:string,en:string,hi:string):Words=>[ja,en,hi];
const paper=[w('花柄','Flowers','はなもよう'),w('しま模様','Stripes','しまもよう'),w('星柄','Stars','ほしもよう')];
const gift=[w('木の小鳥','Wooden bird','きの ことり'),w('お花のブローチ','Flower pin','はなの ブローチ'),w('貝の小箱','Shell box','かいの こばこ')];
const ribbon=[w('青','Blue','あお'),w('黄','Yellow','きいろ'),w('桃','Pink','ももいろ')];
const giftArt=['🕊','✿','🐚'],colors=['#4895be','#dcaf47','#d779a0'];
const photos=[
 {name:w('朝の桟橋','Morning pier','あさの さんばし'),bg:'#8ab8c3',front:'#548a92',shape:'pier'},
 {name:w('花咲く庭','Flower garden','はなさく にわ'),bg:'#d8d7a5',front:'#86a465',shape:'garden'},
 {name:w('夕方の広場','Evening plaza','ゆうがたの ひろば'),bg:'#e8b4a0',front:'#bf8d7d',shape:'plaza'},
 {name:w('夜の灯り','Evening lanterns','よるの あかり'),bg:'#576b91',front:'#3f5779',shape:'lantern'},
] as const;
const motions=[w('背伸び','Stretch','せのび'),w('腕回し','Arm circles','うでまわし'),w('深呼吸','Breathe','しんこきゅう')];
const products=[w('ガラスランタン','Glass lantern','ガラスランタン'),w('糸巻き','Spool','いとまき'),w('木箱','Crate','きばこ')];
const bins=[w('紙','Paper','かみ'),w('びん','Glass','びん'),w('かん','Cans','かん')];
const trash=[w('紙袋','Paper bag','かみぶくろ'),w('空きびん','Empty bottle','あきびん'),w('空きかん','Empty can','あきかん')];
const actors=[w('こむぎ','Komugi','こむぎ'),w('ゆずは','Yuzuha','ゆずは'),w('まめた','Mameta','まめた'),w('しおん','Shion','しおん')];
function Photo({n}:{n:number}){
 const p=photos[n];
 return <svg viewBox="0 0 100 68" className="gf-daily-photo" aria-hidden="true">
  <rect width="100" height="68" rx="4" fill={p.bg}/><path d="M0 47Q20 34 47 47T100 45V68H0z" fill={p.front}/>
  {p.shape==='pier'?<path d="M18 64l34-39h8L46 65zM13 55h49m-41 1v10m33-12v12" fill="#a77a59" stroke="#715645" strokeWidth="2"/>:
   p.shape==='garden'?<g fill="#eb895d">{[0,1,2,3,4].map(i=><circle key={i} cx={13+i*19} cy={43+(i%2)*10} r="5"/>)}</g>:
   p.shape==='plaza'?<path d="M24 58V34h51v24M13 36l37-25 36 25" fill="#e8c88e" stroke="#aa7060" strokeWidth="3"/>:
   <g stroke="#f8d985" fill="#f7c96d">{[15,36,58,80].map(x=><path key={x} d={'M'+x+' 29h8v11h-8z M'+(x+4)+' 40v14'}/>)}</g>}
 </svg>;
}
function GiftPreview({picked}:{picked:readonly number[]}){
 const [art,present,tie]=picked;
 return <svg viewBox="0 0 190 80" className="gf-daily-gift" aria-hidden="true">
  <rect width="190" height="80" rx="9" fill="#eddfbf"/>
  <rect x="54" y="17" width="82" height="53" rx="6" fill={art>=0?['#e5b2a4','#b3c8a9','#b8b9d5'][art]:'#eee4d1'} stroke="#947c6b"/>
  {art===1&&[0,1,2].map(n=><path key={n} d={'M'+(68+n*18)+' 18v51'} stroke="#e9f0d9" strokeWidth="6"/>)}
  {art===0&&[0,1,2].map(n=><circle key={n} cx={69+n*23} cy={32+n%2*18} r="6" fill="#fff1c8"/>)}
  {art===2&&[0,1,2].map(n=><text key={n} x={62+n*23} y={38+n%2*10} fill="#fdf1a4" fontSize="15">✧</text>)}
  {present>=0&&<text x="91" y="59" fill="#4f6d65" fontSize="18">{giftArt[present]}</text>}
  {tie>=0&&<path d="M54 40h82M91 17v53M91 40q-20-21-18-9q-1 9 18 9q19-19 19-8q4 9-19 8z" fill="none" stroke={colors[tie]} strokeWidth="4"/>}
 </svg>;
}

export function IslandFestivalDaily({event,day,lang,locked,onAnswer,guestIndex,isLive,onTone}:Props){
 const L=(...s:Words)=>s[lang],target=birthdayGift(day),album=anniversaryAlbum(day),route=harborWay(day),shelf=merchantShelf(day),kinds=cleanupKinds(day),routine=exerciseMoves(day);
 const [picked,pick]=useState<number[]>([-1,-1,-1]),[albumPages,file]=useState<number[]>([]),[walk,go]=useState<number[]>([route.start]);
 const [slot,chooseSlot]=useState(0),[stock,store]=useState<number[]>([-1,-1,-1]),[active,choose]=useState<number>(0),[sorted,sort]=useState<number[]>(Array(6).fill(-1));
 const [practice,setPractice]=useState(false),[cue,setCue]=useState(-1),[steps,setSteps]=useState<number[]>([]),[retryBeat,setRetryBeat]=useState(false);
 const [notes,compose]=useState<number[]>([-1,-1,-1,-1]);
 const song=useRef<number[]>([]);
 const presses=useRef<number[]>([]),next=useRef<number>(undefined),last=useRef(-1);
 const clearBeat=()=>{if(next.current!==undefined)window.clearTimeout(next.current);next.current=undefined;};
 const stopPreview=()=>{song.current.forEach(id=>window.clearTimeout(id));song.current=[];};
 useEffect(()=>()=>{clearBeat();stopPreview();},[]);
 const reset=()=>{stopPreview();compose([-1,-1,-1,-1]);pick([-1,-1,-1]);file([]);go([route.start]);chooseSlot(0);store([-1,-1,-1]);choose(0);sort(Array(6).fill(-1));clearBeat();setCue(-1);setSteps([]);presses.current=[];last.current=-1;setRetryBeat(false);};
 const startBeat=()=>{
  clearBeat();presses.current=[];last.current=-1;setSteps([]);setRetryBeat(false);setCue(0);
  if(practice)return;
  const tick=(i:number)=>{
   next.current=window.setTimeout(()=>{
    if(last.current!==i){setCue(-1);setRetryBeat(true);return;}
    if(i+1>=routine.length){setCue(routine.length);return;}
    setCue(i+1);tick(i+1);
   },1000);
  };
  tick(0);
 };
 const press=(motion:number)=>{
  if(cue<0||cue>=routine.length||last.current===cue)return;
  if(routine[cue]!==motion){clearBeat();setCue(-1);setRetryBeat(true);return;}
  last.current=cue;presses.current.push(motion);setSteps([...presses.current]);
  if(practice||cue+1===routine.length)setCue(cue+1);
  if(cue+1===routine.length)clearBeat();
 };
 const now=walk.at(-1)!;
 const moves=event==='birthday'?picked:event==='anniversary'?albumPages:event==='traveling-merchant'?stock:event==='wayfarer'?walk:event==='clean-up'?sorted:event==='ensemble'?notes:steps;
 const done=event==='anniversary'?albumPages.length===2:event==='wayfarer'?now===route.goal:event==='exercise'?steps.length===routine.length:moves.every(x=>x>=0);
 return <section className="gf-daily-game" data-festival-daily={event}>
  {event==='birthday'?<>
   <strong className="gf-daily-title"><Gift size={17}/>{actors[guestIndex??day%4][lang]} · {isLive?L('今日の誕生会','Birthday today','きょうの たんじょうかい'):L('誕生日の思い出','Birthday memories','たんじょうびの おもいで')}</strong>
   <p>{L('お祝いの見本に合わせて、包装紙・中身・リボンを選ぼう。何度でも直せます。',
     'Match the card: choose wrapping, a gift and ribbon. You can change each choice.',
     'おてほんに あわせて、かみ・なかみ・リボンを えらぼう。')}</p>
   <GiftPreview picked={picked}/>
   {[paper,gift,ribbon].map((choices,i)=><fieldset key={i} className="gf-daily-options">
    <legend>{[L('包装紙','Wrapping','つつみがみ'),L('贈り物','Gift','おくりもの'),L('リボン','Ribbon','リボン')][i]} · {choices[target[i]][lang]}</legend>
    {choices.map((label,j)=><button type="button" key={j} data-festival-birthday-choice={i+','+j} disabled={locked} aria-pressed={picked[i]===j}
      onClick={()=>pick(picked.map((n,k)=>k===i?j:n))}>{label[lang]}</button>)}
   </fieldset>)}
  </>:event==='anniversary'?<>
   <strong className="gf-daily-title"><Camera size={17}/>{L('島の写真アルバム','Island photo album','しまの しゃしん アルバム')}</strong>
   <p>{L('今年の見出しに合う写真を順番に貼ろう。','Place the matching photos in the order of the captions.','みだしに あう しゃしんを じゅんばんに はろう。')}</p>
   <div className="gf-daily-album">{album.map((n,i)=><button type="button" key={i} disabled={locked||albumPages[i]===undefined} data-festival-photo-page={i}
    aria-label={L('ページ','Page','ページ')+' '+(i+1)+' · '+photos[n].name[lang]}
    onClick={()=>file(albumPages.filter((_,j)=>i!==j))}>{albumPages[i]!==undefined?<Photo n={albumPages[i]}/>:<Camera size={18}/>}<small>{photos[n].name[lang]}</small></button>)}</div>
   <div className="gf-daily-grid">{photos.map((p,i)=><button type="button" key={i} data-festival-photo={i} onClick={()=>file([...albumPages,i])}
    disabled={locked||albumPages.length>=2||albumPages.includes(i)}><Photo n={i}/><span>{p.name[lang]}</span></button>)}</div>
  </>:event==='traveling-merchant'?<>
   <strong className="gf-daily-title"><ShoppingBasket size={17}/>{L('旅商人の展示棚','Haru’s market shelf','たびしょうにんの たな')}</strong>
   <p>{L('割れ物は目線の棚、糸巻きは真ん中、重い箱は一番下。棚を選んで品物を置こう。',
    'Put the fragile item at eye level, the spool in the middle and the heavy crate on the bottom.',
    'われものは うえ、いとまきは まんなか、おもい はこは した。たなを えらんで おこう。')}</p>
   <div className="gf-daily-shelves">{stock.map((n,i)=><button type="button" key={i} data-festival-shelf={i} aria-pressed={i===slot}
    disabled={locked} onClick={()=>chooseSlot(i)}><span>{[L('上段','Top','うえ'),L('中段','Middle','まんなか'),L('下段','Bottom','した')][i]}</span>
    <strong>{n<0?'□':products[n===shelf.fragile?0:n===shelf.roll?1:2][lang]}</strong></button>)}</div>
   <div className="gf-daily-album">{[shelf.fragile,shelf.roll,shelf.heavy].map((id,i)=><button type="button" key={id} data-festival-stock={id} disabled={locked}
    onClick={()=>{const n=stock.map((old,j)=>j===slot?id:old===id?-1:old);store(n);const empty=n.indexOf(-1);if(empty>=0)chooseSlot(empty);}}>
     <span aria-hidden="true">{['🏮','🧵','📦'][i]}</span>{products[i][lang]}</button>)}</div>
  </>:event==='wayfarer'?<>
   <strong className="gf-daily-title"><MapPin size={17}/>{L('旅人と島の小道','A trail for Nagi','たびびとと しまの こみち')}</strong>
   <p>{L('桟橋から一歩ずつ。岩をよけ、広場に寄って博物館まで案内しよう。',
    'Walk tile by tile from the pier. Avoid rocks, visit the plaza, then reach the museum.',
    'さんばしから いっぽずつ。いわを よけ、ひろばを とおって はくぶつかんへ。')}</p>
   <div className="gf-daily-map" role="group" aria-label={L('島の道','Island path','しまの みち')}>
    {Array.from({length:16},(_,i)=>{
     const rock=route.blocked.includes(i),current=now===i,onPath=walk.includes(i);
     const name=i===route.start?L('桟橋','Pier','さんばし'):i===route.checkpoint?L('広場','Plaza','ひろば'):i===route.goal?L('博物館','Museum','はくぶつかん'):rock?L('岩','Rock','いわ'):L('道','Path','みち');
     return <button type="button" data-festival-way={i} data-way-mark={current?'current':onPath?'walked':rock?'rock':'free'}
      aria-label={Math.floor(i/4)+1+', '+(i%4+1)+' · '+name} key={i}
      disabled={locked||!canStepWay(now,i,route.blocked)||onPath||(i===route.goal&&!walk.includes(route.checkpoint))}
      onClick={()=>go([...walk,i])}>{rock?'◼':i===route.start?'⚓':i===route.checkpoint?'✦':i===route.goal?'▰':current?'●':onPath?'•':'·'}</button>;
    })}
   </div>
   <button type="button" data-festival-way-undo disabled={locked||walk.length<=1} onClick={()=>go(walk.slice(0,-1))}>{L('一歩戻る','Undo a step','いっぽ もどる')}</button>
  </>:event==='clean-up'?<>
   <strong className="gf-daily-title"><Recycle size={17}/>{L('浜辺の落とし物仕分け','Beach clean-up sorting','はまべの しわけ')}</strong>
   <p>{L('海辺のごみを一つ拾い、種類に合う箱へ。まちがいは回収前に直せます。',
    'Pick up litter, then choose its sorting bin. Move any item again before submitting.',
    'ごみを ひろい、しゅるいに あう はこへ。あとで えらびなおせるよ。')}</p>
   <div className="gf-daily-litter">{kinds.map((n,i)=><button type="button" disabled={locked} aria-pressed={i===active} key={i}
    data-festival-litter={i} onClick={()=>choose(i)}><span aria-hidden="true">{['▤','◈','▥'][n]}</span>
    <small>{trash[n][lang]}{sorted[i]>=0?' → '+bins[sorted[i]][lang]:''}</small></button>)}</div>
   <div className="gf-daily-options">{bins.map((b,i)=><button type="button" disabled={locked} key={i} data-festival-bin={i}
    onClick={()=>{const next=sorted.map((n,j)=>j===active?i:n);sort(next);const empty=next.indexOf(-1);if(empty>=0)choose(empty);}}>
     <Archive size={16}/>{b[lang]}</button>)}</div>
  </>:event==='ensemble'?<>
   <strong className="gf-daily-title">{L('広場の音を並べよう','Write a plaza melody','ひろばの おとを ならべよう')}</strong>
   <p>{L('4つの位置に音を置いて楽譜をつくろう。試聴してからでも直せます。','Place a note at each of four beats. Preview and edit your tune.', '4つの ばしょに おとを おこう。ためしに きいてから なおせるよ。')}</p>
   <div className="gf-daily-grid" aria-label={L('楽譜','Score','がくふ')}>{ensembleScore(day).map((tone,i)=><button type="button" key={i}
    data-festival-song-cell={i} aria-pressed={slot===i} disabled={locked} onClick={()=>chooseSlot(i)}>
     <small>{i+1} · {['ド','ミ','ソ'][tone]}</small><strong>{notes[i]<0?'·':['ド','ミ','ソ'][notes[i]]}</strong>
   </button>)}</div>
   <div className="gf-daily-options">{[0,1,2].map(n=><button type="button" data-festival-note={n} key={n} disabled={locked}
     onClick={()=>{stopPreview();compose(notes.map((p,i)=>i===slot?n:p));onTone?.(n);}}>{['ド / C','ミ / E','ソ / G'][n]}</button>)}</div>
   <button type="button" data-festival-song-preview disabled={notes.every(n=>n<0)||!onTone}
    onClick={()=>{stopPreview();song.current=notes.flatMap((n,i)=>n<0?[]:[window.setTimeout(()=>onTone?.(n),i*330)]);}}>
    {L('いまの曲を試聴','Preview your tune','いまの きょくを きく')}</button>
  </>:<>
   <strong className="gf-daily-title">{L('ラジオ体操の合図','Radio exercise cues','ラジオたいそうの あいず')}</strong>
   <p>{L('合図の動きを選ぼう。練習では時間制限なし。どちらでもスタンプを受け取れます。',
    'Choose the shown motion. Practice has no time limit and earns the same stamp.',
    'あいずの うごきを えらぼう。れんしゅうは じかん なし。どちらでも スタンプが もらえるよ。')}</p>
   <label><input type="checkbox" data-festival-exercise-practice checked={practice} disabled={locked||cue>=0&&cue<routine.length}
    onChange={e=>setPractice(e.target.checked)}/>{L('ゆっくり練習','Untimed practice','ゆっくり れんしゅう')}</label>
   <div className="gf-daily-beat" role="status" data-festival-motion={cue>=0&&cue<routine.length?routine[cue]:undefined}>
    {retryBeat?L('合図を見てもう一度','Try the cues again','あいずを みて もういちど'):
     cue<0?L('準備','Ready','ようい'):cue>=routine.length?L('最後までできました','Routine complete','さいごまで できた'):motions[routine[cue]][lang]}
   </div>
   {(cue<0||cue>=routine.length)&&<button type="button" data-festival-exercise-start disabled={locked} onClick={startBeat}>{L('始める','Start','はじめる')}</button>}
   <div className="gf-daily-options">{motions.map((m,i)=><button type="button" key={i} data-festival-motion-button={i}
    disabled={locked||cue<0||cue>=routine.length||last.current===cue} onClick={()=>press(i)}>{m[lang]}</button>)}</div>
   <p aria-live="polite">{steps.length}/{routine.length}</p>
  </>}
  <div className="gf-harbor-controls"><button type="button" disabled={locked} onClick={reset}><RotateCcw size={15}/>{L('最初から','Reset','さいしょから')}</button>
   <button type="button" data-festival-daily-submit disabled={locked||!done} onClick={()=>onAnswer(moves)}><Check size={15}/>{L('できた','Check','できた')}</button></div>
 </section>;
}
