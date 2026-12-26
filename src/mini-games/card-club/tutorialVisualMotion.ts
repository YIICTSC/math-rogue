import type {VisualItem,VisualScene} from './tutorialVisualModel';

export type MotionEffect='fade'|'deal'|'flow'|'group'|'score';
export type MotionItem={beat:number;effect:MotionEffect;order?:number};
export type MotionRow={items:readonly MotionItem[];start:number;ready:number;group:boolean;result:boolean};
export type DiagramMotion={rows:readonly MotionRow[];last:number;interval:number};

const contains=(s:string,re:RegExp)=>re.test(s);
const handWords=/手札|持つ|合法|候補|選べる|交換|伏せ札|捨て札|hand|held|legal|options|exchange|hidden reserve|discard|stock|talon/i;
const groupWords=/メルド|マリッジ|カナスタ|連番|シークエンス|セット|ペア|四枚組|三枚組|二枚組|同じ数字の組|組に足す|左の五枚|右の五枚|手役|役の|ロケット|階段|ボム|meld|marriage|canasta|sequence|set\b|pair\b|of a kind|run\b|rocket|bomb|combination/i;
const notGroup=/相殺|キャンセ|cancel|同じ強さ|引き分け|無効|秘密|secret|交換|exchange|pass|discard/i;
const playWords=/一巡の勝負|後のトリック|リード|最初の札|最初の手|第一|第二|第三|四人目|続いて出|トリック例|札比べ|出す札|出された札|出されたペア|場の最後|場の札|先手|lead|first card|second card|third card|fourth card|one trick\b|later trick\b|trick example|played card|play(ed)? from|on the table/i;

/** An authored illustration is a teaching state, not a match simulation.
 * Sequence only actions/operators, a played trick or formation of a group.
 * A hand of alternatives is revealed together; it must not look like multiple
 * legal alternative cards are all played in one turn. Geographic facts fade. */
export function planDiagram(scene:VisualScene,animated=true):DiagramMotion{
 if(!animated)return {rows:scene.rows.map(row=>({items:row.items.map(()=>({beat:0,effect:'fade'})),start:0,ready:0,group:false,result:false})),last:0,interval:0};
 let cursor=0,ordinal=0;
 const rows:MotionRow[]=scene.rows.map(row=>{
  const label=row.label.slice(0,2).join(' '),cards=row.items.filter(x=>x.type==='card');
  const fact=scene.kind==='fact'||scene.kind==='seats';
  const operators=row.items.some(i=>i.type==='glyph');
  const group=!fact&&!operators&&cards.length>=2&&contains(label,groupWords)&&!contains(label,notGroup)&&!row.items.some(i=>i.tone==='blocked');
  const play=!fact&&!group&&cards.length>0&&contains(label,playWords)&&!contains(label,handWords);
  const score=scene.kind==='score'||row.items.some(i=>i.type==='glyph'&&i.glyph==='=');
  const sequential=!fact&&(operators||group||play||score);
  const start=cursor;
  const items=row.items.map((item:VisualItem):MotionItem=>{
   const effect:MotionEffect=fact?'fade':group?'group':play&&item.type==='card'?'deal':operators?'flow':score?'score':'fade';
   const beat=cursor;if(sequential)cursor++;
   return {beat,effect,...(play&&item.type==='card'?{order:++ordinal}:{})};
  });
  if(!sequential)cursor++;
  // Give a formed combination or calculated result a distinct ending beat.
  const result=group||score||(play&&cards.length>1&&row.items.some(i=>i.tone==='good'))||row.items.some(i=>i.type==='glyph'&&i.glyph==='>')&&row.items.some(i=>i.tone==='good');
  const ready=result?cursor++:cursor-1;
  return {items,start,ready,group,result};
 });
 const last=Math.max(0,cursor-1);
 return {rows,last,interval:last?Math.max(85,Math.min(225,Math.round(2250/last))):0};
}
