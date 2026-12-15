/* records: the real records behind a slice, as a list (Slack looks like Slack, other apps as compact cards),
 * plus convo: a right-hand panel that opens a slice's featured conversations (window.PY9_FEATURED, see featured-schema.md). */
;(function () {
  const C = window.PY9C
  const { esc, initials } = C
  const APP_KEY = { calendar: 'gcal', drive: 'gdrive' }
  const APP_NAME = { slack: 'Slack', gmail: 'Gmail', linear: 'Linear', github: 'GitHub', calendar: 'Calendar', gcal: 'Calendar', notion: 'Notion', drive: 'Drive', gdrive: 'Drive' }
  const EMOJI = { eyes: '👀', '+1': '👍', thumbsup: '👍', white_check_mark: '✅', heavy_check_mark: '✔️', tada: '🎉', raised_hands: '🙌', pray: '🙏', fire: '🔥', joy: '😂', rocket: '🚀', heart: '❤️', 100: '💯', thinking_face: '🤔', clap: '👏', ok_hand: '👌', muscle: '💪', sweat_smile: '😅', point_up: '☝️', wave: '👋', slightly_smiling_face: '🙂', smile: '😄', warning: '⚠️', x: '❌', bug: '🐛', memo: '📝', chart_with_upwards_trend: '📈', question: '❓', heavy_plus_sign: '➕', upside_down_face: '🙃', rolling_on_the_floor_laughing: '🤣', grinning: '😀', laughing: '😆', sob: '😭', see_no_evil: '🙈' }
  const TZ = 'America/New_York'
  const logo = (a) => '<span class="rc-logo" aria-hidden="true">' + ((C.ICONS || {})[APP_KEY[a] || a] || '') + '</span>'
  const dayOf = (ts) => new Date(ts).toLocaleDateString('en-CA', { timeZone: TZ })
  const dayLabel = (ts) => { const d = new Date(ts); return d.toLocaleDateString('en-GB', { timeZone: TZ, weekday: 'long' }) + ', ' + d.toLocaleDateString('en-GB', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' }) }
  const timeOf = (ts) => new Date(ts).toLocaleTimeString('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' })
  // Slack basics on escaped text: ```blocks```, `code`, *bold*, @mentions of known people, and [redaction labels]
  const NAMES = ((window.PY9 && window.PY9.personas) || []).map((p) => p.name).sort((a, b) => b.length - a.length)
  const MENTION = new RegExp('@(' + NAMES.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).concat(['channel', 'here', 'everyone']).join('|') + ')', 'g')
  function rich(t) {
    const parts = String(t || '').split(/```/)
    return parts.map((x, i) => (i % 2 ? '<pre>' + esc(x.replace(/^\n|\n$/g, '')) + '</pre>' : esc(x)
      .replace(/`([^`\n]+)`/g, '<code>$1</code>').replace(/\*([^*\n]+)\*/g, '<b>$1</b>')
      .replace(MENTION, '<span class="rc-at">@$1</span>').replace(/\[([^\[\]\n]{1,60})\]/g, '<span class="rc-red" title="Withheld: a real name replaced with a neutral label">$1</span>'))).join('')
  }

  function slackRow(r, shown, key) {
    const reacts = (r.reactions || []).filter((x) => x && x.count).map((x) => '<span class="rc-react" title=":' + esc(x.emoji) + ':">' + (EMOJI[x.emoji] || ':' + esc(x.emoji) + ':') + ' <b>' + x.count + '</b></span>').join('')
    return '<div class="rc-msg' + (r.thread === 'reply' ? ' reply' : '') + '"' + key + '>' +
      '<span class="rc-av" aria-hidden="true">' + esc(initials(r.author || '?')) + '</span>' +
      '<div class="rc-b"><div class="rc-h"><b>' + esc(r.author || 'Unknown') + '</b>' + (r.role ? '<span class="rc-role">' + esc(r.role) + '</span>' : '') + '<time datetime="' + esc(r.ts) + '">' + timeOf(r.ts) + '</time></div>' +
      '<div class="rc-t">' + rich(r.text) + '</div>' +
      (reacts ? '<div class="rc-reacts">' + reacts + '</div>' : '') +
      (r.thread !== 'reply' && r.replies ? '<div class="rc-replies">' + r.replies + (r.replies === 1 ? ' reply' : ' replies') + (shown != null && shown < r.replies ? ' · ' + shown + ' shown below' : '') + '</div>' : '') +
      '</div></div>'
  }
  function cardRow(r, key) {
    const a = r.app || 'other'
    return '<div class="rc-card"' + key + '><div class="rc-h">' + logo(a) + '<span class="rc-tag">' + esc(APP_NAME[a] || a) + '</span>' +
      (r.status ? '<span class="rc-status">' + esc(r.status) + '</span>' : '') + '<time datetime="' + esc(r.ts) + '">' + new Date(r.ts).toLocaleDateString('en-GB', { timeZone: TZ, day: 'numeric', month: 'short' }) + ' · ' + timeOf(r.ts) + '</time></div>' +
      (r.title ? (() => { const m = /^([A-Z]{2,6}-\d+)\s+(.*)$/.exec(r.title); return '<b class="rc-title">' + (m ? '<span class="rc-id">' + esc(m[1]) + '</span>' + esc(m[2]) : esc(r.title)) + '</b>' })() : '') + (r.text ? '<div class="rc-t">' + rich(r.text) + '</div>' : '') +
      '<div class="rc-by">' + esc(r.author || '') + (r.role ? ' · ' + esc(r.role) : '') + '</div></div>'
  }
  function listHtml(set) {
    const ix = new Map((set.records || []).map((r, i) => [r, i]))
    const rs = (set.records || []).slice().sort((a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0))
    // a parent's reply count is the whole thread; note how many of them this set shows
    const shown = new Map()
    rs.forEach((r, i) => { if (r.thread === 'parent') { let n = 0; for (let j = i + 1; j < rs.length && rs[j].thread === 'reply'; j++) n++; shown.set(r, n) } })
    let day = '', out = ''
    rs.forEach((r) => {
      const d = dayOf(r.ts)
      if (d !== day) { day = d; out += '<div class="rc-day"><span>' + dayLabel(r.ts) + '</span></div>' }
      // data-rid/data-ri let a task cite a row by its stable id, or by its index in the set until ids exist
      const key = ' data-rid="' + esc(r.id || set.id + '#' + ix.get(r)) + '" data-ri="' + ix.get(r) + '"'
      out += (r.app || set.app) === 'slack' ? slackRow(r, shown.get(r), key) : cardRow(r, key)
    })
    return out || '<p class="rc-empty">No records in this set.</p>'
  }

  C.component({
    name: 'records',
    title: 'Records',
    desc: 'The real records behind a slice, oldest first: Slack messages look like Slack (initials, name, role, time, text, thread replies, reactions), other apps render as compact cards with an app tag.',
    sig: 'PY9C.records.render(el, set, { sample }) -> { update, destroy }',
    mount(el, set, opts) {
      const s = set || {}
      const mt = C.mount(el, '<div class="rc">' +
        '<div class="rc-hd">' + logo(s.app) + '<b>' + esc(s.title || '') + '</b>' + ((opts.sample || s.sample) ? '<span class="rc-sample">Sample</span>' : '') + '</div>' +
        (s.blurb ? '<p class="rc-blurb">' + esc(s.blurb) + '</p>' : '') +
        '<div class="rc-list">' + listHtml(s) + '</div></div>')
      return { destroy() { mt.remove() } }
    },
  })

  const PANEL = `<div class="cv-scrim" id="cvScrim"></div>
<aside class="cv" id="cv" role="dialog" aria-modal="true" aria-labelledby="cvTitle" aria-hidden="true" tabindex="-1">
  <button class="x" type="button" id="cvClose" aria-label="Close">✕</button>
  <p class="over mono" id="cvOver"></p><h3 class="h3" id="cvTitle"></h3><p class="cv-lead" id="cvLead"></p>
  <div class="cv-tabs chips" id="cvTabs" role="tablist" hidden></div>
  <div id="cvBody"></div>
</aside>`

  C.component({
    name: 'convo',
    title: 'Conversation panel',
    desc: "Opens a slice's featured conversations from window.PY9_FEATURED (or the marked sample) in a right-hand panel; several sets become tabs. A set's sample task (PY9C.task) follows its records. Escape or the scrim closes it.",
    sig: 'PY9C.convo.render(el, PY9, { featured, lead(sliceKey) }) -> { update, destroy, open(sliceKey, fromEl, { set, task }), has(sliceKey), close() }',
    mount(el, D, opts) {
      const M = C.model(D), L = C.life(), mt = C.mount(el, PANEL), { $ } = mt
      const F = opts.featured || window.PY9_FEATURED || window.PY9_FEATURED_SAMPLE || { slices: {} }
      const cv = $('#cv'), scrim = $('#cvScrim')
      let list = null, last = null, sets = [], cur = 0, tasks = [], cards = []
      cv.inert = true
      const has = (k) => !!(F.slices && F.slices[k] && F.slices[k].sets && F.slices[k].sets.length)
      function show(i) {
        cur = i
        $('#cvTabs').querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-selected', String(j === i)))
        cards.forEach((c) => c.destroy()); cards = []
        if (list) list.destroy()
        $('#cvBody').innerHTML = ''
        list = C.records.render($('#cvBody'), sets[i], { sample: !!F.sample })
        const ts = tasks.filter((t) => (t.set ? t.set === sets[i].id : i === 0))
        if (C.task) cards = ts.map((t) => C.task.render($('#cvBody'), t, { set: sets[i], scope: $('#cvBody') }))
        $('#cvBody').querySelectorAll('.tq').forEach((n, j) => { if (ts[j]) n.dataset.task = ts[j].id })
        cv.scrollTop = 0
      }
      // real tasks when featured.js has them, else the marked sample ones whose set is on screen here
      function tasksFor(k, fs) {
        const ids = new Set(fs.sets.map((s) => s.id))
        const S = window.PY9_FEATURED_SAMPLE, smp = (S && S.slices[k] && S.slices[k].tasks) || []
        const ts = fs.tasks && fs.tasks.length ? fs.tasks : smp.map((t) => Object.assign({ sample: true }, t))
        return ts.filter((t) => !t.set || ids.has(t.set))
      }
      // o.set opens that conversation's tab; o.task opens the panel already at that task (placed, not scrolled)
      function open(k, from, o = {}) {
        if (!has(k)) return
        const x = M.SL[k], fs = F.slices[k]
        sets = fs.sets; last = from || document.activeElement
        tasks = tasksFor(k, fs)
        $('#cvOver').textContent = 'Slice ' + x.label + ' · cut ' + C.dLabel(x.day) + (F.sample ? ' · sample records' : '')
        $('#cvTitle').textContent = x.name
        $('#cvLead').textContent = (opts.lead && opts.lead(k)) || x.text
        const tabs = $('#cvTabs')
        tabs.hidden = sets.length < 2
        tabs.innerHTML = sets.map((s, i) => '<button class="chip" type="button" role="tab" data-i="' + i + '">' + logo(s.app) + esc(s.title || APP_NAME[s.app] || 'Set ' + (i + 1)) +
          (tasks.some((t) => (t.set ? t.set === s.id : i === 0)) ? '<span class="cv-tabtask">+ task</span>' : '') + '</button>').join('')
        show(Math.max(0, sets.findIndex((s) => s.id === o.set)))
        const tq = o.task && $('#cvBody').querySelector('.tq[data-task="' + o.task + '"]')
        if (tq) cv.scrollTop = tq.offsetTop - 24
        cv.classList.add('on'); scrim.classList.add('on'); document.body.classList.add('lock')
        cv.inert = false; cv.setAttribute('aria-hidden', 'false'); $('#cvClose').focus({ preventScroll: true })
      }
      function close() {
        if (!cv.classList.contains('on')) return
        cv.classList.remove('on'); scrim.classList.remove('on'); document.body.classList.remove('lock')
        cv.inert = true; cv.setAttribute('aria-hidden', 'true')
        if (last && last.focus) last.focus({ preventScroll: true })
      }
      L.on($('#cvTabs'), 'click', (e) => { const b = e.target.closest('button[data-i]'); if (b) show(+b.dataset.i) })
      L.on($('#cvClose'), 'click', close)
      L.on(scrim, 'click', close)
      L.on(window, 'keydown', (e) => { if (e.key === 'Escape') close() })
      return { api: { open, close, has }, destroy() { cards.forEach((c) => c.destroy()); if (list) list.destroy(); close(); L.dispose(); mt.remove() } }
    },
  })
})()
