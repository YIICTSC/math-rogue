# 風洞の測風便 / Wind-Tunnel Weather Courier

学習ローグの気象部で、小さな測風艇を操作するアクションです。Bを押している間は上向きに加速し、離すと重力で下降します。ボタンを押した直後に方向が反転するのではなく、速度が変わってから進行方向が変わります。Aは残量を使う減速・安定化で、減速中は進む距離が短くなります。通過した地点の実高さでリングが反応し、壁には当たり判定があります。

- ラッシュは測風リングを2つ通って出口に到着するとクリア。高さが合わず通り過ぎたり、3回ぶつかったりすると失敗します。
- じっくりは同じ勝敗条件のまま待機とプレイに時間制限がありません。飛行を始める操作は両方ともBです。
- フルゲームは各3リングの8風洞。全リングを通過して到着すると次が開き、最高記録を保存します。
- モノクロ時も輪郭、チェック、×、充填ピップで判別できるLCDです。ポケット配色は風洞ごとに色調が変わります。
- 元ゲームは [Helii](https://github.com/BHSPitMonkey/Helii-Arduboy/tree/decfbc3e4fac8d7e162129947f1b13749cc8ef73) (Stephen Eisenhauer, MIT)。押し続ける揚力と、横方向へ流れる洞窟の考え方だけを参照しました。コード、画像、音、コースなどの流用はありません。

## Objective (short host header)

| Locale | Copy |
| --- | --- |
| JA | 測風リングを2つ通って出口へ。 |
| EN | Fly through both rings and reach the exit. |
| Hiragana | リングを 2つ とおって でぐちへ。 |

The native adapter uses the shared 2:1 cabinet and the shared audio bus. The short host reports discovery and points only on a true win, and exactly one terminal outcome for physical failure or success. Managed timeout is rendered as host state, not emitted as a second terminal callback.
