/* VIZ: timeslices in #universe. Mounts the landing timeline (assets/py9/timeline.js) hover-only:
   no onPerson, onConversation or hasConversation, so no person file or conversation panel opens. */
;(function () {
  const el = document.getElementById('timeslices')
  if (!el || !window.PY9 || !window.PY9C || !PY9C.timeline) return
  const SLATE = '#455666', CREAM = '#F7F4EB', tint = (t) => PY9C.hexMix(CREAM, SLATE, t)
  // slate tints on cream; palette as one colour tells the apps apart by tint, so the lenses stay on-brand
  const theme = {
    ink: SLATE, ink80: tint(0.9), inkSoft: tint(0.72), grey60: tint(0.5), grey80: tint(0.3), line: tint(0.14),
    ground: CREAM, paper: CREAM, data: SLATE, palette: SLATE,
  }
  PY9C.timeline.render(el, window.PY9, { slice: 's5', theme })
  // with no person file to open, the people rows are read-only: keep them out of the tab order and drop "Open …"
  const quiet = () => el.querySelectorAll('.prow[data-id]').forEach((r) => { r.tabIndex = -1; r.removeAttribute('aria-label') })
  quiet()
  new MutationObserver(quiet).observe(el.querySelector('#plist'), { childList: true })
})()
