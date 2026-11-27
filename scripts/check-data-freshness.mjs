import { fileURLToPath } from "node:url";
import { WAGE_DATA } from "../src/data/wageData.js";

/**
 * 判断内置数据是否过期。
 *
 * @param {number} latestYear 内置数据最新年份。
 * @param {number} currentYear 当前年份。
 * @returns {boolean} 落后 2 年及以上时为 true。
 */
export function isDataStale(latestYear, currentYear) {
  return currentYear - latestYear >= 2;
}

/**
 * 取内置数据的最新年度。
 *
 * @param {Array<{year: number}>} [data] 工资数据，默认使用 WAGE_DATA。
 * @returns {number} 最新年份。
 */
export function latestWageYear(data = WAGE_DATA) {
  return data.reduce((max, record) => Math.max(max, record.year), 0);
}

/**
 * CLI 入口。
 *
 * @returns {void}
 */
function main() {
  const latestYear = latestWageYear();
  const currentYear = new Date().getFullYear();
  const stale = isDataStale(latestYear, currentYear);

  console.log(`内置数据最新年份：${latestYear}；当前年份：${currentYear}`);
  if (stale) {
    console.error("内置数据已落后 2 年以上，请按 docs/DATA_UPDATE.md 更新 wageData.js。");
    process.exitCode = 1;
    return;
  }
  console.log("数据时效检查通过。");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
