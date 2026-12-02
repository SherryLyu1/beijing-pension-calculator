<script setup>
import { computed } from "vue";
import WageDataTable from "./WageDataTable.vue";
import OverrideEditor from "./OverrideEditor.vue";
import DataSourceBadge from "./DataSourceBadge.vue";

const props = defineProps({
  dataInfo: { type: Object, default: () => ({}) },
  wageData: { type: Array, default: () => [] },
  overrides: { type: Array, default: () => [] },
  currentYear: { type: Number, default: null },
  error: { type: String, default: "" },
  fallbackEnabled: { type: Boolean, default: true },
});

const emit = defineEmits(["add-override", "remove-override", "update:fallback-enabled"]);

const info = computed(() => props.dataInfo ?? {});

/** 内置数据截止年份落后当前测算年份 2 年及以上时提示数据可能过期。 */
const isStale = computed(
  () =>
    Number.isFinite(props.currentYear) &&
    Number.isFinite(info.value.cutoff) &&
    props.currentYear - info.value.cutoff >= 2,
);

const cutoffText = computed(() =>
  Number.isFinite(info.value.cutoff) ? `${info.value.cutoff} 年` : "—",
);
const versionText = computed(() => info.value.version ?? "—");
const lastVerifiedText = computed(() => info.value.lastVerified ?? "—");
</script>

<template>
  <div class="data-assumptions" data-testid="data-assumptions-page">
    <section class="card">
      <h2 class="card__title">数据与假设</h2>
      <dl class="meta-grid">
        <div class="meta-item">
          <dt>数据版本</dt>
          <dd data-testid="data-version">{{ versionText }}</dd>
        </div>
        <div class="meta-item">
          <dt>数据截止年份</dt>
          <dd data-testid="data-cutoff">{{ cutoffText }}</dd>
        </div>
        <div class="meta-item">
          <dt>最后核验日期</dt>
          <dd data-testid="data-last-verified">{{ lastVerifiedText }}</dd>
        </div>
      </dl>

      <p v-if="isStale" class="alert alert--warning" data-testid="data-stale-warning" role="status">
        内置数据可能过期，请检查新版本
      </p>

      <p class="field-description">
        内置数据由项目维护者随版本更新；普通用户无需编辑工资数据。需要做假设分析时，可使用下方的高级覆盖。
      </p>

      <div class="source-legend" data-testid="source-legend">
        <p class="source-legend__title">数据来源标识</p>
        <ul>
          <li><DataSourceBadge source="builtin" /><span>内置官方：来自官方通告</span></li>
          <li><DataSourceBadge source="override" /><span>用户覆盖：本地假设分析</span></li>
          <li><DataSourceBadge source="forecast" /><span>系统预测：按增长率 g 推算</span></li>
          <li>
            <DataSourceBadge source="approximate" /><span>近似回退：缺少锚点时借用另一口径</span>
          </li>
        </ul>
      </div>

      <div class="fallback-toggle" data-testid="fallback-toggle">
        <label>
          <input
            type="checkbox"
            :checked="fallbackEnabled"
            @change="emit('update:fallback-enabled', $event.target.checked)"
          />
          允许近似回退
        </label>
        <p class="field-description">
          开启时，缺少锚点会用另一口径近似；关闭后，缺少缴费口径或计发基数的年份显示「待确认」，不再静默推算。
        </p>
      </div>
    </section>

    <section class="card">
      <h2 class="card__title">年度工资数据</h2>
      <WageDataTable :wage-data="wageData" :overrides="overrides" />
    </section>

    <section class="card">
      <h2 class="card__title">高级覆盖</h2>
      <OverrideEditor
        :overrides="overrides"
        :error="error"
        @add-override="emit('add-override', $event)"
        @remove-override="emit('remove-override', $event)"
      />
    </section>
  </div>
</template>
