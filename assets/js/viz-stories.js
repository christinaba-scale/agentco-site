/* #task: three storylines and the sample task built on each, mounted with the landing's PY9C.stories (assets/py9/).
   stories.js lists every set in the slices it is given, so it gets a copy of PY9_FEATURED holding only the chosen sets.
   Model names and run scores must not reach the page until results lock: the copy drops each task's `results`. */
;(function () {
  const C = window.PY9C, F = window.PY9_FEATURED, el = document.getElementById('tkStories')
  if (!C || !C.stories || !F || !F.slices || !el) return

  // The first three storylines with a task, in featured.js order. Swap ids here to trace different ones.
  const PICK = ['s1-emergency-plumbers', 's1-release-gate', 's1-demand-signups']

  const slices = {}
  PICK.forEach((id) => {
    const k = Object.keys(F.slices).find((s) => (F.slices[s].sets || []).some((x) => x.id === id))
    if (!k) return
    const src = F.slices[k], out = slices[k] || (slices[k] = Object.assign({}, src, { sets: [], tasks: [] }))
    out.sets.push(src.sets.find((x) => x.id === id))
    ;(src.tasks || []).filter((t) => t.set === id).forEach((t) => { const c = Object.assign({}, t); delete c.results; out.tasks.push(c) })
  })
  const keys = Object.keys(slices)
  if (!keys.length) return

  C.stories.render(el, window.PY9, { featured: { version: F.version, slices }, slices: keys, hideResults: true })
})()
