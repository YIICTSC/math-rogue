import type {FossilWaveFifteenId} from './fossilCatalog';
type Label=readonly [string,string,string];
export const FOSSIL_WAVE15_OBSERVATIONS={
 'fossil-mosasaur-jaw':[
  ['細長い下あごの上に並ぶ、円すい形の歯','Cone-shaped teeth in a row along a long lower jaw','ほそながい したあごの うえに、えんすいの はが ならぶ'],
  ['モササウルス類は海にすんだ爬虫類です。歯が残った場所と、歯が抜けてくぼみだけ残った場所を見分けよう。','Mosasaurs were marine reptiles. Look for the teeth still in place and the empty socket where one is missing.','モササウルスの なかまは、うみに すんだ はちゅうるいだよ。はが のこった ところと、くぼみだけの ところを さがそう。']],
 'fossil-centric-diatom':[
  ['円盤に小さな穴が放射状に並ぶ','A disc with pores arranged in rows radiating outward','まるい いたに、ちいさな あなが まんなかから ひろがる'],
  ['小さな藻の仲間、ケイ藻の硬い殻を拡大しました。球状の放散虫の骨格と比べ、円盤の厚さや穴の並びを見よう。','This is an enlarged shell from a microscopic alga called a diatom. Compare its thin disc and rows of pores with a spherical radiolarian skeleton.','みずの なかの ちいさな ケイそうの、かたい からだよ。まるい たまの ほうさんちゅうとは ちがう、うすさと あなの ならびを みよう。']],
 'fossil-shark-denticles':[
  ['歯に似た小さなうろこが皮膚の上に並ぶ','Rows of tiny toothlike scales on a skin surface','はに にた ちいさな うろこが、はだの うえに ならぶ'],
  ['サメの皮膚をおおう硬いうろこの模型です。口の歯とは別のものです。うろこの筋と、とがる向きを比べてみよう。','This models hard scales on shark skin, not the teeth in its mouth. Compare the ridges and the direction in which the scales point.','サメの はだを おおう かたい うろこだよ。くちの はでは ないよ。すじと とがった ほうが どちらを むくか みよう。']],
 'fossil-legume-pod':[
  ['細長いさやの中に種の形が並ぶ','A row of seed shapes inside an elongated pod','ほそながい さやの なかに、たねの かたちが ならぶ'],
  ['古いマメ科植物の実を表した模型です。さやの縁と、中に並んだ種の跡を分けて見てみよう。','This models a fossil fruit from the legume family. Distinguish the outer edge of the pod from the row of seed impressions inside.','むかしの マメの なかまの みだよ。さやの ふちと、なかに ならんだ たねの あとを くらべよう。']],
 'fossil-sloth-claw':[
  ['厚い付け根から大きく曲がった爪の先','A thick joint end tapering to a strongly curved claw','ぶあつい ねもとから、おおきく まがった つめの さき'],
  ['巨大な地上性ナマケモノの爪を支えた骨です。横から見て、指につながる太い側と先の曲がり方を確かめよう。','This is the bone that supported a giant ground sloth’s claw. From the side, find its thick joint end and trace the curved tip.','むかしの おおきな ナマケモノの、つめを ささえた ほねだよ。ゆびに つながる ふとい ほうと、まがった さきを みよう。']],
 'fossil-bird-furcula':[
  ['左右の骨が中央でつながった弓のような形','Two curved branches joined into one bow-shaped bone','ひだりと みぎの ほねが、まんなかで つながった ゆみの かたち'],
  ['始祖鳥にも見られる、左右の鎖骨が合わさった叉骨の模型です。枝が開く側と一つにつながる側を見つけよう。','This models a furcula, or wishbone, formed by joined collarbones and present in Archaeopteryx. Find the open ends and the point where they meet.','しそちょうにも あった、ひだりと みぎの ほねが つながった かたちだよ。ひらいた ほうと、つながった ほうを さがそう。']],
} as const satisfies Record<FossilWaveFifteenId,readonly [Label,Label]>;
