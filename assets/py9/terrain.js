/* terrain: the World band's isometric ridgeline, apps (default) or people mode, auto-replaying. Wraps drawRidgeline. */
;(function () {
  const C = window.PY9C
  const { fmt, kfmt, mLabel, esc, NAME, TEAM_L, NOW_M } = C
  const HTML = `
    <div class="ridge-bar">
      <div class="seg" role="group" aria-label="Terrain rows">
        <span class="mono">Terrain</span>
        <button class="chip" type="button" data-mode="apps" aria-pressed="true">Apps</button>
        <button class="chip" type="button" data-mode="people" aria-pressed="false">People</button>
      </div>
      <div class="chips" id="ridgeApps" role="group" aria-label="Highlight an app"></div>
    </div>
    <div class="stage" id="ridgeStage">
      <canvas id="ridge" role="img" aria-label="Isometric ridgeline terrain: one ribbon per app (or per person), running along the months from February 2018 to July 2025 and receding in depth. Each ribbon rises with that row's records per month. Hover a ribbon for its month and value."></canvas>
      <div class="rtip" id="ridgeTip"></div>
    </div>
    <div class="ridge-ft mono">
      <span class="key" id="ridgeKey"></span>
      <button class="pause" type="button" id="ridgePause">Pause</button>
    </div>
  `

  C.component({
    name: 'terrain',
    title: 'Terrain',
    desc: 'Isometric ridgeline with one ridge per app (or the 12 busiest people), with a pinned peak, hover tips and a 9 s replay loop. Sits on the Evergreen band.',
    sig: "PY9C.terrain.render(el, PY9, { mode: 'apps'|'people', app: 'slack', theme: { band, bandInk, highlight, palette } }) -> { update, destroy, setMode(mode, app) }",
    mount(el, D, opts) {
      const M = C.model(D), { months, PID, DATED, P } = M, L = C.life(), m = C.mount(el, HTML), { $, $$ } = m
      // the band's ink is the floor colour here, so a one-colour palette tints toward the band
      const T = C.themeFor(opts, el), COL = C.colors(M, T, T.band), inkA = (a) => C.rgba(T.bandInk, a)
      const ridgeCv = $('#ridge'), ridgeTip = $('#ridgeTip'), ridgeKey = $('#ridgeKey'), pauseBtn = $('#ridgePause')
      const activeMonths = (v) => v.filter((x) => x > 0).length
      const peopleRows = P.filter((p) => p.top12 && p.monthly).sort((a, b) => a.first.localeCompare(b.first))
        .map((p) => ({ name: p.name, values: p.monthly, raw: p.monthly, id: p.id }))
      const appRows = DATED.map((a) => ({ name: NAME[a], app: a, raw: D.series[a], values: D.series[a].map(Math.sqrt) }))
      let ridge = null, mode = opts.mode || 'apps', selApp = opts.app || 'slack', timer = 0, paused = false, inView = true
      L.add(() => { clearTimeout(timer); if (ridge) ridge.destroy() })
      function tipFor(row, i) {
        const raw = row.raw[i] || 0, pk = Math.max(...row.raw), partial = months[i] === NOW_M ? ' · to 14 Jul' : ''
        const p = row.id && PID[row.id]
        if (p) {
          const apps = Object.entries(p.apps).sort((a, b) => b[1] - a[1]), t = p.total || 1, nm = row.label || row.name
          return '<div class="h"><b>' + esc(nm) + '</b> <span>' + mLabel(months[i]) + partial + '</span></div>' +
            '<div class="r">' + esc(p.role) + ' · ' + esc(TEAM_L[p.team] || p.team) + '</div>' +
            '<div class="c"><span>' + fmt(raw) + ' this month</span><span>' + kfmt(p.total) + ' in all</span></div>' +
            '<div class="mx">' + apps.map(([a, v]) => '<i style="width:' + (v / t * 100) + '%;background:' + COL[a] + '"></i>').join('') + '</div>' +
            '<div class="ap">' + apps.slice(0, 3).map(([a, v]) => '<span>' + '<span class="ai" aria-hidden="true">' + ((C.ICONS || {})[a] || '') + '</span>' + NAME[a] + ' ' + Math.round(v / t * 100) + '%</span>').join('') + '</div>' +
            '<div class="e">' + (p.start ? 'Tenure ' + C.tenureLabel(p, mLabel) + ' · ' : '') +
            'busiest ' + mLabel(months[row.raw.indexOf(pk)]) + (raw && raw === pk ? ' (this month)' : '') + '</div>'
        }
        return '<div class="h"><b>' + esc(row.label || row.name) + '</b> <span>' + mLabel(months[i]) + partial + '</span></div><div class="c"><span>' + fmt(raw) + ' records</span><span>' +
          activeMonths(row.raw) + ' active months</span></div>' + (raw && raw === pk ? '<div class="e">Busiest month for ' + esc((row.label || row.name).split(' ')[0]) + '</div>' : '')
      }
      function build(animate) {
        if (ridge) ridge.destroy()
        clearTimeout(timer)
        let rows, o
        if (mode === 'people') {
          rows = peopleRows.map((r) => Object.assign({}, r, { highlight: false }))
          o = { pin: { row: 'Corey I. Combs', month: 'peak' }, labelEvery: 1, height: 3.6, depth: 1.05, thickness: 0.3 }
          ridgeKey.innerHTML = '<span><i style="background:' + inkA(0.3) + '"></i>Quiet</span><span><i style="background:' + T.bandInk + '"></i>Busy</span><span>12 busiest people · back row joined first · height: records per month</span>'
        } else {
          rows = appRows.map((r) => Object.assign({}, r, { highlight: r.app === selApp }))
          o = { pin: { row: NAME[selApp], month: 'peak' }, labelEvery: 1, highlight: T.highlight || COL[selApp], height: 3.4, depth: 0.95, thickness: 0.32 }
          ridgeKey.innerHTML = '<span>' + '<span class="ai" aria-hidden="true">' + ((C.ICONS || {})[selApp] || '') + '</span>' + NAME[selApp] + '</span><span><i style="background:' + inkA(0.5) + '"></i>Other apps</span><span>Height: √ records per month</span>'
        }
        const narrow = innerWidth < 640
        if (narrow) {
          Object.assign(o, { labelEvery: 99, fontSize: 10, depth: 0.6, height: o.height + 5,
            tick: (mm) => (mm.endsWith('-01') && +mm.slice(0, 4) % 2 ? "'" + mm.slice(2, 4) : null) })
          delete o.pin
          rows = rows.map((r) => Object.assign({}, r, { label: r.name, name: '' }))
        }
        ridge = drawRidgeline(ridgeCv, Object.assign({ band: T.band, ink: T.bandInk, rows, months, unit: 'records', tooltip: ridgeTip, animate: false, tip: (row, i) => tipFor(row, i) }, o))
        if (!narrow) ridge.pin(true)
        if (animate && !C.reduce) intro(); else schedule()
        $$('.ridge-bar [data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)))
        $$('#ridgeApps .chip').forEach((b) => b.setAttribute('aria-pressed', String(mode === 'apps' && b.dataset.app === selApp)))
      }
      function intro() {
        clearTimeout(timer)
        if (paused || C.reduce) return
        ridge.play(() => { if (innerWidth >= 640) ridge.pin(true); schedule() })
      }
      function schedule() {
        clearTimeout(timer)
        if (paused || C.reduce) return
        const again = () => { if (paused) return; if (ridge.hovering() || !inView) timer = setTimeout(again, 1500); else intro() }
        timer = setTimeout(again, 9000)
      }
      $('#ridgeApps').innerHTML = DATED.map((a) => '<button class="chip" type="button" data-app="' + a + '" aria-pressed="false">' + '<span class="ai" aria-hidden="true">' + ((C.ICONS || {})[a] || '') + '</span>' + NAME[a] + '</button>').join('')
      L.on($('#ridgeApps'), 'click', (e) => { const b = e.target.closest('.chip'); if (!b) return; mode = 'apps'; selApp = b.dataset.app; build(true) })
      $$('.ridge-bar [data-mode]').forEach((b) => L.on(b, 'click', () => { if (mode === b.dataset.mode) return; mode = b.dataset.mode; build(true) }))
      if (C.reduce) pauseBtn.hidden = true
      L.on(pauseBtn, 'click', () => {
        paused = !paused; pauseBtn.textContent = paused ? 'Play' : 'Pause'
        if (paused) { clearTimeout(timer); ridge.stop(); if (innerWidth >= 640) ridge.pin(true) } else intro()
      })
      L.io(ridgeCv, (es) => { inView = es[0].isIntersecting })
      build(true)
      return {
        api: { setMode(md, app) { mode = md; if (app) selApp = app; build(true) } },
        destroy() { L.dispose(); m.remove() },
      }
    },
  })
})()
