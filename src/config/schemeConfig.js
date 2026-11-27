import { MODEL_CONFIG } from "./modelConfig.js";

/** 参保类型。 */
export const SCHEME = Object.freeze({
  FLEXIBLE: "flexible",
  EMPLOYEE: "employee",
});

/** 参保类型选项，供 UI 渲染。 */
export const SCHEME_OPTIONS = Object.freeze([
  Object.freeze({
    value: SCHEME.FLEXIBLE,
    label: "灵活就业",
    description: "自己选缴费基数，费率 20%，全部由个人承担。",
  }),
  Object.freeze({
    value: SCHEME.EMPLOYEE,
    label: "职工养老",
    description: "按本人工资缴费，个人 8% + 单位 16%，仅个人 8% 进账户。",
  }),
]);

/**
 * 各参保类型的费率与缴费基数模式。
 *
 * 职工单位费率 16% 来源：国办发〔2019〕13号（S03）；个人 8% 与账户划入
 * 8% 来源：国发〔2005〕38号（S01）。
 */
export const SCHEME_CONFIG = Object.freeze({
  [SCHEME.FLEXIBLE]: Object.freeze({
    label: "灵活就业",
    personalContributionRate: MODEL_CONFIG.flexibleEmploymentContributionRate,
    employerContributionRate: 0,
    accountAllocationRate: MODEL_CONFIG.personalAccountAllocationRate,
    baseMode: "coefficient",
  }),
  [SCHEME.EMPLOYEE]: Object.freeze({
    label: "职工养老",
    personalContributionRate: 0.08,
    employerContributionRate: 0.16,
    accountAllocationRate: MODEL_CONFIG.personalAccountAllocationRate,
    baseMode: "wage",
  }),
});

/**
 * 将未知值规范为受支持的参保类型；默认灵活就业。
 *
 * @param {unknown} value 待规范值。
 * @returns {"flexible"|"employee"} 参保类型。
 */
export function normalizeScheme(value) {
  return value === SCHEME.EMPLOYEE ? SCHEME.EMPLOYEE : SCHEME.FLEXIBLE;
}

/**
 * 取参保类型配置。
 *
 * @param {unknown} value 参保类型。
 * @returns {object} 对应配置。
 */
export function getSchemeConfig(value) {
  return SCHEME_CONFIG[normalizeScheme(value)];
}
