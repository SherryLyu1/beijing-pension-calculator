/**
 * 模型核心参数。
 *
 * 来源与假设：
 * - 缴费比例、个人账户划入比例、基础养老金计发比例及计发月数表：国发〔2005〕38号（S01），
 *   最后核验 2026-11-26。
 * - 缴费指数（K）区间：国办发〔2019〕13号（S03）。
 * - 记账利率增长区间为用户假设（0–20%）。
 * - 退休年龄区间与计发月数表一致（40–70，S01）。
 */
export const MODEL_CONFIG = Object.freeze({
  flexibleEmploymentContributionRate: 0.2,
  personalAccountAllocationRate: 0.08,
  basicPensionRate: 0.01,
  personalAccountInterestEnabled: false,
  coefficientMin: 0.6,
  coefficientMax: 3.0,
  growthRateMin: 0,
  growthRateMax: 0.2,
  retirementAgeMin: 40,
  retirementAgeMax: 70,
});
