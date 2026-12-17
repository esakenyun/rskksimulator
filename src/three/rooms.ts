import * as THREE from 'three'
import { LAYOUT, type Vec3 } from '@/data/layout'
import type { HighlightTarget } from '@/data/journeys'
import { createSharedMaterials, type SharedMaterials } from './materials'
import { createCharacter, type CharacterRig } from './character'
import {
  createApmKiosk,
  createDynamicFloorRibbon,
  createEntranceDoor,
  createExamCouch,
  createExitDoor,
  createFloorGuideRibbon,
  createLabCheckChair,
  createMedicalDesk,
  createMedicineRack,
  createPottedPlant,
  createQueueStand,
  createRadiologyScanner,
  createRoundedBox,
  createRoundedWallChain,
  createServiceCounter,
  createSideTable,
  createWaitingBench,
  createWallSign,
  type ApmKioskHandle,
  type FloorRibbonHandle,
  type LabChairHandle,
  type PropHandle,
  type RadiologyScannerHandle,
  type SlidingDoorHandle,
} from './props'

export interface HospitalStaff {
  registrationOfficer: CharacterRig
  nurse: CharacterRig
  doctor: CharacterRig
  cashier: CharacterRig
  pharmacist: CharacterRig
  labOfficer: CharacterRig
  radiographer: CharacterRig
}

export interface HospitalDioramaHandle {
  root: THREE.Group
  materials: SharedMaterials
  apm: ApmKioskHandle
  staff: HospitalStaff
  entranceDoor: SlidingDoorHandle
  exitDoor: SlidingDoorHandle
  labChair: LabChairHandle
  radiology: RadiologyScannerHandle
  activeRibbon: FloorRibbonHandle
  setHighlight: (target: HighlightTarget) => void
  setQueueCalled: (called: boolean) => void
  updateDoorsForPosition: (pos: THREE.Vector3) => void
  dispose: () => void
}

/**
 * Spacious rounded-corner hospital diorama (24.4m x 17.0m):
 * - Smooth curved architectural walls with continuous RSKK cyan/teal top rim
 * - Outdoor terrace + automatic sliding glass entrance & exit doors
 * - Smooth glowing floor guide ribbon (replaces floor dots)
 * - Interactive Lab Check Chair & animated Radiology CT/MRI Gantry Scanner
 * - 7 clay-rounded staff roles + 2 ambient waiting room visitors
 */
export function createHospitalDiorama(): HospitalDioramaHandle {
  const materials = createSharedMaterials()
  const geometries: THREE.BufferGeometry[] = []
  const localMaterials: THREE.Material[] = []
  const subHandles: PropHandle[] = []
  const ambientCharacters: CharacterRig[] = []

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g)
    return g
  }
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMaterials.push(m)
    return m
  }

  const root = new THREE.Group()
  root.name = 'HospitalDiorama'

  const { width, depth, plinthHeight, exteriorWallX, backWallZ } = LAYOUT.floor
  const interiorLeft = exteriorWallX
  const interiorRight = width / 2
  const interiorWidth = interiorRight - interiorLeft
  const interiorCenterX = (interiorLeft + interiorRight) / 2
  const outdoorWidth = interiorLeft - -width / 2
  const outdoorCenterX = (-width / 2 + interiorLeft) / 2

  // 1. Rounded architectural plinth underneath entire complex
  const plinth = new THREE.Mesh(
    trackGeo(createRoundedBox(width + 0.5, plinthHeight, depth + 0.5, 0.7, 0.06)),
    materials.plinth,
  )
  plinth.position.y = -plinthHeight / 2 - 0.02
  plinth.receiveShadow = true
  root.add(plinth)

  // 2. Interior tiled floor slab
  const floorSlab = new THREE.Mesh(
    trackGeo(createRoundedBox(interiorWidth + 0.1, 0.06, depth + 0.05, 0.5, 0.01)),
    materials.floor,
  )
  floorSlab.position.set(interiorCenterX, -0.03, 0)
  floorSlab.receiveShadow = true
  root.add(floorSlab)

  // 3. Outdoor entrance terrace paving
  const terraceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbe6ef,
      roughness: 0.9,
      metalness: 0.02,
    }),
  )
  const terraceSlab = new THREE.Mesh(
    trackGeo(createRoundedBox(outdoorWidth + 0.1, 0.055, depth, 0.45, 0.01)),
    terraceMat,
  )
  terraceSlab.position.set(outdoorCenterX, -0.032, 0)
  terraceSlab.receiveShadow = true
  root.add(terraceSlab)

  // Outdoor welcome walkways
  const walkwayMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xbad9e8, roughness: 0.85 }),
  )
  const entryWalkway = new THREE.Mesh(
    trackGeo(createRoundedBox(outdoorWidth - 0.1, 0.016, 2.35, 0.22, 0.005)),
    walkwayMat,
  )
  entryWalkway.position.set(outdoorCenterX, 0.004, LAYOUT.props.entrancePos[2])
  entryWalkway.receiveShadow = true
  root.add(entryWalkway)

  const exitWalkway = new THREE.Mesh(
    trackGeo(createRoundedBox(outdoorWidth - 0.1, 0.016, 2.35, 0.22, 0.005)),
    walkwayMat,
  )
  exitWalkway.position.set(outdoorCenterX, 0.004, LAYOUT.props.exitPos[2])
  exitWalkway.receiveShadow = true
  root.add(exitWalkway)

  // 4. Soft rounded zone rugs for every distinct room
  const addZoneRug = (x: number, z: number, w: number, d: number, tint = 0xdff0f6) => {
    const mat = trackMat(new THREE.MeshStandardMaterial({ color: tint, roughness: 0.9 }))
    const rug = new THREE.Mesh(trackGeo(createRoundedBox(w, 0.014, d, 0.55, 0.005)), mat)
    rug.position.set(x, 0.007, z)
    rug.receiveShadow = true
    root.add(rug)
  }

  addZoneRug(-6.4, 3.6, 4.3, 4.5, 0xe0f1f7) // Ruang Tunggu
  addZoneRug(3.2, -5.3, 5.1, 5.2, 0xe2f5f4) // Ruang Asesmen Awal
  addZoneRug(9.1, -5.3, 5.5, 5.2, 0xe2f0f9) // Poli Dokter
  addZoneRug(0.15, 3.15, 5.8, 3.5, 0xe5f4f8) // Kasir & Farmasi
  addZoneRug(8.2, 3.35, 7.2, 3.9, 0xe2f3f7) // Laboratorium & Radiologi

  // 5. Rounded Outer Hospital Shell Walls (smooth sweeping curve at back-left corner!)
  const outerRimMat = materials.secondary // crisp RSKK cyan architectural rim
  const roomRimMat = materials.accent // crisp RSKK teal room rim

  const addRoundedWall = (
    pts: Array<[number, number]>,
    height: number,
    cornerRadius = 0.85,
    rimMat: THREE.Material = roomRimMat,
    thickness = 0.22,
  ) => {
    const h = createRoundedWallChain(pts, {
      height,
      thickness,
      cornerRadius,
      wallMat: materials.wall,
      rimMat,
      rimHeight: 0.1,
    })
    root.add(h.group)
    subHandles.push(h)
  }

  // Sweeping curved back-left outer wall (from entrance top -> sweeping curve at (-9.4, -8.35) -> far right (+12.0, -8.35) -> right corner down!)
  addRoundedWall(
    [
      [exteriorWallX, -2.0],
      [exteriorWallX, backWallZ],
      [12.0, backWallZ],
      [12.0, -2.5],
    ],
    2.75,
    1.35,
    outerRimMat,
    0.26,
  )

  // Left outer wall segment between Entrance (Z = +0.6) and Exit (Z = +5.3)
  addRoundedWall(
    [
      [exteriorWallX, 0.6],
      [exteriorWallX, 5.3],
    ],
    2.75,
    0.3,
    outerRimMat,
    0.26,
  )

  // Bottom-left rounded outer stub past Exit door
  addRoundedWall(
    [
      [exteriorWallX, 7.9],
      [exteriorWallX, 8.35],
    ],
    2.75,
    0.25,
    outerRimMat,
    0.26,
  )

  // 6. Spacious Rounded-Corner Interior Room Enclosures (wide 2.4m doorways — ZERO clipping!)
  // Ruang Asesmen Awal (X: 0.45 .. 6.0, Z: -8.2 .. -2.5, wide doorway open at X = 2.0 .. 4.4)
  addRoundedWall(
    [
      [0.45, -8.2],
      [0.45, -2.5],
      [1.95, -2.5],
    ],
    1.62,
    0.72,
    roomRimMat,
  )
  addRoundedWall(
    [
      [4.45, -2.5],
      [6.0, -2.5],
      [6.0, -8.2],
    ],
    1.62,
    0.72,
    roomRimMat,
  )

  // Poli Dokter (X: 6.0 .. 12.0, Z: -8.2 .. -2.5, wide doorway open at X = 7.6 .. 10.0)
  addRoundedWall(
    [
      [6.0, -2.5],
      [7.55, -2.5],
    ],
    1.62,
    0.5,
    outerRimMat,
  )
  addRoundedWall(
    [
      [10.05, -2.5],
      [12.0, -2.5],
    ],
    1.62,
    0.5,
    outerRimMat,
  )

  // Kasir & Farmasi Rounded Wing (X: -2.9 .. +3.2, Z: +1.3 .. +4.35, open front!)
  addRoundedWall(
    [
      [-2.9, 4.35],
      [-2.9, 1.3],
      [3.2, 1.3],
      [3.2, 4.35],
    ],
    1.48,
    0.78,
    outerRimMat,
    0.2,
  )
  // Rounded internal divider separating Kasir & Farmasi
  addRoundedWall(
    [
      [0.15, 1.35],
      [0.15, 4.35],
    ],
    1.48,
    0.3,
    roomRimMat,
    0.16,
  )

  // Laboratorium & Radiologi Rounded Wing (X: +4.55 .. +12.0, Z: +1.3 .. +4.8, open front!)
  addRoundedWall(
    [
      [4.55, 4.6],
      [4.55, 1.3],
      [12.0, 1.3],
      [12.0, 4.9],
    ],
    1.56,
    0.82,
    roomRimMat,
    0.2,
  )
  // Rounded internal divider separating Laboratorium & Radiologi
  addRoundedWall(
    [
      [8.0, 1.35],
      [8.0, 4.8],
    ],
    1.56,
    0.3,
    outerRimMat,
    0.16,
  )

  // 7. Automatic Sliding Glass Entrance & Exit Doors
  const entranceDoor = createEntranceDoor(materials)
  entranceDoor.group.position.set(...LAYOUT.props.entrancePos)
  root.add(entranceDoor.group)
  subHandles.push(entranceDoor)

  const exitDoor = createExitDoor(materials)
  exitDoor.group.position.set(...LAYOUT.props.exitPos)
  root.add(exitDoor.group)
  subHandles.push(exitDoor)

  // 8. APM Kiosk + crisp wall signage
  const apm = createApmKiosk(materials)
  apm.group.position.set(...LAYOUT.props.apmPos)
  root.add(apm.group)

  const apmSign = createWallSign('MESIN APM', 'Pendaftaran Mandiri', 1.9, 0.54)
  apmSign.group.position.set(LAYOUT.props.apmPos[0], 2.25, backWallZ + 0.18)
  root.add(apmSign.group)
  subHandles.push(apmSign)

  // 9. Loket Pendaftaran (warm wood countertop + 2 computers + crisp signage)
  const loket = createServiceCounter(materials, {
    width: 3.5,
    title: 'LOKET PENDAFTARAN',
    subtitle: 'BPJS & Pasien Umum',
    computers: 2,
  })
  loket.group.position.set(...LAYOUT.props.counterDeskPos)
  root.add(loket.group)
  subHandles.push(loket)

  const loketSign = createWallSign('LOKET PENDAFTARAN', 'BPJS & Pasien Umum', 2.35, 0.54)
  loketSign.group.position.set(LAYOUT.props.counterDeskPos[0], 2.25, backWallZ + 0.18)
  root.add(loketSign.group)
  subHandles.push(loketSign)

  // 10. Ruang Asesmen Awal (Perawat)
  const nurseDesk = createMedicalDesk(materials)
  nurseDesk.group.position.set(...LAYOUT.props.nurseDeskPos)
  root.add(nurseDesk.group)
  subHandles.push(nurseDesk)

  const nurseSign = createWallSign('ASESMEN AWAL', 'Pemeriksaan Perawat', 2.15, 0.54, '#0C5278', '#14B8A6')
  nurseSign.group.position.set(LAYOUT.props.nurseDeskPos[0], 2.25, backWallZ + 0.18)
  root.add(nurseSign.group)
  subHandles.push(nurseSign)

  // 11. Poli Dokter
  const doctorDesk = createMedicalDesk(materials)
  doctorDesk.group.position.set(...LAYOUT.props.doctorDeskPos)
  root.add(doctorDesk.group)
  subHandles.push(doctorDesk)

  const examCouch = createExamCouch(materials)
  examCouch.group.position.set(...LAYOUT.props.examCouchPos)
  root.add(examCouch.group)
  subHandles.push(examCouch)

  const doctorSign = createWallSign('POLI DOKTER', 'Konsultasi Rawat Jalan', 2.3, 0.54, '#0C5278', '#38BDF8')
  doctorSign.group.position.set(LAYOUT.props.doctorDeskPos[0] + 0.35, 2.25, backWallZ + 0.18)
  root.add(doctorSign.group)
  subHandles.push(doctorSign)

  // 12. Ruang Tunggu (2 neat rows of rounded chairs like the reference + queue stand)
  const benchBack = createWaitingBench(materials)
  benchBack.group.position.set(...LAYOUT.props.waitingBenchPos)
  root.add(benchBack.group)
  subHandles.push(benchBack)

  const benchFront = createWaitingBench(materials)
  benchFront.group.position.set(...LAYOUT.props.waitingBenchFrontPos)
  root.add(benchFront.group)
  subHandles.push(benchFront)

  const queueStand = createQueueStand(materials)
  queueStand.group.position.set(...LAYOUT.props.queueDisplayPos)
  root.add(queueStand.group)
  subHandles.push(queueStand)

  const sideTable = createSideTable(materials)
  sideTable.group.position.set(-8.1, 0, 3.9)
  root.add(sideTable.group)
  subHandles.push(sideTable)

  // Two friendly static ambient visitors seated on the back waiting bench (like the reference!)
  const addAmbientSeated = (x: number, z: number, colors: Parameters<typeof createCharacter>[0]) => {
    const npc = createCharacter(colors)
    npc.root.position.set(x, 0, z)
    npc.root.rotation.y = 0
    npc.applySeatedPose(1)
    root.add(npc.root)
    ambientCharacters.push(npc)
  }
  addAmbientSeated(-7.14, 3.36, {
    jacket: 0x0e7490,
    shirt: 0xe0f2fe,
    pants: 0x334155,
    hairStyle: 'hijab',
    hijab: 0x99d6ea,
  })
  addAmbientSeated(-5.66, 3.36, {
    jacket: 0x64748b,
    shirt: 0xf8fafc,
    pants: 0x1e293b,
    hairStyle: 'short',
  })

  // 13. Kasir & Farmasi
  const cashierCounter = createServiceCounter(materials, {
    width: 2.35,
    title: 'KASIR',
    subtitle: 'Penyelesaian Administrasi',
    accentHex: '#38BDF8',
    computers: 1,
  })
  cashierCounter.group.position.set(...LAYOUT.props.cashierDeskPos)
  root.add(cashierCounter.group)
  subHandles.push(cashierCounter)

  const pharmacyCounter = createServiceCounter(materials, {
    width: 2.35,
    title: 'FARMASI',
    subtitle: 'Pengambilan Obat',
    accentHex: '#14B8A6',
    computers: 1,
    extraProp: 'pharmacyBag',
  })
  pharmacyCounter.group.position.set(...LAYOUT.props.pharmacyDeskPos)
  root.add(pharmacyCounter.group)
  subHandles.push(pharmacyCounter)

  const medRack = createMedicineRack(materials)
  medRack.group.position.set(...LAYOUT.props.pharmacyRackPos)
  root.add(medRack.group)
  subHandles.push(medRack)

  // 14. Laboratorium (counter + dedicated Lab Check Chair with armrest & LED!)
  const labCounter = createServiceCounter(materials, {
    width: 2.5,
    title: 'LABORATORIUM',
    subtitle: 'Pemeriksaan Sampel',
    accentHex: '#2DD4BF',
    computers: 1,
    extraProp: 'labTubes',
  })
  labCounter.group.position.set(...LAYOUT.props.labCounterPos)
  root.add(labCounter.group)
  subHandles.push(labCounter)

  const labChair = createLabCheckChair(materials)
  labChair.group.position.set(...LAYOUT.props.labChairPos)
  root.add(labChair.group)
  subHandles.push(labChair)

  // 15. Radiologi (animated sliding patient table + glowing gantry ring!)
  const radiology = createRadiologyScanner(materials)
  radiology.group.position.set(...LAYOUT.props.radiologyPos)
  root.add(radiology.group)
  subHandles.push(radiology)

  // 16. Architectural planters
  for (const pos of LAYOUT.props.plants) {
    const plant = createPottedPlant(materials)
    plant.group.position.set(...pos)
    root.add(plant.group)
    subHandles.push(plant)
  }

  // 17. Smooth Continuous Floor Guide Ribbons (NO dotted floor points!)
  const staticRibbon = createFloorGuideRibbon(
    [LAYOUT.paths.outdoorToApm, LAYOUT.paths.entryToDesk, LAYOUT.paths.deskToWait],
    0xa5d8e6,
  )
  root.add(staticRibbon.group)
  subHandles.push(staticRibbon)

  const activeRibbon = createDynamicFloorRibbon()
  root.add(activeRibbon.group)
  subHandles.push(activeRibbon)

  // 18. 7 Clay-Rounded Staff Roles with realistic uniforms, hijab/bun, badges, stethoscope
  const createStaffAt = (pos: Vec3, rotY: number, colors: Parameters<typeof createCharacter>[0]) => {
    const rig = createCharacter(colors)
    rig.root.position.set(...pos)
    rig.root.rotation.y = rotY
    root.add(rig.root)
    return rig
  }

  const staff: HospitalStaff = {
    registrationOfficer: createStaffAt(
      LAYOUT.staff.registrationOfficer.position,
      LAYOUT.staff.registrationOfficer.rotationY,
      {
        jacket: 0x0c5278,
        shirt: 0xffffff,
        pants: 0x1e293b,
        hairStyle: 'hijab',
        hijab: 0xd8b49c,
        hasBadge: true,
      },
    ),
    nurse: createStaffAt(LAYOUT.staff.nurse.position, LAYOUT.staff.nurse.rotationY, {
      jacket: 0x14b8a6,
      shirt: 0xf0fdfa,
      pants: 0x0f766e,
      hairStyle: 'hijab',
      hijab: 0xf1f5f9,
      hasBadge: true,
    }),
    doctor: createStaffAt(LAYOUT.staff.doctor.position, LAYOUT.staff.doctor.rotationY, {
      jacket: 0xf8fafc,
      shirt: 0x0c5278,
      pants: 0x334155,
      hairStyle: 'short',
      hasStethoscope: true,
      hasBadge: true,
    }),
    cashier: createStaffAt(LAYOUT.staff.cashier.position, LAYOUT.staff.cashier.rotationY, {
      jacket: 0x0369a1,
      shirt: 0xe0f2fe,
      pants: 0x1e293b,
      hairStyle: 'hijab',
      hijab: 0xbae6fd,
      hasBadge: true,
    }),
    pharmacist: createStaffAt(
      LAYOUT.staff.pharmacist.position,
      LAYOUT.staff.pharmacist.rotationY,
      {
        jacket: 0xe2f5f2,
        shirt: 0x0f766e,
        pants: 0x1e3a5f,
        hairStyle: 'hijab',
        hijab: 0xa7f3d0,
        hasBadge: true,
      },
    ),
    labOfficer: createStaffAt(
      LAYOUT.staff.labOfficer.position,
      LAYOUT.staff.labOfficer.rotationY,
      {
        jacket: 0xf1f5f9,
        shirt: 0x0891b2,
        pants: 0x334155,
        hairStyle: 'bun',
        hasBadge: true,
      },
    ),
    radiographer: createStaffAt(
      LAYOUT.staff.radiographer.position,
      LAYOUT.staff.radiographer.rotationY,
      {
        jacket: 0x1e40af,
        shirt: 0xdbeafe,
        pants: 0x1e293b,
        hairStyle: 'short',
        hasBadge: true,
      },
    ),
  }

  // 19. Active destination floor highlight ring
  const activeRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x14b8a6,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
    }),
  )
  const activeRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.46, 0.6, 32)), activeRingMat)
  activeRing.rotation.x = -Math.PI / 2
  activeRing.position.set(0, 0.02, 0)
  root.add(activeRing)

  const anchorMap: Partial<Record<HighlightTarget, Vec3>> = {
    entrance: LAYOUT.anchors.outdoorEntry.position,
    desk: LAYOUT.anchors.deskFront.position,
    waiting: LAYOUT.anchors.waitApproach.position,
    assessment: LAYOUT.anchors.nurseSeat.position,
    poli: LAYOUT.anchors.doctorSeat.position,
    lab: LAYOUT.anchors.labFront.position,
    radiology: LAYOUT.anchors.radFront.position,
    cashier: LAYOUT.anchors.cashierFront.position,
    pharmacy: LAYOUT.anchors.pharmacyFront.position,
    exit: LAYOUT.anchors.exit.position,
  }

  const setHighlight = (target: HighlightTarget) => {
    apm.setHighlighted(target === 'apm')
    const pos = anchorMap[target]
    if (pos) {
      activeRing.position.set(pos[0], 0.02, pos[2])
      activeRingMat.opacity = 0.56
    } else {
      activeRingMat.opacity = 0.0
    }
  }

  // Smooth automatic sensor door proximity animation
  let entranceOpen = 0
  let exitOpen = 0
  const entranceVec = new THREE.Vector3(...LAYOUT.props.entrancePos)
  const exitVec = new THREE.Vector3(...LAYOUT.props.exitPos)

  const updateDoorsForPosition = (pos: THREE.Vector3) => {
    const distIn = Math.hypot(pos.x - entranceVec.x, pos.z - entranceVec.z)
    const distOut = Math.hypot(pos.x - exitVec.x, pos.z - exitVec.z)
    const targetIn = distIn < 2.2 ? 1 : 0
    const targetOut = distOut < 2.2 ? 1 : 0
    entranceOpen += (targetIn - entranceOpen) * 0.14
    exitOpen += (targetOut - exitOpen) * 0.14
    entranceDoor.setOpen(entranceOpen)
    exitDoor.setOpen(exitOpen)
  }

  return {
    root,
    materials,
    apm,
    staff,
    entranceDoor,
    exitDoor,
    labChair,
    radiology,
    activeRibbon,
    setHighlight,
    setQueueCalled: queueStand.setCalled,
    updateDoorsForPosition,
    dispose() {
      apm.dispose()
      subHandles.forEach((h) => h.dispose())
      Object.values(staff).forEach((s) => s.dispose())
      ambientCharacters.forEach((c) => c.dispose())
      geometries.forEach((g) => g.dispose())
      localMaterials.forEach((m) => m.dispose())
      materials.dispose()
    },
  }
}
