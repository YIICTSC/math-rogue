import type {Wave20FishId} from './fishCatalog';
type Text=readonly [string,string,string];
export const FISH_WAVE20_OBSERVATIONS={
 islandTorrentCatfish:[
  ['平たい頭の周りにひげがあり、石のすき間に身を寄せます。','Barbels frame the flat head, and it shelters between stones.','ひらたい あたまに ひげが あり、いしの すきまに かくれるよ。'],
  ['腹側と尾びれのかたちを、海のゴンズイと見比べよう。','Compare its underside and rounded tail with a marine eel catfish.','おなかと おびれを、うみの ゴンズイと くらべよう。']],
 islandClingingGoby:[
  ['腹びれを合わせた吸盤を使い、流れの中で岩に付くことができます。','Its paired pelvic fins form a disc that can grip rock in current.','おなかの ひれが きゅうばんに なり、ながれの ある いわに つけるよ。'],
  ['顔が丸く、形の違う二つの背びれがあります。','It has a blunt head and two differently shaped dorsal fins.','あたまの まえが まるく、かたちの ちがう ふたつの せびれが あるよ。']],
 islandGoldenMahseer:[
  ['流れに向かう流線形の体と、深く分かれた尾びれがあります。','A streamlined body and deeply forked tail suit moving water.','ながれに あった ほそながい からだと、ふたつに わかれた おびれが あるよ。'],
  ['大きなうろこが列になり、光の向きで金色に見えます。','Large scales form rows that catch golden highlights.','おおきな うろこが ならび、ひかると きんいろに みえるよ。']],
 islandLumpsucker:[
  ['丸い体の下面に、岩などに付く吸盤があります。','A sucker beneath the round body lets it hold onto rock.','まるい からだの したに きゅうばんが あるよ。'],
  ['ひれが短く、形を比べるとフグとは違うところが見つかります。','Compare the small fins and body shape with a pufferfish.','みじかい ひれと からだを フグと くらべよう。']],
 islandDevilStinger:[
  ['ごつごつした頭で岩や海底の模様にまぎれます。','Its bumpy head helps it blend into a patterned seabed.','ごつごつした あたまで、いわや うみぞこの もように まぎれるよ。'],
  ['鋭い背びれのとげがあります。実物には触れずに観察しましょう。','Observe the sharp dorsal spines without touching a real fish.','せびれに するどい とげが あるよ。ほんものには さわらず みよう。']],
 islandRockpoolBlenny:[
  ['目の上に、小さな枝のような突起が見えます。','Little branching projections rise above the eyes.','めの うえに えだの ような ちいさな でっぱりが あるよ。'],
  ['腹の近くの細いひれを使い、岩の表面に体を寄せます。','Narrow fins help it brace close against the surface of a rock.','おなかの ちかくの ほそい ひれで、いわの そばに いられるよ。']],
} as const satisfies Record<Wave20FishId,readonly [Text,Text]>;
