<script setup>
import { computed } from "vue";
import { formatNumber } from "../utils/format.js";

const props = defineProps({
  eligible: { type: Boolean, default: false },
  minimumYears: { type: Number, default: null },
  totalContributionYears: { type: Number, default: null },
});

/** 两个年限都是有限数值时才渲染；部分结果不展示资格判断。 */
const hasValues = computed(
  () => Number.isFinite(props.minimumYears) && Number.isFinite(props.totalContributionYears),
);

const totalYearsText = computed(() => formatNumber(props.totalContributionYears, 0));
const minimumYearsText = computed(() => formatNumber(props.minimumYears, 0));
</script>

<template>
  <p
    v-if="hasValues"
    class="eligibility-alert"
    :class="eligible ? 'eligibility-alert--ok' : 'eligibility-alert--warning'"
    data-testid="eligibility-status"
    role="status"
    aria-live="polite"
  >
    <template v-if="eligible">
      按当前测算符合最低缴费年限要求：预计累计缴费 {{ totalYearsText }} 年，最低要求
      {{ minimumYearsText }} 年。
    </template>
    <template v-else>
      按当前测算可能无法按月领取基本养老金：预计累计缴费 {{ totalYearsText }} 年，低于最低缴费年限
      {{ minimumYearsText }} 年。
    </template>
  </p>
</template>
