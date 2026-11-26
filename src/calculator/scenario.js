import { buildTimeline } from "./ageTimeline.js";
import { buildWageSeries, mergeWageData } from "./wageForecast.js";
import { calculateAnnualContributionCost } from "./contributionCost.js";
import {
  calculateAnnualPersonalAccountIncrease,
  calculateAverageContributionIndex,
  calculateBasicPension,
  calculatePersonalAccountPension,
  calculateTotalPension,
} from "./pension.js";
import { checkEligibility, calculatePaybackYears } from "./eligibility.js";
import { getPaymentMonths } from "../config/paymentMonths.js";

/**
 * 编排完整测算场景：年龄时间轴 → 工资序列 → 缴费成本与个人账户 → 养老金 →
 * 领取资格与回本年限。
 *
 * 工资数据来源优先级（规格 4.4）：用户覆盖 > 内置官方数据 > 预测 > 近似，
 * 该优先级由 buildWageSeries 统一处理；本函数只传入合并后的记录。缴费年限从
 * currentYear + 1 起算到退休年份（含），因此当年记录仅作为预测锚点，不计入未来缴费。
 *
 * @param {object} input
 * @param {number} input.currentYear 当前测算年份（整数）。
 * @param {number} input.birthYear 出生年份（整数）。
 * @param {number} input.retirementAge 退休年龄（40–70 的整数）。
 * @param {number} input.lifeExpectancy 预期寿命（岁），不得小于退休年龄。
 * @param {number} input.historicalYears 历史已缴费年限（年）。
 * @param {number} input.historicalIndex 历史平均缴费指数。
 * @param {number} input.accountBalance 当前个人账户储存额（元）。
 * @param {number} [input.historicalContribution=0] 历史已缴总成本（元）。
 * @param {number} input.coefficient 未来缴费指数（K）。
 * @param {number} input.growthRate 工资年增长率（如 0.02）。
 * @param {Array<object>} input.wageData 内置官方工资记录。
 * @param {Array<object>} [input.overrides=[]] 用户覆盖记录。
 * @param {boolean} [input.fallbackEnabled=true] 目标序列无锚点时是否允许跨序列近似。
 * @returns {object} 测算结果，关键字段：
 *   - currentAge/retirementYear/futureYears/retirementPreviousYear：时间轴；
 *   - paymentMonths：计发月数；
 *   - annualRows：逐年缴费工资、成本与账户新增；
 *   - sumFutureWages：未来缴费工资合计（元）；
 *   - futureContributionCost/totalInvestment：未来缴费成本与总投入（元）；
 *   - futureAccountIncrease/retirementAccountBalance：账户新增与退休时余额（元）；
 *   - personalAccountPension：月个人账户养老金（元/月）；
 *   - totalContributionYears/averageIndex：总缴费年限（年）与平均缴费指数；
 *   - retirementPreviousPensionBase/indexedWage：退休上年在岗工资与指数化工资（元/月）；
 *   - basicPension/totalPension：月基础养老金与月养老金合计（元/月）；
 *   - futurePensionStatic/payoutYears：静态领取总额（元）与领取年限（年）；
 *   - paybackYears：静态回本年限（年）；
 *   - minimumYears/eligible：最低缴费年限（年）与是否达标。
 * @throws {RangeError} lifeExpectancy 小于 retirementAge 时。
 * @throws {Error} 缴费区间或退休上一年缺少工资/计发基数数据时。
 */
export function calculateScenario(input) {
  const {
    currentYear,
    birthYear,
    retirementAge,
    lifeExpectancy,
    historicalYears,
    historicalIndex,
    accountBalance,
    historicalContribution = 0,
    coefficient,
    growthRate,
    wageData,
    overrides = [],
    fallbackEnabled = true,
  } = input;

  const timeline = buildTimeline({ birthYear, retirementAge, currentYear });
  if (lifeExpectancy < retirementAge) {
    throw new RangeError("lifeExpectancy must be greater than or equal to retirementAge");
  }

  const records = mergeWageData(wageData, overrides);
  const series = buildWageSeries({
    records,
    startYear: currentYear,
    endYear: timeline.retirementYear,
    growthRate,
    fallbackEnabled,
  });

  const contributionYears = series.filter(
    (row) => row.year >= timeline.startYear && row.year <= timeline.retirementYear,
  );
  if (contributionYears.some((row) => row.contributionWage == null || row.pensionBase == null)) {
    throw new Error("Missing wage data");
  }

  const annualRows = contributionYears.map((row) => ({
    ...row,
    annualCost: calculateAnnualContributionCost(row.contributionWage, coefficient),
    annualAccountIncrease: calculateAnnualPersonalAccountIncrease(
      row.contributionWage,
      coefficient,
    ),
  }));

  const futureContributionCost = annualRows.reduce((sum, row) => sum + row.annualCost, 0);
  const futureAccountIncrease = annualRows.reduce((sum, row) => sum + row.annualAccountIncrease, 0);
  const sumFutureWages = contributionYears.reduce((sum, row) => sum + row.contributionWage, 0);

  const retirementAccountBalance = accountBalance + futureAccountIncrease;
  const paymentMonths = getPaymentMonths(retirementAge);
  const personalAccountPension = calculatePersonalAccountPension(
    retirementAccountBalance,
    paymentMonths,
  );

  const totalContributionYears = historicalYears + timeline.futureYears;
  const averageIndex = calculateAverageContributionIndex(
    historicalIndex,
    historicalYears,
    coefficient,
    timeline.futureYears,
  );
  const retirementPreviousRow = series.find((row) => row.year === timeline.retirementPreviousYear);
  if (!retirementPreviousRow || retirementPreviousRow.pensionBase == null) {
    throw new Error("Missing pension base for retirement previous year");
  }
  const indexedWage = retirementPreviousRow.pensionBase * averageIndex;
  const basicPension = calculateBasicPension(
    retirementPreviousRow.pensionBase,
    averageIndex,
    totalContributionYears,
  );
  const totalPension = calculateTotalPension(basicPension, personalAccountPension);

  const eligibility = checkEligibility(totalContributionYears, timeline.retirementYear);
  const totalInvestment = historicalContribution + futureContributionCost;
  const paybackYears = calculatePaybackYears(totalInvestment, totalPension);
  const payoutYears = Math.max(lifeExpectancy - retirementAge, 0);

  return {
    ...timeline,
    paymentMonths,
    annualRows,
    sumFutureWages,
    futureContributionCost,
    futureAccountIncrease,
    retirementAccountBalance,
    personalAccountPension,
    totalContributionYears,
    averageIndex,
    retirementPreviousPensionBase: retirementPreviousRow.pensionBase,
    indexedWage,
    basicPension,
    totalPension,
    futurePensionStatic: totalPension * payoutYears * 12,
    payoutYears,
    totalInvestment,
    paybackYears,
    minimumYears: eligibility.minimumYears,
    eligible: eligibility.eligible,
  };
}
