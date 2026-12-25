import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

const bundle = await build({
  stdin: {
    contents: [
      'export * from "./src/mini-games/after-school-rush/catalog";',
      'export * from "./src/mini-games/after-school-rush/engine";',
      'export * from "./src/mini-games/after-school-rush/rushRotation";',
      'export * from "./src/mini-games/after-school-rush/originals/index";',
      'export * from "./src/mini-games/after-school-rush/direction";',
    ].join('\n'),
    resolveDir: process.cwd(),
  },
  write: false, bundle: true, platform: 'node', format: 'esm',
});
const { CATALOG, RUSH_ENTRIES, RUSH_ORIGINAL_ENTRIES, ORIGINAL_CHAPTERS, THEMES, castFor, rushCategory, rushActionRuleGroup, soundFor } =
  await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));

// Shared rules from physics.ts. A family OR a new setting is not proof of an
// independent game. In particular bat/rally share input and hit validation.
const families = {
  run: ['走路予測', 'run', '出口へ到達'], hurdles: ['障害の高さ・接近', 'hurdles', '跳ぶ／くぐる。移動量を満たして生存'],
  climb: ['足場・着地点', 'climb', '上段の目標に到達'], catch: ['落下点予測', 'catch', '落下物の高さ・横位置と捕獲窓が一致'],
  collect: ['回収経路', 'collect', '指定数に接近して回収'], dodge: ['危険軌道', 'dodge', '移動距離を満たして生存'],
  aim: ['追尾と照準', 'aim', '照準内で命中を重ねる'], timing: ['重なりの瞬間', 'timing', '目印が判定窓に来たとき操作'],
  balance: ['傾きの先読み', 'balance', '移動量を満たし傾きを限界内に維持'], push: ['荷物との位置関係', 'push', '荷物を目標枠へ'],
  flap: ['上下制動とすき間', 'flap', '飛行の危険をかわして生存'], duel: ['間合い・敵の予備動作', 'duel', '当たる距離と向きで必要回数攻撃'],
  throw: ['放物線の予測', 'throw', '角度・力を決め投げた物を目標に通す'], rhythm: ['拍と左右', 'rhythm', '該当レーンを拍に合わせる'],
  chase: ['動く対象との間合い', 'chase', '追いついてつかむ'], brake: ['停止位置の予測', 'brake', '停止枠で一定時間静止'],
  sweep: ['範囲と危険の重なり', 'sweep', '掃除の範囲内で指定数を除去'], carry: ['持ち上げ・安全経路', 'carry', '荷物を運び届ける'],
  bat: ['球の到達・打点', 'pitch-return', '到達窓に合わせて打ち返す'], rally: ['球の到達・打点', 'pitch-return', '到達窓に合わせて打ち返す'],
  soccer: ['守備の進路と射線', 'soccer', 'ボールを運び、射線を通して得点'], golf: ['打球方向・二段階ゲージ', 'golf', '方向・力・精度を合わせ、着地点を合わせる'],
  kart: ['進路と速度', 'kart', '障害を避けながら必要距離を走破'], parry: ['予備動作と反撃解禁', 'parry', '攻撃を受け流してから追撃'],
  grapple: ['到達圏・離す位置', 'grapple', '手の届く係留点を使い対岸の床へ'], fishing: ['追尾と糸の張り', 'fishing', '魚に合わせて巻き、進捗を満たす'],
  mining: ['採掘順と危険範囲', 'mining', 'ひび入れまたはまとめ砕きで結晶を回収'], volley: ['落下点と二段階操作', 'volley', '受けた後に上がった球を打つ'],
};
const specials = {
  keyhole: ['図形の欠けを照合', '欠けに合う形を選ぶ', '異なる形を選択・時間切れ'],
  'lost-name': ['条件の交差', '星あり・丸帽子なしの候補を選ぶ', '条件違いを選択・時間切れ'],
  'after-class-roll': ['見なかった数字を保持', '出なかった番号を選ぶ', '番号違い・時間切れ'],
  'memory-cover': ['中央の記号を保持', '閉じる前に見た中央の記号を選ぶ', '記号違い・時間切れ'],
  'high-five': ['二者の合流予測', '合流したタイミングを2回とらえる', '判定窓外の入力・時間切れ'],
  'lens-focus': ['本番と予告を区別し、図形とルールから押すか待つか判断', '押す合図に1回入力し、待つ合図は入力なしで通過', '早押し・待つ合図への入力・押す合図の見送り'],
  'quiet-zone': ['足音の合計と禁足セル', '禁足を避け、足音の予算内で3歩', '禁足・音量超過・時間切れ'],
  'bar-count': ['異なる長さの組合せ', '異なる2枚を選び長さの和を4にする', '同じ長さ・和の不一致・時間切れ'],
};

const nativeRules = {
  'hopper-spire-pilot': {
    id:'hopper-depth-jump', inputs:'十字キー／矢印・WASDで移動。A・B／Z・Xで休止・再開',
    decision:'奥から近づく足場に着地し、自動で跳ねる勢いを保つ',
    clear:'元のHopperコアで2点到達', miss:'落下・時間切れ',
    course:'元の奥行きのある自動跳躍。短編はラウンド種、図鑑は連続プレイ',
    art:'オリジナル128×64の踏み板と風森こはる。元ゲームの画像・音源なし',
  },
  'pocket-breakout-v': {
    id:'breakout-v-native', inputs:'上下／矢印でラケットを動かす。完全版ではA・Bで開始',
    decision:'球の反射位置を読みラケットの面に合わせ、結晶へ返す',
    clear:'元のBreakout‑Vコアで結晶を1個破壊', miss:'全5球を失う・時間切れ',
    course:'Rushは等速・初期50結晶。図鑑では原作の盤補充と速度設定',
    art:'オリジナル128×64の結晶コート。元ゲームの画像・音源なし',
  },
  'pocket-hollow-seeker': {
    id:'hollow-seeker-native', inputs:'左右／矢印で長押し移動。完全版ではA・Bで再挑戦',
    decision:'進行とくぼみへの退避を両立し、洞窟が閉じる前に身を守る',
    clear:'元のHollow Seekerコアで12点以上を取り、最初の閉鎖を生き延びる', miss:'洞窟に押しつぶされる・時間切れ',
    course:'Rushは固定種の最初の閉鎖。図鑑は連続する閉鎖と記録狙い',
    art:'オリジナル128×64の洞窟と生物部の先輩。元ゲームの画像・音源なし',
  },
  'pocket-flappy-ball': {
    id:'flappy-ball-source-gates',inputs:'A・B・上下／Z・X・矢印で羽ばたく',
    decision:'固定小数点の重力とすき間に合わせて、上昇と落下を調整',
    clear:'元のFlappy Ballコアで門を1つ通る',miss:'門や床との衝突・時間切れ',
    course:'Rushは再現できる固定種。図鑑では5門ごとに狭まる連続コース',
    art:'オリジナル128×64の魔法便と門。元ゲームの画像・音源なし',
  },
  'pocket-waterline': {
    id:'waternet-native-connectivity',inputs:'十字キーで管を選び、Aを離して回転',
    decision:'水の届く向きと管の接続を読み、全25マスへ通水させる',
    clear:'元のWaternet由来の判定で25マス全てに通水',miss:'制限時間切れ',
    course:'Rushは固定のとてもやさしい回転問題。図鑑は回転・スライド・複合・ランダム',
    art:'オリジナル128×64の水路とかな。元ゲームの画像・音源なし',
  },
  'pocket-pawn-path': {
    id:'pawn-path-native-fragile-tiles',inputs:'Aで出発し、十字キー／矢印で一歩ずつ移動',
    decision:'崩れる床を踏み抜く前にルートを選び、旗の点灯状態を読む',
    clear:'元のPawn Path由来の判定で3本の旗をすべて点灯',miss:'元の判定で体力消失・時間切れ',
    course:'RushはCLASSIC最初の独自盤。図鑑は全36コースとENDLESS',
    art:'オリジナル128×64の学園マップと旗。元ゲームの画像・音源なし',
  },
  'pocket-cloudgarden': {
    id:'cloudgarden-native-rain-sprouting',inputs:'十字キーで移動、Bで雲',
    decision:'雨を当てる位置と回数を見極め、土を適度に湿らせる',
    clear:'元の雨と土の判定による最初の発芽',miss:'枯れ・原作の敗北または時間切れ',
    course:'Rushは固定種で発芽1件、図鑑は開花・得点・風を備えた元の継続プレイ',
    art:'学ロ雨雲庭園の独自128×64描画。元ゲームの画像・音源なし',
  },
  'pocket-rooftop-rescue': {
    id:'rooftop-rescue-native-rope-dropoff',inputs:'Aで開始、左右で屋上、上下でロープ',
    decision:'救助対象の屋根まで移動してロープを下ろし、拾い上げて右端へ運ぶ',
    clear:'元のスコア判定が搬送完了1件を加算',miss:'元の敗北または時間切れ',
    course:'Rushは固定種で最初の搬送、図鑑は1人を超えて継続。元棚Action/rooftop.hex',
    art:'魔法科の街と機体の独自128×64描画。元ゲームの画像・音源なし',
  },
  'pocket-maze-rider': {
    id:'maze-rider-native-multifloor-gates',inputs:'Aで開始・十字キーで一歩ずつ',
    decision:'片道の門とスイッチを見極め、階段を行き来して部品を揃える',
    clear:'元コード判定で部品5個を収集',miss:'時間切れ。勝手に体力は減らない',
    course:'Rushは最初の2階層迷路、図鑑は独自配置の8迷路',art:'学園一輪車の独自128×64描画',
  },
  'pocket-joinery': {
    id:'joinery-native-polyomino-fit',inputs:'十字キーで移動、Bでつまむ/置く、Aと方向の同時押しで回転/反転',
    decision:'木片の向きを変え、枠の隙間に合わせる',
    clear:'元コード判定で枠をすべて埋める',miss:'時間切れ。やり直し可能',
    course:'Rush専用固定盤と、図鑑の独自8盤',art:'学ロ組木ラボの独自128×64描画',
  },
  'pocket-light-greenhouse': {
    id:'laser-maze-native-light-trace',inputs:'十字キー、Aで鏡回転、Bで光線',
    decision:'鏡の角度と屈折の向きを読み、全ての芽を照らす',
    clear:'元コードの光線追跡で対象を全点灯',miss:'Rush時間切れ',
    course:'Rushは初面、図鑑は全独自温室コース',art:'学園・光の温室の独自LCD造形',
  },
  'pocket-starcross': {
    id:'picross-native-line-clues',inputs:'十字キー、Aで点灯、Bで×、方向で連続操作',
    decision:'行と列の数字から、星の配置を論理で一つずつ確定',
    clear:'元コードの行列判定がすべて一致',miss:'Rush時間切れ',
    course:'Rushは一意解5×5、図鑑は5×5〜12×12の独自12面',art:'学ロ星読みパズルの独自星座とLCD',
  },
  'pocket-research-rally': {
    id:'arduracer-native-held-pedals',inputs:'Aで加速、Bでブレーキ・後退、左右で操舵',
    decision:'カーブで慣性を読み、方向つきゲートを順番に通過',
    clear:'実走行で元ルールの2ゲート達成',miss:'Rush時間切れ',
    course:'Rushは校庭周回2ゲート、図鑑は独自全6サーキット',art:'学園試験車と俯瞰道路の独自LCD',
  },
  'pocket-montana': {id:'montana-card-native-gaps',inputs:'Aで開始・移動決定、十字キーで札を選ぶ',decision:'同じマークの一つ前か左端の2を探す',clear:'2・3・4を正しい場所に戻す',miss:'時間切れ',course:'初面共有、全6独自山＋フリープレイ',art:'独自カード文庫のLCD'},
  'pocket-pocketchi': {id:'pocketchi-native-duel-window',inputs:'Bで対戦、A/Bで動く針を止める',decision:'光るひし形に針を合わせる',clear:'実対戦で1勝',miss:'時間切れ',course:'同じ初戦と全7章の育成版',art:'独自ポケットチLCD'},
  'pocket-ardu-skiing': {id:'ardu-skiing-native-gate-clearance',inputs:'Aで開始、左右の長押しで滑走',decision:'旗門の合間へ位置を合わせる',clear:'実旗門3つ中2つ以上を通過',miss:'通過不足または時間切れ',course:'初コース3旗門と全6独自コース',art:'雪原と旗門の独自LCD'},
  'pocket-lagunita-lakeshore': {id:'lagunita-lakeshore-population-projects',inputs:'左右で場所を歩き、上下で建物を選ぶ。Aで建設、Bで町の報告',decision:'人口と建物完成の両方で次の施設が開放。住居と食料をそろえ、建てる順番を決める',clear:'住人6名と建設が完了した図書室1つ',miss:'26秒のRush時間切れ。見て回るだけでは図鑑は解放されない',course:'独立の26秒試遊、本編は新規8地区と個別練習・記録・続き',art:'新しい岸辺・建物のドット絵、かなと英語、任意の配色と新規シンセ音'},
  'pocket-buck-clockwork': {id:'jaychugstein-buck-clockwork',inputs:'十字とA/Bから合図と同じものを一度だけ押す',decision:'表示されてから押す。押しっぱなしは無効。8回連続正解でミスを一つ回復',clear:'体験版は正解8回',miss:'ミス3回または26秒の時間切れ。表示前の長押しのみと未入力は図鑑未発見のまま',course:'独立した8問体験と新規8ラウンド、全編の保存・ペース別スコア。標準／ゆっくり2段階',art:'新規のぜんまいロデオ・祭りのドット絵、かな/英語LCD、色に頼らない合図と効果音'},
  'pocket-trolly-fish-lantern-current': {id:'team-arg-trolly-fish-lantern-current',inputs:'上下で飛行。Aで能力切替、Bで一時能力を使用',decision:'光の箱と尾根を見分け、次の箱へ高度を合わせながら能力を温存する',clear:'光の箱を4つ連続で届ける',miss:'尾根で耐久を使い切るか22秒で終了。飛行・能力使用だけでは図鑑を開かない',course:'独立の短い風便＋新作8便。図鑑で開いたルートとベストを別保存',art:'新作の風便と光の箱、かな・英語LCD、2配色、学習ローグの音量に連動する新作効果音'},
  'pocket-downdraft-shaft': {id:'tonym128-downdraft-lantern-shaft',inputs:'左右を押して横移動、Aの一押しでジャンプ、B長押しで急降下',decision:'力ゲージを温存しながら点線の足場を急降下で割る。連続急降下で落ちすぎないよう、固い足場へ着地',clear:'2つの点線の足場を割り、矢印の出口に着地',miss:'落下して残りが0、または28秒の時間切れ。移動・ジャンプ・割らない急降下では図鑑を開かない',course:'新規の固定試遊＋独立8区画、速度選択・個別ベスト保存',art:'独自の坑道・救助ランタン・かな/英語LCD。音量と減動き設定を尊重。色に依存しない記号'},
  'pocket-pixelportal-tidal-arches': {id:'jaguile6-pixelportal-tidal-arches',inputs:'左右で移動、Aまたは上でジャンプ。Bで部屋をやり直す',decision:'二重線の門は上下の勢いを保ち、山形の門は反転する。転送の直前に落ちるか跳ぶかを考える',clear:'門を通って光を拾い、右の出口に入る',miss:'谷底へ落下、または22秒の時間切れ。入口側の移動・ジャンプ・リセットだけでは図鑑を開かない',course:'固定の独立試遊と新規8部屋、続きの保存',art:'独自の研究員、門、かな・英語LCD、ゲーム内設定に従う新作効果音'},
  'pocket-jelliboi-lantern-tide': {id:'freezingsnail-jelliboi-lantern-tide',inputs:'十字キーで向き、Bでひと泳ぎ。成体ではAを長押しして潜る',decision:'頭を魚から離し、下の触手で真珠を取る。育つと操作が変わる',clear:'真珠をそろえ、右側の光の門をくぐる',miss:'クラゲの体が魚に接触、または22秒の時間切れ。受け身の成長やその場での空振りは図鑑を開かない',course:'成長途中からの専用試遊。完全版は幼生から始まる4段階と新規8潮路、続きの保存',art:'新規の深海・クラゲ・真珠のドット絵とかな・英語LCD'},
  'pocket-microtd-garden-lab': {id:'drummyfish-microtd-garden-lab',inputs:'十字キーで空き地・項目を選ぶ。Aで開く・購入・波開始、Bで閉じる',decision:'札を置く費用、インクの通り道、札の効果・強化の組み合わせを考える',clear:'2回のインクの波を受け止め、庭園を守る',miss:'全耐久を使い切るか26秒で終了。購入・メニュー・波開始だけでは図鑑は解禁しない',course:'専用2波の試遊と、新規6庭園の完全版。個別スコア・通常/ゆっくり・進行を保存',art:'学ロ 星の庭園の独自 128×64 LCD、かな/英語・白黒/カラー・独自効果音。元画像・音源・マップなし'},
  'pocket-ardubuggy-lunar-relay': {id:'nononano-ardubuggy-lunar-relay',inputs:'右で加速、左で減速、Bの一押しでジャンプ、Aで測定',decision:'四角は地上、ひし形は空中、縞門をゆっくり通り測定。暗い溝は跳び越す',clear:'目印を3つ測定し、溝を1つ以上越え、ゴールに到着',miss:'測定やジャンプの条件を満たさずゴール、車体の損傷、または22秒のRush時間切れ。空振りは解禁対象外',course:'固定の短い体験と新しい完全版8区画。図鑑でコースとベストを保存',art:'オリジナルの月面車・調査機器・粉塵、かな/英語のLCD、2配色と新規効果音'},
  'pocket-fast-aurora-circuit': {id:'byron-fast-aurora-angular-gates',inputs:'左右で操舵、Aで減速、チャージ後にBで加速',decision:'通れるリングの角度に機体を合わせる。チャージ帯を通って貯めた分だけブースト',clear:'ゲート3つ以上とチャージ1回を達成してゴール',miss:'耐久を失う、または条件不足のままゴールするとミス。ブレーキや空のBのみでは図鑑を開かない',course:'独立した短い5リング試遊と全8コース、続きとベスト保存',art:'新規オーロラトンネル・小型艇・リング表現と効果音、かな/英語LCD、2配色'},
  'pocket-farkle-classroom-dice': {id:'ppot-farkle-classroom-dice',inputs:'十字キーで目を選び、Aで選択または確定。Bで得点表',decision:'1や5の単独点、同じ目、連番、ペア3組を見比べる。得点の記録か残りの振り直しを選ぶ',clear:'2回・18秒内に合計450点以上をノートに記録',miss:'得点不足または18秒。閲覧や選んだだけでは解放せず、点の記録か有効な再振りが必要',course:'2回の短編と独立した全6課題・各3回・続きと最高点保存。賭けなし',art:'独自の放課後の算数ノートと見やすいサイコロ。2配色、かな・英語LCD、専用音'},
  'pocket-poop-panic-puddle-park': {id:'inajob-poop-panic-puddle-park',inputs:'十字キーで移動し、紙や羽に近づくと自動で拾う。Bで説明',decision:'散らかった場所を見つけ、短い道で片づける。動くだけでは解放しない',clear:'9秒のあいだ広場を保ち7つ片づける',miss:'残る物の数が上限・終了時に目標未達・外枠10秒で保護停止',course:'独立した短編、全編6広場と独立保存',art:'学校のどうぶつ広場、紙・羽・麦わら、かな・英語LCDと専用片づけ音'},
  'pocket-shadow-breeze-mail': {id:'team-arg-shadow-breeze-mail',inputs:'Bでジャンプ、Aでしゃがむ。空中でのしゃがみ込みなどは不可',decision:'荷箱を飛び越え、旗をしゃがんでくぐる。風のしるしに触れると元気が戻る',clear:'新規の短い配達路で荷箱・旗を3つ完全回避し、手紙を届ける',miss:'元気が尽きるか、回避数を満たさず16秒。空振りや回復だけでは図鑑を解放しない',course:'短編1面と、背景や配置の異なる完全版8コース。最高点・次の配達先は別に保存',art:'独自の風車庭園と配達員、かな/英語の128×64 LCD、2配色と新規効果音。元ROM・画像・音源・マップ不使用'},
  'pocket-hashi-star-waterway': {id:'sebastian-nowozin-hashi-star-waterway',inputs:'左右で橋、上下で3つ移動。Aで橋を足し、Bで取り除く',decision:'数字の本数を満たし、同じところに2本まで。橋を交差させず、すべての島を結ぶ',clear:'4つの島を1つのつながりにする',miss:'26秒の時間切れ。選択、空の橋、島を完成させない仮置きだけでは図鑑に出ない',course:'新規の短編1面と全編12面、続きとベストを保持',art:'学ロの水路、輪郭と1・2本の橋、2配色、かな・英語の128×64液晶、専用音'},
  'pocket-starlamp-beat-lab': {id:'starlamp-beat-lab',inputs:'星灯に合う形の十字キーやA・Bを線のタイミングで押す。色だけに頼らない',decision:'通常・ゆったり判定。見た目でも拍が分かり、同時押しの曲にも挑戦',clear:'短編8灯のうち6灯。曲の終わりに判定',miss:'必要数未達。押しっぱなし・早押し・違うレーン・練習では図鑑に出ない',course:'約7秒の短編と全6曲。練習、曲ごとの解放、続き・最高点を独立保存',art:'星灯工房の新規ピクセル画・譜面・伴奏と効果音。2:1かな/英語LCD、モノクロ対応'},
  'pocket-rain-garden-relay': {id:'ppot-rain-garden-relay',inputs:'雨粒の真下へ左右で移動。端の苗床の▼が出たらAか外向き。Bは右移動',decision:'水筒の容量と苗床ごとの受け入れ時刻を見て運ぶ。光だけでなく▼・砂時計と水の数で判断',clear:'左右両方の苗床に水を届ける',miss:'短編25秒、RUSH側の安全1秒込み26秒。移動・受け取っただけ・空や閉じた苗床に送っただけでは図鑑に出ない',course:'短編とは別に雨量・育成目標・受け取り時刻が異なる8温室。独立した完全版で進行とベストを保存',art:'独自の温室、苗・雨粒・配達員、かな／英語の128×64 LCD、2配色とゲーム内効果音。元の図版・面・BGM・ROMなし'},
  'pocket-satellite-relay': {id:'freezing-snail-satellite-relay',inputs:'十字で回廊を進み、Bで2基の並びを変更。両方の枠に合わせて点灯がそろったらA',decision:'岩を避けて局へ向かい、横・縦・斜めを選んで2基の追従を待つ。輪郭でも接続条件がわかる',clear:'短編の2局で接続を確定し、信号をつなぐ',miss:'26秒制限。移動、並び変更、違う位置や形でのA、合わせて待つだけでは図鑑に出ない',course:'短編の独立回廊と、時間無制限の8回廊。得点・次の回廊は完全版で保存',art:'架空の星・衛星・中継局、独自BGM・効果音、かな／英語128×64 LCD。元の位置、図版、面、ROM、音楽なし'},
  'pocket-library-book-relay': {id:'brian-smith-forest-trader-library-rules',inputs:'十字で歩く。Aで本を取る・同じ形の台に届ける、Bで本を元の棚へ返す',decision:'持てる冊数と残り歩数を考え、三つの印で返却台を見分ける',clear:'短編で2冊を実際に返却',miss:'短編25秒、RUSHは26秒。歩数切れ、空振り、拾っただけ、違う返却台では図鑑に出ない',course:'独立した短編1部屋と完全版8部屋、続きとベストを保存',art:'新規の本棚・主人公・図書室・合図音、かな／英語、2配色。Forest TraderのMIT範囲の所持・受け渡し判定のみ'},
  'pocket-moonlight-mini-putt': {id:'bennett-ballentine-mit-moonlight-putt',inputs:'左右で狙い、上下で強さ。Aは離したときに打つ。Bでティーに戻る（＋1打）',decision:'砂・池・石垣とカップの位置を読み、カップの近くで球が十分ゆっくりになる強さを選ぶ',clear:'短編の2つのカップに入れる',miss:'28秒の短編（Rush側は最大29秒）、または7打の上限。狙う、打つ、外す、打ち直すだけでは図鑑に出ない',course:'独立した短編2ホールと、新作8ホール。完全版のみ、次のホールと最少打数を記録',art:'自作の月夜の芝生、輪郭・波・砂目で区別、かな／英語の128×64 LCD、専用効果音。2D MinigolfのMIT限定ルールのみ参照'},
  'pocket-lantern-circuit-courier': {id:'villanueva-mit-lantern-circuit-courier',inputs:'十字キーで行き先を選び、Aで移動。まだ光が届いていない灯台でB',decision:'航路と残りの光を読み、必要なら太陽の地点で一度だけ補給。灯台の形と光の残量で届け先を確認',clear:'短編の灯台2か所に光を届ける。最初の有効な点灯で図鑑を発見',miss:'短編24.5秒、Rush上限26秒。移動・補給・未点灯地以外でのB・到着のみでは発見しない',course:'独立短編1航路と独自の完全版8航路。完全版だけ次の航路と最高記録を保存',art:'独自の島と灯台、専用効果音、かな／英語128×64 LCDと2配色。Star HonorのMIT範囲の消費・通過判定のみ参照'},
  'pocket-observatory-lens-match': {id:'noobgeek-apache-observatory-lens-match',inputs:'十字の上下で高さ、左右で速さ。A長押しで伸ばし、枠に合ったら離す。Bで取り消し',decision:'レンズの高さと先端の長さを合わせ、粗く伸ばすか少しずつ合わせるかを決める',clear:'短編の星を2つ観測。高さと長さが揃った有効なAのリリースで初めて発見',miss:'3回失敗または21.5秒（Rush上限23秒）。長押し中、一致したまま取り消す、片方しか一致しない場合は発見しない',course:'独立短編1室と3つずつ測る完全版8室。進捗と最高点は完全版のみ保存',art:'オリジナルの天文台と装置、専用効果音、かな／英語128×64 LCDと2配色。Apache-2.0の伸長と解放の考え方だけを参照'},
  'pocket-frostglass-twin-dock': {id:'mrblinky-cc0-frostglass-twin-dock',inputs:'十字キーで滑る。Bで標本切替、Aで一手戻す（手数は戻らない）',decision:'壁・ざらざらの床・もう一つの標本で止まる場所を読み、丸と四角を対応する台に止める',clear:'短編で2つの標本を同時に正しい台に止める。最初の標本が正しい台に止まって発見',miss:'12手または22秒（Rush上限23秒）。通過だけ、違う形の台、切替、取り消しは未発見',course:'独立短編1室と時間無制限の完全版8室。完全版のみ次の部屋と最高点を保存',art:'独自の氷の標本室・かな／英語LCD・専用効果音。Dark StarのCC0範囲の停止と切替の概念のみ参照'},
  'pocket-quiet-moon-landing': {id:'williams-quiet-moon',inputs:'横移動、Aで下向き速度を抑え、Bで傾きを抑える',decision:'燃料・着陸台の幅・速度と傾き',clear:'静止画でなく着陸台への実接触と適正な速度・姿勢',miss:'台以外、過速度、姿勢不良、ホバリングは解放しない',course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:'オリジナル128×64ピクセル。MITのLunar Lander Artemis IVから接地判定のみを参考、原作素材なし'},
  'pocket-kitten-balloon-relay': {id:'obono-kitten-balloon',inputs:'左右で打ち返す位置を動かし、AとBで高い・低い反発',decision:'反発の高さと向きを調整',clear:'バウンドだけでなく輪を2つ通す',miss:'無関係な反発、片方だけ、風船を落とす、時間切れは解放しない',course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:'オリジナル128×64ピクセル。MITのChri-Bocchi Catから反発角度のみを参考、原作素材なし'},
  'pocket-star-number-grid': {id:'neil-star-number-grid',inputs:'十字でマス、Aで数字選択、Bで記入または消去',decision:'行・列・四角に同じ数を入れない',clear:'正しい2マスを埋めて星図を完成',miss:'重複、固定マス、途中消去や時間切れは解放しない',course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:'オリジナル128×64ピクセル。BSD-3-ClauseのSudoku-NBPから候補制約のみを参考、原作素材なし'},
  'pocket-prism-imprint-hall': {id:'obono-prism-imprint',inputs:'十字で移動、Bで自分のしるし、Aで押印',decision:'同じしるしの光で印に必要な光を集める',clear:'同じ光から取った印を2つ押し、出口に到達',miss:'通過、吸収、片方だけでは解放しない',course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:'オリジナル128×64ピクセル。MITのLasersからしるしと光の一致のみを着想。原作素材は使用しない'},
  'pocket-dusk-aviary-guide': {id:'ppot-dusk-aviary',inputs:'左右で係、上下で止まり木、Aで案内、Bで到着を遅らせる',decision:'左右の鳥の到着時刻と高さを別々に読む',clear:'実際に左右の鳥を選び、同じ組の両方を案内',miss:'早押し、別の止まり木、片方だけでは解放しない',course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:'オリジナル128×64ピクセル。BSD-3-ClauseのLion Tamerから左右の担当と接触タイミングのみを着想。原作素材は使用しない'},
  'pocket-sunset-tesserae-box': {id:'obono-sunset-tesserae',inputs:'十字で選択、Aで取り出し、Bで取り消す',decision:'同じ模様の隣接、重力、列詰めの連鎖を読む',clear:'すべての標本を実際に取り出し、箱を空にする',miss:'孤立、残った標本、時間切れでは解放しない',course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:'オリジナル128×64ピクセル。MITのSameGameから連結・落下・列詰めのみを着想。原作素材は使用しない'},
  'pocket-livewire-lantern': {id:'raccoon-livewire-lantern',inputs:'Aで光を出し、十字で飛行中に操作、Bで回収',decision:'同じ光を曲げて、順番通りに灯りへ導く',clear:'同じ飛行光を導き、指定順で灯り2つを通過',miss:'順序違い、片方だけ、回収や残機切れは解放しない',course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:'オリジナル128×64ピクセル。MITのCooties Attackから放った後の方位変更のみを着想。原作素材は使用しない'},
  'pocket-ebbtide-lock-survey': {id:'ebbtide-lock-survey',inputs:'Aで観測・出口。水門は矢印の向きだけ通れ、渡ると閉まる。閉まる前に観測しよう。Bで地図！',decision:'出入りの向きと水門が閉じる順を読む',clear:'実際に2つの観測を済ませて出口でA',miss:'片道を通るだけ、観測抜け、時間切れは解放しない',course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:'オリジナル128×64ピクセル。BSD-3-ClauseのDark & Underから特定の扉が通過後閉じる発想のみを着想。原作素材は使用しない'},
  'pocket-split-footwork': {id:'split-footwork',inputs:'Aは小さく、Bは大きくステップ。上下でレーンを合わせ、左右で微調整しながら交互の足でマットへ！',decision:'長短と左右の足、通るレーンを組み合わせる',clear:'指定マットに実際の交互ステップで到達',miss:'レーン違い、同時押し、長押しだけは解放しない',course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:'オリジナル128×64ピクセル。MITのAthleticBoyから新規入力と足の切り替えのみを着想。原作素材は使用しない'},
  'pocket-automaton-postcard-slide': {id:'automaton-postcard-slide',inputs:'十字で空きマスを動かし、絵をそろえよう。Bで見本、Aで一手戻せる。',decision:'空きマスの位置と絵柄を見比べる',clear:'絵はがきの全ピースを実際に並べなおす',miss:'見本表示、途中、空きマスの範囲外では解放しない',course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:'オリジナル128×64ピクセル。MITのSlide-XLから空きマスと隣接交換のみを着想。原作素材は使用しない'},
  'pocket-mist-canopy-lab': {id:'mist-canopy-lab',inputs:'観測は覆いを開けてA。霧が来るときはBを押し、覆いを使おう！',decision:'霧を防ぐ間と、覆いなしで観測する間を分ける',clear:'2地点の観測と実際の霧の防御をそろえる',miss:'覆いを掛けた観測、片方だけ、霧を防がないままでは解放しない',course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:'オリジナル128×64ピクセル。MITのToから露出・防護の別判定のみ（i4 Notice収録）を着想。原作素材は使用しない'},
  'pocket-fold-atlas-circuit': {id:'fold-atlas-circuit',inputs:'十字で境を一度ずつ渡り、出発点に戻ってA。Bで残りの境を確認。',decision:'同じ境を繰り返さずに巡って出発点に戻る',clear:'すべての境を一度ずつ渡り、戻ってAで確認',miss:'二度渡り、途中、確認忘れでは解放しない',course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:'オリジナル128×64ピクセル。MITのShattered Landsから隣の区画へ移る抽象的な着想。原作素材は使用しない'},
  'pocket-sunpatch-nap-nook': {id:'sunpatch-nap-nook',inputs:'席でBを押してお願いを聞き、合う設備へ行ってA。',decision:'お願いを聞いて適切な環境調整を選ぶ',clear:'2件の依頼を聞き、それぞれの正しい場所で実行',miss:'聞かずに変更、別の場所、片方のみでは解放しない',course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:'オリジナル128×64ピクセル。BSD-3-ClauseのTower of Painから場面の条件で働く指示だけを着想。原作素材は使用しない'},
  'pocket-market-trio-conveyor': {id:'market-trio-conveyor',inputs:'上下で出荷先を選び、Aで箱の順番を回す。左で加速、Bで一度だけ速度を落とせる。',decision:'移動中に並びと出荷先の両方を合わせる',clear:'2台とも実際に正しい並びとレーンで到着',miss:'一方だけ正しい、途中、1台だけでは解放しない',course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:'オリジナル128×64ピクセル。MITのRow Farmから離れた循環と行の指定だけを着想。原作素材は使用しない'},
  'pocket-warp-shuttle-sprint': {id:'warp-shuttle-sprint',inputs:'左右でかぎを動かし、Bで幅を合わせ、Aを長押しして通過の瞬間をとらえる。',decision:'連動する二つのフックと、接触中の保持を合わせる',clear:'3つの列を正しい幅・場所・保持時間で織る',miss:'片方だけ、短押し、待つだけでは解放しない',course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:'オリジナル128×64ピクセル。MITのPhosから操作確定のタイミングだけを着想。原作素材は使用しない'},
  "pocket-mosslight-breath-survey": {id:"mosslight-breath-survey",inputs:"十字で移動。苔でBを押すと移動中も空気が増える。印と出口ではA。",decision:"苔からの遅い空気補給を深い通路の移動に合わせる",clear:"二つの印を調べ、苔から離れて空気を受け、出口で実際にA",miss:"補給だけ、途中の印、出口に来ただけでは解放しない",course:'独立した短編1つと完全版8面。完全版のみ進行と記録を保存',art:"オリジナル128×64ピクセル。MITのGloveから残量の段階回復と消費の考え方のみ。原作素材は使用しない"},
  "pocket-sunbeam-crossing-guide": {id:"sunbeam-crossing-guide",inputs:"上下で友だち、左右で目印。Aで送り出し、Bで一時停止の合図。",decision:"待避する友だちと車の間隔を読んで別々に送り出す",clear:"短編で指定の友だち二人が実際に横断",miss:"目印だけ、車との接触、途中一人では解放しない",course:'独立した短編1つと完全版8面。完全版のみ進行と記録を保存',art:"オリジナル128×64ピクセル。MITのThe Social Distance Gameから移動中の接触と一時ガードのみ。原作素材は使用しない"},
  "pocket-kana-trail-tickets": {id:"kana-trail-tickets",inputs:"十字でことばを探し、Bで向きを変え、Aで切符に押す。",decision:"連なった文字を向きまで合わせて押す",clear:"二つの指定語を実際に押す",miss:"読むだけ、違う切符、向きが違う押印では解放しない",course:'独立した短編1つと完全版8面。完全版のみ進行と記録を保存',art:"オリジナル128×64ピクセル。MITのBananonsenseから連続した文字列の確認のみ。原作素材は使用しない"},
  "pocket-windowlight-photo-run": {id:"windowlight-photo-run",inputs:"十字でカメラを動かし、Bで近景・遠景。被写体が合ったらA。",decision:"流れる近景・遠景と動く被写体でピントを一致させる",clear:"指定の三つを本当に撮る",miss:"向きや焦点違い、物かげ、合わせただけでは解放しない",course:'独立した短編1つと完全版8面。完全版のみ進行と記録を保存',art:"オリジナル128×64ピクセル。MITのEvade 2から独立した奥行と接触の考え方のみ。原作素材は使用しない"},
  "pocket-ridge-rope-partners": {id:"ridge-rope-partners",inputs:"十字で足場を下見、Aで歩く、Bで交代。ロープが張ったら相棒を近づける。",decision:"別々に動く二人をつないだ、段差を含むロープのゆとりを読む",clear:"二人が同時に別々の見晴らし台に着く",miss:"足場が離れすぎ・予告だけ・片方の到着では解放しない",course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:"オリジナル128×64ピクセル。MITのHello Commanderから段差のコストと確定前の確認だけ。原作素材は使用しない"},
  "pocket-arcane-panel-bowl": {id:"arcane-panel-bowl",inputs:"十字でレーンと曲がりを調整し、Bで球を切り替えてAで投げる。",decision:"手前のパネルを折って道を開け、同じ曲がりで奥のパネルを狙う",clear:"二つの正しいパネルに球が本当に当たる",miss:"先に奥を狙う・球種違いやレール接触は解放しない",course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:"オリジナル128×64ピクセル。MITのPuck the Duckから本当の接触による一度限りの変化だけ。原作素材は使用しない"},
  "pocket-arrow-lift-courier": {id:"arrow-lift-courier",inputs:"十字で足場を歩き、Bで乗った矢印リフトを動かす。Aで地図を確認。",decision:"矢印で動く足場を実際に渡り、道のない区画へ荷物を運ぶ",clear:"指定の足場を乗り継いで荷を届ける",miss:"陸上での操作、水に直接移動、足場を一部しか使わない時は解放しない",course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:"オリジナル128×64ピクセル。CC0のPuzzle Bananaから矢印足場の小さな移動条件だけ。原作素材は使用しない"},
  "pocket-polaris-coil-ferry": {id:"polaris-coil-ferry",inputs:"十字で磁石を動かし、Aを押して引き寄せ・反発を起こす。Bで極を反転。",decision:"磁石の局所的な力と慣性を利用し、一対の荷物を別々の岸へ",clear:"短編で三対とも対応する桟橋へ本当に着く",miss:"片方だけ・力をかけすぎ・極性違いでは解放しない",course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:"オリジナル128×64ピクセル。MITのParticles' Segregationから相反する力による粒子の移動だけ。原作素材は使用しない"},
 "pocket-moonshade-clearance-hall": {id:"moonshade-clearance-hall",inputs:"十字で歩き、Bでかがむ・立つ。標本台で立ち、Aで印を押す。",decision:"低いアーチを実際に横断",clear:"二つの印を押す",miss:"引き返しやかがんだ押印は不可",course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:"オリジナル128×64・かな液晶・専用効果音。MITのCastle Boyから低い空間で立てない条件だけ。原作素材なし。"},
 "pocket-starhouse-lift-keeper": {id:"starhouse-lift-keeper",inputs:"十字で光の位置、Aで持ち上げ、Bを押しながら横へ運ぶ。",decision:"植木鉢を二段の梁から守って運ぶ",clear:"二鉢を本当に置き台へ届ける",miss:"梁に当たる・一鉢だけでは不可",course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:"オリジナル128×64・かな液晶・専用効果音。Apache-2.0のBeam ’Em Upから場に当てた物の浮上だけ。原作素材なし。"},
 "pocket-glaze-stamp-guild": {id:"glaze-stamp-guild",inputs:"十字で釉薬タイルを選び、Bと方向で入れ替える。Aで見本。",decision:"型の軸に三連を合わせる",clear:"二つの三連印を順に完成",miss:"軸違い・焼いたマスの再交換は不可",course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:"オリジナル128×64・かな液晶・専用効果音。MITのBEGEMMEDから隣接交換と連なり検出の発想だけ。原作素材なし。"},
 "pocket-echo-dial-receiver": {id:"echo-dial-receiver",inputs:"左右で周波数、上下で波のズレ。Aで微調整、Bを押して受信。",decision:"粗い調整と細かい調整を使い分ける",clear:"短編で三つの真の放送を拾う",miss:"周波数だけ・短いB・受信一つは不可",course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:"オリジナル128×64・かな液晶・専用効果音。MITのTeenyTankから粗い・細かい調整の切替だけ。原作素材なし。"},
 "pocket-saltwind-barter-ports": {id:"saltwind-barter-ports",inputs:"十字で小舟、Bで荷物、Aで港の交換や灯台へのお届け。",decision:"港の在庫と交換で変わる条件を読んで回る",clear:"二種類を持って灯台で実際に渡す",miss:"片方、通過、品切れ、違う品では開放しない",course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:"新作128×64、かな液晶と専用効果音。MITのPiracyから場所ごとの在庫と交換による所持品の変化だけ。原作素材なし。"},
 "pocket-specimen-scale-bench": {id:"specimen-scale-bench",inputs:"十字とAでおもりを置く。釣り合いを見てBを押し測る。",decision:"同じ重さでも距離を合わせ、本物の釣り合いを保つ",clear:"別々の標本を二つ正しく測る",miss:"重さだけ、短いB、片方では開放しない",course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:"新作128×64、かな液晶と専用効果音。MITのBalancing Actから相対的な質量だけ。原作素材なし。"},
 "pocket-sunbeam-marble-works": {id:"sunbeam-marble-works",inputs:"十字で向きとレーン、Bでばねを設定しAで落とす。",decision:"一度押したばねとビー玉の実際の行き先を読む",clear:"二つの受け皿へ順に実際に決める",miss:"皿だけ・ばねだけ・片方は開放しない",course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:"新作128×64、かな液晶と専用効果音。MITのCome On Downから落ちる球と入口レーンだけ。原作素材なし。"},
 "pocket-chalk-drift-relay": {id:"chalk-drift-relay",inputs:"十字で向き、Aで加速。Bを押してチョークを引きながらゲートを通る。",decision:"向きと横への勢いを維持してゲートを実際に通る",clear:"3か所に正しい横すべりのしるしを残す",miss:"通過だけ・チョークなし・片方は開放しない",course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:"新作128×64、かな液晶と専用効果音。MITのMotodrome Drifterから車の向きと持続する運動だけ。原作素材なし。"},
  'pocket-compass-turn-observatory': {id:"lorandil-mit-compass-turn-observatory",inputs:"十字で移動。Aで観測、Bで現在の方向対応を確認。",decision:"回転盤に実際に入るたびに十字の向きが変わる。同じ方向にしたいときは盤の外から入り直す。",clear:"方位が合った観測点を順に2か所記録。",miss:"向き・順番違いでインクを使い切るか、通常ラッシュで時間切れ。盤の上で止まるだけ、片方だけでは開放しない。",course:"独立短編と新作8観測所。完全版だけ次の部屋とベストを保存。",art:"描き下ろしの128×64液晶、かな／英語、2配色と専用効果音。Tiny Dungeon作者の限定したタイル侵入時の向き変更だけを参考。原作コード・素材・ROMなし。"},
  'pocket-star-lantern-escort': {id:"teamarg-mit-star-lantern-escort-roll",inputs:"十字で先導し、仲間には触れて合流。Aで早足、Bを押して待つ。",decision:"接触後も仲間は別々の位置を追ってくる。強い風で列を切らない経路と、列が追いつくまで待つ位置を選ぶ。",clear:"仲間2人が実際に観測マットに乗る。",miss:"列が3回切れるか通常ラッシュで時間切れ。先頭だけの到達、合流だけ、片方だけは開放しない。",course:"独立短編と新作8コース。完全版だけ次の場所とベストを保存。",art:"描き下ろしの観測会、仲間、128×64液晶と専用効果音。MITのVIRUS LQP-79から接触に伴う状態変化だけを参考。原作コード・素材・ROMなし。"},
  'pocket-thermal-specimen-trail': {id:"supersolik-mit-thermal-specimen-trail",inputs:"十字でカーソル、Bで旗、Aでマスを調査する。",decision:"数字が示す熱の数を旗で合わせて調査し、安全と確認したマスをつないで標本灯への道を作る。",clear:"正しい熱の数で調査したうえで、安全な道で2つの標本灯を結ぶ。",miss:"危険な熱源2か所を調べるか通常ラッシュの28秒切れ。旗・接続・調査のうち一部だけでは開放しない。",course:"独立短編と新作8盤面。完全版だけ次の盤面とベストを保存。じっくりは制限時間なし。",art:"新作の標本道、かな／英語128×64液晶と専用効果音。MITのMinesweeperから周囲の危険数と旗の照合という考え方のみ。原作コード・素材・ROMなし。"},
  'pocket-paperwing-formation': {id:"tako2-mit-paperwing-formation-lab",inputs:"十字で飛び、A・Bで左右の紙鳥への合図を切り替える。",decision:"左右の紙鳥がV字の位置にそろうまで待ち、編隊を保って動く撮影アーチを正しい向きに通る。",clear:"両翼の位置と編隊保持を満たし撮影アーチを2つくぐる。",miss:"失敗して残り3回を使い切るか、通常ラッシュで時間切れ。片翼、横を通るだけ、編隊解除、片方の通過は開放しない。",course:"独立短編と新作8飛行コース。完全版だけ先のコースと最短時計を保存。",art:"新作の紙鳥と夕空、かな／英語128×64液晶と専用効果音。MITのGalaxionから隊列の相対位置だけを参考。原作コード・素材・ROMなし。"},
  'pocket-icicle-tray-keeper': {"id":"ben-combee-icicle-tray-keeper","inputs":"十字で支えを選ぶ。Aで外す。Bと左右で受け皿を動かす。","decision":"上の列に支えが残っている氷は落ちない。先に受け皿を合わせる。","clear":"つららを3つ実際に受ける。","miss":"2つ落とすと失敗。一部を受けただけでは開放しない。","course":"独立短編と新作8棚。完全版で到達棚とベストを保存。","art":"新作の棚、かな／英語の128×64液晶と独自音。Apache-2.0のRavine Despoilerは抽象的能力概念のみ参考。原作素材なし。"},
  'pocket-campus-cart-survey': {"id":"joel-coster-campus-cart-survey","inputs":"十字で移動、Aで乗り降り、Bで記録。","decision":"車両の左右どちらかに空きがあれば降りられる。徒歩専用路を通って同じ停車位置へ戻る。","clear":"車両と徒歩で1か所ずつ記録し、同じ車両で車庫へ戻りB。","miss":"インク切れ、通常ラッシュ時間切れ。車庫に着くだけでは開放しない。","course":"独立短編と8観測路。完全版で次の道と最高点を保存。","art":"新作の校庭と車両、かな／英語128×64液晶。MITのSmall Theft Autoから左右の降車判定と停車状態のみ参考。原作素材なし。"},
  'pocket-constellation-junction': {"id":"ppt-bsd-constellation-junction","inputs":"左右で継ぎ口、上下で札。Aでつなぎ、Bで反転。","decision":"同じ印が両端にある札で横に枝を出す。向きと接続先に注意。","clear":"星の標識を両方つなぐ。","miss":"行き止まり、通常ラッシュ時間切れ。1つだけでは開放しない。","course":"独立短編と8盤。完全版で次の盤と手数を保存。","art":"新作の星座、かな／英語128×64液晶と独自音。BSD-3-ClauseのDominoesから印と分岐の概念のみ参考。原作素材なし。"},
  'pocket-pulse-rail-observatory': {"id":"obono-mit-pulse-rail-observatory","inputs":"Aで反転、Bで線路切替。十字でも上下や方向を選べる。","decision":"充電所と観測ゲートを順に通る。光っていると監視機が退く。","clear":"充電し、順に2つの正しい観測ゲートを通過。","miss":"接触で装甲切れ、通常ラッシュ時間切れ。最初のゲートだけでは開放しない。","course":"独立短編と8路線。完全版で次の路線と最高点を保存。","art":"新作の車両と監視機、かな／英語128×64液晶と独自音。MITのPaku Pakuから反転と追跡状態だけ参考。原作素材なし。"},
  'pocket-white-stair-model-room': {"id":"obono-stairs-sweep-model-shelf","inputs":"左右で歩き、上下でクレーン、Aで箱を落としBで観測を記録。","decision":"箱だけで棚を埋めて落とし、歩ける高さと観測順をそろえる。","clear":"棚を崩し、正しい高さで目印を二つ順に記録。","miss":"誤記録3回、通常ラッシュ時間切れ。","course":"短編と8つの模型室。完全版は進み具合を保存。","art":"独自の模型と専用音。OBONOのStairs Sweep（MIT）の棚の落下のみを参考。"},
  'pocket-reflection-club-relay': {"id":"retrobitcoder-bounce-alternating-aperture","inputs":"左右で台選択、上下で移動。左はA、右はBで実際に返球。","decision":"当てる位置を変え、中央のゲートを通す。反対側で受けるまで得点しない。","clear":"ゲートを通して反対側で受け、指定の連鎖を完成。","miss":"受け損ない2回、通常ラッシュ時間切れ。","course":"短編と8面の練習コート。完全版で進捗記録。","art":"独自のコート・光・音。Zachariah FalgoutのBounce（MIT）の反射と加速の考え方のみ。"},
  'pocket-climate-tray-lab': {"id":"shdwwzrd-rayne-cover-priority","inputs":"十字で移動。交換台でA、温室でB。","decision":"熱・冷気・水に合わせ、耐久のあるシートを二つの標本に割り振る。","clear":"種と苔を守って温室まで運び、納品。","miss":"どちらかの標本を失うか、通常ラッシュ時間切れ。","course":"短編と8つの実習。完全版はコースを保存。","art":"独自の標本と機材・音。RAYNE THE ROGUE（MIT）の防護層の優先だけを参考。"},
  'pocket-washi-crease-courier': {"id":"jaguile6-longcat-obstruction","inputs":"十字で進む。折り筋でA、しるしの順番を見て出口へ。","decision":"折ると境界が閉じるため、次のしるしに戻れる経路を先に考える。","clear":"しるし1→2の順に折り、ポストに手紙を届ける。","miss":"順違い、行き止まり、通常ラッシュの12秒切れ。途中操作では解放しない。","course":"独立短編と独自8面。全編の次の面とベストだけ保存。","art":"LongCat（MIT）の通路が恒久的に塞がる発想のみ。新作の盤面・液晶・音。原作コード・ROM・素材なし。","conceptOnly":true},
  'pocket-fan-door-conservatory': {"id":"press-play-on-tape-kwirk-swept-quarter-turn","inputs":"十字で移動。A/Bで扉を回す。扉の外ではBで苗を持つ・届ける。","decision":"扉の終点だけでなく、途中で掃くマスも空けてから回す。","clear":"扇戸を回し、苗を両方とも決められた場所へ運ぶ。","miss":"3回無理に回すか通常ラッシュの38秒切れ。出会いと得点は別。","course":"独立短編と独自8面。全編の次の温室・最高点・直前の面を保存。","art":"Kwirk（BSD-3-Clause）の回転中も通過マスを空ける発想のみ。新作の盤面・木製扇戸・音。原作コード・ROM・素材なし。","conceptOnly":true},
  'pocket-cloud-height-control': {"id":"ajsaucier-ardujudge-height-comparison","inputs":"上下で開口へ。雲と同じか上ならA、下ならB。右で通過。","decision":"雲の高さと開口を比較し、上下を合わせて正しい札を保持。","clear":"短編で2つ、全編で4つのゲートを実際に通過。","miss":"3回の着陸か通常ラッシュの22秒切れ。出会いと得点は別。","course":"独立短編と独自8航路。全編の個別得点・到達とベストを保存。","art":"ArduJudge（Apache-2.0）の比較とボタン判定の発想のみ。新作のグライダー・空・音。原作コード・ROM・素材なし。","conceptOnly":true},
  'pocket-greenhouse-switch-carts': {"id":"revlis64-creapawn-opposed-exchange","inputs":"十字で移動。Aで押す。矢印の場所でBを押すと台車が入れ替わる。","decision":"向かい合わせにして入れ替える地点と、苗の受け入れ場所へ向かう順番を考える。","clear":"指定の入れ替えを実行し、赤と青の苗を両方とも置き場に届ける。","miss":"誤った入れ替え3回か通常ラッシュの12秒切れ。交換1回だけではクリアにならない。","course":"独立短編と独自8面。全編の次の温室と最高点を保存。","art":"Creapawn（Apache-2.0）の対向交換という発想のみ。新作の台車・温室・音。原作コード・ROM・素材なし。","conceptOnly":true},
  'pocket-skybridge-sort-sprint': {"id":"marggines-street-racer-deck-pace","inputs":"上下で段、左右で位置。A/Bで加減速。荷札の速度表示に合わせよう。","decision":"段や車線を選び、荷札それぞれの速度帯を読む。","clear":"2つの荷札を読み取り76点以上で完走。","miss":"荷札の読み落とし、得点不足、衝突3回、時間切れ。","course":"短編と8つのコース。完全版の次コースと記録を保存。","art":"独自の校内便コース・ルール・液晶・効果音。Street Racer (MIT) は加減速と走行位置による得点差の発想のみ。","conceptOnly":true},
  'pocket-word-specimens': {"id":"corruptio-term-twirl-reusable-rack","inputs":"左右で札を選ぶ。上で取り、下で戻す。Aで提出、Bで全戻し。","decision":"同じ札から、表示された長さの別々の言葉を組む。","clear":"重ならない2語を実際に提出。","miss":"重複では加点しない。違う言葉を3回提出、または時間切れ。","course":"短編と8つの札棚。日本語と英語は専用盤面・記録。","art":"独自の語彙・札棚・液晶。Term Twirl (MIT) は札を使い回すアナグラムの発想だけ。","conceptOnly":true},
  'pocket-komorebi-clinic': {"id":"revlis64-monpals-limited-care-supplies","inputs":"左右で歩き、上下で道具を選ぶ。A長押しで手当て、左棚でB補充。","decision":"症状に合う道具と残量を見て、補充の順を決める。","clear":"必要な分の手当てを行い、全員が休憩所へ入る。","miss":"用途違い3回または時間切れ。補充や部分手当てだけでは解放しない。","course":"短編1当番・完全版8当番と記録保存。","art":"独自の保健室・来室者・液晶・効果音。Monpals (Apache-2.0) は用途の異なる消耗品の発想のみ。","conceptOnly":true},
  'pocket-gear-rescue': {"id":"retrobitcoder-technomonkey-select-and-repair","inputs":"左右で移動、Bでジャンプ。光る修復口に向いてA。","decision":"予告を見て障害を避け、修復口の向き・高さ・開く時機に合わせる。","clear":"本当に異なる開口で2回修復が入る。","miss":"接触3回または時間切れ。早撃ちや向き違いは修復されない。","course":"短編と6体の独自ロボ選択。先に5体を直すと最後が開く。","art":"独自の工房・ロボ・液晶・効果音。TechnoMonkey (MIT) は選択の段階と二ボタン移動の発想だけ。","conceptOnly":true},
  'pocket-windtunnel-weather-courier': {"id":"bhspitmonkey-helii-wind-tunnel-lift","inputs":"Bを長押しで上昇、離すと下降。Aで減速。リングの中央を通ろう。","decision":"高度慣性と残り減速量を見て、測風リングの中心を通過する。","clear":"2つのリングを通り、機体を残して出口に到達。","miss":"リングの読み落とし、接触3回、時間切れ。","course":"短編と8つの風洞。完全版の次コースと記録を保存。","art":"独自の風洞・艇・測風リング・液晶・効果音。Helii（MIT）は押し続ける浮力と慣性の発想だけ。","conceptOnly":true},
  'pocket-wall-glow-skating': {"id":"karl-williams-omega-chase-wall-reflect","inputs":"十字で進む。Aで強く蹴り、光る印へ向けて壁に当たる。全部点灯したら、中央マットでBを押し続けて止まろう。","decision":"壁面の光る位置と反射後の勢いから、次の壁へ向けて進む。","clear":"順序どおりに壁を点灯し、中央のマットで停止。","miss":"誤った強い接触3回、または時間切れ。点灯だけでは勝利しない。","course":"短編と8つの練習コース。完全版の到達コースと記録を保存。","art":"独自のスケートリンク・標的・液晶。Omega Chase（MIT）の慣性反射と接触光の発想のみ。","conceptOnly":true},
  'pocket-display-shelf': {"id":"frank-van-de-ven-mastermind-match-count","inputs":"左右で場所、上下で飾り。Aで検品、Bで見直す。","decision":"位置が一致した数と印だけ一致した数から、ありうる飾りの順を絞る。","clear":"見本に完全一致する飾りを実際に検品する。","miss":"規定回数の検品失敗、時間切れ。重複した検品では消費も得点もなし。","course":"短編と8つの飾り棚。完全版の到達棚と記録を保存。","art":"独自の飾り・見本・論理パズル・液晶・効果音。Mastermind（MIT）の一致数算出の発想だけ。","conceptOnly":true},
  'pocket-waterlab-pulse-line': {"id":"glitsch3n-pipe-boy-water-pulse","inputs":"十字で移動、Aで次の管を置く、Bで水を1マス送る。ろ過槽と弁を通そう。","decision":"次の部品の向きと弁、フィルター、圧力を見て順序を決める。","clear":"ろ過槽と正しい向きの弁を通って容器に到達。","miss":"漏れで圧力を使い切る、時間切れ。到達だけでは足りない。","course":"短編と8つの実験室。完全版の到達室と記録を保存。","art":"独自の水質実験・フィルター・圧力・液晶・効果音。Pipe Boy（MIT）の管を順につなぐ発想だけ。","conceptOnly":true},
  'pocket-microcheckers-crown-path': {"id":"jez-swanson-microcheckers-mandatory-capture","inputs":"十字でカーソル。Bで駒と行き先、Aで解除。飛び越せる相手がいるときは必ず取ろう。","decision":"相手駒の飛び越し、連続取り、王冠の成長を読み、合法手だけ進める。","clear":"実盤で相手を詰ませるか全駒を取り、勝利する。","miss":"敗北、引分、時間切れ。連続取り途中では勝利しない。","course":"短編とCPU2難度、同端末2人対戦。完全版の実戦結果と記録を保存。","art":"独自の盤・駒・液晶、無音。MicroCheckers（MIT）の強制取り・昇格の発想だけ。","conceptOnly":true},
  'pocket-single-ennead-starcard': {"id":"jay-chan-single-ennead-edge-values","inputs":"札を十字キーで選び、Aで決定。空きマスへ移動してA。向かい合う辺の数が強ければ札を獲得。手札込みの多数で勝利。Bで札選択へ。","decision":"四辺の強弱と相手手札を読み、最後の多数を確保する。","clear":"実際の全配置後、手札を含めて相手より多く札を持つ。","miss":"敗北、引分、時間切れ。単独の捕獲だけでは勝利しない。","course":"短編と8対局、複数の辺ルールと記録を保存。","art":"独自の星札・カード盤・液晶、無音。Single Ennead（MIT）の辺の強さの発想だけ。","conceptOnly":true},
  'pocket-love-rush-heart-courier': {"id":"vampirics-loverush-code-only-heart-cloud","inputs":"十字で飛行。Aで光パルス、Bで停止・再開。ハートに光を当てないで。","decision":"ハートと雲を見極め、光をハートに当てず物資を集める。","clear":"短編で3ハート・1暗雲を実際に達成。","miss":"燃料またはシールド切れ、時間切れ。ハートだけでは勝利しない。","course":"短編と8つの空路、供給・風・記録保存。","art":"独自のハート・風・雲・液晶、無音。原典MITコード範囲の発想だけ。非商用の絵・音は使用しない。","conceptOnly":true},
  'pocket-cyber-symbol-grid': {"id":"filmote-cyberhack-fictional-alternating-symbols","inputs":"横→縦→横の順に符号を選ぶ。Aで記録、Bで目標確認。使ったマスは再利用できない。","decision":"架空の符号を横縦交互に選び、有限の記録枠で連続目標を完成する。","clear":"2つの連続符号目標を実際に完成し目標点に達する。","miss":"枠が尽きるか合法手がなくなる、時間切れ。選択済マス再利用不可。","course":"短編と10盤、難度別目標と完全版の記録。","art":"独自の符号、盤、液晶、無音。Cyberhack（BSD-3-Clause）抽象的交互選択の発想だけ。現実のITや認証・通信なし。","conceptOnly":true},
  'pocket-tres-number-tile-merge': {"id":"casey-gold-tres-one-cell-number-merge","inputs":"十字で全札を1マス移動。1と2、または同じ3以上が合体。動いた列の端に次の札。Aでルール、Bで閉じる。","decision":"一マスずつ札を移動し、1と2または3以上の同値札を合わせ、次札の入る端を読む。","clear":"実盤で12の札を作る。","miss":"合法手なしの詰み、時間切れ。無効方向は次札を消費しない。","course":"短編と8つの数札課題（12～192）、無限モード、完全版記録。","art":"独自の数札・LCD・盤面、無音。Tres（MIT）の移動・合体規則だけを参照。","conceptOnly":true},
  'pocket-obs-pulse-reversal': {"id":"ppot-obs-reverse-light-signals","inputs":"自動で上下に動く。Aで反転と送光が同時。光の空きがないときは待とう。","decision":"自動移動する架空の測光装置を反転させ、空きのある光を受信機に届ける。","clear":"実際の信号2個を受信機へ届ける。","miss":"霧の接触過多・信号不足・通常時間切れ。","course":"短編の2信号と8つの測光コース、完全版記録。","art":"独自の測光装置・霧・光信号・LCD、無音。架空で無害な信号機構、原典BSD-3の発想のみ。","conceptOnly":true},
  'pocket-bridge-builder-skyway': {"id":"core1024-late-bridge-length-and-crossing","inputs":"Aを長押しして橋を伸ばし、離して架ける。先端を対岸に合わせて自動で渡ろう。2回連続で渡ればクリア。","decision":"橋の伸びと対岸位置を見てボタンを離し、自動で安全に渡る。","clear":"正しい長さの橋を2回実際に渡る。","miss":"橋が短すぎる、長すぎる、通常時間切れ。","course":"短編2橋、完全版8橋連続・中央ボーナス・再挑戦記録。","art":"独自の連絡橋・校舎・LCD、無音。LATE: Bridge Builder（MIT）の長さ判定の発想だけ。","conceptOnly":true},
  'pocket-leword-vocabulary': {"id":"ppot-leword-position-clues","decision":"合法な5文字の言葉を提出し、位置一致・別位置・不在の手がかりから隠れた言葉を特定する。","clear":"実際の正解語を提出。","miss":"3語の誤答で終了、通常時間切れ。候補外は回数消費なし。","course":"日英9独自語彙テーマ、短3回・全8課題6回、再挑戦と記録。","art":"独自語彙・文字盤・LCD、無音。LeWord BSD3の文字位置・有限回数規則のみ。","inputs":"十字で文字を選びAで追加。5文字になったらAで提出。Bで消去、空欄でBは候補一覧。","conceptOnly":true},
  'pocket-tictaccurly-star-lines': {"id":"curly-tictactoe-defend-and-fork","decision":"敵の三連の脅威を止め、先に自らの三連を作る。","clear":"実盤の縦横斜めで星の三連。","miss":"敵三連・引分・通常時間切れ。","course":"短8盤の攻防、通常AI三難度・ローカル2人対局・記録と先手交代。","art":"独自星月・3×3盤・LCD、無音。TicTacCurly MITの三目規則のみ。","inputs":"十字で場所を選び、Aで星を置く。月より先に縦・横・ななめに3つをそろえよう。","conceptOnly":true},
  'pocket-bounce-gravity-observatory': {"id":"joshimuz-bounce-gravity-and-surface-seals","decision":"反発・慣性・減速と床/天井の逆重力を利用して印と出口へ。","clear":"床と天井の2印と出口に実接触。","miss":"熱面接触3回または通常時間切れ。","course":"短2変種・8独自重力コース、完全版記録。","art":"独自球・印・熱面LCD、無音。MITのPlayer.cppで確認した物理発想のみ。","inputs":"左右で加速、Bで制動。壁・床に当たった後Aでジャンプ。床・天井の印を2つ踏んで出口へ。","conceptOnly":true},
  'pocket-crate-terrace-workshop': {"id":"crates3d-terrace-rotation-and-push","decision":"立体床の高さ・回転視点・押す方向を読み、専用マーカーに箱を運ぶ。","clear":"実際に全箱を専用印へ配置。","miss":"戻せない低段への押し込みで詰み、通常時間切れ。","course":"短1個と8独自段差盤、完全版記録。","art":"独自立体工房・箱・LCD、無音。MIT原典READMEの事実ルールのみ独立実装、TI83著作系譜の元コード・素材・盤面不使用。","inputs":"十字：移動、A：視点回転、B＋十字：箱を押す（同じ高さか一段下）。","conceptOnly":true},
  'pocket-pipes-starlight-conduit': {"id":"ppot-pipes-disjoint-pair-route","decision":"各記号の端点を選び十字で実経路を引き、互いに交差しないよう別々のペアを接続する。","clear":"短編は2ペアすべてを実際に閉じて接続。","miss":"誤接触3回の自然敗北、通常時間切れ。","course":"短8変種と8独自水路（5×5～9×9）、進捗・途中復活・B消去。","art":"独自の形状水路・星の端点・LCD、無音。Pipes BSD3は端点接続の事実規則のみ。","inputs":"Aで端点を選び、十字で同じ印へ線を引く。Bで消去。交差・違う印にぶつかるとミス。3回で失敗。","conceptOnly":true},
  'pocket-lift-pulse-relay': {"id":"almost-pong-single-lift-moving-receivers","decision":"自動横移動と重力で進む球をAの短い浮力で調整、自動移動する受け台へ交互に当てる。","clear":"短編では4度の実接触を連続成功。","miss":"受け台を外す、床・天井への接触による自然失敗、通常時間切れ。","course":"短2変種・8独自の連続接触コースと完全版記録。","art":"独自浮力実験・受け台・LCD、無音。Arduboy MIT portの事実機構のみ、原作のコード/盤面/素材/表現不使用。","inputs":"Aだけで浮上。左右に動く受け台に4回連続で当てよう。","conceptOnly":true},
  'pocket-nightlight-inspection': {"id":"kmkroski-liteout-cross-inversion","decision":"固定5×5で十字5マスを反転、手数予算内で全消灯を達成。Bは盤面変化なしの予測表示。","clear":"実際に点灯0。","miss":"切替回数を使い切り点灯が残る自然敗北、通常時間切れ。","course":"可解最短手数生成、短編と8点検レベル、完全版記録。","art":"独自学校照明盤・形による区別・LCD、無音。Unlicense原典の事実規則のみ。","inputs":"十字：移動、A：中心と上下左右を反転、B：反転位置の確認。手数内に全消灯。","conceptOnly":true},
  'pocket-crystal-drift': {"id":"tiny-dash-gravity-digging-crystal-survey","decision":"掘った空間の上の結晶や石が重力で落ちるため、横押しと安全な移動で回収、巡回する生物に注意。","clear":"短編の4結晶をすべて実回収。","miss":"落石・落下結晶・巡回生物との接触、通常時間切れ。","course":"短編と8独自洞窟、完全版の洞窟解放・記録。","art":"独自洞窟・可読地形・LCD、無音。MIT Tiny Dash README記載の事実規則だけ。Boulder Dash表現・原盤面・コード/音/素材不使用。","inputs":"十字で土を掘り進む。落ちてくる石・結晶、巡回する生物に注意。横へ石を押せる。","conceptOnly":true},
  'pocket-prism-ball-lab': {"id":"diamonds-prism-ball-touch-pattern-and-seal","decision":"自動反射する球自体を慣性移動させ、指定の模様に変えて同じ模様の結晶に触れる。","clear":"結晶をすべて消し、最後の封印に実接触。","miss":"危険マスに接触を重ね、球を失う自然敗北と外部の通常期限。","course":"短編2模様、独自8ルーム、完全版記録。","art":"独自の球・結晶・実験室LCD、無音。MIT Arduboy版の狭い事実規則のみ、別作Mac/HP48由来のコード・絵・音楽・盤面を使用せず。","inputs":"左右で跳ねる球を操る。枠の模様で球を変え、同じ模様の結晶を消す。全部消したら封印へ。危険マスに注意。","conceptOnly":true},
  'pocket-newblocks-atelier-rows': {"id":"newblocks-falling-single-tile-line-clear","decision":"5列×10段の単独タイルに左右移動、即落下。下から空欄なく一列をそろえる。","clear":"短編実際の横一列消去を発生させる。","miss":"天井に積み上がる自然敗北、通常期限。","course":"短8変形と無限連続・段階速度・手元記録/途中復元。","art":"独自の工房タイル・LCD、無音。GPLv3原典READMEの事実規則のみ、元ソースを未読・未使用。","inputs":"左右で1マスを動かし、下・A・Bですぐ落とす。横一列をそろえよう。天井まで積むと失敗。","conceptOnly":true},
  'pocket-seed-train-observatory': {"id":"millipe-linked-seed-split-obstacles","decision":"連結した種子列の中間を実回収して鉢にすると別々の列になり、それぞれが障害物で反転する。上下の観測器位置を選ぶ。","clear":"全ての種子を回収。","miss":"左端到達で耐久を失う自然敗北、通常期限。","course":"短2変種と独自8観測波・完全版記録。","art":"独自の種子列・鉢・観測光・LCD、無音。MIT Millipeは一般事実規則限定、Centipede元ソース・表現・盤面・素材・音不使用。","inputs":"上下で移動、Aで光パルス。種子列を分けながらすべての種を回収しよう。左端に到達されると耐久が減る。","conceptOnly":true},
  'pocket-keyway-archive': {"id":"thecrawl-keys-persistent-linked-passage","decision":"自由に歩く・跳ぶ、鍵を集めて各扉を一度だけ解錠、開いた扉を戻って別経路へ進む。","clear":"指定した出口に本当に到達。","miss":"残鍵不足で出口への経路がなくなる自然敗北、通常期限。","course":"短5部屋と8独自連結書庫、個別解錠/取得状態・完全版記録。","art":"独自書庫・扉・鍵・LCD、無音。MIT原典はコードのみ許諾であり、READMEの事実ルールだけ参照、原版の著作対象を不使用。","inputs":"左右：移動、A：跳ぶ、上下：上段の縦扉、B：地図。開いた扉は鍵なしで戻れる。","conceptOnly":true},
  'pocket-dewdrop-colony': {"id":"orbs-dewdrop-conserved-mass-and-division","decision":"動く粒を小さい順に吸収し、大きい粒は実際に光で分裂させる。粒の質量を守りながら吸収と免疫モードを切り替える。","clear":"全ての粒を吸収して総質量を回収し、少なくとも一回の分裂を行う。","miss":"大きい粒と接触して質量を失う自然敗北、通常期限。","course":"短と独自8群生地、完全版の記録。","art":"独自の露玉・分裂光・LCD、無音。OSL3原典READMEの事実ルールのみ参照、元コード・素材・盤面・音不使用。","inputs":"十字で移動して小さな粒を吸収。Bで分裂モード、十字で光の向き、Aで光を送る。Bで吸収に戻る。大きな粒に注意！","conceptOnly":true},
  'pocket-microcity-campus-grid': {"id":"microcity-campus-electric-network-and-budgets","decision":"電線を敷設し、発電所から住宅・学校・消防に給電。予算と年次人口の条件を調整、学校を消防網で守る。","clear":"人口8人以上、消防保護と給電、学校の安全を年次判定で実達成。","miss":"学校崩壊、破産、年度超過の自然判定、通常期限。","course":"短8変形と独自8街区・自由開発、履歴による途中復元。","art":"独自の街区・電線・校舎・LCD、無音。GPLv3原典README・作者配布の事実のみ、原典ソース未読未使用。","inputs":"Bで電線・消防・住宅・撤去・年度を切替、Aで実行。発電所から住宅2軒と消防・学校を給電。学校を守り人口8人に。","conceptOnly":true},
  'pocket-lantern-shelter': {"id":"night-raid-pollen-interception-living-cap","decision":"浄化光を位置指定し、実際に広がる光で花粉を浄化する。同時発動枠は守れている温室数で変化し光の消滅で戻る。","clear":"全花粉の処理が終わるまで温室を1つ以上維持する。","miss":"全温室が閉じる自然敗北、通常期限。","course":"短2変形、独自8波、別記録の無限波。","art":"独自温室・花粉・LCD、無音。MIT原典の事実ルール、元コード・音・絵・レベル・商標表現不使用。","inputs":"十字で位置、Aで浄化光。開いている温室の数だけ同時発動できる。花粉が降り終わるまで温室を1つ以上守ろう。","conceptOnly":true},
  'pocket-seed-bounce-rescue': {"id":"firepanic-moving-net-three-bounces-cart","decision":"左右にネットを動かし、自然落下する複数の木の実を一つずつ3回跳ね返す。完作ではかごの受け渡しから運搬、制動を実行。","clear":"短編は2個の木の実をそれぞれ3回受け止め、かごに本当に届ける。","miss":"木の実を3回落とす自然敗北、通常期限。","course":"短と独自8リレー・運搬コース、完全版記録。","art":"独自の木の実・ネット・運搬車・LCD、無音。BSD3原典の狭い事実規則のみ、Game&Watch元表現・コード・音・盤面不使用。","inputs":"左右でネットを動かし、実を3回受け止める。Aは右、Bは左。3つ落とすと失敗。","conceptOnly":true},
  'pocket-jumping-jack-windgate': {"id":"jumping-jack-moving-floor-holes-wrapping","decision":"左右端の循環移動と動く床穴の相対位置を読み、実ジャンプで上層へ。落下は硬直と連鎖を起こす。","clear":"短編は動く開口を3層実際に抜ける。","miss":"最下段まで落下して残機を失う実敗北、通常期限。","course":"短8変種・8独自タワー7層、残機、記録と履歴途中復元。","art":"独自の風穴・塔・LCD、無音。MIT Arduboy portの狭い事実規則だけ、ZX Spectrumの元表現・盤面・絵・音・コード不使用。","inputs":"左右で移動、頭上の穴でAジャンプ。動く穴を抜けて3層上へ。落下で気絶し、最下段に落ちると失敗。","conceptOnly":true},
  'pocket-prism-cargo-path': {"id":"lasertank-optical-reflection-cargo-water-bridge","decision":"無害な光を鏡で反射し、資材を押して未架橋水路を渡れる床へ変える。Bは反射予告のみ。","clear":"短編で実際に資材の橋を作り、橋を通って出口へ。","miss":"未架橋水路への落下による自然敗北、通常期限。","course":"短と独自8工房、完作記録・解放。","art":"独自の無害な光台・水路・LCD、無音。MIT Arduboy FX port/公開説明の一般事実のみ、戦闘・戦車・原コード・素材・盤面・音楽不使用。","inputs":"十字で移動・向き。Aで光を送り資材を押す。Bで光路を予告。鏡で曲げ、資材を水に入れて橋をつくり出口へ。","conceptOnly":true},
  'pocket-sky-harvest': {"id":"pyoro-extending-claw-height-floor-removal","decision":"採集器を左右に伸ばし物理先端で落葉回収。高所捕獲点、取り逃した列の床消失は実移動を妨げる。","clear":"短編は実3枚採集。","miss":"落葉直撃か床孤立の自然敗北、通常期限。","course":"短と8独自採集区画、各区画の規定回収数と完作記録。","art":"新規採集機・床・落葉・LCD、無音。GPLv3 READMEと公開紹介の事実規則だけ、Nintendoの原キャラ・コード・版面・絵・音楽・表現不使用。","inputs":"左右で移動。A長押しで左、Bで右へ伸ばす。離すと縮む。高得点は高い採集！ 落下で床が崩れる。","conceptOnly":true},
  'pocket-tri-form-relay': {"id":"pmunch-three-form-platformer-matching-gates-and-items","decision":"四角・ばね・翼の実能力を切り替え、対応採集品と門、低い通路・高足場・長い谷を通る。","clear":"短編で実3品・3門を揃え、出口に到達。","miss":"谷への実落下による自然敗北、通常期限。","course":"短と独自8採集便、完全版記録。","art":"独自の3形態ロボ・LCD、無音。MIT Arduboy Jam READMEの狭い事実規則のみ、原作名の商用ブランド化・由来動物/アニメ表現・コード・絵・音・レベル不使用。","inputs":"左右移動、A/上でジャンプ、Bで変形。四角は低い門、ばねは高い足場、翼は長い谷。下で急降下。全品と門をそろえ出口へ。","conceptOnly":true},
  'pocket-keykat-it-uptime-desk': {"id":"pngwen-keykat-it-uptime-rule-reference","inputs":"十字で端末を選ぶ。故障したらAで電源オフ、Bでオン。稼働率25%以上を保とう。","decision":"架空の故障端末を見つけ、OFFと再起動を行い稼働率を保つ。","clear":"短編は異なる2台を実際に復旧し、稼働率を保つ。","miss":"稼働率25%未満の自然敗北、通常時間切れ。健康端末を無効操作で故障させない。","course":"短編と8つの独自デスク、完全版稼働率・点検記録。","art":"独自の端末・稼働グラフ・LCD、無音。keykat-it GPLv3のREADMEに記載された事実ルールのみ。GPLコード・画像・音・表現は使用せず。","conceptOnly":true},
  'pocket-art-supply-lot': {"id":"benjamin-martin-budget-pack","inputs":"上下で材料、左右で束。Aで入れ、Bで戻し、確定でA。","decision":"図工室の固定トークンと箱の容量を使い、材料を注文と完全一致させる。","clear":"数量が全てそろったことを確認し、確定する。","miss":"誤った確定を繰り返すか、通常ラッシュ時間切れ。","course":"短編と9つの図工注文。完全版で記録を保存。","art":"独自の工作セットと専用音。Arduboy Stonk Simulator（MIT）は数量上限と固定額の返却だけを参考。"},
  'pocket-trait-sorting-desk': {"id":"obono-quarto-mark-sort","inputs":"上下で行、左右で札。Aで置き、Bで特徴を選ぶ。検査行ではA。","decision":"各トレーで3つの札に共通する特徴を探し、同じ特徴は使い回さない。","clear":"2つのトレーを整えて、検査に通る。","miss":"検査の失敗3回、通常ラッシュ時間切れ。","course":"短編と8つの机。保存は完全版のみ。","art":"独自の標本、かな・英語液晶、専用音。OBONOのQuarto!（MIT）の共通特徴の考え方のみ。"},
  'pocket-beatstamp-workshop': {"id":"madya-dance-row-beat-sheet","inputs":"十字で方向札を予約し、拍が光ったらA。Bで取り消し。","decision":"正しい方向でも光る前や光ったあとに押すと失敗。","clear":"2つの譜面に実際に押印。","miss":"早押し・遅押し・取り違えでインク3つを失うか、通常ラッシュ時間切れ。","course":"短編2小節と8譜面24小節。完全版の到達譜と点数を保存。","art":"新作の札・リズム・音・液晶。DanceRow（MIT）の順序と確認を分ける発想のみ。"},
  'pocket-shadow-window-survey': {"id":"tiberiusbrown-shadow-optics","inputs":"十字で移動、てこでB、窓でA。","decision":"シャッターの開閉で実際の光路が変わる。前に見えた事実では測れない。","clear":"2つの窓から同じ印を記録。","miss":"遮られた測量3回か、通常ラッシュ時間切れ。","course":"短編1盤と独自8盤、完全版の記録を保存。","art":"新作の影窓、かな・英語液晶・音。ArduRogue（MPL-2.0）は視界遮断の発想だけ参照。"},
  'pocket-water-stop-hatches': {"id":"space-cab-water-stop-hatches","inputs":"十字で移動。Aで停車、Bで給水。","decision":"停車中しか積み込めない。途中で動かすと水がこぼれる。","clear":"2つの停車場で両タンクを満水にする。","miss":"3回こぼすか、通常ラッシュ時間切れ。","course":"短編と8つの給水路。完全版で到達経路と最高点を保存。","art":"新作の水路、かな・英語液晶・音。Space Cab（BSD-3-Clause）を参照したのは積載中の移動禁止だけ。"},
  'pocket-forkline-rally': {id:'pmwasson-forkline',inputs:'上下でルート選択、Aで加速、Bでブレーキ',decision:'距離・路面・到達予測を比べる',clear:'2区間を実走してゴール',miss:'選択だけ、未到達、時間切れは解放しない',course:'短編1つと完全版8面。完全版のみ進行と記録を保存',art:'オリジナル128×64ピクセル。MITのRandocityから路面による速度変化のみを参考、原作素材なし'},
  'pocket-starlit-parcel-deck': {id:'eried-starlit-crossing',inputs:'十字で上下左右、移動+Aで加速、Bでブレーキ',decision:'運搬車の間隔を見て止まり、横断する。二つの荷物を順に受け取る',clear:'荷物2個を積んだ状態で右の受取口に到着',miss:'衝突、到着だけ、片方や時間切れは解放しない',course:'実時間の短編1コースと完全版8コース。完全版の最高点・次コースだけを保存',art:'オリジナル128×64ピクセル。BSD-3-ClauseのSideways Crossing/Boostを参考、元のゲームや音は使用しない'},
  'pocket-lantern-bracket-lab': {id:'obono-reversi-bracket',inputs:'十字とAでランプを配置。Bで一手戻す',decision:'暗いガラスをはさんで反転、印つき全点灯',clear:'試遊の印を2枚とも点灯',miss:'片方・手数切れ・時間切れでは解放しない',course:'短編と完全版8室。完全版の最高点と次の部屋を保存',art:'オリジナル128×64の校内ステンドグラス。MIT版Reversiの挟み反転の考え方のみ'},
  'pocket-word-window-archive': {id:'serisman-mit-word-window-archive',inputs:'十字キーでかなを選び、Aで決定。Bはインクを1つ使い、意味のヒントを追加',decision:'最初のヒント、空いている文字数、同じ音の場所を見て言葉を考える。同じ札を再度押してもインクは減らない',clear:'正しいかなで言葉を完成させて初めて図鑑を発見',miss:'短編24秒（Rush上限25秒）、またはインク切れ。プレビュー、途中の文字、ヒントだけでは発見しない',course:'独立の短編1枚と新作8ページ。完全版だけ次のページと最高点を保存',art:'新作のかな、手帳窓、意味ヒント、専用効果音。MIT Hangmanの重複回避と位置別一致の概念のみ参照'},
  'pocket-cloud-notebook': {id:'ppot-bsd-cloud-notebook',inputs:'十字キーで移動、Aで雲のスケッチ、基地に戻ってAで提出。Bで未提出の絵を置いて避難',decision:'追い風と向かい風、急な斜面の違いを読んで、帰りの元気を残して複数の雲を観測する',clear:'短編では別々の雲の絵を2枚提出。実際に基地で1枚提出した時点で図鑑に登録',miss:'短編20秒（Rush上限21秒）または避難3回。雲を見たり描いたり、基地に戻っただけでも解放しない',course:'独立短編と8つの観測地。完全版のみ次の観測地と最高点を保存',art:'オリジナルの山の地形や見つけた雲、かな／英語LCD、独自の専用効果音。BSD-3 The Curse of AstaroKは引き返して再出発する概念のみ参照'},
  'pocket-komorebi-shadow-press': {id:'thysell-mit-komorebi-shadow-press',inputs:'十字キーで移動、Bで十字・斜めの型を切り替え、Aで刷る',decision:'枠は反転する場所の予告。右のお手本と比べて型と位置を選ぶ',clear:'短編の一枚を見本と完全一致させて図鑑を発見',miss:'25秒（Rush上限26秒）か4刷。型の予告、途中までの一致、一つの型だけでは短編を解放しない',course:'独自短編と8枚の新作図案。完全版だけ次の図案・最高点を保存',art:'オリジナルの影絵、かな／英語の液晶、二つの配色、ゲーム専用効果音。MIT ArduLOの局所十字反転の概念のみ参照'},
  'pocket-ribbon-duet': {id:'mamacos-mit-ribbon-duet',inputs:'「いま！」で表示されたA・Bまたは左右の方向を一度押す。影のポーズは押さない',decision:'形や左右と合図の点灯を両方見て、技の準備時間と相手の動きを合わせる',clear:'短編3回のうち2回実際にリボンを合わせる。最初の成功で図鑑に登録',miss:'短編の練習曲を約7秒で終える（Rush上限9秒）。早押し、違う形、長押しのみ、見ただけは未発見',course:'独立短編と体育館8つ。完全版のみ次の会場と最高点を保存',art:'オリジナルのリボンとふたりの演技、かな／英語LCD、専用効果音。StickFighterから押した瞬間の優先と準備・有効・回復の概念だけを参照'},
  'pocket-acorn-loop-catcher': {id:'phoboslab-mit-acorn-loop-catcher',inputs:'左右で一周する道を進む。Bでかごの形を切り替え、A長押しで開く',decision:'落ちる場所と実の形を見て動き、元気を使いすぎないよう着地までAを押す',clear:'短編で3つ受け止め、最初のキャッチで図鑑を発見',miss:'22秒の短編（Rush上限23秒）。閉じたかご、別の位置、違う形では発見しない。2度の形違いで終了',course:'独立短編と新作の庭8つ。完全版だけ次の庭と最高点を保存',art:'新規の庭とカゴ、かな／英語LCDと専用効果音。Crate ConfusionのMIT範囲の端の循環と上限付き回復の概念のみ参照'},
  'pocket-orbit-ledger': {id:'ppot-bsd-orbit-ledger-15-31',inputs:'上下で箱、左右で限られた数札を選びAで仕分け。Bで最後の札を一度だけ戻す',decision:'二つの箱の合計を15と31ちょうどにする。残りの枠と片方に使うともう片方には使えない札を見比べる',clear:'独立した短編で15・31の両方を満たす。最初の正確な合計で図鑑を発見',miss:'20秒（Rush上限21秒）か両方の完成が不可能。途中の数、越えた札、選択だけでは未発見',course:'専用短編1台と新作8台。完全版だけで解放と最高点を保存',art:'新規の数札と銀河の仕分け机、かな／英語LCDと専用効果音。CribbageのBSD許諾の合計目標と超過拒否の概念のみ参照'},
  'pocket-tailwind-handoff-lab': {id:'team-arg-mit-tailwind-handoff-lab',inputs:'十字キーで速さを選びAで受け渡し。Bは一度だけ、元気を最大2補給',decision:'自分の速さ＋公開された風と相手の速さを比べ、先・後の差を指定範囲に入れる。元気を次の地点にも残す',clear:'短編で3回受け渡し。最初の正しいタイミングで図鑑を発見',miss:'19秒（Rush上限20秒）、または必要回数に届かない。選択、補給、不一致、元気不足は発見しない',course:'独立の3区間短編と新規8コース。完全版だけで次のコースと最高点を保存',art:'新規のバトン工房、形・数字、かな／英語LCD、2配色と専用効果音。Arduventureの許諾範囲の手番抽選概念だけ参照'},
  'pocket-canal-colorworks': {id:'gary-franz-mit-canal-colorworks',inputs:'十字キーで模様を選びAで染色、Bで一手戻す（手数は戻らない）',decision:'同じ模様の上下左右に水が広がる。石壁を回り、星の取水口を通って残りの水路を満たす',clear:'独立短編の水路全体を満たす。星の取水口に実際に届いて初めて図鑑を発見',miss:'全手数を使うか22秒（Rush上限23秒）。選択のみ、同じ色、取水口のない区画だけへの進出は未発見',course:'短編専用の1水路と完全版8水路。完全版のみ次の水路と最高点を保存',art:'独自の水路・取水口・模様・音、かな／英語LCDと2配色。Flood FillのMIT範囲の連結染色の概念のみ参照'},
  'pocket-prism-seal-bench': {id:'obono-mit-prism-seal-bench',inputs:'十字キーでサイコロを一手ずつ転がす。Aで捺印、Bで最後の転がしを戻す（残り手数は戻らない）',decision:'枠の場所だけでなく、サイコロの上面と北向きの面を両方合わせる。壁と手数を見て順番を決める',clear:'短編の2つの印を実際に押す。正しく押した最初の印で図鑑を発見',miss:'手数を使い切るか22秒の短編時計（Rush上限23秒）。移動だけ・一致だけ・異なる向きでの捺印は未発見',course:'短編専用の台1つと、時間無制限の新規8台。完全版のみ解放された台と最高点を保存',art:'新規の星の工房・サイコロ・印と専用効果音、かな／英語の128×64 LCDと2配色。Psi ColoのMIT範囲の転がし概念のみ参照'},
  'pocket-dawn-gear-courier': {id:'ppot-bsd-dawn-gear-courier',inputs:'左右で車線、上下で変速、A長押しで加速、Bでブレーキ',decision:'速度、充電量、関所が求めるギアと車線を読み、合う状態で荷物を運ぶ。減速で充電を補える',clear:'正しい車線・ギア・速度で2か所に配達',miss:'24秒の短編時計（ホスト上限25秒）、電池消費、車線やギアの不一致。正しい配達をして初めて図鑑が開く',course:'短編と別に原作にない配達8ルート、手動／おまかせ変速。完全版の続きと記録を保存',art:'独自の山道、夜明け、車、関所、合図音とかな／英語のLCD。Road TripのBSD範囲内の変速判定だけを参照'},
  'pocket-starlight-memory-post': {id:'madya-tntank-memory-post',inputs:'十字キーで一区画ずつ移動、Bで出発に戻って道を見直す',decision:'最初だけ見える光を覚え、郵便受けまで道順にたどる。道を外すと出発点へ。途中の移動やヒントだけでは未発見',clear:'実際の1通目で発見、2通とも届けると短編成功',miss:'ネイティブ27秒、Rush最大28秒、または4回道を外す',course:'独立短編2コース＋完全版10コース。完全版だけで解放コースと最高記録を保存',art:'手紙・星の軌跡を示す新規LCD、かなと英語、独自の効果音。TnTankのMIT限定ルールのみ参照'},
  'pocket-phase-rail-workshop': {id:'inajob-mit-phase-rail-workshop',inputs:'左右で移動、Aでジャンプ、印のスイッチのそばに立ってBで橋を切り替える',decision:'輪・ひし形のスイッチで足場を実体化し、着地して歩いて渡る。高い段差はAで越える',clear:'独立短編で橋を2つ渡り、光るゴールへ到達',miss:'ネイティブ24秒（Rush最大25秒）または3回落下。押す・ジャンプするだけでは未発見',course:'短編1区間と別の完全版8区間。完全版のみ、先の区間と最高記録を保存',art:'新しい足場・主人公・印と配色、かな／英語の128×64 LCD、専用効果音。PoittoのMIT限定ルールのみ参照'},
  'pocket-sunbeam-sums': {id:'frank-van-de-ven-mit-sunbeam-sums',inputs:'左右で答えを選びAで決定（上下でも選択可）',decision:'式を計算して5択から正解を選ぶ。正解した分だけ残り時間が最大135tick戻る',clear:'短編の1桁どうしの足し算に3問正解',miss:'ネイティブの残り時間が0、またはRushの20秒上限。選択のみ、誤答のみ、放置では図鑑に出ない',course:'独立短編と、足し算・引き算・掛け算・割り算・混合で段階を追う完全版8室。完全版で解放と最高記録を保存',art:'新規の陽だまり教室、かな／英語LCD、2配色と専用効果音。CalculateのMIT許諾範囲で正誤判定と残り時間の概念のみ参照'},
  'pocket-windward-ring-flight': {id:'jaychugstein-mit-windward-rings',inputs:'左右で機首、上下で高度、Aで左90度を予約、Bで加速',decision:'輪の開口に機体を合わせつつ矢印どおり機首を向けて飛ぶ。発進や位置合わせだけでは通過にならない',clear:'独立短編の輪を実際に2つ通過',miss:'25秒の短編時計（ホスト26秒）、または連続して輪を外す。正しい通過がないと未発見',course:'短編1航路と独立した時間制限なし8航路。完全版だけで解放と記録を保存',art:'新規の滑空機・方向つきの輪・空模様、かなと英語、配色と専用効果音。原作の面・図版・音・ROMなし'},
  'pocket-snowline-repair-cart': {id:'thomas-hartmann-microtank-scoped-snowline',inputs:'十字で台車を動かしBで減速。Aで修理台を開け、合う部品を選んでA',decision:'氷で手袋を失わないよう暖かい地点とブレーキを活用し、倉庫から台へ形の合う部品を運ぶ',clear:'雪道の短編で2か所の工房を実際に修理',miss:'26秒の短編時計や氷で手袋が尽きると終了。収集だけ、未操作、違う部品は未発見のまま',course:'短編と別の8地区。完全版で次の地区とベストを保存',art:'新作の雪道・台車・形の違う部品、かなと英語、2配色と自作音。MicroTankのApache許諾ルール順序だけ参照'},
  'pocket-klondike-workshop': {id:'andy-oneill-mit-akkera102-klondike',inputs:'十字、Aでつかむ・置く・引く、Bで台札に送る／取消',decision:'逆色のKにQを重ねてJをめくる。数字とマークで置き先を判断',clear:'短編で残り6枚を台札に戻す',miss:'30秒。放置、札の選択、無効な列、空の山札は図鑑に出ない',course:'異なる短縮版2種、全52枚の独自16配札と再開保存',art:'新しい札の形・配色・独自効果音、かなと英語LCD。原作の画像、音やROMは含まない'},
  'pocket-clockwork-arc-lab': {id:'dima78-cc0-102-clockwork-arc',inputs:'十字の左右で移動、Aでジャンプ、空中でBを一度押すと早く降りる',decision:'動く振り子のおもりをよけて、光るひし形に空中で実際に触れる。輪郭と形でも識別できる',clear:'別配置の短編で2つのかけらを集める',miss:'元気を使い切るか短編22秒（RUSHは安全分込み23秒）。徒歩で真下、空振りジャンプ、早降り、待機だけでは図鑑に出ない',course:'短編のほか新規8実験。完全版で得点・次の実験を保存',art:'独自の理科室・真鍮のおもり・ゴーグルの主人公、かな／英語LCDと専用効果音。dima-78作者CC0 1.02の限定ルール参照のみ、1051とは別、元の絵や音源やROMなし'},
  'pocket-letterpress-paths': {id:'ppot-active-letterpress-paths',inputs:'左上でAで活字を取り、十字で足場とはしごを渡り、右下の受付が開いたらAで刷る。空荷の帰路はBで一段飛ばせる',decision:'足場が使える時刻・荷物の有無・受付時刻を確認。輪郭と印で足場や受付の状態がわかる',clear:'短編で2個の活字を実際に運んで刷る',miss:'手袋3つを使い切るか短編28秒（RUSH側は最大29秒）。移動・拾っただけ・到着・閉まった受付・荷物を抱えたままBでは図鑑は開かない',course:'独立した短編と時間無制限の新作8工房。完全版の得点と次の工房を保存',art:'独自の木と真鍮の工房・活字・作業員・音楽・足音・かな／英語128×64 LCD。原作の配置、図版、音、ROMなし'},
  'pocket-little-rook-studio': {id:'olikraus-little-rook-studio',inputs:'十字で盤面を移動。Aで駒＋行き先、Bを押すと解除。合法な升目だけ印がつく',decision:'駒を越えたり王を王手にさらす手は不可。取る・王手を防ぐ・王手をかける・詰ます、各盤面の目標を読む',clear:'30秒の独立短編で指定駒を取る一手と一手詰めを両方解く',miss:'時間切れか、目標を満たさない合法手で試行回数が尽きる。移動、選択、違法手、目標外の合法手だけでは図鑑に出ない',course:'短編2盤と別の完全版10盤、盤面解放と記録を分けて保存',art:'新たな駒シルエット・64升の配置・かな／英語2:1液晶・独自短音。原作の盤・フォント・ROM・画像・音なし'},
  'pocket-bangi-star-seeds': {id:'ignacio-vina-bangi-star-seeds',inputs:'上下で段、左右で置き位置。Bで丸とひし形の向きを入れ替え、Aで左右に送る',decision:'両方の形を合わせ、届く時間が近い位置を選ぶ。色だけでなく輪郭を使う',clear:'26秒で短編の2段を両方そろえる',miss:'時間切れか、試せる回数を使い切る。移動、入れ替え、空打ち・形や時間の違う組だけでは図鑑に出ない',course:'短編は専用2段。全編8台・22段は独自の配置で、解放と図鑑の得点を独立保存する',art:'独自の星たね・印刷工房風ドット絵、かな／英語128×64液晶と新規サウンド。原作のROM・図版・盤面・音の流用なし'},
  'pocket-spark-chime-school': {id:'spark-chime-school',inputs:'チャイム後に左で早押し。自分の番だけ上・左・下で答える。全編2PはBで早押し、A・右・Bで回答',decision:'早押しだけで得点しない。数・時刻・形を考えて別入力を確定。同時のベルは公平に押し直し',clear:'独立した3問の短編で2問以上正解し、相手に勝つ',miss:'得点不足。早押し・押しっぱなし・無回答・複数の答えを同時に押しただけでは図鑑に出ない',course:'6分野×8問、全編ソロ記録と2Pローカル対戦、広めの時間設定',art:'新規の学ロ早押し設問とチャイム、形でもわかる席別表示、2:1かな/英語液晶、色に依存しない'},
  'pocket-catacomb-archive': {id:'james-howard-catacombs-archive',inputs:'十字キーで枝道を探索し、化石の上でA。Bは地図の表示切替',decision:'出入口や同種の標本から離れた行き止まりを探し、帰り道を確保する',clear:'26秒で2つ発掘して出口に着く',miss:'時間切れ。空掘り、地図を開く、移動だけでは図鑑を開かない',course:'26秒の短編と時間制限のない8新作書庫、調査地図と収集の続き・ベスト保存',art:'オリジナルの化石書庫、128×64見下ろし・2配色・かな/英語LCD・新規音'},
  'pocket-rift-glowlane': {id:'sublinear-rift-glowlane',inputs:'上下で前後、左右で旋回。Bを押しながら左右で横移動、Aで走査',decision:'光の位置を地図で確認し、柱や壁を避けて向きを合わせる',clear:'2灯を読み、出口に着く',miss:'22秒で時間切れ。移動、空の方向を走査しただけでは図鑑を開かない',course:'22秒の短い独立試遊と新作8回廊、地図と中継点、続きとベストの保存',art:'オリジナルの探査クラブ、独立した128×64の奥行き描画・2配色・かな/英語LCD・新規音'},
  'pocket-mystic-balloon-canopy-lab': {id:'team-arg-mystic-balloon-canopy-lab',inputs:'左右で歩く・Aでジャンプ・落ち始めたらBを長押し',decision:'地面で空気を戻し、風船で実際に降下をゆるめながら空の種にふれる',clear:'種を1つ集めて出口に着く',miss:'転落または22秒の時間切れ。地上B、移動やジャンプだけでは図鑑は開かない',course:'短い独立した飛び石の庭と全編8つの新規の庭、続きの保存',art:'学習ローグの新規温室・風船・種、2配色、かな・英語LCDと専用音'},
  'pocket-german-whist-lantern-library': {id:'ppot-german-whist-lantern-library',inputs:'左右で札、上下で4枚移動、Aで出す・進む、Bでルール',decision:'同じ印を守り、切り札と数字を読む。札集めを終えたら得点戦',clear:'最後の3手のうち2手以上を取る',miss:'カードで敗北または26秒の時間切れ。札集めやルール閲覧だけでは解放しない',course:'2手の札集め・3手の得点戦、全編は13+13手の5卓。賭け金なし',art:'学習ローグの書庫イラスト、4種の札のしるし、2配色、かな・英語LCDと専用音'},
  'pocket-sirene-tide-lantern': {id:'team-arg-sirene-tide-lantern',inputs:'十字キーで泳ぐ。Aで潮に踏ん張り、Bを押してためてから離す',decision:'灯の高さと必要なチャージ数を合わせる。流れやウニを避ける',clear:'二つの灯を開けて鐘を鳴らす',miss:'酸素が尽きるか18秒の時間切れ。泳ぐだけ・弱い波・キャンセルでは図鑑を開かない',course:'18秒の短い独立試遊と新作9海域、鐘と真珠、続きの保存',art:'学習ローグのオリジナル海洋観察部、2配色、かな・英語LCDと専用音'},
  'pocket-escaper-droid-mirror-archive': {id:'team-arg-escaper-droid-mirror-archive',inputs:'十字キーで移動、Aでヒント、Bで部屋をやり直す',decision:'丸い鍵はふつうの扉、ひし形の鍵は出口の扉にだけ使える。鍵を見つけて対応する扉へ近づく',clear:'両方の扉を開けて出口に入る',miss:'22秒のRush時間切れ。鍵を拾っただけ・違う鍵・ヒント・やり直しは図鑑を開かない',course:'11×7の独立試遊と13×7の新作8室、任意の書庫メモ、続きとベスト保存',art:'オリジナルの鏡の書庫・ロボット・幾何学の鍵、かな/英語のLCD、2配色と新規効果音'},
  'pocket-fantasy-rampage': {id:'team-arg-fantasy-rampage-four-rune-score',inputs:'左右で未使用の札を選択、Aで提出、Bで補正の内訳',decision:'場と同じ印の+1と異なる印への−1/−2を計算。同点は前に取った側なので、強い札を使う順番が大切',clear:'4ラウンドのうち3回以上取る',miss:'規定勝ち数に未達、または22秒時間切れ。比較・札の見回りだけでは図鑑は開かない',course:'新規24札の固定試遊、独立した全9工房。勝利で次を解放し記録を保存',art:'独自の四精カード・新規ドット絵と盤面・かな/英語LCD・新しい音と曲'},
 'pocket-banana-rocker': {id:'tommy-banana-rocker-phase-balance',inputs:'左右かA・Bで荷重、上か下でブレーキ',decision:'矢印と同じ側で加速し、傾きが大きくなったらブレーキで調整',clear:'24点と得点になる揺れ8回',miss:'傾きのしきい値を越えて転倒、または22秒のRush時間切れ。実際に得点するまで図鑑は解放されない',course:'固定の短い体験と、異なる速さ・抵抗で遊ぶ完全版9工作台',art:'独自のドット絵・ブレーキ指標・かな/英語LCD・新しい音楽と効果音'},
 'pocket-ardudemon-starvault': {id:'sublinear-ardudemon-starvault-endpoints',inputs:'十字キーで移動、Aで攻撃、Bでダッシュ',decision:'直線とL字の廊下をたどり、見張りの攻撃予告を見て間合いを取る',clear:'星を拾い、点灯した出口に入る',miss:'見張りの攻撃で体力切れ、または22秒のRush時間切れ。空振りだけでは図鑑は開かない',course:'独立した3部屋の体験、完全版は6部屋ずつの新規9迷宮と継続記録',art:'新作迷宮、星図係、見張りのドット絵・かな/英語LCD・独自音楽と効果音'},
 'pocket-octet-night': {id:'fran-alvarez-octet-night-evening-wind',inputs:'十字キーで移動、Bで種まき、収穫、納品。Aで一時停止',decision:'昼と夜それぞれに育つ野菜を植え、昼夜で開閉する通路を見極める',clear:'昼と夜の野菜を一つずつ収穫し、出荷箱へ届ける',miss:'22秒の時間切れ。移動や空振りだけでは図鑑は解放されない',course:'専用の固定試遊と独立した全8菜園、保存と次の菜園の解放',art:'原作の図や音源は不使用、新規の菜園ドット絵とかな・英語LCD'},
  'pocket-undertow-beacon': {id:'bitb4nger-undertow-bounded-terrain',inputs:'十字キーでカーソルを動かし、Aで味方を選ぶ。Aで行き先や行動を決定、Bで取消',decision:'光る到達範囲と石道・アシ・ぬかるみの移動コストを見比べる。空きマスのAでターン終了を選べる',clear:'3ターン以内に灯台のマスへ移動し、「火をつける」',miss:'3ターンを使い切るか32秒の時間切れ。到達範囲を見ただけでは図鑑は解放されない',course:'固定1マップ試遊、独立した全8水路・記録・次の水路の解放',art:'新作の見回り隊、霧、地形のドット絵、かな・英語LCD、独自の音楽と効果音'},
 'pocket-tackle-box': {id:'matt-greer-tackle-box-moonwake',inputs:'Aを押したまま十字で狙い、Aを離して投げる。かかったらAを連打',decision:'浮きが沈むまで待ち、Aの長押しではなく1回ずつの入力でゲージを回復',clear:'魚を1匹釣る',miss:'糸が緩んで魚が逃げるか22秒の時間切れ。投げるだけでは解放されない',course:'固定試遊、新規5つの釣り場、全15種の図鑑と記録',art:'新規桟橋と魚のドット絵・かな/英語LCDと独自の効果音'},
  'pocket-jump-boy-2': {id:'t-iwasaki-jump-boy-2-spring-hall',inputs:'左右長押しで移動、AまたはBで発射、自動跳躍',decision:'着地で1段減る足場を見切り、かけらを拾って月の鍵に触れる',clear:'かけらを3つ拾って出現した鍵に触れる',miss:'足場のない場所に落下、または16秒の時間切れ。自動跳躍だけでは図鑑に入らない',course:'固定試遊とオリジナル全8回廊',art:'独自の回廊・ドット絵・かなと英語のLCD・新しい音楽'},
  'pocket-dazzle-glasswind': {id:'peter-brown-dazzle-dash-momentum-gates',inputs:'左右長押しで走行、Aの長さでジャンプ、Bで一時停止',decision:'地上と空中の加速の違いを使い、谷を越え、風とばねを利用する',clear:'鍵がそろった状態で地面から出口へ到達',miss:'谷への落下または26秒のRush時間切れ。休止のみでは図鑑は解放されない',course:'固定試遊と独立した全9コース・個別練習・記録',art:'回廊と見習いの新規ドット絵、かな・英語LCDと任意の配色'},
  'pocket-star-peg-solitaire': {id:'frank-vdv-peg-solitaire-star-lanterns',inputs:'十字でカーソル、Aで選択と跳躍、Bで一手ずつ戻す',decision:'縦か横に星を一つ飛び越え、中央に一つだけ残す',clear:'中央に最後の一つが着地',miss:'29秒の時間切れ。選択だけでは解放されない',course:'2手の試遊と16面の独立全編、全編の続きからとやり直し',art:'星灯と石盤の新規ドット絵、かな・英語LCD、任意の配色'},
  'pocket-tiles-mosaic': {id:'frank-vdv-tiles-glass-mosaic',inputs:'Aで棚から持つ、十字で移動、Aで置く。Bは戻すか材料交換',decision:'重なりと境界を避け、完成した行と列を見極める',clear:'試遊は一枚で縦・横を同時に完成',miss:'4度目の材料交換または22秒の時間切れ。棚を眺めるだけでは図鑑に入らない',course:'短い十字試遊、8作品の完全版とエンドレス',art:'新規ステンドグラス・かなLCD・オリジナル音楽'},
  'pocket-go-home-specimen-lab': {id:'frank-vdv-go-home-lab-slides',inputs:'十字で全台をすべらせ、Aで一手戻す、Bで同じ盤を再開',decision:'壁と他の台が止まる位置を読み、全台を同時に標本台座へ着ける',clear:'3台全てを台座に揃える',miss:'時間切れ。合法な移動達成で試遊の図鑑解放を記録',course:'4手の試遊と16面の独立全編。全編のみ自動進行と続きから',art:'標本搬送ロボ、独立した研究室の盤・素材・かなLCD'},
  'pocket-incher': {id:'dial-incher-one-step-portal',inputs:'十字キーを押すたび一歩',decision:'トゲと斜めにも迫る見回りをよけ、鍵から出口への経路を考える',clear:'鍵を取った後に開いた出口に入る',miss:'トゲ・見回りに接触、または26秒の制限超過',course:'1匹の短い区画、完全版は各3匹の全9区画＋エンドレス',art:'原作の絵や盤面は不使用、温室地形・内部かなLCD・新曲'},
  'pocket-stellar-impact': {id:'athene-allen-stellar-time-stop',inputs:'十字キーで移動、Bでパルス、Aで時間停止',decision:'敵や世界が止まる間に自機とパルスを動かして星を救出',clear:'二つの中継星を救出し、時間停止を一度以上使う',miss:'自機の耐久切れ・14秒の救出期限',course:'短い二星救出とオリジナル全4航路',art:'原作素材不使用、宇宙シルエット・内部かなLCD・オリジナル音楽'},
  'pocket-floor-fall': {id:'pharap-floor-fall-switch-tiles',inputs:'十字キーを押すたび一歩移動',decision:'離れると耐久が減る床と、踏むたび反転するスイッチを読む',clear:'灯りをすべて点灯',miss:'崩れた床・時間切れ',course:'Rushは3歩で解ける試遊、全12面の新規盤',art:'灯りの地下水路 128×64 LCD、新規かな・効果音'},
  'pocket-santa-packer': {id:'erwin-ried-pack-shapes',inputs:'左右で荷物を選びAで持つ、十字キーで移動、Aで置く',decision:'回転できない形を見比べて、重ならず全マスが埋まるように並べる',clear:'新規そりの9マスをすべて埋める',miss:'ラッシュの時間切れ',course:'試遊1面と全12面の新規配置',art:'学ロ星の配達便の新規LCD、オリジナル音楽'},
  'pocket-reverse-mermaid-hockey': {id:'team-arg-rmh-corner-rally',inputs:'Bでサーブ、十字キーで移動',decision:'パッドに入る角度を選び、パックを右側の角へ返す',clear:'右の2つの角のいずれかで得点',miss:'左側の失点、時間切れ',course:'Rushは1点勝負、図鑑は4点先取の全4コート',art:'オリジナルの水辺キャラと四隅リンクのLCD'},
  'pocket-ring-puzzle': {id:'skuratovich-ring-puzzle-wrap',inputs:'十字で行列を選択・A保持＋十字で回転・B保持で完成図',decision:'端を回って戻る窓を2手で正しい順にする',clear:'3×3の全窓をそろえる',miss:'時間切れ',course:'試遊は3×3・全編は4×4の新規12課題＋乱数盤',art:'学ロの窓とかな表示を新規作成'},
  'pocket-knight-move': {id:'obono-knight-move-landing',inputs:'左右でL字ジャンプの向き、Bで早く着地',decision:'ひし形への着地点と床の消耗を見分ける',clear:'初面のひし形2つを回収',miss:'穴への着地、時間切れ',course:'初面共有と独自10課題',art:'学ロのとび石道場LCD'},
  'pocket-logix': {id:'logix-native-truth-table',inputs:'Aと方向で実配線、右端メニューでテスト',decision:'必要な端子を結び全入力の出力を一致させる',clear:'初面の実回路テスト4/4',miss:'時間切れ',course:'初面共有と独自全12面',art:'独自回路教室LCD'},
};
for(const id of Object.keys(nativeRules))assert(RUSH_ORIGINAL_ENTRIES.some(entry=>entry.game.id===id),'Catalog rule without a live native game: '+id);

const rotation = new Set(RUSH_ENTRIES.map(entry => entry.key));
const live = new Set([...CATALOG, ...RUSH_ORIGINAL_ENTRIES].map(entry => entry.key));
assert.equal(rotation.size, RUSH_ENTRIES.length);
assert.equal(live.size, CATALOG.length + RUSH_ORIGINAL_ENTRIES.length);
const normalize = value => String(value ?? '').replace(/[\r\n]+/g, ' ');
const csv = value => '"' + normalize(value).replaceAll('"', '""') + '"';
const rows = [['ID','名称','状態','章','担当キャラID','エンジン族','近縁ルール候補','入力','主な判断','成功条件','失敗条件','基準秒','難易度・乱数','アート・素材','BGM・SE','PC / タッチ / 固有性']];

for (const entry of [...CATALOG, ...RUSH_ORIGINAL_ENTRIES]) {
  const { game, chapter, key } = entry, a = game.action;
  const native = nativeRules[game.id];
  const r = native ? [native.decision,native.clear,native.miss] : a?.rocketTrace ? ['通過順と線分が横切る×枠', 'rocket-continuous-trace', '★から番号順に連続線を通し、×枠に触れず旗へ'] : a?.notebookRoute ? ['端の形・出口へのつながり・低いアーチ', 'notebook-route-drag', '部品をドラッグし、左から枠をつないで出口へ'] : a?.cloudRelease ? ['指定雲の高さと観測口の状態', 'cloud-hold-release', '長押しで上げ、指定雲の範囲かつ開いている観測口で離す'] : a ? families[a.family] : specials[game.id];
  assert(r, 'Missing individual catalog rule for ' + key);
  rows.push([
    key, game.title[0], game.boss ? '既存ボス' : native ? (native.conceptOnly ? '出典確認済みオリジナルアレンジ・ミックスと図鑑' : 'ライセンス確認済み移植・ミックスと図鑑') : rotation.has(key) ? a ? '既存物理・ミックス対象' : '既存選抜・ミックス専用' : '既存物理',
    THEMES[chapter].name[0], castFor(entry).id, native ? (native.conceptOnly ? 'オリジナルWASM（原作ギミックのみ参考）' : '原作由来WASM') : a?.family ?? rushCategory(entry), native ? native.id : (a?.cloudRelease||a?.notebookRoute||a?.rocketTrace) ? r[1] : a ? rushActionRuleGroup(a.family) : game.id,
    native ? native.inputs : a?.rocketTrace ? '一筆なぞり／Enter＋矢印' : a?.notebookRoute ? 'ドラッグして枠へ／Tab＋Enter' : a?.cloudRelease ? 'Z/Space または画面を長押し→離す' : a ? [a.axis === 'none' ? '' : a.stick[0], a.a[0], a.b[0]].filter(Boolean).join('＋') : '画面選択／キー',
    r[0], a ? r[2] + '（設定目標 ' + a.goal + '）' : r[1], a ? '制限時間・該当ルールの失敗／体力消失' : r[2],
    game.seconds ?? 10, native ? native.course : a?.rocketTrace ? '個別3段階: 経路ガイド、番号順、禁止枠と迂回' : a?.notebookRoute ? '個別3段階: 型見本、入口出口の形、低いアーチの制約' : a?.cloudRelease ? '個別3段階: 指定高さ、雲2つから★、観測口の開閉' : game.id === 'lens-focus' ? '個別3段階: 通常、予告フェイント、逆ルール。種で本番の順番変化' : a ? '現行5段階。コース・速度・窓等は族内で共有。個別3段階は要設計' :
      'ミックス全体の加速。選択・記憶の選択肢順は種で変化。個別3段階は要設計',
    native ? native.art : a ? [THEMES[chapter].art, a.item, a.hazard].join(' / ') : game.mechanic.layout + ' / ' + game.icon,
    ['BGM: 共通管理', ...new Set(['start','action','score','hurt','clear']
      .map(event => soundFor(entry,event)?.path).filter(Boolean))].join(' / '),
    native ? 'ChromiumのPC・タッチ、縦横、実勝敗、解禁と図鑑の完全版を確認' : '既存回帰と自動攻略あり。個別のPC／タッチ実プレイ・固有性判定は未完',
  ]);
}

for (const [chapter, entries] of ORIGINAL_CHAPTERS.entries()) {
  for (const game of entries) {
    const key = THEMES[chapter].id + '/' + game.id;
    if (live.has(key)) continue;
    rows.push([key,game.title[0],'未配信・候補のみ',THEMES[chapter].name[0],castFor({chapter,key,game}).id,
      game.genre,'未評価','現行の入口なし','未評価','未評価','未評価',game.seconds ?? 10,
      '未評価',game.mechanic.layout+' / '+game.icon,'未評価','現行本数に含めない']);
  }
}
const bytes = rows.map(row => row.map(csv).join(',')).join('\n') + '\n';
if (process.argv[2]) await writeFile(process.argv[2], bytes);
else process.stdout.write(bytes);
const physical = CATALOG.filter(e => !e.game.boss), bosses = CATALOG.filter(e => e.game.boss);
const groupCounts = {};
for (const {game} of physical) groupCounts[game.action.family] = (groupCounts[game.action.family] ?? 0) + 1;
console.error(JSON.stringify({
  active: live.size, physical: physical.length, bosses: bosses.length, decisions: RUSH_ORIGINAL_ENTRIES.length,
  nonBossFamilies: Object.keys(groupCounts).length,
  auditedRuleGroups: new Set(physical.map(e => rushActionRuleGroup(e.game.action.family))).size,
  dormant: rows.length - 1 - live.size, groupCounts,
  bossFamilies: [...new Set(bosses.map(e => e.game.action.family))],
}));
