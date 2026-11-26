<script setup>
import { computed } from "vue";
import { formatNumber } from "../utils/format.js";

const props = defineProps({
  eligible: { type: Boolean, default: false },
  minimumYears: { type: Number, default: null },
  totalContributionYears: { type: Number, default: null },
});

/** 两个年限都是有限数值时才展示资格判断文本；容器本身始终保留在 DOM 中。 */
const hasValues = computed(
  () => Number.isFinite(props.minimumYears) && Number.isFinite(props.totalContributionYears),
);

const totalYearsText = computed(() => formatNumber(props.totalContributionYears, 1));
const minimumYearsText = computed(() => formatNumber(props.minimumYears, 1));
</script>

<template>
  <p
    class="eligibility-alert"
    :class="
      hasValues
        ? eligible
          ? 'eligibility-alert--ok'
          : 'eligibility-alert--warning'
        : 'eligibility-alert--empty'
    "
    data-testid="eligibility-status"
    role="status"
    aria-live="polite"
  >
    <template v-if="hasValues">
      <template v-if="eligible">
        按当前测算符合最低缴费年限要求：预计累计缴费 {{ totalYearsText }} 年，最低要求
        {{ minimumYearsText }} 年。
      </template>
      <template v-else>
        按当前测算可能无法按月领取基本养老金：预计累计缴费 {{ totalYearsText }} 年，低于最低缴费年限
        {{ minimumYearsText }} 年。
      </template>
    </template>
  </p>
</template>
