import type {ClassroomSubject,LocalizedClassroomText} from './islandClassroomWire';

const entry=(id:string,subject:ClassroomSubject,label:LocalizedClassroomText,max=20)=>({id,subject,label,max});
export const CLASSROOM_MAIN_UNITS=[
 entry('MATH_G1_U01','math',['1年：かずとすうじ','Grade 1 · Numbers to ten','1ねん：かずと すうじ'],11),
 entry('MATH_G1_U05','math',['1年：あわせていくつ（たしざん）','Grade 1 · Addition','1ねん：あわせて いくつ（たしざん）'],18),
 entry('MATH_G3_U05','math',['3年：時こくと時間','Grade 3 · Time and duration','3ねん：じこくと じかん']),
 entry('MATH_G3_U07','math',['3年：かけ算','Grade 3 · Multiplication','3ねん：かけざん']),
 entry('MATH_G4_U02','math',['4年：わり算','Grade 4 · Division','4ねん：わりざん']),
 entry('KOKUGO_G3_U01','language',['3年：漢字','Grade 3 · Kanji','3ねん：かんじ']),
 entry('KOKUGO_G3_U02','language',['3年：国語辞典の使い方','Grade 3 · Using a dictionary','3ねん：こくごじてんの つかいかた']),
 entry('SCIENCE_3_U05','science',['3年：光','Grade 3 · Light','3ねん：ひかり']),
 entry('SCIENCE_3_U10','science',['3年：じしゃく','Grade 3 · Magnets','3ねん：じしゃく']),
 entry('SOCIAL_3_U01','society',['3年：わたしたちの町','Grade 3 · Our town','3ねん：わたしたちの まち']),
 entry('SOCIAL_3_U02','society',['3年：地図の見方','Grade 3 · Reading maps','3ねん：ちずの みかた']),
 entry('IT_PROGRAMMING','code',['情報：プログラミング','Computing · Programming','じょうほう：プログラミング'],12),
] as const;

export const readClassroomUnit=(id:unknown,subject?:ClassroomSubject)=>
 typeof id==='string'?CLASSROOM_MAIN_UNITS.find(item=>item.id===id&&(!subject||item.subject===subject))??null:null;
