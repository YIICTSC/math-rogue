# W80 — Field study の操作遮蔽を防止

対象: 正式実行52629600652 / job162864525649 `town-play-style-journeys`。候補基点9dc067063fc2502466a020e4502bc9db71f76bcf。1200×850、390×844、844×390は合格し、568×320の海岸「渡し舟の記録」で `data-landmark-observe` がsticky `.sa-trail-quick` のClose/出口/採集の下に隠れ、20秒click timeoutとなった。同じ既存Scholar操作を基点のままローカルChromiumで再現した。見た目も本文がほぼ完全に隠れていた。

詳細シートの全クイック操作をstickyにするのをやめ、Closeと見出しのみ別の固定行にした。本文・採集・出口・その他の現地調査を一つの独立スクロール領域に分け、固定行の下への物理的な重なりをなくした。開いた現地カードの位置合わせは新スクロール領域に対して行い、日常のコンパクトHUD（`display:contents`）の配置・既存メニュー・マップ・左下十字・移動・時刻・ゲームの遷移は変更しない。キーボードのActivities/Closeの相互フォーカスも同じ操作で移る。

変更後の新規海岸試験は実UIの活動シート→名所への移動→再入場→観測→回答→組合への報告→閉じるまで。320×568、390×844、568×320、844×390、1200×850の各日英かな15/15で成功した。各観測/回答/報告ボタンと固定Closeを9点実hit-testし、通常のタッチのみで実更新・時間1h×2・報告信頼+2・実save一致を確認した。短横568×320の観測ボタン高さ40px、Close32px、スクロール可能な独立本文61px以上。本文の最後までスクロールしてもCloseは届く。閉じた後の現在位置と保存、既存操作の回帰を確認。試験中の追加余白は通常周辺HUDの占有を再現する既存fixtureと同じ。新規試験は本番アプリのルールを直接変更せず、実UIと合法エンジン遷移を使用する。

## 実行方法

- `node scripts/test-frontier-scholar-journey.mjs`（従来の本編からの研究・ダンジョン・保存を含む）
- `node scripts/test-frontier-trail-controls.mjs`（従来のコンパクトHUD、移動、経路、採集、Escapeに加えてキーボードのフォーカス）
- `SHEET_ONLY=1 node scripts/test-frontier-trail-controls.mjs`（追加15回）
- `node scripts/test-frontier-trail-navigator.mjs`

任意で`CHROMIUM_PATH`を指定。`SHOTS`指定で実画面を保存。実ブラウザChromium headless shellの検証であり、実機Safari/Edgeの保証ではない。

## 最終回帰結果

- 15/15の追加海岸調査（**Farbell Heights** の海岸で、正式失敗のGreenwhistle Forkと同じFerry log問題・実東側出口・同じ実ゲームUI）。観測・回答・組合報告を実タップし、各操作・固定Closeの9点全件、縮小横画面でも完全可視を確認。
- 既存field/trail-controls 4/4、既存navigator 4/4。ActivitiesをキーボードEnterで開閉し、フォーカスと旧Escape・地図/十字・経路確認・採集保存を検証。
- 既存Scholar 4/4を最終コードで各別ブラウザプロセスで完走（`SIZES=desktop|portrait|wide|short`）。最初の修正後短横は従来のテストを改変せず完走した。全画面連続再試では、desktop観測・報告・地下調査完了後の独立湿地からの最終reloadで Chromium の `Page crashed` が一度発生。正式失敗のボタン遮蔽とは異なる。旧重複tmp素材の整理で空き1.6GBを確保後、別プロセス4件すべてstatus 0、クラッシュも再発なし。

実画面の旧568×320では本文をsticky操作帯が完全に覆う。修正後の実アプリと追加fixtureは、スクロールで観測ボタン40px全体を表示し、独立固定Closeも32pxのまま触れた（見た目と実hit-testを両確認）。新旧実画面、正式失敗のローカル再現ログ、全新旧試験ログを別途保存。
