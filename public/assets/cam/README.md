# Security Cam

The office-floor Security Cam in #tests: one real day of the company, replayed desk by desk. Names, companies and text are pseudonymised.

**These files are the original.** Edit them here. Nothing syncs into this folder any more: the copy in `_gallery/` is no longer the source, and `tools/sync-cam.py` is gone.

| File | What it is | How it changes |
|---|---|---|
| `floor.js` | the component (`window.CamFloor`) | edit here |
| `floor.css` | its styles, scoped under `.cam-floor` | edit here |
| `cam.js` | the day's records (`window.CAM`) | **generated**: regenerate on the devbox, never hand-edit |
| `meetings.js` | the day's meetings (`window.FLOOR_MEETINGS`) | **generated**: regenerate on the devbox, never hand-edit |

## Generated data
- `cam.js` comes from `cam.py` on the devbox: `~/scratch-py9-landing/viz-cam/cam.py`.
- `meetings.js` comes from `meetings.py`. Copies of `meetings.py`, `meetings.r4.py` and `cal_audit.py` are in `~/knowledge-base/temp/12-14-26/site-universe/floor-build/`.
- Both are run on the devbox, where writes are allowed only in `~/scratch-py9-landing/viz-cam*/`, and copied back with scp. Their checks fail closed on any name, address or URL that is not in the fake set.
- More detail: `~/knowledge-base/temp/12-14-26/site/reports/cam-context.md`.

## How it is mounted
- `index.html` loads `floor.css`, then `assets/py9/app-icons.js`, `cam.js`, `meetings.js` and `floor.js`.
- The app logos come from the shared `assets/py9/app-icons.js` (`PY9C.ICONS`). The Cam has no copy of its own.
- `assets/js/site.js` section 7 calls `CamFloor.mount(el, { autoplay: false, rush: 9.5 * 3600 })`. It plays while the Cam is on screen and resets to 7:00 AM once it is off screen.
- floor.js's header lists every option.
- After editing a file here, bump the `?v=` tag in `index.html`.
