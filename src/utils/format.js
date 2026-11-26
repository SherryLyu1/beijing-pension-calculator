/**
 * 将数值格式化为人民币金额（两位小数）。
 *
 * @param {number|null|undefined} value 金额（元）。
 * @returns {string} 格式化金额；null、undefined 或 NaN 返回 “—”。
 */
export function formatCurrency(value) {
  if (value == null || Number.isNaN(value)) {
    return "—";
  }
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "CNY",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * 将数值格式化为指定小数位的数字（不带货币符号）。
 *
 * @param {number|null|undefined} value 数值。
 * @param {number} [digits=2] 小数位数。
 * @returns {string} 格式化数字；null、undefined 或 NaN 返回 “—”。
 */
export function formatNumber(value, digits = 2) {
  if (value == null || Number.isNaN(value)) {
    return "—";
  }
  return new Intl.NumberFormat("zh-CN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}
