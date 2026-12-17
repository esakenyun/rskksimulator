import { computed, getCurrentInstance, onBeforeUnmount, ref } from 'vue'
import {
  ALL_SCENARIO_PRESETS,
  BPJS_SCENARIO_PRESETS,
  UMUM_SCENARIO_PRESETS,
  buildSteps,
  type DiagnosticType,
  type Scenario,
  type StageKey,
  type Step,
} from '@/data/journeys'

export type TransitionMode = 'animate' | 'instant'

export interface ClinicalChoicePatch {
  diagnostics: DiagnosticType[]
  diagnosticsResult: 'READY' | 'PENDING'
  disposition: 'COMPLETED' | 'OUT_OF_SCOPE'
  prescription: boolean
  payment: boolean
  settlementOrder: 'CASHIER_FIRST' | 'PHARMACY_FIRST'
}

export interface JourneyOptions {
  steps?: Step[]
  initialScenario?: Scenario
  initialReducedMotion?: boolean
}

export function useJourney(options: JourneyOptions = {}) {
  const customSteps = ref<Step[] | null>(options.steps ?? null)
  const scenario = ref<Scenario>({
    ...(options.initialScenario ?? BPJS_SCENARIO_PRESETS[0].scenario),
  })
  const activePresetId = ref<string>(BPJS_SCENARIO_PRESETS[0].id)

  const steps = computed<Step[]>(() => {
    if (customSteps.value) return customSteps.value
    return buildSteps(scenario.value)
  })

  const activeIndex = ref(0)
  const hasStarted = ref(false)
  const isAnimating = ref(false)
  const isAutoplay = ref(false)
  const isApmOverlayOpen = ref(false)
  const isChoiceOverlayOpen = ref(false)
  const transitionMode = ref<TransitionMode>('instant')
  const navigationToken = ref(0)
  const quickTapToken = ref(0)
  let waitingForAudio = false

  const detectReducedMotion = (): boolean => {
    if (typeof options.initialReducedMotion === 'boolean') {
      return options.initialReducedMotion
    }
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches
    }
    return false
  }

  const reducedMotion = ref(detectReducedMotion())
  const textFallbackMode = ref(false)
  const webglError = ref<string | null>(null)

  let autoplayTimer: ReturnType<typeof setTimeout> | null = null

  const clearAutoplayTimer = () => {
    if (autoplayTimer !== null) {
      clearTimeout(autoplayTimer)
      autoplayTimer = null
    }
  }

  const currentStep = computed(() => steps.value[activeIndex.value] ?? steps.value[0])
  const totalSteps = computed(() => steps.value.length)
  const isFirstStep = computed(() => activeIndex.value === 0)
  const isLastStep = computed(() => activeIndex.value >= steps.value.length - 1)
  const isInteractiveStep = computed(() => Boolean(currentStep.value?.interactive))
  const progressPercent = computed(() => {
    if (steps.value.length <= 1) return 100
    return Math.round(((activeIndex.value + 1) / steps.value.length) * 100)
  })

  const syncInteractiveState = () => {
    const step = currentStep.value
    if (step?.interactive === 'apm') {
      stopAutoplay()
      isApmOverlayOpen.value = true
      isChoiceOverlayOpen.value = false
    } else if (step?.interactive === 'choice') {
      stopAutoplay()
      isChoiceOverlayOpen.value = true
      isApmOverlayOpen.value = false
    } else {
      isApmOverlayOpen.value = false
      isChoiceOverlayOpen.value = false
    }
  }

  const commitNavigation = (nextIdx: number, mode: TransitionMode) => {
    clearAutoplayTimer()
    const clamped = Math.max(0, Math.min(steps.value.length - 1, nextIdx))
    activeIndex.value = clamped
    transitionMode.value = reducedMotion.value || textFallbackMode.value ? 'instant' : mode
    syncInteractiveState()
    navigationToken.value += 1
  }

  const next = () => {
    if (isLastStep.value) {
      stopAutoplay()
      return
    }
    commitNavigation(activeIndex.value + 1, 'animate')
  }

  const back = () => {
    stopAutoplay()
    if (isFirstStep.value) return
    commitNavigation(activeIndex.value - 1, 'instant')
  }

  const reset = () => {
    stopAutoplay()
    isApmOverlayOpen.value = false
    isChoiceOverlayOpen.value = false
    commitNavigation(0, 'instant')
  }

  const startFlow = () => {
    stopAutoplay()
    isApmOverlayOpen.value = false
    isChoiceOverlayOpen.value = false
    hasStarted.value = true
    isAutoplay.value = true
    commitNavigation(0, 'instant')
    // Start 1-by-1 auto progression cleanly after Step 1 narration/pause
    scheduleAutoplayAdvance()
  }

  const openFlowPicker = () => {
    stopAutoplay()
    isApmOverlayOpen.value = false
    isChoiceOverlayOpen.value = false
    hasStarted.value = false
    commitNavigation(0, 'instant')
  }

  const jumpToStage = (stageKey: StageKey) => {
    const idx = steps.value.findIndex((s) => s.stage === stageKey)
    if (idx === -1) return
    hasStarted.value = true
    goTo(idx, 'instant')
  }

  const goTo = (index: number, mode: TransitionMode = 'instant') => {
    stopAutoplay()
    commitNavigation(index, mode)
  }

  const activePayer = computed<'BPJS' | 'UMUM'>(() => scenario.value.payer)
  const availablePresets = computed(() =>
    activePayer.value === 'UMUM' ? UMUM_SCENARIO_PRESETS : BPJS_SCENARIO_PRESETS,
  )

  const selectPreset = (presetId: string) => {
    const preset = ALL_SCENARIO_PRESETS.find((p) => p.id === presetId)
    if (!preset) return
    stopAutoplay()
    isApmOverlayOpen.value = false
    isChoiceOverlayOpen.value = false
    customSteps.value = null
    activePresetId.value = preset.id
    scenario.value = { ...preset.scenario, diagnostics: [...preset.scenario.diagnostics] }
    commitNavigation(0, 'instant')
  }

  const selectPayer = (payer: 'BPJS' | 'UMUM') => {
    if (scenario.value.payer === payer) return
    const defaultPreset = payer === 'UMUM' ? UMUM_SCENARIO_PRESETS[0] : BPJS_SCENARIO_PRESETS[0]
    selectPreset(defaultPreset.id)
  }

  const openApmOverlay = () => {
    if (currentStep.value?.interactive === 'apm') {
      stopAutoplay()
      isApmOverlayOpen.value = true
    }
  }

  const closeApmOverlay = () => {
    isApmOverlayOpen.value = false
  }

  const openChoiceOverlay = () => {
    if (currentStep.value?.interactive === 'choice') {
      stopAutoplay()
      isChoiceOverlayOpen.value = true
    }
  }

  const closeChoiceOverlay = () => {
    isChoiceOverlayOpen.value = false
  }

  const resolveClinicalChoice = (patch: ClinicalChoicePatch) => {
    stopAutoplay()
    isChoiceOverlayOpen.value = false
    scenario.value = {
      ...scenario.value,
      diagnostics: Array.from(new Set(patch.diagnostics)),
      diagnosticsResult: patch.diagnosticsResult,
      disposition: patch.disposition,
      prescription: patch.prescription,
      payment: patch.payment,
      settlementOrder: patch.settlementOrder,
    }
    commitNavigation(activeIndex.value + 1, 'animate')
  }

  const toggleDiagnostic = (diag: DiagnosticType) => {
    const current = scenario.value.diagnostics
    const nextDiags = current.includes(diag)
      ? current.filter((d) => d !== diag)
      : [...current, diag]
    scenario.value = { ...scenario.value, diagnostics: nextDiags }
    if (activeIndex.value >= steps.value.length) {
      commitNavigation(steps.value.length - 1, 'instant')
    }
  }

  const togglePayment = () => {
    scenario.value = { ...scenario.value, payment: !scenario.value.payment }
    if (activeIndex.value >= steps.value.length) {
      commitNavigation(steps.value.length - 1, 'instant')
    }
  }

  const togglePrescription = () => {
    scenario.value = { ...scenario.value, prescription: !scenario.value.prescription }
    if (activeIndex.value >= steps.value.length) {
      commitNavigation(steps.value.length - 1, 'instant')
    }
  }

  const triggerQuickTap = () => {
    quickTapToken.value += 1
  }

  /**
   * Rebuilds the suffix array after user picks an outcome in APMOverlay
   * while keeping prefix steps & activeIndex intact, then advances cleanly.
   */
  const resolveApmOutcome = (
    outcome: 'APM_OK' | 'APM_HELP',
    visitType?: 'CONTROL' | 'REFERRAL',
  ) => {
    stopAutoplay()
    isApmOverlayOpen.value = false
    scenario.value = {
      ...scenario.value,
      registration: outcome,
      ...(visitType ? { visitType } : {}),
    }

    // Sync active preset highlight if matching
    if (outcome === 'APM_HELP') {
      activePresetId.value = 'bpjs-apm-help'
    } else if (scenario.value.visitType === 'REFERRAL') {
      activePresetId.value = 'bpjs-referral-apm'
    } else {
      activePresetId.value = 'bpjs-control-apm'
    }

    commitNavigation(activeIndex.value + 1, 'animate')
  }

  const scheduleAutoplayAdvance = () => {
    clearAutoplayTimer()
    if (!isAutoplay.value || isAnimating.value || waitingForAudio) return
    if (isLastStep.value || currentStep.value?.interactive) {
      isAutoplay.value = false
      return
    }
    const hold = currentStep.value?.audioFile ? 950 : (currentStep.value?.holdMs ?? 2400)
    autoplayTimer = setTimeout(() => {
      if (!isAutoplay.value || isLastStep.value || currentStep.value?.interactive) {
        isAutoplay.value = false
        return
      }
      commitNavigation(activeIndex.value + 1, 'animate')
    }, hold)
  }

  const notifyAudioStart = () => {
    waitingForAudio = true
    clearAutoplayTimer()
  }

  const notifyAudioComplete = () => {
    waitingForAudio = false
    if (isAutoplay.value && !isAnimating.value) {
      scheduleAutoplayAdvance()
    }
  }

  const toggleAutoplay = () => {
    if (isAutoplay.value) {
      stopAutoplay()
      return
    }
    if (currentStep.value?.interactive === 'apm') {
      openApmOverlay()
      return
    }
    if (currentStep.value?.interactive === 'choice') {
      openChoiceOverlay()
      return
    }
    isAutoplay.value = true
    if (isLastStep.value) {
      commitNavigation(0, 'instant')
      scheduleAutoplayAdvance()
      return
    }
    if (!isAnimating.value) {
      commitNavigation(activeIndex.value + 1, 'animate')
    }
  }

  const stopAutoplay = () => {
    isAutoplay.value = false
    waitingForAudio = false
    clearAutoplayTimer()
  }

  const notifyAnimationStart = () => {
    isAnimating.value = true
    clearAutoplayTimer()
  }

  const notifyAnimationComplete = () => {
    isAnimating.value = false
    if (isAutoplay.value) {
      scheduleAutoplayAdvance()
    }
  }

  const setReducedMotion = (value: boolean) => {
    reducedMotion.value = value
  }

  const setTextFallbackMode = (value: boolean) => {
    textFallbackMode.value = value
    if (value) {
      isAnimating.value = false
      if (isAutoplay.value) scheduleAutoplayAdvance()
    }
  }

  const reportWebglError = (message: string) => {
    webglError.value = message
    textFallbackMode.value = true
    isAnimating.value = false
  }

  if (getCurrentInstance()) {
    onBeforeUnmount(() => {
      clearAutoplayTimer()
    })
  }

  return {
    scenario,
    activePayer,
    availablePresets,
    activePresetId,
    steps,
    activeIndex,
    hasStarted,
    currentStep,
    totalSteps,
    isFirstStep,
    isLastStep,
    isInteractiveStep,
    progressPercent,
    isAnimating,
    isAutoplay,
    isApmOverlayOpen,
    isChoiceOverlayOpen,
    transitionMode,
    navigationToken,
    quickTapToken,
    reducedMotion,
    textFallbackMode,
    webglError,
    next,
    back,
    reset,
    startFlow,
    openFlowPicker,
    jumpToStage,
    goTo,
    selectPayer,
    selectPreset,
    openApmOverlay,
    closeApmOverlay,
    openChoiceOverlay,
    closeChoiceOverlay,
    triggerQuickTap,
    resolveApmOutcome,
    resolveClinicalChoice,
    toggleDiagnostic,
    togglePayment,
    togglePrescription,
    toggleAutoplay,
    stopAutoplay,
    notifyAnimationStart,
    notifyAnimationComplete,
    notifyAudioStart,
    notifyAudioComplete,
    setReducedMotion,
    setTextFallbackMode,
    reportWebglError,
  }
}
