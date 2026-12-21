/* #task, layout B ("task brief"): one tab per task in window.PY9_TASKRUNS (assets/data/task-runs.js; contract in
   knowledge-base/temp/12-15-26/task-section/schema.md). Per task: question and tags, three short columns, the context records,
   the prompt or the requester's turns, the rubric with one column per featured run, then the runs' outputs and steps.
   Runs carry labels (A, B) only: no model names or scores may reach the page until results lock. */
;(function () {
  const D = window.PY9_TASKRUNS, el = document.getElementById('ttMount')
  if (!el || !D || !(D.tasks || []).length) return

  const ICONS = (window.PY9C && window.PY9C.ICONS) || {}
  const APP = { slack: 'Slack', gmail: 'Gmail', gdocs: 'Docs', gdrive: 'Drive', gsheets: 'Sheets', gslides: 'Slides', gcal: 'Calendar', contacts: 'Contacts', github: 'GitHub', linear: 'Linear', notion: 'Notion' }
  const SHOWN = 4
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const app = (a) => APP[a] || esc(a)
  const icon = (a) => ICONS[a] ? `<span class="tt-ic" aria-hidden="true">${ICONS[a]}</span>` : ''
  const date = (ts) => {
    const d = new Date(ts)
    return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
  }
  const kind = (t) => t.type === 'multi' ? 'Multi-turn' : 'Single-turn'
  const rowNo = (t) => { const m = {}; t.rubric.forEach((r, i) => (m[r.id] = i + 1)); return m }
  const list = (ns) => ns.length < 2 ? ns.join('') : ns.slice(0, -1).join(', ') + ' and ' + ns[ns.length - 1]

  function outcome (run, no) {
    const miss = (run.missed || []).map((id) => no[id]).filter(Boolean).sort((a, b) => a - b)
    if (!miss.length) return `Run ${esc(run.label)} · met every check`
    return `Run ${esc(run.label)} · missed ${miss.length} check${miss.length > 1 ? 's' : ''}: row${miss.length > 1 ? 's' : ''} ${list(miss)}`
  }

  function record (r) {
    const head = [r.from, r.where, date(r.ts)].filter(Boolean).map(esc).join(' · ')
    return `<li class="tt-rec">
      <div class="tt-rec-h small dim">${icon(r.app)}<span>${app(r.app)}</span><span>${head}</span></div>
      ${r.title ? `<p class="tt-rec-t">${esc(r.title)}</p>` : ''}
      <p class="tt-rec-b">${esc(r.text)}</p>
    </li>`
  }

  function context (t) {
    const rs = t.context || []
    const more = rs.length - SHOWN
    return `<div class="tt-block">
      <h4 class="tt-lbl">The context the agent found</h4>
      <ul class="tt-recs">${rs.map((r, i) => i < SHOWN ? record(r) : record(r).replace('<li class="tt-rec"', '<li class="tt-rec" hidden')).join('')}</ul>
      ${more > 0 ? `<button class="chip tt-more" type="button" aria-expanded="false">Show all ${rs.length}</button>` : ''}
    </div>`
  }

  function ask (t) {
    if (t.type === 'multi') {
      return `<div class="tt-block"><h4 class="tt-lbl">What the requester asked, turn by turn</h4>
        <ol class="tt-card tt-turns">${(t.turns || []).map((u) => `<li><span class="tt-n">${esc(u.n)}</span><p>${esc(u.text)}</p></li>`).join('')}</ol></div>`
    }
    return `<div class="tt-block"><h4 class="tt-lbl">The exact prompt</h4><div class="tt-card"><p class="tt-prompt">${esc(t.prompt)}</p></div></div>`
  }

  const mark = (v) => v && v.met === false
    ? '<span class="tt-v miss"><span aria-hidden="true">✕</span> missed</span>'
    : v && v.met === true ? '<span class="tt-v met"><span aria-hidden="true">✓</span> met</span>' : '<span class="tt-v none">not graded</span>'

  function rubric (t) {
    const runs = t.runs || []
    const cols = `style="--runs:${runs.length}"`
    const head = `<div class="tt-rrow tt-rhead small dim" ${cols} aria-hidden="true"><span></span><span>Check</span>${runs.map((r) => `<span>Run ${esc(r.label)}</span>`).join('')}</div>`
    const rows = t.rubric.map((row, i) => {
      const vs = runs.map((r) => (r.verdicts || {})[row.id])
      const line = `<span class="tt-n">${i + 1}</span><span class="tt-rtext">${esc(row.text)}</span>${vs.map((v, k) => `<span class="tt-rcell"><span class="tt-run-l">Run ${esc(runs[k].label)}</span>${mark(v)}</span>`).join('')}`
      const why = vs.map((v, k) => v && v.met === false ? `<p><b>Run ${esc(runs[k].label)} missed it.</b> ${esc(v.reason || 'No reason recorded.')}</p>` : '').join('')
      return why
        ? `<details class="tt-rrow-d"><summary class="tt-rrow" ${cols}>${line}</summary><div class="tt-why small">${why}</div></details>`
        : `<div class="tt-rrow" ${cols}>${line}</div>`
    }).join('')
    return `<div class="tt-block"><h4 class="tt-lbl">The rubric</h4>
      <p class="small dim tt-hint">Open a missed row to read the grader’s reason.</p>
      <div class="tt-card tt-rubric">${head}${rows}</div></div>`
  }

  function steps (t, run) {
    const ss = run.steps || []
    if (!ss.length) return '<div class="todo"><b>Steps</b>No trajectory for this run yet.</div>'
    const li = (s) => `<li><span class="tt-n">${esc(s.n)}</span><span class="tt-step-a small">${icon(s.app)}${app(s.app)} · ${esc(s.action)}</span><span class="tt-step-s">${esc(s.summary)}</span></li>`
    let body
    if (t.type === 'multi') {
      const turns = [...new Set(ss.map((s) => s.turn))]
      body = turns.map((n) => `<p class="small dim tt-turn-h">Turn ${esc(n)}</p><ol class="tt-steps">${ss.filter((s) => s.turn === n).map(li).join('')}</ol>`).join('')
    } else body = `<ol class="tt-steps">${ss.map(li).join('')}</ol>`
    return `<details class="tt-steps-d"><summary class="small">What it did · ${ss.length} step${ss.length > 1 ? 's' : ''}</summary>${body}</details>`
  }

  function runs (t) {
    const no = rowNo(t)
    return `<div class="tt-block"><h4 class="tt-lbl">Two featured runs</h4>
      <div class="tt-runs">${(t.runs || []).map((r) => `<article class="tt-card tt-run">
        <h5 class="tt-run-h">${outcome(r, no)}</h5>
        ${(r.outputs || []).map((o) => `<div class="tt-out"><p class="small dim">${icon(o.app)}${app(o.app)} ${esc(o.kind)}${o.to ? ' · to ' + esc(o.to) : ''}</p><p class="tt-out-b">${esc(o.text)}</p></div>`).join('') || '<p class="small dim">It wrote nothing.</p>'}
        ${steps(t, r)}
      </article>`).join('')}</div></div>`
  }

  function panel (t) {
    const ppl = (t.people || []).map((p) => `<li>${esc(p.name)} <span class="dim">${esc(p.role)}</span></li>`).join('')
    return `<p class="small dim tt-built">Built on ${esc(t.slice)} of <a href="#universe">the company’s timeline</a>. Runs come from an earlier version of this task (${esc(t.version)}).</p>
      <h3 class="h3 tt-q draft">${esc(t.question)}</h3>
      <ul class="tt-tags">${(t.tags || []).map((g) => `<li>${esc(g)}</li>`).join('')}</ul>
      <div class="tt-cols">
        <div><h4 class="tt-lbl">The request</h4><p class="draft">${esc(t.request)}</p></div>
        <div><h4 class="tt-lbl">Where the answer hides</h4><p class="draft">${esc(t.whereHidden)}</p></div>
        <div><h4 class="tt-lbl">People</h4><ul class="tt-ppl">${ppl}</ul></div>
      </div>
      ${context(t)}${ask(t)}${rubric(t)}${runs(t)}`
  }

  const ts = D.tasks
  el.innerHTML = `<div class="tt-tabs" role="tablist" aria-label="Tasks">${ts.map((t, i) => `<button class="tt-tab" type="button" role="tab" id="tt-tab-${i}" aria-controls="tt-p-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"><span class="small dim">${kind(t)}</span><span class="tt-tab-t">${esc(t.title)}</span></button>`).join('')}</div>
    ${ts.map((t, i) => `<div class="tt-panel" role="tabpanel" id="tt-p-${i}" aria-labelledby="tt-tab-${i}"${i ? ' hidden' : ''}>${panel(t)}</div>`).join('')}`

  const tabs = [...el.querySelectorAll('.tt-tab')], panels = [...el.querySelectorAll('.tt-panel')]
  const pick = (i, focus) => {
    tabs.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1 })
    panels.forEach((p, k) => (p.hidden = k !== i))
    if (focus) tabs[i].focus()
  }
  tabs.forEach((b, i) => {
    b.addEventListener('click', () => pick(i))
    b.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
      if (d) { e.preventDefault(); pick((i + d + tabs.length) % tabs.length, true) }
    })
  })
  el.addEventListener('click', (e) => {
    const b = e.target.closest('.tt-more')
    if (!b) return
    const open = b.getAttribute('aria-expanded') !== 'true'
    b.previousElementSibling.querySelectorAll('.tt-rec').forEach((r, i) => { if (i >= SHOWN) r.hidden = !open })
    b.setAttribute('aria-expanded', open)
    b.textContent = open ? 'Show fewer' : `Show all ${b.previousElementSibling.children.length}`
  })
})()
