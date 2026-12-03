<script lang="ts">
  import { onMount } from 'svelte'
  import { playSfx, playSound } from '@/lib/sfx'

  const interactive = 'a,button,[role="button"],input,textarea,select'

  onMount(() => {
    let hovered: Element | null = null

    const onOver = (e: PointerEvent) => {
      const target = e.target instanceof Element ? e.target.closest(interactive) : null
      if (!target || target === hovered) return
      hovered = target
      if (target.getAttribute('data-sfx-hover') === 'off') return
      playSfx('hover')
    }

    const onOut = (e: PointerEvent) => {
      const target = e.target instanceof Element ? e.target.closest(interactive) : null
      if (target && !target.contains(e.relatedTarget as Node)) hovered = null
    }

    const onClick = (e: MouseEvent) => {
      if (!(e.target instanceof Element)) return
      const target = e.target.closest(interactive)
      if (!target) return
      const custom = target.getAttribute('data-sfx-click')
      if (custom) {
        playSound(custom)
        return
      }
      playSfx('select')
    }

    const onKeydown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (document.documentElement.classList.contains('p5-about')) return
      playSfx('back')
      if (window.location.pathname.replace(/\/+$/, '') === '') return
      import('astro:transitions/client').then(({ navigate }) => navigate('/'))
    }

    document.addEventListener('pointerover', onOver)
    document.addEventListener('pointerout', onOut)
    document.addEventListener('click', onClick)
    window.addEventListener('keydown', onKeydown)

    return () => {
      document.removeEventListener('pointerover', onOver)
      document.removeEventListener('pointerout', onOut)
      document.removeEventListener('click', onClick)
      window.removeEventListener('keydown', onKeydown)
    }
  })
</script>
