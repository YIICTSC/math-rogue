import type {SeaWave11Id} from './seaCatalog';

type Text=readonly [string,string,string];
export const SEA_WAVE11_OBSERVATIONS={
 islandHorseshoeCrab:[['馬のひづめに似た広い甲羅と長い尾','A broad horseshoe-shaped shell and a long tail','うまの ひづめに にた ひろい こうらと ながい お'],['上から、前の甲羅の丸い縁と、後ろへまっすぐ伸びる尾を見よう。','Look from above for the rounded front edge and the long tail projecting behind.','うえから、まえの こうらの まるい ふちと、うしろに のびる おを みよう。']],
 islandPacificOyster:[['形のそろわない二枚の殻と波打つ縁','Two uneven valves with wavy edges','かたちの そろわない にまいの からと なみうつ ふち'],['横から、殻が重なる境目と波のような出っ張りを探そう。','From the side, find where the valves meet and trace their ridged edges.','よこから、からが かさなる ところと なみのような ふちを さがそう。']],
 islandGooseBarnacle:[['長い柄の先につく白っぽい殻','Pale shell plates at the end of a stalk','ながい えの さきに つく しろっぽい から'],['細い柄と、柄の先に集まる殻を横から見比べよう。','Compare the flexible-looking stalk with the pale shell plates at its tip.','よこから、ほそい えと、えの さきに ある からを くらべよう。']],
 islandChristmasTreeWorm:[['らせんを描く二つの冠','A pair of spiral crowns','らせんを えがく ふたつの かんむり'],['横から冠を二つ見つけ、どちらも上に向かって細くなることを確かめよう。','Find the two crowns and see how each spiral narrows toward the top.','よこから ふたつの かんむりを さがし、うえに いくほど ほそくなる かたちを みよう。']],
 islandSkeletonShrimp:[['枝のように細い胴と内側へ折れた脚','A twiglike body and bent grasping legs','えだの ように ほそい どうと うちがわへ まがった あし'],['頭の触角と折れ曲がった脚を探し、太さと向きを比べよう。','Find the antennae and the bent legs, then compare their width and direction.','しょっかくと まがった あしを みつけ、ふとさと むきを くらべよう。']],
 islandSeaPineapple:[['ごつごつした表面と上のほうの二つの穴','A bumpy surface with two openings near the top','ごつごつした ひょうめんと うえの ほうの ふたつの あな'],['上から二つの穴を探し、横から表面の小さな突起と見比べよう。','Find the two openings from above, then turn the model to see its surface bumps.','うえから ふたつの あなを さがし、よこから ひょうめんの でこぼこを みよう。']],
 islandGlassSponge:[['筒を作る網目状の骨格','A tube formed by a lattice-like skeleton','つつを つくる あみめの ような こっかく'],['横から網目を見て、上からは筒の太さと丸い口を確かめよう。','Look through the lattice from the side, then find the rim of the tube from above.','よこから あみめを みて、うえから つつの まるい ふちを みよう。']],
 islandCombJelly:[['丸みのある体に沿う櫛板の列','Rows of comb plates running along a rounded body','まるい からだに そって ならぶ くしばんの れつ'],['上と横から列が体に沿う向きを比べ、光る帯のもようをたどろう。','Compare the direction of the comb rows from the top and side.','うえと よこから、ひかる おびが どちらへ つづくか くらべよう。']],
 islandSeaSpider:[['小さな胴のまわりに広がる四対の長い脚','Four pairs of long legs around a small body','ちいさな どうの まわりに ひろがる よんついの ながい あし'],['上から左右の脚を数え、胴の幅と広がった脚の幅を比べよう。','Count the legs on each side and compare their reach with the width of the body.','うえから りょうがわの あしを かぞえ、どうと あしの はばを くらべよう。']],
 islandBubbleCoral:[['泡のようにふくらんだ部分が集まる形','A cluster of bubble-shaped lobes','あわの ように ふくらんだ ところが あつまる かたち'],['上から大小のふくらみを見つけ、横からその重なりを見よう。','Find larger and smaller bubbles from above, then see how the lobes overlap from the side.','うえから おおきい あわと ちいさい あわを さがし、よこから かさなりを みよう。']],
 islandTuskShell:[['なだらかに曲がった管のような殻','A gently curved, tube-shaped shell','ゆるく まがった くだの ような から'],['角度を変えて太い口を見つけ、反対の細い先と比べよう。','Rotate the shell to find its wide opening and compare it with the narrow end.','かくどを かえて ふとい くちを さがし、はんたいの ほそい さきと くらべよう。']],
 islandBlueButton:[['円盤のまわりに放射状に伸びる触手','Tentacles radiating from around a circular disc','えんばんの まわりに ほうしゃじょうに のびる しょくしゅ'],['上から円盤を見て、触手がどの向きに広がるか確かめよう。','Look from above and trace the directions of the tentacles around the disc.','うえから えんばんを みて、しょくしゅが どちらに ひろがるか たどろう。']],
} as const satisfies Record<SeaWave11Id,readonly [Text,Text]>;
