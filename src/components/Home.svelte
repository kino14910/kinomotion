<script lang="ts">
  import { onMount } from 'svelte'
  import {
    markAssetsReady,
    preloadImage,
    resetAssetsReady,
    waitForFonts,
    waitForVideo,
  } from '@/lib/assets'
  import { playSfx } from '@/lib/sfx'

  const menu = [
    { label: 'PROJECTS', href: '/lab/' },
    { label: 'SKILLS', href: '/skill/' },
    { label: 'ABOUT', href: '/about/' },
    { label: 'NOTES', href: '/note/' },
  ]

  let selected = $state(0)
  let ready = $state(false)
  let wiping = $state(false)
  let videoError = $state(false)
  let clock = $state('')
  let wipeEl: HTMLElement
  let bgVideoEl: HTMLVideoElement

  let transitioning = false
  let clockTimer: ReturnType<typeof setInterval>

  function hash(str: string) {
    let h = 9
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 387420489)
    return (h ^ (h >>> 9)) >>> 0
  }

  function ransom(text: string) {
    return [...text].map((ch, i) => {
      const h = hash(text + i)
      const rot = (h % 17) - 8
      const scale = 0.86 + ((h >> 3) % 30) / 100
      const dy = ((h >> 5) % 9) - 4
      const t = `rotate(${rot}deg) scale(${scale}) translateY(${dy}px)`
      return { ch, t, variant: (h >> 7) % 10 }
    })
  }

  const nameLines = [ransom('KINO'), ransom('MOTION')]
  const menuLines = menu.map(item => ransom(item.label))

  type Gsap = typeof import('gsap').default

  const DECO_POINTS = [
    { x: 0, y: 5 },
    { x: 90, y: 0 },
    { x: 97, y: 95 },
    { x: 0, y: 100 },
  ]
  const ORBIT_R = 3
  const PHASE_OFFSETS = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]

  let gsapInstance = $state<Gsap | null>(null)
  let decoBlackEls: HTMLElement[] = []
  let decoRedEls: HTMLElement[] = []
  let decoTweens: { kill: () => void }[] = []

  function buildClipPath(progress: number) {
    const angle = progress * Math.PI * 2
    const points = DECO_POINTS.map((p, i) => {
      const a = angle + PHASE_OFFSETS[i]
      return `${p.x + ORBIT_R * Math.cos(a)}% ${p.y + ORBIT_R * Math.sin(a)}%`
    })
    return `polygon(${points.join(', ')})`
  }

  function startDecoLoop(gsap: Gsap, el: HTMLElement, initialProgress: number) {
    const proxy = { progress: initialProgress }
    return gsap.to(proxy, {
      progress: `+=${1}`,
      duration: 0.4,
      ease: 'linear',
      repeat: -1,
      modifiers: {
        progress: (v: string) => Number.parseFloat(v) % 1,
      },
      onUpdate: () => {
        el.style.clipPath = buildClipPath(proxy.progress)
      },
    })
  }

  function stopDeco() {
    for (const tw of decoTweens) tw.kill()
    decoTweens = []
    for (const el of [...decoBlackEls, ...decoRedEls]) {
      if (el) el.classList.add('hidden')
    }
  }

  $effect(() => {
    const gsap = gsapInstance
    const index = selected
    if (!gsap) return

    stopDeco()
    const black = decoBlackEls[index]
    const red = decoRedEls[index]
    if (!black || !red) return

    black.classList.remove('hidden')
    red.classList.remove('hidden')

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      black.style.clipPath = buildClipPath(0.5)
      red.style.clipPath = buildClipPath(0)
      return
    }

    decoTweens.push(startDecoLoop(gsap, red, 0))
    decoTweens.push(startDecoLoop(gsap, black, 0.5))

    return () => stopDeco()
  })

  function select(index: number, fromKey = false) {
    const next = (index + menu.length) % menu.length
    if (next !== selected && fromKey) playSfx('hover')
    selected = next
  }

  function navigate(href: string) {
    if (/^(mailto:|https?:)/.test(href)) {
      window.location.href = href
      return
    }
    import('astro:transitions/client').then(({ navigate: go }) => go(href))
  }

  function go(href: string, fromKey = false) {
    if (transitioning) return
    transitioning = true
    if (fromKey) playSfx('select')
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      navigate(href)
      transitioning = false
      return
    }
    wiping = false
    void wipeEl?.offsetWidth
    wiping = true
    setTimeout(() => navigate(href), 340)
    setTimeout(() => {
      wiping = false
      transitioning = false
    }, 720)
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      select(selected + 1, true)
      e.preventDefault()
    } else if (e.key === 'ArrowUp') {
      select(selected - 1, true)
      e.preventDefault()
    } else if (e.key === 'Enter' && !(e.target instanceof HTMLInputElement)) {
      e.preventDefault()
      go(menu[selected].href, true)
    }
  }

  function updateClock() {
    clock = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' · KINO'
  }

  onMount(() => {
    document.documentElement.classList.add('p5-home')
    resetAssetsReady()
    updateClock()
    clockTimer = setInterval(updateClock, 1000)

    window.addEventListener('keydown', onKeydown)
    void import('gsap').then(({ default: gsap }) => {
      gsapInstance = gsap
    })

    let cancelled = false
    void (async () => {
      await Promise.allSettled([
        waitForFonts(),
        waitForVideo(bgVideoEl),
        preloadImage('/cursors/normal.png'),
        preloadImage('/cursors/link.png'),
      ])
      if (cancelled) return
      ready = true
      markAssetsReady()
    })()

    return () => {
      cancelled = true
      document.documentElement.classList.remove('p5-home')
      clearInterval(clockTimer)
      window.removeEventListener('keydown', onKeydown)
    }
  })
</script>

<div class="home" class:ready>
  <div class="bg" aria-hidden="true">
    {#if !videoError}
      <video
        class="menu-video"
        bind:this={bgVideoEl}
        src="/assets/menus/video-bg.mp4"
        autoplay
        muted
        loop
        playsinline
        disablepictureinpicture
        onerror={() => (videoError = true)}
      ></video>
    {:else}
      <div class="p5-animated-fallback">
        <div class="fallback-shape shape-1"></div>
        <div class="fallback-shape shape-2"></div>
        <div class="fallback-shape shape-3"></div>
        <div class="fallback-overlay"></div>
      </div>
    {/if}
    <div class="video-overlay"></div>
  </div>

  <div class="shell">
    <div class="hud-top">
      <div class="hud-tag">Portfolio // Kino</div>
      <div class="hud-tag alt">Motion lab by Svelte and Astro</div>
    </div>

    <div class="stage">
      <section aria-label="Main menu">
        <div id="intro-eyebrow">Take a look at my work</div>
        <h1 id="big-name">
          {#each nameLines as line}
            <span class="ransom">
              {#each line as c}
                <span
                  class="ch display"
                  class:box={c.variant === 0}
                  class:boxw={c.variant === 1}
                  class:red={c.variant === 2}
                  style={`--t:${c.t};transform:${c.t}`}>{c.ch}</span
                >
              {/each}
            </span>
          {/each}
        </h1>
        <nav aria-label="Sections">
          {#each menu as item, i}
            <button
              class="menu-item"
              class:sel={selected === i}
              style={`--i:${i}`}
              onclick={() => go(item.href)}
              onmouseenter={() => select(i)}
            >
              <span class="deco deco-base" aria-hidden="true"></span>
              <span
                class="deco deco-black hidden"
                aria-hidden="true"
                bind:this={decoBlackEls[i]}
                style={`clip-path:${buildClipPath(0.5)}`}
              ></span>
              <span
                class="deco deco-red hidden"
                aria-hidden="true"
                bind:this={decoRedEls[i]}
                style={`clip-path:${buildClipPath(0)}`}
              ></span>
              <span class="ransom">
                {#each menuLines[i] as c}
                  <span
                    class="ch display"
                    class:box={c.variant === 0}
                    class:boxw={c.variant === 1}
                    class:red={c.variant === 2}
                    style={`--t:${c.t};transform:${c.t}`}>{c.ch}</span
                  >
                {/each}
              </span>
            </button>
          {/each}
        </nav>
      </section>
    </div>

    <div class="hud-bottom">
      <span><span class="key">↑↓</span>Select</span>
      <span><span class="key">Enter</span>Confirm</span>
      <span><span class="key">Esc</span>Back</span>
      <span class="clock">{clock}</span>
    </div>
  </div>

  <div class="wipe" class:go={wiping} aria-hidden="true" bind:this={wipeEl}>
    <div class="pane p3"></div>
    <div class="pane p2"></div>
    <div class="pane p1"></div>
    <div class="flash"></div>
  </div>
</div>

<style>
  .home {
    --red: #e60012;
    --black: #0b0b0d;
    --white: #f6f4ef;
    position: fixed;
    inset: 0;
    z-index: 5;
    color: var(--white);
    font-family: 'Barlow Condensed', 'Arial Narrow', Arial, sans-serif;
    overflow: hidden;
    user-select: none;
    -webkit-font-smoothing: antialiased;
  }

  :global(html.p5-home),
  :global(html.p5-home body) {
    height: 100%;
    overflow: hidden;
  }

  :global(html.p5-home) :global(header),
  :global(html.p5-home) :global(footer),
  :global(html.p5-home) :global(.scrollbar) {
    display: none;
  }

  .bg {
    position: absolute;
    inset: 0;
    z-index: 0;
    background: #000;
    overflow: hidden;
    pointer-events: none;
  }

  .menu-video {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .video-overlay {
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, rgb(0 0 0 / 0.5) 0%, transparent 100%);
  }

  .p5-animated-fallback {
    position: absolute;
    inset: 0;
    background: var(--black);
    overflow: hidden;
  }

  .fallback-shape {
    position: absolute;
    background: var(--red);
    opacity: 0.15;
    animation: p5-float 8s infinite ease-in-out;
  }

  .shape-1 {
    width: 300px;
    height: 300px;
    top: 10%;
    left: 10%;
    clip-path: polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%);
  }

  .shape-2 {
    width: 200px;
    height: 200px;
    top: 60%;
    right: 15%;
    clip-path: polygon(50% 0%, 100% 100%, 0% 100%);
    animation-delay: 2s;
    background: #00f0ff;
  }

  .shape-3 {
    width: 250px;
    height: 250px;
    bottom: 20%;
    left: 40%;
    clip-path: polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%);
    animation-delay: 4s;
  }

  .fallback-overlay {
    position: absolute;
    inset: 0;
    background: linear-gradient(45deg, transparent 0%, rgb(255 0 34 / 0.1) 50%, transparent 100%);
    animation: p5-sweep 6s infinite linear;
  }

  @keyframes p5-float {
    0%, 100% { transform: translateY(0) rotate(0deg) scale(1); }
    33% { transform: translateY(-30px) rotate(120deg) scale(1.1); }
    66% { transform: translateY(30px) rotate(240deg) scale(0.9); }
  }

  @keyframes p5-sweep {
    from { transform: translateX(-100%) skewX(-20deg); }
    to { transform: translateX(200%) skewX(-20deg); }
  }

  .shell {
    position: relative;
    z-index: 2;
    height: 100%;
    display: flex;
    flex-direction: column;
  }

  .hud-top {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    padding: 18px 26px 0;
    letter-spacing: 0.14em;
    font-weight: 600;
  }

  .hud-tag {
    background: var(--black);
    color: var(--white);
    padding: 5px 14px;
    transform: rotate(-2deg);
    font-size: 14px;
    text-transform: uppercase;
    box-shadow: 4px 4px 0 rgb(0 0 0 / 0.35);
  }

  .hud-tag.alt {
    background: var(--white);
    color: var(--black);
    transform: rotate(1.5deg);
  }

  .hud-bottom {
    position: relative;
    isolation: isolate;
    justify-self: end;
    align-self: end;
    padding: 0 26px 16px;
    display: flex;
    justify-content: flex-end;
    gap: 22px;
    align-items: center;
    font-size: 13px;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    opacity: 0.95;
  }

  .hud-bottom::before {
    content: '';
    position: absolute;
    inset: -6px 0 0;
    background: rgb(0 0 0 / 55%);
    z-index: -1;
  }

  .hud-bottom .key {
    display: inline-block;
    background: var(--white);
    color: var(--black);
    padding: 2px 8px;
    margin-right: 6px;
    font-weight: 700;
    transform: skewX(-8deg);
    border-radius: 2px;
  }

  .clock {
    opacity: 0.8;
  }

  .stage {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 0 4vw;
    overflow: hidden;
  }

  #intro-eyebrow {
    font-size: clamp(12px, 1.4vw, 18px);
    letter-spacing: 0.5em;
    text-transform: uppercase;
    margin-bottom: 1vh;
    font-weight: 700;
    text-shadow: 2px 2px 0 var(--black);
  }

  #big-name {
    line-height: 0.92;
    margin: 0 0 1.6vh;
    width: max-content;
    font-weight: 400;
  }

  #big-name .ransom {
    font-size: clamp(40px, 7vw, 100px);
    display: block;
  }

  #big-name:hover .ch {
    animation: jitter 0.35s ease both;
  }

  nav {
    margin-top: 2.5vh;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.6vh;
  }

  .menu-item {
    background: none;
    border: 0;
    color: var(--white);
    text-align: left;
    position: relative;
    isolation: isolate;
    padding: 6px 18px 6px 10px;
    font: inherit;
    transform: translateX(-60px);
    opacity: 0;
  }

  .ready .menu-item {
    animation: menu-in 0.55s cubic-bezier(0.2, 1.2, 0.3, 1) forwards;
    animation-delay: calc(0.15s + var(--i) * 0.1s);
  }

  @keyframes menu-in {
    to { transform: translateX(0); opacity: 1; }
  }

  .deco {
    position: absolute;
    inset: 0;
    display: block;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.08s linear;
  }

  .deco-base {
    background: var(--black);
    transform: scale(1.2);
    clip-path: polygon(0% 5%, 100% 0%, 100% 100%, 0% 95%);
    z-index: 1;
  }

  .deco-black {
    background: var(--black);
    transform: scaleX(1.25) scaleY(1.2) rotate(-4deg);
    z-index: 2;
  }

  .deco-red {
    background: var(--red);
    transform: scaleX(1.25) scaleY(1.2) rotate(-2deg);
    z-index: 3;
  }

  .menu-item.sel .deco:not(.hidden) {
    opacity: 1;
  }

  .menu-item.sel {
    transform: translateX(14px) !important;
  }

  .menu-item:hover .ch,
  .menu-item.sel .ch {
    animation: jitter 0.35s ease both;
  }

  .menu-item:hover .ch:nth-child(odd),
  .menu-item.sel .ch:nth-child(odd) {
    animation-delay: 0.03s;
  }

  .menu-item:hover .ch:nth-child(3n),
  .menu-item.sel .ch:nth-child(3n) {
    animation-delay: 0.06s;
  }

  @keyframes jitter {
    0% { transform: var(--t) translateY(0); }
    35% { transform: var(--t) translateY(-6px) rotate(3deg); }
    70% { transform: var(--t) translateY(2px) rotate(-2deg); }
    100% { transform: var(--t) translateY(0); }
  }

  .menu-item:focus-visible {
    outline: 3px dashed var(--white);
    outline-offset: 4px;
  }

  .cursor-mark {
    position: absolute;
    right: -46px;
    top: 50%;
    transform: translateY(-50%) rotate(8deg);
    font-size: clamp(18px, 2.4vw, 30px);
    opacity: 0;
    transition: opacity 0.12s;
    color: var(--white);
    text-shadow: 2px 2px 0 var(--black);
  }

  .menu-item.sel .cursor-mark {
    opacity: 1;
    animation: pulse 0.9s ease-in-out infinite;
  }

  @keyframes pulse {
    0%, 100% { transform: translateY(-50%) rotate(8deg) scale(1); }
    50% { transform: translateY(-50%) rotate(8deg) scale(1.18); }
  }

  .ransom {
    display: inline-block;
    white-space: nowrap;
  }

  .menu-item .ransom {
    position: relative;
    z-index: 5;
    font-size: clamp(24px, 3.6vw, 48px);
  }

  .ch {
    display: inline-block;
    line-height: 1;
    padding: 0 0.01em;
    font-family: 'Archivo Black', 'Arial Black', Impact, sans-serif;
    transition: transform 0.15s;
  }

  .ch.box {
    background: var(--black);
    color: var(--white);
    padding: 0.02em 0.08em;
    margin: 0 0.03em;
  }

  .ch.boxw {
    background: var(--white);
    color: var(--black);
    padding: 0.02em 0.08em;
    margin: 0 0.03em;
  }

  .ch.red {
    color: var(--red);
    text-shadow: 1px 1px 0 var(--black);
  }

  .wipe {
    position: fixed;
    inset: -10%;
    z-index: 50;
    pointer-events: none;
  }

  .pane {
    position: absolute;
    inset: 0;
    transform: translateX(-130%) skewX(-14deg);
  }

  .p1 { background: var(--red); }
  .p2 { background: var(--black); }
  .p3 { background: var(--white); }

  .wipe.go .pane {
    animation: wipe-across 0.7s cubic-bezier(0.75, 0, 0.2, 1) forwards;
  }

  .wipe.go .p2 { animation-delay: 0.06s; }
  .wipe.go .p1 { animation-delay: 0.12s; }

  @keyframes wipe-across {
    0% { transform: translateX(-130%) skewX(-14deg); }
    45% { transform: translateX(0%) skewX(-14deg); }
    55% { transform: translateX(0%) skewX(-14deg); }
    100% { transform: translateX(130%) skewX(-14deg); }
  }

  .flash {
    position: absolute;
    inset: 0;
    background: var(--white);
    opacity: 0;
  }

  .wipe.go .flash {
    animation: flash 0.7s linear forwards;
  }

  @keyframes flash {
    0%, 44% { opacity: 0; }
    48% { opacity: 1; }
    56%, 100% { opacity: 0; }
  }

  @media (prefers-reduced-motion: reduce) {
    .fallback-shape,
    .fallback-overlay,
    .ready .menu-item,
    .menu-item.sel .cursor-mark {
      animation: none;
    }

    .ready .menu-item {
      transform: none;
      opacity: 1;
    }
  }

  @media (max-width: 640px) {
    .hud-tag.alt, .hud-bottom { display: none; }
  }
</style>
