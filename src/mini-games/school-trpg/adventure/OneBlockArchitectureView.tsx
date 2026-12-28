import React from 'react';
import { Hammer, House, DoorOpen, ArrowUp, Trash2, Fence, Check } from 'lucide-react';
import type { Local } from './ui';
import { MATERIAL_NAMES,MATERIALS,neighbors,CORE,type OneBlock,type IslandAction,type Stock } from './oneBlockState';
import { EDGE_COST,EDGE_KINDS,edgeAt,roomForBed,hasHome,type EdgeDirection,type EdgeKind,type IslandEdge } from './oneBlockArchitecture';
import type { Text } from './content';

export const EDGE_LABEL:Record<EdgeKind,Text>={fence:['木の囲い','Wood fence','きの かこい'],stone:['石壁','Stone wall','いしの かべ'],door:['木の扉','Wood door','きの とびら']};
const DIR:Text[]=[['南東','SE','なんとう'],['南西','SW','なんせい'],['北西','NW','ほくせい'],['北東','NE','ほくとう']];
const verts=[[[40,0],[0,20]],[[0,20],[-40,0]],[[-40,0],[0,-20]],[[0,-20],[40,0]]] as const;
export function IslandEdgeArt({prefix,side,edge,preview,valid=true}:{prefix:string;side:EdgeDirection;edge:IslandEdge;preview?:boolean;valid?:boolean}){
 const [a,b]=verts[side],dx=b[0]-a[0],dy=b[1]-a[1];
 const h=edge.kind==='stone'?21:edge.kind==='door'?25:17;
 const fill='url(#'+prefix+'-'+(edge.kind==='stone'?'stone':'timber')+'-'+(side%2?'left':'right')+')';
 const top='url(#'+prefix+'-'+(edge.kind==='stone'?'stone':'timber')+'-top)';
 const rail=(start:number,end:number,y:number,thick:number)=>`M${a[0]+dx*start} ${a[1]+dy*start-y} L${a[0]+dx*end} ${a[1]+dy*end-y} l0 ${thick} L${a[0]+dx*start} ${a[1]+dy*start-y+thick}Z`;
 const post=(v:number)=>{const x=a[0]+dx*v,y=a[1]+dy*v;return <g key={v}><path d={`M${x-2.5} ${y-h}h5v${h}h-5Z`} fill={fill} stroke="#62482d" strokeWidth=".6"/><path d={`M${x-2.5} ${y-h}l2.5 -2 2.5 2 -2.5 2Z`} fill={top}/></g>;};
 return <g pointerEvents="none" opacity={preview?.72:1} data-edge-kind={edge.kind}>
  {edge.kind==='stone'?<><path d={rail(.025,.975,h,h)} fill={fill} stroke="#54665a" strokeWidth=".8"/><path d={`M${a[0]+dx*.025} ${a[1]+dy*.025-h}L${b[0]-dx*.025} ${b[1]-dy*.025-h} l3 -1 ${-dx*.95} ${-dy*.95}Z`} fill={top} stroke="#647265" strokeWidth=".5"/></>:<>
   {edge.kind==='fence'?<><path d={rail(.06,.94,14,4)} fill={fill} stroke="#654b35" strokeWidth=".6"/><path d={rail(.06,.94,7,4)} fill={fill} stroke="#654b35" strokeWidth=".6"/></>:edge.open?<path d={`M${a[0]} ${a[1]-h+3}l${dy*.8} ${-dx*.31}v${h-3}l${-dy*.8} ${dx*.31}Z`} fill={fill} stroke="#705738" strokeWidth=".7"/>:<><path d={rail(.1,.9,h-4,h-4)} fill={fill} stroke="#695032" strokeWidth=".7"/><path d={rail(.16,.84,12,3)} fill={top}/><circle cx={a[0]+dx*.76} cy={a[1]+dy*.76-10} r="1.9" fill="#ffe4a8"/></>}
   {post(.035)}{post(.965)}
  </>}
  {preview&&<path d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} stroke={valid?'#ffe37c':'#ff6b67'} strokeWidth="4" strokeDasharray="5 2" strokeLinecap="round"/>}
 </g>;
}
type Props={s:OneBlock;t:Local;selected:string;direction:EdgeDirection;chooseDirection:(d:EdgeDirection)=>void;kind:EdgeKind;chooseKind:(k:EdgeKind)=>void;act:(a:IslandAction)=>boolean;allowed:(a:IslandAction)=>boolean};
const costText=(cost:Partial<Stock>,t:Local)=>MATERIALS.filter(k=>cost[k]).map(k=>t(MATERIAL_NAMES[k])+' ×'+cost[k]).join(' · ');
export default function ArchitecturePanel({s,t,selected,direction,chooseDirection,kind,chooseKind,act,allowed}:Props){
 const tile=s.tiles[selected],other=neighbors(selected)[direction],edge=tile?edgeAt(s,selected,other):undefined;
 const chosenBed=tile?.fixture==='bed',room=chosenBed?roomForBed(s,selected):null,designated=chosenBed&&hasHome(s,selected);
 const place:IslandAction={type:'build-edge',cell:selected,direction,kind};
 return <section className="ob-control-body ob-architecture" data-ob-architecture>
  <h2><Hammer size={18}/>{t(['囲いと住まい','Enclosures & homes','かこいと すまい'])}</h2>
  <div className="ob-build-count"><span>{t(['囲い','Edges','かこい'])} <b>{Object.keys(s.architecture.edges).length}</b></span><span><House size={15}/>{t(['住まい','Homes','すまい'])} <b>{s.architecture.homes.length}</b></span></div>
  <small>{t(['島の足場を選び、辺を指定して建築。扉は通行時に自動で開くため、住人も行き来できます。通路をふさぐ囲いは置けません。','Select a platform and one edge. Unlocked doors open when crossed. Walls that block access cannot be built.','あしばと へんを えらぶ。とびらは とおると ひらく。みちを ふさぐ かこいは おけない。'])}</small>
  {!tile?<div className="ob-task">{t(['まず既存の足場を選ぼう。','Select an existing platform first.','あしばを えらぼう。'])}</div>:<>
   <div className="ob-build-target"><b>{t(['選択区画','Selected tile','えらんだ くかく'])} {selected}</b><small>{t(['辺の接続先','Edge leads to','へんの となり'])} {other} · {s.tiles[other]?t(['足場','Platform','あしば']):t(['空中','Sky','そら'])}</small></div>
   <div className="ob-edge-select">{([0,1,2,3] as const).map(d=><button type="button" key={d} data-ob-edge-dir={d} aria-pressed={direction===d} onClick={()=>chooseDirection(d)}>{['↘','↙','↖','↗'][d]} {t(DIR[d])}</button>)}</div>
   {edge?<article className="ob-task" data-ob-edge-current={edge.kind}>
     <h2>{edge.kind==='door'?<DoorOpen size={18}/>:<Fence size={18}/>} {t(EDGE_LABEL[edge.kind])} {edge.kind==='door'?(edge.open?t(['開','Open','ひらく']):t(['閉','Closed','しめる'])):''}</h2>
     {edge.kind==='door'&&<button type="button" data-ob-edge-toggle disabled={!allowed({type:'toggle-door',cell:selected,direction})} onClick={()=>act({type:'toggle-door',cell:selected,direction})}>{edge.open?t(['扉を閉じる','Close door','とびらを しめる']):t(['扉を開く','Open door','とびらを ひらく'])}</button>}
     {edge.kind==='fence'&&<button type="button" data-ob-edge-upgrade disabled={!allowed({type:'upgrade-edge',cell:selected,direction})} onClick={()=>act({type:'upgrade-edge',cell:selected,direction})}><ArrowUp size={16}/>{t(['石壁に改築','Upgrade to stone','いしの かべに'])} · {costText({stone:2},t)}</button>}
     <button type="button" data-ob-edge-remove disabled={!allowed({type:'remove-edge',cell:selected,direction})} onClick={()=>act({type:'remove-edge',cell:selected,direction})}><Trash2 size={16}/>{t(['撤去（資材1回収）','Dismantle (recover 1 material)','はずす（ざいりょう1）'])}</button>
    </article>:<article className="ob-task">
     <div className="ob-edge-kinds">{EDGE_KINDS.map(k=><button type="button" key={k} data-ob-edge-kind={k} aria-pressed={kind===k} onClick={()=>chooseKind(k)}>{t(EDGE_LABEL[k])}<small>{costText(EDGE_COST[k],t)}</small></button>)}</div>
     <button type="button" className="sa-primary" data-ob-edge-place disabled={!allowed(place)} onClick={()=>act(place)}><Hammer size={17}/>{t(['選んだ囲いを設置','Place selected edge','かこいを おく'])}</button>
    </article>}
   {s.player!==selected&&<button type="button" data-ob-build-approach disabled={!allowed({type:'walk',cell:selected})&&!allowed({type:'approach',cell:selected})} onClick={()=>act(allowed({type:'walk',cell:selected})?{type:'walk',cell:selected}:{type:'approach',cell:selected})}>{t(['選択区画へ移動','Go to selected tile','えらんだ くかくへ'])}</button>}
   {chosenBed&&<section className="ob-task ob-home-card" data-ob-home-card>
    <h2><House size={18}/>{t(['住まいの指定','Home designation','すまいの してい'])}</h2>
    <small>{t(['寝床を含む2〜9区画を囲い、外の通路につながる扉と歩ける床を用意します。星核・航路施設は住まいに含められません。','Enclose 2–9 tiles with one bed, a walkable floor, and a door to the outer path. The core and travel facilities cannot be inside.','ねどこがある2〜9マスを かこむ。あるける ゆかと そとの とびら。ほしの かくや こうろは いれない。'])}</small>
    {room?<b className="ob-home-ready"><Check size={17}/>{t(['条件達成','Requirements met','じょうけん クリア'])} · {room.cells.length} {t(['区画','tiles','マス'])} · {room.doors} {t(['扉','doors','とびら'])}</b>:<b>{t(['囲い・扉・床を確認','Check walls, door and floor','かこい・とびら・ゆかを かくにん'])}</b>}
    <button type="button" className="sa-primary" data-ob-home-designate disabled={!allowed({type:designated?'clear-home':'designate-home',bed:selected})} onClick={()=>act({type:designated?'clear-home':'designate-home',bed:selected})}>{designated?t(['住まい指定を解除','Clear home designation','すまい していを はずす']):t(['住まいに指定する','Designate as home','すまいに してい'])}</button>
    <small>{t(['住まいの効果：園芸家は収穫+1穀物・種まき1時間短縮、木工職人は板材+1。','Home benefit: gardener harvests +1 grain or plants 1h faster; carpenter makes one extra board.','すまいの こうか：しゅうかく+1・そだつじかん−1、もっこうの いた+1。'])}</small>
   </section>}
  </>}
  {Object.keys(s.architecture.edges).length>0&&<section className="ob-task"><small>{t(['家づくりで囲いを外しても寝床・住人は失われません。','Removing an enclosure never removes the bed or resident.','かこいを はずしても ねどこと じゅうにんは ぶじ。'])}</small></section>}
 </section>;
}
