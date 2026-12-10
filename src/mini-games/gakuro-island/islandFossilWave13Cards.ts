import type {FossilWaveThirteenId} from './fossilCatalog';
type Label=readonly [string,string,string];
export const FOSSIL_WAVE13_OBSERVATIONS={
 'fossil-acanthodian-spine':[
  ['細く曲がった形と、先まで続く縦筋','A tapering curved spine with lengthwise ridges','ほそく まがった かたちと、さきまで つづく たての すじ'],
  ['古い魚のひれを支えた硬いトゲです。歯ではありません。太い根元から細い先まで筋をたどろう。','This hard spine supported an ancient fish’s fin. It is not a tooth. Follow the ridges from the broad base to the narrow point.','むかしの さかなの ひれを ささえた トゲだよ。はでは ないよ。ふとい ほうから ほそい さきまで すじを たどろう。']],
 'fossil-conulariid':[
  ['四つの面がある細長い形と横向きの筋','A long, four-sided form with crosswise ribs','4つの めんが ある ほそながい かたちと よこの すじ'],
  ['コヌラリア類の体を覆った硬い部分です。口の広い側をのぞき、四つの面を横切る筋を探そう。','This was the hard case of a conulariid. Look into the wider opening, then find the ribs crossing its four faces.','コヌラリアの からだを おおった かたい ぶぶんだよ。ひろい ほうから、4つの めんを よこぎる すじを みよう。']],
 'fossil-shell-drill-hole':[
  ['貝殻を貫く丸い穴と、外側の広いふち','A round hole through the shell, wider at its outer edge','かいがらを とおりぬける まるい あなと、そとがわの ひろい ふち'],
  ['貝を食べる別の巻き貝などが残す穴に似た生痕化石です。外側の縁と内側の穴の幅を見比べよう。','This models a trace resembling holes left by shell-drilling predators. Compare the broad outside rim with the narrower opening below.','べつの かいなどが あけた あとに にているよ。そとがわの ふちと、なかの あなの ひろさを くらべよう。']],
 'fossil-bisaccate-pollen':[
  ['丸い粒の両側に、二つのふくらみ','Two bulging sacs on either side of a rounded grain','まるい つぶの りょうがわに、ふたつの ふくらみ'],
  ['針葉樹の花粉の化石を拡大した模型です。中央の粒とは別に、左右に一つずつある空気の袋を探そう。','This enlarges fossil conifer pollen. Find the central body and the air sacs, one on each side.','はりの ような はを もつ きの、かふんを おおきく したよ。まんなかの つぶと、りょうがわの ふくろを みよう。']],
 'fossil-jellyfish-imprint':[
  ['岩に残った薄い傘の形と、その周りの縁','A shallow bell shape and its rim preserved on the rock','いわに のこった うすい かさの かたちと、まわりの ふち'],
  ['やわらかいクラゲの体の形が岩に残ることがあります。上から輪郭を、横から跡の浅さを確かめよう。','Even the soft outline of a jellyfish can sometimes survive in rock. Look down at the edge of the bell, then check how shallow it is from the side.','やわらかい クラゲの かたちが いわに のこる ことが あるよ。うえから ふちを、よこから あささを みよう。']],
 'fossil-radiolarian-test':[
  ['丸い網目の殻から外に伸びるトゲ','Spines radiating from a sphere of open lattice','まるい あみめの からから、そとに のびる トゲ'],
  ['海に浮かぶ小さな放散虫の骨格を拡大しました。模型を回して、網の穴から内側が見えるか試そう。','This enlarges the skeleton of a tiny marine radiolarian. Turn the model to see whether you can look inside through its open lattice.','うみに うかぶ ちいさな ほうさんちゅうの ほねぐみだよ。まわして、あみめから なかが みえるか ためそう。']],
} as const satisfies Record<FossilWaveThirteenId,readonly [Label,Label]>;
