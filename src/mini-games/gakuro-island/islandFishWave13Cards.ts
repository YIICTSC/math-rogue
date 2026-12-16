import type {Wave13FishId} from './fishCatalog';

type Text=readonly [string,string,string];
export const FISH_WAVE13_OBSERVATIONS={
 islandCorydoras:[
  ['口のひげで川底を探ります。','Barbels around the mouth probe the riverbed.','くちの ひげで かわぞこを さがすよ。'],
  ['体の両側に硬い板が並びます。','Rows of bony plates armor both sides.','かたい いたが からだの よこに ならぶよ。']],
 islandRummynose:[
  ['赤い鼻先と白黒の尾が目印です。','A red face and bold banded tail mark this fish.','あかい はなさきと しろくろの おが めじるし。'],
  ['仲間と向きをそろえて泳ぐ魚です。','The fish often swims in coordinated schools.','なかまと むきを そろえて およぐよ。']],
 islandSilverDollar:[
  ['硬貨のように丸く、横から見ると平たい体です。','Its thin, round body resembles a silver coin.','まるくて うすい からだは コインみたい。'],
  ['植物を主に食べ、暗い水辺で銀色の体が光ります。','This primarily plant-eating fish flashes silver in shaded water.','しょくぶつを たべて、くらい みずべで ぎんいろに ひかるよ。']],
 islandLungfish:[
  ['糸のように細いひれと、先がとがる尾があります。','Threadlike paired fins flank a long, tapering tail.','いとの ような ひれと、とがった おが あるよ。'],
  ['水面で空気を吸い、肺でも呼吸します。','It can rise for a breath of air using its lungs.','すいめんで くうきを すって はいで いきを するよ。']],
 islandFourEyedFish:[
  ['左右一つずつの目で水の上と下を見分けます。','Each of its two eyes sees both above and below the water surface.','ふたつの めで みずの うえと したを みるよ。'],
  ['左右の目がそれぞれ上下に分かれて見えます。','A horizontal division in each eye gives the illusion of four eyes.','めが うえと したに わかれて みえるよ。']],
 islandRabbitfish:[
  ['前に出た小さな口で、岩の海藻を食べます。','The small forward mouth grazes algae from rock.','ちいさな くちで いわの かいそうを たべるよ。'],
  ['背びれの鋭いとげは身を守るために役立ちます。','Sharp dorsal spines help protect this fish.','せびれの とげで みを まもるよ。']],
 islandEelCatfish:[
  ['細長い体に明るい線が走り、口の周りにはひげがあります。','Light stripes run along the narrow body, with barbels around the mouth.','ながい からだに あかるい せんが あり、くちに ひげが あるよ。'],
  ['若魚は浅瀬でかたまって泳ぐことがあります。','Young fish sometimes school in dense balls in shallow waters.','わかい さかなは あさせで まとまって およぐ ことが あるよ。']],
 islandPorcupinefish:[
  ['身を守るときに体を膨らませ、とげを立てます。','Its body inflates and raises its spines in defense.','からだを ふくらませて とげを たてるよ。'],
  ['ふだんは小さなひれでゆっくり泳ぎます。','Small fins steer it slowly while it is not inflated.','いつもは ちいさな ひれで ゆっくり およぐよ。']],
} as const satisfies Record<Wave13FishId,readonly [Text,Text]>;
