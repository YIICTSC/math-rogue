import type {VoyageDestination} from './islandVoyages';
import type {VoyageItem} from './islandVoyageItems';

type Words=readonly [string,string,string];
export type VoyageSpecialtyKind='apple'|'wing'|'pollen'|'mineral'|'mushroom';
type Specialty=Readonly<{kind:VoyageSpecialtyKind;item:VoyageItem;badge:VoyageItem;x:number;z:number;ax:number;az:number;host:Words;tip:Words;request:Words;recorded:Words}>;
const profiles={
 orchard:{kind:'apple',item:'island-honey-apple',badge:'island-orchard-tag',x:10,z:3,ax:10,az:4,host:['果樹番ミノリ','Minori, orchard keeper','かじゅばん みのり'],tip:['枝の実は次の種になるから、地面に落ちた蜜りんごを探そう。','Leave the fruit on the branches for seed. Look for a fallen honey apple.','きの みは たねに なるよ。おちた みつりんごを さがそう。'],request:['落ちた実の香りを確かめる','Check the fallen apple’s scent','おちた みの かおりを たしかめる'],recorded:['甘い香りと黄色い皮が蜜りんごのしるし。見つけた実は持って帰ってね。','The sweet smell and yellow skin identify it. Take your apple home.','あまい かおりと きいろい かわが しるし。もちかえってね。']},
 insects:{kind:'wing',item:'island-cicada-shell',badge:'island-insect-tag',x:5,z:3,ax:5,az:4,host:['虫見守り係リツ','Ritsu, insect watcher','むし みまもりがかり りつ'],tip:['草の根元で空っぽの抜け殻を探して。生きている虫はそのまま観察しよう。','Look for an empty skin near the grass. Leave live insects where they are.','くさの ねもとで ぬけがらを さがそう。いきている むしは そのままに。'],request:['抜け殻の形を見比べる','Compare the empty shell','ぬけがらの かたちを みくらべる'],recorded:['背中が割れているのは羽化のあと。観察した名前を記録したよ。','The split along the back is where the cicada emerged. The find is recorded.','せなかの われめは うかの あと。なまえを きろくしたよ。']},
 flowers:{kind:'pollen',item:'island-petal-cutting',badge:'island-flower-tag',x:6,z:2,ax:6,az:3,host:['花守りハナ','Hana, meadow gardener','はなもり はな'],tip:['花だんの花は残して、道ばたの手入れで落とした花枝を拾ってね。','Leave the flowerbeds intact. Look for a cutting left beside the path.','かだんは そのまま。みちばたの はなえだを ひろおう。'],request:['花枝の札をつける','Label the flower cutting','はなえだに ふだを つける'],recorded:['花びらの形と葉の色を書いた札をつけたよ。','Your tag now records the petal shape and leaf color.','はなびらの かたちと はの いろを ふだに かいたよ。']},
 minerals:{kind:'mineral',item:'island-mica-flake',badge:'island-mineral-tag',x:10,z:5,ax:9,az:5,host:['岩浜案内コハク','Kohaku, rock-shore guide','いわはま あんない こはく'],tip:['岩は削らなくて大丈夫。足もとの銀色に光る薄片を見つけよう。','Leave the outcrop intact. Look for a thin silvery flake on the ground.','いわは けずらない。ぎんいろに ひかる うすい いしを さがそう。'],request:['薄片の輝きを調べる','Examine the shiny flake','うすい いしの ひかりを しらべる'],recorded:['薄い層に分かれて光るのは雲母の特徴。発見を記録したよ。','Mica has thin, shiny layers. I’ve recorded your find.','うすい そうに わかれて ひかるのが うんもの とくちょう。']},
 mushrooms:{kind:'mushroom',item:'island-woodcap-sporeprint',badge:'island-mushroom-tag',x:3,z:5,ax:4,az:5,host:['たけ林のモモ','Momo, woodland keeper','たけばやしの もも'],tip:['未知のきのこは食べずに観察。ここでは印のある観察台から胞子紋を持ち帰れるよ。','Do not eat unfamiliar mushrooms. Take a spore print from the marked study table.','しらない きのこは たべない。しるしの ある だいで ほうしもんを みよう。'],request:['胞子紋を観察帳に登録する','Register the spore print','ほうしもんを きろくする'],recorded:['傘の裏から落ちた胞子の模様だよ。食べられるかの判断には使わないでね。','It shows spores from below the cap. It does not tell you whether a mushroom is safe to eat.','かさの うらの ほうしの もよう。たべられるかの はんだんは しないよ。']},
} as const satisfies Partial<Record<VoyageDestination,Specialty>>;
const indexed:Partial<Record<VoyageDestination,Specialty>>=profiles;
export const voyageSpecialty=(destination:VoyageDestination)=>indexed[destination];
export function specialtySite(destination:VoyageDestination){
 const spec=voyageSpecialty(destination);
 return spec&&{id:'specialty-'+destination,at:{x:spec.x,z:spec.z},approach:{x:spec.ax,z:spec.az},item:spec.item,kind:spec.kind};
}
