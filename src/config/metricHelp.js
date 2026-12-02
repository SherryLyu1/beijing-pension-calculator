/**
 * 测算结果指标解释（UX-013）。
 *
 * 只解释结果页出现、但新手可能不熟悉的指标；公式依据引用 S01。
 */
export const METRIC_HELP = Object.freeze({
  averageIndex: Object.freeze({
    summary: "怎么算？",
    paragraphs: Object.freeze([
      "历年缴费工资 ÷ 当年社平工资，再按缴费年限加权平均。",
      "本工具用历史指数和未来指数加权；指数越高，基础养老金越高。",
    ]),
    sourceIds: Object.freeze(["S01"]),
  }),
  indexedWage: Object.freeze({
    summary: "怎么算？",
    paragraphs: Object.freeze([
      "退休上一年计发基数 × 平均缴费指数。",
      "它是基础养老金公式的中间量，不是你的实际月工资。",
    ]),
    sourceIds: Object.freeze(["S01"]),
  }),
  basicPension: Object.freeze({
    summary: "怎么算？",
    paragraphs: Object.freeze([
      "（计发基数 + 计发基数 × 平均缴费指数）÷ 2 × 累计缴费年限 × 1%。",
      "每满 1 年计发 1%，缴费年限和平均指数越高，基础养老金越高。",
    ]),
    sourceIds: Object.freeze(["S01"]),
  }),
  personalAccountPension: Object.freeze({
    summary: "怎么算？",
    paragraphs: Object.freeze([
      "退休时个人账户储存额 ÷ 计发月数。",
      "储存额包含历史和未来缴费划入部分；本工具暂不计算利息。",
    ]),
    sourceIds: Object.freeze(["S01"]),
  }),
  totalInvestment: Object.freeze({
    summary: "怎么算？",
    paragraphs: Object.freeze([
      "历史个人缴费 + 未来个人缴费。",
      "职工只计算个人 8%，不含单位缴费；用于计算回本年限。",
    ]),
    sourceIds: Object.freeze(["S01"]),
  }),
  paybackYears: Object.freeze({
    summary: "怎么算？",
    paragraphs: Object.freeze([
      "累计投入 ÷ 每月养老金 ÷ 12。",
      "静态口径，不含每年调整、账户利息和通胀；职工只算个人缴费部分。",
    ]),
    sourceIds: Object.freeze([]),
  }),
  staticPension: Object.freeze({
    summary: "怎么算？",
    paragraphs: Object.freeze([
      "首月养老金 × 预计领取月数。",
      "不考虑每年调整、利息和通胀，实际累计领取通常会更高。",
    ]),
    sourceIds: Object.freeze([]),
  }),
});

/** 指标顺序即展示顺序。 */
export const METRIC_HELP_IDS = Object.freeze(Object.keys(METRIC_HELP));

/**
 * 按指标取解释。
 *
 * @param {string} key 指标编号，例如 basicPension。
 * @returns {object|null} 解释配置；不存在时返回 null。
 */
export function getMetricHelp(key) {
  return METRIC_HELP[key] ?? null;
}
