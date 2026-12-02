export const WAGE_DATA_VERSION = "2026.1";
export const WAGE_DATA_LAST_VERIFIED = "2026-11-30";

export const WAGE_DATA = Object.freeze([
  Object.freeze({
    year: 2025,
    kind: "historical",
    contributionWage: 11937,
    pensionBase: 12049,
    source:
      "北京市人社局：2025年度缴费基数上下限通告（京人社发〔2025〕11号）；2025年养老金计发基数通告（京人社发〔2025〕13号）",
    sourceUrl: "https://rsj.beijing.gov.cn/xxgk/2024zcwj/202509/t20250918_4204880.html",
    updatedAt: "2026-11-26",
  }),
  Object.freeze({
    year: 2026,
    contributionWage: 12116,
    pensionBase: 12170,
    source:
      "北京市人社局：2026年度缴费基数上下限通告（京人社发〔2026〕7号，上限36348/下限7270，全口径社平约12116元）；2026年养老金计发基数通告（京人社发〔2026〕12号，12170元/月）",
    sourceUrl: "https://rsj.beijing.gov.cn/xxgk/2024zcwj/202608/t20260821_4831461.html",
    sourceRefs: Object.freeze({
      contributionWage: Object.freeze({ sourceId: "S05", year: 2026 }),
      pensionBase: Object.freeze({ sourceId: "S04", year: 2026 }),
    }),
    updatedAt: "2026-11-30",
  }),
]);
