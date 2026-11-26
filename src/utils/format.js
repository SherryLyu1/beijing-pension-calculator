const currencyFormatter = new Intl.NumberFormat("zh-CN", {
  style: "currency",
  currency: "CNY",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const numberFormatters = new Map();

/**
 * 获取按小数位缓存的数字格式化器。
 *
 * @param {number} digits 小数位数。
 * @returns {Intl.NumberFormat} 格式化器。
 */
function getNumberFormatter(digits) {
  if (!numberFormatters.has(digits)) {
    numberFormatters.set(
      digits,
      new Intl.NumberFormat("zh-CN", {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      }),
    );
  }
  return numberFormatters.get(digits);
}

/**
 * 判断值是否可用于格式化。
 *
 * @param {unknown} value 待判断值。
 * @returns {boolean} 是否为有限数值。
 */
function isFormattable(value) {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * 将数值格式化为人民币金额（两位小数）。
 *
 * @param {number|null|undefined} value 金额（元）。
 * @returns {string} 格式化金额；null、undefined、NaN 或 Infinity 返回 “—”。
 */
export function formatCurrency(value) {
  if (!isFormattable(value)) {
    return "—";
  }
  return currencyFormatter.format(value);
}

/**
 * 将数值格式化为指定小数位的数字（不带货币符号）。
 *
 * @param {number|null|undefined} value 数值。
 * @param {number} [digits=2] 小数位数。
 * @returns {string} 格式化数字；null、undefined、NaN 或 Infinity 返回 “—”。
 */
export function formatNumber(value, digits = 2) {
  if (!isFormattable(value)) {
    return "—";
  }
  return getNumberFormatter(digits).format(value);
}
