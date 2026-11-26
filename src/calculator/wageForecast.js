export const SOURCE = Object.freeze({
  BUILTIN: "builtin",
  OVERRIDE: "override",
  FORECAST: "forecast",
  APPROXIMATE: "approximate",
});

/**
 * 合并内置工资数据与用户覆盖。
 *
 * 完整来源优先级（规格 4.4）：用户覆盖 > 内置官方数据 > 预测 > 近似。
 * 本函数只处理前两级；预测（forecast）与近似（approximate）不会在这里
 * 产生，只由 buildWageSeries 在缺值年份按同一优先级生成。
 *
 * @param {Array<object>} builtinRecords 内置官方记录；每条必须含整数 year，
 *   可选 contributionWage、pensionBase、source、sourceUrl、updatedAt、remark。
 * @param {Array<object>} [overrides=[]] 用户覆盖；每条必须含整数 year，
 *   可选 contributionWage、pensionBase、remark、updatedAt。
 * @returns {Array<object>} 按年份升序的新数组；每条记录含 sourceType，以及
 *   contributionSource、pensionSource（该序列缺失时为 null）。
 */
export function mergeWageData(builtinRecords, overrides = []) {
  const map = new Map();
  for (const record of builtinRecords) {
    map.set(record.year, {
      ...record,
      sourceType: SOURCE.BUILTIN,
      contributionSource: record.contributionWage != null ? SOURCE.BUILTIN : null,
      pensionSource: record.pensionBase != null ? SOURCE.BUILTIN : null,
    });
  }
  for (const override of overrides) {
    const base = map.get(override.year) ?? { year: override.year };
    map.set(override.year, {
      ...base,
      contributionWage: override.contributionWage ?? base.contributionWage ?? null,
      pensionBase: override.pensionBase ?? base.pensionBase ?? null,
      contributionSource:
        override.contributionWage != null ? SOURCE.OVERRIDE : (base.contributionSource ?? null),
      pensionSource: override.pensionBase != null ? SOURCE.OVERRIDE : (base.pensionSource ?? null),
      sourceType: SOURCE.OVERRIDE,
      remark: override.remark ?? base.remark,
      updatedAt: override.updatedAt ?? base.updatedAt,
    });
  }
  return [...map.values()].sort((a, b) => a.year - b.year);
}

/**
 * 生成 startYear 到 endYear（含端点）的工资序列。
 *
 * 来源优先级（规格 4.4）：用户覆盖 > 内置官方数据 > 预测 > 近似。
 * - 当年有记录时使用记录值及其来源；
 * - 否则若目标序列已有锚点（startYear 之前的记录或已生成的年份），
 *   按增长率复利预测（forecast）；
 * - 否则仅在 fallbackEnabled 时，用另一序列的值或预测值近似（approximate）。
 * 规格 12.2 的近似场景只在目标序列没有锚点时发生，不会覆盖 forecast。
 *
 * @param {object} input
 * @param {Array<object>} input.records 记录数组（通常为 mergeWageData 输出）；
 *   每条必须含整数 year，contributionWage、pensionBase 可为 null。
 * @param {number} input.startYear 起始年份（整数，含）。
 * @param {number} input.endYear 结束年份（整数，含）。
 * @param {number} input.growthRate 年增长率（如 0.02）。
 * @param {boolean} [input.fallbackEnabled=true] 目标序列无锚点时是否允许跨序列近似。
 * @returns {Array<{year: number, contributionWage: number|null, pensionBase: number|null, contributionSource: string|null, pensionSource: string|null}>} 按年份升序的序列。
 */
export function buildWageSeries({
  records,
  startYear,
  endYear,
  growthRate,
  fallbackEnabled = true,
}) {
  const byYear = new Map(records.map((record) => [record.year, record]));

  // 预置锚点取 startYear 之前最后一条记录。预测按完整年份差复利：从 2025
  // 数据起算 2030 年应为 2025 值 × (1 + growthRate)^5，而不是只增长一年。
  // 锚点年份在记录值、预测值或近似值被采用时同步更新。
  const prior = records.filter((record) => record.year < startYear).sort((a, b) => a.year - b.year);
  let lastContribution = null;
  let lastContributionYear = null;
  let lastPension = null;
  let lastPensionYear = null;
  for (const record of prior) {
    if (record.contributionWage != null) {
      lastContribution = record.contributionWage;
      lastContributionYear = record.year;
    }
    if (record.pensionBase != null) {
      lastPension = record.pensionBase;
      lastPensionYear = record.year;
    }
  }

  const series = [];

  for (let year = startYear; year <= endYear; year += 1) {
    const record = byYear.get(year);
    let contributionWage = null;
    let contributionSource = null;
    let pensionBase = null;
    let pensionSource = null;

    if (record?.contributionWage != null) {
      contributionWage = record.contributionWage;
      contributionSource = record.contributionSource ?? record.sourceType ?? SOURCE.BUILTIN;
    } else if (lastContribution != null) {
      contributionWage = lastContribution * Math.pow(1 + growthRate, year - lastContributionYear);
      contributionSource = SOURCE.FORECAST;
    } else if (fallbackEnabled && record?.pensionBase != null) {
      contributionWage = record.pensionBase;
      contributionSource = SOURCE.APPROXIMATE;
    } else if (fallbackEnabled && lastPension != null) {
      contributionWage = lastPension * Math.pow(1 + growthRate, year - lastPensionYear);
      contributionSource = SOURCE.APPROXIMATE;
    }

    if (record?.pensionBase != null) {
      pensionBase = record.pensionBase;
      pensionSource = record.pensionSource ?? record.sourceType ?? SOURCE.BUILTIN;
    } else if (lastPension != null) {
      pensionBase = lastPension * Math.pow(1 + growthRate, year - lastPensionYear);
      pensionSource = SOURCE.FORECAST;
    } else if (fallbackEnabled && record?.contributionWage != null) {
      pensionBase = record.contributionWage;
      pensionSource = SOURCE.APPROXIMATE;
    } else if (fallbackEnabled && lastContribution != null) {
      pensionBase = lastContribution * Math.pow(1 + growthRate, year - lastContributionYear);
      pensionSource = SOURCE.APPROXIMATE;
    }

    if (contributionWage != null) {
      lastContribution = contributionWage;
      lastContributionYear = year;
    }
    if (pensionBase != null) {
      lastPension = pensionBase;
      lastPensionYear = year;
    }

    series.push({
      year,
      contributionWage,
      pensionBase,
      contributionSource,
      pensionSource,
    });
  }

  return series;
}
