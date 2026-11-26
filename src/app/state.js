import { computed, reactive, ref, toRaw, watch } from "vue";
import { calculateScenario } from "../calculator/scenario.js";
import { validateInputs } from "../calculator/validation.js";
import { clearState, loadState, saveState } from "../data/storage.js";
import { WAGE_DATA, WAGE_DATA_LAST_VERIFIED, WAGE_DATA_VERSION } from "../data/wageData.js";

/** 默认缴费指数（K）。 */
const DEFAULT_COEFFICIENT = 0.6;

/** 默认工资年增长率（g）。 */
const DEFAULT_GROWTH_RATE = 0.02;

/**
 * 返回一份全新的用户输入默认值。
 *
 * 除缴费指数默认 60% 外，其余字段默认留空，避免在用户未填写时静默计算。
 * growthRate 是顶层权威值，不属于 inputs。
 *
 * @returns {object} 默认输入对象。
 */
function defaultInputs() {
  return {
    birthYear: null,
    startContributionYear: null,
    retirementAge: null,
    lifeExpectancy: null,
    historicalYears: null,
    historicalIndex: null,
    accountBalance: null,
    historicalContribution: null,
    coefficient: DEFAULT_COEFFICIENT,
  };
}

/**
 * 从已保存的 inputs 中提取界面认识的字段；缺失字段回退为 null（缴费指数回退 60%）。
 *
 * @param {object} savedInputs 本地存储中的部分输入。
 * @returns {object} 完整输入对象。
 */
function restoreInputs(savedInputs) {
  const defaults = defaultInputs();
  const restored = {};
  for (const key of Object.keys(defaults)) {
    const saved = savedInputs[key];
    if (saved === undefined) {
      restored[key] = defaults[key];
    } else {
      restored[key] = saved === "" ? null : saved;
    }
  }
  return restored;
}

/**
 * 判断值是否为整数。
 *
 * @param {unknown} value 待判断值。
 * @returns {boolean} 是否为整数。
 */
function isInteger(value) {
  return Number.isInteger(value);
}

/**
 * 创建页面状态。每次调用都会读取一次本地存储并新建全部响应式数据，
 * 因此测试可以在挂载前伪造系统时间。
 *
 * @param {object} [options]
 * @param {number} [options.currentYear] 当前测算年份，默认取系统年份。
 * @returns {object} App 需要的状态、派生值与操作函数。
 */
export function createAppState({ currentYear = new Date().getFullYear() } = {}) {
  const saved = loadState();

  const inputs = reactive(restoreInputs(saved.inputs));
  const growthRate = ref(saved.growthRate ?? DEFAULT_GROWTH_RATE);
  const wageOverrides = ref(saved.wageOverrides ?? []);
  const touched = reactive({});
  const activeTab = ref("calc");
  const storageError = ref("");

  const dataInfo = {
    version: WAGE_DATA_VERSION,
    cutoff: WAGE_DATA.reduce((max, record) => Math.max(max, record.year), 0),
    lastVerified: WAGE_DATA_LAST_VERIFIED,
  };

  /**
   * 校验当前输入。growthRate 是独立的顶层值，不在 inputs 内重复保存。
   *
   * 这里展开响应式代理本身而不是 toRaw(inputs)：展开会读取每个字段并建立依赖，
   * 输入变化时计算属性才会重新执行。
   */
  const validation = computed(() =>
    validateInputs({
      ...inputs,
      growthRate: growthRate.value,
      currentYear,
      historicalContribution: inputs.historicalContribution ?? undefined,
    }),
  );

  /** 按字段路径取第一条错误信息，供字段级提示使用。 */
  const errorsByPath = computed(() => {
    const map = {};
    for (const issue of validation.value.issues) {
      const key = issue.path[0];
      if (key != null && map[key] === undefined) {
        map[key] = issue.message;
      }
    }
    return map;
  });

  /**
   * 返回字段错误；只有用户与该字段交互过才展示，避免初始加载即报错。
   *
   * @param {string} field 字段名。
   * @returns {string} 错误信息；无错误或未交互时为空字符串。
   */
  function fieldError(field) {
    return touched[field] ? (errorsByPath.value[field] ?? "") : "";
  }

  /**
   * 标记字段已交互。
   *
   * @param {string} field 字段名。
   * @returns {void}
   */
  function markTouched(field) {
    touched[field] = true;
  }

  /** 当前年龄；未填写整数出生年份时为 null。 */
  const currentAge = computed(() =>
    isInteger(inputs.birthYear) ? currentYear - inputs.birthYear : null,
  );

  /** 退休年份；出生年份与退休年龄均为整数时才计算。 */
  const retirementYear = computed(() =>
    isInteger(inputs.birthYear) && isInteger(inputs.retirementAge)
      ? inputs.birthYear + inputs.retirementAge
      : null,
  );

  /** 距离退休的未来年限。 */
  const futureYears = computed(() =>
    retirementYear.value == null ? null : retirementYear.value - currentYear,
  );

  /**
   * 完整测算。校验失败时返回空结果；计算异常被捕获为错误消息，
   * 保证界面不会因单个场景异常而崩溃。
   */
  const calculation = computed(() => {
    if (!validation.value.ok) {
      return { result: null, error: "" };
    }
    try {
      const result = calculateScenario({
        ...validation.value.value,
        currentYear,
        wageData: WAGE_DATA,
        overrides: wageOverrides.value,
        fallbackEnabled: true,
      });
      return { result, error: "" };
    } catch (error) {
      return { result: null, error: error instanceof Error ? error.message : String(error) };
    }
  });

  const result = computed(() => calculation.value.result);
  const calcError = computed(() => calculation.value.error);

  watch(
    [inputs, growthRate, wageOverrides],
    () => {
      try {
        saveState({
          inputs: { ...toRaw(inputs) },
          wageOverrides: toRaw(wageOverrides.value),
          growthRate: growthRate.value,
        });
        storageError.value = "";
      } catch (error) {
        storageError.value = error instanceof Error ? error.message : String(error);
      }
    },
    { deep: true },
  );

  /**
   * 恢复默认：删除本地存储并清空全部输入、增长率与覆盖记录。
   *
   * @returns {void}
   */
  function reset() {
    clearState();
    Object.assign(inputs, defaultInputs());
    growthRate.value = DEFAULT_GROWTH_RATE;
    wageOverrides.value = [];
    for (const key of Object.keys(touched)) {
      delete touched[key];
    }
    storageError.value = "";
  }

  /**
   * 清除输入但保留工资覆盖记录。
   *
   * @returns {void}
   */
  function clearInputs() {
    Object.assign(inputs, defaultInputs());
    growthRate.value = DEFAULT_GROWTH_RATE;
    for (const key of Object.keys(touched)) {
      delete touched[key];
    }
  }

  return {
    currentYear,
    inputs,
    growthRate,
    wageOverrides,
    touched,
    activeTab,
    storageError,
    calcError,
    dataInfo,
    validation,
    errorsByPath,
    fieldError,
    markTouched,
    currentAge,
    retirementYear,
    futureYears,
    calculation,
    result,
    reset,
    clearInputs,
  };
}
