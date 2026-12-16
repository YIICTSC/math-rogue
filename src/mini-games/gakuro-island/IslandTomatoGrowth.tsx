import './islandTomatoGrowth.css';

const stages=['planted','sprout','ripe'] as const;
export type TomatoGrowthStage=typeof stages[number];
const copy=[
 {title:'トマトの育ち方を見比べる',current:'いまの段階',close:'閉じる',labels:['種','芽','熟した実'],note:'成長の一部を描いた図です。花が咲く段階などは省いています。ゲームの日数や水やりの回数は、実際の栽培とは違います。'},
 {title:'Compare tomato growth stages',current:'Current stage',close:'Close growth guide',labels:['Seed','Sprout','Ripe fruit'],note:'This diagram shows only part of the life cycle. It skips flowering and other stages. In-game days and watering are not a guide to growing real tomatoes.'},
 {title:'とまとの そだちかたを みくらべる',current:'いまの すがた',close:'とじる',labels:['たね','め','じゅくした み'],note:'そだちかたの いちぶを かいた ずだよ。はなが さく ところ などは はぶいて いるよ。ゲームの にっすうや みずやりの かいすうは、ほんものの さいばいとは ちがうよ。'},
] as const;

function Glyph({stage}:{stage:TomatoGrowthStage}){
 return <svg viewBox="0 0 64 48" width="64" height="48" aria-hidden="true" focusable="false">
  <path d="M5 42h54" stroke="#9c7050" strokeWidth="2" strokeLinecap="round"/>
  {stage==='planted'?<ellipse cx="32" cy="39" rx="5" ry="2.4" fill="#e7c47c" stroke="#7b522d"/>:null}
  {stage==='sprout'?<><path d="M32 41V23" stroke="#346345" strokeWidth="2.4"/><path d="M32 31q-12 0-11-10 9 0 11 10q1-9 10-12 1 10-10 12" fill="#5f8e53" stroke="#315c37"/></>:null}
  {stage==='ripe'?<><path d="M32 41V7m0 16-13-8m13 13 14-9" stroke="#346345" strokeWidth="2.4"/><path d="M31 18Q14 22 13 10q15 0 18 8m3-2Q47 18 51 9q-13-2-17 7" fill="#5f8e53" stroke="#315c37"/><circle cx="22" cy="30" r="7" fill="#e86a58" stroke="#8a392a"/><circle cx="40" cy="33" r="6" fill="#e86a58" stroke="#8a392a"/></>:null}
 </svg>;
}

export function IslandTomatoGrowth({lang,stage}:{lang:0|1|2;stage:TomatoGrowthStage}){
 const msg=copy[lang];
 const close=(detail:HTMLDetailsElement)=>{
  detail.open=false;
  detail.querySelector('summary')?.focus();
 };
 return <details className="island-tomato-growth" data-island-tomato-growth={stage} onKeyDown={event=>{
  if(event.key!=='Escape'||!event.currentTarget.open)return;
  event.preventDefault();event.stopPropagation();close(event.currentTarget);
 }}>
  <summary>{msg.title}</summary>
  <p className="island-tomato-current">{msg.current}: <strong>{msg.labels[stages.indexOf(stage)]}</strong></p>
  <ol>{stages.map((step,index)=><li key={step} data-tomato-growth-step={step} aria-current={step===stage?'step':undefined}>
   <Glyph stage={step}/><span>{msg.labels[index]}</span>
  </li>)}</ol>
  <p>{msg.note}</p>
  <button type="button" onClick={event=>{const detail=event.currentTarget.closest('details');if(detail)close(detail);}}>{msg.close}</button>
 </details>;
}
