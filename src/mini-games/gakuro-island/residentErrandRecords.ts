import {ISLAND_RESIDENT_WAVE_EIGHT,islandWaveEightReadSubject} from './islandResidentWaveEight';
import {ISLAND_RESIDENT_WAVE_SEVEN} from './islandResidentWaveSeven';
import {ISLAND_RESIDENT_WAVE_SIX} from './islandResidentWaveSix';
import {ISLAND_RESIDENT_WAVE_FIVE} from './islandResidentWaveFive';
import {ISLAND_RESIDENT_WAVE_FOUR} from './islandResidentWaveFour';
import type {ResidentLifeContext} from './residentLifeContext';
import {RESIDENT_LIKES} from './friendshipCatalog';
import {getResidentDailyErrand,RESIDENT_DAILY_ERRANDS} from './residentDailyErrandCatalog';

type Copy=readonly [ja:string,en:string,kana:string];
type ActivityItem='flower'|'wood'|'stone'|'shell';
interface Activity {
  kind:'request'|'event'; item:ActivityItem; quantity:1|2|3; coins:number;
  title:Copy; description:Copy;
  when:Partial<Pick<ResidentLifeContext,'season'|'weather'|'time'|'mood'>>;
}

// All activities use ordinary island pickups and the in-person handover; none
// assumes a facility has been unlocked or another resident has moved in.
const COMMUNITY_ACTIVITIES={
  blossomWelcome:{kind:'event',item:'flower',quantity:2,coins:36,when:{season:'spring',time:'morning'},
    title:['春の花かざり会','Spring flower gathering','はるの はなかざりかい'],
    description:['春のお祝いに、花を持ち寄って入口を飾ろう。','Bring flowers to decorate the entrance for spring.','はるの おいわいに、はなを もちよって いりぐちを かざろう。']},
  fireflyLanterns:{kind:'event',item:'wood',quantity:2,coins:34,when:{season:'summer',time:'evening',weather:'clear'},
    title:['夏のホタル散歩の支度','Firefly walk preparations','なつの ホタルさんぽの したく'],
    description:['夏の散歩に持っていく手提げ灯を作りたいな。木材を分けてくれる？','Let’s get lanterns ready for our summer walk. Can you spare some wood?','なつの さんぽに もっていく あかりを つくるよ。きざいを わけてくれる？']},
  autumnExhibit:{kind:'event',item:'stone',quantity:3,coins:38,when:{season:'autumn',time:'afternoon'},
    title:['秋の小石展の準備','Autumn pebble exhibit preparations','あきの こいしてんの じゅんび'],
    description:['秋の小石展に並べる石を集めているんだ。','I’m collecting stones for the autumn pebble exhibit.','あきの こいしてんに ならべる いしを あつめているよ。']},
  winterMobile:{kind:'event',item:'shell',quantity:2,coins:38,when:{season:'winter',time:'evening'},
    title:['冬の貝がら飾り会','Winter shell decorating','ふゆの かいがらかざりかい'],
    description:['冬の窓辺に、貝がらをつないだ飾りを下げたいな。','Help me make a string of shells for the winter window.','ふゆの まどべに、かいがらを つないだ かざりを さげたいな。']},
  rainyCraft:{kind:'event',item:'wood',quantity:2,coins:33,when:{weather:'rain'},
    title:['雨の日の木工会','Rainy-day woodcraft','あめの ひの もっこうかい'],
    description:['雨が止むまで木工をしよう。材料を集めているんだ。','Let’s do woodcraft until the rain passes. I’m gathering supplies.','あめが やむまで もっこうを しよう。ざいりょうを あつめているよ。']},
  snowMarker:{kind:'request',item:'wood',quantity:1,coins:24,when:{weather:'snow'},
    title:['雪道の目じるし','Snowy trail marker','ゆきみちの めじるし'],
    description:['積もった雪でも小道がわかるように、目じるしを作ろう。','Let’s make a trail marker so the path is visible in the snow.','ゆきが つもっても こみちが わかるように、めじるしを つくろう。']},
  morningBeach:{kind:'event',item:'shell',quantity:2,coins:35,when:{time:'morning',mood:'bright'},
    title:['朝の浜辺ひろい','Morning beach collection','あさの はまべひろい'],
    description:['朝の浜辺で流れ着いた貝がらを集めよう。模様を見比べたいな。','Collect washed-up shells on the beach. I want to compare their patterns.','あさの はまべで かいがらを ひろおう。もようを みくらべたいな。']},
  middayDelivery:{kind:'request',item:'flower',quantity:1,coins:25,when:{time:'afternoon',mood:'bright'},
    title:['お昼の花のお届け','Lunchtime flower delivery','おひるの はなのおとどけ'],
    description:['お昼の机に花を飾りたいな。一本届けてもらえる？','A flower would brighten the lunch table. Could you bring me one?','おひるの つくえに はなを かざりたいな。いっぽん とどけてくれる？']},
  cloudPebbles:{kind:'request',item:'stone',quantity:2,coins:30,when:{weather:'cloudy',mood:'curious'},
    title:['小石の模様くらべ','Comparing pebble patterns','こいしの もようくらべ'],
    description:['曇りの日は小石の模様がよく見えるよ。二つ見比べたいな。','Pebble patterns are easy to see under clouds. Bring me two to compare.','くもりの ひは こいしの もようが よく みえるよ。ふたつ くらべよう。']},
  quietShell:{kind:'request',item:'shell',quantity:1,coins:28,when:{mood:'quiet'},
    title:['静かな貝がら探し','A quiet shell search','しずかな かいがらさがし'],
    description:['今日はゆっくりしたい気分。浜辺の貝がらを一つ持ってきてくれる？','I’m taking it slow today. Could you bring me a shell from the shore?','きょうは ゆっくりしたいな。はまべの かいがらを ひとつ もってきて くれる？']},
  tiredWood:{kind:'request',item:'wood',quantity:1,coins:22,when:{mood:'tired'},
    title:['休憩ベンチの手直し','A bench repair','きゅうけい ベンチの てなおし'],
    description:['ひと休みできるベンチを直したいな。木材があと一つ必要なんだ。','I want to fix our resting bench. I need just one more piece of wood.','ひとやすみする ベンチを なおしたいな。きざいが あと ひとつ いるよ。']},
  moonlightStones:{kind:'event',item:'stone',quantity:2,coins:31,when:{time:'night',mood:'curious'},
    title:['月夜の小石観察会','Moonlit stone observation','つきよの こいし かんさつかい'],
    description:['今夜は月明かりで小石の色を見比べよう。石を二つ持ってきてね。','Let’s compare the colors of two stones in the moonlight tonight.','こんやは つきあかりで こいしの いろを くらべよう。いしを ふたつ もってきてね。']},
} as const satisfies Record<string,Activity>;

const PERSONAL_ACTIVITIES={
 lanternShadeTest:{kind:'event',item:'wood',quantity:2,coins:34,when:{time:'evening'},
  title:['灯りのかさ比べ','Lantern shade comparison','あかりの かさくらべ'],
  description:['木材を二つ持ってきて。灯りにかさを付けて、道がどう見えるか比べよう。','Bring two pieces of wood. We can try a shade and compare how the path looks.','もくざいを ふたつ もって きて。あかりに かさを つけて、みちが どう みえるか くらべよう。']},
 pierKnotPractice:{kind:'event',item:'shell',quantity:2,coins:37,when:{time:'morning',mood:'curious'},
  title:['桟橋の結び目教室','Pier knot class','さんばしの むすびめきょうしつ'],
  description:['貝がらを二つ持ってきて。ひもの両端の目印にして、結ぶ練習をしよう。','Bring two shells to mark both ends of the rope, then we’ll practice tying it.','かいがらを ふたつ もって きて。ひもの りょうはしの めじるしに して、むすぶ れんしゅうを しよう。']},
 cloudPageWeights:{kind:'request',item:'stone',quantity:2,coins:30,when:{weather:'cloudy'},
  title:['雲の記録帳のおもり','Weights for the cloud journal','くもの きろくちょうの おもり'],
  description:['雲を写すときに紙が飛ばないよう、石を二つ借りられる？','Could I have two stones to hold the paper down while I draw the clouds?','くもを うつす ときに かみが とばない よう、いしを ふたつ かりられる？']},
 seedTrayMarkers:{kind:'event',item:'wood',quantity:2,coins:35,when:{season:'spring',time:'afternoon'},
  title:['春の鉢の名札作り','Spring pot-label workshop','はるの はちの なふだづくり'],
  description:['木材を二つ使って、春に育てる花の名前を名札にしよう。','With two pieces of wood we can make labels for the flowers we’ll grow in spring.','もくざいを ふたつ つかって、はるに そだてる はなの なまえを なふだに しよう。']},
 winterDateCards:{kind:'request',item:'shell',quantity:1,coins:27,when:{season:'winter',mood:'quiet'},
  title:['冬の日にち札のおさえ','Paperweight for winter cards','ふゆの ひにちふだの おさえ'],
  description:['冬の日にち札を机に並べたいな。風で飛ばないよう、貝がらを一つくれる？','I’d like to set out the winter date cards. Can you bring a shell to keep them from blowing away?','ふゆの ひにちふだを つくえに ならべたいな。かぜで とばない よう、かいがらを ひとつ くれる？']},
 rainTrackRubbings:{kind:'event',item:'stone',quantity:2,coins:33,when:{weather:'rain',time:'afternoon'},
  title:['雨の小道のこすり絵','Rainy trail rubbings','あめの こみちの こすりえ'],
  description:['石を二つ持ち寄ろう。机でこすり絵にして、雨の日の模様を集めよう。','Bring two stones. We’ll make rubbings at the table to record patterns from the rainy day.','いしを ふたつ もちよろう。つくえで こすりえに して、あめの ひの もようを あつめよう。']},
 shadeSwatchDay:{kind:'request',item:'flower',quantity:2,coins:33,when:{weather:'cloudy'},
  title:['くもりの日の色見本','Cloudy-day color swatches','くもりの ひの いろみほん'],
  description:['花を二つ持ってきて。雲の下で布と花の色を比べたいな。','Bring two flowers to compare their colors with fabric under the clouds.','はなを ふたつ もって きて。くもの したで ぬのと はなの いろを くらべたいな。']},
 rainPebbleSketch:{kind:'event',item:'stone',quantity:2,coins:32,when:{weather:'rain',time:'afternoon'},
  title:['雨つぶと小石の写生会','Rain and pebble sketching','あまつぶと こいしの しゃせいかい'],
  description:['石を二つ持ってきて。乾いたときと雨に濡れたときの色を描こう。','Bring two stones and draw their colors when dry and wet.','いしを ふたつ もって きて。かわいた ときと あめに ぬれた ときの いろを かこう。']},
 summerShellSort:{kind:'event',item:'shell',quantity:2,coins:36,when:{season:'summer',time:'morning'},
  title:['夏の浜の貝がらくらべ','Summer shore shell sorting','なつの はまの かいがらくらべ'],
  description:['貝がらを二つ持ってきて。夏の朝に小さい順に並べてみよう。','Bring two shells to arrange from smallest to largest this summer morning.','かいがらを ふたつ もって きて。なつの あさに ちいさい じゅんに ならべて みよう。']},
 winterWindbreakCheck:{kind:'request',item:'wood',quantity:2,coins:34,when:{season:'winter',mood:'tired'},
  title:['冬の風よけの手直し','Winter windbreak repair','ふゆの かぜよけの てなおし'],
  description:['ちょっと休んでいきたい。木材二つで風よけのすき間をふさげるぞ。','I’d like to rest here. Two pieces of wood could close the gap in the windbreak.','ちょっと やすんで いきたい。もくざい ふたつで かぜよけの すきまを ふさげるぞ。']},
 springRibbonPalette:{kind:'event',item:'flower',quantity:2,coins:35,when:{season:'spring',time:'evening'},
  title:['春のリボンの色合わせ','Spring ribbon colors','はるの リボンの いろあわせ'],
  description:['花を二つ持ってきて。夕方の光でリボンと並べてみよう。','Bring two flowers to lay beside the ribbons in evening light.','はなを ふたつ もって きて。ゆうがたの ひかりで リボンと ならべて みよう。']},
 afternoonTrailMarks:{kind:'request',item:'stone',quantity:1,coins:24,when:{time:'afternoon',mood:'curious'},
  title:['砂の水路のしるし','Marks for sand channels','すなの すいろの しるし'],
  description:['水が砂に残した跡を見たいな。小石を一つ、目印に借りてもいい？','I want to study the marks water left in sand. Can I borrow a pebble as a marker?','みずが すなに のこした あとを みたいな。こいしを ひとつ、めじるしに かりても いい？']},
 quietSignBraces:{kind:'request',item:'wood',quantity:1,coins:24,when:{mood:'quiet'},
  title:['静かな時間の道しるべ作り','Quiet-time sign repairs','しずかな じかんの みちしるべづくり'],
  description:['今日は静かに札を直そう。脚の支えに木材が一ついるんだ。','Let’s fix the sign quietly today. I need one piece of wood for a brace.','きょうは しずかに ふだを なおそう。あしの ささえに もくざいが ひとつ いるんだ。']},
 eveningCloudCards:{kind:'event',item:'shell',quantity:2,coins:34,when:{time:'evening',weather:'cloudy'},
  title:['夕方の雲の写生会','Evening cloud sketches','ゆうがたの くもの しゃせいかい'],
  description:['貝がら二つをおもりにして、雲の絵を描こう。','Let’s draw the clouds and use two shells as paperweights.','かいがら ふたつを おもりに して、くもの えを かこう。']},
 springReflection:{"kind":"event","item":"shell","quantity":2,"coins":35,"when":{"season":"spring","time":"morning"},"title":["春の水面の色くらべ","Spring reflection colors","はるの すいめんの いろくらべ"],"description":["貝がらを二つ、水の色と並べて見てみよう。","Bring two shells to compare with the colors on the water.","かいがらを ふたつ、みずの いろと ならべて みてみよう。"]},
 fallLeafPress:{"kind":"request","item":"wood","quantity":2,"coins":33,"when":{"season":"autumn","mood":"quiet"},"title":["秋の葉のしおり","Autumn leaf bookmarks","あきの はの しおり"],"description":["木材を二つ貸してくれる？葉をはさんで乾かしたい。","Can I borrow two pieces of wood? I want to press and dry some leaves.","もくざいを ふたつ かして くれる？ はを はさんで かわかしたい。"]},
 wetStonePatterns:{"kind":"event","item":"stone","quantity":2,"coins":35,"when":{"weather":"rain","time":"afternoon"},"title":["雨の日の石の模様","Wet-stone pattern study","あめの ひの いしの もよう"],"description":["石を二つ集めて、雨で模様がどう変わるか見よう。","Bring two stones and see how the rain brings out their patterns.","いしを ふたつ あつめて、あめで もようが どう かわるか みよう。"]},
 tideMarkStones:{"kind":"request","item":"stone","quantity":1,"coins":25,"when":{"season":"summer","time":"afternoon"},"title":["夏の潮の目印","A summer tide marker","なつの しおの めじるし"],"description":["水が一番近づいた場所に、小石を置いておきたいな。","I’d like to mark how far the water came with a pebble.","みずが いちばん ちかづいた ばしょに、こいしを おいて おきたいな。"]},
 brightKnotPractice:{"kind":"event","item":"wood","quantity":2,"coins":32,"when":{"mood":"bright","time":"afternoon"},"title":["木の棒で結び方教室","Knots on wooden sticks","きの ぼうで むすびかた きょうしつ"],"description":["木の棒を二本並べて、どちらの結び目がほどきやすいか試そう。","Bring two sticks so we can compare which knot is easier to untie.","きの ぼうを にほん ならべて、どちらの むすびめが ほどきやすいか ためそう。"]},
 winterSunSpot:{"kind":"request","item":"flower","quantity":1,"coins":25,"when":{"season":"winter","mood":"tired"},"title":["冬の日なたの目印","A winter sun-spot marker","ふゆの ひなたの めじるし"],"description":["あとで戻れるように、花を一つ目印にしたいな。","Can I use a flower as a marker so I can find this spot later?","あとで もどれる ように、はなを ひとつ めじるしに したいな。"]},
 cloudySandMolds:{"kind":"event","item":"shell","quantity":2,"coins":35,"when":{"weather":"cloudy","mood":"curious"},"title":["くもりの日の砂型作り","Cloudy-day sand molds","くもりの ひの すながたづくり"],"description":["貝がらを二つ使って、砂にどんな形が残るか試そう。","Bring two shells and see what shapes they leave in the sand.","かいがらを ふたつ つかって、すなに どんな かたちが のこるか ためそう。"]},
 eveningShadowMap:{"kind":"event","item":"wood","quantity":2,"coins":36,"when":{"time":"evening","weather":"clear"},"title":["夕方の影地図","Evening shadow map","ゆうがたの かげちず"],"description":["木材を二つ立てて、影の向きと長さを絵にしてみよう。","Bring two pieces of wood to stand up so we can draw the direction and length of their shadows.","もくざいを ふたつ たてて、かげの むきと ながさを えに して みよう。"]},
 springPierGlints:{"kind":"event","item":"shell","quantity":2,"coins":35,"when":{"season":"spring","time":"morning"},"title":["春の水辺の光の観察","Spring light by the water","はるの みずべの ひかりの かんさつ"],"description":["貝がら二つを端に置いて、その間の光の動きを見よう。","Bring two shells to set down as markers and watch the light between them.","かいがら ふたつを はしに おいて、その あいだの ひかりの うごきを みよう。"]},
 winterWindRibbon:{"kind":"request","item":"wood","quantity":2,"coins":34,"when":{"season":"winter","mood":"quiet"},"title":["冬の風向きしらべ","Winter wind direction","ふゆの かざむき しらべ"],"description":["木材を二つ使い、ひもが揺れる高さを変えてみよう。","Bring two pieces of wood so we can try a wind ribbon at two heights.","もくざいを ふたつ つかい、ひもが ゆれる たかさを かえて みよう。"]},
 leafScaleRubbings:{"kind":"event","item":"flower","quantity":2,"coins":34,"when":{"season":"autumn","time":"afternoon"},"title":["秋の葉っぱの重ね模様","Autumn leaf patterns","あきの はっぱの かさねもよう"],"description":["花を二つ並べて、葉も組み合わせて模様にしてみよう。","Bring two flowers and try creating a pattern with leaves among them.","はなを ふたつ ならべて、はも くみあわせて もように して みよう。"]},
 longShortSteps:{"kind":"request","item":"stone","quantity":2,"coins":31,"when":{"weather":"clear","mood":"curious"},"title":["大きな一歩と小さな一歩","Long and short steps","おおきな いっぽと ちいさな いっぽ"],"description":["石を二つ借りて、二種類の歩幅の端に置いてみたい。","Can I borrow two stones to mark the ends of two step lengths?","いしを ふたつ かりて、ふたしゅるいの ほはばの はしに おいて みたい。"]},
 tinyContainerShadows:{"kind":"event","item":"shell","quantity":1,"coins":26,"when":{"time":"evening","weather":"cloudy"},"title":["小さな入れ物の影","Tiny container shadows","ちいさな いれものの かげ"],"description":["貝がらを一つ持ってきて。器の中と外で影を比べよう。","Bring a shell and compare its shadow inside and outside a bowl.","かいがらを ひとつ もって きて。うつわの なかと そとで かげを くらべよう。"]},
 rainWoodSound:{"kind":"event","item":"wood","quantity":2,"coins":33,"when":{"weather":"rain","time":"afternoon"},"title":["雨の日の木箱の音くらべ","Wooden box sounds in the rain","あめの ひの きばこの おとくらべ"],"description":["木材二つを屋根の下へ運んで、雨音にまざる音を比べよう。","Bring two pieces of wood under the roof and compare their sounds against the rain.","もくざい ふたつを やねの したへ はこんで、あまおとに まざる おとを くらべよう。"]},
 summerCoolBreeze:{"kind":"request","item":"flower","quantity":1,"coins":25,"when":{"season":"summer","mood":"tired"},"title":["涼しい場所の花の目印","Flower marker for a cool spot","すずしい ばしょの はなの めじるし"],"description":["ひと休みできるところを見つけたよ。花を一つ目印にしよう。","I found a cool spot to rest. Bring a flower to mark it.","ひとやすみ できる ところを みつけたよ。はなを ひとつ めじるしに しよう。"]},
 waterRingSketch:{"kind":"event","item":"stone","quantity":2,"coins":36,"when":{"time":"afternoon","weather":"cloudy"},"title":["二つの水の輪の写生","Sketching two ripples","ふたつの みずの わの しゃせい"],"description":["石を二つ並べて、水の輪を描く紙のおもりにしよう。","Bring two stones to hold down the paper while we sketch the ripples.","いしを ふたつ ならべて、みずの わを かく かみの おもりに しよう。"]},
 morningPierWind:{kind:"event",item:"shell",quantity:2,coins:36,when:{time:"morning",weather:"clear"},title:["桟橋の風と波の観察","Pier wind and wave watch","さんばしの かぜと なみの かんさつ"],description:["貝がらを二つ置いて、風と波の向きを別々に見よう。","Bring two shells as markers and watch the direction of wind and waves separately.","かいがらを ふたつ おいて、かぜと なみの むきを べつべつに みよう。"]},
 springLowLeaves:{kind:"request",item:"flower",quantity:2,coins:34,when:{season:"spring",mood:"bright"},title:["春の低い枝の観察","Looking for spring leaves","はるの ひくい えだの かんさつ"],description:["花を二つ目印にして、低い枝の若葉を観察したいな。","Bring two flowers to mark the low branches so we can observe their new leaves.","はなを ふたつ めじるしに して、ひくい えだの わかばを かんさつ したいな。"]},
 flagContrast:{kind:"event",item:"wood",quantity:2,coins:35,when:{weather:"cloudy",time:"afternoon"},title:["旗の模様を見くらべよう","Comparing flag patterns","はたの もようを みくらべよう"],description:["木材を二つ立てて、どちらの旗が遠くから見えるか比べよう。","Bring two pieces of wood to set up both flags and test which one you can see farther away.","もくざいを ふたつ たてて、どちらの はたが とおくから みえるか くらべよう。"]},
 snowTrackBeats:{kind:"request",item:"stone",quantity:1,coins:25,when:{weather:"snow",mood:"quiet"},title:["雪の足音のリズム","The rhythm of snow steps","ゆきの あしおとの りずむ"],description:["石を一つ借りていい？そこから先はゆっくり歩いて、音を聞きたい。","Can I borrow a stone as a marker? I want to listen while walking slowly from there.","いしを ひとつ かりて いい？そこから さきは ゆっくり あるいて、おとを ききたい。"]},
 autumnLeafFaces:{kind:"event",item:"flower",quantity:2,coins:33,when:{season:"autumn",time:"evening"},title:["秋の葉の表と裏","Both sides of autumn leaves","あきの はの おもてと うら"],description:["花を二つ添えて、夕方の光で色を見比べよう。","Bring two flowers to compare their colors with the leaves in evening light.","はなを ふたつ そえて、ゆうがたの ひかりで いろを みくらべよう。"]},
 stepSpacingDay:{kind:"event",item:"stone",quantity:2,coins:35,when:{weather:"clear",mood:"curious"},title:["一歩の間隔くらべ","A stride-spacing comparison","いっぽの かんかくくらべ"],description:["石を二つ置いて、わたしの一歩と島の道幅を比べてみよう。","Bring two stones to compare the length of my step with the width of the path.","いしを ふたつ おいて、わたしの いっぽと しまの みちはばを くらべて みよう。"]},
 rainCrateRest:{kind:"request",item:"wood",quantity:2,coins:34,when:{weather:"rain",mood:"tired"},title:["雨の日の箱の積み直し","Restacking crates on a rainy day","あめの ひの はこの つみなおし"],description:["木材二つで下をそろえよう。これなら箱がかたむきにくい。","Bring two pieces of wood to level the base so the boxes won’t tip as easily.","もくざい ふたつで したを そろえよう。これなら はこが かたむきにくい。"]},
 summerFruitColors:{kind:"event",item:"flower",quantity:2,coins:36,when:{season:"summer",time:"morning"},title:["夏の果物の色くらべ","Summer fruit colors","なつの くだものの いろくらべ"],description:["花を二つ持ってきて。果物と花を並べて、同じ色を探そう。","Bring two flowers so we can look for color matches with the fruit.","はなを ふたつ もって きて。くだものと はなを ならべて、おなじ いろを さがそう。"]},
} as const satisfies Record<(typeof ISLAND_RESIDENT_WAVE_FOUR|typeof ISLAND_RESIDENT_WAVE_FIVE|typeof ISLAND_RESIDENT_WAVE_SIX|typeof ISLAND_RESIDENT_WAVE_SEVEN|typeof ISLAND_RESIDENT_WAVE_EIGHT)[number]['activity'],Activity>;
const ACTIVITIES={...COMMUNITY_ACTIVITIES,...PERSONAL_ACTIVITIES,...RESIDENT_DAILY_ERRANDS};
export type ResidentActivityId=keyof typeof ACTIVITIES;
type PersonalActivityId=keyof typeof PERSONAL_ACTIVITIES;
export function residentActivityVoiceLine(residentId:string,activity:ResidentActivityId){
 const fresh=getResidentDailyErrand(activity);
 if(fresh&&Object.hasOwn(RESIDENT_LIKES,residentId)){
  const [ja,english,kana]=fresh.description;
  return {ja,kana,english,reading:fresh.reading??kana.replace(/を/g,'お')};
 }
 const authored=[...ISLAND_RESIDENT_WAVE_FOUR,...ISLAND_RESIDENT_WAVE_FIVE,...ISLAND_RESIDENT_WAVE_SIX,...ISLAND_RESIDENT_WAVE_SEVEN,...ISLAND_RESIDENT_WAVE_EIGHT].find(r=>r.id===residentId);
 if(!authored||authored.activity!==activity)return;
 const [ja,english,kana]=PERSONAL_ACTIVITIES[authored.activity].description;
 const spoken=kana.replace(/を/g,'お');
 return {ja,kana,english,reading:ISLAND_RESIDENT_WAVE_EIGHT.some(npc=>npc.id===residentId)?islandWaveEightReadSubject(spoken):spoken};
}
export interface ResidentErrandRecord {day:number;completed:boolean;activity?:ResidentActivityId}
export function parseResidentErrandRecord(day:number,entry:{completed:boolean;activity?:unknown}):ResidentErrandRecord {
  const activity=entry.activity;
  return {day,completed:entry.completed,...(typeof activity==='string'&&Object.hasOwn(ACTIVITIES,activity)?{activity:activity as ResidentActivityId}:{})};
}
export const getResidentActivity=(id:ResidentActivityId):Activity=>ACTIVITIES[id];
export function selectResidentActivity(context:ResidentLifeContext,residentHash:number,personal?:PersonalActivityId):ResidentActivityId|undefined {
  // Some old personal favorites stay in rotation; other offers depend on the
  // encounter. A player can ignore any offer without affecting friendship.
  const jitter=(context.day+residentHash)%5;
  if(jitter===0)return;
  const fits=(a:Activity)=>(Object.keys(a.when) as (keyof Activity['when'])[]).every(key=>a.when[key]===context[key]);
  if(personal&&fits(PERSONAL_ACTIVITIES[personal]))return personal;
  // Accepted requests keep their original activity ID when conditions change.
  if(jitter>=3){
   const fresh=(Object.entries(RESIDENT_DAILY_ERRANDS) as [ResidentActivityId,Activity][]).filter(([,a])=>fits(a));
   if(fresh.length)return fresh[(Math.floor((context.day+residentHash)/5))%fresh.length][0];
  }
  const matches=(Object.entries(COMMUNITY_ACTIVITIES) as [ResidentActivityId,Activity][]).filter(([,a])=>fits(a));
  if(!matches.length)return;
  const specificity=Math.max(...matches.map(([,a])=>Object.keys(a.when).length));
  const pool=matches.filter(([,a])=>Object.keys(a.when).length===specificity);
  return pool[(context.day+residentHash)%pool.length][0];
}
