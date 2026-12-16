/* VIZ: timeslices in #universe. Mounts the landing timeline (assets/py9/timeline.js) hover-only (no onPerson,
   onConversation or hasConversation) and adds the story: a chapter panel between the slice row and the chart that
   follows the active slice, so moving across the chart walks the company's history. Counts come from window.PY9. */
;(function () {
  const el = document.getElementById('timeslices')
  if (!el || !window.PY9 || !window.PY9C || !PY9C.timeline) return
  const D = window.PY9, C = PY9C
  const SLATE = '#455666', CREAM = '#F7F4EB', tint = (t) => C.hexMix(CREAM, SLATE, t)
  // slate tints on cream; palette as one colour tells the apps apart by tint, so the lenses stay on-brand
  // grey60 also paints the Total bars, so it sits at 72% (3.6:1 on cream). By app: two hues only, slate and #task's
  // teal, in four separated steps; the small apps share one tint so they read as "Other" (palette is keyed by app)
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
  // each app chip carries its band's swatch, so the chips double as the chart's legend
  el.querySelectorAll('#tlApps .chip[data-a]').forEach((b) => { if (b.dataset.a) b.style.setProperty('--sw', palette[b.dataset.a]) })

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
