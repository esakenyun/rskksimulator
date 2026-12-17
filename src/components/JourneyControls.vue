<script setup lang="ts">
import { ArrowLeft, ArrowRight, Pause, Play, RotateCcw } from 'lucide-vue-next'
import Button from './ui/Button.vue'

defineProps<{
  isFirstStep: boolean
  isLastStep: boolean
  isAutoplay: boolean
}>()

const emit = defineEmits<{
  back: []
  next: []
  reset: []
  toggleAutoplay: []
}>()
</script>

<template>
  <div class="flex items-center gap-2">
    <Button
      variant="outline"
      :disabled="isFirstStep"
      aria-label="Langkah sebelumnya"
      class="px-3 sm:px-3.5"
      @click="emit('back')"
    >
      <ArrowLeft class="h-4 w-4" />
      <span class="hidden sm:inline">Kembali</span>
    </Button>

    <Button
      v-if="!isLastStep"
      variant="default"
      class="flex-1"
      aria-label="Langkah selanjutnya"
      @click="emit('next')"
    >
      <span>Lanjut</span>
      <ArrowRight class="h-4 w-4" />
    </Button>

    <Button
      v-else
      variant="accent"
      class="flex-1 min-w-0"
      aria-label="Ulangi simulasi dari awal"
      @click="emit('reset')"
    >
      <RotateCcw class="h-4 w-4 shrink-0" />
      <span class="truncate">Ulangi</span>
    </Button>

    <Button
      :variant="isAutoplay ? 'secondary' : 'outline'"
      size="icon"
      class="shrink-0"
      :aria-label="isAutoplay ? 'Jeda autoplay' : 'Mulai autoplay'"
      :title="isAutoplay ? 'Jeda Autoplay' : 'Autoplay'"
      @click="emit('toggleAutoplay')"
    >
      <Pause v-if="isAutoplay" class="h-4 w-4" />
      <Play v-else class="h-4 w-4" />
    </Button>

    <Button
      v-if="!isLastStep"
      variant="ghost"
      size="icon"
      class="shrink-0"
      aria-label="Reset simulasi"
      title="Reset ke awal"
      @click="emit('reset')"
    >
      <RotateCcw class="h-4 w-4" />
    </Button>
  </div>
</template>
