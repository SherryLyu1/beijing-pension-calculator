<script setup>
import { computed } from "vue";

const props = defineProps({
  id: { type: String, required: true },
  label: { type: String, required: true },
  modelValue: { type: Number, default: null },
  type: { type: String, default: "number" },
  unit: { type: String, default: "" },
  error: { type: String, default: "" },
  tag: { type: String, default: "可编辑" },
  description: { type: String, default: "" },
  step: { type: [String, Number], default: undefined },
  min: { type: [String, Number], default: undefined },
  max: { type: [String, Number], default: undefined },
  displayScale: { type: Number, default: 1 },
  required: { type: Boolean, default: false },
});

const emit = defineEmits(["update:modelValue"]);

/** 展示值按 displayScale 放大（如 0.02 → 2%），并抹掉浮点噪声。 */
const displayValue = computed(() => {
  if (props.modelValue == null) {
    return "";
  }
  const scaled = props.modelValue * props.displayScale;
  const stable = Number.isInteger(scaled) ? scaled : Number(scaled.toFixed(10));
  return String(stable);
});

const errorId = computed(() => `${props.id}-error`);

/**
 * 输入事件：空值与非法数字统一转为 null，避免把 NaN 写进状态。
 *
 * @param {Event} event 输入事件。
 * @returns {void}
 */
function onInput(event) {
  const raw = event.target.value.trim();
  if (raw === "") {
    emit("update:modelValue", null);
    return;
  }
  const parsed = Number(raw);
  if (Number.isNaN(parsed)) {
    emit("update:modelValue", null);
    return;
  }
  emit("update:modelValue", parsed / props.displayScale);
}
</script>

<template>
  <div class="input-field" :class="{ 'input-field--error': error }">
    <div class="input-field__head">
      <label :for="id" class="input-field__label">
        {{ label }}
        <span v-if="required" class="input-field__required" aria-hidden="true">*</span>
        <span v-if="required" class="visually-hidden">（必填）</span>
      </label>
      <span class="tag tag--editable">{{ tag }}</span>
    </div>

    <div class="input-field__control">
      <input
        :id="id"
        class="input-field__input"
        :type="type"
        :value="displayValue"
        :step="step"
        :min="min"
        :max="max"
        :required="required"
        :aria-invalid="error ? 'true' : 'false'"
        :aria-describedby="error ? errorId : undefined"
        @input="onInput"
      />
      <span v-if="unit" class="input-field__unit">{{ unit }}</span>
    </div>

    <p v-if="description" class="field-description">{{ description }}</p>
    <p v-if="error" :id="errorId" class="field-error" role="alert">{{ error }}</p>
  </div>
</template>
