import React,{useId} from 'react'
import type {Traits} from './expansionPuppet'

/** Authored 2D silhouettes for the 17 late lines. Three stage-specific designs per line.
 * All coordinates are local to a 144 × 104 canvas; no network or 3D renderer needed. */
type Stage=1|2|3
type Fig={p:(d:string,fill?:string,w?:number)=>React.ReactNode;e:(cx:number,cy:number,rx:number,ry:number,f?:string,w?:number)=>React.ReactNode;eye:(cx:number,cy:number,r?:number)=>React.ReactNode;A:string;B:string;C:string;ink:string;s:Stage}
const branch=(s:Stage,a:string,b:string,c:string)=>s===1?a:s===2?b:c
const illustrators={
 cindergoat:({p,e,eye,A,B,C,s}:Fig)=><>
   {p(branch(s,'M50 66l-9 23 10 1 9-13m11-9 7 21h8l-5-25','M44 62l-7 28h9l10-21m23 0-1 21h10l8-26','M36 58l-10 29 6 6h10l7-13m33-16-2 24 7 5h11l5-32'),B)}
   {p(branch(s,'M42 63Q50 46 77 54L91 46l14 6-2 17-18 10H55Z','M33 59Q49 43 78 50l14-15 18 4 7 17-11 14-25 12-31-1Z','M30 59Q53 41 80 46l14-18 23 5 14 19-16 19-33 13H47Z'),A)}
   {p(branch(s,'M91 49C78 40 88 26 98 28q15 4 4 13-4 3-6-3','M89 42C68 33 76 18 89 14c25-2 30 21 10 22-8 0-10-7-4-11','M93 39C60 31 71 8 92 5c25-3 39 18 24 30-10 8-24 1-19-10 2-5 10-6 12-2'),C,4)}
   {p('M94 61l17 0-10 14-10 4Z',B)}{eye(s===3?113:101,50)}
   {s>1&&p('M32 56q-13-7-10-17l13 9m82-19 7-12 5 12',C)}
 </>,
 sulfurspore:({p,e,eye,A,B,C,s}:Fig)=><>
  {p(branch(s,'M64 49l-8 32 10 9 19-8-5-32Z','M62 38L48 83l13 9h23l12-11-14-43Z','M56 31L44 81q18 20 57 5L87 26Z'),A)}
  {p(branch(s,'M35 58Q45 31 63 24q28-8 48 30-23 24-76 4Z','M32 59q10-21 20-25l-5-13 11-7 9 16 9-1 4-15 14 3-4 19q18 4 28 24-42 18-86-1Z','M20 64q7-13 23-19l-5-24 14-6 10 27 6-3 0-30 21 1-2 28 10 5 9-24 16 5-5 28q11 5 13 14-55 18-110-2Z'),B)}
  {p('M31 63q35 10 87 0',C,3)}{e(62,49,4,5,C)}{e(86,48,5,4,C)}
  {s===3&&p('M45 15q-11-9-5-13m41 8q5-6-1-10m34 20q12-8 8-14','none',3)}
  {eye(71,77,3)}
 </>,
 snowgrouse:({p,e,eye,A,B,C,s}:Fig)=><>
  {p(branch(s,'M54 77l-13 12 22 2 9-12m4 0 18 10-8 4-16-9','M50 75l-19 14 25 4 13-13m9 0 20 8-4 6-22-8','M52 73L21 91l25 2 23-14m12 0 30 11-10 5-28-10'),B)}
  {p(branch(s,'M37 65Q33 42 60 36q17-14 35 2l10 17-10 22-38 6Z','M47 72L19 58l16-6-11-14 19 3-2-14 22 18 10-8q14-16 30 0l14 18-11 17-22 12Z','M57 72L13 68l17-9-21-7 23-5-7-16 20 8-3-22 25 26 11-14q14-11 27 6l9 11 24-26-7 23 9 9-19 9-17 5-14 15Z'),A)}
  {e(77,65,16,14,C)}{p('M101 44l17 6-13 8Z',B)}{eye(96,46)}
 </>,
 iceringseal:({p,e,eye,A,B,C,s}:Fig)=><>
  {p(branch(s,'M47 64L25 58l1 12-11 5 24 2 13-6Z','M50 60L29 50 19 54l9 9-16 11 27 2 21-9Z','M46 56L30 39 12 42l11 14L6 72l31 2 19-10Z'),B)}
  {p(branch(s,'M41 63q12-13 32-12 13-12 24-1l12 17-9 15H55L39 73Z','M37 66q17-17 44-15l11-13 16 4 10 14-4 19-23 10H58Z','M37 61q23-18 46-14l11-22 16 5 12 14 2 14-10 17-25 9H56Z'),A)}
  {e(s===3?81:74,s===3?61:66,s===1?21:s===2?27:35,s===1?17:s===2?23:32,'none',s===1?6:8)}
  <ellipse cx={s===3?81:74} cy={s===3?61:66} rx={s===1?21:s===2?27:35} ry={s===1?17:s===2?23:32} fill="none" stroke={C} strokeWidth={s===1?3.5:5}/>
  {p('M63 73l-8 15 14 2 13-12',B)}{eye(105,55,2.7)}
  {p('M114 63l10 1m-11 4 12 4','none',1.4)}
  {s===3&&p('M55 31l3-10 6 7m37 46 12 3-7 6m-57-8-13 4 7 4',C)}
 </>,
 frostmoth:({p,e,eye,A,B,C,s}:Fig)=><>
  {p(branch(s,'M68 56L39 29l-22 4 8 18 15 17 26 4-19 13 25 2 25-13 24-7 6-34-30 3Z','M69 52L30 18 9 21l7 29 19 19-12 19 35-3 14-13 15 13 36 4-15-21 21-24 5-26-30 5Z','M69 48L39 13 12 9l-1 27 22 18-27 7 13 19 25-6-8 20 23 2 13-21 14 20h24l-9-18 29 5 10-20-28-6 22-20-1-27-26 6Z'),A)}
  {p('M48 45l8 9-18 5-8-10Zm45 0 21-6-4 14-15 8Z',C)}
  {p('M65 74l-3-17 7-10 9 2 7 13-10 15Z',B)}{eye(73,58,3)}
  {p('M67 49q-4-11-14-18m25 18q3-10 17-19','none',2)}
  {s===3&&p('M19 23l9 10-4 5-8-8Zm104 0-7 12 4 5 8-13Z',B)}
 </>,
 pinecrystal:({p,e,eye,A,B,C,s}:Fig)=><>
  {p(branch(s,'M65 70l-15 15 14 3 9-6 12 7 15-5-20-15Z','M63 67L43 86l19 4 10-6 16 7 13-6-22-18Z','M54 71L19 89l19 4 22-8 12 7 13-6 22 9 17-7-33-16Z'),B)}
  {p(branch(s,'M69 26L51 55l8-2-19 24 43 4 21-12-21-19 7-1-12-23Z','M71 11L47 37l8 4-23 20 18 1-13 16 35 7 37-10-19-17 14-3-21-19 10-1Z','M74 3L47 26l9 1-27 22 17 3-26 22 18 6 37 6 49-13-20-22 14-4-26-20 10-2Z'),A)}
  {p('M73 22 63 54l15-8 19 20-10-22 15 3-25-23Z',C)}
  {s>1&&p('M47 59l-18 4 5-13Zm57-6 12 12-18-2Zm-27 13 11 10-13 5Z',C)}
  {eye(74,69,3)}
 </>,
 aurorapike:({p,e,eye,A,B,C,s}:Fig)=><>
  {p(branch(s,'M48 57L21 37l-1 16-11 9 11 10 1 15 30-23Z','M48 58L19 30l-1 20-13 10 11 10 2 19 32-25Z','M51 54L21 20 18 42 3 57l13 11 3 24 32-29Z'),B)}
  {p(branch(s,'M27 56 55 49l8-14 9 11 14-12 7 17 32 10-21 12-43 5Z','M24 55 54 45l6-21 10 19 17-22 7 27 16 1 27 10-29 17-42 3Z','M23 59 49 45l11-27 8 22 19-34 5 30 15-14 0 24 31 10-23 19-46 5Z'),A)}
  {p('M42 57q32-18 70 7-45-7-68 7z',C)}{p('M75 73l-5 15 23-10-5-7Z',B)}{eye(110,57)}
 </>,
 starcradle:({p,e,eye,A,B,C,s}:Fig)=><>
  {p(branch(s,'M69 18Q43 40 56 68t47-2Q99 94 67 90 33 78 42 48q3-19 27-30Z','M65 10Q42 34 57 60t56 0Q112 93 71 90 29 84 33 47 36 23 65 10Z','M69 5Q34 34 57 63q17 20 58-13-3 47-49 46Q14 88 20 45 27 15 69 5Z'),A)}
  {p(branch(s,'M76 32l4 12 13 3-10 8 1 13-11-7-12 5 4-13-8-9 13-1Z','M82 19l5 17 18 4-14 10 2 18-14-9-17 6 6-16-11-15h18Z','M91 11l5 21 24 6-19 14 4 23-19-13-23 7 9-20-17-19 24 1Z'),C)}
  {eye(77+s*4,47,3)}
  {s>1&&p('M28 70q38 24 81 2m-78-43q31-27 61-17','none',2)}
 </>,
 prismhart:({p,e,eye,A,B,C,s}:Fig)=><>
  {p(branch(s,'M47 64 43 87h7l6-22m16-4 3 26 8-1 1-27','M44 59l-8 32h8l14-31m18 0 2 31h9l8-37','M40 59 27 91h9l18-27m22-3 3 31 9-1 9-37'),B)}
  {p(branch(s,'M32 60q31-19 56-8l8-18 15 4 14 13-14 12-20-2-11 15H50Z','M25 59q32-19 57-14l16-16 17 4 14 14-16 13-16-1-19 18-31-1Z','M21 60q32-20 59-15l15-20 22 2 17 19-17 13-16-3-23 21-32-2Z'),A)}
  {p(branch(s,'M102 36l-9-20 7-6 9 21 10-12 7 7-12 12Z','M102 34l-15-20 6-9 13 18 8-14 6 5-5 14 15-8 5 8-17 11Z','M104 30 84 15l4-12 15 11-1-9 9-4 4 18 10-16 8 5-8 16 10-7 6 9-23 12Z'),C)}
  {eye(115,44,3)}
 </>,
 meteorbeetle:({p,e,eye,A,B,C,s}:Fig)=><>
  {p('M39 70 25 85l18-5 7-10m3 2-4 17 13-6 4-11m11 1 13 15 6-4-6-15','none',4)}
  {p(branch(s,'M23 66q6-23 33-23l25 9 13 16-11 10H47Z','M20 63q11-26 36-26l24 8 12 14 11 11-17 10H45Z','M16 66q15-32 43-32l24 11 10 15 14 10-15 12H41Z'),A)}
  {p(branch(s,'M68 67 94 57l5-17 9 11-4 14-19 11Z','M75 66 107 49l5-22 13 4-8 31-27 14Z','M78 67 110 43l3-24 17 6-6 27-24 23Z'),B)}
  {p(branch(s,'M93 33l13-10 12 7 3 12-6 11-15-2-9-8Z','M97 27l9-14 15 1 9 10-5 13-15 6-12-5Z','M94 20l10-14h21l12 10 1 15-14 13-22-3-10-11Z'),C)}
  {eye(87,68,3)}
 </>,
 lunarspore:({p,e,eye,A,B,C,s}:Fig)=><>
  {p('M68 49 60 81l10 11 14-2 7-12-9-32Z',A)}
  {p(branch(s,'M40 59Q24 34 53 21q21-9 42 5-38 5-32 26 14 19 39 4-6 24-36 20Z','M29 61Q17 30 54 18q31-9 55 10-52-2-46 24 7 19 40 6-10 23-42 19Z','M18 60Q7 28 44 14q39-15 75 10-59-3-57 28 5 20 52 1-8 24-41 27Z'),B)}
  {s>1&&p('M88 73q-4-17 14-23 15-3 25 7-19-2-15 9 4 6 16 1-6 15-29 12Z',C)}
  {s===3&&p('M18 78q-5-12 8-20 13-5 27 2-19 1-15 10 5 4 15 0-6 13-24 13Z',C)}
  {eye(75,81,3)}
 </>,
 orbitwing:({p,e,eye,A,B,C,s}:Fig)=><>
  {p(branch(s,'M54 62Q26 64 18 42l29 2 16 7 9-14 14 5 9 10 32-19-9 22-31 20-19 3Z','M58 67Q28 64 9 37l33 5 23 7 7-22 17 9 6 11 41-23-13 26-25 23-21 10Z','M56 65Q18 61 4 27l41 15 19 3 7-25 19 11 7 13 43-26-14 29-25 24-28 14Z'),A)}
  {p('M70 71 54 89l13 4 14-12 16 7 4-7-16-12Z',B)}
  {p('M22 46q39 16 76 2-30 29-67 11m75-13 20-12-10 16Z',C)}
  {p(branch(s,'M38 86Q77 96 109 78','M14 77q42 25 98 3L130 66','M10 74C32 96 95 99 132 69M12 59q8-16 25-24'), 'none',2)}
  {eye(86,41,3)}
 </>,
 ruinwyrm:({p,e,eye,A,B,C,s}:Fig)=><>
  {p(branch(s,'M28 87q-5-32 18-48 21-13 37 4l12-16 19 4 10 20-17 9-21-4-13 34-14-3 9-39Q51 42 43 65l-2 21Z','M22 88q-2-39 22-52 22-12 45 3l9-20 19 4 14 23-17 13-27-6-14 37-15-3 10-40q-22-7-28 18l-4 21Z','M15 88q-3-40 24-58 20-14 50 1l9-21 23 3 17 26-14 17-31-9-17 44-17-4 11-44Q47 35 40 64l-7 25Z'),A)}
  {p('M23 72 41 79m-9-27 14 9m9-26 4 15m25 9 13 4m-21 16 11 4','none',2)}
  {p('M95 41l21-1 9 12-19 7-13-6Z',B)}
  {s>1&&p('M39 33 37 20l14-3 5 12Zm17-9 9-16 11 4-3 16Z',C)}
  {eye(112,38,3)}
 </>,
 terracarapace:({p,e,eye,A,B,C,s}:Fig)=><>
  {p('M35 68l-12 18 17 2 8-14m21 2 3 12 16-4 5-12m12-10 11-9 15 3 6 12-11 10-20-1Z',B)}
  {p(branch(s,'M26 67l10-16 16-2 3-13 22 0 13 17 19 8-3 15-67 5Z','M18 67l12-14 18-1 5-13 11-1 4-12h19l8 17 16 12 7 17-24 10-61 0Z','M10 70l13-15 13-1 4-13h14l4-13 17-1 2-14 19 5 4 19 14 7 14 18-11 14-36 7-52-1Z'),A)}
  {p('M31 61l59-4m-54 14 66-5m-53-19 37-4','none',3)}
  {p('M31 61 57 56l11 4-25 5Zm35-16 23-4 8 5-23 6Z',C)}
  {eye(124,63,2.7)}
 </>,
 windnek:({p,e,eye,A,B,C,s}:Fig)=><>
  {p(branch(s,'M69 65Q44 67 17 50l13-5 29 13 24-4 17-16 15 3 12 14-12 8-25-2-14 11Z','M70 66Q37 69 12 46l10-6q25 19 42 16l20-8 17-19 20 8 12 16-9 12-28-7-17 13Z','M71 66Q33 71 7 46l10-8q23 19 45 16l20-9 17-23 24 8 15 20-8 15-32-7-24 13Z'),A)}
  {p(branch(s,'M90 46 75 28l-8 9 7 23 16 5Z','M93 43 73 19l-12 5 6 14-15 4 18 17 22 5Z','M93 41 73 13l-8 5 1 9-16 2 9 11-18 4 22 13 27 5Z'),B)}
  {p('M72 66 62 84l13-2 14-14m10-3 7 14 13-2-12-12',A)}
  {p('M89 46 72 30m15 20-28-7m28 10-17 3','none',2)}
  {eye(116,45,3)}
  {s===3&&p('M26 34q-8-2-17-12m24 7q-10-5-9-12','none',2)}
 </>,
 ancestralnewt:({p,e,eye,A,B,C,s}:Fig)=><>
  {p(branch(s,'M69 67Q40 80 14 65q19-2 30-10 12-6 34-3Z','M65 68Q30 86 8 67l38-17 29 1Z','M71 70Q31 93 6 66l21-2 7-12 17 1 16-9 15 7Z'),B)}
  {p(branch(s,'M45 61q12-18 36-16 13-11 28-4l15 12-8 15-22 8-32-1Z','M39 61q24-21 44-19 15-16 30-7l17 15-11 17-24 12-35-1Z','M32 63q25-24 50-23 14-22 33-12l22 19-11 20-28 13-36 0Z'),A)}
  {p('M85 61 76 75l-14 6 8 5 19-5 13-12m-39-6-16 18 8 7 18-17',A)}
  {p(branch(s,'M87 47 74 30l8-3 14 13 4-16 8 3-3 14Z','M86 46 62 27l10-2 4 5 4-9 8 12 7 5 1-17 8-4 4 11-4 14Z','M83 46 56 27l8-4 11 5-4-16 12 5 5 18 6-15 11-10 4 11-9 20Z'),C)}
  {p('M52 61q16-10 31-7m-26 12 15-3','none',2)}{eye(113,48,3)}
 </>,
 thunderspine:({p,e,eye,A,B,C,s}:Fig)=><>
  {p(branch(s,'M15 62l16 4 15-18 25 6 17-19 18-4 19 13-5 15-28 4-20 18-26-8-15 12Z','M12 66l16-5 13-28 20 18 20-12 8-18 23-4 19 18-4 22-33 2-21 21-25-8-20 15Z','M7 64l21-9 12-35 20 22 18-10 11-22 28 2 22 18-7 22-30 4-22 25-27-13-22 18Z'),A)}
  {p(branch(s,'M41 53l5-18 12 12 15-9 11 9-17 14Z','M35 48l12-26 12 16 16-11 10 9-12 20Z','M35 44l12-32 13 22 12-20 11 13 6-16 11 8-19 28-14 6Z'),C)}
  {p('M56 75l-11 14 13 1 15-15m14-6 8 16 12-2-4-19',B)}
  {p('M18 57 32 54l-8-9 13-3','none',3)}{eye(114,38,3)}
 </>,
} satisfies Partial<Record<Traits['family'],(ctx:Fig)=>React.ReactNode>>
// An independent paint layer aligned to the family silhouettes, not general decals.
// Each entry follows surface anatomy: fur, shell plates, feathers, fins, leaves, or lens faces.
const surface={
 cindergoat:['M49 62q14-10 31-6m-24 4l6 4m3-7 6 4','M54 72q10 3 26-1m-23 15 5-1m20-2 4-4','M87 51q5 1 8 5l4 2m6 4 5-2m-9 5q4 1 7-1'],
 sulfurspore:['M44 51q15-12 25-14m19 4q10 5 16 11','M54 62q6-2 10-7m0 10q5-3 8-7m1 9q4-3 7-8m1 7q5-3 7-7m-23 22q11 3 20-2','M65 80q4 3 8 2m1 1q3 0 6-2'],
 snowgrouse:['M51 50q10-13 23-10m-16 9 5-3m21-5q7-2 11 2','M48 57q8 3 12-1m-9 8q7 4 14 0m-9 7q9 3 16-1m3 9q9-2 13-6','M104 52l7-1m-18 4 4 1'],
 iceringseal:['M53 63q10-8 22-9m4-6q7-9 14-8','M61 76q13 4 24 1m-34 7 9-3m29-10q6 1 12-1','M108 61q4-4 8 0l-4 3m-1 1q-3 5-8 2m10 0 5 4'],
 frostmoth:['M24 41q17 1 35 14m-23-4-5 5m17-1-4 7m58-11q9-7 18-9','M31 66q17 0 30-7m32 5q14 8 27 6m-63 7 6-9m19 2 6 8','M70 64q3 3 7 0m-8 5 5 3 5-3'],
 pinecrystal:['M66 31q-4 12-12 20m25-19q3 9 13 17m-39 8-9 9','M53 71q7-2 10-6m15 8q9-2 13 2m-35 8 12-3m18 3 7-4','M70 74q4 3 8 0'],
 aurorapike:['M57 53q24-11 49 0m-43 1 7-2m8-1 9-1m-61 1 9 5','M54 67q18 6 39 2m-32-8 4 2-2 3m7-6 4 2-2 3m7-6 4 2-2 2m7-6 4 2-1 3','M101 58q-5 9 0 13m13-6 8-2m-12 5 9-2'],
 starcradle:['M42 50q-1-15 11-26m1 43q5 7 12 10','M53 76q11 9 26 8m4 0q12-3 22-10m-42-19 4-8','M74 56q4 3 8 0'],
 prismhart:['M39 61q12-10 27-9m31-17 5-5m-9-12 5 10m16-4 5-4','M58 68q14 3 24-6m-38 23 5-1m32 1 5-2m13-27 8 4','M116 49l7-2m-7 6q-5 4-10 0m17-6 2 1'],
 meteorbeetle:['M34 55q15-11 28-7m39-15 10-5 8 3','M44 53q2 15 10 23m-25-11 12 1m17-12 3 5m3 3 4 4m28-25 10 3 8-8','M83 73q4 3 8 0m7-9 3 2'],
 lunarspore:['M31 52q-1-10 8-17m8-6q12-8 24-8','M45 62q9 10 27 11m-17-9-3 4m10-2-3 4m14-3-2 4m11-3 2 3m-17 10 0 5','M72 87q4 2 8-1'],
 orbitwing:['M34 48q15 6 30 6m25-4q16-4 24-11','M40 61q14 7 27 2m-26-4-4 3m16-1-4 5m14-2-6 5m27 3q11-3 24-11','M91 46l10 1m-9 3 5-2'],
 ruinwyrm:['M37 52q10-18 28-18m-12 1 6 7m17-5 7 5','M33 72l9-7m32-6 11 1m-15 12 11 1m-18 11 12 2m10-36 7 7','M107 50q7-3 15-3m-13 5 7 1m-5-7 3-1'],
 terracarapace:['M40 55q10-3 25-4m2-13 15 1m-38 27 31-2m6-18 6 3','M37 73q12 3 30 3m10-6 9 4 16-2m2-10q2 8 6 11m-65 5 5 2','M126 67l6-1m-10 5q4 2 8-1'],
 windnek:['M40 56q11 4 24 3m1-15 11 4m-7-10 13 5m20-7 7 0','M66 68q8 1 15-3m-15 13 2 4m35-8 5 2m-14-22q7 1 13-2','M115 51l9-3m-10 6 7-2'],
 ancestralnewt:['M39 64q15-10 33-11m7 0q4-11 11-11m-23-9 10 6m22-10-1 7','M60 67q15 4 27-1m-17 8-1 5m9-3-2 5m12-18q10 1 20-4','M112 55l11-3m-15 6q8 2 13-2'],
 thunderspine:['M45 50q12 14 30 4m4-5 9-13m5-6q8-8 16-6','M51 68q15 4 27-1m-9-3-3 5m14-7-3 5m17-9 5-6m3 5 4-5','M111 49q7 1 13-3m-8-3 6-1'],
} satisfies Record<keyof typeof illustrators,readonly [string,string,string]>

const polishedOutline:Record<string,string>={"M42 63Q50 46 77 54L91 46l14 6-2 17-18 10H55Z":"M42 63C49 51 61 48 77 54Q84 48 91 46Q99 46 105 52L103 65Q100 72 88 77C74 82 51 79 42 70Z","M33 59Q49 43 78 50l14-15 18 4 7 17-11 14-25 12-31-1Z":"M33 59C43 47 61 43 78 50Q84 38 92 35Q102 34 110 39L116 53Q119 60 108 69Q94 73 81 82L55 81Q37 79 33 59Z","M30 59Q53 41 80 46l14-18 23 5 14 19-16 19-33 13H47Z":"M30 59C45 44 63 41 80 46Q85 31 95 28Q107 28 117 33L129 46Q133 54 126 61L116 70Q103 74 82 84L51 84Q36 79 30 59Z","M37 66q17-17 44-15l11-13 16 4 10 14-4 19-23 10H58Z":"M37 66Q53 48 81 51Q84 41 92 38C99 36 110 41 115 47L118 56Q118 67 114 75C102 89 56 91 37 66Z","M37 61q23-18 46-14l11-22 16 5 12 14 2 14-10 17-25 9H56Z":"M37 61C49 49 67 43 83 47Q85 30 94 25Q103 24 111 30L120 40Q126 53 123 59L114 75Q84 96 50 79Z","M41 63q12-13 32-12 13-12 24-1l12 17-9 15H55L39 73Z":"M41 63Q52 49 73 51Q85 39 97 50Q106 55 109 67Q107 78 99 82C82 88 46 86 39 73Z","M23 66q6-23 33-23l25 9 13 16-11 10H47Z":"M23 66Q28 44 56 43Q72 43 81 52L94 68Q90 76 83 78L47 78Q29 77 23 66Z","M16 66q15-32 43-32l24 11 10 15 14 10-15 12H41Z":"M16 66C25 43 40 34 59 34Q72 35 83 45L93 60Q101 63 107 70Q102 79 92 82L43 82Q23 79 16 66Z","M45 61q12-18 36-16 13-11 28-4l15 12-8 15-22 8-32-1Z":"M45 61Q58 44 81 45Q93 35 109 41Q121 46 124 53Q125 62 116 68L96 76Q71 80 52 71Z","M39 61q24-21 44-19 15-16 30-7l17 15-11 17-24 12-35-1Z":"M39 61Q63 39 83 42C92 30 103 28 113 35Q125 41 130 50Q129 60 119 67L97 78Q69 84 50 73Z","M32 63q25-24 50-23 14-22 33-12l22 19-11 20-28 13-36 0Z":"M32 63C47 47 64 38 82 40Q96 18 115 28Q128 33 137 47Q137 58 126 67L100 79C78 84 62 83 46 74Z"}
const n=(color:number)=>'#'+color.toString(16).padStart(6,'0')
export function hasLateExpansionIllustration(family:string):family is keyof typeof illustrators {
 return Object.prototype.hasOwnProperty.call(illustrators,family)
}
export default function LateExpansionIllustration({id,traits,variant}:{id:string;traits:Traits;variant:boolean}){
 const frame=useId().replaceAll(/[^a-zA-Z0-9]/g,'')
 if(!hasLateExpansionIllustration(traits.family))return null
 const [first,second,third]=traits.palette.map(n),A=variant?second:first,B=variant?first:second,C=third,ink='#142539'
 const family=traits.family
 const revised=id!=='ex-thunderspine-3'
 const blends=([A,B,C] as const).map((color,i)=>({color,id:'gmink'+frame+i}))
 const paint=(fill:string)=>{
  const entry=revised?blends.find(item=>item.color===fill):undefined
  return entry?'url(#'+entry.id+')':fill
 }
 const p=(d:string,fill=B,w?:number)=><path d={revised?(polishedOutline[d]??d):d} fill={paint(fill)} strokeWidth={w??(revised&&fill!=='none'?1.55:undefined)}/>
 const e=(cx:number,cy:number,rx:number,ry:number,f=C,w?:number)=><ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={paint(f)} strokeWidth={w}/>
 const oldEye=(cx:number,cy:number,r:number)=><><circle cx={cx} cy={cy} r={r+1} fill={C} strokeWidth="1"/><circle cx={cx+.3} cy={cy+.4} r={r*.65} fill={ink} stroke="none"/><circle cx={cx-.7} cy={cy-.5} r={r*.22} fill="#fff" stroke="none"/></>
 const eye=(cx:number,cy:number,r=3.5)=>{
  if(!revised)return oldEye(cx,cy,r)
  const brow=family==='cindergoat'||family==='ruinwyrm'||family==='thunderspine'||family==='aurorapike'
  const slit=family==='ruinwyrm'||family==='thunderspine'||family==='windnek'||family==='ancestralnewt'
  const feather=family==='snowgrouse'||family==='orbitwing'
  const bright=family==='starcradle'||family==='sulfurspore'||family==='lunarspore'||family==='pinecrystal'
  const upper=brow?-r*.87:-r*1.38,down=feather?r*.76:r*1.16
  return <g transform={`translate(${cx} ${cy})`} strokeWidth=".95">
   <path d={`M ${-r*1.45} ${r*.18} Q ${-r*.45} ${upper}, ${r*1.3} ${-r*.42} Q ${r*1.1} ${down}, ${-r*.1} ${down} Q ${-r*.85} ${down}, ${-r*1.45} ${r*.18}Z`} fill={bright?C:'#fff3db'}/>
   <ellipse cx={r*.32} cy="0" rx={slit?r*.33:r*.73} ry={r*.83} fill={bright?ink:B} stroke="none"/>
   <ellipse cx={r*.39} cy=".2" rx={slit?r*.18:r*.39} ry={slit?r*.79:r*.56} fill={ink} stroke="none"/>
   <circle cx={r*.06} cy={-r*.27} r={r*.24} fill="#fff" stroke="none"/>
   {brow&&<path d={`M ${-r*1.6} ${-r*.76} Q ${-r*.2} ${-r*1.25}, ${r*1.48} ${-r*.51}`} fill="none" strokeWidth="1.25"/>}
  </g>
 }
 const [hi,seam,mouth]=surface[family]
 const details=(()=>{
  if(!revised)return null
  // Front-side anatomy is deliberately separate from the back-lit side.
  if(family==='cindergoat'){
   const x=traits.stage===3?117:103
   return <g transform={traits.stage===1?'translate(-2 3)':undefined}>
    <path d={`M ${x-9} 60 q 7 -9 15 -5 q 4 4 2 8 q -6 8 -15 3 Z`} fill={paint(B)} strokeWidth=".85"/>
    <path d={`M ${x+1} 61 q 3 -2 6 0 q -1 4 -5 3 Z`} fill={ink} stroke="none"/>
    <path d={`M ${x+2} 65 q -3 3 -7 1 M ${x+2} 65 q 2 1 5 -1`} fill="none" strokeWidth=".83"/>
    <path d="M79 39q-11-12-7-18 5-5 9 0-4 7 2 13m7-13 5 2m-10 4 5 2m8-14 5 4" fill="none" stroke={C} strokeWidth="1.55"/>
    <path d="M40 88l2 3m43-3 4 2" opacity=".68" strokeWidth="1.1"/>
   </g>
  }
  if(family==='iceringseal'){
   const lift=traits.stage===3?-4:0
   return <g transform={`translate(0 ${lift})`}>
    <path d="M106 58q7-5 13 1 3 5-2 8-11 4-14-2 0-3 3-7Z" fill={paint(C)} strokeWidth="1"/>
    <path d="M113 60q3-2 6 0-1 4-4 3Zm3 4q-2 4-7 1m7-1q3 1 5-1m-11 0-7-1m8 3-9 2" fill={ink} strokeWidth=".76"/>
    <path d="M61 75q4-8 12-8 7 2 5 7-7 10-14 12-7 1-8-3Z" fill={paint(A)} strokeWidth="1.05"/>
    <path d="M63 81q6-1 10-6m-19-23q6-8 12-11m2-2 5-3" fill="none" stroke={C} strokeWidth="1.25"/>
   </g>
  }
  if(family==='frostmoth')return <g>
   <path d="M61 58q2-7 11-8 10-1 14 8l-2 10-4 7-13-1-6-8Z" fill={paint(C)} strokeWidth="1.05"/>
   <path d="M63 67l3 3m2-3 2 5m2-5 2 5m3-5 1 4m3-5 1 3" fill="none" strokeWidth=".72"/>
   <ellipse cx="73" cy="59" rx="8.3" ry="6.7" fill={paint(A)} strokeWidth=".82"/>
   {eye(69.7,58,1.95)}{eye(76.3,57.8,1.75)}
   <path d="M71 63q2 1.6 4 0M38 48q10 7 17 11m35 0q13-8 25-14m-75 23 15-5m37 0 17 4" fill="none" strokeWidth=".75"/>
  </g>
  if(family==='ruinwyrm')return <g>
   <path d="M102 46q10-7 18-3 6 2 4 7-5 6-15 5-6-2-7-9Z" fill={paint(B)} strokeWidth="1"/>
   <path d="M107 49q7 2 14-2m-4-3 2-.5m-84 8 5 3m38-17 7 4m2 26 6 3" fill="none" strokeWidth="1.04"/>
   <path d="M115 38q4-3 6-1" stroke={C} fill="none" strokeWidth=".85"/>
  </g>
  if(family==='terracarapace')return <g>
   <path d="M117 62q6-5 12-2 5 3 1 9-5 4-12 2-4-3-1-9Z" fill={paint(B)} strokeWidth="1.04"/>
   {eye(124.5,62.5,2.3)}
   <path d="M124 68q3 1 6-1M34 67q29-3 56-7m-38-9 21-3" fill="none" strokeWidth=".82"/>
  </g>
  if(family==='ancestralnewt')return <g>
   <path d="M86 48q-9-14-21-15m12 7-8-1m13 7-4 1m14-7q3-9 8-13m-2 5 5-2" stroke={C} fill="none" strokeWidth="1.45"/>
   <path d="M110 53q7-4 14-2 5 3 1 6-8 3-15 0Z" fill={paint(B)} strokeWidth=".8"/>
   <path d="M115 56q4 0 8-2m-1-2 2-1m-75 25 7 1m-3-5 6 0m13 9 5-1m-4-2 5-1" fill="none" strokeWidth=".78"/>
  </g>
  if(family==='sulfurspore')return <g fill={paint(C)} strokeWidth="1">
   <ellipse cx="64" cy="42" rx="5.5" ry="3.4"/><ellipse cx="81" cy="38" rx="6.5" ry="3.9"/>
   <ellipse cx="65" cy="42" rx="3" ry="1.5" fill={ink}/><ellipse cx="82" cy="38" rx="3.7" ry="1.65" fill={ink}/>
   {traits.stage===3&&<><ellipse cx="49" cy="25" rx="4.4" ry="1.95" fill={ink}/><ellipse cx="108" cy="28" rx="4.5" ry="2.15" fill={ink}/></>}
  </g>
  if(family==='aurorapike')return <g>
   <path d="M110 59q12-3 25-1-9 10-19 10-7-3-6-9Z" fill={paint(B)} strokeWidth=".93"/>
   <path d="M113 65q10 0 18-5m-57-29 3 10m10-20 2 14" fill="none" strokeWidth=".83"/>
  </g>
  if(family==='starcradle')return <g>
   <path d="M35 61q13 22 40 21 20-3 35-17-10 20-39 23Q44 86 35 69Z" fill={paint(B)} strokeWidth=".87"/>
   <path d="M76 55q5 3 9-1" fill="none" strokeWidth=".82"/>
  </g>
  if(family==='prismhart')return <g>
   <path d="M42 85l7 1-1 4-6 1Zm41 0 6-1 1 5-8 1Z" fill={ink} stroke="none"/>
   <path d="M86 51q3-10 10-17m8 7 4-4" fill="none" stroke={C} strokeWidth="1.35"/>
  </g>
  if(family==='meteorbeetle')return <g>
   <path d="M37 68q-11 4-17 12l4 2 13-7m19 1q-5 7-13 9l1 3 14-4m19-7q10 1 16 8l4-1-11-10" fill={paint(B)} strokeWidth="1.18"/>
   <path d="M102 32l7 6 9-4 5-7m-9-8 4 4 1 9" fill="none" strokeWidth=".78"/>
  </g>
  if(family==='lunarspore'&&traits.stage>1)return <g>
   <path d="M98 71q5 0 8-4l2 13 9 4-13 2-10-4Z" fill={paint(A)} strokeWidth=".98"/>
   <path d="M90 62q7-9 18-11 13-2 18 5-13 0-13 8-8 4-18 2Z" fill={paint(C)} strokeWidth=".98"/>
  </g>
  if(family==='orbitwing')return <g>
   <path d="M13 68C26 91 93 102 126 67" fill="none" stroke={C} strokeWidth="1.8"/>
   <path d="M64 54q-10 1-19-4m49 10q11-3 17-9" fill="none" strokeWidth=".95"/>
  </g>
  if(family==='windnek')return <g>
   <path d="M95 44q9-16 23-13-2 6 0 8-8 8-15 11Z" fill={paint(B)} strokeWidth="1.03"/>
   <path d="M104 40l11-7m-8 8 8-3" fill="none" strokeWidth=".8"/>
  </g>
  if(family==='thunderspine')return <g>
   <path d="M30 60q10-10 20-8L70 62q6-1 14-8 12-14 25-14 5 2 1 5-10 1-23 15-11 12-23 9l-16-6q-8-2-18 3Z" fill={paint(B)} strokeWidth="1.03"/>
   <path d="M13 64l13-8-3-7 13-5-2-9" fill="none" stroke={C} strokeWidth="2"/>
  </g>
  return null
 })()
 const coat=family==='cindergoat'||family==='snowgrouse'||family==='ancestralnewt'
 return <svg data-expansion-badge={id} data-expansion-illustration="authored" aria-hidden viewBox="0 0 144 104"
  style={{height:'98%',maxWidth:'98%',minWidth:0,flex:1}} stroke={ink} strokeWidth={revised?'1.7':'2.3'} strokeLinejoin="round" strokeLinecap="round">
  {revised&&<defs>{blends.map(({id:paintId,color},i)=><linearGradient key={paintId} id={paintId} x1="12%" y1="8%" x2="78%" y2="100%">
   <stop offset="0" stopColor={i===2?'#fff8e7':color}/>
   <stop offset=".20" stopColor={color} stopOpacity={i===2?'1':'.75'}/>
   <stop offset=".58" stopColor={color}/>
   <stop offset="1" stopColor={ink}/>
  </linearGradient>)}</defs>}
  <ellipse cx="72" cy="95.5" rx="46" ry="4.5" fill="#18334744" stroke="none"/>
  {illustrators[family]({p,e,eye,A,B,C,ink,s:traits.stage})}
  {details}
  {revised&&<g fill="none">
   <path d={hi} stroke={C} strokeWidth={coat?'1.62':'1.48'} opacity={coat?'.78':'.67'}/>
   <path d={seam} stroke={ink} strokeWidth="1.14" opacity=".68"/>
   <path d={mouth} stroke={ink} strokeWidth="1.02" opacity=".88"/>
  </g>}
 </svg>
}
