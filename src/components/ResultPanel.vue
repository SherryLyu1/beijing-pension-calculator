<script setup>
import { computed } from "vue";
import CalculatedResult from "./CalculatedResult.vue";
import EligibilityAlert from "./EligibilityAlert.vue";
import ModelCaveats from "./ModelCaveats.vue";
import { getMetricHelp } from "../config/metricHelp.js";
import { formatCurrency } from "../utils/format.js";

const props = defineProps({
  result: { type: Object, default: null },
  historicalContributionProvided: { type: Boolean, default: false },
  dataInfo: { type: Object, default: () => ({}) },
  calcError: { type: String, default: null },
  scheme: { type: String, default: "flexible" },
});

/**
 * 结果网格配置；除领取月数由 payoutYears × 12 派生外，
 * 其余值直接来自 scenario 结果。
 */
const rows = computed(() => {
  const result = props.result;
  if (result == null || result.pending) {
    return [];
  }
  const items = [
    {
      key: "retirement-year",
      label: "预计退休年份",
      value: result.retirementYear,
      unit: "年",
      format: "integer",
      testId: "result-retirement-year",
    },
    {
      key: "current-age",
      label: "当前年龄",
      value: result.currentAge,
      unit: "岁",
      format: "integer",
      testId: "result-current-age",
    },
    {
      key: "future-years",
      label: "未来待缴费年限",
      value: result.futureYears,
      unit: "年",
      format: "integer",
      testId: "result-future-years",
    },
    {
      key: "total-years",
      label: "预计累计缴费年限",
      value: result.totalContributionYears,
      unit: "年",
      format: "years",
      testId: "result-total-years",
    },
    {
      key: "minimum-years",
      label: "退休年份适用最低缴费年限",
      value: result.minimumYears,
      unit: "年",
      format: "years",
      testId: "result-minimum-years",
    },
    {
      key: "average-index",
      label: "平均缴费指数",
      value: result.averageIndex,
      format: "number",
      precision: 2,
      helpKey: "averageIndex",
      testId: "result-average-index",
    },
    {
      key: "indexed-wage",
      label: "本人指数化月平均缴费工资",
      value: result.indexedWage,
      unit: "元/月",
      format: "number",
      precision: 2,
      helpKey: "indexedWage",
      testId: "result-indexed-wage",
    },
    {
      key: "basic-pension",
      label: "基础养老金",
      value: result.basicPension,
      unit: "元/月",
      format: "number",
      precision: 2,
      helpKey: "basicPension",
      testId: "basic-pension",
    },
    {
      key: "personal-account-pension",
      label: "个人账户养老金",
      value: result.personalAccountPension,
      unit: "元/月",
      format: "number",
      precision: 2,
      helpKey: "personalAccountPension",
      testId: "personal-account-pension",
    },
    {
      key: "future-cost",
      label: props.scheme === "employee" ? "未来个人缴费成本" : "未来累计缴费成本",
      value: result.futureContributionCost,
      unit: "元",
      format: "number",
      precision: 2,
      testId: "future-cost",
    },
    ...(props.scheme === "employee"
      ? [
          {
            key: "future-employer-cost",
            label: "未来单位缴费成本",
            value: result.futureEmployerCost,
            unit: "元",
            format: "number",
            precision: 2,
            testId: "future-employer-cost",
          },
          {
            key: "future-total-cost",
            label: "未来合计缴费成本",
            value: result.futureTotalContributionCost,
            unit: "元",
            format: "number",
            precision: 2,
            testId: "future-total-cost",
          },
        ]
      : []),
    {
      key: "total-investment",
      label:
        props.scheme === "employee"
          ? props.historicalContributionProvided
            ? "个人累计投入"
            : "个人累计投入（仅未来个人缴费）"
          : props.historicalContributionProvided
            ? "累计投入"
            : "累计投入（仅未来成本）",
      value: result.totalInvestment,
      unit: "元",
      format: "number",
      precision: 2,
      helpKey: "totalInvestment",
      testId: "total-investment",
    },
    {
      key: "payback-years",
      label: "回本年限",
      value: result.paybackYears,
      unit: "年",
      format: "number",
      precision: 2,
      helpKey: "paybackYears",
      testId: "payback-years",
    },
    {
      key: "payout-years",
      label: "退休后预计领取年限",
      value: result.payoutYears,
      unit: "年",
      format: "integer",
      testId: "payout-years",
    },
    {
      key: "payout-months",
      label: "退休后预计领取月数",
      value: Number.isFinite(result.payoutYears) ? result.payoutYears * 12 : null,
      unit: "月",
      format: "integer",
      testId: "payout-months",
    },
    {
      key: "static-pension",
      label: "静态领取总额",
      value: result.futurePensionStatic,
      unit: "元",
      format: "number",
      precision: 2,
      helpKey: "staticPension",
      testId: "static-pension",
    },
  ];

  return items.map((row) => {
    const help = row.helpKey ? getMetricHelp(row.helpKey) : null;
    return {
      ...row,
      help,
      helpId: help ? `${row.key}-help` : "",
    };
  });
});
</script>

<template>
  <section v-if="result" class="card result-card result-panel" data-testid="result-summary">
    <h2 class="card__title">测算结果</h2>

    <div
      v-if="result.pending"
      class="alert alert--warning"
      data-testid="result-pending"
      role="status"
    >
      <p class="alert__title">待确认</p>
      <p>
        缺少 {{ result.missingYears.join("、") }}
        年官方工资/计发基数数据；已关闭近似回退，未输出首月养老金。
      </p>
    </div>

    <template v-else>
      <div class="result-panel__hero">
        <p class="result-panel__hero-label">首月养老金合计</p>
        <p class="result-panel__hero-value">
          <span data-testid="total-pension" :data-value="result.totalPension">
            {{ formatCurrency(result.totalPension) }}/月
          </span>
        </p>
      </div>

      <EligibilityAlert
        :eligible="result.eligible"
        :minimum-years="result.minimumYears"
        :total-contribution-years="result.totalContributionYears"
      />

      <dl class="result-grid">
        <CalculatedResult
          v-for="row in rows"
          :key="row.key"
          :label="row.label"
          :value="row.value"
          :unit="row.unit"
          :format="row.format"
          :precision="row.precision"
          :test-id="row.testId"
          :help="row.help"
          :help-id="row.helpId"
        />
      </dl>

      <p
        v-if="!historicalContributionProvided"
        class="result-panel__note"
        data-testid="historical-cost-note"
      >
        {{
          scheme === "employee"
            ? "历史个人缴费金额未填写，回本年限与个人累计投入只含未来个人缴费（未含历史投入）。"
            : "历史累计缴费金额未填写，回本年限与累计投入只含未来成本（未含历史投入）。"
        }}
      </p>
    </template>

    <ModelCaveats :data-info="dataInfo" :scheme="scheme" />
  </section>

  <p v-else-if="!calcError" class="hint" data-testid="result-hint">填写完整参数后自动计算</p>
</template>
