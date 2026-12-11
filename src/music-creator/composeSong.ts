import {instrumentRootMidi,isInstrument,isDrumInstrument} from './instrumentVoices';
import {PITCH_SEMITONES} from './noteGrid';
import {makeTrack,newId,MAX_BARS,type Instrument,type MusicProject,type Track} from './project';
import {buildMeterTimeline,type Meter} from './meter';

export const COMPOSE_ROLES=['melody','harmony','bass','rhythm'] as const;
export type ComposeRole=typeof COMPOSE_ROLES[number];
type Copy=readonly [string,string,string];
type Groove={
 label:Copy; bpm:number; style:'block'|'arp'|'off'|'pad';
 lead:readonly number[]; bass:readonly number[];
 drums:readonly [readonly number[],readonly number[],readonly number[]];
 chords:readonly number[]; bank:readonly [Instrument,Instrument,Instrument,Instrument?]; meter?:Meter;
};
// Rhythm offsets are sixteenths on a 4/4 reference grid, then fitted to the real bar.
const genres={
 pop:{label:['ポップ','Pop','ポップ'],bpm:112,style:'block',lead:[0,3,6,8,12,15],bass:[0,6,8,12],drums:[[0,8],[4,12],[2,6,10,14]],chords:[0,4,5,3],bank:['synth-pluck','grand-piano','electric-bass','acoustic-kit']},
 rock:{label:['ロック','Rock','ロック'],bpm:136,style:'block',lead:[0,2,4,8,10,12],bass:[0,2,4,6,8,10,12,14],drums:[[0,6,8,10],[4,12],[2,6,10,14]],chords:[0,3,5,4],bank:['electric-guitar','drawbar-organ','electric-bass','recorded-live-kit']},
 jazz:{label:['ジャズ','Jazz','ジャズ'],bpm:124,style:'off',lead:[0,3,4,7,11,12,15],bass:[0,4,8,12],drums:[[0,8],[4,12],[0,3,7,8,11,15]],chords:[1,4,0,5],bank:['saxophone','electric-piano','upright-bass','recorded-jazz-kit']},
 lofi:{label:['ローファイ','Lo-fi','ローファイ'],bpm:80,style:'off',lead:[1,4,7,11,14],bass:[0,7,10],drums:[[0,7,10],[4,12],[2,5,9,14]],chords:[1,5,3,4],bank:['vibraphone','electric-piano','upright-bass','recorded-brush-kit']},
 hiphop:{label:['ヒップホップ','Hip-hop','ヒップホップ'],bpm:94,style:'off',lead:[0,2,5,7,10,13],bass:[0,5,8,11,14],drums:[[0,5,10,14],[4,12],[2,6,9,10,14,15]],chords:[0,5,2,6],bank:['marimba','warm-pad','sub-bass','electronic-kit']},
 edm:{label:['EDM','EDM','イーディーエム'],bpm:132,style:'arp',lead:[0,2,5,8,10,13,15],bass:[2,6,10,14],drums:[[0,4,8,12],[4,12],[2,6,10,14]],chords:[5,3,0,4],bank:['analog-lead','glass-pad','sub-bass','electronic-kit']},
 house:{label:['ハウス','House','ハウス'],bpm:122,style:'off',lead:[2,6,7,10,14],bass:[2,6,9,14],drums:[[0,4,8,12],[4,12],[2,5,6,10,13,14]],chords:[0,1,5,4],bank:['drawbar-organ','synth-pluck','sub-bass','electronic-kit']},
 ambient:{label:['アンビエント','Ambient','アンビエント'],bpm:66,style:'pad',lead:[0,6,11],bass:[0],drums:[[],[],[]],chords:[0,5,3,1],bank:['glass-pad','warm-pad','cello']},
 cinema:{label:['シネマティック','Cinematic','シネマティック'],bpm:96,style:'pad',lead:[0,4,6,8,14],bass:[0,8,14],drums:[[0,6,8,14],[12],[3,11]],chords:[0,5,2,4],bank:['french-horn','string-section','cello','recorded-live-kit']},
 classic:{label:['クラシック','Classical','クラシック'],bpm:104,style:'arp',lead:[0,2,4,7,8,10,14],bass:[0,8],drums:[[],[],[]],chords:[0,3,1,4],bank:['oboe','harpsichord','cello']},
 game:{label:['8ビット','Chiptune','8ビット'],bpm:148,style:'arp',lead:[0,2,3,6,8,9,12,14,15],bass:[0,4,6,8,12,14],drums:[[0,7,8],[4,12],[2,6,9,10,14,15]],chords:[0,2,3,4],bank:['chiptune-lead','celesta','sub-bass','chiptune-kit']},
 folk:{label:['フォーク','Folk','フォーク'],bpm:106,style:'arp',lead:[0,3,5,8,11,14],bass:[0,7,9],drums:[[0,8],[6,13],[4,10,15]],chords:[0,3,0,4],bank:['flute','steel-guitar','upright-bass','recorded-brush-kit'],meter:{numerator:6,denominator:8}},
 funk:{label:['ファンク','Funk','ファンク'],bpm:110,style:'off',lead:[1,4,5,8,11,13,15],bass:[0,3,6,8,11,14],drums:[[0,3,7,10],[4,12],[2,5,6,9,13,15]],chords:[0,3,1,3],bank:['trumpet','electric-guitar','electric-bass','acoustic-kit']},
 reggae:{label:['レゲエ','Reggae','レゲエ'],bpm:86,style:'off',lead:[2,6,8,11,15],bass:[0,3,10,14],drums:[[8],[8],[2,6,10,14]],chords:[0,3,0,5],bank:['steel-pan','drawbar-organ','electric-bass','acoustic-kit']},
 waltz:{label:['ワルツ','Waltz','ワルツ'],bpm:96,style:'off',lead:[0,3,6,8,12,14],bass:[0],drums:[[],[],[]],chords:[0,5,1,4],bank:['clarinet','grand-piano','cello'],meter:{numerator:3,denominator:4}},
 prog:{label:['プログレ（7/8）','Prog (7/8)','プログレ（7/8）'],bpm:138,style:'arp',lead:[0,2,5,7,9,12,14],bass:[0,5,9,12,14],drums:[[0,5,9],[2,7,12],[2,5,7,11,14]],chords:[0,6,3,4],bank:['analog-lead','electric-guitar','electric-bass','recorded-live-kit'],meter:{numerator:7,denominator:8}},
 bossa:{label:['ボサノヴァ','Bossa nova','ボサノヴァ'],bpm:118,style:'off',lead:[0,3,6,9,12,14],bass:[0,6,8,14],drums:[[0,8],[3,6,10,14],[2,5,9,12,15]],chords:[0,5,1,4],bank:['flute','nylon-guitar','upright-bass','recorded-brush-kit']},
 ballad:{label:['バラード','Ballad','バラード'],bpm:72,style:'pad',lead:[0,5,8,13],bass:[0,10],drums:[[0,10],[4,12],[6,14]],chords:[0,5,3,4],bank:['grand-piano','string-section','cello','recorded-brush-kit']},
} as const satisfies Record<string,Groove>;
export type ComposeGenre=keyof typeof genres;
export const COMPOSE_GENRES=Object.keys(genres) as ComposeGenre[];
export const composeGenre=(genre:ComposeGenre):Groove=>genres[Object.hasOwn(genres,genre)?genre:'pop'];
export const composePalette=(genre:ComposeGenre):Partial<Record<ComposeRole,Instrument>>=>
 Object.fromEntries(COMPOSE_ROLES.map((role,i)=>[role,composeGenre(genre).bank[i]]));
const themes={
 bright:{label:['明るい朝','Bright morning','あかるい あさ'],minor:false,roots:[0,2,7],speed:6,motif:[0,1,2,4,2,1],gate:.69,force:.85},
 adventure:{label:['冒険の旅','Adventure','ぼうけんの たび'],minor:false,roots:[2,5,7],speed:9,motif:[0,2,4,2,5,4],gate:.76,force:.91},
 calm:{label:['静かな夜','Quiet night','しずかな よる'],minor:false,roots:[5,9,10],speed:-10,motif:[0,2,1,0,-1,0],gate:.99,force:.65},
 mystery:{label:['不思議な世界','Mysterious world','ふしぎな せかい'],minor:true,roots:[2,4,9],speed:-5,motif:[0,1,4,3,-1,1],gate:.78,force:.74},
 nostalgic:{label:['なつかしい思い出','Nostalgic memories','なつかしい おもいで'],minor:true,roots:[0,4,9],speed:-7,motif:[2,1,0,-1,1,0],gate:.92,force:.72},
 heroic:{label:['勇気と勝利','Courage and victory','ゆうきと しょうり'],minor:false,roots:[0,2,5],speed:12,motif:[0,4,2,5,6,4],gate:.8,force:.96},
 festive:{label:['にぎやかなお祭り','Festival','にぎやかな おまつり'],minor:false,roots:[2,7,10],speed:13,motif:[0,1,4,5,4,2],gate:.57,force:.94},
 dramatic:{label:['緊張感のある場面','Dramatic tension','どきどきの ばめん'],minor:true,roots:[1,3,8],speed:3,motif:[0,3,1,4,2,-1],gate:.61,force:.89},
} as const satisfies Record<string,{label:Copy;minor:boolean;roots:readonly number[];speed:number;motif:readonly number[];gate:number;force:number}>;
export type ComposeTheme=keyof typeof themes;
export const COMPOSE_THEMES=Object.keys(themes) as ComposeTheme[];
export const composeTheme=(theme:ComposeTheme)=>themes[Object.hasOwn(themes,theme)?theme:'bright'];
export const MIN_COMPOSE_BARS=4;
const pc=(n:number)=>(n%12+12)%12;
export function composeForm(bars:number){
 const edge=bars>=10?2:1, middle=bars-edge*2, a=Math.ceil(middle/2);
 return [{part:'intro',bars:edge},{part:'theme',bars:a},{part:'development',bars:middle-a},{part:'ending',bars:edge}] as const;
}
export function composeSong(input:{genre:ComposeGenre;theme:ComposeTheme;bars:number;seed:number;voices?:Partial<Record<ComposeRole,Instrument|''>>},
 labels:{song:string;roles:Record<ComposeRole,string>}):MusicProject {
 const groove=composeGenre(input.genre), theme=composeTheme(input.theme);
 const bars=Number.isFinite(input.bars)?Math.min(MAX_BARS,Math.max(4,Math.trunc(input.bars))):12;
 let state=(input.seed|0)||0x51bc22;
 const roll=(limit:number)=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)%limit;};
 const tonic=theme.roots[roll(theme.roots.length)], degrees=theme.minor?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11];
 const scale=(d:number)=>tonic+degrees[((d%7)+7)%7]+12*Math.floor(d/7);
 const tracks:Partial<Record<ComposeRole,Track>>={};
 for(const [i,role] of COMPOSE_ROLES.entries()){
   const set=input.voices?.[role];
   const voice=set===''&&role!=='melody'?undefined:
    isInstrument(set)&&set!=='recording'&&(isDrumInstrument(set)===(role==='rhythm'))?set:groove.bank[i];
   if(!voice)continue;
   const track=makeTrack(voice,labels.roles[role]);
   track.gain=[.70,.34,.53,.42][i];track.pan=[0,-.15,0,.05][i];tracks[role]=track;
 }
 const timeline=buildMeterTimeline({bars,meter:groove.meter});
 const form=composeForm(bars).flatMap(({part,bars:count})=>Array<typeof part>(count).fill(part));
 const variation=roll(7);
 function note(role:Exclude<ComposeRole,'rhythm'>,relative:number,step:number,length:number,velocity:number){
   const track=tracks[role];if(!track)return;
   const target=role==='melody'?69:role==='harmony'?55:40, base=instrumentRootMidi(track.instrument);
   const pitch=PITCH_SEMITONES.findIndex(v=>v===pc(relative));
   const octave=Math.max(-2,Math.min(2,Math.floor((target-base)/12)+Math.floor(relative/12)));
   track.notes.push({step,pitch,length,velocity,octave});
 }
 for(const [i,bar] of timeline.bars.entries()){
   const part=form[i], end=i===bars-1, active=part==='theme'||part==='development';
   const first=bar.startStep, size=bar.endStep-first;
   const slots=(positions:readonly number[])=>[...new Set(positions.map(s=>Math.min(size-1,Math.round(s*size/16))))].sort((a,b)=>a-b);
   const d=end?0:form[i+1]==='ending'?4:groove.chords[(i+variation)%groove.chords.length];
   const chord=[d,d+2,d+4];if(input.genre==='jazz'||input.genre==='bossa')chord.push(d+6);
   const pulse=slots(end?[0]:active?groove.lead:part==='intro'?[0,8]:[0,6,12]);
   pulse.forEach((at,j)=>{
     const anchor=j===0||end, shape=theme.motif[(j+variation+(part==='development'?i:0))%theme.motif.length];
     const target=end?0:anchor?chord[(i+variation)%3]:shape+(part==='development'?(i%2===0?2:-1):0);
     const gap=(pulse[j+1]??size)-at;
     const length=end?Math.min(16,size):Math.max(.25,Math.min(16,Math.floor(gap*theme.gate*4)/4));
     note('melody',scale(target),first+at,length,Math.min(1,theme.force-(anchor?0:.11)+(roll(7)-3)/100));
   });
   const hs=slots(end||groove.style==='pad'?[0]:groove.style==='arp'?[0,3,6,8,11,14]:input.genre==='waltz'?[5,11]:groove.style==='off'?[2,6,10,14]:active?[0,8]:[0]);
   hs.forEach((at,j)=>{
     const length=Math.min(16,(hs[j+1]??size)-at,groove.style==='off'?2.5:Infinity);
     for(const degree of !end&&groove.style==='arp'?[chord[(j+i)%chord.length]]:chord)note('harmony',scale(degree),first+at,length,active?.56:.5);
   });
   const bs=slots(end?[0]:active?groove.bass:[0]);
   bs.forEach((at,j)=>note('bass',scale(j%3===2?d+4:d),first+at,Math.min(16,(bs[j+1]??size)-at,active?4:12),j===0?.78:.58));
   const drums=tracks.rhythm;
   if(drums)groove.drums.forEach((steps,pitch)=>{
     const pattern=end?(pitch===0&&(steps.length||tracks.rhythm)?[0]:[]):active?(steps.length?steps:pitch===0&&groove.drums.every(s=>!s.length)?[0,8]:[]):steps.filter((_,j)=>j%2===0);
     slots(pattern).forEach(at=>drums.notes.push({step:first+at,pitch,length:1,velocity:pitch===2?.43:part==='development'?.82:.72}));
   });
 }
 for(const track of Object.values(tracks))track.notes.sort((a,b)=>a.step-b.step||a.pitch-b.pitch);
 return {id:newId(),name:labels.song,bars,bpm:Math.max(60,Math.min(180,groove.bpm+theme.speed+roll(5)-2)),
   ...(groove.meter?{meter:groove.meter}:{}),tracks:COMPOSE_ROLES.flatMap(role=>tracks[role]?[tracks[role]!]:[]),updatedAt:Date.now()};
}
