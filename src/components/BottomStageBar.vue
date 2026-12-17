<script setup lang="ts">
import { computed } from 'vue'
import { STAGE_ITEMS, type StageKey, type Step } from '@/data/journeys'

const props = defineProps<{
  steps: Step[]
  activeIndex: number
}>()

const emit = defineEmits<{
  selectStage: [stageKey: StageKey]
}>()

const currentStageKey = computed(() => props.steps[props.activeIndex]?.stage ?? 'masuk')

const stageStates = computed(() => {
  const activeStageIdx = STAGE_ITEMS.findIndex((s) => s.key === currentStageKey.value)
  return STAGE_ITEMS.map((item, idx) => {
    const matchingSteps = props.steps
      .map((s, stepIdx) => ({ s, stepIdx }))
      .filter(({ s }) => s.stage === item.key)

    const available = matchingSteps.length > 0
    const isActive = item.key === currentStageKey.value
    const isDone = available && idx < activeStageIdx

    let fillPercent = 0
    if (isDone) {
      fillPercent = 100
    } else if (isActive && matchingSteps.length > 0) {
      const localPos = matchingSteps.findIndex((m) => m.stepIdx === props.activeIndex)
      fillPercent = Math.round(((Math.max(0, localPos) + 1) / matchingSteps.length) * 100)
    }

    return {
      ...item,
      available,
      isActive,
      isDone,
      fillPercent,
    }
  })
})
</script>

<template>
  <!-- Clean reference-style bottom numbered stage bar -->
  <nav
    aria-label="Tahapan perjalanan pasien"
    class="pointer-events-auto z-20 hidden w-full items-center gap-4 border-t border-white/60 bg-white/75 px-6 py-2.5 backdrop-blur-md lg:flex"
  >
    <div class="grid flex-1 grid-cols-6 gap-4">
      <button
        v-for="stage in stageStates"
        :key="stage.key"
        type="button"
        :disabled="!stage.available"
        class="group flex flex-col gap-1.5 text-left transition-opacity"
        :class="
          !stage.available
            ? 'opacity-35 cursor-not-allowed'
            : stage.isActive
              ? 'opacity-100 cursor-pointer'
              : 'opacity-70 hover:opacity-100 cursor-pointer'
        "
        @click="stage.available && emit('selectStage', stage.key)"
      >
        <div class="flex flex-col leading-tight">
          <span
            class="font-mono text-[10px] font-bold"
            :class="stage.isActive ? 'text-[#0891B2]' : 'text-slate-400'"
          >
            {{ stage.num }}
          </span>
          <span
            class="truncate text-xs font-bold"
            :class="stage.isActive ? 'text-slate-900' : 'text-slate-600'"
          >
            {{ stage.label }}
          </span>
        </div>

        <div class="h-[3px] w-full overflow-hidden rounded-full bg-slate-200/80">
          <div
            class="h-full rounded-full bg-gradient-to-r from-[#0C5278] via-[#0891B2] to-[#14B8A6] transition-all duration-300"
            :style="{ width: `${stage.fillPercent}%` }"
          />
        </div>
      </button>
    </div>
  </nav>
</template>
