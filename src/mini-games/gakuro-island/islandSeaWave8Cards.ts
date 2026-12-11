import type {SeaWave8Id} from './seaCatalog';

type Label=readonly [ja:string,en:string,hi:string];
export const SEA_WAVE8_OBSERVATIONS={
 islandLimpet:[
  ['中心からずれた頂点と放射状の筋','An off-center peak and radiating ribs','まんなかから ずれた てっぺんと、ひろがる すじ'],
  ['殻を上と横から見て、縁の広さと頂点の位置を比べよう。','Turn the shell and compare the wide rim with the position of its peak.','からを うえと よこから みて、ふちの ひろさと てっぺんの ばしょを くらべよう。'],
 ],
 islandRockBarnacle:[
  ['三つの円すいと先にある開口部','Three cones with openings at their tips','みっつの えんすいと、さきに ある あな'],
  ['大きい個体の先をのぞき、穴のふちにある小さな二枚を見つけよう。','Look down into the largest opening and find the two small plates by its rim.','いちばん おおきい あなを のぞき、ふちの ちいさな いたを にまい みつけよう。'],
 ],
 islandRazorClam:[
  ['細長い輪郭をもつ二枚の殻','Two shells with long, narrow outlines','ほそながい かたちの にまいの から'],
  ['横から見て二枚の境目を探し、端の丸みを上から見比べよう。','Find the seam from the side, then compare the curved ends from above.','よこから にまいの さかいめを さがし、うえから はしの まるみを くらべよう。'],
 ],
 islandSandDollar:[
  ['平たい殻にある細い穴と五つの花びら模様','Narrow holes and five petal marks on a flat shell','たいらな からの ほそい あなと、いつつの はなびらもよう'],
  ['二つの角度から模型を見て、向こうが見える穴と表面の模様を見分けよう。','Turn the model to distinguish holes you can see through from marks on the surface.','もけいを ふたつの むきから みて、むこうが みえる あなと、もようを みわけよう。'],
 ],
 islandKelp:[
  ['岩に広がる根元と波打つ帯状の葉','A spreading holdfast and rippled ribbon-like blades','いわに ひろがる ねもとと、なみうつ おびのような は'],
  ['岩に付く部分を見つけ、そこから細い根元と広がった葉をたどろう。','Find where the kelp attaches to the rock, then follow a blade from its narrow base to its broad middle.','いわに つく ところから、ほそい ねもとと ひろがる はを たどろう。'],
 ],
 islandSeaGrapes:[
  ['枝に並ぶ小さな球','Small beads grouped along branches','えだに ならぶ ちいさな つぶ'],
  ['一つの枝を選び、横からと正面から、丸い粒がどこに付いているか見よう。','Choose one branch and look from the side and front to see where the round beads attach.','えだを ひとつ えらび、よこと まえから、まるい つぶが どこに つくか みよう。'],
 ],
 islandSeaSlug:[
  ['頭の二本の突起と背中の後ろのふさ','Two head projections and a tuft toward the rear','あたまの ふたつの でっぱりと、せなかの うしろの ふさ'],
  ['上から模型を見て、前の二本と後ろで集まったふさを見分けよう。','Look from above to tell the two projections at the front apart from the clustered tuft at the rear.','うえから みて、まえの ふたつと、うしろで あつまった ふさを みわけよう。'],
 ],
 islandSeaFan:[
  ['一つの面に広がる扇形の枝','A fan shape formed by branches in one plane','ひとつの めんに ひろがる おうぎがたの えだ'],
  ['正面と横を比べ、面が厚いのか、枝が平たい面に広がるのか確かめよう。','Compare the front with the side. Is the fan solid and thick, or do the branches spread in a thin plane?','まえと よこを くらべて、あついのか、えだが うすい めんに ひろがるのか みよう。'],
 ],
} as const satisfies Record<SeaWave8Id,readonly [Label,Label]>;
