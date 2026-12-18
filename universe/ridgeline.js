/*
 * ridgeline.js · an isometric ridgeline terrain on a <canvas>, on the page's white ground by default.
 * One ribbon per row runs along the time axis and recedes back in isometric depth; its height is the row's
 * monthly value (linear on the global max), drawn as an extruded silhouette: flat lit top, flat darker front wall.
 * The profile is straight segments between monthly points (no smoothing), so month-to-month changes read sharp.
 * Rows paint back to front, so rows[0] is the farthest ribbon and the last row is the nearest.
 *
 *   const chart = drawRidgeline(canvas, {
 *     rows:   [{ name: 'Analyst #17', values: [0, 12, 40, …], highlight: true }, …],   // one value per month
 *     months: ['2015-01', '2015-02', …],                                                // 'YYYY-MM' or any label
 *     unit: 'records',               // tooltip noun
 *     tooltip: el,                   // optional element to fill and place (class "on" toggled); one is made if omitted
 *     tip: (row, i, value) => html,  // optional tooltip markup
 *     pin: { row: 'Analyst #17', month: 'peak' },  // tooltip shown when nobody hovers (row: name|index, month: index|'peak')
 *     font, fontSize, tracking       // label face; labels are Inter 12 px, sentence case, by default
 *     light, hot, label              // light: grey ribbons on a white band; hot tints the hovered ribbon; label colours row and tick text
 *     solid: false,                  // draw each row as one flat curtain (fill plus ridge stroke) instead of an extruded band
 *     animate: true,                 // ribbons rise back to front; off under prefers-reduced-motion
 *     dim: 0.22, fade: 180,          // hover focus: other ribbons drop to `dim` of their alpha, eased over `fade` ms
 *     focusPin: false,               // also dim the others while the pin shows (nobody hovering)
 *     crosshair: true,               // dotted crosshair on the iso floor at the hovered (row, month)
 *   })
 *   chart.play(onDone) · chart.stop() · chart.pin(on) · chart.redraw() · chart.setRows(rows) · chart.hovering() · chart.destroy()
 *
 * Size the canvas with CSS (width plus height or aspect-ratio); it redraws from clientWidth/clientHeight on resize.
 * The canvas is transparent: put it on the band colour, since ribbon fills are pre-composited over `band`.
 */
;(function (root) {
  const C = Math.cos(Math.PI / 6), S = 0.5
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const hex = (h) => { h = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) }
  const rgb = (a) => 'rgb(' + a.map(Math.round).join(',') + ')'
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
  const lerp = (a, b, t) => a + (b - a) * t
  const clamp = (v) => Math.max(0, Math.min(1, v))
  const ease = (t) => 1 - Math.pow(1 - t, 3)
  const ym = (m) => /^\d{4}-\d{2}/.test(String(m)) ? [+String(m).slice(0, 4), +String(m).slice(5, 7)] : null

  function drawRidgeline(canvas, opts) {
    const o = Object.assign({
      band: '#FFFFFF', highlight: '#E27553', ink: '#000000',
      depth: 0.62, height: 5.5, thickness: 0.34, labelEvery: 4,
      font: '"Inter", system-ui, sans-serif', fontSize: 12, tracking: '0px',
      unit: 'records', animate: true, duration: 1700,
      dim: 0.22, fade: 180, focusPin: false, crosshair: true,
      monthLabel: (m) => { const d = ym(m); return d ? MON[d[1] - 1] + ' ' + d[0] : String(m) },
      tick: (m, i) => { const d = ym(m); return d ? (d[1] === 1 ? String(d[0]) : null) : (i % 12 ? null : String(m)) },
      tooltip: null, tip: null, pin: null, onHover: null, light: false, solid: false, hot: '#575757', label: null,
    }, opts)
    const BAND = hex(o.band), INK = hex(o.ink), HI = hex(o.highlight)
    const over = (a) => rgb(mix(BAND, INK, a))
    const inkA = (a) => 'rgba(' + INK.join(',') + ',' + a + ')'
    // Light mode (`light`): grey ribbons on white; HOT tints the hovered ribbon, LAB colours the labels.
    const K = [0, 0, 0], G95 = [242, 242, 242], G80 = [199, 199, 199], G60 = [146, 146, 146]
    const HOT = hex(o.hot), LAB = hex(o.label || o.ink), labA = (a) => rgb(mix(BAND, LAB, a))
    const g = canvas.getContext('2d')
    const reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches
    let rows, months, M, N, peak, prof, busy
    let W = 0, H = 0, u = 1, ox = 0, oy = 0, geo = null
    let grow = 1, raf = 0, animating = false, hover = null, pinOn = false
    let lit = [], hot = [], fraf = 0

    let tipEl = o.tooltip, ownTip = false
    if (!tipEl) {
      ownTip = true; tipEl = document.createElement('div')
      tipEl.style.cssText = 'position:absolute;pointer-events:none;background:#fff;color:#000;box-shadow:0 0 0 1px #C7C7C7;border-radius:6px;padding:10px 12px;font:13px/18px ' + o.font + ';white-space:nowrap;opacity:0;transition:opacity .2s'
      const host = canvas.parentElement
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative'
      host.appendChild(tipEl)
    }
    const tipHTML = o.tip || ((r, i, v) => '<b>' + r.name + '</b> &middot; ' + o.monthLabel(months[i], i) + '<br>' + v.toLocaleString() + ' ' + o.unit)

    function setRows(next) {
      rows = next; N = rows.length; M = rows.reduce((a, r) => Math.max(a, r.values.length), 0)
      months = o.months || Array.from({ length: M }, (_, i) => String(i + 1))
      peak = Math.max(1, ...rows.map((r) => Math.max(0, ...r.values)))
      prof = rows.map((r) => Array.from({ length: M }, (_, i) => Math.max(0, r.values[i] || 0) / peak))
      const tot = rows.map((r) => r.values.reduce((a, b) => a + (b || 0), 0)), tmax = Math.max(1, ...tot)
      busy = tot.map((t) => Math.sqrt(t / tmax))
      hover = null; cancelAnimationFrame(fraf)
      lit = rows.map(() => 1); hot = rows.map(() => 0); settle(true)
      redraw()
    }

    const LX = 100
    function layout() {
      const LY = LX * o.depth, sp = LY / N, th = sp * o.thickness, ZM = sp * o.height, pad = sp * 0.9
      const xAt = (i) => (M > 1 ? (i * LX) / (M - 1) : 0)
      g.font = o.fontSize + 'px ' + o.font; g.letterSpacing = o.tracking
      const ticks = []; months.forEach((m, i) => { const t = o.tick(m, i); if (t != null) ticks.push([i, String(t)]) })
      const named = rows.map((r, i) => (r.highlight || (N - 1 - i) % o.labelEvery === 0 ? i : -1)).filter((i) => i >= 0)
      const v = (x, y, z) => [(x - y) * C, (x + y) * S - z]
      const pts = []
      ;[[-pad, -pad], [LX + pad, -pad], [LX + pad, LY + pad], [-pad, LY + pad]].forEach(([x, y]) => pts.push([v(x, y, 0), [0, 0]]))
      pts.push([v(0, 0, ZM), [0, 0]], [v(LX, 0, ZM), [0, 0]], [v(LX * 0.5, 0, ZM), [0, 0]])
      const fs = o.fontSize
      named.forEach((i) => { const w = g.measureText(rows[i].name).width; pts.push([v(-pad - sp * 0.6, i * sp + sp / 2, 0), [-w * C - 2, -w * S - fs]]) })
      ticks.forEach(([i, t]) => { const w = g.measureText(t).width; pts.push([v(xAt(i), LY + pad + sp * 0.9, 0), [-w * C - 2, w * S + fs]]) })
      // leave room for the hover month label ("JUL 2025") at either end of the front edge
      const mw = Math.max(...[0, M - 1].map((i) => g.measureText(String(o.monthLabel(months[i], i))).width))
      ;[0, LX].forEach((x) => pts.push([v(x, LY + pad + sp * 0.9, 0), [-mw * C - 2, mw * S + fs]]))
      const span = (k, uu) => { let a = Infinity, b = -Infinity; for (const [p, d] of pts) { const s = p[k] * uu + d[k]; a = Math.min(a, s); b = Math.max(b, s) } return [a, b] }
      let lo = 0.01, hi = 200
      for (let it = 0; it < 40; it++) {
        const m = (lo + hi) / 2, [x0, x1] = span(0, m), [y0, y1] = span(1, m)
        if (x1 - x0 <= W - 4 && y1 - y0 <= H - 4) lo = m; else hi = m
      }
      u = lo
      const [x0, x1] = span(0, u), [y0, y1] = span(1, u)
      ox = (W - (x1 - x0)) / 2 - x0; oy = (H - (y1 - y0)) / 2 - y0
      geo = { LY, sp, th, ZM, pad, xAt, ticks, named }
    }
    const P = (x, y, z) => [ox + (x - y) * C * u, oy + (x + y) * S * u - z * u]

    function zAt(r, x) {
      const p = prof[r], f = (clamp(x / LX) * (p.length - 1)), i = Math.floor(f), t = f - i
      return (p[i] * (1 - t) + (p[Math.min(p.length - 1, i + 1)] || 0) * t)
    }
    const rowGrow = (r) => (animating ? ease(clamp((grow - (r / N) * 0.45) / 0.55)) : grow)

    // Focus: the hovered row (or the pin, with focusPin) stays lit; every other row eases down to o.dim.
    function focusRow() {
      if (hover) return hover.r
      const t = o.focusPin && pinOn ? pinTarget() : null
      return t ? t.r : -1
    }
    function settle(snap) {
      const f = focusRow()
      if (snap || reduce) { for (let r = 0; r < N; r++) { lit[r] = f < 0 || f === r ? 1 : o.dim; hot[r] = hover && f === r ? 1 : 0 } return }
      cancelAnimationFrame(fraf)
      let last = performance.now()
      const step = (now) => {
        const s = Math.min(1, (now - last) / Math.max(1, o.fade)); last = now
        let moving = false
        const to = (v, t, d) => { if (v === t) return v; moving = true; return v < t ? Math.min(t, v + d) : Math.max(t, v - d) }
        for (let r = 0; r < N; r++) {
          lit[r] = to(lit[r], f < 0 || f === r ? 1 : o.dim, s * (1 - o.dim))
          hot[r] = to(hot[r], hover && f === r ? 1 : 0, s)
        }
        redraw()
        if (moving) fraf = requestAnimationFrame(step)
      }
      fraf = requestAnimationFrame(step)
    }

    function redraw() {
      W = canvas.clientWidth; H = canvas.clientHeight
      if (!W || !H || !N) return
      const dpr = root.devicePixelRatio || 1
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr) }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H)
      layout()
      const { LY, sp, th, ZM, pad, xAt, ticks, named } = geo
      const line = (a, b, s, w) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.strokeStyle = s; g.lineWidth = w || 1; g.stroke() }
      const dotted = (a, b, s, w) => { g.save(); g.setLineDash([2, 4]); line(a, b, s, w || 1); g.restore() }
      const poly = (ps, fill) => { g.beginPath(); ps.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fillStyle = fill; g.fill() }
      const hm = hover ? hover.i : -1

      poly([P(-pad, -pad, 0), P(LX + pad, -pad, 0), P(LX + pad, LY + pad, 0), P(-pad, LY + pad, 0)], over(0.035))
      ticks.forEach(([i]) => line(P(xAt(i), -pad, 0), P(xAt(i), LY + pad, 0), inkA(0.09)))
      for (let r = 0; r <= N; r += o.labelEvery) line(P(-pad, LY - r * sp, 0), P(LX + pad, LY - r * sp, 0), inkA(0.06))
      g.beginPath(); [P(-pad, -pad, 0), P(LX + pad, -pad, 0), P(LX + pad, LY + pad, 0), P(-pad, LY + pad, 0)].forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])))
      g.closePath(); g.strokeStyle = inkA(o.light ? 0.1 : 0.2); g.lineWidth = 1; g.stroke()

      const text = (at, ang, t, color, align) => { g.save(); g.translate(at[0], at[1]); g.rotate(ang); g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(t, 0, 0); g.restore() }
      g.font = o.fontSize + 'px ' + o.font; g.letterSpacing = o.tracking
      ticks.forEach(([i, t]) => {
        line(P(xAt(i), LY + pad, 0), P(xAt(i), LY + pad + sp * 0.5, 0), inkA(0.4))
        // the hover month label takes the front edge near its month
        if (hm < 0 || Math.abs(i - hm) > 5) text(P(xAt(i), LY + pad + sp * 0.9, 0), -Math.PI / 6, t, o.light ? labA(hm < 0 ? 1 : 0.6) : inkA(hm < 0 ? 0.64 : 0.4), 'right')
      })

      const pinned = pinOn && !hover ? pinTarget() : null
      for (let r = 0; r < N; r++) {
        const p = prof[r], k = rowGrow(r), yb = r * sp + (sp - th) / 2, yf = yb + th, n = p.length
        const d = lit[r], h = hot[r], isHi = rows[r].highlight
        let top, wall, cap, edge
        const dm = (c) => rgb(mix(BAND, c, d))
        if (o.light && isHi) {
          top = dm(HI); wall = dm(mix(HI, BAND, 0.4)); cap = dm(mix(HI, BAND, 0.2)); edge = dm(mix(HI, K, 0.25))
        } else if (o.light) {
          // greys deepen from the back row (r = 0) to the front
          const t = N > 1 ? r / (N - 1) : 1, T = mix(G95, G80, 0.15 + 0.85 * t), W = mix(T, G60, 0.45), E = mix(G80, G60, t)
          top = dm(mix(T, HOT, 0.75 * h)); wall = dm(mix(W, HOT, 0.85 * h)); cap = dm(mix(W, HOT, 0.8 * h)); edge = dm(mix(E, HOT, h))
        } else if (isHi) {
          top = dm(HI); wall = dm(mix(HI, BAND, 0.5)); cap = dm(mix(HI, BAND, 0.28)); edge = dm(mix(HI, INK, 0.25 + 0.35 * h))
        } else {
          const b = busy[r]
          top = over(lerp(0.3 + 0.6 * b, 1, h) * d); wall = over(lerp(0.08 + 0.2 * b, 0.28, h) * d)
          cap = over(lerp(0.16 + 0.34 * b, 0.62, h) * d); edge = over(lerp(0.42 + 0.58 * b, 1, h) * d)
        }
        let j0 = 0, j1 = n - 1
        while (j0 < n && !p[j0]) j0++
        while (j1 > j0 && !p[j1]) j1--
        if (j0 >= n) continue
        j0 = Math.max(0, j0 - 1); j1 = Math.min(n - 1, j1 + 1)
        const front = [], back = []
        for (let j = j0; j <= j1; j++) { const x = xAt(j), z = p[j] * ZM * k; front.push(P(x, yf, z)); back.push(P(x, yb, z)) }
        const base = [P(xAt(j1), yf, 0), P(xAt(j0), yf, 0)]
        if (o.solid) {
          // one flat curtain per row, floor to ridge, so each row reads as a single silhouette
          poly(front.concat(base), top)
        } else {
          poly(front.concat(back.slice().reverse()), top)
          poly(front.concat(base), wall)
          const zl = p[j1] * ZM * k, xl = xAt(j1)
          if (zl > 0) poly([P(xl, yf, 0), P(xl, yb, 0), P(xl, yb, zl), P(xl, yf, zl)], cap)
        }
        g.beginPath(); front.forEach((q, j) => (j ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])))
        g.strokeStyle = edge; g.lineWidth = h > 0.5 || isHi ? 1.5 : 1; g.lineJoin = 'miter'; g.miterLimit = 3; g.stroke()
      }

      // Crosshair on the floor plane (z = 0), drawn over the terrain so it stays readable through nearer ribbons.
      const mark = hover || pinned
      if (mark) {
        // the floor lines run in the gap just in front of the row, so its own wall never covers them
        const r = mark.r, x = xAt(mark.i), yf = r * sp + (sp + th) / 2, yl = yf + (sp - th) / 4, z = zAt(r, x) * ZM * rowGrow(r)
        const foot = P(x, yl, 0), base = P(x, yf, 0), at = P(x, yf, z)
        if (hover && o.crosshair) {
          dotted(P(-pad - sp * 0.35, yl, 0), foot, inkA(0.5))
          dotted(foot, P(x, LY + pad + sp * 0.5, 0), inkA(0.5))
          line(foot, base, inkA(0.5))
          line(P(x, LY + pad, 0), P(x, LY + pad + sp * 0.5, 0), inkA(0.9))
          text(P(x, LY + pad + sp * 0.9, 0), -Math.PI / 6, String(o.monthLabel(months[mark.i], mark.i)), inkA(1), 'right')
          g.beginPath(); g.arc(foot[0], foot[1], 2, 0, Math.PI * 2); g.fillStyle = inkA(0.8); g.fill()
        }
        if (z > 0) dotted(base, at, inkA(1), 1.5)
        g.beginPath(); g.arc(at[0], at[1], 3.5, 0, Math.PI * 2); g.fillStyle = inkA(1); g.fill(); g.lineWidth = 2; g.strokeStyle = rgb(BAND); g.stroke()
        mark.at = at
      }

      named.forEach((i) => {
        if (hover && hover.r === i) return
        const hi = rows[i].highlight
        text(P(-pad - sp * 0.6, i * sp + sp / 2, 0), Math.PI / 6, rows[i].name, o.light ? (hi || hot[i] > 0.5 ? inkA(lit[i]) : labA(lit[i])) : inkA((hi ? 1 : lerp(0.64, 1, hot[i])) * lit[i]), 'right')
      })
      if (hover) {
        // neighbours stay at their dim; a band-coloured knockout keeps the hovered label clean if it overlaps one
        const at = P(-pad - sp * 0.6, hover.r * sp + sp / 2, 0), t = rows[hover.r].name, w = g.measureText(t).width, fs = o.fontSize
        g.save(); g.translate(at[0], at[1]); g.rotate(Math.PI / 6); g.fillStyle = rgb(BAND); g.fillRect(-w - 4, -fs / 2 - 2, w + 8, fs + 4); g.restore()
        text(at, Math.PI / 6, t, inkA(1), 'right')
      }
      placeTip(mark)
    }

    function pinTarget() {
      if (!o.pin) return null
      const r = typeof o.pin.row === 'number' ? o.pin.row : rows.findIndex((x) => x.name === o.pin.row)
      if (r < 0 || !rows[r]) return null
      const vals = rows[r].values
      const i = o.pin.month === 'peak' || o.pin.month == null ? vals.indexOf(Math.max(...vals)) : o.pin.month
      return { r, i }
    }

    function placeTip(t) {
      if (!t || !t.at) { tipEl.classList.remove('on'); if (ownTip) tipEl.style.opacity = 0; return }
      tipEl.innerHTML = tipHTML(rows[t.r], t.i, rows[t.r].values[t.i] || 0)
      const cw = canvas.offsetWidth, tw = tipEl.offsetWidth, tht = tipEl.offsetHeight
      // Prefer right of the point; when clamped back over it, lift the tip clear so the marked ridge stays visible.
      let x = Math.min(t.at[0] + 14, cw - tw - 4), y = t.at[1] - tht - (x < t.at[0] + 14 ? 30 : 10)
      tipEl.style.left = canvas.offsetLeft + Math.max(4, x) + 'px'
      tipEl.style.top = canvas.offsetTop + Math.max(4, y) + 'px'
      tipEl.classList.add('on'); if (ownTip) tipEl.style.opacity = 1
    }

    // Hit test front to back on the silhouettes; failing that, snap the pointer's floor position to the nearest row and month.
    function pick(sx, sy) {
      if (!geo) return null
      const { LY, sp, th, ZM, pad } = geo
      const snap = (x) => Math.max(0, Math.min(M - 1, Math.round((x / LX) * (M - 1))))
      for (let r = N - 1; r >= 0; r--) {
        const yb = r * sp + (sp - th) / 2, k = rowGrow(r)
        for (let s = 0; s <= 4; s++) {
          const yy = yb + (th * s) / 4, x = (sx - ox) / (C * u) + yy
          if (x < 0 || x > LX) continue
          const floor = oy + (x + yy) * S * u, topY = floor - zAt(r, x) * ZM * k * u
          if (sy >= topY - 2 && sy <= floor + 1) return { r, i: snap(x) }
        }
      }
      const a = (sx - ox) / (C * u), b = (sy - oy) / (S * u), x = (a + b) / 2, y = (b - a) / 2
      if (x < -pad || x > LX + pad || y < -pad || y > LY + pad) return null
      return { r: Math.max(0, Math.min(N - 1, Math.floor(y / sp))), i: snap(x) }
    }
    const onMove = (e) => {
      const b = canvas.getBoundingClientRect(), h = pick(e.clientX - b.left, e.clientY - b.top)
      if ((h && hover && h.r === hover.r && h.i === hover.i) || (!h && !hover)) return
      const rowChanged = !h || !hover || h.r !== hover.r
      hover = h; canvas.style.cursor = h ? 'crosshair' : ''
      if (rowChanged) settle(); else redraw()
      o.onHover && o.onHover(h && { row: rows[h.r], month: months[h.i], value: rows[h.r].values[h.i] || 0 })
    }
    const onLeave = () => { if (hover) { hover = null; canvas.style.cursor = ''; settle(); o.onHover && o.onHover(null) } }
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerleave', onLeave)

    function play(done) {
      cancelAnimationFrame(raf)
      if (reduce) { animating = false; grow = 1; redraw(); done && done(); return }
      animating = true; grow = 0; pinOn = false; settle(); redraw()
      const t0 = performance.now()
      const step = (now) => {
        grow = clamp((now - t0) / o.duration); redraw()
        if (grow < 1) raf = requestAnimationFrame(step)
        else { animating = false; redraw(); done && done() }
      }
      raf = requestAnimationFrame(step)
    }
    function stop() { cancelAnimationFrame(raf); animating = false; grow = 1; redraw() }

    const ro = new ResizeObserver(() => redraw()); ro.observe(canvas)
    if (document.fonts) document.fonts.ready.then(() => redraw())
    setRows(o.rows || [])
    if (o.animate && !reduce) play(() => { pinOn = !!o.pin; settle() })
    else { pinOn = !!o.pin; settle(true); redraw() }

    return {
      redraw, setRows, play, stop,
      pin(on) { pinOn = !!on; settle(); redraw() },
      hovering: () => !!hover,
      destroy() {
        cancelAnimationFrame(raf); cancelAnimationFrame(fraf); ro.disconnect()
        canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerleave', onLeave)
        if (ownTip) tipEl.remove()
      },
    }
  }

  root.drawRidgeline = drawRidgeline
  if (typeof module === 'object' && module.exports) module.exports = { drawRidgeline }
})(typeof window !== 'undefined' ? window : globalThis)

