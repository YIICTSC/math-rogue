type Lane=readonly [id:string,ja:string,en:string,hi:string,midi:number];
const lane=(id:string,ja:string,en:string,midi:number,hi=ja):Lane=>[id,ja,en,hi,midi];
export const RECORDED_DRUMS={
 'recorded-jazz-kit':[
  lane('jazz-kick','キック','Kick',36),lane('jazz-snare','スネア中央','Center snare',38,'スネア ちゅうおう'),
  lane('jazz-hat','クローズハット','Closed hat',42),lane('jazz-rim','スネアリム','Snare rimshot',40),
  lane('jazz-crash','クラッシュ','Crash',49),lane('jazz-high-tom','ハイタム','High tom',50),
  lane('jazz-low-tom','ロータム','Low tom',45),lane('jazz-sizzle','シズルクラッシュ','Sizzle crash',57),
 ],
 'recorded-live-kit':[
  lane('live-kick','バズキック','Buzz kick',36),lane('live-snare','スネア外側','Off-center snare',38,'スネア そとがわ'),
  lane('live-hat','ハーフハット','Half-open hat',46),lane('live-cross-stick','クロススティック','Cross-stick',37),
  lane('live-flat-crash','フラットライドクラッシュ','Flat-ride crash',49),lane('live-mid-tom','タム外側','Off-center tom',48,'タム そとがわ'),
  lane('live-rim-tom','タムリム','Tom rimshot',43),lane('live-ride-bell','ライドベル','Ride bell',53),
 ],
 'recorded-brush-kit':[
  lane('brush-kick','キック＋響き線','Buzz kick',36,'キック＋ひびきせん'),lane('brush-snare','ブラシスネア','Brush snare',38),
  lane('brush-hat','ブラシハット','Brush hat',42),lane('brush-edge','ブラシスネア外側','Brush edge snare',40,'ブラシスネア そとがわ'),
  lane('brush-crash','ブラシクラッシュ','Brush crash',49),lane('brush-mid-tom','ブラシ中タム','Brush mid tom',47,'ブラシ ちゅうタム'),
  lane('brush-floor-tom','ブラシフロアタム','Brush floor tom',41),lane('brush-china','チャイナクラッシュ','China crash',52),
 ],
} as const;
export type RecordedDrumKit=keyof typeof RECORDED_DRUMS;
export const recordedDrumLanes=(instrument:string):readonly Lane[]|undefined=>
  Object.hasOwn(RECORDED_DRUMS,instrument)?RECORDED_DRUMS[instrument as RecordedDrumKit]:undefined;

const LEGACY_DRUM_NAMES=[['キック','Kick','キック'],['スネア','Snare','スネア'],['ハイハット','Hi-hat','ハイハット'],['クラップ','Clap','クラップ']] as const;
const LEGACY_DRUM_MIDI=[36,38,42,39];
export function drumLabels(instrument:string,language:0|1|2){
  const kit=recordedDrumLanes(instrument);
  return kit?kit.map(row=>row[language+1]):LEGACY_DRUM_NAMES.map(row=>row[language]);
}
export const drumPitchCount=(instrument:string)=>recordedDrumLanes(instrument)?.length??LEGACY_DRUM_NAMES.length;
export function drumMidiNote(instrument:string,lane:number):number|undefined{
  const kit=recordedDrumLanes(instrument);
  return kit?kit[lane]?.[4]:LEGACY_DRUM_MIDI[lane];
}
export function midiDrumPitch(instrument:string,note:number):number|null{
  const kit=recordedDrumLanes(instrument);
  if(kit){const index=kit.findIndex(l=>l[4]===note);if(index>=0)return index;
   if(note===35)return 0;
   if(note===40)return 1;
   if(note===42||note===44||note===46)return 2;
   if(note===49||note===57||note===52)return 4;
   if(note>=45&&note<=50)return 5;
   if(note===41||note===43)return 6;
   return null;
  }
  return note===35||note===36?0:note===38||note===40?1:note===42||note===44||note===46?2:note===39?3:null;
}
export function drumSamplePath(instrument:string,lane:number){
 const id=recordedDrumLanes(instrument)?.[lane]?.[0];
 return id?'sfx/music-creator/drums/'+id+'.mp3':undefined;
}
