# Little Rook Chess｜学ロ ひと手の工房

- 左右上下で盤上を移動。Aで味方の駒と行き先、Bで解除。合法な候補だけ小印、対象駒・王手と選択は色だけでなく線と形でも識別。
- 目的は「指定駒を取る」「王を動かさず王手を防ぐ」「ルークで王手」「一手で詰ます」のいずれか。味方駒を飛び越えたり、王を王手にさらす、王を取る着手は拒否する。正しい目標を達成した一手だけ体験済み扱い。合法でも目標未達なら短い合図を出し、同じ盤面に戻して挑戦回数を減らす。
- 短編は独立の2盤、単体30秒または将来ホスト期限。全編10盤は別の配置と課題で、続きは全編のクリア時のみ保存。原作の完全なチェス対局の移植ではない。
- 全景は128×64の2:1 LCD。かな／英語、輪郭の異なるオリジナルの駒、二つの配色、短い独立効果音。ブラウザの音声はRushに接続された場合のみ共有音量／停止を尊重する。
- 配布範囲はOliver Krausの固定Arduboyソースの方向と障害物ルールのみ。BSD-2-Clause著作権表示・条件・免責はCOPYING.txt、出典と変更はSOURCE.txt、再現方法はBUILD.txt。原作のROM、駒絵、フォント、盤、表示ライブラリや音のコピーなし。

The isolated 60-title candidate registers this cabinet on Puzzle and uses the real host-owned 30-second deadline, existing debug-only opening, shared cabinet and Return focus, and local effects output. Discovery requires a real goal-solving move, not input, an off-goal legal move, a mere check offered as mate, or an own-king illegal move.
