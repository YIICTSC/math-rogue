import type {Wave15FishId} from './fishCatalog';
type Text=readonly [string,string,string];
export const FISH_WAVE15_OBSERVATIONS={
 islandWhiteSturgeon:[
  ['背中と左右に、うろこのかわりに硬い板が並びます。','Rows of hard scutes line the back and sides.','せなかと よこに かたい いたが ならぶよ。'],
  ['口先の下にあるひげを使って水底を探ります。','The barbels under the snout sense food on the bottom.','くちさきの したの ひげで えさを さがすよ。']],
 islandRainbowDarter:[
  ['大きく開く二つの背びれと、体の細かな色帯が目印です。','Two broad dorsal fins and narrow body bands help identify it.','ふたつの せびれと、ほそい いろの おびが めじるし。'],
  ['流れの中で石の間にとどまり、短い距離をすばやく動きます。','It holds among stones in current and moves in short bursts.','ながれの ある いしの あいだで、みじかく すばやく うごくよ。']],
 islandHillstreamLoach:[
  ['平たい体と左右に広がったひれで岩に張りつきます。','Its flat body and broad paired fins cling to rocks.','ひらたい からだと ひれで いわに はりつくよ。'],
  ['流れの速い場所でも水底からはなれにくい形です。','Its shape helps it stay close to the bottom in fast water.','はやい ながれでも、みずの そこに いられる かたちだよ。']],
 islandHighFinSucker:[
  ['若い時は帆のような高い背びれと太い帯が目立ちます。','Young fish have a sail-like dorsal fin and bold bands.','こどもの ときは、たかい せびれと ふとい おびが めだつよ。'],
  ['英語で shark と呼ばれることもありますが、淡水魚でサメではありません。','It is sometimes called a shark but is a freshwater sucker, not a shark.','サメと よばれる ことも あるけれど、サメでは ないよ。']],
 islandReefTriggerfish:[
  ['背の前方のとげを立て、岩のすき間で身を守ります。','It raises the first dorsal spine to wedge safely into crevices.','せなかの とげを たてて、いわの すきまで みを まもるよ。'],
  ['目の周りに走る線と、角のような口先を見つけてみよう。','Look for the angular snout and markings around the eye.','めの まわりの せんと、とがった くちさきを みつけよう。']],
 islandOrbicularBatfish:[
  ['背びれと尻びれが上下に長く、横から見ると背が高く見えます。','Tall dorsal and anal fins give it a high profile.','うえと したの ひれが ながく、よこから みると せが たかいよ。'],
  ['成長で輪郭が変わり、若魚は葉のように見えます。','Its outline changes with growth, and juveniles can resemble leaves.','おおきくなると かたちが かわり、こどもは はっぱに にているよ。']],
 islandJapaneseRockfish:[
  ['大きな目と、とげのある背びれが目立ちます。','Large eyes and a spiny dorsal fin stand out.','おおきな めと、とげの ある せびれが めだつよ。'],
  ['岩や海藻の周りに隠れることがあります。','It often shelters near rocks or seaweed.','いわや かいそうの まわりに かくれる ことも あるよ。']],
 islandStripedGrunt:[
  ['若魚には横向きのしまがはっきり出ます。','Young fish have clear horizontal stripes.','こどもの ときは、よこじまが はっきり みえるよ。'],
  ['群れで泳ぎ、成長するとしまが薄くなることがあります。','It schools, and the stripes can fade as it grows.','なかまと およぎ、おおきくなると しまが うすく なることが あるよ。']],
} as const satisfies Record<Wave15FishId,readonly [Text,Text]>;
