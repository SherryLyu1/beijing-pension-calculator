import { MODEL_CONFIG } from "./modelConfig.js";

/**
 * 基本养老金计发月数表。
 * 来源：国发〔2005〕38号附件（S01），最后核验 2026-11-26。
 */
export const PAYMENT_MONTHS = Object.freeze({
  40: 233,
  41: 230,
  42: 226,
  43: 223,
  44: 220,
  45: 216,
  46: 212,
  47: 208,
  48: 204,
  49: 199,
  50: 195,
  51: 190,
  52: 185,
  53: 180,
  54: 175,
  55: 170,
  56: 164,
  57: 158,
  58: 152,
  59: 145,
  60: 139,
  61: 132,
  62: 125,
  63: 117,
  64: 109,
  65: 101,
  66: 93,
  67: 84,
  68: 75,
  69: 65,
  70: 56,
});

export function getPaymentMonths(retirementAge) {
  if (
    !Number.isInteger(retirementAge) ||
    !Object.prototype.hasOwnProperty.call(PAYMENT_MONTHS, retirementAge)
  ) {
    throw new RangeError(
      `Unsupported retirement age: ${retirementAge} (supported integer ages: ${MODEL_CONFIG.retirementAgeMin}-${MODEL_CONFIG.retirementAgeMax})`,
    );
  }
  return PAYMENT_MONTHS[retirementAge];
}
