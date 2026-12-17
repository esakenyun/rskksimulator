import { getCurrentInstance, onBeforeUnmount, ref } from 'vue'

export type ChimeKind = 'step' | 'tap' | 'call' | 'done'

/**
 * Plays real neural Indonesian MP3 role clips from /audio/*.mp3
 * with procedural Web Audio API hospital chimes and Web Speech fallback.
 */
export function useNarration() {
  const isAudioEnabled = ref(true)
  const isSpeaking = ref(false)
  let audioCtx: AudioContext | null = null
  let currentAudio: HTMLAudioElement | null = null
  let endCallback: (() => void) | null = null

  const getAudioContext = (): AudioContext | null => {
    if (typeof window === 'undefined') return null
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    if (!audioCtx) {
      try {
        audioCtx = new Ctor()
      } catch {
        return null
      }
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {})
    }
    return audioCtx
  }

  const playChime = (kind: ChimeKind) => {
    if (!isAudioEnabled.value) return
    const ctx = getAudioContext()
    if (!ctx) return

    const now = ctx.currentTime
    const playTone = (freq: number, startOffset: number, duration: number, gainPeak: number) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + startOffset)
      gain.gain.setValueAtTime(0.0001, now + startOffset)
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.025)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + startOffset)
      osc.stop(now + startOffset + duration + 0.02)
    }

    if (kind === 'call') {
      playTone(659.25, 0, 0.28, 0.085)
      playTone(523.25, 0.2, 0.42, 0.085)
    } else if (kind === 'tap') {
      playTone(880, 0, 0.11, 0.055)
    } else if (kind === 'done') {
      playTone(523.25, 0, 0.16, 0.065)
      playTone(659.25, 0.12, 0.18, 0.065)
      playTone(783.99, 0.24, 0.32, 0.075)
    } else {
      playTone(587.33, 0, 0.12, 0.04)
    }
  }

  const stop = () => {
    endCallback = null
    if (currentAudio) {
      try {
        currentAudio.pause()
        currentAudio.currentTime = 0
        currentAudio.onended = null
        currentAudio.onerror = null
      } catch {
        // ignore
      }
      currentAudio = null
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // ignore
      }
    }
    isSpeaking.value = false
  }

  const speak = (
    options: {
      audioFile?: string
      fallbackText?: string
      chime?: ChimeKind
      onEnd?: () => void
    },
  ) => {
    stop()
    if (!isAudioEnabled.value) {
      options.onEnd?.()
      return
    }
    if (options.chime) playChime(options.chime)

    endCallback = options.onEnd ?? null

    if (options.audioFile && typeof Audio !== 'undefined') {
      const src = `/audio/${options.audioFile}`
      const audio = new Audio(src)
      audio.volume = 0.92
      currentAudio = audio
      isSpeaking.value = true

      const finish = () => {
        if (currentAudio !== audio) return
        currentAudio = null
        isSpeaking.value = false
        const cb = endCallback
        endCallback = null
        cb?.()
      }

      audio.onended = finish
      audio.onerror = () => {
        // Fallback smoothly if audio playback fails
        finish()
      }

      const startDelay = options.chime === 'call' ? 420 : 80
      setTimeout(() => {
        if (currentAudio !== audio || !isAudioEnabled.value) return
        audio.play().catch(() => {
          // Browser autoplay blocked before gesture — finish silently without errors
          finish()
        })
      }, startDelay)
      return
    }

    // Fallback: Web Speech API if no MP3 clip provided
    if (
      options.fallbackText &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined'
    ) {
      try {
        const u = new SpeechSynthesisUtterance(options.fallbackText)
        u.lang = 'id-ID'
        u.rate = 1.03
        u.onstart = () => {
          isSpeaking.value = true
        }
        u.onend = () => {
          isSpeaking.value = false
          const cb = endCallback
          endCallback = null
          cb?.()
        }
        u.onerror = () => {
          isSpeaking.value = false
          const cb = endCallback
          endCallback = null
          cb?.()
        }
        window.speechSynthesis.speak(u)
        return
      } catch {
        // ignore
      }
    }

    options.onEnd?.()
  }

  const toggleAudio = () => {
    isAudioEnabled.value = !isAudioEnabled.value
    if (!isAudioEnabled.value) {
      stop()
    } else {
      playChime('tap')
    }
  }

  if (getCurrentInstance()) {
    onBeforeUnmount(() => {
      stop()
      if (audioCtx) {
        audioCtx.close().catch(() => {})
        audioCtx = null
      }
    })
  }

  return {
    isAudioEnabled,
    isSpeaking,
    speak,
    stop,
    playChime,
    toggleAudio,
  }
}
