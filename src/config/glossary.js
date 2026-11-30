/**
 * 术语表（UX-001）。
 *
 * 只解释工具里出现、但新手可能不熟悉的词；详细政策依据放在来源页。
 */
export const GLOSSARY = Object.freeze({
  contributionBase: Object.freeze({
    term: "缴费基数",
    definition:
      "计算缴费金额的工资基数。职工按本人工资，在社平工资 60%–300% 之间封顶；灵活就业在 60%–300% 之间自选。",
  }),
  contributionIndex: Object.freeze({
    term: "缴费指数",
    definition: "缴费基数 ÷ 当年社平工资，反映缴费水平；最低 0.6，最高 3.0。",
  }),
  pensionBase: Object.freeze({
    term: "计发基数",
    definition: "计算基础养老金使用的官方基数，由北京市每年公布，工具内置当年数据。",
  }),
  accountBalance: Object.freeze({
    term: "个人账户储存额",
    definition:
      "个人缴费中按 8% 划入个人账户的累计本息；填写的余额作为测算起点，工具暂不另算利息。",
  }),
  coefficient: Object.freeze({
    term: "K（未来缴费指数）",
    definition: "灵活就业人员未来按社平工资的百分之多少缴费，60%–300% 之间选择。",
  }),
  growthRate: Object.freeze({
    term: "g（社平工资年增长率）",
    definition: "预测未来社平工资和计发基数的年增长假设，由用户填写。",
  }),
  minimumYears: Object.freeze({
    term: "最低缴费年限",
    definition: "领取基本养老金要求的最低累计缴费年限；2030 年起从 15 年逐步提高到 20 年。",
  }),
  paybackYears: Object.freeze({
    term: "回本年限",
    definition: "累计领取的养老金达到个人累计缴费所需的时间；职工只计算个人缴费部分。",
  }),
});

/** 术语顺序即展示顺序。 */
export const GLOSSARY_IDS = Object.freeze(Object.keys(GLOSSARY));

/**
 * 按编号取术语。
 *
 * @param {string} id 术语编号，例如 contributionBase。
 * @returns {object|null} 术语记录；不存在时返回 null。
 */
export function getGlossaryTerm(id) {
  return GLOSSARY[id] ?? null;
}
