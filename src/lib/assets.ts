/**
 * First-visit asset readiness helpers.
 * Used by the loading screen and the two full-screen menus so entrance
 * animations only start once fonts / first-frame media are actually ready.
 */

type Resolve = () => void

let ready = false
const waiters = new Set<Resolve>()

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise<T>(resolve => {
    let settled = false
    const finish = (value: T) => {
      if (settled) return
      settled = true
      resolve(value)
    }
    promise.then(finish, () => finish(fallback))
    setTimeout(() => finish(fallback), ms)
  })
}

/** Reset before a new page's assets start loading. */
export function resetAssetsReady() {
  ready = false
}

/** Called by a page once its critical assets are decoded. */
export function markAssetsReady() {
  ready = true
  for (const resolve of waiters) resolve()
  waiters.clear()
}

/** Resolves on markAssetsReady(), or after `timeout` as a safety net. */
export function whenAssetsReady(timeout = 3600): Promise<void> {
  if (ready || typeof window === 'undefined') return Promise.resolve()
  return new Promise<void>(resolve => {
    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      waiters.delete(finish)
      resolve()
    }
    const timer = setTimeout(finish, timeout)
    waiters.add(finish)
  })
}

/** Wait until webfonts used by the display type have finished loading. */
export function waitForFonts(timeout = 2500): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) {
    return Promise.resolve()
  }
  return withTimeout(document.fonts.ready.then(() => undefined), timeout, undefined)
}

/** Decode an image off-screen so it cannot pop in mid-animation. */
export function preloadImage(src: string, timeout = 3000): Promise<boolean> {
  if (typeof Image === 'undefined') return Promise.resolve(false)
  return withTimeout(
    new Promise<boolean>(resolve => {
      const img = new Image()
      img.decoding = 'async'
      let settled = false
      const finish = (ok: boolean) => {
        if (settled) return
        settled = true
        resolve(ok)
      }
      img.onload = () => finish(true)
      img.onerror = () => finish(false)
      img.src = src
      if (img.complete && img.naturalWidth > 0) finish(true)
      if (typeof img.decode === 'function') {
        img.decode().then(() => finish(true)).catch(() => {})
      }
    }),
    timeout,
    false,
  )
}

/**
 * Wait for the first frame of an already-mounted <video>.
 * Does not create a second element, so the video is downloaded only once.
 */
export function waitForVideo(
  el: HTMLVideoElement | null | undefined,
  timeout = 3000,
): Promise<boolean> {
  if (!el || typeof window === 'undefined') return Promise.resolve(false)
  if (el.readyState >= 2) return Promise.resolve(true)

  return withTimeout(
    new Promise<boolean>(resolve => {
      let settled = false
      const cleanup = () => {
        el.removeEventListener('loadeddata', onData)
        el.removeEventListener('canplay', onData)
        el.removeEventListener('error', onError)
      }
      const finish = (ok: boolean) => {
        if (settled) return
        settled = true
        cleanup()
        resolve(ok)
      }
      const onData = () => finish(true)
      const onError = () => finish(false)

      el.addEventListener('loadeddata', onData)
      el.addEventListener('canplay', onData)
      el.addEventListener('error', onError)
      if (el.networkState === 0) el.load()
    }),
    timeout,
    false,
  )
}
