import { buildTimeline } from "./ageTimeline.js";
import { buildWageSeries, mergeWageData } from "./wageForecast.js";
import { calculateAnnualContributions } from "./contributionCost.js";
import { calculateContributionBase } from "./contributionBase.js";
import {
  calculateAnnualAccountIncrease,
  calculateAverageContributionIndex,
  calculateBasicPension,
  calculatePersonalAccountPension,
  calculateTotalPension,
} from "./pension.js";
import { checkEligibility, calculatePaybackYears } from "./eligibility.js";
import { getPaymentMonths } from "../config/paymentMonths.js";
import { getSchemeConfig, normalizeScheme } from "../config/schemeConfig.js";

/**
 * 编排完整测算场景：年龄时间轴 → 工资序列 → 缴费成本与个人账户 → 养老金 →
 * 领取资格与回本年限。
 *
 * 工资数据来源优先级（规格 4.4）分两级处理：
 * - mergeWageData：用户覆盖（override）> 内置官方数据（builtin）；
 * - buildWageSeries：预测（forecast）> 近似（approximate）。
 * 本函数只负责合并记录并把合并结果交给序列生成。缴费年限从 currentYear + 1 起算到
 * 退休年份（含），因此当年记录仅作为预测锚点，不计入未来缴费。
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
 *   - paymentMonths：计发月数（月）；
 *   - annualRows：逐未来缴费年记录，每条含 year（年）、contributionWage（缴费工资，元/月）、
 *     pensionBase（计发基数，元/月）、contributionSource/pensionSource（数据来源）、
 *     annualCost（年缴费成本，元/年）、annualAccountIncrease（个人账户年新增，元/年）；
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
 * @throws {RangeError} 月养老金合计为 0 时（由 calculatePaybackYears 抛出）。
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
    scheme = "flexible",
    currentMonthlyWage,
    growthRate,
    wageGrowthRate = growthRate,
    wageData,
    overrides = [],
    fallbackEnabled = true,
  } = input;

  const normalizedScheme = normalizeScheme(scheme);
  const schemeConfig = getSchemeConfig(normalizedScheme);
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
  const missingRows = contributionYears.filter(
    (row) => row.contributionWage == null || row.pensionBase == null,
  );
  if (missingRows.length > 0) {
    if (!fallbackEnabled) {
      return {
        ...timeline,
        scheme: normalizedScheme,
        pending: true,
        missingYears: [...new Set(missingRows.map((row) => row.year))],
        annualRows: [],
        personalContributionRate: schemeConfig.personalContributionRate,
        employerContributionRate: schemeConfig.employerContributionRate,
        totalPension: null,
        basicPension: null,
        personalAccountPension: null,
        paybackYears: null,
      };
    }
    const missingRow = missingRows[0];
    const field = missingRow.contributionWage == null ? "contributionWage" : "pensionBase";
    throw new Error(`Missing wage data for ${missingRow.year} (${field})`);
  }

  const annualRows = contributionYears.map((row) => {
    const { base, index, capped } = calculateContributionBase({
      scheme: normalizedScheme,
      contributionWage: row.contributionWage,
      coefficient,
      currentMonthlyWage,
      wageGrowthRate,
      year: row.year,
      currentYear,
    });
    const contributions = calculateAnnualContributions(base, {
      personalRate: schemeConfig.personalContributionRate,
      employerRate: schemeConfig.employerContributionRate,
    });
    return {
      ...row,
      contributionBase: base,
      contributionIndex: index,
      contributionCapped: capped,
      annualCost: contributions.personal,
      employerCost: contributions.employer,
      totalAnnualCost: contributions.total,
      annualAccountIncrease: calculateAnnualAccountIncrease(base),
    };
  });

  const futureContributionCost = annualRows.reduce((sum, row) => sum + row.annualCost, 0);
  const futureEmployerCost = annualRows.reduce((sum, row) => sum + row.employerCost, 0);
  const futureTotalContributionCost = annualRows.reduce((sum, row) => sum + row.totalAnnualCost, 0);
  const futureAccountIncrease = annualRows.reduce((sum, row) => sum + row.annualAccountIncrease, 0);
  const sumFutureWages = contributionYears.reduce((sum, row) => sum + row.contributionWage, 0);
  const sumContributionBases = annualRows.reduce((sum, row) => sum + row.contributionBase, 0);

  const retirementAccountBalance = accountBalance + futureAccountIncrease;
  const paymentMonths = getPaymentMonths(retirementAge);
  const personalAccountPension = calculatePersonalAccountPension(
    retirementAccountBalance,
    paymentMonths,
  );

  const totalContributionYears = historicalYears + timeline.futureYears;
  const futureAverageIndex =
    annualRows.length > 0
      ? annualRows.reduce((sum, row) => sum + row.contributionIndex, 0) / annualRows.length
      : coefficient;
  const averageIndex = calculateAverageContributionIndex(
    historicalIndex,
    historicalYears,
    normalizedScheme === "employee" ? futureAverageIndex : coefficient,
    timeline.futureYears,
  );
  const retirementPreviousRow = series.find((row) => row.year === timeline.retirementPreviousYear);
  // buildWageSeries 始终生成 startYear 到 retirementYear 的连续年份，
  // 而 retirementPreviousYear >= startYear，因此该行必然存在。
  if (retirementPreviousRow.pensionBase == null) {
    throw new Error("Missing pension base for retirement previous year");
  }
  // indexedWage 必须与 calculateBasicPension 内部的 pensionBase * averageIndex 一致。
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
  const payoutYears = lifeExpectancy - retirementAge;

  return {
    ...timeline,
    scheme: normalizedScheme,
    personalContributionRate: schemeConfig.personalContributionRate,
    employerContributionRate: schemeConfig.employerContributionRate,
    paymentMonths,
    annualRows,
    sumFutureWages,
    sumContributionBases,
    futureContributionCost,
    futureEmployerCost,
    futureTotalContributionCost,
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
