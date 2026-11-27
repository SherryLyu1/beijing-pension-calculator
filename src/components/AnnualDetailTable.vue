<script setup>
import { computed } from "vue";
import DataSourceBadge from "./DataSourceBadge.vue";
import { formatNumber } from "../utils/format.js";

const props = defineProps({
  rows: { type: Array, default: () => [] },
  coefficient: { type: Number, default: null },
});

/**
 * 年度明细展示行。
 *
 * 缴费基数、成本、账户新增全部使用缴费口径；计发基数单独展示，避免混用。
 * 累计值在这里按行累加，与汇总结果使用同一批 annualRows。
 */
const displayRows = computed(() => {
  let cumulativeCost = 0;
  let cumulativeAccount = 0;
  return props.rows.map((row) => {
    const contributionBase =
      Number.isFinite(props.coefficient) && Number.isFinite(row.contributionWage)
        ? row.contributionWage * props.coefficient
        : null;
    cumulativeCost += row.annualCost ?? 0;
    cumulativeAccount += row.annualAccountIncrease ?? 0;
    return {
      ...row,
      contributionBase,
      cumulativeCost,
      cumulativeAccount,
      sourceText:
        row.sourceType === "override"
          ? row.remark
            ? `用户覆盖：${row.remark}`
            : "用户覆盖（假设分析）"
          : row.source
            ? row.source
            : "按增长率 g 预测",
    };
  });
});

const coefficientText = computed(() =>
  Number.isFinite(props.coefficient) ? `${formatNumber(props.coefficient * 100, 1)}%` : "—",
);
</script>

<template>
  <section v-if="rows.length" class="card annual-detail" data-testid="annual-detail">
    <h2 class="card__title">年度计算明细</h2>
    <p class="field-description">
      以下逐年展示未来缴费年度的缴费口径、计发基数、缴费成本和个人账户新增。缴费基数、成本与账户新增使用缴费口径；计发基数仅用于待遇计算。
    </p>

    <div class="annual-detail__table-wrapper">
      <table class="annual-table" data-testid="annual-table">
        <thead>
          <tr>
            <th scope="col">年度</th>
            <th scope="col">缴费口径（元/月）</th>
            <th scope="col">计发基数（元/月）</th>
            <th scope="col">数据来源</th>
            <th scope="col">K</th>
            <th scope="col">缴费基数（元/月）</th>
            <th scope="col">年缴费成本（元）</th>
            <th scope="col">账户新增基数（元/月）</th>
            <th scope="col">账户年新增（元）</th>
            <th scope="col">累计成本（元）</th>
            <th scope="col">累计账户新增（元）</th>
            <th scope="col">来源说明</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in displayRows" :key="row.year" :data-testid="`annual-row-${row.year}`">
            <td>{{ row.year }}</td>
            <td class="annual-table__number">{{ formatNumber(row.contributionWage, 2) }}</td>
            <td class="annual-table__number">{{ formatNumber(row.pensionBase, 2) }}</td>
            <td>
              <div class="annual-table__badges">
                <span v-if="row.contributionSource">
                  <span class="annual-table__badge-label">缴费</span>
                  <DataSourceBadge :source="row.contributionSource" />
                </span>
                <span v-if="row.pensionSource">
                  <span class="annual-table__badge-label">待遇</span>
                  <DataSourceBadge :source="row.pensionSource" />
                </span>
              </div>
            </td>
            <td>{{ coefficientText }}</td>
            <td class="annual-table__number">{{ formatNumber(row.contributionBase, 2) }}</td>
            <td class="annual-table__number">{{ formatNumber(row.annualCost, 2) }}</td>
            <td class="annual-table__number">{{ formatNumber(row.contributionBase, 2) }}</td>
            <td class="annual-table__number">
              {{ formatNumber(row.annualAccountIncrease, 2) }}
            </td>
            <td class="annual-table__number">{{ formatNumber(row.cumulativeCost, 2) }}</td>
            <td class="annual-table__number">{{ formatNumber(row.cumulativeAccount, 2) }}</td>
            <td class="annual-table__source">{{ row.sourceText }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <ul class="annual-cards" data-testid="annual-cards">
      <li
        v-for="row in displayRows"
        :key="row.year"
        class="annual-card"
        :data-testid="`annual-card-${row.year}`"
      >
        <div class="annual-card__head">
          <h3 class="annual-card__year">{{ row.year }} 年</h3>
          <div class="annual-card__badges">
            <DataSourceBadge v-if="row.contributionSource" :source="row.contributionSource" />
            <DataSourceBadge v-if="row.pensionSource" :source="row.pensionSource" />
          </div>
        </div>
        <dl class="annual-card__grid">
          <div>
            <dt>缴费口径</dt>
            <dd>{{ formatNumber(row.contributionWage, 2) }} 元/月</dd>
          </div>
          <div>
            <dt>计发基数</dt>
            <dd>{{ formatNumber(row.pensionBase, 2) }} 元/月</dd>
          </div>
          <div>
            <dt>缴费基数</dt>
            <dd>{{ formatNumber(row.contributionBase, 2) }} 元/月</dd>
          </div>
          <div>
            <dt>K</dt>
            <dd>{{ coefficientText }}</dd>
          </div>
          <div>
            <dt>年缴费成本</dt>
            <dd>{{ formatNumber(row.annualCost, 2) }} 元</dd>
          </div>
          <div>
            <dt>账户年新增</dt>
            <dd>{{ formatNumber(row.annualAccountIncrease, 2) }} 元</dd>
          </div>
          <div>
            <dt>累计成本</dt>
            <dd>{{ formatNumber(row.cumulativeCost, 2) }} 元</dd>
          </div>
          <div>
            <dt>累计账户新增</dt>
            <dd>{{ formatNumber(row.cumulativeAccount, 2) }} 元</dd>
          </div>
        </dl>
        <p class="annual-card__source">来源：{{ row.sourceText }}</p>
      </li>
    </ul>
  </section>
</template>
