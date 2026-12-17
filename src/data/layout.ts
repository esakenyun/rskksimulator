export type Vec3 = [number, number, number]

export type CameraPresetKey =
  | 'overview'
  | 'outdoor'
  | 'follow'
  | 'apm'
  | 'desk'
  | 'waiting'
  | 'assessment'
  | 'poli'
  | 'room'
  | 'lab'
  | 'radiology'
  | 'diagnostics'
  | 'cashier'
  | 'pharmacy'
  | 'exit'

export interface AnchorPoint {
  position: Vec3
  rotationY: number
}

export interface CameraPreset {
  position: Vec3
  target: Vec3
  zoom: number
}

export type ZoneId =
  | 'entrance'
  | 'apm'
  | 'desk'
  | 'waiting'
  | 'assessment'
  | 'poli'
  | 'lab'
  | 'radiology'
  | 'cashier'
  | 'pharmacy'
  | 'exit'

/**
 * Spacious rounded-corner hospital diorama layout (units in meters).
 * Total plinth footprint: 24.4m (X: -12.2..+12.2) x 17.0m (Z: -8.5..+8.5).
 * Outdoor terrace: X = -12.2 .. -9.4.
 * Hospital interior: X = -9.4 .. +12.2, Z = -8.5 .. +8.5.
 * Wide obstacle-free corridors:
 *   - Upper main corridor: Z = -0.7 (2.8m wide!)
 *   - Lower front corridor: Z = +6.6 (2.4m wide!)
 *   - Left-center vertical aisle: X = -3.7 (2.0m wide!)
 *   - Right-center vertical aisle: X = +3.9 (2.0m wide!)
 */
export const LAYOUT = {
  floor: {
    width: 24.4,
    depth: 17.0,
    plinthHeight: 0.48,
    exteriorWallX: -9.4,
    backWallZ: -8.35,
  },
  props: {
    entrancePos: [-9.4, 0, -0.7] as Vec3,
    exitPos: [-9.4, 0, 6.6] as Vec3,
    apmPos: [-7.3, 0, -6.5] as Vec3,
    counterDeskPos: [-2.8, 0, -6.0] as Vec3,
    waitingBenchPos: [-6.4, 0, 3.2] as Vec3,
    waitingBenchFrontPos: [-6.4, 0, 4.7] as Vec3,
    queueDisplayPos: [-6.4, 0, 1.5] as Vec3,
    nurseDeskPos: [3.2, 0, -6.0] as Vec3,
    doctorDeskPos: [8.8, 0, -6.0] as Vec3,
    examCouchPos: [10.95, 0, -4.6] as Vec3,
    cashierDeskPos: [-1.55, 0, 4.05] as Vec3,
    pharmacyDeskPos: [1.85, 0, 4.05] as Vec3,
    pharmacyRackPos: [1.85, 0, 2.2] as Vec3,
    labCounterPos: [6.2, 0, 3.35] as Vec3,
    labChairPos: [6.2, 0, 4.75] as Vec3,
    radiologyPos: [10.0, 0, 3.55] as Vec3,
    plants: [
      [-11.1, 0, -3.5] as Vec3,
      [-11.1, 0, 3.0] as Vec3,
      [-8.5, 0, -7.4] as Vec3,
      [-0.35, 0, -7.4] as Vec3,
      [-8.5, 0, 2.6] as Vec3,
      [11.3, 0, -0.7] as Vec3,
    ],
  },
  staff: {
    registrationOfficer: { position: [-2.8, 0, -6.9] as Vec3, rotationY: 0 },
    nurse: { position: [3.2, 0, -6.9] as Vec3, rotationY: 0 },
    doctor: { position: [8.8, 0, -6.9] as Vec3, rotationY: 0 },
    cashier: { position: [-1.55, 0, 3.1] as Vec3, rotationY: 0 },
    pharmacist: { position: [1.85, 0, 3.15] as Vec3, rotationY: 0 },
    labOfficer: { position: [6.2, 0, 2.45] as Vec3, rotationY: 0 },
    radiographer: { position: [8.65, 0, 2.55] as Vec3, rotationY: 0.35 },
  },
  anchors: {
    outdoorEntry: {
      position: [-11.0, 0, -0.7] as Vec3,
      rotationY: Math.PI / 2,
    },
    entry: {
      position: [-7.8, 0, -0.7] as Vec3,
      rotationY: Math.PI / 2,
    },
    apmStand: {
      position: [-7.3, 0, -5.35] as Vec3,
      rotationY: Math.PI,
    },
    deskFront: {
      position: [-2.8, 0, -4.65] as Vec3,
      rotationY: Math.PI,
    },
    waitApproach: {
      position: [-6.4, 0, 5.75] as Vec3,
      rotationY: 0,
    },
    waitSeat: {
      position: [-6.4, 0, 4.86] as Vec3, // sits cleanly on middle seat of front waiting bench
      rotationY: 0,
    },
    nurseSeat: {
      position: [3.2, 0, -4.78] as Vec3, // sits cleanly on patient consultation chair facing Nurse
      rotationY: Math.PI,
    },
    doctorSeat: {
      position: [8.8, 0, -4.78] as Vec3, // sits cleanly on patient consultation chair facing Doctor
      rotationY: Math.PI,
    },
    labFront: {
      position: [6.2, 0, 4.75] as Vec3, // sits cleanly on Lab check chair facing Lab Officer
      rotationY: Math.PI,
    },
    radFront: {
      position: [10.0, 0, 5.35] as Vec3, // stands at foot of Radiology table before lying/scanning
      rotationY: Math.PI,
    },
    cashierFront: {
      position: [-1.55, 0, 5.3] as Vec3,
      rotationY: Math.PI,
    },
    pharmacyFront: {
      position: [1.85, 0, 5.3] as Vec3,
      rotationY: Math.PI,
    },
    exit: {
      position: [-10.75, 0, 6.6] as Vec3,
      rotationY: -Math.PI / 2,
    },
  } satisfies Record<string, AnchorPoint>,
  paths: {
    outdoorToLobby: [
      [-11.0, 0, -0.7],
      [-9.4, 0, -0.7],
      [-7.8, 0, -0.7],
    ] as Vec3[],
    outdoorToApm: [
      [-11.0, 0, -0.7],
      [-9.4, 0, -0.7],
      [-7.3, 0, -0.7],
      [-7.3, 0, -5.35],
    ] as Vec3[],
    outdoorToDesk: [
      [-11.0, 0, -0.7],
      [-9.4, 0, -0.7],
      [-3.7, 0, -0.7],
      [-2.8, 0, -2.5],
      [-2.8, 0, -4.65],
    ] as Vec3[],
    entryToApm: [
      [-7.8, 0, -0.7],
      [-7.3, 0, -2.4],
      [-7.3, 0, -5.35],
    ] as Vec3[],
    apmToWait: [
      [-7.3, 0, -5.35],
      [-7.3, 0, -0.7],
      [-3.7, 0, -0.7],
      [-3.7, 0, 6.6],
      [-6.4, 0, 6.6],
      [-6.4, 0, 5.75],
    ] as Vec3[],
    p1RouteToWaiting: [
      [-11.0, 0, -0.7],
      [-9.4, 0, -0.7],
      [-7.3, 0, -0.7],
      [-7.3, 0, -5.1],
      [-5.5, 0, -1.6],
      [-3.7, 0, -0.7],
      [-3.7, 0, 6.6],
      [-6.4, 0, 6.6],
      [-6.4, 0, 5.75],
    ] as Vec3[],
    waitToDesk: [
      [-6.4, 0, 5.75],
      [-6.4, 0, 6.6],
      [-3.7, 0, 6.6],
      [-3.7, 0, -0.7],
      [-2.8, 0, -2.5],
      [-2.8, 0, -4.65],
    ] as Vec3[],
    entryToDesk: [
      [-7.8, 0, -0.7],
      [-3.7, 0, -0.7],
      [-2.8, 0, -2.5],
      [-2.8, 0, -4.65],
    ] as Vec3[],
    apmToDesk: [
      [-7.3, 0, -5.35],
      [-7.3, 0, -1.9],
      [-3.7, 0, -1.9],
      [-2.8, 0, -3.2],
      [-2.8, 0, -4.65],
    ] as Vec3[],
    deskToWait: [
      [-2.8, 0, -4.65],
      [-3.7, 0, -1.8],
      [-3.7, 0, 6.6],
      [-6.4, 0, 6.6],
      [-6.4, 0, 5.75],
    ] as Vec3[],
  },
  cameras: {
    // Framed slightly right-shifted on desktop so left editorial story overlay breathes cleanly!
    overview: {
      position: [23.5, 21.0, 24.5],
      target: [-1.8, 0.75, 0.1],
      zoom: 0.48,
    },
    outdoor: {
      position: [6.0, 10.0, 12.2],
      target: [-10.0, 1.0, -0.7],
      zoom: 1.18,
    },
    follow: {
      position: [13.5, 13.0, 15.0],
      target: [-6.8, 0.9, -1.2],
      zoom: 0.88,
    },
    apm: {
      position: [4.2, 8.2, 6.4],
      target: [-7.8, 1.15, -5.7],
      zoom: 1.38,
    },
    desk: {
      position: [6.5, 8.8, 7.6],
      target: [-3.3, 1.1, -5.4],
      zoom: 1.35,
    },
    waiting: {
      position: [6.0, 9.5, 14.5],
      target: [-6.8, 0.92, 4.1],
      zoom: 1.24,
    },
    assessment: {
      position: [12.0, 9.4, 6.0],
      target: [2.5, 1.0, -5.4],
      zoom: 1.34,
    },
    poli: {
      position: [17.5, 9.4, 6.0],
      target: [8.0, 1.0, -5.4],
      zoom: 1.34,
    },
    room: {
      position: [17.0, 11.4, 9.5],
      target: [5.5, 0.95, -5.2],
      zoom: 0.95,
    },
    lab: {
      position: [14.5, 8.8, 13.2],
      target: [5.6, 1.0, 3.8],
      zoom: 1.38,
    },
    radiology: {
      position: [18.2, 9.2, 13.4],
      target: [9.4, 1.0, 3.7],
      zoom: 1.36,
    },
    diagnostics: {
      position: [18.0, 11.0, 15.0],
      target: [7.6, 0.95, 3.8],
      zoom: 0.98,
    },
    cashier: {
      position: [6.8, 8.8, 13.5],
      target: [-2.1, 1.0, 4.3],
      zoom: 1.36,
    },
    pharmacy: {
      position: [10.4, 8.8, 13.5],
      target: [1.2, 1.0, 4.3],
      zoom: 1.36,
    },
    exit: {
      position: [23.5, 21.0, 24.5],
      target: [-1.8, 0.75, 0.4],
      zoom: 0.5,
    },
  } satisfies Record<CameraPresetKey, CameraPreset>,
}

export type AnchorKey = keyof typeof LAYOUT.anchors

const UPPER_CORRIDOR_Z = -0.7
const LOWER_CORRIDOR_Z = 6.6
const AISLE_LEFT_X = -3.7
const AISLE_RIGHT_X = 3.9

const UPPER_ANCHORS = new Set<AnchorKey>([
  'outdoorEntry',
  'entry',
  'apmStand',
  'deskFront',
  'nurseSeat',
  'doctorSeat',
])

/**
 * Deterministic obstacle-free corridor router between any two hospital anchors.
 * Routes strictly through wide open doorways (Z = -2.4), upper corridor (Z = -0.7),
 * lower corridor (Z = +6.6), and wide vertical aisles (X = -3.7 / +3.9).
 */
export function buildCorridorPath(fromKey: AnchorKey, toKey: AnchorKey): Vec3[] {
  const fromPos = LAYOUT.anchors[fromKey].position
  const toPos = LAYOUT.anchors[toKey].position
  if (fromKey === toKey) return [fromPos]

  const pts: Vec3[] = []
  const push = (p: Vec3) => {
    const prev = pts[pts.length - 1]
    if (!prev || Math.hypot(prev[0] - p[0], prev[2] - p[2]) > 0.08) {
      pts.push(p)
    }
  }

  const startKey: AnchorKey = fromKey === 'waitSeat' ? 'waitApproach' : fromKey
  const startPos = LAYOUT.anchors[startKey].position
  push(startPos)

  if (startKey === 'outdoorEntry') {
    push([-9.4, 0, UPPER_CORRIDOR_Z])
    push([-7.8, 0, UPPER_CORRIDOR_Z])
  }

  const fromUpper = UPPER_ANCHORS.has(startKey)
  const toUpper = UPPER_ANCHORS.has(toKey)

  if (startKey === 'nurseSeat' || startKey === 'doctorSeat') {
    push([startPos[0], 0, -2.5])
  }
  if (startKey === 'labFront') {
    push([startPos[0], 0, 5.75])
  }

  const fromLaneZ = fromUpper ? UPPER_CORRIDOR_Z : LOWER_CORRIDOR_Z
  const toLaneZ = toUpper ? UPPER_CORRIDOR_Z : LOWER_CORRIDOR_Z

  if (startKey !== 'outdoorEntry') {
    push([startPos[0], 0, fromLaneZ])
  }

  if (fromUpper !== toUpper) {
    const refX = startKey === 'outdoorEntry' ? -7.8 : startPos[0]
    const distLeft = Math.abs(refX - AISLE_LEFT_X) + Math.abs(toPos[0] - AISLE_LEFT_X)
    const distRight = Math.abs(refX - AISLE_RIGHT_X) + Math.abs(toPos[0] - AISLE_RIGHT_X)
    const aisleX = distRight < distLeft ? AISLE_RIGHT_X : AISLE_LEFT_X

    push([aisleX, 0, fromLaneZ])
    push([aisleX, 0, toLaneZ])
  }

  if (toKey === 'exit') {
    push([-7.8, 0, LOWER_CORRIDOR_Z])
    push([-9.4, 0, LOWER_CORRIDOR_Z])
    push(toPos)
    return pts
  }

  push([toPos[0], 0, toLaneZ])

  if (toKey === 'nurseSeat' || toKey === 'doctorSeat') {
    push([toPos[0], 0, -2.5])
  }

  if (toKey === 'waitSeat') {
    push(LAYOUT.anchors.waitApproach.position)
  } else {
    push(toPos)
  }

  return pts
}
