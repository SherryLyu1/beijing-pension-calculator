<script setup>
defineProps({
  eligible: { type: Boolean, required: true },
  minimumYears: { type: Number, required: true },
  totalContributionYears: { type: Number, required: true },
});
</script>

<template>
  <p
    v-if="!eligible"
    class="eligibility-alert eligibility-alert--warning"
    data-testid="eligibility-warning"
    role="alert"
  >
    按当前测算可能无法按月领取基本养老金：预计累计缴费
    {{ totalContributionYears }} 年，低于最低缴费年限 {{ minimumYears }} 年。
  </p>
  <p v-else class="eligibility-alert eligibility-alert--ok" data-testid="eligibility-ok">
    按当前测算符合最低缴费年限要求：预计累计缴费 {{ totalContributionYears }} 年，最低要求
    {{ minimumYears }} 年。
  </p>
</template>
