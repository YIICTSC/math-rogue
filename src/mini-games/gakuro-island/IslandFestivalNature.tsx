import {useState} from 'react';
import {Check,Minus,Plus,RotateCcw} from 'lucide-react';
import {autumnLeaves,snowTargets,springBeds,type NatureFestival} from './islandFestivalNatureRules';

type Words=readonly [string,string,string];
type Props={event:NatureFestival;day:number;lang:0|1|2;locked:boolean;complete:boolean;onAnswer:(moves:readonly number[])=>void};
const flowers=[
 {name:['菜の花','Rapeseed','なのはな'],clue:['黄色い花が集まる','Clusters of yellow flowers','きいろい はなが あつまる'],tone:'#f2cd54'},
 {name:['スミレ','Violet','すみれ'],clue:['紫の花びらが五つ','Five purple petals','むらさきの はなびらが いつつ'],tone:'#9080c6'},
 {name:['チューリップ','Tulip','ちゅーりっぷ'],clue:['赤いカップの形','Red cup-shaped flower','あかい カップの かたち'],tone:'#d76478'},
] as const;
const leafTones=['#759b55','#daa141','#b6553d'];
const leafNames=[['緑','Green','みどり'],['黄','Gold','きいろ'],['赤','Red','あか']] as const;
function FlowerMark({id}:{id:number}){
 const f=flowers[id];
 return <svg viewBox="0 0 56 55" className="gf-nature-mark" aria-hidden="true">
  <path d="M28 48V21m0 20q-10 1-14-8q13-1 14 8m0 4q8-10 15-8q-4 9-15 8" fill="none" stroke="#598465" strokeWidth="2.4" strokeLinecap="round"/>
  {id===0?[[28,11],[21,16],[35,16],[28,21]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="5" fill={f.tone} stroke="#8d7627"/>):
   id===1?Array.from({length:5},(_,i)=>{const a=i*2*Math.PI/5;return <circle key={i} cx={28+Math.cos(a)*6} cy={18+Math.sin(a)*6} r="5" fill={f.tone} stroke="#59507c"/>;}):
   <path d="M16 12l6 3 6-7 6 7 6-3c0 9-3 17-12 17s-12-8-12-17z" fill={f.tone} stroke="#a34661"/>}
  {id===1&&<circle cx="28" cy="18" r="2.3" fill="#fff3b9"/>}
 </svg>;
}
function LeafMark({size,color}:{size:number;color:number}){
 const scale=.52+size*.15;
 return <svg viewBox="0 0 60 56" className="gf-nature-mark" aria-hidden="true">
  <g transform={'translate(30 28) scale('+scale+') translate(-30 -28)'}>
   <path d="M30 49L22 40 14 41 15 32 6 24 18 22 14 13 25 15 30 5 36 15 46 13 42 22 54 24 45 32 46 41 38 40Z" fill={leafTones[color]} stroke="#6a5f43"/>
   <path d="M30 49V14m0 24L18 29m12 8l12-9" stroke="#805c41" strokeWidth="1.5" fill="none"/>
  </g>
 </svg>;
}
function SnowView({body,head,complete}:{body:number;head:number;complete:boolean}){
 const bodyRadius=11+body*4,headRadius=8+head*3,bodyY=111-bodyRadius;
 const stackY=bodyY-bodyRadius-headRadius+4;
 return <svg viewBox="0 0 320 115" className="gf-nature-snow" aria-hidden="true">
  <rect width="320" height="115" fill="#c6dfeb"/>
  <path d="M0 75l54-39 36 28 46-40 55 51 44-28 85 33v35H0z" fill="#edf5f6"/>
  <path d="M0 98q60-16 121 3t199-7v21H0z" fill="#fff"/>
  {body>0&&<circle cx={complete?160:106} cy={bodyY} r={bodyRadius} fill="#f5fbfb" stroke="#79aac2" strokeWidth="2"/>}
  {head>0&&<circle cx={complete?160:216} cy={complete?stackY:109-headRadius} r={headRadius} fill="#f8fcfc" stroke="#79aac2" strokeWidth="2"/>}
  {complete&&<g data-festival-snow-complete>
   <path d={'M'+(160-headRadius)+' '+stackY+'h'+headRadius*2+'l-4 6h-'+(headRadius*2-8)+'Z'} fill="#a74e62"/>
   <path d={'M154 '+(stackY+19)+'l-16 11m26-11l12 10'} fill="none" stroke="#a74e62" strokeWidth="4" strokeLinecap="round"/>
   <circle cx="154" cy={stackY-4} r="2" fill="#30495c"/><circle cx="166" cy={stackY-4} r="2" fill="#30495c"/>
   <path d={'M160 '+stackY+'l9 3-9 1Z'} fill="#e89b53"/>
  </g>}
  {!complete&&Array.from({length:body},(_,i)=><circle key={'b'+i} cx={80+i*12} cy="88" r="2" fill="#83aabd"/>)}
  {!complete&&Array.from({length:head},(_,i)=><circle key={'h'+i} cx={192+i*12} cy="81" r="2" fill="#83aabd"/>)}
 </svg>;
}
export function IslandFestivalNature({event,day,lang,locked,complete,onAnswer}:Props){
 const L=(...w:Words)=>w[lang];
 const [seat,pickSeat]=useState(0),[beds,plant]=useState<number[]>([-1,-1,-1]),[tray,file]=useState<number[]>([]);
 const [body,rollBody]=useState(1),[head,rollHead]=useState(1);
 const leaves=autumnLeaves(day),target=snowTargets(day);
 const reset=()=>{pickSeat(0);plant([-1,-1,-1]);file([]);rollBody(1);rollHead(1);};
 const answer=event==='spring-flowers'?beds:event==='autumn'?tray:[body,head];
 const ready=event==='spring-flowers'?beds.every(n=>n>=0):event==='autumn'?tray.length===4:true;
 return <section className="gf-nature-game" data-festival-nature={event}>
  <strong className="gf-nature-label">{L('三季の観察会','Three-season nature fair','さんきの かんさつかい')}</strong>
  {event==='spring-flowers'?<>
   <p>{L('花壇の札と同じ特徴の花を植えよう。先に花壇、次に苗を選びます。','Match each bed’s sign. Choose a bed, then a seedling.','はなだんの ふだに あう はなを うえよう。はなだん、つぎに なえを えらぶよ。')}</p>
   <div className="gf-nature-tray">{springBeds(day).map((id,i)=><button type="button" key={i} data-festival-flower-bed={i}
    aria-pressed={seat===i} onClick={()=>pickSeat(i)} disabled={locked}>
    <small>{L('花壇','Bed','はなだん')} {i+1}</small>
    {beds[i]>=0?<FlowerMark id={beds[i]}/>:<span aria-hidden="true">◌</span>}
    <span>{flowers[id].clue[lang]}</span>
   </button>)}</div>
   <div className="gf-nature-tray">{[2,0,1].map(id=><button type="button" key={id} data-festival-plant={id}
    onClick={()=>{const next=beds.map((n,i)=>i===seat?id:n===id?-1:n);plant(next);const empty=next.indexOf(-1);if(empty>=0)pickSeat(empty);}}
    disabled={locked}><FlowerMark id={id}/>{flowers[id].name[lang]}</button>)}</div>
  </>:event==='autumn'?<>
   <p>{L('葉の標本を小さい順に。同じ大きさなら緑→黄→赤の順で標本帳に貼ろう。',
     'File the leaves from smallest to largest. If they tie, use green, then gold, then red.',
     'ちいさい はから ならべよう。おなじ おおきさは みどり、きいろ、あかの じゅん。')}</p>
   <div className="gf-nature-tray gf-nature-album" aria-label={L('標本帳','Leaf album','ひょうほんちょう')}>{leaves.map((_,i)=>{
    const leaf=leaves.find(c=>c.id===tray[i]);
    return <button type="button" key={i} data-festival-leaf-page={i} onClick={()=>file(tray.filter((__,j)=>j!==i))} disabled={locked||!leaf}>
      <small>{i+1}</small>{leaf?<><LeafMark size={leaf.size} color={leaf.color}/>{leafNames[leaf.color][lang]}</>:<span>·</span>}
    </button>;
   })}</div>
   <div className="gf-nature-tray gf-nature-album">{leaves.map(leaf=><button type="button" key={leaf.id} data-festival-leaf={leaf.id}
    disabled={locked||tray.includes(leaf.id)} aria-label={leafNames[leaf.color][lang]+' · '+L('大きさ','Size','おおきさ')+' '+leaf.size}
    onClick={()=>file([...tray,leaf.id])}><LeafMark size={leaf.size} color={leaf.color}/>{leafNames[leaf.color][lang]}</button>)}</div>
  </>:<>
   <p>{L('雪玉を転がしたり雪を払ったりしてサイズを整えよう。合ったら組み立てます。',
    'Roll or brush snow off the balls to match the board, then build your snowman.',
    'ゆきだまを ころがしたり、ゆきを はらったりして おおきさを あわせよう。')}</p>
   <SnowView body={body} head={head} complete={complete}/>
   <div className="gf-nature-snow-controls">
    {([{key:'body',title:L('からだ','Body','からだ'),count:body,goal:target.body,set:rollBody},
      {key:'head',title:L('あたま','Head','あたま'),count:head,goal:target.head,set:rollHead}] as const).map(ball=><div key={ball.key}>
      <strong>{ball.title} · <span data-festival-snow-size={ball.key}>{ball.count}</span> / {ball.goal}</strong>
      <button type="button" data-festival-snow-brush={ball.key} disabled={locked||ball.count<=1}
        aria-label={ball.title+' · '+L('雪を払う','Brush snow off','ゆきを はらう')} onClick={()=>ball.set(n=>n-1)}><Minus size={15}/></button>
      <button type="button" data-festival-snow-roll={ball.key} disabled={locked||ball.count>=6}
        aria-label={ball.title+' · '+L('転がす','Roll','ころがす')} onClick={()=>ball.set(n=>n+1)}><Plus size={15}/></button>
    </div>)}
   </div>
  </>}
  <div className="gf-harbor-controls">
   <button type="button" disabled={locked} onClick={reset}><RotateCcw size={15}/>{L('最初から','Reset','さいしょから')}</button>
   <button type="button" data-festival-nature-submit disabled={locked||!ready} onClick={()=>onAnswer(answer)}>
    <Check size={15}/>{event==='snow'?L('組み立てる','Build the snowman','くみたてる'):L('できた','Check','できた')}</button>
  </div>
 </section>;
}
