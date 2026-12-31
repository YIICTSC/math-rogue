#!/usr/bin/env python3
"""Conservative pre-upload size gate; Play computes the actual compressed split size."""
from pathlib import Path
from collections import defaultdict
import sys
import zipfile

LIMIT = 3_900_000_000
PACK_LIMIT = 1_450_000_000
BASE_LIMIT = 450_000_000
PACKS = {f"bundled_media_{i}" for i in range(1, 4)}

def validate(file: Path) -> None:
    if file.stat().st_size > LIMIT:
        raise SystemExit(f"AAB file exceeds conservative limit: {file.stat().st_size} > {LIMIT}")
    modules = defaultdict(int)
    with zipfile.ZipFile(file) as bundle:
        names = set()
        for entry in bundle.infolist():
            if entry.filename in names:
                raise SystemExit(f"Duplicate Android archive entry: {entry.filename}")
            names.add(entry.filename)
            if entry.is_dir():
                continue
            module = entry.filename.split("/",1)[0]
            # BUNDLE-METADATA and signatures are also included in the total cap.
            modules[module] += entry.file_size
        for module in PACKS | {"base"}:
            if f"{module}/manifest/AndroidManifest.xml" not in names or modules[module] <= 0:
                raise SystemExit(f"Missing bundled module: {module}")
        for module, count in sorted(modules.items()):
            print(f"Android AAB uncompressed {module}: {count} bytes")
            if module in PACKS and count > PACK_LIMIT:
                raise SystemExit(f"Android asset pack exceeds conservative limit: {module}: {count}")
        if modules["base"] > BASE_LIMIT:
            raise SystemExit(f"Android base exceeds conservative limit: {modules['base']}")
        total = sum(modules.values())
        if total > LIMIT:
            raise SystemExit(f"Android uncompressed AAB exceeds conservative limit: {total} > {LIMIT}")
    print(f"Android AAB: {file.stat().st_size} bytes compressed archive; {total} uncompressed bytes. Safe limit {LIMIT}.")

if __name__ == "__main__":
    validate(Path(sys.argv[1]))
