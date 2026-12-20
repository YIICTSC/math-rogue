# Bangi｜学ロ ふたご星たね工房 (standalone candidate)

## Play
- 左／右でモチーフの置き位置、上／下でまだ完成していない段を移動。Bは丸とひし形の向きを入れ替える。Aで左右に分かれ、形が合う位置にほぼ同時に届けば1段完成。移動・入れ替え・失敗のみでは体験済みにならない。
- 短い体験は専用の2段と最大26秒（統合時はホスト側が期限を管理可能）。通常版は別の8台、計22段。成功で次が解放され、通常版の解放だけをローカル保存する。
- 学ロ独自ドット絵・形状・BGMを妨げない短い合成効果音。丸とひし形で見分けられるので色だけに依存しない。かなと英語は128x64 LCD自身に描画する。

## Rights and reproducibility
See public/arcade/bangi-star-seeds/SOURCE.txt and BUILD.txt. The only adapted Apache-2.0 rule is the pair separating in opposing horizontal directions. Original levels, assets, audio, ROM and hardware libraries are excluded. The native build embeds only old-rule glue and independently authored board positions and logic. The core is unimported freestanding WASM and the UI uses existing GAKURO POCKET housing, not firmware or emulation.

The isolated 57-title candidate adds this cabinet to the Puzzle shelf with a 26-second host-owned deadline. It preserves the debug-only entry condition, shared full-game Return card focus, local-only Rush effects channel, and private full-bench progress. A real shape-and-time matched pair is required for discovery; movement alone, the raw split animation, and failed pairs do not qualify.
