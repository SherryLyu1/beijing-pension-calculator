/**
 * 字段帮助文案（UX-001）。
 *
 * 组件只负责渲染，文案与来源编号集中在这里维护。
 * - sourceIds：政策依据，用 SourceCitation 渲染成「依据 Sxx」；
 * - entrySourceIds：查询入口，从 policySources.js 取 URL 渲染成官方链接。
 *
 * 段落里不写 URL、不写政策文号，避免同一信息维护两份。
 */
export const FIELD_HELP = Object.freeze({
  birthYear: Object.freeze({
    summary: "怎么确定？",
    paragraphs: Object.freeze([
      "按身份证上的出生年份填写；系统按自然年推算当前年龄，不区分生日月份。",
    ]),
    sourceIds: Object.freeze([]),
    entrySourceIds: Object.freeze([]),
  }),
  startContributionYear: Object.freeze({
    summary: "从哪找？",
    paragraphs: Object.freeze([
      "可选字段，只用于核对参保经历，不参与测算结果。",
      "从个人权益记录单的「首次参保时间」找；不确定可以留空。",
    ]),
    sourceIds: Object.freeze([]),
    entrySourceIds: Object.freeze(["S06", "S07"]),
  }),
  retirementAge: Object.freeze({
    summary: "怎么确定？",
    paragraphs: Object.freeze([
      "职工按本人性别、岗位类别、出生年份和渐进式延迟退休政策确定；灵活就业按参保身份和北京现行规定确定。",
      "本工具不自动判定，请按单位人事、12333 或社保经办机构的答复，填写 40–70 的整数年龄。",
    ]),
    sourceIds: Object.freeze(["S02"]),
    entrySourceIds: Object.freeze(["S07"]),
  }),
  lifeExpectancy: Object.freeze({
    summary: "怎么估？",
    paragraphs: Object.freeze([
      "这是个人假设，用于计算领取年限和回本年限，不是官方公布的寿命。",
      "建议按家庭情况保守估计；调整后结果会立即更新。",
    ]),
    sourceIds: Object.freeze([]),
    entrySourceIds: Object.freeze([]),
  }),
  historicalYears: Object.freeze({
    summary: "从哪找？",
    paragraphs: Object.freeze([
      "填个人权益记录单里的「累计实际缴费年限」，只算已经发生的缴费，不含未来。",
      "可以带小数（如 10.5 年）；从国家社保平台或北京人社查询。",
    ]),
    sourceIds: Object.freeze([]),
    entrySourceIds: Object.freeze(["S06", "S07"]),
  }),
  historicalIndex: Object.freeze({
    summary: "怎么算？",
    paragraphs: Object.freeze([
      "历年缴费基数 ÷ 当年社平工资，再按缴费年限加权平均。",
      "可从个人权益记录单的历年缴费基数估算；不清楚时先按 0.6 保守估算，结果可能偏低。",
    ]),
    sourceIds: Object.freeze([]),
    entrySourceIds: Object.freeze(["S06", "S07"]),
  }),
  accountBalance: Object.freeze({
    summary: "怎么查？",
    paragraphs: Object.freeze([
      "填个人权益记录单里的「个人账户储存额」，不是银行卡余额，也不是单位缴费总额。",
      "可通过国家社保平台、北京人社、12333 或社保经办机构查询。",
    ]),
    sourceIds: Object.freeze(["S06", "S07"]),
    entrySourceIds: Object.freeze(["S06", "S07"]),
  }),
  historicalContribution: Object.freeze({
    summary: "填什么？",
    paragraphs: Object.freeze([
      "历史个人缴费总额，只用于计算累计投入和回本年限，不影响每月养老金。",
      "不知道可以留空，按 0 计算。",
    ]),
    sourceIds: Object.freeze([]),
    entrySourceIds: Object.freeze([]),
  }),
  coefficient: Object.freeze({
    summary: "怎么选？",
    paragraphs: Object.freeze([
      "未来按社平工资的百分之多少缴费：60% 最低，300% 最高。",
      "K 越高，缴费成本和账户积累越多；基础养老金也会随缴费指数变化。",
    ]),
    sourceIds: Object.freeze(["S03"]),
    entrySourceIds: Object.freeze([]),
  }),
  currentMonthlyWage: Object.freeze({
    summary: "从哪找？",
    paragraphs: Object.freeze([
      "填当前月工资，系统按当年社平工资的 60%–300% 封顶后作为缴费基数。",
      "可从工资条或劳动合同找；奖金、补贴是否计入，以单位申报口径为准。",
    ]),
    sourceIds: Object.freeze(["S03"]),
    entrySourceIds: Object.freeze([]),
  }),
  wageGrowthRate: Object.freeze({
    summary: "怎么估？",
    paragraphs: Object.freeze([
      "个人工资年增长的假设值，用于预测未来缴费基数。",
      "可按行业和岗位的历史涨幅估算；长期不建议明显高于社平工资增速。",
    ]),
    sourceIds: Object.freeze([]),
    entrySourceIds: Object.freeze([]),
  }),
  growthRate: Object.freeze({
    summary: "怎么估？",
    paragraphs: Object.freeze([
      "社平工资年增长的假设值，用于预测未来社平工资和计发基数。",
      "可参考近年官方通告的涨幅；未来可能放缓，保守测算可取低值。",
    ]),
    sourceIds: Object.freeze([]),
    entrySourceIds: Object.freeze([]),
  }),
});

/** 字段顺序即页面顺序，供遍历和校验使用。 */
export const FIELD_HELP_IDS = Object.freeze(Object.keys(FIELD_HELP));

/**
 * 按字段名取帮助文案。
 *
 * @param {string} field 字段名，例如 accountBalance。
 * @returns {object|null} 帮助配置；不存在时返回 null。
 */
export function getFieldHelp(field) {
  return FIELD_HELP[field] ?? null;
}
