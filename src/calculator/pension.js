import { MODEL_CONFIG } from "../config/modelConfig.js";

/**
 * 计算个人账户每年的新增金额。
 *
 * 公式：年度新增 = 缴费工资 × 缴费指数（K） × 个人账户划入比例（8%） × 12 个月。
 * 划入比例来源：国发〔2005〕38号（S01）。
 *
 * @param {number} contributionWage 缴费工资基数（元/月，通常为上年度全口径平均工资）。
 * @param {number} coefficient 缴费指数（K），取值必须在 MODEL_CONFIG.coefficientMin（0.6）
 *   至 coefficientMax（3.0）之间。本函数不校验该参数，由调用方/校验层保证合法。
 * @returns {number} 个人账户年新增金额（元/年）。
 */
export function calculateAnnualPersonalAccountIncrease(contributionWage, coefficient) {
  return contributionWage * coefficient * MODEL_CONFIG.personalAccountAllocationRate * 12;
}

/**
 * 按缴费基数计算个人账户年度新增。
 *
 * 公式：年度新增 = 缴费基数 × 8% × 12。8% 来源：国发〔2005〕38号（S01）。
 *
 * @param {number} contributionBase 缴费基数（元/月）。
 * @returns {number} 个人账户年新增（元/年）。
 */
export function calculateAnnualAccountIncrease(contributionBase) {
  return contributionBase * MODEL_CONFIG.personalAccountAllocationRate * 12;
}

/**
 * 计算平均缴费指数。
 *
 * 公式：平均指数 =（历史指数 × 历史缴费年限 + 未来指数 × 未来缴费年限）÷ 总缴费年限。
 * 公式来源：国发〔2005〕38号（S01）。
 *
 * @param {number} historicalIndex 历史平均缴费指数。
 * @param {number} historicalYears 历史已缴费年限（年）。
 * @param {number} futureIndex 未来缴费指数。
 * @param {number} futureYears 未来计划缴费年限（年）。
 * @returns {number} 加权的平均缴费指数。
 * @throws {RangeError} 当 historicalYears + futureYears <= 0；本函数只校验 historicalYears + futureYears > 0；NaN 由调用方保证。
 */
export function calculateAverageContributionIndex(
  historicalIndex,
  historicalYears,
  futureIndex,
  futureYears,
) {
  const totalYears = historicalYears + futureYears;
  if (totalYears <= 0) {
    throw new RangeError("historicalYears + futureYears must be greater than 0");
  }
  return (historicalIndex * historicalYears + futureIndex * futureYears) / totalYears;
}

/**
 * 计算基础养老金（月额）。
 *
 * 公式：基础养老金 =（养老金计发基数 + 计发基数 × 平均缴费指数）÷ 2
 * × 总缴费年限 × 1%。
 * 计发比例来源：国发〔2005〕38号（S01）。
 *
 * @param {number} pensionBase 养老金计发基数（元/月）。
 * @param {number} averageIndex 平均缴费指数（K）。
 * @param {number} totalContributionYears 总缴费年限（年）。
 * @returns {number} 月基础养老金（元/月）。
 */
export function calculateBasicPension(pensionBase, averageIndex, totalContributionYears) {
  const indexedWage = pensionBase * averageIndex;
  return ((pensionBase + indexedWage) / 2) * totalContributionYears * MODEL_CONFIG.basicPensionRate;
}

/**
 * 计算个人账户养老金（月额）。
 *
 * 公式：个人账户养老金 = 个人账户储存额 ÷ 计发月数。
 * 计发月数按退休年龄查表（国发〔2005〕38号，S01）。
 *
 * @param {number} accountBalance 个人账户储存额（元）。
 * @param {number} paymentMonths 计发月数（月）。
 * @returns {number} 月个人账户养老金（元/月）。
 * @throws {RangeError} 当 paymentMonths <= 0；本函数只校验 paymentMonths > 0；NaN 由调用方保证。
 */
export function calculatePersonalAccountPension(accountBalance, paymentMonths) {
  if (paymentMonths <= 0) throw new RangeError("paymentMonths must be greater than 0");
  return accountBalance / paymentMonths;
}

/**
 * 计算养老金合计（月额）。
 *
 * 公式：合计 = 基础养老金 + 个人账户养老金。
 *
 * @param {number} basicPension 月基础养老金（元/月）。
 * @param {number} personalAccountPension 月个人账户养老金（元/月）。
 * @returns {number} 月养老金合计（元/月）。
 */
export function calculateTotalPension(basicPension, personalAccountPension) {
  return basicPension + personalAccountPension;
}
