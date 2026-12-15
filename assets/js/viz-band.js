/* VIZ band: the universe band (Figma's "image breaker") as a live ridgeline of records per person per month, one ribbon
   per person with records, back row joined first. Drawn once, when the band scrolls into view, with assets/py9/ridgeline.js.
   The slot's still image and label stay in the markup as the fallback: shown if this script or the data fails, and in print. */
;(function () {
  const band = document.querySelector('.band')
  const D = window.PY9, C = window.PY9C
  if (!band || !D || !C || typeof drawRidgeline !== 'function') return

  const { fmt, kfmt, mLabel, esc, NOW_M } = C
  const GROUND = '#1F272E', CREAM = '#F7F4EB'
  const months = D.months
  const people = D.personas.filter((p) => p.monthly && p.total).sort((a, b) => a.first.localeCompare(b.first))
  // Height is √ records, as the landing's apps mode: linear lets the founders' peak flatten everyone else.
  const rows = people.map((p) => ({ name: '', label: p.name, values: p.monthly.map(Math.sqrt), raw: p.monthly, p }))

  band.classList.add('live')
  band.setAttribute('aria-label', 'Explore the universe: records per person per month, ' + people.length + ' people, ' +
    mLabel(months[0]) + ' to ' + mLabel(months[months.length - 1]) + '. Opens the universe viewer.')
  band.insertAdjacentHTML('beforeend',
    '<span class="band-live viz" aria-hidden="true">' +
      '<canvas class="band-cv"></canvas><span class="band-tip"></span>' +
      '<span class="band-cap"><span>Records per person per month · ' + people.length + ' people · ' +
        mLabel(months[0]) + ' – ' + mLabel(months[months.length - 1]) + '</span>' +
        '<span>Each ridge is one person, back row joined first. Height: √ records.</span></span>' +
      '<span class="band-go">Explore the universe <span aria-hidden="true">→</span></span>' +
    '</span>')
  const cv = band.querySelector('.band-cv'), tip = band.querySelector('.band-tip')

  function tipFor(row, i) {
    const p = row.p, raw = row.raw[i] || 0, partial = months[i] === NOW_M ? ' (to 14 Jul)' : ''
    return '<span class="h">' + esc(row.label) + '</span><span class="m">' + esc(p.role) + '</span>' +
      '<span class="r"><span>' + mLabel(months[i]) + partial + '</span><span>' + fmt(raw) + ' records</span></span>' +
      '<span class="r all"><span>All months</span><span>' + kfmt(p.total) + '</span></span>'
  }

  let chart = null, narrow = null
  function draw() {
    const n = innerWidth < 640
    if (chart && n === narrow) return
    narrow = n
    if (chart) chart.destroy()
    chart = drawRidgeline(cv, Object.assign({
      rows, months, band: GROUND, ink: CREAM, highlight: CREAM, tooltip: tip, tip: tipFor,
      font: getComputedStyle(band).getPropertyValue('--body') || 'Geist, sans-serif',
      labelEvery: 99, dim: 0.35, animate: !chart,
    }, n
      ? { fontSize: 10, depth: 0.55, height: 16, thickness: 0.45, tick: (m) => (m.endsWith('-01') && +m.slice(0, 4) % 2 ? String(m.slice(0, 4)) : null) }
      : { fontSize: 12, depth: 0.62, height: 16, thickness: 0.45 }))
  }

  // Drawn once on first sight (the ribbons rise, unless reduced motion); later only a crossing of 640 px rebuilds it.
  const io = new IntersectionObserver((es) => {
    if (!es[0].isIntersecting) return
    io.disconnect(); draw()
    addEventListener('resize', draw)
  }, { threshold: 0.2 })
  io.observe(band)

  /* The top bar's ink (site.js section 5) only knows the hero, the video panel and slate panels; the band is dark too.
     Registered after site.js's own listener, so this runs last and wins. */
  addEventListener('DOMContentLoaded', () => {
    const bar = document.querySelector('.top')
    if (!bar) return
    const ink = () => {
      const r = band.getBoundingClientRect(), y = bar.offsetHeight / 2
      if (r.top <= y && r.bottom > y) bar.classList.add('on-dark')
    }
    addEventListener('scroll', ink, { passive: true })
    addEventListener('resize', ink)
    ink()
  })
})()
