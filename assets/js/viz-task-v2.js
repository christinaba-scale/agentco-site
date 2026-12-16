/* #task v2 ("storybook"): each task in window.PY9_TASKRUNS (assets/data/task-runs.js; contract in
   knowledge-base/temp/12-15-26/task-section/schema.md) is told in five chapters on one stage: the ask, the catch
   (context records), the hunt (the run's steps), the hand-in (what it wrote) and the verdict (the rubric).
   One chapter shows at a time, so the section stays one screen tall; long lists page inside their chapter.
   Runs carry labels (A, B) only: no model names, scores or rubric weights may reach the page until results lock. */
;(function () {
  const D = window.PY9_TASKRUNS, root = document.getElementById('t2Mount')
  if (!root || !D || !(D.tasks || []).length) return

  const RM = window.matchMedia('(prefers-reduced-motion: reduce)')
  const still = () => RM.matches
  const CH = [
    { id: 'ask', name: 'The ask', bg: '#FFC940' },
    { id: 'catch', name: 'The catch', bg: '#C9B8FF' },
    { id: 'hunt', name: 'The hunt', bg: '#2D4BEA' },
    { id: 'work', name: 'The hand-in', bg: '#7FE3BD' },
    { id: 'verdict', name: 'The verdict', bg: '#FFA3C4' }
  ]
  const S = { t: 0, ch: 0, run: 0, rec: null, step: 0, out: 0, row: null, turn: 0, only: false, seen: false }

  /* ---------------------------------------------------------------- helpers */
  const ICONS = (window.PY9C && window.PY9C.ICONS) || {}
  const KEY = { slack: 'slack', gmail: 'gmail', docs: 'gdocs', gdocs: 'gdocs', drive: 'gdrive', gdrive: 'gdrive', sheets: 'gsheets', gsheets: 'gsheets', slides: 'gslides', gslides: 'gslides', calendar: 'gcal', gcal: 'gcal', contacts: 'contacts', github: 'github', linear: 'linear', notion: 'notion' }
  const NAME = { slack: 'Slack', gmail: 'Gmail', gdocs: 'Docs', gdrive: 'Drive', gsheets: 'Sheets', gslides: 'Slides', gcal: 'Calendar', contacts: 'Contacts', github: 'GitHub', linear: 'Linear', notion: 'Notion' }
  const TINT = { slack: '#B77BFF', gmail: '#FF8A70', gdocs: '#8FD3FF', gdrive: '#7FE3BD', gsheets: '#7FE3BD', gslides: '#FFC940', gcal: '#8FD3FF', contacts: '#8FD3FF', github: '#F7F4EB', linear: '#C9B8FF', notion: '#F7F4EB' }
  const FACE = ['#FF5B3A', '#8FD3FF', '#7FE3BD', '#C9B8FF', '#FFA3C4', '#FFFEFA']
  const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const VERB = { browse: 'Looked around', search: 'Searched', read: 'Read', list: 'Listed', write: 'Wrote' }
  const KIND = { doc: 'Doc', message: 'Message', event: 'Calendar event', share: 'Share', email: 'Email' }

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const key = (a) => KEY[String(a || '').toLowerCase()] || ''
  const app = (a) => NAME[key(a)] || (/^several$/i.test(a) ? 'Several apps' : esc(a))
  const icon = (a) => ICONS[key(a)] ? `<span class="t2-ic" aria-hidden="true">${ICONS[key(a)]}</span>` : '<span class="t2-ic t2-ic-any" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'
  const first = (n) => String(n || '').split(' ')[0]
  const initials = (n) => String(n || '').split(/\s+/).filter((w) => /^[A-Za-z]/.test(w) && !/^[A-Z]\.$/.test(w)).map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  const day = (ts, year) => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(ts || ''); return m ? `${+m[3]} ${MON[+m[2] - 1]}${year ? ' ' + m[1] : ''}` : esc(ts || '') }
  const aside = (ts) => (/\(([^)]+)\)/.exec(ts || '') || [])[1] || ''
  const count = (n, w) => `${NUM[n] || n} ${w}${n === 1 ? '' : 's'}`
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
  const kind = (t) => t.type === 'multi' ? 'Multi-turn' : 'Single-turn'
  const T = () => D.tasks[S.t]
  const $ = (q, el) => (el || root).querySelector(q)
  const $$ = (q, el) => [...(el || root).querySelectorAll(q)]

  const SVG = {
    next: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    back: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M20 12H5m6-6-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    play: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 4.5h4.2v15H6zm7.8 0H18v15h-4.2z" fill="currentColor"/></svg>',
    met: '<svg class="t2-m met" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5"/><path d="m7 12.4 3.3 3.3L17 9"/></svg>',
    miss: '<svg class="t2-m miss" viewBox="0 0 24 24" aria-hidden="true"><rect x="1.5" y="1.5" width="21" height="21"/><path d="m7.5 7.5 9 9m0-9-9 9"/></svg>',
    none: '<svg class="t2-m none" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/></svg>',
    cursor: '<path d="M2 2l5.2 17 3-6.6 6.8-2.6z" class="t2-cur"/>'
  }
  const mark = (v) => v && v.met === false ? SVG.miss : v && v.met === true ? SVG.met : SVG.none
  const word = (v) => v && v.met === false ? 'Missed' : v && v.met === true ? 'Met' : 'Not graded'
  const burst = (r, n) => { let p = ''; for (let i = 0; i < n * 2; i++) { const a = Math.PI * i / n, q = i % 2 ? r * 0.72 : r; p += `${(Math.cos(a) * q).toFixed(1)},${(Math.sin(a) * q).toFixed(1)} ` } return p }

  /* Light formatting for record and output text: bold, bullets, links shown as text (the URLs are the universe's own, not live). */
  function rich (text) {
    let h = esc(text)
      .replace(/&lt;https?:[^|&\s]+\|([^&]+)&gt;/g, '<span class="t2-lnk">$1</span>')
      .replace(/&lt;(https?:[^&\s]+)&gt;/g, '<span class="t2-lnk">link</span>')
      .replace(/\[([^\]\n]+)\]\(https?:[^)\s]+\)/g, '<span class="t2-lnk">$1</span>')
      .replace(/https?:\/\/([^\/\s]+)\/[^\s<\u0003]*/g, '<span class="t2-lnk">$1/…</span>')
      .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s.,;:)]|$)/gm, '$1<strong>$2</strong>')
    let out = '', ul = false
    h.split('\n').forEach((ln) => {
      const li = /^\s*(?:[-•]|\d+\.)\s+(.*)$/.exec(ln)
      if (li && !/^\s*\d+\./.test(ln)) { out += (ul ? '' : '<ul>') + `<li>${li[1]}</li>`; ul = true; return }
      if (ul) { out += '</ul>'; ul = false }
      if (ln.trim()) out += `<p>${ln}</p>`
    })
    return out + (ul ? '</ul>' : '')
  }

  /* The judge quotes the run's own words in single quotes. Find those fragments in what the run wrote, so a missed row can point at its line. */
  function fragments (reason) {
    const out = [], re = /(^|[\s(\[])'([^]*?)'(?=$|[\s.,;:)\]])/g
    let m
    while ((m = re.exec(reason || ''))) m[2].split(/\.\.\.|…/).map((s) => s.trim()).filter((s) => s.length >= 14).forEach((s) => out.push(s))
    return out
  }

  function prep (t) {
    if (t._p) return t._p
    const recs = (t.context || []).slice().sort((a, b) => String(a.ts).localeCompare(String(b.ts)))
    const groups = []
    const rows = (t.rubric || []).map((r) => {
      const m = /^([^:]{2,22}):\s+(.*)$/.exec(r.text)
      const g = m ? m[1] : 'The run'
      if (!groups.includes(g)) groups.push(g)
      return { id: r.id, group: g, text: cap(m ? m[2] : r.text) }
    }).sort((a, b) => groups.indexOf(a.group) - groups.indexOf(b.group))
    rows.forEach((r, i) => (r.no = i + 1))
    const runs = (t.runs || []).map((run) => {
      const found = {}
      ;(run.steps || []).forEach((s) => (s.recordIds || []).forEach((id) => { if (!(id in found)) found[id] = s.n }))
      const outs = run.outputs || [], marks = outs.map(() => []), rowAt = {}
      rows.forEach((row) => {
        const v = (run.verdicts || {})[row.id]
        if (!v || v.met !== false) return
        const want = /\bDM\b|message/i.test(v.reason) ? 'message' : /\bdoc\b/i.test(v.reason) ? 'doc' : ''
        fragments(v.reason).forEach((f) => {
          let hits = outs.map((o, i) => ({ i, a: String(o.text || '').indexOf(f) })).filter((h) => h.a >= 0)
          if (hits.some((h) => outs[h.i].kind === want)) hits = hits.filter((h) => outs[h.i].kind === want)
          hits.forEach((h) => {
            if (marks[h.i].some((k) => h.a < k.b && h.a + f.length > k.a)) return
            marks[h.i].push({ a: h.a, b: h.a + f.length, row: row.id })
            if (!(row.id in rowAt)) rowAt[row.id] = h.i
          })
        })
      })
      marks.forEach((m) => m.sort((x, y) => x.a - y.a))
      const missed = rows.filter((r) => ((run.verdicts || {})[r.id] || {}).met === false)
      return { found, marks, rowAt, missed }
    })
    return (t._p = { recs, rows, groups, runs })
  }

  const requester = (t) => (t.people || []).find((p) => /requester/i.test(p.role)) || (t.people || [])[0] || { name: 'The requester', role: '' }
  const face = (t, name, cls) => {
    const i = Math.max(0, (t.people || []).findIndex((p) => p.name === name))
    return `<span class="t2-face ${cls || ''}" style="--c:${FACE[i % FACE.length]}" aria-hidden="true">${esc(initials(name))}</span>`
  }
  const runToggle = (t) => `<div class="t2-runs" role="group" aria-label="Which run">${(t.runs || []).map((r, i) => `<button type="button" class="t2-runb" data-act="run" data-i="${i}" aria-pressed="${i === S.run}">Run ${esc(r.label)}</button>`).join('')}</div>`
  const stampText = (t, i) => { const n = prep(t).runs[i].missed.length; return n ? `Missed ${count(n, 'check')}` : 'Met every check' }

  /* ---------------------------------------------------------------- chapter 1: the ask */
  function ask (t) {
    const req = requester(t), multi = t.type === 'multi', turns = multi ? (t.turns || []) : [{ n: 1, text: t.prompt }]
    const q = String(t.question || '').split(' '), cut = Math.max(0, q.length - 3)
    const tags = (t.tags || []).map((g, i) => `<li class="a" style="--i:${3 + i};--r:${[-2, 1.5, -1, 2.5, -1.5, 1][i % 6]}deg;--c:var(--t${i % 5})">${key(g) ? icon(g) : ''}${esc(g)}</li>`).join('')
    const cast = (t.people || []).map((p) => `<li>${face(t, p.name)}<span><b>${esc(p.name)}</b><small>${esc(p.role)}</small></span></li>`).join('')
    return `<div class="t2-g t2-g-ask">
      <div class="t2-col">
        <p class="t2-kick a" style="--i:0">${kind(t)} task, built on ${esc(t.slice)} of <a href="#universe">the company’s timeline</a></p>
        <h3 class="t2-q a" style="--i:1">${esc(q.slice(0, cut).join(' '))} <span class="t2-mk">${esc(q.slice(cut).join(' '))}</span></h3>
        <ul class="t2-tags">${tags}</ul>
        <p class="t2-req a" style="--i:5">${esc(t.request)}</p>
        <ul class="t2-cast a" style="--i:6" aria-label="The people">${cast}</ul>
      </div>
      <div class="t2-chat a" style="--i:2">
        <div class="t2-chat-h">${face(t, req.name, 'lg')}<p><b>${esc(req.name)}</b><small>${multi ? `writes to the agent, ${count(turns.length, 'time')}` : 'writes to the agent, once'}</small></p></div>
        ${multi ? `<div class="t2-turns" role="group" aria-label="${esc(first(req.name))}’s messages"><span class="t2-turns-l">Turn</span>${turns.map((u, i) => `<button type="button" data-act="turn" data-i="${i}" aria-pressed="${i === S.turn}" aria-label="Turn ${esc(u.n)}">${esc(u.n)}</button>`).join('')}</div>` : ''}
        <div class="t2-bubble"><p class="t2-typed" id="t2-typed"></p></div>
        <p class="t2-exact">${multi ? 'Every word as sent. Pick a turn to read it.' : 'The exact prompt, typos and all.'}</p>
        <div class="t2-agent" id="t2-agent"><span class="t2-agent-i" aria-hidden="true"><svg viewBox="0 0 20 22" width="18" height="20">${SVG.cursor}</svg></span><span class="t2-dots" aria-hidden="true"><i></i><i></i><i></i></span><span id="t2-agent-t"></span></div>
      </div>
    </div>`
  }
  let typeRaf = 0
  function typeTurn () {
    const t = T(), el = $('#t2-typed'), multi = t.type === 'multi'
    if (!el) return
    const turns = multi ? (t.turns || []) : [{ n: 1, text: t.prompt }], text = String((turns[S.turn] || turns[0] || {}).text || '')
    const who = first(requester(t).name), agent = $('#t2-agent')
    $('#t2-agent-t').textContent = !multi ? 'The agent gets to work.' : S.turn < turns.length - 1 ? `The agent works, then ${who} writes again.` : 'The agent signs off.'
    cancelAnimationFrame(typeRaf)
    agent.classList.remove('on')
    if (still() || !S.seen) { el.textContent = text; agent.classList.add('on'); return }
    el.innerHTML = '<span class="t2-ty-on"></span><span class="t2-ty-off"></span>'
    const on = el.firstChild, off = el.lastChild, dur = Math.min(2200, Math.max(600, text.length * 8))
    off.textContent = text
    let t0 = 0
    const tick = (now) => {
      t0 = t0 || now
      const k = Math.min(text.length, Math.round((now - t0) / dur * text.length))
      on.textContent = text.slice(0, k); off.textContent = text.slice(k)
      if (k < text.length) typeRaf = requestAnimationFrame(tick)
      else { on.classList.add('done'); agent.classList.add('on') }
    }
    typeRaf = requestAnimationFrame(tick)
  }

  /* ---------------------------------------------------------------- chapter 2: the catch */
  function catchScene (t) {
    const P = prep(t), recs = P.recs
    if (!recs.some((r) => r.id === S.rec)) S.rec = (recs[0] || {}).id
    return `<div class="t2-g t2-g-catch">
      <div class="t2-col">
        <h3 class="t2-h a" style="--i:0">Where the truth hides.</h3>
        <p class="t2-lead a" style="--i:1">${esc(t.whereHidden)}</p>
        <div class="t2-board${recs.length > 6 ? '' : ' wide'}" style="--cols:${recs.length > 6 ? 5 : 3}" role="group" aria-label="The records this task rests on, oldest first">
          <svg class="t2-string" aria-hidden="true"><path pathLength="1"/></svg>
          ${recs.map((r, i) => `<button type="button" class="t2-pinned" data-act="rec" data-id="${esc(r.id)}" aria-pressed="${r.id === S.rec}" style="--i:${i};--r:${[-3, 2, -1.5, 3, -2.5, 1.5, -2, 2.5, -1, 3][i % 10]}deg">
            <span class="t2-pin" aria-hidden="true"></span>
            <span class="t2-pinned-h">${icon(r.app)}<span>${day(r.ts)}</span></span>
            <span class="t2-pinned-t">${esc(r.title || r.where)}</span>
            <span class="t2-pinned-x">${esc(String(r.text || '').slice(0, 90))}</span>
            <span class="t2-pinned-f">${esc(first(r.from))}</span>
          </button>`).join('')}
        </div>
        <p class="t2-hint a" style="--i:4">Pinned oldest to newest. Pick a card to read it.</p>
      </div>
      <div class="t2-reader a" style="--i:3" id="t2-reader" aria-live="polite"></div>
    </div>`
  }
  function reader () {
    const t = T(), P = prep(t), el = $('#t2-reader')
    if (!el) return
    const i = Math.max(0, P.recs.findIndex((r) => r.id === S.rec)), r = P.recs[i]
    const seen = (t.runs || []).map((run, k) => {
      const n = P.runs[k].found[r.id]
      return n ? `<button type="button" class="t2-seen yes" data-act="goto-step" data-run="${k}" data-step="${n}"><i aria-hidden="true"></i>Run ${esc(run.label)} found it at step ${n}</button>` : `<span class="t2-seen no"><i aria-hidden="true"></i>Run ${esc(run.label)} never turned it up</span>`
    }).join('')
    el.innerHTML = `<div class="t2-paper t2-swap">
        <header class="t2-paper-h">${icon(r.app)}<span>${app(r.app)}</span><span class="t2-where">${esc(r.where)}</span></header>
        <h4 class="t2-paper-t">${esc(r.title || '')}</h4>
        <p class="t2-paper-m">${esc(r.from)} · ${day(r.ts, true)}${aside(r.ts) ? ` · ${esc(aside(r.ts))}` : ''}</p>
        <div class="t2-scroll t2-rich" tabindex="0" role="region" aria-label="Record text">${rich(r.text)}</div>
        <div class="t2-seens">${seen}</div>
      </div>
      <div class="t2-pager"><button type="button" class="t2-rnd" data-act="recnav" data-d="-1" aria-label="Previous record">${SVG.back}</button><span>Record ${i + 1} of ${P.recs.length}</span><button type="button" class="t2-rnd" data-act="recnav" data-d="1" aria-label="Next record">${SVG.next}</button></div>`
    $$('.t2-pinned').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === S.rec))
  }
  /* The string runs pin to pin in date order. Pins sit at each card's rotation origin, so layout offsets give their true position. */
  function string () {
    const board = $('.t2-board')
    if (!board) return
    const rows = {}
    $$('.t2-pinned', board).forEach((c) => (rows[c.offsetTop] = rows[c.offsetTop] || []).push([c.offsetLeft + c.offsetWidth / 2, c.offsetTop - 1]))
    const ys = Object.keys(rows).map(Number).sort((x, y) => x - y)
    let d = ''
    ys.forEach((y, k) => {
      const pts = rows[y].slice()
      if (k) pts.unshift([-16, y + 5])
      if (k < ys.length - 1) pts.push([board.scrollWidth + 16, y + 5])
      pts.forEach((p, i) => {
        if (!i) { d += `M${p[0]} ${p[1]}`; return }
        const q = pts[i - 1]
        d += ` Q${(p[0] + q[0]) / 2} ${(p[1] + q[1]) / 2 + 7 + Math.abs(p[0] - q[0]) * 0.05} ${p[0]} ${p[1]}`
      })
    })
    $('.t2-string path', board).setAttribute('d', d)
  }

  /* ---------------------------------------------------------------- chapter 3: the hunt */
  function hunt (t) {
    const run = t.runs[S.run], n = (run.steps || []).length
    if (!n) return `<div class="t2-g"><div class="t2-col"><h3 class="t2-h">Follow the agent.</h3>${runToggle(t)}<p class="t2-lead">[todo] No steps recorded for Run ${esc(run.label)} yet.</p></div></div>`
    S.step = Math.min(S.step, n - 1)
    return `<div class="t2-hunt">
      <div class="t2-hunt-h">
        <div><h3 class="t2-h a" style="--i:0">Follow the agent.</h3>
        <p class="t2-lead a" style="--i:1">Every stop is a stretch of Run ${esc(run.label)}. The bigger the dot, the more it looked around.</p></div>
        ${runToggle(t)}
      </div>
      <div class="t2-g t2-g-hunt">
        <div class="t2-trackbox a" style="--i:2">
          <div class="t2-track" id="t2-track"></div>
          <div class="t2-scrub">
            <button type="button" class="t2-play" data-act="play" aria-label="Play the run">${SVG.play}</button>
            <input class="t2-range" id="t2-range" type="range" min="1" max="${n}" step="1" value="${S.step + 1}" aria-label="Step of the run">
            <span class="t2-count" aria-hidden="true">Step <b id="t2-count">${S.step + 1}</b> of ${n}</span>
          </div>
          <ul class="t2-legend" aria-label="Key">
            <li><svg viewBox="-12 -12 24 24" aria-hidden="true"><circle r="7" class="k-look"/></svg>looked around</li>
            <li><svg viewBox="-12 -12 24 24" aria-hidden="true"><polygon points="${burst(11, 8)}" class="k-find"/></svg>found a record</li>
            <li><svg viewBox="-12 -12 24 24" aria-hidden="true"><rect x="-8" y="-8" width="16" height="16" class="k-write"/></svg>wrote something</li>
          </ul>
        </div>
        <div class="t2-side a" style="--i:3">
          <div class="t2-step" id="t2-step"></div>
          <div class="t2-tray" id="t2-tray"></div>
        </div>
      </div>
    </div>`
  }
  const tidyStep = (s) => String(s.summary || '').replace(/ across (.+)$/, (m, list) => {
    const named = list.split(', ').filter((a) => a !== 'Several')
    return ' across ' + (named.length === list.split(', ').length ? named.join(', ') : named.length ? named.join(', ') + ' and other apps' : 'several apps')
  })
  let geo = null
  function track () {
    const t = T(), box = $('#t2-track'), run = t.runs[S.run]
    if (!box || !run) return
    const steps = run.steps || [], n = steps.length, W = Math.max(280, box.clientWidth)
    const cols = Math.max(5, Math.min(Math.floor((W - 60) / 42), Math.max(6, Math.ceil(n / 4)), 10)), rows = Math.ceil(n / cols), rh = Math.round(Math.max(58, Math.min(92, 252 / Math.max(1, rows - 1)))), top = 38, px = rh / 2 + 16, sx = (W - px * 2) / (cols - 1)
    const k = sx > 90 ? 1.4 : sx > 64 ? 1.2 : 1
    const H = top + (rows - 1) * rh + 32
    const pts = steps.map((s, i) => { const r = Math.floor(i / cols), c = i % cols; return [px + (r % 2 ? cols - 1 - c : c) * sx, top + r * rh, r] })
    let d = `M${pts[0][0]} ${pts[0][1]}`; const len = [0]
    for (let i = 1; i < n; i++) {
      const turn = pts[i][2] !== pts[i - 1][2]
      d += turn ? ` A${rh / 2} ${rh / 2} 0 0 ${pts[i - 1][2] % 2 ? 0 : 1} ${pts[i][0]} ${pts[i][1]}` : ` L${pts[i][0]} ${pts[i][1]}`
      len.push(len[i - 1] + (turn ? Math.PI * rh / 2 : sx))
    }
    geo = { pts, len, total: len[n - 1] || 1, W }
    const multi = t.type === 'multi'
    const nodes = steps.map((s, i) => {
      const c = +(/^(\d+)/.exec(s.summary) || /^Ran (\d+)/.exec(s.summary) || [0, 1])[1]
      const shape = s.action === 'write' ? '<rect x="-9" y="-9" width="18" height="18" class="k-write"/>'
        : (s.recordIds || []).length ? `<polygon points="${burst(13, 8)}" class="k-find"/>`
          : `<circle r="${s.action === 'browse' ? Math.max(4.5, Math.min(13, 3.5 + Math.sqrt(c) * 0.95)).toFixed(1) : 6.5}" class="k-look" style="--c:${TINT[key(s.app)] || 'rgb(247 244 235 / .55)'}"/>`
      const flag = multi && (!i || steps[i - 1].turn !== s.turn) ? `<g class="t2-flag" transform="translate(0 ${-13 - 9 * k})"><rect x="-24" y="-9" width="48" height="17"/><text y="4" text-anchor="middle">Turn ${esc(s.turn)}</text></g>` : ''
      return `<g class="t2-node" data-act="node" data-i="${i}" transform="translate(${pts[i][0]} ${pts[i][1]})"><g class="t2-pop" style="--i:${i}"><g transform="scale(${k})">${shape}</g></g>${flag}<circle r="${17 * k}" class="t2-hit"/></g>`
    }).join('')
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
      <path d="${d}" class="t2-road"/><path d="${d}" class="t2-done" id="t2-done" style="stroke-dasharray:${geo.total} ${geo.total}"/>
      ${nodes}
      <g class="t2-token" id="t2-token"><circle r="${19 * k}" class="t2-ring"/><g transform="translate(${7 * k} ${8 * k}) scale(${k})">${SVG.cursor}</g></g>
    </svg>`
    step(S.step, true)
  }
  function step (i, quiet) {
    const t = T(), run = t.runs[S.run], steps = run.steps || [], P = prep(t)
    if (!geo || !steps.length) return
    S.step = i = Math.max(0, Math.min(steps.length - 1, i))
    const s = steps[i], tok = $('#t2-token'), done = $('#t2-done'), range = $('#t2-range')
    if (!tok) return
    tok.style.transform = `translate(${geo.pts[i][0]}px, ${geo.pts[i][1]}px)`
    done.style.strokeDashoffset = geo.total - geo.len[i]
    $$('.t2-node').forEach((g, k) => g.classList.toggle('now', k === i))
    range.value = i + 1
    range.setAttribute('aria-valuetext', `Step ${i + 1} of ${steps.length}: ${tidyStep(s)}`)
    $('#t2-count').textContent = i + 1
    const found = (s.recordIds || []).map((id) => (t.context || []).find((r) => r.id === id)).filter(Boolean)
    $('#t2-step').innerHTML = `<div class="t2-stepcard${quiet ? '' : ' t2-swap'}">
      <div class="t2-step-h"><span class="t2-step-n">${i + 1}</span><span class="t2-step-a">${icon(s.app)}<b>${app(s.app)}</b><em>${VERB[s.action] || cap(esc(s.action))}</em></span>${t.type === 'multi' ? `<span class="t2-pill">Turn ${esc(s.turn)}</span>` : ''}</div>
      <p class="t2-step-s">${esc(tidyStep(s))}</p>
      ${found.length ? `<div class="t2-step-f"><span>Turned up</span>${found.map((r) => `<button type="button" class="t2-chip find" data-act="goto-rec" data-id="${esc(r.id)}">${icon(r.app)}${esc(r.title || r.where)}</button>`).join('')}</div>` : ''}
      ${s.action === 'write' ? `<div class="t2-step-f"><button type="button" class="t2-chip write" data-act="goto-out" data-step="${i}">See what it wrote ${SVG.next}</button></div>` : ''}
    </div>`
    const lit = (r) => P.runs[S.run].found[r.id] && P.runs[S.run].found[r.id] <= s.n
    const last = i === steps.length - 1, gaps = P.recs.some((r) => !P.runs[S.run].found[r.id])
    const tray = $('#t2-tray')
    if (!tray.firstChild) {
      tray.innerHTML = `<h4 class="t2-lbl">Records turned up so far</h4><ul class="t2-tray-l">${P.recs.map((r) => `<li><button type="button" class="t2-tr" data-act="goto-rec" data-id="${esc(r.id)}">${icon(r.app)}<span>${esc(r.title || r.where)}</span></button></li>`).join('')}</ul><p class="t2-tray-n"></p>`
    }
    $$('.t2-tr', tray).forEach((b, k) => {
      const on = !!lit(P.recs[k])
      b.classList.toggle('on', on)
      b.setAttribute('aria-label', `${P.recs[k].title || P.recs[k].where}: ${on ? 'found' : 'not found yet'}. Open the record`)
    })
    $('.t2-tray-n', tray).textContent = last && gaps ? `Run ${run.label} finished without the faded ones.` : last ? `Run ${run.label} turned up every record.` : 'Each one lights up when the run first sees it.'
  }
  let timer = 0
  function play (on) {
    clearInterval(timer); timer = 0
    const b = $('.t2-play')
    if (on) {
      const n = (T().runs[S.run].steps || []).length
      if (S.step >= n - 1) step(0)
      timer = setInterval(() => { if (S.step >= n - 1) play(false); else step(S.step + 1) }, 620)
    }
    if (b) { b.innerHTML = on ? SVG.pause : SVG.play; b.setAttribute('aria-label', on ? 'Pause the run' : 'Play the run'); b.classList.toggle('on', !!on) }
  }

  /* ---------------------------------------------------------------- chapter 4: the hand-in */
  function work (t) {
    const run = t.runs[S.run], outs = run.outputs || [], P = prep(t).runs[S.run]
    S.out = Math.min(S.out, Math.max(0, outs.length - 1))
    const flagged = P.marks.some((m) => m.length)
    return `<div class="t2-g t2-g-work">
      <div class="t2-col">
        <h3 class="t2-h a" style="--i:0">What it handed in.</h3>
        <p class="t2-lead a" style="--i:1">${outs.length ? `Everything Run ${esc(run.label)} wrote, sent or booked, in order.` : `Run ${esc(run.label)} wrote nothing.`}</p>
        <div class="a" style="--i:2">${runToggle(t)}</div>
        <ul class="t2-outs a" style="--i:3" aria-label="What Run ${esc(run.label)} produced">${outs.map((o, i) => `<li><button type="button" class="t2-outb" data-act="out" data-i="${i}" aria-pressed="${i === S.out}">${icon(o.app)}<span><b>${KIND[o.kind] || cap(esc(o.kind))}</b> <small>${esc(o.to || '')}</small></span>${P.marks[i].length ? '<i class="t2-flagged" title="Has lines the grader flagged" aria-label="Has lines the grader flagged"></i>' : ''}</button></li>`).join('')}</ul>
        ${flagged ? '<p class="t2-hint a" style="--i:4"><mark class="t2-hl demo">Marked lines</mark> are what the grader flagged. Select one to see why.</p>' : ''}
      </div>
      <div class="t2-art a" style="--i:2" id="t2-art" aria-live="polite"></div>
    </div>`
  }
  function marked (text, marks) {
    let s = '', at = 0
    marks.forEach((m) => { s += text.slice(at, m.a) + '\u0001' + m.row + '\u0002' + text.slice(m.a, m.b) + '\u0003'; at = m.b })
    return rich(s + text.slice(at))
      .replace(/\u0001([^\u0002]*)\u0002/g, '<mark class="t2-hl" role="button" tabindex="0" data-act="goto-row" data-row="$1" aria-label="Flagged by the grader. Open the reason.">')
      .replace(/\u0003/g, '</mark>')
  }
  function art (flash) {
    const t = T(), run = t.runs[S.run], o = (run.outputs || [])[S.out], el = $('#t2-art')
    if (!el) return
    if (!o) { el.innerHTML = ''; return }
    const P = prep(t).runs[S.run], body = marked(String(o.text || ''), P.marks[S.out]), req = requester(t)
    const cutOff = (o.text || '').length > 5000 && !/[.!?”")\]]\s*$/.test(o.text)
    let inner
    if (o.kind === 'message') {
      inner = `<div class="t2-msg">${face(t, req.name)}<div><p class="t2-msg-h"><b>${esc(req.name)}</b><small>sent by the agent</small></p><div class="t2-scroll t2-rich" tabindex="0" role="region" aria-label="Message text">${body}</div></div></div>`
    } else if (o.kind === 'event') {
      const ln = String(o.text || '').split('\n'), when = /^\d{4}-\d\d-\d\d/.test(ln[1] || '') ? ln[1] : ''
      inner = `<div class="t2-evt"><div class="t2-cal" aria-hidden="true"><span>${when ? MON[+when.slice(5, 7) - 1] : ''}</span><b>${when ? +when.slice(8, 10) : ''}</b></div><div><h4 class="t2-paper-t">${esc(ln[0])}</h4><p class="t2-paper-m">${when ? day(when, true) : ''}</p><div class="t2-scroll t2-rich" tabindex="0" role="region" aria-label="Event text">${rich(ln.slice(when ? 2 : 1).join('\n'))}</div></div></div>`
    } else {
      inner = `<div class="t2-scroll t2-rich${o.kind === 'doc' ? ' t2-doc' : ''}" tabindex="0" role="region" aria-label="${KIND[o.kind] || 'Output'} text">${body}${cutOff ? '<p class="t2-cut">The doc goes on from here.</p>' : ''}</div>`
    }
    const outs = run.outputs
    el.innerHTML = `<div class="t2-paper t2-swap t2-k-${esc(o.kind)}">
        <header class="t2-paper-h">${icon(o.app)}<span>${app(o.app)}</span><span class="t2-where">${esc(o.to || '')}</span>${P.marks[S.out].length ? `<button type="button" class="t2-chip find" data-act="jump">Jump to a marked line</button>` : ''}</header>
        ${inner}
      </div>
      <div class="t2-pager"><button type="button" class="t2-rnd" data-act="outnav" data-d="-1" aria-label="Previous item">${SVG.back}</button><span>${S.out + 1} of ${outs.length} from Run ${esc(run.label)}</span><button type="button" class="t2-rnd" data-act="outnav" data-d="1" aria-label="Next item">${SVG.next}</button></div>`
    $$('.t2-outb').forEach((b, k) => b.setAttribute('aria-pressed', k === S.out))
    if (flash) {
      const m = $(`.t2-hl[data-row="${flash}"]`, el), sc = m && m.closest('.t2-scroll')
      if (m) { sc.scrollTop = Math.max(0, m.offsetTop - sc.offsetTop - 60); m.classList.add('flash') }
    }
  }

  /* ---------------------------------------------------------------- chapter 5: the verdict */
  function verdict (t) {
    const P = prep(t), runs = t.runs || []
    const anyMiss = (r) => runs.some((run) => ((run.verdicts || {})[r.id] || {}).met === false)
    if (S.row == null || !P.rows[S.row]) S.row = Math.max(0, P.rows.findIndex(anyMiss))
    const dom = (r, i) => {
      const vs = runs.map((run) => (run.verdicts || {})[r.id])
      return `<button type="button" class="t2-dom${anyMiss(r) ? ' hasmiss' : ''}" data-act="row" data-i="${i}" aria-pressed="${i === S.row}" style="--i:${i}" aria-label="Check ${r.no}, ${esc(r.group)}: ${esc(r.text)} ${runs.map((run, k) => `Run ${esc(run.label)}: ${word(vs[k]).toLowerCase()}.`).join(' ')}"><span class="t2-dn">${r.no}</span>${vs.map(mark).join('')}</button>`
    }
    const keyTile = `<span class="t2-dkey" aria-hidden="true"><span class="t2-dn">&nbsp;</span>${runs.map((r) => `<b>${esc(r.label)}</b>`).join('')}</span>`
    return `<div class="t2-g t2-g-verdict">
      <div class="t2-col">
        <h3 class="t2-h a" style="--i:0">How it was graded.</h3>
        <p class="t2-lead a" style="--i:1">A grader read each run against ${count(P.rows.length, 'check')}. Every tile is one check: a circle with a tick is met, a square with a cross is missed.</p>
        <div class="t2-stamps">${runs.map((run, k) => `<div class="t2-stamp ${P.runs[k].missed.length ? 'miss' : 'pass'}" style="--i:${k};--r:${k % 2 ? 2.5 : -3}deg"><span>Run ${esc(run.label)}</span><b>${P.runs[k].missed.length ? SVG.miss : SVG.met}${stampText(t, k)}</b>${P.runs[k].missed.length ? '' : `<span class="t2-conf" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((c) => `<i style="--a:${c * 30 + 8}deg;--d:${70 + (c * 37) % 50}px;--c:var(--${['sun', 'tomato', 'cobalt', 'mint', 'lilac', 'pink'][c % 6]})"></i>`).join('')}</span>`}</div>`).join('')}</div>
        <div class="t2-doms${S.only ? ' only' : ''}" role="group" aria-label="Rubric checks">
          ${P.groups.map((g) => `<div class="t2-dgrp"><h4 class="t2-lbl">${esc(g)}</h4><div class="t2-drow">${keyTile}${P.rows.map((r, i) => r.group === g ? dom(r, i) : '').join('')}</div></div>`).join('')}
        </div>
        <button type="button" class="t2-only" data-act="only" aria-pressed="${S.only}">${SVG.miss}Missed checks only</button>
      </div>
      <div class="t2-detail a" style="--i:3" id="t2-detail" aria-live="polite"></div>
    </div>`
  }
  function detail () {
    const t = T(), P = prep(t), el = $('#t2-detail'), r = P.rows[S.row]
    if (!el || !r) return
    el.innerHTML = `<div class="t2-paper t2-swap">
        <header class="t2-paper-h"><span class="t2-step-n sm">${r.no}</span><span>of ${P.rows.length} checks</span><span class="t2-pill">${esc(r.group)}</span></header>
        <p class="t2-d-t">${esc(r.text)}</p>
        <ul class="t2-d-runs t2-scroll" tabindex="0" role="region" aria-label="What the grader said">${(t.runs || []).map((run, k) => {
          const v = (run.verdicts || {})[r.id], miss = v && v.met === false, at = P.runs[k].rowAt[r.id]
          return `<li class="${miss ? 'miss' : 'met'}"><p class="t2-d-rh">${mark(v)}<b>Run ${esc(run.label)}</b><span>${word(v)}</span></p>
            <p class="t2-d-why">${esc((v && v.reason) || (miss ? 'No reason recorded.' : ''))}</p>
            ${miss && at != null ? `<button type="button" class="t2-chip write" data-act="goto-mark" data-run="${k}" data-out="${at}" data-row="${esc(r.id)}">See the line in Run ${esc(run.label)}’s work ${SVG.next}</button>` : ''}</li>`
        }).join('')}</ul>
      </div>
      <div class="t2-pager"><button type="button" class="t2-rnd" data-act="rownav" data-d="-1" aria-label="Previous check">${SVG.back}</button><span>${S.only ? 'Missed checks' : 'All checks'}</span><button type="button" class="t2-rnd" data-act="rownav" data-d="1" aria-label="Next check">${SVG.next}</button></div>`
    $$('.t2-dom').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.i === S.row))
  }
  function rowNav (d) {
    const P = prep(T()), n = P.rows.length, ok = (i) => !S.only || $(`.t2-dom[data-i="${i}"]`).classList.contains('hasmiss')
    let i = S.row
    for (let k = 0; k < n; k++) { i = (i + d + n) % n; if (ok(i)) break }
    S.row = i; detail()
  }

  /* ---------------------------------------------------------------- shell */
  const SCENE = { ask, catch: catchScene, hunt, work, verdict }
  const AFTER = { ask: typeTurn, catch: () => { reader(); string() }, hunt: track, work: () => art(), verdict: detail }
  root.classList.add('t2')
  root.innerHTML = `
    <div class="t2-tasks" role="tablist" aria-label="Tasks">${D.tasks.map((t, i) => `<button type="button" class="t2-task" role="tab" id="t2-task-${i}" aria-controls="t2-stage" aria-selected="${!i}" tabindex="${i ? -1 : 0}" data-act="task" data-i="${i}">
      <span class="t2-task-g" aria-hidden="true">${t.type === 'multi' ? '<i></i><i></i><i></i>' : '<i></i>'}</span>
      <span><small>${kind(t)} · ${esc(t.slice)}</small><b>${esc(t.title)}</b></span></button>`).join('')}</div>
    <div class="t2-stage" id="t2-stage" role="tabpanel" aria-labelledby="t2-task-0">
      <div class="t2-wipe" aria-hidden="true"></div>
      <div class="t2-deco" aria-hidden="true"><i class="t2-d1"></i><svg class="t2-d2" viewBox="-50 -50 100 100"><polygon points="${burst(50, 14)}"/></svg></div>
      <div class="t2-chs" role="tablist" aria-label="Chapters">${CH.map((c, i) => `<button type="button" class="t2-ch" role="tab" id="t2-ch-${i}" aria-controls="t2-scene" aria-selected="${!i}" tabindex="${i ? -1 : 0}" data-act="ch" data-i="${i}"><span class="t2-ch-n">${i + 1}</span><span class="t2-ch-t">${c.name}</span></button>`).join('')}</div>
      <div class="t2-scene" id="t2-scene" role="tabpanel" aria-labelledby="t2-ch-0" tabindex="-1"></div>
      <div class="t2-foot">
        <button type="button" class="t2-back" data-act="back">${SVG.back}<span>Back</span></button>
        <p class="t2-where-am" aria-hidden="true"></p>
        <button type="button" class="t2-next" data-act="next"><span></span>${SVG.next}</button>
      </div>
    </div>
    <p class="t2-fine"></p>
    <p class="t2-sr" aria-live="polite"></p>`
  const stage = $('#t2-stage'), scene = $('#t2-scene'), wipeEl = $('.t2-wipe')

  let enterT = 0
  function render (enter) {
    play(false); cancelAnimationFrame(typeRaf)
    const id = CH[S.ch].id
    scene.className = `t2-scene t2-s-${id}${enter && !still() && S.seen ? ' t2-enter' : ''}`
    scene.innerHTML = SCENE[id](T())
    AFTER[id]()
    clearTimeout(enterT)
    enterT = setTimeout(() => scene.classList.remove('t2-enter'), 2400)
  }
  function nav () {
    const t = T(), last = S.ch === CH.length - 1, more = D.tasks.length > 1
    root.dataset.ch = CH[S.ch].id
    $$('.t2-ch').forEach((b, i) => { b.setAttribute('aria-selected', i === S.ch); b.tabIndex = i === S.ch ? 0 : -1; b.classList.toggle('past', i < S.ch) })
    $$('.t2-task').forEach((b, i) => { b.setAttribute('aria-selected', i === S.t); b.tabIndex = i === S.t ? 0 : -1 })
    stage.setAttribute('aria-labelledby', `t2-task-${S.t}`)
    scene.setAttribute('aria-labelledby', `t2-ch-${S.ch}`)
    $('.t2-back').disabled = S.ch === 0
    $('.t2-next span').textContent = !last ? `Next: ${CH[S.ch + 1].name}` : more ? `Next task: ${D.tasks[(S.t + 1) % D.tasks.length].title}` : 'Back to the start'
    $('.t2-where-am').textContent = `Chapter ${S.ch + 1} of ${CH.length}`
    $('.t2-fine').textContent = `Runs ${(t.runs || []).map((r) => r.label).join(' and ')} come from an earlier version of this task (${t.version}). Which models ran them is held until results are published.`
  }
  let wipeN = 0
  function wipe (from) {
    const bg = CH[S.ch].bg, n = ++wipeN
    if (still() || !S.seen) { root.style.setProperty('--shown', bg); return }
    const st = stage.getBoundingClientRect(), r = (from || stage).getBoundingClientRect()
    const x = r.left + r.width / 2 - st.left, y = r.top + r.height / 2 - st.top
    wipeEl.style.transition = 'none'
    wipeEl.style.background = bg
    wipeEl.style.clipPath = `circle(0px at ${x}px ${y}px)`
    void wipeEl.offsetWidth
    wipeEl.style.transition = ''
    wipeEl.style.clipPath = `circle(${Math.ceil(Math.hypot(st.width, st.height))}px at ${x}px ${y}px)`
    setTimeout(() => { if (n === wipeN) { root.style.setProperty('--shown', bg); wipeEl.style.transition = 'none'; wipeEl.style.clipPath = 'circle(0px at 0 0)' } }, 640)
  }
  function go (ch, from, quietScroll) {
    S.ch = Math.max(0, Math.min(CH.length - 1, ch))
    wipe(from); nav(); render(true)
    $('.t2-sr').textContent = `Chapter ${S.ch + 1} of ${CH.length}: ${CH[S.ch].name}`
    const top = stage.getBoundingClientRect().top
    if (!quietScroll && (top < 0 || top > window.innerHeight * 0.6)) stage.scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' })
  }
  function task (i, from) {
    S.t = i; S.run = 0; S.rec = null; S.step = 0; S.out = 0; S.row = null; S.turn = 0; S.only = false
    go(0, from)
  }

  const ACT = {
    task: (b) => { if (+b.dataset.i !== S.t) task(+b.dataset.i, b) },
    ch: (b) => { if (+b.dataset.i !== S.ch) go(+b.dataset.i, b) },
    back: (b) => go(S.ch - 1, b),
    next: (b) => { if (S.ch < CH.length - 1) go(S.ch + 1, b); else task((S.t + 1) % D.tasks.length, b) },
    turn: (b) => { S.turn = +b.dataset.i; $$('.t2-turns button').forEach((x, i) => x.setAttribute('aria-pressed', i === S.turn)); typeTurn() },
    rec: (b) => { S.rec = b.dataset.id; reader() },
    recnav: (b) => { const rs = prep(T()).recs, i = rs.findIndex((r) => r.id === S.rec); S.rec = rs[(i + +b.dataset.d + rs.length) % rs.length].id; reader() },
    run: (b) => { S.run = +b.dataset.i; S.step = 0; S.out = 0; render(false); if (!still()) scene.classList.add('t2-rerun') },
    play: () => play(!timer),
    node: (b) => { play(false); step(+b.dataset.i) },
    out: (b) => { S.out = +b.dataset.i; art() },
    jump: () => {
      const sc = $('#t2-art .t2-scroll'), ms = $$('#t2-art .t2-hl'), top = (m) => m.offsetTop - sc.offsetTop - 70
      const m = ms.find((x) => top(x) > sc.scrollTop + 4) || ms[0]
      if (!m) return
      sc.scrollTo({ top: Math.max(0, top(m)), behavior: still() ? 'auto' : 'smooth' })
      ms.forEach((x) => x.classList.remove('flash')); void m.offsetWidth; m.classList.add('flash')
    },
    outnav: (b) => { const n = T().runs[S.run].outputs.length; S.out = (S.out + +b.dataset.d + n) % n; art() },
    row: (b) => { S.row = +b.dataset.i; detail() },
    rownav: (b) => rowNav(+b.dataset.d),
    only: (b) => {
      S.only = !S.only; b.setAttribute('aria-pressed', S.only); $('.t2-doms').classList.toggle('only', S.only)
      if (S.only && !$(`.t2-dom[data-i="${S.row}"]`).classList.contains('hasmiss') && $('.t2-dom.hasmiss')) rowNav(1); else detail()
    },
    'goto-rec': (b) => { S.rec = b.dataset.id; go(1, b) },
    'goto-step': (b) => { S.run = +b.dataset.run; S.step = +b.dataset.step - 1; go(2, b) },
    'goto-out': (b) => {
      const run = T().runs[S.run], s = run.steps[+b.dataset.step], same = (x) => key(x.app) === key(s.app)
      const k = run.steps.slice(0, +b.dataset.step).filter((x) => x.action === 'write' && same(x)).length
      const idx = (run.outputs || []).map((o, i) => same(o) ? i : -1).filter((i) => i >= 0)
      S.out = idx.length ? idx[Math.min(k, idx.length - 1)] : 0
      go(3, b)
    },
    'goto-row': (b) => { S.row = prep(T()).rows.findIndex((r) => r.id === b.dataset.row); S.only = false; go(4, b) },
    'goto-mark': (b) => { S.run = +b.dataset.run; S.out = +b.dataset.out; go(3, b); art(b.dataset.row) }
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]')
    if (!b || !root.contains(b) || !ACT[b.dataset.act]) return
    ACT[b.dataset.act](b)
    // Re-rendering can remove the control that was pressed: hand focus to its replacement, or to the new chapter.
    if (root.contains(b)) return
    const d = b.dataset, twin = $(`[data-act="${d.act}"]${d.d ? `[data-d="${d.d}"]` : ''}${d.i ? `[data-i="${d.i}"]` : ''}`)
    ;(d.act.startsWith('goto') || !twin ? scene : twin).focus({ preventScroll: true })
  })
  root.addEventListener('keydown', (e) => {
    const b = e.target
    if (b.matches && b.matches('mark[data-act]') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ACT[b.dataset.act](b); return }
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!d || !b.matches) return
    const list = b.matches('.t2-ch') ? '.t2-ch' : b.matches('.t2-task') ? '.t2-task' : b.matches('.t2-dom') ? '.t2-dom' : b.matches('.t2-pinned') ? '.t2-pinned' : ''
    if (!list) return
    e.preventDefault()
    const all = $$(list), to = all[(all.indexOf(b) + d + all.length) % all.length]
    to.focus()
    if (list === '.t2-ch' || list === '.t2-task' || list === '.t2-dom') to.click()
  })
  root.addEventListener('input', (e) => { if (e.target.id === 't2-range') { play(false); step(+e.target.value - 1) } })

  let rz = 0, lastW = 0
  const onResize = () => {
    cancelAnimationFrame(rz)
    rz = requestAnimationFrame(() => {
      if (scene.clientWidth === lastW) return
      lastW = scene.clientWidth
      if (CH[S.ch].id === 'hunt') { const on = !!timer; track(); if (on) play(true) }
      if (CH[S.ch].id === 'catch') string()
    })
  }
  if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(scene); else window.addEventListener('resize', onResize)
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (CH[S.ch].id === 'catch') string() })
  if (RM.addEventListener) RM.addEventListener('change', () => { play(false); render(false) })

  root.style.setProperty('--shown', CH[0].bg)
  nav(); render(false)
  // Hold the first chapter's entrance (and the typing) until the stage scrolls into view.
  const seen = () => { if (S.seen) return; S.seen = true; render(true) }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { io.disconnect(); seen() } }, { threshold: 0.2 })
    io.observe(stage)
  } else seen()
})()
