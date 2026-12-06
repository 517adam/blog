(function () {
  const cardSelector = '#recent-posts > .recent-post-items > .recent-post-item[data-post-link]'
  const lightSelector = [
    '#nav',
    '#recent-posts .recent-post-item',
    '#aside-content .card-widget',
    '#post',
    '#page',
    '#archive',
    '#tag',
    '#category',
    '.home-tag-browser__inner'
  ].join(',')

  const motion = window.matchMedia('(prefers-reduced-motion: no-preference) and (any-hover: hover) and (any-pointer: fine)')
  let surface = null
  let pointer = null
  let position = null
  let frame = 0
  let lastTime = 0

  const clearLight = () => {
    if (surface) surface.classList.remove('liquid-glass-lit')
    surface = pointer = position = null
    cancelAnimationFrame(frame)
    frame = lastTime = 0
  }

  const paint = time => {
    frame = 0
    if (!surface || !surface.isConnected || !pointer) return clearLight()
    const bounds = surface.getBoundingClientRect()
    const x = Math.min(bounds.width, Math.max(0, pointer.x - bounds.left))
    const y = Math.min(bounds.height, Math.max(0, pointer.y - bounds.top))
    if (!position) position = { x, y }

    // Time-based damping keeps the same feel on both 60 Hz and 120 Hz screens.
    const blend = 1 - Math.exp(-Math.min(time - lastTime, 32) / 48)
    lastTime = time
    position.x += (x - position.x) * blend
    position.y += (y - position.y) * blend
    const moving = Math.hypot(x - position.x, y - position.y) > 0.5
    if (!moving) position = { x, y }

    surface.style.setProperty('--liquid-glass-x', `${position.x.toFixed(1)}px`)
    surface.style.setProperty('--liquid-glass-y', `${position.y.toFixed(1)}px`)
    surface.classList.add('liquid-glass-lit')
    if (moving) frame = requestAnimationFrame(paint)
  }

  const queuePaint = () => {
    if (!frame) {
      lastTime = performance.now()
      frame = requestAnimationFrame(paint)
    }
  }

  const trackLight = (target, x, y) => {
    const next = target?.closest(lightSelector)
    if (next !== surface) {
      clearLight()
      surface = next || null
    }
    if (!surface) return
    pointer = { x, y }
    queuePaint()
  }

  document.addEventListener('pointermove', event => {
    if (!motion.matches || event.pointerType === 'touch') return
    trackLight(event.target, event.clientX, event.clientY)
  }, { passive: true })
  // Keep the light aligned during scrolling, even if the mouse stays still.
  window.addEventListener('scroll', () => {
    if (pointer) trackLight(document.elementFromPoint(pointer.x, pointer.y), pointer.x, pointer.y)
  }, { passive: true })
  document.documentElement.addEventListener('pointerleave', clearLight)
  document.addEventListener('pointercancel', clearLight)
  window.addEventListener('blur', clearLight)
  motion.addEventListener('change', clearLight)

  const interactiveChildSelector = 'a, button, input, select, textarea, label, [role="button"]'

  const openPostCard = (card, newTab = false) => {
    const link = card.dataset.postLink
    if (!link) return
    if (newTab) window.open(link, '_blank', 'noopener')
    else window.location.href = link
  }

  document.addEventListener('click', event => {
    if (event.button !== 0) return
    const card = event.target.closest(cardSelector)
    if (!card || event.target.closest(interactiveChildSelector)) return
    if (window.getSelection && window.getSelection().toString().trim()) return
    openPostCard(card, event.ctrlKey || event.metaKey)
  })

  document.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    const card = event.target.closest(cardSelector)
    if (!card || event.target !== card) return
    event.preventDefault()
    openPostCard(card, event.ctrlKey || event.metaKey)
  })
})()
