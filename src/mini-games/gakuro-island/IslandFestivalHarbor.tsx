import {useState} from 'react';
import {Anchor,Check,ChevronDown,ChevronUp,RotateCcw} from 'lucide-react';
import {fishingBite,melonChallenge,shellChallenge,type HarborChallenge} from './islandFestivalHarborRules';

type Words=readonly [string,string,string];
type Props={event:HarborChallenge;day:number;lang:0|1|2;locked:boolean;onAnswer:(moves:readonly number[])=>void};
type Shell=ReturnType<typeof shellChallenge>['cards'][number];
export function HarborSummerBackdrop({show}:{show?:readonly number[]}){
 const colors=['#78dcff','#ffd879','#ffb1dc'];
 return <svg className="gf-harbor-scenery" viewBox="0 0 480 148" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs><linearGradient id="gf-harbor-sky" x2="0%" y2="100%"><stop stopColor={show?'#202d5a':'#89cdd7'}/><stop offset="100%" stopColor={show?'#78516c':'#e7efd0'}/></linearGradient></defs>
  <rect width="480" height="148" fill="url(#gf-harbor-sky)"/>
  <path d="M0 80Q78 61 160 83T325 78T480 72V148H0Z" fill={show?'#304e72':'#559ea5'}/>
  <path d="M10 122h60m145-17h41m106 22h92M307 94h41M56 94h43" opacity=".55" stroke="#d7f1db" strokeWidth="3" strokeLinecap="round"/>
  <path d="M0 112Q38 108 86 134L116 148H0Z" fill="#ddc29a"/>
  <path d="M244 124H472M254 120V146m54-26v26m54-26v26m54-26v26m50-26v26" stroke="#6e514d" strokeWidth="9"/>
  <path d="M273 98H462V121H273Z" fill="#a8775a"/><path d="M277 98h184m-184 7h184m-184 8h184" stroke="#d0a17b" strokeWidth="2"/>
  <path d="M321 94v-30m115 30v-30M306 66h144" stroke="#765e59" strokeWidth="5"/>
  <path d="M311 66l15-19h104l16 19z" fill="#e0aa7f"/><path d="M333 47l-9 19m37-19l-3 19m28-19l3 19m23-19l9 19" stroke="#faf0bf" strokeWidth="5"/>
  <path d="M122 86l15 13h54l17-13z" fill="#aa6d54"/><path d="M158 54v32m0-31l32 25h-32z" fill="#f5e7bb" stroke="#f5e7bb" strokeWidth="2"/>
  {show?.map((note,i)=>{
   const x=40+i*83,y=36+(i%2)*16;
   return <g key={i} fill="none" stroke={colors[note%colors.length]} strokeWidth="2">
    <circle cx={x} cy={y} r="3" fill={colors[note%colors.length]}/>
    {Array.from({length:8},(_,j)=>{const a=j*Math.PI/4;return <path key={j} d={'M'+(x+Math.cos(a)*7)+' '+(y+Math.sin(a)*7)+'l'+(Math.cos(a)*12)+' '+(Math.sin(a)*12)}/>;})}
   </g>;
  })}
 </svg>;
}
function ShellIcon({card}:{card:Shell}){
 return <svg viewBox="0 0 54 46" aria-hidden="true" className="gf-harbor-shell-svg">
  {card.silhouette==='fan'?<path d="M27 40L7 31 4 19 9 10 17 7 26 5 37 7 45 10 50 19 47 31 32 40Z" fill="#ead4a9" stroke="#6c594a" strokeWidth="2"/>:
   <path d="M16 37C3 30 4 12 17 7c12-5 21 2 22 10 0 7-7 11-13 9-4-2-4-7 0-8 4-2 8 2 4 5l17 8 4 7-15 4Z" fill="#d9bd98" stroke="#62534b" strokeWidth="2"/>}
  {card.pattern==='stripe'?<path d="M12 17l14 16m-8-20l12 18m-4-19l10 17" stroke="#895342" opacity=".95" strokeWidth="2" strokeLinecap="round"/>:
   card.pattern==='speckle'?<g fill="#8b5b51"><circle cx="17" cy="21" r="2.2"/><circle cx="28" cy="14" r="1.8"/><circle cx="30" cy="27" r="2.1"/><circle cx="23" cy="30" r="1.8"/></g>:null}
 </svg>;
}
const patternWords:Record<Shell['pattern'],Words>={plain:['模様なし','Plain','もよう なし'],stripe:['しま模様','Striped','しまもよう'],speckle:['点々模様','Speckled','てんてん もよう']};
const shapeWords:Record<Shell['silhouette'],Words>={fan:['扇の形','Fan-shaped','おうぎの かたち'],spiral:['渦巻きの形','Spiral-shaped','うずまきの かたち']};
function Melon({wedges=0}:{wedges?:number}){
 return <svg viewBox="0 0 92 70" aria-hidden="true" className="gf-harbor-melon-svg">
  <ellipse cx="46" cy="57" rx="36" ry="7" fill="#2a4634" opacity=".22"/>
  <circle cx="46" cy="32" r="28" fill="#307851"/><circle cx="46" cy="32" r="23" fill="#f4908b"/>
  {wedges>0&&Array.from({length:wedges},(_,i)=>{const a=i*Math.PI*2/wedges;return <line key={i} x1="46" y1="32" x2={46+24*Math.cos(a)} y2={32+24*Math.sin(a)} stroke="#fff2bc" strokeWidth="1.7"/>;})}
  {Array.from({length:5},(_,i)=>{const a=i*Math.PI*2/5;return <ellipse key={i} cx={46+14*Math.cos(a)} cy={32+14*Math.sin(a)} rx="1.2" ry="2.4" fill="#673d40"/>;})}
 </svg>;
}
export function IslandFestivalHarbor({event,day,lang,locked,onAnswer}:Props){
 const L=(...words:Words)=>words[lang];
 const melon=melonChallenge(day),shells=shellChallenge(day);
 const [ripples,watch]=useState(-1);
 const [cut,setCut]=useState(0),[plates,setPlates]=useState<number[]>([]),[chosen,setChosen]=useState<number[]>([]);
 const served=plates.reduce((a,b)=>a+b,0),remaining=Math.max(0,cut-served);
 const changePlate=(slot:number,delta:number)=>{
  if(delta>0&&remaining<=0||delta<0&&!plates[slot])return;
  setPlates(prev=>prev.map((n,i)=>i===slot?n+delta:n));
 };
 const chooseCut=(n:number)=>{setCut(n);setPlates(Array<number>(melon.visitors).fill(0));};
 if(event==='fishing'){
  const bite=fishingBite(day),biting=ripples===bite, miss=ripples>bite;
  return <section className="gf-harbor-game" data-festival-harbor="fishing">
   <div className="gf-harbor-banner" data-festival-float={ripples<0?'dry':biting?'dip':miss?'gone':'wait'}><HarborSummerBackdrop/>
    <span>{L('釣り場の浮き','Watch the float','うきを みよう')}</span>
    {ripples>=0&&!miss&&<i className="gf-harbor-float" aria-hidden="true"/>}
   </div>
   <p role="status">{ripples<0?L('糸を投げて浮きを観察しよう。','Cast your line to watch the float.','いとを なげて うきを みよう。'):
    biting?L('浮きが沈んだ！ 今が引き上げどき。','The float dipped! Reel in now.','うきが しずんだ！ ひきあげよう。'):
    miss?L('魚は離れていきました。もう一度投げられます。','The fish swam away. Cast again to retry.','さかなは にげたよ。もういちど なげよう。'):
    L('浮きが揺れています。もう少し観察しよう。','The float bobs. Watch one more moment.','うきが ゆれているよ。もうすこし みよう。')}</p>
   <div className="gf-harbor-controls">
    {(ripples<0||miss)?<button type="button" disabled={locked} data-festival-cast onClick={()=>watch(0)}>{L('糸を投げる','Cast','いとを なげる')}</button>:<>
     <button type="button" disabled={locked} data-festival-watch onClick={()=>watch(n=>n+1)}>{L('もう少し観察','Watch one more moment','もうすこし みる')}</button>
     <button type="button" disabled={locked} data-festival-harbor-submit onClick={()=>onAnswer([ripples])}>{L('引き上げる','Reel in','ひきあげる')}</button>
    </>}
   </div>
  </section>;
 }
 return <section className="gf-harbor-game" data-festival-harbor={event} aria-label={L('港の夏便り','Summer on the harbor','みなとの なつだより')}>
  <div className="gf-harbor-banner"><HarborSummerBackdrop/><span><Anchor size={15}/>{L('港の夏便り','Summer on the harbor','みなとの なつだより')}</span></div>
  {event==='watermelon'?<>
   <p>{L(melon.visitors+'人に、スイカをひとり'+melon.perGuest+'切れずつ。最初に何切れにするか決めましょう。',
    'Prepare '+melon.perGuest+' slice(s) each for '+melon.visitors+' guests. First choose how many pieces to cut.',
    melon.visitors+'にんに、ひとり'+melon.perGuest+'きれずつ。なんきれに するか きめよう。')}</p>
   <div className="gf-harbor-cuts">
    {melon.choices.map(n=><button type="button" key={n} disabled={locked} aria-pressed={cut===n} data-festival-cut={n} onClick={()=>chooseCut(n)}>
     <Melon wedges={n}/>{n} {L('切れ','pieces','きれ')}</button>)}
   </div>
   {cut>0&&<>
    <p role="status">{L('台に残っている数','Pieces on the counter','のこり')} <strong>{remaining}</strong> / {cut}</p>
    <div className="gf-harbor-guests">
     {plates.map((n,i)=><div key={i} data-festival-plate={i}>
      <span>{L('お皿','Plate','おさら')} {i+1} · <b>{n}</b></span>
      <div><button type="button" disabled={locked||n===0} aria-label={L('お皿から戻す ','Return a slice from plate ','おさらに もどす ')+(i+1)} onClick={()=>changePlate(i,-1)}><ChevronDown aria-hidden="true" size={15}/></button>
       <button type="button" data-festival-serve={i} disabled={locked||remaining===0} aria-label={L('お皿に一切れ ','Add a slice to plate ','おさらに ひときれ ')+(i+1)} onClick={()=>changePlate(i,1)}><ChevronUp aria-hidden="true" size={15}/></button></div>
     </div>)}
    </div>
   </>}
  </>:<>
   <p>{L('浜の見本に合わせて、模様も形も同じ貝を探そう。','Find a shell with both the matching pattern and shape.','もようも かたちも おなじ かいを さがそう。')}</p>
   <div className="gf-harbor-clue"><ShellIcon card={{slot:-1,pattern:shells.targetPattern,silhouette:shells.targetSilhouette}}/>
    <strong>{patternWords[shells.targetPattern][lang]} + {shapeWords[shells.targetSilhouette][lang]}</strong></div>
   <div className="gf-harbor-shells">{shells.cards.map(card=><button type="button" key={card.slot}
    data-festival-shell={card.slot} disabled={locked} aria-pressed={chosen.includes(card.slot)}
    onClick={()=>setChosen(chosen.includes(card.slot)?[]:[card.slot])}>
     <ShellIcon card={card}/><span>{patternWords[card.pattern][lang]} · {shapeWords[card.silhouette][lang]}</span>
   </button>)}</div>
  </>}
  <div className="gf-harbor-controls">
   <button type="button" disabled={locked||(event==='watermelon'?!cut:!chosen.length)} onClick={()=>{setCut(0);setPlates([]);setChosen([]);}}><RotateCcw size={15}/>{L('やり直す','Reset','やりなおす')}</button>
   <button type="button" data-festival-harbor-submit disabled={locked||(event==='watermelon'?!cut:!chosen.length)}
    onClick={()=>onAnswer(event==='watermelon'?[cut,...plates]:chosen)}><Check size={15}/>{L('できた','Check','できた')}</button>
  </div>
 </section>;
}
