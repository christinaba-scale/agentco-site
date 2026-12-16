/* #task v3: the v2 storybook in the index page's own look (slate, cream, hairlines, Inter). Each task in window.PY9_TASKRUNS
   (assets/data/task-runs.js; contract in knowledge-base/temp/12-15-26/task-section/schema.md) is told in five chapters on one
   stage: prompt, references (context records), trajectory (the run's steps), output (what it wrote) and rubric (the grader's verdicts).
   One chapter shows at a time, so the section stays one screen tall; long lists page inside their chapter.
   Runs carry labels (A, B) only: no model names, scores or rubric weights may reach the page until results lock. */
;(function () {
  const D = window.PY9_TASKRUNS, root = document.getElementById('t3Mount')
  if (!root || !D || !(D.tasks || []).length) return

  const RM = window.matchMedia('(prefers-reduced-motion: reduce)')
  // ?still in the URL: nothing types, plays or enters; every scene shows its finished state (for screenshots).
  const STILL = /[?&]still\b/.test(window.location.search)
  const still = () => STILL || RM.matches
  if (STILL) document.documentElement.classList.add('still')
  const CH = [
    { id: 'ask', slug: 'prompt', name: 'Prompt' },
    { id: 'catch', slug: 'references', name: 'References' },
    { id: 'hunt', slug: 'trajectory', name: 'Trajectory' },
    { id: 'work', slug: 'output', name: 'Output' },
    { id: 'verdict', slug: 'rubric', name: 'Rubric' }
  ]
  const S = { t: 0, ch: 0, run: 0, rec: null, step: 0, out: 0, row: null, turn: 0, only: false, seen: STILL }

  /* ---------------------------------------------------------------- helpers */
  const ICONS = (window.PY9C && window.PY9C.ICONS) || {}
  const KEY = { slack: 'slack', gmail: 'gmail', docs: 'gdocs', gdocs: 'gdocs', drive: 'gdrive', gdrive: 'gdrive', sheets: 'gsheets', gsheets: 'gsheets', slides: 'gslides', gslides: 'gslides', calendar: 'gcal', gcal: 'gcal', contacts: 'contacts', github: 'github', linear: 'linear', notion: 'notion' }
  const NAME = { slack: 'Slack', gmail: 'Gmail', gdocs: 'Docs', gdrive: 'Drive', gsheets: 'Sheets', gslides: 'Slides', gcal: 'Calendar', contacts: 'Contacts', github: 'GitHub', linear: 'Linear', notion: 'Notion' }
  const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const VERB = { browse: 'Looked around', search: 'Searched', read: 'Read', list: 'Listed', write: 'Wrote' }
  const KIND = { doc: 'Doc', message: 'Message', event: 'Calendar event', share: 'Share', email: 'Email' }

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const key = (a) => KEY[String(a || '').toLowerCase()] || ''
  const app = (a) => NAME[key(a)] || (/^several$/i.test(a) ? 'Several apps' : esc(a))
  const icon = (a) => ICONS[key(a)] ? `<span class="t3-ic" aria-hidden="true">${ICONS[key(a)]}</span>` : '<span class="t3-ic t3-ic-any" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'
  const first = (n) => String(n || '').split(' ')[0]
  const initials = (n) => String(n || '').split(/\s+/).filter((w) => /^[A-Za-z]/.test(w) && !/^[A-Z]\.$/.test(w)).map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  const day = (ts, year) => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(ts || ''); return m ? `${+m[3]} ${MON[+m[2] - 1]}${year ? ' ' + m[1] : ''}` : esc(ts || '') }
  const aside = (ts) => (/\(([^)]+)\)/.exec(ts || '') || [])[1] || ''
  const count = (n, w) => `${NUM[n] || n} ${w}${n === 1 ? '' : 's'}`
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
  const kind = (t) => t.type === 'multi' ? 'Multi-turn' : 'Single-turn'
  const T = () => D.tasks[S.t]
  const $ = (q, el) => (el || root).querySelector(q)
  // ghost: the outgoing chapter's copy during a swipe; lookups skip it
  let ghost = null
  const $$ = (q, el) => [...(el || root).querySelectorAll(q)].filter((x) => !ghost || !ghost.contains(x))

  const SVG = {
    next: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    back: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M20 12H5m6-6-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    play: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 4.5h4.2v15H6zm7.8 0H18v15h-4.2z" fill="currentColor"/></svg>',
    // met is a thin tick in the text colour, missed a small terracotta square: no rings, boxes or crosses
    met: '<svg class="t3-m met" viewBox="0 0 24 24" aria-hidden="true"><path d="m4.5 12.6 5 5L19.5 7"/></svg>',
    miss: '<svg class="t3-m miss" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="14" height="14"/></svg>',
    none: '<svg class="t3-m none" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/></svg>',
    cursor: '<path d="M2 2l5.2 17 3-6.6 6.8-2.6z" class="t3-cur"/>',
    look: '<circle r="6" class="k-look"/>',
    find: '<circle r="6.5" class="k-find"/>',
    write: '<rect x="-6.5" y="-6.5" width="13" height="13" class="k-write"/>'
  }
  const mark = (v) => v && v.met === false ? SVG.miss : v && v.met === true ? SVG.met : SVG.none
  const word = (v) => v && v.met === false ? 'Missed' : v && v.met === true ? 'Met' : 'Not graded'

  /* Light formatting for record and output text: bold, bullets, links shown as text (the URLs are the universe's own, not live). */
  function rich (text) {
    let h = esc(text)
      .replace(/&lt;https?:[^|&\s]+\|([^&]+)&gt;/g, '<span class="t3-lnk">$1</span>')
      .replace(/&lt;(https?:[^&\s]+)&gt;/g, '<span class="t3-lnk">link</span>')
      .replace(/\[([^\]\n]+)\]\(https?:[^)\s]+\)/g, '<span class="t3-lnk">$1</span>')
      .replace(/https?:\/\/([^\/\s]+)\/[^\s<\u0003]*/g, '<span class="t3-lnk">$1/…</span>')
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
      // The same item written twice (a retried booking, say) shows once; at[] maps the data's index to the shown one.
      const outs = [], at = (run.outputs || []).map((o) => {
        const i = outs.findIndex((x) => x.kind === o.kind && x.app === o.app && x.to === o.to && x.text === o.text)
        return i >= 0 ? i : outs.push(o) - 1
      })
      const marks = outs.map(() => []), rowAt = {}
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
      return { found, marks, rowAt, missed, outs, at }
    })
    return (t._p = { recs, rows, groups, runs })
  }

  const requester = (t) => (t.people || []).find((p) => /requester/i.test(p.role)) || (t.people || [])[0] || { name: 'The requester', role: '' }
  const face = (name, cls) => `<span class="t3-face ${cls || ''}" aria-hidden="true">${esc(initials(name))}</span>`
  const runToggle = (t) => `<div class="t3-runs" role="group" aria-label="Which run">${(t.runs || []).map((r, i) => `<button type="button" class="t3-runb" data-act="run" data-i="${i}" aria-pressed="${i === S.run}">Run ${esc(r.label)}</button>`).join('')}</div>`
  const stampText = (t, i) => { const n = prep(t).runs[i].missed.length; return n ? `Missed ${count(n, 'check')}` : 'Met every check' }
  // Where a run's track rests: its first step, or its last with ?still (the finished run).
  const rest = () => STILL ? Math.max(0, (T().runs[S.run].steps || []).length - 1) : 0

  /* ---------------------------------------------------------------- the task cards */
  // One mark per rubric check, missed first: the same tick and square as the Rubric chapter. No counts are written out.
  const rank = (v) => v && v.met === false ? 0 : v && v.met === true ? 1 : 2
  const tiles = (t, run) => prep(t).rows.map((r) => rank((run.verdicts || {})[r.id])).sort((a, b) => a - b).map((k) => [SVG.miss, SVG.met, SVG.none][k]).join('')
  const card = (t, i) => `<button type="button" class="t3-task" role="tab" id="t3-task-${i}" aria-controls="t3-stage" aria-selected="${!i}" tabindex="${i ? -1 : 0}" data-act="task" data-i="${i}">
      <small>${kind(t)} · ${esc(t.slice)}</small><b>${esc(t.title)}</b>${t.question ? `<span class="t3-task-q">${esc(t.question)}</span>` : ''}
      <span class="t3-strips">${(t.runs || []).map((run, k) => `<span class="t3-strip"><span class="t3-strip-l">Run ${esc(run.label)}</span><span class="t3-tiles" aria-hidden="true">${tiles(t, run)}</span><span class="t3-sr">: ${stampText(t, k).toLowerCase()}.</span></span>`).join('')}</span>
    </button>`

  /* ---------------------------------------------------------------- chapter 1: the ask */
  function ask (t) {
    const req = requester(t), multi = t.type === 'multi', turns = multi ? (t.turns || []) : [{ n: 1, text: t.prompt }]
    const tags = (t.tags || []).map((g, i) => `<li class="a" style="--i:${3 + i}">${key(g) ? icon(g) : ''}${esc(g)}</li>`).join('')
    const cast = (t.people || []).map((p) => `<li>${face(p.name)}<span><b>${esc(p.name)}</b><small>${esc(p.role)}</small></span></li>`).join('')
    return `<div class="t3-g t3-g-ask">
      <div class="t3-col">
        <p class="t3-kick a" style="--i:0">${kind(t)} task, built on ${esc(t.slice)} of <a href="#universe">the company’s timeline</a></p>
        <h3 class="t3-q a" style="--i:1">${esc(t.question)}</h3>
        <ul class="t3-tags">${tags}</ul>
        <p class="t3-req a" style="--i:5">${esc(t.request)}</p>
        <ul class="t3-cast a" style="--i:6" aria-label="The people">${cast}</ul>
      </div>
      <div class="t3-chat a" style="--i:2">
        <div class="t3-chat-h">${face(req.name, 'lg')}<p><b>${esc(req.name)}</b><small>${multi ? `writes to the agent, ${count(turns.length, 'time')}` : 'writes to the agent, once'}</small></p></div>
        ${multi ? `<div class="t3-turns" role="group" aria-label="${esc(first(req.name))}’s messages"><span class="t3-turns-l">Turn</span>${turns.map((u, i) => `<button type="button" data-act="turn" data-i="${i}" aria-pressed="${i === S.turn}" aria-label="Turn ${esc(u.n)}">${esc(u.n)}</button>`).join('')}</div>` : ''}
        <div class="t3-prompt"><p class="t3-typed" id="t3-typed"></p></div>
        <p class="t3-exact">${multi ? 'Every word as sent. Pick a turn to read it.' : 'The exact prompt, typos and all.'}</p>
        <div class="t3-agent" id="t3-agent"><svg viewBox="0 0 20 22" width="15" height="17" aria-hidden="true">${SVG.cursor}</svg><span id="t3-agent-t"></span></div>
      </div>
    </div>`
  }
  let typeRaf = 0
  function typeTurn () {
    const t = T(), el = $('#t3-typed'), multi = t.type === 'multi'
    if (!el) return
    const turns = multi ? (t.turns || []) : [{ n: 1, text: t.prompt }], text = String((turns[S.turn] || turns[0] || {}).text || '')
    const who = first(requester(t).name), agent = $('#t3-agent')
    $('#t3-agent-t').textContent = !multi ? 'The agent gets to work.' : S.turn < turns.length - 1 ? `The agent works, then ${who} writes again.` : 'The agent signs off.'
    cancelAnimationFrame(typeRaf)
    agent.classList.remove('on')
    if (still() || !S.seen) { el.textContent = text; agent.classList.add('on'); return }
    el.innerHTML = '<span class="t3-ty-on"></span><span class="t3-ty-off"></span>'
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
    return `<div class="t3-g t3-g-catch">
      <div class="t3-col">
        <h3 class="t3-h a" style="--i:0">Where the truth hides.</h3>
        <p class="t3-lead a" style="--i:1">${esc(t.whereHidden)}</p>
        <div class="t3-board${recs.length > 6 ? '' : ' wide'}" style="--cols:${recs.length > 6 ? 5 : 3}" role="group" aria-label="The records this task rests on, oldest first">
          ${recs.map((r, i) => `<button type="button" class="t3-pinned" data-act="rec" data-id="${esc(r.id)}" aria-pressed="${r.id === S.rec}" style="--i:${i}">
            <span class="t3-pinned-h">${icon(r.app)}<span>${day(r.ts)}</span></span>
            <span class="t3-pinned-t">${esc(r.title || r.where)}</span>
            <span class="t3-pinned-x">${esc(String(r.text || '').slice(0, 90))}</span>
            <span class="t3-pinned-f">${esc(first(r.from))}</span>
          </button>`).join('')}
        </div>
        <p class="t3-hint a" style="--i:4">Oldest to newest. Pick a card to read it.</p>
      </div>
      <div class="t3-reader a" style="--i:3" id="t3-reader" aria-live="polite"></div>
    </div>`
  }
  function reader () {
    const t = T(), P = prep(t), el = $('#t3-reader')
    if (!el) return
    const i = Math.max(0, P.recs.findIndex((r) => r.id === S.rec)), r = P.recs[i]
    const seen = (t.runs || []).map((run, k) => {
      const n = P.runs[k].found[r.id]
      return n ? `<button type="button" class="t3-seen yes" data-act="goto-step" data-run="${k}" data-step="${n}"><i aria-hidden="true"></i>Run ${esc(run.label)} found it at step ${n}</button>` : `<span class="t3-seen no"><i aria-hidden="true"></i>Run ${esc(run.label)} never turned it up</span>`
    }).join('')
    el.innerHTML = `<div class="t3-paper t3-swap">
        <header class="t3-paper-h">${icon(r.app)}<span>${app(r.app)}</span><span class="t3-where">${esc(r.where)}</span></header>
        <h4 class="t3-paper-t">${esc(r.title || '')}</h4>
        <p class="t3-paper-m">${esc(r.from)} · ${day(r.ts, true)}${aside(r.ts) ? ` · ${esc(aside(r.ts))}` : ''}</p>
        <div class="t3-scroll t3-rich" tabindex="0" role="region" aria-label="Record text">${rich(r.text)}</div>
        <div class="t3-seens">${seen}</div>
      </div>
      <div class="t3-pager"><button type="button" class="t3-rnd" data-act="recnav" data-d="-1" aria-label="Previous record">${SVG.back}</button><span>Record ${i + 1} of ${P.recs.length}</span><button type="button" class="t3-rnd" data-act="recnav" data-d="1" aria-label="Next record">${SVG.next}</button></div>`
    $$('.t3-pinned').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === S.rec))
  }
  /* ---------------------------------------------------------------- chapter 3: the hunt */
  function hunt (t) {
    const run = t.runs[S.run], n = (run.steps || []).length
    if (!n) return `<div class="t3-g"><div class="t3-col"><h3 class="t3-h">Follow the agent.</h3>${runToggle(t)}<p class="t3-lead">[todo] No steps recorded for Run ${esc(run.label)} yet.</p></div></div>`
    S.step = Math.min(S.step, n - 1)
    return `<div class="t3-hunt">
      <div class="t3-hunt-h">
        <div><h3 class="t3-h a" style="--i:0">Follow the agent.</h3>
        <p class="t3-lead a" style="--i:1">Every stop is a stretch of Run ${esc(run.label)}. The bigger the circle, the more it looked around.</p></div>
        ${runToggle(t)}
      </div>
      <div class="t3-g t3-g-hunt">
        <div class="t3-trackbox a" style="--i:2">
          <div class="t3-track" id="t3-track"></div>
          <div class="t3-scrub">
            <button type="button" class="t3-play" data-act="play" aria-label="Play the run">${SVG.play}</button>
            <input class="t3-range" id="t3-range" type="range" min="1" max="${n}" step="1" value="${S.step + 1}" aria-label="Step of the run">
            <span class="t3-count" aria-hidden="true">Step <b id="t3-count">${S.step + 1}</b> of ${n}</span>
          </div>
          <ul class="t3-legend" aria-label="Key">
            <li><svg viewBox="-12 -12 24 24" aria-hidden="true">${SVG.look}</svg>looked around</li>
            <li><svg viewBox="-12 -12 24 24" aria-hidden="true">${SVG.find}</svg>found a record</li>
            <li><svg viewBox="-12 -12 24 24" aria-hidden="true">${SVG.write}</svg>wrote something</li>
            ${(run.steps || []).some((s) => s.calls > 1) ? '<li><b class="t3-lg-n" aria-hidden="true">12</b>tool calls in that step</li>' : ''}
          </ul>
        </div>
        <div class="t3-side a" style="--i:3">
          <div class="t3-step" id="t3-step"></div>
          <div class="t3-tray" id="t3-tray"></div>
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
    const t = T(), box = $('#t3-track'), run = t.runs[S.run]
    if (!box || !run) return
    const steps = run.steps || [], n = steps.length, W = Math.max(280, box.clientWidth)
    const cols = Math.max(5, Math.min(Math.floor((W - 60) / 42), Math.max(6, Math.ceil(n / 4)), 10)), rows = Math.ceil(n / cols), rh = Math.round(Math.max(steps.some((s) => s.calls > 1) ? 66 : 58, Math.min(92, 252 / Math.max(1, rows - 1)))), top = 38, px = rh / 2 + 16, sx = (W - px * 2) / (cols - 1)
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
      const c = s.calls || +(/^(\d+)/.exec(s.summary) || /^Ran (\d+)/.exec(s.summary) || [0, 1])[1]
      const r = s.action === 'browse' ? Math.max(4, Math.min(12, 3 + Math.sqrt(c) * 0.9)) : 6.5
      // a step that folds several tool calls carries their number under its mark (the step card has it for every step)
      const calls = s.calls > 1 ? `<text class="t3-calls-n" text-anchor="middle" y="${(r * k + 13).toFixed(1)}">${s.calls}</text>` : ''
      const shape = s.action === 'write' ? SVG.write
        : (s.recordIds || []).length ? SVG.find
          : `<circle r="${s.action === 'browse' ? r.toFixed(1) : 5.5}" class="k-look"/>`
      const flag = multi && (!i || steps[i - 1].turn !== s.turn) ? `<g class="t3-flag" transform="translate(0 ${-12 - 10 * k})"><path d="M0 4v${5 * k}"/><text text-anchor="middle">Turn ${esc(s.turn)}</text></g>` : ''
      return `<g class="t3-node" data-act="node" data-i="${i}" transform="translate(${pts[i][0]} ${pts[i][1]})"><g class="t3-pop" style="--i:${i}"><g transform="scale(${k})">${shape}</g></g>${flag}${calls}<circle r="${17 * k}" class="t3-hit"/></g>`
    }).join('')
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
      <path d="${d}" class="t3-road"/><path d="${d}" class="t3-done" id="t3-done" style="stroke-dasharray:${geo.total} ${geo.total}"/>
      ${nodes}
      <g class="t3-token" id="t3-token"><circle r="${17 * k}" class="t3-ring"/><g transform="translate(${8 * k} ${9 * k})">${SVG.cursor}</g></g>
    </svg>`
    step(S.step, true)
  }
  function step (i, quiet) {
    const t = T(), run = t.runs[S.run], steps = run.steps || [], P = prep(t)
    if (!geo || !steps.length) return
    S.step = i = Math.max(0, Math.min(steps.length - 1, i))
    const s = steps[i], tok = $('#t3-token'), done = $('#t3-done'), range = $('#t3-range')
    if (!tok) return
    tok.style.transform = `translate(${geo.pts[i][0]}px, ${geo.pts[i][1]}px)`
    done.style.strokeDashoffset = geo.total - geo.len[i]
    $$('.t3-node').forEach((g, k) => { g.classList.toggle('now', k === i); g.classList.toggle('ahead', k > i) })
    range.value = i + 1
    range.style.setProperty('--p', steps.length > 1 ? i / (steps.length - 1) : 0)
    range.setAttribute('aria-valuetext', `Step ${i + 1} of ${steps.length}: ${tidyStep(s)}`)
    $('#t3-count').textContent = i + 1
    const found = (s.recordIds || []).map((id) => (t.context || []).find((r) => r.id === id)).filter(Boolean)
    $('#t3-step').innerHTML = `<div class="t3-stepcard${quiet ? '' : ' t3-swap'}">
      <div class="t3-step-h"><span class="t3-step-n"><small>Step</small>${i + 1}</span><span class="t3-step-a">${icon(s.app)}<b>${app(s.app)}</b><em>${VERB[s.action] || cap(esc(s.action))}</em>${s.calls ? `<span class="t3-calls">${s.calls} tool call${s.calls === 1 ? '' : 's'}</span>` : ''}</span>${t.type === 'multi' ? `<span class="t3-pill">Turn ${esc(s.turn)}</span>` : ''}</div>
      <p class="t3-step-s">${esc(tidyStep(s))}</p>
      ${found.length ? `<div class="t3-step-f"><span>Turned up</span>${found.map((r) => `<button type="button" class="t3-chip find" data-act="goto-rec" data-id="${esc(r.id)}">${icon(r.app)}${esc(r.title || r.where)}</button>`).join('')}</div>` : ''}
      ${s.action === 'write' ? `<div class="t3-step-f"><button type="button" class="t3-chip write" data-act="goto-out" data-step="${i}">See what it wrote ${SVG.next}</button></div>` : ''}
    </div>`
    const lit = (r) => P.runs[S.run].found[r.id] && P.runs[S.run].found[r.id] <= s.n
    const last = i === steps.length - 1, gaps = P.recs.some((r) => !P.runs[S.run].found[r.id])
    const tray = $('#t3-tray')
    if (!tray.firstChild) {
      tray.innerHTML = `<h4 class="t3-lbl">Records turned up so far</h4><ul class="t3-tray-l">${P.recs.map((r) => `<li><button type="button" class="t3-tr" data-act="goto-rec" data-id="${esc(r.id)}">${icon(r.app)}<span>${esc(r.title || r.where)}</span></button></li>`).join('')}</ul><p class="t3-tray-n"></p>`
    }
    $$('.t3-tr', tray).forEach((b, k) => {
      const on = !!lit(P.recs[k])
      b.classList.toggle('on', on)
      b.setAttribute('aria-label', `${P.recs[k].title || P.recs[k].where}: ${on ? 'found' : 'not found yet'}. Open the record`)
    })
    $('.t3-tray-n', tray).textContent = last && gaps ? `Run ${run.label} finished without the faded ones.` : last ? `Run ${run.label} turned up every record.` : 'Each one fills in when the run first sees it.'
  }
  let timer = 0
  function play (on) {
    clearInterval(timer); timer = 0
    const b = $('.t3-play')
    if (on) {
      const n = (T().runs[S.run].steps || []).length
      if (S.step >= n - 1) step(0)
      timer = setInterval(() => { if (S.step >= n - 1) play(false); else step(S.step + 1) }, 620)
    }
    if (b) { b.innerHTML = on ? SVG.pause : SVG.play; b.setAttribute('aria-label', on ? 'Pause the run' : 'Play the run'); b.classList.toggle('on', !!on) }
  }

  /* ---------------------------------------------------------------- chapter 4: the hand-in */
  function work (t) {
    const run = t.runs[S.run], P = prep(t).runs[S.run], outs = P.outs
    S.out = Math.min(S.out, Math.max(0, outs.length - 1))
    const flagged = P.marks.some((m) => m.length)
    return `<div class="t3-g t3-g-work">
      <div class="t3-col">
        <h3 class="t3-h a" style="--i:0">What it handed in.</h3>
        <p class="t3-lead a" style="--i:1">${outs.length ? `Everything Run ${esc(run.label)} wrote, sent or booked, in order.` : `Run ${esc(run.label)} wrote nothing.`}</p>
        <div class="a" style="--i:2">${runToggle(t)}</div>
        <ul class="t3-outs a" style="--i:3" aria-label="What Run ${esc(run.label)} produced">${outs.map((o, i) => `<li><button type="button" class="t3-outb" data-act="out" data-i="${i}" aria-pressed="${i === S.out}">${icon(o.app)}<span><b>${KIND[o.kind] || cap(esc(o.kind))}</b> <small>${esc(o.to || '')}</small></span>${P.marks[i].length ? '<i class="t3-flagged" title="Has lines the grader flagged" aria-label="Has lines the grader flagged"></i>' : ''}</button></li>`).join('')}</ul>
        ${flagged ? '<p class="t3-hint a" style="--i:4"><mark class="t3-hl demo">Marked lines</mark> are what the grader flagged. Select one to see why.</p>' : ''}
      </div>
      <div class="t3-art a" style="--i:2" id="t3-art" aria-live="polite"></div>
    </div>`
  }
  function marked (text, marks) {
    let s = '', at = 0
    marks.forEach((m) => { s += text.slice(at, m.a) + '\u0001' + m.row + '\u0002' + text.slice(m.a, m.b) + '\u0003'; at = m.b })
    return rich(s + text.slice(at))
      .replace(/\u0001([^\u0002]*)\u0002/g, '<mark class="t3-hl" role="button" tabindex="0" data-act="goto-row" data-row="$1" aria-label="Flagged by the grader. Open the reason.">')
      .replace(/\u0003/g, '</mark>')
  }
  function art (flash) {
    const t = T(), run = t.runs[S.run], P = prep(t).runs[S.run], outs = P.outs, o = outs[S.out], el = $('#t3-art')
    if (!el) return
    if (!o) { el.innerHTML = ''; return }
    const body = marked(String(o.text || ''), P.marks[S.out]), req = requester(t)
    const cutOff = (o.text || '').length > 5000 && !/[.!?”")\]]\s*$/.test(o.text)
    let inner
    if (o.kind === 'message') {
      inner = `<div class="t3-msg">${face(req.name)}<div><p class="t3-msg-h"><b>${esc(req.name)}</b><small>sent by the agent</small></p><div class="t3-scroll t3-rich" tabindex="0" role="region" aria-label="Message text">${body}</div></div></div>`
    } else if (o.kind === 'event') {
      const ln = String(o.text || '').split('\n'), when = /^\d{4}-\d\d-\d\d/.test(ln[1] || '') ? ln[1] : ''
      inner = `<div class="t3-evt"><div class="t3-cal" aria-hidden="true"><span>${when ? MON[+when.slice(5, 7) - 1] : ''}</span><b>${when ? +when.slice(8, 10) : ''}</b></div><div><h4 class="t3-paper-t">${esc(ln[0])}</h4><p class="t3-paper-m">${when ? day(when, true) : ''}</p><div class="t3-scroll t3-rich" tabindex="0" role="region" aria-label="Event text">${rich(ln.slice(when ? 2 : 1).join('\n'))}</div></div></div>`
    } else {
      inner = `<div class="t3-scroll t3-rich${o.kind === 'doc' ? ' t3-doc' : ''}" tabindex="0" role="region" aria-label="${KIND[o.kind] || 'Output'} text">${body}${cutOff ? '<p class="t3-cut">The doc goes on from here.</p>' : ''}</div>`
    }
    el.innerHTML = `<div class="t3-paper t3-swap t3-k-${esc(o.kind)}">
        <header class="t3-paper-h">${icon(o.app)}<span>${app(o.app)}</span><span class="t3-where">${esc(o.to || '')}</span>${P.marks[S.out].length ? `<button type="button" class="t3-chip find" data-act="jump">Jump to a marked line</button>` : ''}</header>
        ${inner}
      </div>
      <div class="t3-pager"><button type="button" class="t3-rnd" data-act="outnav" data-d="-1" aria-label="Previous item">${SVG.back}</button><span>${S.out + 1} of ${outs.length} from Run ${esc(run.label)}</span><button type="button" class="t3-rnd" data-act="outnav" data-d="1" aria-label="Next item">${SVG.next}</button></div>`
    $$('.t3-outb').forEach((b, k) => b.setAttribute('aria-pressed', k === S.out))
    if (flash) {
      const m = $(`.t3-hl[data-row="${flash}"]`, el), sc = m && m.closest('.t3-scroll')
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
      return `<button type="button" class="t3-dom${anyMiss(r) ? ' hasmiss' : ''}" data-act="row" data-i="${i}" aria-pressed="${i === S.row}" style="--i:${i}" aria-label="Check ${r.no}, ${esc(r.group)}: ${esc(r.text)} ${runs.map((run, k) => `Run ${esc(run.label)}: ${word(vs[k]).toLowerCase()}.`).join(' ')}"><span class="t3-dn">${r.no}</span>${vs.map(mark).join('')}</button>`
    }
    const keyTile = `<span class="t3-dkey" aria-hidden="true"><span class="t3-dn">&nbsp;</span>${runs.map((r) => `<b>${esc(r.label)}</b>`).join('')}</span>`
    return `<div class="t3-g t3-g-verdict">
      <div class="t3-col">
        <h3 class="t3-h a" style="--i:0">How it was graded.</h3>
        <p class="t3-lead a" style="--i:1">A grader read each run against ${count(P.rows.length, 'check')}. Every column is one check: a tick is met, a square is missed.</p>
        <div class="t3-sum" role="group" aria-label="Result by run">${runs.map((run, k) => `<p class="t3-sum-c a" style="--i:${2 + k}"><span class="t3-lbl">Run ${esc(run.label)}</span><b>${P.runs[k].missed.length ? SVG.miss : SVG.met}${stampText(t, k)}</b></p>`).join('')}</div>
        <div class="t3-doms${S.only ? ' only' : ''}" role="group" aria-label="Rubric checks">
          ${P.groups.map((g) => `<div class="t3-dgrp"><h4 class="t3-lbl">${esc(g)}</h4><div class="t3-drow">${keyTile}${P.rows.map((r, i) => r.group === g ? dom(r, i) : '').join('')}</div></div>`).join('')}
        </div>
        <button type="button" class="t3-only" data-act="only" aria-pressed="${S.only}">${SVG.miss}Missed checks only</button>
      </div>
      <div class="t3-detail a" style="--i:3" id="t3-detail" aria-live="polite"></div>
    </div>`
  }
  function detail () {
    const t = T(), P = prep(t), el = $('#t3-detail'), r = P.rows[S.row]
    if (!el || !r) return
    el.innerHTML = `<div class="t3-paper t3-swap">
        <header class="t3-paper-h"><span>Check ${r.no} of ${P.rows.length}</span><span class="t3-pill">${esc(r.group)}</span></header>
        <p class="t3-d-t">${esc(r.text)}</p>
        <ul class="t3-d-runs t3-scroll" tabindex="0" role="region" aria-label="What the grader said">${(t.runs || []).map((run, k) => {
          const v = (run.verdicts || {})[r.id], miss = v && v.met === false, at = P.runs[k].rowAt[r.id]
          return `<li class="${miss ? 'miss' : 'met'}"><p class="t3-d-rh">${mark(v)}<b>Run ${esc(run.label)}</b><span>${word(v)}</span></p>
            <p class="t3-d-why">${esc((v && v.reason) || (miss ? 'No reason recorded.' : ''))}</p>
            ${miss && at != null ? `<button type="button" class="t3-chip write" data-act="goto-mark" data-run="${k}" data-out="${at}" data-row="${esc(r.id)}">See the line in Run ${esc(run.label)}’s work ${SVG.next}</button>` : ''}</li>`
        }).join('')}</ul>
      </div>
      <div class="t3-pager"><button type="button" class="t3-rnd" data-act="rownav" data-d="-1" aria-label="Previous check">${SVG.back}</button><span>${S.only ? 'Missed checks' : 'All checks'}</span><button type="button" class="t3-rnd" data-act="rownav" data-d="1" aria-label="Next check">${SVG.next}</button></div>`
    $$('.t3-dom').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.i === S.row))
  }
  function rowNav (d) {
    const P = prep(T()), n = P.rows.length, ok = (i) => !S.only || $(`.t3-dom[data-i="${i}"]`).classList.contains('hasmiss')
    let i = S.row
    for (let k = 0; k < n; k++) { i = (i + d + n) % n; if (ok(i)) break }
    S.row = i; detail()
  }

  /* ---------------------------------------------------------------- shell */
  const SCENE = { ask, catch: catchScene, hunt, work, verdict }
  const AFTER = { ask: typeTurn, catch: reader, hunt: track, work: () => art(), verdict: detail }
  root.classList.add('t3')
  root.innerHTML = `
    <p class="t3-key"><span>One mark per rubric check, missed first.</span><span>${SVG.miss}Missed</span><span>${SVG.met}Met</span></p>
    <div class="t3-tasks" role="tablist" aria-label="Tasks">${D.tasks.map(card).join('')}</div>
    <div class="t3-stage" id="t3-stage" role="tabpanel" aria-labelledby="t3-task-0">
      <div class="t3-chs" role="tablist" aria-label="Chapters">${CH.map((c, i) => `<button type="button" class="t3-ch" role="tab" id="t3-ch-${i}" aria-controls="t3-scene" aria-selected="${!i}" tabindex="${i ? -1 : 0}" data-act="ch" data-i="${i}"><span class="t3-ch-n">0${i + 1}</span><span class="t3-ch-t">${c.name}</span></button>`).join('')}</div>
      <div class="t3-win"><div class="t3-scene" id="t3-scene" role="tabpanel" aria-labelledby="t3-ch-0" tabindex="-1"></div></div>
      <div class="t3-foot">
        <button type="button" class="t3-back" data-act="back">${SVG.back}<span>Back</span></button>
        <p class="t3-where-am" aria-hidden="true"><span class="t3-where-n"></span><span class="t3-keyhint"><kbd>←</kbd><kbd>→</kbd></span></p>
        <button type="button" class="t3-next" data-act="next"><span></span>${SVG.next}</button>
      </div>
    </div>
    <p class="t3-fine"></p>
    <p class="t3-sr" aria-live="polite"></p>`
  const stage = $('#t3-stage'), scene = $('#t3-scene'), win = scene.parentElement

  let enterT = 0
  // A chapter change: a copy of the old chapter eases a short way aside and fades, then the new one comes in the same short way
  // from the other side (viz-task-v3.css), inside a window with fading edges; the stage eases to the new chapter's height.
  const SLIDE = 500
  function swipe (dir) {
    if (ghost) ghost.remove()
    ghost = scene.cloneNode(true)
    ghost.removeAttribute('id'); ghost.setAttribute('aria-hidden', 'true'); ghost.inert = true
    ghost.className = `${scene.className.replace(/ t3-(enter|rerun|from-[lr])/g, '')} t3-ghost ${dir > 0 ? 't3-out-l' : 't3-out-r'}`
    ghost.style.top = scene.offsetTop + 'px'
    scene.after(ghost)
    win.classList.add('t3-sliding')
    const mine = ghost
    setTimeout(() => { mine.remove(); if (ghost === mine) { ghost = null; win.classList.remove('t3-sliding') } }, SLIDE + 40)
  }
  let sizeT = 0
  function resize (from) {
    clearTimeout(sizeT)
    scene.style.transition = scene.style.height = ''
    const to = scene.offsetHeight
    if (Math.abs(to - from) < 2) return
    scene.style.height = from + 'px'
    void scene.offsetHeight
    scene.style.transition = `height ${SLIDE}ms cubic-bezier(.2, .7, .2, 1)`
    scene.style.height = to + 'px'
    sizeT = setTimeout(() => { scene.style.transition = scene.style.height = '' }, SLIDE + 40)
  }
  function render (enter, dir) {
    play(false); cancelAnimationFrame(typeRaf)
    const id = CH[S.ch].id, slide = dir && !still() && S.seen, was = scene.offsetHeight
    if (slide) swipe(dir)
    scene.className = `t3-scene t3-s-${id}${slide ? (dir > 0 ? ' t3-from-r' : ' t3-from-l') : enter && !still() && S.seen ? ' t3-enter' : ''}`
    scene.innerHTML = SCENE[id](T())
    AFTER[id]()
    if (slide) resize(was)
    clearTimeout(enterT)
    enterT = setTimeout(() => scene.classList.remove('t3-enter'), 2000)
  }
  function nav () {
    const t = T(), last = S.ch === CH.length - 1, more = D.tasks.length > 1
    root.dataset.ch = CH[S.ch].id
    $$('.t3-ch').forEach((b, i) => { b.setAttribute('aria-selected', i === S.ch); b.tabIndex = i === S.ch ? 0 : -1; b.classList.toggle('past', i < S.ch) })
    $$('.t3-task').forEach((b, i) => { b.setAttribute('aria-selected', i === S.t); b.tabIndex = i === S.t ? 0 : -1 })
    stage.setAttribute('aria-labelledby', `t3-task-${S.t}`)
    scene.setAttribute('aria-labelledby', `t3-ch-${S.ch}`)
    $('.t3-back').disabled = S.ch === 0
    $('.t3-next span').textContent = !last ? `Next: ${CH[S.ch + 1].name}` : more ? `Next task: ${D.tasks[(S.t + 1) % D.tasks.length].title}` : 'Back to the start'
    $('.t3-where-n').textContent = `Chapter ${S.ch + 1} of ${CH.length}`
    $('.t3-fine').textContent = `Runs ${(t.runs || []).map((r) => r.label).join(' and ')} come from an earlier version of this task (${t.version}). Which models ran them is held until results are published.`
  }
  // The new chapter comes in from the side it lies on (later ones from the right); dir overrides that where paging wraps round.
  let at = 0
  function go (ch, from, quietScroll, dir) {
    S.ch = Math.max(0, Math.min(CH.length - 1, ch))
    const now = S.t * CH.length + S.ch
    nav(); render(false, dir || Math.sign(now - at))
    at = now
    // The address follows the reader (index.html#task/<task>/<chapter>), without adding to the Back button's history.
    if (window.history && window.history.replaceState) window.history.replaceState(null, '', `#task/${T().id}/${CH[S.ch].slug || CH[S.ch].id}`)
    $('.t3-sr').textContent = `Chapter ${S.ch + 1} of ${CH.length}: ${CH[S.ch].name}`
    const top = stage.getBoundingClientRect().top
    if (!quietScroll && (top < 0 || top > window.innerHeight * 0.6)) stage.scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' })
  }
  // One chapter on (1) or back (-1), across tasks at either end: what ← / → and a swipe do.
  function page (d) {
    const had = root.contains(document.activeElement), n = D.tasks.length
    if (d > 0 && S.ch < CH.length - 1) go(S.ch + 1, null, true, d)
    else if (d > 0) { pick((S.t + 1) % n); go(0, null, false, d) }
    else if (S.ch > 0) go(S.ch - 1, null, true, d)
    else { pick((S.t - 1 + n) % n); go(CH.length - 1, null, true, d) }
    if (had && !root.contains(document.activeElement)) scene.focus({ preventScroll: true })
  }
  function pick (i) { S.t = i; S.run = 0; S.rec = null; S.step = rest(); S.out = 0; S.row = null; S.turn = 0; S.only = false }
  function task (i, from) { pick(i); go(0, from) }
  // A deep link opens its task and chapter: #task/betty/hunt (a task id or the start of one; chapter ask, catch, hunt, hand-in or
  // verdict). Plain #task is left to the browser.
  function open () {
    const m = /^#task\/([\w-]+)(?:\/([\w-]+))?\/?$/.exec(window.location.hash)
    if (!m) return false
    const want = m[1].toLowerCase(), exact = D.tasks.findIndex((t) => t.id === want)
    const i = exact >= 0 ? exact : D.tasks.findIndex((t) => t.id.startsWith(want))
    if (i < 0) return false
    S.seen = true
    if (i !== S.t) pick(i)
    const ch = Math.max(0, CH.findIndex((c) => c.id === m[2] || c.slug === m[2]))
    at = i * CH.length + ch  // a link opens in place: nothing slides
    go(ch, null, true)
    root.scrollIntoView({ block: 'start', behavior: 'instant' })
    return true
  }

  const ACT = {
    task: (b) => { if (+b.dataset.i !== S.t) task(+b.dataset.i, b) },
    ch: (b) => { if (+b.dataset.i !== S.ch) go(+b.dataset.i, b) },
    back: (b) => go(S.ch - 1, b),
    next: (b) => { if (S.ch < CH.length - 1) go(S.ch + 1, b); else { pick((S.t + 1) % D.tasks.length); go(0, b, false, 1) } },
    turn: (b) => { S.turn = +b.dataset.i; $$('.t3-turns button').forEach((x, i) => x.setAttribute('aria-pressed', i === S.turn)); typeTurn() },
    rec: (b) => { S.rec = b.dataset.id; reader() },
    recnav: (b) => { const rs = prep(T()).recs, i = rs.findIndex((r) => r.id === S.rec); S.rec = rs[(i + +b.dataset.d + rs.length) % rs.length].id; reader() },
    run: (b) => { S.run = +b.dataset.i; S.step = rest(); S.out = 0; render(false); if (!still()) scene.classList.add('t3-rerun') },
    play: () => play(!timer),
    node: (b) => { play(false); step(+b.dataset.i) },
    out: (b) => { S.out = +b.dataset.i; art() },
    jump: () => {
      const sc = $('#t3-art .t3-scroll'), ms = $$('#t3-art .t3-hl'), top = (m) => m.offsetTop - sc.offsetTop - 70
      const m = ms.find((x) => top(x) > sc.scrollTop + 4) || ms[0]
      if (!m) return
      sc.scrollTo({ top: Math.max(0, top(m)), behavior: still() ? 'auto' : 'smooth' })
      ms.forEach((x) => x.classList.remove('flash')); void m.offsetWidth; m.classList.add('flash')
    },
    outnav: (b) => { const n = prep(T()).runs[S.run].outs.length; S.out = (S.out + +b.dataset.d + n) % n; art() },
    row: (b) => { S.row = +b.dataset.i; detail() },
    rownav: (b) => rowNav(+b.dataset.d),
    only: (b) => {
      S.only = !S.only; b.setAttribute('aria-pressed', S.only); $('.t3-doms').classList.toggle('only', S.only)
      if (S.only && !$(`.t3-dom[data-i="${S.row}"]`).classList.contains('hasmiss') && $('.t3-dom.hasmiss')) rowNav(1); else detail()
    },
    'goto-rec': (b) => { S.rec = b.dataset.id; go(1, b) },
    'goto-step': (b) => { S.run = +b.dataset.run; S.step = +b.dataset.step - 1; go(2, b) },
    'goto-out': (b) => {
      const run = T().runs[S.run], P = prep(T()).runs[S.run], s = run.steps[+b.dataset.step], same = (x) => key(x.app) === key(s.app)
      const k = run.steps.slice(0, +b.dataset.step).filter((x) => x.action === 'write' && same(x)).length
      const idx = (run.outputs || []).map((o, i) => same(o) ? i : -1).filter((i) => i >= 0)
      S.out = idx.length ? P.at[idx[Math.min(k, idx.length - 1)]] : 0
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
    const list = b.matches('.t3-ch') ? '.t3-ch' : b.matches('.t3-task') ? '.t3-task' : b.matches('.t3-dom') ? '.t3-dom' : b.matches('.t3-pinned') ? '.t3-pinned' : ''
    if (!list) return
    e.preventDefault()
    const all = $$(list), to = all[(all.indexOf(b) + d + all.length) % all.length]
    to.focus()
    if (list === '.t3-ch' || list === '.t3-task' || list === '.t3-dom') to.click()
  })
  // Once the reader hovers or clicks the section, ← / → page through it from anywhere until they click elsewhere or scroll it away.
  let armed = false
  const arm = (on) => { armed = on; root.classList.toggle('t3-armed', on) }
  root.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') arm(true) })
  root.addEventListener('pointerdown', () => arm(true))
  root.addEventListener('focusin', () => arm(true))
  document.addEventListener('pointerdown', (e) => { if (!root.contains(e.target)) arm(false) })
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => { if (!es[0].isIntersecting) arm(false) }).observe(stage)
  document.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!armed || !d || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
    const t = e.target
    if (t.closest && t.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return
    e.preventDefault()
    page(d)
  })

  /* Swipes page the stage like ← / →, one chapter per gesture. A touch swipe is judged when the finger lifts. A trackpad swipe
     arrives as a burst of wheel events with momentum: sideways travel adds up to SWIPE, the chapter changes once, and nothing
     more happens until the burst has been quiet for QUIET ms. Mostly-vertical gestures are left alone, so the page scrolls. */
  const SWIPE = 60, QUIET = 200
  const noSwipe = (el) => {
    const sel = window.getSelection && window.getSelection()
    if (sel && !sel.isCollapsed && el.nodeType === 1 && sel.containsNode(el, true)) return true
    for (; el && el !== stage; el = el.parentElement) {
      if (el.matches('input, select, textarea, .t3-scrub')) return true
      if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(window.getComputedStyle(el).overflowX)) return true
    }
    return false
  }
  let touch = null
  stage.addEventListener('pointerdown', (e) => { touch = e.pointerType === 'touch' && e.isPrimary && !noSwipe(e.target) ? { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp } : null })
  stage.addEventListener('pointercancel', () => { touch = null })
  stage.addEventListener('pointerup', (e) => {
    if (!touch || e.pointerId !== touch.id) return
    const dx = e.clientX - touch.x, dy = e.clientY - touch.y, slow = e.timeStamp - touch.at > 1000
    touch = null
    if (slow || Math.abs(dx) < SWIPE || Math.abs(dx) < Math.abs(dy) * 1.5) return
    page(dx < 0 ? 1 : -1)
  })
  let travel = 0, locked = false, quiet = 0
  stage.addEventListener('wheel', (e) => {
    const dx = e.deltaX * (e.deltaMode === 1 ? 16 : 1)
    if (e.ctrlKey || !dx || Math.abs(dx) < Math.abs(e.deltaY) * 1.5) return
    if (!locked && !travel && noSwipe(e.target)) return
    e.preventDefault()  // also keeps the browser's own back / forward swipe from firing
    clearTimeout(quiet)
    quiet = setTimeout(() => { travel = 0; locked = false }, QUIET)
    if (locked) return
    travel += dx
    if (Math.abs(travel) < SWIPE) return
    locked = true
    page(travel > 0 ? 1 : -1)
  }, { passive: false })
  root.addEventListener('input', (e) => { if (e.target.id === 't3-range') { play(false); step(+e.target.value - 1) } })

  let rz = 0, lastW = 0
  const onResize = () => {
    cancelAnimationFrame(rz)
    rz = requestAnimationFrame(() => {
      if (scene.clientWidth === lastW) return
      lastW = scene.clientWidth
      if (CH[S.ch].id === 'hunt') { const on = !!timer; track(); if (on) play(true) }
    })
  }
  if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(scene); else window.addEventListener('resize', onResize)
  if (RM.addEventListener) RM.addEventListener('change', () => { play(false); render(false) })

  S.step = rest()
  nav(); render(false)
  // Hold the first chapter's entrance (and the typing) until the stage scrolls into view.
  const seen = () => { if (S.seen) return; S.seen = true; render(true) }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { io.disconnect(); seen() } }, { threshold: 0.2 })
    io.observe(stage)
  } else seen()

  // The page above (the Cam, the timeline, fonts) is still growing when this runs, so a deep link is lined up again once it has loaded.
  if (open() && document.readyState !== 'complete') window.addEventListener('load', () => root.scrollIntoView({ block: 'start', behavior: 'instant' }), { once: true })
  window.addEventListener('hashchange', open)
})()
