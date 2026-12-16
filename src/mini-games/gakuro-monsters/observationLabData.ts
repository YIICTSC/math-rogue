import type {Save,Wild} from './biology'
type Caption=readonly [ja:string,en:string]
type Pair={
 a:Wild;b:Wild;title:Caption;clue:Caption;evidence:'A'|'B'|'AB'
 finding:Caption;leap:Caption;reason:Caption
}

// The evidence is read from Survey.observationNote by the view. These are
// interpretations of those field notes, not observations added to the save.
const studies:readonly Pair[]=[
 {a:'leaf',b:'silk',title:['露のゆくえ','Dew collectors'],clue:['糸に露が集まったのは？','Which collected dew on silk?'],evidence:'B',
  finding:['露の集め方がちがう','They collect dew differently'],leap:['どちらも芽に露を運ぶ','Both water sprouts'],
  reason:['芽に運んだ記録は A だけ。B は糸に丸い粒ができたところまで。','Only A brought dew to a sprout. B had drops on silk.']},
 {a:'ember',b:'aqua',title:['岩と川の返事','Rocks and rivers'],clue:['遠くから火花の返事が届いたのは？','Which received a spark in return?'],evidence:'A',
  finding:['足踏みのあとに火花の返事があった','A spark followed the footfalls'],leap:['泡も火花も仲間への合図だ','Both bubbles and sparks signal friends'],
  reason:['B の泡は眠る場所。合図に使った記録はないよ。','B slept inside a bubble. No signal was recorded.']},
 {a:'glint',b:'spore',title:['森で待つと','Waiting in the forest'],clue:['暗くする、または静かにすると、変化があったのは？','Which changed in the dark or quiet?'],evidence:'AB',
  finding:['明るさと音に分けて、もう一度調べたい','Test light and sound separately next'],leap:['どちらも暗くしないと動かない','Both only move in darkness'],
  reason:['A は明かり、B は足音を変えたね。両方に同じ条件を試したわけではないよ。','A tested light; B tested footsteps. The conditions differed.']},
 {a:'ripple',b:'reed',title:['川の速さ','River speed'],clue:['速い流れでえさを待っていたのは？','Which waited for food in fast water?'],evidence:'B',
  finding:['記録した場所の流れの速さがちがう','The two spots had different currents'],leap:['どちらも急流でしか食べない','Both eat only in rapids'],
  reason:['A が鳴ったのはゆるい流れ。食べる場面はまだわからないね。','A chimed in slow water. Its feeding was not observed.']},
 {a:'geode',b:'mole',title:['穴への手がかり','Hidden holes'],clue:['穴を見つけた記録は？','Which notes mention a hole?'],evidence:'AB',
  finding:['しま模様とつめあとが手がかりになった','Stripes and claw marks were clues'],leap:['同じ個体が両方の穴を掘った','One animal dug both holes'],
  reason:['穴の見つけ方はわかるけど、掘ったところは見ていないよ。','Both holes were found, but nobody saw who dug them.']},
 {a:'spark',b:'coil',title:['電気の通り道','Electric paths'],clue:['電球を通らない近道を調べたのは？','Which tested a shortcut around the bulb?'],evidence:'A',
  finding:['電球を通り、電池まで戻る道を試したい','Try a loop through the bulb and back'],leap:['どんな近道でも電球はつく','Any shortcut will light the bulb'],
  reason:['A では電球を通らないとつかなかった。B の戻り道も参考にしよう。','A bypassed the bulb and it stayed dark. B shows a return path.']},
 {a:'spring',b:'cinder',title:['保温箱の目盛り','Warmth dial'],clue:['目盛り５か６で足あとが光ったのは？','Which left glowing tracks at 5 or 6?'],evidence:'B',
  finding:['反応が出た目盛りは重ならなかった','The recorded dial ranges do not overlap'],leap:['目盛り４では両方が反応する','Both respond at 4'],
  reason:['A は２か３、B は５か６。４でどうなるかは別に試そう。','A: 2 or 3. B: 5 or 6. Test 4 separately.']},
 {a:'fluff',b:'floe',title:['氷の上の移動','Ice travel'],clue:['雪だまりで止まったのは？','Which stopped at a snowdrift?'],evidence:'A',
  finding:['止まる場所と渡る場所では目印がちがう','Stopping and crossing have different clues'],leap:['雪だまりに石を当てると橋になる','A stone on a snowdrift makes a bridge'],
  reason:['橋ができたのは B の浅瀬だよ。A の雪だまりとは別の場所だね。','The bridge was at the shallows in B, not the drift in A.']},
 {a:'wisp',b:'veil',title:['三角の向き','Triangle directions'],clue:['三角の記号が登場する記録は？','Which notes include a triangle?'],evidence:'AB',
  finding:['三角は向きで意味が変わる','A triangle changes meaning when flipped'],leap:['三角はどちらも水を表す','Both triangles mean water'],
  reason:['A の△は芽、B の▽は水。形だけでなく向きも写そう。','△ means sprout in A; ▽ means water in B. Copy the orientation too.']},
 {a:'scale',b:'fang',title:['水と遺跡','Water and ruins'],clue:['水がないときに岩を押したのは？','Which pushed a rock when dry?'],evidence:'A',
  finding:['水を引かせる所と、流す所がある','One spot needed draining; another needed flow'],leap:['水を全部抜くと門の星が光る','Drain all water to light the gate'],
  reason:['A の岩は水が引いた時。B の星は急流で水車が回る時だよ。','A: the dry path. B: the wheel turned in fast water.']}
]

export function observationPairs(s:Pick<Save,'seen'|'observed'>){
 const recorded=(id:Wild)=>s.seen.includes(id)&&s.observed.includes(id)
 return studies.filter(p=>recorded(p.a)&&recorded(p.b))
}
