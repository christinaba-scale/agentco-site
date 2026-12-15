/* PY9 component library core: shared helpers, brand tokens and the derived data model.
 * Every component registers on window.PY9C as { title, desc, sig, render(el, data, opts) -> { update, destroy, ... } }.
 * Components append their markup into el and remove it on destroy; element ids must stay unique per page.
 *
 * Theme: PY9C.theme (page-wide) merged under opts.theme (per mount, wins); read at mount, so change it then update().
 * Colours are '#RRGGBB'. Defaults are the landing page's own values (THEME_DEFAULT):
 *   ink #000 · ink80 #212121 · inkSoft #575757 · grey60 #929292 · grey80 #C7C7C7 · line #EAEAEA   (text, bars, rules)
 *   ground #F3F3F3 (panel; chart label knockouts) · paper #FFF · data #598DD2 (heat cells, rhythm)
 *   band #193A29 · bandInk #FFF (terrain floor and ink) · highlight: null = the selected app's colour
 *   palette: null (Labs colours) | ['#..', ...] by app rank | { slack: '#..' } by app | '#..' one colour, apps
 *   told apart by tint toward ground (bandInk/band on the terrain)
 * A mount given a theme also sets the matching CSS vars on its el (--ink, --ink-80, --ink-soft, --grey-60, --grey-80,
 * --line, --ground, --paper, --data) for its DOM parts; rules in styles.css that hard-code #000/#fff do not follow. */
;(function () {
  const C = (window.PY9C = window.PY9C || {})

  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const fmt = (n) => Math.round(n).toLocaleString('en-US')
  const kfmt = (n) => (n >= 10000 ? Math.round(n / 1000) + 'k' : n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(n))
  const mLabel = (m) => MON[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4)
  const dLabel = (d) => +d.slice(8, 10) + ' ' + MON[+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4)
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const rgba = (h, a) => 'rgba(' + [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(',') + ',' + a + ')'
  const initials = (n) => { const w = n.split(' '); return (w[0][0] + w[w.length - 1][0]).toUpperCase() }
  const tipRow = (c, label, v) => '<tr><td><i style="background:' + c + '"></i>' + label + '</td><td>' + v + '</td></tr>'
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const NOW = '2025-07-14', NOW_M = '2025-07'

  // Brand 2.0 surfaces plus one fixed Scale Labs colour per app, in categorical order by record count.
  const BRAND = { white: '#FFFFFF', ground: '#F3F3F3', ink: '#000000', evergreen: '#193A29', atlas: '#273252', tan: '#A8927C', grey: ['#212121', '#575757', '#929292', '#C7C7C7', '#EAEAEA'] }
  const PALETTE = ['#E27553', '#65C2B9', '#598DD2', '#D1B745', '#A37CAD', '#E072AF', '#6FCBEF', '#79C96E', '#8D86E8', '#E09A3B', '#E39CAB']
  const THEME_DEFAULT = { ink: '#000000', ink80: '#212121', inkSoft: '#575757', grey60: '#929292', grey80: '#C7C7C7', line: '#EAEAEA', ground: '#F3F3F3', paper: '#FFFFFF', data: '#598DD2', band: '#193A29', bandInk: '#FFFFFF', highlight: null, palette: null }
  C.theme = Object.assign({}, THEME_DEFAULT, C.theme)
  const CSS_VAR = { ink: '--ink', ink80: '--ink-80', inkSoft: '--ink-soft', grey60: '--grey-60', grey80: '--grey-80', line: '--line', ground: '--ground', paper: '--paper', data: '--data' }
  const hexMix = (a, b, t) => '#' + [1, 3, 5].map((i) => { const x = parseInt(a.slice(i, i + 2), 16), y = parseInt(b.slice(i, i + 2), 16); return Math.round(x + (y - x) * t).toString(16).padStart(2, '0') }).join('').toUpperCase()
  // the theme for one mount; with an el, keys that differ from the defaults go onto it as CSS vars
  function themeFor(opts, el) {
    const t = Object.assign({}, THEME_DEFAULT, C.theme, opts && opts.theme)
    if (el) {
      const mine = new Set((el.dataset.py9Vars || '').split(' ').filter(Boolean))
      Object.entries(CSS_VAR).forEach(([k, v]) => {
        if (t[k] !== THEME_DEFAULT[k]) { el.style.setProperty(v, t[k]); mine.add(v) } else if (mine.delete(v)) el.style.removeProperty(v)
      })
      if (mine.size) el.dataset.py9Vars = [...mine].join(' '); else delete el.dataset.py9Vars
    }
    return t
  }
  // app -> colour for a theme; ground is what single-colour tints fade toward
  function colors(M, t, ground) {
    const pal = t.palette
    if (!pal) return M.COL
    const names = M.APPS.map((a) => a.name), n = names.length
    if (typeof pal === 'string') return Object.fromEntries(names.map((a, i) => [a, hexMix(ground || t.ground, pal, 1 - 0.6 * i / Math.max(1, n - 1))]))
    return Object.fromEntries(names.map((a, i) => [a, (Array.isArray(pal) ? pal[i % pal.length] : pal[a]) || M.COL[a]]))
  }
  const NAME = { slack: 'Slack', gmail: 'Gmail', github: 'GitHub', gdrive: 'Drive', gcal: 'Calendar', notion: 'Notion', linear: 'Linear', contacts: 'Contacts', gsheets: 'Sheets', gdocs: 'Docs', gslides: 'Slides' }
  const STATUS = { here: 'Here at now', gone: 'Gone by now', after: 'After now' }
  const TEAM_L = { '—': 'Unknown' }
  // tenures are drawn and labelled only up to now: end dates after the cut stay held back
  const tenureEnd = (p) => (p.end && p.end < NOW ? p.end : NOW)
  const tenureLabel = (p, f) => (!p.start ? null : p.start > NOW ? 'starts after now' : f(p.start) + ' – ' + (p.end && p.end < NOW ? f(p.end) : 'now'))
  const status = (p) => (!p.total ? 'after' : p.last >= '2025-06-01' && (p.end || '') >= NOW ? 'here' : 'gone')
  const ARROW = '<svg viewBox="0 0 17 16" width="17" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 8h14M9 2l6 6-6 6"/></svg>'

  // ---------- tooltip: one shared #tip per page ----------
  const tipEl = () => document.getElementById('tip') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'tip', role: 'tooltip' }))
  function showTip(html, x, y) {
    const tip = tipEl()
    tip.innerHTML = html; tip.classList.add('on')
    const w = tip.offsetWidth, h = tip.offsetHeight
    let L = x + 16, T = y + 18
    if (L + w > innerWidth - 8) L = x - 16 - w
    if (T + h > innerHeight - 8) T = y - 14 - h
    tip.style.left = Math.max(8, L) + 'px'; tip.style.top = Math.max(8, T) + 'px'
  }
  const hideTip = () => { const t = document.getElementById('tip'); if (t) t.classList.remove('on') }

  // ---------- canvas sizing ----------
  function prep(cv) {
    const r = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight
    if (!w || !h) return null
    if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r) }
    const g = cv.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h)
    return { g, w, h }
  }

  // ---------- lifecycle: listeners, observers and timers a component can drop in one call ----------
  function life() {
    const offs = []
    let dead = false
    const L = {
      on(t, type, f, o) { t.addEventListener(type, f, o); offs.push(() => t.removeEventListener(type, f, o)); return f },
      tip(el, fn, onLeave) {
        L.on(el, 'pointermove', (e) => { const h = fn(e); h ? showTip(h, e.clientX, e.clientY) : hideTip() })
        L.on(el, 'pointerleave', () => { hideTip(); onLeave && onLeave() })
      },
      size(el, f) {
        const ro = new ResizeObserver(() => f()); ro.observe(el); offs.push(() => ro.disconnect())
        if (document.fonts) document.fonts.ready.then(() => { if (!dead) f() })
      },
      io(el, f, o) { const io = new IntersectionObserver(f, o); io.observe(el); offs.push(() => io.disconnect()); return io },
      add(f) { offs.push(f) },
      dispose() { dead = true; offs.splice(0).reverse().forEach((f) => f()); hideTip() },
    }
    return L
  }
  // Appends html into el and returns the new top-level nodes plus a scoped query helper.
  function mount(el, html, cls) {
    if (cls) cls.split(' ').forEach((c) => el.classList.add(c))
    const before = el.lastChild
    el.insertAdjacentHTML('beforeend', html)
    const nodes = []
    for (let n = before ? before.nextSibling : el.firstChild; n; n = n.nextSibling) nodes.push(n)
    const $ = (s) => el.querySelector(s)
    const $$ = (s) => [...el.querySelectorAll(s)]
    return { nodes, $, $$, remove: () => nodes.forEach((n) => n.remove()) }
  }
  // Standard handle: destroy drops listeners and markup; update(data, opts) re-renders with merged opts.
  function component(def) {
    C[def.name] = Object.assign(def, {
      render(el, data, opts) {
        let cur = { data: data || window.PY9, opts: Object.assign({}, opts) }, inst = def.mount(el, cur.data, cur.opts)
        const api = {
          update(d, o) { inst.destroy(); cur = { data: d || cur.data, opts: Object.assign({}, cur.opts, o) }; inst = def.mount(el, cur.data, cur.opts); Object.assign(api, inst.api || {}); return api },
          destroy() { inst.destroy() },
        }
        return Object.assign(api, inst.api || {})
      },
    })
  }

  // ---------- derived model, cached per data object ----------
  const cache = new WeakMap()
  function model(D) {
    if (cache.has(D)) return cache.get(D)
    const APPS = D.apps.slice().sort((a, b) => b.total_records - a.total_records)
    const COL = {}; APPS.forEach((a, i) => { COL[a.name] = PALETTE[i] })
    const APP = Object.fromEntries(D.apps.map((a) => [a.name, a]))
    const months = D.months, NM = months.length
    const DATED = APPS.map((a) => a.name).filter((n) => D.series[n] && D.series[n].some((v) => v > 0))
    const total = months.map((_, i) => DATED.reduce((s, a) => s + D.series[a][i], 0))
    const P = D.personas, PID = Object.fromEntries(P.map((p) => [p.id, p]))
    // shared month axis: the universe's months plus the held-back tail to Mar 2026
    const SM = months.concat(D.tail.months.filter((m) => m <= '2026-03')), SN = SM.length
    const at = (d) => { const y = +d.slice(0, 4), m = +d.slice(5, 7), dd = d.length > 7 ? +d.slice(8, 10) : 1; return Math.max(0, Math.min(SN, (y - 2018) * 12 + m - 2 + (dd - 1) / 31)) }
    const seenEnd = (p) => (p.last > NOW ? NOW : p.last)
    const activeIn = (p, a, b) => !!p.first && p.first.slice(0, 7) <= b && seenEnd(p).slice(0, 7) >= a
    const tenureIn = (p, a, b) => !!p.start && p.start.slice(0, 7) <= b && (p.end || '9').slice(0, 7) >= a
    // S1–S4 are the published slice universes py9-s1..s4; S5 is py9 itself. Persona lists are each slice's own.
    const SLICE_TXT = {
      s1: ['Early card era', 'Three years in, a six-person core runs the charge-card product: the CEO, two engineers, a product and operations lead, growth and support. Linear is not in use yet.'],
      s2: ['Near the card-era peak', 'The team is close to its largest, with 14 people posting in Slack that month. Underwriting, sales and risk, and growth hires have joined the founding core.'],
      s3: ['Just past the peak', 'Three months after the busiest month in the data (Jan 2023). The CTO and a CRO work alongside the CEO, with underwriting and customer success on the card product.'],
      s4: ['Eve of the shutdown', 'Eight days before the card platform is shut down: the two founders, the CRO, the product and operations lead and three engineers, two of whom have just sent their last records.'],
      s5: ['The rebuild, now', 'The main universe. The AI FP&A co-pilot at the rebuild\'s smallest point: the two founders, four engineers (one on a work trial) and two design contractors.'],
    }
    const SLICES = D.slices.map((x, i) => Object.assign({}, x, { label: 'S' + (i + 1), day: x.cut.slice(0, 10), x: at(x.cut.slice(0, 10)), name: SLICE_TXT[x.k][0], text: SLICE_TXT[x.k][1], set: new Set(x.personas) }))
    const SL = Object.fromEntries(SLICES.map((x) => [x.k, x]))
    const rank = P.filter((p) => p.total).sort((a, b) => b.total - a.total).map((p) => p.id)
    const mixBar = (p) => { const t = p.total || 1; return Object.entries(p.apps).sort((a, b) => b[1] - a[1]).map(([a, v]) => '<i style="width:' + (v / t * 100) + '%;background:' + COL[a] + '"></i>').join('') }
    const m = { D, APPS, COL, APP, months, NM, DATED, total, P, PID, SM, SN, at, nowX: at(NOW), seenEnd, activeIn, tenureIn, SLICES, SL, rank, mixBar, edges: D.extras.interaction_graph_top40 }
    cache.set(D, m)
    return m
  }

  Object.assign(C, { MON, fmt, kfmt, mLabel, dLabel, esc, rgba, initials, tipRow, reduce, NOW, NOW_M, tenureEnd, tenureLabel, BRAND, PALETTE, THEME_DEFAULT, themeFor, colors, hexMix, NAME, STATUS, TEAM_L, status, ARROW, showTip, hideTip, prep, life, mount, component, model })
})()
