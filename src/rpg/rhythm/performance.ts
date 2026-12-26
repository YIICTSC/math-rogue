import type {RhythmNote} from './chart';

// Keep the original note indices for network judgements and shared charts.
export function laneLayout(notes:RhythmNote[], mirror:boolean){
 return mirror ? notes.map(note=>({...note,lane:3-note.lane})) : notes;
}

export function timingStats(samples:number[]){
 const sorted=[...samples].sort((a,b)=>a-b);
 const mid=Math.floor(sorted.length/2);
 const bias=sorted.length?Math.round((sorted[mid]+sorted[(sorted.length-1)>>1])/2):0;
 const early=samples.filter(ms=>ms< -15).length;
 const late=samples.filter(ms=>ms>15).length;
 return {early,late,center:samples.length-early-late,bias};
}
export function suggestOffset(samples:number[], offset:number){
 if(samples.length<12)return;
 const {bias}=timingStats(samples);
 // Ignore scattered taps and avoid overcorrecting after a single performance.
 if(Math.abs(bias)<10||samples.filter(x=>Math.abs(x-bias)<=45).length<samples.length*.6)return;
 return Math.max(-200,Math.min(200,offset-5*Math.round(Math.max(-40,Math.min(40,bias))/5)));
}

export function precisionStep(streak:number,grade:number){
 return grade===1?streak+1:0;
}
