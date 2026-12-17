<script setup lang="ts">
import { cn } from '@/lib/utils'

defineProps<{
  class?: string
}>()
</script>

<template>
  <div
    :class="
      cn(
        'rounded-2xl border border-slate-200/80 bg-white/95 shadow-[0_8px_30px_rgba(12,82,120,0.08)] backdrop-blur-md',
        $props.class,
      )
    "
  >
    <slot />
  </div>
</template>
