<script setup>
defineProps({
  summary: { type: String, required: true },
  testId: { type: String, default: "" },
});
</script>

<template>
  <details class="field-help" :data-testid="testId || undefined">
    <summary class="field-help__summary">{{ summary }}</summary>
    <div class="field-help__body">
      <slot />
    </div>
  </details>
</template>
