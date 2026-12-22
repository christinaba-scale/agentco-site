/* The top bar (assets/css/top-bar.css). CSS opens the menus on hover and focus; this adds Escape, closing after a choice,
   and the Menu button on narrow and touch screens. */
(() => {
  const bar = document.querySelector('#bar'), menu = bar && bar.querySelector('#menu'), btn = bar && bar.querySelector('.open')
  if (!menu || !btn) return
  // the site's name goes home; already there, it goes back to the top
  const name = bar.querySelector('.name')
  if (name) name.addEventListener('click', (e) => {
    if (window.location.pathname.replace(/\/$/, '') !== '/agentco' || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return
    e.preventDefault(); panel(false)
    if (window.location.hash) window.history.replaceState(null, '', window.location.pathname + window.location.search)
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  })
  const items = [...menu.querySelectorAll(':scope > ul > li')]
  const panel = (on) => { bar.classList.toggle('menu', on); btn.setAttribute('aria-expanded', String(on)); btn.textContent = on ? 'Close' : 'Menu' }
  btn.addEventListener('click', () => panel(!bar.classList.contains('menu')))
  // .shut keeps a menu closed while the pointer or focus is still on it
  const shut = (li) => { if (li) li.classList.add('shut') }
  items.forEach((li) => {
    li.addEventListener('pointerleave', () => li.classList.remove('shut'))
    li.addEventListener('focusout', (e) => { if (!li.contains(e.relatedTarget) && !li.matches(':hover')) li.classList.remove('shut') })
  })
  menu.addEventListener('click', (e) => {
    // a section link, or a tab that opens another site (Data): close the panel behind it
    const a = e.target.closest('li li a, a.page[target]'); if (!a) return
    shut(a.closest('#menu > ul > li')); if (e.detail) a.blur(); panel(false)
  })
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return
    if (bar.classList.contains('menu')) { panel(false); btn.focus(); return }
    items.forEach((li) => {
      if (li.matches(':hover')) shut(li)
      if (li.contains(document.activeElement)) { li.querySelector('.page').focus(); shut(li) }
    })
  })
  document.addEventListener('pointerdown', (e) => { if (!bar.contains(e.target)) panel(false) })
})()
