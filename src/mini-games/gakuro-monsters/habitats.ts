import {sweepSpots,type Region,type Save,type Wild} from './biology'

export type HabitatKind='dew'|'leaf-shade'|'shade-glow'|'leaf-litter'|'slow-water'|'rapids'|'mineral-seam'|'burrow-tracks'|'lamp-path'|'return-loop'|'cool-pool'|'warm-tracks'|'snow-stop'|'frost-bridge'|"petal-rune"|"wing-rune"|"dry-fossil"|"sluice-star"
export type HabitatSite={readonly id:Wild;readonly region:Region;readonly site:{readonly x:number;readonly y:number};readonly kind:HabitatKind}
type Tr=(ja:string,en:string)=>string
const at=(id:Wild,region:Region,[x,y]:readonly[number,number],kind:HabitatKind):HabitatSite=>({id,region,site:{x,y},kind})
const sites:readonly HabitatSite[]=[
 at('silk','school',sweepSpots.silk,'dew'),at('leaf','school',[5,8],'leaf-shade'),
 at('glint','forest',sweepSpots.glint,'shade-glow'),at('spore','forest',[11,6],'leaf-litter'),
 at('ripple','water',sweepSpots.ripple,'slow-water'),at('reed','water',[10,7],'rapids'),
 at('geode','mine',[3,2],'mineral-seam'),at('mole','mine',[5,7],'burrow-tracks'),
 at('spark','city',[4,2],'lamp-path'),at('coil','city',[11,7],'return-loop'),
 at('spring','volcano',[4,3],'cool-pool'),at('cinder','volcano',[10,4],'warm-tracks'),
 at('fluff','snow',[3,2],'snow-stop'),at('floe','snow',[8,7],'frost-bridge'),
 at('wisp','stars',[4,2],'petal-rune'),at('veil','stars',[9,7],'wing-rune'),
 at('scale','dragon',[3,7],'dry-fossil'),at('fang','dragon',[7,1],'sluice-star'),
]
export function habitatSites(region:Region):readonly HabitatSite[]{
 return sites.filter(site=>site.region===region)
}
export function nearestHabitatClue(s:Pick<Save,'region'|'x'|'y'>,radius=2.2):HabitatSite|undefined{
 if(!Number.isFinite(radius)||radius<0)return undefined
 let best:HabitatSite|undefined, limit=radius
 for(const site of habitatSites(s.region)){
  const d=Math.hypot(s.x-site.site.x,s.y-site.site.y)
  if(d<=limit&&(!best||d<limit)){best=site;limit=d}
 }
 return best
}

const clues={
 silk:{ja:['葉裏の朝露','葉の下だけ、糸にしずくが残っている。','糸をゆらさない場所なら、集まるしずくをじっくり見られそう。'],en:['Dew beneath the leaf','Droplets cling to the silk under the leaf.','Look for a place where you can watch without shaking the thread.']},
 leaf:{ja:['葉陰と風向き','葉の先が同じ方にゆれている。角のそばには小さな芽。','風が通りすぎる側で待てば、コノハネをおどろかせずにすみそう。'],en:['Leaf shade and wind','The leaves all bend the same way. A bud sits by Leaf’s horns.','Wait downwind so you don’t surprise Leaf.']},
 glint:{ja:['木陰の小さな光','木陰でだけ、弱い光が交互に見える。','こちらの明かりが消えると、光の返事まで見えるかも。'],en:['A light in the shade','Faint lights blink in turn, visible only in the shade.','With your light off, you might see the answering flash.']},
 spore:{ja:['音がする落ち葉','カサッと鳴るたび、落ち葉の下の影が止まる。','足音を止めて、次に何をするか待ってみよう。'],en:['Rustling leaves','When a leaf rustles, the shadow underneath stops moving.','Stop making footsteps and wait to see what happens next.']},
 ripple:{ja:['ゆるい流れの波紋','岸のそばに、水の輪がゆっくり広がっている。','水をかき混ぜずに数えよう。水門では、この生き物にゆるい流れを。'],en:['Ripples in slow water','Rings spread slowly from the bank.','Count without stirring the water. At the gates, give this creature a slow current.']},
 reed:{ja:['急流の白いしぶき','白いしぶきのそばから、笛のような音がする。','草のかげなら音をじゃましない。水門では、この生き物に速い流れを。'],en:['White spray at the rapids','A whistle carries over the white spray.','Listen from cover. At the gates, give this creature a fast current.']},
 geode:{ja:['しま模様と鉱石の光','岩壁の斜めのしまが、こはく色に光る浅いくぼみまで続いている。','少し離れると光の続きが見えるよ。洞窟では、こんなくぼみに岩を入れると足場になる。'],en:['Striped rock and amber light','Diagonal bands in the rock lead to a shallow hollow glowing amber.','Step back for a better view. In the cave, a rock set in a hollow becomes a stepping stone.']},
 mole:{ja:['やわらかい土に三本の跡','もり上がった土が小さく動いた。手前の地面には三本のつめあと。','追いかけず、足を止めて地面を見よう。洞窟では、岩で埋めるくぼみは一つだけじゃないよ。'],en:['Three tracks in soft soil','A little mound shifts. Three claw marks cross the soil in front.','Stop and watch the ground instead of following. In the cave, look for more than one hollow to fill.']},
 spark:{ja:['光が通る床の線','床の線が二手に分かれる。一方には小さな電球。もう一方は電球をよけている。','ピカリスを呼ばず、ほおから出た光を目で追おう。どちらを通ったときに電球がつくかな？'],en:['Light along the floor','Two tracks split across the floor. One passes through a small lamp; the other bypasses it.','Watch the light from Spark’s cheeks without calling. Which path lights the lamp?']},
 coil:{ja:['鉄粉が描く帰り道','鉄粉の跡が線に沿って並ぶ。途切れた線のそばに、電池の反対側まで続く線がある。','コイラの道をふさがず、どこへもどるか見守ろう。回路室でも帰り道までつながっているかな？'],en:['A return path in iron filings','Iron filings trace the floor lines. One line breaks; the other runs back to the far terminal of the battery.','Let Coil pass and see where it returns. Does the circuit room have a complete path back too?']},
 spring:{ja:['池のそばの冷たい岩','池の上には湯けむり。ユノユラはそこを離れ、日陰のひんやりした岩でひと休みしている。','岩のかげから静かに待とう。観測所で池の様子を記録するとき、目盛りは高めと低めのどちらがよさそう？'],en:['Cool rocks by the pool','Steam drifts over the pool. Spring leaves it to rest on a cool rock in the shade.','Wait quietly in the rock’s shade. For the pool reading at the station, would you try a higher or a lower setting?']},
 cinder:{ja:['暖かい岩に残る足あと','冷えた岩では足あとが暗い。熱の残る岩の上に来ると、足あとが明るく浮かぶ。','はなれた所から灯りを目で追おう。観測所で火口台の様子を記録するとき、目盛りはどちらに動かすとよさそう？'],en:['Tracks on warm rock','Footprints look dark on cool rock. They glow on rock that still holds heat.','Watch the glow from a distance. For the crater platform reading, which direction would you turn the dial?']},
 fluff:{ja:['雪だまりの止まり跡','つるつるした面には長いすべり跡。雪だまりと岩の手前には、足あとがまとまっている。','雪道に残った跡を目でたどろう。ゲームの洞窟では、どこならすべりが止まりそう？'],en:['Tracks ending in snow','Long slide marks cross the smooth surface. Footprints cluster at the snowdrift and just before a rock.','Follow the tracks with your eyes. In the game’s cave, where might a slide come to a stop?']},
 floe:{ja:['川岸の青い石','コオラッコは岸で立ち止まる。青い石の先に、水底が見える浅い場所がある。','岸から見守って、青い石と浅瀬の関係を見つけよう。ゲームの洞窟でだけ、その石が氷の橋を作るよ。'],en:['Blue stone by the bank','Floe stops at the bank. Beyond the blue stone, the riverbed is visible in a shallow spot.','Watch from the bank and look for a link between the blue stone and the shallows. Only in the game’s cave can the stone make an ice bridge.']},
 wisp:{"ja":["花びらの光と石板","花びらの羽から落ちた光が、石板の上に違う形を描いている。","羽にさわらず、花びらと光の形を見比べよう。遺跡では、形が何を表すかが手がかりになる。"],"en":["Petal light on stone","Light from the petal-shaped wings draws different outlines on a stone tablet.","Watch the petals without touching the wings. At the ruins, what each shape stands for is a clue."]},
 veil:{"ja":["羽と水面の逆さ模様","岸の四角い石のそばで、羽の模様が水に映り、三角の先が下を向いて見える。","羽の模様を写して、ホタルメの形と比べよう。同じ三角でも向きがちがうよ。"],"en":["Inverted wing patterns","Near a square bank stone, the wing pattern appears on the water with the triangle pointing down.","Copy the wing pattern and compare it with Wisp’s. Triangles can point in different directions."]},
 scale:{"ja":["水が引いた石の道","四角いしるしのある道では、水が引いた部分にだけ、渦巻きと岩を引きずった跡が続く。","イワコロネの前をふさがず、石の跡を見比べよう。遺跡で岩を動かすなら、どんな道を選ぶ？"],"en":["Dry stone track","On the square-marked path, a spiral and drag marks only cross the part where water has drained away.","Compare the tracks without blocking Scale. What kind of lane would make it easier to move a rock in the ruins?"]},
 fang:{"ja":["水車と門の星","水の勢いが変わると星形の水車の回り方も変わる。よく回るとき、ソラキバの額と門が同時に光る。","手をのばさず、星の光を目で追おう。門を動かす力がどこから来るか考えてみよう。"],"en":["Wheel and the gate’s star","The star-shaped wheel changes speed with the current. When it spins well, Fang’s forehead and the gate glow together.","Follow the light with your eyes rather than reaching. What gives the gate the power to move?"]},
} as const
export function habitatClue(id:Wild,t:Tr):HabitatSite&{label:string;notice:string;hint:string}|undefined{
 if(!Object.hasOwn(clues,id))return undefined
 const site=sites.find(site=>site.id===id)
 if(!site)return undefined
 const {ja,en}=clues[id as keyof typeof clues]
 return {...site,label:t(ja[0],en[0]),notice:t(ja[1],en[1]),hint:t(ja[2],en[2])}
}
