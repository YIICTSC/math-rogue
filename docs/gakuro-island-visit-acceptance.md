# 学ロアイランド｜友だち訪問の段階検収

2026-12-11 JST。公開設定の変更ではなく、Phase 7 の判定表。クラス島・学校組織認証は対象外。ここでいう「訪問」は通常島の**読取専用の地形散策**で、別荘設計の共同編集や共同生活とは別。

## 現在の接続境界

| 候補 | ソースと制約 | この段階の扱い |
| --- | --- | --- |
| 独立したローカル訪問 | `IslandVisitDevEntry.tsx` → `islandVisitBrowserAdapter.ts` → `server/islandVisitLoopback.ts`。開発モード・`VITE_ISLAND_VISIT_LOOPBACK=1`・HTTP・`127.0.0.1` を全て満たす場合だけ起動。サーバーはループバックのみに bind、Vite の正確なローカル Origin を使用。 | 現在の試験対象。本番WSSには接続しない。localhostを指すだけでは相手の端末へ接続できない。 |
| 既存の学習ローグオンライン | `render.yaml` は既存のオンライン用Nodeプロセス、main配下だが自動デプロイ無効。`server/index.ts` のupgradeルートと `/health` にIsland専用の公開機能は未登録。 | 再利用するなら独立ルート・バージョン・停止スイッチを設計し、まずローカルで既存のRPG等への回帰を切り分ける。環境変数・既存経路・サービス設定はこの検収では変更しない。 |
| アトリエのPeerJS | `IslandCreativeStudioCoedit.tsx` / `islandCreativeStudioPeer.ts`。別の設計データ・別の選択権限で、同時に承認できるゲストは1人。 | アトリエ専用。通常島の訪問として流用したり、設計データを通常島のセーブの代用にしない。 |

ローカル試作の初期判定はホスト1＋ゲスト3、招待15分、再参加の猶予45秒、上限48 KiB。これらは現在の試験値であり、本番の容量・保存・可用性を保証しない。

## 12月11日 夜の検収の現在地

- `main` の `7beb8f83`：通常島の読取専用訪問のコードはあるが、明示有効にしたループバック開発モードのみ。公開URLで利用可能とは判定しない。
- 統合開発候補 `b5aad47d`：[5系統のデプロイを伴わない検査](https://github.com/YIICTSC/math-rogue/actions/runs/48767294078)で、合成データ・ローカル3ブラウザ（ホスト1＋ゲスト2）の参加承認と共同観察、選択された地形のみの共有、停止後の通常訪問復帰を確認。別の同一端末内のHTTPS/WSS試験では再接続を確認。どちらもインターネット経由の検収ではない。後続 `7154590a` は単元進捗のテストコードのみ変更。
- 統合開発候補 `2c8e3f69`：[共同宝探しと既存観察の検査](https://github.com/YIICTSC/math-rogue/actions/runs/48774179545)で、合成の島を使い、ホストの種目選択、ゲスト2人の個別参加、誤答、参加取消、別の2人操作での答え合わせ、通常見学への復帰と通常セーブ不変を確認。古い参加取消が再参加を取り消さないこと、ホスト再接続で承認済みゲストの盤面が復帰することを個別のルール検査で確認。
- 別の開発候補 `e799dfea`：[3ブラウザの実操作検査](https://github.com/YIICTSC/math-rogue/actions/runs/48792065621)で、ホストが協力工作を選び、ゲスト2人が個別参加して卓上の見晴らし台を完成。違う素材で置けないこと、脱退するとその人の置いた部品が取り消されること、再参加と通常散策への復帰も確認。橋・あずまやを含む3種すべては[ルール検査](https://github.com/YIICTSC/math-rogue/actions/runs/48790176681)に合格。作るのは一時的な工作盤で、島の地形・設備・持ち物・学習進捗・通常セーブは変更しない。実回線の訪問や一般の共同建築ではない。
- 統合開発候補 `b5b0ac75`：[568×320横画面と320×568縦画面の検査](https://github.com/YIICTSC/math-rogue/actions/runs/48818311878)で、旧版で切れていた観察の進捗を同じ厳格な判定で再検証。横画面のスクロールを不要にし、観察と方向キーの実タッチ領域48pxを保持。旧版の再現だけは比較ジョブで意図通り不合格。通常の観察・宝探し・協力工作の実操作は別ジョブで合格した。開発候補のみで、一般公開はしていない。
- 後続の統合開発候補 `59be8370`：[狭い画面での文字拡大・強制配色の検査](https://github.com/YIICTSC/math-rogue/actions/runs/48831306171)も合格。480×320の横長では見た目だけ短い戻るボタンを表示し、読み上げ名と44px以上の操作領域を維持。320×568と標準横画面の元の案内も維持し、実タッチで掲示板に戻れることを確認した。
- 共同観察と宝探しで記録されるのは一時的な達成状況。相手の位置、氏名、所持品、学習履歴、通常島セーブ、報酬はやり取りしない。これらの合格は、交換・贈答・共同建築・共同調理やそれらの保存／二重受取防止を保証しない。

- 統合開発候補 `cb60e394`：[統合後の実ブラウザ検査](https://github.com/YIICTSC/math-rogue/actions/runs/48834650744/job/150157990633)でも、通常の散策、共同観察・宝探し・協力工作と小画面の操作に合格。描画終了と郵便の修正を含めた候補に対する検査であり、引き続きローカルのみ。

## 外部サービス不要の再現手順

Phase 7 専用枝で依存を lockfile から入れ、同じコミット上で行う。Chromium は Playwright 同梱分、既に使える実行ファイルがある場合は `CHROMIUM_PATH` を指定する。通常の公開URLや実セーブは使わない。

```sh
pnpm install --frozen-lockfile
for suite in room adapter loopback composed panel cooperative-walk cooperative-loopback tls-loopback treasure build; do
  node "scripts/test-gakuro-island-visit-$suite.mjs"
done
pnpm run typecheck
pnpm exec playwright install chromium
QA_OUTPUT=/tmp/island-visit node scripts/test-gakuro-island-visit-guest-browser.mjs
QA_OUTPUT=/tmp/island-visit node scripts/test-gakuro-island-visit-ui-browser.mjs
QA_ISLAND_VISIT_COOP=1 QA_ISLAND_VISIT_COMPACT=1 QA_OUTPUT=/tmp/island-visit/coop node scripts/test-gakuro-island-visit-ui-browser.mjs
QA_ISLAND_VISIT_COOP=1 QA_ISLAND_VISIT_TREASURE=1 QA_OUTPUT=/tmp/island-visit/treasure node scripts/test-gakuro-island-visit-ui-browser.mjs
QA_ISLAND_VISIT_COOP=1 QA_ISLAND_VISIT_TREASURE=1 QA_ISLAND_VISIT_BUILD=1 QA_OUTPUT=/tmp/island-visit/workshop node scripts/test-gakuro-island-visit-ui-browser.mjs
```

- 開始：隔離したホスト、ゲストA、ゲストBで合成の島を使う。ホストは盤面範囲を選びプレビュー。承認前のA/Bには地形を表示しない。Aだけ承認し、通信フレームでAへの盤面が `version/access/width/height/terrain` のみに限られ、Bへ盤面を送っていないことを照合。
- 継続：Aで地図⇄歩き、短い切断→再試行→同じ承認・位置、Bでは独立して待機または散策。期限・個別取消・ホスト終了後は地形を再表示しない。4席で満員時、他の島や別経路に変化なし。
- 保存：全ブラウザの通常島セーブ（位置、持ち物、通貨、学習正答数）は開始・終了前後で一致。テスト失敗時に本セーブを上書きしない。Dev無効でも通常島の掲示板・部屋に入り、訪問項目・訪問接続が出ないことを確認。
- 記録：候補SHA、環境、ブラウザ枠、合否と匿名の役割ごとの動作を記録。実ユーザーのデータを使わず、招待コード・再接続情報・受信した地形そのものを共有ログやスクリーンショットに載せない。画面写真は合成の島だけにする。

**公開機能をオフにしたビルドの検査**：[ブラウザ検査](https://github.com/YIICTSC/math-rogue/actions/runs/48776717953/job/149954372706)では、アプリと同じVite設定を使う検査用ビルド（配信用ファイルのコピーと起動ローダーは省略）に開発フラグが残っても、通常の島・掲示板・再開が動き、訪問や宝探しの入口と通信が発生しないことを確認。[協力工作を加えた再検査](https://github.com/YIICTSC/math-rogue/actions/runs/48796779160/job/150023907641)でも、訪問・観察・宝探し・工作の入口と通信はすべて無効で、通常セーブを再開できた。別の[ローカル検査](https://github.com/YIICTSC/math-rogue/actions/runs/48772104033/job/149938597077)では、同一端末の同じポートで新しい訪問サービスを立てると古い招待コード・再接続情報が失効。配信ビルド全体や、本番サーバープロセスを再起動した検査ではない。

## 公開前に別途確認・承認が必要な境界

| 段階 | 実際に観測する条件 | この段階が済んでも完了としないもの |
| --- | --- | --- |
| 少人数・読取専用の公開試験 | 承認済みの試験環境と明示有効化。隔離した実端末2台を別回線（携帯と家庭など）に置き、ブラウザ上のWSS接続、承認前の非表示、許可後の盤面、回線切替/再試行、取消後の非表示、サーバー再起動、未対応バージョンの案内を記録。通常の公開URLと本番セーブは試験中に切り替えない。 | 招待の仕組みの合格。交換・共同作業・8〜12人は別。 |
| 少人数・共同作業 | 読取専用と編集可能を区別。目的ごとの許可をホストが定め、同時操作の結果を本セーブに直接反映しない。再送/再起動/同時確定の結果、二重消費・二重付与なし。利用者と合意した保存先と復旧手順がある。 | 読取専用の訪問だけでは作業を合格にしない。 |
| 8〜12人 | 上記少人数合格後、同時参加・途中参加・退室・通信遅延、移動追従、負荷中の再接続、ホスト不在、満員と席の開放、少人数で決めた保存の境界を確認する。 | ローカル4席や1端末で開いたタブ数で代替しない。 |

公開試験を承認された場合だけ、計測を成功/失敗/タイムアウト/取消の件数と所要時間に絞り、誰がどの島を訪ねたかを残さない。既定オフへ戻したときに関連する入口と通信だけが止まり、既存の公開ミニゲームと保存が維持されることを公開前の必須条件にする。試験先・運用担当の合意、外部設定、本番の接続テストはこの文書の更新では行っていない。
