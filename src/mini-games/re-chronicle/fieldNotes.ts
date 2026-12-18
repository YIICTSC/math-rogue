import type { ChronicleProgress, RoomId } from './save.ts';

type Line = Readonly<{ja:string; kana:string; en:string}>;
export type ChronicleFieldNote = Readonly<{
  id:string; room:RoomId; title:Line; text:Line; hint:Line; unlocked:boolean;
}>;
type Entry = Omit<ChronicleFieldNote,'unlocked'> & {ready:(p:ChronicleProgress)=>boolean};
const line=(ja:string,kana:string,en:string):Line=>({ja,kana,en});
const entries:readonly Entry[]=[
  {id:'chalk',room:'hall',ready:()=>true,
    title:line('窓辺の白い線','まどべの しろい せん','The Chalk Line'),
    text:line('窓の桟に、靴底でこすれたような白い線。誰かもここから外を見た。','まどの さんに、くつで こすったような しろい せん。だれかも ここから そとを みた。','A white line along the windowsill is worn thin by shoes. Someone else stood here to see outside.'),
    hint:line('最初に見た景色を記そう。','はじめに みた けしきを しるそう。','Record the first view.')},
  {id:'relay',room:'basement',ready:p=>p.relays===3,
    title:line('壁の向こうの返事','かべの むこうの へんじ','An Answer Through the Wall'),
    text:line('二つめの継電器が鳴ったあと、壁の奥から水の音がした。出口のほうが先に返事をくれた。','ふたつめの スイッチの あと、かべの おくから みずの おと。でぐちが さきに へんじを くれた。','After the second relay clicked, water stirred behind the wall. The exit answered before we could see it.'),
    hint:line('二つの回路をつないでみよう。','ふたつの かいろを つないでみよう。','Connect both circuits.')},
  {id:'seed',room:'tree',ready:p=>p.canopySeed,
    title:line('空に根を張る種','そらに ねを はる たね','A Seed Facing Skyward'),
    text:line('梢で拾った種は手の中でくるりと回る。落ちても、上がどちらか知っているらしい。','こずえで ひろった たねは ての なかで くるり。おちても、うえが どちらか しっているらしい。','The seed from the canopy turns in my palm. It seems to know which way is up, even as it falls.'),
    hint:line('壁を蹴れるようになったら、梢をもう一度訪ねよう。','かべを けれるように なったら、きの てっぺんへ。','Revisit the canopy once you can wall-kick.')},
  {id:'page',room:'library',ready:p=>p.archiveMemory,
    title:line('余白の足あと','よはくの あしあと','Tracks in the Margin'),
    text:line('古い目録の余白に、小さな靴あとが二つ。帰り道だけは、どの本にも載っていなかった。','ふるい もくろくの よはくに、ちいさな くつあとが ふたつ。かえりみちだけは どの ほんにも なかった。','Two tiny shoe prints mark the margin of an old index. No book lists the way home.'),
    hint:line('書架の先で記憶を探そう。','ほんだなの さきで きおくを さがそう。','Look for a memory beyond the stacks.')},
  {id:'gear',room:'clocktower',ready:p=>p.phaseDash,
    title:line('針が休む一瞬','はりが やすむ いっしゅん','Between Ticks'),
    text:line('時計は休まず動くのだと思っていた。歯車と歯車のあいだには、二人が抜けられる一瞬がある。','とけいは ずっと うごくと おもっていた。はぐるまの あいだには、ふたりが ぬけられる ひとときが ある。','I thought a clock never rested. Between two teeth there is a moment wide enough for both of us.'),
    hint:line('時計塔の記憶に触れよう。','とけいとうの きおくに ふれよう。','Reach the memory in the clocktower.')},
  {id:'air',room:'temple',ready:p=>p.tideBreath,
    title:line('逆さの水面','さかさの みなも','An Upside-Down Shore'),
    text:line('水中の天井には息をつける岸がある。見上げた先の小さな波に、自分の顔が映った。','みずの なかの てんじょうに、いきを つける きしが ある。みあげると なみに じぶんの かおが うつった。','A pocket of air makes a shore against the ceiling. Looking up, I find my face in its small waves.'),
    hint:line('潮の記憶が残る場所を探そう。','しおの きおくが のこる ばしょを さがそう。','Find where the tide left its memory.')},
  {id:'chart',room:'observatory',ready:p=>p.starChart,
    title:line('朝の星図','あさの せいず','A Chart for Daylight'),
    text:line('星図を日に透かすと、星と星のあいだの穴まで光る。何もない場所も道の一部だった。','ほしの ちずを ひに すかすと、ほしと ほしの あいだの あなまで ひかる。なにもない ばしょも みちの いちぶだった。','Light shines through the gaps between stars on the chart. The blank places belong to the route, too.'),
    hint:line('観測台で星図を完成させよう。','かんそくだいで ほしの ちずを しあげよう。','Complete the chart at the observatory.')},
  {id:'desk',room:'rememberedClassroom',ready:p=>p.classroomMemory,
    title:line('となりの席','となりの せき','The Next Desk'),
    text:line('机を元に戻すと、隣の机とのすき間に消しゴムがひとつ。時間が止まる前の朝も、誰かがここにいた。','つくえを もどすと、すきまに けしゴムが ひとつ。じかんが とまる まえの あさも、だれかが ここに いた。','Once the desks line up, an eraser appears in the gap. Someone sat here on the morning before time stopped.'),
    hint:line('教室に残されたノートを開こう。','きょうしつに のこされた ノートを ひらこう。','Open the notebook left in the classroom.')},
  {id:'overtone',room:'echoBelfry',ready:p=>p.belfryMemory,
    title:line('最後に残る音','さいごに のこる おと','What the Bell Keeps'),
    text:line('鐘の音が消えたあと、床から靴に小さな震えが伝わった。なくなった音は、聞こえない場所に残っていた。','かねの おとが きえた あと、ゆかから くつに ちいさな ふるえ。きえた おとは、きこえない ばしょに のこっていた。','When the bell falls silent, the floor still trembles under our shoes. The missing note was somewhere we could not hear.'),
    hint:line('鐘の前で、最後まで響きを聴こう。','かねの まえで、さいごまで ひびきを きこう。','Listen to the bell until its last echo.')}
];
const sealedTitle=line('書きかけの頁','かきかけの ページ','Unfinished page');
const blank=line('','','');

/** The map must not reveal undiscovered rooms or the text of an unfinished page. */
export function getChronicleFieldNotes(progress:ChronicleProgress):ChronicleFieldNote[]{
  return entries.filter(entry=>progress.visited.includes(entry.room)).map(entry=>{
    const {ready,...record}=entry;
    const unlocked=ready(progress);
    return {...record,unlocked,title:unlocked?record.title:sealedTitle,text:unlocked?record.text:blank};
  });
}
