import gsap from 'gsap'
import * as THREE from 'three'
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { LAYOUT, type AnchorPoint, type CameraPresetKey } from '@/data/layout'
import { SPEAKER_LABELS, type DialoguePayload, type Step } from '@/data/journeys'
import { CHARACTER_SEATED_HIP_Y, CHARACTER_STANDING_HIP_Y, type CharacterRig } from '@/three/character'
import type { HospitalDioramaHandle } from '@/three/rooms'
import type { TransitionMode } from './useJourney'

export interface MotionCallbacks {
  onDialogueChange: (payload: DialoguePayload | null) => void
  onAnimationStart: () => void
  onAnimationComplete: () => void
}

export interface MotionController {
  playStep: (step: Step, mode: TransitionMode, isMobile: boolean, preserveZoom: boolean) => void
  playQuickTap: () => void
  resetCameraView: (presetKey: CameraPresetKey, isMobile: boolean) => void
  pauseCameraTween: () => void
  isCameraTweening: () => boolean
  updateIdle: (elapsedSec: number, reducedMotion: boolean) => void
  dispose: () => void
}

/**
 * Shortest angular distance between two radian angles in [-PI, PI].
 */
export function shortestAngleDelta(from: number, to: number): number {
  let diff = (to - from) % (Math.PI * 2)
  if (diff > Math.PI) diff -= Math.PI * 2
  if (diff < -Math.PI) diff += Math.PI * 2
  return diff
}

export function createSceneMotion(
  character: CharacterRig,
  diorama: HospitalDioramaHandle,
  camera: THREE.OrthographicCamera,
  controls: OrbitControls,
  callbacks: MotionCallbacks,
): MotionController {
  let activeTimeline: gsap.core.Timeline | null = null
  let activeCameraTween: gsap.core.Timeline | null = null
  let isCharacterBusy = false
  let isSeated = false
  let isLying = false

  const killCharacterTimeline = () => {
    if (activeTimeline) {
      activeTimeline.kill()
      activeTimeline = null
    }
    isCharacterBusy = false
  }

  const pauseCameraTween = () => {
    if (activeCameraTween) {
      activeCameraTween.kill()
      activeCameraTween = null
    }
  }

  const isCameraTweening = () => activeCameraTween !== null

  const getResponsiveZoom = (baseZoom: number, isMobile: boolean) => {
    return isMobile ? baseZoom * 0.62 : baseZoom
  }

  const tweenCameraTo = (
    presetKey: CameraPresetKey,
    instant: boolean,
    isMobile: boolean,
    preserveZoom: boolean,
  ) => {
    pauseCameraTween()
    const preset = LAYOUT.cameras[presetKey]
    const targetZoom = preserveZoom ? camera.zoom : getResponsiveZoom(preset.zoom, isMobile)

    // Keep mobile target centered slightly closer to scene center (no left desktop sidebar offset)
    const tx = isMobile ? preset.target[0] + 1.2 : preset.target[0]
    const ty = preset.target[1]
    const tz = preset.target[2]

    if (instant) {
      camera.position.set(...preset.position)
      controls.target.set(tx, ty, tz)
      if (!preserveZoom) {
        camera.zoom = targetZoom
        camera.updateProjectionMatrix()
      }
      controls.update()
      return
    }

    const camState = {
      px: camera.position.x,
      py: camera.position.y,
      pz: camera.position.z,
      tx: controls.target.x,
      ty: controls.target.y,
      tz: controls.target.z,
      zoom: camera.zoom,
    }

    activeCameraTween = gsap.timeline({
      onComplete: () => {
        activeCameraTween = null
      },
    })

    activeCameraTween.to(camState, {
      px: preset.position[0],
      py: preset.position[1],
      pz: preset.position[2],
      tx,
      ty,
      tz,
      zoom: targetZoom,
      duration: 0.95,
      ease: 'power2.inOut',
      onUpdate: () => {
        camera.position.set(camState.px, camState.py, camState.pz)
        controls.target.set(camState.tx, camState.ty, camState.tz)
        if (!preserveZoom) {
          camera.zoom = camState.zoom
          camera.updateProjectionMatrix()
        }
        controls.update()
      },
    })
  }

  const resetEnvironmentStates = () => {
    Object.values(diorama.staff).forEach((s) => s.resetPose())
    diorama.labChair.setChecking(false)
    diorama.radiology.setScanning(false)
    diorama.radiology.slidingTable.position.z = 0.45
  }

  const snapCharacterToAnchor = (anchor: AnchorPoint, seated: boolean) => {
    character.root.position.set(...anchor.position)
    character.root.rotation.set(0, anchor.rotationY, 0)
    character.resetPose()
    resetEnvironmentStates()
    if (seated) {
      character.applySeatedPose(1)
    }
    isSeated = seated
    isLying = false
  }

  const buildDialogue = (step: Step): DialoguePayload | null => {
    if (!step.dialogue) return null
    const speaker = step.speaker ?? 'patient'
    return {
      speaker,
      speakerLabel: step.speakerLabel ?? SPEAKER_LABELS[speaker],
      text: step.dialogue,
    }
  }

  const isSeatedAction = (action: Step['action']) =>
    action === 'sit' || action === 'stand' || action === 'talk' || action === 'labCheck'

  const playStep = (
    step: Step,
    mode: TransitionMode,
    isMobile: boolean,
    preserveZoom: boolean,
  ) => {
    killCharacterTimeline()

    diorama.setHighlight(step.highlight)
    diorama.setQueueCalled(Boolean(step.queueCalled))
    diorama.activeRibbon.setPath(step.path ?? null)

    // Instant / Back / Reset / Reduced Motion deterministic checkpoint
    if (mode === 'instant') {
      const seated = isSeatedAction(step.action)
      snapCharacterToAnchor(step.endAnchor, seated)
      if (step.action === 'labCheck') {
        diorama.labChair.setChecking(true)
        character.rightArm.rotation.set(-0.75, 0, -0.35)
        character.rightForearm.rotation.set(-0.55, 0, 0)
      } else if (step.action === 'radScan') {
        // Show crisp scanning tableau when jumping directly to P4-06R
        const radBase = LAYOUT.props.radiologyPos
        diorama.radiology.slidingTable.position.z = -0.15
        diorama.radiology.setScanning(true)
        character.root.position.set(radBase[0], 0.88, radBase[2] + 0.55)
        character.root.rotation.set(-Math.PI / 2, 0, 0)
        isSeated = false
        isLying = true
      }
      diorama.apm.setScreenState(step.apmScreenState ?? 'ready')
      callbacks.onDialogueChange(buildDialogue(step))
      tweenCameraTo(step.camera, true, isMobile, preserveZoom)
      callbacks.onAnimationComplete()
      return
    }

    // Forward animated transition
    isCharacterBusy = true
    callbacks.onAnimationStart()
    callbacks.onDialogueChange(null)

    const startSeated = step.action === 'stand' || (step.action === 'talk' && !step.path)
    snapCharacterToAnchor(step.startAnchor, startSeated)

    if (step.action === 'tap') {
      diorama.apm.setScreenState('ready')
    } else {
      diorama.apm.setScreenState(step.apmScreenState ?? 'ready')
    }

    tweenCameraTo(step.camera, false, isMobile, preserveZoom)

    const tl = gsap.timeline({
      onComplete: () => {
        activeTimeline = null
        isCharacterBusy = false
        callbacks.onAnimationComplete()
      },
    })
    activeTimeline = tl

    // 1. Continuous curved path walking
    let currentRotY = step.startAnchor.rotationY

    if (step.path && step.path.length > 1) {
      const points = step.path.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
      const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.35)
      const totalDist = curve.getLength()

      if (totalDist > 0.05) {
        const startTangent = curve.getTangentAt(0)
        const initialHeading = Math.atan2(startTangent.x, startTangent.z)
        const startTurnDelta = shortestAngleDelta(currentRotY, initialHeading)

        if (Math.abs(startTurnDelta) > 0.35) {
          const targetStartRot = currentRotY + startTurnDelta
          currentRotY = targetStartRot
          tl.to(character.root.rotation, {
            y: targetStartRot,
            duration: Math.min(0.3, Math.max(0.16, Math.abs(startTurnDelta) * 0.12)),
            ease: 'power2.out',
          })
        }

        const walkSpeed = 2.05 // crisp natural diorama pace across 24.4m complex
        const totalDuration = Math.max(0.65, totalDist / walkSpeed)
        const phasePerMeter = 6.0
        const walkProxy = { dist: 0 }
        const pointTmp = new THREE.Vector3()
        const tangentTmp = new THREE.Vector3()
        let liveHeading = currentRotY

        tl.to(walkProxy, {
          dist: totalDist,
          duration: totalDuration,
          ease: 'power1.inOut',
          onUpdate: () => {
            const u = THREE.MathUtils.clamp(walkProxy.dist / totalDist, 0, 1)
            curve.getPointAt(u, pointTmp)
            curve.getTangentAt(u, tangentTmp)

            character.root.position.set(pointTmp.x, pointTmp.y, pointTmp.z)

            const desiredHeading = Math.atan2(tangentTmp.x, tangentTmp.z)
            const diff = shortestAngleDelta(liveHeading, desiredHeading)
            liveHeading += diff * 0.28
            character.root.rotation.y = liveHeading

            const rampIn = THREE.MathUtils.clamp(walkProxy.dist / 0.3, 0, 1)
            const rampOut = THREE.MathUtils.clamp((totalDist - walkProxy.dist) / 0.35, 0, 1)
            const strideAmp = Math.min(rampIn, rampOut)

            character.applyWalkPhase(walkProxy.dist * phasePerMeter, strideAmp)
          },
          onComplete: () => {
            const last = points[points.length - 1]
            character.root.position.set(last.x, last.y, last.z)
            character.resetPose()
          },
        })

        const alignProxy = { t: 0 }
        let alignStartY = 0
        let alignDelta = 0
        tl.to(alignProxy, {
          t: 1,
          duration: 0.26,
          ease: 'power2.inOut',
          onStart: () => {
            alignStartY = character.root.rotation.y
            alignDelta = shortestAngleDelta(alignStartY, step.endAnchor.rotationY)
          },
          onUpdate: () => {
            character.root.rotation.y = alignStartY + alignDelta * alignProxy.t
          },
        })
      }
    } else {
      const staticDelta = shortestAngleDelta(currentRotY, step.endAnchor.rotationY)
      if (Math.abs(staticDelta) > 0.03) {
        tl.to(character.root.rotation, {
          y: currentRotY + staticDelta,
          duration: 0.26,
          ease: 'power2.inOut',
        })
      }
    }

    // 2. Step-specific action choreography
    if (step.action === 'tap') {
      tl.to(character.rightArm.rotation, { x: -1.32, z: -0.05, duration: 0.38, ease: 'power2.out' })
      tl.to(character.rightForearm.rotation, { x: -0.28, duration: 0.38, ease: 'power2.out' }, '<')
      tl.to(character.rightArm.rotation, { x: -1.16, duration: 0.15, ease: 'power2.in' })
      tl.call(() => {
        diorama.apm.setScreenState(step.apmScreenState ?? 'done')
        callbacks.onDialogueChange(buildDialogue(step))
      })
      tl.to(character.rightArm.rotation, { x: -1.32, duration: 0.16, ease: 'power2.out' })
      tl.to(character.head.rotation, {
        x: 0.16,
        duration: 0.2,
        ease: 'power1.inOut',
        yoyo: true,
        repeat: 1,
      })
      tl.to(character.rightArm.rotation, { x: 0, z: -0.07, duration: 0.4, ease: 'power2.inOut' })
      tl.to(character.rightForearm.rotation, { x: -0.08, duration: 0.4, ease: 'power2.inOut' }, '<')
    } else if (step.action === 'sit') {
      const sitProxy = { t: 0 }
      tl.to(character.root.position, {
        x: step.endAnchor.position[0],
        y: step.endAnchor.position[1],
        z: step.endAnchor.position[2],
        duration: 0.78,
        ease: 'power2.inOut',
      })
      tl.to(
        sitProxy,
        {
          t: 1,
          duration: 0.78,
          ease: 'power2.inOut',
          onUpdate: () => character.applySeatedPose(sitProxy.t),
          onComplete: () => {
            isSeated = true
          },
        },
        '<',
      )
      if (step.dialogue) {
        tl.call(() => callbacks.onDialogueChange(buildDialogue(step)))
      }
    } else if (step.action === 'stand') {
      if (step.dialogue) {
        tl.call(() => callbacks.onDialogueChange(buildDialogue(step)))
      }
      tl.to(character.head.rotation, { y: 0.32, x: -0.14, duration: 0.4, ease: 'power2.out' })
      tl.to(character.head.rotation, { x: 0.1, duration: 0.22, yoyo: true, repeat: 1 })
      tl.to(character.head.rotation, { y: 0, x: 0, duration: 0.32, ease: 'power2.inOut' })
    } else if (step.action === 'talk') {
      // Smoothly sit onto consultation chair (Nurse / Doctor) if arriving on foot
      if (!startSeated) {
        const sitProxy = { t: 0 }
        tl.to(sitProxy, {
          t: 1,
          duration: 0.65,
          ease: 'power2.inOut',
          onUpdate: () => character.applySeatedPose(sitProxy.t),
          onComplete: () => {
            isSeated = true
          },
        })
      }
      if (step.dialogue) {
        tl.call(() => callbacks.onDialogueChange(buildDialogue(step)))
      }
      const clinician = step.staffKey ? diorama.staff[step.staffKey] : null
      tl.to(character.head.rotation, {
        x: 0.14,
        duration: 0.26,
        yoyo: true,
        repeat: 2,
        ease: 'sine.inOut',
      })
      if (clinician) {
        tl.to(
          clinician.rightArm.rotation,
          { x: -0.78, duration: 0.34, yoyo: true, repeat: 2, ease: 'sine.inOut' },
          '<',
        )
        tl.to(
          clinician.head.rotation,
          { x: 0.14, duration: 0.28, yoyo: true, repeat: 2, ease: 'sine.inOut' },
          '<',
        )
      }
    } else if (step.action === 'labCheck') {
      // REAL Lab Check: sit onto Lab Check Chair, extend arm onto armrest, LED lights emerald, Lab Officer checks!
      const sitProxy = { t: 0 }
      tl.to(sitProxy, {
        t: 1,
        duration: 0.68,
        ease: 'power2.inOut',
        onUpdate: () => character.applySeatedPose(sitProxy.t),
        onComplete: () => {
          isSeated = true
        },
      })
      tl.call(() => {
        diorama.labChair.setChecking(true)
        callbacks.onDialogueChange(buildDialogue(step))
      })
      // Patient rests right arm gently out onto padded armrest cushion
      tl.to(character.rightArm.rotation, { x: -0.75, z: -0.35, duration: 0.45, ease: 'power2.out' })
      tl.to(character.rightForearm.rotation, { x: -0.55, duration: 0.45, ease: 'power2.out' }, '<')
      // Lab officer leans & gestures warmly over sample tray
      const labOfficer = diorama.staff.labOfficer
      tl.to(
        labOfficer.rightArm.rotation,
        { x: -0.82, duration: 0.4, yoyo: true, repeat: 2, ease: 'sine.inOut' },
        '<0.15',
      )
      tl.to(
        labOfficer.head.rotation,
        { x: 0.18, duration: 0.35, yoyo: true, repeat: 1, ease: 'sine.inOut' },
        '<',
      )
    } else if (step.action === 'radScan') {
      // REAL Radiology Scan: patient lies smoothly onto sliding gantry table, slides INTO glowing scanner ring, scans, and glides back!
      const radBase = LAYOUT.props.radiologyPos
      const radiographer = diorama.staff.radiographer

      tl.call(() => callbacks.onDialogueChange(buildDialogue(step)))

      // Step up & recline onto sliding scanner table
      tl.to(character.root.position, {
        x: radBase[0],
        y: 0.88,
        z: radBase[2] + 1.08,
        duration: 0.65,
        ease: 'power2.inOut',
      })
      tl.to(
        character.root.rotation,
        {
          x: -Math.PI / 2,
          y: 0,
          z: 0,
          duration: 0.65,
          ease: 'power2.inOut',
          onComplete: () => {
            isLying = true
          },
        },
        '<',
      )
      // Radiographer activates scanner console
      tl.to(radiographer.rightArm.rotation, { x: -0.9, duration: 0.35, ease: 'power2.out' }, '<0.2')

      // Activate bright cyan scan ring & glide table + patient INTO the gantry!
      tl.call(() => diorama.radiology.setScanning(true))
      tl.to(diorama.radiology.slidingTable.position, {
        z: -0.35,
        duration: 1.25,
        ease: 'power1.inOut',
      })
      tl.to(
        character.root.position,
        {
          z: radBase[2] + 0.28,
          duration: 1.25,
          ease: 'power1.inOut',
        },
        '<',
      )
      // Hold briefly during scan pulse, then smoothly glide back halfway for clear visibility
      tl.to({}, { duration: 0.65 })
      tl.to(diorama.radiology.slidingTable.position, {
        z: -0.05,
        duration: 0.85,
        ease: 'power1.inOut',
      })
      tl.to(
        character.root.position,
        {
          z: radBase[2] + 0.58,
          duration: 0.85,
          ease: 'power1.inOut',
        },
        '<',
      )
      tl.to(radiographer.rightArm.rotation, { x: 0, duration: 0.35, ease: 'power2.inOut' }, '<')
    } else if (step.action === 'greet') {
      if (step.dialogue) {
        tl.call(() => callbacks.onDialogueChange(buildDialogue(step)))
      }
      const officer = step.staffKey ? diorama.staff[step.staffKey] : null
      tl.to(character.head.rotation, { x: 0.18, duration: 0.22, yoyo: true, repeat: 1 })
      tl.to(character.rightArm.rotation, { x: -0.75, duration: 0.3, yoyo: true, repeat: 1 }, '<')
      if (officer) {
        tl.to(officer.head.rotation, { x: 0.2, duration: 0.24, yoyo: true, repeat: 1 }, '<0.12')
        tl.to(officer.rightArm.rotation, { x: -0.85, duration: 0.32, yoyo: true, repeat: 1 }, '<')
      }
    } else if (step.action === 'handover') {
      if (step.dialogue) {
        tl.call(() => callbacks.onDialogueChange(buildDialogue(step)))
      }
      const officer = diorama.staff[step.staffKey ?? 'registrationOfficer']
      tl.to(character.rightArm.rotation, { x: -1.05, duration: 0.35, ease: 'power2.out' })
      tl.to(character.rightForearm.rotation, { x: -0.35, duration: 0.35, ease: 'power2.out' }, '<')
      tl.to(officer.head.rotation, { x: 0.18, duration: 0.2, yoyo: true, repeat: 1 }, '<0.15')
      tl.to(officer.leftArm.rotation, { x: -0.78, duration: 0.2, ease: 'power2.out' }, '<')
      tl.to(officer.rightArm.rotation, { x: -0.78, duration: 0.2, ease: 'power2.out' }, '<')
      tl.to(officer.leftForearm.rotation, { x: -0.42, duration: 0.13, yoyo: true, repeat: 3 })
      tl.to(
        officer.rightForearm.rotation,
        { x: -0.42, duration: 0.13, yoyo: true, repeat: 3 },
        '<0.06',
      )
      tl.to(character.rightArm.rotation, { x: 0, duration: 0.32, ease: 'power2.inOut' })
      tl.to(character.rightForearm.rotation, { x: -0.08, duration: 0.32, ease: 'power2.inOut' }, '<')
      tl.to(officer.leftArm.rotation, { x: 0, duration: 0.28, ease: 'power2.inOut' }, '<')
      tl.to(officer.rightArm.rotation, { x: 0, duration: 0.28, ease: 'power2.inOut' }, '<')
      tl.to(officer.leftForearm.rotation, { x: -0.08, duration: 0.28, ease: 'power2.inOut' }, '<')
      tl.to(officer.rightForearm.rotation, { x: -0.08, duration: 0.28, ease: 'power2.inOut' }, '<')
    } else if (step.action === 'wave') {
      if (step.dialogue) {
        tl.call(() => callbacks.onDialogueChange(buildDialogue(step)))
      }
      tl.to(character.rightArm.rotation, { z: -2.4, duration: 0.3, ease: 'power2.out' })
      tl.to(character.rightForearm.rotation, { z: -0.35, duration: 0.18, yoyo: true, repeat: 3 })
      tl.to(character.rightArm.rotation, { z: -0.07, duration: 0.32, ease: 'power2.inOut' })
      tl.to(character.rightForearm.rotation, { z: 0, duration: 0.2, ease: 'power2.out' }, '<')
    } else {
      if (step.dialogue) {
        tl.call(() => callbacks.onDialogueChange(buildDialogue(step)))
      }
      tl.to(character.head.rotation, { y: 0.14, duration: 0.42, yoyo: true, repeat: 1 })
    }
  }

  const playQuickTap = () => {
    if (isCharacterBusy || isSeated || isLying) return
    killCharacterTimeline()
    const tl = gsap.timeline({
      onComplete: () => {
        activeTimeline = null
      },
    })
    activeTimeline = tl
    tl.to(character.rightArm.rotation, { x: -1.25, duration: 0.2, ease: 'power2.out' })
    tl.to(character.rightForearm.rotation, { x: -0.24, duration: 0.2, ease: 'power2.out' }, '<')
    tl.to(character.rightArm.rotation, { x: -1.12, duration: 0.12, ease: 'power2.in' })
    tl.to(character.rightArm.rotation, { x: 0, duration: 0.24, ease: 'power2.inOut' })
    tl.to(character.rightForearm.rotation, { x: -0.08, duration: 0.24, ease: 'power2.inOut' }, '<')
  }

  const resetCameraView = (presetKey: CameraPresetKey, isMobile: boolean) => {
    tweenCameraTo(presetKey, false, isMobile, false)
  }

  const updateIdle = (elapsedSec: number, reducedMotion: boolean) => {
    if (isCharacterBusy || reducedMotion || isLying) return
    const breath = Math.sin(elapsedSec * 2.1) * 0.008
    const baseY = isSeated ? CHARACTER_SEATED_HIP_Y : CHARACTER_STANDING_HIP_Y
    character.hips.position.y = baseY + breath
  }

  const dispose = () => {
    killCharacterTimeline()
    pauseCameraTween()
  }

  return {
    playStep,
    playQuickTap,
    resetCameraView,
    pauseCameraTween,
    isCameraTweening,
    updateIdle,
    dispose,
  }
}
