<script setup lang="ts">
import {
  CheckCircle2,
  MessageCircle,
  MonitorSmartphone,
  SlidersHorizontal,
  Volume2,
} from 'lucide-vue-next'
import type { Scenario, Step } from '@/data/journeys'
import Badge from './ui/Badge.vue'
import Button from './ui/Button.vue'

defineProps<{
  step: Step
  steps: Step[]
  scenario: Scenario
  activeIndex: number
  totalSteps: number
  progressPercent: number
  isAnimating: boolean
  isAudioEnabled: boolean
  isSpeaking: boolean
  isApmOverlayOpen?: boolean
  isChoiceOverlayOpen?: boolean
}>()

const emit = defineEmits<{
  selectStep: [index: number]
  openApmOverlay: []
  openChoiceOverlay: []
  replayAudio: []
}>()
</script>

<template>
  <div class="flex flex-col gap-3">
    <!-- Top meta row -->
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-1.5">
        <Badge variant="secondary">Langkah {{ activeIndex + 1 }} / {{ totalSteps }}</Badge>
        <Badge variant="outline" class="font-mono text-[10px]">{{ step.shotCode }}</Badge>
      </div>

      <div class="flex items-center gap-2">
        <span
          v-if="isAnimating"
          class="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0891B2]"
        >
          <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-[#14B8A6]" />
          Bergerak
        </span>

        <button
          type="button"
          :title="isAudioEnabled ? 'Putar ulang narasi audio' : 'Aktifkan audio untuk mendengar narasi'"
          aria-label="Putar ulang narasi audio langkah ini"
          class="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-[#0C5278] transition-colors hover:bg-[#E8F2F7] cursor-pointer"
          @click="emit('replayAudio')"
        >
          <Volume2 class="h-3.5 w-3.5" :class="isSpeaking ? 'animate-pulse text-[#14B8A6]' : 'text-[#0891B2]'" />
          <span>{{ isSpeaking ? 'Berbicara...' : 'Dengar' }}</span>
        </button>
      </div>
    </div>

    <!-- Step title & clear instruction -->
    <div class="space-y-1">
      <h2 class="text-[15px] font-bold leading-snug text-[#0C5278] sm:text-base">
        {{ step.title }}
      </h2>
      <p class="text-xs leading-relaxed text-slate-600 sm:text-[13px]">
        {{ step.description }}
      </p>
    </div>

    <!-- Active Role Dialogue Highlight Box -->
    <div
      v-if="step.dialogue"
      class="flex items-start gap-2 rounded-xl border border-[#0891B2]/20 bg-[#F0F9FC] px-3 py-2 text-xs"
    >
      <MessageCircle class="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0891B2]" />
      <div class="min-w-0">
        <span class="font-bold text-[#0C5278]">{{ step.speakerLabel ?? 'Pasien' }}: </span>
        <span class="text-slate-700">“{{ step.dialogue }}”</span>
      </div>
    </div>

    <!-- Completion Summary Card on P4-10 -->
    <div
      v-if="step.shotCode === 'P4-10'"
      class="rounded-xl border border-emerald-200 bg-emerald-50/85 p-3 text-xs text-emerald-950"
    >
      <div class="flex items-center gap-1.5 font-bold text-emerald-800">
        <CheckCircle2 class="h-4 w-4 text-emerald-600" />
        <span>Ringkasan Kunjungan (Simulasi)</span>
      </div>
      <div class="mt-1.5 grid grid-cols-2 gap-x-2 gap-y-1 text-[11px]">
        <span class="text-emerald-800/75">Penjaminan:</span>
        <span class="font-semibold">{{ scenario.payer === 'BPJS' ? 'BPJS Kesehatan' : 'Pasien Umum' }}</span>
        <span class="text-emerald-800/75">Penunjang:</span>
        <span class="font-semibold">
          {{ scenario.diagnostics.length ? scenario.diagnostics.join(' & ') : 'Tanpa Penunjang' }}
        </span>
        <span class="text-emerald-800/75">Layanan Akhir:</span>
        <span class="font-semibold">
          {{
            [scenario.payment ? 'Kasir' : null, scenario.prescription ? 'Farmasi' : null]
              .filter(Boolean)
              .join(' + ') || 'Langsung Pulang'
          }}
        </span>
      </div>
    </div>

    <!-- Interactive reopen CTA when user closed APM or Clinical Choice modal -->
    <div v-if="step.interactive === 'apm' && !isApmOverlayOpen" class="pt-0.5">
      <Button variant="accent" size="sm" class="w-full" @click="emit('openApmOverlay')">
        <MonitorSmartphone class="h-4 w-4" />
        <span>Buka Layar APM (Simulasi)</span>
      </Button>
    </div>
    <div v-else-if="step.interactive === 'choice' && !isChoiceOverlayOpen" class="pt-0.5">
      <Button variant="accent" size="sm" class="w-full" @click="emit('openChoiceOverlay')">
        <SlidersHorizontal class="h-4 w-4" />
        <span>Atur Skenario Penunjang &amp; Layanan</span>
      </Button>
    </div>

    <!-- Progress bar + clickable checkpoint pills -->
    <div class="space-y-2 pt-0.5">
      <div class="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          class="h-full rounded-full bg-gradient-to-r from-[#0C5278] via-[#0891B2] to-[#14B8A6] transition-all duration-300"
          :style="{ width: `${progressPercent}%` }"
        />
      </div>

      <div class="hidden max-h-[82px] flex-wrap gap-1 overflow-y-auto sm:flex">
        <button
          v-for="(item, idx) in steps"
          :key="item.id"
          type="button"
          :aria-current="idx === activeIndex ? 'step' : undefined"
          :title="`${idx + 1}. ${item.shotCode} — ${item.zoneLabel}`"
          class="inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891B2]"
          :class="
            idx === activeIndex
              ? 'border-[#0891B2]/70 bg-[#0C5278] text-white'
              : idx < activeIndex
                ? 'border-[#14B8A6]/35 bg-[#14B8A6]/10 text-[#0F766E] hover:bg-[#14B8A6]/20'
                : 'border-slate-200/80 bg-white text-slate-500 hover:bg-slate-50'
          "
          @click="emit('selectStep', idx)"
        >
          <span>{{ idx + 1 }}.</span>
          <span class="font-mono">{{ item.shotCode }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
