import { MODEL_CONFIG } from "../config/modelConfig.js";
import { getSchemeConfig } from "../config/schemeConfig.js";

/**
 * 按参保类型计算某年的缴费基数与缴费指数。
 *
 * - 灵活就业：缴费基数 = 当年社平工资 × K，缴费指数 = K；
 * - 职工养老：缴费基数 = 本人工资增长后按社平工资 60%–300% 封顶，
 *   缴费指数 = 缴费基数 ÷ 当年社平工资。
 *
 * @param {object} input
 * @param {string} input.scheme 参保类型。
 * @param {number} input.contributionWage 当年缴费口径社平工资（元/月）。
 * @param {number} [input.coefficient] 灵活就业缴费指数 K。
 * @param {number} [input.currentMonthlyWage] 职工当前月工资（元/月）。
 * @param {number} [input.wageGrowthRate] 职工个人工资年增长率。
 * @param {number} input.year 目标年份。
 * @param {number} input.currentYear 当前测算年份。
 * @returns {{ base: number, index: number, capped: boolean }} 缴费基数、
 *   缴费指数，以及是否触发 60%/300% 封顶。
 * @throws {TypeError} 缺少 K 或职工当前月工资时。
 * @throws {RangeError} 社平工资非正数时。
 */
export function calculateContributionBase({
  scheme,
  contributionWage,
  coefficient,
  currentMonthlyWage,
  wageGrowthRate = 0,
  year,
  currentYear,
}) {
  if (!Number.isFinite(contributionWage) || contributionWage <= 0) {
    throw new RangeError("contributionWage must be greater than 0");
  }

  const config = getSchemeConfig(scheme);

  if (config.baseMode === "coefficient") {
    if (!Number.isFinite(coefficient)) {
      throw new TypeError("coefficient must be a finite number");
    }
    return {
      base: contributionWage * coefficient,
      index: coefficient,
      capped: false,
    };
  }

  if (!Number.isFinite(currentMonthlyWage) || currentMonthlyWage <= 0) {
    throw new TypeError("currentMonthlyWage must be greater than 0");
  }

  const wage = currentMonthlyWage * Math.pow(1 + wageGrowthRate, year - currentYear);
  const rawIndex = wage / contributionWage;
  const index = Math.min(
    Math.max(rawIndex, MODEL_CONFIG.coefficientMin),
    MODEL_CONFIG.coefficientMax,
  );

  return {
    base: contributionWage * index,
    index,
    capped: index !== rawIndex,
  };
}
