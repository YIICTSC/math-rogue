import {useEffect,useRef,useState} from 'react';
import {MIRROR_POSTS,mirrorById,type MirrorId} from './mirrorRegister';
import {filedChart,mirrorDestinations,nearbyMirror,supplyMirror,travelMirror,wakeMirror} from './chronicleWaystations';
import type {Game} from './simulation';import type {ChronicleProgress,RoomId} from './save';
import './chronicleWaystations.css';
const copy={
 school:['中庭の綴じ鏡','なかにわの とじかがみ','School mirror'],archive:['記憶の綴じ鏡','きおくの とじかがみ','Archive mirror'],forge:['釉薬の綴じ鏡','ゆうやくの とじかがみ','Glaze mirror'],
 stamp:['地域図に印を押す','ちいきずに しるしを おす','Stamp regional chart'],stamped:['地図帳に記録済み','ちずちょうに きろくずみ','Chart recorded'],
 hearts:['体力を補給','たいりょくを ほきゅう','Refill health'],magic:['魔力を補給','まりょくを ほきゅう','Refill magic'],cells:['予備電池を充電','よびでんちを じゅうでん','Charge cells'],
 full:['補給は不要','ほきゅうは ふよう','Nothing to refill'],done:['補給完了','ほきゅうかんりょう','Supplies restored'],chart:['押印した地域図','しるしを おした ちいきず','Stamped regional charts'],
 local:['訪れた部屋と記録した接続だけを表示','おとずれた へやと とおった みちだけ','Visited rooms and recorded links only'],go:['この鏡へ移動','この かがみへ いどう','Travel to this mirror'],back:['やめる','やめる','Cancel'],empty:['ほかの鏡に印を押すと行き来できる','ほかの かがみに しるしを おすと いききできる','Stamp another mirror to travel between them'],linked:['登録した鏡','とうろくした かがみ','Linked mirrors']
} as const;
const tr=(lng:string|undefined,key:keyof typeof copy)=>copy[key][lng==='ENGLISH'?2:lng==='HIRAGANA'?1:0];
export function ChronicleWaystation({getGame,language}:{getGame:()=>Game|undefined;language?:string}){
 const live=useRef(getGame);live.current=getGame;const [snapshot,refresh]=useState(''),[pending,select]=useState<MirrorId|null>(null),[notice,say]=useState<'full'|'done'|null>(null);
 const symbol=useRef<SVGGElement>(null);
 useEffect(()=>{const id=setInterval(()=>{const g=live.current();if(!g||document.hidden)return;
  const m=MIRROR_POSTS.find(m=>m.room===g.progress.room&&g.progress[m.flag]);const near=nearbyMirror(g);
  if(m&&symbol.current)symbol.current.setAttribute('transform','translate('+(m.x-g.camera)+' '+(m.y-g.cameraY-22)+')');
  refresh([near?.id,m?.id,g.viewWidth,...(g.progress.mirrorPosts??[])].join(':'));if(!near){select(null);say(null)}
 },90);return()=>clearInterval(id)},[]);
 const g=getGame();if(!g)return null;const m=MIRROR_POSTS.find(m=>m.room===g.progress.room&&g.progress[m.flag]);if(!m)return null;
 const near=nearbyMirror(g),known=g.progress.mirrorPosts?.includes(m.id),dest=mirrorDestinations(g),t=(k:keyof typeof copy)=>tr(language,k);
 return <><svg className="rc-mirror-scene" viewBox={'0 0 '+g.viewWidth+' 360'} preserveAspectRatio="xMidYMid meet" aria-hidden="true"><g ref={symbol} transform={'translate('+(m.x-g.camera)+' '+(m.y-g.cameraY-22)+')'}>
 <path d="M-11 22h22l-4-4h-14z" fill="#bf976d"/><path d="M0-17 10-10v19L0 16-10 9v-19z" fill={known?'#8fddd3':'#536973'} stroke="#f8c978" strokeWidth="2"/>
 <path d="m-6 3 8-12m-3 17 6-9" stroke="#f1e4bf" opacity=".85"/><circle cy="13" r="2" fill={known?'#fedf86':'#88949a'}/></g></svg>
 {near&&<details key={m.id} data-state={snapshot} className="rc-mirror-ui"><summary>{t(m.id)}</summary><div>
 {!known?<button type="button" onClick={()=>{wakeMirror(g);refresh('stamp')}}>{t('stamp')}</button>:<>
 <small>{t('stamped')}</small><button type="button" onClick={()=>say(supplyMirror(g)?'done':'full')}>{t(m.supply)}</button>
 {pending&&dest.some(d=>d.id===pending)?<div className="rc-mirror-confirm"><b>{t(pending)}</b><button type="button" onClick={()=>{travelMirror(g,pending);select(null);say(null);refresh('travel')}}>{t('go')}</button><button type="button" onClick={()=>select(null)}>{t('back')}</button></div>:<><small>{t(dest.length?'linked':'empty')}</small>{dest.map(d=><button type="button" key={d.id} onClick={()=>select(d.id)}>{t(d.id)}</button>)}</>}</>}
 {notice&&<output aria-live="polite">{t(notice)}</output>}</div></details>}</>
}
export function StampedCharts({progress,language,name,choose}:{progress:ChronicleProgress;language?:string;name:(r:RoomId)=>string;choose:(r:RoomId)=>void}){
 const [selected,setSelected]=useState<MirrorId|null>(null),ids=progress.mirrorPosts;if(!ids?.length)return null;
 const id=selected&&ids.includes(selected)?selected:ids[0],chart=filedChart(progress,id);if(!chart)return null;
 const t=(k:keyof typeof copy)=>tr(language,k);
 const node=(room:RoomId)=>{const n=(mirrorById(id).rooms as readonly RoomId[]).indexOf(room);return {x:17+(n%3)*44,y:15+Math.floor(n/3)*29}};
 return <details className="rc-stamped-charts"><summary>{t('chart')} · {ids.length}</summary><small>{t('local')}</small>
 <div className="rc-chart-tabs">{ids.map(k=><button type="button" key={k} aria-pressed={id===k} onClick={()=>setSelected(k)}>{t(k)}</button>)}</div>
 <svg className="rc-region-ink" viewBox="0 0 128 63" role="img" aria-label={t('local')}>{chart.edges.map(e=>{const a=node(e.from),b=node(e.to);return <line key={e.link} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#d7c492" strokeWidth="2"/>})}{chart.rooms.map((r,i)=>{const a=node(r);return <g key={r} transform={'translate('+a.x+' '+a.y+')'}><title>{name(r)}</title><rect x="-9" y="-7" width="18" height="14" rx={r===chart.post?1:5} fill={r===chart.post?'#f7d88f':'#93cfbd'}/><text textAnchor="middle" y="3" fontSize="9" fill="#142d35">{i+1}</text></g>})}</svg>
 <ul>{chart.rooms.map((room,i)=><li key={room}><button type="button" onClick={()=>choose(room)}>{i+1}. {room===chart.post?'◆ ':''}{name(room)}</button>
 <small>{chart.edges.filter(e=>e.from===room).map(e=>' ↔ '+name(e.to)).join(' · ')}</small></li>)}</ul>
 <small>◆ {t(id)} · {t(mirrorById(id).supply)}</small></details>;
}
