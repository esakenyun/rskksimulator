import * as THREE from 'three'
import { PALETTE } from './materials'

export type HairStyle = 'short' | 'hijab' | 'bun'

export interface CharacterColors {
  jacket?: number
  shirt?: number
  pants?: number
  skin?: number
  hair?: number
  hijab?: number
  shoe?: number
  hairStyle?: HairStyle
  hasSlingBag?: boolean
  hasBadge?: boolean
  hasStethoscope?: boolean
}

export interface CharacterRig {
  root: THREE.Group
  hips: THREE.Group
  torso: THREE.Group
  head: THREE.Group
  leftArm: THREE.Group
  leftForearm: THREE.Group
  rightArm: THREE.Group
  rightForearm: THREE.Group
  leftLeg: THREE.Group
  leftShin: THREE.Group
  rightLeg: THREE.Group
  rightShin: THREE.Group
  headAnchorWorldPos: (out: THREE.Vector3) => THREE.Vector3
  resetPose: () => void
  applyWalkPhase: (phase: number, amplitude?: number) => void
  applySeatedPose: (factor?: number) => void
  dispose: () => void
}

export const CHARACTER_STANDING_HIP_Y = 0.84
export const CHARACTER_SEATED_HIP_Y = 0.48

function createRoundedBagGeo(w: number, h: number, d: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape()
  const hw = w / 2
  const hh = h / 2
  const r = 0.025
  s.moveTo(-hw + r, -hh)
  s.lineTo(hw - r, -hh)
  s.quadraticCurveTo(hw, -hh, hw, -hh + r)
  s.lineTo(hw, hh - r)
  s.quadraticCurveTo(hw, hh, hw - r, hh)
  s.lineTo(-hw + r, hh)
  s.quadraticCurveTo(-hw, hh, -hw, hh - r)
  s.lineTo(-hw, -hh + r)
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh)
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: d,
    bevelEnabled: true,
    bevelSize: 0.01,
    bevelThickness: 0.01,
    bevelSegments: 3,
    curveSegments: 8,
  })
  geo.center()
  return geo
}

/**
 * Clean clay-stylized humanoid matching the sleek architectural diorama reference:
 * - Smooth tapered trouser legs (no bulbous capsule bulges at knees/ankles)
 * - Snug body-contoured crossbody messenger bag on patient's back/hip
 * - Soft seamless torso, shoulders, hijab/bun/short hair, ID badge, stethoscope
 */
export function createCharacter(colors: CharacterColors = {}): CharacterRig {
  const geometries: THREE.BufferGeometry[] = []
  const materials: THREE.Material[] = []

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g)
    return g
  }
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m)
    return m
  }

  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: colors.skin ?? PALETTE.skin,
      roughness: 0.68,
      metalness: 0.02,
    }),
  )
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: colors.hair ?? PALETTE.hair,
      roughness: 0.78,
      metalness: 0.03,
    }),
  )
  const hijabMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: colors.hijab ?? 0xd6b59c,
      roughness: 0.76,
      metalness: 0.02,
    }),
  )
  const jacketMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: colors.jacket ?? PALETTE.patientJacket,
      roughness: 0.62,
      metalness: 0.03,
    }),
  )
  const shirtMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: colors.shirt ?? PALETTE.patientShirt,
      roughness: 0.72,
      metalness: 0.02,
    }),
  )
  const pantsMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: colors.pants ?? PALETTE.patientPants,
      roughness: 0.76,
      metalness: 0.02,
    }),
  )
  const shoeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: colors.shoe ?? (colors.hasSlingBag ? 0xf8fafc : PALETTE.shoe),
      roughness: 0.56,
      metalness: 0.04,
    }),
  )
  const soleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.8,
      metalness: 0.02,
    }),
  )
  const eyeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.25,
      metalness: 0.1,
    }),
  )

  const enableShadow = (mesh: THREE.Mesh) => {
    mesh.castShadow = true
    mesh.receiveShadow = true
    return mesh
  }

  const root = new THREE.Group()
  root.name = 'CharacterRoot'

  // Soft grounded contact shadow
  const shadowDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.32, 28)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x0c5278,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      }),
    ),
  )
  shadowDisc.rotation.x = -Math.PI / 2
  shadowDisc.position.y = 0.009
  root.add(shadowDisc)

  // Hips pivot
  const hips = new THREE.Group()
  hips.position.y = CHARACTER_STANDING_HIP_Y
  root.add(hips)

  // Compact neat hip block bridging legs & torso cleanly without wide flare
  const pelvis = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.185, 0.175, 0.15, 22)), pantsMat),
  )
  pelvis.scale.set(1.04, 1.0, 0.76)
  pelvis.position.y = 0.02
  hips.add(pelvis)

  // Torso group
  const torso = new THREE.Group()
  torso.position.y = 0.06
  hips.add(torso)

  // Smooth sculpted jacket/shirt torso (clean architectural silhouette)
  const torsoProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.188, 0.015),
    new THREE.Vector2(0.205, 0.12),
    new THREE.Vector2(0.218, 0.36),
    new THREE.Vector2(0.208, 0.49),
    new THREE.Vector2(0.155, 0.56),
    new THREE.Vector2(0.078, 0.6),
    new THREE.Vector2(0.0, 0.6),
  ]
  const torsoMesh = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.LatheGeometry(torsoProfile, 28)), jacketMat),
  )
  torsoMesh.scale.set(1.06, 1.0, 0.76)
  torso.add(torsoMesh)

  // Subtle front shirt collar placket
  const collar = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.062, 0.048, 0.22, 14)), shirtMat),
  )
  collar.scale.set(1.1, 1.0, 0.36)
  collar.position.set(0, 0.44, 0.145)
  torso.add(collar)

  if (colors.hasBadge) {
    const badgeMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4, metalness: 0.05 }),
    )
    const badge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.062, 0.082, 0.012)), badgeMat)
    badge.position.set(0.1, 0.37, 0.168)
    torso.add(badge)
  }

  if (colors.hasStethoscope) {
    const stethMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.3 }),
    )
    const steth = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.125, 0.015, 10, 22, Math.PI * 1.15)),
      stethMat,
    )
    steth.position.set(0, 0.52, 0.055)
    steth.rotation.x = Math.PI * 0.42
    steth.rotation.z = -Math.PI * 0.08
    torso.add(steth)
  }

  // Snug, body-contoured crossbody sling bag (sits flush on lower back/hip like the reference!)
  if (colors.hasSlingBag) {
    const bagMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.62, metalness: 0.06 }),
    )
    const strapMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0f2540, roughness: 0.72, metalness: 0.04 }),
    )

    // Tight diagonal strap hugging torso surface from left shoulder -> front chest -> right hip -> back pouch -> left shoulder
    const strapCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-0.145, 0.545, 0.02), // over left shoulder
        new THREE.Vector3(-0.04, 0.37, 0.172), // diagonal across front chest
        new THREE.Vector3(0.15, 0.19, 0.135), // front-right waist
        new THREE.Vector3(0.225, 0.14, 0.0), // right side hip
        new THREE.Vector3(0.13, 0.15, -0.17), // right back (enters pouch)
        new THREE.Vector3(-0.04, 0.35, -0.176), // diagonal up back
        new THREE.Vector3(-0.145, 0.535, -0.04), // back of left shoulder
      ],
      true,
      'centripetal',
      0.4,
    )
    const strapGeo = trackGeo(new THREE.TubeGeometry(strapCurve, 36, 0.014, 8, true))
    const strap = enableShadow(new THREE.Mesh(strapGeo, strapMat))
    torso.add(strap)

    // Flat rounded messenger pouch resting flush against lower-right back (just like reference!)
    const pouch = enableShadow(
      new THREE.Mesh(trackGeo(createRoundedBagGeo(0.18, 0.14, 0.055)), bagMat),
    )
    pouch.position.set(0.085, 0.135, -0.185)
    pouch.rotation.set(0.06, 0.18, -0.08)
    torso.add(pouch)

    // Small top flap accent line on pouch
    const flap = new THREE.Mesh(
      trackGeo(createRoundedBagGeo(0.165, 0.045, 0.02)),
      strapMat,
    )
    flap.position.set(0.087, 0.165, -0.214)
    flap.rotation.set(0.06, 0.18, -0.08)
    torso.add(flap)
  }

  // Smooth neck
  const neck = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.064, 0.076, 0.1, 16)), skinMat),
  )
  neck.position.y = 0.61
  torso.add(neck)

  // Head group
  const head = new THREE.Group()
  head.position.y = 0.66
  torso.add(head)

  const headSphere = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.172, 28, 24)), skinMat),
  )
  headSphere.scale.set(0.98, 1.03, 0.98)
  headSphere.position.y = 0.145
  head.add(headSphere)

  const hairStyle = colors.hairStyle ?? 'short'
  if (hairStyle === 'hijab') {
    const wrap = enableShadow(
      new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.185, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.72)),
        hijabMat,
      ),
    )
    wrap.position.set(0, 0.15, -0.024)
    wrap.rotation.x = -0.35
    head.add(wrap)

    const drape = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.148, 0.205, 0.23, 22)), hijabMat),
    )
    drape.position.set(0, -0.01, -0.02)
    drape.scale.set(1.04, 1.0, 0.86)
    head.add(drape)
  } else {
    const hairCap = enableShadow(
      new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.182, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.58)),
        hairMat,
      ),
    )
    hairCap.scale.set(1.0, 1.03, 1.03)
    hairCap.position.set(0, 0.16, -0.015)
    hairCap.rotation.x = -0.18
    head.add(hairCap)

    if (hairStyle === 'bun') {
      const bun = enableShadow(
        new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.072, 16, 14)), hairMat),
      )
      bun.position.set(0, 0.16, -0.18)
      head.add(bun)
    }

    const earGeo = trackGeo(new THREE.SphereGeometry(0.03, 12, 12))
    const leftEar = enableShadow(new THREE.Mesh(earGeo, skinMat))
    leftEar.position.set(-0.165, 0.14, 0)
    head.add(leftEar)

    const rightEar = enableShadow(new THREE.Mesh(earGeo, skinMat))
    rightEar.position.set(0.165, 0.14, 0)
    head.add(rightEar)
  }

  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.019, 14, 12))
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat)
  leftEye.position.set(-0.056, 0.148, 0.158)
  head.add(leftEye)

  const rightEye = new THREE.Mesh(eyeGeo, eyeMat)
  rightEye.position.set(0.056, 0.148, 0.158)
  head.add(rightEye)

  // Sleek tapered cylinder arms (no bulbous capsule joints!)
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group()
    shoulder.position.set(side * 0.238, 0.48, 0)
    torso.add(shoulder)

    const shoulderJoint = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.062, 16, 14)), jacketMat),
    )
    shoulder.add(shoulderJoint)

    const upperArm = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.061, 0.054, 0.25, 16)), jacketMat),
    )
    upperArm.position.y = -0.125
    shoulder.add(upperArm)

    const forearm = new THREE.Group()
    forearm.position.y = -0.25
    shoulder.add(forearm)

    const elbowJoint = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.054, 14, 12)), jacketMat),
    )
    forearm.add(elbowJoint)

    const lowerArm = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.053, 0.044, 0.21, 16)), jacketMat),
    )
    lowerArm.position.y = -0.105
    forearm.add(lowerArm)

    const hand = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.048, 16, 14)), skinMat),
    )
    hand.position.y = -0.22
    forearm.add(hand)

    return { shoulder, forearm }
  }

  const leftArmRig = buildArm(-1)
  const rightArmRig = buildArm(1)

  // Sleek straight tapered trouser legs (matching the clean architectural characters in the reference!)
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group()
    hip.position.set(side * 0.095, 0, 0)
    hips.add(hip)

    // Smooth flush hip cap (exact top radius of thigh)
    const hipCap = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.075, 16, 14)), pantsMat),
    )
    hip.add(hipCap)

    // Straight sleek tapered thigh cylinder (no sausage pinch!)
    const thigh = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.066, 0.37, 18)), pantsMat),
    )
    thigh.position.y = -0.185
    hip.add(thigh)

    const knee = new THREE.Group()
    knee.position.y = -0.37
    hip.add(knee)

    // Flush knee joint sphere matching exact cylinder radius (0.066) so standing leg looks completely straight!
    const kneeCap = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.066, 16, 14)), pantsMat),
    )
    knee.add(kneeCap)

    // Straight sleek tapered lower trouser leg
    const shin = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.066, 0.056, 0.39, 18)), pantsMat),
    )
    shin.position.y = -0.195
    knee.add(shin)

    // Clean sleek flat-bottom shoe (minimal sneaker silhouette flush with y = 0)
    const shoeUpper = enableShadow(
      new THREE.Mesh(trackGeo(createRoundedBagGeo(0.105, 0.07, 0.165)), shoeMat),
    )
    shoeUpper.position.set(0, -0.425, 0.032)
    knee.add(shoeUpper)

    const shoeSole = new THREE.Mesh(
      trackGeo(createRoundedBagGeo(0.11, 0.018, 0.172)),
      soleMat,
    )
    shoeSole.position.set(0, -0.461, 0.032)
    knee.add(shoeSole)

    return { hip, knee }
  }

  const leftLegRig = buildLeg(-1)
  const rightLegRig = buildLeg(1)

  const resetPose = () => {
    hips.position.set(0, CHARACTER_STANDING_HIP_Y, 0)
    torso.rotation.set(0, 0, 0)
    head.rotation.set(0, 0, 0)

    leftArmRig.shoulder.rotation.set(0, 0, 0.06)
    leftArmRig.forearm.rotation.set(-0.06, 0, 0)
    rightArmRig.shoulder.rotation.set(0, 0, -0.06)
    rightArmRig.forearm.rotation.set(-0.06, 0, 0)

    leftLegRig.hip.rotation.set(0, 0, 0)
    leftLegRig.knee.rotation.set(0, 0, 0)
    rightLegRig.hip.rotation.set(0, 0, 0)
    rightLegRig.knee.rotation.set(0, 0, 0)
  }

  const applyWalkPhase = (phase: number, amplitude = 1) => {
    const a = THREE.MathUtils.clamp(amplitude, 0, 1)
    const swing = Math.sin(phase) * a
    const dip = Math.abs(Math.sin(phase)) * 0.028 * a

    hips.position.y = CHARACTER_STANDING_HIP_Y - dip
    torso.rotation.x = 0.05 * a
    torso.rotation.y = -swing * 0.09

    leftLegRig.hip.rotation.x = swing * 0.54
    leftLegRig.knee.rotation.x = Math.max(0, Math.cos(phase)) * 0.42 * a

    rightLegRig.hip.rotation.x = -swing * 0.54
    rightLegRig.knee.rotation.x = Math.max(0, -Math.cos(phase)) * 0.42 * a

    leftArmRig.shoulder.rotation.x = -swing * 0.42
    leftArmRig.forearm.rotation.x = -0.14 - Math.max(0, swing) * 0.2 * a

    rightArmRig.shoulder.rotation.x = swing * 0.42
    rightArmRig.forearm.rotation.x = -0.14 - Math.max(0, -swing) * 0.2 * a
  }

  const applySeatedPose = (factor = 1) => {
    const t = THREE.MathUtils.clamp(factor, 0, 1)
    hips.position.y = THREE.MathUtils.lerp(CHARACTER_STANDING_HIP_Y, CHARACTER_SEATED_HIP_Y, t)
    torso.rotation.x = THREE.MathUtils.lerp(0, -0.04, t)
    torso.rotation.y = 0

    leftLegRig.hip.rotation.x = THREE.MathUtils.lerp(0, -Math.PI * 0.48, t)
    leftLegRig.knee.rotation.x = THREE.MathUtils.lerp(0, Math.PI * 0.48, t)
    rightLegRig.hip.rotation.x = THREE.MathUtils.lerp(0, -Math.PI * 0.48, t)
    rightLegRig.knee.rotation.x = THREE.MathUtils.lerp(0, Math.PI * 0.48, t)

    leftArmRig.shoulder.rotation.set(
      THREE.MathUtils.lerp(0, -0.44, t),
      0,
      THREE.MathUtils.lerp(0.06, 0.04, t),
    )
    leftArmRig.forearm.rotation.set(THREE.MathUtils.lerp(-0.06, -0.64, t), 0, 0)
    rightArmRig.shoulder.rotation.set(
      THREE.MathUtils.lerp(0, -0.44, t),
      0,
      THREE.MathUtils.lerp(-0.06, -0.04, t),
    )
    rightArmRig.forearm.rotation.set(THREE.MathUtils.lerp(-0.06, -0.64, t), 0, 0)
  }

  resetPose()

  const headAnchorWorldPos = (out: THREE.Vector3) => {
    root.updateMatrixWorld(true)
    head.getWorldPosition(out)
    out.y += 0.46
    return out
  }

  return {
    root,
    hips,
    torso,
    head,
    leftArm: leftArmRig.shoulder,
    leftForearm: leftArmRig.forearm,
    rightArm: rightArmRig.shoulder,
    rightForearm: rightArmRig.forearm,
    leftLeg: leftLegRig.hip,
    leftShin: leftLegRig.knee,
    rightLeg: rightLegRig.hip,
    rightShin: rightLegRig.knee,
    headAnchorWorldPos,
    resetPose,
    applyWalkPhase,
    applySeatedPose,
    dispose() {
      geometries.forEach((g) => g.dispose())
      materials.forEach((m) => m.dispose())
    },
  }
}
