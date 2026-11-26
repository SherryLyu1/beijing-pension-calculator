<script setup>
import { computed } from "vue";
import { mergeWageData, SOURCE } from "../calculator/wageForecast.js";
import { formatNumber } from "../utils/format.js";
import DataSourceBadge from "./DataSourceBadge.vue";

const props = defineProps({
  wageData: { type: Array, default: () => [] },
  overrides: { type: Array, default: () => [] },
});

/**
 * 合并内置数据与用户覆盖，供只读表格展示。
 *
 * 覆盖优先于内置数据；只覆盖某一口径时，另一口径保留内置值。
 * 覆盖行的来源说明不用内置官方来源，避免把假设值误认为官方数据。
 */
const rows = computed(() =>
  mergeWageData(props.wageData, props.overrides).map((record) => {
    const isOverride = record.sourceType === SOURCE.OVERRIDE;
    return {
      ...record,
      sourceText: isOverride
        ? record.remark
          ? `用户覆盖：${record.remark}`
          : "用户覆盖（假设分析）"
        : (record.source ?? "—"),
      sourceUrl: isOverride ? null : (record.sourceUrl ?? null),
      badgeSource: isOverride ? SOURCE.OVERRIDE : SOURCE.BUILTIN,
    };
  }),
);

/**
 * 缺失的数值与链接统一显示破折号。
 *
 * @param {unknown} value 待展示值。
 * @returns {string} 展示文本。
 */
function displayText(value) {
  return value == null || value === "" ? "—" : String(value);
}
</script>

<template>
  <div class="wage-table-wrapper">
    <table class="wage-table" data-testid="wage-data-table">
      <thead>
        <tr>
          <th scope="col">年度</th>
          <th scope="col">缴费口径（元/月）</th>
          <th scope="col">待遇口径（元/月）</th>
          <th scope="col">数据来源</th>
          <th scope="col">来源链接</th>
          <th scope="col">最近更新</th>
          <th scope="col">数据源标识</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.year" :data-testid="`wage-data-row-${row.year}`">
          <td>{{ row.year }}</td>
          <td class="wage-table__number">{{ formatNumber(row.contributionWage, 2) }}</td>
          <td class="wage-table__number">{{ formatNumber(row.pensionBase, 2) }}</td>
          <td class="wage-table__source">{{ row.sourceText }}</td>
          <td>
            <a
              v-if="row.sourceUrl"
              :href="row.sourceUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="wage-table__link"
            >
              查看来源
            </a>
            <span v-else>—</span>
          </td>
          <td>{{ displayText(row.updatedAt) }}</td>
          <td>
            <DataSourceBadge :source="row.badgeSource" />
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
