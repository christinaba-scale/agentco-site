/* VIZ: timeslices in #universe, told as a story. One chart of records per month with the turns marked, then
   five chapters (one per slice cut) with the pivots between them. The landing timeline (assets/py9/timeline.js)
   stays one click away, mounted hover-only the first time "Every month" opens. Counts come from window.PY9. */
;(function () {
  const el = document.getElementById('timeslices')
  if (!el || !window.PY9) return
  const D = window.PY9
  const SLATE = '#455666', CREAM = '#F7F4EB'
  const NOW_M = D.meta.current_date.slice(0, 7)
  const months = D.months.filter((m) => m <= NOW_M)
  const total = months.map((_, i) => Object.values(D.series).reduce((a, v) => a + (v[i] || 0), 0))
  const recIn = (m) => total[months.indexOf(m)]
  const fmt = (n) => n.toLocaleString('en-US')
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const dLabel = (d) => +d.slice(8, 10) + ' ' + MON[+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4)
  const mLabel = (m) => MON[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4)
  const peakI = total.indexOf(Math.max(...total)), PEAK = months[peakI]
  const drop = Math.round((1 - recIn('2024-05') / recIn('2024-03')) * 100)

  // Story copy, drafted from the records (featured storylines, persona notes); pending data/legal review.
  const CH = {
    s1: { era: 'Before the first card', h: 'Courting the trades.',
      p: 'A six-person remote team looks for its customers among tradespeople. Growth runs a landing page for plumbers and a sign-up funnel that sorts customers from workers, operations reports on accident cover for contractors, and the founders weigh Austin against New York for a marketplace pilot. Engineering ships web releases behind a QA gate.',
      wk: 'Four days before the cut, growth points support at emergency plumbing shops, and the calls start.' },
    s2: { era: 'Card era', h: 'A charge card for contractors.',
      p: 'Eight months after its first customer, the card is the business, and the team is near its largest: underwriting, sales and risk, and growth have joined the founders’ core. The work is a lender’s work: an applicant whose bank link keeps failing, a member embarrassed by a declined card at his supply store, repayments that bounce, collections.',
      wk: 'The first fraud controls have just shipped, and a late-night bug has the CEO and the founding engineer redesigning the limit check.' },
    s3: { era: 'Card era, past the peak', h: 'Past the peak, looking at banking.',
      p: 'A CTO and a CRO now work beside the CEO, with underwriting and customer success on the card. The team is weighing what to sell next: bank accounts, alongside the card.',
      wk: 'The product and operations lead reports a customer interview about bank accounts; the CTO, CRO and CEO pick it apart.' },
    s4: { era: 'Eve of the shutdown', h: 'The last week of the card.',
      p: 'Eight days before the shutdown, seven people remain, and two engineers are sending their last records. A newsletter calls out the company’s “banking” wording, a misfiring notification sends over 10k emails, and the CEO asks whether automatic repayments will hit frozen accounts.',
      wk: 'Four days before the cut, the fix and the apology for the runaway emails come from engineers in their last days.' },
    s5: { era: 'The rebuild, now', h: 'An AI co-pilot for finance teams.',
      p: 'The universe’s “now”, and the rebuild’s smallest point: the two founders, four engineers (one on a work trial) and two design contractors. Only the founders and one engineer remain from the card years. The product is an FP&A co-pilot over customers’ accounting data.',
      wk: 'In the cut week, the AI engineer ships streaming for the co-pilot’s agent while the CTO holds deploys for a customer demo.' },
  }
  // The turns between chapters; `after` is the slice they follow.
  const TURNS = [
    { after: 's1', m: '2021-09', k: 'Pivot', h: 'First charge-card customer.',
      p: 'The CEO announces the first customer for a charge card. From here the product is credit for tradespeople, and the work turns to underwriting, limits and collections.',
      why: '[Why the card won out over the marketplace: to confirm; the records show the turn, not the reasoning.]' },
    { after: 's2', m: PEAK, k: 'Peak', h: 'The busiest month in the data.',
      p: fmt(recIn(PEAK)) + ' records in ' + mLabel(PEAK) + '. Activity falls from here.' },
    { after: 's4', m: '2024-04', d: '2024-04-15', k: 'Pivot', h: 'Shutdown.',
      p: 'The CEO shuts the platform down, banking and charge card alike, and the next day lays off most of the team. Records per month fall by ' + drop + '% within two months; the two founders and one engineer stay.',
      why: 'In the CEO’s words, a decision “to pivot the business”. The records give no other reason.' },
    { after: 's4', m: '2024-11', k: 'Pivot', h: 'Rebuild.',
      p: 'The founders start again on AI: first a bookkeeper, then by May 2025 an FP&A co-pilot over customers’ accounting data. New engineers arrive, and the CEO runs outbound from extra mailboxes.' },
  ]
  const SLICES = D.slices.map((s, i) => Object.assign({ n: i + 1, day: s.cut.slice(0, 10), m: s.cut.slice(0, 7) }, s, CH[s.k]))

  // chart geometry: one x per month, in viewBox units
  const W = 976, H = 200, TOP = 44, BOT = 22, ymax = Math.max(...total)
  const x = (m, day) => { const i = months.indexOf(m); return (i + (day ? (+day - 1) / 31 : 0.5)) / months.length * W }
  const y = (v) => H - BOT - v / ymax * (H - TOP - BOT)
  const pts = total.map((v, i) => [(i + 0.5) / months.length * W, y(v)])
  const area = 'M0 ' + (H - BOT) + ' ' + pts.map((p) => 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ') + ' L' + W + ' ' + (H - BOT) + 'Z'
  const line = 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L')
  const years = [...new Set(months.map((m) => m.slice(0, 4)))]
  const turnX = (t) => x(t.m, t.d && t.d.slice(8))
  const svg = '<svg class="tsn-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">'
    + years.map((yr) => '<line class="yr" x1="' + x(yr + '-01', '1') + '" x2="' + x(yr + '-01', '1') + '" y1="' + TOP + '" y2="' + (H - BOT) + '"/>').join('')
    + '<path class="ar" d="' + area + '"/><path class="ln" d="' + line + '"/>'
    + TURNS.filter((t) => t.k === 'Pivot').map((t) => '<line class="pv" x1="' + turnX(t) + '" x2="' + turnX(t) + '" y1="' + (TOP - 8) + '" y2="' + (H - BOT) + '"/>').join('')
    + SLICES.map((s) => { const cx = x(s.m, s.day.slice(8)); return '<line class="ct" data-k="' + s.k + '" x1="' + cx + '" x2="' + cx + '" y1="' + TOP + '" y2="' + (H - BOT) + '"/>' }).join('')
    + '</svg>'
  const pct = (v) => (v / W * 100).toFixed(2) + '%'
  const overlay =
    TURNS.filter((t) => t.k === 'Pivot').map((t) => '<span class="tsn-pl" style="left:' + pct(turnX(t)) + '">' + t.h.replace(/\.$/, '') + '</span>').join('')
    + SLICES.map((s) => '<a class="tsn-cut" href="#ts-' + s.k + '" data-k="' + s.k + '" style="left:' + pct(x(s.m, s.day.slice(8))) + '" aria-label="Slice ' + s.n + ', ' + dLabel(s.day) + '">S' + s.n + '</a>').join('')
    + years.map((yr) => '<span class="tsn-yr" style="left:' + pct(x(yr + '-01', '1')) + '">' + yr + '</span>').join('')

  const turn = (t) => '<div class="tsn-turn' + (t.k === 'Pivot' ? ' pv' : '') + '">'
    + '<span class="small dim">' + t.k + ' · ' + (t.d ? dLabel(t.d) : mLabel(t.m)) + '</span>'
    + '<div><p class="tsn-th">' + t.h + '</p><p>' + t.p + '</p>' + (t.why ? '<p class="tsn-why' + (t.why[0] === '[' ? ' draft' : '') + '">' + (t.why[0] === '[' ? '' : '<span class="dim">Why: </span>') + t.why + '</p>' : '') + '</div></div>'
  const chapter = (s) => '<article class="tsn-ch" id="ts-' + s.k + '" data-k="' + s.k + '">'
    + '<div class="tsn-side"><span class="tsn-n">S' + s.n + '</span><span class="small dim">Cut ' + dLabel(s.day) + '</span>'
    + '<dl class="small"><div><dt class="dim">Records to date</dt><dd>' + fmt(s.records) + '</dd></div><div><dt class="dim">People at the cut</dt><dd>' + s.personas.length + '</dd></div></dl></div>'
    + '<div class="tsn-body"><span class="small dim">' + s.era + '</span><h3 class="h3">' + s.h + '</h3><p>' + s.p + '</p>'
    + '<p class="tsn-wk small"><span class="dim">The week of the cut</span>' + s.wk + '</p></div></article>'

  el.innerHTML = '<figure class="tsn-arc"><div class="tsn-plot">' + svg + overlay + '</div>'
    + '<figcaption class="small dim">Records per month, ' + mLabel(months[0]) + ' to ' + dLabel(D.meta.current_date.slice(0, 10)) + '. S1–S5 mark the five moments the universe is cut at.</figcaption></figure>'
    + '<p class="small draft tsn-note">[Story copy drafted from the records; data/legal review pending]</p>'
    + '<div class="tsn-chs">' + SLICES.map((s) => chapter(s) + TURNS.filter((t) => t.after === s.k).map(turn).join('')).join('') + '</div>'
    + '<details class="tsn-more"><summary class="btn">Every month, app and person</summary><div class="viz tlv" id="timesliceFull"></div></details>'

  // a chapter on screen (or hovered) lights its cut on the chart
  const light = (k) => el.querySelectorAll('[data-k]').forEach((n) => { if (!n.matches('.tsn-ch')) n.classList.toggle('on', n.dataset.k === k) })
  const chs = [...el.querySelectorAll('.tsn-ch')]
  chs.forEach((c) => c.addEventListener('pointerenter', () => light(c.dataset.k)))
  // the chapter crossing the middle of the screen is the one being read
  let raf = 0
  const follow = () => { raf = 0; const mid = innerHeight / 2; let k = chs[0].dataset.k
    chs.forEach((c) => { if (c.getBoundingClientRect().top < mid) k = c.dataset.k }); light(k) }
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(follow) }, { passive: true })
  follow()

  // the full landing timeline, hover-only: no onPerson, onConversation or hasConversation, so no panel opens
  const more = el.querySelector('.tsn-more')
  more.addEventListener('toggle', () => {
    if (!more.open || more.dataset.done || !window.PY9C || !PY9C.timeline) return
    more.dataset.done = '1'
    const host = el.querySelector('#timesliceFull'), tint = (t) => PY9C.hexMix(CREAM, SLATE, t)
    const theme = { ink: SLATE, ink80: tint(0.9), inkSoft: tint(0.72), grey60: tint(0.5), grey80: tint(0.3), line: tint(0.14), ground: CREAM, paper: CREAM, data: SLATE, palette: SLATE }
    PY9C.timeline.render(host, D, { slice: 's5', theme })
    const quiet = () => host.querySelectorAll('.prow[data-id]').forEach((r) => { r.tabIndex = -1; r.removeAttribute('aria-label') })
    quiet()
    new MutationObserver(quiet).observe(host.querySelector('#plist'), { childList: true })
  })
})()
