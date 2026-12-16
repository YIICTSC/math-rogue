# 学習ローグの作業環境

## Android AAB のアップロード署名

- Play Console に登録済みのアップロード証明書の SHA-256 は `88:70:03:B1:9C:1C:4F:A0:2E:7D:31:C5:BD:E7:64:72:42:EE:72:B5:95:FD:DF:D6:E1:A9:5C:3E:79:27:32:5B`。AAB 作成時はこの証明書との一致を確認する。
- この Mac では `bash scripts/build-android-signed-local.sh --verify-only` で署名設定を確認し、Web 資材のビルドと Capacitor 同期を済ませてから `bash scripts/build-android-signed-local.sh` で署名済み AAB を作る。スクリプトは `build/android-upload-key/learning-rogue-upload-key.p12` と macOS キーチェーンを使用する。
- GitHub Actions の `ANDROID_KEYSTORE_BASE64`、`ANDROID_KEYSTORE_PASSWORD`、`ANDROID_KEY_ALIAS`、`ANDROID_KEY_PASSWORD` は 2026-11-06 に同じ鍵へ更新済み。秘密鍵とパスワードは Git・ログ・チャットに記載しない。
- バージョン名・versionCode はビルド前に別途確認する。署名設定の更新はバージョンの更新や Play Console への提出を意味しない。

- 学習ローグに関する調査・編集・テストは、Windows・macOS・Linux・クラウドなど、どの環境でも行える。特定の端末や絶対パスを唯一の正規作業場所として扱わない。
- 各環境では、GitHubの `YIICTSC/math-rogue` に由来するGit管理されたチェックアウトまたはワークツリーを使用する。新しい環境へのクローンも許可する。
- 作業開始時に、使用するチェックアウトのリモートURL、ブランチ、GitHubとの同期状態、未コミット変更を確認する。既存の未コミット変更は保持する。

# ボイス生成の標準方針

- 今後、このリポジトリのボイスを新規生成・再生成する際は、最新版のIrodori-TTSを使用し、CPUで生成する。主人公・敵・NPC・技・アクションなど、すべてのボイスを対象とする。
- 作業の都度、公式リポジトリ（https://github.com/Aratako/Irodori-TTS）の最新コードと公開済みモデルを確認し、CPUで動作する最新版を使用する。過去に使用したバージョンを確認なしに使い続けず、使用したrevision・モデル・生成設定を記録する。
- 推論モデルと音声codecの両方をCPUに指定する（既存生成スクリプトでは `--device cpu`）。GPUへの自動切り替えは行わない。

# iOS IPA作成メモ

App Store Connect へのアップロードまで行うときは、GitHub Actions の **Build and Upload iOS Release** を `main` で実行し、`version` に `1.1.2` のようなバージョンを指定する。実行時点の `main` でビルド番号を1つ増やし、同じコミットから署名済み IPA を作成して `altool` で送信する。同じ実行の再実行では、採番済みの番号を再利用する。

学習ローグの今後の IPA 生成は GitHub Actions の **Build iOS IPA** を使用する。GitHub の Actions 画面で `main` を選択して **Run workflow** を実行する。バージョンと Build 番号は `main` の Xcode プロジェクト設定を使用する。署名済み IPA は Actions の Artifacts からダウンロードでき、保持期間は7日間。以下のローカル手順は過去の作業記録として参照できる。

リポジトリの Actions secrets に `IOS_CERTIFICATE_BASE64`（Apple Distribution の PKCS#12 を Base64 化した値）、`IOS_CERTIFICATE_PASSWORD`（PKCS#12 のパスワード）、`IOS_PROVISIONING_PROFILE_BASE64`（App Store 用プロファイルを Base64 化した値）を設定する。


## GitHub Actions・英語UI監査の再発防止

- `TranslatedUiTree` 内に日本語のデバッグUIを追加・変更した場合は、`src/data/debugUiExact.ts` の `ENGLISH_DEBUG_UI_EXACT` と `HIRAGANA_DEBUG_UI_EXACT` に同じ文言の翻訳を追加する。短いラベル（例: 「確定」「聞く」）も省略しない。
- コミット前に `pnpm run audit:english:gate` と `pnpm run build` を実行し、英語UI監査が通過してから `main` へプッシュする。Actions が失敗した場合は `gh run view <run-id> --log-failed` で最初の監査エラーを確認し、ローカルで再現してから再プッシュする。
- アップロードは `git push` の成功確認まで行う。ユーザーの2026-10-14の指示に従い、GitHub Actions・公開処理などアップロード後の完了確認や監視は、明示的に依頼された場合だけ行う。既存の未コミット変更はステージせず保持する。

## Renderは手動デプロイで運用する

- RenderオンラインサービスはGitHub `main` を参照し、`render.yaml` の `autoDeployTrigger: 'off'` に従って手動デプロイする。ユーザーからRenderへのデプロイ指示があるときだけ開始し、mainへのアップロードだけでは開始しない。
- Render設定の正本は `render.yaml`。ブランチや自動デプロイ方式を変更するときは同ファイルを更新し、Render Blueprintにも同期する。
- Renderの月間パイプライン追加支出上限は `$0` を維持する。明示的な指示なく上限の引き上げや有料プランへの変更を行わない。
- Renderへの手動デプロイを指示された場合は、ビルドとヘルスチェックの成功を確認する。失敗したら原因を直し、成功を確認する。
- Renderはオンラインサーバーも配信するため、変更後は `pnpm run server:build` を確認してからアップロードする。

## 2026-08-27: iOS 1.0.6 Build 55を作成した手順

対象リポジトリ: `/Users/admin/Documents/Codex/学習ローグ`

### 1. Web資材を生成してCapacitorへ同期

システムのNode.jsがシェルのPATHにない場合は、Codexのバンドル済みNode.jsとpnpmを使う。

```bash
PATH=/Users/admin/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH \
  /Users/admin/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/fallback/pnpm run build:ios

PATH=/Users/admin/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH \
  /Users/admin/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/fallback/pnpm exec cap sync ios
```

`build:ios`の監査（翻訳、カード効果、カード画像、表示コピーなど）が成功してからXcodeビルドへ進む。

### 2. XcodeのSwift Package依存関係を解決

```bash
xcodebuild -resolvePackageDependencies \
  -project ios/App/App.xcodeproj \
  -scheme App
```

今回のXcode 26.3環境では、Swiftの明示的モジュール解決時に次の依存モジュールが見つからないことがあった。

- `IONFileTransferLib`
- `IONFilesystemLib`

ビルドログとDerivedDataから各ライブラリの生成済みSwiftモジュールを確認し、pnpmパッケージ側のRelease出力先へシンボリックリンクを作ると解消できた。

```bash
PROJECT_ROOT=/Users/admin/Documents/Codex/学習ローグ
DERIVED_ROOT=/Users/admin/Library/Developer/Xcode/DerivedData/App-<現在のDerivedDataディレクトリ>

FILETRANSFER_NODE="$PROJECT_ROOT/node_modules/.pnpm/@capacitor+file-transfer@<version>/node_modules/@capacitor/file-transfer"
FILESYSTEM_NODE="$PROJECT_ROOT/node_modules/.pnpm/@capacitor+filesystem@<version>/node_modules/@capacitor/filesystem"

mkdir -p "$FILETRANSFER_NODE/build/Release-iphoneos" \
  "$FILESYSTEM_NODE/build/Release-iphoneos"

ln -sfn \
  "$DERIVED_ROOT/SourcePackages/checkouts/ion-ios-filetransfer/build/Release-iphoneos/IONFileTransferLib.swiftmodule" \
  "$FILETRANSFER_NODE/build/Release-iphoneos/IONFileTransferLib.swiftmodule"

ln -sfn \
  "$DERIVED_ROOT/SourcePackages/checkouts/ion-ios-filesystem/build/Release-iphoneos/IONFilesystemLib.swiftmodule" \
  "$FILESYSTEM_NODE/build/Release-iphoneos/IONFilesystemLib.swiftmodule"
```

`<version>`とDerivedDataのディレクトリ名は、その環境の`node_modules/.pnpm`とビルドログに合わせる。

### 3. iOS 26.2 Platform不足時のReleaseビルド

通常の`xcodebuild archive -destination generic/platform=iOS`は、今回の環境では`iOS 26.2 Platform Not Installed`でStoryboardコンパイルに失敗した。`Assets.xcassets`でもSimulator runtime不足の`actool`エラーが発生した。

Build 55では、プロジェクトファイルの`PBXResourcesBuildPhase`から次の3項目をビルド直前だけ一時的に外した。

- `LaunchScreen.storyboard in Resources`
- `Assets.xcassets in Resources`
- `Main.storyboard in Resources`

この変更は回避策であり、ビルド後ただちに元へ戻す。最終的なプロジェクト差分にはBuild番号の変更だけを残す。

```bash
xcodebuild -project ios/App/App.xcodeproj \
  -target App \
  -configuration Release \
  -sdk iphoneos \
  -disableAutomaticPackageResolution \
  CODE_SIGN_STYLE=Manual \
  DEVELOPMENT_TEAM=STVR67YH4M \
  'CODE_SIGN_IDENTITY=Apple Distribution' \
  'PROVISIONING_PROFILE_SPECIFIER=Learning Rogue App Store Push 1.0.0' \
  build
```

生成されるアプリ:

`ios/App/build/Release-iphoneos/App.app`

### 4. コンパイル済み資材を戻して再署名

今回のBuild 55では、ソースの画像カタログとStoryboardがBuild 54から変更されていないことを確認した。そのため、既存の正常なBuild 54 IPAから次の資材を取り出してBuild 55の`App.app`へ戻した。

- `Assets.car`
- `Base.lproj/Main.storyboardc`
- `Base.lproj/LaunchScreen.storyboardc`

資材を追加した後は、アプリ全体のコード署名をやり直す。署名に使うentitlementsはXcodeビルドが生成した`App.app.xcent`を使う。

```bash
codesign --force \
  --sign 'Apple Distribution: YUSUKE ISHIGE (STVR67YH4M)' \
  --entitlements ios/App/build/App.build/Release-iphoneos/App.build/App.app.xcent \
  --timestamp=none \
  --generate-entitlement-der \
  ios/App/build/Release-iphoneos/App.app

codesign --verify --deep --strict --verbose=2 \
  ios/App/build/Release-iphoneos/App.app
```

### 4.1 Transporterの「Missing required icon file (120x120)」対策

Asset Catalogを一時的に除外したIPAでは、Xcodeが通常生成するアイコン定義が`Info.plist`へ入らず、Transporterで次のエラーになることがある。

`Validation failed (409): Missing required icon file ... exactly '120x120' pixels`

Build 55では、既存の1024pxアイコンからAppIconのiPhone/iPad各サイズを生成し、`Contents.json`へ登録した。暫定ビルドでAsset Catalogをコンパイルできない場合は、生成済みの次のPNGを`App.app`直下へコピーし、Info.plistへ参照を追加してから再署名する。

- `AppIcon-60x60@2x.png`（120x120）
- `AppIcon-60x60@3x.png`（180x180）
- `AppIcon-76x76@2x.png`（152x152）
- `AppIcon-83.5x83.5@2x.png`（167x167）

Info.plistには少なくとも`CFBundleIconFiles`と`CFBundleIcons:CFBundlePrimaryIcon:CFBundleIconFiles`を追加し、120x120のファイル名を参照させる。iPad用には`CFBundleIcons~ipad`も追加する。アイコン資材またはInfo.plistを変更した後は必ずアプリ全体を再署名する。

修正版Build 55の確認項目:

- IPA内に120x120の`AppIcon-60x60@2x.png`がある
- IPAのInfo.plistに`CFBundleIconFiles`、`CFBundleIcons`、`CFBundleIcons~ipad`がある
- `codesign --verify --deep --strict`が成功する
- `unzip -t`が成功する

### 5. IPA化と確認

`Payload/App.app`だけをZIPにしてIPAを作成する。作業用ディレクトリは毎回`mktemp`で作る。

```bash
PROJECT_ROOT=/Users/admin/Documents/Codex/学習ローグ
APP_PATH="$PROJECT_ROOT/ios/App/build/Release-iphoneos/App.app"
IPA_PATH="$PROJECT_ROOT/build/ios/LearningRogue-1.0.6-55-20260827.ipa"
PACKAGE_ROOT=$(mktemp -d /tmp/learning-rogue-ipa55.XXXXXX)

mkdir -p "$PACKAGE_ROOT/Payload"
cp -R "$APP_PATH" "$PACKAGE_ROOT/Payload/App.app"
(cd "$PACKAGE_ROOT" && /usr/bin/zip -qry "$IPA_PATH" Payload)

/usr/bin/unzip -t "$IPA_PATH"
/usr/bin/unzip -p "$IPA_PATH" 'Payload/App.app/Info.plist' > "$PACKAGE_ROOT/Info.plist"
plutil -p "$PACKAGE_ROOT/Info.plist"
```

最低限、次を確認する。

- `CFBundleIdentifier` が`jp.yusukeishige.learningrogue`
- `CFBundleShortVersionString` が`1.0.6`
- `CFBundleVersion` が`55`
- 120x120の`AppIcon-60x60@2x.png`がIPA内に存在
- Info.plistにアイコン参照定義が存在
- `unzip -t`が成功
- `codesign --verify --deep --strict`が成功
- `Assets.car`、2つのStoryboardコンパイル済み資材、`embedded.mobileprovision`がIPA内に存在

### 注意

- これはiOS 26.2のXcodeプラットフォームが不完全な場合の暫定手順。XcodeのiOS Platformと必要なSimulator runtimeが正常なら、Storyboard・Asset Catalogを含めた通常の`archive`を優先する。
- `Assets.car`やStoryboardの再利用は、元のIPAとソース側の`Assets.xcassets`・Storyboardが同一である場合だけ安全。画像やStoryboardを変更したビルドではこの手順を使わず、Xcodeのコンパイル環境を直す。
- Build番号は`ios/App/App.xcodeproj/project.pbxproj`のDebug/Release両方の`CURRENT_PROJECT_VERSION`を一致させる。
- IPAの作成だけで、GitHub・App Store Connect・Steamへのアップロードは行わない。アップロードは別途明示依頼がある場合だけ実施する。

## 学習ローグの現在の標準提出方法（XcodeからApp Store Connectへ直接Upload）

この節を、上記のTransporter手順より優先する。学習ローグの通常の提出先はApp Store Connectであり、IPAをTransporterに渡すのではなく、XcodeのOrganizerまたは`xcodebuild -exportArchive`の`destination=upload`で直接アップロードする。アップロードはユーザーから明示的に依頼された場合だけ実行する。

### 通常の手順（iOSプラットフォームがXcodeに導入済みの場合）

1. `pnpm run build:ios`と`pnpm exec cap sync ios`を実行する。
2. `ios/App/App.xcodeproj`をXcodeで開き、`App`スキーム、Bundle ID、Version、Build番号、Team、App Store用の署名設定を確認する。接続中の実機は不要。
3. Xcodeで`Product > Archive`を実行する。
4. Organizerで対象Archiveを選択し、`Distribute App > App Store Connect > Upload`を選択して提出する。
5. App Store Connect側の処理が完了するまで、Xcodeの結果とApp Store Connectのビルド状態を確認する。

### 現在のMacでのフォールバック（iOS 26.2プラットフォーム未導入時）

Xcodeが`iOS 26.2 is not installed`または`Found no destinations`で通常のArchiveに失敗する場合だけ、次の手順を使う。iOSプラットフォームが正常ならこのフォールバックは使わない。

1. `xcodebuild -resolvePackageDependencies -project ios/App/App.xcodeproj -scheme App`で依存パッケージを解決する。
2. `project.pbxproj`のDebug/Release両方で`MARKETING_VERSION`と`CURRENT_PROJECT_VERSION`を一致させ、`Info.plist`と`Assets.xcassets/AppIcon.appiconset`に`CFBundleIconName`、必要な`CFBundleIconFiles`、iPhone/iPad用のAppIconが揃っていることを確認する。
3. 通常の`xcodebuild archive`を試し、プラットフォーム不足で失敗した場合は、`LaunchScreen.storyboard`、`Assets.xcassets`、`Main.storyboard`の3つだけを`PBXResourcesBuildPhase`から一時的に外してReleaseターゲットをビルドする。ビルド後、3つのリソース参照は必ず直ちに元へ戻す。変更した画像やStoryboardを含むビルドではこの回避策を使わず、XcodeのiOSプラットフォームを導入する。
4. 元のIPAとネイティブのAsset Catalog・Storyboardが同一の場合だけ、既知の正常なIPAから`Assets.car`、`Base.lproj/Main.storyboardc`、`Base.lproj/LaunchScreen.storyboardc`を戻す。アプリ全体を配布証明書で再署名し、`codesign --verify --deep --strict`で検証する。
5. `Products/Applications/App.app`、dSYM、`Info.plist`を含む`.xcarchive`を作成し、Version・Build番号とBundle IDが一致していることを確認する。
6. `destination=upload`のExport Optionsを使ってXcodeから直接提出する。現在の成功例は次の形式。

```bash
xcodebuild -exportArchive \
  -archivePath "build/ios/LearningRogue-<version>-<build>.xcarchive" \
  -exportPath "build/ios/LearningRogue-<version>-<build>-upload" \
  -exportOptionsPlist "build/ios/exportOptions-upload-<version>.plist"
```

Export Optionsには少なくとも次を指定する。

```xml
<key>destination</key>
<string>upload</string>
<key>method</key>
<string>app-store-connect</string>
<key>signingStyle</key>
<string>manual</string>
<key>signingCertificate</key>
<string>Apple Distribution</string>
<key>teamID</key>
<string>STVR67YH4M</string>
<key>provisioningProfiles</key>
<dict>
    <key>jp.yusukeishige.learningrogue</key>
    <string>Learning Rogue App Store Push 1.0.0</string>
</dict>
<key>manageAppVersionAndBuildNumber</key>
<false/>
<key>uploadSymbols</key>
<true/>
```

### 提出完了の判定

- `xcodebuild`の出力またはContentDeliveryログに`UPLOAD SUCCEEDED with no errors`、`Delivery UUID`、転送バイト数、`Uploaded App`、`** EXPORT SUCCEEDED **`が揃うことを確認する。
- App Store Connectの状態が`PROCESSING`なら、アップロードは成功しておりApple側で処理中である。処理中を失敗とは扱わない。
- Bundle ID、Version、Build番号、App Iconのメタデータが一致するまで提出を確定しない。
- Apple IDパスワード、OTP、App用パスワード、API秘密鍵、キーチェーン内容は読み出さず、AGENTS.mdやログにも記載しない。

## RPG NPCイラストをImageGenで作成する標準手順

- RPGのNPC立ち絵はImageGenで生成し、高校編主人公の既存イラスト（`public/sprites/high-school/characters/0.webp`、`5.webp`など）を参照画像として指定する。参照画像のピクセル調の輪郭、陰影、色の密度を合わせる一方、既存キャラクターの顔・衣装・デザインは複製しない。
- 生成時は`transparent_background: true`を指定し、「全身、中央配置、役割が分かる小物、背景・床影・文字・UI・額縁なし」を明示する。NPCごとに別々のImageGen呼び出しを使い、個別のキャラクターとして生成する。
- 生成結果はリポジトリ内の`public/sprites/rpg/npcs/<npc-id>.png`へコピーして利用する。生成元は保持し、既存ファイルを上書きせず、配置前に出力先の重複を確認する。
- NPCデータに画像パスを設定し、RPGの会話画面や冒険手帳など利用箇所から`assetUrl`で参照する。会話文や名前と重複する読み上げを避けるため、装飾表示の画像は`alt=""`にする。
- 画像追加後は`node scripts/generate-web-asset-manifest.mjs`と`node scripts/generate-android-asset-manifest.mjs`を実行し、Web・Android双方のアセット一覧を更新する。

## 放課後トランプゲーム集の追加方針

- アプリ内のゲーム一覧・検索結果・参考一覧・表示件数には、実装済みで遊べるゲームだけを表示する。未実装ゲームの追跡は開発用の `docs/card-club-coverage.md` で行う。
- ゲームを追加する際は、最初にカテゴリ別の実装数を確認し、実装0件のカテゴリ、次に実装数が少ないカテゴリを優先する。

## ゲーム設計スキル

- ゲームの操作感・難易度・ご褒美・導入・UIを設計、改善するときは、リポジトリ内の `.agents/skills/sakurai/SKILL.md` を参照する。導入元とrevisionは同ディレクトリの `SOURCE.md` に記録する。
- 各ゲームの狙いに合わせて原則を適用し、具体的な操作・画面・リトライで改善を確認する。
