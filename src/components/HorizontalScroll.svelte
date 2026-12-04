<script lang="ts">
  import { onMount } from 'svelte'

  type TrackItem = {
    id: string
    slot: string
    eyebrow: string
    img: string
    ratio: string
    href: string
  }

  type ColVariant = 'large-img' | 'flip'
  type SpacerSize = 'full' | 'half' | 'quarter'

  const items: Record<string, TrackItem> = {
    h1: {
      id: '01',
      slot: 'is-home-1',
      eyebrow: 'Mastermind Puzzle Game · 2025-09-28',
      img: '/assets/lab/mastermind-solid.png',
      ratio: '1 / 1',
      href: 'https://mastermind-solid.vercel.app',
    },
    h2: {
      id: '02',
      slot: 'is-home-2',
      eyebrow: 'Plugin-based Music Player · 2025-10-30',
      img: '/assets/lab/rust-echo-music.png',
      ratio: '1804 / 1354',
      href: 'https://github.com/kino14910/RustEchoMusic',
    },
    h3: {
      id: '03',
      slot: 'is-home-3',
      eyebrow: 'Hotel Booking Platform · 2026-02-21',
      img: '/assets/lab/the-wild-oasis-client.png',
      ratio: '1967 / 1337',
      href: 'https://the-wild-oasis-client-kino.vercel.app',
    },
    h4: {
      id: '04',
      slot: 'is-home-4',
      eyebrow: 'Booking Admin Dashboard · 2026-03-01',
      img: '/assets/lab/the-wild-oasis.png',
      ratio: '1334 / 1151',
      href: 'https://the-wild-oasis-kino.vercel.app',
    },
    h5: {
      id: '05',
      slot: 'is-home-5',
      eyebrow: 'Interactive Portfolio · 2026-03-06',
      img: '/assets/lab/kino-motion.png',
      ratio: '2559 / 1345',
      href: 'https://kinomotion.pages.dev',
    },
    h6: {
      id: '06',
      slot: 'is-home-6',
      eyebrow: 'Embers Calculator · 2026-09-28',
      img: '/assets/lab/cy3-embers-calc.png',
      ratio: '2346 / 1341',
      href: 'https://cy3-embers-calc.1491037864qq.workers.dev',
    },
    h7: {
      id: '07',
      slot: 'is-home-7',
      eyebrow: 'Modding Community Wiki · 2026-11-04',
      img: '/assets/lab/sts2-mod-wiki.png',
      ratio: '1926 / 1339',
      href: 'https://sts2-mod-wiki.vercel.app/cards',
    },
    h8: {
      id: '08',
      slot: 'is-home-8',
      eyebrow: 'Electron Plugin Host · 2026-11-20',
      img: '/assets/lab/kem.png',
      ratio: '1256 / 886',
      href: 'https://github.com/kino14910/kem',
    },
  }

  let wrapperEl: HTMLElement
  let cardsEl: HTMLElement
  let reducedMode = $state(false)
  let readyMode = $state(false)

  onMount(() => {
    let cancelled = false
    let dispose: (() => void) | undefined

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      reducedMode = true
      return
    }

    ;(async () => {
      const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ])
      if (cancelled || !wrapperEl || !cardsEl) return
      gsap.registerPlugin(ScrollTrigger)

      let distance = 0
      let passedEnd = false

      const measure = () => {
        distance = Math.max(0, cardsEl.scrollWidth - window.innerWidth)
        wrapperEl.style.height = `${distance + window.innerHeight}px`
        if (passedEnd) cardsEl.style.transform = `translate3d(${-distance}px, 0, 0)`
        ScrollTrigger.refresh()
      }

      const trigger = ScrollTrigger.create({
        trigger: wrapperEl,
        start: 'top bottom',
        end: 'bottom bottom',
        invalidateOnRefresh: true,
        onUpdate: self => {
          cardsEl.style.transform = `translate3d(${-self.progress * distance}px, 0, 0)`
        },
        onLeave: () => {
          passedEnd = true
        },
        onEnterBack: () => {
          passedEnd = false
        },
      })

      readyMode = true
      const intro = gsap.timeline({
        scrollTrigger: {
          trigger: wrapperEl,
          start: 'top 75%',
          once: true,
        },
      })
      intro.fromTo(
        gsap.utils.toArray<HTMLElement>('.card', cardsEl),
        { x: 190, opacity: 0 },
        { x: 0, opacity: 1, duration: 1, stagger: 0.12, ease: 'power3.out' },
      )

      measure()
      window.addEventListener('resize', measure)
      document.fonts?.ready.then(() => {
        if (!cancelled) measure()
      })

      dispose = () => {
        trigger.kill()
        intro.scrollTrigger?.kill()
        intro.kill()
        window.removeEventListener('resize', measure)
        cardsEl.style.transform = ''
        wrapperEl.style.height = ''
      }
    })()

    return () => {
      cancelled = true
      dispose?.()
    }
  })
</script>

<section
  class={['wrapper', { reduced: reducedMode, ready: readyMode }]}
  bind:this={wrapperEl}
  aria-label="Horizontal scroll showcase"
>
  <div class="viewport">
    <div class="cards" bind:this={cardsEl}>
      <div class="horizontal-grid-col">
        {@render horizontalItemW(items.h1)}
        {@render horizontalItemW(items.h2)}
      </div>
      {@render horizontalGridSpacer('full')}
      <div class="horizontal-grid-col is-large-img is-pull">
        {@render horizontalItemW(items.h3)}
        {@render horizontalCallout('is-text-callout callout-1')}
      </div>
      {@render horizontalGridSpacer('full')}
      <div class="horizontal-grid-col is-flip is-pull">
        {@render horizontalItemW(items.h4)}
        {@render horizontalItemW(items.h5)}
      </div>
      {@render horizontalGridSpacer('half')}
      <div class="horizontal-grid-col">
        {@render horizontalItemW(items.h6)}
        {@render horizontalCallout('is-text-callout is-home-callout-2')}
      </div>
      {@render horizontalGridSpacer('half')}
      <div class="horizontal-grid-col">
        {@render horizontalItemW(items.h7)}
        {@render horizontalItemW(items.h8)}
      </div>
    </div>
  </div>
</section>

{#snippet horizontalGridSpacer(size: SpacerSize = 'full')}
  <div class={['horizontal-grid-spacer', `is-${size}`]} aria-hidden="true"></div>
{/snippet}

{#snippet horizontalCallout(slot: string)}
  <div class={['horizontal-item-w', slot]}>
    <div class="horizontal-item-layout">
      <div class="horizontal-item-text-layout">
        {#if slot.includes('callout-1')}
          <div class="horizontal-item-text">
            It doesn’t matter <span class="span-green-off-white-1">where</span> you start, it’s <span
              class="span-green-off-white-1">how</span
            > you progress from there.
          </div>
        {:else}
          <div class="horizontal-item-text c-dark-green-tint-1">
            Since I was 17 years old and had my first experience with programming, I’ve worked
            tirelessly to make that dream come true.
          </div>
        {/if}
      </div>
    </div>
  </div>
{/snippet}

{#snippet horizontalItemW(item: TrackItem)}
  <div class={['horizontal-item-w', item.slot]}>
    <div class="horizontal-item-layout">
      <div class="eyebrow-w"><span class="text-eyebrow">{item.eyebrow}</span></div>
      <div class="horizontal-item-img-w" style:--ratio={item.ratio}>
        <a
          class="horizontal-item-link"
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${item.eyebrow} — open repository on GitHub`}
        >
          <img class="card" src={item.img} alt={item.eyebrow} loading="lazy" />
        </a>
      </div>
    </div>
  </div>
{/snippet}

<style>
  .wrapper {
    position: relative;
    width: 100%;
  }

  .viewport {
    position: sticky;
    top: 0;
    z-index: 2;
    display: flex;
    flex-direction: column;
    justify-content: center;
    width: 100%;
    height: 100vh;
    overflow: hidden;
    background:
      radial-gradient(ellipse 70% 60% at 20% 20%, rgb(230 0 18 / 0.14), transparent 70%),
      repeating-linear-gradient(
        -45deg,
        transparent 0 54px,
        rgb(255 255 255 / 0.03) 54px 56px
      ),
      var(--bg-color);
  }

  :global(html:not(.theme-dark)) .viewport {
    background:
      radial-gradient(ellipse 70% 60% at 20% 20%, rgb(255 31 109 / 0.16), transparent 70%),
      repeating-linear-gradient(
        -45deg,
        transparent 0 54px,
        rgb(27 20 38 / 0.04) 54px 56px
      ),
      var(--bg-color);
  }

  .cards {
    --gap: 1.25rem;
    --grid-spacer: 31.51vh;

    display: flex;
    flex: none;
    align-items: flex-start;
    box-sizing: border-box;
    width: max-content;
    height: 100vh;
    padding: 7vh var(--gap) calc(var(--gap) * 2) 75vw;
    will-change: transform;
  }

  .horizontal-grid-spacer {
    flex: none;
    width: var(--grid-spacer);
    pointer-events: auto;
  }

  .horizontal-grid-spacer.is-half {
    width: calc(var(--grid-spacer) * 0.5);
  }

  .horizontal-grid-spacer.is-quarter {
    width: calc(var(--grid-spacer) * 0.25);
  }

  .horizontal-grid-col {
    display: flex;
    flex: none;
    flex-flow: column;
    justify-content: flex-start;
    align-items: flex-start;
    width: auto;
    height: 100%;
  }

  .horizontal-grid-col.is-large-img {
    flex-flow: column-reverse;
    gap: 1rem;
  }

  .horizontal-grid-col.is-flip {
    flex-flow: column-reverse;
  }

  .horizontal-grid-col.is-pull {
    margin-top: -7rem;
  }

  .horizontal-item-w {
    position: relative;
    flex: 0 0 auto;
  }

  .horizontal-item-w.is-home-2 {
    margin-top: auto;
    margin-bottom: 8.42vh;
    left: 14.42vh;
  }

  .horizontal-item-w.is-home-3 {
    margin-top: auto;
  }

  .horizontal-item-w.is-home-4 {
    
  }

  .horizontal-item-w.is-home-5 {
    margin-top: auto;
    margin-bottom: 18.17vh;
    left: calc(var(--grid-spacer) * -1);
  }

  .horizontal-item-w.is-home-6 {
    margin-top: auto;
    margin-bottom: 1.17vh;
  }

  .horizontal-item-w.is-home-7 {
    margin-top: 8vh;
    margin-bottom: auto;
  }

  .horizontal-item-w.is-home-8 {
    margin-top: 4vh;
    left: calc(var(--grid-spacer) * 0.5);
  }

  .horizontal-item-w.is-text-callout {
    max-width: 17.375rem;
  }

  .horizontal-item-w.callout-1 {
    margin-top: 12.5rem;
  }

  .horizontal-item-w.is-home-callout-2 {
    max-width: 30rem;
    margin-top: auto;
    margin-bottom: 5.67vh;
  }

  .horizontal-item-text-layout {
    display: flex;
    flex-flow: column;
    gap: var(--gap);
  }

  .horizontal-item-text {
    font-family: var(--font-family-display);
    font-size: 1.5rem;
    line-height: 0.946;
    letter-spacing: 0.05rem;
    color: var(--text-secondary);
  }

  .horizontal-item-text.c-dark-green-tint-1 {
    color: var(--text-secondary);
    opacity: 0.8;
  }

  .span-green-off-white-1 {
    color: var(--p5-red);
  }

  .horizontal-item-layout {
    display: flex;
    flex-flow: column;
    gap: var(--gap);
  }

  .eyebrow-w {
    display: flex;
    gap: calc(var(--gap) * 0.5);
    overflow: clip;
  }

  .text-eyebrow {
    font-family: var(--font-family-sans-code);
    font-size: 0.625rem;
    font-weight: 700;
    line-height: 1;
    text-transform: uppercase;
    color: var(--text-secondary);
    white-space: nowrap;
    transition: color 0.2s ease;
  }

  .horizontal-item-img-w {
    display: block;
    overflow: hidden;
    aspect-ratio: var(--ratio);
  }

  .horizontal-item-link {
    display: block;
    width: 100%;
    height: 100%;
    cursor: pointer;
  }

  .horizontal-item-link:focus-visible {
    outline: 2px solid var(--p5-red);
    outline-offset: 4px;
  }

  .horizontal-item-w.is-home-1 .horizontal-item-img-w {
    width: 30.4vh;
  }

  .horizontal-item-w.is-home-2 .horizontal-item-img-w {
    width: 45.16vh;
  }

  .horizontal-item-w.is-home-3 .horizontal-item-img-w {
    width: 48.58vh;
  }

  .horizontal-item-w.is-home-4 .horizontal-item-img-w {
    width: 48.1vh;
  }

  .horizontal-item-w.is-home-5 .horizontal-item-img-w {
    width: 26.38vh;
  }

  .horizontal-item-w.is-home-6 .horizontal-item-img-w {
    width: 65.66vh;
  }

  .horizontal-item-w.is-home-7 .horizontal-item-img-w {
    width: 44.89vh;
  }

  .horizontal-item-w.is-home-8 .horizontal-item-img-w {
    width: 73.14vh;
  }

  .card {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    user-select: none;
    transition: filter 0.35s ease;
  }

  .horizontal-item-link:hover .card {
    filter: brightness(1.1) saturate(1.06);
  }

  .horizontal-item-w:has(.horizontal-item-link:hover) .text-eyebrow {
    color: var(--p5-red);
  }

  .wrapper:not(.ready):not(.reduced) .card {
    opacity: 0;
  }

  .wrapper.reduced .viewport {
    position: static;
    height: auto;
    padding-block: 3rem;
  }

  .wrapper.reduced .cards {
    flex-flow: column;
    width: 100%;
    height: auto;
    gap: 5rem;
    overflow-x: auto;
    padding: var(--gap);
  }

  .wrapper.reduced .horizontal-grid-col {
    height: auto;
  }

  .wrapper.reduced .horizontal-grid-spacer {
    display: none;
  }

  .wrapper.reduced .horizontal-item-w.callout-1 {
    margin-top: 0;
  }

  @media screen and (max-width: 991px) {
    .cards {
      flex-flow: column;
      width: 100%;
      height: auto;
      gap: 5rem;
      padding: var(--gap);
    }

    .horizontal-grid-col {
      height: auto;
    }

    .horizontal-grid-spacer {
      display: none;
    }

    .horizontal-item-w {
      left: 0 !important;
      margin: 0 !important;
    }

    .horizontal-item-img-w {
      width: 78vw !important;
      max-width: 100%;
    }
  }
</style>
