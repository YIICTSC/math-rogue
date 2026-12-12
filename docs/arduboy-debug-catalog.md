# Arduboy シミュレータ用の公開カタログ

[指定された Cart Builder](https://www.bloggingadeadhorse.com/cart/CartBuilder.html?file=flashcart-index&list=BigFX) の Cart_DocReady.js（V2.58）の公開 GET に対応する一次CSVを照合した（2026-12-12 JST）。カタログはデバッグ専用で、起動時に外部CSVをフェッチしない。

| 一次データ | 採用内容 | SHA-256（取得時） |
|---|---|---|
| [元のカート全列](https://www.bloggingadeadhorse.com/cart/Cart_GetList.php?listId=1&filename=file) | 列1〜19の19カテゴリ、505本 | `e7aa78a4101bcdcadb95f41f0636a74f561f96ef739ef5745f31b9f0df1f68b2` |
| [BigFX全件](https://www.bloggingadeadhorse.com/cart/Cart_GetList.php?listId=8&filename=full) | 29本（元の「Spare」、重複なし） | `4eadfdb8fa04d2ff0e1dff44967a9e9366c6f5f98bd9258d445818c78a1ea091` |

**全534本、20区分。** 元サイトの列1（Action 87本、以前の対象）の後にBigFX追加の29本を置き、続けて元の列2〜19を表示する。各カテゴリの内部順序を維持。カテゴリ見出し、ブートローダー、カート自体、別リンク先の作品はゲームに数えない。タイトルが同じ作品も、元のHEXパスが異なれば別作品として残す。FXデータBINを伴う49本のうち32本に別の初期セーブBINがある。

公開 GET には、公式ページと同様の `X-Requested-With: XMLHttpRequest` と `Accept: text/plain, */*; q=0.01` を使った。区切り文字はセミコロン、列は Cart_GenerateHTML.js を参照。ゲーム名・作者名・相対ファイルパス・許可した作者リンクだけを保存し、各作者の配布条件に従う。ゲームROM、データBIN、タイトルPNG、説明文は同梱・再配布しない。タイトル画像は元の公開HTTPSアセットのうち表示範囲だけを遅延読込し、読めない場合はゲーム名と代替の表示にする。ゲーム・ROM本体は選んだ作品の再生または保存時だけ取得し、ブラウザに開いたファイルをアップロードしない。

HEXは実行プログラム、FXのBINは外付けデータ（作品によって別途初期セーブBIN）で、単体のFXデータはゲームとして実行できない。カート全体のBINは別形式。個別アセットの欠損・遅延はメタデータ収録や作品別の再配布許可とは別。全作品のプレイを検証したという意味ではない。

検証: `node --experimental-strip-types scripts/test-arduboy-debug-catalog.mjs`（全件のカテゴリ・ファイル形式・画像参照・URL境界）、Arduboy debug player checks（実ブラウザの代表作品・デバッグ入口・小画面の一覧）
