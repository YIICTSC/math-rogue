import type {CropId} from './farmCatalog';

export const PLANT_OBSERVATION:Readonly<Record<CropId,readonly [string,string,string]>>={
 tomato:['横から見ると、実と茎のつなぎ目に星形のへたが見えます。','From the side, look for the star-shaped calyx where each fruit joins its stem.','よこから みて、みと くきの あいだに ほしの かたちの へたを さがそう。'],
 carrot:['横から、先に向かって細くなるオレンジ色の根と、その上の細かい葉を見比べよう。','From the side, compare the tapering orange root with the finely divided leaves above it.','よこから、さきが ほそい オレンジいろの ねと、うえの はを みくらべよう。'],
 tomisatoWatermelon:['上から、丸い実のしま模様と、地面に沿ってのびるつるを見つけよう。','From above, find the striped fruit and the vine trailing along the ground.','うえから、まるい みの しまもようと、じめんを はう つるを さがそう。'],
 potato:['横から、地面の下で茎の先についたイモを見つけよう。黒っぽいくぼみは芽が出るところです。','From the side, find the tubers attached to underground stems. The dark eyes are where shoots grow.','よこから、つちの したの くきの さきに ある いもを みよう。くろい くぼみから めが でるよ。'],
 pumpkin:['上から見ると、へたを中心に実のみぞが放射状に並んでいます。','From above, notice how the grooves of the fruit spread out from the stem.','うえから、へたを まんなかにして、みぞが ひろがる ようすを みよう。'],
 sweetCorn:['横から、粒が並んだ実と、それを包む細長い葉を見つけよう。','From the side, find the rows of kernels and the long husks that wrap around them.','よこから、つぶが ならぶ みと、それを つつむ ほそながい はを さがそう。'],
 cabbage:['上から、外側に広がる葉と、中心で重なり合う葉を見比べよう。','From above, compare the spreading outer leaves with the leaves layered tightly in the center.','うえから、そとに ひろがる はと、まんなかで かさなる はを みくらべよう。'],
 strawberry:['ななめ前から、表面につぶつぶがある赤い実と、3枚一組の葉を見つけよう。','From the front angle, find the red dotted fruit and the groups of three leaflets.','ななめ まえから、つぶつぶの ある あかい みと、3まい ひとくみの はを さがそう。'],
 eggplant:['横から、紫色の実がへたの下にぶら下がる形を見よう。','From the side, see how each purple fruit hangs below its calyx.','よこから、むらさきの みが へたの したに ぶらさがる かたちを みよう。'],
};

type Text=readonly [string,string,string];
type PlantCard={question:Text;choices:readonly [Text,Text,Text];correct:0|1|2;detail:Text};

const plantQuestions={
 tomato:{
  question:['トマトの実は、どんな形のへたで茎とつながっている？','What shape is the calyx where the tomato joins its stem?','トマトの みは、どんな かたちの へたで くきと つながっている？'],
  choices:[['丸い輪','A round ring','まるい わ'],['星の形','A star shape','ほしの かたち'],['細長い一本の帯','One long ribbon','ほそながい ひとつの おび']],correct:1,
 },
 carrot:{
  question:['オレンジ色で、下に向かって細くなっている部分は？','What is the orange part that tapers downward?','オレンジいろで、したに むかって ほそくなる ところは？'],
  choices:[['根','The root','ね'],['葉','A leaf','は'],['花','A flower','はな']],correct:0,
 },
 tomisatoWatermelon:{
  question:['上から見ると、実のそばで地面に沿ってのびているのは？','From above, what trails along the ground beside the fruit?','うえから みると、みの そばで じめんに そって のびているのは？'],
  choices:[['太い幹','A thick trunk','ふとい みき'],['根の束','A bundle of roots','ねの たば'],['つる','A vine','つる']],correct:2,
 },
 potato:{
  question:['ジャガイモのイモは、この標本のどこについている？','Where are the potato tubers attached on this model?','ジャガイモの いもは、この ひょうほんの どこに ついている？'],
  choices:[['花びらの先','At the tips of petals','はなびらの さき'],['地面の下の茎','On underground stems','つちの したの くき'],['一番上の葉の上','On top of the highest leaves','いちばん うえの はの うえ']],correct:1,
 },
 pumpkin:{
  question:['カボチャの実のみぞは、上から見るとどう並んでいる？','From above, how are the pumpkin’s grooves arranged?','カボチャの みの みぞは、うえから みると どう ならんでいる？'],
  choices:[['へたから外へ広がる','They spread out from the stem','へたから そとへ ひろがる'],['すべて平行に並ぶ','They run parallel','みんな おなじ むきに ならぶ'],['へたを囲む輪になる','They form rings around the stem','へたの まわりを わで かこむ']],correct:0,
 },
 sweetCorn:{
  question:['トウモロコシの実の黄色い粒は、どうついている？','How are the yellow kernels attached to the corn cob?','トウモロコシの みの きいろい つぶは、どう ついている？'],
  choices:[['実の先に一つだけ','Only one at the tip','みの さきに ひとつだけ'],['長いひもに間をあけて','Spaced on a long string','ながい ひもに まを あけて'],['何列も並んで','In many rows','なんれつも ならんで']],correct:2,
 },
 cabbage:{
  question:['外側の葉に比べて、キャベツの中心の葉はどうなっている？','Compared with the outer leaves, what are the leaves in the center like?','そとの はと くらべて、キャベツの まんなかの はは どう なっている？'],
  choices:[['中心に葉はない','There are no leaves in the center','まんなかに はは ない'],['何枚も重なっている','Many leaves overlap','なんまいも かさなっている'],['下にまっすぐ垂れている','They hang straight down','したへ まっすぐ たれている']],correct:1,
 },
 strawberry:{
  question:['イチゴの葉は、小さな葉が何枚でひと組？','How many leaflets make up one strawberry leaf on the model?','イチゴの はは、ちいさな はが なんまいで ひとくみ？'],
  choices:[['3枚','Three','3まい'],['1枚','One','1まい'],['5枚','Five','5まい']],correct:0,
 },
 eggplant:{
  question:['ナスの紫色の実は、どちらを向いてついている？','Which way do the purple eggplant fruits grow on the model?','ナスの むらさきの みは、どちらを むいて ついている？'],
  choices:[['先が上を向く','The tip points upward','さきが うえを むく'],['実が茎を囲んで横に並ぶ','The fruits line up sideways around the stem','みが くきの まわりに よこに ならぶ'],['へたの下にぶら下がる','They hang below the calyx','へたの したに ぶらさがる']],correct:2,
 },
} as const satisfies Readonly<Record<CropId,Omit<PlantCard,'detail'>>>;

export function plantObservationCard(id:CropId):PlantCard{
 return {...plantQuestions[id],detail:PLANT_OBSERVATION[id]};
}
