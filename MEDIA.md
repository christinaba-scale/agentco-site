# Media slots: where each image and animation goes

Each slot shows a hatched box with its file name until the file exists. Save the file under that exact name in the folder shown and it appears. You don't need to edit any code.

Since 2026-12-21 the site's files are in `public/`: every folder named here (`assets/img/`, `assets/video/`, ...) is inside `public/`.

## The slots

| Slot | Section | File(s) | Size and length | Make it with |
|---|---|---|---|---|
| Share card | Link previews in Slack, X, LinkedIn (not on the page) | `assets/img/share-card.jpg` (in, 2026-12-22) | 1200×630 JPG, 151 KB | The hero wall's film tiles, darkened, with the Scale Labs logo, the hero headline and the benchmark name, after scale.com/rlenvironments' card |
| Hero photo | Hero, full screen, under a 40% black layer. Shown with reduced motion, or if the load-in video can't play. | `assets/img/hero.jpg` (**in place**) | 2560×1706 JPG, 1.1 MB | Exported from the Figma frame and scaled down from 4096 px. Swap the file to change the photo. |
| Hero load-in video | Hero, full screen, over the photo and under the same 40% black layer. Plays once on load (fades up from black to the atrium, brightens to the photo at 3.05–3.65 s, then slowly pushes in) and holds its last frame. The hero's title and lines fade in as it brightens. | `assets/video/hero-intro.mp4` (**in place**) | 16:9, 1920×1080, 10 s, 24 fps, H.264 High at 7 Mbps, 8.9 MB, no sound track | Christina's `ent_atlas_video.mp4` (1280×720, 2026-12-14): sound track removed, upscaled to 1920×1080 (Lanczos) and sharpened (unsharp mask, radius 1.6, intensity 1.1), colour tags kept as the source's. About 50% more edge detail than the source, same brightness. Upscaling can't add real detail: a 1920×1080 or larger master would be crisper still and could replace it as is. No poster: its ground is `#0D1415`, its first frame's colour. If the video is swapped, re-time `TEXT_AT` in `site.js` section 6. |
| Enterprise video | The pinned panel under the hero. It sits in a box, then grows to fill the screen as you scroll. | `assets/video/enterprise.mp4` and `enterprise-poster.jpg` (**in place**) | In place: 16:9, 1280×720, 10 s, H.264, 6.5 MB, with an audio track the page mutes. Target: 1920×1080, no audio, under about 8 MB. | The clip called "enterprise 1" in the Figma frame, supplied by Christina on 2026-12-13. The poster is its first frame. To add a WebM, put a second `<source>` above the MP4. |
| Security Cam | "Real work is messy." (#tests), at the content column's width. Replaces the planned "What it tests" diagram. | `assets/cam/` (**in place**, 4 files plus README, about 436 KB) | Mounted with `CamFloor.mount`; fits its column | The office-floor Security Cam. `assets/cam/` is the original since 2026-12-16 (Corey): edit it in place; nothing syncs into it. `cam.js` and `meetings.js` are generated on the devbox (see `assets/cam/README.md`). |
| Universe still | Full-width band between "What it tests" and the universe numbers; clicks through to the viewer | `assets/img/universe-still.webp` | 1280:625 (about 2:1), 2560×1250 | Screenshot of `universe/index.html#world`, or swap for a short loop |
| Figure 1–3 | Method | `assets/img/fig-1.svg`, `fig-2.svg`, `fig-3.svg` | 16:9 | Figma, or code (SVG/canvas) |
| Finding 1–3 loops (optional) | Findings | `assets/video/finding-1.webm` + `.mp4` + `finding-1-poster.jpg` (and 2, 3) | 4:3, 6 s or less, 2 MB or less, no audio | Film cutdowns |
| Scale logo | Hero ("Real enterprise RL from") and footer | `assets/brand/scale-logo-white.svg` (**in place**) | 77×15 viewBox | Exported from the Figma frame. The footer shows the same file in black through a CSS mask. Replace with the brand team's official file before launch. |
| Scale Labs logo | Top bar, both pages | `assets/brand/scale-labs-logo-white-mono.svg` and `scale-labs-mark-white.svg` (**in place**, official) | SVG, 823.5 × 115 (logo) and 97.2 × 97 (mark); logo shown at 140 × 19.5, mark at 27 × 27 on narrow screens | From Christina's brand kit (`~/Downloads/scale-labs-brand-kit/logo/`, 2026-12-15), the one-colour white files. Drawn through a CSS mask in the bar's ink (white over the dark sections, slate over the light ones). `scale-mark.png`, the Figma mark it replaced, is no longer used. |
| Favicon | Browser tab, on all three pages | `public/assets/brand/favicon/` (`favicon.ico`, `favicon.svg`, two PNGs, `apple-touch-icon.png`) | In place since 2026-12-21: the Scale Labs brand kit's set, unedited | Brand team |
| Fonts | Everywhere | None yet: Inter loads from Google Fonts (the only font since 2026-12-15) | Regular, italic and semibold | Before launch, download Inter (open licence), save the `.woff2` files in `assets/fonts/`, and swap the Google Fonts link in `index.html` for `@font-face` rules in `scale.css`. |

The example task (#task) has no image slot on purpose. Build it as HTML record cards so the text stays sharp, searchable and easy to redact.

## File formats

- **Photos and stills:** WebP or JPG at twice the size they display (a 1280 px wide slot needs a 2560 px image). JPG for poster frames.
- **Diagrams, charts, logos:** SVG. In Figma, outline text or embed the font before exporting.
- **Loops:** MP4 (H.264) plus WebM (VP9), with the audio track removed. Use the loop's first frame as the poster, so the switch from poster to video doesn't jump. Ask Claude to encode them if you have the clips.
- **Lottie** (optional, for vector motion from After Effects): add `@lottiefiles/dotlottie-web` and replace an `<img>` with a `<canvas>`. Only worth it if a motion designer already works in After Effects. Otherwise CSS covers it.

## Motion rules

The first four come from the Figma frame and the HTML prototype. The rest come from the project's brand and film notes, which are an AI reading of the guidelines, not Brand sign-off.

- **Pinned video panel:** at rest the video nearly fills the panel, at 70% opacity and 80% brightness, its edges fading into the slate. Scroll drives the rest. The first sentence stays lit. From the moment the panel pins, the video grows from its box to the full screen while the second sentence lights up letter by letter; the two start and finish together. It trails the scroll by about a quarter of a second.
- To fade something up as it scrolls into view, add `class="reveal"`.
- Timings are judgment calls: `--dur: 300ms` in `scale.css`, and the scroll timeline at the top of section 4 in `site.js`.
- Reduced motion is handled already: the panel becomes one still screen with every letter lit, fades are off, and loops show their poster frame.
- No count-up numbers, no coloured winning row, no animated letter-spacing or weight, no wordmark drawing itself on.
- No glowing data streams, particles, node graphs, holograms, neural-net imagery, generic tech stock or 3D device mockups.
- Footage: real people mid-action, natural light, no heavy grading.

## Adding a new slot

Copy this block and change the file name, aspect ratio and label:

```html
<figure class="slot reveal" style="aspect-ratio: 16/9">
  <img src="assets/img/NEW-FILE.webp" alt="[What it shows]" loading="lazy" onerror="slotEmpty(this)">
  <figcaption class="slot-l"><b>Slot name</b><span>assets/img/NEW-FILE.webp</span><span>16:9 · 2560×1440</span></figcaption>
</figure>
```

For a video, copy a Finding loop's block. Put `onerror="slotEmpty(this)"` on the **last** `<source>` only, so a missing WebM still falls back to the MP4.
