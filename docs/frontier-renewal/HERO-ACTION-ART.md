# 主人公戦闘アクション素材の受入仕様（Work担当との連携）

**現在の登録台帳（W119候補時点）**：40人（f1〜f20、m1〜m20）×6戦闘動作
（strike/cast/special/evade/hurt/down）= **240アトラス・960方向の表示ポーズ**。
登録実体の集計では196枚が1列×4方向、旧4列原画44枚は保全して接触点の1列を
表示する。物理セルは196×4+44×16=1,488。登録960方向を専用8動作全部の
完成と数えない。guard/moveの専用登録は0枚で、既存立ち絵・移動処理を維持する。
これは実registryの構造集計であり、原画再生成や新規納品の数ではない。
画像のSHA・透過・接地・実戦検査は下記ゲートで別に確認する。

最新のユーザー方針は「各動作・各方向1フレーム」。新規の画像生成は指定Work
チャットのみで行い、わたあめのコード側は受入・検査・統合を担当。既存立ち絵、
旧アトラス原画、セーブ・装備・各編の音声方針はそのまま。キャラを別人にしたり
左右反転で非対称装備を移さない。

## 画像仕様

- 1人・1アクションにつき透明な独立アトラス1枚。保存先 `public/sprites/frontier-quarter/hero-actions/<portrait>/<action>.webp`。元の無圧縮PNGは別保管、実ゲーム向けは透過保持lossless WebP。未確認原画をこの配布フォルダに入れない。
- 1セル 256/384/512px 正方形、新規の6戦闘動作は4行 × 1列（各方向1ポーズ）。旧4列原画は削除しない。registryの互換認可は4行×1〜8列。上から北（右上・NE）、東（右下・SE）、南（左下・SW）、西（左上・NW）。既存の `quarterHeroFacing` と同じ。旧複数列原画は時間順、全行で同じ時間点を保持する。画像の回転、裏打ち、クロップ代用は禁止。
- 俯角30°、方位45°、現在の立ち絵/歩行の画風・顔・武器配置・キャラの体格を維持。足元または影の投影接地点の座標を方向/フレームごとに0〜1で登録。剣先・ローブ・髪の下端を足座標にしない。セル内で十分な透明余白、他セル侵入なし、基準サイズと足位置に揃える。各既存立ち絵の同方向 `standingFeet` を実画像で計測して登録。
- 6戦闘動作は発動・命中・回避・被弾・倒れの各瞬間を1ポーズで表現する。旧アトラスでは接触点の列を固定表示し、外側SVGの効果・位置移動・元立ち絵への復帰を維持する。ガード・移動は専用原画が登録された場合のみ従来の時間軸表示。武器/魔法の効果光線そのものは既存のエフェクトに任せ、絵に派手な重複効果や影床を焼き込まない。SE・ボイスも既存処理のまま。

| action | 実戦の cue |
|---|---|
| strike | 主人公からの斬撃・打撃・刺突・射撃・同系統技 |
| cast | 主人公からの魔法・回復・その他術技 |
| special | whirlwind・shadowStrike・faultLine・galePike・splitArrow・cometfall・prismBolt・stormCircle・kilnBurst・archiveRay（表示のみ） |
| guard | 主人公のガード/防御、受け止め |
| evade | 敵から主人公への実miss |
| hurt | 主人公が実HP損失を受ける |
| down | 実HPが0になる最後の損失（戦闘終了フレームでは cue.ending の行動前HPで判定） |
| move | 戦闘内で実移動/押し出し先が主人公 |

## 組込み

`src/mini-games/school-trpg/adventure/heroActionArt.ts` の `HERO_ACTION_ATLASES` に portraitごと・actionごとの項目を追加。
```ts
// 書式の例。実原画が届いたらハッシュ・各接地点を正確な値へ。
// この例の値をそのまま本番登録しない。
{
  file: 'sprites/frontier-quarter/hero-actions/f1/strike.webp',
  sha256: '<実ファイル SHA-256 64桁>',
  cell: 256,
  frames: [100], // 4方向各1ポーズ。値は表示窓の時間重み
  standingFeet: [[.5,.92],[.5,.92],[.5,.92],[.5,.92]],
  feet: [
    [[.5,.92]],
    [[.5,.92]],
    [[.5,.92]],
    [[.5,.92]]
  ]
}
```
表示窓は従来のcue仕様のまま（斬撃210ms、魔法170ms、反応176ms、移動180ms、戦闘不能は当該cue終端まで）。strike/cast/special/evadeは min(2, 最終列)、hurtは min(1, 最終列)、downは最終列固定。1列原画はすべて列0を固定。guard/moveの複数列のみ時間重みを表示窓に比例配分する。既存SE/エフェクトのdelay・ターン・当たり判定は変更なし。実target方向へ向き、同一共有攻撃の重複アニメを避ける。重なったcueでは被弾・戦闘不能を優先。方向画像は共通256単位の既存SVGキャリア内に立ち絵足位置に合わせ配置。画像が未登録/不正/読み込み未完了/寸法違い/読み込み失敗時は元の立ち絵を表示。モーションOFF、OSの動きを減らす設定でも立ち絵表示。既存モーションの transform・flash・effectは外側SVGを保ったまま働く。保存フィールドは一切増やさない。

## 新規素材の受入ゲート

1. 個体を既存立ち絵・歩行・装備と照合、全方向・全コマ・接地・欠け・背景透過を目視検査。
2. 元PNGを可逆変換したWebPのsha256、寸法、4行×全コマを照合。 `node scripts/audit-frontier-hero-action-art.mjs` で登録ファイルのパス・SHA・透明・各コマ外周・空白・足位置移動後のクリップを確認。originalは配布しない。
3. `node scripts/test-frontier-hero-action-art.mjs` と `node scripts/test-frontier-quarter-motion.mjs`（auto/tactical、縦横/PC）を実行。前者の登録fixtureは既存歩行絵のリサイズをPlaywrightにだけ供給するテスト専用の画像。**アクション完成素材ではない**。
4. 実戦で登録された各アクションをそれぞれ発生させ、反応・発動・戻り、専用SEの重複なし、既存敵/仲間・保存と終了後の立ち絵を確認し、実ゲームの画像/動画を共有。


## ImageGen 制作記録（当時の受入・旧4列原画の履歴）

以下は当時の旧4列原画・制作手順・保留の記録。現行方針・登録数は冒頭を参照する。旧原画・SHA・当時の受入記録を現行の1列原画に書き換えない。

| 人物 | 動作 | 原画PNG SHA256 | 可逆WebP SHA256 |
|---|---|---|---|
| f1 | cast | 2e0b248503ced3e1ae28679e9acaaca50bf0c59615651f7b5c9f189b166df71d | 8b83d10403aa2e65bd1f6c3338cc524372057d2ecdfab05aec3be18bf9584d59 |
| f1 | down | 476633e006cd085d402f18fae100f0d9f01ba933129a48a9428442c59b1c7830 | 2a5cc5f88a735e003b501798fa37960fe1f0aee82c2c6c4f34d727eee8a7ae61 |
| f1 | evade | 3d5e3873263b163102174be323d64b4edb191618ac0432a3dd279e872cfab57c | 63ea1108a5bdba95f5824e5e8329dbf19b468510c813feae65dc2f0bb10512a9 |
| f1 | hurt | 5a2efdfb21b1b1f01a4a513bbf3b34b9b36b11ef13d4a4599aa76243d9a7da0e | 43a692f76b1fdbeb0dc86cc36875f23595b94fe66346cc041f966be61dd1a512 |
| f1 | special | 3aa666c6cdb9ffbbc8bcc9105a3440a3de6269819f158520e0bfb9efd109add9 | cd55f71aa0788940c95be36909388189c37fa271b1341d03ed3fac3823af2a24 |
| f1 | strike | 66365662ff6098e7773ddb3b72e2d9940d4322b43fa2dfcaf57dfeab0230c76f | ed381f8c9c69ff5617fbf0e2e01d0646cc85e5093304df6134b705ffd25e8441 |
| m1 | cast | 4109c7b0a10b00eb422c3c63495ef577179045e30b673b8bbaee9a3f4ea0be48 | f20f9622b97d897066e60cae0a7d3e7672225e4bc2d8436387acefb87a82c50c |
| m1 | down | 240734547115ea3fe6be3cf9785e0bf86f2f00cc4b4d73867c713f10b9f6546e | 593a4ca49b86139dc4fde224111dfeb79c971b6775838464b072408db5840eb0 |
| m1 | evade | 583723b147554ad47d091c8d9d7d21af6dc2d972baa4c9187b4ad9dbf8e8557d | d744214a3b98b5019305e2d35fb3b38186158487f125cbe3a775a4aab5ddeee0 |
| m1 | hurt | 7bf15493c35a5a5eefba819f82f99b49030c75f6f5f22eb53247a4d70cec1e80 | e3e5b11b93b2c6814c4d5b5e58538c9ebb2273de462acdab546b888b02475f56 |
| m1 | special | e01612b3822f0e23e1138d7256b322708440702a82724a0dc7b2c1aaa70cb06a | 732d27ec25c92b6586e7cba745aae370ad43eb1813bf52a658515d53126c00dc |
| m1 | strike | 4e4f3775c8999ae566382688bc96916b8e0673118d6c2cfc2fc4960494beb492 | fa258b8f8bf613cbe774ffbb1b8d14952633667171d4fa0491ffceee186089f3 |
| f2 | strike | 68541d253fec6e74ade20afe968dc723f5ed525ffa1ed0671b7a103a60ae0eab | b17f2cebe49b3c83b58aa8ec554eafe58bf04fdaf12f0af37865d951c2ca3e09 |
| m2 | strike | 3a48a9c7f274e2baf3298f5c08d6b8e0c61a0ce0d4de51809ba3d0786d8f0e5f | a871c8300f44e9264f3548c14154f1b96490b0b51b28b319d104d5806932456d |
| f2 | cast | 7a216e32eb0a01ebd5e2d8ad2472e9a02f66b80a51fae4f022385649908ef375 | e5b55faaa680fac8edafcbd58188586945fdd8c075d27338171c66649599aac8 |
| m2 | cast | 8f03930f3bfb86b7cc062188720a69cb46758a8d1464efa73c9945677bf6e1f3 | d1e917ef999001d088ed5e61e16cb89fed9898cc4479a46ebcdaa20978c6e422 |
| f2 | special | 57905b299fe1f1fde37fb888f7133cef481f829bc128b9fd0135dc47c8de4fad | 5bb806682fcd2973f494b928a6031482deda1cf825f4495d311be5c666ea02b4 |
| m2 | special | cc7b959d7540f1de7c60aca28fc1f9ba407702558cf33610dba5b189ba18d506 | 3689719ed457dbabad5db9c52d67a1642a5145d6af3eb6d4cceb41bfaeb6cafd |
| f2 | evade | 1cbc2fb674acc8d9f18f5f105292536d46f382d7219fbaad24b50758c1523061 | 80872b5adf2618431c51686d7a2f8221b336f12ace9787388799eee76df84cf7 |
| m2 | evade | 145dd284af1b4fc36b012f364db9a7a307a3b91c05a5d4b0bf9fb5e79fb9d74a | 680208ba34e4afb0ccad33cff53e055669c4f6b409a20358eadbd240b201200a |
| f2 | hurt | 9798d4e17c05b084c65b65e08369aa8a0ab81be79f88bc514dbc8c8e35e4f060 | df9644f8a8bf3dca835cd8fc2c74615d6f1a6e5516ecf0954c7a7ed53017140b |
| m2 | hurt | 2d292c053e4f093f5a68530a120b6495d69cc8f77d9cdd3ff2ca684b85281d0e | 67ceead14af33c3cd7c14e8707545a5fbb959d3a669ac5ceae25cfc1e9aefba2 |
| m2 | down | 40421b0f21630c9b0be93b80d6fd844aa7c18ab7586699f080fa2e6b043ee773 | 567dd5d0c8c6e93165965998eab217213a21e43add470429538ce52d64c00b30 |
| f2 | down | 2dafcaf731a99892c8a9ca2d864f71828c1c2a0a83986f6a6b14d1449349effb | da39859e3170594afd2419644fe9ca5e2b8bb872a877408e6ca8d3a362db4854 |
| f3 | strike | a901dc46f0952e963cce0bec5061abbf1cf4252a37e87908d4a5bf351efcc8d6 | c220cb2482d4ed2a491e3b6838bd4076c96de32c0eee693b001e3231ca509242 |
| m3 | strike | 4c5bbbab564285de5673af5186c3d3b8f80075541b8a758afc07b2be66ae090c | d38ad7d82e73f9c933e90bf079f62049d5d4b8ae706b332422e4a5ed8e2af490 |
| f3 | cast | 41740a9613cf9991c5a4d303588a674b249c6866229551152c141b31b7f2e0a6 | ce72aeb9467551c37d873da762a094ecc4cd4b135b93545b281601f2fc968ab6 |
| m3 | cast | 64a1c5fc3dfb8ddc46782ff5c9d172308ed1187100909606cb899b120ece27cc | 6e7995c745b6db719e16aa8652a3db0c03d396d05f903731ad93b53d70145a66 |
| f3 | special | 642015c34e5fc5ed87cc6c3a332acaf3120f8c3c00aff378211643b707706e3d | de3bfc170c9616e9ecaf61a8534d587a7ddb5ce527c24a1f255513dc7cc904ba |
| m3 | special | de3496ce2b927d3d083b53f3abee08f520682ee18505933f7cfab940a310ddc0 | 45e73b293bc4b102b3f55f3d8032c768d2968f8f5c27a663621b822761f7ff30 |
| f3 | evade | 4a4f105b4bbf6703a901b30907cb85992ce31820b2336520ed98258805d738ba | dcdfd790c3aba01f2b4085b48c6d2e42cbac24570ac2446a1f69703054cc7ba8 |
| m3 | evade | ce3def801e6f9fdd6aa0c9a4989c5dae20de17f6f998e8d116e0fe509530333f | abbfcfbfb83a82360df85dfbeb1464128a799b0fc7e5637dd61d961ae39e03ae |
| f3 | hurt | e8a204820db8bfb8d3703268b13ad997c6c8746cd2bfaee4f305a59fb03f95cf | 95556c51362e47e21573acda6c51caa39685641c132f7d3e457e0f02b845adcc |
| m3 | hurt | 433dde084055a965c0297b8e20ac0fe95938eded349ce79494e1d49dd803b684 | e181a874aaf584ef2cfd46930dce8c36af2d3d32766d64eb5bd15b7933a1243f |
| f3 | down | b5e7a71483f7be352dfd9d05373d2567110b418dc07ed2a7581f8827843f382c | 1927fd92a08deafac180cfaf6ac3f21951fd9b61e956c7277fc0546a7809f965 |
| m3 | down | d46e86d69a11dc4a269dda1b2a64435126f52899c1cf665fa3dee71a50f390a8 | 8b28a0fafd403a580c75ac302cbe15b35847689d070e2a8c8e97e1a21fa97548 |


## 第三十五弾：m4通常攻撃を受入、f4は原画再提供待ち

- Work由来のコミット `b6e8b22a46a42788a93b3d16d78fe87a85d2ca3f` に両方のWebPが収録された。Work台帳の原画PNGは生成環境保管とされているが、受入側では入手できず原画SHA・変換前後の同一性は未確認。
- **f4は登録保留**。Git原本のWebPは786,444 bytes、RIFF宣言943,006 bytes（156,562 bytes欠落）。実SHA256 `bf7cf31e14884d290b2cdeea7fd2a15c9e060d266cb0352f4f24f6325e597bde` はWork台帳の旧値 `8906f53faec196f5ccf55922a68cb6569ae062d93be581badb084ca05f9c77fb` と一致せず、PillowおよびsharpのWebPデコードも失敗した。破損素材・登録を配布候補から外す。原物は上記Workコミットで保持し、正しい原画または完全な可逆WebPが届くまで立ち絵を使用する。補完生成や不正SHA置換はしていない。
- **m4通常攻撃のみ受入**。WorkコミットのWebPは771,530 bytes、RIFF宣言と実SHAが一致する。1024×1024可逆RGBA WebP、4方向×4コマをネイティブデコード、既存立ち絵の紫ローブ・眼鏡・星図書と4方向（NE/SE/SW/NW）で目視照合。構え、開いた本、発動、戻りが各方向で整合する。
- m4の既存立ち絵と16コマを実画素計測。各256セルのalpha≥32の下端10行をalphaで重み付けした足元投影点の重心を登録（立ち絵 NE/SE/SW/NW: 139,234 / 118,233 / 143,233 / 117,234）。補正後の透明セル境界・表示範囲は全コマで監査する。魔法・必殺・回避・被弾・戦闘不能は未登録で、既存立ち絵を維持する。

| 人物 | 動作 | 原画PNG SHA256 | 配布WebP SHA256 |
|---|---|---|---|
| f4 | strike（保留） | 受入側未入手 | 配布なし（破損原本はWorkコミットに保持） |
| m4 | strike | 受入側未入手 | 5e0caf7f275c75bad3ed1fee087c9b571702e446059889ba847775cb3998a2dd |

## 第三十八弾：m4魔法の受入保留

外部コミット `3f24138a49009a68951fd5d65f43dabf5e630645` のm4/cast.webpは実786,444 bytes、RIFF宣言797,382 bytes（10,938 bytes不足）。実SHA256 `532a8f9dd1d33066007de59eb4e3bc8318666ecee779938751a81dabf8fb0dea` と登録SHA256 `0c65949e221a6ccbdda82fdef725f77713a4d22de829c40cb83795cf106b89fc` が不一致、Pillow decode失敗。原本コミットを保全し、完全な素材を受領するまで配布・登録しない。m4魔法の既存立ち絵fallbackと通常攻撃を維持する。

## 第三十九弾：転送切断を公開前に拒否

外部コミット `607a60dd62e5654f1e6936df08a09c298b5b0fe9` のm4/special.webpは実786,444B、RIFF宣言957,826B、171,382B不足、実SHA `c80df4f219f33c6f0f5d2f3b78f1cb12e3c7f945d2cbc0a639c758511fe86047`、登録値 `6b2477d693c660f6e75a63b724fa90e45f039c1603065e6297651f3153801154` と不一致。完全な原画の受領前に配布・登録しない。f4 strike、m4 cast、m4 specialは同じ切断境界なので、原画PNGまたは正常な可逆WebPをLibraryに保全し、アップロード後にGitから取得した実物の長さ・RIFF宣言・SHAと全セルの実decodeを照合する。公開前のPages検査にも同じ監査を適用。転送に失敗した素材は新規生成を繰り返すのではなく、保存済み原画を受け渡す。正式成功前のmain直接反映をしない。

## 第四十一弾：m4回避の正常受入

外部コミット `9d7292fd330ab0836868c918e542e77c4ded57d9` と `b39cccdbbe463ee6f6d88dea8207a48660aa70b2` のm4/evade.webpは一致、778,134B・RIFF宣言長一致・1024² RGBA実decode・SHA256 `a2949a4ce294cc2528e7551fc30e00bef89efd18ae6e1f01b44a88ed3c44faf5`。既存星術学者のローブ・眼鏡・星図書・4方向を目視照合し、16コマの足元下端10行のalpha重心をx/y双方で計測して登録。全38枚608方向コマのRIFF/SHA/セル境界/接地補正後の画面外切れ監査合格。既存通常攻撃と未登録魔法・必殺技の立ち絵fallbackを維持。原画PNG自体の照合は未入手のため行っていない。

CPU2倍の実ブラウザ戦闘にて通常攻撃と魔法立ち絵fallback、冷間モーションOFF/OS低減0リクエスト、実タクティカル戦闘の防御入力からエンジンが発行した敵missの専用回避3コマ以上を実際に描画し、正しい方向・接地・立ち絵復帰、状態/セーブ/既存音計画の完全一致を確認。

## 第四十四弾：m4被弾の正常受入

外部main `2c71164403a6d71d9ce1c8bb8fa06076e7b07823` とdev `0799ae14134b417d178421cbde754269098fbd32` はm4/hurt.webp完全一致、730,880B/RIFF宣言長一致/1024² RGBA、SHA256 `5331f29d9c042fd14a271c226a652cab9781bb5b4fca598b6599c0841b93a87e`。既存星術学者の非対称ローブ・眼鏡・星図書の向き4方向、被弾・立て直し16コマを目視し、各セルのalpha足元下端10行重心x/yを計測した登録値に更新。新規原画生成なし、原画PNGは未受領。

全39アトラス624方向コマのRIFF/SHA/4方向セル境界・接地補正後クリップ監査合格。CPU2倍・1200×850の実戦闘では、戦術戦闘の本物の通常攻撃入力→敵からの非致死hit→専用被弾コマ0/1/2、向き・接地・立ち絵復帰、保存/戦闘状態/効果音計画一致を確認。通常攻撃・回避の実描画、魔法未登録fallback、404、モーションOFF/OS低減時0リクエストも回帰合格。

## 第四十七弾：m4戦闘不能の正常受入

外部main `173a053a48d65076dd44c07a32e4d21b8cfe4ffa` とdev `2dfeb2d8dab5f792e704e01afd4e82fb3a8172e7` のm4/down.webpは644,580B・RIFF宣言長一致・SHA256 `c18e815da1a1914ced9af9d9ada24da28935ea156079547e2549c6de65b0a3a3`、1024² RGBA完全decode。4方向の紫ローブ・星図書・眼鏡を目視し、立位→よろめき→膝→伏す4段階を各方向確認。原画PNGは受入側未入手、既存未登録のf4 strike / m4 cast / specialは引き続き保留。

全16セルのalpha>=32の下端10行重心を実測した。後半の伏せ姿勢が横長で、本が身体の足元から離れるため、生の重心を使うとセル内の表示キャリアの左右を切ってしまう5コマは非透明矩形＋立ち絵既存足座標を基準に4px内側へ制限した。透明RGBの色残りはalpha0で画面に現れない。実40アトラス640方向コマのRIFF/SHA/透明外周/足元補正後の全コマ監査合格。

CPU2倍、1200×850の実タクティカル戦闘。合法な1HP・町帰還ルールの検証用セーブを用意し、cloneで実エンジンの致死反撃seedを確認した上で、本物のStrikeタップで致死hit・戦闘不能を発生。downの0/1/2/3コマすべてを向き・crop・接地座標ごと検査、cue後は既存TownOverviewの市街へ帰還（既存救助処理・費用・HP回復）、保存済み敗北状態の再読込、演出がstate/save/SFX計画を変えず一度だけ鳴ることを実証。通常攻撃・未登録魔法fallback・回避・非致死被弾・404、motion OFF/OS低減cold 0 HTTPも実証した。

## 第五十二弾：m5植物学者の通常攻撃を正常受入

外部main/dev同一 `6ea128caeeeddc6bfc28827eb9517333fc70bd36` のm5/strike.webpは697,342B・RIFF宣言長一致・1024² RGBA完全decode。実SHA256は `26345370cebe6352fbb067c4e00b0d701dfc0df3dec656544faa9eb0d42c101c`。外部登録の `26345370bece…` は4文字部分の転記順誤りであり、実バイナリは完全正常、registryを実値へ修正。茶髪・緑マフラー・白いコートとポーチ・植物束を既存立ち絵と4方向目視照合。原画PNGは受入側未入手。

既存512²立ち絵4セルのalpha下端10行重心は NE/SE/SW/NW順145,234 /112,234 /140,234 /106,234。新規4方向×4コマ同基準の足元重心を実測し、攻撃の広がる第3コマ4方向は非透明bbox基準で4px内側に制限。他の12コマは計測値をそのまま登録。余白のRGB色残りは透明alpha0で表示されない。全41アトラス656方向コマ、RIFF/SHA/透明外周・接地補正後全画像切れ監査合格。

実CPU2倍1200×850の自然なダンジョン戦闘で通常Strikeから3コマと敵の実反撃を確認（受ける側の反応で後半動作が中断される通常仕様を維持）。続いて同一の自然戦闘で実Strikeを2回行い勝利、第2打の0/1/2/3全コマ、接地・向き・crop・探索画面復帰、状態/保存/効果音計画一致を検査。未登録魔法立ち絵fallback、意図的な画像404、motion OFF/OS低減cold 0 HTTPも実証。既存正式CIの同一テストにm5実ルートを追加。新規原画や音源の生成なし。

## 第五十八弾：m5回避素材の三方向受入・NE保留

外部main `796535b06ffe20eed05913be614e6c7bdb903c2d` / dev `8faea4df3c4b8f4b5eadf3135621364135e90e5d` の同一Git blob `f5a2994a98ba37798c5d8a1cbc6bfe2ca524979f` は712,638B=RIFF宣言長、SHA256 `17d4dec36087f67c465e61d63b11baa10f80adf603d55de5922f0245ee79c908`、1024² RGBA完全decode。茶髪・緑マフラー・白コート・植物束、4コマの立位→身を沈める→回避→立位を既存原画と照合した。行1/2/3（SE/SW/NW）を正常受入するが、**行0（NEのはずが顔・胸ベルトが見える前向き右）を4コマとも保留**。原画PNGは受入側未入手。原本を保持するためWebP全体を改変せず、登録の `directions:[1,2,3]` でNE専用の動作を拒否し、そのclip中だけ正しいNEの既存立ち絵、終了後は本来の立ち絵に復帰。実際の戦闘状態、効果音・保存・時間・他の未登録fallback、既存6主人公の全4方向を維持する。将来正しいNE原画を取得し、上下左右セル・接地・全方向作画照合後に制限解除する。画像まるごとの完成扱いにはしない。

全物理16セルの足元下端10行alpha重心を実測し、行0/1/2の第3コマは非透明bboxによる4px内側制限で補正。登録済みm5立ち絵足位置は前回値と同一。全42物理アトラス672物理方向コマのRIFF/SHA/正規alpha外周・crop後画像切れを監査、正規方向コマ668・保留方向コマ4と別指標を記録。

実CPU2倍1200×850の自然タクティカル戦闘で本物のGuard操作→敵miss、行0は正しいNE立ち絵fallback（非採用アトラスはcropしない）、同一敵との合法な実UI移動とGuard操作で行1の本物のmissを生じさせ0/1/2専用コマ・向き・crop・接地、cue消滅で復帰を実証。双方の状態/セーブ/効果音実行結果は元の計画と完全一致。通常Strike/実2連勝利の全4コマ、魔法未登録fallback、404、ゲームOFF/OS低減cold 0 HTTPを回帰。実戦とは別に4サイズのレンダラ回帰でNE拒否とSE/SW/NW選択を全方向・不正direction配列拒否とともに検証。新規画像・音源は生成していない。

## 第六十五弾：m5魔法素材の三方向受入・物理行対応補正

外部main `705d7837bda8ccef3508ceabe6d0f2baed655861` / dev `8bf52af7f6702160faf59b6576f2bf1dd33c6dd5` 同一Git blob `fb86ebbc37586c6e8a65372aee3d4fec3ca8aa1c` のm5/cast.webpは344,240B=RIFF宣言長、SHA256 `7202c55b5d0396b9fad99bfad7c52aa6f1172f8504ec98a28866370d8b192c39`、Pillow1024² RGBA完全decode。全16セルは非透明画素がありalpha外周0。既存立ち絵の茶髪、緑マフラー、白いコート、薬瓶と植物束を照合したが、物理行0はSE、行1は最初がSW・後半がSEで方向不連続、行2はSW、行3はNE。NWが未完成のため、原物を改変せず、論理方向NE→物理行3、SE→行0、SW→行2に明示対応し、行1を保留する。NWのclip中は既存の正しい背面左立ち絵を表示し、実時間に従い復帰する。NW4コマの新原画を受け取るまで全4方向完成とは扱わない。元PNG未受領、新規画像生成なし。

立ち絵のNE/SE/SW/NW足位置は前回値を維持し、物理16セルのalpha>=32下端10行の重心x/yを計測して登録した。論理方向の立ち絵基準と物理行の接地を明確に区別。設定の行配列は4要素の0–3整数全単射のみ受け入れ、重複、欠損、範囲外を拒否。既存全登録のidentityおよび前回m5回避NE保留の論理方向maskを維持。全43物理アトラス688物理セル（有効680、保留8）RIFF/SHA/セル境界/表示後画像切れの監査合格。4サイズCPU2倍の実レンダラ回帰で全4方向(NE→3, SE→0, SW→2, NW立ち絵)、既存回避3方向+NE保留、404/モーションOFF/OS低減、期限後の立ち絵復帰を検証。

実タクティカル戦闘の合法移動を使い、エンジンの自然なStarlight魔法イベントで方向別の描画、終了、保存、効果音を確認する。通常攻撃、回避、従来の動作OFF/OS低減抑止・404挙動も同じテスト内で確認。

## 第六十九弾：m5北東回避・北西魔法のリテイク受入完了

指定Work外部main `a8d76ed7069998c01dc1569e3c6ca94ab1bd0b86` の `docs/frontier-renewal/m5-retakes/` 原本2枚を取得。回避NEは150,604B / SHA256 `df872138e9e6d55078e8cb476f9f6b6cf44463207f0a17376ac990f2e315b67e`、魔法NWは148,754B / SHA256 `44bd90bc389f90030b0e1839a715b7ca0b4965e652991686533084a7bc17cda9`。ともにRIFF完全一致、1024×256 RGBA完全decode、4セルの辺alpha0と実立ち絵の背面右/左を照合。元アトラス2枚の実SHAも原本付属の記録と完全一致。

Pillowの可逆WebP exact=Trueで回避物理行0（NE）、魔法物理行1（NW）だけ透明も含めて全画素置換。元の残り24コマは透明RGBまでRGBA完全一致、リテイク8コマも原本とRGBA完全一致。新アトラス、回避666,134B / SHA256 `121b2375dcc082041c8b28f414099341b3d813b2c5f5f9417aaf21a3ff55e292`、魔法867,172B / SHA256 `766cac85c63b5e0d392c3289bb6f3916c22daeaad0b109302de67f276e93b564`。1024² RGBA、RIFF完全長・再decode後の全画素一致を確認した。転送後はこの値をGit実blobで照合し、切断・再圧縮を許容しない。

リテイク全8セルの実alpha足元下端10行重心を登録（回避NEは145/144/144/145,231、魔法NWは105,231の4コマ）。従来の立ち絵基準、魔法の物理行対応[3,0,2,1]および全動作時間配分を保持。該当の方向制限を解除し、43物理アトラス688物理/688有効/0保留方向コマ。これは登録中の方向セルの解決数であり、以前に転送不良で未登録のアトラスまで完成したことを示さない。

CPU2倍1200×850の自然戦術戦闘でNE回避 seed1972 の0/1/2/3、SE回避0/1/2、Starlightの全4方向は各0/1/2/3（NW→物理1）で実描画、方向・接地・crop・立ち絵復帰、状態・保存と戦闘SFXの既存計画一致を実証。通常Strike二連勝利、画像404、冷間ゲームOFF/OS低減0要求を回帰。4サイズCPU2倍のレンダラでは全4方向の回避・魔法だけでなく、旧保留方向を明示したテスト用catalogで既存立ち絵fallbackと不正行対応拒否、画像欠損、低減設定も回帰合格。

Android配信のm5スコープを再生成し、2行のサイズ・SHAのみ変更、無関係行を保持することを実証。隔離Web/Android生成で実m5アトラス3件のサイズ・SHAとスコープ外sentinel1件の完全一致も検証した。ビルド本体の正式配信検証は統合ブランチで実施する。新規ImageGen・音源生成なし。
