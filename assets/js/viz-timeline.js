/* VIZ: timeslices in #universe. Mounts the landing timeline (assets/py9/timeline.js) with no onPerson, onConversation
   or hasConversation, and adds the story: a chapter panel above the readout that follows the active slice. Only the
   slice buttons and a click on an app logo change what the timeline shows. Counts come from window.PY9. */
;(function () {
  const el = document.getElementById('timeslices')
  if (!el || !window.PY9 || !window.PY9C || !PY9C.timeline) return
  const D = window.PY9, C = PY9C
  const SLATE = '#455666', CREAM = '#F7F4EB', tint = (t) => C.hexMix(CREAM, SLATE, t)
  // slate tints on cream; grey60 also paints the Total bars, so it sits at 72% (3.6:1 on cream). The palette now only
  // colours the readout's By app bar: slate, a slate tint, #task's teal, and one tint shared by the small apps
  const TEAL = '#1F7069', OTHER = C.hexMix(CREAM, TEAL, 0.4)
  const palette = { slack: SLATE, gmail: tint(0.45), github: TEAL }
  D.apps.forEach((a) => { if (!palette[a.name]) palette[a.name] = OTHER })
  const theme = {
    ink: SLATE, ink80: tint(0.9), inkSoft: tint(0.72), grey60: tint(0.72), grey80: tint(0.3), line: tint(0.14),
    ground: CREAM, paper: CREAM, data: SLATE, palette,
  }
  const tl = PY9C.timeline.render(el, D, { slice: 's5', theme })
  // with no person file to open, the people rows are read-only: keep them out of the tab order and drop "Open …"
  const quiet = () => el.querySelectorAll('.prow[data-id]').forEach((r) => { r.tabIndex = -1; r.removeAttribute('aria-label') })
  quiet()
  new MutationObserver(quiet).observe(el.querySelector('#plist'), { childList: true })
  // Only clicks change what the timeline shows (Corey, 2026-12-16). Hovering or pressing the tracks used to
  // move a crosshair, rewrite the readout and even switch the slice; stop those events before the component sees them
  const tracks = el.querySelector('#tlTracks')
  ;['pointermove', 'pointerdown', 'pointerleave'].forEach((t) => el.addEventListener(t, (e) => { if (tracks.contains(e.target)) e.stopPropagation() }, true))
  // eras are labels now: a click on one used to dim the months outside it
  el.querySelector('#tlSegs').addEventListener('click', (e) => e.stopPropagation(), true)
  el.querySelector('#tlSegs').setAttribute('aria-label', 'Eras')
  el.querySelectorAll('#tlSegs .es[data-era]').forEach((s) => { s.tabIndex = -1; s.removeAttribute('aria-pressed') })
  // apps: a row of logos; a click shows only that app (chart and readout, through the component's own app filter),
  // a click on the active one shows all again (Corey, 2026-12-16). Hover never changes the timeline
  const apps = el.querySelector('#tlApps')
  apps.setAttribute('aria-label', 'Show one app')
  apps.innerHTML = [...apps.querySelectorAll('.chip[data-a]')].filter((b) => b.dataset.a).map((b) =>
    '<button type="button" class="tl-app" data-a="' + b.dataset.a + '" aria-pressed="false">' + b.querySelector('.ai').outerHTML + '<span class="tl-tip" aria-hidden="true"></span></button>'
  ).join('') + '<span data-a="" hidden></span>'
  const appBtns = [...apps.querySelectorAll('.tl-app')], reset = apps.lastChild
  let only = null
  const label = () => appBtns.forEach((b) => {
    const name = C.NAME[b.dataset.a], on = only === b.dataset.a, t = on ? 'Show all apps' : 'Show only ' + name
    b.setAttribute('aria-pressed', String(on))
    b.setAttribute('aria-label', on ? name + ', shown alone: show all apps' : t)
    b.querySelector('.tl-tip').textContent = t
  })
  label()
  // the component's setApp pins an app on the first click but hides it on the second, so the second click is
  // sent to a hidden data-a="" element instead, which is the component's "All apps"
  el.addEventListener('click', (e) => {
    const b = e.target.closest('.tl-app'); if (!b || !apps.contains(b)) return
    if (only === b.dataset.a) { e.stopPropagation(); only = null; reset.click() } else only = b.dataset.a
    apps.classList.toggle('has-only', !!only)
    label()
  }, true)
  ;['pointerover', 'pointerleave'].forEach((t) => el.addEventListener(t, (e) => { if (apps.contains(e.target)) e.stopPropagation() }, true))

  // ---- the story ----
  const NOW_M = D.meta.current_date.slice(0, 7)
  const months = D.months.filter((m) => m <= NOW_M)
  const total = months.map((_, i) => Object.values(D.series).reduce((a, v) => a + (v[i] || 0), 0))
  const recIn = (m) => total[months.indexOf(m)]
  const PEAK = months[total.indexOf(Math.max(...total))]
  const drop = Math.round((1 - recIn('2024-05') / recIn('2024-03')) * 100)
  const { fmt, mLabel } = C

  // drafted from the records (featured storylines, persona notes); pending data/legal review
  const CH = {
    s1: { era: 'Before the first card', h: 'Courting the trades.',
      p: 'A six-person remote team looks for its customers among tradespeople: a landing page for plumbers, a sign-up funnel that sorts customers from workers, accident cover for contractors, and Austin or New York for a marketplace pilot.',
      wk: 'Four days before the cut, growth points support at emergency plumbing shops, and the calls start.',
      turn: { k: 'Where it starts', when: mLabel(months[0]), h: 'The first records.', p: 'A few emails in early 2018; Slack, code and calendars fill in over the next two years.' } },
    s2: { era: 'Card era', h: 'A charge card for contractors.',
      p: 'Eight months after its first customer, the card is the business and the team is near its largest. The work is a lender’s work: a bank link that keeps failing, a declined card at a supply store, repayments that bounce, collections.',
      wk: 'The first fraud controls have just shipped, and a late-night bug has the CEO and the founding engineer redesigning the limit check.',
      turn: { k: 'Pivot', when: 'Sep 2021', h: 'First charge-card customer.', p: 'From here the product is credit for tradespeople, and the work turns to underwriting, limits and collections.',
        why: '[Why the card won out over the marketplace: to confirm; the records show the turn, not the reasoning.]' } },
    s3: { era: 'Card era, past the peak', h: 'Past the peak, looking at banking.',
      p: 'A CTO and a CRO now work beside the CEO, with underwriting and customer success on the card. The team is weighing what to sell next: bank accounts, alongside the card.',
      wk: 'The product and operations lead reports a customer interview about bank accounts; the CTO, CRO and CEO pick it apart.',
      turn: { k: 'Peak', when: mLabel(PEAK), h: 'The busiest month in the data.', p: fmt(recIn(PEAK)) + ' records that month. Activity falls from here.' } },
    s4: { era: 'Eve of the shutdown', h: 'The last week of the card.',
      p: 'Eight days before the shutdown, seven people remain and two engineers are sending their last records. A newsletter calls out the company’s “banking” wording, a misfiring notification sends over 10k emails, and the CEO asks whether automatic repayments will hit frozen accounts.',
      wk: 'Four days before the cut, the fix and the apology for the runaway emails come from engineers in their last days.' },
    s5: { era: 'The rebuild, now', h: 'An AI co-pilot for finance teams.',
      p: 'The universe’s “now”, and the rebuild’s smallest point: the two founders, four engineers (one on a work trial) and two design contractors. Only the founders and one engineer remain from the card years.',
      wk: 'In the cut week, the AI engineer ships streaming for the co-pilot’s agent while the CTO holds deploys for a customer demo.',
      // Shutdown and Rebuild share one card (Corey, 2026-12-16), which also keeps S5 from being the tallest chapter
      turn: { k: 'Pivot', when: 'Apr–Nov 2024', h: 'Shutdown, then rebuild.',
        p: 'On 15 Apr 2024 the CEO shuts the platform down, banking and card alike, and lays off most of the team; records per month fall ' + drop + '% within two months. In November the founders start again on AI, by May 2025 an FP&A co-pilot.',
        why: 'In the CEO’s words, “to pivot the business”. The records give no other reason.' } },
  }
  const turnHTML = (t) => '<div class="tls-t"><span class="mono">' + t.k + ' · ' + t.when + '</span><b>' + t.h + '</b><p>' + t.p + '</p>'
    + (t.why ? '<p class="tls-why' + (t.why[0] === '[' ? ' draft' : '') + '">' + (t.why[0] === '[' ? '' : '<span>Why: </span>') + t.why + '</p>' : '') + '</div>'

  const story = document.createElement('div')
  story.className = 'tls'
  story.setAttribute('aria-live', 'polite')
  // story first, then one sticky head (readout + filters) over the chart, so the controls stay in reach while scrolling
  const read = el.querySelector('#tlRead'), fl = el.querySelector('#tlFl')
  read.before(story)
  const head = document.createElement('div')
  head.className = 'tlv-head'
  read.before(head)
  head.append(read, fl)
  // Slice label above its row, no Apps label, both rows flush left (Corey, 2026-12-16); the .sep divider goes
  fl.querySelector('.sep')?.remove()
  const lab = el.querySelector('#tlSlice > .mono')
  lab.className = 'mono tl-fl-l'
  lab.setAttribute('aria-hidden', 'true')
  fl.querySelector('#tlSlice').before(lab)
  // every chapter shares one grid cell and only the active one is visible, so the cell always takes the tallest
  // chapter at any width and the filters and chart never move when the slice changes
  story.innerHTML = D.slices.map((s, i) => {
    const c = CH[s.k], n = i + 1, turns = c.turns || (c.turn ? [c.turn] : [])
    return '<div class="tls-slide" data-k="' + s.k + '"><div class="tls-ch"><span class="mono">S' + n + ' · ' + c.era + '</span><h3 class="h3">' + c.h + '</h3><p>' + c.p + '</p>'
      + '<p class="tls-wk"><span class="mono">The week of the cut</span>' + c.wk + '</p></div>'
      + '<div class="tls-turns">' + (turns.length ? '<span class="mono tls-since">' + (n === 1 ? 'Before this slice' : 'Since S' + (n - 1)) + '</span>'
        + '<div class="tls-turn' + (turns.some((t) => t.k === 'Pivot') ? ' pv' : '') + '">' + turns.map(turnHTML).join('') + '</div>' : '') + '</div></div>'
  }).join('')
  const slides = [...story.children]
  const show = (k) => slides.forEach((x) => { const on = x.dataset.k === k; x.classList.toggle('on', on); x.setAttribute('aria-hidden', String(!on)) })
  // the component has no slice-change callback: follow its pressed slice button
  const sync = () => show(tl.slice().k)
  new MutationObserver(sync).observe(el.querySelector('#tlSlice'), { attributes: true, subtree: true, attributeFilter: ['aria-pressed'] })
  sync()

})()
