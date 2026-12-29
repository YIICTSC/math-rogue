# 第73弾: m5 被弾原画の受入検査
外部Workのmain `8cdfa0abd0035267dd8a728a70b3e19054204f4a` / dev `5b1d5a12de49fdc0b58a42618eb97f66d5cd9db0` の `m5/hurt.webp` を、W72候補 `54856c8898847b1d39a17fb8fd2f5a6b9b6b92fd` の既存登録に追加。新規原画・音源なし。実ファイル728,024bytes、RIFF長一致、WebP RGBA 1024×1024、4行×4列256px、SHA256 `a34e9bc85493cd799dd4a517c50e68fce05f326859968d4a955db79049836227`。画像は再加工していない。

既存立ち絵 `m5.webp` の方向はNE/SE/SW/NW。受領原画の物理行はSE/SW/NW/NEで、Work初期のidentity登録では各方向の描画が違う。 `rows:[3,0,1,2]` に補正。NWの物理行2は中間2コマの回頭が前左→右と一貫せず、方向3の4コマは保留。 `directions:[0,1,2]` で北西の被弾は既存北西立ち絵・被弾効果にフォールバックし、原画は消さない。
- 4行16コマは全て独立透過、alpha>=32のbboxはx56–200、y19–238の内側で、四辺alpha最大0。最下点から4px以内のsupport-x中央値と実最下点を計測し各コマの足元を更新。既存方向の立ち絵接地点に揃えても16コマ全てクリップなし。
- W69回避NE/魔法NWの受入済み行と既存他全43atlasを一切戻さない。
- カタログ：物理44 atlas / 704セル / 有効700 / 保留4 / 有効175方向。被弾8atlas、31方向。旧688有効セルに受理した12のみ追加。
- Android `--update-prefix sprites/frontier-quarter/hero-actions/`。28,367→28,368、上記ファイルの行だけ追加、その他28,367行同一、visual-elementaryのみバージョン更新。
- テスト： `node scripts/audit-frontier-hero-action-art.mjs` / `node scripts/audit-frontier-catalog.mjs` / `node scripts/test-android-asset-manifest-scope.mjs` / `node scripts/test-frontier-hero-action-art.mjs` / `CPU_THROTTLE=2 PORTRAITS=m5 node scripts/test-frontier-hero-native-combat.mjs`。開発時の被弾単独再現は `HURT_ONLY=1 PORTRAITS=m5 CPU_THROTTLE=2` を同スクリプトに追加。正式CIは既存完全テストに4方向の実反撃証明を加える。
- 実戦は作成済み戦闘を注入せず、正規入口から歩行・Confront・合法戦術移動の1/4/5/1歩を再生し、実Strikeで非致死反撃（seed0、NE/SE/SW/NWの実HP変化−3/−3/−4/−3）。有効3方向は4コマの物理行・SVG crop・接地、NWは立ち絵のみ、終了後の状態・保存・既存SEを比較する。
