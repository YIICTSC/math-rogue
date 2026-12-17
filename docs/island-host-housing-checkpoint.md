# 学ロアイランド：招待制ホスト住宅の開発チェックポイント

この実装は開発ブランチのみ。通常のアイランド、現在公開中の見学、
本番サーバーには接続しない。クラス島は対象外。

- ホストが承認した接続だけが住宅の本人確認を開始できる。
- 参加者の秘密鍵はブラウザー内の IndexedDB から出さない。新しい
  招待コードとオリジンに結びつけた確認が通った場合だけ、自分の家を更新できる。
- 他人の家は無記名の外観だけ。ホストのセーブ識別子、持ち物や学習進捗は送信しない。
- 島全体の座標と、ホスト側の地形・当たり判定確認があるときだけ住居を許可。
  切り抜き地図の座標を永続保存に使わない。

## 検証済み
3つの別々のブラウザーから、開発用の通信経路を通して、招待、承認、
建設不可地の拒否、他の参加者による上書き・削除の拒否、招待取り消し、
ホストと参加者の再読み込み後に別の招待で自宅を復元、新しい島への保存の混入防止を確認。
IndexedDB と WebCrypto は実ブラウザーで動作。通信経路のみ差し替えたテストで、
WebRTCの公開接続は未確認。この実行環境の候補収集では実回線の接続試験まで到達できなかった。

## 次の公開条件
1. 通常タイトルの部屋作成 / 招待ボタンにホスト経路を開発限定で接続する。
2. 島の保存世代・実際の全地形・建物／住人／道との衝突判定を渡し、既存セーブを変えない。
3. 共同散策と家の3D表示／配置UIを接続し、ブラウザー2セッションで実Peerへ接続して検査。
4. 安全な既存の無料公開経路で試し、公開URLでデータを分けた2セッションから再確認する。

## 本体との統合候補（12/17 19:30 JST）
- 明示的にホスト通信を設定した開発用ビルドだけ、タイトルに「オンライン部屋を作る」「招待から参加」を追加。既存の無記名・地形だけの見学は別機能として維持。
- 通常セーブの世代 ID をローカルだけに保存する。旧セーブは最初のホスト操作で既存の記録を読み直し、不一致があれば移行しない。島の作り直しで新しい世代を発行する。世代と地形を照合し、他の家・施設・経路・地形編集と干渉しない空き地だけを受け付ける。
- 参加者は地図で自宅候補を選び、三色の外観を選択、配置・移設・撤去できる。保存済みの自宅を3Dプレビューで確認できる。今の共同散策は同じチェックポイントの進行を共有する。参加者の現在位置や室内の同期、島フィールドへの住宅設置は未実装。
- テストは `test-gakuro-island-native-housing-site.mjs` と `test-gakuro-island-peer-housing-browser.mjs`。後者はテスト用のデータ経路、実際のUI・WebCrypto・IndexedDBを使用。信号サービス・実WebRTCの確認は次の段階。main・公開Webは変更していない。

## 同じ島を歩く試験版（12/17 21時台 JST）
- ホスト・承認済み参加者は部屋メニューの「いっしょに島を歩く」から同じ散策画面へ。3Dでは島の地形と参加者の家、位置の変化を表示。地図表示に切り替え可。位置はその部屋だけの記録で、通常の島のセーブは移動で書き換えない。
- 通信で渡すのは座席番号と島内座標、家の座標・外観のみ。移動は一歩ずつホストで判定し、水、地形・施設の実判定、建てた家を通れない。承認前と解除後は位置を共有しない。島の世代や散策用の形状が変われば部屋を終了。
- 住居の配置・撤去・新しい招待からの復元は既存のホスト台帳。家が置かれたマスにいた人は部屋の入口へ戻る。家の内装や通常フィールドで同時に作業する仕組みは今回の対象外。
- 開発候補のみ。信号経路を差し替えたPC・タッチのUI試験と、隔離HTTPSで本物のRTCDataChannelを使う試験は別々のもの。後者は候補ブランチ限定CIで検査。公開用Pagesには専用のホスト信号接続先を設定していない。main、既存の公開Web、共有Renderは変更なし。

## 2026-12-17 23:27 JST: public signaling proof
- The existing community PeerJS service brokered a real RTCDataChannel from the actual Island title in two isolated Chromium profiles on GitHub Actions. It is separate from the shared Render server and does not prove cross-network or NAT compatibility. The first full-title gate stopped on evidence capture; network negotiation and approval reached a real channel, and the second room showed the previously saved house. This is not a release confirmation.
- Explicit Island-only settings: `VITE_ISLAND_VISIT_PEER=1` and `VITE_ISLAND_VISIT_PEER_HOST` (optional port/path). Existing RPG/sports settings alone cannot enable this release. No environment variables in main, deployments or Render were changed. For low-traffic invitation-only use, see the [PeerJS Cloud documentation](https://peerjs.com/server/cloud); a dedicated server is recommended there for high traffic.
- Before a connection succeeds, a failed signal no longer creates the host save generation or says the guest was rejected. Native housing rooms do not offer the development-only observation exercise. Regular visit links remain separate.
- Validate the dedicated opt-in and the full title journey against the intended broker, including both browsers' movement, house coordinates after a new invite, and revocation. This test uses only invented save data. Do not treat the game as live until the release's public entry has also passed.
