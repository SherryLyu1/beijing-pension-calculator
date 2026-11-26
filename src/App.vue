<script setup>
import { computed } from "vue";
import { createAppState } from "./app/state.js";
import InputField from "./components/InputField.vue";
import FixedParameter from "./components/FixedParameter.vue";
import { formatCurrency, formatNumber } from "./utils/format.js";

const {
  currentYear,
  inputs,
  growthRate,
  touched,
  activeTab,
  storageError,
  calcError,
  dataInfo,
  validation,
  fieldError,
  markTouched,
  currentAge,
  retirementYear,
  futureYears,
  result,
  reset,
  clearInputs,
} = createAppState();

const showValidationBanner = computed(
  () => !validation.value.ok && Object.keys(touched).length > 0,
);

const inputError = (field) => fieldError(field);

/**
 * 更新输入字段并标记已交互。
 *
 * @param {string} field 字段名。
 * @param {number|null} value 新值。
 * @returns {void}
 */
function updateInput(field, value) {
  inputs[field] = value;
  markTouched(field);
}

/**
 * 更新工资增长率并标记已交互。
 *
 * @param {number|null} value 新值（小数形式，如 0.02）。
 * @returns {void}
 */
function updateGrowthRate(value) {
  growthRate.value = value;
  markTouched("growthRate");
}

const derivedRows = computed(() => [
  { key: "current-year", label: "当前测算年份", value: currentYear, unit: "年" },
  { key: "current-age", label: "当前年龄", value: currentAge.value, unit: "岁" },
  { key: "retirement-year", label: "预计退休年份", value: retirementYear.value, unit: "年" },
  { key: "future-years", label: "距离退休", value: futureYears.value, unit: "年" },
]);
</script>

<template>
  <main class="app">
    <header class="app-header">
      <h1 class="app-header__title">北京灵活就业人员养老金测算工具</h1>
      <p class="app-header__subtitle">
        按历史参保、未来缴费策略与官方工资数据，估算退休后首月养老金与回本年限。
      </p>
      <p class="app-header__badge" data-testid="data-badge">
        数据截至 {{ dataInfo.cutoff }} 年 · 版本 {{ dataInfo.version }} · 最后核验
        {{ dataInfo.lastVerified }}
      </p>
    </header>

    <nav class="tabs" role="tablist" aria-label="页面切换">
      <button
        id="tab-calc"
        class="tabs__button"
        :class="{ 'tabs__button--active': activeTab === 'calc' }"
        type="button"
        role="tab"
        data-testid="tab-calc"
        :aria-selected="activeTab === 'calc'"
        aria-controls="panel-calc"
        @click="activeTab = 'calc'"
      >
        测算
      </button>
      <button
        id="tab-data"
        class="tabs__button"
        :class="{ 'tabs__button--active': activeTab === 'data' }"
        type="button"
        role="tab"
        data-testid="tab-data"
        :aria-selected="activeTab === 'data'"
        aria-controls="panel-data"
        @click="activeTab = 'data'"
      >
        数据与假设
      </button>
      <button
        id="tab-sources"
        class="tabs__button"
        :class="{ 'tabs__button--active': activeTab === 'sources' }"
        type="button"
        role="tab"
        data-testid="tab-sources"
        :aria-selected="activeTab === 'sources'"
        aria-controls="panel-sources"
        @click="activeTab = 'sources'"
      >
        来源与说明
      </button>
    </nav>

    <div v-if="activeTab === 'calc'" id="panel-calc" role="tabpanel" aria-labelledby="tab-calc">
      <div
        v-if="showValidationBanner"
        class="alert alert--error"
        data-testid="validation-banner"
        role="alert"
      >
        <p class="alert__title">请先修正以下输入：</p>
        <ul class="alert__list">
          <li v-for="message in validation.errors" :key="message">{{ message }}</li>
        </ul>
      </div>

      <div v-if="storageError" class="alert alert--error" data-testid="storage-error" role="alert">
        本地保存失败：{{ storageError }}
      </div>

      <div v-if="calcError" class="alert alert--error" data-testid="calc-error" role="alert">
        测算失败：{{ calcError }}
      </div>

      <section class="card">
        <h2 class="card__title">A 基本信息</h2>
        <div class="form-grid">
          <InputField
            id="birth-year"
            label="出生年份"
            :model-value="inputs.birthYear"
            unit="年"
            :error="inputError('birthYear')"
            required
            :min="1900"
            :max="2100"
            :step="1"
            @update:model-value="(value) => updateInput('birthYear', value)"
          />
          <InputField
            id="start-contribution-year"
            label="开始缴费年份"
            :model-value="inputs.startContributionYear"
            unit="年"
            tag="可选"
            description="留空表示从当前年份开始规划。"
            :min="1900"
            :max="2100"
            :step="1"
            @update:model-value="(value) => updateInput('startContributionYear', value)"
          />
          <InputField
            id="retirement-age"
            label="退休年龄"
            :model-value="inputs.retirementAge"
            unit="岁"
            :error="inputError('retirementAge')"
            required
            :min="40"
            :max="70"
            :step="1"
            @update:model-value="(value) => updateInput('retirementAge', value)"
          />
          <InputField
            id="life-expectancy"
            label="预期寿命"
            :model-value="inputs.lifeExpectancy"
            unit="岁"
            :error="inputError('lifeExpectancy')"
            required
            :min="40"
            :max="120"
            :step="1"
            @update:model-value="(value) => updateInput('lifeExpectancy', value)"
          />
        </div>

        <dl class="derived-grid" data-testid="derived-values">
          <div v-for="row in derivedRows" :key="row.key" class="derived-item">
            <dt>{{ row.label }}</dt>
            <dd>
              <span :data-testid="row.key">{{ row.value ?? "—" }}</span>
              <span v-if="row.value != null" class="derived-item__unit">{{ row.unit }}</span>
            </dd>
          </div>
        </dl>
      </section>

      <section class="card">
        <h2 class="card__title">B 历史参保</h2>
        <div class="form-grid">
          <InputField
            id="historical-years"
            label="历史累计缴费年限"
            :model-value="inputs.historicalYears"
            unit="年"
            :error="inputError('historicalYears')"
            required
            :min="0"
            :step="0.5"
            @update:model-value="(value) => updateInput('historicalYears', value)"
          />
          <InputField
            id="historical-index"
            label="历史平均缴费指数"
            :model-value="inputs.historicalIndex"
            :error="inputError('historicalIndex')"
            required
            :min="0"
            :step="0.01"
            @update:model-value="(value) => updateInput('historicalIndex', value)"
          />
          <InputField
            id="account-balance"
            label="当前个人账户累计余额"
            :model-value="inputs.accountBalance"
            unit="元"
            :error="inputError('accountBalance')"
            required
            :min="0"
            :step="0.01"
            @update:model-value="(value) => updateInput('accountBalance', value)"
          />
          <InputField
            id="historical-contribution"
            label="历史累计缴费金额"
            :model-value="inputs.historicalContribution"
            unit="元"
            tag="可选"
            description="留空按 0 计算。"
            :error="inputError('historicalContribution')"
            :min="0"
            :step="0.01"
            @update:model-value="(value) => updateInput('historicalContribution', value)"
          />
        </div>
      </section>

      <section class="card">
        <h2 class="card__title">C 未来缴费策略</h2>
        <div class="form-grid">
          <InputField
            id="coefficient"
            label="未来缴费指数 K"
            :model-value="inputs.coefficient"
            :display-scale="100"
            unit="%"
            :error="inputError('coefficient')"
            required
            :min="60"
            :max="300"
            :step="1"
            description="最低 60%，最高 300%。"
            @update:model-value="(value) => updateInput('coefficient', value)"
          />
          <InputField
            id="growth-rate"
            label="工资年增长率 g"
            :model-value="growthRate"
            :display-scale="100"
            unit="%"
            :error="inputError('growthRate')"
            required
            :min="0"
            :max="20"
            :step="0.1"
            description="用于预测未来缴费工资与计发基数。"
            @update:model-value="updateGrowthRate"
          />
        </div>

        <div class="fixed-grid">
          <FixedParameter
            label="灵活就业缴费比例"
            value="20"
            unit="%"
            source-id="S01"
            description="按缴费基数的 20% 缴纳。"
          />
          <FixedParameter
            label="个人账户划入比例"
            value="8"
            unit="%"
            source-id="S01"
            description="缴费基数的 8% 计入个人账户。"
          />
          <FixedParameter
            label="基础养老金计发比例"
            value="1"
            unit="%"
            source-id="S01"
            description="每满 1 年缴费按 1% 计发。"
          />
          <FixedParameter
            label="个人账户记账利率"
            value="不计算利息"
            source-id="S01"
            description="保守口径，不计个人账户利息。"
          />
        </div>
      </section>

      <div class="actions">
        <button
          type="button"
          class="button button--secondary"
          data-testid="reset-button"
          @click="reset"
        >
          恢复默认
        </button>
        <button
          type="button"
          class="button button--secondary"
          data-testid="clear-button"
          @click="clearInputs"
        >
          清除输入
        </button>
      </div>

      <section v-if="result" class="card result-card" data-testid="result-summary">
        <h2 class="card__title">测算结果</h2>
        <dl class="result-grid">
          <div class="result-item result-item--primary">
            <dt>首月养老金合计</dt>
            <dd>
              <span data-testid="total-pension" :data-value="result.totalPension">
                {{ formatCurrency(result.totalPension) }}
              </span>
            </dd>
          </div>
          <div class="result-item">
            <dt>基础养老金</dt>
            <dd data-testid="basic-pension">{{ formatCurrency(result.basicPension) }}</dd>
          </div>
          <div class="result-item">
            <dt>个人账户养老金</dt>
            <dd data-testid="personal-account-pension">
              {{ formatCurrency(result.personalAccountPension) }}
            </dd>
          </div>
          <div class="result-item">
            <dt>未来缴费成本</dt>
            <dd data-testid="future-cost">{{ formatCurrency(result.futureContributionCost) }}</dd>
          </div>
          <div class="result-item">
            <dt>静态回本年限</dt>
            <dd data-testid="payback-years">{{ formatNumber(result.paybackYears, 2) }} 年</dd>
          </div>
        </dl>
        <p class="result-card__note">
          以上为按月领取的静态估算，不含养老金年度调整与时间价值。完整结果面板将在后续任务中补充。
        </p>
      </section>

      <p v-else class="hint" data-testid="result-hint">填写完整参数后自动计算</p>
    </div>

    <section
      v-else-if="activeTab === 'data'"
      id="panel-data"
      role="tabpanel"
      aria-labelledby="tab-data"
    >
      <div class="card">
        <h2 class="card__title">数据与假设</h2>
        <dl class="meta-grid">
          <div class="meta-item">
            <dt>数据版本</dt>
            <dd>{{ dataInfo.version }}</dd>
          </div>
          <div class="meta-item">
            <dt>数据截止年份</dt>
            <dd>{{ dataInfo.cutoff }} 年</dd>
          </div>
          <div class="meta-item">
            <dt>最后核验日期</dt>
            <dd>{{ dataInfo.lastVerified }}</dd>
          </div>
        </dl>
        <p class="placeholder-text">数据表与高级覆盖将在 Task 13 完成。</p>
      </div>
    </section>

    <section v-else id="panel-sources" role="tabpanel" aria-labelledby="tab-sources">
      <div class="card">
        <h2 class="card__title">来源与说明</h2>
        <p class="placeholder-text">来源页将在 Task 14 完成。</p>
        <p class="field-description">
          正式版本将列出缴费比例、计发比例、计发基数等参数的官方文件标题、文号、发布日期与链接。
        </p>
      </div>
    </section>

    <footer class="app-footer">
      <p>本工具仅用于个人估算，结果不构成任何待遇承诺。所有输入与覆盖仅保存在本机浏览器。</p>
    </footer>
  </main>
</template>
