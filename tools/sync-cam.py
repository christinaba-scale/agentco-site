#!/usr/bin/env python3
"""Copy the Security Cam (office floor) from the internal gallery into assets/cam/.

The camviz team owns the component in _gallery/viz/cam-floor/; this page only embeds it
(in an iframe, in #tests). Run this after they ship a change, then check the page.
Every file is copied byte for byte except index.html, whose script paths are pointed at
the copies and whose own headline is dropped (the section above it has one).
"""
import re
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
    "vendor/d3.v7.9.0.min.js": "d3.v7.9.0.min.js",
}
PATHS = {
    "../../vendor/d3.v7.9.0.min.js": "d3.v7.9.0.min.js",
    "../../landing/components/app-icons.js": "app-icons.js",
    "../cam/cam.js": "cam.js",
}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for src, dst in FILES.items():
        shutil.copyfile(SRC / src, OUT / dst)

    html = (SRC / "viz/cam-floor/index.html").read_text()
    for old, new in PATHS.items():
        if f'src="{old}"' not in html:
            sys.exit(f"sync-cam: {old} is no longer in cam-floor/index.html; update PATHS")
        html = html.replace(f'src="{old}"', f'src="{new}"')
    html, n = re.subn(r'\s*<header class="fl-head">.*?</header>', "", html, count=1, flags=re.S)
    if not n:
        sys.exit("sync-cam: no <header class=\"fl-head\"> in cam-floor/index.html; update the strip")
    stamp = "<!-- Copied from _gallery/viz/cam-floor/ by tools/sync-cam.py. Don't edit: re-run the script. -->\n"
    (OUT / "index.html").write_text(html.replace("<html", stamp + "<html", 1))

    total = sum(p.stat().st_size for p in OUT.iterdir())
    print(f"sync-cam: {len(FILES) + 1} files into {OUT.relative_to(ROOT)} ({total / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
