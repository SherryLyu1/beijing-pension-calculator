import { z } from "zod";
import { MODEL_CONFIG } from "../config/modelConfig.js";

z.config(z.locales.zhCN());

const inputSchema = z.object({
  birthYear: z.number().int(),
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
  coefficient: z.number().min(MODEL_CONFIG.coefficientMin).max(MODEL_CONFIG.coefficientMax),
  growthRate: z.number().min(MODEL_CONFIG.growthRateMin).max(MODEL_CONFIG.growthRateMax),
  currentYear: z.number().int(),
});

/**
 * 校验测算输入。schema 错误与跨字段错误的消息均为中文。
 *
 * 先由 zod 做类型与数值范围校验，再补充跨字段约束（全部收集后一起返回）：
 * - 出生年份不能晚于当前年份；
 * - 当前年龄（currentYear - birthYear）不能小于 16 岁；
 * - 退休年龄必须大于当前年龄；
 * - 预期寿命必须大于等于退休年龄。
 *
 * 不额外校验 currentAge > 100：退休年龄上限为 70，且要求退休年龄大于当前年龄，
 * 因此当前年龄必然小于 70，该分支不可达。
 *
 * @param {object} input 待校验的测算输入；未知字段（如 wageData、overrides）会被保留到 value。
 * @returns {{ ok: true, errors: string[], issues: [], value: object }
 *   | { ok: false, errors: string[], issues: Array<{ path: Array<string|number>, message: string }>,
 *   value: null }}
 *   成功时 value 为原始输入与解析后数据的合并（含 historicalContribution 默认值 0）；
 *   失败时 errors 为消息列表，issues 提供字段路径与消息，value 为 null。
 */
export function validateInputs(input) {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => ({
      path: issue.path,
      message: issue.message,
    }));
    return {
      ok: false,
      errors: issues.map((issue) => issue.message),
      issues,
      value: null,
    };
  }

  const { birthYear, retirementAge, lifeExpectancy, currentYear } = parsed.data;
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

  if (issues.length > 0) {
    return {
      ok: false,
      errors: issues.map((issue) => issue.message),
      issues,
      value: null,
    };
  }

  return { ok: true, errors: [], issues: [], value: { ...input, ...parsed.data } };
}
