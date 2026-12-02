<script setup>
import { computed } from "vue";
import MetricHelp from "./MetricHelp.vue";
import { formatNumber, formatYears } from "../utils/format.js";

const props = defineProps({
  label: { type: String, required: true },
  value: { type: Number, default: null },
  unit: { type: String, default: "" },
  format: {
    type: String,
    default: "number",
    validator: (value) => ["number", "integer", "years"].includes(value),
  },
  precision: { type: Number, default: undefined },
  testId: { type: String, default: "" },
  help: { type: Object, default: null },
  helpId: { type: String, default: "" },
});

/**
 * 按 format 选择格式化函数；precision 未指定时使用默认小数位：
 * number 两位、integer 零位、years 至少 1 位且最多 4 位。
 * integer 用于年份、年龄、月数，关闭千位分隔符避免出现 “2,051 年”。
 */
const formatted = computed(() => {
  const { value, format, precision } = props;
  if (format === "integer") {
    return formatNumber(value, precision ?? 0, { useGrouping: false });
  }
  if (format === "years") {
    return formatYears(value);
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
    <dd
      class="calculated-result__value"
      :data-testid="testId || undefined"
      :aria-describedby="help ? helpId : undefined"
    >
      {{ display }}
    </dd>
    <MetricHelp v-if="help" :id="helpId" :help="help" />
  </div>
</template>
