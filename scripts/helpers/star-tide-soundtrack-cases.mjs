/** Independent expected filenames for the 52 approved soundtrack masters. */
const zero = n => String(n).padStart(2, '0');
const base = {page:'play',chapter:0,room:0};
const cue=(name,context={})=>({name,context:{...base,...context}});
export const starTideScoreCases=[
 cue('01-title',{page:'title'}),
 cue('02-prologue',{page:'opening'}),
 cue('03-departure',{page:'glider'}),
 cue('04-sky',{sky:true}),
 cue('05-camp',{camp:true}),
 cue('06-study',{question:true}),
 cue('07-victory',{room:23,victory:true}),
 cue('08-ending',{page:'ending',chapter:11,room:23}),
 cue('09-community-ending',{page:'ending',chapter:11,room:23,community:true}),
 cue('10-final-boss',{chapter:11,room:23,boss:true}),
 cue('11-battle-early',{chapter:0,room:1,battle:true}),
 cue('12-battle-mid',{chapter:4,room:1,battle:true}),
 cue('13-battle-late',{chapter:8,room:1,battle:true}),
 cue('14-boss-early',{chapter:0,room:23,boss:true}),
 cue('15-boss-mid',{chapter:4,room:23,boss:true}),
 cue('16-boss-late',{chapter:8,room:23,boss:true}),
 ...Array.from({length:12},(_,chapter)=>cue(zero(17+chapter)+'-field-'+zero(chapter+1),{chapter,room:1})),
 ...Array.from({length:12},(_,chapter)=>cue(zero(29+chapter)+'-dungeon-'+zero(chapter+1),{chapter,room:8})),
 ...Array.from({length:12},(_,chapter)=>cue(zero(41+chapter)+'-story-'+zero(chapter+1),{page:'story',chapter})),
];
export function starTideLegacyAsset(song) {
 const themed = new Set(['battle','mid_boss','boss','final_boss','menu','map','shop','event','rest','reward','victory','game_over','math','relic_select','star_tide_sky']);
 const {mode,theme}=song.options;
 return `${mode==='OLD'?'bgm':'bgm-new'}/${themed.has(song.type)&&theme!=='elementary'?theme+'/':''}${song.type}.mp3`;
}
export const starTideAsset=(name,extension='ogg') =>
 (extension==='ogg'?'web-audio/':'')+'bgm-new/star-tide/ace/'+name+'.'+extension;
