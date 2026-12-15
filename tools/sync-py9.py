#!/usr/bin/env python3
"""Copy the PY9 landing components from ~/knowledge-base/py9/landing/ into assets/py9/.

The site-iteration agent owns them; the benchmark page mounts them in its own sections (assets/js/viz-*.js)
with its own styles (assets/css/viz*.css). Run this after they ship a change, then check the page.
Every file is copied byte for byte; anything else in assets/py9/ is removed. Never edit the copies.
"""
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1]).expanduser() if len(sys.argv) > 1 else Path.home() / "knowledge-base" / "py9" / "landing"
OUT = ROOT / "assets" / "py9"

# Load order on the page: data, core, app-icons, then components. records needs task; stories needs records
# and task; terrain needs ridgeline (drawRidgeline). The timeline needs only core, so drawer stays out.
FILES = {
    "data.js": "data.js",
    "featured.js": "featured.js",
    "components/core.js": "core.js",
    "components/app-icons.js": "app-icons.js",
    "components/timeline.js": "timeline.js",
    "components/records.js": "records.js",
    "components/task.js": "task.js",
    "components/stories.js": "stories.js",
    "components/ridgeline.js": "ridgeline.js",
    "components/terrain.js": "terrain.js",
}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for src, dst in FILES.items():
        shutil.copyfile(SRC / src, OUT / dst)

    for stale in OUT.iterdir():
        if stale.name not in FILES.values():
            stale.unlink()

    total = sum(p.stat().st_size for p in OUT.iterdir())
    print(f"sync-py9: {len(FILES)} files into {OUT.relative_to(ROOT)} ({total / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
