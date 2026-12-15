#!/usr/bin/env python3
"""Copy the Security Cam (office floor) from the internal gallery into assets/cam/.

The camviz team owns the component in _gallery/viz/cam-floor/; this page mounts it in #tests
with CamFloor.mount (site.js section 7). Run this after they ship a change, then check the page.
Every file is copied byte for byte; anything else in assets/cam/ is removed.
"""
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GALLERY = Path.home() / "agentco-site" / "_gallery"
SRC = Path(sys.argv[1]).expanduser() if len(sys.argv) > 1 else GALLERY
OUT = ROOT / "assets" / "cam"

FILES = {
    "viz/cam-floor/floor.css": "floor.css",
    "viz/cam-floor/floor.js": "floor.js",
    "viz/cam-floor/meetings.js": "meetings.js",
    "viz/cam/cam.js": "cam.js",
    "landing/components/app-icons.js": "app-icons.js",
}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for src, dst in FILES.items():
        shutil.copyfile(SRC / src, OUT / dst)

    for stale in OUT.iterdir():
        if stale.name not in FILES.values():
            stale.unlink()

    total = sum(p.stat().st_size for p in OUT.iterdir())
    print(f"sync-cam: {len(FILES)} files into {OUT.relative_to(ROOT)} ({total / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
