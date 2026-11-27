import { MODEL_CONFIG } from "../config/modelConfig.js";

/**
 * 计算灵活就业人员一年的缴费成本。
 *
 * 公式：缴费成本 = 缴费工资 × 缴费指数（K） × 灵活就业缴费比例（20%） × 12 个月。
 * 比例参数来源：国发〔2005〕38号（S01）。
 *
 * @param {number} contributionWage 缴费工资基数（元/月，通常为上年度全口径平均工资）。
 * @param {number} coefficient 缴费指数（K），取值区间见 MODEL_CONFIG.coefficientMin/Max。
 * @returns {number} 年缴费成本（元/年）。
 */
export function calculateAnnualContributionCost(contributionWage, coefficient) {
  return contributionWage * coefficient * MODEL_CONFIG.flexibleEmploymentContributionRate * 12;
}

/**
 * 按缴费基数拆分个人与单位的年度缴费。
 *
 * @param {number} contributionBase 缴费基数（元/月）。
 * @param {object} rates
 * @param {number} rates.personalRate 个人缴费比例（如 0.08）。
 * @param {number} [rates.employerRate=0] 单位缴费比例（如 0.16）。
 * @returns {{ personal: number, employer: number, total: number }} 年度个人、
 *   单位与合计缴费（元/年）。
 */
export function calculateAnnualContributions(contributionBase, { personalRate, employerRate = 0 }) {
  const personal = contributionBase * personalRate * 12;
  const employer = contributionBase * employerRate * 12;
  return { personal, employer, total: personal + employer };
}
