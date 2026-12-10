import type {ExhibitId,LocalizedLabel} from './museumHabitatLayouts';

type CardSpec=readonly [feature:LocalizedLabel,detail:LocalizedLabel];
// These prompts describe the existing game exhibits, not extra species facts or new models.
const CARDS={
 "fossil-ammonite":[["渦巻きの殻","A spiral shell","うずまきの から"],["殻の中心から外へ線をたどろう。","Trace the shell from its center outwards.","からの まんなかから そとへ、せんを たどろう。"]],
 "fossil-trilobite":[["横に並ぶ節","Crosswise segments","よこに ならぶ ふし"],["背の中央と左右に分かれた形も比べてみよう。","Compare the middle of its back with the shapes on the two sides.","せなかの まんなかと、ひだりと みぎの かたちを くらべよう。"]],
 "fossil-shark-tooth":[["とがった歯の先","The pointed tip of a tooth","とがった はの さき"],["先と根元の幅を比べてみよう。","Compare the width at the tip and at the base.","さきと ねもとの はばを くらべよう。"]],
 "fossil-fern-imprint":[["葉の軸から広がる小さな葉","Small leaflets along a central stem","はの じくから ひろがる ちいさな は"],["型に残った葉の線を、軸から外へたどろう。","Follow the lines in the imprint from the stem outwards.","かたに のこった はの せんを、じくから そとへ たどろう。"]],
 "fossil-vertebra":[["中央の穴と周りの突起","A central opening and projections","まんなかの あなと まわりの でっぱり"],["真ん中の空いた形と外側の輪郭を見比べよう。","Compare the empty space in the middle with the outside outline.","まんなかの あいた かたちと、そとの かたちを くらべよう。"]],
 "fossil-belemnite":[["片方に細くなる弾丸形","A tapered, bullet-shaped guard","かたほうに ほそくなる かたち"],["太い根元から細い先まで輪郭をたどろう。","Trace the shape from the broad end to the narrow tip.","ふとい ねもとから ほそい さきまで たどろう。"]],
 "fossil-crinoid":[["重なった小さな輪","Small discs stacked in a row","かさなった ちいさな わ"],["曲がった茎に沿って、一つずつ節を見つけよう。","Follow the curved stem and find the separate segments.","まがった くきに そって、ふしを ひとつずつ さがそう。"]],
 "fossil-coral":[["放射状のすじがある小さなくぼみ","Small cups with radial ridges","ひろがる すじの ある ちいさな くぼみ"],["くぼみを一つ選び、周りから中心へすじをたどろう。","Choose one cup and follow its ridges toward the center.","くぼみを ひとつ えらび、まわりから まんなかへ すじを たどろう。"]],
 "fossil-mammoth-molar":[["かむ面に並んだ板状のすじ","Rows of plate-like ridges on the chewing surface","かむ めんに ならんだ いたの ような すじ"],["上から見て、かむ面のすじが何本あるか数えよう。","Look down and count the ridges on the chewing surface.","うえから みて、かむ めんの すじを かぞえよう。"]],
 "fossil-dinosaur-track":[["三つの指のへこみ","Three toe depressions","みっつの ゆびの へこみ"],["足の指が伸びる方向が、足跡の向きを示すよ。","The three toes point in the direction of the footprint.","ゆびが のびる ほうを みると、あしあとの むきが わかるよ。"]],
 "fossil-bivalve":[["殻の根元から広がるすじ","Ribs fanning out from the hinge","からの ねもとから ひろがる すじ"],["狭い根元と、扇のように広がる縁を見比べよう。","Compare the narrow hinge with the fan-shaped edge.","せまい ねもとと、おうぎの ような ふちを くらべよう。"]],
 "fossil-fish-imprint":[["背骨の左右に並ぶ骨","Bones along both sides of the backbone","せぼねの りょうがわに ならぶ ほね"],["背骨を頭から尾まで目でたどり、途中から左右に伸びる骨を探そう。","Trace the backbone from head to tail and find the bones spreading to either side.","せぼねを あたまから おまで たどり、りょうがわの ほねを さがそう。"]],
 "fossil-ginkgo":[["扇形の葉と枝分かれした葉脈","A fan-shaped leaf with branching veins","おうぎがたの はと えだわかれした はみゃく"],["葉の根元から、細い線が二つに分かれる場所を探そう。","Follow a thin vein from the base and find where it forks.","はの ねもとから ほそい せんを たどり、ふたつに わかれる ところを さがそう。"]],
 "aji":[["体の横の明るい線","A light line along the side","からだの よこの あかるい せん"],["頭の後ろから尾びれの手前まで、横の線に目を向けよう。","Look along the side from behind the head toward the tail.","あたまの うしろから おびれの てまえまで、よこの せんを みよう。"]],
 "saba":[["青い背の濃い模様","Dark markings on the blue back","あおい せなかの こい もよう"],["模型を見ながら、模様のある背と明るい腹を見比べよう。","On the model, compare the marked back with the pale belly.","もけいの もようが ある せなかと、あかるい おなかを くらべよう。"]],
 "suzuki":[["背から出たひれ","A fin rising from the back","せなかから でた ひれ"],["背の上にあるひれと、後ろにある尾びれの位置を比べよう。","Compare the fin on top of the back with the tail fin at the rear.","せなかの うえの ひれと、うしろの おびれの ばしょを くらべよう。"]],
 "hirame":[["平たい体","A flattened body","たいらな からだ"],["水底に近い姿を見て、体の厚みと横の広がりを比べよう。","Look near the bottom and compare the body’s height with its width.","みずの そこちかくで、からだの あつみと よこの ひろがりを くらべよう。"]],
 "funa":[["ふくらんだ胴","A rounded body","ふくらんだ どう"],["胴の中央と、尾びれのつけ根の太さを比べよう。","Compare the thick middle with the narrow base of the tail.","どうの まんなかと、おびれの つけねの ふとさを くらべよう。"]],
 "medaka":[["小さな体と尾びれ","A small body and a tail fin","ちいさな からだと おびれ"],["小さくても、体と尾びれの境目を探せます。","Even on this small model, you can find where the body meets the tail fin.","ちいさくても、からだと おびれの さかいめが さがせるよ。"]],
 "ayu":[["体の横を走る線","A line running along its side","からだの よこを はしる せん"],["横の線は、背から出たひれとは別の場所に見えます。","The line on the side is separate from the fin on the back.","よこの せんは、せなかの ひれと べつの ところに みえるよ。"]],
 "dojo":[["細長い体","A long, slender body","ほそながい からだ"],["頭から尾のつけ根までの長さを、体の厚みと比べよう。","Compare its length from head to tail base with its thickness.","あたまから おの つけねまでの ながさを、からだの あつみと くらべよう。"]],
 "islandKoi":[['高くふくらむ背と、重なるうろこ','A high back and overlapping scales','たかく ふくらむ せなかと、かさなる うろこ'],['横から見て、背の山と尾の細いつけ根を比べよう。','From the side, compare the tall back with the narrow tail base.','よこから みて、せなかの やまと おの つけねを くらべよう。']],
 "islandCatfish":[['口の両側から広がるひげ','Whiskers spreading from both sides of the mouth','くちの りょうがわから ひろがる ひげ'],['正面と横から見て、ひげがどこからのびるか調べよう。','Turn the model to see where the whiskers begin.','もけいを まわして、ひげが どこから のびるか みよう。']],
 "islandEel":[['ゆるく曲がった細長い体','A slender body with a gentle curve','ゆるく まがった ほそながい からだ'],['頭から尾まで、体の太さがどう変わるか見よう。','Follow the body from head to tail and compare the thickness.','あたまから おまで、ふとさを くらべよう。']],
 "islandFlyingFish":[['胴の両側にのびる大きな胸びれ','Large pectoral fins extending from both sides','どうの りょうがわに のびる おおきな むなびれ'],['上から見ると、胸びれと尾びれが違う方向にのびています。','From above, the pectoral fins and tail fin point in different directions.','うえから みると、むなびれと おびれは ちがう むきに のびているよ。']],
 "islandRedSeaBream":[['ぎざぎざした背びれ','A spiny dorsal fin','ぎざぎざした せびれ'],['赤い体の輪郭と、背びれの先端を見分けよう。','Find the tips of the dorsal fin above the red body.','あかい からだの うえに、せびれの さきを さがそう。']],
 "islandSeahorse":[['まるく巻いた尾','A curled tail','まるく まいた お'],['立ったような姿勢に注目し、頭の向きと尾の巻き方を見比べよう。','Notice the upright posture and compare the direction of the head and the curled tail.','たったような すがたで、あたまの むきと おの まきかたを くらべよう。']],
 "pillbug":[["低く丸みのある胴","A low, rounded body","ひくく まるい どう"],["岩場の台で、背の丸い輪郭に注目しよう。","On the rock display, look at the rounded outline of its back.","いわばの だいで、せなかの まるい かたちを みよう。"]],
 "cricket":[["体の横に伸びる脚","Legs extending from its sides","からだの よこに のびる あし"],["胴を目印にして、左右に張った脚を見よう。","Start with the body and look for the legs on either side.","どうを めじるしに、ひだりと みぎに のびる あしを みよう。"]],
 "ladybird":[["背中の黒い点","Dark spots on its back","せなかの くろい てん"],["赤い丸い胴と、その上にある黒い点を見比べよう。","Compare the rounded red body with the dark spots on top.","あかく まるい どうと、その うえの くろい てんを くらべよう。"]],
 "butterfly":[["左右に広がる明るい羽","Pale wings spreading to both sides","ひだりと みぎに ひろがる あかるい はね"],["細い胴を真ん中にして、両側の羽を見よう。","Find the narrow body in the middle, then look at its wings.","ほそい どうを まんなかにして、りょうがわの はねを みよう。"]],
 "swallowtail":[["前と後ろで色の違う羽","Front and rear wings of different shades","まえと うしろで いろが ちがう はね"],["展示模型では、前側と後ろ側の羽を色の違いで見分けられます。","The exhibit model uses different shades for the front and rear wings.","もけいでは、まえと うしろの はねを いろの ちがいで みわけられるよ。"]],
 "beetle":[["頭のあたりから伸びる角","A horn extending from the head","あたまの あたりから のびる つの"],["頭の角と胴の横にある脚を、伸びる向きで見分けよう。","Compare the horn near the head with the legs extending out from the sides.","あたまの つのと、どうの よこの あしを、のびる むきで みわけよう。"]],
 "cicada":[["胴に沿う羽","Wings along the body","どうに そった はね"],["木にとまった姿で、細長い胴と羽の位置を比べよう。","On its perch, compare the position of the wings with the long body.","きに とまる すがたで、ほそながい どうと はねの ばしょを くらべよう。"]],
 "mantis":[["体の左右に斜めに伸びる脚","Legs slanting out from the body","からだの りょうがわに ななめに のびる あし"],["胴の向きに対して、模型の脚がどちらに伸びるか見よう。","Compare the direction of the legs on the model with the direction of the body.","どうの むきと、もけいの あしが のびる むきを くらべよう。"]],
 "islandGrasshopper":[["折り曲げた太い後ろ脚","Thick, folded hind legs","おりまげた ふとい うしろあし"],["横から見て、後ろ脚の太い部分と細い部分を比べよう。","From the side, compare the thick and thin parts of the hind legs.","よこから みて、うしろあしの ふとい ところと ほそい ところを くらべよう。"]],
 "islandEarwig":[["おしりの先のはさみ","Pincers at the rear","おしりの さきの はさみ"],["上から見て、左右の先が向き合っているところを探そう。","Look from above for the two tips that curve towards one another.","うえから みて、ふたつの さきが むきあう ところを さがそう。"]],
 "islandHoneybee":[["後ろ脚の黄色い花粉","Yellow pollen on the hind legs","うしろあしの きいろい かふん"],["お腹のしま模様と、後ろ脚の黄色い玉を見分けよう。","Find the yellow pollen loads on the hind legs, separate from the stripes.","おなかの しまもようと、うしろあしの きいろい たまを みわけよう。"]],
 "islandHoverfly":[["左右に一枚ずつの羽","One wing on each side","ひだりと みぎに いちまいずつの はね"],["上から見て、羽の枚数を数えよう。","Count its wings as you look from above.","うえから みて、はねの かずを かぞえよう。"]],
 "islandDragonfly":[["細長いお腹と四枚の羽","A long abdomen and four wings","ほそながい おなかと よんまいの はね"],["羽を数えて、体のどこからのびているか見よう。","Count the wings and see where they attach to the body.","はねを かぞえて、からだの どこから のびるか みよう。"]],
 "islandStagBeetle":[["頭の前にのびる二本の大あご","Two large jaws in front of the head","あたまの まえに のびる にほんの おおあご"],["はさみのような形が、頭側とおしり側のどちらにあるか見よう。","Check whether the pincer-like shape is at the front or back.","はさみの ような かたちが、あたまと おしりの どちらに あるか みよう。"]],
 "islandLonghorn":[["左右に長くのびる触角","Long antennae extending to each side","ひだりと みぎに ながく のびる しょっかく"],["触角を頭のつけ根から先まで目でたどろう。","Trace the antennae from their bases on the head to their tips.","しょっかくを あたまの つけねから さきまで たどろう。"]],
 "islandSilkMoth":[["羽の丸い目玉模様","Round eyespots on the wings","はねの まるい めだまもよう"],["羽の丸い模様と、頭の小さな目の位置を比べよう。","Compare the round spots on the wings with the little eyes on the head.","はねの まるい もようと、あたまの ちいさな めの ばしょを くらべよう。"]],
 "manilaClam":[["丸みのある殻","A rounded shell","まるみの ある から"],["殻の真ん中のふくらみから、縁へ目を動かしてみよう。","Move your eyes from the raised center to the edge of the shell.","からの まんなかの ふくらみから、ふちへ みていこう。"]],
 "seaLettuce":[["水で揺れるひらたい部分","Flat fronds swaying in the water","みずで ゆれる ひらたい ところ"],["模型の緑の部分を見よう。魚のように尾びれでは泳ぎません。","Look at the green fronds. There is no tail fin propelling them like a fish.","みどりの ところを みよう。さかなの ような おびれでは およがないよ。"]],
 "seaUrchin":[["丸い体を囲むとげ","Spines surrounding a round body","まるい からだを かこむ とげ"],["丸い本体から外へ伸びたとげの向きを見よう。","Look at how the spines point out from the round body.","まるい からだから、そとへ のびる とげの むきを みよう。"]],
 "scallop":[["殻の上にある筋","Ridges on the shell","からの うえに ある すじ"],["模型を回して、筋が見える面を探そう。","Watch the model turn and find the side with the ridges.","もけいが まわるのを みて、すじが みえる めんを さがそう。"]],
 "abalone":[["低くふくらんだ殻","A low, domed shell","ひくく ふくらんだ から"],["殻を横から見たときの高さと、横の幅を比べよう。","Compare the height of the shell with its width from the side.","からを よこから みて、たかさと はばを くらべよう。"]],
 "seaCucumber":[["横に長い丸みのある体","A long, rounded body","よこに ながく まるい からだ"],["丸みのある輪郭を、片方の端から反対の端までたどろう。","Trace the rounded outline from one end to the other.","まるい かたちを、かたほうの はしから はんたいまで たどろう。"]],
 "octopus":[["中心のまわりに広がる腕","Arms spreading around the center","まんなかの まわりに ひろがる うで"],["中心を目印に、模型の腕を1本ずつ数えてみよう。","Find the center, then count the arms on the model one by one.","まんなかを めじるしに、もけいの うでを 1ぽんずつ かぞえよう。"]],
 "islandGhostCrab":[["長く立った目","Eyes raised on stalks","ながく たった め"],["横から見て、はさみより上にある二つの目を探そう。","Look from the side for the two eyes above the claws.","よこから みて、はさみより うえに ある ふたつの めを さがそう。"]],
 "islandHermitCrab":[["背負った巻き貝の殻","A spiral shell carried on the back","せおった まきがいの から"],["脚が出ている側と、殻がとがっている側を見比べよう。","Compare where the legs come out with the pointed end of the shell.","あしが でる がわと、からが とがる がわを くらべよう。"]],
 "islandMantisShrimp":[["頭の近くで曲がった一対の脚","A folded pair of limbs near the head","あたまの そばで まがった いっついの あし"],["前の曲がった脚と、後ろの平たい尾を見分けよう。","Find the folded limbs at the front and the flat tail at the back.","まえの まがった あしと、うしろの たいらな おを みわけよう。"]],
 "islandCuttlefish":[["胴に沿って伸びるひれ","Fins running along the sides of the body","どうに そって のびる ひれ"],["腕が伸びる方向と、ひれが伸びる方向を比べよう。","Compare the direction of the arms with the fins along the body.","うでが のびる むきと、ひれが のびる むきを くらべよう。"]],
 "islandMoonJelly":[["傘の上から見える四つの輪","Four rings visible from above the bell","かさの うえから みえる よっつの わ"],["上から輪を数え、横から傘と触手の位置を見比べよう。","Count the rings from above, then see how the bell and tentacles sit from the side.","うえから わを かぞえ、よこから かさと しょくしゅを くらべよう。"]],
 "islandSeaAnemone":[["中央のまわりに広がる触手","Tentacles spreading around a center","まんなかの まわりに ひろがる しょくしゅ"],["真上から、触手がどちらに伸びているか見よう。","Look from above to see which way the tentacles spread.","まうえから、しょくしゅが どちらに のびるか みよう。"]],
 "islandConch":[["太い部分から細くなる巻き殻","A tapering spiral shell","ふとい ところから ほそくなる まきがら"],["殻のふくらみをたどって、どちらが細くなるか見よう。","Follow the rounded parts of the shell toward the narrow end.","からの ふくらみを たどって、どちらが ほそくなるか みよう。"]],
 "islandBlueMussel":[["片方が細い二枚の殻","Two valves that narrow at one end","かたほうが ほそい にまいの から"],["丸い端と細い端を探して、貝の向きを確かめよう。","Find the rounded and narrow ends to see which way the shell faces.","まるい はしと ほそい はしを さがして、かいの むきを たしかめよう。"]],
} as const satisfies Record<Exclude<ExhibitId,'seaStar'>,CardSpec>;
const OTHER:readonly LocalizedLabel[]=[
 ['木の年輪','Growth rings in a piece of wood','きの ねんりん'],
 ['石の中の四角い結晶','Square crystals inside a rock','いしの なかの しかくい けっしょう'],
];
export function specimenObservation(id:Exclude<ExhibitId,'seaStar'>){
 const [feature,detail]=CARDS[id];
 const correct=[...id].reduce((n,c)=>n+c.charCodeAt(0),0)%3;
 const choices=[...OTHER];choices.splice(correct,0,feature);
 return {choices,correct,detail};
}
