import { getCurrentInstance, onBeforeUnmount, ref } from 'vue'

export type ChimeKind = 'step' | 'tap' | 'call' | 'done'

/**
 * Mobile-safe (iOS Safari + Android Chrome + Desktop) MP3 & chime player.
 * Uses ONE persistent Web Audio API AudioContext unlocked on first user gesture
 * + decoded AudioBuffer cache, so delayed GSAP callbacks and 1-by-1 autoplay
 * NEVER get blocked by mobile autoplay policies!
 */
export function useNarration() {
  const isAudioEnabled = ref(true)
  const isSpeaking = ref(false)

  let audioCtx: AudioContext | null = null
  let activeSource: AudioBufferSourceNode | null = null
  let fallbackAudio: HTMLAudioElement | null = null
  let playSessionId = 0
  let endCallback: (() => void) | null = null
  let isUnlocked = false

  const bufferCache = new Map<string, AudioBuffer>()
  const pendingLoads = new Map<string, Promise<AudioBuffer | null>>()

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
    return audioCtx
  }

  /**
   * Call synchronously inside any user click/touch handler to permanently unlock
   * Web Audio playback on iOS Safari & Android Chrome for the entire session.
   */
  const unlock = () => {
    const ctx = getAudioContext()
    if (!ctx) return
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }
    if (!isUnlocked) {
      try {
        const silent = ctx.createBuffer(1, 1, 22050)
        const src = ctx.createBufferSource()
        src.buffer = silent
        src.connect(ctx.destination)
        src.start(0)
        isUnlocked = true
      } catch {
        // ignore unlock edge cases
      }
    }
  }

  const playChime = (kind: ChimeKind) => {
    if (!isAudioEnabled.value) return
    const ctx = getAudioContext()
    if (!ctx) return
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }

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

  const loadAudioBuffer = async (src: string): Promise<AudioBuffer | null> => {
    const cached = bufferCache.get(src)
    if (cached) return cached

    const inFlight = pendingLoads.get(src)
    if (inFlight) return inFlight

    const ctx = getAudioContext()
    if (!ctx || typeof fetch === 'undefined') return null

    const task = (async () => {
      try {
        const res = await fetch(src)
        if (!res.ok) return null
        const arrayBuf = await res.arrayBuffer()
        const decoded = await ctx.decodeAudioData(arrayBuf.slice(0))
        bufferCache.set(src, decoded)
        return decoded
      } catch {
        return null
      } finally {
        pendingLoads.delete(src)
      }
    })()

    pendingLoads.set(src, task)
    return task
  }

  const preload = (audioFiles: string[]) => {
    for (const file of audioFiles) {
      if (!file) continue
      void loadAudioBuffer(`/audio/${file}`)
    }
  }

  const stop = () => {
    playSessionId += 1
    endCallback = null

    if (activeSource) {
      try {
        activeSource.onended = null
        activeSource.stop()
        activeSource.disconnect()
      } catch {
        // ignore if already stopped
      }
      activeSource = null
    }

    if (fallbackAudio) {
      try {
        fallbackAudio.pause()
        fallbackAudio.currentTime = 0
        fallbackAudio.onended = null
        fallbackAudio.onerror = null
      } catch {
        // ignore
      }
    }

    isSpeaking.value = false
  }

  const speak = (options: {
    audioFile?: string
    chime?: ChimeKind
    onEnd?: () => void
  }) => {
    stop()
    if (!isAudioEnabled.value) {
      options.onEnd?.()
      return
    }
    if (options.chime) playChime(options.chime)

    if (!options.audioFile) {
      options.onEnd?.()
      return
    }

    const sessionId = ++playSessionId
    endCallback = options.onEnd ?? null
    const src = `/audio/${options.audioFile}`
    const ctx = getAudioContext()

    const finish = () => {
      if (sessionId !== playSessionId) return
      activeSource = null
      isSpeaking.value = false
      const cb = endCallback
      endCallback = null
      cb?.()
    }

    if (ctx) {
      isSpeaking.value = true
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {})
      }

      void loadAudioBuffer(src).then((buffer) => {
        if (sessionId !== playSessionId || !isAudioEnabled.value) return
        if (!buffer) {
          finish()
          return
        }

        try {
          if (ctx.state === 'suspended') {
            ctx.resume().catch(() => {})
          }
          const source = ctx.createBufferSource()
          const gain = ctx.createGain()
          gain.gain.value = 0.96
          source.buffer = buffer
          source.connect(gain)
          gain.connect(ctx.destination)
          source.onended = () => {
            gain.disconnect()
            finish()
          }
          activeSource = source
          const delaySec = options.chime === 'call' ? 0.36 : 0.04
          source.start(ctx.currentTime + delaySec)
        } catch {
          finish()
        }
      })
      return
    }

    // Legacy single-element fallback if AudioContext unavailable
    if (typeof Audio !== 'undefined') {
      if (!fallbackAudio) fallbackAudio = new Audio()
      const audio = fallbackAudio
      audio.src = src
      audio.volume = 0.94
      isSpeaking.value = true
      audio.onended = finish
      audio.onerror = finish
      audio.play().catch(finish)
      return
    }

    options.onEnd?.()
  }

  const toggleAudio = () => {
    unlock()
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
    unlock,
    preload,
    speak,
    stop,
    playChime,
    toggleAudio,
  }
}
