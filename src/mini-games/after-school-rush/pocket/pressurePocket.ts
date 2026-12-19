import {loc,piece,original,clamp,type Clock,type State,type Mechanic,type Local} from '../originals/model';
import type {PocketCampaignStage} from './campaignModel';

type Stratum={ms:number;travel:number;gaps:readonly [number,number,number]};
type Shaft={health:number;strata:readonly Stratum[]};
const RAILS=5;
const mask=(pattern:string)=>Array.from(pattern).reduce((acc,c,i)=>acc|(c==='o'?1<<i:0),0);
const gap=(ms:number,travel:number,a:string,b:string,c:string):Stratum=>({ms,travel,gaps:[mask(a),mask(b),mask(c)]});
const has=(mask:number,rail:number)=>Boolean(mask&(1<<rail));
export const descentStart=(shaft:Shaft):State=>[0,2,2,0,0,shaft.health,0];
/**
 * layer, rail, target, arrives, phaseStart, integrity, most recent seal time.
 * Integer logical milliseconds; simulation evaluates arrival before a simultaneous seal.
 */
export function descend(shaft:Shaft,state:State,now:number):State {
  let [layer,rail,wanted,arrives,start,integrity,lastSeal]=state;
  let changed=false;
  while(layer<shaft.strata.length&&integrity>0){
    const level=shaft.strata[layer],seal=start+level.ms;
    if(arrives>0&&arrives<=Math.min(now,seal)){
      rail=wanted;arrives=0;changed=true;
    }
    if(now<seal)break;
    if(arrives||!has(level.gaps[2],rail)){
      integrity--;
      // A pressure suit protects once where issued. It catches a nearby ledge,
      // avoiding invisible mid-slide state carrying between strata.
      const ledges=Array.from({length:RAILS},(_,i)=>i).filter(i=>has(level.gaps[2],i));
      rail=ledges.reduce((best,i)=>Math.abs(i-rail)<Math.abs(best-rail)?i:best,ledges[0]);
    }
    wanted=rail;arrives=0;start=seal;lastSeal=seal;layer++;changed=true;
  }
  return changed?[layer,rail,wanted,arrives,start,integrity,lastSeal]:state;
}
export function steerPocket(shaft:Shaft,prior:State,direction:number,now:number):State|undefined {
  const s=descend(shaft,prior,now);
  const [layer,rail,,arrives,start,integrity,lastSeal]=s;
  if(integrity<=0||layer>=shaft.strata.length||arrives||Math.abs(direction)!==1)return;
  const target=rail+direction;
  if(target<0||target>=RAILS)return;
  return [layer,rail,target,now+shaft.strata[layer].travel,start,integrity,lastSeal];
}
function pressureSeconds(strata:readonly Stratum[]){return Math.ceil(strata.reduce((sum,layer)=>sum+layer.ms,0)/1000)+4;}
const local=(ja:string,en:string,hira?:string)=>loc(ja,en,hira);
export function makeDescent(shaft:Shaft):Mechanic {
  return {
    layout:'machine',columns:2,direct:true,initial:descentStart(shaft),
    display:(state,clock)=>{
      const [layer,rail,wanted,arrives,start,integrity,lastSeal]=descend(shaft,state,clock.now);
      const level=shaft.strata[layer],t=level?clamp((clock.now-start)/level.ms):1,
        pulse=level?.gaps[t<.36?0:t<.68?1:2]??0,
        final=level?.gaps[2]??0,
        safeT=level?Math.max(0,level.ms-(clock.now-start)):0;
      return {
        props:[
          piece(local('深さ '+Math.min(layer,shaft.strata.length)+'/'+shaft.strata.length+'　耐圧 '+integrity+'　'+(safeT/1000).toFixed(1)+'秒',
            'DEPTH '+Math.min(layer,shaft.strata.length)+'/'+shaft.strata.length+' · SHIELD '+integrity+' · '+(safeT/1000).toFixed(1)+'s',
            'ふかさ '+Math.min(layer,shaft.strata.length)+'/'+shaft.strata.length+'　たいあつ '+integrity+'　'+(safeT/1000).toFixed(1)+'びょう'),lastSeal>0&&clock.now-lastSeal<210?'warn':undefined),
          ...Array.from({length:RAILS},(_,i)=>piece(local(has(final,i)?'▽':'—',has(final,i)?'▽':'—'),has(final,i)?'good':undefined)),
          ...Array.from({length:RAILS},(_,i)=>piece(local(has(pulse,i)?'□':'▩',has(pulse,i)?'□':'▩'),has(pulse,i)?'cool':'muted')),
          ...Array.from({length:RAILS},(_,i)=>piece(local(rail===i?'◆':arrives&&wanted===i?'▷':'·',rail===i?'◆':arrives&&wanted===i?'▷':'·'),rail===i?'hot':arrives&&wanted===i?'warn':undefined)),
        ],
        buttons:[
          piece(local('◀ 左','◀ Left','◀ ひだり'),undefined,Boolean(arrives||rail===0||!level)),
          piece(local('右 ▶','Right ▶','みぎ ▶'),undefined,Boolean(arrives||rail===RAILS-1||!level)),
        ],
        meter:t,
      };
    },
    tick:(s,c:Clock)=>descend(shaft,s,c.now),
    tap:(s,i,c)=>i===0||i===1?steerPocket(shaft,s,i===0?-1:1,c.now):undefined,
    result:s=>s[5]<=0?'mistake':s[0]>=shaft.strata.length?'clear':undefined,
  };
}
export const SHAFT_RUSH:Shaft={health:1,strata:[
  gap(2140,140,'-o--o','o-o--','-o---'),
  gap(1760,160,'--o--','-oo--','---o-'),
  gap(1660,155,'o---o','-o---','-o-o-'),
]};
export const SHAFT_MAPS:readonly Shaft[]=[
  {health:2,strata:[gap(2850,150,'--o--','-oo--','-oo--'),gap(2580,155,'-oo--','--oo-','--oo-'),gap(2360,150,'--oo-','--o--','-o---'),gap(2240,160,'-oo--','-o-o-','---o-')]},
  {health:2,strata:[gap(2520,155,'--oo-','-o-o-','o----'),gap(2320,180,'o--o-','-o--o','---o-'),gap(2240,175,'--oo-','-o-o-','-o---'),gap(2090,155,'-o---','--oo-','----o'),gap(2070,165,'-o--o','oo---','-o---')]},
  {health:2,strata:[gap(2760,235,'--oo-','--o-o','----o'),gap(2470,260,'--o-o','-o-o-','o----'),gap(2300,235,'-o-o-','o-o-o','--o--'),gap(2100,235,'-oo--','o--o-','---o-'),gap(2140,285,'o--o-','-o-o-','o----'),gap(2040,245,'o----','-o--o','----o')]},
  {health:2,strata:[gap(2350,160,'--oo-','--o--','o---o'),gap(2010,175,'o---o','-o-o-','-o-o-'),gap(2050,160,'-o-o-','--o--','--o--'),gap(1700,150,'--o--','o--o-','o---o'),gap(1810,170,'o---o','--o--','-o-o-'),gap(1870,210,'-o-o-','o-o-o','----o'),gap(1700,175,'----o','--oo-','o-o--')]},
  {health:1,strata:[gap(2470,185,'--o--','-o-o-','o----'),gap(2070,245,'o----','-o-o-','----o'),gap(1830,225,'----o','--o--','-o---'),gap(1720,205,'-o---','o-o--','---o-'),gap(1620,205,'---o-','--o-o','o----'),gap(1740,245,'o----','-oo--','-o--o'),gap(1580,215,'-o--o','--oo-','--o--')]},
  {health:2,strata:[gap(2170,240,'--o-o','-o-o-','o---o'),gap(1890,300,'o---o','--o--','--o--'),gap(1680,235,'--o--','-o-o-','----o'),gap(1490,240,'----o','--o--','-o---'),gap(1800,275,'-o---','o-o-o','o---o'),gap(1540,250,'o---o','-o-o-','---o-'),gap(1480,205,'---o-','-o---','o----'),gap(1620,220,'o----','--oo-','-oo--'),gap(1490,225,'-oo--','o---o','----o')]},
];
const shaftTitles:readonly Local[]=[
  local('試運転の浅層','Shallow Calibration','しうんてんの せんそう'),local('歯車の岩盤','Meshing Stone','はぐるまの がんばん'),
  local('重たい泥の層','Silt Drift','おもたい どろの そう'),local('二股の退避路','Split Refuge','ふたまたの たいひろ'),
  local('単層スーツ試験','One-Shell Trial','たんそうスーツの しけん'),local('九枚の深層扉','The Nine Seals','きゅうまいの しんそうとびら'),
];
const shaftSummaries:readonly Local[]=[
  local('◀▶で移動。壁が閉じる前に▽の下へ。','Move ◀▶. Park under ▽ before the seal.','◀▶で いどう。かべが とじる まえに▽の したへ。'),
  local('□は今、▽は閉鎖時の退避口。','□ shows now; ▽ is the actual refuge at seal time.','□はいま、▽は とじるときの たいひぐち。'),
  local('泥の抵抗で一歩が遅くなる。早めに進もう。','Silt slows each move. Start early.','どろで いっぽが おそくなる。はやめに すすもう。'),
  local('▽が二つなら、次の位置も考えて好きな方へ。','Two ▽ refuges? Pick the one that makes the next move easier.','▽が ふたつなら、つぎの ばしょも かんがえて すきなほうへ。'),
  local('予備なし。下に行くほど壁が早い。','No spare shell. The deep shutters get faster.','よびなし。したに いくほど かべが はやい。'),
  local('9回の閉鎖を切り抜ける。遅い層と速い層が交互。','Survive all nine seals with fast and heavy layers.','9かいの へいさを きりぬける。おそい そうと はやい そうが こうご。'),
];
const shaftCue=local('◀▶で◆を▽の真下へ。閉まる前に止まろう。','Move ◆ with ◀▶. Park beneath ▽ before the seal.','◀▶で◆を▽の ましたへ。しまる まえに とまろう。');
export const shaftRush=original('pressure-pocket-descent','圧潮ポッド','Pressure Pocket',shaftCue,'reflex','shield',makeDescent(SHAFT_RUSH),pressureSeconds(SHAFT_RUSH.strata));
export const SHAFT_CAMPAIGN:readonly PocketCampaignStage[]=SHAFT_MAPS.map((spec,i)=>({
  title:shaftTitles[i],summary:shaftSummaries[i],seed:1863+i,
  configure:base=>({...base,game:{...base.game,seconds:pressureSeconds(spec.strata),mechanic:makeDescent(spec)}}),
  hint:()=>({text:local('□を追わず、▽の位置を見よう。矢印は一歩ずつ。','Watch ▽ rather than □. Each arrow moves one rail.','□を おわず、▽を みよう。やじるしは いっぽずつ。')}),
}));
