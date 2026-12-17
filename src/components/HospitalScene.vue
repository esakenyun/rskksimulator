<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { TresCanvas } from '@tresjs/core'
import { LocateFixed, Move3d } from 'lucide-vue-next'
import type { CameraPresetKey } from '@/data/layout'
import type { DialoguePayload, Step } from '@/data/journeys'
import type { TransitionMode } from '@/composables/useJourney'
import SceneStage from './SceneStage.vue'
import DialogueBubble from './DialogueBubble.vue'
import Button from './ui/Button.vue'

defineProps<{
  step: Step
  transitionMode: TransitionMode
  navigationToken: number
  quickTapToken: number
  reducedMotion: boolean
  showBubble: boolean
}>()

const emit = defineEmits<{
  animationStart: []
  animationComplete: []
  dialogueChange: [payload: DialoguePayload | null]
  webglError: [message: string]
}>()

const containerRef = ref<HTMLElement | null>(null)
const containerSize = ref({ width: 1200, height: 800 })
const activeDialogue = ref<DialoguePayload | null>(null)
const bubblePos = ref({ x: 600, y: 300, visible: false })
const resetViewToken = ref(0)
const cameraJumpPreset = ref<CameraPresetKey | null>(null)
const cameraJumpToken = ref(0)
const hasWebgl = ref(true)

const dprCap = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.5) : 1

let resizeObserver: ResizeObserver | null = null

const detectWebglSupport = (): boolean => {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    return Boolean(gl)
  } catch {
    return false
  }
}

const syncSize = () => {
  if (!containerRef.value) return
  const rect = containerRef.value.getBoundingClientRect()
  containerSize.value = { width: rect.width, height: rect.height }
}

const handleDialogueChange = (payload: DialoguePayload | null) => {
  activeDialogue.value = payload
  emit('dialogueChange', payload)
}

const handleResetView = () => {
  resetViewToken.value += 1
}

const handleCanvasError = () => {
  hasWebgl.value = false
  emit('webglError', 'WebGL tidak dapat diinisialisasi di perangkat ini.')
}

onMounted(() => {
  hasWebgl.value = detectWebglSupport()
  if (!hasWebgl.value) {
    emit('webglError', 'Browser atau perangkat tidak mendukung WebGL.')
    return
  }

  syncSize()
  if (typeof ResizeObserver !== 'undefined' && containerRef.value) {
    resizeObserver = new ResizeObserver(syncSize)
    resizeObserver.observe(containerRef.value)
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
})
</script>

<template>
  <div
    ref="containerRef"
    class="relative h-full w-full overflow-hidden bg-[radial-gradient(circle_at_68%_32%,#F7FBFE_0%,#EAF3F8_55%,#DCEAF2_100%)]"
  >
    <TresCanvas
      v-if="hasWebgl"
      clear-color="#EAF3F8"
      :dpr="dprCap"
      shadows
      antialias
      power-preference="high-performance"
      class="block h-full w-full"
      @error="handleCanvasError"
    >
      <SceneStage
        :step="step"
        :transition-mode="transitionMode"
        :navigation-token="navigationToken"
        :quick-tap-token="quickTapToken"
        :reduced-motion="reducedMotion"
        :reset-view-token="resetViewToken"
        :camera-jump-preset="cameraJumpPreset"
        :camera-jump-token="cameraJumpToken"
        @dialogue-change="handleDialogueChange"
        @bubble-position="(pos) => (bubblePos = pos)"
        @animation-start="emit('animationStart')"
        @animation-complete="emit('animationComplete')"
      />
    </TresCanvas>

    <!-- Multi-role HTML speech bubble anchored directly above the speaking 3D actor -->
    <DialogueBubble
      :dialogue="showBubble ? activeDialogue : null"
      :x="bubblePos.x"
      :y="bubblePos.y"
      :visible="showBubble && bubblePos.visible"
      :container-width="containerSize.width"
      :container-height="containerSize.height"
    />

    <!-- Bottom-right discreet camera orbit hint & Reset View button -->
    <div
      class="absolute right-3 bottom-3 z-20 flex items-center gap-2 sm:right-5 lg:bottom-20"
    >
      <div
        class="pointer-events-none hidden items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-3 py-1.5 text-[11px] font-medium text-slate-600 shadow-xs backdrop-blur-md md:inline-flex"
      >
        <Move3d class="h-3.5 w-3.5 text-[#0891B2]" />
        <span>Seret untuk orbit · Pinch/Scroll untuk zoom</span>
      </div>
      <Button
        variant="outline"
        size="sm"
        aria-label="Reset sudut dan zoom kamera"
        class="h-9 rounded-full border-white/90 bg-white/90 px-3 text-[#0C5278] shadow-sm backdrop-blur-md hover:bg-white"
        @click="handleResetView"
      >
        <LocateFixed class="h-3.5 w-3.5" />
        <span>Reset View</span>
      </Button>
    </div>
  </div>
</template>
