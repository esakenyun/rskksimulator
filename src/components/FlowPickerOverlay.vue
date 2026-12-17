<script setup lang="ts">
import { ArrowRight, FlaskConical, Pill, Receipt, Scan, Sparkles } from 'lucide-vue-next'
import type { DiagnosticType, Scenario, ScenarioPreset } from '@/data/journeys'

defineProps<{
  activePayer: 'BPJS' | 'UMUM'
  presets: ScenarioPreset[]
  activePresetId: string
  scenario: Scenario
}>()

const emit = defineEmits<{
  selectPayer: [payer: 'BPJS' | 'UMUM']
  selectPreset: [presetId: string]
  toggleDiagnostic: [diag: DiagnosticType]
  togglePayment: []
  togglePrescription: []
  start: []
}>()
</script>

<template>
  <!-- Editorial entry overlay floating on the left over the live 3D hospital diorama -->
  <div
    class="pointer-events-none absolute inset-x-0 bottom-14 top-16 z-20 flex items-end justify-center p-3 sm:p-5 lg:inset-y-0 lg:left-0 lg:right-auto lg:items-center lg:pl-8 lg:pr-4"
  >
    <div
      class="pointer-events-auto flex max-h-full w-full max-w-[430px] flex-col gap-3.5 overflow-y-auto lg:w-[410px] lg:gap-5"
    >
      <!-- Clean Editorial Hero Copy (Desktop visible, compact on mobile) -->
      <div class="space-y-1.5 drop-shadow-[0_2px_10px_rgba(232,242,247,0.95)]">
        <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0891B2]">
          RSKK Simulator · Panduan Rawat Jalan 3D
        </p>
        <h2 class="text-2xl font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-4xl">
          Pilih Alur,
          <span class="block text-[#0891B2]">Lihat Perjalanannya.</span>
        </h2>
        <p class="hidden text-sm leading-relaxed text-slate-600 sm:block">
          Pilih jalur BPJS atau Umum beserta layanan penunjang. Klik mulai untuk melihat simulasi
          otomatis langkah demi langkah lengkap dengan suara panduan.
        </p>
      </div>

      <!-- Crisp Floating Selection Card (like reference white card) -->
      <div
        class="rounded-3xl border border-white/90 bg-white/94 p-4 shadow-[0_20px_50px_rgba(12,82,120,0.14)] backdrop-blur-xl sm:p-5"
      >
        <div class="flex flex-col gap-3.5">
          <!-- Payer Segmented Toggle -->
          <div class="flex items-center justify-between gap-2">
            <span class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <span class="h-2 w-2 rounded-full bg-[#14B8A6]" />
              Jalur Penjaminan
            </span>
            <div
              role="group"
              aria-label="Pilih jenis penjaminan"
              class="inline-flex rounded-xl bg-slate-100 p-1"
            >
              <button
                type="button"
                :aria-pressed="activePayer === 'BPJS'"
                class="rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer"
                :class="
                  activePayer === 'BPJS'
                    ? 'bg-[#0C5278] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                "
                @click="emit('selectPayer', 'BPJS')"
              >
                BPJS
              </button>
              <button
                type="button"
                :aria-pressed="activePayer === 'UMUM'"
                class="rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer"
                :class="
                  activePayer === 'UMUM'
                    ? 'bg-[#0891B2] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                "
                @click="emit('selectPayer', 'UMUM')"
              >
                Umum
              </button>
            </div>
          </div>

          <!-- Scenario Preset Grid -->
          <div class="grid gap-2" :class="activePayer === 'UMUM' ? 'grid-cols-3' : 'grid-cols-2'">
            <button
              v-for="preset in presets"
              :key="preset.id"
              type="button"
              :aria-pressed="activePresetId === preset.id"
              class="rounded-2xl border px-3 py-2.5 text-left transition-all cursor-pointer"
              :class="
                activePresetId === preset.id
                  ? 'border-[#0891B2] bg-[#F0F9FC] text-[#0C5278] ring-1 ring-[#0891B2]'
                  : 'border-slate-200/90 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              "
              @click="emit('selectPreset', preset.id)"
            >
              <span class="block text-xs font-bold leading-snug">{{ preset.shortLabel }}</span>
              <span class="mt-0.5 hidden text-[10px] leading-tight text-slate-500 sm:line-clamp-1">
                {{ preset.hint }}
              </span>
            </button>
          </div>

          <!-- Optional Services Row -->
          <div v-if="!scenario.incompleteData" class="space-y-1.5">
            <span class="text-[11px] font-semibold text-slate-500">
              Layanan tambahan (opsional):
            </span>
            <div class="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              <button
                type="button"
                :aria-pressed="scenario.diagnostics.includes('LAB')"
                class="flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-bold transition-all cursor-pointer"
                :class="
                  scenario.diagnostics.includes('LAB')
                    ? 'border-[#0891B2] bg-[#0891B2]/12 text-[#0C5278]'
                    : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                "
                @click="emit('toggleDiagnostic', 'LAB')"
              >
                <FlaskConical class="h-3.5 w-3.5" />
                <span>Lab</span>
              </button>
              <button
                type="button"
                :aria-pressed="scenario.diagnostics.includes('RADIOLOGY')"
                class="flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-bold transition-all cursor-pointer"
                :class="
                  scenario.diagnostics.includes('RADIOLOGY')
                    ? 'border-[#0891B2] bg-[#0891B2]/12 text-[#0C5278]'
                    : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                "
                @click="emit('toggleDiagnostic', 'RADIOLOGY')"
              >
                <Scan class="h-3.5 w-3.5" />
                <span>Radiologi</span>
              </button>
              <button
                type="button"
                :aria-pressed="scenario.payment"
                class="flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-bold transition-all cursor-pointer"
                :class="
                  scenario.payment
                    ? 'border-[#0C5278] bg-[#0C5278]/10 text-[#0C5278]'
                    : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                "
                @click="emit('togglePayment')"
              >
                <Receipt class="h-3.5 w-3.5" />
                <span>Kasir</span>
              </button>
              <button
                type="button"
                :aria-pressed="scenario.prescription"
                class="flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-bold transition-all cursor-pointer"
                :class="
                  scenario.prescription
                    ? 'border-[#14B8A6] bg-[#14B8A6]/12 text-[#0F766E]'
                    : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                "
                @click="emit('togglePrescription')"
              >
                <Pill class="h-3.5 w-3.5" />
                <span>Farmasi</span>
              </button>
            </div>
          </div>

          <!-- Sleek Dark Editorial Primary CTA (inspired by reference card button) -->
          <button
            type="button"
            class="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-slate-950 px-5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(15,23,42,0.22)] transition-all hover:bg-[#0C5278] active:scale-[0.99] cursor-pointer"
            @click="emit('start')"
          >
            <Sparkles class="h-4 w-4 text-[#5EEAD4]" />
            <span>Mulai Perjalanan 3D</span>
            <ArrowRight class="h-4 w-4" />
          </button>

          <p class="text-center text-[10px] font-medium text-slate-400">
            Simulasi Edukasi — bukan pendaftaran sungguhan · RSUD Kesehatan Kerja Prov. Jawa Barat
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
