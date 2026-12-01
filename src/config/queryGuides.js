/**
 * 查询指引配置（UX-006）。
 *
 * 只维护稳定锚点：官方来源编号、查询关键词、渠道名和搜索词。
 * 不写菜单路径、二维码或小程序深链，避免官方改版后整段失效。
 */
export const QUERY_GUIDE_FEEDBACK_URL =
  "https://github.com/SherryLyu1/beijing-pension-calculator/issues/new?template=query-guide.yml";

const CHANNELS = Object.freeze([
  Object.freeze({ type: "official", label: "官网" }),
  Object.freeze({
    type: "wechat",
    label: "微信",
    searchTerms: Object.freeze(["京通", "北京人社"]),
  }),
  Object.freeze({
    type: "alipay",
    label: "支付宝",
    searchTerms: Object.freeze(["市民中心", "社保"]),
  }),
  Object.freeze({ type: "phone", label: "电话", value: "12333" }),
]);

export const QUERY_GUIDES = Object.freeze({
  retirementAge: Object.freeze({
    id: "retirement-age",
    title: "退休年龄",
    what: "查的是你的法定退休年龄口径，不是预计退休年份。",
    keywords: Object.freeze(["法定退休年龄", "渐进式延迟退休", "北京 灵活就业 退休年龄"]),
    entrySourceIds: Object.freeze(["S07"]),
    channels: CHANNELS,
    fallback: "12333 / 社保经办机构",
    lastVerified: "2026-11-30",
  }),
  accountBalance: Object.freeze({
    id: "account-balance",
    title: "个人账户余额",
    what: "查的是个人账户储存额，不是银行卡余额，也不是单位缴费总额。",
    keywords: Object.freeze(["个人权益记录单", "个人账户储存额"]),
    entrySourceIds: Object.freeze(["S06", "S07"]),
    channels: CHANNELS,
    fallback: "12333 / 社保经办机构",
    lastVerified: "2026-11-30",
  }),
});

/** 查询主题顺序即展示顺序。 */
export const QUERY_GUIDE_IDS = Object.freeze(Object.keys(QUERY_GUIDES));

/**
 * 按主题取查询指引。
 *
 * @param {string} id 主题编号，例如 accountBalance。
 * @returns {object|null} 指引配置；不存在时返回 null。
 */
export function getQueryGuide(id) {
  return QUERY_GUIDES[id] ?? null;
}
