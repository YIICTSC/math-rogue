import {RoomComfortView} from './RoomComfortView';
import {roomComfort,COMFORT_REST_HOURS,ORDINARY_BED_HOURS} from './roomComfort';
import type {Adventure,Garden} from './state';
import type {Local,Send} from './ui';
import {householdSpots,HOUSEHOLD_BED,HOUSEHOLD_TABLE} from './household';
import {addressKey} from './world';
import {canEat} from './life';
import {propFor,cellXY} from './plot';

export function HouseholdPanel({s,home,walker,t,send}:{s:Adventure;home:Garden;walker:number|null;t:Local;send:Send}){
 const spots=householdSpots(home);
 if(!spots.length&&!home.plot?.some(stack=>[HOUSEHOLD_BED,HOUSEHOLD_TABLE].includes(propFor(stack.at(-1)??-1)?.id??-1)))return null;
 const here=spots.filter(p=>p.cell===walker);
 return <div data-household-life="" style={{border:'1px solid #afaa72',borderRadius:8,padding:'8px',margin:'6px 0',background:'rgba(80,65,32,.14)'}}>
 <strong>{t(['住まいでの暮らし','Household life','すまいでの くらし'])}</strong>
 <small style={{display:'block'}}>{t(['屋根と出入りできる扉のある部屋で、家具のそばまで歩こう。寝台は居間か客室、食卓には居間と椅子が必要です。','Walk beside a furnishing in a roofed, accessible room. A bed needs a living or guest room; a table needs a living room and a seat.','やねと とびらの ある へやで、かぐの そばまで あるこう。ベッドは いまか きゃくしつ、しょくたくは いまと いすが ひつようだよ。'])}</small>
 {!spots.length?<small data-household-blocked="" style={{display:'block'}}>{t(['利用できる家具がありません。部屋の用途・床の高さ・入口・椅子を確認しよう。','No usable furniture yet. Check the room purpose, floor levels, entrance and seating.','まだ つかえないよ。へやの つかいみち、ゆかの たかさ、とびら、いすを たしかめよう。'])}</small>:null}
 {walker===null?<small>{t(['試し歩きで利用できます。','Available during test walk.','ためしあるきで つかえるよ。'])}</small>:!here.length?<small>{t(['家具の使える場所に移動しよう。','Move to a usable spot beside the furniture.','かぐの そばに いこう。'])}</small>:null}
 {!!spots.length&&<small style={{display:'block'}}>{t(['利用位置（黄色）','Usable plots (yellow)','つかえる マス（きいろ）'])} · {Array.from(new Set(spots.map(p=>{const {x,y}=cellXY(p.cell);return (x+1)+','+(y+1)}))).join(' / ')}</small>}
 <div className="sa-inline">
 {here.map(p=>{const comfort=roomComfort(home,p,s.time);return <div key={p.service+'-'+p.furniture} style={{minWidth:0,flex:'1 1 220px'}}><button type="button" data-household-service={p.service}
 disabled={p.service==='meal'&&(!s.goods.ration||!canEat(s))}
 onClick={()=>send({type:'household',service:p.service,cell:p.cell,room:p.room,furniture:p.furniture,town:addressKey(s.location),revision:s.revision})}>
 {p.name&&p.name+' · '}{p.service==='sleep'?t(['寝台で休む','Rest in bed','ベッドで やすむ'])+' · '+(comfort.cozy?COMFORT_REST_HOURS:ORDINARY_BED_HOURS)+'h':t(['食卓で食事','Dine at table','しょくたくで たべる'])+' · '+t(['弁当','Ration','べんとう'])+' −1 ('+s.goods.ration+') · 1h'}
 </button><RoomComfortView comfort={comfort} t={t}/></div>})}
 </div>
 <small>{t(['寝台：全回復・疲労0・通常休息より2時間短縮。食卓：宿と同じ回復、HP+10／集中+6／疲労−5。','Bed: full recovery, fatigue cleared, two hours faster than ordinary rest. Table: inn meal recovery, HP+10 / Focus+6 / Fatigue−5.','ベッド：ぜんかいふく、ひろう0、2じかん はやい。しょくたく：HP+10／しゅうちゅう+6／ひろう−5。'])}</small>
 </div>
}
