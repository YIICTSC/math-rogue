# RE:CHRONICLE 必殺技カットイン：前半6人
     
実装・配信の確認ではなく、画像制作と照合の記録。既存のキャラクター立ち絵を ImageGen に参照画像として一枚ずつ直接指定し、各人の実際の技名・設定をもとに描き下ろした。参照はすべて `f63f3966b7b39b87c63bdf9daa0c4eda63df0d7c` の学習ローグ既存素材。最終ファイルは `public/sprites/rechronicle/finisher-cutins/`。画面用文字、ロゴ、他ゲームの素材は含まない。
     
| ファイル | キャラクターID | 技のID / 表示名 | 元の立ち絵 | 元blob | 容量 |
|---|---|---|---|---|---:|
| `ronin.webp` | `ronin` | `dawnCleave` / 朝焼け一閃 | `public/sprites/high-school/characters/0.webp` | `f5800355182d4cde7c24a0bcab2e1b69acc00410` | 85,168 B |
| `akari.webp` | `akari` | `meridianBloom` / 星脈の花冠 | `public/sprites/lantern-war/dialogue-normalized/magic-akari.webp` | `bce0e3aa22b2d46cca77e68de028a7371192bad3` | 114,432 B |
| `ren.webp` | `ren` | `echoLance` / 残響穿ち | `public/sprites/lantern-war/dialogue-normalized/magic-ren.webp` | `9b8d34b95648946dbb9cc3faff81503670086593` | 101,970 B |
| `lyria.webp` | `dungeons2-lyria` | `dungeons2-lyria-finisher` / 天極グランドクロス | `public/sprites/dungeons2/lyria-after.webp` | `efc90a82edab50a1303e4237406d7c326cbee16e` | 137,226 B |
| `celis.webp` | `dungeons2-celis` | `dungeons2-celis-finisher` / 絶零の王冠 | `public/sprites/dungeons2/celis-after.webp` | `575f3cbf5c66ab2a3f6767ea58f8cdc56ae9d064` | 145,498 B |
| `flora.webp` | `dungeons2-flora` | `dungeons2-flora-finisher` / 万花の結界 | `public/sprites/dungeons2/flora-after.webp` | `d7096a4fba65747866e091a0471d7aea46146a0b` | 132,130 B |
     
生成画像は各 2172×724、配信用は各 1080×360 WebP、合計 716,424 B。1枚に本人だけを置き、表情は中央70%内、両端は演出が続く構図。全6枚をデコードして寸法・容量を確認し、参照の髪型・衣装・持ち物と、各技の演出を照合した。順に朝日の橙の剣閃、紅の星と花弁、翠の槍と波紋、紫の天体十字、青い氷結冠、緑と桃の護りの結界。フローラは防御効果のため攻撃する構図にしていない。
