<script setup lang="ts">
import { ref, watch } from 'vue'
import { AlertTriangle, CheckCircle2, ClipboardList, ShieldAlert, Sparkles, X } from 'lucide-vue-next'
import type { Scenario } from '@/data/journeys'
import Badge from './ui/Badge.vue'
import Button from './ui/Button.vue'

const props = defineProps<{
  open: boolean
  scenario: Scenario
}>()

const emit = defineEmits<{
  close: []
  tap: []
  resolve: [outcome: 'APM_OK' | 'APM_HELP', visitType: 'CONTROL' | 'REFERRAL']
}>()

type ApmScreen = 'start' | 'identify' | 'confirm'

const screen = ref<ApmScreen>('start')
const selectedVisit = ref<'CONTROL' | 'REFERRAL'>(props.scenario.visitType ?? 'CONTROL')

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      screen.value = 'start'
      selectedVisit.value = props.scenario.visitType ?? 'CONTROL'
    }
  },
)

const goIdentify = (visit: 'CONTROL' | 'REFERRAL') => {
  selectedVisit.value = visit
  screen.value = 'identify'
  emit('tap')
}

const goConfirm = () => {
  screen.value = 'confirm'
  emit('tap')
}

const chooseOutcome = (outcome: 'APM_OK' | 'APM_HELP') => {
  emit('tap')
  emit('resolve', outcome, selectedVisit.value)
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
      aria-label="Simulasi Layar APM"
      class="absolute inset-0 z-30 flex items-center justify-center bg-slate-900/35 p-3 backdrop-blur-[2px] sm:p-5"
    >
      <div
        class="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#0891B2]/30 bg-white shadow-[0_20px_50px_rgba(12,82,120,0.28)]"
      >
        <!-- Kiosk Header -->
        <div class="flex items-center justify-between gap-2 bg-[#0C5278] px-4 py-3 text-white">
          <div class="flex items-center gap-2 min-w-0">
            <Sparkles class="h-4 w-4 shrink-0 text-[#5EEAD4]" />
            <div class="min-w-0">
              <p class="truncate text-sm font-bold leading-tight">Layar APM — SIMULASI</p>
              <p class="truncate text-[11px] text-sky-200">
                Bukan replika menu aktual · Data fiktif
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup layar APM"
            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20 cursor-pointer"
            @click="emit('close')"
          >
            <X class="h-4 w-4" />
          </button>
        </div>

        <!-- Mini step bar inside kiosk -->
        <div class="flex items-center gap-1.5 border-b border-slate-100 bg-slate-50 px-4 py-2 text-[11px] font-semibold">
          <span :class="screen === 'start' ? 'text-[#0C5278]' : 'text-[#14B8A6]'">1. Kunjungan</span>
          <span class="text-slate-300">→</span>
          <span
            :class="
              screen === 'identify'
                ? 'text-[#0C5278]'
                : screen === 'confirm'
                  ? 'text-[#14B8A6]'
                  : 'text-slate-400'
            "
          >
            2. Identifikasi Dummy
          </span>
          <span class="text-slate-300">→</span>
          <span :class="screen === 'confirm' ? 'text-[#0C5278]' : 'text-slate-400'">
            3. Konfirmasi
          </span>
        </div>

        <!-- Body -->
        <div class="flex flex-col gap-3.5 overflow-y-auto p-4">
          <!-- Screen 1: Start & Visit Type -->
          <template v-if="screen === 'start'">
            <div>
              <h3 class="text-sm font-bold text-[#0C5278]">Pilih Contoh Jenis Kunjungan</h3>
              <p class="mt-0.5 text-xs text-slate-600">
                Ketentuan aktual pendaftaran mandiri mengikuti SOP resmi rumah sakit.
              </p>
            </div>

            <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                class="flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer"
                :class="
                  selectedVisit === 'CONTROL'
                    ? 'border-[#0891B2] bg-[#E8F2F7]/70 ring-1 ring-[#0891B2]'
                    : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                "
                @click="goIdentify('CONTROL')"
              >
                <Badge variant="secondary" class="mb-1.5">Contoh 1</Badge>
                <span class="text-sm font-bold text-[#0C5278]">Kunjungan Kontrol</span>
                <span class="mt-0.5 text-[11px] text-slate-500">Pasien lama kontrol poli</span>
              </button>

              <button
                type="button"
                class="flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer"
                :class="
                  selectedVisit === 'REFERRAL'
                    ? 'border-[#0891B2] bg-[#E8F2F7]/70 ring-1 ring-[#0891B2]'
                    : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                "
                @click="goIdentify('REFERRAL')"
              >
                <Badge variant="secondary" class="mb-1.5">Contoh 2</Badge>
                <span class="text-sm font-bold text-[#0C5278]">Kunjungan Rujukan</span>
                <span class="mt-0.5 text-[11px] text-slate-500">Rujukan faskes contoh</span>
              </button>
            </div>
          </template>

          <!-- Screen 2: Dummy Identification -->
          <template v-else-if="screen === 'identify'">
            <div class="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50/70 p-3">
              <ShieldAlert class="mt-0.5 h-4 w-4 shrink-0 text-[#0891B2]" />
              <div class="text-xs text-slate-700">
                <p class="font-bold text-[#0C5278]">Identifikasi Fiktif (Tanpa Data Asli)</p>
                <p class="mt-0.5">
                  Jangan memasukkan NIK atau nomor kartu BPJS asli. Simulasi menggunakan kode contoh.
                </p>
              </div>
            </div>

            <div class="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5 text-xs">
              <div class="flex justify-between">
                <span class="text-slate-500">Kode Pasien Dummy</span>
                <span class="font-mono font-bold text-[#0C5278]">SIM-BPJS-2026</span>
              </div>
              <div class="flex justify-between">
                <span class="text-slate-500">Jenis Kunjungan</span>
                <span class="font-semibold text-slate-800">
                  {{ selectedVisit === 'REFERRAL' ? 'Rujukan (Contoh)' : 'Kontrol (Contoh)' }}
                </span>
              </div>
              <div class="flex justify-between">
                <span class="text-slate-500">Status Validasi</span>
                <Badge variant="accent">Siap Uji Simulasi</Badge>
              </div>
            </div>

            <div class="flex items-center gap-2">
              <Button variant="outline" size="sm" @click="screen = 'start'">Kembali</Button>
              <Button variant="default" class="flex-1" @click="goConfirm">
                Validasi Simulasi
              </Button>
            </div>
          </template>

          <!-- Screen 3: Summary & Outcome Choice -->
          <template v-else>
            <div class="rounded-xl border border-slate-200 bg-slate-50/90 p-3 space-y-1.5 text-xs">
              <div class="flex items-center gap-1.5 font-bold text-[#0C5278]">
                <ClipboardList class="h-4 w-4 text-[#0891B2]" />
                <span>Ringkasan Pendaftaran (SIMULASI)</span>
              </div>
              <div class="flex justify-between pt-1">
                <span class="text-slate-500">Nomor Bukti Contoh</span>
                <span class="font-mono font-bold text-[#0C5278]">SIM-012</span>
              </div>
              <div class="flex justify-between">
                <span class="text-slate-500">Jenis Kunjungan</span>
                <span class="font-semibold text-slate-800">
                  {{ selectedVisit === 'REFERRAL' ? 'BPJS Rujukan (Contoh)' : 'BPJS Kontrol (Contoh)' }}
                </span>
              </div>
              <div class="flex justify-between">
                <span class="text-slate-500">Tujuan Contoh</span>
                <span class="font-semibold text-slate-800">Poli Rawat Jalan (Simulasi)</span>
              </div>
            </div>

            <div class="space-y-2">
              <p class="text-xs font-semibold text-slate-600">
                Pilih hasil simulasi untuk melihat alur lanjutannya:
              </p>

              <Button
                :variant="scenario.registration === 'APM_HELP' ? 'outline' : 'accent'"
                class="w-full justify-between"
                @click="chooseOutcome('APM_OK')"
              >
                <span class="flex items-center gap-2">
                  <CheckCircle2 class="h-4 w-4" />
                  <span>Simulasikan Berhasil</span>
                </span>
                <span class="text-[11px] opacity-85">→ Ruang Tunggu</span>
              </Button>

              <Button
                :variant="scenario.registration === 'APM_HELP' ? 'default' : 'outline'"
                class="w-full justify-between"
                @click="chooseOutcome('APM_HELP')"
              >
                <span class="flex items-center gap-2">
                  <AlertTriangle class="h-4 w-4 text-amber-500" />
                  <span>Simulasikan Perlu Bantuan</span>
                </span>
                <span class="text-[11px] opacity-85">→ Ke Loket</span>
              </Button>
            </div>
          </template>
        </div>
      </div>
    </div>
  </Transition>
</template>
