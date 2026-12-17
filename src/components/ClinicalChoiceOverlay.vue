<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ArrowRight, FlaskConical, Pill, Receipt, Stethoscope, X } from 'lucide-vue-next'
import type { DiagnosticType, Scenario } from '@/data/journeys'
import type { ClinicalChoicePatch } from '@/composables/useJourney'
import Button from './ui/Button.vue'

const props = defineProps<{
  open: boolean
  scenario: Scenario
}>()

const emit = defineEmits<{
  close: []
  resolve: [patch: ClinicalChoicePatch]
}>()

type DiagPreset = 'NONE' | 'LAB' | 'RADIOLOGY' | 'BOTH'

const diagPreset = ref<DiagPreset>('NONE')
const diagnosticsResult = ref<'READY' | 'PENDING'>('READY')
const disposition = ref<'COMPLETED' | 'OUT_OF_SCOPE'>('COMPLETED')
const prescription = ref(true)
const payment = ref(false)
const settlementOrder = ref<'CASHIER_FIRST' | 'PHARMACY_FIRST'>('CASHIER_FIRST')

const syncFromScenario = () => {
  const d = props.scenario.diagnostics
  if (d.includes('LAB') && d.includes('RADIOLOGY')) diagPreset.value = 'BOTH'
  else if (d.includes('LAB')) diagPreset.value = 'LAB'
  else if (d.includes('RADIOLOGY')) diagPreset.value = 'RADIOLOGY'
  else diagPreset.value = 'NONE'

  diagnosticsResult.value = props.scenario.diagnosticsResult ?? 'READY'
  disposition.value = props.scenario.disposition ?? 'COMPLETED'
  prescription.value = props.scenario.prescription
  payment.value = props.scenario.payment
  settlementOrder.value = props.scenario.settlementOrder ?? 'CASHIER_FIRST'
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) syncFromScenario()
  },
  { immediate: true },
)

const hasDiagnostics = computed(() => diagPreset.value !== 'NONE')
const showSettlement = computed(
  () => !(hasDiagnostics.value && diagnosticsResult.value === 'PENDING') && disposition.value === 'COMPLETED',
)

const applyChoice = () => {
  const diagnostics: DiagnosticType[] =
    diagPreset.value === 'BOTH'
      ? ['LAB', 'RADIOLOGY']
      : diagPreset.value === 'LAB'
        ? ['LAB']
        : diagPreset.value === 'RADIOLOGY'
          ? ['RADIOLOGY']
          : []

  emit('resolve', {
    diagnostics,
    diagnosticsResult: hasDiagnostics.value ? diagnosticsResult.value : 'READY',
    disposition: disposition.value,
    prescription: prescription.value,
    payment: payment.value,
    settlementOrder: settlementOrder.value,
  })
}
</script>

<template>
  <Transition
    enter-active-class="transition duration-200 ease-out"
    enter-from-class="opacity-0 scale-95"
    enter-to-class="opacity-100 scale-100"
    leave-active-class="transition duration-150 ease-in"
    leave-from-class="opacity-100 scale-100"
    leave-to-class="opacity-0 scale-95"
  >
    <div
      v-if="open"
      role="dialog"
      aria-modal="true"
      aria-label="Pilihan Skenario Lanjutan Poli"
      class="absolute inset-0 z-30 flex items-center justify-center bg-slate-900/35 p-3 backdrop-blur-[2px] sm:p-5"
    >
      <div
        class="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#0891B2]/30 bg-white shadow-[0_20px_50px_rgba(12,82,120,0.28)]"
      >
        <!-- Header -->
        <div class="flex items-center justify-between gap-2 bg-[#0C5278] px-4 py-3 text-white">
          <div class="flex items-center gap-2 min-w-0">
            <Stethoscope class="h-4 w-4 shrink-0 text-[#5EEAD4]" />
            <div class="min-w-0">
              <p class="truncate text-sm font-bold leading-tight">Skenario Lanjutan Poli</p>
              <p class="truncate text-[11px] text-sky-200">
                Pilihan contoh edukasi · bukan keputusan klinis
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup pilihan skenario"
            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20 cursor-pointer"
            @click="emit('close')"
          >
            <X class="h-4 w-4" />
          </button>
        </div>

        <!-- Scrollable body -->
        <div class="flex flex-col gap-3.5 overflow-y-auto p-4 text-xs">
          <!-- 1. Diagnostics choice -->
          <div class="space-y-1.5">
            <div class="flex items-center gap-1.5 font-bold text-[#0C5278]">
              <FlaskConical class="h-3.5 w-3.5 text-[#0891B2]" />
              <span>1. Pemeriksaan Penunjang (Contoh)</span>
            </div>
            <div class="grid grid-cols-2 gap-1.5">
              <button
                v-for="opt in [
                  { key: 'NONE', label: 'Tanpa Penunjang' },
                  { key: 'LAB', label: 'Laboratorium' },
                  { key: 'RADIOLOGY', label: 'Radiologi' },
                  { key: 'BOTH', label: 'Lab & Radiologi' },
                ] as const"
                :key="opt.key"
                type="button"
                class="rounded-xl border px-2.5 py-2 text-left font-semibold transition-all cursor-pointer"
                :class="
                  diagPreset === opt.key
                    ? 'border-[#0C5278] bg-[#0C5278] text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                "
                @click="diagPreset = opt.key"
              >
                {{ opt.label }}
              </button>
            </div>
          </div>

          <!-- 2. Diagnostic result availability (only if diagnostics chosen) -->
          <div v-if="hasDiagnostics" class="space-y-1.5 rounded-xl border border-sky-100 bg-sky-50/70 p-2.5">
            <span class="font-bold text-[#0C5278]">Status Hasil Penunjang (Simulasi)</span>
            <div class="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                class="rounded-lg border px-2.5 py-1.5 text-left font-semibold transition-all cursor-pointer"
                :class="
                  diagnosticsResult === 'READY'
                    ? 'border-[#0891B2] bg-white text-[#0C5278] ring-1 ring-[#0891B2]'
                    : 'border-slate-200 bg-white/70 text-slate-600'
                "
                @click="diagnosticsResult = 'READY'"
              >
                Hasil Tersedia (Evaluasi)
              </button>
              <button
                type="button"
                class="rounded-lg border px-2.5 py-1.5 text-left font-semibold transition-all cursor-pointer"
                :class="
                  diagnosticsResult === 'PENDING'
                    ? 'border-amber-500 bg-amber-50 text-amber-900 ring-1 ring-amber-400'
                    : 'border-slate-200 bg-white/70 text-slate-600'
                "
                @click="diagnosticsResult = 'PENDING'"
              >
                Hasil Menyusul (Tindak Lanjut)
              </button>
            </div>
          </div>

          <!-- 3. Settlement options (Cashier, Pharmacy, Order, or Out-of-scope info) -->
          <div v-if="!(hasDiagnostics && diagnosticsResult === 'PENDING')" class="space-y-2">
            <div class="flex items-center justify-between">
              <span class="font-bold text-[#0C5278]">2. Tahap Penyelesaian (Konfigurasi)</span>
              <button
                type="button"
                class="text-[11px] font-semibold underline underline-offset-2 cursor-pointer"
                :class="disposition === 'OUT_OF_SCOPE' ? 'text-amber-700' : 'text-slate-500 hover:text-[#0C5278]'"
                @click="disposition = disposition === 'OUT_OF_SCOPE' ? 'COMPLETED' : 'OUT_OF_SCOPE'"
              >
                {{ disposition === 'OUT_OF_SCOPE' ? 'Kembali ke Rawat Jalan' : 'Uji Info Luar Scope' }}
              </button>
            </div>

            <div
              v-if="disposition === 'OUT_OF_SCOPE'"
              class="rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900"
            >
              Simulasi akan menampilkan informasi arahan rawat inap / rujukan lanjutan di luar scope
              rawat jalan (tidak otomatis memaksa pasien pulang).
            </div>

            <template v-else-if="showSettlement">
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="flex items-center justify-between rounded-xl border px-3 py-2 font-semibold transition-all cursor-pointer"
                  :class="
                    payment
                      ? 'border-[#0891B2] bg-[#E8F2F7]/80 text-[#0C5278]'
                      : 'border-slate-200 bg-white text-slate-500'
                  "
                  @click="payment = !payment"
                >
                  <span class="flex items-center gap-1.5">
                    <Receipt class="h-3.5 w-3.5" />
                    <span>Kasir</span>
                  </span>
                  <span class="text-[10px] uppercase">{{ payment ? 'Ya' : 'Lewati' }}</span>
                </button>

                <button
                  type="button"
                  class="flex items-center justify-between rounded-xl border px-3 py-2 font-semibold transition-all cursor-pointer"
                  :class="
                    prescription
                      ? 'border-[#14B8A6] bg-[#14B8A6]/10 text-[#0F766E]'
                      : 'border-slate-200 bg-white text-slate-500'
                  "
                  @click="prescription = !prescription"
                >
                  <span class="flex items-center gap-1.5">
                    <Pill class="h-3.5 w-3.5" />
                    <span>Farmasi</span>
                  </span>
                  <span class="text-[10px] uppercase">{{ prescription ? 'Ya' : 'Lewati' }}</span>
                </button>
              </div>

              <!-- Configurable Kasir <-> Farmasi order when both active -->
              <div v-if="payment && prescription" class="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5">
                <span class="text-[11px] font-medium text-slate-600">Urutan SOP:</span>
                <div class="inline-flex rounded-md border border-slate-200 bg-white p-0.5 text-[10px] font-bold">
                  <button
                    type="button"
                    class="rounded px-2 py-0.5 cursor-pointer"
                    :class="settlementOrder === 'CASHIER_FIRST' ? 'bg-[#0C5278] text-white' : 'text-slate-600'"
                    @click="settlementOrder = 'CASHIER_FIRST'"
                  >
                    Kasir → Farmasi
                  </button>
                  <button
                    type="button"
                    class="rounded px-2 py-0.5 cursor-pointer"
                    :class="settlementOrder === 'PHARMACY_FIRST' ? 'bg-[#0C5278] text-white' : 'text-slate-600'"
                    @click="settlementOrder = 'PHARMACY_FIRST'"
                  >
                    Farmasi → Kasir
                  </button>
                </div>
              </div>
            </template>
          </div>

          <Button variant="accent" class="mt-1 w-full" @click="applyChoice">
            <span>Terapkan &amp; Lanjutkan Alur</span>
            <ArrowRight class="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  </Transition>
</template>
