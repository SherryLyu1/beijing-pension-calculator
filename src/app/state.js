import { computed, nextTick, reactive, ref, toRaw, watch } from "vue";
import { calculateScenario } from "../calculator/scenario.js";
import { validateInputs } from "../calculator/validation.js";
import { clearState, loadState, saveState, validateWageOverride } from "../data/storage.js";
import { WAGE_DATA, WAGE_DATA_LAST_VERIFIED, WAGE_DATA_VERSION } from "../data/wageData.js";
import { MODEL_CONFIG } from "../config/modelConfig.js";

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
    scheme: "flexible",
    birthYear: null,
    startContributionYear: null,
    retirementAge: null,
    lifeExpectancy: null,
    historicalYears: null,
    historicalIndex: null,
    accountBalance: null,
    historicalContribution: null,
    coefficient: DEFAULT_COEFFICIENT,
    currentMonthlyWage: null,
    wageGrowthRate: DEFAULT_GROWTH_RATE,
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
 * 判断工资增长率是否在可保存范围内（0–20%）。
 *
 * @param {unknown} value 待判断值。
 * @returns {boolean} 是否为有限且有效的增长率。
 */
function isValidGrowthRate(value) {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= MODEL_CONFIG.growthRateMin &&
    value <= MODEL_CONFIG.growthRateMax
  );
}

/**
 * 仅开发环境启用的黄金夹具模式。
 *
 * E2E 通过 `?fixture=golden` 加载与 `tests/fixtures/golden-case.json` 一致的
 * 2026 年工资数据，避免把测试夹具打进生产逻辑；生产构建中 `import.meta.env.DEV`
 * 为 false，整个分支会被移除。
 *
 * @returns {{ currentYear: number, wageData: object[] }|null} 夹具；未启用时返回 null。
 */
function readGoldenFixture() {
  if (!import.meta.env.DEV || typeof window === "undefined") {
    return null;
  }
  const params = new URLSearchParams(window.location.search);
  if (params.get("fixture") !== "golden") {
    return null;
  }
  return {
    currentYear: 2026,
    wageData: [
      {
        year: 2026,
        contributionWage: 12000,
        pensionBase: 12000,
        source: "测试夹具（非官方）",
        sourceUrl: "",
        updatedAt: "2026-11-26",
      },
    ],
  };
}

/**
 * 创建页面状态。每次调用都会读取一次本地存储并新建全部响应式数据，
 * 因此测试可以在挂载前伪造系统时间。
 *
 * @param {object} [options]
 * @param {number} [options.currentYear] 当前测算年份，默认取系统年份或夹具年份。
 * @returns {object} App 需要的状态、派生值与操作函数。
 */
export function createAppState({ currentYear: requestedYear } = {}) {
  const fixture = readGoldenFixture();
  const currentYear = requestedYear ?? fixture?.currentYear ?? new Date().getFullYear();
  const activeWageData = fixture?.wageData ?? WAGE_DATA;
  const saved = loadState();
  const initialGrowthRate = isValidGrowthRate(saved.growthRate)
    ? saved.growthRate
    : DEFAULT_GROWTH_RATE;

  const inputs = reactive(restoreInputs(saved.inputs));
  const growthRate = ref(initialGrowthRate);
  const fallbackEnabled = ref(saved.fallbackEnabled ?? true);
  const wageOverrides = ref(saved.wageOverrides ?? []);
  const touched = reactive({});
  const activeTab = ref("calc");
  const storageError = ref("");
  const overrideError = ref("");

  // 重新加载时，已保存的非空输入视为用户已交互，立即显示持久化的错误。
  // 只遍历本地存储中的字段，避免把默认值（如 60% 的 K）也标记为已交互。
  for (const [key, value] of Object.entries(saved.inputs)) {
    if (value != null && key in inputs) {
      touched[key] = true;
    }
  }

  // growthRate 被清空或越界时，持久化仍写入最后一个合法值，避免整份输入无法保存。
  let lastValidGrowthRate = initialGrowthRate;

  // “恢复默认”需要真正清空本地存储；跳过紧随其后的一次自动保存。
  let suppressNextSave = false;

  const dataInfo = {
    version: WAGE_DATA_VERSION,
    cutoff: activeWageData.reduce((max, record) => Math.max(max, record.year), 0),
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

  /** 非阻塞提示；不影响计算，只在界面单独展示。 */
  const validationWarnings = computed(() => validation.value.warnings ?? []);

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

  /**
   * 切换参保类型；保留共同输入，不清空另一模式已填的专属字段。
   *
   * @param {string} value flexible 或 employee。
   * @returns {void}
   */
  function setScheme(value) {
    inputs.scheme = value === "employee" ? "employee" : "flexible";
    markTouched("scheme");
  }

  /**
   * 当前年龄；未填写整数出生年份或出生年份晚于当前年份时为 null。
   * 出生年份在未来时不能得出负数年龄，避免界面显示误导性数值。
   */
  const currentAge = computed(() => {
    if (!isInteger(inputs.birthYear) || inputs.birthYear > currentYear) {
      return null;
    }
    return currentYear - inputs.birthYear;
  });

  /**
   * 退休年份；出生年份与退休年龄均为整数、出生年份早于当前年份、
   * 退休年龄在 40–70 且大于当前年龄时才计算。
   * 非法退休年龄或未来出生年份返回 null，避免界面显示误导性的年份。
   */
  const retirementYear = computed(() => {
    if (currentAge.value == null || currentAge.value <= 0) {
      return null;
    }
    if (!isInteger(inputs.retirementAge)) {
      return null;
    }
    if (
      inputs.retirementAge < MODEL_CONFIG.retirementAgeMin ||
      inputs.retirementAge > MODEL_CONFIG.retirementAgeMax
    ) {
      return null;
    }
    if (inputs.retirementAge <= currentAge.value) {
      return null;
    }
    return inputs.birthYear + inputs.retirementAge;
  });

  /** 距离退休的未来年限；退休年份无效时为 null。 */
  const futureYears = computed(() =>
    retirementYear.value == null ? null : retirementYear.value - currentYear,
  );

  /** 用户是否填写了历史缴费金额；Task 12 需要据此提示“未含历史投入”。 */
  const historicalContributionProvided = computed(() => inputs.historicalContribution != null);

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
        wageData: activeWageData,
        overrides: wageOverrides.value,
        fallbackEnabled: fallbackEnabled.value,
      });
      return { result, error: "" };
    } catch (error) {
      return { result: null, error: error instanceof Error ? error.message : String(error) };
    }
  });

  const result = computed(() => calculation.value.result);
  const calcError = computed(() => calculation.value.error);

  watch(
    [inputs, growthRate, wageOverrides, fallbackEnabled],
    () => {
      if (suppressNextSave) {
        suppressNextSave = false;
        return;
      }
      if (isValidGrowthRate(growthRate.value)) {
        lastValidGrowthRate = growthRate.value;
      }
      try {
        saveState({
          inputs: { ...toRaw(inputs) },
          wageOverrides: toRaw(wageOverrides.value),
          // 输入框暂时为空或越界时沿用最后一个合法值，保证其他编辑仍能保存。
          // 校验错误由 validation 展示，不写入 storageError。
          growthRate: isValidGrowthRate(growthRate.value) ? growthRate.value : lastValidGrowthRate,
          fallbackEnabled: fallbackEnabled.value,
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
   * 本次重置触发的自动保存会被跳过，因此本地存储保持为空，直到用户再次修改。
   *
   * @returns {void}
   */
  function reset() {
    clearState();
    suppressNextSave = true;
    Object.assign(inputs, defaultInputs());
    growthRate.value = DEFAULT_GROWTH_RATE;
    fallbackEnabled.value = true;
    wageOverrides.value = [];
    for (const key of Object.keys(touched)) {
      delete touched[key];
    }
    storageError.value = "";
    overrideError.value = "";
    lastValidGrowthRate = DEFAULT_GROWTH_RATE;
    // 若重置没有产生任何变化（watch 不会触发），也要解除抑制标记。
    nextTick(() => {
      suppressNextSave = false;
    });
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

  /**
   * 添加一条用户工资覆盖记录。
   *
   * 校验通过后补充 updatedAt 并写入响应式数组；持久化由既有的深度 watcher
   * 负责，函数本身不直接写存储，也绝不写入任何预测值。
   *
   * @param {object} input 覆盖记录，至少包含整数 year 与一个正数工资口径。
   * @returns {{ ok: boolean, errors: string[] }} 操作结果。
   */
  function addWageOverride(input) {
    const validationResult = validateWageOverride(input);
    if (!validationResult.ok) {
      overrideError.value = validationResult.errors[0] ?? "覆盖数据无效";
      return { ok: false, errors: validationResult.errors };
    }

    const normalized = validationResult.value;
    if (wageOverrides.value.some((override) => override.year === normalized.year)) {
      const message = "该年份已有覆盖，请先删除";
      overrideError.value = message;
      return { ok: false, errors: [message] };
    }

    wageOverrides.value.push({
      year: normalized.year,
      contributionWage: normalized.contributionWage ?? null,
      pensionBase: normalized.pensionBase ?? null,
      remark: normalized.remark ?? "",
      updatedAt: new Date().toISOString(),
    });
    overrideError.value = "";
    return { ok: true, errors: [] };
  }

  /**
   * 删除指定年份的用户覆盖记录。
   *
   * @param {number} year 要删除的年份。
   * @returns {boolean} 是否确实删除了记录。
   */
  function removeWageOverride(year) {
    const before = wageOverrides.value.length;
    wageOverrides.value = wageOverrides.value.filter((override) => override.year !== year);
    overrideError.value = "";
    return wageOverrides.value.length < before;
  }

  /**
   * 更新近似回退开关。
   *
   * @param {boolean} value 是否允许近似回退。
   * @returns {void}
   */
  function setFallbackEnabled(value) {
    fallbackEnabled.value = Boolean(value);
  }

  return {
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
    wageData: activeWageData,
    validation,
    validationWarnings,
    errorsByPath,
    fieldError,
    markTouched,
    currentAge,
    retirementYear,
    futureYears,
    historicalContributionProvided,
    calculation,
    result,
    reset,
    clearInputs,
    setScheme,
    setFallbackEnabled,
    addWageOverride,
    removeWageOverride,
  };
}
