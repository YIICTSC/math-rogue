# 学ロモンスターズの攻撃SEと鳴き声

図鑑の205種・形態にオリジナルの短い鳴き声を付ける。進化前後は鳴き方を引き継ぎつつ、音程や繰り返し、響き方を変える。攻撃SEは10属性と無属性の通常・大技に対応。既存のBGMや答え・捕獲の効果音は置き換えない。

- 攻撃の効果音は既存の「効果音」音量、鳴き声は既存の「ボイス」音量。鳴き声は初遭遇、捕獲、観察、大技、表示中の「鳴き声を聞く」から再生。知らない姿の鳴き声は図鑑で試聴できない。
- 素材を先読みしない。操作が確定してから短い音だけを再生し、画面を離れたときや学習を開いたときは中断する。
- 音源は波形合成のみ。既製のモンスター音声・実在の動物の録音・第三者素材は使用していない。

追加135形態の鳴き声は、魚・昆虫・鉱物・竜などの体型ごとに音色を分け、家系と進化段階に応じた音程・長さ・抑揚を持たせる。最初の70形態の音源は変更しない。

Node.js 24 と FFmpeg（libmp3lame）で再生成できる。通常ビルドには不要。

```sh
node scripts/prepare-gakuro-monsters-expansion-cries.mjs
node scripts/render-gakuro-monsters-sfx.mjs docs/gakuro-monsters/sfx/cry-profiles.json /tmp/gakuro-monsters-sfx
```

`/tmp/gakuro-monsters-sfx/` の `cry/` と `hit/` を `public/sfx/gakuro-monsters/` に配置する。試聴ファイルを作る場合だけ `--preview` を付ける。
