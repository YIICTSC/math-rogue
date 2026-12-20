# スターランプ・ビート｜学ロ・星灯リズム工房

独立したライセンス確認用プロトタイプ。ミニゲームの共通登録、main、公開環境は変更しない。

## 遊び方

十字キー4方向・A/Bの6レーン。落ちる星灯の形が横線に着いたとき、その形と同じボタンを押す。短編は8音中6音。全編は新規6曲×各3区間で、最後の曲には左右／A/B等の同時入力もある。練習は12音をゆっくり確認でき、成績や解放を変更しない。全編をクリアすると次の曲と記録が保存される。

- 6レーンの形、位置と太い判定線により、色や音がなくてもプレイできる。低動き設定ではノートは少数の位置を段階的に移動する。派手な全画面フラッシュは使わない。
- LCD内に新作のかなピクセル字形。英語＋モノクロ配色にも対応。判定幅を広げる設定は次のプレイから適用。曲・効果音の独立オンオフと小音量からの調整。
- プレイの時間軸、判定や成績は音量／音の有無に依存しない。音は今のゲームだけの合成で、共通のBGM／効果音バス、停止、ミュート、退出での解放を保持できる。伴奏や楽譜を配信せず、本作のオシレーターと独自の譜面・メロディだけを収録。
- 誤ったボタン、判定窓前の押下・放置・練習は本編発見の扱いにならない。正しいキーを重ねた同時入力のみ、該当するレーンがそれぞれ得点になる。短編は個別全編記録を書かない。

## 許諾の狭い範囲

2019–2020 shiyouganaiの[固定 LICENSE.txt](https://github.com/shiyouganai/BiriBiriBeat/blob/b52d2380bdf38205008f1c579a6ecce7a3754017/LICENSE.txt) の条件と例外を改変せず同梱。[固定ソース](https://github.com/shiyouganai/BiriBiriBeat/blob/b52d2380bdf38205008f1c579a6ecce7a3754017/src/rhythm_manager.cpp#L365-L424) の拍との差／判定窓の分類と押し始めの一致という部分のみ。元のタイトルやロゴ、視覚、キャラ、描画コードは採用せず、名称は出典を識別する文脈に限る。譜面、曲、音、実装依存、ROMは一切流用しない。

再現確認は独立ネイティブ／WASM比較、入力境界、六曲、同時入力、タッチとキーボード、実カナ表示、保存、音量、無操作・早押しを実際のChromiumで調べる。物理スマートフォンやゲームパッドで確認したとは扱わない。

## Rush wiring

Keep the six existing genre shelves; the card and start prompt label this Action title as rhythm. The short chart judges its own eight authored notes before a 9-second host load watchdog. Only a genuine new matching-lane press in the timing window qualifies. Practice can audition all buttons but never unlocks, records a score or marks a discovery. The full cabinet uses the common Return/focus contract and independent native music and effects buses.
