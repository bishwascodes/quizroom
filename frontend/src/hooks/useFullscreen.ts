import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
  document.addEventListener('fullscreenchange', onChange)
  return () => document.removeEventListener('fullscreenchange', onChange)
}

export function useFullscreen() {
  const isFullscreen = useSyncExternalStore(subscribe, () => document.fullscreenElement !== null)
  const supported = document.fullscreenEnabled

  function toggle() {
    const request = isFullscreen ? document.exitFullscreen() : document.documentElement.requestFullscreen()
    // Can be refused (e.g. not from a click); the button just stays as it was.
    request.catch(() => {})
  }

  return { isFullscreen, supported, toggle }
}
