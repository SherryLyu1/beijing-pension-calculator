import { getMinimumContributionYears } from "../config/minimumContributionYears.js";

/**
 * Check whether the projected total contribution years meet the minimum
 * contribution years for the retirement year.
 * @param {number} totalContributionYears - historical + future years
 * @param {number} retirementYear - integer year
 * @returns {{ minimumYears: number, eligible: boolean }}
 */
export function checkEligibility(totalContributionYears, retirementYear) {
  const minimumYears = getMinimumContributionYears(retirementYear);
  return {
    minimumYears,
    eligible: totalContributionYears >= minimumYears,
  };
}

/**
 * Payback years = total investment / annual pension.
 * @param {number} totalInvestment - historical + future contributions
 * @param {number} monthlyPension - first-month pension
 * @returns {number} years
 * @throws {RangeError} when monthlyPension is not positive
 */
export function calculatePaybackYears(totalInvestment, monthlyPension) {
  if (monthlyPension <= 0) throw new RangeError("monthlyPension must be greater than 0");
  return totalInvestment / (monthlyPension * 12);
}
