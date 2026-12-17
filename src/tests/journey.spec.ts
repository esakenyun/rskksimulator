import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { LAYOUT, buildCorridorPath, type AnchorKey } from '@/data/layout'
import {
  ALL_SCENARIO_PRESETS,
  BPJS_SCENARIO_PRESETS,
  UMUM_SCENARIO_PRESETS,
  buildPhase0Steps,
  buildPhase1Steps,
  buildSteps,
} from '@/data/journeys'
import { useJourney } from '@/composables/useJourney'
import { shortestAngleDelta } from '@/composables/useSceneMotion'

describe('RSKK Simulator End-to-End Journey Flows (Phases 0–5)', () => {
  it('preserves Phase 0 regression shots (P0-01 to P0-04) with unique IDs', () => {
    const steps = buildPhase0Steps()
    expect(steps).toHaveLength(4)
    expect(steps.map((s) => s.shotCode)).toEqual(['P0-01', 'P0-02', 'P0-03', 'P0-04'])
    expect(new Set(steps.map((s) => s.id)).size).toBe(steps.length)
  })

  it('preserves Phase 1–5 regression (all 13 anchors incl. outdoorEntry, P1-01..P1-04, wall-free corridors)', () => {
    const requiredAnchors: AnchorKey[] = [
      'outdoorEntry',
      'entry',
      'apmStand',
      'deskFront',
      'waitApproach',
      'waitSeat',
      'nurseSeat',
      'doctorSeat',
      'labFront',
      'radFront',
      'cashierFront',
      'pharmacyFront',
      'exit',
    ]

    for (const key of requiredAnchors) {
      expect(LAYOUT.anchors[key]).toBeDefined()
    }

    // Outdoor start must sit cleanly outside the left exterior sliding-door wall
    expect(LAYOUT.anchors.outdoorEntry.position[0]).toBeLessThan(LAYOUT.floor.exteriorWallX)
    expect(LAYOUT.anchors.entry.position[0]).toBeGreaterThan(LAYOUT.floor.exteriorWallX)

    const p1 = buildPhase1Steps()
    expect(p1.map((s) => s.shotCode)).toEqual(['P1-01', 'P1-02', 'P1-03', 'P1-04'])

    const halfW = LAYOUT.floor.width / 2 - 0.5
    const halfD = LAYOUT.floor.depth / 2 - 0.5
    for (const a of requiredAnchors) {
      for (const b of requiredAnchors) {
        for (const [x, y, z] of buildCorridorPath(a, b)) {
          expect(y).toBe(0)
          expect(x).toBeGreaterThan(-halfW)
          expect(x).toBeLessThan(halfW)
          expect(z).toBeGreaterThan(-halfD)
          expect(z).toBeLessThan(halfD)
        }
      }
    }
  })

  it('runs all four BPJS presets end-to-end through clinical flow to P4-10 exit', () => {
    expect(BPJS_SCENARIO_PRESETS).toHaveLength(4)

    // 1. BPJS Kontrol APM -> ends at P4-10 with Pharmacy, no Cashier by default
    const control = buildSteps(BPJS_SCENARIO_PRESETS[0].scenario)
    expect(control.slice(0, 6).map((s) => s.shotCode)).toEqual([
      'P2-01',
      'P2-02',
      'P2-03',
      'P2-04',
      'P2-05A',
      'P2-07',
    ])
    expect(control.at(-1)?.shotCode).toBe('P4-10')
    expect(control.some((s) => s.shotCode === 'P4-09')).toBe(true)
    expect(control.some((s) => s.shotCode === 'P4-08')).toBe(false)
    expect(new Set(control.map((s) => s.id)).size).toBe(control.length)

    // 2. BPJS APM Help -> routes through Loket (P2-05B, P2-06) before Waiting and Clinical
    const help = buildSteps(BPJS_SCENARIO_PRESETS[2].scenario)
    expect(help.slice(0, 7).map((s) => s.shotCode)).toEqual([
      'P2-01',
      'P2-02',
      'P2-03',
      'P2-04',
      'P2-05B',
      'P2-06',
      'P2-07',
    ])
    expect(help.at(-1)?.shotCode).toBe('P4-10')

    // 3. BPJS Baru / Loket -> never opens APM, still completes full clinical flow
    const counter = buildSteps(BPJS_SCENARIO_PRESETS[3].scenario)
    expect(counter.some((s) => s.interactive === 'apm')).toBe(false)
    expect(counter.slice(0, 3).map((s) => s.shotCode)).toEqual(['P2-01', 'P2-06', 'P2-07'])
    expect(counter.at(-1)?.shotCode).toBe('P4-10')
  })

  it('runs Umum Baru/Lama end-to-end without APM, and stops Umum Berkas Kurang at Loket', () => {
    expect(UMUM_SCENARIO_PRESETS).toHaveLength(3)

    const umumNew = buildSteps(UMUM_SCENARIO_PRESETS[0].scenario)
    expect(umumNew.some((s) => s.interactive === 'apm')).toBe(false)
    expect(umumNew.slice(0, 4).map((s) => s.shotCode)).toEqual(['P3-01', 'P3-02', 'P3-03', 'P3-04'])
    expect(umumNew.some((s) => s.shotCode === 'P4-08')).toBe(true) // Kasir
    expect(umumNew.some((s) => s.shotCode === 'P4-09')).toBe(true) // Farmasi
    expect(umumNew.at(-1)?.shotCode).toBe('P4-10')

    // Shared waiting seat matches BPJS identically
    const bpjsWait = buildSteps(BPJS_SCENARIO_PRESETS[0].scenario).find((s) => s.shotCode === 'P2-07')!
    const umumWait = umumNew.find((s) => s.shotCode === 'P3-04')!
    expect(umumWait.endAnchor).toEqual(bpjsWait.endAnchor)

    // Incomplete data stops at Loket (P3-03) and does NOT enter Waiting or Clinical flow
    const incomplete = buildSteps(UMUM_SCENARIO_PRESETS[2].scenario)
    expect(incomplete.map((s) => s.shotCode)).toEqual(['P3-01', 'P3-02', 'P3-03'])
  })

  it('handles Phase 4 diagnostics (none/lab/rad/both without duplication), pending results, out-of-scope, and settlement order swap', () => {
    const base = { ...UMUM_SCENARIO_PRESETS[0].scenario }

    // Duplicate diagnostics input -> each emitted once, never loops
    const both = buildSteps({
      ...base,
      diagnostics: ['LAB', 'RADIOLOGY', 'LAB'],
      diagnosticsResult: 'READY',
    })
    expect(both.filter((s) => s.shotCode === 'P4-06L')).toHaveLength(1)
    expect(both.filter((s) => s.shotCode === 'P4-06R')).toHaveLength(1)
    expect(both.filter((s) => s.shotCode === 'P4-07')).toHaveLength(1)
    expect(both.at(-1)?.shotCode).toBe('P4-10')

    // Pending diagnostic result -> ends at P4-07 follow-up info (no fake results, no exit)
    const pending = buildSteps({
      ...base,
      diagnostics: ['LAB'],
      diagnosticsResult: 'PENDING',
    })
    expect(pending.at(-1)?.id).toBe('p4-followup-pending')
    expect(pending.some((s) => s.shotCode === 'P4-10')).toBe(false)

    // Out-of-scope disposition -> shows info, does NOT force discharge to P4-10
    const outOfScope = buildSteps({
      ...base,
      diagnostics: [],
      disposition: 'OUT_OF_SCOPE',
    })
    expect(outOfScope.at(-1)?.id).toBe('p4-out-of-scope')
    expect(outOfScope.some((s) => s.shotCode === 'P4-10')).toBe(false)

    // Skip both Cashier & Pharmacy cleanly
    const skipBoth = buildSteps({
      ...base,
      diagnostics: [],
      payment: false,
      prescription: false,
    })
    expect(skipBoth.some((s) => s.shotCode === 'P4-08')).toBe(false)
    expect(skipBoth.some((s) => s.shotCode === 'P4-09')).toBe(false)
    expect(skipBoth.at(-1)?.shotCode).toBe('P4-10')

    // Configurable order swap: Cashier->Pharmacy vs Pharmacy->Cashier
    const cashierFirst = buildSteps({ ...base, payment: true, prescription: true, settlementOrder: 'CASHIER_FIRST' })
    const pharmacyFirst = buildSteps({ ...base, payment: true, prescription: true, settlementOrder: 'PHARMACY_FIRST' })
    const cfIdxCash = cashierFirst.findIndex((s) => s.shotCode === 'P4-08')
    const cfIdxPharm = cashierFirst.findIndex((s) => s.shotCode === 'P4-09')
    const pfIdxCash = pharmacyFirst.findIndex((s) => s.shotCode === 'P4-08')
    const pfIdxPharm = pharmacyFirst.findIndex((s) => s.shotCode === 'P4-09')
    expect(cfIdxCash).toBeLessThan(cfIdxPharm)
    expect(pfIdxPharm).toBeLessThan(pfIdxCash)
  })

  it('rebuilds suffix cleanly on APMOverlay and ClinicalChoiceOverlay and pauses autoplay on both', () => {
    vi.useFakeTimers()
    try {
      const journey = useJourney({ initialReducedMotion: false })

      // 1. APM interactive pause + close/reopen + suffix rebuild
      journey.goTo(2, 'instant') // P2-03
      journey.toggleAutoplay()
      expect(journey.currentStep.value.shotCode).toBe('P2-04')
      expect(journey.isAutoplay.value).toBe(false)
      expect(journey.isApmOverlayOpen.value).toBe(true)

      journey.closeApmOverlay()
      expect(journey.isApmOverlayOpen.value).toBe(false)
      journey.openApmOverlay()
      expect(journey.isApmOverlayOpen.value).toBe(true)
      journey.resolveApmOutcome('APM_OK', 'CONTROL')
      expect(journey.currentStep.value.shotCode).toBe('P2-05A')

      // 2. Clinical choice interactive pause + close/reopen + suffix rebuild
      const choiceIdx = journey.steps.value.findIndex((s) => s.shotCode === 'P4-05')
      expect(choiceIdx).toBeGreaterThan(0)
      journey.goTo(choiceIdx - 1, 'instant')
      journey.toggleAutoplay()
      expect(journey.currentStep.value.shotCode).toBe('P4-05')
      expect(journey.isAutoplay.value).toBe(false)
      expect(journey.isChoiceOverlayOpen.value).toBe(true)

      journey.closeChoiceOverlay()
      expect(journey.isChoiceOverlayOpen.value).toBe(false)
      journey.openChoiceOverlay()
      expect(journey.isChoiceOverlayOpen.value).toBe(true)

      const prefixBefore = journey.steps.value.slice(0, choiceIdx + 1).map((s) => s.id)
      journey.resolveClinicalChoice({
        diagnostics: ['LAB', 'RADIOLOGY'],
        diagnosticsResult: 'READY',
        disposition: 'COMPLETED',
        prescription: true,
        payment: true,
        settlementOrder: 'PHARMACY_FIRST',
      })
      expect(journey.isChoiceOverlayOpen.value).toBe(false)
      expect(journey.steps.value.slice(0, choiceIdx + 1).map((s) => s.id)).toEqual(prefixBefore)
      expect(journey.currentStep.value.shotCode).toBe('P4-06L')
    } finally {
      vi.useRealTimers()
    }
  })

  it('starts outside entrance doors, assigns role-specific speakers for all staff, and supports quick service toggles', () => {
    const journey = useJourney({ initialReducedMotion: false })

    // Step 1 starts outside entrance door (outdoorEntry)
    expect(journey.currentStep.value.startAnchor).toEqual(LAYOUT.anchors.outdoorEntry)
    expect(journey.steps.value[1].path?.[0]).toEqual(LAYOUT.anchors.outdoorEntry.position)

    // Quick toggles add Lab, Radiology, Cashier cleanly
    journey.toggleDiagnostic('LAB')
    journey.toggleDiagnostic('RADIOLOGY')
    journey.togglePayment()
    const speakers = new Set(journey.steps.value.map((s) => s.speaker).filter(Boolean))
    expect(speakers.has('patient')).toBe(true)
    expect(speakers.has('nurse')).toBe(true)
    expect(speakers.has('doctor')).toBe(true)
    expect(speakers.has('labOfficer')).toBe(true)
    expect(speakers.has('radiographer')).toBe(true)
    expect(speakers.has('cashier')).toBe(true)
    expect(speakers.has('pharmacist')).toBe(true)

    // Switch to Umum -> also includes registrationOfficer speaker
    journey.selectPayer('UMUM')
    const umumSpeakers = new Set(journey.steps.value.map((s) => s.speaker).filter(Boolean))
    expect(umumSpeakers.has('registrationOfficer')).toBe(true)

    // Verify real Lab check & Radiology scan actions + MP3 audio mappings + entry flow launcher
    journey.toggleDiagnostic('LAB')
    journey.toggleDiagnostic('RADIOLOGY')
    const labStep = journey.steps.value.find((s) => s.shotCode === 'P4-06L')
    const radStep = journey.steps.value.find((s) => s.shotCode === 'P4-06R')
    const cashierStep = journey.steps.value.find((s) => s.shotCode === 'P4-08')
    const pharmStep = journey.steps.value.find((s) => s.shotCode === 'P4-09')
    expect(labStep?.action).toBe('labCheck')
    expect(labStep?.audioFile).toBe('lab-greet.mp3')
    expect(radStep?.action).toBe('radScan')
    expect(radStep?.audioFile).toBe('radiology-greet.mp3')
    expect(cashierStep?.audioFile).toBe('cashier-call.mp3')
    expect(pharmStep?.audioFile).toBe('pharmacy-call.mp3')

    expect(journey.hasStarted.value).toBe(false)
    journey.startFlow()
    expect(journey.hasStarted.value).toBe(true)
    expect(journey.isAutoplay.value).toBe(true)

    journey.jumpToStage('penunjang')
    expect(journey.currentStep.value.stage).toBe('penunjang')
  })

  it('attaches an existing MP3 audio file and dialogue to 100% of steps across all BPJS & Umum flows', () => {
    const audioDir = resolve(process.cwd(), 'public/audio')
    const extraScenarios = [
      ...ALL_SCENARIO_PRESETS.map((p) => p.scenario),
      {
        ...UMUM_SCENARIO_PRESETS[0].scenario,
        diagnostics: ['LAB', 'RADIOLOGY'] as ('LAB' | 'RADIOLOGY')[],
        diagnosticsResult: 'PENDING' as const,
      },
      {
        ...BPJS_SCENARIO_PRESETS[0].scenario,
        disposition: 'OUT_OF_SCOPE' as const,
      },
    ]

    for (const sc of extraScenarios) {
      for (const step of buildSteps(sc)) {
        expect(step.dialogue, `Step ${step.id} missing dialogue`).toBeTruthy()
        expect(step.audioFile, `Step ${step.id} missing audioFile`).toBeTruthy()
        expect(
          existsSync(resolve(audioDir, step.audioFile!)),
          `Missing MP3 file: public/audio/${step.audioFile}`,
        ).toBe(true)
      }
    }
  })

  it('computes shortest angular delta cleanly across -PI/PI wrap', () => {
    expect(shortestAngleDelta(0, Math.PI / 2)).toBeCloseTo(Math.PI / 2, 5)
    expect(shortestAngleDelta(Math.PI * 0.9, -Math.PI * 0.9)).toBeCloseTo(Math.PI * 0.2, 5)
    expect(shortestAngleDelta(-Math.PI * 0.9, Math.PI * 0.9)).toBeCloseTo(-Math.PI * 0.2, 5)
  })
})
