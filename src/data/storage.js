import { z } from "zod";
import { MODEL_CONFIG } from "../config/modelConfig.js";

z.config(z.locales.zhCN());

/** 当前本地存储的数据版本。结构变更时需要递增并处理迁移。 */
export const SCHEMA_VERSION = 3;

const STORAGE_KEY = "pension-state";
const DEFAULT_GROWTH_RATE = 0.02;

/**
 * 单条用户工资覆盖记录。
 * contributionWage 与 pensionBase 至少一项为正数，另一项可为 null 或省略。
 */
const wageOverrideSchema = z
  .object({
    year: z.number().int(),
    contributionWage: z.number().positive().nullish(),
    pensionBase: z.number().positive().nullish(),
    remark: z.string().optional(),
    updatedAt: z.string().optional(),
  })
  .refine((override) => override.contributionWage != null || override.pensionBase != null, {
    message: "缴费工资或计发基数至少填写一项正数",
  });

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
 * 状态字段定义；不含默认值，供导入等必须显式提供全部字段的场景复用。
 *
 * 只保存用户输入、工资覆盖与增长率，绝不保存内置工资数据或测算结果。
 * inputs 允许部分输入，未知输入字段原样保留；顶层未知字段会被剥离。
 */
const baseStateShape = {
  schemaVersion: z.literal(SCHEMA_VERSION),
  savedAt: z.string().optional(),
  inputs: z.record(z.string(), z.unknown()),
  wageOverrides: wageOverridesSchema,
  growthRate: z.number().min(MODEL_CONFIG.growthRateMin).max(MODEL_CONFIG.growthRateMax),
};

/**
 * 读取与保存用的宽松 schema：缺失的 inputs、wageOverrides、growthRate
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
  };
}

/**
 * 将状态写入 localStorage，并补充当前 schemaVersion 与 savedAt。
 *
 * 校验失败时抛出中文错误，且不会写入任何内容。
 *
 * @param {object} state 待保存状态；可只包含 inputs、wageOverrides、growthRate。
 * @returns {void}
 * @throws {Error} 状态不是对象或结构无效时抛出。
 */
export function saveState(state) {
  if (!isPlainObject(state)) {
    throw new Error("无法保存：状态必须是对象");
  }

  const parsed = loadStateSchema.safeParse({
    ...state,
    schemaVersion: SCHEMA_VERSION,
    savedAt: new Date().toISOString(),
  });
  if (!parsed.success) {
    throw new Error(`无法保存：数据格式无效（${formatIssues(parsed.error)}）`);
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed.data));
}

/**
 * 从 localStorage 读取状态。
 *
 * 未保存、JSON 损坏、结构无效或版本不兼容时返回默认状态，不会抛错。
 * 有效数据会补齐缺失的 inputs、wageOverrides 与 growthRate。
 *
 * @returns {StoredState} 规范化后的状态或默认状态。
 */
export function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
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
 * 将状态序列化为可导出的格式化 JSON。
 *
 * 始终包含当前 schemaVersion；已有 savedAt 时保留，否则使用当前时间。
 *
 * @param {object} state 待导出状态。
 * @returns {string} 缩进 2 空格的 JSON 字符串。
 * @throws {Error} 状态不是对象时抛出。
 */
export function exportState(state) {
  if (!isPlainObject(state)) {
    throw new Error("导出失败：状态必须是对象");
  }

  return JSON.stringify(
    {
      ...state,
      schemaVersion: SCHEMA_VERSION,
      savedAt: state.savedAt ?? new Date().toISOString(),
    },
    null,
    2,
  );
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
 * @returns {void}
 */
export function clearState() {
  localStorage.removeItem(STORAGE_KEY);
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function normalizeState(parsed) {
  return {
    schemaVersion: SCHEMA_VERSION,
    ...(parsed.savedAt !== undefined ? { savedAt: parsed.savedAt } : {}),
    inputs: parsed.inputs,
    wageOverrides: parsed.wageOverrides,
    growthRate: parsed.growthRate,
  };
}

function formatIssues(error) {
  return error.issues.map((issue) => `${issue.path.join(".")}：${issue.message}`).join("；");
}
