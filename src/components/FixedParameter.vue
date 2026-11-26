<script setup>
defineProps({
  label: { type: String, required: true },
  value: { type: [String, Number], required: true },
  unit: { type: String, default: "" },
  description: { type: String, default: "" },
  sourceId: { type: String, default: "" },
});
</script>

<template>
  <div class="fixed-parameter">
    <div class="fixed-parameter__head">
      <span class="fixed-parameter__label">{{ label }}</span>
      <span class="tag tag--fixed">固定参数</span>
    </div>

    <p class="fixed-parameter__value">
      {{ value }}<span v-if="unit" class="fixed-parameter__unit">{{ unit }}</span>
    </p>
    <p v-if="description" class="field-description">{{ description }}</p>
    <p v-if="sourceId" class="fixed-parameter__source">依据 {{ sourceId }}</p>
  </div>
</template>
