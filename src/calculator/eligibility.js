import { getMinimumContributionYears } from "../config/minimumContributionYears.js";

/**
 * 判断预计总缴费年限是否达到退休年份对应的最低缴费年限。
 *
 * @param {number} totalContributionYears 总缴费年限（年，历史已缴 + 未来计划），
 *   假定为非负有限数，非法值由校验层先行处理。
 * @param {number} retirementYear 退休年份（整数）。
 * @returns {{ minimumYears: number, eligible: boolean }} minimumYears 为最低缴费年限（年），
 *   eligible 表示总缴费年限是否达标。
 * @throws {RangeError} retirementYear 不是整数时（由 getMinimumContributionYears 抛出）。
 */
export function checkEligibility(totalContributionYears, retirementYear) {
  const minimumYears = getMinimumContributionYears(retirementYear);
  return {
    minimumYears,
    eligible: totalContributionYears >= minimumYears,
  };
}

/**
 * 计算回本年限 = 总投入 ÷ 年养老金。
 *
 * 回本年限为静态口径：以首月养老金计，不含年度调整、不计时间价值。
 *
 * @param {number} totalInvestment 总投入（元，历史已缴 + 未来计划）。
 * @param {number} monthlyPension 首月养老金（元/月）。
 * @returns {number} 回本年限（年）。
 * @throws {RangeError} monthlyPension 不大于 0 时。
 */
export function calculatePaybackYears(totalInvestment, monthlyPension) {
  if (monthlyPension <= 0) throw new RangeError("monthlyPension must be greater than 0");
  return totalInvestment / (monthlyPension * 12);
}
