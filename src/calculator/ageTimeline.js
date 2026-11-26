import { MODEL_CONFIG } from "../config/modelConfig.js";

/**
 * 构建从下一年到退休年份的年龄时间轴。
 *
 * @param {object} input
 * @param {number} input.birthYear 出生年份（整数）。
 * @param {number} input.retirementAge 退休年龄（40–70 的整数）。
 * @param {number} input.currentYear 当前测算年份（整数）。
 * @returns {{ currentAge: number, retirementYear: number, futureYears: number, startYear: number, retirementPreviousYear: number, years: number[] }} 时间轴数据；years 为 currentYear + 1 到 retirementYear 的连续年份，长度等于 futureYears。
 * @throws {TypeError} birthYear、retirementAge 或 currentYear 不是整数时。
 * @throws {RangeError} 退休年龄超出 40–70、出生年份晚于当前年份或退休年龄不大于当前年龄时。
 */
export function buildTimeline({ birthYear, retirementAge, currentYear }) {
  if (!Number.isInteger(birthYear)) throw new TypeError("birthYear must be an integer");
  if (!Number.isInteger(retirementAge)) throw new TypeError("retirementAge must be an integer");
  if (
    retirementAge < MODEL_CONFIG.retirementAgeMin ||
    retirementAge > MODEL_CONFIG.retirementAgeMax
  ) {
    throw new RangeError(
      `retirementAge must be ${MODEL_CONFIG.retirementAgeMin}-${MODEL_CONFIG.retirementAgeMax}`,
    );
  }
  if (!Number.isInteger(currentYear)) throw new TypeError("currentYear must be an integer");
  if (birthYear > currentYear) throw new RangeError("birthYear cannot be after currentYear");

  const currentAge = currentYear - birthYear;
  if (retirementAge <= currentAge) {
    throw new RangeError("retirementAge must be greater than currentAge");
  }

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
