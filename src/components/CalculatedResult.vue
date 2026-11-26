<script setup>
import { computed } from "vue";
import { formatCurrency, formatNumber } from "../utils/format.js";

const props = defineProps({
  label: { type: String, required: true },
  value: { type: Number, default: null },
  unit: { type: String, default: "" },
  format: {
    type: String,
    default: "number",
    validator: (value) => ["currency", "number", "integer"].includes(value),
  },
  precision: { type: Number, default: undefined },
  testId: { type: String, default: "" },
});

/**
 * 按 format 选择格式化函数；precision 未指定时使用各格式的默认小数位：
 * currency 两位、number 两位、integer 零位。
 * integer 用于年份、年龄、月数，关闭千位分隔符避免出现 “2,051 年”。
 */
const formatted = computed(() => {
  const { value, format, precision } = props;
  if (format === "currency") {
    return formatCurrency(value);
  }
  if (format === "integer") {
    return formatNumber(value, precision ?? 0, { useGrouping: false });
  }
  return formatNumber(value, precision ?? 2);
});

/** 格式化文本；无有效值时只显示占位符，不附加单位。 */
const display = computed(() => {
  const text = formatted.value;
  if (text === "—" || !props.unit) {
    return text;
  }
  return `${text} ${props.unit}`;
});
</script>

<template>
  <div class="calculated-result">
    <dt class="calculated-result__label">{{ label }}</dt>
    <dd class="calculated-result__value" :data-testid="testId || undefined">{{ display }}</dd>
  </div>
</template>
