export function getMinimumContributionYears(retirementYear) {
  if (retirementYear <= 2029) return 15;
  if (retirementYear >= 2039) return 20;
  return 15 + 0.5 * (retirementYear - 2029);
}
