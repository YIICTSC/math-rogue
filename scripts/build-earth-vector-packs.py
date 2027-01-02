"""Prepare test-only legacy Earth World vector packs from an ODbL OpenStreetMap PBF.

Usage: python scripts/build-earth-vector-packs.py kanto.osm.pbf scripts/fixtures/earth-vector-legacy
Requires pyosmium and shapely. It reads the extract locally and makes no map API calls.
"""
import argparse
import gzip
import hashlib
import json
import math
from pathlib import Path
import re

import osmium
import shapely
from shapely.geometry import LineString, Polygon, box, mapping


AREAS = {
    "tomisato": (35.72680876, 140.34310815),
    "narita": (35.77734, 140.31468),
    "yokohama": (35.45522, 139.63279),
    "tsukuba": (36.22533, 140.10104),
    "kujukuri": (35.50963, 140.45441),
}
PADDING_METRES = 2520
TAGS = (
    "building", "building:levels", "building:material", "height", "min_height",
    "roof:shape", "roof:height", "highway", "lanes", "width", "oneway", "sidewalk",
    "cycleway", "junction", "bridge", "tunnel", "layer", "railway", "tracks",
    "water", "waterway", "natural", "landuse", "leisure", "surface", "amenity",
    "parking", "name",
)
ROADS = {
    "motorway", "motorway_link", "trunk", "trunk_link", "primary", "primary_link",
    "secondary", "secondary_link", "tertiary", "tertiary_link", "unclassified",
    "residential", "living_street", "service", "track", "pedestrian", "cycleway",
    "footway", "path", "steps",
}
RAILS = {"rail", "light_rail", "subway", "tram", "narrow_gauge", "monorail", "platform"}
LAND_USES = {"forest", "farmland", "farmyard", "orchard", "vineyard", "meadow", "grass",
             "recreation_ground", "greenhouse_horticulture", "reservoir", "cemetery"}
LEISURE = {"park", "garden", "pitch", "sports_centre", "golf_course", "track", "playground"}
NATURAL = {"wood", "grassland", "scrub", "beach", "sand", "bare_rock", "wetland", "water"}


def feature_kind(tags, polygon):
    if polygon:
        if tags.get("building") not in (None, "no"):
            return "building"
        if tags.get("natural") == "water" or tags.get("landuse") == "reservoir" or tags.get("waterway") == "riverbank":
            return "water"
        if tags.get("railway") == "platform":
            return "platform"
        if tags.get("amenity") == "parking":
            return "parking"
        if tags.get("landuse") in LAND_USES or tags.get("leisure") in LEISURE or tags.get("natural") in NATURAL:
            return "land"
    if tags.get("natural") == "coastline":
        return "coast"
    if tags.get("railway") in RAILS and tags.get("railway") != "platform":
        return "rail"
    if tags.get("highway") in ROADS:
        return "road"
    if tags.get("waterway") in {"river", "stream", "canal", "ditch", "drain"}:
        return "water"
    return None


def extent(lat, lon):
    dy = PADDING_METRES / 110900
    dx = PADDING_METRES / (111320 * math.cos(math.radians(lat)))
    return (lon - dx, lat - dy, lon + dx, lat + dy)


def points(nodes):
    return [(round(n.lon, 7), round(n.lat, 7)) for n in nodes if n.location.valid()]


def rounded(value):
    if isinstance(value, float):
        return round(value, 7)
    if isinstance(value, (list, tuple)):
        return [rounded(v) for v in value]
    return value


class Packs(osmium.SimpleHandler):
    def __init__(self, areas):
        super().__init__()
        self.bounds = {key: extent(*point) for key, point in areas.items()}
        self.masks = {key: box(*bounds) for key, bounds in self.bounds.items()}
        self.features = {key: [] for key in areas}

    def targets(self, coords):
        if not coords:
            return []
        left, bottom = map(min, zip(*coords))
        right, top = map(max, zip(*coords))
        return [key for key, (west, south, east, north) in self.bounds.items()
                if left <= east and right >= west and bottom <= north and top >= south]

    def emit(self, kind, tags, geometry, targets, key, polygon):
        if not geometry.is_valid:
            geometry = shapely.make_valid(geometry)
        for target in targets:
            clipped = geometry.intersection(self.masks[target])
            pieces = list(shapely.get_parts(clipped)) if clipped.geom_type.startswith("Multi") or clipped.geom_type == "GeometryCollection" else [clipped]
            expected = "Polygon" if polygon else "LineString"
            properties = {"kind": kind, **{tag: str(tags[tag])[:90] for tag in TAGS if tag in tags}}
            for part, piece in enumerate(pieces):
                if not piece.is_empty and piece.geom_type == expected:
                    shape = mapping(piece)
                    self.features[target].append({"type": "Feature", "id": f"{key}/{part}",
                                                  "properties": properties, "geometry": {
                                                      "type": shape["type"], "coordinates": rounded(shape["coordinates"]),
                                                  }})

    def way(self, way):
        # Polygon ways are emitted by the area handler, together with multipolygon relations.
        if way.is_closed() and feature_kind(way.tags, True) in {"building", "land", "platform", "parking"}:
            return
        if way.is_closed() and any(way.tags.get(k) for k in ("natural", "landuse", "water")) and feature_kind(way.tags, True) == "water":
            return
        kind = feature_kind(way.tags, False)
        if not kind:
            return
        coords = points(way.nodes)
        targets = self.targets(coords)
        if targets and len(coords) >= 2:
            self.emit(kind, way.tags, LineString(coords), targets, f"w{way.id}", False)

    def area(self, area):
        kind = feature_kind(area.tags, True)
        if kind not in {"building", "water", "land", "parking", "platform"}:
            return
        source = "w" if area.from_way() else "r"
        for number, ring in enumerate(area.outer_rings()):
            coords = points(ring)
            targets = self.targets(coords)
            if targets and len(coords) >= 4:
                holes = [coords for entry in area.inner_rings(ring) if len(coords := points(entry)) >= 4]
                self.emit(kind, area.tags, Polygon(coords, holes), targets, f"{source}{area.orig_id()}-{number}", True)


def write_packs(handler, directory, source):
    directory.mkdir(parents=True, exist_ok=True)
    manifest = {"version": 1, "source": source, "regions": []}
    for key, features in handler.features.items():
        features.sort(key=lambda f: f["id"])
        counts = {}
        for feature in features:
            kind = feature["properties"]["kind"]
            counts[kind] = counts.get(kind, 0) + 1
        payload = json.dumps({"type": "FeatureCollection", "features": features}, ensure_ascii=False, separators=(",", ":")).encode()
        packed = gzip.compress(payload, compresslevel=9, mtime=0)
        (directory / f"{key}.geojson.gz").write_bytes(packed)
        manifest["regions"].append({"id": key, "bounds": handler.bounds[key], "center": AREAS[key],
                                    "file": f"{key}.geojson.gz", "bytes": len(packed), "counts": counts,
                                    "sha256": hashlib.sha256(packed).hexdigest(), "rawBytes": len(payload),
                                    "rawSha256": hashlib.sha256(payload).hexdigest()})
        print(key, counts, len(packed), flush=True)
    (directory / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pbf", type=Path)
    parser.add_argument("directory", type=Path)
    args = parser.parse_args()
    with osmium.io.Reader(str(args.pbf)) as reader:
        timestamp = reader.header().get("osmosis_replication_timestamp")
    handler = Packs(AREAS)
    handler.apply_file(str(args.pbf), locations=True, idx="flex_mem")
    write_packs(handler, args.directory, {
        "name": "OpenStreetMap contributors",
        "license": "ODbL-1.0",
        "copyright": "https://www.openstreetmap.org/copyright",
        "distribution": "https://download.geofabrik.de/asia/japan/kanto.html",
        "updated": timestamp,
        "edits": "Selected tags and clipped geometry for five 5 km areas.",
    })


if __name__ == "__main__":
    main()
