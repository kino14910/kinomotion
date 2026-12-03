<script>
  let el = $state(null)
  let visible = $state(false)
  let link = $state(false)

  $effect(() => {
    if (
      !window.matchMedia('(pointer: fine)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return
    }

    document.body.classList.add('cursor-on')

    let x = -100
    let y = -100
    let frame = 0
    let last = 0
    let raf

    function onMove(e) {
      x = e.clientX
      y = e.clientY
      visible = true
      const target = e.target
      link =
        target instanceof Element &&
        !!target.closest('a, button, [role="button"], input, textarea, select, label, .poker')
    }

    function onLeave() {
      visible = false
    }

    function tick(ts) {
      if (ts - last >= 50) {
        frame = (frame + 1) % 30
        last = ts
        if (el) el.style.backgroundPosition = `${-frame * 48}px 0`
      }
      if (el) el.style.transform = `translate(${x}px, ${y}px)`
      raf = requestAnimationFrame(tick)
    }

    window.addEventListener('mousemove', onMove, { passive: true })
    document.documentElement.addEventListener('mouseleave', onLeave)
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      document.body.classList.remove('cursor-on')
      window.removeEventListener('mousemove', onMove)
      document.documentElement.removeEventListener('mouseleave', onLeave)
    }
  })
</script>

<div
  bind:this={el}
  class:visible
  class:link
  class="cursor"
  aria-hidden="true"
></div>

<style>
  :global(body.cursor-on),
  :global(body.cursor-on *) {
    cursor: none !important;
  }

  .cursor {
    position: fixed;
    top: 0;
    left: 0;
    width: 48px;
    height: 48px;
    z-index: 10000;
    pointer-events: none;
    display: none;
    background-repeat: no-repeat;
    background-position: 0 0;
    background-image: url('/cursors/normal.png');
    margin: -3px 0 0 -4px;
  }

  .cursor.visible {
    display: block;
  }

  .cursor.link {
    background-image: url('/cursors/link.png');
    margin: -6px 0 0 -6px;
  }

  @media (pointer: coarse) {
    .cursor {
      display: none;
    }
  }
</style>
