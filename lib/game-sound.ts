const cues = {
  click: [560], step: [330], roll: [185, 265, 205, 310],
  climb: [330, 440, 588], slide: [494, 392, 262], capture: [440, 196],
  check: [523, 659], home: [392, 494, 587], win: [392, 494, 587, 784],
}
export type GameSound = keyof typeof cues

let context: AudioContext | undefined
let output: GainNode | undefined
let enabled = true
export function soundEnabled() { return enabled }

export function loadSoundPreference() {
  try { enabled = localStorage.getItem('vee-game-sound') !== 'off' } catch {}
  if (output && context) output.gain.setValueAtTime(enabled ? 1 : 0, context.currentTime)
  return enabled
}

export function setSoundEnabled(next: boolean) {
  enabled = next
  if (output && context) output.gain.setValueAtTime(next ? 1 : 0, context.currentTime)
  try { localStorage.setItem('vee-game-sound', next ? 'on' : 'off') } catch {}
}

// Browsers require a user gesture before the first audio playback.
export function unlockSound() {
  if (!enabled || typeof window.AudioContext !== 'function') return
  try {
    if (!context) {
      context = new AudioContext()
      output = context.createGain()
      output.connect(context.destination)
    }
    if (context.state === 'suspended') void context.resume().catch(() => {})
  } catch {}
}

export function playSound(cue: GameSound) {
  if (!enabled || !context || !output || context.state === 'closed') return
  const audio = context
  const bus = output
  const short = cue === 'click' || cue === 'step' || cue === 'roll'
  const length = short ? 0.055 : 0.15
  cues[cue].forEach((frequency, i) => {
    const start = audio.currentTime + i * (short ? 0.047 : 0.095)
    const voice = audio.createOscillator()
    const envelope = audio.createGain()
    voice.type = short ? 'triangle' : 'sine'
    voice.frequency.setValueAtTime(frequency, start)
    voice.frequency.exponentialRampToValueAtTime(frequency * (short ? 0.65 : 0.98), start + length)
    envelope.gain.setValueAtTime(0.0001, start)
    envelope.gain.exponentialRampToValueAtTime(short ? 0.10 : 0.14, start + 0.005)
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + length)
    voice.connect(envelope).connect(bus)
    voice.onended = () => { voice.disconnect(); envelope.disconnect() }
    voice.start(start)
    voice.stop(start + length + 0.01)
  })
}
