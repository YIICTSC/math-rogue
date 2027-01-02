# 放課後CLASH v14: 学園アクションRPG

## 参照と設計
ユーザー指定の攻略ファン資料の [基本事項](https://syodai.g3.xrea.com/info/info1.htm)、[詳細事項](https://syodai.g3.xrea.com/info/info2.htm)、[道具](https://syodai.g3.xrea.com/info/item.htm)、[進行](https://syodai.g3.xrea.com/info/chart.htm) の公開テキストから機能を分類した。参照作品の固有キャラ、固有技、台詞、地名、文章、絵、音楽、ソースコード、バグは採用しない。競技・交流試合・文化祭の安全な学園世界として独自設計する。資料内にある実在の危険行為・一般人への攻撃などは採用せず、練習相手・安全な道具・技能チャレンジに置換。参照資料の攻略表・画像を複製しない。取得できないページについて完全網羅を断言しない。

| 機能群 | 放課後CLASHでの新しい機能 | 実装・検証 |
|---|---|---|
| 探索、エリア解放、交通手段、終点から戻る | 9地区、12接続、3段階解放、歩行/駅移動/訪問地への急行、帰路パス | 純粋モデル・地図 |
| 回復、再挑戦、セーブ | 部室休憩、屋外進捗保存、敗北でチェックポイントに戻る | 純粋モデル、v13保存検証への統合 |
| 会話、情報、依頼分岐 | 6地区の交流依頼（協力/個人鍛錬）、関係値、試合報酬、交流履歴 | 実際に勝利した相手で進捗、受領一度限り |
| 異なるタイプの敵、複数の敵 | 陸上部、運動部隊長、舞台部、工作部、研究部、地区代表、決勝代表の7分類 | 個別HP・攻撃・防御・速度、実ベルト戦闘 |
| 通常攻撃、连撃、空中、掴み、投げ、多段、敵接触 | 既存v12コンボ/ダッシュ/投げ巻込み、v13本物の3ライバル戦保持、11習得技の実効補正 | 既存資産・エンジンを再利用、追加フック |
| 経験値、レベル、装備、特殊効果 | Lv1–12、経験値、HP、気力、攻撃、防御、速度、19装備、4スロット、XP/静音/幸運/反動 | 実戦処理への適用 |
| 道具購入、回復、補給、修理、帰還、コレクション | 10アイテム、拾得、価格、所持上限、修理、記念品7種類と願い | 純粋モデル、ギア/ショップUI |
| 道具を持つ/使う/壊れる/置く/飛ばす/両手制約 | 6種のスポンジ練習道具、耐久、攻撃力・リーチ、両手時ジャンプ不可 | 純粋モデル、実戦の通常攻撃/耐久/リーチ/ジャンプ制約 |
| 気力の特殊効果 | 15種、回復、速度、防御、攻撃、HP気力交換、敵減速、休憩、幸運 | 時限効果、使用コスト、戦闘中の中断 |
| 遊び施設、記念景品、占い | 無料の記憶ゲーム、キャッチ反応ゲーム、計算で星を選ぶ技能ゲーム | 入力結果からXP/記念品/幸運を一度だけ判定。射幸的賭けは導入しない |
| レア要素、隠し収集 | 確率による探索遭遇、道具、補給、7つの記念品、5つで一度きりの願い | seeded RNG、重複賞品対策 |
| 全体構成 | OP→探索→本編ステージ→1対1ライバル→探索…最終ライバル→ED | v13固有ストーリー、パートナー組合せを維持 |
| ローグライク | v10–v13ルート、パーク、キャリア、再挑戦を保護。RPG進捗は各ラン内 | 古いセーブはRPGなしのまま; 新規ランのみ有効 |

## 検証の区分
- 独立モデル 14,658 assertions、60キャンペーン、100ペア再現性、414モデル遭遇。純粋モデルの試合結果とは別に、実 `stepStory` を用いたサイド戦3回と任務達成、装備・練習道具消費を検証。
- Reactの独立fixture、1200×720、390×844、844×390で探索/任務/装備/売店/保存/技能ゲームの動線確認。これは完成公開ゲームの証跡ではない。
- v13最終差分受け取り後、合成した実版で章遷移、両モード、旧セーブ、実戦、2画面方向、音声/素材ロード、公開版を別に検証する。
- 次段で追加：実戦での練習道具投擲、地面追撃や溜め・浮かし・受け身の独立アクションと専用演出、当たり判定の差異、NPC会話増量、隠しルート。現段階では一部の習得技は補正/フラグであり、新しい専用動作をすべて追加したとは扱わない。既存の敵スプライトを戦闘の表示に用いるため、7分類すべての専用絵という意味ではない。

Integration follow-up: genuine side battles on the current v13 renderer were completed twice, rewards claimed, a durable run saved, and actual main stage started, on all three screen sizes. Legacy v13 combat regression remained green. A padded throwable prop is now consumed when the existing throw input cannot acquire a grapple target and can hit a valid forward rival at range; rapid technique reduces actual recovery. This needs dedicated animation and final-release regression before declaring complete.

### v14 final integration, exact v13
- Lv4 recovery dodge: guard input during stun spends 8 focus, uses existing dodge sprite and true backward movement with 24 invulnerable ticks/180-tick cooldown.
- Lv5 heavy follow-up knocks a living nonboss rival down; the existing hurt cel rotates into the ground position and subsequent attacks gain the learned follow-up bonus.
- Lv7 charged strike: hold Guard+Heavy for 24 fixed frames, see actual charge gauge and ground glow, release for enhanced heavy strike. Any interrupt cancels the charge.
- Lv8 air turn: airborne direction+jump gives one short directed burst and renewed ascent, with existing jump sprites and at most one maneuver per jump.
- Lv9 rapid technique shortens actual attack recovery; Lv10 pin counter allows short-timed classic guard counter, Lv11 linked throw and Lv12 finisher bonuses use the existing genuine grappling/parry events.
- Throwable padded practice props now fly visibly across the belt field with a directional swept contact hit instead of instantly teleporting damage. Props are consumed on release, even on a miss; attached practice props use distinct non-dangerous symbolic graphics.
- Main and side enemy types have actual differences: guarding captain reduces damage while visibly guarding, aerial performer jumps during warning frames, club tool user and scholar change range, seven profiles change damage, movement, rewards and defense. Existing character atlases remain intact.
- Exact-v13 integration deterministic suite: 60 RPG-enabled complete campaigns (30 pairs × classic/rogue), each begins with 2 actual side battles + claimed quest + gear purchase/equip + rest; 600 exact checkpoints, 30 loss/retry deductions, 180 genuine solo CPU wins, independently 90/90 solo duels; full main RPG chapter unlock and Lv5+ growth. New action suite passed all six tested actual step-engine action groups. Ordinary legacy v13 test still passes separately.

### 最終追加・実画面確認
9地区の住人へ話しかけると具体的な地域助言・一回性の交流点が得られ、協力関係4/8以上で実際の売店価格が10%/20%割引される（整数クレジット端数切捨て）。交流ルート/個人鍛錬ルートの差は実際に報酬・取引条件へ反映。全15気力技の数値・持続時間と全11習得技の操作・効果を3言語表示。7敵分類には既存の3地区×3個のオリジナル敵atlasから異なる7つの見た目を割り当て、章の固有ボス絵は保持。交流戦には現在地と実際の相手名を表示する。
通常タイトル→デバッグ限定ミニゲーム入口→本物のOP→探索地図→実交流戦2戦→依頼報酬→装備の購入と装備→保存→本編開始→戦闘中ポーズによる道具/気力メニューの動線がPC1200×720日本語・390×844ひらがな・844×390英語ローグでPASS。縦横は実タッチ入力で戦闘、全てJSエラー0。実際の共通CSSによる地図ボタンの押下位置ずれを発見し修正。画像・ステータス保存で確認した。最終敵割当・説明表示は別途型検査、旧ゲーム進行モデル再確認。

### r5地区描画の整合性
第三章で急行解禁後に過去地区へ戻っても、交流戦の背景・敵配置は現在地区の章に従い、本編進行は一時保留される。9地区すべてを第三章から実ステップで交流戦し本編復帰を確認。実際のローグ第2ライバル勝利セーブから通常タイトルで再開し、clubへ急行→sunset背景交流戦勝利→第三章へ復帰・保存。XP549→574、ライバル勝利2、完了章[0,1]、JSエラー0。専用の通常タイトルブラウザ検証をformal workflowへ追加。
クラシックPCの全15波・全3章・3実1v1戦・EDと、ローグPCの全18波・3ルート・6報酬・3実1v1戦・ED/周回/再開の全完走を確認。最終r5は背景選択の1行と検証追加のみで本編戦闘処理に変更なし。全13モデル、TypeScript EXIT0。
