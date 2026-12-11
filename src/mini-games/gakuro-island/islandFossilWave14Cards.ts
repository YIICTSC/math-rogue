import type {FossilWaveFourteenId} from './fossilCatalog';
type Label=readonly [string,string,string];
export const FOSSIL_WAVE14_OBSERVATIONS={
 'fossil-fenestrate-bryozoan':[
  ['扇形の枝の間に小さな窓がたくさん開く','A fan of branching ribs with many small windows','おうぎの かたちの えだの あいだに、ちいさな まどが ある'],
  ['コケムシの仲間が集まって作った骨格です。扇の根元を探し、枝と枝を結ぶ横棒をたどろう。','A colony of bryozoans built this skeleton. Find the narrow base and follow the little bars joining the branches.','コケムシの なかまが あつまって つくった ほねぐみだよ。ねもとと、えだを つなぐ よこの ぼうを さがそう。']],
 'fossil-aeger-shrimp':[
  ['前に伸びる長い触角と、後ろに開く尾の扇','Long antennae in front and a tail fan behind','まえに ながい しょっかく、うしろに おうぎの お'],
  ['古いエビの仲間の化石をもとにしました。体の節を数えながら、先端の尾が横に広がる形を見よう。','This models a fossil shrimp called Aeger. Count the segments along the abdomen and find the tail pieces that spread sideways.','アエゲルという むかしの エビの なかまだよ。からだの ふしを かぞえて、よこに ひろがる おを みよう。']],
 'fossil-helicoprion-whorl':[
  ['小さな歯から大きな歯へ続くらせん','A spiral that runs from small to large teeth','ちいさな はから おおきな はへ つづく らせん'],
  ['ヘリコプリオンという魚の歯が連なった化石です。巻き貝の殻ではありません。らせんの内側と外側の歯を比べよう。','The spiral is a row of teeth from a fish called Helicoprion, not a shell. Compare the teeth near its center and its outer edge.','ヘリコプリオンという さかなの はが つながった かせきだよ。かいの からでは ないよ。うちと そとの はを くらべよう。']],
 'fossil-leaf-stomata':[
  ['二つの曲がった細胞にはさまれた小さなすき間','Small openings between pairs of curved cells','ふたつの まがった さいぼうの あいだに ちいさな すきま'],
  ['葉の表面にある気孔を拡大した模型です。空気や水蒸気が出入りするすき間を探し、周りの細胞と形を見比べよう。','This enlarged model shows fossil stomata on a leaf surface. Locate the openings for gases and water vapor and compare them with the surrounding cells.','はの おもてを おおきく した もけいだよ。くうきや すいじょうきが とおる すきまを さがそう。']],
 'fossil-insect-gall':[
  ['葉の上に残った丸いふくらみがいくつもある','Several round swellings preserved on the leaf','はの うえに のこった まるい ふくらみが いくつも ある'],
  ['虫の刺激で葉がふくらんでできる虫こぶです。葉の中を進む通り道の跡と違い、一か所が盛り上がっています。','An insect can make a leaf swell into a gall. Unlike a winding mine, each gall is a raised bump in one place.','むしの はたらきで はが ふくらんだ むしこぶだよ。まがった とおりみちとは ちがい、ひとつの ばしょが もりあがるよ。']],
 'fossil-root-cast':[
  ['太い筋から、細くなる枝が何本も伸びる','Several tapering branches extend from one thick trace','ふとい すじから、ほそくなる えだが なんぼんも のびる'],
  ['根が残した空洞をあとから土や鉱物が埋めた形です。根そのものではありません。太い部分から枝分かれをたどろう。','Sediment or minerals filled the space left by a root. The cast records its shape, not the original tissue. Follow the branches from the thick end.','ねっこが のこした あなに、あとから つちなどが はいった かたちだよ。ねっこ そのものでは ないよ。えだわかれを たどろう。']],
} as const satisfies Record<FossilWaveFourteenId,readonly [Label,Label]>;
