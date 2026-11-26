export const SOURCE = Object.freeze({
  BUILTIN: "builtin",
  OVERRIDE: "override",
  FORECAST: "forecast",
  APPROXIMATE: "approximate",
});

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

export function buildWageSeries({
  records,
  startYear,
  endYear,
  growthRate,
  fallbackEnabled = true,
}) {
  const byYear = new Map(records.map((record) => [record.year, record]));

  // Seed from the latest record before startYear so 2025 built-in data can
  // forecast 2026 when the calculator starts at the current year.
  const prior = records.filter((record) => record.year < startYear).sort((a, b) => a.year - b.year);
  let lastContribution = null;
  let lastPension = null;
  for (const record of prior) {
    if (record.contributionWage != null) lastContribution = record.contributionWage;
    if (record.pensionBase != null) lastPension = record.pensionBase;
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
      contributionSource = record.contributionSource ?? SOURCE.BUILTIN;
    } else if (lastContribution != null) {
      contributionWage = lastContribution * (1 + growthRate);
      contributionSource = SOURCE.FORECAST;
    } else if (fallbackEnabled && record?.pensionBase != null) {
      contributionWage = record.pensionBase;
      contributionSource = SOURCE.APPROXIMATE;
    } else if (fallbackEnabled && lastPension != null) {
      contributionWage = lastPension * (1 + growthRate);
      contributionSource = SOURCE.APPROXIMATE;
    }

    if (record?.pensionBase != null) {
      pensionBase = record.pensionBase;
      pensionSource = record.pensionSource ?? SOURCE.BUILTIN;
    } else if (lastPension != null) {
      pensionBase = lastPension * (1 + growthRate);
      pensionSource = SOURCE.FORECAST;
    } else if (fallbackEnabled && record?.contributionWage != null) {
      pensionBase = record.contributionWage;
      pensionSource = SOURCE.APPROXIMATE;
    } else if (fallbackEnabled && lastContribution != null) {
      pensionBase = lastContribution * (1 + growthRate);
      pensionSource = SOURCE.APPROXIMATE;
    }

    if (contributionWage != null) lastContribution = contributionWage;
    if (pensionBase != null) lastPension = pensionBase;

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
