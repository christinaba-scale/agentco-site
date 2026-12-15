/* timeline: eras, slices and monthly volume on one month axis with one crosshair and readout, then the people list. */
;(function () {
  const C = window.PY9C
  const { fmt, kfmt, mLabel, dLabel, esc, rgba, initials, tipRow, MON, NAME, STATUS, TEAM_L, NOW, NOW_M, status, showTip, hideTip, prep } = C
  const HTML = `
      <div class="tl-read" id="tlRead" aria-live="polite">
        <div class="rd rd-m"><span class="mono" id="rdML">All months</span><b id="rdM"></b><small id="rdMS"></small></div>
        <div class="rd"><span class="mono">Records</span><b class="num" id="rdR"></b><small id="rdRS"></small></div>
        <div class="rd"><span class="mono">People active</span><b class="num" id="rdP"></b><small id="rdPS"></small></div>
        <div class="rd rd-s"><span class="mono">By app</span><span class="rd-mix" id="rdMix"></span><span class="rd-top" id="rdTop"></span></div>
        <div class="rd rd-e"><span class="mono" id="rdEL">Era</span><b class="rd-et" id="rdE"></b><p id="rdET"></p><button class="chip rd-go" type="button" id="rdGo" aria-hidden="true" tabindex="-1">See more →</button></div>
      </div>
      <div class="tl-fl" id="tlFl">
        <div class="slc" role="group" aria-label="Time slice: where the universe is cut" id="tlSlice"><span class="mono">Slice</span></div>
        <span class="sep" aria-hidden="true"></span>
        <div class="tl-apps" id="tlApps" role="group" aria-label="Apps: hover to preview one, click to keep only it, click again to hide it"></div>
      </div>
      <div class="tl-tracks" id="tlTracks">
        <div class="tl-under" id="tlUnder" aria-hidden="true"></div>
        <div class="tk tk-rail">
          <div class="tk-h"><span class="mono lab">Eras · events</span><button class="chip clr" type="button" id="eraClear" hidden>Clear era ✕</button></div>
          <div class="tk-p">
            <div class="ev mono" id="tlEv"></div>
            <svg class="lead-l" id="tlLead" aria-hidden="true"></svg>
            <div class="segs" id="tlSegs" role="group" aria-label="Eras: click one to highlight its months"></div>
            <div class="slm mono" id="tlSlm" role="group" aria-label="Slice cuts on the rail"></div>
          </div>
        </div>
        <div class="tk tk-vol">
          <div class="tk-h"><span class="mono lab">Records per month</span><div class="chips lens" role="group" aria-label="Chart lens" id="tlLens"><button class="chip" type="button" data-v="total" aria-pressed="true">Total</button><button class="chip" type="button" data-v="stack" aria-pressed="false">By app</button><button class="chip" type="button" data-v="share" aria-pressed="false">Share</button></div><small id="volNote"></small></div>
          <div class="tk-p"><canvas class="vol-c" id="volC" role="img" aria-label="Monthly records from February 2018 to July 2025, as a total, stacked by app, or as each app's share; the months after now are held back."></canvas></div>
        </div>
        <div class="tk tk-ax"><div class="tk-h"></div><div class="tk-p"><div class="tl-axis mono" data-axis></div></div></div>
        <div class="tl-ov" id="tlOv" aria-hidden="true"><div class="cuth" id="cutH"><span class="mono" id="cutL"></span></div><div class="dim" id="dimL"></div><div class="dim" id="dimR"></div><div class="xh" id="xh"><span class="mono" id="xhT"></span></div></div>
      </div>
      <div class="tk tk-tools" id="time-people">
        <div class="tk-h"><span class="mono lab">People</span><span class="mono" id="pCount"></span></div>
        <div class="tk-p tools-p">
          <label class="sel"><span class="mono">Team</span><select id="fTeam" aria-label="Filter by team"></select></label>
          <div class="chips" role="group" aria-label="Filter by status at now" id="fStatus"></div>
          <label class="sel"><span class="mono">Sort</span><select id="fSort" aria-label="Sort people"><option value="first">First seen</option><option value="records">Records</option><option value="name">Name</option></select></label>
        </div>
      </div>
      <div class="plist-w" id="plistW">
        <div class="prow hd mono" aria-hidden="true">
          <span>Person · role</span>
          <span><span class="span-ax" id="spanAx"></span></span>
          <span style="text-align:right">Records</span><span class="hm" id="hmHead"></span>
        </div>
        <div class="plist" id="plist"></div>
        <button class="btn quiet more" type="button" id="pMore" hidden>Show everyone</button>
      </div>
`
  const ERAS_OF = (at, nowX, SN) => [
    { k: 'pre', name: 'Before the card era', a: '2018-02', b: '2018-03', x0: 0, x1: at('2018-04'), range: 'Feb – Mar 2018', text: 'The first records, two months before the card product starts.' },
    { k: 'card', name: 'Card era', a: '2018-04', b: '2024-03', x0: at('2018-04'), x1: at('2024-04-15'), range: 'Apr 2018 – Mar 2024', short: 'Apr 2018 – Mar 2024', text: 'A small remote fintech builds a corporate charge-card and banking product. Slack carries 5–7k messages a month at the peak, and 2022–23 are the busiest years in the data.' },
    { k: 'wind', name: 'Wind-down', a: '2024-04', b: '2024-10', x0: at('2024-04-15'), x1: at('2024-11'), range: '15 Apr – Oct 2024', short: 'Apr – Oct 2024', text: 'The CEO shuts the card platform down on 15 April and lays off most of the team the next day. Monthly volume falls by more than half; the two founders and one engineer stay.' },
    { k: 'rebuild', name: 'Rebuild', a: '2024-11', b: '2025-07', x0: at('2024-11'), x1: nowX, range: 'Nov 2024 – 14 Jul 2025', short: 'Nov 2024 – Jul 2025', text: 'First an AI bookkeeper, then by May 2025 an AI FP&A co-pilot over customers\' accounting data. New engineers arrive and the CEO runs outbound from extra mailboxes.' },
    { k: 'after', name: 'Held back', a: '2025-08', b: '2026-03', x0: nowX, x1: SN, range: 'After 14 Jul 2025', short: 'Aug 2025 on', text: 'The universe stops at now, at the rebuild\'s smallest point: eight people, six employees and two design contractors. Everything after this moment is cut.' },
  ]

  C.component({
    name: 'timeline',
    title: 'Timeline',
    desc: 'Readout on top, one filter row (slice cuts with S1–S2 starred open source, app chips, chart lens), eras rail, records per month (total, by app, share) and a people list with an active-when strip and person × app heat cells, all driven by one crosshair.',
    sig: "PY9C.timeline.render(el, PY9, { slice: 's5', onPerson(id, fromEl), onConversation(sliceKey, fromEl), hasConversation(sliceKey) }) -> { update, destroy, setSlice(k), slice() }",
    mount(el, D, opts) {
      const M = C.model(D), L = C.life(), mt = C.mount(el, HTML, 'tl'), { $, $$ } = mt
      const { months, NM, P, PID, APP, APPS, DATED, total, SM, SN, at, nowX, seenEnd, activeIn, tenureIn, SLICES, SL } = M
      const T = C.themeFor(opts, el), COL = C.colors(M, T)
      // without onPerson the people rows are plain rows: no button, pointer or "Open" label
      const onPerson = opts.onPerson || (() => {}), rowTag = opts.onPerson ? 'button' : 'div'
      const reduce = C.reduce
      const head = SM.map((m) => (m > NOW_M ? 0 : P.filter((p) => activeIn(p, m, m)).length))
      const headMax = Math.max(...head), seenN = P.filter((p) => p.first).length
      const ERAS = ERAS_OF(at, nowX, SN)
      const ERA = Object.fromEntries(ERAS.map((e) => [e.k, e]))
      let slice = SL[opts.slice] || SL.s5
      // S1 and S2 are being released as open source
      const OPEN = new Set(['s1', 's2'])
      const hereAt = (p) => slice.set.has(p.id)
      const eraOf = (m) => ERAS.find((e) => m >= e.a && m <= e.b)
      const EVENTS = [
        { x: at('2024-04-15'), label: 'Shutdown · 15 Apr 2024' },
        { x: at('2024-11'), label: 'Rebuild · Nov 2024' },
        { x: at('2025-05'), label: 'FP&A co-pilot · May 2025' },
        { x: nowX, label: 'Now · 14 Jul 2025', k: true, now: true },
      ]
      function syncEvents() {
        const keep = EVENTS.filter((e) => !e.cut)
        EVENTS.length = 0; EVENTS.push(...keep)
        EVENTS.find((e) => e.now).k = slice.k === 's5'
        if (slice.k !== 's5') EVENTS.push({ x: slice.x, label: slice.label + ' cut · ' + dLabel(slice.day), k: true, cut: true })
        EVENTS.sort((a, b) => a.x - b.x)
      }
      syncEvents()
      const tl = el, tracks = $('#tlTracks'), under = $('#tlUnder'), ov = $('#tlOv'), xh = $('#xh')
      const off = new Set()
      let pin = null, iso = null
      let onVol = false, lens = 'total', hov = -1, sel = null
      const pct = (x) => (x / SN * 100) + '%'
      const visApps = () => (iso ? [iso] : pin ? [pin] : DATED.filter((a) => !off.has(a)))

      // structure that only depends on the axis: year lines, hatch, event lines, axis labels, era segments
      under.innerHTML = SM.map((m, i) => (m.endsWith('-01') ? '<span class="yr" style="left:' + pct(i) + '"></span>' : '')).join('')
      const evLines = () => { $$('#tlOv .evl').forEach((x) => x.remove()); $('#cutH').insertAdjacentHTML('afterend', EVENTS.map((e) => '<span class="evl' + (e.k ? ' k' : '') + '" style="left:' + pct(e.x) + '"></span>').join('')) }
      evLines()
      $$('[data-axis]').forEach((x) => { x.innerHTML = SM.map((m, i) => (m.endsWith('-01') ? '<span style="left:' + pct(i) + '">' + m.slice(0, 4) + '</span>' : '')).join('') })
      $('#tlSegs').innerHTML = ERAS.map((e) => e.k === 'pre'
        ? '<span class="es pre" style="left:' + pct(e.x0) + ';width:' + pct(e.x1 - e.x0) + '" title="' + e.range + ': ' + esc(e.text) + '"></span>'
        : '<button class="es ' + e.k + '" type="button" data-era="' + e.k + '" aria-pressed="false" style="left:' + pct(e.x0) + ';width:' + pct(e.x1 - e.x0) + '" title="' + e.name + ' · ' + e.range + '">' + e.name + (e.k === 'card' ? ' · Apr 2018 – Apr 2024' : '') + '</button>').join('') +
        '<span class="notch" style="left:' + pct(at('2025-05')) + '" title="FP&amp;A co-pilot · May 2025"></span>'
      const evPills = () => { $('#tlEv').innerHTML = EVENTS.map((e) => '<span' + (e.k ? ' class="k"' : '') + '>' + e.label + '</span>').join('') }
      evPills()
      $('#tlSlice').insertAdjacentHTML('beforeend', SLICES.map((x) => '<button type="button" data-s="' + x.k + '" aria-pressed="' + (x === slice) + '"' + (OPEN.has(x.k) ? ' aria-label="' + x.label + ', open source">' + x.label + '<span class="os" aria-hidden="true">★</span><span class="os-tip" aria-hidden="true">Open source</span>' : ' title="' + x.label + ' · cut ' + dLabel(x.day) + ' · ' + x.personas.length + ' people">' + x.label) + '</button>').join(''))
      $('#tlSlm').innerHTML = SLICES.map((x) => '<button type="button" data-s="' + x.k + '" aria-pressed="' + (x === slice) + '" style="left:' + pct(x.x) + '" title="' + x.label + ' · cut ' + dLabel(x.day) + '">' + x.label + '</button>').join('')

      // event labels share one row: pack right to left so none overlap, then join each to its line with an elbow leader
      function layout() {
        const tb = tracks.getBoundingClientRect(), sb = $('#tlSegs').getBoundingClientRect()
        ;[under, ov].forEach((x) => { x.style.left = (sb.left - tb.left) + 'px'; x.style.width = sb.width + 'px'; x.style.top = (sb.top - tb.top) + 'px' })
        $$('#tlSegs .es[data-era]').forEach((s) => s.classList.toggle('tight', s.scrollWidth > s.clientWidth + 1))
        $$('[data-axis] span').forEach((s) => { s.style.visibility = s.offsetLeft + s.offsetWidth > sb.width + 2 ? 'hidden' : '' })
        const w = sb.width, ev = $('#tlEv'), spans = [...ev.children], lead = $('#tlLead')
        $('#cutL').style.top = ($('#volC').getBoundingClientRect().top - ov.getBoundingClientRect().top + 8) + 'px'
        if (!w || !ev.offsetParent) return
        let limit = w, paths = ''
        EVENTS.map((e, i) => ({ e, i, x: Math.round(e.x / SN * w) + 0.5 })).reverse().forEach(({ e, i, x }) => {
          const sw = spans[i].offsetWidth, right = Math.min(x + sw / 2, limit), left = right - sw
          limit = left - 6
          spans[i].style.left = left + 'px'
          const ax = Math.max(left + 12, Math.min(right - 12, x))
          paths += '<path d="M' + ax + ' 0V6L' + x + ' 22" fill="none" stroke="' + (e.k ? T.ink : T.inkSoft) + '" stroke-width="1"' + (e.k ? '' : ' stroke-dasharray="2 3"') + '/>'
        })
        lead.innerHTML = paths
      }

      const ico = (a) => '<span class="ai" aria-hidden="true">' + ((C.ICONS || {})[a] || '<i style="background:' + COL[a] + '"></i>') + '</span>'
      // apps: hover previews one app alone; 1st click keeps only it, 2nd click hides it, 3rd brings it back
      $('#tlApps').innerHTML = '<button class="chip" type="button" data-a="" aria-pressed="true">All apps</button>' +
        DATED.map((a) => '<button class="chip" type="button" data-a="' + a + '" aria-pressed="false">' + ico(a) + NAME[a] + '</button>').join('')
      // S5 keeps the full totals (incl. a few calendar records after now); S1–S4 count dated records up to their cut
      function legendNums() {
        const s5 = slice.k === 's5'
        $$('#tlApps .chip[data-a]').forEach((b) => {
          const a = b.dataset.a; if (!a) return
          const n = s5 ? APP[a].total_records : slice.by_app[a] || 0
          b.title = NAME[a] + ' · ' + (n ? fmt(n) : 'no') + ' records ' + (s5 ? 'in all' : 'to ' + slice.label) + (s5 ? ' · ' + Math.round(APP[a].attributed_to_persona / APP[a].total_records * 100) + '% tied to a person' : '')
          b.classList.toggle('none', !n)
        })
        $('#volNote').textContent = 'Contacts (' + fmt(APP.contacts.total_records) + ') are undated; Slides is empty'
      }
      function syncApps() {
        $$('#tlApps .chip').forEach((b) => {
          const a = b.dataset.a
          if (!a) return b.setAttribute('aria-pressed', String(!off.size && !pin))
          b.classList.toggle('off', off.has(a) && pin !== a); b.classList.toggle('pin', pin === a); b.classList.toggle('iso', iso === a && pin !== a)
          b.setAttribute('aria-pressed', String(pin ? pin === a : !off.has(a)))
        })
        drawVol(); readout()
      }
      function setApp(a) {
        if (!a) { off.clear(); pin = null }
        else if (pin === a) { pin = null; if (off.size < DATED.length - 1) off.add(a) }
        else if (off.has(a) && !pin) off.delete(a)
        else { pin = a; off.delete(a) }
        iso = null; syncApps()
      }
      const isoApp = (a) => { if (iso !== a) { iso = a; syncApps() } }
      L.on($('#tlApps'), 'click', (e) => { const b = e.target.closest('[data-a]'); if (b) setApp(b.dataset.a) })
      L.on($('#tlApps'), 'pointerover', (e) => { const b = e.target.closest('[data-a]'); if (e.pointerType !== 'touch') isoApp(b && b.dataset.a ? b.dataset.a : null) })
      L.on($('#tlApps'), 'pointerleave', () => isoApp(null))
      L.on($('#tlLens'), 'click', (e) => {
        const b = e.target.closest('.chip'); if (!b) return
        lens = b.dataset.v
        $$('#tlLens .chip').forEach((x) => x.setAttribute('aria-pressed', String(x === b)))
        drawVol()
      })

      // ---- volume layer ----
      const peakI = total.indexOf(Math.max(...total))
      function drawVol() {
        const c = prep($('#volC')); if (!c) return
        const { g, w, h } = c, bw = w / SN, top = 22, base = h - 1, act = visApps(), share = lens === 'share'
        const sums = months.map((_, i) => act.reduce((s, a) => s + D.series[a][i], 0)), mx = Math.max(1, ...sums)
        const step = mx > 12000 ? 5000 : mx > 3000 ? 1000 : mx > 600 ? 250 : 50, ymax = share ? 1 : Math.ceil(mx / step) * step
        const Y = (v) => base - (v / ymax) * (base - top)
        const ticks = share ? [0.25, 0.5, 0.75, 1] : Array.from({ length: Math.round(ymax / step) }, (_, k) => (k + 1) * step).filter((v, k, a) => a.length <= 6 || k % 2 === 1)
        g.font = '11px "Aeonik Mono", monospace'; g.textBaseline = 'bottom'
        ticks.forEach((v) => { g.fillStyle = T.line; g.fillRect(0, Math.round(Y(v)), w, 1) })
        const gapw = bw > 6 ? 1.5 : 0.75
        months.forEach((_, i) => {
          const x = i * bw + gapw / 2, bwid = Math.max(1, bw - gapw)
          if (lens === 'total') {
            const y = Y(sums[i]); g.fillStyle = i === hov ? T.ink : i === peakI && act.length === DATED.length ? T.ink80 : T.grey60
            g.fillRect(x, y, bwid, base - y); return
          }
          let acc = 0
          act.forEach((a) => {
            const v = share ? (sums[i] ? D.series[a][i] / sums[i] : 0) : D.series[a][i]; if (!v) return
            const y0 = Y(acc), y1 = Y(acc + v); acc += v
            g.fillStyle = hov >= 0 && i !== hov ? rgba(COL[a], 0.55) : COL[a]; g.fillRect(x, y1, bwid, y0 - y1)
          })
        })
        ticks.forEach((v) => { const t = share ? Math.round(v * 100) + '%' : kfmt(v), y = Math.round(Y(v)); g.fillStyle = rgba(T.ground, 0.88); g.fillRect(0, y - 15, g.measureText(t).width + 6, 14); g.fillStyle = T.inkSoft; g.fillText(t, 3, y - 3) })
        g.fillStyle = T.ink; g.fillRect(0, base, slice.x * bw, 1)
        g.fillStyle = T.grey80; g.fillRect(slice.x * bw, base, w - slice.x * bw, 1)
        if (lens === 'total' && act.length === DATED.length && hov < 0) {
          const t = 'PEAK · ' + mLabel(months[peakI]).toUpperCase() + ' · ' + fmt(total[peakI]), tw = g.measureText(t).width, px = peakI * bw + bw / 2
          g.fillStyle = T.ink80; g.textAlign = 'left'; g.fillText(t, Math.max(4, px - bw / 2 - 8 - tw), Y(total[peakI]) + 12)
        }
        g.textAlign = 'left'
      }


      // ---- people list ----
      const TEAMS = ['Exec', 'Engineering', 'Design', 'Growth', 'Ops', 'Sales', 'Finance', 'CX', '—']
      let fTeam = 'All', fStatus = 'all', fSort = 'first', peopleAll = false
      $('#fTeam').innerHTML = '<option value="All">All · ' + P.length + '</option>' + TEAMS.map((t) => '<option value="' + t + '">' + (TEAM_L[t] || t) + ' · ' + P.filter((p) => p.team === t).length + '</option>').join('')
      const chip = (v, label, on, n) => '<button class="chip" type="button" data-v="' + v + '" aria-pressed="' + on + '">' + label + (n != null ? ' <span style="opacity:.6">' + n + '</span>' : '') + '</button>'
      const statusChips = () => { $('#fStatus').innerHTML = chip('all', 'All', fStatus === 'all') + chip('here', 'Here at ' + slice.label, fStatus === 'here', slice.personas.length) }
      statusChips()
      L.on($('#fTeam'), 'change', (e) => { fTeam = e.target.value; renderPeople() })
      L.on($('#fSort'), 'change', (e) => { fSort = e.target.value; renderPeople() })
      const group = (id, set) => L.on($(id), 'click', (e) => { const b = e.target.closest('.chip'); if (!b) return; $$(id + ' .chip').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); set(b.dataset.v); renderPeople() })
      group('#fStatus', (v) => { fStatus = v })
      const T0 = 2018, TM = 99
      const pos = (d) => { if (!d) return null; const y = +d.slice(0, 4), m = +d.slice(5, 7), dd = d.length > 7 ? +d.slice(8, 10) : 1; return Math.max(0, Math.min(100, ((y - T0) * 12 + m - 1 + (dd - 1) / 31) / TM * 100)) }
      $('#spanAx').innerHTML = [2018, 2020, 2022, 2024, 2026].map((y) => '<span style="left:' + pos(y + '-01-01') + '%">’' + String(y).slice(2) + '</span>').join('')
      // person × app heat cells, same log scale and Labs blue as the heatmap component
      const HCOLS = APPS.map((a) => a.name).filter((a) => P.some((p) => p.apps[a]))
      const hmax = Math.max(...P.flatMap((p) => Object.values(p.apps)))
      tl.style.setProperty('--hm-n', HCOLS.length)
      $('#hmHead').innerHTML = HCOLS.map((a) => '<span title="' + NAME[a] + '">' + ico(a) + '</span>').join('')
      const cells = (p) => HCOLS.map((a) => {
        const v = p.apps[a] || 0; if (!v) return '<i data-tip="cell" data-a="' + a + '"></i>'
        const al = 0.12 + 0.88 * Math.log(1 + v) / Math.log(1 + hmax)
        return '<i data-tip="cell" data-a="' + a + '"' + (al > 0.62 ? ' class="w"' : '') + ' style="background:' + rgba(T.data, al.toFixed(3)) + '">' + kfmt(v) + '</i>'
      }).join('')
      const yrLines = [2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026].map((y) => '<span class="yr" style="left:' + pos(y + '-01-01') + '%"></span>').join('')
      function renderPeople() {
        let list = P.filter((p) => (fTeam === 'All' || p.team === fTeam) && (fStatus === 'all' || hereAt(p)))
        const firstKey = (p) => p.first || p.start || '9'
        list.sort(fSort === 'name' ? (a, b) => a.name.localeCompare(b.name) : fSort === 'first' ? (a, b) => firstKey(a).localeCompare(firstKey(b)) : (a, b) => b.total - a.total)
        $('#pCount').textContent = list.length === P.length ? P.length + ' · ' + seenN + ' seen' : list.length + ' of ' + P.length
        const more = $('#pMore'), cut = !peopleAll && list.length > 20
        more.hidden = list.length <= 20; more.textContent = peopleAll ? 'Show the first 20' : 'Show all ' + list.length
        const rows = cut ? list.slice(0, 20) : list
        $('#plist').innerHTML = rows.length ? rows.map((p) => {
          const s0 = p.start && p.start <= NOW ? pos(p.start) : null, s1 = pos(C.tenureEnd(p)), f0 = pos(p.first), f1 = pos(p.last && p.last > NOW ? NOW : p.last)
          return '<' + rowTag + ' class="prow' + (opts.onPerson ? '" type="button" aria-label="Open ' + esc(p.name) : ' ro') + '" data-id="' + p.id + '">' +
            '<span class="pn"><s' + (hereAt(p) ? ' class="here"' : '') + '></s><b>' + esc(p.name) + '</b><small>' + esc(p.role) + '</small></span>' +
            '<span class="span" data-tip="span"><span class="trk"></span>' + yrLines +
            (s0 != null ? '<span class="ten" style="left:' + s0 + '%;width:' + Math.max(0.4, s1 - s0) + '%"></span>' : '') +
            (f0 != null ? '<span class="seen" style="left:' + f0 + '%;width:' + Math.max(0.4, f1 - f0) + '%"></span>' : '') +
            '<span class="nowl" style="left:' + pos(slice.day) + '%"></span></span>' +
            '<span class="pr">' + (p.total ? fmt(p.total) : '0') + '</span>' +
            '<span class="hm">' + cells(p) + '</span></' + rowTag + '>'
        }).join('') : '<p class="pempty">Nobody matches both filters.</p>'
        paint()
      }
      L.on($('#pMore'), 'click', () => { peopleAll = !peopleAll; renderPeople() })
      L.on($('#plist'), 'click', (e) => { const r = e.target.closest('.prow'); if (r) onPerson(r.dataset.id, r) })
      L.tip($('#plist'), (e) => {
        const r = e.target.closest('.prow'); if (!r) return null
        const p = PID[r.dataset.id], t = e.target.closest('[data-tip]')
        if (t && t.dataset.tip === 'cell') {
          const a = t.dataset.a, v = p.apps[a] || 0
          return '<span class="m">' + esc(p.name) + ' · ' + NAME[a] + '</span><b>' + fmt(v) + '</b> records' + (v ? ' · ' + Math.round(v / p.total * 100) + '% of theirs' : '') + '<br>' + esc(APP[a].attributed_on || '')
        }
        if (t && t.dataset.tip === 'span') return '<span class="m">' + esc(p.name) + ' · ' + esc(TEAM_L[p.team] || p.team) + ' · ' + STATUS[status(p)] + '</span>Tenure ' + (C.tenureLabel(p, dLabel) || 'unknown') + '<br>Seen ' + (p.first ? dLabel(p.first) + ' – ' + dLabel(seenEnd(p)) : 'never (no records)')
        return null
      })

      // ---- one crosshair, one readout ----
      function paint() {
        const m = hov >= 0 ? SM[hov] : null, e = !m && sel ? ERA[sel] : null
        tl.classList.toggle('lit', !!(m || e))
      }
      function agg(i0, i1) {
        const act = visApps(), by = {}
        act.forEach((a) => { by[a] = 0; for (let i = i0; i <= Math.min(i1, NM - 1); i++) by[a] += D.series[a][i] })
        return { by, sum: act.reduce((s, a) => s + by[a], 0) }
      }
      const set = (id, v) => { $(id).textContent = v }
      function readout() {
        let mL, mV, mS, r, rS, pV, pS, era, eL
        const nOn = visApps().length, filt = nOn < DATED.length ? ' · ' + (nOn === 1 ? NAME[visApps()[0]] + ' only' : nOn + ' of ' + DATED.length + ' apps') : ''
        if (hov >= 0) {
          const m = SM[hov], inU = hov < NM; era = eraOf(m); eL = 'Era'
          mL = 'Month'; mV = mLabel(m); mS = (m === NOW_M ? 'partial: to 14 Jul' : inU ? era.name : 'after now') + (slice.k !== 's5' && m > slice.day.slice(0, 7) ? ' · after the ' + slice.label + ' cut' : '')
          if (inU) {
            r = agg(hov, hov); const dv = hov > 0 ? r.sum - agg(hov - 1, hov - 1).sum : 0
            rS = (hov > 0 ? (dv >= 0 ? '+' : '−') + fmt(Math.abs(dv)) + ' vs ' + MON[(+m.slice(5, 7) + 10) % 12] : 'first month') + filt
            pV = fmt(head[hov]); pS = head[hov] === headMax ? 'the most at once' : 'of ' + seenN + ' ever seen'
          } else {
            const tv = D.tail.values[D.tail.months.indexOf(m)]
            r = null; rS = tv != null ? 'a pre-cut build counts ' + fmt(tv) + ' internal events (another measure)' : 'not in the universe'
            const tn = P.filter((p) => tenureIn(p, m, m)).length
            pV = '—'; pS = tn + ' on staff by tenure dates, no records'
          }
        } else if (sel) {
          era = ERA[sel]; eL = 'Era · selected'
          const i0 = Math.max(0, months.indexOf(era.a)), i1 = era.b > NOW_M ? NM - 1 : months.indexOf(era.b)
          mL = 'Months'; mV = era.short; mS = era.k === 'after' ? 'held back: not in the universe' : (i1 - i0 + 1) + ' months'
          if (era.k === 'after') { r = null; rS = 'nothing after now is in the universe'; pV = '—'; pS = P.filter((p) => tenureIn(p, era.a, era.b)).length + ' on staff by tenure dates' }
          else {
            r = agg(i0, i1); const hs = head.slice(i0, i1 + 1), hx = Math.max(...hs)
            rS = 'peak ' + fmt(Math.max(...months.slice(i0, i1 + 1).map((_, k) => agg(i0 + k, i0 + k).sum))) + ' in a month' + filt
            pV = fmt(P.filter((p) => activeIn(p, era.a, era.b)).length); pS = 'in the era · ' + hx + ' at once'
          }
        } else {
          const sx = slice, act = visApps(), by = {}
          act.forEach((a) => { by[a] = sx.by_app[a] || 0 })
          eL = 'Slice ' + sx.label + (sx.k === 's5' ? ' · the main universe' : ' · py9-' + sx.k); mL = 'Slice · cut'; mV = dLabel(sx.day)
          mS = sx.label + ' · ' + (Math.round(sx.x / 12 * 10) / 10) + ' years of history'
          r = { by, sum: act.reduce((t, a) => t + by[a], 0) }; rS = 'dated, up to the cut' + filt
          pV = fmt(sx.personas.length); pS = 'of ' + Object.keys(sx.last_seen).length + ' seen by then'
        }
        set('#rdML', mL); set('#rdM', mV); set('#rdMS', mS)
        set('#rdR', r ? fmt(r.sum) : '—'); set('#rdRS', rS); set('#rdP', pV); set('#rdPS', pS)
        if (r && r.sum) {
          const ord = Object.entries(r.by).filter((x) => x[1]).sort((a, b) => b[1] - a[1])
          $('#rdMix').innerHTML = ord.map(([a, v]) => '<i style="flex:' + v + ' 1 0;background:' + COL[a] + '" title="' + NAME[a] + '"></i>').join('')
          $('#rdTop').innerHTML = ord.slice(0, 3).map(([a, v]) => ico(a) + '<span>' + NAME[a] + ' ' + fmt(v) + '</span><em>' + Math.round(v / r.sum * 100) + '%</em>').join('')
        } else { $('#rdMix').innerHTML = ''; $('#rdTop').innerHTML = '<span style="grid-column:1/-1;color:' + T.grey60 + '">Held back: no records</span>' }
        // the last column follows the active slice; only an era picked on the rail (and not hovering) replaces it
        const eraCard = sel && !onVol ? ERA[sel] : null
        eL = eraCard ? 'Era · selected' : 'Slice ' + slice.label + (slice.k === 's5' ? ' · the main universe' : ' · py9-' + slice.k)
        set('#rdEL', eL)
        if (eraCard) { $('#rdE').innerHTML = esc(eraCard.name) + '<span>' + esc(eraCard.range) + '</span>'; set('#rdET', eraCard.text) }
        else { $('#rdE').innerHTML = esc(slice.name) + '<span>' + slice.label + ' · ' + dLabel(slice.day) + '</span>'; set('#rdET', slice.text) }
        // the pill keeps its space while hidden, so the readout never changes height
        const go = !eraCard && !!opts.hasConversation && opts.hasConversation(slice.k), gb = $('#rdGo')
        gb.setAttribute('aria-hidden', String(!go)); gb.tabIndex = go ? 0 : -1
        $$('#tlSegs .es[data-era]').forEach((s) => s.classList.toggle('cur', hov >= 0 && era && s.dataset.era === era.k))
      }
      function setHov(i) {
        if (i === hov) return
        hov = i; tl.classList.toggle('hov', i >= 0)
        if (i >= 0) {
          xh.style.left = pct(i + 0.5)
          const t = $('#xhT'); t.textContent = mLabel(SM[i]).toUpperCase()
          const w = ov.clientWidth, x = (i + 0.5) / SN * w, half = t.offsetWidth / 2
          t.style.transform = 'translateX(' + (-half + Math.max(0, half - x) - Math.max(0, x + half - w)) + 'px)'
        }
        drawVol(); paint(); readout()
      }
      function setSel(k) {
        sel = sel === k ? null : k
        tl.classList.toggle('has-sel', !!sel)
        $$('#tlSegs .es[data-era]').forEach((s) => s.setAttribute('aria-pressed', String(s.dataset.era === sel)))
        $('#eraClear').hidden = !sel
        if (sel) { const e = ERA[sel]; $('#dimL').style.cssText = 'left:0;width:' + pct(e.x0); $('#dimR').style.cssText = 'left:' + pct(e.x1) + ';right:0' }
        paint(); readout()
      }
      function setSlice(k) {
        slice = SL[k]
        $$('#tlSlice button, #tlSlm button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.s === k)))
        $('#cutH').style.left = pct(slice.x)
        $('#cutL').textContent = slice.k === 's5' ? 'HELD BACK' : 'AFTER THE ' + slice.label + ' CUT'
        syncEvents(); evLines(); evPills(); statusChips(); legendNums(); layout(); drawVol(); renderPeople(); readout()
      }
      L.on($('#tlSlice'), 'click', (e) => { const b = e.target.closest('button[data-s]'); if (b) setSlice(b.dataset.s) })
      L.on($('#tlSlm'), 'click', (e) => { const b = e.target.closest('button[data-s]'); if (b) setSlice(b.dataset.s) })
      L.on($('#tlSegs'), 'click', (e) => { const s = e.target.closest('.es[data-era]'); if (s) setSel(s.dataset.era) })
      L.on($('#eraClear'), 'click', () => setSel(sel))
      L.on($('#rdGo'), 'click', (e) => { if (opts.onConversation && e.currentTarget.getAttribute('aria-hidden') === 'false') opts.onConversation(slice.k, e.currentTarget) })
      L.on(window, 'keydown', (e) => { if (e.key === 'Escape' && sel && !document.documentElement.classList.contains('open')) setSel(sel) })
      // only the chart itself picks a slice (first cut on or after the hovered month); the rail's own buttons stay clickable
      function track(e) {
        const b = ov.getBoundingClientRect(), x = e.clientX - b.left
        onVol = e.target === $('#volC')
        setHov(x >= 0 && x < b.width && e.clientY >= b.top - 30 ? Math.min(SN - 1, Math.floor(x / b.width * SN)) : -1)
        if (onVol && hov >= 0) { const m = SM[hov], next = SLICES.find((c) => c.day.slice(0, 7) >= m) || SL.s5; if (next !== slice) setSlice(next.k) }
        else readout()
      }
      L.on(tracks, 'pointermove', track)
      L.on(tracks, 'pointerdown', track)
      L.on(tracks, 'pointerleave', () => { onVol = false; setHov(-1) })
      setSlice(slice.k)
      L.size(tracks, () => { layout(); drawVol() })
      return {
        api: { setSlice, slice: () => slice },
        destroy() { L.dispose(); mt.remove(); ['lit', 'hov', 'has-sel'].forEach((c) => tl.classList.remove(c)) },
      }
    },
  })
})()
