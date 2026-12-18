/* PY9 landing page: every number comes from window.PY9 (data.js, trimmed from py9.json). */
;(function () {
  const D = window.PY9
  const $ = (s, r = document) => r.querySelector(s)
  const $$ = (s, r = document) => [...r.querySelectorAll(s)]
  const fmt = (n) => Math.round(n).toLocaleString('en-US')
  const kfmt = (n) => (n >= 10000 ? Math.round(n / 1000) + 'k' : n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(n))
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const mLabel = (m) => MON[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4)
  const dLabel = (d) => +d.slice(8, 10) + ' ' + MON[+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const NOW = '2025-07-14', NOW_M = '2025-07'

  // Chrome follows the page's tokens (black on white); charts use the Scale Labs data-viz palette, apps in its categorical order.
  const tok = (el, n, f) => { const v = getComputedStyle(el).getPropertyValue(n).trim(); return /^#[0-9a-f]{6}$/i.test(v) ? v : f }
  const de = document.documentElement
  const GROUND = tok(de, '--ground', '#FFFFFF'), INK = tok(de, '--ink', '#000000')
  const BLUE = '#598DD2', TERRA = '#E27553', TEAL = '#65C2B9'
  const MONO = '"Inter", system-ui, sans-serif'
  const hx = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const mixHex = (a, b, t) => '#' + hx(a).map((v, i) => Math.round(v + (hx(b)[i] - v) * t).toString(16).padStart(2, '0')).join('')
  const over = (a) => mixHex(GROUND, INK, a)
  const inkA = (a) => 'rgba(' + hx(INK).join(',') + ',' + a + ')'
  const PALETTE = ['#E27553', '#65C2B9', '#598DD2', '#D1B745', '#A37CAD', '#E072AF', '#6FCBEF', '#79C96E', '#8D86E8', '#E09A3B', '#E39CAB']
  const NAME = { slack: 'Slack', gmail: 'Gmail', github: 'GitHub', gdrive: 'Drive', gcal: 'Calendar', notion: 'Notion', linear: 'Linear', contacts: 'Contacts', gsheets: 'Sheets', gdocs: 'Docs', gslides: 'Slides' }
  const APPS = D.apps.slice().sort((a, b) => b.total_records - a.total_records)
  const COL = {}; APPS.forEach((a, i) => { COL[a.name] = PALETTE[i] })
  const APP = Object.fromEntries(D.apps.map((a) => [a.name, a]))
  const months = D.months, NM = months.length
  const DATED = APPS.map((a) => a.name).filter((n) => D.series[n] && D.series[n].some((v) => v > 0))
  const total = months.map((_, i) => DATED.reduce((s, a) => s + D.series[a][i], 0))
  const rgba = (h, a) => 'rgba(' + [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(',') + ',' + a + ')'
  const P = D.personas, PID = Object.fromEntries(P.map((p) => [p.id, p]))

  // ---------- shared: tooltip, canvas sizing ----------
  const tip = $('#tip')
  function showTip(html, x, y) {
    tip.innerHTML = html; tip.classList.add('on')
    const w = tip.offsetWidth, h = tip.offsetHeight
    let L = x + 16, T = y + 18
    if (L + w > innerWidth - 8) L = x - 16 - w
    if (T + h > innerHeight - 8) T = y - 14 - h
    tip.style.left = Math.max(8, L) + 'px'; tip.style.top = Math.max(8, T) + 'px'
  }
  const hideTip = () => tip.classList.remove('on')
  function bindTip(el, fn, onLeave) {
    el.addEventListener('pointermove', (e) => { const h = fn(e); h ? showTip(h, e.clientX, e.clientY) : hideTip() })
    el.addEventListener('pointerleave', () => { hideTip(); onLeave && onLeave() })
  }
  function prep(cv) {
    const r = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight
    if (!w || !h) return null
    if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r) }
    const g = cv.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h)
    return { g, w, h }
  }
  const onSize = (el, f) => { new ResizeObserver(() => f()).observe(el); if (document.fonts) document.fonts.ready.then(f) }
  const tipRow = (c, label, v) => '<tr><td><i style="background:' + c + '"></i>' + label + '</td><td>' + v + '</td></tr>'
  const initials = (n) => { const w = n.split(' '); return (w[0][0] + w[w.length - 1][0]).toUpperCase() }
  const status = (p) => (!p.total ? 'after' : p.last >= '2025-06-01' && (p.end || '') >= NOW ? 'here' : 'gone')
  const STATUS = { here: 'Here at now', gone: 'Gone by now', after: 'After now' }
  const TEAM_L = { '—': 'Unknown' }

  // ---------- hero ----------
  $('#heroFacts').innerHTML = '<span class="now">Now · 14 Jul 2025</span>'

  const ridgeCv = $('#ridge'), ridgeTip = $('#ridgeTip'), ridgeKey = $('#ridgeKey'), pauseBtn = $('#ridgePause')
  const activeMonths = (v) => v.filter((x) => x > 0).length
  const peopleRows = P.filter((p) => p.top12 && p.monthly).sort((a, b) => a.first.localeCompare(b.first))
    .map((p) => ({ name: p.name, values: p.monthly, raw: p.monthly, id: p.id }))
  const appRows = DATED.map((a) => ({ name: NAME[a], app: a, raw: D.series[a], values: D.series[a].map(Math.sqrt) }))
  let ridge = null, mode = 'apps', selApp = 'slack', timer = 0, paused = false, inView = true
  function tipFor(row, i) {
    const raw = row.raw[i] || 0, pk = Math.max(...row.raw), partial = months[i] === NOW_M ? ' · to 14 Jul' : ''
    const p = row.id && PID[row.id]
    if (p) {
      const apps = Object.entries(p.apps).sort((a, b) => b[1] - a[1]), t = p.total || 1, nm = row.label || row.name
      return '<div class="h"><b>' + esc(nm) + '</b> <span>' + mLabel(months[i]) + partial + '</span></div>' +
        '<div class="r">' + esc(p.role) + ' · ' + esc(TEAM_L[p.team] || p.team) + '</div>' +
        '<div class="c"><span>' + fmt(raw) + ' this month</span><span>' + kfmt(p.total) + ' in all</span></div>' +
        '<div class="mx">' + apps.map(([a, v]) => '<i style="width:' + (v / t * 100) + '%;background:' + COL[a] + '"></i>').join('') + '</div>' +
        '<div class="ap">' + apps.slice(0, 3).map(([a, v]) => '<span><i style="background:' + COL[a] + '"></i>' + NAME[a] + ' ' + Math.round(v / t * 100) + '%</span>').join('') + '</div>' +
        '<div class="e">' + (p.start ? 'Tenure ' + mLabel(p.start) + ' – ' + mLabel(p.end) + ' · ' : '') +
        'busiest ' + mLabel(months[row.raw.indexOf(pk)]) + (raw && raw === pk ? ' (this month)' : '') + '</div>'
    }
    return '<div class="h"><b>' + esc(row.label || row.name) + '</b> <span>' + mLabel(months[i]) + partial + '</span></div><div class="c"><span>' + fmt(raw) + ' records</span><span>' +
      activeMonths(row.raw) + ' active months</span></div>' + (raw && raw === pk ? '<div class="e">Busiest month for ' + esc((row.label || row.name).split(' ')[0]) + '</div>' : '')
  }
  function buildRidge(animate) {
    if (ridge) ridge.destroy()
    clearTimeout(timer)
    let rows, opts
    if (mode === 'people') {
      rows = peopleRows.map((r) => Object.assign({}, r, { highlight: r.name === 'Corey I. Combs' }))
      opts = { pin: { row: 'Corey I. Combs', month: 'peak' }, labelEvery: 1, highlight: '#193A29', height: 3.6, depth: 1.05, thickness: 0.3 }
      ridgeKey.innerHTML = '<span><i style="background:#193A29"></i>Corey I. Combs</span><span><i style="background:#C7C7C7"></i>Other people</span><span>12 busiest people · back row joined first · height: records per month</span>'
    } else {
      rows = appRows.map((r) => Object.assign({}, r, { highlight: r.app === selApp }))
      opts = { pin: { row: NAME[selApp], month: 'peak' }, labelEvery: 1, highlight: COL[selApp], height: 3.4, depth: 0.95, thickness: 0.32 }
      ridgeKey.innerHTML = '<span><i style="background:' + COL[selApp] + '"></i>' + NAME[selApp] + '</span><span><i style="background:#C7C7C7"></i>Other apps</span><span>Height: √ records per month, so small apps show</span>'
    }
    const narrow = innerWidth < 640
    if (narrow) {
      Object.assign(opts, { labelEvery: 99, fontSize: 10, depth: 0.6, height: opts.height + 5,
        tick: (m) => (m.endsWith('-01') && +m.slice(0, 4) % 2 ? "'" + m.slice(2, 4) : null) })
      delete opts.pin
      rows = rows.map((r) => Object.assign({}, r, { label: r.name, name: '' }))
    }
    ridge = drawRidgeline(ridgeCv, Object.assign({
      rows, months, unit: 'records', tooltip: ridgeTip, animate: false, band: GROUND, ink: INK, font: MONO,
      light: true, solid: true, label: '#575757', hot: mode === 'people' ? '#193A29' : '#575757',
      tip: (row, i) => tipFor(row, i),
    }, opts))
    if (!narrow) ridge.pin(true)
    if (animate && !reduce) intro(); else schedule()
    $$('.ridge-bar [data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)))
    retitle(animate)
    $$('#ridgeApps .chip').forEach((b) => b.setAttribute('aria-pressed', String(mode === 'apps' && b.dataset.app === selApp)))
  }
  const WORD = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve']
  const word = (n) => WORD[n] || String(n)
  const span = mLabel(months[0]) + ' to ' + mLabel(months[NM - 1])
  const COPY = {
    apps: [word(DATED.length) + ' apps',
      'Every dated app, ' + span + ': each ribbon rises with that app’s records per month, on a square-root scale so the small ones still show. Pick an app to light it up, or switch to People.'],
    people: [word(peopleRows.length) + ' people',
      'The ' + word(peopleRows.length).toLowerCase() + ' busiest people, ' + span + ': each ribbon rises with that person’s records per month, and the back row joined first. Switch to Apps for one ridge per app.'],
  }
  const whoEl = $('#worldWho'), ledeEl = $('#worldLede'), titleEl = $('#worldT')
  const tail = titleEl.textContent.slice(whoEl.textContent.length)
  const letters = (t) => { const s = document.createElement('span'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = [...t].map((c) => '<i>' + esc(c) + '</i>').join(''); return s }
  function retitle(animate) {
    if (whoEl.dataset.v === mode) return
    const first = !whoEl.dataset.v, [who, lede] = COPY[mode]
    whoEl.dataset.v = mode
    titleEl.setAttribute('aria-label', who + tail)
    if (first || !animate || reduce) { whoEl.replaceChildren(letters(who)); ledeEl.textContent = lede; return }
    // Old letters tip up and away, new ones bounce up from below; the tail slides as the lead's width eases.
    whoEl.querySelectorAll('.out').forEach((n) => n.remove())
    const old = whoEl.firstElementChild, w0 = whoEl.getBoundingClientRect().width, nu = letters(who)
    old.classList.add('out'); whoEl.append(nu)
    const w1 = nu.getBoundingClientRect().width
    whoEl.animate([{ width: w0 + 'px' }, { width: w1 + 'px' }], { duration: 460, easing: 'cubic-bezier(.5,0,.2,1)' })
    ;[...old.children].forEach((c, i) => c.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-.55em) rotate(-14deg)', opacity: 0 }],
      { duration: 240, delay: i * 14, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }))
    setTimeout(() => old.remove(), old.children.length * 14 + 260)
    ;[...nu.children].forEach((c, i) => c.animate([{ transform: 'translateY(.7em) rotate(12deg)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 520, delay: 120 + i * 28, easing: 'cubic-bezier(.34,1.7,.5,1)', fill: 'backwards' }))
    const away = [{ opacity: 1, filter: 'none', transform: 'none' }, { opacity: 0, filter: 'blur(6px)', transform: 'translateY(-6px)' }]
    const back = [{ opacity: 0, filter: 'blur(6px)', transform: 'translateY(6px)' }, { opacity: 1, filter: 'none', transform: 'none' }]
    ledeEl.getAnimations().forEach((an) => an.cancel())
    ledeEl.animate(away, { duration: 200, easing: 'ease-in', fill: 'forwards' }).onfinish = (e) => {
      ledeEl.textContent = lede; e.target.cancel()
      ledeEl.animate(back, { duration: 340, easing: 'cubic-bezier(.2,.8,.2,1)' })
    }
  }
  function intro() {
    clearTimeout(timer)
    if (paused || reduce) return
    ridge.play(() => { if (innerWidth >= 640) ridge.pin(true); schedule() })
  }
  function schedule() {
    clearTimeout(timer)
    if (paused || reduce) return
    const again = () => { if (paused) return; if (ridge.hovering() || !inView) timer = setTimeout(again, 1500); else intro() }
    timer = setTimeout(again, 9000)
  }
  $('#ridgeApps').innerHTML = DATED.map((a) => '<button class="chip" type="button" data-app="' + a + '" aria-pressed="false"><i style="background:' + COL[a] + '"></i>' + NAME[a] + '</button>').join('')
  $('#ridgeApps').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; mode = 'apps'; selApp = b.dataset.app; buildRidge(true) })
  $$('.ridge-bar [data-mode]').forEach((b) => b.addEventListener('click', () => { if (mode === b.dataset.mode) return; mode = b.dataset.mode; buildRidge(true) }))
  if (reduce) pauseBtn.hidden = true
  pauseBtn.addEventListener('click', () => {
    paused = !paused; pauseBtn.textContent = paused ? 'Play' : 'Pause'
    if (paused) { clearTimeout(timer); ridge.stop(); if (innerWidth >= 640) ridge.pin(true) } else intro()
  })
  new IntersectionObserver((es) => { inView = es[0].isIntersecting }).observe(ridgeCv)
  buildRidge(true)

  // ---------- figures ----------
  $('#figRecords').textContent = fmt(D.meta.total_records)
  $('#figRecordsSub').textContent = fmt(D.meta.total_records_dated) + ' dated, ' + fmt(D.undated) + ' undated contacts. ' + fmt(D.attributed) + ' (' + Math.round(D.attributed / D.meta.total_records * 100) + '%) are attributed to a named persona.'
  const sl = APP.slack.other_counts, gh = APP.github.other_counts
  const figs = [
    [D.meta.total_personas, 'Personas', '40 with records, 6 who join after now'],
    [D.meta.total_services, 'Apps', 'chat, mail, code, tickets, docs, calendar'],
    [NM, 'Months', 'Feb 2018 to Jul 2025, about 7.4 years'],
    [fmt(sl.channels_public + sl.channels_private), 'Slack channels', sl.channels_public + ' public, ' + sl.channels_private + ' private, plus ' + fmt(sl.dms + sl.group_dms) + ' DMs'],
    [gh.repositories, 'Repositories', fmt(gh.branches) + ' branches, ' + fmt(APP.github.record_types.pull_request) + ' pull requests'],
    [fmt(APP.gmail.other_counts.threads), 'Email threads', fmt(APP.gmail.total_records) + ' unique messages'],
  ]
  $('#figGrid').innerHTML = figs.map(([v, l, s]) => '<div><span class="fig-l mono">' + l + '</span><b class="num">' + v + '</b><small>' + s + '</small></div>').join('')
  $('#recordDef').innerHTML = '<b>A record</b> is one item an app serves: a Slack message (join and topic events excluded), a unique email, a calendar event, a Drive file or folder, a doc, sheet or slide, a Linear issue, a GitHub commit, PR, review or comment, a Notion page or database, or a contact.'

  // ---------- drawer ----------
  const rank = P.filter((p) => p.total).sort((a, b) => b.total - a.total).map((p) => p.id)
  const root = document.documentElement, drawer = $('#drawer')
  let lastFocus = null
  const edges = D.extras.interaction_graph_top40
  function contactsOf(id) {
    const m = {}
    edges.forEach((e) => {
      if (e.from_id === id) (m[e.to_id] = m[e.to_id] || { out: 0, inn: 0 }).out += e.count
      if (e.to_id === id) (m[e.from_id] = m[e.from_id] || { out: 0, inn: 0 }).inn += e.count
    })
    return Object.entries(m).sort((a, b) => (b[1].out + b[1].inn) - (a[1].out + a[1].inn))
  }
  const dOrder = (p) => APPS.map((a) => a.name).filter((a) => p.monthly_by_app && p.monthly_by_app[a] && p.monthly_by_app[a].some((x) => x))
  function openDrawer(id, from) {
    const p = PID[id], st = status(p)
    lastFocus = from || document.activeElement
    const apps = Object.entries(p.apps).sort((a, b) => b[1] - a[1]), amax = apps.length ? apps[0][1] : 1
    const cs = contactsOf(id), rk = rank.indexOf(id)
    $('#dBody').innerHTML =
      '<p class="over">' + esc(TEAM_L[p.team] || p.team) + ' · ' + STATUS[st] + '</p>' +
      '<h3 class="h3" id="dName">' + esc(p.name) + '</h3><p class="role">' + esc(p.role) + '</p>' +
      '<div class="chips mono">' + (st === 'here' ? '<span class="k">Here at now</span>' : '') +
      (p.start ? '<span>Tenure ' + mLabel(p.start) + ' – ' + mLabel(p.end) + '</span>' : '<span>No tenure dates</span>') +
      (p.linear_teams.length ? '<span>Linear · ' + p.linear_teams.length + ' team' + (p.linear_teams.length > 1 ? 's' : '') + '</span>' : '') + '</div>' +
      '<div class="d-figs"><div><b class="num">' + fmt(p.total) + '</b><small>records authored</small></div><div><b>' + apps.length + '</b><small>apps used</small></div><div><b>' + (rk >= 0 ? '#' + (rk + 1) : '—') + '</b><small>' + (rk >= 0 ? 'of ' + rank.length + ' by records' : 'no records') + '</small></div></div>' +
      '<h4>Role</h4><p class="brief">' + esc(p.brief || (p.total ? 'Role from the research notes; the data carries no job titles.' : 'Joins after the universe\'s now, so there is nothing of theirs in it.')) + '</p>' +
      '<h4>Seen in the universe</h4><p class="brief">' + (p.first ? dLabel(p.first) + ' – ' + dLabel(p.last > NOW ? NOW : p.last) + (p.last > NOW ? ' <span class="small">(a few later recurring calendar instances exist)</span>' : '') : 'Never: no records') + '</p>' +
      (p.monthly ? '<h4>Records per month, by app</h4><div class="chart"><canvas class="dm-c" id="dmC" role="img" aria-label="Records per month for ' + esc(p.name) + ', stacked by app"></canvas></div><div class="axis mono" id="dmAx"></div>' +
        '<div class="d-lg">' + dOrder(p).map((a) => '<span><i style="background:' + COL[a] + '"></i>' + NAME[a] + '</span>').join('') + '</div>' : '') +
      (apps.length ? '<h4>Records by app</h4><div>' + apps.map(([a, v], i) => '<div class="bar" style="--i:' + i + '"><span class="bar-l"><i style="background:' + COL[a] + '"></i>' + NAME[a] + '</span><span class="bar-t"><i style="width:' + (v / amax * 100) + '%;background:' + COL[a] + '"></i></span><span class="bar-v">' + fmt(v) + '</span></div>').join('') + '</div>' : '') +
      '<h4>Top contacts</h4>' + (cs.length ? '<div>' + cs.slice(0, 6).map(([o, c]) => '<div class="contact"><span>' + esc(PID[o].name) + ' <span class="small">· ' + esc(PID[o].role) + '</span></span><span class="pr" title="sent to them">→ ' + fmt(c.out) + '</span><span class="pr" title="received from them">← ' + fmt(c.inn) + '</span></div>').join('') + '</div>' : '<p class="none">Not in the forty busiest conversation pairs.</p>') +
      (p.monthly || !p.total ? '' : '<p class="none" style="margin-top:28px">Their only records are undated (address-book contacts), so there is no monthly series.</p>')
    root.classList.add('open'); document.body.classList.add('lock')
    drawer.inert = false; drawer.setAttribute('aria-hidden', 'false')
    setTimeout(() => $('#dClose').focus(), reduce ? 0 : 60)
    if (p.monthly) {
      const cv = $('#dmC')
      const draw = () => {
        const c = prep(cv); if (!c) return
        const { g, w, h } = c, v = p.monthly, mx = Math.max(...v), bw = w / NM, by = p.monthly_by_app, ord = dOrder(p)
        v.forEach((x, i) => {
          if (!x) return
          let y = h - 1
          ord.forEach((a) => { const n = by[a][i]; if (!n) return; const bh = Math.max(1, (h - 4) * n / mx); g.fillStyle = cv._h >= 0 && cv._h !== i ? rgba(COL[a], 0.35) : COL[a]; g.fillRect(i * bw + 0.5, y - bh, Math.max(1, bw - 1), bh); y -= bh })
        })
        g.fillStyle = inkA(0.18); g.fillRect(0, h - 1, w, 1)
      }
      $('#dmAx').innerHTML = months.map((m, i) => m.endsWith('-01') && +m.slice(0, 4) % 2 === 0 ? '<span style="left:' + (i / NM * 100) + '%">' + m.slice(0, 4) + '</span>' : '').join('')
      new ResizeObserver(draw).observe(cv)
      bindTip(cv, (e) => {
        const b = cv.getBoundingClientRect(), i = Math.max(0, Math.min(NM - 1, Math.floor((e.clientX - b.left) / b.width * NM))); cv._h = i; draw()
        const rows = dOrder(p).filter((a) => p.monthly_by_app[a][i]).map((a) => tipRow(COL[a], NAME[a], fmt(p.monthly_by_app[a][i]))).join('')
        return '<span class="m">' + mLabel(months[i]) + (months[i] === NOW_M ? ' · to 14 Jul' : '') + '</span><b>' + fmt(p.monthly[i]) + '</b> records' + (rows ? '<table>' + rows + '</table>' : '')
      }, () => { cv._h = -1; draw() })
    }
  }
  function closeDrawer() {
    if (!root.classList.contains('open')) return
    root.classList.remove('open'); document.body.classList.remove('lock'); drawer.setAttribute('aria-hidden', 'true'); drawer.inert = true; hideTip()
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true })
  }
  drawer.setAttribute('aria-hidden', 'true'); drawer.inert = true
  $('#dClose').addEventListener('click', closeDrawer)
  $('#scrim').addEventListener('click', closeDrawer)
  addEventListener('keydown', (e) => {
    if (!root.classList.contains('open')) return
    if (e.key === 'Escape') closeDrawer()
    if (e.key === 'Tab') {
      const f = $$('button, [href], [tabindex]:not([tabindex="-1"])', drawer); if (!f.length) return
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus() } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus() }
    }
  })

  // ---------- heatmap ----------
  const HCOLS = APPS.map((a) => a.name).filter((a) => P.some((p) => p.apps[a]))
  const hp = P.filter((p) => p.total).sort((a, b) => b.total - a.total)
  const hmax = Math.max(...hp.flatMap((p) => Object.values(p.apps)))
  let heatAll = false
  // #matrix is the cream section: read its flipped tokens
  const HM = $('#matrix') || de, HG = tok(HM, '--ground', GROUND)
  function renderHeat() {
    const rows = heatAll ? hp : hp.slice(0, 15)
    $('#heat').innerHTML = '<thead><tr><th>Person</th><th>Total</th>' + HCOLS.map((a) => '<th><span><i style="background:' + COL[a] + '"></i>' + NAME[a] + '</span></th>').join('') + '</tr></thead><tbody>' +
      rows.map((p) => '<tr data-id="' + p.id + '"><th scope="row">' + esc(p.name) + '<small>' + esc(TEAM_L[p.team] || p.team) + '</small></th><td class="n">' + fmt(p.total) + '</td>' + HCOLS.map((a) => {
        const v = p.apps[a] || 0; if (!v) return '<td data-a="' + a + '"></td>'
        let al = 0.08 + 0.84 * Math.log(1 + v) / Math.log(1 + hmax)
        // no tint between 50% and 60%, where neither ink nor ground figures reach 4.5:1; the busiest cell is sand
        al = al < 0.55 ? Math.min(al, 0.5) : Math.max(al, 0.6)
        return '<td data-a="' + a + '" class="' + (v === hmax ? 'top' : '') + '" style="background:' + (v === hmax ? TERRA : mixHex(HG, BLUE, al)) + '">' + kfmt(v) + '</td>'
      }).join('') + '</tr>').join('') + '</tbody>'
    $('#heatMore').textContent = heatAll ? 'Show the top 15' : 'Show all ' + hp.length + ' people with records'
  }
  renderHeat()
  $('#heatMore').addEventListener('click', () => { heatAll = !heatAll; renderHeat() })
  $('#heat').addEventListener('click', (e) => { const r = e.target.closest('tbody tr'); if (r) openDrawer(r.dataset.id, $('#heatMore')) })
  bindTip($('#heat'), (e) => {
    const td = e.target.closest('td[data-a]'); if (!td) return null
    const p = PID[td.closest('tr').dataset.id], a = td.dataset.a, v = p.apps[a] || 0
    return '<span class="m">' + esc(p.name) + ' · ' + NAME[a] + '</span><b>' + fmt(v) + '</b> records' + (v ? ' · ' + Math.round(v / p.total * 100) + '% of theirs' : '') + '<br>' + esc(APP[a].attributed_on || '')
  })

  // ---------- network ----------
  const nodeIds = [...new Set(edges.flatMap((e) => [e.from_id, e.to_id]))].sort((a, b) => (PID[a].first || '').localeCompare(PID[b].first || ''))
  const pairMap = {}
  edges.forEach((e) => {
    const [a, b] = [e.from_id, e.to_id].sort((x, y) => nodeIds.indexOf(x) - nodeIds.indexOf(y)), k = a + '|' + b
    const q = pairMap[k] = pairMap[k] || { a, b, total: 0, dm: 0, mention: 0, email: 0, dir: {} }
    q.total += e.count; q.dm += e.by_channel.slack_dm || 0; q.mention += e.by_channel.slack_mention || 0; q.email += e.by_channel.email || 0
    q.dir[e.from_id] = e.count
  })
  const pairs = Object.values(pairMap).sort((x, y) => y.total - x.total)
  const pmax = pairs[0].total
  let hoverNode = null, hoverPair = null, netGeo = null
  const shortName = (n) => { const w = n.split(' '); return w[0] + ' ' + w[w.length - 1][0] + '.' }
  // Slack-led pairs are terracotta, email-led pairs teal; whatever the reader points at turns black.
  const slackLed = (q) => (q.dm + q.mention) / q.total >= 0.5
  function drawNet() {
    const cv = $('#netC'), c = prep(cv); if (!c) return
    const { g, w, h } = c, pad = 72, base = h - 120, n = nodeIds.length
    const X = (id) => pad + nodeIds.indexOf(id) / (n - 1) * (w - pad * 2)
    const maxRx = (w - pad * 2) / 2
    netGeo = { X, base, pad, arcs: [] }
    g.fillStyle = inkA(0.18); g.fillRect(pad, base, w - pad * 2, 1)
    pairs.slice().reverse().forEach((q) => {
      const x0 = X(q.a), x1 = X(q.b), cx = (x0 + x1) / 2, rx = Math.abs(x1 - x0) / 2, ry = (base - 16) * Math.pow(rx / maxRx, 0.75)
      const lw = 1 + 11 * Math.sqrt(q.total / pmax)
      const on = hoverPair ? hoverPair === q : hoverNode ? q.a === hoverNode || q.b === hoverNode : true
      g.beginPath(); g.ellipse(cx, base, rx, ry, 0, Math.PI, Math.PI * 2)
      g.strokeStyle = !on ? inkA(0.05) : hoverPair ? INK : rgba(slackLed(q) ? TERRA : TEAL, hoverNode ? 0.95 : 0.8); g.lineWidth = lw; g.stroke()
      netGeo.arcs.push({ q, cx, rx, ry, lw })
    })
    g.font = '12px ' + MONO; g.letterSpacing = '0px'; g.textBaseline = 'middle'; g.textAlign = 'right'
    nodeIds.forEach((id) => {
      const x = X(id), on = !hoverNode || hoverNode === id || pairs.some((q) => (q.a === hoverNode && q.b === id) || (q.b === hoverNode && q.a === id))
      g.beginPath(); g.arc(x, base, hoverNode === id ? 6 : 4.5, 0, Math.PI * 2); g.fillStyle = on ? INK : inkA(0.25); g.fill()
      g.save(); g.translate(x + 4, base + 14); g.rotate(-Math.PI / 4); g.fillStyle = on ? (hoverNode === id ? INK : inkA(0.7)) : inkA(0.3)
      g.fillText(shortName(PID[id].name), 0, 0); g.restore()
    })
  }
  function pickNet(e) {
    const cv = $('#netC'), b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top
    if (!netGeo) return {}
    if (y > netGeo.base - 10) {
      let best = null, bd = 24
      nodeIds.forEach((id) => { const d = Math.abs(netGeo.X(id) - x + (y - netGeo.base) * 0.7); if (d < bd) { bd = d; best = id } })
      if (best) return { node: best }
    }
    for (let i = netGeo.arcs.length - 1; i >= 0; i--) {
      const a = netGeo.arcs[i], t = (x - a.cx) / a.rx
      if (Math.abs(t) > 1) continue
      const ay = netGeo.base - a.ry * Math.sqrt(1 - t * t)
      if (Math.abs(y - ay) <= a.lw / 2 + 3) return { pair: a.q }
    }
    return {}
  }
  bindTip($('#netC'), (e) => {
    const hit = pickNet(e)
    if (hit.node !== hoverNode || hit.pair !== hoverPair) { hoverNode = hit.node || null; hoverPair = hit.pair || null; drawNet(); markPairs() }
    if (hit.node) {
      const p = PID[hit.node], mine = pairs.filter((q) => q.a === hit.node || q.b === hit.node)
      $('#netC').style.cursor = 'pointer'
      return '<span class="m">' + esc(p.role) + '</span><b>' + esc(p.name) + '</b><br>' + mine.length + ' of the busiest pairs · ' + fmt(mine.reduce((s, q) => s + q.total, 0)) + ' messages<br><span style="color:' + inkA(0.64) + '">Click to open their file</span>'
    }
    $('#netC').style.cursor = ''
    if (hit.pair) return pairTip(hit.pair)
    return null
  }, () => { hoverNode = null; hoverPair = null; drawNet(); markPairs() })
  $('#netC').addEventListener('click', (e) => { const h = pickNet(e); if (h.node) openDrawer(h.node, $('#netC')) })
  const SPLIT = [TERRA, rgba(TERRA, 0.5), TEAL]
  function pairTip(q) {
    const A = PID[q.a].name, B = PID[q.b].name
    return '<span class="m">' + fmt(q.total) + ' messages</span><b>' + esc(A) + ' ↔ ' + esc(B) + '</b><table>' +
      tipRow(INK, shortName(A) + ' → ' + shortName(B), fmt(q.dir[q.a] || 0)) + tipRow(INK, shortName(B) + ' → ' + shortName(A), fmt(q.dir[q.b] || 0)) +
      tipRow(SPLIT[0], 'Slack DMs', fmt(q.dm)) + tipRow(SPLIT[1], 'Slack mentions', fmt(q.mention)) + tipRow(SPLIT[2], 'Email', fmt(q.email)) + '</table>'
  }
  $('#pairs').innerHTML = pairs.slice(0, 8).map((q, i) => '<div class="pair" data-i="' + i + '"><span><b>' + esc(shortName(PID[q.a].name)) + '</b> ↔ <b>' + esc(shortName(PID[q.b].name)) + '</b></span><span class="pr">' + fmt(q.total) + '</span>' +
    '<span class="split"><i style="width:' + (q.dm / q.total * 100) + '%;background:' + SPLIT[0] + '"></i><i style="width:' + (q.mention / q.total * 100) + '%;background:' + SPLIT[1] + '"></i><i style="width:' + (q.email / q.total * 100) + '%;background:' + SPLIT[2] + '"></i></span></div>').join('')
  function markPairs() { $$('#pairs .pair').forEach((el) => { const q = pairs[+el.dataset.i]; el.classList.toggle('dim', !!((hoverNode && q.a !== hoverNode && q.b !== hoverNode) || (hoverPair && hoverPair !== q))) }) }
  $$('#pairs .pair').forEach((el) => {
    el.addEventListener('pointerenter', () => { hoverPair = pairs[+el.dataset.i]; hoverNode = null; drawNet(); markPairs() })
    el.addEventListener('pointerleave', () => { hoverPair = null; drawNet(); markPairs() })
  })
  bindTip($('#pairs'), (e) => { const el = e.target.closest('.pair'); return el ? pairTip(pairs[+el.dataset.i]) : null })
  onSize($('#netC'), drawNet)

  // ---------- rhythm ----------
  const HEAT = D.extras.activity_heat_weekday_hour, DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const cell = {}; HEAT.cells.forEach((c) => { cell[c.weekday + '-' + c.hour] = c.count })
  const cmax = Math.max(...HEAT.cells.map((c) => c.count)), csum = HEAT.cells.reduce((s, c) => s + c.count, 0)
  const pk = HEAT.cells.reduce((a, c) => (c.count > a.count ? c : a))
  const wkend = HEAT.cells.filter((c) => c.weekday >= 5).reduce((s, c) => s + c.count, 0)
  const office = HEAT.cells.filter((c) => c.weekday < 5 && c.hour >= 9 && c.hour < 18).reduce((s, c) => s + c.count, 0)
  const hh = (h) => String(h).padStart(2, '0') + ':00'
  $('#rhythmLead').textContent = 'Persona-authored Slack, Gmail and GitHub records by weekday and hour, New York time. The busiest hour is ' + DAYS[pk.weekday] + ' ' + hh(pk.hour) + '; ' + Math.round(office / csum * 100) + '% land in weekday office hours and ' + Math.round(wkend / csum * 100) + '% on weekends.'
  let wk = ''
  for (let d = 0; d < 7; d++) {
    wk += '<span class="rl mono">' + DAYS[d] + '</span>'
    for (let h = 0; h < 24; h++) {
      const v = cell[d + '-' + h] || 0, a = v ? 0.06 + 0.86 * (v / cmax) : 0
      wk += '<span class="c" data-d="' + d + '" data-h="' + h + '" style="' + (v ? 'background:' + (v === cmax ? TERRA : rgba(BLUE, a.toFixed(3))) : '') + '"></span>'
    }
  }
  wk += '<span></span>' + Array.from({ length: 24 }, (_, h) => '<span class="hl mono">' + (h % 3 ? '' : String(h).padStart(2, '0')) + '</span>').join('')
  $('#wk').innerHTML = wk
  $('#wkKey').innerHTML = '<span>Fewer<span class="ramp">' + [0.1, 0.3, 0.5, 0.7, 0.92].map((a) => '<i style="background:' + rgba(BLUE, a) + '"></i>').join('') + '</span>More</span><span><i style="background:' + TERRA + '"></i>Busiest hour</span><span>' + fmt(csum) + ' records · ' + esc(HEAT.tz) + '</span>'
  bindTip($('#wk'), (e) => {
    const c = e.target.closest('.c'); if (!c) return null
    const d = +c.dataset.d, h = +c.dataset.h, v = cell[d + '-' + h] || 0
    return '<span class="m">' + DAYS[d] + ' · ' + hh(h) + '–' + hh((h + 1) % 24) + '</span><b>' + fmt(v) + '</b> records · ' + (v / csum * 100).toFixed(1) + '% of the week'
  })
  const bd = D.extras.busiest_days, bdm = bd[0].records
  const dow = (s) => DAYS[(new Date(s + 'T12:00:00Z').getUTCDay() + 6) % 7]
  $('#busyDays').innerHTML = bd.map((r, i) => '<div class="bar"><span class="bar-l">' + dow(r.date) + ' ' + dLabel(r.date) + '</span><span class="bar-t"><i style="width:' + (r.records / bdm * 100) + '%;background:' + (i ? rgba(BLUE, 0.55) : BLUE) + '"></i></span><span class="bar-v">' + fmt(r.records) + '</span></div>').join('')
  const bwk = D.extras.busiest_weeks, bwm = bwk[0].records
  $('#busyWeeks').innerHTML = bwk.map((r, i) => '<div class="bar"><span class="bar-l">' + r.week.slice(0, 4) + ' · week ' + +r.week.slice(6) + '</span><span class="bar-t"><i style="width:' + (r.records / bwm * 100) + '%;background:' + (i ? rgba(BLUE, 0.55) : BLUE) + '"></i></span><span class="bar-v">' + fmt(r.records) + '</span></div>').join('')

  // ---------- inside the apps ----------
  const steps = [1, 0.66, 0.4, 0.22, 0.12]
  function stack(app, parts) {
    const t = parts.reduce((s, p) => s + p[1], 0)
    return '<div class="stack" data-stack>' + parts.map(([l, v], i) => '<i data-l="' + esc(l) + '" data-v="' + v + '" data-t="' + t + '" style="flex:' + v + ' 1 0;background:' + rgba(COL[app], steps[i]) + '"></i>').join('') + '</div>' +
      '<div class="stack-k">' + parts.map(([l, v], i) => '<span><i style="background:' + rgba(COL[app], steps[i]) + '"></i>' + esc(l) + '<b>' + fmt(v) + '</b></span>').join('') + '</div>'
  }
  function blist(app, rows, label) {
    const mx = Math.max(...rows.map((r) => r[1]))
    const top = rows.findIndex((r) => r[1] === mx)
    return '<div>' + rows.map(([l, v], i) => '<div class="bar"><span class="bar-l">' + (label ? label(l) : esc(l)) + '</span><span class="bar-t"><i style="width:' + (v / mx * 100) + '%;background:' + (i === top ? COL[app] : rgba(COL[app], 0.55)) + '"></i></span><span class="bar-v">' + fmt(v) + '</span></div>').join('') + '</div>'
  }
  const minis = (xs) => '<div class="minis">' + xs.map(([v, l]) => '<div><b class="num">' + v + '</b><small>' + l + '</small></div>').join('') + '</div>'
  const head2 = (app, sub) => '<div class="ah"><h3 class="h5"><i style="background:' + COL[app] + '"></i>' + NAME[app] + '</h3><span class="mono lab">' + fmt(APP[app].total_records) + ' records</span></div><p class="small sub">' + sub + '</p>'
  const chanLabel = (l) => {
    const m = /^channel-(\d+) \(name withheld\)$/.exec(l)
    return m ? '<span class="redact" title="Channel name withheld">Withheld · ' + m[1] + '</span>' : esc(l)
  }
  const ex = D.extras, rt = APP.slack.record_types, gr = APP.github.record_types, PRIO = { 0: 'No priority', 1: 'Urgent', 2: 'High', 3: 'Medium', 4: 'Low' }
  $('#insideGrid').innerHTML = [
    head2('slack', fmt(sl.threads) + ' threads, ' + fmt(sl.files) + ' files and ' + fmt(sl.users) + ' user accounts. Over half the volume is bots.') +
      '<h4>Conversations by type</h4>' + stack('slack', [['Public channels', sl.channels_public], ['Private channels', sl.channels_private], ['DMs', sl.dms], ['Group DMs', sl.group_dms]]) +
      '<h4>Message kinds</h4>' + stack('slack', [['Bot messages', rt.bot_message], ['Messages', rt.message], ['Thread replies', rt.thread_reply]]) +
      '<h4>Busiest channels</h4>' + blist('slack', ex.top_channels.slice(0, 10).map((c) => [c.label, c.messages]), chanLabel) +
      minis([[fmt(ex.slack_dm_messages), 'DM messages'], [fmt(ex.slack_group_dm_messages), 'group DM messages'], [fmt(sl.system_events_excluded), 'system events left out']]),
    head2('gmail', fmt(APP.gmail.other_counts.threads) + ' threads across the company\'s mailboxes, each message counted once by Message-ID.') +
      '<h4>Who sent it</h4>' + stack('gmail', [['From outside the company', APP.gmail.other_counts.from_external], ['From Quillfern', APP.gmail.other_counts.from_quillfern]]) +
      minis([[fmt(APP.gmail.attributed_to_persona), 'sent by a persona'], [fmt(APP.gmail.other_counts.mailbox_copies_deduped), 'mailbox copies merged'], [fmt(APP.gmail.other_counts.threads), 'threads']]) +
      '<h4>Mail by year</h4>' + blist('gmail', Object.keys(ex.records_by_year).filter((y) => y < '2026').map((y) => [y, months.reduce((s, m, i) => s + (m.startsWith(y) ? D.series.gmail[i] : 0), 0)])),
    head2('github', gh.repositories + ' repositories, ' + fmt(gh.branches) + ' branches and ' + fmt(gh.users) + ' users. Only part of the history maps to a persona.') +
      '<h4>Record kinds</h4>' + stack('github', [['Commits', gr.commit], ['Pull requests', gr.pull_request], ['Reviews', gr.review], ['PR comments', gr.pull_request_comment], ['Review comments', gr.review_comment]]) +
      '<h4>Pull requests</h4>' + stack('github', [['Merged', ex.github_pr_states.merged], ['Closed', ex.github_pr_states.closed], ['Open', ex.github_pr_states.open]]) +
      '<h4>Review verdicts</h4>' + blist('github', Object.entries(ex.github_review_states), (l) => esc(l.charAt(0) + l.slice(1).toLowerCase().replace('_', ' '))),
    head2('linear', fmt(APP.linear.total_records) + ' issues in ' + APP.linear.other_counts.teams + ' teams and ' + APP.linear.other_counts.projects + ' projects, from 2021 on.') +
      '<h4>Issues by team</h4>' + blist('linear', Object.entries(ex.linear_issues_by_team)) +
      '<h4>Priority</h4>' + stack('linear', Object.entries(ex.linear_priority_mix).sort((a, b) => a[0] - b[0]).map(([k, v]) => [PRIO[k], v]).sort((a, b) => b[1] - a[1])) +
      '<h4>Status</h4>' + blist('linear', Object.values(Object.entries(ex.linear_status_mix).reduce((m, [k, v]) => { const key = k.toLowerCase(); m[key] = m[key] || [k.charAt(0).toUpperCase() + k.slice(1), 0]; m[key][1] += v; return m }, {})).sort((x, y) => y[1] - x[1]).slice(0, 8)),
    head2('gdrive', fmt(APP.gdrive.other_counts.shared_drives) + ' shared drives and ' + APP.gdrive.other_counts.drive_users + ' Drive users. Docs and Sheets also appear here as files.') +
      '<h4>Items</h4>' + stack('gdrive', [['Files', APP.gdrive.record_types.file], ['Folders', APP.gdrive.record_types.folder]]) +
      minis([[fmt(APP.gdrive.other_counts.files_owned_by_shared_drives), 'owned by shared drives'], [fmt(APP.gdocs.total_records), 'Docs'], [fmt(APP.gsheets.total_records), 'Sheets']]) +
      '<h4>Slides</h4><p class="small" style="margin:0">The Slides app is present but empty: 0 presentations.</p>',
    '<div class="ah"><h3 class="h5"><i style="background:' + COL.gcal + '"></i>Calendar, <i style="background:' + COL.notion + '"></i>Notion, <i style="background:' + COL.contacts + '"></i>Contacts</h3></div><p class="small sub">' + fmt(APP.gcal.other_counts.calendars) + ' calendars. Only recurring calendar instances run past now; the charts leave those ' + fmt(D.after_now_calendar) + ' out.</p>' +
      minis([[fmt(APP.gcal.total_records), 'calendar events'], [fmt(APP.notion.total_records), 'Notion pages and databases'], [fmt(APP.contacts.total_records), 'contacts, undated']]) +
      '<h4>Notion</h4><p class="small" style="margin:0">' + fmt(APP.notion.other_counts.blocks) + ' blocks of content in ' + fmt(APP.notion.record_types.page) + ' pages and ' + fmt(APP.notion.record_types.database) + ' databases. Pages carry no author, so Notion is never attributed to a person.</p>' +
      '<h4>Contacts</h4><p class="small" style="margin:0">' + fmt(APP.contacts.total_records) + ' address-book entries, ' + fmt(APP.contacts.attributed_to_persona) + ' of them in the CEO\'s book. They carry no date, so they sit outside every time chart.</p>',
  ].map((h) => '<div>' + h + '</div>').join('')
  bindTip($('#insideGrid'), (e) => {
    const i = e.target.closest('[data-stack] i'); if (!i) return null
    return '<b>' + esc(i.dataset.l) + '</b><br>' + fmt(+i.dataset.v) + ' · ' + (i.dataset.v / i.dataset.t * 100).toFixed(1) + '%'
  })

  // ---------- footer ----------
  $('#caveats').innerHTML = [
    ['Attribution', 'Slack by message user, Gmail by From, Calendar by organizer, Drive, Docs and Sheets by owner, Linear by creator, GitHub by author login, then email or name.'],
    ['Notion', 'unattributed: pages have no author field. A few dozen pages carry a synthetic Jan 1 midnight date.'],
    ['GitHub', 'partial: many commits carry git identities that match no persona, so persona totals undercount code.'],
    ['Double counting', 'Docs and Sheets also appear as Drive files, so app totals count those items twice.'],
    ['Undated', fmt(D.undated) + ' contacts have no date and sit outside the time charts. ' + fmt(D.after_now_calendar) + ' recurring calendar instances dated after now are left out of them too.'],
    ['Now', 'the universe stops at 14 Jul 2025 14:21 UTC; July 2025 is a partial month. The hatched zone after now is held back and is not part of the universe.'],
    ['Teams and roles', 'from research notes, not the data: py9 has no job titles, managers or org tree. "Here at now" means seen in the six weeks before now with tenure running past it.'],
    ['Identities', 'every person is a consistent fake. Channel names and other labels that could point at a real organization are withheld.'],
    ['Network', 'the forty busiest directed pairs only, counted from Slack DMs, Slack mentions and email.'],
  ].map(([k, v]) => '<li><b>' + k + '</b> · ' + esc(v) + '</li>').join('')
  $('#genAt').textContent = 'py9 v' + D.meta.version + ' · ' + fmt(D.meta.total_records) + ' records · ' + D.meta.total_personas + ' personas · ' + D.meta.total_services + ' apps'

  // ---------- storyline trail ----------
  const TR = window.PY9_TRAILS || []
  const rich = (s) => esc(s).replace(/⟦([^⟧]+)⟧/g, '<span class="rx">$1</span>').replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/@(here|[A-Z][a-z]+ [A-Z]\. [A-Z][a-z]+)/g, '<span class="mn">@$1</span>').replace(/\n/g, '<br>')
  const tDate = (d) => +d.slice(8, 10) + ' ' + MON[+d.slice(5, 7) - 1]
  const tTime = (at) => dLabel(at.slice(0, 10)) + ' · ' + at.slice(11, 16) + ' UTC'
  const TYPE_APP = { slack: 'Slack', linear: 'Linear', github: 'GitHub' }
  let tk = TR[0] && TR[0].k, tb = 0
  const trOf = (k) => TR.find((t) => t.k === k)
  function msgHTML(x, i, arr) {
    const p = PID[x.p], pr = i > 0 && arr[i - 1]
    // same author, same branch, within 10 minutes: one header, as a reader would group it
    const cont = pr && !x.gap && pr.p === x.p && !!pr.reply === !!x.reply && Date.parse(x.at + 'Z') - Date.parse(pr.at + 'Z') < 6e5
    return (x.gap ? '<div class="gapr' + (x.reply ? ' re' : '') + '">' + x.gap + ' message' + (x.gap > 1 ? 's' : '') + ' not shown</div>' : '') +
      '<div class="msg' + (x.reply ? ' re' : '') + (cont ? ' cont' : '') + '"><span class="av" aria-hidden="true">' + initials(p.name) + '</span><div>' +
      (cont ? '' : '<div class="who"><b>' + esc(p.name) + '</b><small>' + esc(p.role) + '</small><time datetime="' + x.at + 'Z">' + tTime(x.at) + '</time></div>') +
      '<div class="tx">' + (x.quote ? (() => { const [q, ...r] = x.text.split('\n'); return '<blockquote>' + rich(q) + '</blockquote>' + rich(r.join('\n')) })() : rich(x.text)) + '</div></div></div>'
  }
  const stOk = (st) => /^(done|merged)$/i.test(st)
  function recHTML(r) {
    return '<div class="rec"><div class="rh"><span class="ref">' + esc(r.ref) + '</span><span class="st' + (stOk(r.state) ? ' ok' : '') + '">' + esc(r.state) + '</span><span class="rd">' + dLabel(r.date) + '</span></div>' +
      '<div class="rt">' + rich(r.title) + '</div>' + (r.lines.length ? '<ul>' + r.lines.map((l) => '<li>' + rich(l) + '</li>').join('') + '</ul>' : '') + '</div>'
  }
  function speakers(t, b) { const set = new Set(); (b.feat ? t.convo.msgs : b.msgs || []).forEach((x) => set.add(x.p)); set.add(b.actor); return set }
  function renderPanel() {
    const t = trOf(tk), b = t.beats[tb], app = b.app
    let h = '<div class="tp-h"><span class="app"><i style="background:' + COL[app] + '"></i>' + (TYPE_APP[app] || NAME[app]) + ' · ' + esc(b.feat ? t.convo.kind : b.type) + '</span>' +
      (app === 'slack' ? '<span class="redact">#channel withheld</span>' : '') + '<span class="when">' + dLabel(b.date) + ' · beat ' + (tb + 1) + ' of ' + t.beats.length + '</span></div>'
    if (b.feat) {
      const c = t.convo, n = c.msgs.length, gaps = c.msgs.reduce((a, x) => a + (x.gap || 0), 0) + (c.after || 0)
      h += '<h3 class="tp-t">' + esc(c.gist) + '</h3><p class="tp-sub">' + esc(b.gist) + ' · ' + n + ' messages shown' + (gaps ? ', ' + gaps + ' left out' : '') + '</p>'
      h += '<div class="msgs">' + c.msgs.map(msgHTML).join('') + (c.after ? '<div class="gapr re">' + c.after + ' later messages not shown</div>' : '') + '</div>'
    } else {
      h += '<h3 class="tp-t">' + esc(b.gist) + '</h3><p class="tp-sub">' + esc(PID[b.actor].name) + ' · ' + esc(b.type) + ' ' + esc(b.ref) + '</p>'
      if (b.items) h += '<div class="recs">' + b.items.map(recHTML).join('') + '</div>'
      if (b.msgs) h += '<p class="tp-sec">In Slack' + (b.app === 'slack' ? '' : ' around it') + ' · <span class="redact">#channel withheld</span></p><div class="msgs">' + b.msgs.map(msgHTML).join('') + (b.gap ? '<div class="gapr">' + b.gap + ' more not shown</div>' : '') + '</div>'
      if (b.note) h += '<p class="tp-note">' + esc(b.note) + '</p>'
    }
    $('#trPanel').innerHTML = h
    const sp = speakers(t, b)
    $$('#trPeople .tr-pp').forEach((el) => { el.classList.toggle('dim', !sp.has(el.dataset.id)); el.querySelector('.av').classList.toggle('sp', sp.has(el.dataset.id)) })
    $$('#trChips .trc').forEach((c, i) => c.setAttribute('aria-pressed', String(i === tb)))
  }
  function trLayout() {
    const t = trOf(tk); if (!t) return
    const inn = $('#trIn'), w = inn.clientWidth, chips = $$('#trChips .trc')
    const ds = t.beats.map((b) => b.date), a0 = ds.slice().sort()[0].slice(0, 7) + '-01', last = ds.slice().sort().pop()
    const mEnd = (() => { const y = +last.slice(0, 4), m = +last.slice(5, 7); return m === 12 ? (y + 1) + '-01-01' : y + '-' + String(m + 1).padStart(2, '0') + '-01' })()
    const T = (d) => Date.parse(d + 'T00:00:00Z'), span = T(mEnd) - T(a0), X = (d) => 6 + (T(d) - T(a0)) / span * (w - 12)
    const ib = inn.getBoundingClientRect()
    let p = ''
    chips.forEach((c, i) => {
      const r = c.getBoundingClientRect(), cx = r.left - ib.left + r.width / 2, x = X(t.beats[i].date), on = i === tb
      p += '<path d="M' + cx.toFixed(1) + ' 0V12L' + x.toFixed(1) + ' 36V40" fill="none" stroke="' + (on ? '#000' : '#C7C7C7') + '" stroke-width="1"/>'
      p += '<circle cx="' + x.toFixed(1) + '" cy="40" r="' + (on ? 4.5 : 3.5) + '" fill="' + (on ? '#000' : COL[t.beats[i].app]) + '" stroke="#F3F3F3" stroke-width="1.5"/>'
    })
    $('#trLead').innerHTML = p
    let ax = '', y = +a0.slice(0, 4), mo = +a0.slice(5, 7)
    for (let k = 0; k < 24; k++) {
      const d = y + '-' + String(mo).padStart(2, '0') + '-01'; if (T(d) >= T(mEnd)) break
      ax += '<span style="left:' + X(d).toFixed(1) + 'px">' + MON[mo - 1] + ' ' + y + '</span>'
      if (++mo > 12) { mo = 1; y++ }
    }
    $('#trAx').innerHTML = ax
  }
  // Centre the chosen beat in its sideways strip (scrollLeft only, so the page itself never jumps).
  function showBeat(smooth) {
    const s = $('#trStrip'), c = $$('#trChips .trc')[tb]; if (!c) return
    const left = c.offsetLeft + c.offsetWidth / 2 - s.clientWidth / 2
    s.scrollTo({ left: Math.max(0, left), behavior: smooth && !reduce ? 'smooth' : 'auto' })
  }
  function renderTrail(k, beat) {
    tk = k; const t = trOf(k)
    tb = beat != null ? beat : t.beats.findIndex((b) => b.feat)
    $$('#trTabs .tr-tab').forEach((b) => { const on = b.dataset.k === k; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1 })
    const apps = [...new Set(t.beats.map((b) => b.app))]
    $('#trHead').innerHTML = '<div><div class="tr-meta"><span>Slice ' + t.slice.toUpperCase() + '</span><span>Card ' + esc(t.card) + '</span><span>' + t.beats.length + ' beats</span>' +
      apps.map((a) => '<span><i style="background:' + COL[a] + '"></i>' + (TYPE_APP[a] || NAME[a]) + ' · ' + t.beats.filter((b) => b.app === a).length + '</span>').join('') + '</div>' +
      '<h3>' + rich(t.title) + '</h3><p>' + rich(t.desc) + '</p></div>'
    $('#trChips').innerHTML = t.beats.map((b, i) => '<button class="trc" type="button" data-i="' + i + '" aria-pressed="false" aria-label="Beat ' + (i + 1) + ': ' + esc(b.gist) + '">' +
      '<span class="a"><i style="background:' + COL[b.app] + '"></i>' + (TYPE_APP[b.app] || NAME[b.app]) + '</span><span class="r">' + esc(b.type) + ' · ' + tDate(b.date) + '</span><span class="g">' + esc(b.gist) + '</span>' +
      (b.feat ? '<span class="f">Conversation</span>' : '') + '</button>').join('')
    $('#trPeople').innerHTML = t.people.map((id) => { const p = PID[id]; return '<button class="tr-pp" type="button" data-id="' + id + '" aria-label="Open ' + esc(p.name) + '\'s file"><span class="av" aria-hidden="true">' + initials(p.name) + '</span><span><b>' + esc(p.name) + '</b><small>' + esc(p.role) + '</small></span></button>' }).join('')
    renderPanel(); trLayout(); showBeat(false)
  }
  if (TR.length) {
    $('#trTabs').innerHTML = TR.map((t, i) => '<button class="tr-tab" type="button" role="tab" data-k="' + t.k + '" aria-selected="false"><span class="mono"><span class="sl">' + esc(String(t.slice).toUpperCase()) + '</span>' + String(i + 1).padStart(2, '0') + ' · ' + t.beats.length + ' beats</span><b>' + esc(t.tab) + '</b></button>').join('')
    $('#trTabs').addEventListener('click', (e) => { const b = e.target.closest('.tr-tab'); if (b) renderTrail(b.dataset.k) })
    $('#trTabs').addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
      const i = TR.findIndex((t) => t.k === tk), j = (i + (e.key === 'ArrowRight' ? 1 : TR.length - 1)) % TR.length
      renderTrail(TR[j].k); $('#trTabs .tr-tab[data-k="' + TR[j].k + '"]').focus()
    })
    $('#trChips').addEventListener('click', (e) => { const c = e.target.closest('.trc'); if (!c) return; tb = +c.dataset.i; renderPanel(); trLayout(); showBeat(true) })
    $('#trPeople').addEventListener('click', (e) => { const b = e.target.closest('.tr-pp'); if (b) openDrawer(b.dataset.id, b) })
    renderTrail(tk)
    document.fonts.ready.then(() => showBeat(false))
    onSize($('#trIn'), trLayout)
    $('#trStrip').addEventListener('scroll', trLayout, { passive: true })
  } else $('#trail').hidden = true

  // ---------- nav ----------
  // #matrix isn't in the nav but is watched too, so it clears the underline.
  const links = $$('.nav ul a'), secs = $$('#numbers, main > section')
  const navIO = new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) links.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)) })
  }, { rootMargin: '-45% 0px -50% 0px' })
  secs.forEach((s) => navIO.observe(s))
})()

