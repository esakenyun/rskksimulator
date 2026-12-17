import * as THREE from 'three'

export const PALETTE = {
  primary: 0x0c5278,
  secondary: 0x0891b2,
  accent: 0x14b8a6,
  background: 0xe8f2f7,
  surface: 0xffffff,
  wall: 0xf7fafc,
  wallTrim: 0xdbe9f1,
  plinth: 0xcbdbe6,
  floorBase: 0xf2f7fa,
  floorZone: 0xdcf0f6,
  woodWarm: 0xd8c3a5,
  metalSoft: 0xcbd5e1,
  metalDark: 0x475569,
  glass: 0xbbe5f2,
  foliage: 0x2a9d8f,
  foliageDark: 0x1f7a6f,
  terracotta: 0xe2e8f0,
  skin: 0xf2c9ac,
  hair: 0x263242,
  patientJacket: 0x0891b2,
  patientShirt: 0xf8fafc,
  patientPants: 0x1e3a5f,
  shoe: 0x334155,
} as const

export interface SharedMaterials {
  wall: THREE.MeshStandardMaterial
  wallTrim: THREE.MeshStandardMaterial
  primary: THREE.MeshStandardMaterial
  secondary: THREE.MeshStandardMaterial
  accent: THREE.MeshStandardMaterial
  plinth: THREE.MeshStandardMaterial
  floor: THREE.MeshStandardMaterial
  zoneMat: THREE.MeshStandardMaterial
  welcomeMat: THREE.MeshStandardMaterial
  whiteMatte: THREE.MeshStandardMaterial
  metalSoft: THREE.MeshStandardMaterial
  metalDark: THREE.MeshStandardMaterial
  glass: THREE.MeshPhysicalMaterial
  woodWarm: THREE.MeshStandardMaterial
  cushion: THREE.MeshStandardMaterial
  foliage: THREE.MeshStandardMaterial
  foliageDark: THREE.MeshStandardMaterial
  highlightRing: THREE.MeshBasicMaterial
  dispose: () => void
}

function createFloorTileTexture(): THREE.CanvasTexture {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#f4f8fb'
  ctx.fillRect(0, 0, size, size)

  // Subtle architectural tile grid
  ctx.strokeStyle = '#e2edf3'
  ctx.lineWidth = 3
  const step = size / 4
  for (let i = 0; i <= 4; i++) {
    const pos = i * step
    ctx.beginPath()
    ctx.moveTo(pos, 0)
    ctx.lineTo(pos, size)
    ctx.stroke()

    ctx.beginPath()
    ctx.moveTo(0, pos)
    ctx.lineTo(size, pos)
    ctx.stroke()
  }

  // Soft speckling for subtle matte terrazzo feel
  ctx.fillStyle = 'rgba(12, 82, 120, 0.03)'
  for (let i = 0; i < 160; i++) {
    const x = ((i * 73) % size)
    const y = ((i * 137) % size)
    ctx.fillRect(x, y, 3, 3)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(5, 4)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export function createSignTexture(
  title: string,
  subtitle: string,
  bgHex = '#0C5278',
  accentHex = '#14B8A6',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 160
  const ctx = canvas.getContext('2d')!

  // Rounded background
  ctx.fillStyle = bgHex
  ctx.beginPath()
  ctx.roundRect(4, 4, 504, 152, 24)
  ctx.fill()

  // Accent bar on left
  ctx.fillStyle = accentHex
  ctx.beginPath()
  ctx.roundRect(22, 26, 12, 108, 6)
  ctx.fill()

  // Title text
  ctx.fillStyle = '#FFFFFF'
  ctx.font = '700 40px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.textBaseline = 'middle'
  ctx.fillText(title, 54, 62)

  // Subtitle text
  ctx.fillStyle = '#CBE7F2'
  ctx.font = '500 24px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText(subtitle, 54, 112)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export function createApmScreenTexture(state: 'ready' | 'done' | 'help'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 512
  const ctx = canvas.getContext('2d')!

  // Soft screen base
  ctx.fillStyle = state === 'help' ? '#FFFBEB' : '#F0F9FC'
  ctx.fillRect(0, 0, 384, 512)

  // Top medical header bar
  ctx.fillStyle = '#0C5278'
  ctx.fillRect(0, 0, 384, 88)

  ctx.fillStyle = '#FFFFFF'
  ctx.font = '700 26px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText('RSKK SIMULATOR', 28, 42)
  ctx.fillStyle = '#7DD3FC'
  ctx.font = '600 16px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText('APM SIMULASI EDUKASI', 28, 68)

  if (state === 'ready') {
    // Welcome card
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.roundRect(24, 114, 336, 130, 18)
    ctx.fill()
    ctx.strokeStyle = '#CBE4EE'
    ctx.lineWidth = 3
    ctx.stroke()

    ctx.fillStyle = '#0C5278'
    ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.fillText('Pendaftaran Mandiri', 46, 160)
    ctx.fillStyle = '#475569'
    ctx.font = '500 17px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.fillText('Sentuh layar untuk memulai', 46, 196)
    ctx.fillText('simulasi kunjungan.', 46, 222)

    // Primary dummy button
    ctx.fillStyle = '#0891B2'
    ctx.beginPath()
    ctx.roundRect(44, 282, 296, 76, 18)
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('MULAI SIMULASI', 192, 329)

    // Secondary dummy pill
    ctx.fillStyle = '#E0F2F7'
    ctx.beginPath()
    ctx.roundRect(44, 378, 296, 56, 14)
    ctx.fill()
    ctx.fillStyle = '#0C5278'
    ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.fillText('Bukan Pendaftaran Asli', 192, 412)
    ctx.textAlign = 'left'
  } else if (state === 'help') {
    // Amber assistance icon circle
    ctx.fillStyle = '#F59E0B'
    ctx.beginPath()
    ctx.arc(192, 182, 50, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#FFFFFF'
    ctx.textAlign = 'center'
    ctx.font = '700 58px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.fillText('!', 192, 202)

    ctx.fillStyle = '#B45309'
    ctx.font = '700 26px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.fillText('PERLU BANTUAN', 192, 274)

    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.roundRect(36, 304, 312, 128, 18)
    ctx.fill()
    ctx.strokeStyle = '#F59E0B'
    ctx.lineWidth = 4
    ctx.stroke()

    ctx.fillStyle = '#0C5278'
    ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.fillText('Silakan ke Loket', 192, 354)
    ctx.fillStyle = '#475569'
    ctx.font = '500 17px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.fillText('Petugas siap membantu', 192, 392)
    ctx.fillText('verifikasi pendaftaran', 192, 416)
    ctx.textAlign = 'left'
  } else {
    // Success checkmark circle
    ctx.fillStyle = '#14B8A6'
    ctx.beginPath()
    ctx.arc(192, 184, 52, 0, Math.PI * 2)
    ctx.fill()

    ctx.strokeStyle = '#FFFFFF'
    ctx.lineWidth = 10
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(166, 184)
    ctx.lineTo(185, 204)
    ctx.lineTo(222, 164)
    ctx.stroke()

    ctx.textAlign = 'center'
    ctx.fillStyle = '#0F766E'
    ctx.font = '700 26px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.fillText('SIMULASI SELESAI', 192, 276)

    // Dummy queue number card
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.roundRect(44, 304, 296, 118, 18)
    ctx.fill()
    ctx.strokeStyle = '#14B8A6'
    ctx.lineWidth = 4
    ctx.stroke()

    ctx.fillStyle = '#64748B'
    ctx.font = '600 17px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.fillText('NOMOR CONTOH', 192, 338)
    ctx.fillStyle = '#0C5278'
    ctx.font = '700 44px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.fillText('SIM-012', 192, 392)

    ctx.fillStyle = '#475569'
    ctx.font = '600 16px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.fillText('Silakan menuju Ruang Tunggu', 192, 464)
    ctx.textAlign = 'left'
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export function createQueueDisplayTexture(called = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = called ? '#064E3B' : '#0B354E'
  ctx.fillRect(0, 0, 512, 256)

  ctx.fillStyle = called ? '#10B981' : '#14B8A6'
  ctx.fillRect(0, 0, 512, 54)

  ctx.fillStyle = '#FFFFFF'
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText(called ? 'PEMANGGILAN — SIMULASI' : 'RUANG TUNGGU — SIMULASI', 24, 35)

  ctx.fillStyle = called ? '#A7F3D0' : '#94A3B8'
  ctx.font = '600 20px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText(called ? 'MENUJU ASESMEN / POLI' : 'ANTREAN CONTOH', 28, 102)

  ctx.fillStyle = called ? '#6EE7B7' : '#38BDF8'
  ctx.font = '700 72px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText('SIM-012', 28, 186)

  ctx.fillStyle = called ? '#059669' : '#164E63'
  ctx.beginPath()
  ctx.roundRect(334, 84, 154, 136, 16)
  ctx.fill()

  ctx.fillStyle = '#FFFFFF'
  ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('STATUS', 411, 122)
  ctx.fillStyle = '#FFFFFF'
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText(called ? 'DIPANGGIL' : 'MENUNGGU', 411, 166)
  ctx.textAlign = 'left'

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export function createSharedMaterials(): SharedMaterials {
  const floorTex = createFloorTileTexture()

  const wall = new THREE.MeshStandardMaterial({
    color: PALETTE.wall,
    roughness: 0.9,
    metalness: 0.02,
  })
  const wallTrim = new THREE.MeshStandardMaterial({
    color: PALETTE.wallTrim,
    roughness: 0.85,
    metalness: 0.05,
  })
  const primary = new THREE.MeshStandardMaterial({
    color: PALETTE.primary,
    roughness: 0.55,
    metalness: 0.08,
  })
  const secondary = new THREE.MeshStandardMaterial({
    color: PALETTE.secondary,
    roughness: 0.5,
    metalness: 0.08,
  })
  const accent = new THREE.MeshStandardMaterial({
    color: PALETTE.accent,
    roughness: 0.45,
    metalness: 0.06,
  })
  const plinth = new THREE.MeshStandardMaterial({
    color: PALETTE.plinth,
    roughness: 0.92,
    metalness: 0.02,
  })
  const floor = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.82,
    metalness: 0.03,
  })
  const zoneMat = new THREE.MeshStandardMaterial({
    color: PALETTE.floorZone,
    roughness: 0.9,
    metalness: 0.0,
  })
  const welcomeMat = new THREE.MeshStandardMaterial({
    color: 0x0c5278,
    roughness: 0.92,
    metalness: 0.0,
  })
  const whiteMatte = new THREE.MeshStandardMaterial({
    color: PALETTE.surface,
    roughness: 0.65,
    metalness: 0.04,
  })
  const metalSoft = new THREE.MeshStandardMaterial({
    color: PALETTE.metalSoft,
    roughness: 0.35,
    metalness: 0.55,
  })
  const metalDark = new THREE.MeshStandardMaterial({
    color: PALETTE.metalDark,
    roughness: 0.45,
    metalness: 0.45,
  })
  const glass = new THREE.MeshPhysicalMaterial({
    color: PALETTE.glass,
    roughness: 0.12,
    metalness: 0.05,
    transmission: 0.55,
    transparent: true,
    opacity: 0.55,
  })
  const woodWarm = new THREE.MeshStandardMaterial({
    color: PALETTE.woodWarm,
    roughness: 0.78,
    metalness: 0.02,
  })
  const cushion = new THREE.MeshStandardMaterial({
    color: 0x0e7490,
    roughness: 0.72,
    metalness: 0.02,
  })
  const foliage = new THREE.MeshStandardMaterial({
    color: PALETTE.foliage,
    roughness: 0.85,
    metalness: 0.0,
  })
  const foliageDark = new THREE.MeshStandardMaterial({
    color: PALETTE.foliageDark,
    roughness: 0.88,
    metalness: 0.0,
  })
  const highlightRing = new THREE.MeshBasicMaterial({
    color: PALETTE.accent,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
  })

  const allMaterials = [
    wall,
    wallTrim,
    primary,
    secondary,
    accent,
    plinth,
    floor,
    zoneMat,
    welcomeMat,
    whiteMatte,
    metalSoft,
    metalDark,
    glass,
    woodWarm,
    cushion,
    foliage,
    foliageDark,
    highlightRing,
  ]

  return {
    wall,
    wallTrim,
    primary,
    secondary,
    accent,
    plinth,
    floor,
    zoneMat,
    welcomeMat,
    whiteMatte,
    metalSoft,
    metalDark,
    glass,
    woodWarm,
    cushion,
    foliage,
    foliageDark,
    highlightRing,
    dispose() {
      floorTex.dispose()
      allMaterials.forEach((m) => m.dispose())
    },
  }
}
