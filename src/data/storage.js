import { z } from "zod";
import { MODEL_CONFIG } from "../config/modelConfig.js";

z.config(z.locales.zhCN());

/** 当前本地存储的数据版本。结构变更时需要递增并处理迁移。 */
export const SCHEMA_VERSION = 3;

/** localStorage 中保存状态的 key。 */
export const STORAGE_KEY = "pension-state";

const DEFAULT_GROWTH_RATE = 0.02;

/**
 * 单条用户工资覆盖记录。
 * contributionWage 与 pensionBase 至少一项为正数，另一项可为 null 或省略。
 */
const wageOverrideSchema = z
  .object({
    year: z.number().int("年份必须为整数"),
    contributionWage: z.number().positive().nullish(),
    pensionBase: z.number().positive().nullish(),
    remark: z.string().optional(),
    updatedAt: z.string().optional(),
  })
  .refine((override) => override.contributionWage != null || override.pensionBase != null, {
    message: "缴费工资或计发基数至少填写一项正数",
  });

/**
 * 校验单条用户工资覆盖记录，供状态层与覆盖编辑器复用。
 *
 * 与保存/导入使用同一份 wageOverrideSchema；保存与导入仍是严格的整体校验，
 * 这里只校验单条记录，不改变原有严格行为。
 *
 * @param {unknown} input 待校验的覆盖记录。
 * @returns {{ ok: boolean, errors: string[], value: object|null }} 校验结果；
 *   成功时 value 为解析后的记录，失败时 value 为 null。
 */
export function validateWageOverride(input) {
  const result = wageOverrideSchema.safeParse(input);
  if (result.success) {
    return { ok: true, errors: [], value: result.data };
  }
  return {
    ok: false,
    errors: result.error.issues.map((issue) => issue.message),
    value: null,
  };
}

const wageOverridesSchema = z.array(wageOverrideSchema).superRefine((overrides, ctx) => {
  const seen = new Set();
  overrides.forEach((override, index) => {
    if (seen.has(override.year)) {
      ctx.addIssue({
        code: "custom",
        message: "覆盖记录的年份不能重复",
        path: [index, "year"],
      });
    }
    seen.add(override.year);
  });
});

/**
 * 状态字段定义；不含默认值，供导入与保存等必须显式提供全部字段的场景复用。
 *
 * 只保存用户输入、工资覆盖与增长率，绝不保存内置工资数据或测算结果。
 * inputs 允许部分输入，未知输入字段原样保留；顶层未知字段会被剥离。
 *
 * 注意：顶层 growthRate 是持久化中的唯一权威值。UI 不应在 inputs 内再保存
 * 一份可能不一致的 growthRate（Task 11 需遵循）。
 *
 * savedAt 仅在存在时要求为 ISO 时间；格式错误时丢弃该字段而不是让整份状态失效。
 */
const baseStateShape = {
  schemaVersion: z.literal(SCHEMA_VERSION),
  savedAt: z.iso.datetime().optional().catch(undefined),
  inputs: z.record(z.string(), z.unknown()),
  wageOverrides: wageOverridesSchema,
  growthRate: z.number().min(MODEL_CONFIG.growthRateMin).max(MODEL_CONFIG.growthRateMax),
  fallbackEnabled: z.boolean().default(true),
};

/**
 * 读取用的宽松 schema：缺失的 inputs、wageOverrides、growthRate
 * 自动补默认值，兼容旧版本地存储。
 */
const loadStateSchema = z.object({
  ...baseStateShape,
  inputs: baseStateShape.inputs.default({}),
  wageOverrides: baseStateShape.wageOverrides.default([]),
  growthRate: baseStateShape.growthRate.default(DEFAULT_GROWTH_RATE),
});

/** 导入用的严格 schema：inputs、wageOverrides、growthRate 必须显式提供。 */
const importStateSchema = z.object(baseStateShape);

/**
 * @typedef {object} StoredState
 * @property {3} schemaVersion 数据版本。
 * @property {string} [savedAt] 保存时的 ISO 时间戳。
 * @property {object} inputs 部分用户输入；未知字段保留。
 * @property {Array<object>} wageOverrides 工资覆盖记录。
 * @property {number} growthRate 工资增长率，0–0.2。
 * @property {boolean} fallbackEnabled 缺少锚点时是否允许近似回退。
 */

/**
 * 返回一份全新的默认状态。
 *
 * @returns {StoredState} 默认状态；每次调用都会新建 inputs 与 wageOverrides。
 */
export function defaultState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    inputs: {},
    wageOverrides: [],
    growthRate: DEFAULT_GROWTH_RATE,
    fallbackEnabled: true,
  };
}

/**
 * 将状态写入 localStorage，并补充当前 schemaVersion 与 savedAt。
 *
 * 必须显式提供 inputs、wageOverrides 与 growthRate；缺失字段不会静默补默认值。
 * 校验或序列化失败时抛出中文错误，存储写入失败时抛出“本地存储不可用”，
 * 两种失败都不会覆盖已有数据。
 *
 * @param {object} state 待保存状态，须包含 inputs、wageOverrides、growthRate。
 * @returns {void}
 * @throws {Error} 状态不是对象、结构无效、无法序列化或本地存储不可用时抛出。
 */
export function saveState(state) {
  if (!isPlainObject(state)) {
    throw new Error("无法保存：状态必须是对象");
  }

  const parsed = importStateSchema.safeParse({
    ...state,
    schemaVersion: SCHEMA_VERSION,
    savedAt: new Date().toISOString(),
  });
  if (!parsed.success) {
    throw new Error(`无法保存：数据格式无效（${formatIssues(parsed.error)}）`);
  }

  const serialized = stringifyState(normalizeState(parsed.data), {
    errorMessage: "无法保存：无法序列化数据",
  });
  try {
    localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    throw new Error("无法保存：本地存储不可用");
  }
}

/**
 * 从 localStorage 读取状态。
 *
 * 未保存、存储读取失败、JSON 损坏、结构无效或版本不兼容时返回默认状态，
 * 不会抛错。有效数据会补齐缺失的 inputs、wageOverrides 与 growthRate。
 *
 * @returns {StoredState} 规范化后的状态或默认状态。
 */
export function loadState() {
  let raw;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return defaultState();
  }

  if (raw === null) {
    return defaultState();
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return defaultState();
  }

  if (!isPlainObject(parsed) || parsed.schemaVersion !== SCHEMA_VERSION) {
    return defaultState();
  }

  const result = loadStateSchema.safeParse(parsed);
  if (!result.success) {
    return defaultState();
  }

  return normalizeState(result.data);
}

/**
 * 校验并序列化状态，输出可导出的格式化 JSON。
 *
 * 使用与导入相同的严格 schema，因此缺少 inputs、wageOverrides 或 growthRate、
 * 覆盖年份重复、growthRate 越界等都会抛错；顶层未知字段会被剥离。
 * 已有合法 savedAt 时保留，否则使用当前时间。
 *
 * @param {object} state 待导出状态，须包含 inputs、wageOverrides、growthRate。
 * @returns {string} 缩进 2 空格的 JSON 字符串。
 * @throws {Error} 状态不是对象、结构无效或无法序列化时抛出。
 */
export function exportState(state) {
  if (!isPlainObject(state)) {
    throw new Error("导出失败：状态必须是对象");
  }

  const result = importStateSchema.safeParse({
    ...state,
    schemaVersion: SCHEMA_VERSION,
    savedAt: state.savedAt ?? new Date().toISOString(),
  });
  if (!result.success) {
    throw new Error(`导出失败：数据格式无效（${formatIssues(result.error)}）`);
  }

  return stringifyState(normalizeState(result.data), {
    pretty: true,
    errorMessage: "导出失败：无法序列化数据",
  });
}

/**
 * 解析并校验导入的 JSON，返回规范化状态。
 *
 * 导入要求显式提供 inputs、wageOverrides 与 growthRate；缺失字段视为无效数据，
 * 避免导入残缺状态后被默认值静默覆盖。
 *
 * @param {string} json 待导入 JSON 文本。
 * @returns {StoredState} 规范化后的状态。
 * @throws {Error} JSON 无效、版本不兼容或结构无效时抛出中文错误。
 */
export function importState(json) {
  let parsed;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error("导入失败：不是有效的 JSON");
  }

  if (!isPlainObject(parsed)) {
    throw new Error("导入失败：数据格式无效");
  }
  if (parsed.schemaVersion !== SCHEMA_VERSION) {
    throw new Error(`导入失败：不兼容的数据版本（需要版本 ${SCHEMA_VERSION}）`);
  }

  const result = importStateSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(`导入失败：数据格式无效（${formatIssues(result.error)}）`);
  }

  return normalizeState(result.data);
}

/**
 * 删除本地保存的状态。
 *
 * 删除失败会被静默忽略，避免清理动作影响调用方。
 *
 * @returns {void}
 */
export function clearState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // 清理失败不影响调用方。
  }
}

function isPlainObject(value) {
  if (value === null || typeof value !== "object") {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function stringifyState(value, { pretty = false, errorMessage }) {
  try {
    return JSON.stringify(value, null, pretty ? 2 : undefined);
  } catch {
    throw new Error(errorMessage);
  }
}

function normalizeState(parsed) {
  return {
    schemaVersion: SCHEMA_VERSION,
    ...(parsed.savedAt !== undefined ? { savedAt: parsed.savedAt } : {}),
    inputs: parsed.inputs,
    wageOverrides: parsed.wageOverrides,
    growthRate: parsed.growthRate,
    fallbackEnabled: parsed.fallbackEnabled ?? true,
  };
}

function formatIssues(error) {
  return error.issues.map((issue) => `${issue.path.join(".")}：${issue.message}`).join("；");
}
