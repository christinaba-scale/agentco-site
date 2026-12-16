# Benchmark launch microsite + PY9 universe viewer

Launch microsite for Scale's Enterprise Atlas commercial benchmark (the page now reads "Enterprise Atlas / Agentic Co.", as Figma does; the name is still open). The benchmark page (`index.html`) leads with the claim and results; the PY9 universe viewer (`universe/`) is the "explore the universe" page it links to. Owner: Christina.

Static site, no build step: plain HTML, CSS and vanilla JS. Preview by opening `index.html`, or run `python3 -m http.server 8000` here and open http://localhost:8000.

## Design source (redesigned 2026-12-13)

Christina redesigned the page on 2026-12-13. Two sources, in this order:

1. **The Figma frame "Desktop"** (file `Z8NmkZyeA615COq6UnBkTN`, node `1:88`, 1280 px wide) is the visual target: colours, fonts, sizes, spacing, copy. The page should match it. Re-read it with the Figma connector before changing layout.
2. **The HTML prototype** `~/Downloads/ent-atlas-homepage-1.html` supplies the scroll behaviour of the pinned video panel only (letters lighting up, the video growing to full screen). Its look (navy, Inter, Playfair, the HUD, the bar links, the date line) was dropped where Figma differs.

On 2026-12-13 the frame had designed the top bar, hero, video panel and welcome section. Christina redrew the video panel late on 2026-12-13 and the top bar, the hero's name and the welcome section on 2026-12-14; the page follows all of them. Everything below (results to footer) was still the template's filler (law-firm text, library photos), so those sections hold this project's content in Figma's patterns. **When Figma gets real designs for them, rebuild them to match.**

The design before this one is in `_archive/old-design/` (page, styles, script, the "wild" variant, and the old CLAUDE.md and MEDIA.md). Delete that folder before hand-off.

## Layout

```
index.html                 benchmark page: every section, slot and placeholder in place
universe/index.html        the viewer (copied from the original; see "Viewer" below). New fonts and top bar; the original viewer's colours.
universe/*.js              the viewer's data and scripts, extracted 2026-12-14 from ~/Downloads/py9-universe-landing.html
assets/css/scale.css       tokens, type, buttons, top bar, slots, reveal
assets/css/site.css        benchmark-page layout: hero, pinned panel, sections, footer
assets/js/site.js          leaderboard render, reveal on scroll, reduced motion, pinned video panel
assets/data/leaderboard.js leaderboard data; empty on purpose
assets/data/task-runs.js   the two example tasks and their runs for #task (window.PY9_TASKRUNS); generated, never edit by hand
tools/build-task-runs.py   builds task-runs.js from the raw task exports: python3 tools/build-task-runs.py ~/knowledge-base/temp/12-15-26/task-section/raw
assets/{fonts,brand,img,video}/  media; MEDIA.md lists every file and spec
assets/cam/                the Security Cam (office floor): a copy of the camviz team's files from _gallery/; never edit, re-copy with tools/sync-cam.py
tools/sync-cam.py          copies the Cam from the gallery into assets/cam/
assets/py9/                the PY9 landing components (data, core, icons, timeline, records, task, stories), copied by tools/sync-py9.py; never edit, re-sync. The page loads data, core, app-icons and timeline only: records, task, stories and featured.js (copied without its tasks' model results) are still synced but unused since #task moved to v3
assets/{css,js}/viz-timeline.*  the page's mount and styles for #universe; assets/css/viz.css maps the components onto the page's tokens
assets/{css,js}/viz-task-v3.*   the example task (#task), self-contained: reads task-runs.js, uses only the shared app icons. Rename to viz-task.* at hand-off, once lab/ is gone
MEDIA.md                   where each image and animation goes
_archive/old-design/       the design before 2026-12-13, including the viewer as it was; delete before hand-off
lab/                       dev harnesses for #task: task-v3.html (the shipped section on its own), task-v2.html (the colourful storybook it came from), task.html (the earlier "layout B") and task-runs-stub.js. Delete before hand-off, with assets/{css,js}/viz-task-v2.* and viz-task.{css,js}, which only they load
_share/                    a one-file preview for the team (top bar, hero, pinned panel, welcome, plus the universe viewer) and the script that builds it; delete before hand-off
```

`index.html` loads its CSS and JS with a version tag (`?v=20261216-3`). After changing any of those files, bump the tag on every link that carries it (all of them, Cam and viz files included), or browsers keep showing the old copy (the local server sends no cache headers).

Page order: top bar, hero, pinned video panel (`#pin`), welcome (`#welcome`), leaderboard (`#results`), interaction space (`#tests`, "Real work is messy.": the Security Cam, the headline numbers, the three points), universe band, timeslices (`#universe`, "A company, frozen in time."; its numbers moved up to `#tests` on 2026-12-15), example task (`#task`), method (`#method`), findings (`#findings`), footer. After the welcome section (light blue-grey `#F1F5F9`), sections alternate slate and cream; `.panel.cream` flips the ink colour through `--fg`. The top bar is fixed, on a white fade; its ink is slate over the light sections and white over the hero, the video panel and the slate panels (`site.js` section 5).

## Status

- **Benchmark page:** rebuilt to the Figma frame; top bar, hero and welcome section re-read and rebuilt 2026-12-14. Checked at 1280 px and 375 px and with reduced motion. Copy from Figma is in; everything else is placeholder or draft.
- **Pinned video panel:** the clip is in (`assets/video/enterprise.mp4`, with its first frame as `enterprise-poster.jpg`). Rebuilt on 2026-12-13 to Figma's redrawn "Offering section" (node `1:97`, 1280 × 811): at rest the video nearly fills the panel with feathered edges, the headline lies on it, and the source line sits in its bottom-right corner. The video is at 70% opacity and 80% brightness (Christina's request, not in Figma). The first sentence is always lit; only the second, "They’re tested in fake ones.", lights up, in step with the video growing to full screen. The darkening shade the full-screen video used to get is gone. Figma's "Edge feather" layer only covers the top and left edges, because its gradient was drawn for a larger box; the page feathers all four. Checked at 1280 px and 375 px and with reduced motion.
- **Interaction space (#tests):** "Real work is messy.", one slate section: eyebrow, headline, subtext; the stats, one ruled row (records as the wide hero cell, computed from `window.PY9` in `assets/py9/data.js`; then tasks and tools, still bracketed). People, apps and months were dropped on 2026-12-15 (Corey) because the timeslices timeline in #universe shows each in full; keep a figure here only if it is the headline or this is its biggest reference on the page; the 1036 px Cam, which plays only while on screen and resets to 7:00 AM once off it; then the three points and the "frozen at" line with its button. The scroll-pin zoom was removed. Since 2026-12-15 (the Cooperation Bench taste guide, `~/knowledge-base/taste/cooperation-bench-guide.md`): the headline's last clause is greyed (`.h2 .tail`); the record count carries unit squares (`.cz-units`, `site.js` section 8: 100 squares of 1%, filled for the share attributed to a person); a `draft` caption sits under the Cam.
- **Universe band:** the placeholder slot for `assets/img/universe-still.webp`, linking to the viewer. A live ridgeline was tried on 2026-12-15 and taken off the page (Corey); the ridgeline stays in the viewer, and the attempt is in git history (`assets/js/viz-band.js`, commit 4d779a2).
- **Timeslices (#universe, 2026-12-15):** the landing timeline, hover only (no person file or conversation panels), themed slate on cream through `opts.theme`. Since 2026-12-16 (Corey): the story (chapter text and its "Since S…" card) sits above the readout; the readout and the filter rows form one block (`.tlv-head`) that sticks under the top bar until the component scrolls past (293 px tall at 1280, 203 px at 375, where the apps row scrolls sideways and the readout is compact). The slice row is a joined pill (32 px, 14 px type) with "Slice" on its own line; under it the apps are a row of logos only, a plain legend with a small name tooltip on hover and focus (2026-12-16, Corey). Only the S1–S5 buttons (and the S marks on the rail) change what the timeline shows: app filtering, the Total / By app / Share chart views, hover dimming, the chart crosshair, hover-to-switch-slice and era click-to-dim are all removed. Hover still shows the people-row tooltips. S5's Shutdown and Rebuild are one card ("Shutdown, then rebuild."). The story reorder and the S5 merge happen in `viz-timeline.js`, not in the synced component. About 2,100 px tall at 1280 with the people list open.
- **Example task (#task, v3, 2026-12-15, approved by Corey):** "Two tasks, start to finish." Two QC'd tasks (one single-turn on S1 2021, one multi-turn on S2 2022), each told in five chapters on one stage, one chapter at a time: Prompt (the exact prompt, typed out), References (the context records in a plain grid, oldest first, each with its date), Trajectory (the run's steps on a track, with play and a slider), Output (what the run wrote, with the lines the grader quoted marked) and Rubric (one tile per rubric check, the grader's reason for each). Data: `tools/build-task-runs.py` → `assets/data/task-runs.js`; rendered by `assets/js/viz-task-v3.js`. Each task has two runs, labelled Run A and Run B: no model names, harness names, scores or rubric weights are in the data file or on the page, and the runs come from an earlier version of each task (the page says so). Met and missed differ by shape and word as well as colour. About 1,500 px tall at 1280. Two plain `[todo]` lines under it: the sample records need data/legal clearance, and the questions, tags and summaries are draft copy. The storylines mount it replaced (`viz-stories.*`) is deleted; it is in git history. Checked at 1280 px, 375 px and 320 px and with reduced motion. Since 2026-12-15 the task switcher is two cards (type and slice, title, the question; the per-run rubric strips and their key were removed on 2026-12-16, Corey), and the section has deep links: `index.html#task/<task>/<chapter>` (a task id or the start of one, then `prompt`, `references`, `trajectory`, `output` or `rubric` (the old `ask`, `catch`, `hunt`, `verdict` still work), e.g. `#task/betty/trajectory`) opens that task and chapter, and moving through the section rewrites the address with `history.replaceState`. Plain `#task` still just scrolls. Corners are rounded (cards 12 px, records and tiles 6 px) through `--r` and `--r-sm` in `viz-task-v3.css`, as a trial against the page's square-corner rule (Corey, 2026-12-15); set both to 0 to go square. Missed marks stay square, since square means missed. Once the reader hovers over or clicks the section, ← and → page through the chapters from anywhere on the page (past the last chapter into the next task), until they click outside it or scroll it away; a small ← → hint shows by the chapter count while it listens. Calmed on 2026-12-15 (Corey: no "Christmas lights"): the string and pins over the record cards, the pulsing ring on the track's cursor, the typing dots and the staggered pop-ins are gone; groups fade in together. Track marks are a hollow circle (looked around, sized by how much), a filled teal circle (found a record) and a filled square (wrote something); no diamonds. Every chapter change is a short card change (Corey, 2026-12-15: nothing should fling across the screen): a copy of the old chapter eases about 34 px aside and fades out, then the new one comes in 56 px from the other side and settles, the two never on screen together; it happens inside a window (`.t3-win`) whose sides fade into the slate while it runs, and the stage eases to the new chapter's height (`--travel`, `--slide`, `--glide`, `--bleed`; off with reduced motion and `?still`). Two earlier tries were dropped: a spring that crossed the two chapters over each other, and a full-width strip that flew the old chapter off the screen. A touch swipe or a sideways trackpad swipe on the stage also pages, one chapter per gesture (the wheel burst locks until it has been quiet 200 ms); mostly-vertical gestures, the slider, sideways scrollers and selected text are left alone. Met and missed marks (Corey, 2026-12-15, "cleaner, more white"): met is a thin tick in the text colour (cream on slate, slate on paper), missed a small terracotta square, the same two marks in the Rubric chapter, its summary and detail card and the legend; no rings, boxes or crosses. A rubric check is a bare column (number, then a mark per run) with no border until hovered or open. Tool-call counts (Corey, 2026-12-15): each step in `task-runs.js` carries `calls`, the number of raw app tool calls the builder folded into it (shell, tool-search and clock calls are left out, as they are from the steps); the Trajectory step card shows it as a badge ("325 tool calls") and a step with more than one carries the number under its mark on the track.
- **`?still` (2026-12-15):** `index.html?still` shows every animation in its finished state, for screenshots: reveals shown, the pinned panel and hero as with reduced motion, the Cam at the end of its day, and in #task no typing or entrances and the hunt on its last step. The head script adds `still` to `<html>`; `scale.css`, `site.js` and `viz-task-v3.js` read it. It combines with a deep link (`index.html?still#task/ms/trajectory`).
- **Security Cam:** the office-floor Cam (one real day of the company, replayed) sits in #tests, mounted with the camviz team's `CamFloor.mount(el, opts)` (`site.js` section 7; options in `~/knowledge-base/temp/12-14-26/site-universe/reports/cam-floor-7.md`). Five files, 454 KB (383 KB of it cam.js), no d3. The page loads the shared `assets/py9/app-icons.js` instead of the Cam's identical copy. It replaced the planned "what it tests" diagram. It shows the full pseudonymised data, message text and meeting titles included (Corey, 2026-12-15). Checked at 1280 px and 375 px and with reduced motion.
- **Leaderboard:** renders from `leaderboard.js`. With no rows it shows "Results publish at launch." It handles several metrics (adds tabs) and intervals (a thin line under each bar).
- **Viewer:** copied from the original viewer. Its font and logo paths point to `../assets/` and its nav has a "← Benchmark" link (checked, it works). Its scripts (`data.js`, `ridgeline.js`, `trail.js`, `app.js`) came on 2026-12-14 from Christina's self-contained copy, `~/Downloads/py9-universe-landing.html`, whose page body is identical to the original viewer's; the four inline scripts were split out unchanged. It renders (667,028 records, the ridgeline, the network) with no console errors. On 2026-12-13 its styles were moved to the new design: IBM Plex Sans and Geist (Inter since 2026-12-15, as on the benchmark page, including the two chart-label fonts in `app.js` and `ridgeline.js`, which were the original's Aeonik Mono; re-apply that if the scripts are split out again), one weight, no caps labels, square corners except pills, the same footer logo as the benchmark page; on 2026-12-14 its top bar became the benchmark page's (the 64 px white fade, the 27 px mark, Geist 18 text links: ← Benchmark, its eight section links, the "Now" date). **Colours:** Christina asked on 2026-12-14 to keep the original viewer's palette for now, so the viewer has every colour the original had (grey `#F3F3F3` ground, white panels, black ink, Evergreen `#193A29` World band and buttons, navy `#273252` Scenarios band, the chart colours in its scripts), including in the parts restyled since. The top bar's ink is black. Its fonts copy `scale.css` rather than linking it, because the class names (`.wrap`, `.btn`, `.chip`, `.h2`) collide. Copy and markup are unchanged. On 2026-12-14 three phone overflows were fixed in its CSS (the timeline's cut label pins right under 640 px, the "Calendar, Notion, Contacts" heading wraps, the "Show all" buttons wrap under 640 px, and the timeline axis clips the end labels `app.js` hides); it now fits 320, 375 and 700 px with every timeline cut. The Network legend's two swatches (`#E27553`, `#65C2B9`) must change together with `app.js` if the palette ever changes.
- **Hero load-in video:** Christina's `ent_atlas_video.mp4` (2026-12-14) is `assets/video/hero-intro.mp4`: sound track removed, upscaled from 1280×720 to 1920×1080 and sharpened (Christina asked for it crisper; a higher-resolution master would be better still). It plays once over the hero photo on every load, under the same 40% black, and holds its last frame. The title, lines and top bar stay hidden until the video brightens to the photo (3.05 s), then fade in over 0.6 s, as the photo does (the bar since 2026-12-14, Christina's request; it shows at once if the reader scrolls first or the page opens part-way down). With reduced motion, a load error or autoplay refused, the Figma photo and the text show at once; if the video hasn't started within 4 s, the text shows anyway (`site.js` section 6). Checked at 1280 px and 375 px, with reduced motion and with the file missing.
- **Media:** the hero photo, the Scale logo and the Scale mark came from the Figma frame; the enterprise clip and the hero load-in video came from Christina. Every other slot shows its labelled placeholder.
- **Top bar links:** Leaderboard goes to `#results`, Results to `#findings` and Tasks to `#task` (a best guess: Figma only names them). Blog and Paper point to `#` and are hidden in the phone bar (they're in the footer). A sixth link, Universe, goes to `universe/index.html` (Christina, 2026-12-14; not in Figma).
- **Scale logos:** every Scale mark and wordmark on both pages (top bars, the hero's "Real enterprise RL from", footers) links to https://labs.scale.com/ (Christina, 2026-12-14). The marks no longer go back to the top.
- **Team preview:** `_share/enterprise-atlas-preview.html` (2026-12-14, 22.6 MB) is the top bar and the first three sections in one file, with the CSS, script, images and both videos inside, so it opens from disk with no server; only the fonts load from Google Fonts. The universe viewer is inside it too: the Universe link opens it full screen over the page (`#universe`, in an iframe), and its "← Benchmark" link or the browser's Back button closes it. The other top-bar section links are inert. The viewer's backstory copy still needs the data/legal review (hard rule 3), so the preview is for the internal team only. Rebuild it after any change with `python3 _share/build-preview.py`.
- **Honesty lines (2026-12-15, both `draft`):** the footer reads "Every person and company shown is simulated." and the Cam's caption "One real day of the company, replayed; names and companies are pseudonymised." The two disagree on "simulated" against "real, pseudonymised"; data/legal should pick the wording.
- **Dead links:** "Paper" and "Blog" (top bar and footer) point to `#`; "Contact" is `mailto:[contact]`. Figma's welcome section dropped the "Schedule a Consult" button, so the page did too.

## Hard rules

1. **Never invent results, scores, model names or counts.** Anything unconfirmed stays in [brackets] and/or carries `class="draft"`.
2. **The leaderboard stays empty until the results owner locks results.** No placeholder models, not even in a branch that might ship.
3. **No hint at the real company's identity.** The viewer's own copy (the startup's product, its April 2024 shutdown, the rebuild) needs a data/legal review before it goes public. Don't add identifying detail to the benchmark page.
4. **The example task uses cleared, de-identified records only.**
5. **No new dependencies or build tooling** unless the user asks. Keep it a folder anyone can host.

## Design rules (from the Figma frame)

- **Colours:** slate `#455666` and cream `#F7F4EB` carry the page, alternating by section. Hero text `#F2F2F2` on the photo under 40% black. On the video panel the headline is `#e2e8f0`; the second sentence starts at `#948d8d` and lights up to it. The panel's video plays at 70% opacity and 80% brightness on the slate. The welcome section (redrawn 2026-12-14) uses Tailwind slate 100 `#F1F5F9` for its ground and slate 500 `#64748B` for its headline. Footer text is black. No other colours. The universe viewer is exempt for now: it keeps the original viewer's palette (Christina, 2026-12-14).
- **Type:** Inter everywhere, on both pages (Christina, 2026-12-15): Regular and Italic, plus Semi Bold for the video panel's source line only. Figma set IBM Plex Sans Regular and Italic for the hero and section headlines and the italic lines (`--display`) and Geist Regular for body, buttons, top-bar links, the big video-panel headline and the welcome headline (`--body`); both tokens are Inter now, and each role keeps Figma's sizes and letter-spacing. The Security Cam sets its own IBM Plex Sans and Geist tokens in `assets/cam/floor.css`; `site.css` resets them to Inter on this page, without editing the Cam. Two canvas labels still name other fonts in synced files that are never edited here: the Cam's in `assets/cam/floor.js` (Geist) and the PY9 timeline's in `assets/py9/timeline.js` (Aeonik Mono); they fall back to system fonts until their owners change them. The citation block keeps a system monospace font (`--mono`). Sizes at 1280 px: hero 120 / "Agentic Co." 80, video and welcome headlines 76 (-6%), section headline 64, welcome body 20, body and top-bar links 18, small 14. Headlines scale down with the viewport (`clamp()` in the CSS).
- **Layout:** content column 976 px wide (152 px side margins at 1280). A section is headline, hairline rule, then a 206 px side column beside the content. Top bar: 64 px tall, on a white fade (Christina, 2026-12-14; Figma has no fill): white at 35% at the top (65% see-through; halved from 70% the same day), 27.5% at the bar's foot, clear 32 px below it, with a 14 px backdrop blur that fades the same way; no hairline. Solid white for people who ask for reduced transparency. The Scale mark 27 × 27, 40 px in, and the links (Leaderboard, Blog, Results, Paper, Tasks, Universe) on the right, 30 px apart, 35 px from the edge, all centred in the band, in slate, turning white over the hero, the video panel and the slate panels (slate again with reduced transparency, where the bar is solid white). Fixed over every panel. The welcome section: #F1F5F9 ground, headline in #64748B, two 472 px columns 32 px apart.
- **Buttons:** pills (radius 500 px), padding 18 / 24, slate on cream or cream on slate.
- **Corners:** square everywhere except buttons.
- **Charts** use tints or opacity of one or two colours. No coloured winning row, no wall of model logos, no gradients.
- **Headlines** are short and declarative, in sentence case with a full stop. In #tests and #task the last clause, the payoff, is greyed with `<span class="tail">` (`#e2e8f0` at 60% on slate, 3.3:1, fine at headline size). On cream, slate needs at least 66% to reach 3:1; no cream section uses it yet.
- **Numbers are data:** fixed-width figures (`font-variant-numeric: tabular-nums`) on counts, step and check numbers, dates and times. No new font.
- **Art direction for the open media slots (Corey, 2026-12-15): clay models.** Keep the Cooperation Bench guide's clay-maquette look (one matte off-white material, simple blocks, one low warm light, colour spent only on meaning) as the direction for the universe still and the method figures, as pre-rendered stills or loops in slate and cream light. No live 3D (hard rule 5), and no agent-with-lines motif (the "Never" list). Nothing on the page is in this style yet: the stills have to be made.
- **Logo:** official files only. The two in `assets/brand/` are Figma exports standing in for them.
- **Exception, #task (Corey, 2026-12-15):** the example task is set in Inter 400 and 500 throughout (its headline stays IBM Plex Sans) and carries two accents, teal (`#8FD8CF` on slate, `#1F7069` on cream: the agent and its progress, records found) and terracotta (`#EE9C80` on slate, `#B4492A` on cream: what the grader flagged). App logos keep their brand colours there, as in the Cam. Every text colour in it is at least 4.5:1 on its ground. Don't spread either accent to other sections without asking.
- **Never:** neural-net visuals, glowing data streams, holograms, particles, node graphs standing in for agents, generic tech stock, 3D device mockups, coloured text on a coloured field.

### Where this departs from the brand doc

The earlier rules came from `~/Downloads/scale-visual-rules.md` (an AI reading of brand.scale.com, not Brand sign-off). The Figma frame departs from them, and Christina's design wins until #brand-aid says otherwise:

- The font is Inter, not Aeonik (Figma has IBM Plex Sans and Geist; Christina switched the site to Inter on 2026-12-15).
- The palette is slate and cream, not black and white plus one accent.
- The hero uses a stock-style office photo.
- The top bar sits on a white fade with plain text links (Figma drew it with no fill).
- The enterprise clip is stock-style footage (hands on a laptop) under a HUD overlay of outlined boxes joined by lines, which the "Never" rule above and the brand doc rule out.

Raise these five at brand sign-off, and the clay-model art direction with them.

## Motion rules

- **Hero load-in** (`site.js` section 6, `.hero-intro` in `site.css`): the video plays once, muted, on every load and stops on its last frame. No loop, no replay on scroll. Before it paints, its ground is `#0D1415` (its first frame's colour), so the photo never flashes first. The title and lines fade in (opacity, 600 ms ease-out) when the video reaches `TEXT_AT` = 3.05 s, the moment it brightens to the photo; the top bar fades in with them, or at once on the first scroll. Re-time `TEXT_AT` if the video changes.

- **Pinned video panel** (`site.js` section 4, `.pin*` in `site.css`): a 250vh section with a sticky view. At scroll progress 0 the screen equals the Figma frame. The first sentence never animates. From 0 to 0.75 the video grows to full screen, its feathered edge closing, and the second sentence lights up letter by letter, on one shared clock (`END` in `site.js`), so both start and finish together. The source line fades from 0 to 0.15; 0.75 to 1 holds. It trails the scroll by about 0.25 s. No library: plain `requestAnimationFrame`.
- `class="reveal"` fades an element up once as it scrolls in (`site.js`).
- Use `--dur` (300 ms) and `--ease` from `scale.css`; both are judgment calls.
- No count-up tickers, no animated weight or letter-spacing, no wordmark drawn on as a stroke.
- Respect `prefers-reduced-motion`: `scale.css` stops transitions, and `site.js` pauses loops and turns the pinned panel into one still screen with every letter lit. Keep it that way for anything new.

## TODO, in order

1. **Enterprise clip.** The file in place is 1280×720 (soft when full screen on large displays) and carries an audio track the page mutes but still downloads. Swap in a 1920×1080 master if one exists, and strip the audio (see MEDIA.md).
2. **Figma, lower sections.** Design results, what it tests, universe, example task, method, findings and footer in the Figma frame, then rebuild them here to match.
3. **Copy.** Replace every [bracket] and `draft` with text from the content page in Notion: metric line, links, authors, BibTeX. Confirm the name, the "41% of real companies" figure and its source line ("From a Dec 2026 EY Survey", marked `draft`).
4. **Links.** Real URLs for "Paper", "Blog" and the contact address; confirm where the top bar's Leaderboard, Results and Tasks should land.
5. **Viewer source.** The scripts in `universe/` are split out of `~/Downloads/py9-universe-landing.html`. If Christina sends a newer copy, split its four inline `<script>` blocks into `data.js`, `ridgeline.js`, `trail.js` and `app.js` again, in that order, and check the page body hasn't changed.
6. **Viewer palette.** On hold: Christina wants the original viewer palette kept for now (2026-12-14). If she later asks for slate and cream, the colours to move are the page's tokens in `universe/index.html` (`--ground`, `--paper`, `--ink`, `--evergreen`, `--atlas` and the rest) and the scripts' hard-coded ones: the ridgeline's Evergreen floor (`#193A29`), the Network's `#E27553` / `#65C2B9`, `#598DD2`, and eight category colours for the apps (`#E39CAB`, `#E09A3B`, `#E072AF`, `#D1B745`, `#A37CAD`, `#8D86E8`, `#79C96E`, `#6FCBEF`), plus the Network legend's two swatches. Raise the viewer's palette at brand sign-off too.
7. **Universe stats** on the benchmark page: fill the records and apps counts from `universe/data.js` (`app.js` computes `figRecords`). Better: load `data.js` on the benchmark page and compute them, so the numbers can't drift.
8. **Example task (#task).** Built (v3). Left to do: data/legal clearance of the sample records; lock the draft questions, tags and summaries (both are `[todo]` lines on the page); rebuild `task-runs.js` with runs of the final task versions once results lock, and decide then whether the runs are named; delete `lab/` and the v2 / layout B files, and rename `viz-task-v3.*` to `viz-task.*`.
9. **Method figures**, as SVG or canvas in tints of one colour.
10. **Leaderboard:** fill `leaderboard.js` once results are locked.
11. **Fonts and logos.** Self-host Inter (regular, italic, semibold) in `assets/fonts/` and drop the Google Fonts link; replace the Figma logo exports with the brand team's official files; add a favicon.
12. **Share card and meta tags:** set an absolute `og:image` URL on the launch domain.
13. **QA:**
    - check at 375 px wide and with reduced motion on
    - run Lighthouse in Chrome DevTools
    - give every image alt text and click every link
    - load both pages straight from disk and through the local server
14. **Sign-off:**
    - brand (#brand-aid): the four departures listed above, and logo use
    - data/legal: de-identification, the viewer's backstory copy, the example task's records, and the rights to the hero photo
    - technical: Alina
    - comms: Michelle
15. **Hosting:** delete `_archive/` and `_share/`, then hand the folder to Scale's web team. It's static, so it needs no server.

## Before launch

Each of these must return nothing:

```
grep -n 'draft' index.html
grep -n '\[' index.html
grep -n 'class="todo"' index.html
grep -n 'href="#"' index.html
grep -n 'fonts.googleapis' index.html
grep -rn 'slot-l' index.html   # only if every slot is filled; otherwise remove unused slots
ls _archive _share             # both folders should be gone
ls lab                         # the folder should be gone
```

## Open questions

- **Name:** the Figma frame now says "Enterprise Atlas / Agentic Co." (it said "Agent Co" on 2026-12-13). Earlier candidates were "Enterprise Atlas: Commercial" and the suite rename "Enterprise Atlas: Agentic Co" from the Enterprise Atlas Commercial Sync notes in Notion.
- **The headline figure:** "deployed in 41% of real companies" and "From a Dec 2026 EY Survey" come from the design, unverified. It now appears once, on the video panel, ending "They’re tested in fake ones."; the welcome section opens with "Real work. Real failures." instead.
- **Brand:** whether the Figma look (fonts, palette, hero photo, mark alone) is approved; see "Where this departs from the brand doc".
- **Hero photo:** its source and licence.
- **Button hover:** Figma's hover variant couldn't be read; the page darkens the slate to `#384654`.
- **Numbers:** which are locked. The drafts are 83 tasks, 11 apps and about 284 tools.
- **Metrics:** which ones are shown (pass@1, pass@3, pass^3), and whether to show intervals.
- **Launch:** the date (Figma's hero has none; the prototype said December 15, 2026), the hosting location and final URL.
