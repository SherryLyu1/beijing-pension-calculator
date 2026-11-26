/**
 * 计算最低缴费年限（年）。
 *
 * 2029 年及以前为 15 年，2030 年起每年增加 0.5 年，2039 年及以后为 20 年。
 *
 * @param {number} retirementYear 退休年份，必须为出生年份加整数退休年龄得出的整数年份。
 * @returns {number} 最低缴费年限（年）。
 */
export function getMinimumContributionYears(retirementYear) {
  if (!Number.isInteger(retirementYear)) {
    throw new RangeError("retirementYear must be an integer");
  }
  if (retirementYear <= 2029) return 15;
  if (retirementYear >= 2039) return 20;
  return 15 + 0.5 * (retirementYear - 2029);
}
