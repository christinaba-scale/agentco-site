/* task: a sample eval task built on a featured conversation (featured-schema.md, v2 tasks).
 * Card with title, prompt, what's checked, apps and cites; cited rows in opts.scope get a quiet marker, and hovering
 * a cite highlights its row in place (no scrolling, no motion). */
;(function () {
  const C = window.PY9C
  const { esc } = C
  const APP_KEY = { calendar: 'gcal', drive: 'gdrive', docs: 'gdocs', sheets: 'gsheets', slides: 'gslides' }
  const APP_NAME = { slack: 'Slack', gmail: 'Gmail', linear: 'Linear', github: 'GitHub', gcal: 'Calendar', gdrive: 'Drive', notion: 'Notion', gdocs: 'Docs', gsheets: 'Sheets', gslides: 'Slides', contacts: 'Contacts' }
  const TZ = 'America/New_York'
  const key = (a) => APP_KEY[a] || a
  const logo = (a) => '<span class="rc-logo" aria-hidden="true">' + ((C.ICONS || {})[key(a)] || '') + '</span>'
  const when = (ts) => new Date(ts).toLocaleString('en-GB', { timeZone: TZ, day: 'numeric', month: 'short' }) + ' · ' + new Date(ts).toLocaleTimeString('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' })
  // a cite is a record's stable id, or "<setId>#<index>" while real records have no ids
  const idx = (c) => { const m = /#(\d+)$/.exec(c); return m ? +m[1] : -1 }
  function record(set, c) {
    const rs = (set && set.records) || []
    return rs.find((r) => r.id && r.id === c) || rs[idx(c)] || null
  }
  function row(scope, c) {
    if (!scope) return null
    return scope.querySelector('[data-rid="' + CSS.escape(c) + '"]') || (idx(c) >= 0 ? scope.querySelector('[data-ri="' + idx(c) + '"]') : null)
  }

  C.component({
    name: 'task',
    title: 'Sample task',
    desc: "A sample eval task built on a slice's featured conversation: the prompt the agent sees, what the grader checks, the apps it must use and the messages it rests on. Cited messages get a numbered marker; hovering a cite highlights its message in place.",
    sig: 'PY9C.task.render(el, task, { set, scope, sample, hideResults }) -> { update, destroy }',
    mount(el, t, opts) {
      const task = t || {}, L = C.life(), cites = task.cites || []
      const sample = !!(opts.sample || task.sample)
      C.themeFor(opts, el)
      const citeBtn = (c, i) => {
        const r = record(opts.set, c)
        return '<button type="button" class="tq-cite" data-c="' + i + '"><span class="tq-n">' + (i + 1) + '</span>' +
          (r ? esc(r.author || 'Unknown') + '<time datetime="' + esc(r.ts) + '">' + when(r.ts) + '</time>' : 'Message ' + (i + 1)) + '</button>'
      }
      const mt = C.mount(el, '<div class="tq">' +
        '<p class="tq-step mono">Conversation <span aria-hidden="true">→</span> sample task</p>' +
        '<div class="tq-card">' +
          '<div class="rc-hd"><span>Eval task</span>' + (sample ? '<span class="rc-sample">Sample</span>' : '') + '</div>' +
          '<b class="tq-title">' + esc(task.title || '') + '</b>' +
          (!opts.hideResults && (task.results || []).length ? '<ul class="tq-runs" aria-label="Model runs">' + task.results.map((r) =>
            '<li class="tq-run ' + (r.all ? 'ok' : 'no') + '" title="' + (r.all ? 'Passed every check' : 'Missed ' + (r.total - r.passed) + ' of ' + r.total + ' checks') + '">' +
            '<span class="tq-mk" aria-hidden="true">' + (r.all ? '✓' : '✕') + '</span>' + esc(r.model) +
            '<span class="tq-n2 mono">' + r.passed + '/' + r.total + '</span></li>').join('') + '</ul>' : '') +
          '<p class="tq-lab mono">Prompt</p><blockquote class="tq-prompt">' + esc(task.prompt || '') + '</blockquote>' +
          ((task.checks || []).length ? '<p class="tq-lab mono">What’s checked</p><ul class="tq-checks">' + task.checks.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
          '<div class="tq-meta">' +
            ((task.apps || []).length ? '<div><p class="tq-lab mono">Apps</p><div class="tq-apps">' + task.apps.map((a) => '<span class="tq-app">' + logo(a) + esc(APP_NAME[key(a)] || a) + '</span>').join('') + '</div></div>' : '') +
            (cites.length ? '<div><p class="tq-lab mono">Built on</p><div class="tq-cites">' + cites.map(citeBtn).join('') + '</div></div>' : '') +
          '</div>' +
        '</div></div>')
      const btns = mt.$$('.tq-cite')
      const rows = cites.map((c) => row(opts.scope, c))
      const marks = []
      rows.forEach((r, i) => {
        if (!r) return
        r.classList.add('tq-cited')
        const h = r.querySelector('.rc-h')
        const m = Object.assign(document.createElement('span'), { className: 'tq-mark', textContent: String(i + 1), title: 'The sample task cites this message' })
        if (h) { h.appendChild(m); marks.push(m) }
        L.on(r, 'pointerenter', () => hot(i, true))
        L.on(r, 'pointerleave', () => hot(i, false))
      })
      function hot(i, on) {
        if (rows[i]) rows[i].classList.toggle('tq-hot', on)
        if (btns[i]) btns[i].classList.toggle('on', on)
      }
      btns.forEach((b, i) => {
        L.on(b, 'pointerenter', () => hot(i, true)); L.on(b, 'pointerleave', () => hot(i, false))
        L.on(b, 'focus', () => hot(i, true)); L.on(b, 'blur', () => hot(i, false))
      })
      return {
        destroy() {
          L.dispose(); marks.forEach((m) => m.remove())
          rows.forEach((r) => r && r.classList.remove('tq-cited', 'tq-hot'))
          mt.remove()
        },
      }
    },
  })
})()
