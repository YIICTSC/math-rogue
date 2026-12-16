# Choshi bridge regression data

Two short stretches of existing mapped roadway heading toward Inubosaki. Each
record preserves the nearby decoded vector lines and per-cell integer DEM
heights used by the Earth World terrain builder. No bridge, water or road line
was invented, and heights are not a flat-plane fixture.

- Vectors: OpenStreetMap contributors, ODbL 1.0, supplied by the [VersaTiles
  archive dated 2026-10-27](https://download.versatiles.org/osm-vector/osm-vector.20261027.versatiles).
  [Copyright and licence](https://www.openstreetmap.org/copyright).
- Elevation: 地理院タイル（DEM5A）を加工して作成 (GSI elevation tiles, rounded
  exactly as in the application). [Tile information](https://maps.gsi.go.jp/development/ichiran.html).
- Chiba Prefecture records list 高神第一橋 and 高神第2橋 on 愛宕山公園線.
  The test identifies the actual mapped road stretches by their vector IDs,
  not by assuming a correspondence between bridge names and vector IDs.
