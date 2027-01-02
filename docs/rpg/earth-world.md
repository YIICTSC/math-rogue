# Earth World

現行の仕様は「Earth World 2.0 β」を参照。以下のPhase 1Aからの記録は旧地域版の開発履歴。

## Phase 1A（開発履歴）

Status: development-only foundation, NOT a playable geographic world. No actual map data fetched. The RPG title exposes a lazy preview only when debugEnabled is true. Existing fixed adventure world, saves, and transport are untouched.

## Design
- 1 m local horizontal coordinates, north = negative Z, 16×16 chunks, 256/512/1024 m bounded region. Local equirectangular projection with antimeridian wrapping; not global exact geodesy. Limit latitude to ±85°; later use suitable projections and shared region transforms.
- Source ID and region schema version form the cache/save key. Flat test provider explicitly labeled; real providers must introduce distinct source/version keys and immutable base dataset revisions.
- Packed height + surface arrays: 768 bytes of typed-array payload per chunk. No full-volume voxel allocation. Cache limits count array payload only, not JS overhead/GPU; temporary preview budget 2 MiB, general default 128 MiB. Persistent terrain caching not yet implemented.
- Edits stored separately in learning-rogue-earth-v1 IndexedDB with explicit null for removed blocks; preview accepts only four test materials and up to 20,000 edits per region. No auto deletion of edits; explicit saves. Cache clear never touches saved edits. Total persisted edit storage quotas, backup/export, multi-tab conflict handling remain future work.
- No external dependencies, textures, datasets, server changes, or automatic network access. Existing startup budget remains binding; later add production size diff and service-worker/precache audit. Target ≤5 MB added native app payload, no extra normal title network fetches. Lazy loading not sufficient proof of size.

## Next
1. Persistent terrain cache with transaction-safe byte accounting, quota and offline pinning; per-region versioned manifests and edit storage/export.
2. Integrate a bounded geographic terrain provider and region preview; verify data licenses, missing-data policy, request/caching limits and no automatic location transmission.
3. Adapt authoritative voxel queries, 2D/3D rendering and collision to region store without modifying normal map dimensions. No separate game simulation; reuse existing actions, inventories and Code Lab when supported.
4. Roads/buildings, real travel, then server/Peer sync, validation, classroom tests. No 40-player claim before load test.

## Validation
Run node scripts/test-rpg-earth-world.mjs; pnpm run audit:english:gate; pnpm run build; pnpm run server:build and actual browser preview/save tests before main. Existing AGENTS.md requires build before main; this branch is intentionally unmerged until verified.

## Phase 1B / 2 / 3A / 4A implementation
Persistent disposable tile cache in separate IndexedDB, payload budget 128 MiB/512 tiles, transactional LRU. DEM10B z14 PNG RGB signed centimetres per GSI specification, explicit missing value, nearest sample (not 1 m survey accuracy). On-demand 80 m window, at most 16 tiles per load, 1 MiB response limit, 30-second request window, no background downloads. Geographic preview is read-only; real terrain does not share test edits. Manual GeoJSON import (2 MiB, 20k vertices) shows road/rail/building/water outlines; no automatic OSM, no building voxels. User-selected coordinates and 64m local navigation. Cache-only mode, no guarantee of offline persistence under browser quota. No global provider yet. No licensed external dataset bundled. Attribution: https://cyberjapandata.gsi.go.jp/development/demtile.html and https://maps.gsi.go.jp/help/use.html ; verify storage/reuse conditions before production. Tests: node scripts/test-rpg-earth-terrain.mjs. Live fetch, IndexedDB, browsers, full build and capacity measurement remain unverified. Phase 5+ authoritative RPG integration, multiplayer, Minecraft import, global data and release QA still pending.

## Phase 5A / 7A
Lazy Three.js terrain mesh preview with drag rotation, same height grid as 2D, missing cells omitted, GPU objects disposed. This is NOT the normal RPG 3D world or a playable walking view. GeoJSON overlays remain 2D. Sponge v2 small structure import in existing BlueprintPanel, strict NBT and expansion limits (1 MiB), basic block mapping, unsupported blocks reported, explicit review before normal blueprint placement. No entities, command blocks, block entity data or arbitrary execution. Existing 8-per-axis / 48 non-air block limit preserved. Other schematic versions, large worlds, .mcworld, region files, direct WorldCraft import not yet supported. Test: node scripts/test-rpg-earth-schematic.mjs. Browser and actual file tests pending.

## Phase 8A / 9A
Official PNG tile paths corrected to dem_png/14 and dem5a_png/15. Optional DEM5A detail (coverage may be missing, no silent fallback) and DEMGM global overview (demgm_png/8, 512m sampling, 40.96km viewport) are separate cache keys. Global overview is not voxel terrain; no gameplay or 3D there. Source: https://cyberjapandata.gsi.go.jp/development/ichiran.html and https://cyberjapandata.gsi.go.jp/development/hyokochi.html . Added a build-size comparison gate: node scripts/verify-earth-world-budget.mjs BASELINE_DIST CURRENT_DIST. Requires real baseline and candidate builds and existing startup budget audit; no capacity measurement yet. The plan's Phase 6 online authority, complete Phase 5 gameplay, and full release remain open, not silently enabled.

## Phase 3B: optional geographic features
Development preview now has explicit bounded 512m Overpass request, 60s request cooldown per module instance, 2 MiB response cap, 20k vertex cap, attribution and local GeoJSON alternative. Public Overpass must NOT be used for mass/classroom automatic requests; production requires an approved provider or licensed regional extracts. 3D building extrusion uses simplified exterior footprints and actual height tag or estimated height; interior holes, clipped/out-of-window footprints, detailed roofs, roads crossing viewport without interior vertices and relations are not fully supported. Existing game world not changed. Source: https://wiki.openstreetmap.org/wiki/Overpass_API and https://www.openstreetmap.org/copyright . Test: node scripts/test-rpg-earth-vectors.mjs.

## Phase 5B: bounded playable-region experiment
Debug-only launch into existing RPG creative mode via onContinue and a separate Earth save slot, requiring an existing valid Creative Workshop character save. Fetches two 96×96 elevation windows, crops to existing 192×88 map, rejects any missing elevation or relief >64m. Saves frozen base heights/feature arrays independently of disposable tiles, with height offset for game vertical bounds. Rasterizes roads, rail surface markers and simple hollow buildings, uses existing blockAt/terrainHeight, 2D map and standard creative build/simulation. Existing normal and creative slots remain separate. No replacement of an existing Earth save; no region travel across boundary, no automatic real rail machines, no authoritative online sync. Existing NPC/UI/Code Lab interactions and full 2D/3D parity must be verified in real browser before enabling outside debug. Test: node scripts/test-rpg-earth-local.mjs. No live data or full build performed in this chat.

## Verification and remaining gates
Pure JS modules loaded from commit f482416 passed 27 assertions in a restricted JS execution context (ASCII-only TextDecoder shim for NBT fixtures). Browser test with a synthetic PNG and cache-only reload is in scripts/test-rpg-earth-browser.mjs; not yet run. Atomic creation of the Earth save uses IDB add, so another tab cannot overwrite it by simultaneously creating a region. No main merge or Render deployment. Production requires real browser/Android/iOS tests, clean Web/server build, startup and baseline capacity gate, a versioned geographic data package and chunk-based authority for multiplayer. The 192×88 region experiment is not an infinite Earth and does not implement all phases.

## Region library and further import (phase 4B / 7B / 8B)
Up to 16 independently saved local Earth regions; original earth slot still readable and never migrated destructively. New slots use seven-decimal coordinate keys; atomically create only if absent, no eviction of player saves. Adjacent-region buttons recenter the preview, not seamless in-game walking, and coordinates are local projection approximations. Reopen an existing region rather than replace it. User-triggered experimental GSI address lookup with cooldown, timeout, response cap and no device location; map URL input is an offline fallback. GSI map search availability is not guaranteed. PLATEAU-converted WGS84 GeoJSON measured-height fields supported; original CityGML, CRS conversion and detailed roof geometry remain unsupported. Sponge v3 small .schem import added, same 48-block limit; no MCA/Bedrock/full world import. Existing debug gate remains. No new dependencies or datasets. Full online Earth remains unimplemented; do not interpret existing RPG networking as support. No 40-player results or actual native size measurement claimed.

## Experimental bounded peer room
Explicit user-confirmed sharing from a saved region creates a NEW temporary creative peer room from its frozen geographic base. Local edits, personal bags and local save history are not transmitted. Existing host action validation is reused; guests require Earth-capable client, same 192×88 region, no cross-region room travel, no Render server feature. The fixed terrain is included in init/full resync but omitted from steady-state deltas. No persistence of shared room builds, no real 40-client network benchmark. Synthetic admission/delta regression test in scripts/test-rpg-earth-room.mjs. Peer connectivity and actual host/guest UI must be tested before release; debug-only.

## Additional structure and capacity checks
Small Java structure .nbt and Bedrock .mcstructure (little-endian NBT) supported through the existing blueprint workflow; same 1 MiB decoded cap / each axis 8 / 48 non-air blocks. No entities, block entity data, secondary layers or block-state parity. Full Java Anvil / Bedrock LevelDB / .mcworld remain unsupported. Browser regression now creates two independent Earth region saves and checks duplicate rejection, per-region update and normal slot separation. CI capacity job builds pre-Earth 11f9c489 and candidate with identical Web flags and compares dist payload (5 MiB limit); actual native installation overhead still requires packaging measurement.

## CityGML and shared checkpoints
Local uncompressed .gml/.xml PLATEAU EPSG:6697 CityGML 2.0 LOD0 footprint/roof edge, measuredHeight in metres or estimated storey height. XML size 2 MiB, 20k vertices, reject DTD/entity and unsupported CRS, no external references. Source: https://www.mlit.go.jp/plateau/learning/tpc03-4/ . Only simplified building footprints, not full CityGML coverage or LOD2 geometry. A separate host-only IndexedDB checkpoint stores at most 20k basic cube edits per region (16 regions); no personal state or machine inventories/programs. Reopening room loads checkpoint. Local private saves unaffected. Earth region boundary rejects movement into fantasy exterior. Synthetic browser tests for XML/checkpoint permissions. True global streaming, multi-region simultaneous online, full Minecraft worlds and real device benchmarks remain unfinished.

## Larger external build import
New geographic region only. Sponge v2/v3 structures up to 64 per axis, 18,000 non-air, 1 MiB decoded NBT. Java 1.18+ Anvil .mca selected 16x16x16 section via file slices, bounded decompression, modern padded block palette. No full-world transfer, no Bedrock LevelDB/.mcworld, no entity, command, inventory or machine states, no air carving. Mapped blocks placed at a safe bounded origin above terrain, never overwrites saved region. Test fixtures cover header range, palette and large schematic limits. This is not full Minecraft world compatibility.

## Region travel and validation
In-game directional travel saves the local world, returns to the Earth preview with the adjacent geographic coordinates prefilled (no automatic external request); not seamless walking. Region transitions continue to use separate saves. CI adds a 40-peer local WebRTC connection and delta test with local signaling, not 40 physical devices or school network validation. Package measurement: node scripts/compare-earth-package-size.mjs BASELINE_PACKAGE CANDIDATE_PACKAGE on like-for-like signed AAB/IPA or Steam packaged directories; no claim of measured native install size. The first Android Actions artifact archives were 3,130,874,522 bytes pre-Earth and 3,130,897,626 bytes for initial Earth merge (+23,104 archive bytes), not raw AAB or installed size.

## Version 2 shared checkpoints
Host-only storage now includes valid placed blocks, rotations, shared containers, machine state, parked carts and fluid sources. Uses existing restoration validators, 4 MiB per checkpoint, 20k edits, 16 regions, terrain fingerprint. All restored placements and machine owners become the new host; no personal inventory, participants, riders, programs or private history are persisted. Controller registrations are deliberately stripped; users must re-register programs. V1 checkpoints remain readable. This is local host persistence, not durable server-wide or cross-region synchronization.

## Multi-chunk import expansion
Java Anvil selection reads up to 4×4×4 sections, at most 32 sections total, with a 18,000 non-air budget; only selected chunk records are decompressed sequentially. Missing chunk fails; missing section within a valid chunk is empty. Modern Java NBT and Education/Bedrock .mcstructure accept larger structures up to 64 per axis, 100,000 volume, 18,000 non-air, with existing 1 MiB NBT cap. Small blueprint path retains its old limits. This is selected-area import, not a whole Java or Bedrock LevelDB world. Real two-chunk synthetic MCA binary fixture added. No new runtime library.

## Direct regional travel
A directional trip remembers the elevation provider. Saved destinations reopen from IndexedDB without a terrain request; exact coordinate ID is preferred and a unique anchor within 0.5 m is used only for travel round-trip drift. New destinations require an explicit Enter adjacent region click and create a separate save; no automatic external geodata lookup. Still bounded regional loading, not seamless global streaming. Branch-specific CI concurrency prevents unrelated development runs from cancelling each other.

## Independent UI and network gates
Regional travel candidate 5458d600 passed Earth browser/save, typecheck, RPG and Code Lab logic and Web capacity gates (+97,415 bytes against the pre-Earth baseline). Its Code Lab browser regression timed out locating a direction SVG field; this is not a successful dropdown test. The regression now inspects the real Blockly field options and clicks its actual SVG bounds, and the network/UI jobs run independently of the core build. These revised tests need execution; physical device load and whole-world imports remain incomplete.

## OSM acquisition resilience
The reported iPhone preview showed all elevation samples but failed to acquire geographic features; actual HTTP status was not recorded by the old UI. Query is now centered on the current preview position (256m square), 25s server / 45s client timeout, manual choice of official Overpass or Private.coffee, shared per-module 60s cooldown and Retry-After handling, no automatic retries or provider switching, 4-entry/15-minute memory cache, partial responses rejected, diagnostic code displayed. Existing limits, attribution and local GeoJSON/CityGML imports retained. No new dependency. Public providers remain development-only; not for automatic classroom-wide requests. Mocked-response regression in test-rpg-earth-vectors.mjs; live iOS connectivity not established.

## Earth World 2.0 β

RPGタイトルの「地球ワールド 2.0 β」から開く。地名・施設名、座標、地図から開始地点を選び、範囲と再現精度を設定する。標準は4 km四方。1・8・16・32 km四方と、移動に合わせて生成する無限探索も選べる。地図では表示範囲の指定、国土地理院の一般地図・航空写真・傾斜図の切り替えができる。探索中はゲーム内の地形・標高・道路と鉄道・土地利用・陰影を現実の地図と並べて表示できる。

### フォトリアルとエリア管理

参考：どこでもロケハン（https://tools.oyasumi-gamedev.com/rokehan/）の地図・標高・建物輪郭からの3D再構成という発想。独自実装であり、同サイトのコード・画像・素材は使用していない。

- 「新しいエリアの表示」で「フォトリアル」を選ぶと、航空写真の地図、実寸、探索モードが選ばれる。開始地点を決めると3Dで冒険が始まる。飛行する場合は開始前に「創造」に切り替える。保存済みのエリアでは一覧のチェックで表示を切り替えて再開できる。
- 日本国内の対応地域では、各端末が国土地理院の航空写真（seamlessphoto）を近景と遠景に各3×3枚まで読み込む。写真はセーブや同期パケットに含めない。オフライン、対象外、読み込み失敗の区画では地図に基づく地表を使う。建物は取得した地物の輪郭をポリゴンで描き、斜めの壁・中庭・連続した屋根を再現する。外壁・窓・材質や樹木は地図上の用途・形状からの推定で、実物の立面写真・3Dスキャンではない。地形は標高から段差の少ない連続三角形メッシュとして描画し、隣接区画・LODでもつなげる。移動時の足元とカメラも描画面に沿う。特殊な測量済み屋根、橋、編集済み地物、欠損データは既存描画にフォールバック。衝突判定や採掘・建築は通常と同じ格子を使い、新しいメッシュ情報は容量制限付きの任意フィールドなので旧クライアントの地形通信も維持する。
- 「保存したワールド」または旧地域一覧の「エリアを削除」で、対象名を確認してこの端末のセーブを削除する。他のエリア、共有ルーム、地形キャッシュは残る。確認中に別タブが更新した場合は一覧を読み直す。地図の行き先は各項目の削除ボタンで個別に消せる。

### 座標と地形

- Xは東、Zは南、Yはプロジェクトの基準面からの高さ。開始地点を原点とし、WGS 84の楕円体で距離を補正した正距方位図法を使用する。1ブロックは地域内でほぼ1 m。開始地点から大陸をまたぐ距離では縮尺のひずみが増える。
- 国内は国土地理院の標高を優先する。高精細と都市モデル優先はDEM1A、標準はDEM5A/B/C、軽量はDEM10Bから探索する。欠損は次の精度、次いでMapzen Terrain Tilesへ引き継ぐ。最後まで標高を取得できない区画は欠損とし、立ち入りを止める。1 m格子の高さは元データの補間であり、元データの測量精度を超えない。
- 地表と地物は16×16のチャンク。鉱層と空間は高さに応じて計算し、掘削・建築だけ記録する。Yは−12,288から16,384。座標の大きな場所でも描画用の頂点はチャンクの原点を基準に作る。
- 周辺チャンクは現在地と進行方向を考慮して優先的に生成する。遠方の地形を低解像度で表示し、範囲を離れたチャンクと描画バッファーを解放する。2D・3Dは同じチャンクと操作結果を使う。

### 実証地域とデータ

地域パックはGeofabrik Kantōの2026-11-29公開スナップショットから抽出したOpenStreetMapデータ。道路幅や車線数、橋・トンネルの属性、鉄道、用途、建物輪郭、土地利用、海岸・河川を含む。

新規ワールドの検索範囲は「日本」「世界」から選べる。日本の地名は国土地理院、世界の地名はVersaTilesの地名検索を利用する。創造モードでは探索中の地図からも地名を検索し、同じワールド内の目的地へ移動できる。大きな建物の内側を開始地点に選んだときは、周辺まで探索して歩ける地点を探す。

パック外ではVersaTilesの配布用世界アーカイブ（2026-10-27版、Shortbreadベクター）から、現在地周辺のズーム14タイルをHTTP Rangeで読む。道路、鉄道、建物、橋・トンネル、水域と土地利用を既存のEarth Worldのブロックに変換する。建物の高さを取得できる場合は反映する。座標の違うタイルにまたがる地物を照合し、道路や建物をつなげる。配布用アーカイブから必要区画を取得する構成で、オンライン地図タイルとOverpassを地物の収集には使わない。通常の地図閲覧時は日本国外を中心にOpenStreetMapの一般地図を表示する。

配布版をワールド設定とキャッシュキーに保持する。前回までに作成したワールドは、保存した建物や開始時の地形を従来のデータ版で開く。新規ワールドの地物はブラウザーに保存し、同じ区画をオフラインで開ける。通信障害や未保存の区画は地物の取得が未完了と表示する。地図からの再試行や1〜4 kmの事前取得を利用できる。地域の地物はGeoJSONや対応するCityGMLでも補える。

| 地域パック | 建物 | 道路の地物 | 鉄道の地物 | gzip |
| --- | ---: | ---: | ---: | ---: |
| 富里市役所周辺 | 2,546 | 2,291 | 0 | 262,265 B |
| 成田駅周辺 | 13,899 | 6,878 | 123 | 1,139,439 B |
| 横浜・みなとみらい | 45,265 | 12,170 | 330 | 2,754,521 B |
| 筑波山 | 101 | 618 | 0 | 106,984 B |
| 九十九里浜 | 430 | 835 | 0 | 55,363 B |

数はパック全体の地物数。選択ワールドの境界や品質によって、ゲーム内で使う部分集合は異なる。建物の窓・入口・材質や水底の深さは、地理データにない部分を推定する。地下の地層はゲーム用に生成する。

- [国土地理院・標高タイル](https://maps.gsi.go.jp/development/demtile.html)
- [© OpenStreetMap contributors・ODbL](https://www.openstreetmap.org/copyright)
- [Geofabrik Kantō](https://download.geofabrik.de/asia/japan/kanto.html)
- [VersaTiles配布データと範囲指定ダウンロード](https://docs.versatiles.org/guides/download_tiles.html)
- [Shortbreadの地物の定義](https://shortbread-tiles.org/schema/1.1/)
- [Mapzen Terrain Tilesと原データの出典](https://registry.opendata.aws/terrain-tiles/)
- [PLATEAU CityGML](https://docs.plateauview.mlit.go.jp/datasets/citygml/)

地物パックを更新する場合は `python scripts/build-earth-vector-packs.py` を使う。出力を新しいデータバージョンで管理する。GSIのライブタイルは提供元の更新を受けるため、生成時期が異なる端末で標高タイルが同一であることは保証しない。

### 保存、遊び方、共同建築

- 探索モードは資材と採取エネルギーを使用する。創造モードでは飛行と地図からの座標移動ができる。
- 古い地域版は「旧地域ワールドを開く」から従来のセーブを使用できる。新方式のプロジェクトは別の保存枠に作り、チャンク単位の変更をトランザクションで保存する。広域ワールドを再開するときは移動先の座標と建築を広域の範囲で復元する。地形キャッシュを消去しても建築データは保持する。バックアップファイルを復元すると新しい保存枠を割り当てる。
- キャッシュ上限は512 MiBから20 GiBまで設定でき、ブラウザーの割り当ても確認する。1 km四方は選択精度で、4 km四方は広域標高で事前取得できる。対応地域のベクターパックもキャッシュする。オフラインでは保存済みの地形を使う。端末の空き容量やブラウザーのストレージ保存条件によって利用できる範囲は変わる。
- 端末に保存した広域ワールドをPeerホストの共同部屋として開ける。ホストが採掘や建築を判定し、周辺チャンクとRPGの差分を送る。専用サーバーには新規の広域部屋を作るプロトコルを追加した。本番での利用にはサーバー側の対応版が必要。専用サーバーの再起動を越える永続保存は今後対応する。
- Code Labでは既存の6方向・建築・採掘・設備ブロックに加え、緯度経度と標高の変換・取得ブロックを使える。ガクロイドのローカル操作距離と権限制限を適用する。
- PLATEAU CityGMLはEPSG:6697のローカルファイルに対応する。LOD0輪郭、LOD1の外形高さ、LOD2の地上面と屋根面をボクセルに変換する。ファイル内で参照先の座標として記述されている表面を使用する。外部リンク、テクスチャ、材質、3D Tilesの自動配信は扱わない。
- Minecraft建築は、Sponge Schematic、Java Structure NBT、Bedrock/Educationの構造ファイルとJava Anvilの選択範囲を読み込める。新規の創造ワールドに変換済みのブロックを置く。ワールド全体、`level.dat`、Litematica、`.mcworld`、LevelDBは今後対応する。

### 検証

`node scripts/test-rpg-earth-atlas.mjs` は4 km以上の境界、1 kmの連続移動、チャンクの破棄、地下・高層座標、鉄道ブロック、チャンク同期形式を確認する。標高は固定データを使い、富里のベクターパックは配布する実データを読む。

`node scripts/test-rpg-earth-vector-archive.mjs` は試験用アーカイブで範囲取得、タイル境界、日付変更線、オフライン復元、再試行、旧保存形式を確認する。

`node scripts/test-rpg-earth-atlas-server.mjs` はローカルの専用サーバーを起動する。標高を固定データにして、地物パック、2人の同期、遠隔移動、変更の保持、Code Labを確認する。外部標高を使う試験は `EARTH_ATLAS_SERVER_LIVE=1`、京都駅周辺で配布パック外の線路と建築同期も確認する試験は `EARTH_ATLAS_SERVER_OUTSIDE_PACK=1` を指定する。

`EARTH_ATLAS_URL=<Web版URL> node scripts/test-rpg-earth-atlas-browser.mjs` は実際の地形を使う。描画・ブラウザー・端末に応じて採取時間やFPSは変動する。容量監査ではEarth Worldの配布サイズを計測し、画像と地図の遅延読み込みおよび通常起動の監査を維持する。

パック外の検証は `EARTH_ATLAS_SEARCH=京都駅 EARTH_ATLAS_DEMO=京都駅` を指定する。世界検索では `EARTH_ATLAS_WORLD_SEARCH=1` を加えて、例えば `EARTH_ATLAS_SEARCH='Westminster Abbey' EARTH_ATLAS_DEMO='Westminster Abbey'` とする。`EARTH_ATLAS_WASM_BROTLI=1` はブラウザー標準のBrotliを無効にし、古いブラウザー向けの同梱デコーダーで同じ実データを読む試験。

2026-11-30のChromium検証では、京都駅を国土地理院で検索し、開始地点周辺で標高12,544点、建物10,550マス、道路・鉄道2,144マスを生成した。4 km四方の事前取得で地物タイル9枚と広域標高を保存した。ゲーム内検索で梅小路公園へ移動し、同じワールドの3D表示とCode Labでの建築を確認した。ウェストミンスター寺院周辺は、スマートフォン相当の縦横画面で世界検索、実地形、地図のタッチ操作、同梱デコーダーを確認した。専用サーバーでは京都駅の実データを使用し、2人の線路表示、建築差分、遠隔移動、ホスト交代を確認した。

### 拡張と検証の残項目

- 広域の鉄道ダイヤ、踏切やトンネルの接続、道路の走行車両、設備が遠方で動き続ける条件の検証を続ける。世界のベクター配布版にない建物の用途や外装は推定する。
- PLATEAUの地域データ一括取得、3D Tiles、リンク参照されたCityGML表面、地理データの版の固定と標高基準の補正を追加する。
- 専用サーバーのストレージへの永続保存、再起動後の共同ワールド復元を実装する。Peer部屋はローカルTURNで接続を検証した。公開環境の接続経路の実機確認を続ける。
- Minecraftワールド全体の変換、Litematica、Bedrock LevelDB、許諾済みWorldCraft出力形式の対応を続ける。
- iPhone・iPadのSafari、Windows学習端末、Android、Steam版で描画品質、通信、タッチ操作を実機確認する。

## Realism iteration 1: streets, landscape, transport, architecture
New projects carry `designVersion:1`; prior projects retain their previous roof and road generation. New roofs fit the total height envelope and support distinct gabled, hipped, pyramidal and skillion shapes. Road markings use lane counts, one-way restrictions and explicit sidewalk sides. Parking paint is inferred, not surveyed. CityGML supports same-document polygon references (not external links), 32 MiB wide XML import, and roof faces separated from ground footprints. Near/far mesh coverage is coordinated, with greater high-quality viewing distance. Dedicated-server health advertises the generation version, independent of persistence. Server persistence/online collaboration expansion is deferred at the owner's request; the current multiplayer implementation remains unchanged. Road vehicles, railway improvements and complete Minecraft world import are still in progress.

New railway generation retains cardinal adjacency at diagonal corner crossings, with sleeper detail in the near renderer. World vector tiles preserve available roof height, material, road lane/sidewalk/one-way and layer tags. A multi-chunk diagonal railway regression checks reachability; it does not certify actual vehicle operation, switches, steep grades or timetables.

## Realism iteration 2 (development)
New design-version-1 projects have sparse inferred path lamps and deterministic park/forest vegetation evaluated as natural blocks from existing chunk facts. No new wire fields or server storage. Three tree forms use existing voxel materials. Decorations are excluded from buildings and water; trees also avoid transport columns. Agricultural plots receive coordinate-aligned row colors in map and mesh (not actual crop species). Prior projects retain their existing generation; light quality retains simple forest. Exposed roof step faces are rendered on existing roof blocks. Tests check new/old behavior, park trees, lamp footprint and height, farmland colors. Online expansion remains deferred. Lamps are inferred geometry, not surveyed positions or working traffic signals; actual rendered gameplay requires verification.

## Realism iteration 3 (development)
Grade-level railway crossing appearance uses mapped roadway approaches on both sides of a track at the same elevation; unknown neighbors and differently elevated bridge approaches are rejected. Crossing surfaces use paved infill instead of exposed sleepers. Elevated roads receive inferred guardrail geometry at loaded, lower adjacent columns, not at the streaming boundary. Civic/apartment/commercial facades receive subtle procedural bands. These additions are visual only: guardrails are not collision barriers, crossings have no gates or active signal logic, and building trim is not surveyed. No new world schema, server persistence or network fields. Regression tests cover crossing, bridge separation, unknown neighbors, guardrail edge predicates, facade tint. Next work remains functional transport, actual building import and additional street objects.

## Realism iteration 4 (development)
Minecraft build import now accepts local `.litematic` v4-v6 alongside Sponge, Java NBT, Bedrock/Education structure and Anvil. Supports signed region sizes, relative placement of multiple regions, tight packed palette indices crossing 64-bit words, and deterministic normalization into the existing fresh-project placement pipeline. Maximum 64 per axis, 18,000 non-air blocks and 1 MiB compressed/expanded NBT remain in force. Overlapping non-air regions, malformed palettes and oversized bounds are rejected. Entities, commands and unsupported block states are not executed; orientation and other properties are not reproduced by this converter. Not yet full Minecraft world/LevelDB import. Tests use generated gzip NBT and malformed cases. Format references: https://litemapy.readthedocs.io/en/v0.7.2b0/litematics.html and https://github.com/Code-Wasp-942/AgentMatica/blob/master/docs/LITEMATICA_FORMAT.md . Online expansion deferred.

## Realism iteration 5 (development)
Mapped natural railways can accept a player's own cart without first replacing the track or placing another machine. A fresh machinery state is committed only after a valid cart-place command; owner/sandbox checks remain in force for placed rails and cart operations. Riders update their 2D coordinates outside the fixed RPG map, matching their 3D position. Regression exercises cart placement, ride, powered engine motion across geographic chunks, stopping and dismounting with no player-built track. This is the existing minecart engine on mapped railway, not a new real-world passenger train model or timetable. No online persistence changes.

## Realism iteration 6 (development)
The shared 2D/3D machinery inspector now exposes cart placement on a naturally generated rail even when no machinery device or owner exists. UI and authority use the same eligibility predicate, preserving player-owned tracks, occupied rail cells, world bounds and sandbox restrictions. Empty inventory shows a cart requirement rather than an empty panel. Added regression assertions for a natural rail, an owned replacement, protected zones and occupied track. Existing ride/depart/stop/dismount controls remain in use. Full browser interaction still needs verification. No new online features.

## Realism iteration 7 (development)
Atlas-only Minecraft imports now accept 128 blocks per axis, 60,000 non-air blocks, and 8 MiB compressed/expanded NBT; volume and NBT node/depth limits remain bounded. Wide Anvil selections accept up to eight sections per axis and 128 total, still limited by non-air count. Small blueprints and legacy region placement keep their previous restrictions. New Atlas placement validates the actual occupied bounds and preloads the required chunk rectangle instead of a fixed square; duplicates/out-of-bounds cells are rejected before loading, and spawn collision is checked before committing edits. Synthetic tests cover a 51,200-block 128×4×100 building, exact 63-chunk preload and rejected oversize inputs. Full worlds/LevelDB remain unsupported; no server persistence or multiplayer expansion. Large imported projects are local creation only; classroom-device performance and real files still require validation.

## Realism iteration 8 (development)
Mapped pitches, tracks and playgrounds use open grass or mapped dirt/sand-like surfaces instead of inferred park trees; explicit playfields override overlapping park cover, but not water, roads or buildings. World tiles retain available sports ground surface tags. Inferred level-crossing warning posts are generated on eligible verges outside the road, only with loaded, same-grade road/rail continuity. A shared 2D/3D game HUD warns of moving carts on connected loaded track within 24 rail steps of a nearby inferred crossing. This is not a real-world train service, a safety clearance indication, or a functional barrier; the warning is absent if no moving cart is detected or data is missing. No new wire fields, save format, collision objects or server features. Added synthetic tests for surface precedence, post placement and moving/stopped/disconnected/grade-separated carts. Live visual/browser interaction and performance remain to be checked.

Crossing regression also spans four neighbouring chunks; near-mesh invalidation includes diagonal chunk arrivals so an inferred verge sign can appear when its full crossing context becomes available. The initial synthetic helper check passed five assertions; complete CI and actual screen verification are separate.

## Realism iteration 9 (development)
Earth railway carts have distinct compact locomotive, passenger/open cart, freight, hopper and workshop appearances in 3D, with matching 2D colors. Geometry is procedural and fits the existing one-cell track physics; it is not a full-size passenger train, licensed real rolling stock or new transport simulation. The existing cart inspector offers north/east/south/west departure direction buttons only for supported connected rails on an idle Earth cart without a route or timetable, excluding the coupled trailer. The authority validates ownership/rider, reach, sandbox and valid connected directions. Current speed is displayed in km/h. Existing worlds outside Earth retain original appearance and controls. Tests replace direct cart direction mutation with the validated command, verify reverse travel and reject impossible directions; model bounds/color tests added. Browser visual testing and full CI remain required. No road car, active timetable expansion or online persistence changes.


第9弾 PR #181: push CI 46559039746 の verify / code-lab-browser / earth-peer-network が合格し、main `c94def110af036c64090f5e9d1e9a8bcd1530e6c` に反映済み。実寸車両と実地形での走行検証は未完。第10弾の踏切内停車警告については [検証記録](earth-world-crossing-occupancy.md) を参照。