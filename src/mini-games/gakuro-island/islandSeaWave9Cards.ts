import type {SeaWave9Id} from './seaCatalog';

type Label=readonly [ja:string,en:string,hi:string];
export const SEA_WAVE9_OBSERVATIONS={
 islandTurbanShell:[
  ['殻のらせんと外に向く突起','A spiral shell with outward-pointing spines','からの らせんと、そとを むく でっぱり'],
  ['模型を回して、殻が巻く向きと、外周の突起が並ぶ位置を見比べよう。','Turn the model to compare the direction of the spiral with the row of spines around it.','もけいを まわして、からが まく むきと、でっぱりが ならぶ ばしょを くらべよう。'],
 ],
 islandPaddleCrab:[
  ['ふつうの脚とは形が違う、後ろの平たい脚','Flattened rear legs that differ from the others','ほかの あしとは ちがう、うしろの たいらな あし'],
  ['上から見て、後ろの脚の先がオールのように広がっている場所を探そう。','Look from above and find the tips of the rear legs that widen like paddles.','うえから みて、うしろの あしが オールの ように ひろがる ところを さがそう。'],
 ],
 islandSeaHare:[
  ['頭の二本と、背中をおおうひだ','Two head projections and folded flaps on the back','あたまの ふたつと、せなかを おおう ひだ'],
  ['横と上から、頭の細い突起と背中をおおう広いひだを見分けよう。','Compare the side and top views to tell the slender head projections from the broad flaps.','よこと うえから、あたまの ほそい でっぱりと、せなかの ひろい ひだを みわけよう。'],
 ],
 islandGiantIsopod:[
  ['背中に重なる節と短い脚','Overlapping back plates and short legs','せなかに かさなる ふしと、みじかい あし'],
  ['上から背中の節をたどったら、横から脚がどこに並ぶか探そう。','Trace the dorsal plates from above, then look from the side to find the row of legs.','うえから せなかの ふしを たどり、よこから あしの ならびを さがそう。'],
 ],
 islandFeatherStar:[
  ['中心から広がる羽のような腕','Feather-like arms spreading from the center','まんなかから ひろがる、はねの ような うで'],
  ['腕を一本選び、太い軸と、左右から枝分かれする細い部分を見分けよう。','Choose one arm and compare the main axis with the fine branches on either side.','うでを いっぽん えらび、ふとい じくと、よこから わかれる ほそい ところを みよう。'],
 ],
 islandSeaPen:[
  ['なめらかな根元と、小さな粒が集まる上部','A smooth stalk and a textured upper colony','なめらかな ねもとと、つぶの ある うえの ほう'],
  ['横から見て、根元と先の太さを比べ、粒のような形が付く位置を確かめよう。','From the side, compare the thickness of the stalk and the top, then locate the tiny polyp shapes.','よこから みて、ねもとと さきの ふとさを くらべ、つぶが つく ばしょを たしかめよう。'],
 ],
} as const satisfies Record<SeaWave9Id,readonly [Label,Label]>;
