import { z } from "zod";
import { MODEL_CONFIG } from "../config/modelConfig.js";

const schema = z.object({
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
  historicalContribution: z.number().min(0).optional().default(0),
  coefficient: z.number().min(MODEL_CONFIG.coefficientMin).max(MODEL_CONFIG.coefficientMax),
  growthRate: z.number().min(MODEL_CONFIG.growthRateMin).max(MODEL_CONFIG.growthRateMax),
  currentYear: z.number().int(),
});

/**
 * 校验测算输入。
 *
 * 先由 zod 做类型与数值范围校验，再补充跨字段约束：
 * - 退休年龄必须大于当前年龄（currentYear - birthYear）；
 * - 预期寿命必须大于等于退休年龄；
 * - 当前年龄不能小于 16 岁。
 *
 * 不额外校验 currentAge > 100：退休年龄上限为 70，且要求退休年龄大于当前年龄，
 * 因此当前年龄必然小于 70，该分支不可达。
 *
 * @param {object} input 待校验的测算输入。
 * @returns {{ ok: boolean, errors: string[] }} ok 为 true 时 errors 为空数组；
 *   为 false 时 errors 含一条或多条中文错误信息。
 */
export function validateInputs(input) {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((issue) => issue.message),
    };
  }

  const currentAge = parsed.data.currentYear - parsed.data.birthYear;
  if (parsed.data.retirementAge <= currentAge) {
    return { ok: false, errors: ["退休年龄必须大于当前年龄"] };
  }
  if (parsed.data.lifeExpectancy < parsed.data.retirementAge) {
    return { ok: false, errors: ["预期寿命必须大于等于退休年龄"] };
  }
  if (currentAge < 16) {
    return { ok: false, errors: ["当前年龄不能小于 16 岁"] };
  }

  return { ok: true, errors: [] };
}
