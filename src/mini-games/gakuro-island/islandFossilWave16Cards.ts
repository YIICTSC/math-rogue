import type {FossilWaveSixteenId} from './fossilCatalog';
type Label=readonly [string,string,string];
export const FOSSIL_WAVE16_OBSERVATIONS={
 'fossil-crinoid-crown':[
  ['中央から枝分かれして広がる、節のある腕','Jointed arms that fork out from the center','まんなかから えだわかれする、ふしの ある うで'],
  ['別の標本のウミユリの茎は体を支える部分です。この冠の腕は水から食べ物を集めます。節と枝分かれの両方を探そう。','The crinoid stem in the other specimen supported its body. The crown’s arms collected food from the water. Look for joints and forks.','もうひとつの ウミユリの くきは、からだを ささえたよ。こちらの うでは みずの なかの たべものを あつめたよ。ふしと えだわかれを みよう。']],
 'fossil-belemnite-ink-sac':[
  ['石の上に残る暗い色の袋の跡','A dark, sack-shaped mark preserved in the rock','いわの うえに のこる、くらい いろの ふくろの あと'],
  ['ベレムナイトは硬い棒状の部分が残りやすいけれど、まれに墨を入れた袋も化石になります。同じ棚の棒状の標本と見比べよう。','The hard guard fossilizes more often, but rarely a belemnite’s ink sac is preserved too. Compare this dark trace with the solid guard on the same stand.','ベレムナイトは かたい ぼうが よく のこるよ。まれに すみの ふくろも かせきに なるよ。おなじ たなの ぼうと くらべよう。']],
 'fossil-whale-ear-bone':[
  ['くぼみを囲む骨が片側だけぶ厚い','A hollow surrounded by bone thicker on one side','くぼみの まわりの ほねが、かたほうだけ ぶあつい'],
  ['クジラの耳を囲んだ骨の模型です。魚の耳石が耳の中にあった小さな粒なのに対し、こちらはくぼみを囲む硬い骨です。','This is a whale’s bony ear casing. A fish otolith was a small structure inside an ear, while this thick bone surrounded a hollow.','クジラの みみを かこむ ほねだよ。さかなの じせきは みみの なかの つぶだけど、これは くぼみを かこむ ほねだよ。']],
 'fossil-amber-flower':[
  ['透明な琥珀の中で花びらが輪になっている','Petals arranged in a ring inside translucent amber','すける こはくの なかで、はなびらが わに なっている'],
  ['アリが入った琥珀と同じように、樹脂が花を包むことがあります。模型を回して花びらを数え、その内側のおしべを探そう。','As with the ant in amber, tree resin can surround a flower. Turn the model to count the petals and find the stamens inside.','アリの こはくと おなじように、きの じゅしが はなを つつんだよ。もけいを まわして、はなびらを かぞえ、その なかを みよう。']],
 'fossil-palm-segment':[
  ['扇に広がる細長い部分の、それぞれに平行な葉脈','Fan-shaped segments with parallel veins within each one','おうぎに ひろがる ほそい ぶぶんに、ならんだ はの すじ'],
  ['ヤシの葉の化石を表した模型です。扇の形はイチョウにも似ていますが、細長い部分の内側をまっすぐ走る筋を比べてみよう。','This models a fossil palm leaf. A ginkgo is fan-shaped too; compare how the fine veins run along each of these long segments.','むかしの ヤシの はだよ。イチョウも おうぎの かたちだけど、こちらは ほそい ぶぶんの なかに はの すじが ならぶよ。くらべてみよう。']],
 'fossil-three-toed-horse':[
  ['中央が太く、左右に細い指が二本ある','A broad middle toe with two slimmer ones on the sides','まんなかが ふとく、りょうがわに ほそい ゆびが ある'],
  ['メソヒップスのような古いウマの仲間の足です。現生のウマは主に一本の指で立ちます。模型では指が何本あるか数えよう。','This models the foot of an early horse such as Mesohippus. Modern horses stand mainly on a single toe. Count the toes visible in the fossil.','メソヒップスなど むかしの ウマの なかまの あしだよ。いまの ウマは おもに 1ぽんの ゆびで たつよ。この あしは なんぼん かな。']],
 'fossil-moa-foot-bone':[
  ['太い足の骨の先に三つの関節が並ぶ','Three joints at the end of one thick foot bone','ふとい あしの ほねの さきに、みっつの つなぎめが ならぶ'],
  ['飛べなかった鳥、モアの足の骨です。古いウマの標本のように三本の指に関わる形でも、こちらは指の付け根が一つの骨につながります。','This is a foot bone from a flightless moa. It served three toes, like the early horse exhibit, but their joints are at the end of a single fused bone.','とべなかった とり、モアの あしの ほねだよ。ウマの なかまと おなじく ゆびは 3ぼん。こちらは ゆびの つけねが ひとつの ほねに つながるよ。']],
} as const satisfies Record<FossilWaveSixteenId,readonly [Label,Label]>;
