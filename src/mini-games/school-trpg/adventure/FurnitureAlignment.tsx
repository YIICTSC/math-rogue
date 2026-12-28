import type {Adventure,Garden} from './state';
import type {Local,Send} from './ui';
import type {Text} from './content';
import {furnitureOffset} from './furnitureOffset';

const directions:[number,number,string,Text][]=[
 [-1,-1,'↖',['左上','Upper left','ひだりうえ']],[0,-1,'↑',['上','Up','うえ']],[1,-1,'↗',['右上','Upper right','みぎうえ']],
 [-1,0,'←',['左','Left','ひだり']],[0,0,'◎',['中央','Center','まんなか']],[1,0,'→',['右','Right','みぎ']],
 [-1,1,'↙',['左下','Lower left','ひだりした']],[0,1,'↓',['下','Down','した']],[1,1,'↘',['右下','Lower right','みぎした']]
];
export function FurnitureAlignment({s,home,anchor,piece,t,send}:{s:Adventure;home:Garden;anchor:number;piece:number;t:Local;send:Send}){
 const [currentX,currentY]=furnitureOffset(home,anchor);
 return <details data-furniture-alignment="" style={{width:'100%',minWidth:0,border:'1px solid #ad9c70',borderRadius:6,padding:5,boxSizing:'border-box'}}>
 <summary>{t(['家具の位置を微調整','Fine-tune furniture position','かぐの いちを ちょうせい'])} · {t(directions.find(([x,y])=>x===currentX&&y===currentY)![3])}</summary>
 <small style={{display:'block'}}>{t(['同じ区画内で家具の見た目の位置だけを調整します。通路と占有、材料は変わりません。','Adjust the visual anchor within the same plot. Footprint, walkability and materials remain unchanged.','おなじ マスの なかで かぐの みためを ずらそう。ばしょ、つうろ、ざいりょう は かわらないよ。'])}</small>
 <div role="group" aria-label={t(['区画内の位置','Position within plot','マスの なかの いち'])} style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(40px,1fr))',gap:3,maxWidth:180}}>
 {directions.map(([x,y,icon,name])=><button key={x+','+y} type="button" data-furniture-offset-choice={x+','+y} aria-label={t(name)} title={t(name)} aria-pressed={currentX===x&&currentY===y}
  disabled={currentX===x&&currentY===y} style={{minHeight:40,padding:5,fontSize:'1.15em'}} onClick={()=>send({type:'yard-offset',anchor,piece,x,y,revision:s.revision})}>{icon}</button>)}
 </div>
 </details>
}
