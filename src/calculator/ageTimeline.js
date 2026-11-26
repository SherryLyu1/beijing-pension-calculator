import { MODEL_CONFIG } from "../config/modelConfig.js";

/**
 * 构建从下一年到退休年份的年龄时间轴。
 *
 * @param {object} input
 * @param {number} input.birthYear 出生年份（整数）。
 * @param {number} input.retirementAge 退休年龄（40–70 的整数）。
 * @param {number} input.currentYear 当前测算年份。
 * @returns {object} 当前年龄、退休年份、未来年数、起始年份、退休前一年及年份列表。
 */
export function buildTimeline({ birthYear, retirementAge, currentYear }) {
  if (!Number.isInteger(birthYear)) throw new Error("birthYear must be an integer");
  if (!Number.isInteger(retirementAge)) throw new Error("retirementAge must be an integer");
  if (
    retirementAge < MODEL_CONFIG.retirementAgeMin ||
    retirementAge > MODEL_CONFIG.retirementAgeMax
  ) {
    throw new Error(
      `retirementAge must be ${MODEL_CONFIG.retirementAgeMin}-${MODEL_CONFIG.retirementAgeMax}`,
    );
  }
  if (birthYear > currentYear) throw new Error("birthYear cannot be after currentYear");

  const currentAge = currentYear - birthYear;
  if (retirementAge <= currentAge) throw new Error("retirementAge must be greater than currentAge");

  const retirementYear = birthYear + retirementAge;
  const futureYears = retirementYear - currentYear;
  const startYear = currentYear + 1;
  const years = Array.from({ length: futureYears }, (_, i) => startYear + i);

  return {
    currentAge,
    retirementYear,
    futureYears,
    startYear,
    retirementPreviousYear: retirementYear - 1,
    years,
  };
}
