import type { Page } from './test.js'

/**
 * SM-50: what does not fit in the window, read from the boxes on screen (the rules are CalendarKit's
 * `docs/NARROW.md`, CK-201): something wider than its place, text cut or over other text, a control past the
 * window's side or on another control, a header taller than its line. Each problem is one line; none is a pass.
 *
 * `over` names what floats over the page on purpose while it is open (a menu, the details box): it is checked
 * against the window and against itself, not against the page under it.
 */
export const misfits = (page: Page, over = '') =>
  page.evaluate((over) => {
    const out = new Set<string>()
    const W = document.documentElement.clientWidth
    const SLACK = 2
    const root = document.querySelector('#root')!
    const name = (el: Element) => `${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 40)}"`
    const hidden = (el: Element) => !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || !!el.closest('.visually-hidden, svg')
    const floating = (el: Element) => (over ? el.closest(over) : null)

    const wide = document.scrollingElement!.scrollWidth - W
    if (wide > 0) out.add(`the page is ${wide}px too wide`)

    // The part of an element that its scrolling and clipping parents let through.
    const clip = (el: Element) => {
      const c = { l: -1e9, t: -1e9, r: 1e9, b: 1e9 }
      for (let p: Element | null = el; p && p !== document.documentElement; p = p.parentElement) {
        const s = getComputedStyle(p)
        const r = p.getBoundingClientRect()
        if (s.overflowX !== 'visible') Object.assign(c, { l: Math.max(c.l, r.left), r: Math.min(c.r, r.right) })
        if (s.overflowY !== 'visible') Object.assign(c, { t: Math.max(c.t, r.top), b: Math.min(c.b, r.bottom) })
        if (s.position === 'fixed') break
      }
      return c
    }

    interface Box { el: Element; l: number; t: number; r: number; b: number }
    const overlap = (a: Box, b: Box, slack: number) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > slack && Math.min(a.b, b.b) - Math.max(a.t, b.t) > slack

    const texts: Box[] = []
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement!
      if (!n.textContent!.trim() || hidden(el)) continue
      const c = clip(el)
      const range = document.createRange()
      range.selectNodeContents(n)
      for (const r of range.getClientRects()) {
        if (r.width < 1) continue
        const box = { el, l: Math.max(r.left, c.l), t: Math.max(r.top, c.t), r: Math.min(r.right, c.r), b: Math.min(r.bottom, c.b) }
        const inRows = r.top < c.b && r.bottom > c.t
        if (inRows && (r.right > c.r + SLACK || r.left < c.l - SLACK) && getComputedStyle(el).textOverflow !== 'ellipsis') out.add(`cut: ${name(el)}`)
        if (box.r > W + 1 || box.l < -1) out.add(`past the window's side: ${name(el)}`)
        if (box.r - box.l < 1 || box.b - box.t < 1) continue
        // The letters are lower than their line.
        const lead = (box.b - box.t) * 0.2
        texts.push({ ...box, t: box.t + lead, b: box.b - lead })
      }
    }
    texts.forEach((a, i) => {
      for (const b of texts.slice(i + 1)) {
        if (a.el !== b.el && floating(a.el) === floating(b.el) && overlap(a, b, SLACK)) out.add(`text over text: ${name(a.el)} and ${name(b.el)}`)
      }
    })

    for (const el of root.querySelectorAll('*')) {
      if (!el.clientWidth || hidden(el) || el.tagName === 'INPUT') continue
      if (el.scrollWidth > el.clientWidth + SLACK && /auto|scroll/.test(getComputedStyle(el).overflowX)) out.add(`scrolls sideways: ${name(el)}`)
    }

    for (const input of root.querySelectorAll('input')) {
      if (!hidden(input) && input.value && input.scrollWidth > input.clientWidth + SLACK) out.add(`cut in its box: "${input.value}"`)
    }

    const controls: Box[] = [...root.querySelectorAll('button, a, input')]
      .filter((el) => !hidden(el))
      .map((el) => {
        // The "?" keeps an unseen tap room around it, on purpose: only its circle counts.
        const r = (el.matches('[aria-label^="What "]') ? el.firstElementChild! : el).getBoundingClientRect()
        const c = clip(el)
        return { el, l: r.left, t: Math.max(r.top, c.t), r: r.right, b: Math.min(r.bottom, c.b) }
      })
      .filter((c) => c.r > c.l && c.b > c.t)
    controls.forEach((a, i) => {
      if (a.r > W + 1 || a.l < -1) out.add(`control out of reach: ${name(a.el)}`)
      for (const b of controls.slice(i + 1)) {
        // The ▾ sits in its text box.
        const field = a.el.tagName === 'INPUT' && a.el.parentElement === b.el.parentElement
        if (!field && floating(a.el) === floating(b.el) && overlap(a, b, SLACK)) out.add(`controls on each other: ${name(a.el)} and ${name(b.el)}`)
      }
    })

    const header = document.querySelector('[data-testid="top-bar"]')!
    if (header.getBoundingClientRect().height > 60) out.add('the header is more than one line')
    return [...out]
  }, over)
