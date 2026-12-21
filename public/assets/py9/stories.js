/* stories: the open-source slices' storylines (S1/S2 featured sets) as a list beside one inline viewer:
 * title + summary, the conversation (PY9C.records), then its sample task (PY9C.task). Switching swaps in place. */
;(function () {
  const C = window.PY9C
  const { esc, fmt } = C
  const HTML = `
    <div class="sto-figs" id="stoFigs"></div>
    <div class="sto">
      <div class="sto-list" id="stoList" role="tablist" aria-label="Storylines"></div>
      <article class="sto-view" id="stoView" role="tabpanel" aria-live="polite"></article>
    </div>
  `
  const ico = (a) => '<span class="ai" aria-hidden="true">' + ((C.ICONS || {})[{ calendar: 'gcal', drive: 'gdrive' }[a] || a] || '') + '</span>'

  C.component({
    name: 'stories',
    title: 'Storylines (open-source slices)',
    desc: 'Every S1/S2 featured set as a storyline: a list beside one viewer with the story, its conversation and its sample task. The first is selected; picking another swaps the viewer in place.',
    // only: set ids or task ids, shown in that order from any slice; a task id picks the storyline it is built on
    sig: "PY9C.stories.render(el, PY9, { featured, slices: ['s1', 's2'], only: [setOrTaskId], hideResults, theme }) -> { update, destroy, show(setId) }",
    mount(el, D, opts) {
      const F = opts.featured || window.PY9_FEATURED || { slices: {} }
      const SL = C.model(D).SL, L = C.life(), m = C.mount(el, HTML), { $, $$ } = m
      C.themeFor(opts, el)
      const itemsOf = (ks) => ks.flatMap((k) => ((F.slices[k] || {}).sets || []).map((set) => ({ k, set, tasks: ((F.slices[k] || {}).tasks || []).filter((t) => t.set === set.id) })))
      let keys = opts.slices || ['s1', 's2'], items = itemsOf(keys)
      if (opts.only) {
        const all = itemsOf(Object.keys(F.slices))
        items = opts.only.map((id) => all.find((x) => x.set.id === id || x.tasks.some((t) => t.id === id))).filter((x, i, a) => x && a.indexOf(x) === i)
        keys = Object.keys(F.slices).filter((k) => items.some((x) => x.k === k))
      }
      if (!items.length) { m.remove(); return { destroy() {} } }
      const nT = items.reduce((a, x) => a + x.tasks.length, 0)
      $('#stoFigs').innerHTML = '<div><b>' + items.length + '</b><small>storylines from the open-source slices</small></div><div><b>' + nT + '</b><small>sample tasks built on them</small></div>' +
        keys.map((k) => '<div><b>' + fmt(SL[k].records) + '</b><small>records in ' + SL[k].label + ' · cut ' + C.dLabel(SL[k].day) + ' · ' + SL[k].personas.length + ' people</small></div>').join('')
      const head = (x) => (x.set.story && x.set.story.title) || x.set.blurb
      $('#stoList').innerHTML = items.map((x, i) => '<button class="sto-it" type="button" role="tab" data-i="' + i + '" aria-selected="false">' +
        '<span class="mono">' + ico(x.set.app) + SL[x.k].label + ' · ' + C.dLabel(SL[x.k].day) + (x.tasks.length ? '<em>+ task</em>' : '') + '</span>' +
        '<span class="t">' + esc(head(x)) + '</span></button>').join('')
      let parts = []
      function show(i) {
        const x = items[i]; if (!x) return
        parts.forEach((p) => p.destroy()); parts = []
        $$('#stoList .sto-it').forEach((b, j) => b.setAttribute('aria-selected', String(j === i)))
        const st = x.set.story, v = $('#stoView')
        v.innerHTML = '<p class="mono sto-over">' + SL[x.k].label + ' · ' + esc(SL[x.k].name) + '</p>' +
          (st && st.title ? '<h3 class="sto-t">' + esc(st.title) + '</h3>' : '') + '<p class="sto-s">' + esc((st && st.summary) || x.set.blurb) + '</p><div class="sto-recs"></div>'
        const recs = v.querySelector('.sto-recs')
        // the records header keeps the channel; its blurb would repeat the summary above
        parts.push(C.records.render(recs, Object.assign({}, x.set, { blurb: '' }), {}))
        if (C.task) x.tasks.forEach((t) => parts.push(C.task.render(recs, t, { set: x.set, scope: recs, hideResults: opts.hideResults })))
        v.scrollTop = 0
      }
      L.on($('#stoList'), 'click', (e) => { const b = e.target.closest('.sto-it'); if (b) show(+b.dataset.i) })
      L.on($('#stoList'), 'keydown', (e) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
        e.preventDefault()
        const bs = $$('#stoList .sto-it'), i = bs.findIndex((b) => b.getAttribute('aria-selected') === 'true'), j = (i + (e.key === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length
        show(j); bs[j].focus({ preventScroll: true })
      })
      show(0)
      return {
        api: { show: (id) => show(items.findIndex((x) => x.set.id === id)) },
        destroy() { parts.forEach((p) => p.destroy()); L.dispose(); m.remove() },
      }
    },
  })
})()
