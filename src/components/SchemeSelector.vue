<script setup>
import { SCHEME_OPTIONS } from "../config/schemeConfig.js";

defineProps({
  modelValue: { type: String, default: "flexible" },
});
defineEmits(["update:modelValue"]);
</script>

<template>
  <fieldset class="scheme-selector" data-testid="scheme-selector">
    <legend class="card__title">参保类型</legend>
    <div class="scheme-selector__options">
      <label
        v-for="option in SCHEME_OPTIONS"
        :key="option.value"
        class="scheme-option"
        :class="{ 'scheme-option--active': modelValue === option.value }"
      >
        <input
          type="radio"
          name="scheme"
          :value="option.value"
          :checked="modelValue === option.value"
          :data-testid="`scheme-${option.value}`"
          @change="$emit('update:modelValue', option.value)"
        />
        <span class="scheme-option__title">{{ option.label }}</span>
        <span class="scheme-option__description">{{ option.description }}</span>
      </label>
    </div>
  </fieldset>
</template>
