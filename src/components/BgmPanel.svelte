<script lang='ts'>
  import { onMount } from 'svelte'
  import bgmUrl from '@/assets/bgm.mp3'

  const STATE_KEY = 'p5-bgm-enabled'
  const VOLUME_KEY = 'p5-bgm-volume'
  const DEFAULT_VOLUME = 0.45
  const FADE_MS = 450

  let audioEl: HTMLAudioElement
  let isPlaying = $state(false)
  let volume = $state(DEFAULT_VOLUME)
  let fadeRaf = 0
  let autoStartPending = false

  function clampVolume(value: number) {
    return Math.min(1, Math.max(0, value))
  }

  function persist() {
    try {
      localStorage.setItem(STATE_KEY, isPlaying ? '1' : '0')
      localStorage.setItem(VOLUME_KEY, String(volume))
    } catch {}
  }

  function stopFade() {
    if (fadeRaf) {
      cancelAnimationFrame(fadeRaf)
      fadeRaf = 0
    }
  }

  function fadeTo(target: number, done?: () => void) {
    if (!audioEl) return
    stopFade()

    const start = audioEl.volume
    const diff = target - start
    const begin = performance.now()

    const tick = (now: number) => {
      const progress = Math.min(1, (now - begin) / FADE_MS)
      audioEl.volume = start + diff * progress
      if (progress < 1) {
        fadeRaf = requestAnimationFrame(tick)
        return
      }
      fadeRaf = 0
      done?.()
    }

    fadeRaf = requestAnimationFrame(tick)
  }

  async function startMusic() {
    if (!audioEl) return
    stopFade()
    audioEl.volume = 0

    try {
      await audioEl.play()
      fadeTo(volume)
      isPlaying = true
      autoStartPending = false
      persist()
    } catch {
      isPlaying = false
      persist()
    }
  }

  function stopMusic() {
    if (!audioEl) return
    fadeTo(0, () => {
      audioEl.pause()
      audioEl.currentTime = 0
      isPlaying = false
      persist()
    })
  }

  function toggleMusic() {
    if (isPlaying) stopMusic()
    else void startMusic()
  }

  function onVolumeChange(event: Event) {
    volume = Number((event.currentTarget as HTMLInputElement).value)
    if (isPlaying && audioEl) audioEl.volume = volume
    persist()
  }

  onMount(() => {
    try {
      const saved = localStorage.getItem(VOLUME_KEY)
      if (saved !== null && Number.isFinite(Number(saved))) volume = clampVolume(Number(saved))
      autoStartPending = localStorage.getItem(STATE_KEY) === '1'
    } catch {}

    const removeUnlock = () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
    const unlock = () => {
      removeUnlock()
      if (autoStartPending) void startMusic()
    }

    if (autoStartPending) {
      window.addEventListener('pointerdown', unlock, { once: true })
      window.addEventListener('keydown', unlock, { once: true })
    }

    return () => {
      stopFade()
      removeUnlock()
    }
  })
</script>

<div class='bgm-panel'>
  <audio bind:this={audioEl} loop preload='none' src={bgmUrl}></audio>
  <button
    class={['bgm-toggle', { on: isPlaying }]}
    type='button'
    onclick={(event) => {
      toggleMusic()
      event.currentTarget.blur()
    }}
    aria-label={isPlaying ? 'Disable background music' : 'Enable background music'}
  >
    {isPlaying ? 'BGM ON' : 'BGM OFF'}
  </button>

  <div class='bgm-slider-wrap' aria-label='Background music volume'>
    <span class='bgm-slider-label'>VOL</span>
    <input
      class='bgm-slider'
      type='range'
      min='0'
      max='1'
      step='0.01'
      value={volume}
      oninput={onVolumeChange}
      onkeydown={(event) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
          event.preventDefault()
        }
      }}
    />
    <span class='bgm-slider-label'>{Math.round(volume * 100)}</span>
  </div>
</div>

<style>
  .bgm-panel {
    position: fixed;
    left: clamp(10px, 3vw, 20px);
    bottom: clamp(10px, 3vw, 20px);
    z-index: 120;
    display: flex;
    align-items: center;
    gap: 0;
    background: rgb(13 13 13 / 82%);
    border: 1px solid rgb(255 255 255 / 20%);
    padding: clamp(5px, 1.5vw, 8px) clamp(6px, 2vw, 10px);
    clip-path: polygon(0 0, 100% 0, calc(100% - 10px) 100%, 0 100%);
    backdrop-filter: blur(2px);
    transition: gap 0.35s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .bgm-panel:hover,
  .bgm-panel:focus-within {
    gap: 10px;
  }

  .bgm-toggle {
    min-width: clamp(60px, 15vw, 84px);
    min-height: 44px;
    padding: clamp(6px, 1.5vw, 8px) clamp(8px, 2vw, 10px);
    border: 1px solid rgb(255 255 255 / 45%);
    background: rgb(13 13 13 / 86%);
    color: var(--p5-white);
    font-size: clamp(11px, 2.5vw, 13px);
    font-weight: 300;
    letter-spacing: 1.2px;
    cursor: pointer;
    clip-path: polygon(0 0, 100% 0, calc(100% - 8px) 100%, 0 100%);
    transition:
      transform 0.15s ease,
      background-color 0.2s ease,
      border-color 0.2s ease,
      color 0.2s ease;
    touch-action: manipulation;

    &:hover {
      transform: translateY(-1px);
    }

    &.on {
      background: var(--p5-red);
      border-color: var(--p5-red);
      color: var(--p5-white);
    }
  }

  .bgm-slider {
    width: 100%;
    accent-color: var(--p5-red);
    cursor: pointer;
  }

  .bgm-slider-wrap {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    border: 1px solid rgb(255 255 255 / 40%);
    background: rgb(13 13 13 / 80%);
    clip-path: polygon(0 0, 100% 0, calc(100% - 8px) 100%, 0 100%);
    max-width: 0;
    padding: 0;
    border-width: 0;
    opacity: 0;
    overflow: hidden;
    white-space: nowrap;
    transition: all 0.35s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .bgm-panel:hover .bgm-slider-wrap,
  .bgm-panel:focus-within .bgm-slider-wrap {
    max-width: clamp(120px, 35vw, 200px);
    padding: 6px 8px;
    border-width: 1px;
    opacity: 1;
  }

  .bgm-slider-label {
    color: var(--p5-white);
    font-size: clamp(10px, 2vw, 13px);
  }

  @media (max-width: 480px) {
    .bgm-panel {
      left: 12px;
      bottom: 12px;
    }

    .bgm-slider-wrap {
      max-width: clamp(80px, 30vw, 130px);
      padding: 6px 8px;
      border-width: 1px;
      opacity: 1;
    }

    .bgm-slider-label:first-child {
      display: none;
    }
  }
</style>
