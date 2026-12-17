<script setup lang="ts">
import { computed } from 'vue'
import type { DialoguePayload, SpeakerId } from '@/data/journeys'

const props = defineProps<{
  dialogue: DialoguePayload | null
  x: number
  y: number
  visible: boolean
  containerWidth: number
  containerHeight: number
}>()

const ROLE_STYLES: Record<SpeakerId, { badge: string; border: string; dot: string }> = {
  patient: {
    badge: 'bg-[#0891B2]/12 text-[#0C5278]',
    border: 'border-[#0891B2]/45',
    dot: 'bg-[#0891B2]',
  },
  registrationOfficer: {
    badge: 'bg-[#0C5278]/12 text-[#0C5278]',
    border: 'border-[#0C5278]/45',
    dot: 'bg-[#0C5278]',
  },
  nurse: {
    badge: 'bg-teal-500/15 text-teal-800',
    border: 'border-teal-400/55',
    dot: 'bg-teal-500',
  },
  doctor: {
    badge: 'bg-sky-600/14 text-sky-900',
    border: 'border-sky-500/50',
    dot: 'bg-sky-600',
  },
  labOfficer: {
    badge: 'bg-cyan-500/15 text-cyan-900',
    border: 'border-cyan-400/55',
    dot: 'bg-cyan-600',
  },
  radiographer: {
    badge: 'bg-indigo-500/14 text-indigo-900',
    border: 'border-indigo-400/50',
    dot: 'bg-indigo-600',
  },
  cashier: {
    badge: 'bg-blue-500/14 text-blue-900',
    border: 'border-blue-400/50',
    dot: 'bg-blue-600',
  },
  pharmacist: {
    badge: 'bg-emerald-500/15 text-emerald-900',
    border: 'border-emerald-400/55',
    dot: 'bg-emerald-600',
  },
}

const roleTheme = computed(() => {
  const key = props.dialogue?.speaker ?? 'patient'
  return ROLE_STYLES[key]
})

const clampedStyle = computed(() => {
  const textLen = props.dialogue?.text.length ?? 0
  const estHalfW = Math.min(165, Math.max(105, textLen * 3.8 + 40))
  const padX = Math.min(estHalfW, Math.max(68, props.containerWidth / 2 - 12))
  const padY = 68
  const maxW = Math.max(padX * 2, props.containerWidth)
  const maxH = Math.max(padY * 2, props.containerHeight)
  const safeX = Math.min(Math.max(props.x, padX), maxW - padX)
  const safeY = Math.min(Math.max(props.y, padY), maxH - 36)
  return {
    transform: `translate3d(${safeX}px, ${safeY}px, 0) translate(-50%, -100%)`,
  }
})
</script>

<template>
  <Transition
    enter-active-class="transition duration-200 ease-out"
    enter-from-class="opacity-0 scale-95"
    enter-to-class="opacity-100 scale-100"
    leave-active-class="transition duration-150 ease-in"
    leave-from-class="opacity-100 scale-100"
    leave-to-class="opacity-0 scale-95"
  >
    <div
      v-if="dialogue && visible"
      :style="clampedStyle"
      role="status"
      aria-live="polite"
      class="pointer-events-none absolute top-0 left-0 z-20 will-change-transform"
    >
      <div
        class="relative flex max-w-[260px] flex-col gap-1 rounded-2xl border bg-white/95 px-3.5 py-2.5 shadow-[0_12px_28px_rgba(12,82,120,0.18)] backdrop-blur-md sm:max-w-[310px]"
        :class="roleTheme.border"
      >
        <div class="flex items-center gap-1.5">
          <span class="inline-block h-2 w-2 shrink-0 rounded-full" :class="roleTheme.dot" />
          <span
            class="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
            :class="roleTheme.badge"
          >
            {{ dialogue.speakerLabel }}
          </span>
        </div>
        <p class="text-xs font-semibold leading-snug text-slate-800 sm:text-[13px]">
          “{{ dialogue.text }}”
        </p>
        <!-- Speech tail -->
        <span
          class="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-r border-b bg-white/95"
          :class="roleTheme.border"
        />
      </div>
    </div>
  </Transition>
</template>
