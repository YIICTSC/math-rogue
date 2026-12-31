# Steam（Windows x64）のビルドと提出

Steam向けの配布物は `release/steam/win-unpacked/` 全体です。`LearningRogue.exe` だけでは `resources/app.asar` や DLL が不足します。公開 GitHub リポジトリの Actions アーティファクトに有料版のインストール一式を置きません。

## 最初に Steamworks で確認

- 対象ゲームの **AppID** と **Windows Depot ID** を別々に確認。推測しない。
- Windows 起動ファイルが `LearningRogue.exe`、対象のデポが適切な開発・販売パッケージに含まれることを確認。
- Valve の推奨どおり、そのゲームに限った専用ビルド用アカウントに **Edit App Metadata** と **Publish App Changes To Steam** を付与する。個人の常用アカウントを共有しない。
- 公式 SteamCMD で所有者が対話ログインし、Steam Guard を自分で承認してログイン状態を確立する。`config/config.vdf` はセッショントークンを含む秘密情報。チャット・Git・Actionsログに貼らず、保護された GitHub Environment の Secret にのみ管理者が直接設定する。使用するのは専用ビルドアカウントの SteamCMD プロファイルで、ほかのアカウント情報は含めない。Base64 は暗号化ではない。

## GitHub

1. `steam-upload` Environment を作り、公開リポジトリ上の保護を有効にする。許可するデプロイ元を `main` に制限し、必須レビュー担当者を設定、可能なら自己承認と管理者バイパスを無効化する。ログイン Secret を repository や organization 共通 Secret に設定しない。
2. Environment Variables に `STEAM_APP_ID` と `STEAM_WINDOWS_DEPOT_ID`。同じ Environment の Secrets に `STEAM_BUILD_USERNAME` と、上記キャッシュ済み設定ファイルを Base64 化した `STEAM_AUTH_CONFIG_BASE64`。パスワード・Steam Guard コードは設定しない。
3. Actions → **Steam Windows build & SteamPipe upload** → **Run workflow**。branch を `main`、reviewed SHA にレビュー済みの完全な commit SHA、version に提出するバージョン（例: `1.1.2`）を指定する。カードの表示修正など提出対象の変更が入っている SHA を確認する。version はビルド用チェックアウトの package.json にだけ適用され、リポジトリや他OSの採番を変更しない。EXE の ProductVersion、Electron の実バージョン、ビルド・SteamPipe メタデータの一致を検証する。最初は upload をオフにして試す。これは Steam に接続しないローカルパッケージ確認であり、SteamPipe のサーバ側確認ではない。
4. 同じ SHA を照合したうえで upload をオンにして再実行し、環境承認を行う。Workflow が改めて同じソースを Windows でビルドし、Windows x64/Steam向けメタデータと実行ファイル・ASAR の整合性を検査し、本編カードの画像が実際の EXE で表示されることも確認し、完全なデポを SteamCMD へ渡す。GitHub からゲームを直接公開する操作は行わない。
5. Actions summary の **BuildID** と Steamworks → SteamPipe → Builds を照合する。ログイン失効時は Valve の方法で専用セッションを更新する。成功未確認時は、重複アップロードを防ぐため先に Steamworks を確認。ビルドを公開ブランチへ割り当てる操作や Valve の審査提出は別で、本 workflow は実施しない。

[Valve: SteamPipe と CI/CD](https://partner.steamgames.com/doc/sdk/uploading)

## Windows専用の容量削減（音質を再圧縮しない）

- 元のMP3とWeb用Opusを両方持つ素材は、全編をFFmpegでデコードし、BGMは左右2ch、効果音はmonoで時間長・相関・区間・音量を検査する。同じ録音と確認できた派生Opusだけ、Steamのビルドコピー（dist）から除外する。
- 別録音・元MP3のないもの・比較エラー・未確認素材は従来どおり残し、対応する再生経路も維持する。原本への変更や再圧縮、ゲーム内素材の削除は行わない。
- Windows EXE実起動時のコンパイル済み音声参照と実再生、ASAR内の全対応元音源・保持した代替音源のSHA-256/サイズ、既存カード画像とSteamPipeの検査を実施する。
- `codex/steam-size-112` ブランチの **Steam Windows offline audio size proof** は資格情報なしで実Windowsデポを検証する。削減したバイト数、ASARサイズ、デポ合計サイズをSummaryで確認できる。実行はSteamへの提出・公開を行わない。
