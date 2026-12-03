<script lang="ts">
  import { SvelteMap } from 'svelte/reactivity'
  import type { Attachment } from 'svelte/attachments'

  const imageCount = 10
  let imgs = $state(
    Array.from({ length: imageCount }, (_, i) => `/assets/pokers/poker${i}.webp`),
  )
  let imgIndex = $state(5)
  let transformDatas = [
    'rotate(-10deg)',
    'rotate(-6deg) translate(35%, -12%)',
    'rotate(-2deg) translate(65%, -19%)',
    'rotate(2deg) translate(95%, -26%)',
    'rotate(6deg) translate(125%, -23%)',
  ]
  let cards = $state([
    {
      id: 0,
      nums: 0,
      src: imgs[4],
      transitioning: true,
      dragging: false,
      offsetX: 0,
      offsetY: 0,
    },
    {
      id: 1,
      nums: 1,
      src: imgs[3],
      transitioning: true,
      dragging: false,
      offsetX: 0,
      offsetY: 0,
    },
    {
      id: 2,
      nums: 2,
      src: imgs[2],
      transitioning: true,
      dragging: false,
      offsetX: 0,
      offsetY: 0,
    },
    {
      id: 3,
      nums: 3,
      src: imgs[1],
      transitioning: true,
      dragging: false,
      offsetX: 0,
      offsetY: 0,
    },
    {
      id: 4,
      nums: 4,
      src: imgs[0],
      transitioning: true,
      dragging: false,
      offsetX: 0,
      offsetY: 0,
    },
  ])

  // $inspect(cards[1].offsetX)

  let cardElements = new SvelteMap<number, HTMLElement>()
  let container: HTMLElement | null

  function cardRef(id: number): Attachment {
    return (el) => {
      cardElements.set(id, el as HTMLElement)
      return () => {
        cardElements.delete(id)
      }
    }
  }

  let activeCardId: number | null

  function handlePointerDown(e: PointerEvent, cardId: number) {
    activeCardId = cardId
    const card = cards.find(c => c.id === cardId)
    const draggingCard = cardElements.get(cardId)
    if (card && draggingCard && container) {
      draggingCard.setPointerCapture(e.pointerId)
      card.dragging = true
      card.transitioning = false

      const cardRect = draggingCard.getBoundingClientRect()
      const containerRect = container.getBoundingClientRect()

      card.offsetX = e.clientX - containerRect.x - cardRect.width / 2
      card.offsetY = e.clientY - containerRect.y - cardRect.height / 2
    }
  }

  function handlePointerMove(e: PointerEvent) {
    if (activeCardId === null) return
    const card = cards.find(c => c.id === activeCardId)
    const draggingCard = cardElements.get(activeCardId)
    if (!(card && card.dragging && draggingCard && container)) return
    const cardRect = draggingCard.getBoundingClientRect()
    const containerRect = container.getBoundingClientRect()
    card.offsetX = e.clientX - containerRect.x - cardRect.width / 2
    card.offsetY = e.clientY - containerRect.y - cardRect.height / 2
  }

  function handlePointerUp(e?: PointerEvent) {
    if (activeCardId === null) return
    const draggingCard = cardElements.get(activeCardId)
    if (e && draggingCard?.hasPointerCapture(e.pointerId)) {
      draggingCard.releasePointerCapture(e.pointerId)
    }
    const card = cards.find(c => c.id === activeCardId)
    if (card) {
      card.dragging = false
      card.transitioning = true
      card.offsetX = 0
      card.offsetY = 0
    }
    activeCardId = null
  }

  function move() {
    for (let card of cards) {
      let newNums = card.nums + 1

      if (newNums >= transformDatas.length) {
        card.nums = 0
        card.transitioning = false
        card.src = imgs[imgIndex]
        imgIndex = (imgIndex + 1) % imgs.length
      } else {
        card.nums = newNums
        card.transitioning = true
      }
    }
  }

  // 响应式扑克牌 srcset：480w（2x 桌面）、320w（移动端）、640w（回退）
  function pokerSrcset(src: string) {
    const base = src.replace(/\.webp$/, '')
    return `${base}-480w.webp 480w, ${base}-320w.webp 320w, ${src} 640w`
  }
</script>

<main
  class="home-photos"
  onpointermove={handlePointerMove}
  onpointerup={handlePointerUp}
  onpointercancel={handlePointerUp}
>
  <div class="home-photos-container">
    <h4 class="title">POKER</h4>
    <div class="home-photos-plates" bind:this={container}>
      {#each cards as card, index (card.id)}
        <div
          class={['poker', { dragging: card.dragging }]}
          role="img"
          style:--poker-transform={transformDatas[card.nums]}
          style:z-index={card.nums}
          style:transform={card.dragging
            ? `translate(${card.offsetX}px, ${card.offsetY}px) scale(1.2)`
            : 'var(--poker-transform)'}
          style:transition={card.transitioning && !card.dragging
            ? 'transform 0.3s ease'
            : 'none'}
          onpointerdown={e => handlePointerDown(e, card.id)}
          {@attach cardRef(card.id)}
        >
          <img
            src={card.src}
            alt="Poker Card"
            loading="lazy"
            decoding="async"
            srcset={pokerSrcset(card.src)}
            sizes="(max-width: 520px) 160px, 240px"
          />
        </div>
      {/each}
      <div
        class="poker-top"
        onclick={move}
        onkeydown={e => (e.key === 'Enter' || e.key === ' ') && move()}
        role="button"
        tabindex="0"
        aria-label="Next Card"
        data-sfx-hover="off"
        data-sfx-click="/assets/pokers/card_draw.wav"
      >
        <img
          src="/assets/pokers/poker-back.webp"
          alt="Poker Card Back"
          loading="lazy"
          decoding="async"
          srcset="/assets/pokers/poker-back-480w.webp 480w, /assets/pokers/poker-back-320w.webp 320w, /assets/pokers/poker-back.webp 640w"
          sizes="(max-width: 520px) 160px, 240px"
        />
        <div class="arrow-wrapper">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        </div>
      </div>
    </div>
  </div>
</main>

<style>
  .home-photos {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100dvw;
    height: 100dvh;
    isolation: isolate;
    position: relative;
    z-index: 2;
    overflow-x: clip;
  }

  :global(.theme-dark) .home-photos {
    background:
      radial-gradient(ellipse 70% 55% at 50% 45%, rgb(230 0 18 / 0.16), transparent 70%),
      repeating-linear-gradient(
        -45deg,
        transparent 0 52px,
        rgb(255 255 255 / 0.03) 52px 54px
      );
  }

  .home-photos-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: start;
    width: 45rem;
    height: 100%;
    padding-top: clamp(3rem, 9vh, 5.5rem);
    box-sizing: border-box;
  }

  .title {
    display: block;
    font-size: clamp(5rem, 12vw, 11rem);
    font-family: var(--font-family-display);
    font-weight: 400;
    letter-spacing: 0.06em;
    line-height: 0.82;
    text-transform: uppercase;
    transform: rotate(-2deg) skewX(-8deg);
    color: transparent;
    -webkit-text-stroke: 0.035em var(--p5-ink);
    text-shadow: 0.06em 0.06em 0 var(--p5-red);
    user-select: none;
  }

  :global(.theme-dark) .title {
    color: var(--p5-white);
    -webkit-text-stroke: 0.025em var(--p5-black);
    text-shadow:
      0.05em 0.05em 0 var(--p5-red),
      0.1em 0.1em 0 var(--p5-white);
  }

  .home-photos-plates {
    position: relative;
    width: 45rem;
    height: 25rem;
    margin-top: clamp(4rem, 9vh, 6.5rem);
    margin-bottom: 1rem;
  }

  .poker,
  .poker-top {
    user-select: none;
    position: absolute;
    width: 20rem;
    height: 26rem;
    border: 0.2rem solid var(--p5-ink);
    border-radius: 1rem;
    background-color: var(--p5-white);
    transform-origin: bottom left;
    overflow: hidden;
    transform: var(--poker-transform);
    box-shadow: 0.5rem 0.5rem 0 var(--dd-pink);
  }

  :global(.theme-dark) .poker,
  :global(.theme-dark) .poker-top {
    border-color: var(--p5-white);
    box-shadow: 0.55rem 0.55rem 0 var(--p5-red);
  }

  .poker:hover {
    transform: var(--poker-transform) translateY(-50px);
  }

  .poker.dragging {
    position: absolute;
    cursor: grabbing;
    z-index: 1000 !important;
  }

  .poker img {
    position: relative;
    width: 100%;
    height: 100%;
    object-fit: fill;
    pointer-events: none;
  }

  .poker-top {
    background-color: var(--p5-red);
    border-color: var(--p5-ink);
    cursor: pointer;
    z-index: 9;
    display: flex;
    justify-content: center;
    align-items: center;
    transform: rotate(6deg) translate(125%, -23%);

    & img {
      position: relative;
      width: 100%;
      height: 100%;
      object-fit: fill;
      pointer-events: none;
    }
  }

  .arrow-wrapper {
    position: absolute;
    width: 3rem;
    height: 3rem;
    background-color: var(--dd-yellow);
    color: var(--dd-ink);
    border: 0.18rem solid var(--dd-ink);
    animation: arrow-move 1.5s infinite ease-in-out;
    filter: drop-shadow(0.2rem 0.2rem 0 var(--dd-pink));
  }

  :global(.theme-dark) .arrow-wrapper {
    background-color: var(--p5-white);
    color: var(--p5-black);
    border-color: var(--p5-red);
    filter: drop-shadow(0.22rem 0.22rem 0 var(--p5-red));
  }

  @keyframes arrow-move {
    0%,
    100% {
      transform: translateX(0);
      opacity: 0.6;
    }
    50% {
      transform: translateX(15px);
      opacity: 0.9;
    }
  }

  .arrow-wrapper svg {
    width: 100%;
    height: 100%;
  }

  @media screen and (max-width: 520px) {
    .home-photos {
      height: 60dvh;
    }
    .home-photos-container,
    .home-photos-plates {
      width: 23rem;
    }
    .poker,
    .poker-top {
      width: 10rem;
      height: 13rem;
    }
  }
</style>
