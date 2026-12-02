<script setup>
import { computed, nextTick, ref } from "vue";
import { createAppState } from "./app/state.js";
import InputField from "./components/InputField.vue";
import FixedParameter from "./components/FixedParameter.vue";
import ResultPanel from "./components/ResultPanel.vue";
import DataAssumptionsPage from "./components/DataAssumptionsPage.vue";
import SourcesPage from "./components/SourcesPage.vue";
import FormulaNotes from "./components/FormulaNotes.vue";
import AnnualDetailTable from "./components/AnnualDetailTable.vue";
import SchemeSelector from "./components/SchemeSelector.vue";
import HeroPanel from "./components/HeroPanel.vue";
import FieldHelp from "./components/FieldHelp.vue";
import GettingStarted from "./components/GettingStarted.vue";
import GlossarySection from "./components/GlossarySection.vue";
import { MODEL_CONFIG } from "./config/modelConfig.js";
import { getSchemeConfig } from "./config/schemeConfig.js";
import { FIELD_HELP } from "./config/fieldHelp.js";

const {
  currentYear,
  inputs,
  growthRate,
  fallbackEnabled,
  wageOverrides,
  touched,
  activeTab,
  storageError,
  overrideError,
  calcError,
  dataInfo,
  wageData,
  validation,
  validationWarnings,
  fieldError,
  markTouched,
  currentAge,
  retirementYear,
  futureYears,
  historicalContributionProvided,
  result,
  reset,
  clearInputs,
  setScheme,
  setFallbackEnabled,
  addWageOverride,
  removeWageOverride,
} = createAppState();

const FIELD_LABELS = {
  scheme: "参保类型",
  currentMonthlyWage: "当前月工资",
  wageGrowthRate: "个人工资年增长率",
  birthYear: "出生年份",
  retirementAge: "退休年龄",
  lifeExpectancy: "预期寿命",
  historicalYears: "历史缴费年限",
  historicalIndex: "历史平均缴费指数",
  accountBalance: "当前账户余额",
  historicalContribution: "历史缴费金额",
  coefficient: "未来缴费系数K",
  growthRate: "增长率",
};

/**
 * 获取字段当前值；growthRate 是顶层状态，不在 inputs 内。
 *
 * @param {string} field 字段名。
 * @returns {unknown} 字段当前值。
 */
function fieldValue(field) {
  return field === "growthRate" ? growthRate.value : inputs[field];
}

/**
 * 只展示用户已交互或已有值的字段错误，避免空表单初次加载即提示大量错误。
 * 消息带中文字段名，便于定位。
 */
const bannerIssues = computed(() => {
  const seen = new Set();
  const items = [];

  for (const issue of validation.value.issues) {
    const field = issue.path[0];
    const hasField = field != null;
    if (hasField && !(touched[field] || fieldValue(field) != null)) {
      continue;
    }
    // 同一字段只展示第一条错误：校验层把跨字段原因排在 schema 错误之前，
    // 因此保留的是更直接的提示（例如“退休年龄必须大于当前年龄”）。
    // 根路径错误没有字段名，也必须展示，并单独分组。
    const key = hasField ? String(field) : "root";
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    const label = hasField ? (FIELD_LABELS[field] ?? key) : "";
    items.push({
      key,
      text: hasField ? `${label}：${issue.message}` : issue.message,
    });
  }

  return items;
});

const showValidationBanner = computed(() => !validation.value.ok && bannerIssues.value.length > 0);
const showValidationWarnings = computed(
  () => validation.value.ok && validationWarnings.value.length > 0,
);

/**
 * 首屏 CTA：滚动到第一个输入并聚焦。
 *
 * @returns {void}
 */
function focusFirstInput() {
  const input = document.getElementById("birth-year");
  if (!input) {
    return;
  }
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  input.scrollIntoView?.({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
  input.focus({ preventScroll: true });
}

const fixedRates = computed(() => {
  const config = getSchemeConfig(inputs.scheme);
  return {
    personal: Math.round(config.personalContributionRate * 100),
    employer: Math.round(config.employerContributionRate * 100),
    account: Math.round(config.accountAllocationRate * 100),
    basic: Math.round(MODEL_CONFIG.basicPensionRate * 100),
  };
});

/**
 * 点击任意「依据 Sxx」引用时切到来源页，并聚焦/滚动到对应来源。
 *
 * 引用组件分散在固定参数、模型说明和公式里，统一在 main 上做事件委托，
 * 避免逐层传递回调。
 *
 * @param {MouseEvent} event 点击事件。
 * @returns {void}
 */
function handleSourceLinkClick(event) {
  const target = event.target;
  if (!(target instanceof Element)) {
    return;
  }
  const link = target.closest("a[data-source-link]");
  if (!link) {
    return;
  }
  const href = link.getAttribute("href") ?? "";
  if (!href.startsWith("#source-")) {
    return;
  }
  event.preventDefault();
  activeTab.value = "sources";
  nextTick(() => {
    const source = document.getElementById(href.slice(1));
    if (!source) {
      return;
    }
    source.focus({ preventScroll: true });
    source.scrollIntoView?.({ block: "start" });
  });
}

const tabOrder = ["calc", "data", "sources"];
const tabCalc = ref(null);
const tabData = ref(null);
const tabSources = ref(null);
const tabRefs = { calc: tabCalc, data: tabData, sources: tabSources };

/**
 * 标签页键盘导航：左右方向键切换，Home/End 跳到首尾。
 *
 * @param {KeyboardEvent} event 键盘事件。
 * @returns {void}
 */
function onTabKeydown(event) {
  const currentIndex = tabOrder.indexOf(activeTab.value);
  let nextIndex;

  if (event.key === "ArrowRight") {
    nextIndex = (currentIndex + 1) % tabOrder.length;
  } else if (event.key === "ArrowLeft") {
    nextIndex = (currentIndex - 1 + tabOrder.length) % tabOrder.length;
  } else if (event.key === "Home") {
    nextIndex = 0;
  } else if (event.key === "End") {
    nextIndex = tabOrder.length - 1;
  } else {
    return;
  }

  event.preventDefault();
  activeTab.value = tabOrder[nextIndex];
  nextTick(() => tabRefs[activeTab.value].value?.focus());
}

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
  <main class="app" @click="handleSourceLinkClick">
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
        ref="tabCalc"
        class="tabs__button"
        :class="{ 'tabs__button--active': activeTab === 'calc' }"
        type="button"
        role="tab"
        data-testid="tab-calc"
        :aria-selected="activeTab === 'calc'"
        :tabindex="activeTab === 'calc' ? 0 : -1"
        aria-controls="panel-calc"
        @click="activeTab = 'calc'"
        @keydown="onTabKeydown"
      >
        测算
      </button>
      <button
        id="tab-data"
        ref="tabData"
        class="tabs__button"
        :class="{ 'tabs__button--active': activeTab === 'data' }"
        type="button"
        role="tab"
        data-testid="tab-data"
        :aria-selected="activeTab === 'data'"
        :tabindex="activeTab === 'data' ? 0 : -1"
        aria-controls="panel-data"
        @click="activeTab = 'data'"
        @keydown="onTabKeydown"
      >
        数据与假设
      </button>
      <button
        id="tab-sources"
        ref="tabSources"
        class="tabs__button"
        :class="{ 'tabs__button--active': activeTab === 'sources' }"
        type="button"
        role="tab"
        data-testid="tab-sources"
        :aria-selected="activeTab === 'sources'"
        :tabindex="activeTab === 'sources' ? 0 : -1"
        aria-controls="panel-sources"
        @click="activeTab = 'sources'"
        @keydown="onTabKeydown"
      >
        来源与说明
      </button>
    </nav>

    <div
      v-show="activeTab === 'calc'"
      id="panel-calc"
      role="tabpanel"
      tabindex="0"
      aria-labelledby="tab-calc"
    >
      <HeroPanel @start="focusFirstInput" />

      <div
        v-if="showValidationBanner"
        class="alert alert--error"
        data-testid="validation-banner"
        role="alert"
      >
        <p class="alert__title">请先修正以下输入：</p>
        <ul class="alert__list">
          <li v-for="issue in bannerIssues" :key="issue.key">{{ issue.text }}</li>
        </ul>
      </div>

      <div
        v-if="showValidationWarnings"
        class="alert alert--warning"
        data-testid="validation-warnings"
        role="status"
      >
        <p class="alert__title">请核对以下信息（不影响测算）：</p>
        <ul class="alert__list">
          <li v-for="(warning, index) in validationWarnings" :key="index">
            {{ warning.message }}
          </li>
        </ul>
      </div>

      <div v-if="storageError" class="alert alert--error" data-testid="storage-error" role="alert">
        本地保存失败：{{ storageError }}
      </div>

      <div v-if="calcError" class="alert alert--error" data-testid="calc-error" role="alert">
        测算失败：{{ calcError }}
      </div>

      <SchemeSelector :model-value="inputs.scheme" @update:model-value="setScheme" />

      <section class="card">
        <h2 class="card__title">A 基本信息</h2>
        <p class="section-intro">
          先填出生年份和退休计划，系统会推算当前年龄、退休年份和未来缴费年限。
        </p>
        <div class="form-grid">
          <div class="field-with-help">
            <InputField
              id="birth-year"
              help-id="birth-year-help"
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
            <FieldHelp
              id="birth-year-help"
              :help="FIELD_HELP.birthYear"
              test-id="birth-year-help"
            />
          </div>
          <div class="field-with-help">
            <InputField
              id="start-contribution-year"
              help-id="start-contribution-year-help"
              label="开始缴费年份"
              :model-value="inputs.startContributionYear"
              unit="年"
              tag="可选"
              optional
              :error="inputError('startContributionYear')"
              :min="1900"
              :max="2100"
              :step="1"
              @update:model-value="(value) => updateInput('startContributionYear', value)"
            />
            <FieldHelp
              id="start-contribution-year-help"
              :help="FIELD_HELP.startContributionYear"
              test-id="start-contribution-year-help"
            />
          </div>
          <div class="field-with-help">
            <InputField
              id="retirement-age"
              help-id="retirement-age-help"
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
            <FieldHelp
              id="retirement-age-help"
              :help="FIELD_HELP.retirementAge"
              test-id="retirement-age-help"
            />
          </div>
          <div class="field-with-help">
            <InputField
              id="life-expectancy"
              help-id="life-expectancy-help"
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
            <FieldHelp
              id="life-expectancy-help"
              :help="FIELD_HELP.lifeExpectancy"
              test-id="life-expectancy-help"
            />
          </div>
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

      <GettingStarted />

      <section class="card">
        <h2 class="card__title">B 历史参保</h2>
        <p class="section-intro">
          从个人权益记录单抄录历史年限、平均指数和账户余额；不知道的可以先估，之后再改。
        </p>
        <div class="form-grid">
          <div class="field-with-help">
            <InputField
              id="historical-years"
              help-id="historical-years-help"
              label="历史累计缴费年限"
              :model-value="inputs.historicalYears"
              unit="年"
              :error="inputError('historicalYears')"
              required
              :min="0"
              :step="0.5"
              @update:model-value="(value) => updateInput('historicalYears', value)"
            />
            <FieldHelp
              id="historical-years-help"
              :help="FIELD_HELP.historicalYears"
              test-id="historical-years-help"
            />
          </div>
          <div class="field-with-help">
            <InputField
              id="historical-index"
              help-id="historical-index-help"
              label="历史平均缴费指数"
              :model-value="inputs.historicalIndex"
              :error="inputError('historicalIndex')"
              required
              :min="0"
              :step="0.01"
              @update:model-value="(value) => updateInput('historicalIndex', value)"
            />
            <FieldHelp
              id="historical-index-help"
              :help="FIELD_HELP.historicalIndex"
              test-id="historical-index-help"
            />
          </div>
          <div class="field-with-help">
            <InputField
              id="account-balance"
              help-id="account-balance-help"
              label="当前个人账户累计余额"
              :model-value="inputs.accountBalance"
              unit="元"
              :error="inputError('accountBalance')"
              required
              :min="0"
              :step="0.01"
              @update:model-value="(value) => updateInput('accountBalance', value)"
            />
            <FieldHelp
              id="account-balance-help"
              :help="FIELD_HELP.accountBalance"
              test-id="account-balance-help"
            />
          </div>
          <div class="field-with-help">
            <InputField
              id="historical-contribution"
              help-id="historical-contribution-help"
              :label="inputs.scheme === 'employee' ? '历史个人累计缴费金额' : '历史累计缴费金额'"
              :model-value="inputs.historicalContribution"
              unit="元"
              tag="可选"
              optional
              :description="
                inputs.scheme === 'employee'
                  ? '历史个人累计缴费金额，只用于个人累计投入和回本年限，不影响养老金；留空按 0 计算。'
                  : '只用于累计投入和回本年限，不影响养老金金额；留空按 0 计算。'
              "
              :error="inputError('historicalContribution')"
              :min="0"
              :step="0.01"
              @update:model-value="(value) => updateInput('historicalContribution', value)"
            />
            <FieldHelp
              id="historical-contribution-help"
              :help="FIELD_HELP.historicalContribution"
              test-id="historical-contribution-help"
            />
          </div>
        </div>
      </section>

      <section class="card">
        <h2 class="card__title">C 未来缴费策略</h2>
        <p class="section-intro">设置未来缴费指数或工资基数，以及增长率；结果会随输入自动更新。</p>
        <div class="form-grid">
          <div v-if="inputs.scheme === 'flexible'" class="field-with-help">
            <InputField
              id="coefficient"
              help-id="coefficient-help"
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
            <FieldHelp
              id="coefficient-help"
              :help="FIELD_HELP.coefficient"
              test-id="coefficient-help"
            />
          </div>
          <template v-else>
            <div class="field-with-help">
              <InputField
                id="current-monthly-wage"
                help-id="current-monthly-wage-help"
                label="当前月工资"
                :model-value="inputs.currentMonthlyWage"
                unit="元/月"
                :error="inputError('currentMonthlyWage')"
                required
                :min="0.01"
                :step="0.01"
                description="按当年社平工资的 60%–300% 封顶后作为缴费基数。"
                @update:model-value="(value) => updateInput('currentMonthlyWage', value)"
              />
              <FieldHelp
                id="current-monthly-wage-help"
                :help="FIELD_HELP.currentMonthlyWage"
                test-id="current-monthly-wage-help"
              />
            </div>
            <div class="field-with-help">
              <InputField
                id="wage-growth-rate"
                help-id="wage-growth-rate-help"
                label="个人工资年增长率"
                :model-value="inputs.wageGrowthRate"
                :display-scale="100"
                unit="%"
                :error="inputError('wageGrowthRate')"
                required
                :min="0"
                :max="20"
                :step="0.1"
                description="用于预测未来个人工资和缴费基数。"
                @update:model-value="(value) => updateInput('wageGrowthRate', value)"
              />
              <FieldHelp
                id="wage-growth-rate-help"
                :help="FIELD_HELP.wageGrowthRate"
                test-id="wage-growth-rate-help"
              />
            </div>
          </template>
          <div class="field-with-help">
            <InputField
              id="growth-rate"
              help-id="growth-rate-help"
              :label="inputs.scheme === 'employee' ? '社平工资年增长率 g' : '工资年增长率 g'"
              :model-value="growthRate"
              :display-scale="100"
              unit="%"
              :error="inputError('growthRate')"
              required
              :min="0"
              :max="20"
              :step="0.1"
              :description="
                inputs.scheme === 'employee'
                  ? '用于预测未来社平工资和计发基数。'
                  : '用于预测未来缴费工资与计发基数。'
              "
              @update:model-value="updateGrowthRate"
            />
            <FieldHelp
              id="growth-rate-help"
              :help="FIELD_HELP.growthRate"
              test-id="growth-rate-help"
            />
          </div>
        </div>

        <div class="fixed-grid" data-testid="fixed-parameters">
          <FixedParameter
            :label="inputs.scheme === 'employee' ? '个人缴费比例' : '灵活就业缴费比例'"
            :value="fixedRates.personal"
            unit="%"
            source-id="S01"
            :description="`按缴费基数的 ${fixedRates.personal}% 缴纳。`"
          />
          <FixedParameter
            v-if="inputs.scheme === 'employee'"
            label="单位缴费比例"
            :value="fixedRates.employer"
            unit="%"
            source-id="S03"
            :description="`单位按缴费基数的 ${fixedRates.employer}% 缴纳，不进入个人账户。`"
          />
          <FixedParameter
            label="个人账户划入比例"
            :value="fixedRates.account"
            unit="%"
            source-id="S01"
            :description="`缴费基数的 ${fixedRates.account}% 计入个人账户。`"
          />
          <FixedParameter
            label="基础养老金计发比例"
            :value="fixedRates.basic"
            unit="%"
            source-id="S01"
            :description="`每满 1 年缴费按 ${fixedRates.basic}% 计发。`"
          />
          <FixedParameter
            label="个人账户记账利率"
            value="不计算利息"
            source-id="模型简化"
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

      <ResultPanel
        :result="result"
        :historical-contribution-provided="historicalContributionProvided"
        :data-info="dataInfo"
        :calc-error="calcError"
        :scheme="inputs.scheme"
      />

      <AnnualDetailTable
        v-if="result"
        :rows="result.annualRows"
        :coefficient="inputs.coefficient"
        :scheme="inputs.scheme"
        :pending="result.pending"
        :missing-years="result.missingYears ?? []"
      />

      <GlossarySection />

      <FormulaNotes :scheme="inputs.scheme" />
    </div>

    <section
      v-show="activeTab === 'data'"
      id="panel-data"
      role="tabpanel"
      tabindex="0"
      aria-labelledby="tab-data"
    >
      <DataAssumptionsPage
        :data-info="dataInfo"
        :wage-data="wageData"
        :overrides="wageOverrides"
        :current-year="currentYear"
        :error="overrideError"
        :fallback-enabled="fallbackEnabled"
        @add-override="addWageOverride"
        @remove-override="removeWageOverride"
        @update:fallback-enabled="setFallbackEnabled"
      />
    </section>

    <section
      v-show="activeTab === 'sources'"
      id="panel-sources"
      role="tabpanel"
      tabindex="0"
      aria-labelledby="tab-sources"
    >
      <SourcesPage />
    </section>

    <footer class="app-footer">
      <p>本工具仅用于个人估算，结果不构成任何待遇承诺。所有输入与覆盖仅保存在本机浏览器。</p>
      <p>
        <a href="#source-S01" data-source-link class="source-citation">数据与政策来源</a>
      </p>
    </footer>
  </main>
</template>
