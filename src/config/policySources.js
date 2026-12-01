import { WAGE_DATA_LAST_VERIFIED } from "../data/wageData.js";

/**
 * 政策与数据来源清单（规格附录 A）。
 *
 * 所有官方 URL 集中在本文件，组件不得硬编码政策链接。
 *
 * POLICY_SOURCES_LAST_VERIFIED 是“全量来源”的默认核验日期。
 * S04/S05 是内置工资数据的直接来源，单独使用 WAGE_DATA_LAST_VERIFIED，
 * 这样数据更新时来源日期自动跟随，不需要维护第二份日期。
 */
export const POLICY_SOURCES_LAST_VERIFIED = "2026-11-26";

/**
 * 构造带年度版本的来源。顶层字段始终指向最新版，旧接口 getPolicySource(id)
 * 行为不变；年度查询走 versions。
 *
 * @param {object} base 来源公共字段：id、title、issuer、purpose。
 * @param {Array<object>} versions 年度版本：year、documentNumber、date、url、lastVerified。
 * @returns {object} 冻结的来源记录。
 */
function createDatedSource(base, versions) {
  const normalized = versions.map((version) => Object.freeze({ ...version }));
  const latest = normalized[normalized.length - 1];

  return Object.freeze({
    ...base,
    ...latest,
    versions: Object.freeze(normalized),
  });
}

export const POLICY_SOURCES = Object.freeze([
  Object.freeze({
    id: "S01",
    title: "国务院关于完善企业职工基本养老保险制度的决定",
    issuer: "国务院",
    documentNumber: "国发〔2005〕38 号",
    date: "2005-12-03",
    purpose:
      "基础养老金公式、个人账户养老金公式、计发月数表、灵活就业 20% 缴费比例、8% 个人账户划入比例",
    url: "https://www.gov.cn/zhengce/content/2008-03/28/content_7376.htm",
    lastVerified: POLICY_SOURCES_LAST_VERIFIED,
  }),
  Object.freeze({
    id: "S02",
    title:
      "全国人民代表大会常务委员会关于实施渐进式延迟法定退休年龄的决定（附国务院关于渐进式延迟法定退休年龄的办法）",
    issuer: "全国人大常委会",
    documentNumber: "—",
    date: "2024-09-13 通过，2025-01-01 施行",
    purpose: "退休年龄、最低缴费年限 2030 年起逐步提高至 20 年、弹性退休",
    url: "https://www.mohrss.gov.cn/wap/zc/fgwj/202411/t20241125_530761.html",
    lastVerified: POLICY_SOURCES_LAST_VERIFIED,
  }),
  Object.freeze({
    id: "S03",
    title: "国务院办公厅关于印发降低社会保险费率综合方案的通知",
    issuer: "国务院办公厅",
    documentNumber: "国办发〔2019〕13 号",
    date: "2019-04-01",
    purpose: "全口径城镇单位就业人员平均工资作为缴费基数上下限口径；灵活就业人员 60%–300% 选择基数",
    url: "https://www.gov.cn/zhengce/zhengceku/2019-04/04/content_5379629.htm",
    lastVerified: POLICY_SOURCES_LAST_VERIFIED,
  }),
  createDatedSource(
    {
      id: "S04",
      title: "关于 2026 年本市参保人员社会保险待遇有关问题的通告",
      issuer: "北京市人社局、北京市财政局、国家税务总局北京市税务局",
      purpose: "2026 年北京市养老金计发基数 12170 元/月",
    },
    [
      {
        year: 2026,
        documentNumber: "京人社发〔2026〕12 号",
        date: "2026-11-03",
        url: "https://www.beijing.gov.cn/zhengce/zhengcefagui/202611/t20261125_4958114.html",
        lastVerified: WAGE_DATA_LAST_VERIFIED,
      },
    ],
  ),
  createDatedSource(
    {
      id: "S05",
      title: "关于 2026 年度各项社会保险缴费工资基数上下限的通告",
      issuer: "北京市人社局、北京市医疗保障局、国家税务总局北京市税务局",
      purpose: "2026 年度缴费基数上限 36348 元、下限 7270 元；全口径社平约 12116 元/月",
    },
    [
      {
        year: 2026,
        documentNumber: "京人社发〔2026〕7 号",
        date: "2026-08-20",
        url: "https://rsj.beijing.gov.cn/xxgk/2024zcwj/202608/t20260821_4831461.html",
        lastVerified: WAGE_DATA_LAST_VERIFIED,
      },
    ],
  ),
  Object.freeze({
    id: "S06",
    title: "国家社会保险公共服务平台",
    issuer: "人力资源社会保障部",
    documentNumber: "—",
    date: "—",
    purpose: "查询个人权益记录单、缴费年限、缴费基数、个人账户余额",
    url: "https://si.12333.gov.cn",
    lastVerified: POLICY_SOURCES_LAST_VERIFIED,
  }),
  Object.freeze({
    id: "S07",
    title: "北京市人力资源和社会保障局官网",
    issuer: "北京市人社局",
    documentNumber: "—",
    date: "—",
    purpose: "北京地方政策、计发基数、缴费基数通告",
    url: "https://rsj.beijing.gov.cn",
    lastVerified: POLICY_SOURCES_LAST_VERIFIED,
  }),
  Object.freeze({
    id: "S08",
    title: "北京市统计局官网",
    issuer: "北京市统计局",
    documentNumber: "—",
    date: "—",
    purpose: "平均工资和统计数据",
    url: "https://tjj.beijing.gov.cn",
    lastVerified: POLICY_SOURCES_LAST_VERIFIED,
  }),
  Object.freeze({
    id: "S09",
    title: "人社部关于个人账户记账利率的相关通知",
    issuer: "人力资源社会保障部、财政部",
    documentNumber: "每年公布",
    date: "—",
    purpose: "V1.1 个人账户利息功能使用；V1.0 不计算",
    url: "https://www.mohrss.gov.cn",
    lastVerified: POLICY_SOURCES_LAST_VERIFIED,
  }),
]);

/**
 * 按编号取政策来源。
 *
 * @param {string} id 来源编号，例如 S01。
 * @param {number} [year] 年度版本年份；不传时返回最新版，缺失版本返回 null。
 * @returns {object|null} 来源记录；不存在时返回 null。
 */
export function getPolicySource(id, year) {
  const source = POLICY_SOURCES.find((item) => item.id === id) ?? null;
  if (!source) {
    return null;
  }
  if (year == null) {
    return source;
  }

  const version = source.versions?.find((item) => item.year === year);
  return version ? Object.freeze({ ...source, ...version }) : null;
}
