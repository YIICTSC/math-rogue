import type {FossilWaveElevenId} from './fossilCatalog';
type Label=readonly [string,string,string];
export const FOSSIL_WAVE11_OBSERVATIONS={
 'fossil-hyolith':[
  ['円すいの殻、ふた、左右に伸びる曲がった突起','A conical shell, a lid, and two curved side structures','えんすいの からと ふた、りょうがわの まがった でっぱり'],
  ['ハイオリス類の一部には、殻のふたのそばに左右一対の細長い突起がありました。広い口の側から探してみよう。','Some hyoliths had a pair of slender structures near their shell lid. Look for them from the wider end.','ハイオリスの なかまには、ふたの そばに ふたつの ほそい でっぱりが あったよ。ひろい ほうから さがそう。']],
 'fossil-glass-sponge':[
  ['小さな網目でできた杯のような骨格','A cup-shaped skeleton with a fine lattice','ちいさな あみめで できた カップのような ほねぐみ'],
  ['ガラスカイメンの仲間の化石をもとにした模型です。上からくぼみを、横から編み目の間を観察しよう。','This model is based on a fossil glass sponge. Look into its cup from above, then examine the gaps in the lattice from the side.','ガラスカイメンの なかまの かせきが もとだよ。うえから くぼみを、よこから あみめを みよう。']],
 'fossil-placoderm-shield':[
  ['硬い板のつなぎ目と、左右一対の目のくぼみ','Seams between hard plates and two eye openings','かたい いたの つなぎめと、ふたつの めの くぼみ'],
  ['ダンクルオステウスのような板皮魚の頭を覆う骨の模型です。目のくぼみを横から探し、上から板の境目をたどろう。','This models the bony head shield of a placoderm such as Dunkleosteus. Look for the eye openings and trace the joins between the plates.','ダンクルオステウスなどの さかなの、あたまを おおう いたの もけいだよ。めの くぼみと いたの つなぎめを さがそう。']],
 'fossil-cooksonia':[
  ['枝分かれした茎の先に小さな胞子の袋','Forked stems ending in small spore cases','えだわかれした くきの さきに ちいさな ほうしの ふくろ'],
  ['初期の陸上植物の一つです。太い葉は描かれていません。細い茎をたどって、胞子をつくる部分を探そう。','This was an early land plant. There are no broad leaves in this model. Follow the slender stems to the structures that produced spores.','むかしの りくの しょくぶつだよ。おおきな はは ないよ。ほそい くきを たどって、ほうしの ふくろを さがそう。']],
 'fossil-turtle-shell-seam':[
  ['ゆるく丸まった面に多角形の境目','Polygonal boundaries on a gently curved surface','ゆるく まるい めんに、かどの ある つなぎめ'],
  ['古いカメの背中の甲羅を表したかけらです。上から模様の境目を、横から甲羅の曲がり方を見よう。','This is a fragment of an ancient turtle’s upper shell. Look down at the polygon boundaries, then turn the model to see its curve in profile.','むかしの カメの せなかの こうらの かけらだよ。うえから もようを、よこから まがりかたを みよう。']],
 'fossil-pterosaur-wing-digit':[
  ['翼を支えた、連なって細くなる指の骨','A chain of narrowing finger bones that supported a wing','つばさを ささえた、だんだん ほそくなる ゆびの ほね'],
  ['翼竜の翼を支えた長い第4指を表します。太い根元と細い先端を探し、骨がつながる場所を数えよう。','This models the elongated fourth finger that supported a pterosaur’s wing. Find the thick base and thin tip and count the joints between them.','よくりゅうの つばさを ささえた、ながい 4ばんめの ゆびだよ。ふとい ねもとから ほそい さきまで、ほねの つなぎめを かぞえよう。']],
} as const satisfies Record<FossilWaveElevenId,readonly [Label,Label]>;
