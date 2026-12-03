type Sfx = 'hover' | 'select' | 'back'

const sources: Record<Sfx, string> = {
  hover: '/assets/sfx/hover.wav',
  select: '/assets/sfx/select.wav',
  back: '/assets/sfx/back.wav',
}

let unlocked = false
const players = new Map<string, HTMLAudioElement>()

function arm() {
  if (typeof window === 'undefined' || unlocked) return
  const unlock = () => {
    unlocked = true
  }
  window.addEventListener('pointerdown', unlock, { once: true, capture: true })
  window.addEventListener('keydown', unlock, { once: true, capture: true })
}

arm()

function play(src: string) {
  if (!unlocked) return
  let audio = players.get(src)
  if (!audio) {
    audio = new Audio(src)
    audio.volume = 0.45
    players.set(src, audio)
  }
  audio.currentTime = 0
  audio.play().catch(() => {})
}

export function playSfx(kind: Sfx) {
  play(sources[kind])
}

/** 播放自定义音效（如 /assets/pokers/card_draw.wav） */
export function playSound(src: string) {
  play(src)
}
