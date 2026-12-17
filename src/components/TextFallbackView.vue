<script setup lang="ts">
import { CheckCircle2, CircleDot, Info, MonitorSmartphone } from 'lucide-vue-next'
import type { Step } from '@/data/journeys'
import Badge from './ui/Badge.vue'
import Button from './ui/Button.vue'

defineProps<{
  steps: Step[]
  activeIndex: number
  webglError: string | null
}>()

const emit = defineEmits<{
  selectStep: [index: number]
  returnTo3d: []
}>()
</script>

<template>
  <div class="flex h-full w-full flex-col overflow-y-auto bg-[#E8F2F7] p-4 sm:p-6">
    <div class="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <div
        class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#0891B2]/25 bg-white p-4 shadow-sm"
      >
        <div class="flex items-start gap-3">
          <div class="rounded-xl bg-[#E8F2F7] p-2.5 text-[#0C5278]">
            <MonitorSmartphone class="h-5 w-5" />
          </div>
          <div>
            <h2 class="text-sm font-bold text-[#0C5278] sm:text-base">
              Mode Panduan Teks (Fallback Aksesibel)
            </h2>
            <p class="mt-0.5 text-xs text-slate-600">
              {{
                webglError
                  ? webglError
                  : 'Seluruh langkah edukasi tetap dapat diikuti secara lengkap tanpa tampilan 3D.'
              }}
            </p>
          </div>
        </div>

        <Button v-if="!webglError" variant="secondary" size="sm" @click="emit('returnTo3d')">
          Kembali ke Tampilan 3D
        </Button>
      </div>

      <ol class="space-y-3">
        <li
          v-for="(item, idx) in steps"
          :key="item.id"
          class="rounded-2xl border bg-white p-4 transition-all cursor-pointer"
          :class="
            idx === activeIndex
              ? 'border-[#0891B2] ring-2 ring-[#0891B2]/20 shadow-sm'
              : 'border-slate-200/80 hover:border-slate-300'
          "
          @click="emit('selectStep', idx)"
        >
          <div class="flex items-start gap-3">
            <div class="mt-0.5 shrink-0">
              <CheckCircle2 v-if="idx < activeIndex" class="h-5 w-5 text-[#14B8A6]" />
              <CircleDot v-else-if="idx === activeIndex" class="h-5 w-5 text-[#0891B2]" />
              <span
                v-else
                class="flex h-5 w-5 items-center justify-center rounded-full border border-slate-300 text-[11px] font-bold text-slate-500"
              >
                {{ idx + 1 }}
              </span>
            </div>

            <div class="flex-1 space-y-1">
              <div class="flex flex-wrap items-center gap-2">
                <Badge :variant="idx === activeIndex ? 'default' : 'outline'">
                  {{ item.shotCode }} · {{ item.zoneLabel }}
                </Badge>
                <Badge v-if="item.dialogue" variant="accent">“{{ item.dialogue }}”</Badge>
              </div>
              <h3 class="text-sm font-bold text-[#0C5278] sm:text-base">{{ item.title }}</h3>
              <p class="text-xs leading-relaxed text-slate-600 sm:text-sm">
                {{ item.description }}
              </p>
            </div>
          </div>
        </li>
      </ol>

      <div class="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-900">
        <Info class="h-4 w-4 shrink-0 text-amber-700" />
        <span>Simulasi Edukasi — bukan pendaftaran sungguhan. Denah dan alur masih konseptual (Siap Review Internal · Phase 5).</span>
      </div>
    </div>
  </div>
</template>
