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

  const chars = [
    '/assets/about-menu/char1.png',
    '/assets/about-menu/char2.png',
    '/assets/about-menu/char3.png',
  ]
  const portraits = [
    '/assets/about-menu/mainm.jpeg',
    '/assets/about-menu/mainm2.jpeg',
    '/assets/about-menu/mainf.jpeg',
  ]
  const sections = [
    {
      label: 'ABOUT ME',
      paragraphs: [
        "I'm a developer focused on building thoughtful digital experiences, with an emphasis on frontend development, interaction design, and full-stack engineering. I enjoy turning ideas into functional products, combining clean interfaces with practical and maintainable architecture.",
        'My work spans across modern web technologies, including Vue, Nuxt, React, and Svelte. Beyond the frontend, I explore backend development, desktop applications, and software architecture, constantly experimenting with new tools and approaches to improve the way I build things.',
        "I believe good software is more than just code that works. It's about the details, the experience, and the decisions behind every implementation. I'm always curious about new technologies, open to exploring unconventional ideas, and driven by the process of making something better.",
      ],
    },
    {
      label: 'BEYOND CODE',
      paragraphs: [
        "Technology has always been closely connected to my interest in creativity. Beyond programming, I'm fascinated by visual design, digital art, game design, and interactive experiences. I enjoy exploring how technology and creativity come together, especially when technical implementation can turn an idea into something visually engaging and meaningful.",
        "Games are another major source of inspiration. I'm interested in game mechanics, world-building, storytelling, and interface design. I also enjoy exploring game modding, experimenting with custom mechanics, and understanding how different games are built. These experiences have encouraged me to look beyond traditional software development.",
        "I'm also drawn to motion design and creative coding, particularly the possibilities of GSAP, Three.js, and real-time graphics. I enjoy experimenting with animations, visual effects, and unconventional interfaces, always looking for new ways to make digital experiences more expressive and immersive."
      ],
    },
    {
      label: 'LANGUAGES',
      paragraphs: [
        "JavaScript and TypeScript are the foundation of my development workflow. I've worked with various technologies across the modern JavaScript ecosystem, including Vue, Nuxt, React, Svelte, Node.js, and Electron, building applications that span web development, full-stack engineering, and desktop software.",
        "Recently, I've been expanding my knowledge beyond JavaScript, with a particular focus on C++ and Python. I'm interested in understanding different programming paradigms, memory management, performance, and the engineering principles behind each language, rather than simply learning their syntax.",
        "I'm also exploring the world of game development, particularly game engines, real-time rendering, and interactive experiences. C++ and Python are becoming important parts of this journey, allowing me to explore a different side of software engineering and experiment with new creative possibilities."
      ],
    },
  ]
  const labels = sections.map(section => section.label)

  function hash(str: string) {
    let h = 9
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 387420489)
    return (h ^ (h >>> 9)) >>> 0
  }

  const headingLettersBySection = sections.map(section =>
    [...section.label].map((ch, i) => {
      const h = hash(`${section.label}${i}`)
      const rot = (h % 17) - 8
      const scale = 0.86 + ((h >>> 3) % 30) / 100
      const dy = ((h >>> 5) % 9) - 4
      const transform = `rotate(${rot}deg) scale(${scale}) translateY(${dy}px)`
      const variant = (h >>> 7) % 10
      const modifier = variant === 0 ? ' box' : variant === 1 ? ' boxw' : variant === 2 ? ' red' : ''
      return { ch: ch === ' ' ? '\u00a0' : ch, className: `ch display${modifier}`, transform }
    }),
  )

  let active = $state(0)
  let headingLetters = $derived(headingLettersBySection[active])
  let mounted = $state(false)
  let revealed = $state(false)
  let navigating = false
  let firstChange = true
  let bgVideoEl: HTMLVideoElement

  function setActive(index: number, fromKey = false) {
    const next = Math.max(0, Math.min(labels.length - 1, index))
    if (next === active) return
    if (fromKey || revealed) playSfx('hover')
    active = next
  }

  function show(fromKey = false) {
    if (fromKey) playSfx('select')
    revealed = true
  }

  function hide() {
    if (!revealed) return
    playSfx('back')
    revealed = false
  }

  function goHome() {
    if (navigating) return
    navigating = true
    playSfx('back')
    import('astro:transitions/client').then(({ navigate }) => navigate('/'))
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive(active - 1, true)
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive(active + 1, true)
    } else if (event.key === 'ArrowLeft' && revealed) {
      event.preventDefault()
      setActive(active - 1, true)
    } else if (event.key === 'ArrowRight' && revealed) {
      event.preventDefault()
      setActive(active + 1, true)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (revealed) setActive(active + 1, true)
      else show(true)
    } else if (event.key === 'Escape' || event.key === 'Backspace') {
      event.preventDefault()
      if (revealed) hide()
      else goHome()
    }
  }

  onMount(() => {
    document.documentElement.classList.add('p5-about')
    resetAssetsReady()
    window.addEventListener('keydown', onKeydown)

    let cancelled = false
    void (async () => {
      await Promise.allSettled([
        waitForFonts(),
        waitForVideo(bgVideoEl),
        ...chars.map(src => preloadImage(src)),
        ...portraits.map(src => preloadImage(src)),
        preloadImage('/assets/about/me.webp'),
      ])
      if (cancelled) return
      mounted = true
      firstChange = false
      markAssetsReady()
    })()

    return () => {
      cancelled = true
      document.documentElement.classList.remove('p5-about')
      window.removeEventListener('keydown', onKeydown)
    }
  })
</script>

<div class="menu-screen" class:mounted class:revealed>
  <video class="bg-video" bind:this={bgVideoEl} src="/assets/menus/about-bg.mp4" autoplay muted loop playsinline disablepictureinpicture aria-hidden="true"></video>

  <div class="sc-dim" class:revealed></div>

  <div class="sc-reveal-panel" class:revealed aria-hidden={!revealed} inert={!revealed}>
    <div class="panel-inner">
      <div class="content">
        {#key active}
          <div class="reveal-content">
            <div class="heading">
              <h1 class="screen-head">
                <span class="ransom" class:compact={headingLetters.length > 7} aria-label={sections[active].label}>
                  {#each headingLetters as letter, i (i)}
                    <span class={letter.className} style={`transform:${letter.transform}`} aria-hidden="true">{letter.ch}</span>
                  {/each}
                </span>
              </h1>
              <button
                class="back-hint"
                type="button"
                onclick={hide}
                onkeydown={event => {
                  if (event.key === 'Enter' || event.key === ' ') event.stopPropagation()
                }}>ESC · Back</button
              >
            </div>

            {#if active === 0}
              <div class="status-row">
                <span class="status-tag">Status: Active</span>
                <span class="status-tag">Role: Engineer</span>
                <span class="status-tag">Loc: CN</span>
              </div>
            {/if}

            <article class="paper">
              {#if active === 0}
                <figure class="photo">
                  <div class="reg-mark tl"></div>
                  <div class="reg-mark tr"></div>
                  <div class="reg-mark bl"></div>
                  <div class="reg-mark br"></div>
                  <img src="/assets/about/me.webp" alt="Portrait" />
                  <figcaption>Fig.01 — Portrait</figcaption>
                  <svg class="frame-star" viewBox="-50 -50 100 100" aria-hidden="true">
                    <path d="M0,-44 C5,-9 9,-5 44,0 C9,5 5,9 0,44 C-5,9 -9,5 -44,0 C-9,-5 -5,-9 0,-44 Z" />
                  </svg>
                </figure>
              {/if}

              <div class="about-text">
                {#each sections[active].paragraphs as paragraph (paragraph)}
                  <p>{paragraph}</p>
                {/each}
              </div>
            </article>
          </div>
        {/key}
      </div>
    </div>
  </div>

  <div class="sc-main-portrait-shell" class:revealed>
    <img class="sc-main-portrait" src={portraits[active]} alt="" />
  </div>

  <div class="sc-root" role="navigation" aria-label="About sections">
    {#each labels as label, i}
      <div
        class="sc-bar-outer"
        class:active={active === i}
        class:mounted
        onclick={() => {
          if (revealed) return
          if (!firstChange && active !== i) playSfx('hover')
          setActive(i)
          show()
        }}
        onmouseenter={() => {
          if (!revealed) setActive(i)
        }}
        role="button"
        tabindex={revealed ? -1 : 0}
        onkeydown={event => {
          if (revealed) return
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            setActive(i)
            show(true)
          }
        }}
      >
        <div class="sc-bar-red"></div>
        <div class="sc-bar">
          <img class="sc-char" src={chars[i]} alt="" />
          <div class="sc-bar-fill"></div>
          <div class="sc-bar-shade"></div>
          <div class="sc-bar-content">
            <div class="sc-main">
              <div class="sc-main-top">
                <div class="sc-label">{label}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    {/each}
  </div>

  <div class="sc-footer" class:mounted>
    <div class="sc-footer-keys">
      <span class="sc-footer-row"><span class="sc-footer-key">↑↓</span>SELECT</span>
      <span class="sc-footer-row"><span class="sc-footer-key">↵</span>REVEAL</span>
      <span class="sc-footer-row"><span class="sc-footer-key">ESC</span>BACK</span>
    </div>
  </div>
</div>

<style>
  .menu-screen {
    --red: #d92323;
    --black: #0d0d0d;
    --white: #f6f4ef;
    position: fixed;
    inset: 0;
    width: 100vw;
    height: 100vh;
    overflow: hidden;
    background: #000;
    color: var(--white);
    font-family: 'Barlow Condensed', 'Arial Narrow', Arial, sans-serif;
    user-select: none;
    z-index: 20;
  }

  .bg-video {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    pointer-events: none;
  }

  :global(html.p5-about),
  :global(html.p5-about body) {
    height: 100%;
    overflow: hidden;
  }

  :global(html.p5-about) :global(header),
  :global(html.p5-about) :global(footer),
  :global(html.p5-about) :global(.scrollbar) {
    display: none;
  }

  .sc-root {
    position: absolute;
    inset: 0;
    z-index: 6;
    pointer-events: none;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 6px;
  }

  .menu-screen.revealed .sc-bar {
    pointer-events: none;
    cursor: default;
  }

  .sc-dim {
    position: absolute;
    inset: 0;
    z-index: 10;
    background: rgb(13 13 13 / 0.68);
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.32s ease-out;
  }

  .sc-dim.revealed {
    opacity: 1;
  }

  .reveal-content {
    animation: reveal-content-in 0.28s ease both;
  }

  @keyframes reveal-content-in {
    from { opacity: 0; transform: translateY(8px); }
    to { opacity: 1; transform: translateY(0); }
  }

  .sc-main-portrait-shell {
    position: absolute;
    top: 0;
    right: -3vw;
    z-index: 13;
    width: 43vw;
    height: 100vh;
    overflow: hidden;
    pointer-events: none;
    opacity: 0;
    transform: translateX(78px) skewX(-8deg) scale(0.94);
    transition:
      opacity 0.35s ease,
      transform 0.5s cubic-bezier(0.22, 1, 0.36, 1);
    will-change: transform, opacity;
    backface-visibility: hidden;
  }

  .sc-main-portrait-shell.revealed {
    opacity: 1;
    transform: translateX(0) skewX(-8deg) scale(1);
  }

  .sc-main-portrait {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top right;
    transform: skewX(8deg) scale(1.08);
    transform-origin: top right;
  }

  .sc-reveal-panel {
    position: absolute;
    top: 10vh;
    left: 6vw;
    width: 88vw;
    height: 80vh;
    z-index: 12;
    pointer-events: none;
    background: linear-gradient(180deg, rgb(255 255 255 / 0.98) 0%, rgb(255 255 255 / 0.98) 100%);
    clip-path: polygon(0 0, 100% 0, calc(100% - 88px) 100%, 0 100%);
    box-shadow:
      0 0 0 2px rgb(255 255 255 / 0.18),
      18px 0 0 rgb(217 35 35 / 0.82),
      28px 0 0 rgb(255 255 255 / 0.26);
    opacity: 0;
    transform: translateX(-120px) rotate(-14deg) scaleX(0.72);
    transform-origin: left bottom;
    transition:
      opacity 0.3s ease,
      transform 0.46s cubic-bezier(0.22, 1, 0.36, 1);
    will-change: transform, opacity;
    backface-visibility: hidden;
  }

  .sc-reveal-panel.revealed {
    opacity: 0.97;
    transform: translateX(0) rotate(-4deg) scaleX(1);
  }

  .sc-reveal-panel:not(.revealed) .panel-inner,
  .sc-reveal-panel:not(.revealed) .back-hint,
  .sc-reveal-panel:not(.revealed) :global(a) {
    pointer-events: none;
  }

  .sc-reveal-panel::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 8px;
    background: var(--red);
    clip-path: inherit;
    z-index: 2;
  }

  .panel-inner {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    padding: 2.2rem 3rem;
    transform: rotate(4deg);
    transform-origin: center;
    pointer-events: none;
  }

  .content {
    width: min(820px, 74%);
    margin-left: 3vw;
    color: #111;
    pointer-events: none;
  }

  .content :global(a) {
    pointer-events: auto;
  }

  .heading {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 22px;
  }

  .screen-head {
    position: relative;
    display: inline-block;
    margin: 0 0 1.2rem;
  }

  .screen-head::after {
    content: '';
    position: absolute;
    left: -6px;
    bottom: -6px;
    height: 8px;
    width: 105%;
    background: var(--red);
    transform: skewX(-24deg);
  }

  .ransom {
    display: inline-block;
    white-space: nowrap;
    font-size: clamp(32px, 3.6vw, 54px);
  }

  .ransom.compact {
    font-size: clamp(26px, 2.6vw, 40px);
  }

  .ransom :global(.ch) {
    display: inline-block;
    line-height: 1;
    padding: 0 0.01em;
    font-family: 'Archivo Black', 'Arial Black', Impact, sans-serif;
  }

  .ransom :global(.ch.box) {
    background: var(--black);
    color: var(--white);
    padding: 0.02em 0.08em;
    margin: 0 0.03em;
  }

  .ransom :global(.ch.boxw) {
    background: var(--white);
    color: var(--black);
    padding: 0.02em 0.08em;
    margin: 0 0.03em;
  }

  .ransom :global(.ch.red) {
    color: var(--red);
    text-shadow: 1px 1px 0 var(--black);
  }

  .back-hint {
    align-self: flex-start;
    margin-top: 0.6rem;
    pointer-events: auto;
    font-family: inherit;
    border: 0;
    cursor: pointer;
    font-size: 12px;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    background: var(--black);
    color: var(--white);
    padding: 4px 10px;
    transform: rotate(-2deg);
    font-weight: 700;
    text-decoration: none;
    clip-path: polygon(0 0, 100% 0, calc(100% - 8px) 100%, 0 100%);
  }

  .back-hint:hover {
    background: var(--red);
  }

  .status-row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem;
    margin: -0.5rem 0 0.9rem;
  }

  .status-tag {
    font-family: 'Roboto Mono', monospace;
    font-size: 0.62rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    padding: 0.32rem 0.65rem;
    border: 2px solid var(--black);
    color: var(--black);
    background: var(--white);
    transform: skewX(-10deg);
    box-shadow: 0.2rem 0.2rem 0 var(--red);
  }

  .status-tag:first-child::before {
    content: '';
    display: inline-block;
    width: 6px;
    height: 6px;
    background: var(--red);
    margin-right: 0.5rem;
    vertical-align: middle;
    box-shadow: 0 0 6px var(--red);
  }

  .paper {
    display: flow-root;
    background: var(--white);
    color: #111;
    padding: 1.35rem 1.6rem;
    transform: rotate(0.6deg);
    clip-path: polygon(0 4%, 2% 0, 100% 0, 100% 94%, 98% 100%, 0 100%);
    box-shadow: 8px 8px 0 rgb(0 0 0 / 0.55);
    font-size: clamp(0.82rem, 0.95vw, 0.96rem);
    line-height: 1.5;
  }

  .paper :global(p) {
    margin: 0 0 0.75rem;
  }

  .paper :global(p:last-child) {
    margin-bottom: 0;
  }

  .photo {
    position: relative;
    float: right;
    width: min(190px, 34%);
    margin: 0 0 0.6rem 1.2rem;
    padding: 9px;
    border: 3px solid var(--black);
    background: var(--white);
    transform: rotate(-3deg);
    box-shadow: 0.6rem 0.6rem 0 var(--red);
  }

  .photo img {
    display: block;
    width: 100%;
    pointer-events: none;
    filter: contrast(1.05);
  }

  .photo figcaption {
    margin-top: 0.45rem;
    text-align: right;
    font-family: 'Roboto Mono', monospace;
    font-size: 0.56rem;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: var(--black);
  }

  .frame-star {
    position: absolute;
    width: 2.4rem;
    right: -1rem;
    top: -1rem;
    fill: #f4c300;
    stroke: var(--black);
    stroke-width: 7;
    paint-order: stroke;
    transform: rotate(14deg);
  }

  .reg-mark {
    position: absolute;
    width: 12px;
    height: 12px;
    z-index: 2;
  }

  .reg-mark::before,
  .reg-mark::after {
    content: '';
    position: absolute;
    background: var(--black);
  }

  .reg-mark::before {
    width: 100%;
    height: 2px;
    top: 50%;
    left: 0;
    transform: translateY(-50%);
  }

  .reg-mark::after {
    width: 2px;
    height: 100%;
    left: 50%;
    top: 0;
    transform: translateX(-50%);
  }

  .reg-mark.tl { top: -6px; left: -6px; }
  .reg-mark.tr { top: -6px; right: -6px; }
  .reg-mark.bl { bottom: -6px; left: -6px; }
  .reg-mark.br { bottom: -6px; right: -6px; }

  .sc-bar {
    position: relative;
    width: 45vw;
    height: 64px;
    transition: height 0.3s cubic-bezier(0.22, 1, 0.36, 1);
    background: var(--black);
    cursor: pointer;
    pointer-events: all;
    clip-path: polygon(0 0, 100% 0, calc(100% - 14px) 100%, 0 100%);
    box-shadow: 0 6px 24px rgb(13 13 13 / 0.65);
    z-index: 1;
  }

  .sc-bar-outer {
    position: relative;
    flex-shrink: 0;
    transform: translateX(-100%);
    transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .sc-bar-outer.active .sc-bar,
  .sc-bar-outer.active .sc-bar-red {
    height: 90px;
  }

  .sc-bar-outer.mounted {
    transform: translateX(0);
  }

  .sc-bar-outer:nth-child(1) { transition-delay: 0ms; }
  .sc-bar-outer:nth-child(2) { transition-delay: 80ms; }
  .sc-bar-outer:nth-child(3) { transition-delay: 160ms; }

  .sc-bar-red {
    position: absolute;
    top: 0;
    left: 0;
    width: 45vw;
    height: 64px;
    background: var(--red);
    clip-path: polygon(50% 0, 100% 0, 100% 100%, calc(50% - 10px) 100%);
    transform: translateY(-7px);
    opacity: 0;
    transition: opacity 0.2s ease;
    z-index: 0;
    pointer-events: none;
  }

  .sc-bar-outer.active .sc-bar-red {
    opacity: 1;
  }

  .sc-bar-fill {
    position: absolute;
    inset: 0;
    width: 100%;
    background: #fff;
    clip-path: polygon(100% 0, 100% 0, calc(100% - 32px) 100%, calc(100% - 32px) 100%);
    transition: clip-path 0.35s cubic-bezier(0.22, 1, 0.36, 1);
    z-index: 0;
  }

  .sc-bar-outer.active .sc-bar-fill {
    clip-path: polygon(22% 0, 100% 0, calc(100% - 14px) 100%, calc(22% + 138px) 100%);
  }

  .sc-bar-shade {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 73%;
    width: 6%;
    background: linear-gradient(90deg, rgb(13 13 13 / 0.15) 0%, rgb(13 13 13 / 0) 100%);
    z-index: 1;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.35s ease;
  }

  .sc-bar-outer.active .sc-bar-shade {
    opacity: 1;
  }

  .sc-bar::after {
    content: '';
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 6px;
    background: linear-gradient(180deg, rgb(13 13 13 / 0) 0%, rgb(13 13 13 / 0.55) 100%);
    z-index: 10;
    pointer-events: none;
  }

  .sc-bar-content {
    position: relative;
    z-index: 2;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 20px;
  }

  .sc-main {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding-left: 78px;
  }

  .sc-main-top {
    display: flex;
    align-items: center;
  }

  .sc-label {
    font-family: var(--font-family-display);
    font-size: clamp(20px, 2.2vw, 30px);
    letter-spacing: 4px;
    line-height: 1;
    color: rgb(255 255 255 / 0.85);
    transition: color 0.2s ease;
    user-select: none;
  }

  .sc-bar-outer.active .sc-label {
    color: var(--black);
  }

  .sc-char {
    position: absolute;
    top: 0;
    left: 110px;
    height: 100%;
    width: auto;
    max-width: 160px;
    object-fit: cover;
    object-position: top;
    pointer-events: none;
    z-index: 3;
    clip-path: polygon(20px 0%, 100% 0%, calc(100% - 20px) 100%, 0% 100%);
  }

  .sc-footer {
    position: absolute;
    left: 50%;
    bottom: 26px;
    z-index: 15;
    opacity: 0;
    transform: translateX(-50%) translateY(14px);
    transition: opacity 0.4s ease 0.3s, transform 0.4s ease 0.3s;
    pointer-events: none;
  }

  .sc-footer.mounted {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }

  .sc-footer-keys {
    display: flex;
    flex-direction: row;
    align-items: flex-end;
    gap: 8px;
    padding: 3px 7px;
    background: rgb(0 0 0 / 0.4);
    border: 1px solid rgb(255 255 255 / 0.25);
    clip-path: polygon(0 0, 100% 0, calc(100% - 10px) 100%, 0 100%);
  }

  .sc-footer-row {
    display: flex;
    align-items: center;
    gap: 6px;
    font-family: 'Roboto Mono', monospace;
    font-size: 10px;
    letter-spacing: 0.12em;
    color: rgb(255 255 255 / 0.82);
    white-space: nowrap;
  }

  .sc-footer-key {
    display: inline-block;
    padding: 2px 6px;
    background: var(--white);
    color: var(--black);
    font-weight: 700;
    transform: skewX(-8deg);
  }

  @media (max-width: 820px) {
    .sc-bar,
    .sc-bar-red {
      width: 72vw;
    }

    .sc-char {
      left: 48px;
    }

    .sc-main {
      padding-left: 42px;
    }

    .sc-label {
      font-size: 18px;
      letter-spacing: 2px;
    }

    .sc-reveal-panel {
      top: 8vh;
      left: 3vw;
      width: 94vw;
      height: 84vh;
      clip-path: polygon(0 0, 100% 0, calc(100% - 32px) 100%, 0 100%);
    }

    .panel-inner {
      padding: 1.2rem 0.9rem;
      align-items: flex-start;
      overflow-y: auto;
      pointer-events: auto;
      scrollbar-width: thin;
    }

    .content {
      width: 86%;
      margin-left: 0;
      padding-bottom: 1.5rem;
    }

    .heading {
      gap: 10px;
    }

    .ransom {
      font-size: 30px;
    }

    .ransom.compact {
      font-size: 20px;
    }

    .back-hint {
      margin-top: 0;
      font-size: 9px;
      padding: 2px 6px;
    }

    .status-row {
      gap: 0.4rem;
      margin-bottom: 0.7rem;
    }

    .status-tag {
      font-size: 0.54rem;
      padding: 0.22rem 0.45rem;
    }

    .paper {
      padding: 1rem;
      font-size: 0.7rem;
      line-height: 1.42;
    }

    .photo {
      float: none;
      width: min(130px, 52%);
      margin: 0 0 0.8rem;
    }

    .cv {
      font-size: 0.8rem;
      padding: 0.5rem 0.9rem;
    }

    .sc-main-portrait-shell {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .sc-dim,
    .sc-reveal-panel,
    .sc-main-portrait-shell {
      transition: none;
    }

    .reveal-content {
      animation: none;
    }
  }
</style>
