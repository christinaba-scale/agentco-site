/* Office floor: replay one real Quillfern day as squares landing on each persona's desk, one row per app.
 * Entry point: CamFloor.mount(el, opts) -> { destroy, ... }. Data defaults to window.CAM (cam.js) and window.FLOOR_MEETINGS (meetings.js).
 * opts: days (keys or indices, in order), text (default true), autoplay (default true), data { cam, meetings }, postHeight, slug,
 *   start (seconds of the day a day opens at, with everything before it already on the desks; default 7:00).
 *   deskHeight (the most a desk's rows of squares may take, in px; default 96: more room, larger squares).
 *   rush (seconds of the day, e.g. 34200 for 9:30: every day races from 7:00 to this time, easing into the chosen speed before it; Replay restarts at 7:00).
 *   rushDay (seconds a whole day would take at the rush's full speed; default 8).
 *   rushEase (how long the ease lasts, in seconds of the day, ending at rush; default 5400, 90 minutes).
 *   desks (the most desks to show, or a function returning it, read on every resize; default all): the rest of the cast
 *     is counted under "Other employees".
 * Styles live under .cam-floor (floor.css). No dependencies. */
;(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const NAME = { slack: 'Slack', gmail: 'Gmail', github: 'GitHub', linear: 'Linear', gcal: 'Calendar', drive: 'Drive', notion: 'Notion' }
  const ICON = { drive: 'gdrive' }
  const ORDER = ['slack', 'gmail', 'github', 'linear', 'gcal', 'drive', 'notion']
  const WHO = { '-1': 'Unattributed', '-2': 'Bot', '-3': 'Outside sender', '-4': 'Quillfern address, no persona' }
  const SPEEDS = [[150, '150 s'], [75, '75 s'], [40, '40 s'], [20, '20 s']]
  const DAY = 86400, BIN = 600
  const MIN_RH = 16, BUDGET = { d: 96, z: 120 }, POP_MS = 450, WARM_S = 2400
  const SIZES = [[9, 2], [7, 2], [6, 1], [5, 1], [4, 1], [3, 1]]
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const fmt = (n) => n.toLocaleString('en-US')
  const pad = (n) => String(n).padStart(2, '0')
  // 12-hour clock everywhere ("1:45 PM"); hms adds seconds for record tooltips.
  const ap = (t, sec) => { const h = Math.floor(t / 3600) % 24; return (h % 12 || 12) + ':' + pad(Math.floor(t / 60) % 60) + (sec ? ':' + pad(Math.floor(t) % 60) : '') + (h < 12 ? ' AM' : ' PM') }
  const hm = (t) => ap(t, false)
  const hms = (t) => ap(t, true)
  const dateLabel = (d) => { const x = new Date(d + 'T12:00:00Z'); return WD[x.getUTCDay()] + ' ' + x.getUTCDate() + ' ' + MON[x.getUTCMonth()] + ' ' + x.getUTCFullYear() }
  const initials = (n) => { const w = n.split(' '); return (w[0][0] + w[w.length - 1][0]).toUpperCase() }
  const shortName = (n) => { const w = n.split(' '); return w.length > 1 ? w[0] + ' ' + w[w.length - 1][0] + '.' : n }
  const iconHTML = (a) => (((window.PY9C && window.PY9C.ICONS) || {})[ICON[a] || a]) || ''
  // Small stand-ins for the d3 calls this used: bisect, a square-root scale, cubic ease-out and a frame timer.
  const bisect = (arr, x, acc, right) => { let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >>> 1, v = acc ? acc(arr[m]) : arr[m]; if (right ? v <= x : v < x) lo = m + 1; else hi = m } return lo }
  const byT = (arr, t) => bisect(arr, t, (r) => r.t, true)
  const sqrtScale = (max, range) => (v) => Math.sqrt(Math.max(0, v) / max) * range
  const popEase = (t) => --t * t * t + 1
  const frames = (fn) => { let id = requestAnimationFrame(function tick() { fn(); if (id) id = requestAnimationFrame(tick) }); return { stop() { cancelAnimationFrame(id); id = 0 } } }
  let mounts = 0

  function mount(root, opts) {
  opts = opts || {}
  const START = opts.start || 7 * 3600 // where a day opens and Replay returns to
  const data = opts.data || {}, D = data.cam || window.CAM
  const TEXT = opts.text !== false, SLUG = opts.slug || 'cam-floor', uid = 'cf' + ++mounts
  if (!D || !D.days) throw new Error('CamFloor.mount: no cam data (load cam.js or pass opts.data.cam)')
  root.classList.add('cam-floor')
  // canvas ink and font follow the host's --c (an RGB triplet) and --body, so the Cam also reads on a light ground
  const CS = getComputedStyle(root), INK = (CS.getPropertyValue('--c').trim() || '247 244 235').split(/[\s,]+/).join(','), FONT = CS.getPropertyValue('--body').trim() || 'system-ui, sans-serif'
  const CREAM = (a) => 'rgba(' + INK + ',' + a + ')'
  root.innerHTML = '<div class="cf-in"><nav class="tapes" data-k="tapes" aria-label="Choose a day"></nav> <section class="desk-room" aria-label="Playback"> <div class="console"> <button class="pill play" data-k="play" type="button" aria-label="Play"><span class="i-play" aria-hidden="true"></span><span class="lbl">Play</span></button> <div class="clock" aria-live="off"> <span class="clock-t" data-k="clockT">07:00</span> <span class="clock-d" data-k="clockD"></span> </div> <div class="speed" role="group" aria-label="A day in" data-k="speed"></div> <p class="tally" data-k="tally"></p> </div> <div class="strip" data-k="strip"> <div class="pins" data-k="pins"></div> <canvas data-k="stripCv" role="img" aria-label="Records per ten minutes across the day; click or drag to jump"></canvas> <div class="strip-axis" data-k="stripAxis" aria-hidden="true"></div> </div> <div class="bots" data-k="bots"> <span class="z-l"><span class="bot-i" aria-hidden="true"></span>Automated</span> <canvas data-k="botCv" aria-hidden="true"></canvas> <span class="z-n" data-k="botN"></span> </div> <div class="stage"> <div class="main"> <div class="floor" data-k="floor"></div> <div class="edge" data-k="edge"></div> </div> <aside class="side" data-k="side"> <div class="side-in"> <section class="sec rooms" data-k="roomsSec" aria-label="Meeting rooms"> <div class="sec-h"> <button class="sec-t" type="button" aria-expanded="true" aria-controls="' + uid + '-rooms">Meeting rooms</button> <span class="log-n" data-k="roomsN"></span> </div> <div class="sec-b rooms-b" id="' + uid + '-rooms" data-k="rooms"></div> </section> <section class="sec log" data-k="log" aria-label="Activity log"> <div class="sec-h"> <button class="sec-t" data-k="logT" type="button" aria-expanded="true" aria-controls="' + uid + '-log">Activity log</button> <span class="log-n" data-k="logN"></span> <button class="live" data-k="live" type="button" hidden>Back to live</button> </div> <div class="sec-b log-list" id="' + uid + '-log" data-k="logList" tabindex="0"><div class="log-sp" data-k="logSp"></div></div> </section> </div> </aside> </div> <p class="key">One square is one record, landing at its author\'s desk at the minute it happened. Outside senders and other employees, people outside the core cast, sit below the floor; bots and automated senders are counted on the line under the timeline. On a desk, … is someone typing in Slack and &lt;/&gt; is code on its way to a commit or pull request, and 📅 means they are in a calendar meeting. Meeting rooms show everyone invited to a calendar meeting who didn\'t decline, while it runs; the small marks along the top of the timeline are those meetings.</p> </section></div><div class="tip" data-k="tip" role="tooltip"></div>'
  const $ = (s, el) => (el || root).querySelector(s)
  const K = (k) => root.querySelector('[data-k="' + k + '"]')
  let dead = false

  // Records are flat runs; read the field order from cam.js if it ever declares one, so added fields don't break decoding.
  const FIELDS = Array.isArray(D.fields) ? D.fields : ['t', 'app', 'type', 'who', 'ctx', 'text']
  const STRIDE = D.stride || FIELDS.length
  const F = (n) => FIELDS.indexOf(n)
  const person = (w) => (w >= 0 && D.people[w]) || null
  // kindMeta (optional): extras are named people outside the cast (never a desk), auto counts as a bot, gap is no person.
  const KM = Array.isArray(D.kindMeta) ? D.kindMeta : []
  const isBot = (r) => r.who === -2 || (r.km && r.km.t === 'auto')
  // Below the floor: outside people, other employees (named extras inside the company, plus records with no author), and,
  // for files without kindMeta, the old catch-all "Unattributed".
  const groupOf = (r) => {
    if (person(r.who)) return 'p' + r.who
    if (isBot(r)) return 'bot'
    const t = r.km && r.km.t
    if (r.who === -3 || (t === 'extra' && r.km.role === 'outside')) return 'out'
    return t === 'extra' || t === 'gap' ? 'staff' : 'un'
  }
  const pidByName = new Map(D.people.map((p, w) => [p[0], w]))
  // meetings.js rows are positional and only ever appended to (see the file header); older files stop after [3].
  // [3] counts everyone not a persona; [7] (others) is that minus the named extras in [6].
  const FM = data.meetings || window.FLOOR_MEETINGS || {}, MEET = FM.days || {}
  const MF = ['start', 'end', 'people', 'outside', 'rec', 'series', 'extras', 'others', 'accepted', 'noresp', 'title']
  const mval = (row, k) => (Array.isArray(row) ? row[MF.indexOf(k)] : row[k] !== undefined ? row[k] : row[{ start: 'a', end: 'b', people: 'names' }[k]])
  const mins = (x) => (x >= 3600 && x % 3600 ? Math.floor(x / 3600) + ' h ' + (x % 3600) / 60 + ' min' : x >= 3600 ? x / 3600 + ' h' : Math.round(x / 60) + ' min')
  const TYPING = /^(message|thread reply)$/, CODING = { 'pull request': 2700, commit: 1200 }

  const SRC = Array.isArray(opts.days) ? opts.days.map((k) => (typeof k === 'number' ? D.days[k] : D.days.find((d) => d.key === k || d.date === k))).filter(Boolean) : D.days
  const days = SRC.map((d) => {
    const rec = []
    for (let i = 0; i + STRIDE <= d.rec.length; i += STRIDE) {
      const v = (n) => d.rec[i + F(n)]
      const x = v('text'), c = v('ctx'), ki = Array.isArray(d.kind) ? d.kind[i / STRIDE] : -1, bi = Array.isArray(d.body) ? d.body[i / STRIDE] : -1
      const kd = Array.isArray(D.kinds) && ki >= 0 ? D.kinds[ki] : null
      rec.push({ i: rec.length, kind: kd || null, km: (ki >= 0 && KM[ki]) || null, t: v('t'), app: D.apps[v('app')], type: D.types[v('type')], who: v('who'), ctx: c >= 0 ? D.ctx[c] : '', text: TEXT && x >= 0 ? D.text[x] : null, body: TEXT && bi >= 0 ? D.text[bi] : null })
    }
    rec.sort((a, b) => a.t - b.t); rec.forEach((r, i) => { r.i = i })
    const groups = {}
    rec.forEach((r) => {
      const g = (groups[groupOf(r)] = groups[groupOf(r)] || { all: [], by: {} })
      g.all.push(r); (g.by[r.app] = g.by[r.app] || []).push(r)
    })
    const human = rec.filter((r) => !isBot(r))
    const apps = ORDER.concat(D.apps.filter((a) => !ORDER.includes(a))).filter((a) => human.some((r) => r.app === a && groupOf(r)[0] === 'p'))
    // Log items: each human record, with runs of bot records folded into one counting row.
    const items = []
    let run = null
    rec.forEach((r) => {
      if (isBot(r)) { if (run) run.list.push(r); else { run = { bot: true, t: r.t, list: [r] }; items.push(run) } }
      else { run = null; items.push({ t: r.t, r }) }
    })
    const cum = [0]
    // Row height follows the text: up to 3 visual lines (about 30 characters each, line breaks kept); hover or select shows the rest,
    // and the body (email, commit or PR description), over the rows below.
    const vlines = (t) => t.split('\n').reduce((a, ln) => a + Math.max(1, Math.ceil(ln.length / 30)), 0)
    items.forEach((it) => { const t = it.bot ? null : it.r.text || it.r.body; cum.push(cum[cum.length - 1] + (it.bot ? 30 : t ? 45 + 17 * (Math.min(3, vlines(t)) - 1) : 40)) })
    // Desk states: Slack lines (typing), code (commit, PR) and meetings, each per persona.
    const sl = {}, cd = {}, mt = {}
    rec.forEach((r) => {
      if (!person(r.who)) return
      if (r.app === 'slack' && TYPING.test(r.type)) (sl[r.who] = sl[r.who] || []).push(r)
      if (CODING[r.type]) (cd[r.who] = cd[r.who] || []).push(r)
    })
    const meetings = []
    ;(MEET[d.date] || []).forEach((row) => {
      const a = +mval(row, 'start'), b = +mval(row, 'end'), names = mval(row, 'people') || []
      const extras = (mval(row, 'extras') || []).filter((n) => typeof n === 'string')
      const rest = mval(row, 'others'), outside = rest !== undefined ? +rest || 0 : Math.max(0, (+mval(row, 'outside') || 0) - extras.length)
      const ids = names.map((n) => pidByName.get(n)).filter((w) => w !== undefined)
      const others = names.filter((n) => !pidByName.has(n)).concat(extras.filter((n) => !names.includes(n)))
      const n = ids.length + others.length + outside
      if (!(b > a)) return
      // The desk 📅 follows every meeting a cast member attends; only rooms need two or more people.
      if (n < 2) { ids.forEach((w) => (mt[w] = mt[w] || []).push({ a, b })); return }
      const rec = mval(row, 'rec'), recL = typeof rec === 'string' && rec ? rec[0].toUpperCase() + rec.slice(1) : 'Meeting'
      const title = mval(row, 'title')
      const m = { a, b, ids, others, outside, n, title: TEXT && typeof title === 'string' && title ? title : null, recL, name: 'Room ' + hm(a), label: recL + ' · ' + (n === 2 ? '1:1' : n + ' people') + ' · ' + mins(b - a), short: (n === 2 ? '1:1' : n + ' people') }
      meetings.push(m); ids.forEach((w) => (mt[w] = mt[w] || []).push(m))
    })
    // Rooms are slots: each meeting takes the first slot free at its start, so overlapping meetings get separate rooms.
    meetings.sort((x, y) => x.a - y.a || y.b - x.b)
    const slots = []
    meetings.forEach((m) => { let k = slots.findIndex((sl) => sl[sl.length - 1].b <= m.a); if (k < 0) { k = slots.length; slots.push([]) } slots[k].push(m); m.slot = k })
    const binsOf = (list) => { const b = new Array(DAY / BIN).fill(0); list.forEach((r) => b[Math.floor(r.t / BIN)]++); return b }
    // Every day rushes to the same time, so switching days, Replay and the off-screen reset all match.
    const cue = opts.rush || 0
    return Object.assign({}, d, { cue, rec, human, groups, apps, binsAll: binsOf(rec), binsHuman: binsOf(human), botList: (groups.bot && groups.bot.all) || [], binsOf, items, cum, sl, cd, mt, meetings, slots })
  })

  // Desks keep one order across days (busiest persona first), so switching tapes doesn't reshuffle the room.
  const total = D.people.map((_, w) => days.reduce((a, d) => a + ((d.groups['p' + w] || { all: [] }).all.length), 0))
  const deskOrder = D.people.map((_, w) => w).sort((a, b) => total[b] - total[a] || a - b)

  const S = { day: 0, t: START, playing: false, speed: 1, focus: null, ended: false, hoverBin: -1, hl: -1, follow: true }
  const land = new Map()
  const floor = K('floor'), edge = K('edge'), tip = K('tip'), playBtn = K('play')
  let units = []

  // ---- tapes and speed ----
  const tapes = K('tapes')
  tapes.style.setProperty('--n', days.length)
  tapes.innerHTML = days.map((d, i) => '<button class="tape" type="button" aria-pressed="' + (i === 0) + '" data-i="' + i + '" title="' + esc(d.caption || '') + '">' +
    '<span class="tape-k">' + esc(d.title) + '</span><span class="tape-d">' + dateLabel(d.date) + '</span></button>').join('')
  tapes.addEventListener('click', (e) => { const b = e.target.closest('.tape'); if (b) loadDay(+b.dataset.i, true) })
  const speedEl = K('speed')
  speedEl.innerHTML = SPEEDS.map(([s, l], i) => '<button type="button" data-i="' + i + '" aria-pressed="' + (i === S.speed) + '" aria-label="A day in ' + s + ' seconds">' + l + '</button>').join('')
  speedEl.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return
    S.speed = +b.dataset.i; speedEl.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b))
  })

  // ---- build the room for a day ----
  // With a desk cap, the cast members with the most records that day keep a desk (busiest first) and the others fold into "Other employees".
  const maxDesks = () => { const n = typeof opts.desks === 'function' ? opts.desks() : opts.desks; return n > 0 ? n : Infinity }
  let capN = maxDesks()
  function groupsFor(d) {
    const cast = deskOrder.filter((w) => d.groups['p' + w])
    if (cast.length <= capN) return { g: d.groups, order: deskOrder }
    const key = 'cap' + capN
    if (!d[key]) {
      const n = (w) => d.groups['p' + w].all.length, by1 = cast.slice().sort((a, b) => n(b) - n(a) || cast.indexOf(a) - cast.indexOf(b))
      const keep = by1.slice(0, capN), fold = by1.slice(capN), g = Object.assign({}, d.groups)
      const all = [].concat((d.groups.staff || { all: [] }).all, ...fold.map((w) => d.groups['p' + w].all)).sort((a, b) => a.t - b.t), by = {}
      all.forEach((r) => (by[r.app] = by[r.app] || []).push(r))
      fold.forEach((w) => delete g['p' + w]); g.staff = { all, by }
      d[key] = { g, order: keep }
    }
    return d[key]
  }
  function build() {
    const d = days[S.day], cap = groupsFor(d), groups = cap.g
    const icons = (apps) => '<div class="ics" aria-hidden="true">' + apps.map((a) => '<span title="' + (NAME[a] || a) + '">' + iconHTML(a) + '</span>').join('') + '</div>'
    floor.innerHTML = cap.order.map((w) => {
      const p = D.people[w], g = groups['p' + w]
      return '<article class="dsk' + (g ? '' : ' empty') + '" data-g="p' + w + '" tabindex="0" aria-label="' + esc(p[0]) + (p[1] ? ', ' + esc(p[1]) : '') + '">' +
        '<div class="st" aria-hidden="true"><span class="chip rm" title="In a meeting">📅</span><span class="chip cd">&lt;/&gt;</span><span class="chip dots"><i></i><i></i><i></i></span></div>' +
        '<div class="dsk-h"><span class="av" aria-hidden="true">' + esc(initials(p[0])) + '<span class="zz"><i>z</i><i>z</i></span></span><span class="dsk-n">' + esc(shortName(p[0])) +
        '<span class="dsk-r">' + (p[1] ? esc(p[1]) : '&nbsp;') + '</span></span><span class="dsk-c">0</span></div>' +
        '<div class="grid">' + icons(d.apps) + '<canvas></canvas></div></article>'
    }).join('')
    floor.classList.toggle('lead', cap.order.filter((w) => groups['p' + w]).length % 4 === 3)
    const zones = [['out', 'Outside senders'], ['staff', 'Other employees'], ['un', 'Unattributed']]
      .filter(([k], i) => groups[k] || i === 0), zoneApps = {}
    edge.innerHTML = zones.map(([k, label]) => {
      const g = groups[k], apps = (zoneApps[k] = g ? ORDER.concat(Object.keys(g.by).filter((a) => !ORDER.includes(a))).filter((a) => g.by[a]) : [])
      return '<div class="zone" data-g="' + k + '" tabindex="0"><div class="zone-h"><span class="z-l">' + label + '</span><span class="z-n"></span></div>' +
        (apps.length ? '<div class="grid">' + icons(apps) + '<canvas></canvas></div>' : '<span class="z-n">None this day</span>') + '</div>'
    }).join('')
    units = [...floor.querySelectorAll('.dsk'), ...edge.querySelectorAll('.zone')].map((el) => {
      const key = el.dataset.g, g = groups[key], zone = el.classList.contains('zone')
      const apps = zone ? zoneApps[key] : d.apps
      const cv = $('canvas', el)
      const st = !zone && { rm: $('.chip.rm', el), cd: $('.chip.cd', el), ty: $('.chip.dots', el), w: +key.slice(1), on: {} }
      return { key, el, zone, cv, st, lab: el.getAttribute('aria-label'), awake: null, cnt: $(zone ? '.zone-h .z-n' : '.dsk-c', el), rows: apps.map((a) => ({ app: a, list: (g && g.by[a]) || [] })), all: (g && g.all) || [] }
    })
    K('bots').classList.toggle('none', !d.botList.length)
    applyFocus(); layout()
  }

  // One cell size per kind (desks, zones) per day: the largest whose busiest row fits the height budget, so desks compare fairly.
  // Rows grow taller rather than cells shrinking; only past the smallest size does a row cap and print "+N".
  function sizeFor(width, rows, maxN, budget, maxS) {
    const fit = (s, g) => {
      const per = Math.max(1, Math.floor((width + g) / (s + g))), L = Math.max(1, Math.ceil(maxN / per))
      return { s, g, per, L, rh: Math.max(MIN_RH, L * (s + g) - g + 5), cap: Infinity }
    }
    for (const [s, g] of SIZES.filter(([s]) => s <= (maxS || 99))) { const G = fit(s, g); if (G.rh * rows <= budget) return G }
    const G = fit(...SIZES[SIZES.length - 1])
    G.L = Math.max(1, Math.floor((budget / rows - 6 + G.g) / (G.s + G.g))); G.rh = Math.max(MIN_RH, G.L * (G.s + G.g) - G.g + 6); G.cap = G.per * G.L
    return G
  }
  function layout() {
    let deskS = 0
    ;['d', 'z'].forEach((kind) => {
      const us = units.filter((u) => u.zone === (kind === 'z') && u.cv); if (!us.length) return
      const ws = us.map((u) => u.cv.clientWidth).filter(Boolean); if (!ws.length) return
      const width = Math.min(...ws)
      const rows = Math.max(...us.map((u) => u.rows.length)), maxN = Math.max(1, ...us.flatMap((u) => u.rows.map((r) => r.list.length)))
      // Zone squares never outgrow desk squares, so the context reads quieter than the people.
      const G = sizeFor(width, rows, maxN, (kind === 'd' && opts.deskHeight) || BUDGET[kind], kind === 'z' ? deskS : 0)
      if (kind === 'd') deskS = G.s
      us.forEach((u) => { u.geo = G; u.el.style.setProperty('--rh', G.rh + 'px'); u.cv.style.height = u.rows.length * G.rh + 'px' })
    })
  }

  function prep(cv) {
    const r = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight
    if (!w || !h) return null
    if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r) }
    const g = cv.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h)
    return { g, w, h }
  }

  function drawUnits(now) {
    let landed = 0
    units.forEach((u) => {
      let k = 0, lastT = -1e9
      u.rows.forEach((row) => { row.k = byT(row.list, S.t); k += row.k; if (row.k) lastT = Math.max(lastT, row.list[row.k - 1].t) })
      landed += k
      u.cnt.textContent = u.zone ? fmt(k) + ' of ' + fmt(u.all.length) + ' records' : fmt(k)
      const warm = u.zone ? 0 : Math.max(0, 1 - (S.t - lastT) / WARM_S)
      u.el.style.setProperty('--warm', (0.1 + 0.62 * warm).toFixed(3))
      u.el.classList.toggle('in', k > 0)
      // Asleep until the first record lands; the label changes only on waking, so screen readers aren't spammed.
      if (!u.zone && u.awake !== k > 0) { u.awake = k > 0; u.el.setAttribute('aria-label', u.lab + (u.awake ? '' : u.all.length ? ', asleep until first record' : ', asleep, no records this day')) }
      u.el.classList.toggle('hl', S.hl >= 0 && u.all.some((r) => r.i === S.hl))
      if (u.st) chips(u)
      if (!u.cv || !u.geo) return
      const c = prep(u.cv); if (!c) return
      const G = u.geo
      const base = u.zone ? 0.36 : 0.62, peak = u.zone ? 0.75 : 1
      u.rows.forEach((row, ri) => {
        const y0 = ri * G.rh + 3
        if (ri) { c.g.fillStyle = CREAM(0.06); c.g.fillRect(0, y0 - 2, c.w, 1) }
        const shown = Math.min(row.k, G.cap === Infinity ? row.k : G.cap - 1)
        for (let j = 0; j < shown; j++) {
          const r = row.list[j], x = (j % G.per) * (G.s + G.g), y = y0 + Math.floor(j / G.per) * (G.s + G.g)
          const lt = land.get(r.i), p = lt === undefined ? 1 : Math.min(1, (now - lt) / POP_MS)
          c.g.fillStyle = CREAM(p < 1 ? peak - (peak - base) * popEase(p) : base)
          c.g.fillRect(x, y, G.s, G.s)
          if (r.i === S.hl) { c.g.fillStyle = CREAM(1); c.g.fillRect(x, y, G.s, G.s); c.g.strokeStyle = CREAM(1); c.g.lineWidth = 1; c.g.strokeRect(x - 2.5, y - 2.5, G.s + 5, G.s + 5) }
        }
        if (row.k > shown) {
          c.g.fillStyle = CREAM(0.85); c.g.font = '11px ' + FONT; c.g.textAlign = 'right'
          c.g.fillText('+' + fmt(row.k - shown), c.w, y0 + (G.L - 1) * (G.s + G.g) + G.s)
          c.g.textAlign = 'left'
        }
      })
    })
    return landed
  }

  // A chip shows for a window before the record lands; the typing window scales with speed so it stays visible on screen.
  function chips(u) {
    const d = days[S.day], w = u.st.w, t = S.t
    const next = (list, win) => { if (!list) return false; const j = byT(list, t); return j < list.length && list[j].t - t <= win(list[j]) }
    const typeWin = Math.max(120, 0.6 * DAY / SPEEDS[S.speed][0])
    const ty = next(d.sl[w], () => typeWin)
    const cdOn = next(d.cd[w], (r) => CODING[r.type]) || (d.cd[w] || []).some((r) => r.t <= t && t - r.t < 300)
    const m = (d.mt[w] || []).find((x) => x.a <= t && t < x.b)
    set(u, 'ty', ty); set(u, 'cd', cdOn); set(u, 'rm', !!m)
  }
  function set(u, k, on) { if (u.st.on[k] !== on) { u.st.on[k] = on; u.st[k].classList.toggle('on', on) } }

  function paint(now) {
    now = now || performance.now()
    const d = days[S.day]
    K('clockT').textContent = hm(S.t)
    const landed = drawUnits(now)
    const bk = byT(d.botList, S.t)
    K('botN').textContent = d.botList.length ? fmt(bk) + ' of ' + fmt(d.botList.length) + ' automated records' : 'None this day'
    K('tally').innerHTML = '<b>' + fmt(landed) + '</b>of ' + fmt(d.human.length) + ' records<span class="td"> by people that day</span>'
    bots(); strip(); renderLog(); renderRooms(); paintPins()
  }

  // ---- meeting pins: one per meeting in the strip's headroom (no added height); its own hover/tap target ----
  const pinsEl = K('pins')
  let pins = []
  function buildPins() {
    const d = days[S.day]
    pinsEl.innerHTML = d.meetings.map((m, i) => '<span class="pspan" style="left:' + (m.a / DAY) * 100 + '%;width:' + ((m.b - m.a) / DAY) * 100 + '%;top:' + (m.slot ? 7 : 4) + 'px"></span>' +
      '<button class="pin" type="button" data-m="' + i + '" style="left:' + (m.a / DAY) * 100 + '%;top:' + (m.slot ? 3 : 0) + 'px" aria-label="' + esc((m.title || m.recL) + ', ' + hm(m.a) + ' to ' + hm(m.b)) + '"><i></i></button>').join('')
    pins = [...pinsEl.querySelectorAll('.pin')].map((el) => ({ el, m: d.meetings[+el.dataset.m], past: null }))
  }
  function paintPins() { pins.forEach((p) => { const past = p.m.a <= S.t; if (past !== p.past) { p.past = past; p.el.classList.toggle('past', past) } }) }
  function pinTip(m) {
    return '<b>' + esc(m.title || m.label) + '</b><div class="r">' + hm(m.a) + ' – ' + hm(m.b) + '</div><div>' + esc(m.recL + ' · ' + m.short) + '</div>' +
      '<div class="pp">' + m.ids.map((w) => '<span class="xav s">' + esc(initials(D.people[w][0])) + '</span>').join('') + m.others.map((n) => '<span class="xav">' + esc(initials(n)) + '</span>').join('') +
      (m.outside ? '<span class="r"> +' + m.outside + ' outside</span>' : '') + '</div>'
  }
  pinsEl.addEventListener('pointerover', (e) => { const b = e.target.closest('.pin'); if (b && e.pointerType === 'mouse') { const r = b.getBoundingClientRect(); showTip(pinTip(days[S.day].meetings[+b.dataset.m]), r.left + 6, r.bottom) } })
  pinsEl.addEventListener('pointerout', (e) => { if (e.target.closest('.pin') && e.pointerType === 'mouse') hideTip() })
  pinsEl.addEventListener('pointerdown', (e) => e.stopPropagation())
  pinsEl.addEventListener('click', (e) => {
    const b = e.target.closest('.pin'); if (!b) return
    const m = days[S.day].meetings[+b.dataset.m], r = b.getBoundingClientRect()
    seek(m.a); showTip(pinTip(m), r.left + 6, r.bottom)
    pinsEl.querySelectorAll('.pin.sel').forEach((x) => x.classList.remove('sel')); b.classList.add('sel')
  })
  // An opened meeting closes on a press anywhere else, inside the Cam or out (pins stop their own pointerdown).
  const onDocDown = () => { const sel = pinsEl.querySelector('.pin.sel'); if (sel) { sel.classList.remove('sel'); hideTip() } }
  document.addEventListener('pointerdown', onDocDown)

  // ---- meeting rooms: one card per slot; lit while its meeting runs, else "next: …" or done ----
  const roomsEl = K('rooms')
  let roomSig = ''
  const pInit = (w) => '<span class="ri" title="' + esc(D.people[w][0]) + '">' + esc(initials(D.people[w][0])) + '</span>'
  const xInit = (n) => '<span class="ri x" title="' + esc(n) + ', not in the core cast">' + esc(initials(n)) + '</span>'
  function renderRooms() {
    const d = days[S.day], t = S.t
    const st = d.slots.map((sl) => { const cur = sl.find((m) => m.a <= t && t < m.b), nx = sl.find((m) => m.a > t); return [cur, nx] })
    const sig = S.day + '|' + st.map(([c, n]) => (c ? 'c' + c.a : '') + (n ? 'n' + n.a : '')).join(',')
    const live = st.filter(([c]) => c).length
    K('roomsN').textContent = d.meetings.length ? (live ? live + ' in session' : d.meetings.length + ' today') : ''
    if (sig === roomSig) return
    roomSig = sig
    if (!d.meetings.length) { roomsEl.innerHTML = '<div class="room idle"><div class="room-h">No calls on the calendar this day</div></div>'; return }
    roomsEl.innerHTML = st.map(([c, n]) => {
      if (c) return '<div class="room insess"><div class="room-h">' + c.name + '<span class="g">to ' + hm(c.b) + '</span></div><div class="room-l">' + esc(c.label) + '</div>' +
        '<div class="room-p">' + c.ids.map(pInit).join('') + c.others.map(xInit).join('') + (c.outside ? '<span class="ro">+' + c.outside + ' outside</span>' : '') + '</div></div>'
      return '<div class="room idle"><div class="room-h">' + (n ? 'Next call: ' + hm(n.a) + ' · ' + esc(n.short) : 'No more calls today') + '</div>' + (n ? '<div class="room-l">' + esc(n.label) + '</div>' : '') + '</div>'
    }).join('')
  }

  // ---- activity log: newest first, virtualized (only rows near the viewport exist) ----
  const logEl = K('log'), list = K('logList'), sp = K('logSp'), liveBtn = K('live')
  let nvShown = -1, botShown = -1, prog = false, logH = 0
  const scrollTo = (y) => { prog = true; list.scrollTop = y; requestAnimationFrame(() => { prog = false }) }
  function rowHTML(it, top, h) {
    if (it.bot) {
      const n = byT(it.list, S.t)
      return '<div class="lr bot" style="top:' + top + 'px;height:' + h + 'px"><span class="lr-t">' + hm(it.t) + '</span><span class="bot-i" aria-hidden="true"></span>' +
        '<span class="lr-m"><span class="lr-w">' + fmt(n) + ' automated' + (n > 1 ? ' <span class="g">to ' + hm(it.list[n - 1].t) + '</span>' : '') + '</span></span></div>'
    }
    const r = it.r, p = person(r.who)
    return '<div class="lr' + (r.i === S.hl ? ' sel' : '') + '" data-i="' + r.i + '" style="top:' + top + 'px;height:' + h + 'px"><span class="lr-t">' + hm(r.t) + '</span>' +
      '<span class="lr-i" data-a="' + r.app + '" aria-hidden="true">' + iconHTML(r.app) + '</span><span class="lr-m"><span class="lr-w">' +
      (!p && r.km && r.km.t === 'extra' && r.kind ? '<span class="xi" title="Not in the core cast">' + esc(initials(r.kind)) + '</span>' : '') + esc(p ? shortName(p[0]) : whoLabel(r)) +
      ' <span class="k">' + esc(r.type) + '</span>' + (r.ctx ? ' <span class="g">' + esc(r.ctx) + '</span>' : '') + '</span>' +
      (r.text || r.body ? '<span class="lr-s">' + esc(r.text || r.body) + '</span>' : '') + (r.text && r.body ? '<span class="lr-b">' + esc(r.body) + '</span>' : '') + '</span></div>'
  }
  // Rows are kept between frames; a burst slides the list down on an eased offset instead of jumping.
  let rowEls = new Map(), slide = 0, slideAt = 0
  const tmp = document.createElement('div')
  function renderLog(force) {
    const d = days[S.day], nv = byT(d.items, S.t), top = nv ? d.items[nv - 1] : null
    const bc = top && top.bot ? byT(top.list, S.t) : -1
    const changed = nv !== nvShown || bc !== botShown
    const now = performance.now(), flow = S.follow && S.playing && !reduce
    if (!flow) slide = 0
    else if (slide) { slide *= Math.exp(-(now - slideAt) / 120); if (slide < 0.5) slide = 0 }
    slideAt = now
    list.classList.toggle('flow', flow)
    if (!changed && !force) { sp.style.transform = slide ? 'translateY(' + -slide.toFixed(1) + 'px)' : ''; return }
    const prevNv = nvShown, newTotal = d.cum[nv], vh = list.clientHeight || 380
    if (prevNv < 0) { rowEls = new Map(); sp.innerHTML = '' }
    if (changed && prevNv >= 0 && !S.follow && newTotal > logH) scrollTo(list.scrollTop + newTotal - logH)
    if (changed && prevNv >= 0 && flow && newTotal > logH) slide = Math.min(slide + newTotal - logH, vh * 0.3)
    sp.style.transform = slide ? 'translateY(' + -slide.toFixed(1) + 'px)' : ''
    nvShown = nv; botShown = bc; logH = newTotal
    sp.style.height = Math.max(1, logH) + 'px'
    if (S.follow && list.scrollTop) scrollTo(0)
    K('logN').textContent = fmt(byT(d.human, S.t)) + ' records'
    liveBtn.hidden = S.follow || !S.playing
    if (!nv) { rowEls = new Map(); sp.innerHTML = '<p class="log-empty">Nothing yet. Records appear here as they land.</p>'; return }
    const empty = sp.querySelector('.log-empty'); if (empty) empty.remove()
    const st = list.scrollTop, buf = 300 + slide, A = logH - st
    const lo = Math.max(0, bisect(d.cum, A - vh - buf, null, true) - 1), hi = Math.min(nv - 1, bisect(d.cum, A + buf))
    const keep = new Map()
    for (let j = hi; j >= lo; j--) {
      const it = d.items[j], y = logH - d.cum[j + 1]
      const key = it.bot ? 'b' + j + '.' + byT(it.list, S.t) : 'r' + it.r.i + (it.r.i === S.hl ? 's' : '')
      let el = rowEls.get(key)
      if (el) el.style.top = y + 'px'
      else {
        tmp.innerHTML = rowHTML(it, y, d.cum[j + 1] - d.cum[j]); el = tmp.firstElementChild
        sp.appendChild(el)
      }
      keep.set(key, el)
    }
    rowEls.forEach((el, k) => { if (!keep.has(k)) el.remove() })
    rowEls = keep
  }
  list.addEventListener('scroll', () => {
    if (!prog) { const f = list.scrollTop < 4; if (f !== S.follow) S.follow = f }
    renderLog(true)
  }, { passive: true })
  liveBtn.addEventListener('click', () => { S.follow = true; scrollTo(0); renderLog(true) })
  list.addEventListener('click', (e) => {
    const row = e.target.closest('.lr[data-i]'); if (!row) return
    const r = days[S.day].rec[+row.dataset.i]
    setPlaying(false); S.follow = false; S.hl = r.i
    seek(r.t)
    const d = days[S.day], j = d.items.findIndex((it) => it.r === r)
    if (j >= 0) scrollTo(Math.max(0, logH - d.cum[j + 1] - 60))
    renderLog(true)
  })
  const side = K('side')
  function shut(sec, on) {
    sec.classList.toggle('shut', on); $('.sec-t', sec).setAttribute('aria-expanded', !on)
    side.classList.toggle('log-shut', logEl.classList.contains('shut'))
  }
  side.querySelectorAll('.sec').forEach((sec) => $('.sec-t', sec).addEventListener('click', () => { shut(sec, !sec.classList.contains('shut')); renderLog(true); post() }))
  if (root.clientWidth < 880) side.querySelectorAll('.sec').forEach((sec) => shut(sec, true))

  // ---- bots gauge: their own 10-minute silhouette, lit up to now ----
  const botCv = K('botCv')
  function bots() {
    const c = prep(botCv); if (!c) return
    const d = days[S.day], b = d.binsOf(d.botList), n = b.length, bw = c.w / n
    const y = sqrtScale(Math.max(1, ...b), c.h)
    for (let i = 0; i < n; i++) {
      if (!b[i]) continue
      const h = Math.max(1.5, y(b[i]))
      c.g.fillStyle = CREAM(i * BIN <= S.t ? 0.5 : 0.1)
      c.g.fillRect(i * bw, c.h - h, Math.max(1, bw - 1), h)
    }
  }

  // ---- 24-hour strip; with a desk focused it shows only that desk's day ----
  const stripCv = K('stripCv')
  function strip() {
    const c = prep(stripCv); if (!c) return
    const d = days[S.day], { g, w, h } = c, top = 10
    const fg = S.focus ? (groupsFor(d).g[S.focus] || { all: [] }).all : null
    const b = fg ? d.binsOf(fg) : d.binsAll, hb = fg ? b : d.binsHuman
    const n = b.length, bw = w / n
    const y = sqrtScale(Math.max(1, ...b), h - top)
    for (let i = 0; i < n; i++) {
      const on = i * BIN <= S.t
      const bh = b[i] ? Math.max(2, y(b[i])) : 1, hh = hb[i] ? Math.max(2, bh * hb[i] / b[i]) : 0
      g.fillStyle = CREAM(i === S.hoverBin ? 0.4 : on ? 0.22 : 0.1)
      g.fillRect(i * bw + 0.5, h - bh, Math.max(1, bw - 1), bh - hh)
      g.fillStyle = CREAM(i === S.hoverBin ? 1 : on ? 0.85 : hb[i] ? 0.3 : 0.14)
      g.fillRect(i * bw + 0.5, h - (hh || 1), Math.max(1, bw - 1), hh || 1)
    }
    for (let hr = 3; hr < 24; hr += 3) { g.fillStyle = CREAM(0.18); g.fillRect(Math.round((hr / 24) * w), 0, 1, h) }
    const x = Math.round((S.t / DAY) * w)
    g.fillStyle = CREAM(1); g.fillRect(x - 1, 0, 2, h)
    g.beginPath(); g.moveTo(x - 6, 0); g.lineTo(x + 6, 0); g.lineTo(x, 8); g.closePath(); g.fill()
  }
  K('stripAxis').innerHTML = [0, 6, 12, 18].map((hr) => '<span style="left:' + (hr / 24) * 100 + '%">' + (hr % 12 || 12) + (hr < 12 ? ' AM' : ' PM') + '</span>').join('') + '<span style="left:100%;transform:translateX(-100%)">12 AM</span>'

  const tAt = (e) => { const r = stripCv.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * DAY }
  let dragging = false, wasPlaying = false
  stripCv.addEventListener('pointerdown', (e) => { dragging = true; wasPlaying = S.playing; setPlaying(false); stripCv.setPointerCapture(e.pointerId); seek(tAt(e)) })
  stripCv.addEventListener('pointermove', (e) => {
    if (dragging) { seek(tAt(e)); return }
    const bi = Math.max(0, Math.min(DAY / BIN - 1, Math.floor(tAt(e) / BIN)))
    if (bi !== S.hoverBin) { S.hoverBin = bi; strip() }
    const d = days[S.day], inBin = d.human.filter((r) => Math.floor(r.t / BIN) === bi), nbot = d.binsAll[bi] - inBin.length
    const ppl = [...new Set(inBin.filter((r) => person(r.who)).map((r) => initials(D.people[r.who][0])))].join(' ')
    showTip('<b>' + hm(bi * BIN) + '–' + hm((bi + 1) * BIN) + '</b>' + fmt(inBin.length) + ' record' + (inBin.length === 1 ? '' : 's') +
      (nbot ? ', plus ' + fmt(nbot) + ' automated' : '') + (ppl ? '<div class="r">At their desks: ' + ppl + '</div>' : ''), e.clientX, e.clientY)
  })
  const endDrag = () => { if (!dragging) return; dragging = false; if (wasPlaying) setPlaying(true) }
  stripCv.addEventListener('pointerup', endDrag); stripCv.addEventListener('pointercancel', endDrag)
  stripCv.addEventListener('pointerleave', () => { S.hoverBin = -1; strip(); hideTip() })

  // ---- tooltip ----
  function showTip(html, x, y) {
    tip.innerHTML = html; tip.classList.add('on')
    const w = tip.offsetWidth, h = tip.offsetHeight
    let L = x + 16, T = y + 18
    if (L + w > innerWidth - 8) L = x - 16 - w
    if (T + h > innerHeight - 8) T = y - 14 - h
    tip.style.left = Math.max(8, L) + 'px'; tip.style.top = Math.max(8, T) + 'px'
  }
  const hideTip = () => tip.classList.remove('on')
  const whoName = (r) => (person(r.who) ? D.people[r.who][0] : WHO[r.who] || 'Unattributed')
  const whoLabel = (r) => (r.km && r.km.t === 'gap' ? r.kind || 'No author on record' : r.kind || whoName(r))
  function recTip(r) {
    const p = person(r.who), extra = !p && r.km && r.km.t === 'extra' && r.kind
    const gap = r.km && r.km.t === 'gap'
    const sub = p ? p[1] : extra ? 'Not in the core cast' + (r.km.role ? ', ' + r.km.role : '') : !gap && r.kind && whoLabel(r) !== whoName(r) ? whoName(r) : ''
    const name = extra ? '<span class="xav">' + esc(initials(r.kind)) + '</span>' + esc(r.kind) : esc(p ? p[0] : whoLabel(r))
    return '<b>' + name + '</b>' + (sub ? '<div class="r">' + esc(sub) + '</div>' : '') + '<div>' + (NAME[r.app] || r.app) + ' · ' + esc(r.type) + (r.ctx ? ' · ' + esc(r.ctx) : '') + '</div>' +
      '<div class="r">' + dateLabel(days[S.day].date) + ', ' + hms(r.t) + '</div>' +
      (r.text ? '<div class="q">' + esc(r.text) + '</div>' : '') + (r.body ? '<div class="q qb">' + esc(r.body) + '</div>' : '')
  }
  function cellAt(u, e) {
    if (!u || !u.cv || !u.geo) return null
    const R = u.cv.getBoundingClientRect(), x = e.clientX - R.left, y = e.clientY - R.top, G = u.geo
    const ri = Math.floor(y / G.rh), row = u.rows[ri]; if (!row) return null
    const line = Math.floor((y - ri * G.rh - 3) / (G.s + G.g)), col = Math.floor(x / (G.s + G.g))
    if (line < 0 || line >= G.L || col < 0 || col >= G.per) return null
    const j = line * G.per + col
    return j < row.k && j < (G.cap === Infinity ? Infinity : G.cap - 1) ? row.list[j] : null
  }
  const unitOf = (el) => units.find((u) => u.el === el.closest('.dsk, .zone'))
  function onMove(e) {
    const host = e.target.closest('.dsk, .zone'); if (!host) return hideTip()
    const r = e.target.tagName === 'CANVAS' && cellAt(unitOf(host), e)
    r ? showTip(recTip(r), e.clientX, e.clientY) : hideTip()
  }
  ;[floor, edge].forEach((el) => {
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', hideTip)
    el.addEventListener('click', (e) => {
      const host = e.target.closest('.dsk, .zone'); if (!host) return
      const r = e.target.tagName === 'CANVAS' && cellAt(unitOf(host), e)
      if (r && e.pointerType !== 'mouse') { showTip(recTip(r), e.clientX, e.clientY); return }
      S.focus = S.focus === host.dataset.g ? null : host.dataset.g; applyFocus(); strip()
    })
    el.addEventListener('keydown', (e) => { const h = e.target.closest('.dsk, .zone'); if (h && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); h.click() } })
  })
  const onKey = (e) => { if (e.key === 'Escape' && S.focus) { S.focus = null; applyFocus(); strip() } }
  addEventListener('keydown', onKey)
  function applyFocus() {
    floor.classList.toggle('focus', !!S.focus); $('.desk-room').classList.toggle('room-focus', !!S.focus)
    units.forEach((u) => u.el.classList.toggle('on', u.key === S.focus))
  }

  // ---- time ----
  function seek(t) { S.t = Math.max(0, Math.min(DAY - 1, t)); S.ended = false; land.clear(); nvShown = -1; paint() }
  function advance(t, now) {
    const d = days[S.day], from = byT(d.human, S.t)
    S.t = Math.min(DAY - 1, t)
    if (!reduce) for (let j = from, to = byT(d.human, S.t); j < to; j++) land.set(d.human[j].i, now)
    paint(now)
  }
  let timer = null, last = 0
  // The rush runs a day in 8 s, then eases (smoothstep on the log of the rate) into the chosen speed over its last rushEase seconds.
  const RUSH = DAY / (opts.rushDay || 8), EASE = opts.rushEase || 5400
  function rate(t) {
    const base = DAY / SPEEDS[S.speed][0], cue = days[S.day].cue
    if (!cue || t >= cue || RUSH <= base) return base
    const x = Math.max(0, Math.min(1, (cue - t) / EASE)), w = x * x * (3 - 2 * x)
    return base * Math.pow(RUSH / base, w)
  }
  function setPlaying(on) {
    if (on && S.ended) seek(opts.rush ? START : 0)
    if (on) { S.hl = -1; S.follow = true }
    S.playing = on
    playBtn.classList.toggle('on', on)
    $('.lbl', playBtn).textContent = on ? 'Pause' : S.ended ? 'Replay' : 'Play'
    playBtn.setAttribute('aria-label', on ? 'Pause' : 'Play')
    if (timer) { timer.stop(); timer = null }
    if (on) {
      last = performance.now()
      timer = frames(() => {
        const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now
        const t = S.t + dt * rate(S.t)
        if (t >= DAY - 1) { advance(DAY - 1, now); S.ended = true; setPlaying(false); return }
        advance(t, now)
      })
    } else paint()
  }
  playBtn.addEventListener('click', () => setPlaying(!S.playing))

  function loadDay(i, keepPlaying) {
    S.day = i; S.focus = null; S.hl = -1; S.follow = true; roomSig = ''
    tapes.querySelectorAll('.tape').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.i === i))
    K('clockD').textContent = dateLabel(days[i].date) + ' · New York time'
    build(); buildPins()
    seek(reduce ? DAY - 1 : START)
    if (reduce) { S.ended = true; setPlaying(false) } else if (keepPlaying && !S.playing) setPlaying(true)
    post()
  }

  // ---- embed: report height only when asked; autoplay once when the floor scrolls into view ----
  function post() { if (!opts.postHeight || dead) return; try { parent.postMessage({ type: 'viz-height', slug: SLUG, h: document.documentElement.scrollHeight }, '*') } catch (e) {} }
  const ro = new ResizeObserver(() => { if (dead) return; const n = maxDesks(); if (n !== capN) { capN = n; S.focus = null; build() } layout(); post(); paint() })
  ro.observe(root)
  if (opts.postHeight) addEventListener('load', post)
  loadDay(0, false)
  let io = null
  if (!reduce && opts.autoplay !== false) {
    io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { io.disconnect(); io = null; setTimeout(() => { if (!dead) setPlaying(true) }, 500) } }, { threshold: 0.3 })
    io.observe(floor)
  }
  if (document.fonts) document.fonts.ready.then(() => { if (!dead) { paint(); post() } })
  function destroy() {
    if (dead) return
    dead = true
    if (timer) { timer.stop(); timer = null }
    ro.disconnect(); if (io) io.disconnect()
    removeEventListener('keydown', onKey); removeEventListener('load', post); document.removeEventListener('pointerdown', onDocDown)
    root.innerHTML = ''; root.classList.remove('cam-floor')
  }
  return { destroy, seek, loadDay, setPlaying, S, renderLog, focus: (k) => { S.focus = k; applyFocus(); strip() } }
  }

  window.CamFloor = { mount }
})()
