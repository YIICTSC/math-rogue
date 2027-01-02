import {ROSTER} from './roster.ts';
import type {PairProfile,PairStrike} from './pairAssist.ts';
import authored from './pairAssistExpansion.json' with {type:'json'};
import durations from './pairAssistExpansionDurations.json' with {type:'json'};
type Timings=Record<string,readonly number[]>;
const measured:Timings=durations;
/** Crossover duo authored names/calls and distinct mechanical families. Each technique
 * is derived deterministically from its actual two character combat profiles and a
 * bounded pair-specific keyed motif. Original 15 authored pairs are untouched. */
export function createExpandedPairProfiles():PairProfile[]{
 return authored.map(row=>{
  const [a,b]=row.members,first=ROSTER[a],second=ROSTER[b];
  const style=row.style as PairProfile['style'],key=a*17+b*7,variant=key%4;
  const seconds=measured[row.id];
  // Measured first call + the second call's first half; no audio callback drives combat.
  const finish=Math.max(96,Math.min(185,Math.round(seconds?.length===2?(seconds[0]+seconds[1]*.45)*60:110)));
  const count=style==='combo'?4+Number(key%3===0):style==='launcher'?3:style==='wave'?3:4;
  const start=style==='combo'?23+variant:style==='launcher'?25+variant:27+variant;
  const power=first.power+second.power,reach=(first.reach+second.reach)/2;
  const strikes:PairStrike[]=[];
  for(let i=0;i<count;i++){
   const last=i===count-1,progress=i/(count-1),at=Math.round(start+(finish-start)*progress);
   const traveling=(style==='wave'&&i>0)||(style==='spiral'&&last)||(style==='launcher'&&last&&key%3===0)||(style==='combo'&&last&&key%4===1);
   const baseDamage=last?(style==='wave'?15:style==='launcher'?14:12):count===5?4:style==='launcher'?8:6;
   const damage=Math.max(3,Math.min(18,Math.round(baseDamage*(.88+power*.07)+(last?variant%2:0))));
   const distance=traveling?Math.min(6.3,3.4+reach*.95+progress*.7+variant*.18):Math.min(3.1,reach+.50+progress*.72+variant*.06);
   strikes.push({at,window:traveling?19+variant:5+Number(last)*3,damage,reach:distance,
    ...(traveling?{travel:.23+variant*.018}:{}),lane:style==='spiral'?.37+progress*.05:traveling?.35:.24+variant*.02,
    knock:last?(style==='launcher'?.43:.28):.07+.025*i});
  }
  return {id:row.id,members:[a,b],name:[row.name[0],row.name[1],row.name[2]],style,duration:finish+strikes.at(-1)!.window+20,cost:35,
   advance:style==='combo'?30+variant*4:style==='launcher'?24+variant*3:style==='spiral'?14+variant*3:0,
   strikes,colors:[first.color,second.color],lines:[row.lines[0],row.lines[1]],captions:[[row.captions[0][0],row.captions[0][1],row.captions[0][2]],[row.captions[1][0],row.captions[1][1],row.captions[1][2]]],composed:true};
 });
}
