import {
  LAYOUT,
  buildCorridorPath,
  type AnchorKey,
  type AnchorPoint,
  type CameraPresetKey,
  type Vec3,
  type ZoneId,
} from './layout'

export type StepAction =
  | 'idle'
  | 'tap'
  | 'sit'
  | 'stand'
  | 'greet'
  | 'talk'
  | 'handover'
  | 'labCheck'
  | 'radScan'
  | 'wave'

export type HighlightTarget = 'none' | ZoneId

export type InteractiveKind = 'apm' | 'choice'

export type StageKey = 'masuk' | 'daftar' | 'poli' | 'penunjang' | 'farmasi' | 'kasir'

export interface StageItem {
  key: StageKey
  num: string
  label: string
}

export const STAGE_ITEMS: StageItem[] = [
  { key: 'masuk', num: '01', label: 'Pasien' },
  { key: 'daftar', num: '02', label: 'Pendaftaran' },
  { key: 'poli', num: '03', label: 'Poli' },
  { key: 'penunjang', num: '04', label: 'Lab & Radiologi' },
  { key: 'farmasi', num: '05', label: 'Farmasi' },
  { key: 'kasir', num: '06', label: 'Kasir & Pulang' },
]

export type StaffRoleKey =
  | 'registrationOfficer'
  | 'nurse'
  | 'doctor'
  | 'cashier'
  | 'pharmacist'
  | 'labOfficer'
  | 'radiographer'

export type SpeakerId = 'patient' | StaffRoleKey

export interface DialoguePayload {
  speaker: SpeakerId
  speakerLabel: string
  text: string
}

export type DiagnosticType = 'LAB' | 'RADIOLOGY'

export interface Scenario {
  payer: 'BPJS' | 'UMUM'
  patientType: 'NEW' | 'RETURNING'
  visitType?: 'CONTROL' | 'REFERRAL'
  registration: 'APM_OK' | 'APM_HELP' | 'COUNTER'
  incompleteData?: boolean
  diagnostics: DiagnosticType[]
  diagnosticsResult?: 'READY' | 'PENDING'
  disposition?: 'COMPLETED' | 'OUT_OF_SCOPE'
  prescription: boolean
  payment: boolean
  settlementOrder?: 'CASHIER_FIRST' | 'PHARMACY_FIRST'
}

export interface ScenarioPreset {
  id: string
  label: string
  shortLabel: string
  hint: string
  scenario: Scenario
}

export interface Step {
  id: string
  shotCode: string
  stage: StageKey
  zoneLabel: string
  title: string
  accentTitle?: string
  description: string
  startAnchor: AnchorPoint
  endAnchor: AnchorPoint
  path?: Vec3[]
  camera: CameraPresetKey
  action: StepAction
  highlight: HighlightTarget
  staffKey?: StaffRoleKey
  speaker?: SpeakerId
  speakerLabel?: string
  dialogue?: string
  audioFile?: string
  interactive?: InteractiveKind
  apmScreenState?: 'ready' | 'done' | 'help'
  queueCalled?: boolean
  holdMs?: number
}

export const SPEAKER_LABELS: Record<SpeakerId, string> = {
  patient: 'Pasien',
  registrationOfficer: 'Petugas Loket',
  nurse: 'Perawat',
  doctor: 'Dokter',
  labOfficer: 'Petugas Lab',
  radiographer: 'Radiografer',
  cashier: 'Petugas Kasir',
  pharmacist: 'Apoteker Farmasi',
}

export const BPJS_SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'bpjs-control-apm',
    label: 'BPJS Kontrol (APM)',
    shortLabel: 'Kontrol · APM',
    hint: 'Pasien lama kontrol yang memenuhi ketentuan contoh APM.',
    scenario: {
      payer: 'BPJS',
      patientType: 'RETURNING',
      visitType: 'CONTROL',
      registration: 'APM_OK',
      diagnostics: [],
      diagnosticsResult: 'READY',
      disposition: 'COMPLETED',
      prescription: true,
      payment: false,
      settlementOrder: 'CASHIER_FIRST',
    },
  },
  {
    id: 'bpjs-referral-apm',
    label: 'BPJS Rujukan (APM)',
    shortLabel: 'Rujukan · APM',
    hint: 'Pasien rujukan BPJS lengkap dengan pemeriksaan Lab & Farmasi.',
    scenario: {
      payer: 'BPJS',
      patientType: 'RETURNING',
      visitType: 'REFERRAL',
      registration: 'APM_OK',
      diagnostics: ['LAB'],
      diagnosticsResult: 'READY',
      disposition: 'COMPLETED',
      prescription: true,
      payment: false,
      settlementOrder: 'CASHIER_FIRST',
    },
  },
  {
    id: 'bpjs-apm-help',
    label: 'BPJS APM Perlu Bantuan',
    shortLabel: 'APM → Loket',
    hint: 'Kendala di mesin APM sehingga dialihkan ke loket petugas.',
    scenario: {
      payer: 'BPJS',
      patientType: 'RETURNING',
      visitType: 'CONTROL',
      registration: 'APM_HELP',
      diagnostics: [],
      diagnosticsResult: 'READY',
      disposition: 'COMPLETED',
      prescription: true,
      payment: false,
      settlementOrder: 'CASHIER_FIRST',
    },
  },
  {
    id: 'bpjs-counter',
    label: 'BPJS Baru / Loket',
    shortLabel: 'Baru · Loket',
    hint: 'Pasien BPJS baru langsung mendaftar di loket petugas.',
    scenario: {
      payer: 'BPJS',
      patientType: 'NEW',
      registration: 'COUNTER',
      diagnostics: [],
      diagnosticsResult: 'READY',
      disposition: 'COMPLETED',
      prescription: true,
      payment: false,
      settlementOrder: 'CASHIER_FIRST',
    },
  },
]

export const UMUM_SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'umum-new',
    label: 'Umum · Pasien Baru',
    shortLabel: 'Pasien Baru',
    hint: 'Pasien umum baru mendaftar di loket, poli, kasir, dan farmasi.',
    scenario: {
      payer: 'UMUM',
      patientType: 'NEW',
      registration: 'COUNTER',
      diagnostics: [],
      diagnosticsResult: 'READY',
      disposition: 'COMPLETED',
      prescription: true,
      payment: true,
      settlementOrder: 'CASHIER_FIRST',
    },
  },
  {
    id: 'umum-returning',
    label: 'Umum · Pasien Lama',
    shortLabel: 'Pasien Lama',
    hint: 'Pasien umum lama dengan Radiologi, Kasir, dan Farmasi.',
    scenario: {
      payer: 'UMUM',
      patientType: 'RETURNING',
      registration: 'COUNTER',
      diagnostics: ['RADIOLOGY'],
      diagnosticsResult: 'READY',
      disposition: 'COMPLETED',
      prescription: true,
      payment: true,
      settlementOrder: 'CASHIER_FIRST',
    },
  },
  {
    id: 'umum-incomplete',
    label: 'Umum · Berkas Kurang',
    shortLabel: 'Berkas Kurang',
    hint: 'Data belum lengkap — berhenti pada bantuan petugas loket.',
    scenario: {
      payer: 'UMUM',
      patientType: 'NEW',
      registration: 'COUNTER',
      incompleteData: true,
      diagnostics: [],
      diagnosticsResult: 'READY',
      disposition: 'COMPLETED',
      prescription: false,
      payment: true,
      settlementOrder: 'CASHIER_FIRST',
    },
  },
]

export const ALL_SCENARIO_PRESETS: ScenarioPreset[] = [
  ...BPJS_SCENARIO_PRESETS,
  ...UMUM_SCENARIO_PRESETS,
]

function createSharedWaitingStep(params: {
  id: string
  shotCode: string
  startAnchor: AnchorPoint
  path: Vec3[]
  description: string
  dialogue: string
  apmScreenState?: 'ready' | 'done' | 'help'
}): Step {
  return {
    id: params.id,
    shotCode: params.shotCode,
    stage: 'daftar',
    zoneLabel: 'Ruang Tunggu Poli',
    title: 'Duduk Nyaman di',
    accentTitle: 'Ruang Tunggu.',
    description: params.description,
    startAnchor: params.startAnchor,
    endAnchor: LAYOUT.anchors.waitSeat,
    path: params.path,
    camera: 'waiting',
    action: 'sit',
    highlight: 'waiting',
    speaker: 'patient',
    speakerLabel: SPEAKER_LABELS.patient,
    dialogue: params.dialogue,
    audioFile: 'patient-waiting.mp3',
    apmScreenState: params.apmScreenState ?? 'ready',
    queueCalled: false,
    holdMs: 3200,
  }
}

function appendClinicalSteps(
  steps: Step[],
  scenario: Scenario,
  apmScreenState: 'ready' | 'done' | 'help',
): void {
  steps.push({
    id: 'p4-queue-call',
    shotCode: 'P4-01',
    stage: 'poli',
    zoneLabel: 'Pemanggilan Antrean',
    title: 'Nomor Antrean',
    accentTitle: 'Dipanggil.',
    description:
      'Layar ruang tunggu berubah menjadi hijau DIPANGGIL untuk SIM-012. Pasien bersiap menuju ruang pemeriksaan awal.',
    startAnchor: LAYOUT.anchors.waitSeat,
    endAnchor: LAYOUT.anchors.waitSeat,
    camera: 'waiting',
    action: 'stand',
    highlight: 'waiting',
    speaker: 'patient',
    speakerLabel: SPEAKER_LABELS.patient,
    dialogue: 'Nomor SIM-012 dipanggil! Saatnya ke Ruang Asesmen.',
    audioFile: 'queue-call.mp3',
    apmScreenState,
    queueCalled: true,
    holdMs: 2800,
  })

  steps.push({
    id: 'p4-walk-assessment',
    shotCode: 'P4-02',
    stage: 'poli',
    zoneLabel: 'Menuju Asesmen Awal',
    title: 'Menuju Ruang',
    accentTitle: 'Asesmen Awal.',
    description:
      'Pasien berdiri dan mengikuti garis panduan lantai masuk ke Ruang Asesmen Awal.',
    startAnchor: LAYOUT.anchors.waitApproach,
    endAnchor: LAYOUT.anchors.nurseSeat,
    path: buildCorridorPath('waitSeat', 'nurseSeat'),
    camera: 'assessment',
    action: 'sit',
    highlight: 'assessment',
    speaker: 'nurse',
    speakerLabel: SPEAKER_LABELS.nurse,
    dialogue: 'Silakan masuk dan duduk di Ruang Asesmen Awal ya.',
    audioFile: 'nurse-welcome.mp3',
    apmScreenState,
    queueCalled: true,
    holdMs: 2600,
  })

  steps.push({
    id: 'p4-assessment',
    shotCode: 'P4-03',
    stage: 'poli',
    zoneLabel: 'Ruang Asesmen Awal',
    title: 'Pemeriksaan Awal',
    accentTitle: 'oleh Perawat.',
    description:
      'Perawat melakukan pemeriksaan awal rawat jalan sesuai SOP (ilustratif) sebelum mengarahkan pasien ke Poli Dokter.',
    startAnchor: LAYOUT.anchors.nurseSeat,
    endAnchor: LAYOUT.anchors.nurseSeat,
    camera: 'assessment',
    action: 'talk',
    highlight: 'assessment',
    staffKey: 'nurse',
    speaker: 'nurse',
    speakerLabel: SPEAKER_LABELS.nurse,
    dialogue: 'Pemeriksaan awal sudah selesai. Silakan lanjut ke Poli Dokter di sebelah ya.',
    audioFile: 'nurse-assess.mp3',
    apmScreenState,
    queueCalled: true,
    holdMs: 3200,
  })

  steps.push({
    id: 'p4-doctor-consult',
    shotCode: 'P4-04',
    stage: 'poli',
    zoneLabel: 'Poli Dokter',
    title: 'Konsultasi dengan',
    accentTitle: 'Dokter Poli.',
    description:
      'Pasien masuk ke ruang Poli Dokter dan duduk di kursi konsultasi (ilustratif — bukan diagnosis atau panduan klinis).',
    startAnchor: LAYOUT.anchors.nurseSeat,
    endAnchor: LAYOUT.anchors.doctorSeat,
    path: buildCorridorPath('nurseSeat', 'doctorSeat'),
    camera: 'poli',
    action: 'talk',
    highlight: 'poli',
    staffKey: 'doctor',
    speaker: 'doctor',
    speakerLabel: SPEAKER_LABELS.doctor,
    dialogue: 'Selamat datang di Poli Dokter. Saya jelaskan rencana pemeriksaan selanjutnya ya.',
    audioFile: 'doctor-consult.mp3',
    apmScreenState,
    queueCalled: true,
    holdMs: 3400,
  })

  steps.push({
    id: 'p4-clinical-choice',
    shotCode: 'P4-05',
    stage: 'poli',
    zoneLabel: 'Skenario Lanjutan Poli',
    title: 'Atur Skenario',
    accentTitle: 'Penunjang & Layanan.',
    description:
      'Pilih atau ubah kombinasi Lab, Radiologi, Kasir, dan Farmasi untuk melihat alur layanan lanjutannya (pilihan edukasi, bukan keputusan klinis).',
    startAnchor: LAYOUT.anchors.doctorSeat,
    endAnchor: LAYOUT.anchors.doctorSeat,
    camera: 'poli',
    action: 'idle',
    highlight: 'poli',
    staffKey: 'doctor',
    speaker: 'doctor',
    speakerLabel: SPEAKER_LABELS.doctor,
    dialogue: 'Silakan pilih skenario penunjang dan penyelesaian layanan yang ingin dilihat.',
    audioFile: 'doctor-choice.mp3',
    interactive: 'choice',
    apmScreenState,
    queueCalled: true,
    holdMs: 3000,
  })

  const uniqueDiagnostics = Array.from(new Set(scenario.diagnostics))
  let currentAnchor: AnchorKey = 'doctorSeat'

  for (const diag of uniqueDiagnostics) {
    if (diag === 'LAB') {
      steps.push({
        id: 'p4-lab',
        shotCode: 'P4-06L',
        stage: 'penunjang',
        zoneLabel: 'Unit Laboratorium',
        title: 'Pemeriksaan Sampel di',
        accentTitle: 'Laboratorium.',
        description:
          'Pasien duduk di kursi pemeriksaan Laboratorium dan meletakkan lengan di bantalan saat petugas memeriksa sampel (ilustratif).',
        startAnchor: LAYOUT.anchors[currentAnchor],
        endAnchor: LAYOUT.anchors.labFront,
        path: buildCorridorPath(currentAnchor, 'labFront'),
        camera: 'lab',
        action: 'labCheck',
        highlight: 'lab',
        staffKey: 'labOfficer',
        speaker: 'labOfficer',
        speakerLabel: SPEAKER_LABELS.labOfficer,
        dialogue: 'Selamat datang di Laboratorium. Proses pemeriksaan sampel simulasi siap dilakukan.',
        audioFile: 'lab-greet.mp3',
        apmScreenState,
        queueCalled: true,
        holdMs: 3600,
      })
      currentAnchor = 'labFront'
    } else if (diag === 'RADIOLOGY') {
      steps.push({
        id: 'p4-radiology',
        shotCode: 'P4-06R',
        stage: 'penunjang',
        zoneLabel: 'Unit Radiologi',
        title: 'Pemindaian di',
        accentTitle: 'Unit Radiologi.',
        description:
          'Pasien berbaring di meja pemindai Radiologi dan meluncur masuk ke cincin scanner dengan cahaya indikator aktif (ilustratif).',
        startAnchor: LAYOUT.anchors[currentAnchor],
        endAnchor: LAYOUT.anchors.radFront,
        path: buildCorridorPath(currentAnchor, 'radFront'),
        camera: 'radiology',
        action: 'radScan',
        highlight: 'radiology',
        staffKey: 'radiographer',
        speaker: 'radiographer',
        speakerLabel: SPEAKER_LABELS.radiographer,
        dialogue: 'Selamat datang di Unit Radiologi. Mohon tetap tenang selama proses pemindaian.',
        audioFile: 'radiology-greet.mp3',
        apmScreenState,
        queueCalled: true,
        holdMs: 4200,
      })
      currentAnchor = 'radFront'
    }
  }

  if (uniqueDiagnostics.length > 0) {
    if (scenario.diagnosticsResult === 'PENDING') {
      const isRad = currentAnchor === 'radFront'
      steps.push({
        id: 'p4-followup-pending',
        shotCode: 'P4-07',
        stage: 'penunjang',
        zoneLabel: 'Informasi Tindak Lanjut',
        title: 'Hasil Menyusul &',
        accentTitle: 'Jadwal Tindak Lanjut.',
        description:
          'Jika hasil penunjang belum tersedia hari ini, petugas menyampaikan jadwal tindak lanjut tanpa menampilkan hasil klinis palsu.',
        startAnchor: LAYOUT.anchors[currentAnchor],
        endAnchor: LAYOUT.anchors[currentAnchor],
        camera: isRad ? 'radiology' : 'lab',
        action: 'greet',
        highlight: isRad ? 'radiology' : 'lab',
        staffKey: isRad ? 'radiographer' : 'labOfficer',
        speaker: isRad ? 'radiographer' : 'labOfficer',
        speakerLabel: isRad ? SPEAKER_LABELS.radiographer : SPEAKER_LABELS.labOfficer,
        dialogue: 'Hasil penunjang akan menyusul. Silakan ikuti jadwal tindak lanjut dari petugas.',
        audioFile: 'diagnostic-pending.mp3',
        apmScreenState,
        queueCalled: true,
        holdMs: 3600,
      })
      return
    }

    steps.push({
      id: 'p4-evaluate-doctor',
      shotCode: 'P4-07',
      stage: 'penunjang',
      zoneLabel: 'Evaluasi Poli Dokter',
      title: 'Evaluasi Hasil di',
      accentTitle: 'Poli Dokter.',
      description:
        'Pasien kembali ke Poli Dokter untuk arahan tindak lanjut sesuai prosedur (ilustratif, tanpa hasil klinis palsu).',
      startAnchor: LAYOUT.anchors[currentAnchor],
      endAnchor: LAYOUT.anchors.doctorSeat,
      path: buildCorridorPath(currentAnchor, 'doctorSeat'),
      camera: 'poli',
      action: 'talk',
      highlight: 'poli',
      staffKey: 'doctor',
      speaker: 'doctor',
      speakerLabel: SPEAKER_LABELS.doctor,
      dialogue: 'Evaluasi hasil penunjang sudah selesai. Silakan lanjut ke penyelesaian layanan.',
      audioFile: 'doctor-eval.mp3',
      apmScreenState,
      queueCalled: true,
      holdMs: 3200,
    })
    currentAnchor = 'doctorSeat'
  }

  if (scenario.disposition === 'OUT_OF_SCOPE') {
    steps.push({
      id: 'p4-out-of-scope',
      shotCode: 'P4-07',
      stage: 'poli',
      zoneLabel: 'Layanan Lanjutan',
      title: 'Arahan Layanan',
      accentTitle: 'Lanjutan / Rujukan.',
      description:
        'Apabila dokter menilai perlu rawat inap atau rujukan lanjutan, petugas akan memandu prosedur khusus di luar simulasi rawat jalan ini.',
      startAnchor: LAYOUT.anchors[currentAnchor],
      endAnchor: LAYOUT.anchors[currentAnchor],
      camera: 'poli',
      action: 'talk',
      highlight: 'poli',
      staffKey: 'doctor',
      speaker: 'doctor',
      speakerLabel: SPEAKER_LABELS.doctor,
      dialogue: 'Untuk kebutuhan rawat inap atau rujukan lanjutan, petugas kami siap memandu.',
      audioFile: 'doctor-out-of-scope.mp3',
      apmScreenState,
      queueCalled: true,
      holdMs: 3600,
    })
    return
  }

  const settlementOrder: Array<'CASHIER' | 'PHARMACY'> =
    scenario.settlementOrder === 'PHARMACY_FIRST'
      ? ['PHARMACY', 'CASHIER']
      : ['CASHIER', 'PHARMACY']

  for (const stage of settlementOrder) {
    if (stage === 'CASHIER' && scenario.payment) {
      steps.push({
        id: 'p4-cashier',
        shotCode: 'P4-08',
        stage: 'kasir',
        zoneLabel: 'Kasir Rawat Jalan',
        title: 'Pemanggilan &',
        accentTitle: 'Administrasi Kasir.',
        description:
          'Petugas kasir memanggil nomor SIM-012 untuk penyelesaian administrasi (simulasi edukasi — tanpa tarif atau transaksi nyata).',
        startAnchor: LAYOUT.anchors[currentAnchor],
        endAnchor: LAYOUT.anchors.cashierFront,
        path: buildCorridorPath(currentAnchor, 'cashierFront'),
        camera: 'cashier',
        action: 'handover',
        highlight: 'cashier',
        staffKey: 'cashier',
        speaker: 'cashier',
        speakerLabel: SPEAKER_LABELS.cashier,
        dialogue: 'Nomor SIM-012 silakan ke Kasir. Administrasi simulasi selesai, terima kasih!',
        audioFile: 'cashier-call.mp3',
        apmScreenState,
        queueCalled: true,
        holdMs: 3800,
      })
      currentAnchor = 'cashierFront'
    } else if (stage === 'PHARMACY' && scenario.prescription) {
      steps.push({
        id: 'p4-pharmacy',
        shotCode: 'P4-09',
        stage: 'farmasi',
        zoneLabel: 'Instalasi Farmasi',
        title: 'Pengambilan Obat di',
        accentTitle: 'Instalasi Farmasi.',
        description:
          'Apoteker memanggil nomor SIM-012 dan menyerahkan kantong obat dummy beserta penjelasan aturan pakai.',
        startAnchor: LAYOUT.anchors[currentAnchor],
        endAnchor: LAYOUT.anchors.pharmacyFront,
        path: buildCorridorPath(currentAnchor, 'pharmacyFront'),
        camera: 'pharmacy',
        action: 'handover',
        highlight: 'pharmacy',
        staffKey: 'pharmacist',
        speaker: 'pharmacist',
        speakerLabel: SPEAKER_LABELS.pharmacist,
        dialogue: 'Nomor SIM-012 silakan ke Farmasi. Ini obat contohnya, semoga lekas sembuh!',
        audioFile: 'pharmacy-call.mp3',
        apmScreenState,
        queueCalled: true,
        holdMs: 3800,
      })
      currentAnchor = 'pharmacyFront'
    }
  }

  steps.push({
    id: 'p4-exit',
    shotCode: 'P4-10',
    stage: 'kasir',
    zoneLabel: 'Pintu Keluar · Selesai',
    title: 'Kunjungan Selesai,',
    accentTitle: 'Semoga Lekas Sembuh.',
    description:
      'Seluruh rangkaian simulasi rawat jalan selesai. Pasien melangkah keluar melewati pintu kaca otomatis.',
    startAnchor: LAYOUT.anchors[currentAnchor],
    endAnchor: LAYOUT.anchors.exit,
    path: buildCorridorPath(currentAnchor, 'exit'),
    camera: 'exit',
    action: 'wave',
    highlight: 'exit',
    speaker: 'patient',
    speakerLabel: SPEAKER_LABELS.patient,
    dialogue: 'Terima kasih banyak! Simulasi kunjungan rawat jalan selesai.',
    audioFile: 'patient-exit.mp3',
    apmScreenState,
    queueCalled: true,
    holdMs: 4000,
  })
}

export function buildSteps(scenario: Scenario): Step[] {
  if (scenario.payer === 'UMUM') {
    const patientLabel =
      scenario.patientType === 'NEW' ? 'pasien umum baru' : 'pasien umum lama'

    const umumSteps: Step[] = [
      {
        id: 'p3-arrive-umum',
        shotCode: 'P3-01',
        stage: 'masuk',
        zoneLabel: 'Teras Pintu Masuk · Umum',
        title: 'Tiba di Pintu Masuk',
        accentTitle: `Umum ${scenario.patientType === 'NEW' ? 'Baru.' : 'Lama.'}`,
        description: `Pasien (${patientLabel}) tiba di teras luar pintu masuk utama. Jalur umum langsung menuju Loket Pendaftaran tanpa APM BPJS.`,
        startAnchor: LAYOUT.anchors.outdoorEntry,
        endAnchor: LAYOUT.anchors.outdoorEntry,
        camera: 'outdoor',
        action: 'idle',
        highlight: 'entrance',
        speaker: 'patient',
        speakerLabel: SPEAKER_LABELS.patient,
        dialogue: 'Saya tiba di pintu masuk RSUD Kesehatan Kerja. Mari masuk ke loket umum.',
        audioFile: 'patient-arrive.mp3',
        apmScreenState: 'ready',
        queueCalled: false,
        holdMs: 3000,
      },
      {
        id: 'p3-walk-desk',
        shotCode: 'P3-02',
        stage: 'daftar',
        zoneLabel: 'Masuk Lobby → Loket Umum',
        title: 'Masuk Lobby Menuju',
        accentTitle: 'Loket Umum.',
        description:
          'Pintu kaca otomatis terbuka saat pasien melangkah masuk dan mengikuti garis panduan menuju Loket Pendaftaran.',
        startAnchor: LAYOUT.anchors.outdoorEntry,
        endAnchor: LAYOUT.anchors.deskFront,
        path: LAYOUT.paths.outdoorToDesk,
        camera: 'desk',
        action: 'idle',
        highlight: 'desk',
        speaker: 'registrationOfficer',
        speakerLabel: SPEAKER_LABELS.registrationOfficer,
        dialogue: 'Selamat pagi, silakan merapat ke Loket Pendaftaran untuk verifikasi data.',
        audioFile: 'loket-greet.mp3',
        apmScreenState: 'ready',
        queueCalled: false,
        holdMs: 3200,
      },
      {
        id: 'p3-desk-register',
        shotCode: 'P3-03',
        stage: 'daftar',
        zoneLabel: 'Loket Pendaftaran Umum',
        title: scenario.incompleteData ? 'Bantuan Petugas:' : 'Verifikasi Data di',
        accentTitle: scenario.incompleteData ? 'Berkas Kurang.' : 'Loket Pendaftaran.',
        description: scenario.incompleteData
          ? 'Data identitas contoh belum lengkap. Alur berhenti di loket untuk dibantu petugas sebelum masuk antrean poli.'
          : `Pasien menyerahkan data contoh (${patientLabel}). Petugas memverifikasi di komputer dan memilihkan Poli Umum (contoh).`,
        startAnchor: LAYOUT.anchors.deskFront,
        endAnchor: LAYOUT.anchors.deskFront,
        camera: 'desk',
        action: 'handover',
        highlight: 'desk',
        staffKey: 'registrationOfficer',
        speaker: 'registrationOfficer',
        speakerLabel: SPEAKER_LABELS.registrationOfficer,
        dialogue: scenario.incompleteData
          ? 'Mohon maaf, berkas persyaratan belum lengkap. Mari saya bantu arahkan dulu ya.'
          : 'Verifikasi pendaftaran simulasi sudah selesai. Silakan menuju Ruang Tunggu Poli.',
        audioFile: scenario.incompleteData ? 'loket-incomplete.mp3' : 'loket-done.mp3',
        apmScreenState: 'ready',
        queueCalled: false,
        holdMs: 3400,
      },
    ]

    if (!scenario.incompleteData) {
      umumSteps.push(
        createSharedWaitingStep({
          id: 'p3-shared-waiting',
          shotCode: 'P3-04',
          startAnchor: LAYOUT.anchors.deskFront,
          path: LAYOUT.paths.deskToWait,
          description:
            'Registrasi umum selesai. Pasien menuju kursi ruang tunggu bersama untuk menunggu pemanggilan ke Poli Umum (contoh).',
          dialogue: 'Saya duduk di ruang tunggu sambil menunggu panggilan Poli Umum.',
        }),
      )
      appendClinicalSteps(umumSteps, scenario, 'ready')
    }

    return umumSteps
  }

  const visitText =
    scenario.visitType === 'REFERRAL'
      ? 'kunjungan rujukan (contoh)'
      : scenario.visitType === 'CONTROL'
        ? 'kunjungan kontrol (contoh)'
        : 'pasien BPJS baru (contoh)'

  const steps: Step[] = [
    {
      id: 'p2-arrive',
      shotCode: 'P2-01',
      stage: 'masuk',
      zoneLabel: 'Teras Pintu Masuk · BPJS',
      title: 'Tiba di Depan',
      accentTitle: 'Pintu Masuk Utama.',
      description: `Pasien BPJS (${visitText}) tiba di luar pintu masuk utama. Pintu kaca otomatis siap menyambut menuju area pendaftaran.`,
      startAnchor: LAYOUT.anchors.outdoorEntry,
      endAnchor: LAYOUT.anchors.outdoorEntry,
      camera: 'outdoor',
      action: 'idle',
      highlight: 'entrance',
      speaker: 'patient',
      speakerLabel: SPEAKER_LABELS.patient,
      dialogue: 'Saya tiba di pintu masuk RSUD Kesehatan Kerja. Mari masuk ke lobby utama.',
      audioFile: 'patient-arrive.mp3',
      apmScreenState: 'ready',
      queueCalled: false,
      holdMs: 3000,
    },
  ]

  if (scenario.registration === 'COUNTER') {
    steps.push(
      {
        id: 'p2-counter-direct',
        shotCode: 'P2-06',
        stage: 'daftar',
        zoneLabel: 'Loket Pendaftaran BPJS',
        title: 'Masuk Lobby &',
        accentTitle: 'Verifikasi Loket.',
        description:
          'Pintu kaca terbuka saat pasien masuk lobby lalu langsung menuju Loket Pendaftaran untuk verifikasi pasien BPJS baru.',
        startAnchor: LAYOUT.anchors.outdoorEntry,
        endAnchor: LAYOUT.anchors.deskFront,
        path: LAYOUT.paths.outdoorToDesk,
        camera: 'desk',
        action: 'handover',
        highlight: 'desk',
        staffKey: 'registrationOfficer',
        speaker: 'registrationOfficer',
        speakerLabel: SPEAKER_LABELS.registrationOfficer,
        dialogue: 'Verifikasi pendaftaran simulasi sudah selesai. Silakan menuju Ruang Tunggu Poli.',
        audioFile: 'loket-done.mp3',
        apmScreenState: 'ready',
        queueCalled: false,
        holdMs: 3400,
      },
      createSharedWaitingStep({
        id: 'p2-waiting-from-desk',
        shotCode: 'P2-07',
        startAnchor: LAYOUT.anchors.deskFront,
        path: LAYOUT.paths.deskToWait,
        description:
          'Setelah verifikasi di loket selesai, pasien berjalan menuju kursi ruang tunggu bersama dan duduk menunggu pemanggilan.',
        dialogue: 'Saya duduk di ruang tunggu sambil menunggu panggilan antrean.',
      }),
    )
    appendClinicalSteps(steps, scenario, 'ready')
    return steps
  }

  steps.push(
    {
      id: 'p2-walk-apm',
      shotCode: 'P2-02',
      stage: 'daftar',
      zoneLabel: 'Masuk Lobby → Mesin APM',
      title: 'Masuk Lobby Menuju',
      accentTitle: 'Mesin APM.',
      description:
        'Pintu kaca otomatis bergeser terbuka. Pasien masuk lobby mengikuti garis panduan menuju Anjungan Pendaftaran Mandiri (APM).',
      startAnchor: LAYOUT.anchors.outdoorEntry,
      endAnchor: LAYOUT.anchors.apmStand,
      path: LAYOUT.paths.outdoorToApm,
      camera: 'follow',
      action: 'idle',
      highlight: 'apm',
      speaker: 'patient',
      speakerLabel: SPEAKER_LABELS.patient,
      dialogue: 'Saya langsung menuju mesin Anjungan Pendaftaran Mandiri.',
      audioFile: 'patient-apm.mp3',
      apmScreenState: 'ready',
      queueCalled: false,
      holdMs: 3000,
    },
    {
      id: 'p2-tap-apm',
      shotCode: 'P2-03',
      stage: 'daftar',
      zoneLabel: 'Mesin APM',
      title: 'Menyentuh Layar',
      accentTitle: 'Pendaftaran Mandiri.',
      description:
        'Pasien berhenti di depan kiosk dan menyentuh layar sentuh untuk membuka antarmuka simulasi pendaftaran mandiri.',
      startAnchor: LAYOUT.anchors.apmStand,
      endAnchor: LAYOUT.anchors.apmStand,
      camera: 'apm',
      action: 'tap',
      highlight: 'apm',
      speaker: 'patient',
      speakerLabel: SPEAKER_LABELS.patient,
      dialogue: 'Saya sentuh layar mesin APM untuk mulai pendaftaran mandiri.',
      audioFile: 'patient-apm-tap.mp3',
      apmScreenState: 'ready',
      queueCalled: false,
      holdMs: 2200,
    },
    {
      id: 'p2-apm-interactive',
      shotCode: 'P2-04',
      stage: 'daftar',
      zoneLabel: 'Simulasi Layar APM',
      title: 'Konfirmasi di',
      accentTitle: 'Layar APM.',
      description:
        'Gunakan jendela APM dummy untuk mencoba konfirmasi pendaftaran mandiri atau simulasi kondisi perlu bantuan petugas.',
      startAnchor: LAYOUT.anchors.apmStand,
      endAnchor: LAYOUT.anchors.apmStand,
      camera: 'apm',
      action: 'idle',
      highlight: 'apm',
      speaker: 'patient',
      speakerLabel: SPEAKER_LABELS.patient,
      dialogue: 'Silakan pilih jenis kunjungan dan konfirmasi simulasi pada layar APM.',
      audioFile: 'patient-apm-modal.mp3',
      interactive: 'apm',
      apmScreenState: 'ready',
      queueCalled: false,
      holdMs: 3000,
    },
  )

  if (scenario.registration === 'APM_OK') {
    steps.push(
      {
        id: 'p2-apm-success',
        shotCode: 'P2-05A',
        stage: 'daftar',
        zoneLabel: 'Bukti Simulasi APM',
        title: 'Registrasi APM',
        accentTitle: 'Berhasil.',
        description:
          'Layar menampilkan konfirmasi dan nomor antrean contoh SIM-012. Pasien siap menuju area ruang tunggu poli.',
        startAnchor: LAYOUT.anchors.apmStand,
        endAnchor: LAYOUT.anchors.apmStand,
        camera: 'apm',
        action: 'greet',
        highlight: 'apm',
        speaker: 'patient',
        speakerLabel: SPEAKER_LABELS.patient,
        dialogue: 'Pendaftaran simulasi selesai. Nomor antrean saya SIM-012.',
        audioFile: 'patient-apm-done.mp3',
        apmScreenState: 'done',
        queueCalled: false,
        holdMs: 3000,
      },
      createSharedWaitingStep({
        id: 'p2-waiting-from-apm',
        shotCode: 'P2-07',
        startAnchor: LAYOUT.anchors.apmStand,
        path: LAYOUT.paths.apmToWait,
        description:
          'Pasien berjalan dari area APM mengikuti garis lantai menuju ruang tunggu bersama dan duduk sambil memantau layar antrean.',
        dialogue: 'Saya duduk di ruang tunggu sambil menunggu panggilan antrean.',
        apmScreenState: 'done',
      }),
    )
    appendClinicalSteps(steps, scenario, 'done')
  } else {
    steps.push(
      {
        id: 'p2-apm-help',
        shotCode: 'P2-05B',
        stage: 'daftar',
        zoneLabel: 'Pengalihan ke Loket',
        title: 'Perlu Bantuan —',
        accentTitle: 'Menuju Loket.',
        description:
          'Mesin APM menampilkan pesan perlu bantuan verifikasi. Pasien diarahkan menuju Loket Pendaftaran, bukan langsung ke poli.',
        startAnchor: LAYOUT.anchors.apmStand,
        endAnchor: LAYOUT.anchors.deskFront,
        path: LAYOUT.paths.apmToDesk,
        camera: 'desk',
        action: 'idle',
        highlight: 'desk',
        speaker: 'registrationOfficer',
        speakerLabel: SPEAKER_LABELS.registrationOfficer,
        dialogue: 'Ada kendala di mesin APM? Silakan ke loket, saya bantu proses pendaftarannya.',
        audioFile: 'loket-help.mp3',
        apmScreenState: 'help',
        queueCalled: false,
        holdMs: 3400,
      },
      {
        id: 'p2-counter-help',
        shotCode: 'P2-06',
        stage: 'daftar',
        zoneLabel: 'Loket Pendaftaran BPJS',
        title: 'Verifikasi Berkas oleh',
        accentTitle: 'Petugas Loket.',
        description:
          'Pasien menyerahkan berkas contoh. Petugas memeriksa data di komputer hingga registrasi simulasi selesai.',
        startAnchor: LAYOUT.anchors.deskFront,
        endAnchor: LAYOUT.anchors.deskFront,
        camera: 'desk',
        action: 'handover',
        highlight: 'desk',
        staffKey: 'registrationOfficer',
        speaker: 'registrationOfficer',
        speakerLabel: SPEAKER_LABELS.registrationOfficer,
        dialogue: 'Verifikasi pendaftaran simulasi sudah selesai. Silakan menuju Ruang Tunggu Poli.',
        audioFile: 'loket-done.mp3',
        apmScreenState: 'help',
        queueCalled: false,
        holdMs: 3400,
      },
      createSharedWaitingStep({
        id: 'p2-waiting-after-help',
        shotCode: 'P2-07',
        startAnchor: LAYOUT.anchors.deskFront,
        path: LAYOUT.paths.deskToWait,
        description:
          'Setelah bantuan di loket selesai dan registrasi dinyatakan beres, pasien berjalan ke ruang tunggu bersama dan duduk.',
        dialogue: 'Saya duduk di ruang tunggu sambil menunggu panggilan antrean.',
        apmScreenState: 'help',
      }),
    )
    appendClinicalSteps(steps, scenario, 'help')
  }

  return steps
}

export function buildPhase0Steps(): Step[] {
  return [
    {
      id: 'p0-entry',
      shotCode: 'P0-01',
      stage: 'masuk',
      zoneLabel: 'Pintu Masuk Lobby',
      title: 'Tiba di Lobby Rawat Jalan',
      description: 'Pasien memasuki area lobby utama.',
      startAnchor: LAYOUT.anchors.entry,
      endAnchor: LAYOUT.anchors.entry,
      camera: 'overview',
      action: 'idle',
      highlight: 'entrance',
      apmScreenState: 'ready',
      holdMs: 2600,
    },
    {
      id: 'p0-walk-apm',
      shotCode: 'P0-02',
      stage: 'daftar',
      zoneLabel: 'Menuju Kiosk APM',
      title: 'Berjalan ke Mesin APM',
      description: 'Pasien mengikuti jalur lantai menuju kiosk pendaftaran mandiri.',
      startAnchor: LAYOUT.anchors.entry,
      endAnchor: LAYOUT.anchors.apmStand,
      path: LAYOUT.paths.entryToApm,
      camera: 'follow',
      action: 'idle',
      highlight: 'apm',
      apmScreenState: 'ready',
      holdMs: 3200,
    },
    {
      id: 'p0-tap-apm',
      shotCode: 'P0-03',
      stage: 'daftar',
      zoneLabel: 'Anjungan Pendaftaran Mandiri',
      title: 'Tap Layar Pendaftaran Mandiri',
      description: 'Pasien menyentuh layar simulasi APM.',
      startAnchor: LAYOUT.anchors.apmStand,
      endAnchor: LAYOUT.anchors.apmStand,
      camera: 'apm',
      action: 'tap',
      highlight: 'apm',
      dialogue: 'Pendaftaran mandiri',
      apmScreenState: 'done',
      holdMs: 3400,
    },
    {
      id: 'p0-wait-seat',
      shotCode: 'P0-04',
      stage: 'daftar',
      zoneLabel: 'Ruang Tunggu Poli',
      title: 'Duduk di Ruang Tunggu',
      description: 'Pasien duduk di kursi ruang tunggu.',
      startAnchor: LAYOUT.anchors.apmStand,
      endAnchor: LAYOUT.anchors.waitSeat,
      path: LAYOUT.paths.apmToWait,
      camera: 'waiting',
      action: 'sit',
      highlight: 'waiting',
      dialogue: 'Menunggu panggilan antrean',
      apmScreenState: 'done',
      holdMs: 3600,
    },
  ]
}

export function buildPhase1Steps(): Step[] {
  return [
    {
      id: 'p1-overview',
      shotCode: 'P1-01',
      stage: 'masuk',
      zoneLabel: 'Overview Miniatur RSKK',
      title: 'Denah Konseptual Rawat Jalan',
      description: 'Satu scene miniatur menampilkan seluruh area utama rawat jalan.',
      startAnchor: LAYOUT.anchors.outdoorEntry,
      endAnchor: LAYOUT.anchors.outdoorEntry,
      camera: 'overview',
      action: 'idle',
      highlight: 'entrance',
      apmScreenState: 'ready',
      holdMs: 2800,
    },
    {
      id: 'p1-route-waiting',
      shotCode: 'P1-02',
      stage: 'daftar',
      zoneLabel: 'Koridor & Ruang Tunggu',
      title: 'Jalur 1: Pintu Masuk → APM → Ruang Tunggu',
      description: 'Pasien melintasi jalur koridor menuju ruang tunggu tanpa memotong dinding.',
      startAnchor: LAYOUT.anchors.outdoorEntry,
      endAnchor: LAYOUT.anchors.waitSeat,
      path: LAYOUT.paths.p1RouteToWaiting,
      camera: 'waiting',
      action: 'sit',
      highlight: 'waiting',
      dialogue: 'Tiba di ruang tunggu',
      apmScreenState: 'ready',
      holdMs: 3400,
    },
    {
      id: 'p1-desk-staff',
      shotCode: 'P1-03',
      stage: 'daftar',
      zoneLabel: 'Loket Pendaftaran',
      title: 'Jalur 2: Petugas Loket & Uji Signage',
      description: 'Pasien berjalan menuju Loket Pendaftaran untuk verifikasi simulasi.',
      startAnchor: LAYOUT.anchors.waitApproach,
      endAnchor: LAYOUT.anchors.deskFront,
      path: LAYOUT.paths.waitToDesk,
      camera: 'desk',
      action: 'greet',
      highlight: 'desk',
      staffKey: 'registrationOfficer',
      speaker: 'registrationOfficer',
      speakerLabel: SPEAKER_LABELS.registrationOfficer,
      dialogue: 'Halo, saya bantu pendaftaran ya.',
      apmScreenState: 'ready',
      holdMs: 3400,
    },
    {
      id: 'p1-orbit-check',
      shotCode: 'P1-04',
      stage: 'kasir',
      zoneLabel: 'Jelajah Kamera 3D',
      title: 'Uji Orbit, Zoom & Reset View',
      description: 'Uji orbit, zoom terbatas, dan tombol Reset View.',
      startAnchor: LAYOUT.anchors.deskFront,
      endAnchor: LAYOUT.anchors.deskFront,
      camera: 'overview',
      action: 'wave',
      highlight: 'none',
      dialogue: 'Siap jelajah semua ruangan!',
      apmScreenState: 'ready',
      holdMs: 3800,
    },
  ]
}
