import {frames} from './biology'
import type {Topic,Fact,Idea} from './clubReports'
export type Tr=(ja:string,en:string)=>string
type Page={
 example:string
 facts:Record<Fact,string>
 ideas:Record<Idea,string>
 note:Record<'wish'|'all'|'ab'|'ba',string>
}
export function subject(key:Topic,t:Tr){
 switch(key){
  case 'forest':return t('森の光','Forest lights')
  case 'river':return t('川底の共生','River partners')
  case 'hornet':return t('動きラボ・ハチ','Motion lab · Hornet')
  case 'goldfish':return t('動きラボ・金魚','Motion lab · Goldfish')
 }
}

// Only ask for the selected, unlocked entry. A printed sentence describes the
// scene or equal-time simulation the player saw, not real animal observations.
export function page(key:Topic,t:Tr):Page{
 if(key==='forest')return {
  example:t('夜霧の隠れ道｜光は 大 → 小 → 大。ライトを消して待つと、木の根元に小さな光が戻った。','Misty path: big → small → big. We turned off the lamp and waited. A small light returned at the roots.'),
  facts:{
   a:t('大・小・大の順で光った。','The lights flashed big, small, big.'),
   b:t('ライトを消して待つと、木の根元から出てきた。','It emerged from the roots after we turned off the lamp and waited.'),
   wish:t('こちらに来てほしかった。','They wanted us to come closer.')
  },
  ideas:{
   a:t('光で合図を送り合ったのかもしれない。','They may have used light to signal each other.'),
   b:t('暗さや静けさが関係したのかもしれない。','Darkness or quiet may have helped.'),
   all:t('暗くすればいつでも必ず出てくる。','They always come out in the dark.')
  },
  note:{
   wish:t('気持ちまで目で見えたかな？','Could you see how they felt?'),
   all:t('ライトを消すことと待つことを、別々に試したかな？','Did you try darkness and waiting separately?'),
   ab:t('光った順番だけで、周りの音や明るさもわかる？','Does the sequence tell us how quiet or dark it was?'),
   ba:t('出てきた場面だけで、２匹のやり取りまでわかる？','Does seeing one appear show how two of them interacted?')
  }
 }
 if(key==='river')return {
  example:t('流れと小石｜流れの弱い根のかげに小石が集まった。石の巣は根もとにできた。','Current and stones: grains settled behind the roots in slower water. A stone nest formed there.'),
  facts:{
   a:t('根のかげに小石がたまった。','Stones gathered behind the roots.'),
   b:t('石の巣が根もとをおおった。','The stone nest covered the base of the roots.'),
   wish:t('相手を助けようと思って巣を作った。','It built a nest because it wanted to help.')
  },
  ideas:{
   a:t('ここなら巣の材料を集めやすそうだ。','Nest materials may be easier to gather here.'),
   b:t('巣が流れから根を守るかもしれない。','The nest may shelter the roots from the current.'),
   all:t('根のある川には必ず石の巣がある。','Every river with roots has stone nests.')
  },
  note:{
   wish:t('巣の形と、作った理由を分けてみよう。','Separate the shape of the nest from the reason it was built.'),
   all:t('ほかの川も見比べたかな？','Have you checked other rivers?'),
   ab:t('この一行に、巣と根の位置は出てくる？','Does that line tell us where the nest is relative to the roots?'),
   ba:t('この一行だけで、材料がどこに集まったかわかる？','Does this line show where the materials collected?')
  }
 }
 const bug=key==='hornet'
 const f=frames[key],i=bug?1:0
 const from=bug?0:2
 const position=f[from]+' → '+f[from+1]
 const span=(n:number)=>t((n+1)+'→'+(n+2)+'コマで'+(f[n+1]-f[n])+'目盛り',
  'frames '+(n+1)+'–'+(n+2)+': '+(f[n+1]-f[n])+' mark(s)')
 return {
  example:t('位置：','Position: ')+f.join(' → ')+t(' 目盛り。',' · ')+
   (bug?t('１、２コマ目の羽は上、下。','Wings in frames 1 and 2: up, down.'):
    t('３、４コマ目の尾はどちらもまっすぐ。','The tail is straight in frames 3 and 4.')),
  facts:{
   a:bug?t('１→２コマで羽は上→下。位置は ','Wings up to down in frames 1–2. Position: ')+position:
    t('３→４コマで尾はまっすぐ。位置は ','Tail straight in frames 3–4. Position: ')+position,
   b:span(i)+t('、',', ')+span(i+1)+t('進んだ。','.'),
   wish:bug?t('飛ぶ前にひと休みしたかった。','It wanted a rest before flying.'):t('早くえさを食べたかった。','It was eager to eat.')
  },
  ideas:{
   a:bug?t('羽の向きが変わっても、前に進むとは限らない。','Changing wing position may not mean moving forward.'):
    t('尾の形だけでは、止まったか判断できない。','Tail shape alone may not tell us if it stopped.'),
   b:bug?t('３→４のほうが２→３より速そうだ。','It seems faster from frame 3 to 4 than from 2 to 3.'):
    t('２→３のほうが１→２より速そうだ。','It seems faster from frame 2 to 3 than from 1 to 2.'),
   all:bug?t('羽を動かすと必ず同じ位置にとどまる。','Flapping always keeps it in place.'):
    t('尾がまっすぐな魚は必ず前に進む。','All fish move forward when their tails are straight.')
  },
  note:{
   wish:t('気持ちまで映っていたかな？','Can we see its feelings?'),
   all:t('ゲームの４コマだけで「必ず」と言える？','Can four simulated frames prove “always”?'),
   ab:t('２つの区間を比べる数字はそろっているかな？','Do you have the numbers for both intervals?'),
   ba:bug?t('進んだ数だけで、羽の向きまでわかる？','Can distance alone show wing position?'):t('進んだ数だけで、尾の形までわかる？','Can distance alone show tail shape?')
  }
 }
}
