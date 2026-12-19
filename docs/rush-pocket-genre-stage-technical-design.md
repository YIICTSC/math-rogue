# ミニゲームラッシュ：ジャンル別ステージ技術メモ

対象：旧章の世界観に代えて、許諾を確認できた実ゲームを収録上限なしでジャンル別に追加。旧登録258（置換248）は棚卸しの数字で、新作数・同時表示数の規定ではない。実装・デバッグゲート・公開はこのメモの対象外。

## 現在の責務と落とし穴

- [catalog.ts](https://github.com/YIICTSC/math-rogue/blob/b86460732ca09ddeb4a44bdf98335599c1a20b50/src/mini-games/after-school-rush/catalog.ts)：旧章、旧240件の登録、章スコアと解禁判定。[discovery.ts](https://github.com/YIICTSC/math-rogue/blob/b86460732ca09ddeb4a44bdf98335599c1a20b50/src/mini-games/after-school-rush/discovery.ts) は旧CATALOGのキーを許可リストとし、旧StoryでPLAYに入った時だけ発見を登録。新規Pocketがここに登録されると仮定しない。
- [rushRotation.ts](https://github.com/YIICTSC/math-rogue/blob/b86460732ca09ddeb4a44bdf98335599c1a20b50/src/mini-games/after-school-rush/rushRotation.ts)：観察・記憶・タイミング・計画からブロックごとに3枠を決める。タイミング／作戦と観察／記憶でシャッフル方式が異なる。演出上のジャンル表示はこの選出タグと別。旧アクションを外す場合、先頭run限定、直前・ボス前の同系統回避、空プール時の無限失敗を仕様として置換する。
- [pocket/licensedEntries.ts](https://github.com/YIICTSC/math-rogue/blob/b86460732ca09ddeb4a44bdf98335599c1a20b50/src/mini-games/after-school-rush/pocket/licensedEntries.ts)：Pocketの安定キーと元の登録、ベストを保護した読み込み。Hopperのみ [spireEntry.ts](https://github.com/YIICTSC/math-rogue/blob/b86460732ca09ddeb4a44bdf98335599c1a20b50/src/mini-games/after-school-rush/pocket/spire/spireEntry.ts) の別保存。主ゲーム側の一覧登録・出荷許諾と、図鑑での解禁は別。
- [engine.ts](https://github.com/YIICTSC/math-rogue/blob/b86460732ca09ddeb4a44bdf98335599c1a20b50/src/mini-games/after-school-rush/engine.ts)：8R、旧ボス、進行・時間・学習停止、Pocketの勝敗通知。現状 `finishPocketTrial` はPLAY中・同じキー・一時停止なし・`rush` のみ。新モードの入力だけ先に作ると、勝敗が反映されない。
- [AfterSchoolRush.tsx](https://github.com/YIICTSC/math-rogue/blob/b86460732ca09ddeb4a44bdf98335599c1a20b50/src/mini-games/after-school-rush/AfterSchoolRush.tsx)：実プレイ、端末・CAST、勝敗コールバック、発見、ベスト保存。デバッグ／UIプレビューを記録に混ぜない。モードとキー両方をチェックする既存防御を維持。
- [ChapterMenu.tsx](https://github.com/YIICTSC/math-rogue/blob/b86460732ca09ddeb4a44bdf98335599c1a20b50/src/mini-games/after-school-rush/ChapterMenu.tsx)：図鑑の旧章／旧Genreフィルタ、Pocket別解禁、解禁後の完全版。未発見でPLAYできない仕様と、情報を一覧で検索できる仕様は別。ランキングや通常プレイの許可と統合しない。

## 段階実装と担当境界

1. `pocket/genreCatalog.ts` を新設。定義付きデータから全一覧・案内を作り、`licensedEntries.ts` の確定keyを参照。最初の製品変更はここ＋`ChapterMenu.tsx` とテストに限定。旧章／旧セーブは動かさない。カードを既存のChapter情報から独立して検索できるようにする。
2. `pocket/genreRotation.ts` を新設。8Rの新しいラン計画を先に純関数として検証。新 `Mode { kind: 'genre'; stageId }` と一方向アダプタを `engine.ts` に追加し、UIの入口・中断表示を `AfterSchoolRush.tsx` に接続。準備／試行／結果／学習の状態遷移は既存の進行を拡張し、別に二重実装しない。
3. 既存Mixは並走。候補が十分に揃い、選出偏り及び学習のゲートを通過した段階で通常／図鑑の主入口を新ステージ順へ切替。削除される旧入口があっても旧記録は読み取れる状態にする。旧ボスは固定世界観ではなくジャンル代表課題に置換。新しい収録・初公開の判断は作者許諾と製品検証の両方が必要。

## 型とデータ駆動

- `Genre { id, label: [ja,en,kana], order, defaultStageIds }`。ジャンルには検索で使う短い語も入れる。IDを表示名から生成しない。
- `GenreStage { id, genreId, label, entryKeys, roundPlan, capstoneKeys, studyPolicy }`。同じゲームに他ジャンルのタグは付けても、代表所属は一つ。バリアントを登録するなら `familyId` と `editionId` を分け、同じ元作品の通常／FXをローテで二重カウントしない。
- `PocketTitle { entryKey, genreId, title, originalTitle, creator, aliases, sourceRef, licenseState, noticesId, mechanicsGroup, inputProfile, supportedModes }`。作品メタデータと実行機器資源は別。許諾未確認・未公開の定義を公開用束に載せない。ロード可能な作だけを表示。許諾状態の値は法務台帳の確認者・固定版に対応し、名前やオープンソース表示から推測しない。
- 一意キー、高い順序安定性、許諾済みの実行キー参照、重複トークン、端末入力、適格な代表課題を静的検証。新規各作品のバイナリ／アセットは選択時に遅延ロードし、図鑑検索のために全ROMやWASMを読み込まない。

## 図鑑・互換

- `ChapterMenu.tsx` の検索語はJP／かな／EN／原題・作者／別名からローカル索引を生成。NFKC、英字小文字化、ひらがな・カタカナ同一視、前後空白の除去。複数語はAND。並び順はジャンル順＋作品順＋安定キー。結果なしと読み込み失敗を区別。初期はキーボード／タッチで手が届くネイティブ入力と絞り込み。大規模化時はページ分割または仮想リスト、戻った位置を保存して最後のカードまで実操作検証。
- 既に製品で公開中の未発見作は「未発見」表記と規定の解放導線を出す。未配信または権利保留の作品の情報は出荷束に入れない。ベスト・解禁をold/newアダプタで表示し、旧 `best:v1`／`story:v1`／発見配列／Pocket個別・共通保存は書き換えない。新ステージには例 `learning-rogue:rush:genre-progress:v1` を使用。タイマーやプレイ履歴と同様、記録を開くだけでは変更しない。
- 未発見の記録は既存Pocketの達成条件に合わせ、カタログで検索しただけ・プレビュー・開いてロード失敗・練習・旧章の別キーでは発生させない。新旧同一keyの場合のみPocket達成状態を共有。リザルト形式が違うスコアは混ぜない。

## 偏りとリリース条件

- 1ブロック8R（通常7＋ジャンル代表課題1）と学習休憩を分離。候補不足のジャンルは公開用選出から一旦外すか、明示した短い練習とする。無許諾作、別ジャンルの黙示流用、同じゲームばかりの抽選で穴埋めしない。
- シード1,000以上で、作品とジャンルごとの出現数、初回出現ラウンド（中央値・95%点・未出現率）、同系統連続、代表課題前後、空抽選、重複ラウンドを計測。合格基準：空抽選0、配信対象だが永久に選ばれない作品0、十分な候補があるときブロック内同一作品0、層化した対象では各作品の出現量が実装した均等重みの期待から外れない。候補数に差がある場合はジャンル均等と全作品均等を混ぜず、既存Mixと新ジャンル配信を別集計。
- PC、狭縦、狭横、キーボードと実タッチ操作で、検索末尾・未解禁・試行・8R代表課題・学習停止中のキー漏れ・学習復帰・再開・旧セーブ更新なしを確認。操作のロスやメモリはページを開く時点と実ゲーム起動時を分けて測定。
- 固定上流から候補コード・各配布物の第三者通知・素材除外を検査。debug専用と通常の入口の切替は今回扱わない。既存ゲームと学習が通り、実配布パスで読み込みと通知を確認し、ルートの公開判断があるまで通常メニューを変更しない。
