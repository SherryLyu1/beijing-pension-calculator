<script setup>
import { computed } from "vue";

const props = defineProps({
  source: { type: String, required: true },
});

const LABELS = {
  builtin: "内置官方",
  override: "用户覆盖",
  forecast: "系统预测",
  approximate: "近似回退",
};

/** 未知来源原样展示，避免静默显示空标签。 */
const label = computed(() => LABELS[props.source] ?? props.source);
</script>

<template>
  <span class="data-source-badge" :class="`data-source-badge--${source}`">{{ label }}</span>
</template>
