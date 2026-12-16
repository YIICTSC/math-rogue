import type {LodgeRoomTheme} from './islandLodgeThemes';

type Labels=readonly [string,string,string];
export const LODGE_GUEST_IDS=['haru','komore','minamo'] as const;
export type LodgeGuestId=(typeof LODGE_GUEST_IDS)[number];
export const DEFAULT_LODGE_GUEST:LodgeGuestId='haru';
export function isLodgeGuestId(value:unknown):value is LodgeGuestId{
 return LODGE_GUEST_IDS.some(id=>id===value);
}

/** The first arrival is always Haru. The natural seed fixes the rotation of
 * the other two; the island day, never a random draw or the saved visit, advances it. */
export function dailyLodgeGuest(seed:string,day:number):LodgeGuestId{
 let bit=0;
 for(let i=0;i<seed.length;i++)bit=(Math.imul(bit,31)+seed.charCodeAt(i))|0;
 const slot=((day-1)%3+3)%3;
 return slot===0?'haru':(slot===1)===(bit%2===0)?'komore':'minamo';
}

export const LODGE_GUESTS={
 haru:{
  name:['ハル','Haru','ハル'],preference:'lamplight',
  clue:['波の音を聞きながら、あたたかい明かりの下で本を読みたいな。','I’d love a warm light to read by while listening to the waves.','なみの おとを ききながら、あたたかい あかりの したで ほんを よみたいな。'],
  preferred:['今夜は波の音を聞きながら、ランプのそばで本を読むね。ありがとう！','Tonight I’ll read by the lamp and listen to the waves. Thank you!','こんやは なみの おとを ききながら、ランプの そばで ほんを よむね。ありがとう！'],
  alternative:['葉っぱのそばで、森の夢が見られそう。ありがとう！','By those leaves, I might dream of the forest. Thank you!','はっぱの そばで、もりの ゆめが みられそう。ありがとう！'],
 },
 komore:{
  name:['コモレ','Komore','コモレ'],preference:'woodland',
  clue:['森を歩いてきたんだ。緑に囲まれた部屋で、ひと息つけるとうれしいな。','I’ve been walking through the forest. Somewhere leafy to rest would be lovely.','もりを あるいてきたよ。みどりに かこまれた へやで、ひとやすみ できたら うれしいな。'],
  preferred:['緑の敷物が木陰みたい。森の続きを歩いている気分だよ。','The green rug feels like a patch of shade. It’s like the forest came with me.','みどりの しきものが こかげみたい。もりが ついてきた みたいだよ。'],
  alternative:['やわらかい明かりが落ち着くね。今日見つけた葉っぱを旅ノートに描こう。','That soft light is lovely. I’ll sketch the leaves I found today in my notebook.','やわらかい あかりが おちつくね。きょう みつけた はっぱを ノートに かこう。'],
 },
 minamo:{
  name:['ミナモ','Minamo','ミナモ'],preference:'lamplight',
  clue:['海の絵はがきを持ってきたよ。小さなランプのそばで、おたよりを書きたいな。','I brought a seaside postcard. A small lamp would be just right for writing it.','うみの えはがきを もってきたよ。ちいさな ランプの そばで おたよりを かきたいな。'],
  preferred:['この明かりなら、波の絵も文字もよく見えるね。ここで書くよ。','In this light I can see the waves on the card and every word I write. I’ll write it here.','この あかりなら、なみの えも もじも よく みえるね。ここで かくよ。'],
  alternative:['葉っぱと海の青って似合うね。明日の絵はがきは、この部屋の絵にしよう。','The leaves go so well with the blue of the sea. This room can be tomorrow’s postcard.','はっぱと うみの あおって にあうね。あしたの えはがきは、この へやの えに しよう。'],
 },
} as const satisfies Record<LodgeGuestId,{name:Labels;preference:LodgeRoomTheme;clue:Labels;preferred:Labels;alternative:Labels}>;
