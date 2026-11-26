const currencyFormatter = new Intl.NumberFormat("zh-CN", {
  style: "currency",
  currency: "CNY",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * 年限格式化器：至少 1 位小数，最多 4 位。
 *
 * 历史缴费年限允许任意小数（规格 4.3），固定 1 位会把 17.95 显示成 18.0，
 * 从而出现「18.0 年低于 18.0 年」的矛盾。保留最多 4 位可覆盖实际输入精度，
 * 同时让整数年限仍显示为 35.0。
 */
const yearsFormatter = new Intl.NumberFormat("zh-CN", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 4,
});

const numberFormatters = new Map();

/**
 * 获取按小数位与分组选项缓存的数字格式化器。
 *
 * @param {number} digits 小数位数。
 * @param {boolean} [useGrouping=true] 是否使用千位分隔符。
 * @returns {Intl.NumberFormat} 格式化器。
 */
function getNumberFormatter(digits, useGrouping = true) {
  const cacheKey = `${digits}:${useGrouping}`;
  if (!numberFormatters.has(cacheKey)) {
    numberFormatters.set(
      cacheKey,
      new Intl.NumberFormat("zh-CN", {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
        useGrouping,
      }),
    );
  }
  return numberFormatters.get(cacheKey);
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
 * @param {object} [options]
 * @param {boolean} [options.useGrouping=true] 是否使用千位分隔符；年份、年龄、月数等整数建议关闭。
 * @returns {string} 格式化数字；null、undefined、NaN 或 Infinity 返回 “—”。
 */
export function formatNumber(value, digits = 2, { useGrouping = true } = {}) {
  if (!isFormattable(value)) {
    return "—";
  }
  return getNumberFormatter(digits, useGrouping).format(value);
}

/**
 * 将年限格式化为至少 1 位、最多 4 位小数。
 *
 * @param {number|null|undefined} value 年限。
 * @returns {string} 格式化年限；null、undefined、NaN 或 Infinity 返回 “—”。
 */
export function formatYears(value) {
  if (!isFormattable(value)) {
    return "—";
  }
  return yearsFormatter.format(value);
}
