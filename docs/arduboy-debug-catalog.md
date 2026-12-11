# Arduboy シミュレータ用の公開カタログ

[指定された Cart Builder](https://www.bloggingadeadhorse.com/cart/CartBuilder.html?file=flashcart-index&list=BigFX) の表示と、Cart_DocReady.js V2.58 の公開 GET から一次データを照合した（2026-12-12 JST）。この機能のカタログは起動時に外部CSVをフェッチしない。

| 一次データ | 採用内容 | SHA-256（取得時） |
|---|---|---|
| [先頭の元リスト](https://www.bloggingadeadhorse.com/cart/Cart_GetList.php?listId=1&filename=file) | カート列1の87本、元の順序 | `baae702791d1399f5cb037387ad1cf906ff18f1e43e6719d8345187ea5938b99` |
| [BigFX全件](https://www.bloggingadeadhorse.com/cart/Cart_GetList.php?listId=8&filename=full) | FX29本（全件）、元の順位を保って同じ先頭列へ | `1a1f7d10c8b66274aaba5a5ba6b3774ff600d93381c1086bdbc2dde0e645808d` |

公開 GET に公式ページと同様の `X-Requested-With: XMLHttpRequest` と `Accept: text/plain, */*; q=0.01` を用いる。区切り文字はセミコロン、列は Cart_GenerateHTML.js を参照。作者名・ゲーム名・相対ファイルパス・許可した作者リンクのみ保存。個別作品を区別するキーはHEXパス。タイトルが同じPokedex 2作も元の別HEXを維持。テスト: `node --experimental-strip-types scripts/test-arduboy-debug-catalog.mjs`。

- 配布されているHEXは実行プログラム、FXのBINは外付けデータ（作品によって別途初期セーブBIN）で、単体のFXデータをゲームとして実行できない。シミュレータでは、HEXと対応する各BINを組で使う。
- Cart Builderが生成するカート全体のBINは別形式。単体FXデータBINや作成元の .arduboy ZIP と混同しない。カタログ本体には、ゲームROM・BIN・PNG・文章のコピーを入れていない。各作品は作者ごとの条件に従う。外部ファイルは選んだときに、元の公開Cart BuilderアセットURLだけを使う。
- 代表のHopperのHEXと、Prince of Arabia FXのHEX・データBIN・セーブBINで、外部Origin付きHTTPS HEAD 200・CORS許可を確認。元サイトのPrince of Arabia .fx.zipリンクは404だったためカタログに含めていない。全作品の外部ファイル取得・プレイ・再配布の許可を確認したという意味ではない。
