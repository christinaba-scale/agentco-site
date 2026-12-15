/* site.js: behaviour for the benchmark page. No libraries.
   1. Leaderboard, rendered from window.LEADERBOARD (assets/data/leaderboard.js)
   2. Reveal on scroll (class="reveal")
   3. Videos pause for people who ask for reduced motion
   4. Pinned video panel: the video grows to fill the screen while the second sentence lights up letter by letter, both tied to scroll.
      The behaviour comes from the HTML prototype (which used GSAP ScrollTrigger); the layout and colours come from Figma.
   5. Top bar ink: white over the dark sections (hero, video panel, slate panels), slate over the light ones.
   6. Hero load-in video: plays once, then holds its last frame; the title, lines and top bar fade in as it brightens to the photo.
      The photo (and the text, at once) shows instead with reduced motion or if the video can't play.
   7. Security Cam: sizes its iframe to the height the Cam reports.
   8. Interaction space: fills the universe numbers from universe/data.js, and pins the Cam's zoom in, step back on wide screens. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* 1. Leaderboard */
  const LB = window.LEADERBOARD || { metrics: [], rows: [] };
  const lb = document.getElementById('lb');
  const tabs = document.getElementById('lbTabs');
  const note = document.getElementById('lbNote');

  function drawBoard(metric) {
    const rows = LB.rows
      .filter(r => r.scores && r.scores[metric])
      .sort((a, b) => b.scores[metric][0] - a.scores[metric][0]);
    const hasCI = rows.some(r => r.scores[metric].length === 3);
    lb.innerHTML =
      `<div class="lb-hd"><span>#</span><span>Model</span><span>${esc(metric)}${hasCI && LB.interval ? ` · ${esc(LB.interval)}` : ''}</span><span>Score</span></div>` +
      rows.map((r, i) => {
        const [s, lo = s, hi = s] = r.scores[metric];
        return `<div class="lb-row">
          <span class="lb-rank">${String(i + 1).padStart(2, '0')}</span>
          <span class="lb-model"><span>${esc(r.model)}</span>${r.effort ? `<small>${esc(r.effort)}</small>` : ''}</span>
          <span class="lb-bar" style="--w:${s}%;--lo:${lo}%;--hi:${hi}%" aria-hidden="true"><i></i>${hasCI ? '<em></em>' : ''}</span>
          <span class="lb-v">${Number(s).toFixed(1)}%</span>
        </div>`;
      }).join('');
    note.textContent = [
      `${rows.length} models`,
      LB.updated && `Updated ${LB.updated}`,
      hasCI && LB.interval && `Thin line: ${LB.interval}`
    ].filter(Boolean).join(' · ');
  }

  if (lb) {
    if (!LB.rows || !LB.rows.length) {
      lb.innerHTML = `<div class="lb-empty"><b>Results publish at launch.</b><p>Scores for each model appear here once they are final.</p></div>`;
    } else {
      const metrics = LB.metrics && LB.metrics.length ? LB.metrics : Object.keys(LB.rows[0].scores);
      if (metrics.length > 1) {
        tabs.hidden = false;
        tabs.innerHTML = metrics.map((m, i) => `<button class="chip" type="button" data-m="${esc(m)}" aria-pressed="${i === 0}">${esc(m)}</button>`).join('');
        tabs.addEventListener('click', e => {
          const b = e.target.closest('button');
          if (!b || b.getAttribute('aria-pressed') === 'true') return;
          tabs.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
          drawBoard(b.dataset.m);
        });
      }
      drawBoard(metrics[0]);
    }
  }

  /* 2. Reveal on scroll */
  const reveals = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) {
    reveals.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(el => io.observe(el));
  }

  /* 3. Reduced motion: no autoplaying loops; the poster frame shows instead */
  if (reduce) {
    document.querySelectorAll('video[autoplay]').forEach(v => { v.removeAttribute('autoplay'); v.pause(); });
  }

  /* 4. Pinned video panel.
     The section is two and a half screens tall and its view sticks for the screen and a half of scroll in between.
     At p = 0 the screen is the Figma frame: video at rest, first sentence lit, second sentence grey.
     The first sentence never changes. Scroll progress p runs 0 to 1, and both animations start the moment the view pins:
       0.00 to 0.75  the video grows from its box to the full screen and its feathered edge closes (ease in-out)
       0.00 to 0.75  the second sentence lights up letter by letter (linear)
       0.00 to 0.15  the source line fades and drops away (ease out)
       0.75 to 1.00  hold
     The animation trails the scroll a little (TAU), like the prototype's scrub.
     Reduced motion: nothing is split or animated; the panel is one screen, at rest, with every letter lit. */
  const pin = document.getElementById('pin');
  if (pin) {
    if (reduce) {
      pin.classList.add('still');
    } else {
      const view = pin.querySelector('.pin-view');
      const slot = pin.querySelector('.pin-slot');
      const card = pin.querySelector('.pin-card');
      const src = pin.querySelector('.pin-src');
      const typed = pin.querySelector('.typed');
      const TAU = 0.25;  // seconds; how far the animation trails the scroll
      const END = 0.75;  // where the video is full screen and the second sentence fully lit

      // Split the second sentence into words (kept whole when lines wrap) and letters; the first stays plain text.
      // Screen readers get the whole headline from aria-label.
      const chars = [];
      typed.setAttribute('aria-label', typed.textContent.replace(/\s+/g, ' ').trim());
      typed.querySelectorAll('[data-light]').forEach(line => {
        const words = line.textContent.trim().split(/\s+/);
        line.textContent = '';
        words.forEach((word, i) => {
          const w = document.createElement('span');
          w.className = 'word';
          w.setAttribute('aria-hidden', 'true');
          [...word].forEach(ch => {
            const c = document.createElement('span');
            c.className = 'char';
            c.textContent = ch;
            w.append(c);
            chars.push(c);
          });
          line.append(w);
          if (i < words.length - 1) line.append(' ');
        });
      });

      const clamp = x => Math.min(1, Math.max(0, x));
      const inOut = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
      const out = x => 1 - (1 - x) * (1 - x);

      let box = null, lit = -1;
      const measure = () => {
        const v = view.getBoundingClientRect(), s = slot.getBoundingClientRect();
        box = { x: s.left - v.left, y: s.top - v.top, w: s.width, h: s.height, vw: v.width, vh: v.height };
      };

      const paint = p => {
        const t = clamp(p / END);  // the shared clock for the video and the second sentence
        const g = inOut(t);
        card.style.left = (-box.x * g).toFixed(2) + 'px';
        card.style.top = (-box.y * g).toFixed(2) + 'px';
        card.style.width = (box.w + (box.vw - box.w) * g).toFixed(2) + 'px';
        card.style.height = (box.h + (box.vh - box.h) * g).toFixed(2) + 'px';
        card.style.setProperty('--g', g.toFixed(3));  // closes the feathered edge (site.css)
        const away = out(clamp(p / .15));
        src.style.opacity = (1 - away).toFixed(3);
        src.style.transform = `translate3d(0, ${(20 * away).toFixed(2)}px, 0)`;
        const n = Math.floor(t * chars.length + 1e-6);
        if (n !== lit) {
          chars.forEach((c, i) => c.classList.toggle('on', i < n));
          lit = n;
        }
      };

      let target = 0, cur = 0, raf = 0, last = 0;
      const read = () => {
        const span = pin.offsetHeight - view.offsetHeight;
        target = span > 0 ? clamp(-pin.getBoundingClientRect().top / span) : 0;
      };
      const tick = now => {
        const dt = Math.max(.001, (now - last) / 1000);  // no upper limit: a long gap between frames just lands on the target
        last = now;
        cur += (target - cur) * (1 - Math.exp(-dt / TAU));
        if (Math.abs(target - cur) < .0004) cur = target;
        paint(cur);
        raf = cur === target ? 0 : requestAnimationFrame(tick);
      };
      const kick = () => {
        read();
        if (!raf && cur !== target) { last = performance.now(); raf = requestAnimationFrame(tick); }
      };
      const reset = () => { measure(); read(); paint(cur); kick(); };

      addEventListener('scroll', kick, { passive: true });
      addEventListener('resize', reset);
      addEventListener('load', reset);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(reset);
      measure();
      read();
      cur = target;  // start where the page already is, e.g. after a reload halfway down
      paint(cur);
    }
  }

  /* 5. Top bar ink. The bar's fade is only 35% white, so slate ink nearly vanishes over dark ground (Christina, 2026-12-14):
     it turns white (.on-dark, scale.css) while the bar's middle is over the hero, the video panel or a slate panel. */
  const bar = document.querySelector('.top');
  const darks = [...document.querySelectorAll('.hero, .pin, .panel:not(.cream):not(.welcome), .cz-win')];
  if (bar && darks.length) {
    const ink = () => {
      const y = bar.offsetHeight / 2;
      bar.classList.toggle('on-dark', darks.some(s => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y; }));
    };
    addEventListener('scroll', ink, { passive: true });
    addEventListener('resize', ink);
    addEventListener('cz-paint', ink);  // the Cam window (section 8) moves after the scroll has stopped
    ink();
  }

  /* 6. Hero load-in video. No loop, so it stops on its last frame. With reduced motion (section 3 has already paused it),
     a load error, or autoplay refused (some phones in low-power mode), it's hidden and the Figma photo shows.
     The title and lines (hidden by site.css until .text-in) appear when the video brightens to the photo, and the top bar with them
     (Christina, 2026-12-14). If the reader scrolls before then, or the page opens part-way down, the bar comes in at once. */
  const hero = document.querySelector('.hero');
  const intro = document.querySelector('.hero-intro');
  const showBar = () => { if (bar) bar.classList.add('text-in'); };
  const showText = () => { if (hero) hero.classList.add('text-in'); showBar(); };
  if (scrollY > 0) showBar();
  else addEventListener('scroll', showBar, { once: true, passive: true });
  if (!intro) showText();
  else {
    const TEXT_AT = 3.05;  // seconds into the video: it brightens from the dark atrium to the photo between 3.05 and 3.65 s. Re-time if the video changes.
    let late = 0;
    const still = () => { clearTimeout(late); intro.pause(); intro.classList.add('off'); showText(); };
    if (reduce) still();
    else {
      intro.addEventListener('error', still, true);  // a <source> error doesn't bubble, so listen in the capture phase
      const p = intro.play();
      if (p) p.catch(still);
      late = setTimeout(showText, 4000);  // if the video hasn't started within 4 s, show the text rather than an empty hero
      // Checked every frame, and on the video's own time updates in case frames are throttled.
      const check = () => {
        if (intro.currentTime > 0) clearTimeout(late);
        if (intro.currentTime >= TEXT_AT || intro.ended) { showText(); return true; }
      };
      const watch = () => { if (!check() && !intro.classList.contains('off')) requestAnimationFrame(watch); };
      requestAnimationFrame(watch);
      intro.addEventListener('timeupdate', check);
    }
  }
})();

/* 7. Security Cam. The iframe in #tests posts its content height; size it to fit, and drop the placeholder hatch. */
(() => {
  const cam = document.querySelector('.cam');
  const frame = cam && cam.querySelector('iframe');
  if (!frame) return;
  addEventListener('message', (e) => {
    const m = e.data;
    if (e.source !== frame.contentWindow || !m || m.type !== 'viz-height' || !m.h) return;
    frame.style.height = Math.ceil(m.h) + 'px';
    cam.classList.remove('empty');
  });
})();

/* 8. Interaction space (#tests).
   Numbers: records, people, apps and months come from universe/data.js (window.PY9), so they can't drift from the viewer.
   Pin, on screens 900 px and wider without reduced motion: the view sticks for 1.2 screens of scroll, and progress p runs 0 to 1:
     0.05 to 0.40  the Cam grows from the content column (dim) to the full screen (bright); the side line fades
     0.50 to 0.80  it steps back to a dim frame under the headline
     0.62 to 0.92  the six numbers rise in front of it, one after another
   Anywhere else the section just stacks: side line, the Cam at full width, the numbers, the points. */
(() => {
  const D = window.PY9 && window.PY9.meta;
  if (D) {
    const mon = d => new Date(d).toLocaleString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
    const a = new Date(D.date_span.first), b = new Date(D.current_date);
    const set = {
      records: D.total_records.toLocaleString('en-US'),
      people: D.total_personas,
      apps: D.total_services,
      months: (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth() + 1,
      span: mon(a) + ' to ' + mon(b),
    };
    document.querySelectorAll('#tests [data-uni]').forEach(el => { el.textContent = set[el.dataset.uni]; });
  }

  const cz = document.querySelector('.cz');
  if (!cz) return;
  const view = cz.querySelector('.cz-view'), slot = cz.querySelector('.cz-slot'), side = cz.querySelector('.cz-side');
  const win = cz.querySelector('.cz-win'), frame = win.querySelector('iframe'), stats = cz.querySelector('.cz-stats');
  const items = [...stats.children];
  const wide = matchMedia('(min-width: 900px)'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const TAU = .25, W = 1280;  // TAU: how far the motion trails the scroll, as on the video panel; W: the width the Cam lays out at
  const clamp = x => Math.min(1, Math.max(0, x));
  const inOut = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  const mix = (a, b, t) => a + (b - a) * t;
  const box = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t) });

  let on = false, A, B, C, target = 0, cur = 0, raf = 0, last = 0;
  const measure = () => {
    const v = view.getBoundingClientRect(), s = slot.getBoundingClientRect(), wrap = cz.querySelector('.cz-head').getBoundingClientRect();
    const y = s.top - v.top, h = v.height - y - 48;
    A = { x: s.left - v.left, y, w: s.width, h };
    B = { x: 0, y: 0, w: v.width, h: v.height };
    C = { x: wrap.left - v.left, y, w: wrap.width, h };
  };
  const paint = p => {
    const g1 = inOut(clamp((p - .05) / .35)), g2 = inOut(clamp((p - .5) / .3));
    const r = box(box(A, B, g1), C, g2);
    Object.assign(win.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px', opacity: mix(mix(.5, 1, g1), .1, g2).toFixed(3) });
    win.style.pointerEvents = g1 > .98 && g2 < .02 ? 'auto' : 'none';
    frame.style.transform = `scale(${(r.w / W).toFixed(4)})`;
    side.style.opacity = (1 - g1).toFixed(3);
    stats.style.left = C.x + 'px';
    stats.style.width = C.w + 'px';
    stats.style.top = (C.y + (C.h - stats.offsetHeight) / 2) + 'px';
    items.forEach((li, i) => {
      const t = inOut(clamp((p - .62 - i * .04) / .1));
      li.style.opacity = t.toFixed(3);
      li.style.transform = `translate3d(0, ${(16 * (1 - t)).toFixed(1)}px, 0)`;
    });
  };
  const read = () => {
    const span = cz.querySelector('.cz-pin').offsetHeight - view.offsetHeight;
    target = span > 0 ? clamp(-cz.querySelector('.cz-pin').getBoundingClientRect().top / span) : 0;
  };
  const tick = now => {
    const dt = Math.max(.001, (now - last) / 1000);
    last = now;
    cur += (target - cur) * (1 - Math.exp(-dt / TAU));
    if (Math.abs(target - cur) < .0004) cur = target;
    paint(cur);
    raf = cur === target ? 0 : requestAnimationFrame(tick);
    dispatchEvent(new Event('cz-paint'));
  };
  const kick = () => {
    if (!on) return;
    read();
    if (!raf && cur !== target) { last = performance.now(); raf = requestAnimationFrame(tick); }
  };
  const mode = () => {
    on = wide.matches && !still.matches;
    cz.classList.toggle('on', on);
    if (!on) {
      [win, side, stats, ...items].forEach(el => el.removeAttribute('style'));
      frame.style.transform = '';  // keep its height: section 7 set it
      return;
    }
    measure(); read(); cur = target; paint(cur);
    dispatchEvent(new Event('cz-paint'));
  };
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', mode);
  addEventListener('load', mode);
  wide.addEventListener('change', mode);
  still.addEventListener('change', mode);
  mode();
})();
