<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { useLoop, useTres } from '@tresjs/core'
import { LAYOUT, type CameraPresetKey } from '@/data/layout'
import type { DialoguePayload, SpeakerId, Step } from '@/data/journeys'
import type { TransitionMode } from '@/composables/useJourney'
import { createSceneMotion, type MotionController } from '@/composables/useSceneMotion'
import { createHospitalDiorama } from '@/three/rooms'
import { createCharacter } from '@/three/character'

const props = defineProps<{
  step: Step
  transitionMode: TransitionMode
  navigationToken: number
  quickTapToken: number
  reducedMotion: boolean
  resetViewToken: number
  cameraJumpPreset: CameraPresetKey | null
  cameraJumpToken: number
}>()

const emit = defineEmits<{
  dialogueChange: [payload: DialoguePayload | null]
  bubblePosition: [pos: { x: number; y: number; visible: boolean }]
  animationStart: []
  animationComplete: []
}>()

const { camera, renderer, sizes } = useTres()
const { onBeforeRender } = useLoop()

const orthoCameraRef = ref<THREE.OrthographicCamera | null>(null)

const diorama = createHospitalDiorama()
// Main patient wears crisp RSKK cyan jacket + iconic navy crossbody sling bag!
const patient = createCharacter({
  jacket: 0x0891b2,
  shirt: 0xffffff,
  pants: 0x1e3a5f,
  hairStyle: 'short',
  hasSlingBag: true,
})

const FRUSTUM_SIZE = 13.6
const tmpVec = new THREE.Vector3()
let activeSpeaker: SpeakerId = 'patient'

let controls: OrbitControls | null = null
let motion: MotionController | null = null
let isDisposed = false
let userZoomLocked = false
let lastObservedZoom = 1
let isPointerInteracting = false

const isMobileViewport = () => (sizes.width.value || window.innerWidth) < 768

const updateCameraFrustum = () => {
  const cam = orthoCameraRef.value ?? (camera.value as THREE.OrthographicCamera | null)
  if (!cam || !cam.isOrthographicCamera) return
  const width = Math.max(1, sizes.width.value || 1)
  const height = Math.max(1, sizes.height.value || 1)
  const aspect = width / height
  cam.left = (-FRUSTUM_SIZE * aspect) / 2
  cam.right = (FRUSTUM_SIZE * aspect) / 2
  cam.top = FRUSTUM_SIZE / 2
  cam.bottom = -FRUSTUM_SIZE / 2
  cam.near = 0.1
  cam.far = 90
  cam.updateProjectionMatrix()
}

const onControlsStart = () => {
  isPointerInteracting = true
  motion?.pauseCameraTween()
  const cam = orthoCameraRef.value ?? (camera.value as THREE.OrthographicCamera | null)
  if (cam && cam.isOrthographicCamera) {
    lastObservedZoom = cam.zoom
  }
}

const onControlsChange = () => {
  const cam = orthoCameraRef.value ?? (camera.value as THREE.OrthographicCamera | null)
  if (!cam || !cam.isOrthographicCamera) return
  // Detect manual pinch-zoom or scroll-zoom by user (NOT programmatic GSAP camera tween!)
  if (isPointerInteracting && !motion?.isCameraTweening()) {
    if (Math.abs(cam.zoom - lastObservedZoom) > 0.015) {
      userZoomLocked = true
      lastObservedZoom = cam.zoom
    }
  }
}

const onControlsEnd = () => {
  isPointerInteracting = false
}

const initSceneControllers = () => {
  const cam = orthoCameraRef.value ?? (camera.value as THREE.OrthographicCamera | null)
  const domElement = renderer.domElement
  if (!cam || !cam.isOrthographicCamera || !domElement || motion) return

  updateCameraFrustum()

  const initCam = LAYOUT.cameras.overview
  cam.position.set(...initCam.position)

  controls = new OrbitControls(cam, domElement)
  controls.target.set(...initCam.target)
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.enablePan = false
  controls.minZoom = 0.34
  controls.maxZoom = 2.65
  controls.minPolarAngle = 0.42
  controls.maxPolarAngle = Math.PI / 2.25
  controls.minAzimuthAngle = 0.05
  controls.maxAzimuthAngle = Math.PI * 0.48
  controls.addEventListener('start', onControlsStart)
  controls.addEventListener('change', onControlsChange)
  controls.addEventListener('end', onControlsEnd)
  controls.update()

  motion = createSceneMotion(patient, diorama, cam, controls, {
    onDialogueChange: (payload) => {
      activeSpeaker = payload?.speaker ?? 'patient'
      emit('dialogueChange', payload)
    },
    onAnimationStart: () => emit('animationStart'),
    onAnimationComplete: () => emit('animationComplete'),
  })

  // Start showing full overview on initial entry before user launches flow
  motion.playStep(props.step, 'instant', isMobileViewport(), false)
  lastObservedZoom = cam.zoom
}

// Only update projection frustum on resize — NEVER force zoom-out when user zoomed on mobile!
watch(
  [() => sizes.width.value, () => sizes.height.value],
  () => {
    updateCameraFrustum()
  },
  { immediate: true },
)

watch(
  () => props.navigationToken,
  () => {
    if (!motion) return
    motion.playStep(props.step, props.transitionMode, isMobileViewport(), userZoomLocked)
  },
)

watch(
  () => props.quickTapToken,
  () => {
    if (!motion || props.reducedMotion) return
    motion.playQuickTap()
  },
)

watch(
  () => props.resetViewToken,
  () => {
    if (!motion) return
    userZoomLocked = false
    motion.resetCameraView(props.step.camera, isMobileViewport())
  },
)

watch(
  () => props.cameraJumpToken,
  () => {
    if (!motion || !props.cameraJumpPreset) return
    userZoomLocked = false
    motion.resetCameraView(props.cameraJumpPreset, isMobileViewport())
  },
)

onMounted(() => {
  initSceneControllers()
})

const { off } = onBeforeRender(({ elapsed }) => {
  if (isDisposed) return
  if (!motion) {
    initSceneControllers()
  }
  controls?.update()
  motion?.updateIdle(elapsed, props.reducedMotion)
  diorama.updateDoorsForPosition(patient.root.position)

  const cam = orthoCameraRef.value ?? (camera.value as THREE.OrthographicCamera | null)
  if (cam && sizes.width.value > 0 && sizes.height.value > 0) {
    const speakerRig =
      activeSpeaker === 'patient' ? patient : (diorama.staff[activeSpeaker] ?? patient)
    speakerRig.headAnchorWorldPos(tmpVec)
    tmpVec.project(cam)
    const x = (tmpVec.x * 0.5 + 0.5) * sizes.width.value
    const y = (-tmpVec.y * 0.5 + 0.5) * sizes.height.value
    const visible = tmpVec.z >= -1 && tmpVec.z <= 1
    emit('bubblePosition', { x, y, visible })
  }
})

onBeforeUnmount(() => {
  isDisposed = true
  off()
  if (controls) {
    controls.removeEventListener('start', onControlsStart)
    controls.removeEventListener('change', onControlsChange)
    controls.removeEventListener('end', onControlsEnd)
    controls.dispose()
    controls = null
  }
  motion?.dispose()
  motion = null
  patient.dispose()
  diorama.dispose()
})
</script>

<template>
  <TresOrthographicCamera
    ref="orthoCameraRef"
    :position="LAYOUT.cameras.overview.position"
    :look-at="LAYOUT.cameras.overview.target"
    :left="-7.2"
    :right="7.2"
    :top="6.8"
    :bottom="-6.8"
    :near="0.1"
    :far="90"
    :zoom="1"
  />

  <!-- Soft architectural studio lighting matching clean editorial clay diorama feel -->
  <TresAmbientLight :intensity="0.52" color="#F7FBFE" />
  <TresHemisphereLight :args="['#F7FCFF', '#C4DDE9', 0.9]" />
  <TresDirectionalLight
    :position="[18, 26, 19]"
    :intensity="1.38"
    color="#FFFDF8"
    cast-shadow
    :shadow-mapSize-width="1024"
    :shadow-mapSize-height="1024"
    :shadow-camera-left="-18"
    :shadow-camera-right="18"
    :shadow-camera-top="18"
    :shadow-camera-bottom="-18"
    :shadow-camera-near="1"
    :shadow-camera-far="75"
    :shadow-bias="-0.0005"
    :shadow-radius="3"
  />

  <primitive :object="diorama.root" />
  <primitive :object="patient.root" />
</template>
