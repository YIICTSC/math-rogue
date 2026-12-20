# Mystic Balloon｜学ロ 風船の庭園（独立移植試作）

- 原作：Mystic Balloon、TEAM a.r.g.、MIT ©2016。固定ソース： [ライセンス](https://github.com/T-arg/ID-34-Mystic-Balloon/blob/2de8a577f2ecc1ebcd375a466fcdbc9a7d005c96/LICENSE)、[落下速度の範囲](https://github.com/T-arg/ID-34-Mystic-Balloon/blob/2de8a577f2ecc1ebcd375a466fcdbc9a7d005c96/MYBL_AB/player.h#L145-L161)。浮遊開始までのオフセットと落下の上限だけを移植。元の面、背景、道具、キャラ、曲、機器ライブラリ、ROM、FXデータを使用していない。
- 風船で段々畑をわたるオリジナルの8コースと、独立した22秒の短い試遊を用意。左右で移動、Aでジャンプ、降り始めたらB長押しで降下をゆるくする。開いた気球で「しるし」を通ると取得。着地で空気を補給してから次の段に進む。飛び石の高さ、間隔、しるしの数はそれぞれ異なる。操作のない待機・地面でのB・風船なしジャンプは発見にならない。
- 128×64の表示にひらがな・カタカナと英語。入り口と出口の形、未取得の縦点線と取得済みのチェックで、色が違って見えても判別できる。二つの配色、描き下ろしの温室シルエット、風船としるしの新規合成音。A/B・左/右は標準筐体の実タッチターゲット。
- 本編の初回クリアで次の庭を保存、試遊では本編を進めない。最初の有効なしるし取得だけが実プレイ済みを通知する。後からRushへ組み込む場合は探索ジャンルを推奨。
- 本ブランチは独立試作のみ。ゲーム一覧の登録、main更新、公開は行わない。

配布予定WASMは `4842` bytes、SHA-256 `bf005bd7b66c99b16e2d08ba023c8ebe2733b43448cea3ea6ddfeee939e34abb`。外部importなし。落下速度・開始オフセットの36,450状態、8コースと独立試遊を専用CIで再現する。ブラウザー検証はキーボードとタッチ入力の検証環境で行い、物理端末試験とは区別する。

## Rush integration candidate

Exploration shelf entry `lab/pocket-mystic-balloon-canopy-lab`; the 22-second Rush clock remains authoritative. A real held-B airflow marker is the only qualifying event. A ground-only B, a jump without B, or an idle timeout does not open the encyclopedia; earning a marker before a later drop or timeout does. The distinct eight-terrace edition saves its own progression only after reaching its exit. Uses the shared guarded Back focus and owned Rush SFX hooks; no new external media. Expected candidate only, not a claim of public release.
