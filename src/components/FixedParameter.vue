<script setup>
import { computed } from "vue";
import SourceCitation from "./SourceCitation.vue";

const props = defineProps({
  label: { type: String, required: true },
  value: { type: [String, Number], required: true },
  unit: { type: String, default: "" },
  description: { type: String, default: "" },
  sourceId: { type: String, default: "" },
});

/** 只有 S01–S09 形式的来源编号才渲染成可点击引用。 */
const isPolicySourceId = computed(() => /^S\d{2}$/.test(props.sourceId));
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
    <p v-if="sourceId" class="fixed-parameter__source">
      <SourceCitation v-if="isPolicySourceId" :source-id="sourceId" />
      <span v-else>依据 {{ sourceId }}</span>
    </p>
  </div>
</template>
