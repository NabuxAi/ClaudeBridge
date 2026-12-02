#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
python3 - "$ROOT" <<'BUILD'
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import sys
root=Path(sys.argv[1])
out=root/'dist/wp-claude-bridge/wp-claude-bridge.php'
out.parent.mkdir(parents=True,exist_ok=True)
out.write_bytes((root/'wp-agentra.php').read_bytes())
with ZipFile(root/'dist/wp-claude-bridge.zip','w',ZIP_DEFLATED) as archive:
    archive.write(out,'wp-claude-bridge/wp-claude-bridge.php')
BUILD
php -l "$ROOT/dist/wp-claude-bridge/wp-claude-bridge.php"
