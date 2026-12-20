export type SparkQuestion={caption:'sum'|'subtract'|'group'|'clock'|'shape'|'pattern';prompt:string;correct:number;others:readonly [number,number];polygon?:number};
type Q=SparkQuestion;
const question=(caption:Q['caption'],prompt:string,correct:number,a:number,b:number,polygon?:number):Q=>({caption,prompt,correct,others:[a,b],polygon});
const q=question;
// Independently authored arithmetic, clock and visual questions. No upstream quiz content.
export const SPARK_TOPICS=[
 ['たしざん','Addition','たしざん'],['ひきざん','Subtraction','ひきざん'],['かけわり','Groups and sharing','かけわり'],
 ['とけい','Clock & units','とけい'],['かたち','Shape corners','かたち'],['きまり','Number patterns','きまり'],
] as const;
export const TRIAL:readonly Q[]=[
 q('sum','3 + 4 = ?',7,6,8),q('subtract','9 - 5 = ?',4,3,5),q('pattern','2, 4, 6, ?',8,10,7),
];
export const BANK:readonly (readonly Q[])[]=[
 [q('sum','2 + 3 = ?',5,4,6),q('sum','4 + 3 = ?',7,6,8),q('sum','5 + 4 = ?',9,7,10),q('sum','6 + 5 = ?',11,10,12),
  q('sum','7 + 8 = ?',15,13,16),q('sum','11 + 7 = ?',18,17,19),q('sum','13 + 9 = ?',22,21,23),q('sum','16 + 8 = ?',24,23,25)],
 [q('subtract','7 - 4 = ?',3,2,4),q('subtract','9 - 3 = ?',6,5,7),q('subtract','12 - 4 = ?',8,6,9),q('subtract','13 - 5 = ?',8,7,9),
  q('subtract','15 - 7 = ?',8,7,10),q('subtract','18 - 9 = ?',9,8,10),q('subtract','22 - 6 = ?',16,14,17),q('subtract','31 - 12 = ?',19,17,20)],
 [q('group','2 x 3 = ?',6,5,8),q('group','3 x 4 = ?',12,10,14),q('group','6 / 2 = ?',3,2,4),q('group','8 / 4 = ?',2,4,3),
  q('group','5 x 6 = ?',30,25,35),q('group','24 / 3 = ?',8,6,9),q('group','7 x 4 = ?',28,24,30),q('group','36 / 4 = ?',9,8,12)],
 [q('clock','1 h = ? min',60,30,45),q('clock','2 h = ? min',120,90,100),q('clock','30 min + 20 min',50,40,60),q('clock','45 min - 15 min',30,20,35),
  q('clock','9:10 + 15 min',925,915,935),q('clock','7:40 + 15 min',755,745,750),q('clock','10:15 + 20 min',1035,1025,1045),q('clock','8:50 + 20 min',910,900,920)],
 [q('shape','?',3,2,4,3),q('shape','?',4,3,5,4),q('shape','?',5,4,6,5),q('shape','?',6,5,7,6),
  q('shape','?',0,1,2,0),q('shape','?',8,6,7,8),q('shape','?',7,6,8,7),q('shape','?',9,7,8,9)],
 [q('pattern','2, 4, 6, ?',8,7,10),q('pattern','3, 6, 9, ?',12,11,15),q('pattern','10, 8, 6, ?',4,3,2),q('pattern','1, 5, 9, ?',13,12,14),
  q('pattern','21, 18, 15, ?',12,11,13),q('pattern','1, 2, 4, 8, ?',16,12,14),q('pattern','1, 4, 9, 16, ?',25,22,28),q('pattern','1, 1, 2, 3, ?',5,4,6)],
];
export const sparkRow=(topic:number,questionIndex:number,mode:number)=>((mode===1?TRIAL:BANK[topic])??BANK[0])[questionIndex]??BANK[0][0];
export function sparkChoices(q:SparkQuestion,index:number,topic:number,mode:number){
 const right=(index*2+topic+(mode===1?1:0))%3,others=[...q.others];return Array.from({length:3},(_,i)=>i===right?q.correct:others.shift()!);
}
export const sparkChoiceText=(q:SparkQuestion,n:number)=>q.caption==='clock'&&q.prompt.includes(':')?Math.floor(n/100)+':'+String(n%100).padStart(2,'0'):String(n);
