<script setup lang="ts">
import { onBeforeUnmount, onMounted, watch } from 'vue'
import {
  Accessibility,
  ArrowLeft,
  ArrowRight,
  Box,
  CheckCircle2,
  FileText,
  MonitorSmartphone,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-vue-next'
import type { DialoguePayload } from '@/data/journeys'
import { useJourney } from '@/composables/useJourney'
import { useNarration, type ChimeKind } from '@/composables/useNarration'
import HospitalScene from '@/components/HospitalScene.vue'
import FlowPickerOverlay from '@/components/FlowPickerOverlay.vue'
import BottomStageBar from '@/components/BottomStageBar.vue'
import APMOverlay from '@/components/APMOverlay.vue'
import ClinicalChoiceOverlay from '@/components/ClinicalChoiceOverlay.vue'
import TextFallbackView from '@/components/TextFallbackView.vue'

const journey = useJourney()
const narration = useNarration()

const getStepChime = (): ChimeKind => {
  const code = journey.currentStep.value.shotCode
  if (code === 'P4-01' || code === 'P4-08' || code === 'P4-09') return 'call'
  if (code === 'P4-10') return 'done'
  if (code === 'P2-03' || code === 'P2-05A') return 'tap'
  return 'step'
}

const playCurrentAudio = () => {
  const step = journey.currentStep.value
  if (!narration.isAudioEnabled.value) {
    journey.notifyAudioComplete()
    return
  }
  if (!step.audioFile) {
    narration.playChime(getStepChime())
    journey.notifyAudioComplete()
    return
  }
  journey.notifyAudioStart()
  narration.speak({
    audioFile: step.audioFile,
    chime: getStepChime(),
    onEnd: () => {
      journey.notifyAudioComplete()
    },
  })
}

const replayAudio = () => {
  narration.unlock()
  if (!narration.isAudioEnabled.value) {
    narration.toggleAudio()
  }
  playCurrentAudio()
}

// Stop previous audio on every navigation; in 3D mode, audio plays at the EXACT moment
// the speech bubble pops up (via handleSceneDialogue) so walking never desyncs voice!
watch(
  () => journey.navigationToken.value,
  (token) => {
    if (token === 0) return
    narration.stop()
    if (journey.hasStarted.value && journey.textFallbackMode.value) {
      playCurrentAudio()
    }
  },
)

const handleSceneDialogue = (payload: DialoguePayload | null) => {
  if (!journey.hasStarted.value) return
  if (!payload) {
    narration.stop()
    return
  }
  playCurrentAudio()
}

const handleStartFlow = () => {
  // Synchronously unlock Web Audio on iOS Safari & Android Chrome inside click gesture!
  narration.unlock()
  // Preload all MP3 audio clips for the active journey so playback is instant on mobile
  const files = journey.steps.value.map((s) => s.audioFile).filter((f): f is string => Boolean(f))
  narration.preload(files)
  journey.startFlow()
}

const handleNext = () => {
  narration.unlock()
  journey.next()
}

const handleBack = () => {
  narration.unlock()
  journey.back()
}

const handleToggleAutoplay = () => {
  narration.unlock()
  journey.toggleAutoplay()
}

const handleOpenPicker = () => {
  narration.stop()
  journey.openFlowPicker()
}

const handleReset = () => {
  narration.stop()
  journey.reset()
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
  if (!journey.hasStarted.value) return
  if (e.key === 'ArrowRight') {
    e.preventDefault()
    journey.next()
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault()
    journey.back()
  } else if (e.key === 'r' || e.key === 'R') {
    handleReset()
  } else if (e.key === 'm' || e.key === 'M') {
    narration.toggleAudio()
  }
}

const handleFirstPointer = () => {
  narration.unlock()
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('pointerdown', handleFirstPointer, { passive: true })
  window.addEventListener('touchstart', handleFirstPointer, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('pointerdown', handleFirstPointer)
  window.removeEventListener('touchstart', handleFirstPointer)
  narration.stop()
})
</script>

<template>
  <div class="relative flex h-dvh w-full flex-col overflow-hidden bg-[#EAF3F8]">
    <!-- Minimal Floating Top Bar -->
    <header
      class="pointer-events-none absolute top-0 right-0 left-0 z-30 flex items-center justify-between gap-2 px-3 py-3 sm:px-6 sm:py-4"
    >
      <!-- Left Floating Brand Pill -->
      <div
        class="pointer-events-auto flex min-w-0 items-center gap-2.5 rounded-2xl border border-white/85 bg-white/82 px-3 py-1.5 shadow-[0_6px_22px_rgba(12,82,120,0.08)] backdrop-blur-md"
      >
        <div
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-xs ring-1 ring-slate-200/80"
        >
          <img
            src="/logo-rskk.png"
            alt="Logo RSKK"
            class="h-full w-full object-contain"
          />
        </div>
        <div class="min-w-0">
          <div class="flex items-center gap-1.5">
            <h1 class="truncate text-xs font-extrabold tracking-tight text-[#0C5278] sm:text-sm">
              RSKK Simulator
            </h1>
            <span
              class="hidden rounded-full bg-[#14B8A6]/15 px-2 py-0.5 text-[10px] font-bold text-[#0F766E] sm:inline-block"
            >
              Simulasi Edukasi
            </span>
          </div>
          <p class="hidden truncate text-[10px] font-medium text-slate-500 md:block">
            RSUD Kesehatan Kerja Prov. Jawa Barat · Bukan pendaftaran sungguhan
          </p>
        </div>
      </div>

      <!-- Right Floating Compact Action Pills -->
      <div class="pointer-events-auto flex shrink-0 items-center gap-1.5">
        <button
          v-if="journey.hasStarted.value"
          type="button"
          aria-label="Pilih alur kunjungan"
          class="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/85 bg-white/88 px-3 text-xs font-bold text-[#0C5278] shadow-xs backdrop-blur-md transition-colors hover:bg-white cursor-pointer"
          @click="handleOpenPicker"
        >
          <SlidersHorizontal class="h-3.5 w-3.5 text-[#0891B2]" />
          <span class="hidden sm:inline">Pilih Alur</span>
        </button>

        <button
          type="button"
          :aria-pressed="narration.isAudioEnabled.value"
          :aria-label="narration.isAudioEnabled.value ? 'Matikan audio' : 'Aktifkan audio'"
          class="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/85 bg-white/88 px-3 text-xs font-bold shadow-xs backdrop-blur-md transition-colors hover:bg-white cursor-pointer"
          :class="narration.isAudioEnabled.value ? 'text-[#0C5278]' : 'text-slate-400'"
          @click="narration.toggleAudio()"
        >
          <Volume2
            v-if="narration.isAudioEnabled.value"
            class="h-3.5 w-3.5"
            :class="narration.isSpeaking.value ? 'animate-pulse text-[#14B8A6]' : 'text-[#0891B2]'"
          />
          <VolumeX v-else class="h-3.5 w-3.5" />
          <span class="hidden md:inline">
            {{ narration.isAudioEnabled.value ? 'Suara' : 'Mati' }}
          </span>
        </button>

        <button
          type="button"
          :aria-pressed="journey.reducedMotion.value"
          :aria-label="journey.reducedMotion.value ? 'Animasi ringkas aktif' : 'Kurangi animasi'"
          class="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/85 bg-white/88 text-[#0891B2] shadow-xs backdrop-blur-md transition-colors hover:bg-white cursor-pointer"
          :title="journey.reducedMotion.value ? 'Motion: Ringkas' : 'Motion: Penuh'"
          @click="journey.setReducedMotion(!journey.reducedMotion.value)"
        >
          <Accessibility class="h-4 w-4" />
        </button>

        <button
          type="button"
          :aria-pressed="journey.textFallbackMode.value"
          :aria-label="journey.textFallbackMode.value ? 'Kembali ke mode 3D' : 'Mode teks'"
          :disabled="Boolean(journey.webglError.value)"
          class="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/85 bg-white/88 px-3 text-xs font-bold text-[#0C5278] shadow-xs backdrop-blur-md transition-colors hover:bg-white cursor-pointer disabled:opacity-45"
          @click="journey.setTextFallbackMode(!journey.textFallbackMode.value)"
        >
          <Box v-if="journey.textFallbackMode.value" class="h-3.5 w-3.5" />
          <FileText v-else class="h-3.5 w-3.5" />
          <span class="hidden sm:inline">
            {{ journey.textFallbackMode.value ? '3D' : 'Teks' }}
          </span>
        </button>
      </div>
    </header>

    <!-- Full-Bleed 3D Stage (or Accessible Text Fallback) -->
    <main class="relative flex min-h-0 flex-1 flex-col">
      <div class="relative flex-1 min-h-0">
        <TextFallbackView
          v-if="journey.textFallbackMode.value"
          class="pt-16"
          :steps="journey.steps.value"
          :active-index="journey.activeIndex.value"
          :webgl-error="journey.webglError.value"
          @select-step="(idx) => journey.goTo(idx, 'instant')"
          @return-to-3d="journey.setTextFallbackMode(false)"
        />
        <HospitalScene
          v-else
          :step="journey.currentStep.value"
          :transition-mode="journey.transitionMode.value"
          :navigation-token="journey.navigationToken.value"
          :quick-tap-token="journey.quickTapToken.value"
          :reduced-motion="journey.reducedMotion.value"
          :show-bubble="journey.hasStarted.value"
          @animation-start="journey.notifyAnimationStart()"
          @animation-complete="journey.notifyAnimationComplete()"
          @dialogue-change="handleSceneDialogue"
          @webgl-error="journey.reportWebglError"
        />

        <!-- 1. Entry Flow Picker Overlay (shown cleanly on arrival over live 3D hospital) -->
        <FlowPickerOverlay
          v-if="!journey.hasStarted.value && !journey.textFallbackMode.value"
          :active-payer="journey.activePayer.value"
          :presets="journey.availablePresets.value"
          :active-preset-id="journey.activePresetId.value"
          :scenario="journey.scenario.value"
          @select-payer="journey.selectPayer"
          @select-preset="journey.selectPreset"
          @toggle-diagnostic="journey.toggleDiagnostic"
          @toggle-payment="journey.togglePayment"
          @toggle-prescription="journey.togglePrescription"
          @start="handleStartFlow"
        />

        <!-- 2. Active Clean Editorial Story Card (Floating Left on Desktop / Compact Bottom on Mobile) -->
        <div
          v-else-if="journey.hasStarted.value && !journey.textFallbackMode.value"
          class="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col justify-end p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:inset-y-0 lg:right-auto lg:left-0 lg:w-[470px] lg:justify-center lg:bg-gradient-to-r lg:from-[#EAF3F8]/95 lg:via-[#EAF3F8]/72 lg:to-transparent lg:pt-16 lg:pr-12 lg:pl-8"
        >
          <div class="pointer-events-auto flex w-full flex-col gap-3 lg:w-[376px] lg:gap-4">
            <!-- Editorial Headline Block (Desktop: crisp large typography over soft backdrop like reference!) -->
            <div class="hidden space-y-1.5 drop-shadow-[0_2px_10px_rgba(234,243,248,0.95)] lg:block">
              <p class="text-[11px] font-bold uppercase tracking-[0.15em] text-[#0891B2]">
                Langkah {{ journey.activeIndex.value + 1 }} / {{ journey.totalSteps.value }} ·
                {{ journey.currentStep.value.zoneLabel }}
              </p>
              <h2 class="text-4xl font-extrabold leading-[1.06] tracking-tight text-slate-900">
                {{ journey.currentStep.value.title }}
                <span v-if="journey.currentStep.value.accentTitle" class="block text-[#0891B2]">
                  {{ journey.currentStep.value.accentTitle }}
                </span>
              </h2>
              <p class="text-[13px] leading-relaxed text-slate-600">
                {{ journey.currentStep.value.description }}
              </p>
            </div>

            <!-- Floating White Status & Control Card (inspired directly by reference A-012 card!) -->
            <div
              class="rounded-3xl border border-white/90 bg-white/94 p-3.5 shadow-[0_18px_46px_rgba(12,82,120,0.14)] backdrop-blur-xl sm:p-4"
            >
              <!-- Compact Mobile Title + Progress -->
              <div class="mb-2.5 space-y-1 lg:hidden">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[10px] font-bold uppercase tracking-wider text-[#0891B2]">
                    Langkah {{ journey.activeIndex.value + 1 }}/{{ journey.totalSteps.value }} ·
                    {{ journey.currentStep.value.zoneLabel }}
                  </span>
                  <button
                    type="button"
                    class="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-[#0C5278] cursor-pointer"
                    @click="replayAudio"
                  >
                    <Volume2 class="h-3 w-3 text-[#0891B2]" />
                    <span>Dengar</span>
                  </button>
                </div>
                <h2 class="text-sm font-extrabold leading-snug text-slate-900">
                  {{ journey.currentStep.value.title }}
                  <span class="text-[#0891B2]">{{ journey.currentStep.value.accentTitle }}</span>
                </h2>
              </div>

              <!-- Desktop Status Header Row -->
              <div class="mb-2.5 hidden items-center justify-between gap-2 lg:flex">
                <span class="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                  <span class="h-2 w-2 rounded-full bg-[#14B8A6]" />
                  <span>{{ journey.currentStep.value.zoneLabel }}</span>
                </span>
                <button
                  type="button"
                  aria-label="Putar ulang suara peran"
                  class="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-[#0C5278] transition-colors hover:bg-[#E8F2F7] cursor-pointer"
                  @click="replayAudio"
                >
                  <Volume2
                    class="h-3.5 w-3.5"
                    :class="narration.isSpeaking.value ? 'animate-pulse text-[#14B8A6]' : 'text-[#0891B2]'"
                  />
                  <span>{{ narration.isSpeaking.value ? 'Berbicara...' : 'Dengar' }}</span>
                </button>
              </div>

              <!-- Reference-Style Sleek Dark Queue & Role Pill -->
              <div
                class="flex items-center justify-between gap-3 rounded-2xl bg-slate-950 px-3.5 py-2.5 text-white"
              >
                <div class="min-w-0">
                  <span class="block text-[9px] font-bold uppercase tracking-widest text-slate-400">
                    Nomor Simulasi
                  </span>
                  <span class="font-mono text-lg font-extrabold tracking-tight sm:text-xl">
                    SIM-012
                  </span>
                </div>
                <div
                  class="shrink-0 rounded-xl bg-gradient-to-br from-[#0891B2] to-[#14B8A6] px-3 py-1.5 text-right"
                >
                  <span class="block text-[9px] font-bold uppercase tracking-wider text-sky-100">
                    Peran Aktif
                  </span>
                  <span class="block text-xs font-extrabold text-white">
                    {{ journey.currentStep.value.speakerLabel ?? 'Pasien' }}
                  </span>
                </div>
              </div>

              <!-- Speaker Quote Snippet -->
              <p
                v-if="journey.currentStep.value.dialogue"
                class="mt-2.5 line-clamp-2 text-xs font-medium leading-relaxed text-slate-600"
              >
                “{{ journey.currentStep.value.dialogue }}”
              </p>

              <!-- Completion Summary on P4-10 -->
              <div
                v-if="journey.currentStep.value.shotCode === 'P4-10'"
                class="mt-2.5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-900"
              >
                <CheckCircle2 class="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  {{ journey.scenario.value.payer }} ·
                  {{
                    journey.scenario.value.diagnostics.length
                      ? journey.scenario.value.diagnostics.join(' & ')
                      : 'Tanpa Penunjang'
                  }}
                  ·
                  {{
                    [
                      journey.scenario.value.payment ? 'Kasir' : null,
                      journey.scenario.value.prescription ? 'Farmasi' : null,
                    ]
                      .filter(Boolean)
                      .join(' + ') || 'Langsung Pulang'
                  }}
                </span>
              </div>

              <!-- Reopen Interactive Modal CTA if closed -->
              <button
                v-if="
                  journey.currentStep.value.interactive === 'apm' && !journey.isApmOverlayOpen.value
                "
                type="button"
                class="mt-2.5 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#14B8A6] text-xs font-bold text-white transition-colors hover:bg-[#0d9488] cursor-pointer"
                @click="journey.openApmOverlay()"
              >
                <MonitorSmartphone class="h-4 w-4" />
                <span>Buka Layar APM (Simulasi)</span>
              </button>
              <button
                v-else-if="
                  journey.currentStep.value.interactive === 'choice' &&
                  !journey.isChoiceOverlayOpen.value
                "
                type="button"
                class="mt-2.5 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#14B8A6] text-xs font-bold text-white transition-colors hover:bg-[#0d9488] cursor-pointer"
                @click="journey.openChoiceOverlay()"
              >
                <SlidersHorizontal class="h-4 w-4" />
                <span>Atur Penunjang &amp; Layanan</span>
              </button>

              <!-- Sleek Bottom Navigation Controls -->
              <div class="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  :disabled="journey.isFirstStep.value"
                  aria-label="Langkah sebelumnya"
                  class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
                  @click="handleBack"
                >
                  <ArrowLeft class="h-4 w-4" />
                </button>

                <button
                  v-if="!journey.isLastStep.value"
                  type="button"
                  aria-label="Langkah selanjutnya"
                  class="flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-slate-950 px-4 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#0C5278] active:scale-[0.99] cursor-pointer"
                  @click="handleNext"
                >
                  <span>Lanjut</span>
                  <ArrowRight class="h-4 w-4" />
                </button>

                <button
                  v-else
                  type="button"
                  aria-label="Ulangi simulasi dari awal"
                  class="flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#14B8A6] px-4 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#0d9488] active:scale-[0.99] cursor-pointer"
                  @click="handleOpenPicker"
                >
                  <RotateCcw class="h-4 w-4" />
                  <span>Pilih Alur Lain</span>
                </button>

                <button
                  type="button"
                  :aria-label="journey.isAutoplay.value ? 'Jeda otomatis' : 'Jalan otomatis'"
                  :title="journey.isAutoplay.value ? 'Jeda otomatis' : 'Lanjut otomatis'"
                  class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border transition-colors cursor-pointer"
                  :class="
                    journey.isAutoplay.value
                      ? 'border-[#0891B2] bg-[#E8F2F7] text-[#0C5278]'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  "
                  @click="handleToggleAutoplay"
                >
                  <Pause v-if="journey.isAutoplay.value" class="h-4 w-4" />
                  <Play v-else class="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Interactive APM simulation modal -->
        <APMOverlay
          :open="journey.isApmOverlayOpen.value"
          :scenario="journey.scenario.value"
          @close="journey.closeApmOverlay()"
          @tap="
            () => {
              journey.triggerQuickTap()
              narration.playChime('tap')
            }
          "
          @resolve="(outcome, visitType) => journey.resolveApmOutcome(outcome, visitType)"
        />

        <!-- Interactive Clinical / Diagnostics / Settlement scenario modal (P4-05) -->
        <ClinicalChoiceOverlay
          :open="journey.isChoiceOverlayOpen.value"
          :scenario="journey.scenario.value"
          @close="journey.closeChoiceOverlay()"
          @resolve="(patch) => journey.resolveClinicalChoice(patch)"
        />
      </div>

      <!-- Minimalist Reference-Style Numbered Bottom Stage Bar (Desktop) -->
      <BottomStageBar
        v-if="!journey.textFallbackMode.value"
        :steps="journey.steps.value"
        :active-index="journey.activeIndex.value"
        @select-stage="journey.jumpToStage"
      />
    </main>
  </div>
</template>
