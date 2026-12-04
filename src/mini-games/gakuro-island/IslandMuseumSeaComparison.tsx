import type {ReactNode} from 'react';

const copy=[
 {title:'アサリとヒトデを見比べる',close:'比較を閉じる',clam:'アサリ',star:'ヒトデ',shell:'二枚の殻を持つ軟体動物（二枚貝）。殻の合わせ目を探そう。',arms:'棘皮動物のなかま。中心から広がる腕を探そう。',hint:'同じ海辺でくらしていても、体のつくりや動物のなかまは違います。'},
 {title:'Compare the clam and sea star',close:'Close comparison',clam:'Manila clam',star:'Sea star',shell:'A mollusk with two shells (a bivalve). Look for the seam where the shells meet.',arms:'An echinoderm. Look for the arms that extend from its center.',hint:'They share a coastal habitat, but their bodies are built differently and they belong to different groups.'},
 {title:'あさりと ひとでを みくらべる',close:'くらべるのを やめる',clam:'あさり',star:'ひとで',shell:'にまいの からを もつ、にまいがい。からの あわせめを さがそう。',arms:'きょくひどうぶつの なかま。まんなかから ひろがる うでを さがそう。',hint:'おなじ うみべに いても、からだの つくりや どうぶつの なかまは ちがうよ。'},
] as const;

const shapes={
 clam:<><path d="M14 32Q18 20 30 16Q40 8 50 16Q62 20 66 32Q60 49 40 52Q20 49 14 32Z" fill="#ecd8ac"/><path d="M15 32Q40 40 65 32M20 36Q40 46 60 36"/><path d="M24 29L37 17M44 17L56 29" opacity=".65"/></>,
 star:<><path d="M40 8L47 23L65 24L52 36L56 53L40 44L24 53L28 36L15 24L33 23Z" fill="#f1b2a8"/><circle cx="40" cy="32" r="4" fill="#b25250"/></>,
};

function Specimen({name,shape,children}:{name:string;shape:keyof typeof shapes;children:ReactNode}){
 return <li>
   <svg width="80" height="60" viewBox="0 0 80 60" fill="none" stroke="#594743" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{shapes[shape]}</svg>
   <strong>{name}</strong>
   <p>{children}</p>
 </li>;
}

export function IslandMuseumSeaComparison({lang}:{lang:0|1|2}){
 const t=copy[lang];
 const close=(detail:HTMLDetailsElement)=>{
  detail.open=false;
  detail.querySelector('summary')?.focus();
 };
 return <details data-museum-sea-comparison onKeyDown={event=>{
   if(event.key!=='Escape'||!event.currentTarget.open)return;
   event.preventDefault();event.stopPropagation();close(event.currentTarget);
  }}>
  <summary>{t.title}</summary>
  <ul>
   <Specimen name={t.clam} shape="clam">{t.shell}</Specimen>
   <Specimen name={t.star} shape="star">{t.arms}</Specimen>
  </ul>
  <p>{t.hint}</p>
  <button type="button" onClick={event=>{const detail=event.currentTarget.closest('details');if(detail)close(detail);}}>{t.close}</button>
 </details>;
}
