# 竹の離島：表示コンポーネント

IslandBambooScene({map,position,gathered,lowQuality,label}) は表示専用。親が旅程のkeyから生成した BambooMap と現在地・採取済み株IDを渡す。入力、採取・保存・帰還の状態は変更しない。既存の海・砂・草・桟橋処理を再利用し、未採取の竹と採取済みの切り株を分ける。WebGLやモデル取得に失敗した場合は同じ座標の2Dマップ。低画質ではモデル読込なし。表示更新でCanvasやリソースを作り直さない。

- オリジナル第13弾連絡船GLB SHA256: 07be7064a96c1a39ee605ed2de79a07df3750af9f40d5298f0182434afd64e26
- オリジナル第15弾竹の株GLB SHA256: de868046145cd481e1c7f49979170132b8c8d63d011a784ecd989162fdd261ce

合計158,592 B、保全原本と同一。素材生成元と素材単体検証は第13/15弾の原本に保管。

検証: node scripts/test-island-bamboo-display-browser.mjs（Chromium、必要に応じ CHROMIUM_PATH）。縦390×844・横844×390、低画質・404・WebGL不可・取得途中で閉じる場合を専用fixtureで確認。旅・採取を操作した実画面や公開環境、学校端末の確認ではない。
