import { z } from "zod";
import { MODEL_CONFIG } from "../config/modelConfig.js";

z.config(z.locales.zhCN());

const inputSchema = z.object({
  birthYear: z.number().int(),
  startContributionYear: z.number().int().nullish(),
  retirementAge: z
    .number()
    .int()
    .min(MODEL_CONFIG.retirementAgeMin)
    .max(MODEL_CONFIG.retirementAgeMax),
  lifeExpectancy: z.number().int(),
  historicalYears: z.number().min(0),
  historicalIndex: z.number().min(0),
  accountBalance: z.number().min(0),
  historicalContribution: z.number().min(0).default(0),
  scheme: z.enum(["flexible", "employee"]).optional(),
  coefficient: z
    .number()
    .min(MODEL_CONFIG.coefficientMin)
    .max(MODEL_CONFIG.coefficientMax)
    .optional(),
  currentMonthlyWage: z.number().positive().nullish(),
  wageGrowthRate: z
    .number()
    .min(MODEL_CONFIG.growthRateMin)
    .max(MODEL_CONFIG.growthRateMax)
    .nullish(),
  growthRate: z.number().min(MODEL_CONFIG.growthRateMin).max(MODEL_CONFIG.growthRateMax),
  currentYear: z.number().int(),
});

/**
 * 校验测算输入。schema 错误与跨字段错误的消息均为中文。
 *
 * 跨字段约束（全部收集后一起返回）：
 * - 出生年份不能晚于当前年份；
 * - 当前年龄（currentYear - birthYear）不能小于 16 岁；
 * - 退休年龄必须大于当前年龄；
 * - 预期寿命必须大于等于退休年龄；
 * - 开始缴费年份不能晚于当前年份（阻塞）。
 *
 * 非阻塞提示（warnings）：
 * - 开始缴费年份早于出生年份；
 * - 历史缴费年限明显超过「开始缴费年份至今」的可用年限。
 * 规格 10.7 要求这类矛盾只提示、不自动修改用户输入，也不阻止测算。
 *
 * 年龄相关字段均为有限数值时，即使 schema 校验失败（例如退休年龄 35 低于
 * 40 岁下限），也会同时收集跨字段错误，让界面能提示“退休年龄必须大于当前年龄”
 * 这类更直接的原因。跨字段错误排在 schema 错误之前，字段级提示优先取它。
 *
 * 不额外校验 currentAge > 100：退休年龄上限为 70，且要求退休年龄大于当前年龄，
 * 因此当前年龄必然小于 70，该分支不可达。
 *
 * @param {object} input 待校验的测算输入；未知字段（如 wageData、overrides）会被保留到 value。
 * @returns {{ ok: true, errors: string[], issues: [], warnings: Array<{ path: string[], message: string }>, value: object }
 *   | { ok: false, errors: string[], issues: Array<{ path: Array<string|number>, message: string }>,
 *   warnings: Array<{ path: string[], message: string }>, value: null }}
 *   成功时 value 为原始输入与解析后数据的合并（含 historicalContribution 默认值 0）；
 *   失败时 errors 为消息列表，issues 提供字段路径与消息，value 为 null。
 */
export function validateInputs(input) {
  const parsed = inputSchema.safeParse(input);
  const data = parsed.success ? parsed.data : input;
  const issues = [];
  const warnings = [];

  if (hasNumericAgeFields(data)) {
    issues.push(...collectAgeCrossFieldIssues(data));
  }
  const startYearChecks = collectStartContributionYearChecks(data);
  issues.push(...startYearChecks.errors);
  warnings.push(...startYearChecks.warnings);
  issues.push(...collectSchemeIssues(data));

  if (!parsed.success) {
    issues.push(
      ...parsed.error.issues.map((issue) => ({
        path: issue.path,
        message: issue.message,
      })),
    );
    return {
      ok: false,
      errors: issues.map((issue) => issue.message),
      issues,
      warnings,
      value: null,
    };
  }

  if (issues.length > 0) {
    return {
      ok: false,
      errors: issues.map((issue) => issue.message),
      issues,
      warnings,
      value: null,
    };
  }

  return { ok: true, errors: [], issues: [], warnings, value: { ...input, ...parsed.data } };
}

/**
 * 按参保类型校验必填字段。
 *
 * 灵活就业需要 K；职工养老需要当前月工资和个人工资增长率。
 * schema 失败时也可能进入这里，界面按字段去重。
 *
 * @param {object} data 解析后数据或原始输入。
 * @returns {Array<{ path: string[], message: string }>} 字段错误。
 */
function collectSchemeIssues(data) {
  if (data === null || typeof data !== "object") {
    return [];
  }
  const issues = [];
  const scheme = data.scheme === "employee" ? "employee" : "flexible";

  if (scheme === "flexible" && !Number.isFinite(data.coefficient)) {
    issues.push({ path: ["coefficient"], message: "请输入未来缴费指数 K" });
  }
  if (scheme === "employee") {
    if (!Number.isFinite(data.currentMonthlyWage) || data.currentMonthlyWage <= 0) {
      issues.push({ path: ["currentMonthlyWage"], message: "请输入当前月工资" });
    }
    if (!Number.isFinite(data.wageGrowthRate)) {
      issues.push({ path: ["wageGrowthRate"], message: "请输入个人工资年增长率" });
    }
  }

  return issues;
}

/**
 * 校验开始缴费年份，并给出与历史年限不一致的非阻塞提示。
 *
 * 开始缴费年份是可选字段；只有它是有限数值时才检查。历史上限留 1 年余量，
 * 允许当前年份已经缴过一部分，避免把 2020 年开始、当前 2026 年、历史 7 年
 * 这类合理输入误报为矛盾。
 *
 * @param {object} data 解析后数据或原始输入。
 * @returns {{ errors: Array<{ path: string[], message: string }>,
 *   warnings: Array<{ path: string[], message: string }> }} 错误与提示。
 */
function collectStartContributionYearChecks(data) {
  const errors = [];
  const warnings = [];
  if (data === null || typeof data !== "object") {
    return { errors, warnings };
  }

  const { startContributionYear, birthYear, historicalYears, currentYear } = data;
  if (!Number.isFinite(startContributionYear)) {
    return { errors, warnings };
  }

  if (Number.isFinite(currentYear) && startContributionYear > currentYear) {
    errors.push({
      path: ["startContributionYear"],
      message: "开始缴费年份不能晚于当前年份",
    });
    return { errors, warnings };
  }

  if (Number.isFinite(birthYear) && birthYear <= currentYear && startContributionYear < birthYear) {
    warnings.push({
      path: ["startContributionYear"],
      message: "开始缴费年份早于出生年份，请核对",
    });
    return { errors, warnings };
  }

  if (
    Number.isFinite(historicalYears) &&
    Number.isFinite(currentYear) &&
    historicalYears > currentYear - startContributionYear + 1
  ) {
    warnings.push({
      path: ["startContributionYear"],
      message: `历史缴费年限 ${historicalYears} 年超过开始缴费年份至今的可用年限，请核对`,
    });
  }

  return { errors, warnings };
}

/**
 * 判断是否具备执行年龄跨字段校验所需的数值字段。
 *
 * @param {unknown} data 解析后数据或原始输入。
 * @returns {boolean} 四个年龄相关字段均为有限数值时返回 true。
 */
function hasNumericAgeFields(data) {
  return (
    data !== null &&
    typeof data === "object" &&
    Number.isFinite(data.birthYear) &&
    Number.isFinite(data.retirementAge) &&
    Number.isFinite(data.lifeExpectancy) &&
    Number.isFinite(data.currentYear)
  );
}

/**
 * 收集年龄相关的跨字段错误。
 *
 * @param {object} data 含数值 birthYear、retirementAge、lifeExpectancy、currentYear 的输入。
 * @returns {Array<{ path: string[], message: string }>} 跨字段错误列表。
 */
function collectAgeCrossFieldIssues(data) {
  const { birthYear, retirementAge, lifeExpectancy, currentYear } = data;
  const currentAge = currentYear - birthYear;
  const issues = [];

  if (birthYear > currentYear) {
    issues.push({ path: ["birthYear"], message: "出生年份不能晚于当前年份" });
  } else if (currentAge < 16) {
    issues.push({ path: ["birthYear"], message: "当前年龄不能小于 16 岁" });
  }
  if (retirementAge <= currentAge) {
    issues.push({ path: ["retirementAge"], message: "退休年龄必须大于当前年龄" });
  }
  if (lifeExpectancy < retirementAge) {
    issues.push({ path: ["lifeExpectancy"], message: "预期寿命必须大于等于退休年龄" });
  }

  return issues;
}
