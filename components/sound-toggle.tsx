'use client'

import { Volume2, VolumeX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { loadSoundPreference, playSound, setSoundEnabled, soundEnabled, unlockSound } from '@/lib/game-sound'

export function SoundToggle() {
  const [on, setOn] = useState(true)
  useEffect(() => {
    function syncPreference() { setOn(loadSoundPreference()) }
    function onStorage(event: StorageEvent) {
      if (event.key === 'vee-game-sound' || event.key === null) syncPreference()
    }
    syncPreference()
    window.addEventListener('storage', onStorage)
    function controlClick(event: MouseEvent) {
      unlockSound()
      if (!(event.target instanceof Element)) return
      const control = event.target.closest('a[href],button,summary,input[type="checkbox"],select')
      if (control && !control.matches(':disabled,[data-game-sound]')) playSound('click')
    }
    document.addEventListener('click', controlClick, true)
    return () => {
      document.removeEventListener('click', controlClick, true)
      window.removeEventListener('storage', onStorage)
    }
  }, [])
  const Icon = on ? Volume2 : VolumeX
  return <button type="button" data-game-sound aria-label="Game sounds" aria-pressed={on}
    title={on ? 'Mute game sounds' : 'Enable game sounds'} className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
    onClick={() => {
      const next = !soundEnabled()
      setSoundEnabled(next)
      setOn(next)
      if (next) { unlockSound(); playSound('click') }
    }}>
    <Icon size={16} aria-hidden="true" /><span className="hidden sm:inline">Sound {on ? 'on' : 'off'}</span>
  </button>
}
