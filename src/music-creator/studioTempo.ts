export function tapTempo(taps: number[], now:number) {
  const usable=taps.filter(t=>t<=now && now-t<=3800).slice(-4);
  if(!usable.length||now-usable.at(-1)!>1400)return {taps:[now],bpm:undefined};
  if(now-usable.at(-1)!<180)return {taps:usable,bpm:undefined};
  const next=[...usable,now];
  const intervals=next.slice(1).map((val,i)=>val-next[i]).sort((a,b)=>a-b);
  const center=(intervals[Math.floor((intervals.length-1)/2)]+intervals[Math.floor(intervals.length/2)])/2;
  return {taps:next,bpm:Math.max(60,Math.min(180,Math.round(60000/center)))};
}

export function scheduleMetronome(ctx:AudioContext,out:AudioNode,at:number,accent:boolean) {
  const osc=ctx.createOscillator();
  const gain=ctx.createGain();
  osc.frequency.value=accent?1260:850;
  osc.type='sine';
  gain.gain.setValueAtTime(.0001,at);
  gain.gain.exponentialRampToValueAtTime(accent?.115:.075,at+.002);
  gain.gain.exponentialRampToValueAtTime(.0001,at+.052);
  osc.connect(gain).connect(out);
  osc.addEventListener('ended',()=>{osc.disconnect();gain.disconnect();},{once:true});
  osc.start(at);osc.stop(at+.055);
}
