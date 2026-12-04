<script lang="ts">
  import { onMount } from 'svelte'
  import { resetAssetsReady, whenAssetsReady } from '@/lib/assets'
  import phantomSrc from '../assets/Phantom.mp4'

  type Phase = 'entering' | 'covering' | 'exiting' | 'done'

  let phase: Phase = $state('covering')

  const HOLD_DURATION = 280
  const EXIT_DURATION = 720

  let timers: ReturnType<typeof setTimeout>[] = []
  let exitScheduled = false

  function clearTimers() {
    timers.forEach(clearTimeout)
    timers = []
  }

  function scheduleExit() {
    clearTimers()
    const exitTimer = setTimeout(() => {
      phase = 'exiting'
    }, HOLD_DURATION)

    const doneTimer = setTimeout(() => {
      phase = 'done'
      document.body.style.overflow = ''
    }, HOLD_DURATION + EXIT_DURATION)

    timers.push(exitTimer, doneTimer)
  }

  async function beginExit() {
    if (exitScheduled) return
    exitScheduled = true

    const path = window.location.pathname.replace(/\/+$/, '') || '/'
    const needsAssets = path === '/' || path === '/index.html' || path === '/about'
    if (needsAssets) await whenAssetsReady(3600)

    scheduleExit()
  }

  function onNavigationStart() {
    clearTimers()
    exitScheduled = false
    resetAssetsReady()
    document.body.style.overflow = 'hidden'
    phase = 'entering'

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        phase = 'covering'
      })
    })
  }

  function onNavigationEnd() {
    void beginExit()
  }

  onMount(() => {
    document.body.style.overflow = 'hidden'
    void beginExit()

    document.addEventListener('astro:before-preparation', onNavigationStart)
    document.addEventListener('astro:page-load', onNavigationEnd)

    return () => {
      document.body.style.overflow = ''
      clearTimers()
      document.removeEventListener(
        'astro:before-preparation',
        onNavigationStart,
      )
      document.removeEventListener('astro:page-load', onNavigationEnd)
    }
  })
</script>

<div
  class="loader-wrapper"
  class:entering={phase === 'entering'}
  class:covering={phase === 'covering'}
  class:exiting={phase === 'exiting'}
  class:done={phase === 'done'}
>
  <div class="panel panel-back"></div>
  <div class="panel panel-mid"></div>
  <div class="panel panel-front"></div>

  <div class="loader-inner">
    <video
      class="phantom-video"
      src={phantomSrc}
      autoplay
      muted
      loop
      playsinline
      preload="auto"
    ></video>
  </div>

</div>

<style>
  .loader-wrapper {
    position: fixed;
    inset: 0;
    z-index: 9999;
    pointer-events: none;
  }

  .loader-wrapper.done {
    visibility: hidden;
  }

  .panel {
    position: absolute;
    inset: 0;
    width: 104vw;
    clip-path: polygon(0 0, 100% 0, calc(100% - 4vw) 100%, 0 100%);
    transform: translateX(0);
    transition:
      transform 560ms cubic-bezier(0.16, 1, 0.3, 1),
      visibility 0ms;
    will-change: transform;
  }

  .panel-back {
    background: var(--panel-back);
  }

  .panel-mid {
    background: var(--panel-mid);
  }

  .panel-front {
    background: var(--panel-front);
    background-image: repeating-linear-gradient(
      -45deg,
      transparent 0 34px,
      rgb(255 255 255 / 0.14) 34px 40px
    );
  }

  :global(.theme-dark) .loader-wrapper {
    --panel-back: var(--p5-white);
    --panel-mid: var(--p5-black);
    --panel-front: var(--p5-red);
  }

  .loader-wrapper {
    --panel-back: var(--dd-cyan);
    --panel-mid: var(--dd-yellow);
    --panel-front: var(--dd-pink);
  }

  .entering .panel {
    transform: translateX(-104%);
    transition: none;
  }

  .covering .panel {
    transform: translateX(0);
  }

  .covering .panel-back {
    transition-delay: 0ms;
  }
  .covering .panel-mid {
    transition-delay: 70ms;
  }
  .covering .panel-front {
    transition-delay: 140ms;
  }

  .exiting .panel {
    transform: translateX(104%);
    transition-timing-function: cubic-bezier(0.7, 0, 0.84, 1);
  }

  .exiting .panel-front {
    transition-delay: 0ms;
  }
  .exiting .panel-mid {
    transition-delay: 80ms;
  }
  .exiting .panel-back {
    transition-delay: 160ms;
  }

  .loader-inner {
    position: absolute;
    top: 50%;
    left: 50%;
    display: grid;
    place-items: center;
    width: 8rem;
    height: 8rem;
    background: var(--box-bg);
    border: 4px solid var(--box-border);
    color: var(--box-fg);
    box-shadow: 0.6rem 0.6rem 0 var(--p5-red);
    transform: translate(-50%, -50%) rotate(-5deg);
    transition:
      transform 420ms cubic-bezier(0.7, 0, 0.84, 1),
      opacity 320ms ease;
  }

  :global(.theme-dark) .loader-inner {
    --box-bg: var(--p5-black);
    --box-border: var(--p5-white);
    --box-fg: var(--p5-white);
  }

  .loader-inner {
    --box-bg: var(--p5-paper);
    --box-border: var(--p5-ink);
    --box-fg: var(--p5-ink);
  }

  .entering .loader-inner {
    transform: translate(-50%, -50%) rotate(-5deg);
    opacity: 0;
    transition: none;
  }

  .covering .loader-inner {
    transform: translate(-50%, -50%) rotate(-5deg);
    opacity: 1;
  }

  .exiting .loader-inner {
    transform: translate(-50%, -50%) rotate(6deg) scale(0.5);
    opacity: 0;
  }

  .done .loader-inner {
    opacity: 0;
  }

  .phantom-video {
    width: 100%;
    height: 100%;
    display: block;
    object-fit: cover;
  }
</style>
