/** Original local arrangements. No recorded material or network requests. */
type Measure=readonly [readonly number[],readonly number[],readonly number[],readonly number[]];
type Theme={bpm:number;measures:readonly Measure[]};
const intro=(bass:number,a:number,b:number,c:number):Measure=>[[bass,a],[b],[bass,c],[a]];
const theme=(bass:number,a:number,b:number,c:number,d:number):Measure=>[[bass,a],[b],[bass,c],[d]];
const close=(bass:number,a:number,b:number):Measure=>[[bass,a],[b],[bass,a],[]];
export const FESTIVAL_MUSIC={
 sakura:{bpm:84,measures:[intro(48,64,67,69),intro(45,64,72,67),theme(53,69,67,65,64),theme(55,62,67,71,69),
   theme(48,72,76,74,72),theme(50,69,72,74,67),theme(55,71,67,65,62),close(48,64,67)]},
 fireworks:{bpm:108,measures:[intro(46,65,70,74),intro(51,67,70,75),theme(53,65,72,77,75),theme(46,74,72,70,65),
   theme(55,79,77,74,70),theme(51,75,79,82,77),theme(53,77,74,72,69),close(46,70,74)]},
 autumn:{bpm:74,measures:[intro(45,60,64,69),intro(48,67,64,62),theme(53,65,69,72,69),theme(52,64,67,71,67),
   theme(45,69,72,76,72),theme(50,74,69,65,62),theme(52,71,67,64,59),close(45,60,64)]},
 'winter-festival':{bpm:68,measures:[intro(50,66,69,74),intro(47,66,74,71),theme(55,67,71,74,78),theme(57,76,73,69,66),
   theme(50,78,76,74,69),theme(55,71,74,79,76),theme(57,73,76,69,64),close(50,66,69)]},
} as const satisfies Record<string,Theme>;
export type FestivalMusicId=keyof typeof FESTIVAL_MUSIC;
export function arrangeFestivalMusic(id:FestivalMusicId){
 const song=FESTIVAL_MUSIC[id],beat=60/song.bpm;
 const notes=song.measures.flatMap((measure,bar)=>measure.flatMap((step,beatIndex)=>step.map((midi,index)=>({
  midi,at:(bar*4+beatIndex)*beat,length:beat*((index>0||midi>59) ? .70 : 1.38),
 }))));
 return {notes,duration:song.measures.length*4*beat};
}
export function scheduleFestivalMusic(context:AudioContext,id:FestivalMusicId,onEnd:()=>void){
 const score=arrangeFestivalMusic(id),start=context.currentTime+.045,bus=context.createGain();
 bus.gain.value=.24;bus.connect(context.destination);
 let stopped=false; const canceled=new Set<OscillatorNode>();
 for(const note of score.notes){
  const osc=context.createOscillator(),gain=context.createGain(),at=start+note.at;
  osc.type=note.midi<60?'sine':id==='fireworks'?'triangle':'sine';
  osc.frequency.value=440*2**((note.midi-69)/12);
  gain.gain.setValueAtTime(.001,at);gain.gain.exponentialRampToValueAtTime(.27,at+.027);
  gain.gain.exponentialRampToValueAtTime(.001,at+note.length);
  osc.connect(gain);gain.connect(bus);canceled.add(osc);
  osc.onended=()=>{canceled.delete(osc);osc.disconnect();gain.disconnect();};
  osc.start(at);osc.stop(at+note.length+.012);
 }
 const timer=window.setTimeout(()=>{stop();onEnd();},(score.duration+1.3)*1000);
 function stop(){
  if(stopped)return;
  stopped=true;window.clearTimeout(timer);bus.disconnect();
  canceled.forEach(osc=>{try{osc.stop();}catch{/* Already ended. */}});canceled.clear();
 }
 return stop;
}
