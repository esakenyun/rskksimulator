import * as THREE from 'three'
import {
  createApmScreenTexture,
  createQueueDisplayTexture,
  createSignTexture,
  type SharedMaterials,
} from './materials'
import type { Vec3 } from '@/data/layout'

export interface ApmKioskHandle {
  group: THREE.Group
  setScreenState: (state: 'ready' | 'done' | 'help') => void
  setHighlighted: (active: boolean) => void
  receiptSlip: THREE.Mesh
  ledMaterial: THREE.MeshStandardMaterial
  dispose: () => void
}

export interface PropHandle {
  group: THREE.Group
  dispose: () => void
}

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape()
  const x = -width / 2
  const y = -height / 2
  const r = Math.min(radius, width / 2, height / 2)

  s.moveTo(x + r, y)
  s.lineTo(x + width - r, y)
  s.quadraticCurveTo(x + width, y, x + width, y + r)
  s.lineTo(x + width, y + height - r)
  s.quadraticCurveTo(x + width, y + height, x + width - r, y + height)
  s.lineTo(x + r, y + height)
  s.quadraticCurveTo(x, y + height, x, y + height - r)
  s.lineTo(x, y + r)
  s.quadraticCurveTo(x, y, x + r, y)
  return s
}

export function createRoundedBox(
  width: number,
  height: number,
  depth: number,
  radius = 0.06,
  bevel = 0.02,
): THREE.ExtrudeGeometry {
  const shape = createRoundedRectShape(
    width - bevel * 2,
    height - bevel * 2,
    Math.max(0.01, radius - bevel),
  )
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, depth - bevel * 2),
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 10,
  })
  geo.center()
  return geo
}

/**
 * Rounded medical APM (Anjungan Pendaftaran Mandiri) self-service kiosk.
 */
export function createApmKiosk(materials: SharedMaterials): ApmKioskHandle {
  const geometries: THREE.BufferGeometry[] = []
  const localMaterials: THREE.Material[] = []
  const textures: THREE.Texture[] = []

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g)
    return g
  }

  const group = new THREE.Group()
  group.name = 'ApmKiosk'

  const enableShadow = (m: THREE.Mesh) => {
    m.castShadow = true
    m.receiveShadow = true
    return m
  }

  const base = enableShadow(
    new THREE.Mesh(trackGeo(createRoundedBox(0.92, 0.1, 0.72, 0.14, 0.025)), materials.whiteMatte),
  )
  base.position.y = 0.05
  group.add(base)

  const body = enableShadow(
    new THREE.Mesh(trackGeo(createRoundedBox(0.76, 1.72, 0.44, 0.12, 0.03)), materials.primary),
  )
  body.position.set(0, 0.94, -0.04)
  group.add(body)

  const faceplate = enableShadow(
    new THREE.Mesh(trackGeo(createRoundedBox(0.68, 1.56, 0.08, 0.1, 0.02)), materials.whiteMatte),
  )
  faceplate.position.set(0, 0.96, 0.18)
  group.add(faceplate)

  const ledMaterial = new THREE.MeshStandardMaterial({
    color: 0x0891b2,
    emissive: 0x0891b2,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.1,
  })
  localMaterials.push(ledMaterial)

  const ledStrip = new THREE.Mesh(
    trackGeo(createRoundedBox(0.54, 0.07, 0.06, 0.03, 0.01)),
    ledMaterial,
  )
  ledStrip.position.set(0, 1.66, 0.21)
  group.add(ledStrip)

  const screenBezel = enableShadow(
    new THREE.Mesh(trackGeo(createRoundedBox(0.56, 0.74, 0.06, 0.06, 0.015)), materials.metalDark),
  )
  screenBezel.position.set(0, 1.24, 0.22)
  screenBezel.rotation.x = -0.14
  group.add(screenBezel)

  const readyTex = createApmScreenTexture('ready')
  const doneTex = createApmScreenTexture('done')
  const helpTex = createApmScreenTexture('help')
  textures.push(readyTex, doneTex, helpTex)

  const screenMat = new THREE.MeshStandardMaterial({
    map: readyTex,
    emissive: 0xffffff,
    emissiveMap: readyTex,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.05,
  })
  localMaterials.push(screenMat)

  const screenPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.49, 0.65)), screenMat)
  screenPlane.position.set(0, 1.244, 0.254)
  screenPlane.rotation.x = -0.14
  group.add(screenPlane)

  const slot = new THREE.Mesh(
    trackGeo(createRoundedBox(0.24, 0.04, 0.04, 0.015, 0.005)),
    materials.metalDark,
  )
  slot.position.set(0, 0.76, 0.22)
  group.add(slot)

  const slipMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x14b8a6,
    emissiveIntensity: 0.15,
    roughness: 0.6,
  })
  localMaterials.push(slipMat)
  const receiptSlip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.008, 0.16)), slipMat)
  receiptSlip.position.set(0, 0.755, 0.21)
  receiptSlip.visible = false
  group.add(receiptSlip)

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x14b8a6,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
  })
  localMaterials.push(ringMat)

  const floorRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.38, 0.48, 32)), ringMat)
  floorRing.rotation.x = -Math.PI / 2
  floorRing.position.set(0, 0.014, 1.0)
  group.add(floorRing)

  const setScreenState = (state: 'ready' | 'done' | 'help') => {
    const tex = state === 'done' ? doneTex : state === 'help' ? helpTex : readyTex
    screenMat.map = tex
    screenMat.emissiveMap = tex
    screenMat.needsUpdate = true

    if (state === 'done') {
      ledMaterial.color.setHex(0x14b8a6)
      ledMaterial.emissive.setHex(0x14b8a6)
      ledMaterial.emissiveIntensity = 1.0
      receiptSlip.visible = true
      receiptSlip.position.z = 0.31
    } else if (state === 'help') {
      ledMaterial.color.setHex(0xf59e0b)
      ledMaterial.emissive.setHex(0xf59e0b)
      ledMaterial.emissiveIntensity = 0.9
      receiptSlip.visible = false
      receiptSlip.position.z = 0.21
    } else {
      ledMaterial.color.setHex(0x0891b2)
      ledMaterial.emissive.setHex(0x0891b2)
      ledMaterial.emissiveIntensity = 0.45
      receiptSlip.visible = false
      receiptSlip.position.z = 0.21
    }
  }

  const setHighlighted = (active: boolean) => {
    ringMat.opacity = active ? 0.55 : 0.0
  }

  return {
    group,
    setScreenState,
    setHighlighted,
    receiptSlip,
    ledMaterial,
    dispose() {
      geometries.forEach((g) => g.dispose())
      localMaterials.forEach((m) => m.dispose())
      textures.forEach((t) => t.dispose())
    },
  }
}

/**
 * 3-seater rounded hospital waiting bench.
 * Seat cushion top sits at y = 0.44m to match CHARACTER_SEATED_HIP_Y = 0.49m cleanly.
 */
export function createWaitingBench(materials: SharedMaterials): PropHandle {
  const geometries: THREE.BufferGeometry[] = []
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g)
    return g
  }

  const group = new THREE.Group()
  group.name = 'WaitingBench'

  const enableShadow = (m: THREE.Mesh) => {
    m.castShadow = true
    m.receiveShadow = true
    return m
  }

  const beam = enableShadow(
    new THREE.Mesh(trackGeo(createRoundedBox(2.26, 0.07, 0.09, 0.03, 0.01)), materials.metalSoft),
  )
  beam.position.set(0, 0.34, 0)
  group.add(beam)

  const legGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.34, 14))
  const footGeo = trackGeo(createRoundedBox(0.08, 0.045, 0.56, 0.02, 0.008))

  for (const xPos of [-0.92, 0.92]) {
    const leg = enableShadow(new THREE.Mesh(legGeo, materials.metalSoft))
    leg.position.set(xPos, 0.17, 0)
    group.add(leg)

    const foot = enableShadow(new THREE.Mesh(footGeo, materials.metalDark))
    foot.position.set(xPos, 0.022, 0.02)
    group.add(foot)
  }

  const seatGeo = trackGeo(createRoundedBox(0.64, 0.09, 0.54, 0.1, 0.025))
  const backGeo = trackGeo(createRoundedBox(0.62, 0.48, 0.085, 0.1, 0.025))
  const bracketGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.16, 0.05))

  for (const xPos of [-0.74, 0, 0.74]) {
    const seat = enableShadow(new THREE.Mesh(seatGeo, materials.cushion))
    seat.position.set(xPos, 0.4, 0.04)
    group.add(seat)

    const back = enableShadow(new THREE.Mesh(backGeo, materials.whiteMatte))
    back.position.set(xPos, 0.68, -0.22)
    back.rotation.x = -0.12
    group.add(back)

    const backPad = enableShadow(
      new THREE.Mesh(trackGeo(createRoundedBox(0.52, 0.36, 0.04, 0.07, 0.012)), materials.secondary),
    )
    backPad.position.set(xPos, 0.69, -0.18)
    backPad.rotation.x = -0.12
    group.add(backPad)

    const bracket = enableShadow(new THREE.Mesh(bracketGeo, materials.metalSoft))
    bracket.position.set(xPos, 0.44, -0.18)
    group.add(bracket)
  }

  const armGeo = trackGeo(createRoundedBox(0.065, 0.055, 0.44, 0.025, 0.01))
  const armPostGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 12))
  for (const xPos of [-1.14, 1.14]) {
    const arm = enableShadow(new THREE.Mesh(armGeo, materials.metalSoft))
    arm.position.set(xPos, 0.59, 0.02)
    group.add(arm)

    const post = enableShadow(new THREE.Mesh(armPostGeo, materials.metalSoft))
    post.position.set(xPos, 0.46, 0.02)
    group.add(post)
  }

  return {
    group,
    dispose() {
      geometries.forEach((g) => g.dispose())
    },
  }
}

export interface SlidingDoorHandle extends PropHandle {
  setOpen: (factor: number) => void
}

/**
 * Architectural automatic sliding glass door (reusable for Entrance or Exit).
 * Panels smoothly slide open when `setOpen(0..1)` is updated.
 */
export function createGlassDoor(
  materials: SharedMaterials,
  options: {
    title: string
    subtitle: string
    bgHex?: string
    accentHex?: string
    matColor?: number
  },
): SlidingDoorHandle {
  const geometries: THREE.BufferGeometry[] = []
  const localMaterials: THREE.Material[] = []
  const textures: THREE.Texture[] = []

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g)
    return g
  }

  const group = new THREE.Group()
  group.name = options.title

  const frameDepth = 0.3
  const topHeader = new THREE.Mesh(
    trackGeo(createRoundedBox(frameDepth, 0.24, 2.5, 0.04, 0.012)),
    materials.primary,
  )
  topHeader.position.set(0, 2.34, 0)
  topHeader.castShadow = true
  group.add(topHeader)

  // Exterior overhead rain canopy on the outside (-X) side
  const canopy = new THREE.Mesh(
    trackGeo(createRoundedBox(0.95, 0.08, 2.6, 0.05, 0.012)),
    materials.wallTrim,
  )
  canopy.position.set(-0.55, 2.4, 0)
  canopy.castShadow = true
  group.add(canopy)

  const pillarGeo = trackGeo(createRoundedBox(frameDepth, 2.32, 0.14, 0.03, 0.01))
  for (const zPos of [-1.18, 1.18]) {
    const pillar = new THREE.Mesh(pillarGeo, materials.metalSoft)
    pillar.position.set(0, 1.16, zPos)
    pillar.castShadow = true
    group.add(pillar)
  }

  const panelGeo = trackGeo(new THREE.BoxGeometry(0.05, 2.18, 1.04))
  const handleGeo = trackGeo(new THREE.CapsuleGeometry(0.018, 0.36, 8, 10))
  const stripeGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.1, 1.0))

  const createDoorLeaf = (side: -1 | 1) => {
    const leaf = new THREE.Group()
    leaf.position.set(0.02, 1.1, side * 0.54)

    const panel = new THREE.Mesh(panelGeo, materials.glass)
    leaf.add(panel)

    const stripe = new THREE.Mesh(stripeGeo, materials.whiteMatte)
    leaf.add(stripe)

    const handle = new THREE.Mesh(handleGeo, materials.metalSoft)
    handle.position.set(0.06, 0, -side * 0.38)
    leaf.add(handle)

    group.add(leaf)
    return leaf
  }

  const leftLeaf = createDoorLeaf(-1)
  const rightLeaf = createDoorLeaf(1)

  const signTex = createSignTexture(
    options.title,
    options.subtitle,
    options.bgHex ?? '#0C5278',
    options.accentHex ?? '#14B8A6',
  )
  textures.push(signTex)
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 })
  localMaterials.push(signMat)

  // Inside signage (+X) and outside signage (-X)
  const signGeo = trackGeo(new THREE.PlaneGeometry(1.7, 0.48))
  const signInside = new THREE.Mesh(signGeo, signMat)
  signInside.position.set(0.17, 2.34, 0)
  signInside.rotation.y = Math.PI / 2
  group.add(signInside)

  const signOutside = new THREE.Mesh(signGeo, signMat)
  signOutside.position.set(-0.17, 2.34, 0)
  signOutside.rotation.y = -Math.PI / 2
  group.add(signOutside)

  const matMaterial =
    options.matColor !== undefined
      ? new THREE.MeshStandardMaterial({ color: options.matColor, roughness: 0.9 })
      : materials.welcomeMat
  if (options.matColor !== undefined) localMaterials.push(matMaterial)

  const matMesh = new THREE.Mesh(
    trackGeo(createRoundedBox(1.5, 0.02, 1.9, 0.12, 0.008)),
    matMaterial,
  )
  matMesh.position.set(0.0, 0.01, 0)
  matMesh.receiveShadow = true
  group.add(matMesh)

  const setOpen = (factor: number) => {
    const t = THREE.MathUtils.clamp(factor, 0, 1)
    leftLeaf.position.z = -0.54 - t * 0.62
    rightLeaf.position.z = 0.54 + t * 0.62
  }

  return {
    group,
    setOpen,
    dispose() {
      geometries.forEach((g) => g.dispose())
      localMaterials.forEach((m) => m.dispose())
      textures.forEach((t) => t.dispose())
    },
  }
}

export function createEntranceDoor(materials: SharedMaterials): SlidingDoorHandle {
  return createGlassDoor(materials, {
    title: 'PINTU MASUK',
    subtitle: 'Lobby Rawat Jalan',
  })
}

export function createExitDoor(materials: SharedMaterials): SlidingDoorHandle {
  return createGlassDoor(materials, {
    title: 'PINTU KELUAR',
    subtitle: 'Semoga Lekas Sembuh',
    bgHex: '#0F766E',
    accentHex: '#5EEAD4',
    matColor: 0x0f766e,
  })
}

/**
 * Wall signage board helper.
 */
export function createWallSign(
  title: string,
  subtitle: string,
  width = 1.75,
  height = 0.5,
  bgHex = '#0C5278',
  accentHex = '#14B8A6',
): PropHandle {
  const geometries: THREE.BufferGeometry[] = []
  const localMaterials: THREE.Material[] = []

  const group = new THREE.Group()
  const tex = createSignTexture(title, subtitle, bgHex, accentHex)

  const backGeo = createRoundedBox(width + 0.06, height + 0.06, 0.05, 0.06, 0.012)
  const backMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 })
  const back = new THREE.Mesh(backGeo, backMat)
  back.castShadow = true
  group.add(back)

  const faceGeo = new THREE.PlaneGeometry(width, height)
  const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 })
  const face = new THREE.Mesh(faceGeo, faceMat)
  face.position.z = 0.028
  group.add(face)

  geometries.push(backGeo, faceGeo)
  localMaterials.push(backMat, faceMat)

  return {
    group,
    dispose() {
      tex.dispose()
      geometries.forEach((g) => g.dispose())
      localMaterials.forEach((m) => m.dispose())
    },
  }
}

export interface QueueDisplayHandle extends PropHandle {
  setCalled: (called: boolean) => void
}

/**
 * Dummy queue screen panel with switchable waiting / called state.
 */
export function createQueueDisplay(materials: SharedMaterials): QueueDisplayHandle {
  const geometries: THREE.BufferGeometry[] = []
  const localMaterials: THREE.Material[] = []
  const group = new THREE.Group()
  group.name = 'QueueDisplay'

  const bezelGeo = createRoundedBox(1.52, 0.78, 0.08, 0.07, 0.018)
  const bezel = new THREE.Mesh(bezelGeo, materials.metalDark)
  bezel.castShadow = true
  group.add(bezel)

  const waitingTex = createQueueDisplayTexture(false)
  const calledTex = createQueueDisplayTexture(true)
  const screenGeo = new THREE.PlaneGeometry(1.4, 0.68)
  const screenMat = new THREE.MeshStandardMaterial({
    map: waitingTex,
    emissive: 0xffffff,
    emissiveMap: waitingTex,
    emissiveIntensity: 0.25,
    roughness: 0.3,
  })
  const screen = new THREE.Mesh(screenGeo, screenMat)
  screen.position.z = 0.044
  group.add(screen)

  geometries.push(bezelGeo, screenGeo)
  localMaterials.push(screenMat)

  const setCalled = (called: boolean) => {
    const tex = called ? calledTex : waitingTex
    screenMat.map = tex
    screenMat.emissiveMap = tex
    screenMat.emissiveIntensity = called ? 0.45 : 0.25
    screenMat.needsUpdate = true
  }

  return {
    group,
    setCalled,
    dispose() {
      waitingTex.dispose()
      calledTex.dispose()
      geometries.forEach((g) => g.dispose())
      localMaterials.forEach((m) => m.dispose())
    },
  }
}

/**
 * Freestanding pedestal queue display screen for open waiting zone.
 */
export function createQueueStand(materials: SharedMaterials): QueueDisplayHandle {
  const geometries: THREE.BufferGeometry[] = []
  const group = new THREE.Group()
  group.name = 'QueueStand'

  const baseGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.06, 20)
  const base = new THREE.Mesh(baseGeo, materials.metalSoft)
  base.position.y = 0.03
  group.add(base)

  const poleGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.38, 14)
  const pole = new THREE.Mesh(poleGeo, materials.metalSoft)
  pole.position.y = 0.72
  pole.castShadow = true
  group.add(pole)

  const screen = createQueueDisplay(materials)
  screen.group.position.set(0, 1.56, 0.04)
  group.add(screen.group)

  geometries.push(baseGeo, poleGeo)

  return {
    group,
    setCalled: screen.setCalled,
    dispose() {
      screen.dispose()
      geometries.forEach((g) => g.dispose())
    },
  }
}

/**
 * Minimal rounded ceramic planter with stylized foliage spheres.
 */
export function createPottedPlant(materials: SharedMaterials): PropHandle {
  const geometries: THREE.BufferGeometry[] = []
  const group = new THREE.Group()

  const potGeo = new THREE.CylinderGeometry(0.24, 0.18, 0.42, 20)
  const pot = new THREE.Mesh(potGeo, materials.whiteMatte)
  pot.position.y = 0.21
  pot.castShadow = true
  pot.receiveShadow = true
  group.add(pot)

  const rimGeo = new THREE.TorusGeometry(0.235, 0.026, 12, 24)
  const rim = new THREE.Mesh(rimGeo, materials.wallTrim)
  rim.rotation.x = Math.PI / 2
  rim.position.y = 0.42
  group.add(rim)

  const stemGeo = new THREE.CylinderGeometry(0.025, 0.032, 0.42, 10)
  const stem = new THREE.Mesh(stemGeo, materials.woodWarm)
  stem.position.y = 0.56
  stem.castShadow = true
  group.add(stem)

  const puffSpecs: Array<{ pos: Vec3; r: number; dark?: boolean }> = [
    { pos: [0, 0.88, 0], r: 0.26 },
    { pos: [-0.16, 0.72, 0.08], r: 0.17, dark: true },
    { pos: [0.16, 0.75, -0.06], r: 0.18 },
    { pos: [0.02, 0.74, 0.16], r: 0.15, dark: true },
  ]

  geometries.push(potGeo, rimGeo, stemGeo)
  for (const spec of puffSpecs) {
    const geo = new THREE.SphereGeometry(spec.r, 16, 14)
    geometries.push(geo)
    const leaf = new THREE.Mesh(geo, spec.dark ? materials.foliageDark : materials.foliage)
    leaf.position.set(...spec.pos)
    leaf.castShadow = true
    leaf.receiveShadow = true
    group.add(leaf)
  }

  return {
    group,
    dispose() {
      geometries.forEach((g) => g.dispose())
    },
  }
}

/**
 * Low rounded lobby side table.
 */
export function createSideTable(materials: SharedMaterials): PropHandle {
  const geometries: THREE.BufferGeometry[] = []
  const group = new THREE.Group()

  const topGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.05, 24)
  const top = new THREE.Mesh(topGeo, materials.woodWarm)
  top.position.y = 0.46
  top.castShadow = true
  top.receiveShadow = true
  group.add(top)

  const legGeo = new THREE.CylinderGeometry(0.024, 0.018, 0.44, 12)
  geometries.push(topGeo, legGeo)

  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3
    const leg = new THREE.Mesh(legGeo, materials.metalSoft)
    leg.position.set(Math.cos(angle) * 0.2, 0.22, Math.sin(angle) * 0.2)
    leg.castShadow = true
    group.add(leg)
  }

  return {
    group,
    dispose() {
      geometries.forEach((g) => g.dispose())
    },
  }
}

export interface FloorRibbonHandle extends PropHandle {
  setPath: (points: Vec3[] | null) => void
}

export interface RadiologyScannerHandle extends PropHandle {
  slidingTable: THREE.Group
  setScanning: (active: boolean) => void
}

export interface LabChairHandle extends PropHandle {
  setChecking: (active: boolean) => void
}

/**
 * Builds a sleek flat 3D ribbon geometry along a smooth CatmullRomCurve3 on the floor.
 */
function buildRibbonGeometry(points: Vec3[], halfWidth = 0.085, y = 0.016): THREE.BufferGeometry {
  const vecs = points.map((p) => new THREE.Vector3(p[0], y, p[2]))
  const curve = new THREE.CatmullRomCurve3(vecs, false, 'centripetal', 0.35)
  const segments = Math.max(24, Math.min(120, Math.round(curve.getLength() * 7)))
  const positions: number[] = []
  const indices: number[] = []
  const up = new THREE.Vector3(0, 1, 0)
  const tangent = new THREE.Vector3()
  const right = new THREE.Vector3()

  for (let i = 0; i <= segments; i++) {
    const u = i / segments
    const pt = curve.getPointAt(u)
    curve.getTangentAt(u, tangent).normalize()
    right.crossVectors(up, tangent).normalize()

    // Subtle elegant taper at start & end
    const edgeTaper = Math.min(1, u * 10, (1 - u) * 10)
    const w = halfWidth * (0.45 + 0.55 * edgeTaper)

    positions.push(
      pt.x - right.x * w,
      y,
      pt.z - right.z * w,
      pt.x + right.x * w,
      y,
      pt.z + right.z * w,
    )

    if (i < segments) {
      const a = i * 2
      const b = a + 1
      const c = a + 2
      const d = a + 3
      indices.push(a, c, b, b, c, d)
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

/**
 * Static subtle floor guide ribbon (replaces dotted floor path).
 */
export function createFloorGuideRibbon(paths: Vec3[][], colorHex = 0x9bd3e2): PropHandle {
  const geometries: THREE.BufferGeometry[] = []
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const group = new THREE.Group()
  group.name = 'StaticFloorGuideRibbon'

  for (const path of paths) {
    if (path.length < 2) continue
    const geo = buildRibbonGeometry(path, 0.07, 0.013)
    geometries.push(geo)
    group.add(new THREE.Mesh(geo, mat))
  }

  return {
    group,
    dispose() {
      geometries.forEach((g) => g.dispose())
      mat.dispose()
    },
  }
}

/**
 * Dynamic glowing active-step floor ribbon line (like the flowing guide line in the reference).
 */
export function createDynamicFloorRibbon(): FloorRibbonHandle {
  const group = new THREE.Group()
  group.name = 'ActiveFloorRibbon'

  const mat = new THREE.MeshBasicMaterial({
    color: 0x0891b2,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0x14b8a6,
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  let coreMesh: THREE.Mesh | null = null
  let glowMesh: THREE.Mesh | null = null

  const clearMeshes = () => {
    if (coreMesh) {
      group.remove(coreMesh)
      coreMesh.geometry.dispose()
      coreMesh = null
    }
    if (glowMesh) {
      group.remove(glowMesh)
      glowMesh.geometry.dispose()
      glowMesh = null
    }
  }

  const setPath = (points: Vec3[] | null) => {
    clearMeshes()
    if (!points || points.length < 2) return
    const coreGeo = buildRibbonGeometry(points, 0.075, 0.018)
    const glowGeo = buildRibbonGeometry(points, 0.16, 0.015)
    coreMesh = new THREE.Mesh(coreGeo, mat)
    glowMesh = new THREE.Mesh(glowGeo, glowMat)
    group.add(glowMesh, coreMesh)
  }

  return {
    group,
    setPath,
    dispose() {
      clearMeshes()
      mat.dispose()
      glowMat.dispose()
    },
  }
}

/**
 * Builds a smooth rounded-corner architectural cutaway wall along a 2D XZ polyline
 * with a continuous smooth colored top rim (matching the reference aesthetic!).
 */
export function createRoundedWallChain(
  pointsXZ: Array<[number, number]>,
  options: {
    height: number
    thickness?: number
    cornerRadius?: number
    wallMat: THREE.Material
    rimMat: THREE.Material
    rimHeight?: number
  },
): PropHandle {
  const geometries: THREE.BufferGeometry[] = []
  const group = new THREE.Group()
  const thickness = options.thickness ?? 0.22
  const halfT = thickness / 2
  const r = options.cornerRadius ?? 0.85
  const rimH = options.rimHeight ?? 0.085

  // Sample smooth centerline with circular rounded corners
  const centerline: THREE.Vector2[] = []
  const n = pointsXZ.length
  for (let i = 0; i < n; i++) {
    const curr = new THREE.Vector2(pointsXZ[i][0], pointsXZ[i][1])
    if (i === 0 || i === n - 1) {
      centerline.push(curr)
      continue
    }
    const prev = new THREE.Vector2(pointsXZ[i - 1][0], pointsXZ[i - 1][1])
    const next = new THREE.Vector2(pointsXZ[i + 1][0], pointsXZ[i + 1][1])
    const v1 = prev.clone().sub(curr)
    const v2 = next.clone().sub(curr)
    const len1 = v1.length()
    const len2 = v2.length()
    const rad = Math.min(r, len1 * 0.45, len2 * 0.45)
    v1.normalize()
    v2.normalize()

    const pStart = curr.clone().addScaledVector(v1, rad)
    const pEnd = curr.clone().addScaledVector(v2, rad)

    // Quadratic bezier arc through corner for silky-smooth rounded architectural bend
    const arcSegs = 10
    for (let s = 0; s <= arcSegs; s++) {
      const t = s / arcSegs
      const inv = 1 - t
      const px = inv * inv * pStart.x + 2 * inv * t * curr.x + t * t * pEnd.x
      const pz = inv * inv * pStart.y + 2 * inv * t * curr.y + t * t * pEnd.y
      centerline.push(new THREE.Vector2(px, pz))
    }
  }

  // Offset left & right edges along centerline normals
  const leftSide: THREE.Vector2[] = []
  const rightSide: THREE.Vector2[] = []
  for (let i = 0; i < centerline.length; i++) {
    const prev = centerline[Math.max(0, i - 1)]
    const next = centerline[Math.min(centerline.length - 1, i + 1)]
    const dir = next.clone().sub(prev)
    if (dir.lengthSq() < 1e-6) continue
    dir.normalize()
    // Perpendicular in XZ plane
    const normal = new THREE.Vector2(-dir.y, dir.x)
    leftSide.push(centerline[i].clone().addScaledVector(normal, halfT))
    rightSide.push(centerline[i].clone().addScaledVector(normal, -halfT))
  }

  if (leftSide.length >= 2) {
    // Build 2D Shape in (X, -Z) so rotating +PI/2 or -PI/2 maps cleanly to XZ plane!
    const buildShape = (inflate = 0) => {
      const shape = new THREE.Shape()
      const first = leftSide[0]
      shape.moveTo(first.x, -first.y)
      for (let i = 1; i < leftSide.length; i++) {
        const p = leftSide[i]
        shape.lineTo(p.x, -p.y)
      }
      for (let i = rightSide.length - 1; i >= 0; i--) {
        const p = rightSide[i]
        shape.lineTo(p.x, -p.y)
      }
      shape.closePath()
      void inflate
      return shape
    }

    const wallShape = buildShape()
    const wallGeo = new THREE.ExtrudeGeometry(wallShape, {
      depth: options.height - rimH,
      bevelEnabled: true,
      bevelSize: 0.015,
      bevelThickness: 0.015,
      bevelSegments: 2,
      curveSegments: 10,
    })
    wallGeo.rotateX(-Math.PI / 2)
    geometries.push(wallGeo)

    const wallMesh = new THREE.Mesh(wallGeo, options.wallMat)
    wallMesh.castShadow = true
    wallMesh.receiveShadow = true
    group.add(wallMesh)

    // Smooth continuous colored top architectural rim cap
    const rimGeo = new THREE.ExtrudeGeometry(wallShape, {
      depth: rimH,
      bevelEnabled: true,
      bevelSize: 0.025,
      bevelThickness: 0.02,
      bevelSegments: 3,
      curveSegments: 10,
    })
    rimGeo.rotateX(-Math.PI / 2)
    geometries.push(rimGeo)

    const rimMesh = new THREE.Mesh(rimGeo, options.rimMat)
    rimMesh.position.y = options.height - rimH
    rimMesh.castShadow = true
    rimMesh.receiveShadow = true
    group.add(rimMesh)
  }

  return {
    group,
    dispose() {
      geometries.forEach((g) => g.dispose())
    },
  }
}

/**
 * Dedicated Lab Check Chair + padded armrest + sample check LED indicator.
 */
export function createLabCheckChair(materials: SharedMaterials): LabChairHandle {
  const geometries: THREE.BufferGeometry[] = []
  const localMaterials: THREE.Material[] = []
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g)
    return g
  }

  const group = new THREE.Group()
  group.name = 'LabCheckChair'

  const seat = new THREE.Mesh(
    trackGeo(createRoundedBox(0.58, 0.09, 0.54, 0.1, 0.022)),
    materials.cushion,
  )
  seat.position.y = 0.41
  seat.castShadow = true
  seat.receiveShadow = true
  group.add(seat)

  const back = new THREE.Mesh(
    trackGeo(createRoundedBox(0.54, 0.44, 0.08, 0.1, 0.022)),
    materials.whiteMatte,
  )
  back.position.set(0, 0.67, 0.23)
  back.castShadow = true
  group.add(back)

  // Padded phlebotomy / check armrest on patient's right side (chair facing -Z, so right is +X)
  const armRest = new THREE.Mesh(
    trackGeo(createRoundedBox(0.22, 0.06, 0.46, 0.05, 0.015)),
    materials.secondary,
  )
  armRest.position.set(0.36, 0.68, -0.08)
  armRest.castShadow = true
  group.add(armRest)

  const armPost = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.66, 12)),
    materials.metalSoft,
  )
  armPost.position.set(0.36, 0.33, -0.05)
  group.add(armPost)

  // Subtle status LED dot on armrest side (turns glowing emerald when lab check active!)
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x0891b2,
    emissive: 0x0891b2,
    emissiveIntensity: 0.3,
    roughness: 0.3,
  })
  localMaterials.push(ledMat)
  const led = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 14, 12)), ledMat)
  led.position.set(0.36, 0.74, -0.25)
  group.add(led)

  const legGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.4, 10))
  for (const [cx, cz] of [
    [-0.22, -0.19],
    [0.22, -0.19],
    [-0.22, 0.19],
    [0.22, 0.19],
  ]) {
    const leg = new THREE.Mesh(legGeo, materials.metalSoft)
    leg.position.set(cx, 0.2, cz)
    group.add(leg)
  }

  const setChecking = (active: boolean) => {
    ledMat.color.setHex(active ? 0x10b981 : 0x0891b2)
    ledMat.emissive.setHex(active ? 0x10b981 : 0x0891b2)
    ledMat.emissiveIntensity = active ? 1.4 : 0.3
  }

  return {
    group,
    setChecking,
    dispose() {
      geometries.forEach((g) => g.dispose())
      localMaterials.forEach((m) => m.dispose())
    },
  }
}

/**
 * Helper to place a miniature desktop monitor + keyboard on a desk or counter.
 */
function addDesktopComputer(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  rotY: number,
  materials: SharedMaterials,
  geometries: THREE.BufferGeometry[],
) {
  const pc = new THREE.Group()
  pc.position.set(x, y, z)
  pc.rotation.y = rotY

  const standGeo = new THREE.CylinderGeometry(0.02, 0.04, 0.14, 10)
  const baseGeo = createRoundedBox(0.16, 0.018, 0.12, 0.02, 0.005)
  const monitorGeo = createRoundedBox(0.42, 0.28, 0.03, 0.03, 0.008)
  const screenGeo = new THREE.PlaneGeometry(0.37, 0.23)
  const keyGeo = createRoundedBox(0.28, 0.018, 0.1, 0.015, 0.004)
  geometries.push(standGeo, baseGeo, monitorGeo, screenGeo, keyGeo)

  const stand = new THREE.Mesh(standGeo, materials.metalSoft)
  stand.position.y = 0.07
  pc.add(stand)

  const base = new THREE.Mesh(baseGeo, materials.metalSoft)
  base.position.y = 0.01
  pc.add(base)

  const monitor = new THREE.Mesh(monitorGeo, materials.metalDark)
  monitor.position.set(0, 0.24, 0)
  monitor.castShadow = true
  pc.add(monitor)

  const screen = new THREE.Mesh(screenGeo, materials.secondary)
  screen.position.set(0, 0.24, 0.018)
  pc.add(screen)

  const keyboard = new THREE.Mesh(keyGeo, materials.whiteMatte)
  keyboard.position.set(0, 0.01, 0.15)
  pc.add(keyboard)

  parent.add(pc)
}

/**
 * Reusable hospital service counter (Loket Pendaftaran, Kasir, Farmasi, Lab).
 * Counter faces +Z toward camera/corridor.
 */
export function createServiceCounter(
  materials: SharedMaterials,
  options: {
    width?: number
    title: string
    subtitle: string
    accentHex?: string
    computers?: number
    extraProp?: 'none' | 'labTubes' | 'pharmacyBag'
  },
): PropHandle {
  const geometries: THREE.BufferGeometry[] = []
  const localMaterials: THREE.Material[] = []
  const textures: THREE.Texture[] = []
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g)
    return g
  }

  const group = new THREE.Group()
  group.name = `Counter_${options.title}`
  const width = options.width ?? 2.4

  const body = new THREE.Mesh(
    trackGeo(createRoundedBox(width, 0.96, 0.72, 0.1, 0.025)),
    materials.whiteMatte,
  )
  body.position.set(0, 0.48, 0)
  body.castShadow = true
  body.receiveShadow = true
  group.add(body)

  const kick = new THREE.Mesh(
    trackGeo(createRoundedBox(width - 0.08, 0.14, 0.74, 0.06, 0.01)),
    materials.primary,
  )
  kick.position.set(0, 0.07, 0)
  group.add(kick)

  const top = new THREE.Mesh(
    trackGeo(createRoundedBox(width + 0.16, 0.09, 0.88, 0.1, 0.022)),
    materials.woodWarm,
  )
  top.position.set(0, 0.99, 0.03)
  top.castShadow = true
  top.receiveShadow = true
  group.add(top)

  const signW = Math.min(width - 0.34, 1.72)
  const signTex = createSignTexture(
    options.title,
    options.subtitle,
    '#0C5278',
    options.accentHex ?? '#14B8A6',
  )
  textures.push(signTex)
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 })
  localMaterials.push(signMat)

  const signPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(signW, 0.46)), signMat)
  signPlane.position.set(0, 0.56, 0.368)
  group.add(signPlane)

  const pcCount = options.computers ?? 1
  if (pcCount === 2) {
    addDesktopComputer(group, -width * 0.24, 1.03, -0.08, Math.PI, materials, geometries)
    addDesktopComputer(group, width * 0.24, 1.03, -0.08, Math.PI, materials, geometries)
  } else if (pcCount === 1) {
    addDesktopComputer(group, -width * 0.2, 1.03, -0.08, Math.PI, materials, geometries)
  }

  if (options.extraProp === 'labTubes') {
    const rack = new THREE.Mesh(
      trackGeo(createRoundedBox(0.38, 0.08, 0.16, 0.02, 0.008)),
      materials.metalSoft,
    )
    rack.position.set(width * 0.22, 1.07, 0.08)
    group.add(rack)

    const tubeGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 10))
    const capGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.03, 10))
    for (let i = -1; i <= 1; i++) {
      const tube = new THREE.Mesh(tubeGeo, materials.glass)
      tube.position.set(width * 0.22 + i * 0.09, 1.15, 0.08)
      group.add(tube)

      const cap = new THREE.Mesh(capGeo, i === 0 ? materials.accent : materials.secondary)
      cap.position.set(width * 0.22 + i * 0.09, 1.24, 0.08)
      group.add(cap)
    }
  } else if (options.extraProp === 'pharmacyBag') {
    const bag = new THREE.Mesh(
      trackGeo(createRoundedBox(0.22, 0.26, 0.12, 0.03, 0.008)),
      materials.accent,
    )
    bag.position.set(width * 0.24, 1.16, 0.12)
    bag.castShadow = true
    group.add(bag)
  }

  return {
    group,
    dispose() {
      geometries.forEach((g) => g.dispose())
      localMaterials.forEach((m) => m.dispose())
      textures.forEach((t) => t.dispose())
    },
  }
}

/**
 * Reusable clinical consultation desk + patient chair (Asesmen & Poli Dokter).
 */
export function createMedicalDesk(materials: SharedMaterials): PropHandle {
  const geometries: THREE.BufferGeometry[] = []
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g)
    return g
  }

  const group = new THREE.Group()
  group.name = 'MedicalDesk'

  const top = new THREE.Mesh(
    trackGeo(createRoundedBox(1.72, 0.07, 0.84, 0.08, 0.02)),
    materials.whiteMatte,
  )
  top.position.set(0, 0.74, 0)
  top.castShadow = true
  top.receiveShadow = true
  group.add(top)

  const panel = new THREE.Mesh(
    trackGeo(createRoundedBox(1.52, 0.56, 0.05, 0.04, 0.01)),
    materials.wallTrim,
  )
  panel.position.set(0, 0.44, 0.34)
  group.add(panel)

  const legGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.028, 0.72, 12))
  for (const [x, z] of [
    [-0.76, -0.32],
    [0.76, -0.32],
    [-0.76, 0.32],
    [0.76, 0.32],
  ]) {
    const leg = new THREE.Mesh(legGeo, materials.metalSoft)
    leg.position.set(x, 0.36, z)
    leg.castShadow = true
    group.add(leg)
  }

  addDesktopComputer(group, -0.4, 0.78, -0.06, Math.PI * 0.92, materials, geometries)

  const folder = new THREE.Mesh(
    trackGeo(createRoundedBox(0.28, 0.02, 0.36, 0.02, 0.004)),
    materials.secondary,
  )
  folder.position.set(0.32, 0.79, 0.1)
  folder.rotation.y = 0.18
  group.add(folder)

  const chair = new THREE.Group()
  chair.position.set(0, 0, 1.22)
  const seat = new THREE.Mesh(
    trackGeo(createRoundedBox(0.56, 0.08, 0.52, 0.09, 0.02)),
    materials.cushion,
  )
  seat.position.y = 0.41
  seat.castShadow = true
  chair.add(seat)

  const back = new THREE.Mesh(
    trackGeo(createRoundedBox(0.52, 0.42, 0.075, 0.09, 0.02)),
    materials.whiteMatte,
  )
  back.position.set(0, 0.67, 0.23)
  back.castShadow = true
  chair.add(back)

  const chairLegGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 10))
  for (const [cx, cz] of [
    [-0.2, -0.18],
    [0.2, -0.18],
    [-0.2, 0.18],
    [0.2, 0.18],
  ]) {
    const cl = new THREE.Mesh(chairLegGeo, materials.metalSoft)
    cl.position.set(cx, 0.2, cz)
    chair.add(cl)
  }
  group.add(chair)

  return {
    group,
    dispose() {
      geometries.forEach((g) => g.dispose())
    },
  }
}

/**
 * Rounded stylized examination couch for Poli Dokter.
 */
export function createExamCouch(materials: SharedMaterials): PropHandle {
  const geometries: THREE.BufferGeometry[] = []
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g)
    return g
  }
  const group = new THREE.Group()
  group.name = 'ExamCouch'

  const mattress = new THREE.Mesh(
    trackGeo(createRoundedBox(0.76, 0.14, 1.85, 0.1, 0.025)),
    materials.secondary,
  )
  mattress.position.y = 0.62
  mattress.castShadow = true
  mattress.receiveShadow = true
  group.add(mattress)

  const pillow = new THREE.Mesh(
    trackGeo(createRoundedBox(0.56, 0.1, 0.34, 0.08, 0.02)),
    materials.whiteMatte,
  )
  pillow.position.set(0, 0.72, -0.68)
  pillow.castShadow = true
  group.add(pillow)

  const legGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.026, 0.56, 12))
  for (const [x, z] of [
    [-0.3, -0.76],
    [0.3, -0.76],
    [-0.3, 0.76],
    [0.3, 0.76],
  ]) {
    const leg = new THREE.Mesh(legGeo, materials.metalSoft)
    leg.position.set(x, 0.28, z)
    leg.castShadow = true
    group.add(leg)
  }

  return {
    group,
    dispose() {
      geometries.forEach((g) => g.dispose())
    },
  }
}

/**
 * Modular pharmacy shelving rack with rounded medicine packs.
 */
export function createMedicineRack(materials: SharedMaterials): PropHandle {
  const geometries: THREE.BufferGeometry[] = []
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g)
    return g
  }
  const group = new THREE.Group()
  group.name = 'MedicineRack'

  const frame = new THREE.Mesh(
    trackGeo(createRoundedBox(1.85, 1.48, 0.34, 0.06, 0.015)),
    materials.whiteMatte,
  )
  frame.position.y = 0.74
  frame.castShadow = true
  frame.receiveShadow = true
  group.add(frame)

  const boxGeo = trackGeo(createRoundedBox(0.24, 0.18, 0.2, 0.03, 0.008))
  const boxMats = [materials.accent, materials.secondary, materials.primary]

  for (let row = 0; row < 3; row++) {
    const y = 0.36 + row * 0.4
    const shelf = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.72, 0.04, 0.36)),
      materials.wallTrim,
    )
    shelf.position.set(0, y - 0.11, 0.02)
    group.add(shelf)

    for (let col = -2; col <= 2; col++) {
      const box = new THREE.Mesh(boxGeo, boxMats[(row + col + 6) % boxMats.length])
      box.position.set(col * 0.32, y, 0.08)
      group.add(box)
    }
  }

  return {
    group,
    dispose() {
      geometries.forEach((g) => g.dispose())
    },
  }
}

/**
 * Iconic stylized medical imaging scanner gantry for Radiologi
 * with animated sliding patient table & glowing scan beam ring!
 */
export function createRadiologyScanner(materials: SharedMaterials): RadiologyScannerHandle {
  const geometries: THREE.BufferGeometry[] = []
  const localMaterials: THREE.Material[] = []
  const textures: THREE.Texture[] = []
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g)
    return g
  }

  const group = new THREE.Group()
  group.name = 'RadiologyScanner'

  const base = new THREE.Mesh(
    trackGeo(createRoundedBox(1.8, 0.14, 2.35, 0.2, 0.025)),
    materials.wallTrim,
  )
  base.position.set(0, 0.07, 0.15)
  base.receiveShadow = true
  group.add(base)

  const gantry = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.68, 0.24, 20, 36)),
    materials.whiteMatte,
  )
  gantry.position.set(0, 0.98, -0.45)
  gantry.castShadow = true
  gantry.receiveShadow = true
  group.add(gantry)

  // Glowing scan beam inner ring (pulses bright teal during scan!)
  const scanRingMat = new THREE.MeshStandardMaterial({
    color: 0x14b8a6,
    emissive: 0x14b8a6,
    emissiveIntensity: 0.35,
    roughness: 0.25,
  })
  localMaterials.push(scanRingMat)

  const innerRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.49, 0.042, 14, 32)),
    scanRingMat,
  )
  innerRing.position.set(0, 0.98, -0.26)
  group.add(innerRing)

  const foot = new THREE.Mesh(
    trackGeo(createRoundedBox(1.54, 0.4, 0.48, 0.1, 0.02)),
    materials.primary,
  )
  foot.position.set(0, 0.32, -0.45)
  foot.castShadow = true
  group.add(foot)

  const tablePedestal = new THREE.Mesh(
    trackGeo(createRoundedBox(0.56, 0.56, 0.9, 0.1, 0.02)),
    materials.whiteMatte,
  )
  tablePedestal.position.set(0, 0.4, 0.65)
  tablePedestal.castShadow = true
  group.add(tablePedestal)

  // Sliding table group that carries the patient smoothly into the gantry ring!
  const slidingTable = new THREE.Group()
  slidingTable.position.set(0, 0.72, 0.45)
  group.add(slidingTable)

  const tableTop = new THREE.Mesh(
    trackGeo(createRoundedBox(0.66, 0.09, 1.72, 0.1, 0.02)),
    materials.secondary,
  )
  tableTop.castShadow = true
  tableTop.receiveShadow = true
  slidingTable.add(tableTop)

  const pillow = new THREE.Mesh(
    trackGeo(createRoundedBox(0.42, 0.07, 0.26, 0.06, 0.015)),
    materials.whiteMatte,
  )
  pillow.position.set(0, 0.075, -0.62)
  slidingTable.add(pillow)

  const signTex = createSignTexture('RADIOLOGI', 'Unit Pencitraan', '#0C5278', '#14B8A6')
  textures.push(signTex)
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 })
  localMaterials.push(signMat)

  const sign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.42, 0.38)), signMat)
  sign.position.set(0, 1.9, -0.42)
  group.add(sign)

  const setScanning = (active: boolean) => {
    scanRingMat.color.setHex(active ? 0x2dd4bf : 0x14b8a6)
    scanRingMat.emissive.setHex(active ? 0x2dd4bf : 0x14b8a6)
    scanRingMat.emissiveIntensity = active ? 2.2 : 0.35
  }

  return {
    group,
    slidingTable,
    setScanning,
    dispose() {
      geometries.forEach((g) => g.dispose())
      localMaterials.forEach((m) => m.dispose())
      textures.forEach((t) => t.dispose())
    },
  }
}
